import { EvaluationMetrics, IntentPrediction } from '../types';
import { HELD_OUT_TEST_SET } from '../data/evaluationData';
import { intentClassifier, classifyIntentBatchAsync } from './intentClassifier';

export interface EvaluationSnapshot {
  metrics: EvaluationMetrics;
  sampleResults: {
    id: string;
    text: string;
    trueIntent: string;
    predictedIntent: string;
    confidence: number;
    isCorrect: boolean;
    testType?: string;
    notes?: string;
  }[];
}

function buildMetricsFromPredictions(predictions: IntentPrediction[]): EvaluationSnapshot {
  const samples = HELD_OUT_TEST_SET;
  const testCount = samples.length;

  let correctCount = 0;
  const confusionMatrix: Record<string, Record<string, number>> = {};
  const classes = new Set<string>();

  const sampleResults = samples.map((sample, idx) => {
    const prediction = predictions[idx];
    const isCorrect = prediction.intent === sample.trueIntent;
    if (isCorrect) correctCount++;

    classes.add(sample.trueIntent);
    classes.add(prediction.intent);

    if (!confusionMatrix[sample.trueIntent]) {
      confusionMatrix[sample.trueIntent] = {};
    }
    confusionMatrix[sample.trueIntent][prediction.intent] =
      (confusionMatrix[sample.trueIntent][prediction.intent] || 0) + 1;

    return {
      id: sample.id,
      text: sample.text,
      trueIntent: sample.trueIntent,
      predictedIntent: prediction.intent,
      confidence: prediction.confidence,
      isCorrect,
      testType: sample.testType,
      notes: sample.notes,
    };
  });

  const accuracy = Math.round((correctCount / testCount) * 1000) / 1000;

  const perClassMetrics: EvaluationMetrics['perClassMetrics'] = {};
  let sumPrecision = 0;
  let sumRecall = 0;
  let sumF1 = 0;
  let evaluatedClassCount = 0;

  for (const c of classes) {
    let tp = 0;
    let fp = 0;
    let fn = 0;

    for (const r of sampleResults) {
      if (r.predictedIntent === c && r.trueIntent === c) tp++;
      else if (r.predictedIntent === c && r.trueIntent !== c) fp++;
      else if (r.predictedIntent !== c && r.trueIntent === c) fn++;
    }

    const precision = tp + fp > 0 ? tp / (tp + fp) : 0;
    const recall = tp + fn > 0 ? tp / (tp + fn) : 0;
    const f1 = precision + recall > 0 ? (2 * precision * recall) / (precision + recall) : 0;

    perClassMetrics[c] = {
      precision: Math.round(precision * 1000) / 1000,
      recall: Math.round(recall * 1000) / 1000,
      f1: Math.round(f1 * 1000) / 1000,
      support: tp + fn,
    };

    if (tp + fn > 0) {
      sumPrecision += precision;
      sumRecall += recall;
      sumF1 += f1;
      evaluatedClassCount++;
    }
  }

  const macroPrecision = evaluatedClassCount > 0 ? Math.round((sumPrecision / evaluatedClassCount) * 1000) / 1000 : 0;
  const macroRecall = evaluatedClassCount > 0 ? Math.round((sumRecall / evaluatedClassCount) * 1000) / 1000 : 0;
  const macroF1 = evaluatedClassCount > 0 ? Math.round((sumF1 / evaluatedClassCount) * 1000) / 1000 : 0;

  return {
    metrics: {
      testCount,
      accuracy,
      macroPrecision,
      macroRecall,
      macroF1,
      confusionMatrix,
      perClassMetrics,
      evaluatedAt: new Date().toISOString(),
    },
    sampleResults,
  };
}

export async function runEvaluationAsync(): Promise<EvaluationSnapshot> {
  const predictions = await classifyIntentBatchAsync(HELD_OUT_TEST_SET.map((s) => s.text));
  return buildMetricsFromPredictions(predictions);
}

export function runEvaluation(): EvaluationSnapshot {
  const predictions = HELD_OUT_TEST_SET.map((s) => intentClassifier.predict(s.text));
  return buildMetricsFromPredictions(predictions);
}

