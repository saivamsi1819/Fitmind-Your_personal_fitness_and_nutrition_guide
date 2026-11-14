import intentEmbeddingsRaw from '../data/intentEmbeddings.json';
import { IntentCategory, IntentPrediction, TokenFeatureContribution } from '../types';
import { INTENT_LABELS, ROUTING_EXPLANATIONS } from './intentClassifier';

interface IntentPrototypeEntry {
  text: string;
  intent: IntentCategory;
  embedding: number[];
}

interface IntentEmbeddingsBundle {
  version: number;
  modelId: string;
  dimension: number;
  classes: IntentCategory[];
  centroids: Record<IntentCategory, number[]>;
  linearHead: {
    weights: Record<IntentCategory, number[]>;
    bias: Record<IntentCategory, number>;
  };
  prototypes: IntentPrototypeEntry[];
}

const BUNDLE = intentEmbeddingsRaw as unknown as IntentEmbeddingsBundle;

function dotProduct(a: Float32Array | number[], b: number[]): number {
  let sum = 0;
  const len = Math.min(a.length, b.length);
  for (let i = 0; i < len; i++) {
    sum += a[i] * b[i];
  }
  return sum;
}

/**
 * Scores a single L2-normalized 384-d Xenova/all-MiniLM-L6-v2 query embedding against:
 * 1) Class centroids (cosine similarity)
 * 2) Per-class max training prototype cosine similarity
 * 3) Regularized Softmax Linear Head (W * x + b)
 *
 * Includes Out-Of-Domain cosine gate (triggers `other_or_unknown` when max fitness cosine similarity < 0.30)
 * and top semantic prototype attribution for transparent UI explainability.
 */
export function scoreEmbeddingIntent(
  _queryText: string,
  queryEmbedding: Float32Array | number[],
  inferenceLatencyMs?: number
): IntentPrediction {
  const classes = BUNDLE.classes;
  const classCentroidSim: Record<string, number> = {};
  const classMaxProtoSim: Record<string, number> = {};
  const classProtoHits: Array<{ text: string; intent: IntentCategory; similarity: number }> = [];

  for (const cls of classes) {
    classCentroidSim[cls] = dotProduct(queryEmbedding, BUNDLE.centroids[cls]);
    classMaxProtoSim[cls] = -1;
  }

  let maxFitnessProtoSim = -1;
  let maxAnyProtoSim = -1;

  for (const proto of BUNDLE.prototypes) {
    const sim = dotProduct(queryEmbedding, proto.embedding);
    if (sim > classMaxProtoSim[proto.intent]) {
      classMaxProtoSim[proto.intent] = sim;
    }
    if (sim > maxAnyProtoSim) {
      maxAnyProtoSim = sim;
    }
    if (proto.intent !== 'other_or_unknown' && sim > maxFitnessProtoSim) {
      maxFitnessProtoSim = sim;
    }
    classProtoHits.push({
      text: proto.text,
      intent: proto.intent,
      similarity: sim,
    });
  }

  // OOV / Out-of-domain gate: reject unrelated queries cleanly when semantic similarity to all fitness intents is weak
  const oovRejectionTriggered =
    maxFitnessProtoSim < 0.30 && (classMaxProtoSim['other_or_unknown'] ?? 0) >= maxFitnessProtoSim - 0.05;

  // Compute combined logits: Softmax Linear Head + Centroid Cosine + Max Prototype Cosine
  const rawLogits: Array<{ intent: IntentCategory; logit: number }> = classes.map((cls) => {
    const w = BUNDLE.linearHead.weights[cls];
    const b = BUNDLE.linearHead.bias[cls] || 0;
    const linearLogit = dotProduct(queryEmbedding, w) + b;
    const centroidSim = classCentroidSim[cls] || 0;
    const maxProtoSim = Math.max(0, classMaxProtoSim[cls] || 0);

    let combinedLogit = 0.65 * linearLogit + 4.5 * centroidSim + 3.0 * maxProtoSim;

    if (oovRejectionTriggered && cls === 'other_or_unknown') {
      combinedLogit += 3.5;
    }

    return { intent: cls, logit: combinedLogit };
  });

  // Softmax normalization
  const maxLogit = Math.max(...rawLogits.map((r) => r.logit));
  const exps = rawLogits.map((r) => ({
    intent: r.intent,
    exp: Math.exp(r.logit - maxLogit),
  }));
  const sumExp = exps.reduce((acc, item) => acc + item.exp, 0) || 1;

  const probabilities = exps
    .map((item) => ({
      intent: item.intent,
      label: INTENT_LABELS[item.intent],
      probability: Math.round((item.exp / sumExp) * 1000) / 1000,
    }))
    .sort((a, b) => b.probability - a.probability);

  const top = probabilities[0];
  const second = probabilities[1] || {
    intent: 'other_or_unknown' as IntentCategory,
    probability: 0,
  };
  const marginToNext = Math.round((top.probability - second.probability) * 1000) / 1000;

  // Attribution: surface nearest training prototypes with their cosine similarity & margin vs runner-up centroid
  const runnerUpCentroidSim = classCentroidSim[second.intent] ?? 0;
  const topProtosForPredicted = classProtoHits
    .filter((p) => p.intent === top.intent)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 4);

  const topProtosOverall = classProtoHits
    .filter((p) => p.intent !== top.intent)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 2);

  const topTokenContributions: TokenFeatureContribution[] = [
    ...topProtosForPredicted.map((p) => ({
      feature: `${p.text} [${Math.round(p.similarity * 100)}% match]`,
      kind: 'semantic_prototype' as const,
      logLikelihoodDelta: Math.round((p.similarity - runnerUpCentroidSim) * 1000) / 1000,
    })),
    ...topProtosOverall.map((p) => ({
      feature: `${p.text} (${p.intent}) [${Math.round(p.similarity * 100)}%]`,
      kind: 'semantic_prototype' as const,
      logLikelihoodDelta: Math.round(((classCentroidSim[top.intent] ?? 0) - p.similarity) * 1000) / 1000,
    })),
  ].slice(0, 6);

  // Low-confidence gate for ambiguous or vague queries (e.g. "I want to get better")
  const isLowConfidence = top.probability < 0.28 || marginToNext < 0.06;

  const routing = ROUTING_EXPLANATIONS[top.intent];

  return {
    intent: top.intent,
    intentLabel: top.label,
    confidence: top.probability,
    probabilities,
    isLowConfidence,
    marginToNext,
    routingAction: routing.action,
    routingExplanation: routing.explanation,
    topTokenContributions,
    knownVocabCoverage: Math.round(Math.max(0, maxAnyProtoSim) * 1000) / 1000,
    oovRejectionTriggered,
    modelName: `${BUNDLE.modelId} (384-d Cosine + Softmax Head)`,
    maxCosineSimilarity: Math.round(Math.max(0, maxAnyProtoSim) * 1000) / 1000,
    ...(inferenceLatencyMs !== undefined ? { inferenceLatencyMs } : {}),
  };
}

export function scoreEmbeddingIntentBatch(
  items: Array<{ text: string; embedding: Float32Array | number[]; latencyMs?: number }>
): IntentPrediction[] {
  return items.map((item) => scoreEmbeddingIntent(item.text, item.embedding, item.latencyMs));
}
