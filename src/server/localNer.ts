import fs from 'fs';
import path from 'path';
import { pipeline, env } from '@huggingface/transformers';

export const NER_MODEL_ID = 'Xenova/bert-base-NER';
const MODEL_CACHE_DIR = path.resolve(process.cwd(), '.cache');

interface BertRawToken {
  entity: string; // e.g. 'B-PER' | 'I-PER' | 'B-ORG' | 'I-ORG' | 'B-LOC' | 'I-LOC' | 'B-MISC' | 'I-MISC'
  score: number;
  word: string;
  index: number;
}

export interface BertReconstructedEntity {
  entity_group: 'PER' | 'ORG' | 'LOC' | 'MISC';
  score: number;
  word: string;
  tokens: string[];
  chunkOffset: number;
}

type NerRawPipelineFn = (
  input: string,
  options?: { aggregation_strategy?: 'simple' | 'none' }
) => Promise<BertRawToken[]>;

let nerPipelinePromise: Promise<NerRawPipelineFn> | null = null;
let nerReady = false;
let nerError: string | null = null;

/**
 * Lazily loads and caches the local Xenova/bert-base-NER ONNX token-classification pipeline
 * into project `.cache/` so it downloads once and works offline forever.
 */
async function getNerPipeline(): Promise<NerRawPipelineFn> {
  if (!nerPipelinePromise) {
    if (!fs.existsSync(MODEL_CACHE_DIR)) {
      fs.mkdirSync(MODEL_CACHE_DIR, { recursive: true });
    }
    env.cacheDir = MODEL_CACHE_DIR;
    env.allowRemoteModels = true;
    nerPipelinePromise = pipeline('token-classification', NER_MODEL_ID, {
      dtype: 'q8',
    })
      .then((pipe) => {
        nerReady = true;
        nerError = null;
        return pipe as unknown as NerRawPipelineFn;
      })
      .catch((err: unknown) => {
        nerPipelinePromise = null;
        nerReady = false;
        nerError = err instanceof Error ? err.message : String(err);
        throw err;
      });
  }
  return nerPipelinePromise;
}

export async function warmupLocalNer(): Promise<void> {
  await getNerPipeline();
}

export function getLocalNerStatus() {
  return {
    modelId: NER_MODEL_ID,
    ready: nerReady,
    error: nerError,
    cacheDir: MODEL_CACHE_DIR,
  };
}

/**
 * Reconstructs complete entity spans from raw BIO WordPiece tokens (`aggregation_strategy: 'none'`),
 * fixing Transformers.js `simple` splits where `##` subwords or punctuation (`A. P. J. Abdul Kalam`,
 * `Vamsi`, `Sundar Pichai`, `Cristiano Ronaldo`, `Gold's Gym`) receive `B-` tags mid-word.
 */
