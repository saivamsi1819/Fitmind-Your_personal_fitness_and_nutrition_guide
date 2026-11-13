import { pipeline, env } from '@huggingface/transformers';
import {
  PassageItem,
  RankedPassage,
  DenseRetrievalResult,
  DenseIndexState,
} from './types';

/**
 * Local Dense Embedding Model Identifier.
 *
 * `Xenova/all-MiniLM-L6-v2` is the official Transformers.js ONNX export of
 * `sentence-transformers/all-MiniLM-L6-v2` (384-dimensional dense sentence embeddings).
 * It produces mathematically equivalent embeddings locally inside the browser or Node
 * without calling any external or paid embedding API.
 */
export const DENSE_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const DENSE_DISPLAY_NAME = 'sentence-transformers/all-MiniLM-L6-v2';
export const DENSE_EMBEDDING_DIM = 384;

// Type shape for a Transformers.js feature-extraction pipeline call
type FeatureExtractionPipeline = (
  text: string,
  options?: { pooling?: 'none' | 'mean' | 'cls'; normalize?: boolean }
) => Promise<{ data: Float32Array | number[]; dims: number[] }>;

/**
 * L2-normalizes a dense vector in place (or returns a unit-length copy):
 *   v_norm = v / ||v||_2, where ||v||_2 = sqrt(sum_i v_i^2)
 *
 * When two vectors are L2-normalized to unit length (||a|| = ||b|| = 1),
 * their cosine similarity simplifies exactly to their dot product:
 *   cos(theta) = (a · b) / (||a|| * ||b||) = sum_i (a_i * b_i)
 */
export function l2Normalize(vec: Float32Array): Float32Array {
  let sumSquares = 0;
  for (let i = 0; i < vec.length; i++) {
    sumSquares += vec[i] * vec[i];
  }
  const norm = Math.sqrt(sumSquares);
  if (norm === 0) {
    return new Float32Array(vec.length);
  }
  const normalized = new Float32Array(vec.length);
  for (let i = 0; i < vec.length; i++) {
    normalized[i] = vec[i] / norm;
  }
  return normalized;
}

/**
 * Computes cosine similarity between two dense embedding vectors:
 *   cos(q, d) = (q · d) / (||q||_2 * ||d||_2)
 *
 * Handles arbitrary vector norms safely and clamps floating-point drift to [-1, 1].
 */
export function cosineSimilarityDense(vecA: Float32Array, vecB: Float32Array): number {
  const len = Math.min(vecA.length, vecB.length);
  if (len === 0) return 0;

  let dot = 0;
  let normASq = 0;
  let normBSq = 0;

  for (let i = 0; i < len; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dot += a * b;
    normASq += a * a;
    normBSq += b * b;
  }

  const denom = Math.sqrt(normASq) * Math.sqrt(normBSq);
  if (denom === 0) return 0;

  const raw = dot / denom;
  return Math.max(-1, Math.min(1, raw));
}

/**
 * Resolves the preferred local execution backend.
 * Uses WebGPU when cleanly available in the browser, otherwise falls back to CPU/WASM.
 */
async function detectPreferredBackend(): Promise<'webgpu' | 'wasm' | 'cpu'> {
  // Server/Node test runtime fallback
  if (typeof window === 'undefined') {
    return 'cpu';
  }

  try {
    const nav = navigator as Navigator & {
      gpu?: { requestAdapter: () => Promise<unknown | null> };
    };
    if (nav.gpu && typeof nav.gpu.requestAdapter === 'function') {
      const adapter = await nav.gpu.requestAdapter();
      if (adapter) {
        return 'webgpu';
      }
    }
  } catch {
    // Fall back safely to WASM CPU execution when WebGPU is unavailable or blocked
  }

  return 'wasm';
}

/**
 * Standalone Dense Semantic Embedding Retrieval Index.
 *
 * Architecture:
 * - Lazy singleton model loader: downloads & caches `all-MiniLM-L6-v2` once, then reuses it.
 * - Chunk-level indexing: embeds the exact `PassageItem` chunks produced by `chunker.ts`,
 *   storing each 384-dim `Float32Array` vector keyed strictly by `passage.id`.
 * - Completely separate from TF-IDF: never alters lexical term weights or TF-IDF scores.
 */
export class DenseEmbeddingIndex {
  private extractor: FeatureExtractionPipeline | null = null;
  private loadingPromise: Promise<FeatureExtractionPipeline> | null = null;
  private syncQueue: Promise<void> = Promise.resolve();
  private latestSyncToken = 0;

  // Map<passageId, { passage, vector }> preserves strict alignment with chunker output
  private passageEmbeddings: Map<string, { passage: PassageItem; vector: Float32Array }> =
    new Map();

