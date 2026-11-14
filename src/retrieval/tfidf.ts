import { PassageItem, RankedPassage, QueryTermInfo, RetrievalResult, TermContribution } from './types';

// Stopwords that do not carry topic relevance, preserving numbers, units, and fitness terms
const RETRIEVAL_STOPWORDS = new Set([
  'a', 'an', 'the', 'and', 'or', 'but', 'is', 'are', 'was', 'were', 'be', 'been',
  'being', 'have', 'has', 'had', 'do', 'does', 'did', 'to', 'from', 'in', 'out',
  'on', 'off', 'at', 'by', 'for', 'with', 'about', 'as', 'into', 'like', 'through',
  'after', 'over', 'between', 'then', 'once', 'here', 'there', 'when', 'where',
  'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most', 'some',
  'such', 'only', 'own', 'same', 'so', 'than', 'too', 'very', 'can', 'will',
  'just', 'should', 'now', 'could', 'would', 'this', 'that', 'these', 'those',
]);

/**
 * tokenizeForTfIdf
 * ----------------
 * Converts raw string input into a normalized array of lexical unigrams suitable for TF-IDF vectorization.
 * 
 * Algorithm & Steps:
 * 1. Converts input string to lower-case.
 * 2. Strips all non-alphanumeric punctuation except underscores and hyphens.
 * 3. Splits text by whitespace into individual tokens.
 * 4. Filters out tokens with length <= 1 and common retrieval stop-words.
 * 
 * @param text - Raw document text or user query.
 * @returns Array of filtered lowercase lexical terms.
 */
export function tokenizeForTfIdf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !RETRIEVAL_STOPWORDS.has(w));
}

export interface PassageVector {
  passageId: string;
  passage: PassageItem;
  termWeights: Map<string, number>; // term -> TF * IDF
  norm: number; // Euclidean L2 norm
}

export interface TfIdfSnapshot {
  totalPassages: number;
  totalDocuments: number;
  docFrequencies: Record<string, number>;
  idfWeights: Record<string, number>;
  passageVectors: Record<string, { norm: number; weights: Record<string, number> }>;
  generatedAt: string;
}

export class TfIdfCorpusIndex {
  private vocabulary: Set<string> = new Set();
  private docFrequencies: Map<string, number> = new Map();
  private idfWeights: Map<string, number> = new Map();
  private passageVectors: Map<string, PassageVector> = new Map();
  private totalPassages: number = 0;
  private totalDocuments: number = 0;
  private lastIndexedAt: string = '';

  constructor(passages?: PassageItem[]) {
    if (passages && passages.length > 0) {
      this.buildIndex(passages);
    }
  }

  /**
   * Hydrates a pre-computed TF-IDF corpus snapshot directly without re-tokenizing built-in documents.
   */
  public importSnapshot(snapshot: TfIdfSnapshot, passages: PassageItem[]): void {
    this.vocabulary.clear();
    this.docFrequencies.clear();
    this.idfWeights.clear();
    this.passageVectors.clear();

    const passageMap = new Map<string, PassageItem>();
    for (const p of passages) {
      passageMap.set(p.id, p);
    }

    for (const [term, df] of Object.entries(snapshot.docFrequencies)) {
      this.vocabulary.add(term);
      this.docFrequencies.set(term, df);
    }

    for (const [term, idf] of Object.entries(snapshot.idfWeights)) {
      this.idfWeights.set(term, idf);
    }

    for (const [passageId, vecData] of Object.entries(snapshot.passageVectors)) {
      const passage = passageMap.get(passageId);
      if (!passage) continue;
      const termWeights = new Map<string, number>(Object.entries(vecData.weights));
      this.passageVectors.set(passageId, {
        passageId,
        passage,
        termWeights,
        norm: vecData.norm,
      });
    }

    this.totalPassages = passages.length;
    this.totalDocuments = new Set(passages.map((p) => p.docId)).size;
    this.lastIndexedAt = snapshot.generatedAt || new Date().toISOString();
  }

