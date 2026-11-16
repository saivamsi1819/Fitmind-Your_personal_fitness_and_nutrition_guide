import fs from 'fs';
import path from 'path';
import { pipeline, env } from '@huggingface/transformers';

export const EMBEDDING_MODEL_ID = 'Xenova/all-MiniLM-L6-v2';
export const EMBEDDING_DIM = 384;
const MODEL_CACHE_DIR = path.resolve(process.cwd(), '.cache');

type ExtractorFn = (
  input: string | string[],
  options?: { pooling?: 'mean' | 'cls' | 'none'; normalize?: boolean }
) => Promise<{ data: Float32Array | number[]; dims?: number[] }>;

let extractorPromise: Promise<ExtractorFn> | null = null;
let modelReady = false;
let modelError: string | null = null;

/**
 * Loads and caches the local Xenova/all-MiniLM-L6-v2 ONNX feature-extraction pipeline once.
 */
async function getExtractor(): Promise<ExtractorFn> {
  if (!extractorPromise) {
    if (!fs.existsSync(MODEL_CACHE_DIR)) {
      fs.mkdirSync(MODEL_CACHE_DIR, { recursive: true });
    }
    env.cacheDir = MODEL_CACHE_DIR;
    env.allowRemoteModels = true;
    extractorPromise = pipeline('feature-extraction', EMBEDDING_MODEL_ID, {
      dtype: 'q8',
    })
      .then((pipe) => {
        modelReady = true;
        modelError = null;
        return pipe as unknown as ExtractorFn;
      })
      .catch((err: unknown) => {
        extractorPromise = null;
        modelReady = false;
        modelError = err instanceof Error ? err.message : String(err);
        throw err;
      });
  }
  return extractorPromise;
}

/**
 * Returns runtime readiness telemetry for the local MiniLM embedding engine.
 */
export async function warmupLocalEmbedder(): Promise<void> {
  await getExtractor();
}

export function getLocalEmbedderStatus() {
  return {
    modelId: EMBEDDING_MODEL_ID,
    dimension: EMBEDDING_DIM,
    ready: modelReady,
    error: modelError,
  };
}

/**
 * Computes an L2-normalized 384-dimensional sentence embedding for a single input string.
 */
export async function embedText(text: string): Promise<Float32Array> {
  const extractor = await getExtractor();
  const output = await extractor(text.trim() || ' ', {
    pooling: 'mean',
    normalize: true,
  });
  const vec =
    output.data instanceof Float32Array
      ? new Float32Array(output.data.slice(0, EMBEDDING_DIM))
      : Float32Array.from((output.data as number[]).slice(0, EMBEDDING_DIM));
  return vec;
}

/**
 * Computes L2-normalized 384-dimensional sentence embeddings across multiple strings in batches.
 */
export async function embedBatch(texts: string[], batchSize = 24): Promise<Float32Array[]> {
  if (texts.length === 0) return [];
  const extractor = await getExtractor();
  const results: Float32Array[] = [];

  for (let start = 0; start < texts.length; start += batchSize) {
    const slice = texts.slice(start, start + batchSize).map((t) => t.trim() || ' ');
    const output = await extractor(slice, {
      pooling: 'mean',
      normalize: true,
    });

    for (let i = 0; i < slice.length; i++) {
      const offset = i * EMBEDDING_DIM;
      const chunkVec =
        output.data instanceof Float32Array
          ? new Float32Array(output.data.slice(offset, offset + EMBEDDING_DIM))
          : Float32Array.from((output.data as number[]).slice(offset, offset + EMBEDDING_DIM));
      results.push(chunkVec);
    }
  }

  return results;
}
