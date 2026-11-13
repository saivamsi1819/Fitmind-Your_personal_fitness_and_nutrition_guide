import * as pdfjsLib from 'pdfjs-dist';
import { DocumentFileType } from './types';

// Configure worker locally via Vite asset URL so PDF uploads work without external CDN dependency
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
    'pdfjs-dist/build/pdf.worker.min.mjs',
    import.meta.url
  ).toString();
}

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ExtractedDocumentData {
  title: string;
  filename: string;
  fileType: DocumentFileType;
  sizeBytes: number;
  pages: ExtractedPage[];
  pageCount: number;
  rawText: string;
}

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const MAX_PAGES = 30; // 30 pages limit to avoid memory exhaustion
const ALLOWED_EXTENSIONS = ['.pdf', '.txt', '.md'];

/**
 * Sanitizes unsafe filenames to prevent path traversal or injection.
 */
export function sanitizeFilename(filename: string): string {
  return filename
    .replace(/^.*[\\\/]/, '') // Strip paths
    .replace(/[^a-zA-Z0-9._\-\s]/g, '') // Strip unsafe chars
    .replace(/\.{2,}/g, '.') // Prevent path traversal (..)
    .trim()
    .slice(0, 100);
}

/**
 * Validates uploaded file size and extension.
 */
export function validateFile(file: File): { isValid: boolean; error?: string; fileType?: DocumentFileType } {
  if (!file) {
    return { isValid: false, error: 'No file provided.' };
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      isValid: false,
      error: `File size (${(file.size / (1024 * 1024)).toFixed(1)} MB) exceeds the maximum limit of 10 MB.`,
    };
  }

  const nameLower = file.name.toLowerCase();
  let fileType: DocumentFileType | undefined;

  if (nameLower.endsWith('.pdf')) {
    fileType = 'pdf';
  } else if (nameLower.endsWith('.txt')) {
    fileType = 'txt';
  } else if (nameLower.endsWith('.md')) {
    fileType = 'md';
  } else {
    return {
      isValid: false,
      error: `Unsupported file type. Please upload a PDF, TXT, or MD document.`,
    };
  }

  return { isValid: true, fileType };
}

/**
 * Extracts plain text from TXT or MD files.
 */
async function extractTextFromPlainFile(file: File, fileType: DocumentFileType): Promise<ExtractedDocumentData> {
  const text = await file.text();
  const cleanFilename = sanitizeFilename(file.name);
  const title = cleanFilename.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ');

  if (!text || !text.trim()) {
    throw new Error('The uploaded document is completely empty.');
  }

  // Treat plain text as single page or split by form feed / major section headers
  const pages: ExtractedPage[] = [];
  const sections = text.split(/(?:\n\s*---+\s*\n|\f)/);

  if (sections.length > 1) {
    sections.forEach((sec, idx) => {
      if (sec.trim()) {
        pages.push({ pageNumber: idx + 1, text: sec.trim() });
      }
    });
  } else {
    pages.push({ pageNumber: 1, text: text.trim() });
  }

  return {
    title,
    filename: cleanFilename,
    fileType,
    sizeBytes: file.size,
    pages,
    pageCount: pages.length,
    rawText: text,
  };
}

/**
 * Extracts page-by-page text from PDF files using pdfjs-dist.
 */
async function extractTextFromPdf(file: File): Promise<ExtractedDocumentData> {
  const arrayBuffer = await file.arrayBuffer();
  const cleanFilename = sanitizeFilename(file.name);
  const title = cleanFilename.replace(/\.pdf$/i, '').replace(/[_-]+/g, ' ');

  let pdfDoc: pdfjsLib.PDFDocumentProxy;
  try {
    const loadingTask = pdfjsLib.getDocument({
      data: new Uint8Array(arrayBuffer),
      useWorkerFetch: false,
      useSystemFonts: true,
    });
    pdfDoc = await loadingTask.promise;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    throw new Error(`Failed to read PDF document structure: ${msg}`);
  }

  const numPages = pdfDoc.numPages;
  if (numPages === 0) {
    throw new Error('The PDF file contains 0 pages.');
  }

  if (numPages > MAX_PAGES) {
    throw new Error(
      `PDF has ${numPages} pages, exceeding the 30-page limit for local in-browser processing. Please upload an excerpt or shorter guide.`
    );
  }

  const pages: ExtractedPage[] = [];
  let totalExtractedLength = 0;

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (pageText) {
      pages.push({ pageNumber: pageNum, text: pageText });
      totalExtractedLength += pageText.length;
    }
  }

  // Gracefully handle scanned PDFs without OCR or text layer
  if (totalExtractedLength < 30) {
    throw new Error(
      'This PDF appears to be a scanned image or lacks an extractable text layer. FitMind requires text-based PDF documents.'
    );
  }

  const rawText = pages.map((p) => `--- Page ${p.pageNumber} ---\n${p.text}`).join('\n\n');

  return {
    title,
    filename: cleanFilename,
    fileType: 'pdf',
    sizeBytes: file.size,
    pages,
    pageCount: pages.length,
    rawText,
  };
}

/**
 * Universal document extraction dispatcher.
 */
export async function extractDocument(file: File): Promise<ExtractedDocumentData> {
  const validation = validateFile(file);
  if (!validation.isValid || !validation.fileType) {
    throw new Error(validation.error || 'Invalid file.');
  }

  if (validation.fileType === 'pdf') {
    return await extractTextFromPdf(file);
  } else {
    return await extractTextFromPlainFile(file, validation.fileType);
  }
}
