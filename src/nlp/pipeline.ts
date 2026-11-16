import { FitnessProfile, NlpAnalysisResult } from '../types';
import { preprocessText } from './modules/preprocessing';
import { tagPartsOfSpeech } from './modules/posTagger';
import { extractNamedEntities, extractNamedEntitiesAsync } from './modules/ner';
import { intentClassifier, classifyIntentAsync } from './modules/intentClassifier';
import { extractStructuredSlots } from './modules/slotExtractor';

/**
 * analyzeTextAsync
 * ----------------
 * Executes the unified FitMind NLP pipeline:
 * 1. Text preprocessing & negation-preserving tokenization.
 * 2. Part-of-Speech (POS) tagging via Compromise.js.
 * 3. Deep-Learning Named Entity Recognition (NER) via Xenova/bert-base-NER + Domain Layer.
 * 4. Xenova/all-MiniLM-L6-v2 (384-d Sentence Embedding) + Cosine Similarity / Softmax Linear Head intent classification (zero external APIs).
 * 5. Structured slot extraction with provenance tracking.
 */
export async function analyzeTextAsync(text: string, profile?: FitnessProfile): Promise<NlpAnalysisResult> {
  const startTime = performance.now();

  const preprocessing = preprocessText(text);
  const pos = tagPartsOfSpeech(preprocessing.normalizedText || text);
  const entities = await extractNamedEntitiesAsync(text);
  const intent = await classifyIntentAsync(text);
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

/**
 * analyzeText (Synchronous compatibility wrapper)
 */
export function analyzeText(text: string, profile?: FitnessProfile): NlpAnalysisResult {
  const startTime = performance.now();

  const preprocessing = preprocessText(text);
  const pos = tagPartsOfSpeech(preprocessing.normalizedText || text);
  const entities = extractNamedEntities(text);
  const intent = intentClassifier.predict(text);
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