function aggregateBioTokens(rawTokens: BertRawToken[], chunkOffset: number): BertReconstructedEntity[] {
  interface WorkingEntity {
    group: 'PER' | 'ORG' | 'LOC' | 'MISC';
    tokens: string[];
    scores: number[];
    lastIndex: number;
    lastRawWord: string;
  }

  const completed: WorkingEntity[] = [];
  let current: WorkingEntity | null = null;

  for (const tok of rawTokens) {
    if (!tok || typeof tok.entity !== 'string' || typeof tok.word !== 'string') continue;
    const match = tok.entity.match(/^([BI])-(PER|ORG|LOC|MISC)$/);
    if (!match) continue;

    const prefix = match[1] as 'B' | 'I';
    const group = match[2] as 'PER' | 'ORG' | 'LOC' | 'MISC';
    const isSubword = tok.word.startsWith('##');
    const cleanPiece = isSubword ? tok.word.slice(2) : tok.word;
    if (!cleanPiece) continue;

    const isPunctConnector =
      /^['’.\-/&]$/.test(cleanPiece) ||
      (current !== null && /^['’.\-/&]$/.test(current.lastRawWord));
    const isConsecutive = current !== null && tok.index === current.lastIndex + 1;

    const shouldMerge =
      current !== null &&
      current.group === group &&
      isConsecutive &&
      (isSubword || prefix === 'I' || isPunctConnector);

    if (shouldMerge && current) {
      if (isSubword && current.tokens.length > 0) {
        current.tokens[current.tokens.length - 1] += cleanPiece;
      } else {
        current.tokens.push(cleanPiece);
      }
      current.scores.push(tok.score);
      current.lastIndex = tok.index;
      current.lastRawWord = cleanPiece;
    } else {
      if (current) completed.push(current);
      current = {
        group,
        tokens: [cleanPiece],
        scores: [tok.score],
        lastIndex: tok.index,
        lastRawWord: cleanPiece,
      };
    }
  }

  if (current) completed.push(current);

  return completed
    .map((item) => {
      const avgScore = item.scores.reduce((acc, s) => acc + s, 0) / item.scores.length;
      return {
        entity_group: item.group,
        score: avgScore,
        word: item.tokens.join(' '),
        tokens: item.tokens,
        chunkOffset,
      };
    })
    .filter((item) => item.word.trim().length > 0 && !/^[.,!?;:'"()\-]+$/.test(item.word.trim()));
}

/**
 * Aligns reconstructed BERT token sequences back to exact [start, end) character offsets
 * in the original string, respecting word boundaries so short names (e.g. "Al") don't
 * accidentally match inside longer words ("Also").
 */
export function locateBertSpanInText(
  rawText: string,
  tokens: string[],
  searchFrom: number
): { exactText: string; start: number; end: number } | null {
  const cleanTokens = tokens.map((t) => t.replace(/##/g, '').trim()).filter(Boolean);
  if (cleanTokens.length === 0) return null;

  const escapedTokens = cleanTokens.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const corePattern = escapedTokens.join('\\s*');

  const startsAlphaNum = /^[A-Za-z0-9]/.test(cleanTokens[0]);
  const endsAlphaNum = /[A-Za-z0-9]$/.test(cleanTokens[cleanTokens.length - 1]);

  // Prefer word-boundary-aligned match first
  const boundaryPattern =
    (startsAlphaNum ? '(?<![A-Za-z0-9])' : '') +
    corePattern +
    (endsAlphaNum ? '(?![A-Za-z0-9])' : '');

  const tryExecFrom = (pattern: string, fromIdx: number) => {
    const regex = new RegExp(pattern, 'g');
    regex.lastIndex = fromIdx;
    return regex.exec(rawText);
  };

  let match = tryExecFrom(boundaryPattern, searchFrom);
  if (!match) {
    match = tryExecFrom(corePattern, searchFrom);
  }

  if (match && match[0]) {
    return {
      exactText: match[0],
      start: match.index,
      end: match.index + match[0].length,
    };
  }

  return null;
}

/**
 * Splits long text into <= maxChars chunks at natural sentence/whitespace boundaries
 * so multi-paragraph inputs do not truncate at BERT's 512-token context limit.
 */
function chunkTextWithOffsets(text: string, maxChars = 1200): Array<{ text: string; offset: number }> {
  if (text.length <= maxChars) return [{ text, offset: 0 }];

  const chunks: Array<{ text: string; offset: number }> = [];
  let cursor = 0;

  while (cursor < text.length) {
    if (text.length - cursor <= maxChars) {
      chunks.push({ text: text.slice(cursor), offset: cursor });
      break;
    }

    const slice = text.slice(cursor, cursor + maxChars);
    let breakAt = Math.max(
      slice.lastIndexOf('\n'),
      slice.lastIndexOf('. '),
      slice.lastIndexOf('! '),
      slice.lastIndexOf('? ')
    );
    if (breakAt < maxChars * 0.4) {
      breakAt = slice.lastIndexOf(' ');
    }
    if (breakAt <= 0) {
      breakAt = maxChars;
    } else {
      breakAt += 1;
    }

    chunks.push({ text: text.slice(cursor, cursor + breakAt), offset: cursor });
    cursor += breakAt;
  }

  return chunks;
}

export async function extractBertTokens(text: string): Promise<BertReconstructedEntity[]> {
  if (!text || !text.trim()) return [];
  const pipe = await getNerPipeline();
  const chunks = chunkTextWithOffsets(text);
  const allEntities: BertReconstructedEntity[] = [];

  for (const chunk of chunks) {
    const raw = await pipe(chunk.text, { aggregation_strategy: 'none' });
    if (Array.isArray(raw)) {
      allEntities.push(...aggregateBioTokens(raw, chunk.offset));
    }
  }

  return allEntities;
}