  /**
   * buildIndex
   * ----------
   * Constructs the TF-IDF vector space model across all provided document passages.
   * 
   * Algorithm & Steps:
   * 1. Tokenizes each passage and calculates term frequencies (TF).
   * 2. Computes Document Frequencies (DF) for every unique term across the corpus.
   * 3. Computes smooth Inverse Document Frequency (IDF): ln((1 + N) / (1 + df)) + 1.
   * 4. Computes sublinear TF-IDF weighted vectors (TF * IDF) and Euclidean L2 norms for all passages.
   * 
   * @param passages - Array of parsed passage items from reference documents.
   */
  public buildIndex(passages: PassageItem[]): void {
    this.vocabulary.clear();
    this.docFrequencies.clear();
    this.idfWeights.clear();
    this.passageVectors.clear();

    this.totalPassages = passages.length;
    const docIds = new Set(passages.map((p) => p.docId));
    this.totalDocuments = docIds.size;

    if (this.totalPassages === 0) {
      this.lastIndexedAt = new Date().toISOString();
      return;
    }

    // 1. Calculate Document Frequency (DF) for each term
    const passageTokensList: { passage: PassageItem; termCounts: Map<string, number> }[] = [];

    for (const passage of passages) {
      const tokens = tokenizeForTfIdf(passage.text);
      const termCounts = new Map<string, number>();

      for (const t of tokens) {
        termCounts.set(t, (termCounts.get(t) || 0) + 1);
      }

      passageTokensList.push({ passage, termCounts });

      // Unique terms in this passage increase DF
      for (const term of termCounts.keys()) {
        this.vocabulary.add(term);
        this.docFrequencies.set(term, (this.docFrequencies.get(term) || 0) + 1);
      }
    }

    // 2. Compute smooth IDF: ln((1 + N) / (1 + df)) + 1
    const N = this.totalPassages;
    for (const term of this.vocabulary) {
      const df = this.docFrequencies.get(term) || 0;
      const idf = Math.log((1 + N) / (1 + df)) + 1;
      this.idfWeights.set(term, idf);
    }

    // 3. Compute TF-IDF vectors and Euclidean L2 norms for all passages
    for (const { passage, termCounts } of passageTokensList) {
      const termWeights = new Map<string, number>();
      let sumSquares = 0;

      for (const [term, freq] of termCounts.entries()) {
        const idf = this.idfWeights.get(term) || 1;
        // Sublinear term frequency scaling: 1 + ln(f)
        const tf = 1 + Math.log(freq);
        const tfidf = tf * idf;

        termWeights.set(term, tfidf);
        sumSquares += tfidf * tfidf;
      }

      const norm = Math.sqrt(sumSquares);

      this.passageVectors.set(passage.id, {
        passageId: passage.id,
        passage,
        termWeights,
        norm,
      });
    }

    this.lastIndexedAt = new Date().toISOString();
  }

