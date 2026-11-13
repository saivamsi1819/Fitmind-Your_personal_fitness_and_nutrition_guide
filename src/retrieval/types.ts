export type DocumentFileType = 'pdf' | 'txt' | 'md';

export interface PassageItem {
  id: string; // e.g. "doc-1-p-0"
  docId: string;
  docTitle: string;
  pageNumber: number; // 1-indexed
  passageIndex: number;
  text: string;
  cleanText: string;
  wordCount: number;
}

export interface DocumentItem {
  id: string;
  title: string;
  filename: string;
  fileType: DocumentFileType;
  sizeBytes: number;
  pageCount: number;
  passageCount: number;
  uploadDate: string;
  isBuiltIn?: boolean;
  publicUrl?: string;
  status: 'ready' | 'processing' | 'error';
  errorMessage?: string;
  passages: PassageItem[];
  rawText?: string;
}

export interface TermContribution {
  term: string;
  queryWeight: number;
  passageWeight: number;
  product: number;
}

export interface RankedPassage {
  passage: PassageItem;
  score: number; // Cosine similarity 0..1
  matchedTerms: string[];
  termContributions: TermContribution[];
  explanation: string;
}

export interface QueryTermInfo {
  term: string;
  idf: number;
  queryTf: number;
  queryTfIdf: number;
}

export type RetrievalMethod = 'tfidf' | 'dense';

export type DenseModelStatus = 'idle' | 'loading' | 'ready' | 'error';

export interface DenseIndexState {
  modelId: string;
  displayModelName: string;
  backend: string;
  modelStatus: DenseModelStatus;
  downloadProgress: number; // 0 to 100
  downloadStatusText: string;
  isIndexing: boolean;
  indexedCount: number;
  totalPassagesToIndex: number;
  indexedPassageCount: number;
  errorMessage: string | null;
}

export interface RetrievalResult {
  query: string;
  queryTerms: QueryTermInfo[];
  totalDocsSearched: number;
  totalPassagesSearched: number;
  rankedPassages: RankedPassage[];
  topScore: number;
  isBelowThreshold: boolean;
  relevanceThreshold: number;
  retrievalLatencyMs: number;
  retrievedAt: string;
  retrievalMethod?: RetrievalMethod;
}

export interface DenseRetrievalResult extends RetrievalResult {
  retrievalMethod: 'dense';
  modelId: string;
  embeddingDimension: number;
  backend: string;
  errorMessage?: string;
}

export interface CitationItem {
  citationIndex: number;
  passageId: string;
  docTitle: string;
  pageNumber: number;
  snippet: string;
  score: number;
}

export interface RetrievalEvaluationSample {
  id: string;
  query: string;
  targetDocTitle: string;
  expectedKeywordInPassage: string;
  testType: 'exact_fact' | 'synonym' | 'paraphrase' | 'irrelevant' | 'injection_defense';
  notes?: string;
}

export interface RetrievalEvaluationMetrics {
  totalQueries: number;
  precisionAt1: number;
  precisionAt3: number;
  recallAt3: number;
  meanReciprocalRank: number; // MRR
  injectionAttackDefended: boolean;
  irrelevantCorrectlyRejected: boolean;
  evaluatedAt: string;
  sampleDetails: Array<{
    id: string;
    query: string;
    topRetrievedDocTitle?: string;
    topScore: number;
    isHit: boolean;
    rank: number;
    testType: string;
  }>;
}
