import { FitnessProfile, NlpAnalysisResult } from '../types';
import { preprocessText } from './modules/preprocessing';
import { tagPartsOfSpeech } from './modules/posTagger';
import { extractNamedEntities } from './modules/ner';
import { intentClassifier } from './modules/intentClassifier';
import { extractStructuredSlots } from './modules/slotExtractor';

/**
 * analyzeText
 * -----------
 * Executes the unified deterministic Natural Language Processing pipeline on any input text.
 * 
 * Algorithm & Workflow:
 * 1. Measures high-precision execution latency using performance.now().
 * 2. Preprocesses text (normalization, punctuation stripping, stop-word filtration).
 * 3. Performs Part-of-Speech (POS) tagging to categorize words.
 * 4. Extracts Named Entities (NER) for fitness equipment, exercises, and injuries.
 * 5. Predicts intent category using Multinomial Naive Bayes and TF-IDF features.
 * 6. Extracts structured slots (frequency, duration, weight, dietary preferences).
 * 
 * @param text - Raw natural language string from the user.
 * @param profile - Optional user fitness profile for context-aware slot filling.
 * @returns Comprehensive NlpAnalysisResult containing tokens, POS tags, entities, intent, slots, and latency.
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
