import { FitnessProfile, NlpAnalysisResult } from '../types';
import { preprocessText } from './modules/preprocessing';
import { tagPartsOfSpeech } from './modules/posTagger';
import { extractNamedEntities } from './modules/ner';
import { intentClassifier } from './modules/intentClassifier';
import { extractStructuredSlots } from './modules/slotExtractor';

/**
 * analyzeText
 * -----------
 * Executes the unified pure-TypeScript Natural Language Processing pipeline synchronously offline:
 * 1. Text preprocessing & negation-preserving tokenization.
 * 2. Part-of-Speech (POS) tagging via Compromise.js.
 * 3. Named Entity Recognition (NER) via Compromise.js + Fitness Domain Lexicons.
 * 4. TF-IDF + Multinomial Naive Bayes intent classification.
 * 5. Structured slot extraction with provenance tracking.
 */
export function analyzeText(text: string, profile?: FitnessProfile): NlpAnalysisResult {
  const startTime = performance.now();

  // 1. Preprocessing & Normalization
  const preprocessing = preprocessText(text);

  // 2. Part of Speech Tagging (Compromise.js)
  const pos = tagPartsOfSpeech(preprocessing.normalizedText || text);

  // 3. Named Entity Recognition (Compromise.js + Fitness Lexicon Rules)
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
