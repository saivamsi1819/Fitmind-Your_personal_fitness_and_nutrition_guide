import { PreprocessingResult, TokenInfo } from '../types';

// Critical words that must be preserved for safe reasoning
const CRITICAL_TERMS = new Set([
  'not',
  'no',
  'never',
  'without',
  'avoid',
  'pain',
  'hurt',
  'hurts',
  'injury',
  'injured',
  'strain',
  'sprain',
  'tear',
  'dizzy',
  'chest',
  'cannot',
  'cant',
  'dislike',
]);

const CONTRACTION_MAP: Record<string, string> = {
  "don't": 'do not',
  "doesn't": 'does not',
  "can't": 'cannot',
  "won't": 'will not',
  "shouldn't": 'should not',
  "couldn't": 'could not',
  "isn't": 'is not',
  "aren't": 'are not',
  "wasn't": 'was not',
  "weren't": 'were not',
  "haven't": 'have not',
  "hasn't": 'has not',
  "it's": 'it is',
  "i'm": 'i am',
  "we're": 'we are',
  "they're": 'they are',
  "you're": 'you are',
  "let's": 'let us',
};

/**
 * Splits normalized English text into sentence boundaries without external NLP packages.
 */
function segmentSentences(text: string): string[] {
  const intlSegmenter = (Intl as unknown as {
    Segmenter?: new (
      locale: string,
      opts: { granularity: 'sentence' }
    ) => { segment: (input: string) => Iterable<{ segment: string }> };
  }).Segmenter;

  if (typeof intlSegmenter === 'function') {
    const segmenter = new intlSegmenter('en', { granularity: 'sentence' });
    const segments = Array.from(segmenter.segment(text))
      .map((s) => s.segment.trim())
      .filter(Boolean);
    if (segments.length > 0) return segments;
  }

  const fallback = text
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return fallback.length > 0 ? fallback : [text];
}

/**
 * Preprocesses and normalizes text while preserving negation,
 * quantities, measurement units, and safety terms.
 */
export function preprocessText(rawInput: string): PreprocessingResult {
  const original = rawInput.trim();
  if (!original) {
    return {
      originalText: '',
      normalizedText: '',
      sentences: [],
      tokens: [],
      preservedTerms: [],
      characterCount: 0,
      wordCount: 0,
    };
  }

  // 1. Expand contractions so negation is explicit
  let expanded = original;
  for (const [contraction, replacement] of Object.entries(CONTRACTION_MAP)) {
    const regex = new RegExp(`\\b${contraction}\\b`, 'gi');
    expanded = expanded.replace(regex, replacement);
  }

  // 2. Normalize whitespace while retaining punctuation metadata
  const normalizedText = expanded
    .replace(/[\r\n]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // 3. Deterministic sentence segmentation
  const sentences = segmentSentences(normalizedText);

  // 4. Tokenization with metadata
  const rawWords = normalizedText.split(' ');
  const tokens: TokenInfo[] = [];
  const preservedTerms: string[] = [];

  let tokenIndex = 0;
  for (let i = 0; i < rawWords.length; i++) {
    const word = rawWords[i];
    if (!word) continue;

    // Check for trailing punctuation
    const punctMatch = word.match(/([.,!?;:]+)$/);
    const punctuationChar = punctMatch ? punctMatch[1] : undefined;
    const cleanWord = word.replace(/[.,!?;:]+$/, '');
    const normalWord = cleanWord.toLowerCase();

    const isNegation = CRITICAL_TERMS.has(normalWord);
    if (isNegation && !preservedTerms.includes(normalWord)) {
      preservedTerms.push(normalWord);
    }

    tokens.push({
      index: tokenIndex++,
      text: word,
      normalText: normalWord,
      hasPunctuation: Boolean(punctuationChar),
      punctuationChar,
      isNegationTerm: isNegation,
      isSentenceStart:
        i === 0 ||
        rawWords[i - 1]?.endsWith('.') ||
        rawWords[i - 1]?.endsWith('!') ||
        rawWords[i - 1]?.endsWith('?'),
    });
  }

  return {
    originalText: original,
    normalizedText,
    sentences,
    tokens,
    preservedTerms,
    characterCount: original.length,
    wordCount: tokens.length,
  };
}
