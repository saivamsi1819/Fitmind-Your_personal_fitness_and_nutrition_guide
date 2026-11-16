import { FitnessProfile } from '../types';

export type IntentCategory =
  | 'weight_loss'
  | 'muscle_gain'
  | 'workout_plan'
  | 'exercise_instruction'
  | 'nutrition_advice'
  | 'recovery_and_rest'
  | 'equipment_and_weights'
  | 'progress_tracking'
  | 'document_question'
  | 'injury_or_safety'
  | 'greeting'
  | 'other_or_unknown';

export interface TokenInfo {
  index: number;
  text: string;
  normalText: string;
  hasPunctuation: boolean;
  punctuationChar?: string;
  isNegationTerm: boolean;
  isSentenceStart: boolean;
}

export interface PreprocessingResult {
  originalText: string;
  normalizedText: string;
  sentences: string[];
  tokens: TokenInfo[];
  preservedTerms: string[]; // key preservation terms like "not", "without", "pain"
  characterCount: number;
  wordCount: number;
}

export interface PosTagItem {
  token: string;
  tag: string;
  category: 'Verb' | 'Noun' | 'Adjective' | 'Adverb' | 'Value' | 'Preposition' | 'Determiner' | 'Conjunction' | 'Other';
  description: string;
  grammaticalRole: string;
}

export interface PosResult {
  tags: PosTagItem[];
  actionsIdentified: string[]; // Identified verbs
  objectsIdentified: string[]; // Identified nouns
  modifiersIdentified: string[]; // Identified adjectives/adverbs
}

export type EntityCategory =
  | 'quantity_weight'
  | 'duration_time'
  | 'frequency'
  | 'exercise_name'
  | 'equipment'
  | 'muscle_body_part'
  | 'dietary_nutrition'
  | 'injury_limitation'
  | 'date_temporal'
  | 'cardinal_value'
  | 'person'
  | 'organization'
  | 'location'
  | 'miscellaneous'
  | 'named_entity_general';

export interface ExtractedEntity {
  text: string;
  category: EntityCategory;
  categoryLabel: string;
  startOffset: number;
  endOffset: number;
  detectionMethod: 'compromise_ner' | 'fitness_domain_rule' | 'fuzzy_gazetteer_ner' | 'bert_transformer_ner';
  entityTag?: string;
  normalizedValue?: string | number;
  confidence?: number;
}

export interface TokenFeatureContribution {
  feature: string;
  kind: 'unigram' | 'bigram' | 'negated' | 'semantic_prototype';
  logLikelihoodDelta: number; // Log-odds delta (NB) or cosine similarity / margin score (MiniLM)
}

export interface IntentPrediction {
  intent: IntentCategory;
  intentLabel: string;
  confidence: number; // 0 to 1
  probabilities: { intent: IntentCategory; label: string; probability: number }[];
  isLowConfidence: boolean;
  marginToNext: number;
  routingAction: string;
  routingExplanation: string;
  topTokenContributions?: TokenFeatureContribution[];
  knownVocabCoverage?: number; // 0 to 1 fraction of input unigrams seen in training vocabulary
  oovRejectionTriggered?: boolean;
  modelName?: string;
  maxCosineSimilarity?: number;
  inferenceLatencyMs?: number;
}

export interface StructuredSlots {
  intent: IntentCategory;
  confidence: number;
  equipment: string[];
  target_muscles: string[];
  exercises: string[];
  frequency_per_week: number | null;
  session_duration_minutes: number | null;
  weight_quantity: number | null;
  weight_unit: string | null;
  injuries_or_restrictions: string[];
  dietary_preferences: string[];
  is_safety_flagged: boolean;
  provenance: Record<string, 'classifier' | 'ner_standard' | 'ner_fitness_rule' | 'user_profile' | 'unspecified'>;
}

export interface NlpAnalysisResult {
  timestamp: string;
  inputText: string;
  preprocessing: PreprocessingResult;
  pos: PosResult;
  entities: ExtractedEntity[];
  intent: IntentPrediction;
  structuredSlots: StructuredSlots;
  pipelineLatencyMs: number;
}

export interface EvaluationSample {
  id: string;
  text: string;
  trueIntent: IntentCategory;
  notes?: string;
  testType?: 'standard' | 'negation' | 'ambiguous' | 'typo_punctuation' | 'out_of_domain' | 'measurements';
}

export interface EvaluationMetrics {
  testCount: number;
  accuracy: number;
  macroPrecision: number;
  macroRecall: number;
  macroF1: number;
  confusionMatrix: Record<string, Record<string, number>>;
  perClassMetrics: Record<string, { precision: number; recall: number; f1: number; support: number }>;
  evaluatedAt: string;
}
