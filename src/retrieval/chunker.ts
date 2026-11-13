import { ExtractedDocumentData } from './extractor';
import { PassageItem } from './types';

const TARGET_CHUNK_WORDS = 180;
const MIN_CHUNK_WORDS = 40;
const OVERLAP_WORDS = 30;

/**
 * Normalizes text while removing extra whitespace and extraction artifacts.
 */
export function cleanPassageText(text: string): string {
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove non-printable control chars
    .replace(/-\s*\n\s*/g, '') // Rejoin hyphenated line breaks
    .replace(/[\r\n]+/g, ' ') // Flatten newlines into single spaces
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Splits document pages into coherent, bounded passages preserving page numbers.
 */
export function chunkDocument(docData: ExtractedDocumentData, docId: string): PassageItem[] {
  const passages: PassageItem[] = [];
  let passageIndex = 0;

  for (const page of docData.pages) {
    const cleanedText = cleanPassageText(page.text);
    if (!cleanedText) continue;

    // Split page into sentences
    const sentences = cleanedText.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [cleanedText];

    let currentSentences: string[] = [];
    let currentWordCount = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim();
      if (!sentence) continue;

      const wordsInSentence = sentence.split(/\s+/).length;
      currentSentences.push(sentence);
      currentWordCount += wordsInSentence;

      // If we've reached target word count and have minimum size, produce a chunk
      if (currentWordCount >= TARGET_CHUNK_WORDS) {
        const chunkText = currentSentences.join(' ').trim();
        passages.push({
          id: `${docId}-p${page.pageNumber}-${passageIndex++}`,
          docId,
          docTitle: docData.title,
          pageNumber: page.pageNumber,
          passageIndex,
          text: chunkText,
          cleanText: chunkText.toLowerCase(),
          wordCount: currentWordCount,
        });

        // Retain last sentence(s) for overlap
        const lastSent = currentSentences[currentSentences.length - 1];
        const lastSentWords = lastSent.split(/\s+/).length;

        if (lastSentWords <= OVERLAP_WORDS && currentSentences.length > 1) {
          currentSentences = [lastSent];
          currentWordCount = lastSentWords;
        } else {
          currentSentences = [];
          currentWordCount = 0;
        }
      }
    }

    // Flush remaining sentences on this page
    if (currentSentences.length > 0) {
      const chunkText = currentSentences.join(' ').trim();
      const wordCount = chunkText.split(/\s+/).length;

      // If too short and we already have a passage from this page, merge with previous
      if (wordCount < MIN_CHUNK_WORDS && passages.length > 0 && passages[passages.length - 1].pageNumber === page.pageNumber) {
        const prev = passages[passages.length - 1];
        prev.text = `${prev.text} ${chunkText}`;
        prev.cleanText = prev.text.toLowerCase();
        prev.wordCount += wordCount;
      } else {
        passages.push({
          id: `${docId}-p${page.pageNumber}-${passageIndex++}`,
          docId,
          docTitle: docData.title,
          pageNumber: page.pageNumber,
          passageIndex,
          text: chunkText,
          cleanText: chunkText.toLowerCase(),
          wordCount,
        });
      }
    }
  }

  return passages;
}
