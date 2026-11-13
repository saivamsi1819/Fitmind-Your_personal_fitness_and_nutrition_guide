import { FitnessProfile, NlpAnalysisResult } from '../types';
import { preprocessText } from './modules/preprocessing';
import { tagPartsOfSpeech } from './modules/posTagger';
import { extractNamedEntities } from './modules/ner';
import { intentClassifier } from './modules/intentClassifier';
import { extractStructuredSlots } from './modules/slotExtractor';

/**
 * Unified deterministic NLP pipeline.
 * Runs identically for:
 * 1. The interactive NLP Laboratory
 * 2. Real-time incoming FitMind chat messages
 */
export function analyzeText(text: string, profile?: FitnessProfile): NlpAnalysisResult {
  const startTime = performance.now();

  // 1. Preprocessing & Normalization
  const preprocessing = preprocessText(text);

  // 2. Part of Speech Tagging
  const pos = tagPartsOfSpeech(preprocessing.normalizedText || text);

  // 3. Named Entity Recognition
  const entities = extractNamedEntities(text);

  // 4. Intent Classification (TF-IDF + Multinomial Naive Bayes)
  const intent = intentClassifier.predict(text);

  // 5. Structured Slot Extraction
  const structuredSlots = extractStructuredSlots(text, intent, entities, profile);

  const endTime = performance.now();
  const pipelineLatencyMs = Math.round((endTime - startTime) * 10) / 10;

  return {
    timestamp: new Date().toISOString(),
    inputText: text,
    preprocessing,
    pos,
    entities,
    intent,
    structuredSlots,
    pipelineLatencyMs,
  };
}