  private listeners: Array<(state: DenseIndexState) => void> = [];
  private state: DenseIndexState = {
    modelId: DENSE_MODEL_ID,
    displayModelName: DENSE_DISPLAY_NAME,
    backend: 'wasm',
    modelStatus: 'idle',
    downloadProgress: 0,
    downloadStatusText: 'Model will download on first semantic upload or query (~23 MB, cached locally).',
    isIndexing: false,
    indexedCount: 0,
    totalPassagesToIndex: 0,
    indexedPassageCount: 0,
    errorMessage: null,
  };

  public subscribe(listener: (state: DenseIndexState) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public getState(): DenseIndexState {
    return { ...this.state };
  }

  private updateState(partial: Partial<DenseIndexState>): void {
    this.state = { ...this.state, ...partial };
    const snapshot = this.getState();
    this.listeners.forEach((listener) => listener(snapshot));
  }

  /**
   * Decodes a base64-encoded IEEE Float32 vector back into a typed Float32Array
   * in both browser (atob) and Node (Buffer) runtimes.
   */
  private decodeBase64Float32(base64: string): Float32Array {
    if (typeof atob === 'function') {
      const binary = atob(base64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
      }
      return new Float32Array(bytes.buffer);
    }
    const buf = Buffer.from(base64, 'base64');
    return new Float32Array(buf.buffer, buf.byteOffset, buf.byteLength / 4);
  }

  /**
   * Hydrates pre-computed 384-dimensional chunk embeddings directly into the vector store
   * so built-in documents never require client-side chunk embedding.
   */
  public loadPrecomputedEmbeddings(
    passages: PassageItem[],
    embeddingsBase64: Record<string, string>
  ): void {
    let hydratedCount = 0;
    for (const passage of passages) {
      const encoded = embeddingsBase64[passage.id];
      if (!encoded) continue;
      const vector = this.decodeBase64Float32(encoded);
      if (vector.length === DENSE_EMBEDDING_DIM) {
        this.passageEmbeddings.set(passage.id, { passage, vector });
        hydratedCount++;
      }
    }

    this.updateState({
      indexedPassageCount: this.passageEmbeddings.size,
      indexedCount: this.passageEmbeddings.size,
      totalPassagesToIndex: passages.length,
      ...(hydratedCount > 0 && this.state.modelStatus === 'idle'
        ? {
            downloadStatusText: `${hydratedCount} built-in chunks pre-indexed locally; query encoder downloads (~23 MB) once on first semantic search.`,
          }
        : {}),
    });
  }

  /**
   * Synchronously drops stale passage embeddings when a document is deleted or cleared,
   * ensuring removed chunks can never appear in subsequent dense queries.
   */
  public prunePassagesNotIn(activePassages: PassageItem[]): void {
    const activeIds = new Set(activePassages.map((p) => p.id));
    for (const existingId of this.passageEmbeddings.keys()) {
      if (!activeIds.has(existingId)) {
        this.passageEmbeddings.delete(existingId);
      }
    }
    this.updateState({
      indexedPassageCount: this.passageEmbeddings.size,
    });
  }

  /**
   * Resets any previous model-load error so the user can retry initializing the model.
   */
  public resetError(): void {
    if (this.state.modelStatus === 'error') {
      this.loadingPromise = null;
      this.updateState({
        modelStatus: 'idle',
        downloadProgress: 0,
        downloadStatusText: 'Ready to retry loading all-MiniLM-L6-v2 locally.',
        errorMessage: null,
      });
    }
  }

  /**
   * Loads the `all-MiniLM-L6-v2` feature-extraction pipeline exactly once and reuses it.
   * Reports real-time download progress for first-time initialization.
   */
  public async ensureModelLoaded(): Promise<FeatureExtractionPipeline> {
    if (this.extractor) {
      return this.extractor;
    }

    if (this.loadingPromise) {
      return this.loadingPromise;
    }

    this.loadingPromise = (async () => {
      try {
        const preferredBackend = await detectPreferredBackend();

        this.updateState({
          modelStatus: 'loading',
          backend: preferredBackend,
          downloadProgress: 5,
          downloadStatusText: `Downloading ${DENSE_DISPLAY_NAME} (first-time local setup, cached afterwards)...`,
          errorMessage: null,
        });

        // Configure Transformers.js to fetch ONNX weights from HF Hub & cache locally in browser
        env.allowLocalModels = false;
        if (typeof caches !== 'undefined') {
          env.useBrowserCache = true;
        }

        const fileProgressMap = new Map<string, number>();

        const progressCallback = (info: {
          status?: string;
          file?: string;
          progress?: number;
        }) => {
          if (info.status === 'progress' && typeof info.progress === 'number') {
            const fileKey = info.file || 'model';
            fileProgressMap.set(fileKey, info.progress);
            const values = Array.from(fileProgressMap.values());
            const avgProgress =
              values.reduce((acc, v) => acc + v, 0) / Math.max(1, values.length);
            const rounded = Math.max(5, Math.min(99, Math.round(avgProgress)));
            this.updateState({
              modelStatus: 'loading',
              downloadProgress: rounded,
              downloadStatusText: `Downloading ${DENSE_DISPLAY_NAME} locally (${rounded}%)...`,
            });
          } else if (info.status === 'initiate') {
            this.updateState({
              modelStatus: 'loading',
              downloadStatusText: `Initializing local ONNX runtime (${preferredBackend.toUpperCase()})...`,
            });
          } else if (info.status === 'ready') {
            this.updateState({
              downloadProgress: 100,
              downloadStatusText: 'Embedding model loaded and cached locally.',
            });
          }
        };

        let loadedPipeline: unknown;
        let activeBackend: string = preferredBackend;

        try {
          loadedPipeline = await pipeline('feature-extraction', DENSE_MODEL_ID, {
            dtype: 'q8',
            ...(preferredBackend !== 'cpu' ? { device: preferredBackend } : {}),
            progress_callback: progressCallback,
          });
        } catch (primaryErr) {
          // Automatic fallback to WASM CPU backend if WebGPU initialization fails on host GPU
          if (preferredBackend === 'webgpu') {
            activeBackend = 'wasm';
            this.updateState({
              backend: 'wasm',
              downloadStatusText: 'WebGPU unavailable; falling back to local CPU/WASM execution...',
            });
            loadedPipeline = await pipeline('feature-extraction', DENSE_MODEL_ID, {
              dtype: 'q8',
              device: 'wasm',
              progress_callback: progressCallback,
            });
          } else {
            throw primaryErr;
          }
        }

        this.extractor = loadedPipeline as FeatureExtractionPipeline;
        this.updateState({
          modelStatus: 'ready',
          backend: activeBackend,
          downloadProgress: 100,
          downloadStatusText: `${DENSE_DISPLAY_NAME} active (${activeBackend.toUpperCase()})`,
          errorMessage: null,
        });

        return this.extractor;
      } catch (err: unknown) {
        const rawMsg = err instanceof Error ? err.message : String(err);
        const friendlyMsg = `Dense embedding model failed to load (${rawMsg}). TF-IDF lexical retrieval remains fully operational.`;
        this.extractor = null;
        this.loadingPromise = null;
        this.updateState({
          modelStatus: 'error',
          isIndexing: false,
          downloadProgress: 0,
          downloadStatusText: 'Local model unavailable.',
          errorMessage: friendlyMsg,
        });
        throw new Error(friendlyMsg);
      }
    })();

    return this.loadingPromise;
  }

  /**
   * Generates a 384-dimensional L2-normalized embedding vector for a text input.
   * Internally applies mean pooling over token hidden states followed by L2 normalization.
   */
  public async embedText(text: string): Promise<Float32Array> {
    const cleaned = text.trim();
    if (!cleaned) {
      return new Float32Array(DENSE_EMBEDDING_DIM);
    }

    const extractor = await this.ensureModelLoaded();
    const output = await extractor(cleaned, {
      pooling: 'mean',
      normalize: true,
    });

    const rawData =
      output.data instanceof Float32Array ? output.data : Float32Array.from(output.data);

    // Defensive L2 normalization ensures unit norm even across backend precision differences
    return l2Normalize(rawData);
  }

  /**
   * Synchronizes the dense vector store with the active document passages.
   * - Prunes embeddings belonging to deleted documents.
   * - Skips chunks whose IDs are already embedded.
   * - Yields to the UI event loop between chunks so the browser remains responsive.
   */
  public async syncPassages(passages: PassageItem[]): Promise<void> {
    this.prunePassagesNotIn(passages);

    const syncToken = ++this.latestSyncToken;

    // Enqueue indexing work sequentially to prevent overlapping pipeline runs
    this.syncQueue = this.syncQueue
      .catch(() => {
        // Keep queue alive even after an earlier transient error
      })
      .then(async () => {
        if (syncToken !== this.latestSyncToken) {
          return;
        }

        if (passages.length === 0) {
          this.updateState({
            isIndexing: false,
            indexedCount: 0,
            totalPassagesToIndex: 0,
            indexedPassageCount: 0,
          });
          return;
        }

        const missingPassages = passages.filter((p) => !this.passageEmbeddings.has(p.id));
        if (missingPassages.length === 0) {
          this.updateState({
            isIndexing: false,
            indexedCount: passages.length,
            totalPassagesToIndex: passages.length,
            indexedPassageCount: this.passageEmbeddings.size,
          });
          return;
        }

        this.updateState({
          isIndexing: true,
          indexedCount: 0,
          totalPassagesToIndex: missingPassages.length,
        });

        try {
          await this.ensureModelLoaded();

          for (let i = 0; i < missingPassages.length; i++) {
            // Abort gracefully if a newer sync (e.g., document deletion or reset) superseded this pass
            if (syncToken !== this.latestSyncToken) {
              break;
            }

            const passage = missingPassages[i];
            const vector = await this.embedText(passage.text);

            // Double check passage was not deleted while embedding ran
            if (syncToken !== this.latestSyncToken) {
              break;
            }

            this.passageEmbeddings.set(passage.id, { passage, vector });

            this.updateState({
              indexedCount: i + 1,
              totalPassagesToIndex: missingPassages.length,
              indexedPassageCount: this.passageEmbeddings.size,
            });

            // Yield cleanly to browser paint loop so UI stays responsive on large PDFs
            if (typeof window !== 'undefined') {
              await new Promise((resolve) => setTimeout(resolve, 0));
            }
          }
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          this.updateState({
            errorMessage: msg,
          });
        } finally {
          if (syncToken === this.latestSyncToken) {
            this.updateState({
              isIndexing: false,
              indexedPassageCount: this.passageEmbeddings.size,
            });
          }
        }
      });

    return this.syncQueue;
  }

  /**
   * Executes semantic similarity search across indexed document chunks.
   * Returns top-K passages ranked by cosine similarity along with score and source metadata.
   */
  public async query(
    queryString: string,
    activePassages: PassageItem[],
    topK: number = 3,
    relevanceThreshold: number = 0.25,
    filterDocId?: string
  ): Promise<DenseRetrievalResult> {
    const startTime = performance.now();
    const trimmedQuery = queryString.trim();
    const candidatePassages = filterDocId
      ? activePassages.filter((p) => p.docId === filterDocId)
      : activePassages;
    const searchedDocCount = new Set(candidatePassages.map((p) => p.docId)).size;

    if (!trimmedQuery || candidatePassages.length === 0) {
      return {
        retrievalMethod: 'dense',
        modelId: DENSE_DISPLAY_NAME,
        embeddingDimension: DENSE_EMBEDDING_DIM,
        backend: this.state.backend,
        query: queryString,
        queryTerms: [],
        totalDocsSearched: searchedDocCount,
        totalPassagesSearched: candidatePassages.length,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
      };
    }

    try {
      // Ensure any unembedded chunks (e.g., after page reload from sessionStorage) are indexed
      await this.syncPassages(activePassages);

      if (this.state.modelStatus === 'error' || this.state.errorMessage) {
        return {
          retrievalMethod: 'dense',
          modelId: DENSE_DISPLAY_NAME,
          embeddingDimension: DENSE_EMBEDDING_DIM,
          backend: this.state.backend,
          query: queryString,
          queryTerms: [],
          totalDocsSearched: searchedDocCount,
          totalPassagesSearched: candidatePassages.length,
          rankedPassages: [],
          topScore: 0,
          isBelowThreshold: true,
          relevanceThreshold,
          retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
          retrievedAt: new Date().toISOString(),
          errorMessage:
            this.state.errorMessage ||
            'Dense embedding model is unavailable. Use TF-IDF retrieval or retry loading.',
        };
      }

      const queryVector = await this.embedText(trimmedQuery);
      const scored: RankedPassage[] = [];

      for (const passage of candidatePassages) {
        const entry = this.passageEmbeddings.get(passage.id);
        if (!entry) continue;

        const similarity = cosineSimilarityDense(queryVector, entry.vector);
        const roundedScore = Math.round(similarity * 1000) / 1000;

        scored.push({
          passage: entry.passage,
          score: roundedScore,
          matchedTerms: [],
          termContributions: [],
          explanation: `Semantic cosine similarity ${roundedScore.toFixed(3)} in ${DENSE_EMBEDDING_DIM}-dim ${DENSE_DISPLAY_NAME} vector space.`,
        });
      }

      scored.sort((a, b) => b.score - a.score);
      const topRanked = scored.slice(0, topK);
      const topScore = topRanked.length > 0 ? topRanked[0].score : 0;
      const isBelowThreshold = topScore < relevanceThreshold;

      return {
        retrievalMethod: 'dense',
        modelId: DENSE_DISPLAY_NAME,
        embeddingDimension: DENSE_EMBEDDING_DIM,
        backend: this.state.backend,
        query: queryString,
        queryTerms: [],
        totalDocsSearched: searchedDocCount,
        totalPassagesSearched: candidatePassages.length,
        rankedPassages: topRanked,
        topScore,
        isBelowThreshold,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
      };
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      return {
        retrievalMethod: 'dense',
        modelId: DENSE_DISPLAY_NAME,
        embeddingDimension: DENSE_EMBEDDING_DIM,
        backend: this.state.backend,
        query: queryString,
        queryTerms: [],
        totalDocsSearched: searchedDocCount,
        totalPassagesSearched: candidatePassages.length,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
        errorMessage: msg,
      };
    }
  }
}