  /**
   * query
   * -----
   * Computes cosine similarity between a user question and indexed passage vectors to retrieve top-K relevant citations.
   * 
   * Algorithm & Steps:
   * 1. Tokenizes and vectorizes the query string using corpus IDF weights.
   * 2. Computes Euclidean L2 query norm.
   * 3. Calculates dot-product cosine similarity against every stored passage vector: dot(Q, P) / (||Q|| * ||P||).
   * 4. Ranks candidate passages in descending order of similarity score.
   * 5. Filters results against the relevance threshold and returns structured RetrievalResult.
   * 
   * @param queryString - User question string.
   * @param topK - Maximum number of passages to return (default: 4).
   * @param relevanceThreshold - Minimum similarity score required to qualify as relevant (default: 0.12).
   * @param filterDocId - Optional document ID to restrict search scope.
   * @returns Structured RetrievalResult containing ranked passages and matching scores.
   */
  public query(
    queryString: string,
    topK: number = 4,
    relevanceThreshold: number = 0.12,
    filterDocId?: string
  ): RetrievalResult {
    const startTime = performance.now();
    const queryTokens = tokenizeForTfIdf(queryString);

    if (this.totalPassages === 0 || queryTokens.length === 0) {
      return {
        query: queryString,
        queryTerms: [],
        totalDocsSearched: this.totalDocuments,
        totalPassagesSearched: this.totalPassages,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
      };
    }

    // 1. Vectorize query using identical vocabulary and IDF statistics
    const queryTermCounts = new Map<string, number>();
    for (const t of queryTokens) {
      queryTermCounts.set(t, (queryTermCounts.get(t) || 0) + 1);
    }

    const queryTermInfos: QueryTermInfo[] = [];
    const queryVector = new Map<string, number>();
    let querySumSquares = 0;

    for (const [term, freq] of queryTermCounts.entries()) {
      // Use corpus IDF if known, otherwise compute out-of-vocab IDF
      const idf = this.idfWeights.get(term) || Math.log((1 + this.totalPassages) / 1) + 1;
      const tf = 1 + Math.log(freq);
      const tfidf = tf * idf;

      queryVector.set(term, tfidf);
      querySumSquares += tfidf * tfidf;

      queryTermInfos.push({
        term,
        idf: Math.round(idf * 1000) / 1000,
        queryTf: Math.round(tf * 1000) / 1000,
        queryTfIdf: Math.round(tfidf * 1000) / 1000,
      });
    }

    const queryNorm = Math.sqrt(querySumSquares);
    if (queryNorm === 0) {
      return {
        query: queryString,
        queryTerms: queryTermInfos,
        totalDocsSearched: this.totalDocuments,
        totalPassagesSearched: this.totalPassages,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
      };
    }

    // 2. Score every passage in the corpus (or filtered document)
    const candidates: RankedPassage[] = [];

    for (const pv of this.passageVectors.values()) {
      if (filterDocId && pv.passage.docId !== filterDocId) {
        continue;
      }

      if (pv.norm === 0) continue;

      let dotProduct = 0;
      const matchedTerms: string[] = [];
      const termContributions: TermContribution[] = [];

      for (const [qTerm, qWeight] of queryVector.entries()) {
        const pWeight = pv.termWeights.get(qTerm);
        if (pWeight !== undefined) {
          const product = (qWeight * pWeight) / (queryNorm * pv.norm);
          dotProduct += qWeight * pWeight;
          matchedTerms.push(qTerm);
          termContributions.push({
            term: qTerm,
            queryWeight: Math.round(qWeight * 1000) / 1000,
            passageWeight: Math.round(pWeight * 1000) / 1000,
            product: Math.round(product * 1000) / 1000,
          });
        }
      }

      if (matchedTerms.length > 0 && dotProduct > 0) {
        const cosineSim = dotProduct / (queryNorm * pv.norm);
        const roundedScore = Math.round(cosineSim * 1000) / 1000;

        // Sort contributions descending
        termContributions.sort((a, b) => b.product - a.product);

        const explanation = `Matched ${matchedTerms.length} query terms (${matchedTerms.slice(0, 3).join(', ')}). Top contributing term was "${termContributions[0]?.term}" (weight ${(termContributions[0]?.product * 100).toFixed(1)}%).`;

        candidates.push({
          passage: pv.passage,
          score: roundedScore,
          matchedTerms,
          termContributions,
          explanation,
        });
      }
    }

    // Sort descending by cosine similarity
    candidates.sort((a, b) => b.score - a.score);

    const topRanked = candidates.slice(0, topK);
    const topScore = topRanked.length > 0 ? topRanked[0].score : 0;
    const isBelowThreshold = topScore < relevanceThreshold;

    const endTime = performance.now();

    return {
      query: queryString,
      queryTerms: queryTermInfos.sort((a, b) => b.queryTfIdf - a.queryTfIdf),
      totalDocsSearched: filterDocId ? 1 : this.totalDocuments,
      totalPassagesSearched: this.totalPassages,
      rankedPassages: topRanked,
      topScore,
      isBelowThreshold,
      relevanceThreshold,
      retrievalLatencyMs: Math.round((endTime - startTime) * 10) / 10,
      retrievedAt: new Date().toISOString(),
    };
  }

  public getStats(): { totalPassages: number; totalDocs: number; vocabSize: number; lastIndexedAt: string } {
    return {
      totalPassages: this.totalPassages,
      totalDocs: this.totalDocuments,
      vocabSize: this.vocabulary.size,
      lastIndexedAt: this.lastIndexedAt,
    };
  }
}
