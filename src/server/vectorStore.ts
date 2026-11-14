import fs from 'fs';
import path from 'path';
import Database from 'better-sqlite3';
import * as sqliteVec from 'sqlite-vec';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { cleanPassageText } from '../retrieval/chunker';
import { TfIdfCorpusIndex } from '../retrieval/tfidf';
import {
  DocumentFileType,
  DocumentItem,
  DenseRetrievalResult,
  PassageItem,
  RankedPassage,
  RetrievalResult,
} from '../retrieval/types';
import { sanitizeTextContent } from '../utils/security';
import { embedBatch, embedText, EMBEDDING_DIM, EMBEDDING_MODEL_ID } from './localEmbedder';

export const MAX_RAG_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB (multi-hundred-page textbooks)
export const MAX_RAG_PDF_PAGES = 2000;
const FORBIDDEN_EXTENSIONS = ['.exe', '.sh', '.bat', '.cmd', '.js', '.vbs', '.py', '.php'];

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'fitmind_vectors.db');

export interface StoredDocumentSummary {
  id: string;
  title: string;
  filename: string;
  fileType: DocumentFileType;
  sizeBytes: number;
  pageCount: number;
  passageCount: number;
  uploadDate: string;
  isBuiltIn: boolean;
  publicUrl?: string;
  status: 'ready' | 'processing' | 'error';
}

export interface VectorStoreStats {
  dbPath: string;
  documentCount: number;
  passageCount: number;
  vectorDimension: number;
  modelId: string;
  backend: 'sqlite-vec';
  maxFileSizeMb: number;
  maxPdfPages: number;
}

function sanitizeFilenameLocal(filename: string): string {
  return filename
    .replace(/^.*[\\\/]/, '')
    .replace(/[^a-zA-Z0-9._\-\s]/g, '')
    .replace(/\.{2,}/g, '.')
    .trim()
    .slice(0, 120);
}

function toVecBuffer(vec: Float32Array): Buffer {
  return Buffer.from(vec.buffer, vec.byteOffset, vec.byteLength);
}

function chunkExtractedPages(
  pages: Array<{ pageNumber: number; text: string }>,
  docId: string,
  docTitle: string
): PassageItem[] {
  const TARGET_CHUNK_WORDS = 180;
  const MIN_CHUNK_WORDS = 40;
  const OVERLAP_WORDS = 30;
  const passages: PassageItem[] = [];
  let passageIndex = 0;

  for (const page of pages) {
    const cleanedText = cleanPassageText(sanitizeTextContent(page.text));
    if (!cleanedText) continue;

    const sentences = cleanedText.match(/[^.!?]+[.!?]+(?:\s+|$)|[^.!?]+$/g) || [cleanedText];
    let currentSentences: string[] = [];
    let currentWordCount = 0;

    for (let i = 0; i < sentences.length; i++) {
      const sentence = sentences[i].trim();
      if (!sentence) continue;

      const wordsInSentence = sentence.split(/\s+/).length;
      currentSentences.push(sentence);
      currentWordCount += wordsInSentence;

      if (currentWordCount >= TARGET_CHUNK_WORDS) {
        const chunkText = currentSentences.join(' ').trim();
        passages.push({
          id: `${docId}-p${page.pageNumber}-${passageIndex++}`,
          docId,
          docTitle,
          pageNumber: page.pageNumber,
          passageIndex,
          text: chunkText,
          cleanText: chunkText.toLowerCase(),
          wordCount: currentWordCount,
        });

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

    if (currentSentences.length > 0) {
      const chunkText = currentSentences.join(' ').trim();
      const wordCount = chunkText.split(/\s+/).length;

      if (
        wordCount < MIN_CHUNK_WORDS &&
        passages.length > 0 &&
        passages[passages.length - 1].pageNumber === page.pageNumber
      ) {
        const prev = passages[passages.length - 1];
        prev.text = `${prev.text} ${chunkText}`;
        prev.cleanText = prev.text.toLowerCase();
        prev.wordCount += wordCount;
      } else {
        passages.push({
          id: `${docId}-p${page.pageNumber}-${passageIndex++}`,
          docId,
          docTitle,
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

class SqliteVectorStore {
  private db: Database.Database;

  constructor() {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    this.db = new Database(DB_PATH);
    this.db.pragma('journal_mode = WAL');
    this.db.pragma('foreign_keys = ON');
    sqliteVec.load(this.db);

    this.initSchema();
  }

  private initSchema(): void {
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS documents (
        id TEXT PRIMARY KEY,
        title TEXT NOT NULL,
        filename TEXT NOT NULL,
        file_type TEXT NOT NULL,
        size_bytes INTEGER NOT NULL,
        page_count INTEGER NOT NULL,
        passage_count INTEGER NOT NULL,
        upload_date TEXT NOT NULL,
        is_built_in INTEGER NOT NULL DEFAULT 0,
        public_url TEXT,
        status TEXT NOT NULL DEFAULT 'ready'
      );

      CREATE TABLE IF NOT EXISTS passages (
        id TEXT PRIMARY KEY,
        doc_id TEXT NOT NULL,
        doc_title TEXT NOT NULL,
        page_number INTEGER NOT NULL,
        passage_index INTEGER NOT NULL,
        text TEXT NOT NULL,
        clean_text TEXT NOT NULL,
        word_count INTEGER NOT NULL,
        FOREIGN KEY (doc_id) REFERENCES documents(id) ON DELETE CASCADE
      );

      CREATE INDEX IF NOT EXISTS idx_passages_doc_id ON passages(doc_id);
      CREATE INDEX IF NOT EXISTS idx_passages_doc_page ON passages(doc_id, page_number);

      CREATE VIRTUAL TABLE IF NOT EXISTS passage_vectors USING vec0(
        passage_rowid INTEGER PRIMARY KEY,
        embedding float[${EMBEDDING_DIM}] distance_metric=cosine
      );
    `);
  }

  public getStats(): VectorStoreStats {
    const docRow = this.db.prepare('SELECT COUNT(*) AS cnt FROM documents WHERE status = ?').get('ready') as {
      cnt: number;
    };
    const passRow = this.db.prepare('SELECT COUNT(*) AS cnt FROM passages').get() as { cnt: number };

    return {
      dbPath: DB_PATH,
      documentCount: docRow?.cnt || 0,
      passageCount: passRow?.cnt || 0,
      vectorDimension: EMBEDDING_DIM,
      modelId: EMBEDDING_MODEL_ID,
      backend: 'sqlite-vec',
      maxFileSizeMb: MAX_RAG_FILE_SIZE_BYTES / (1024 * 1024),
      maxPdfPages: MAX_RAG_PDF_PAGES,
    };
  }

  public listDocuments(): StoredDocumentSummary[] {
    const rows = this.db
      .prepare(
        `SELECT id, title, filename, file_type, size_bytes, page_count, passage_count, upload_date, is_built_in, public_url, status
         FROM documents
         ORDER BY upload_date DESC`
      )
      .all() as Array<{
      id: string;
      title: string;
      filename: string;
      file_type: string;
      size_bytes: number;
      page_count: number;
      passage_count: number;
      upload_date: string;
      is_built_in: number;
      public_url: string | null;
      status: string;
    }>;

    return rows.map((r) => ({
      id: r.id,
      title: r.title,
      filename: r.filename,
      fileType: r.file_type as DocumentFileType,
      sizeBytes: r.size_bytes,
      pageCount: r.page_count,
      passageCount: r.passage_count,
      uploadDate: r.upload_date,
      isBuiltIn: Boolean(r.is_built_in),
      ...(r.public_url ? { publicUrl: r.public_url } : {}),
      status: r.status as 'ready' | 'processing' | 'error',
    }));
  }

  public getDocumentPreview(
    id: string,
    maxPassages: number = 120
  ): { document: StoredDocumentSummary; previewText: string; truncated: boolean } | null {
    const row = this.db
      .prepare(
        `SELECT id, title, filename, file_type, size_bytes, page_count, passage_count, upload_date, is_built_in, public_url, status
         FROM documents WHERE id = ?`
      )
      .get(id) as
      | {
          id: string;
          title: string;
          filename: string;
          file_type: string;
          size_bytes: number;
          page_count: number;
          passage_count: number;
          upload_date: string;
          is_built_in: number;
          public_url: string | null;
          status: string;
        }
      | undefined;

    if (!row) return null;

    const passageRows = this.db
      .prepare(
        `SELECT page_number, text FROM passages WHERE doc_id = ? ORDER BY passage_index ASC LIMIT ?`
      )
      .all(id, maxPassages) as Array<{ page_number: number; text: string }>;

    const previewText = passageRows
      .map((p) => `[Page ${p.page_number}] ${p.text}`)
      .join('\n\n');

    return {
      document: {
        id: row.id,
        title: row.title,
        filename: row.filename,
        fileType: row.file_type as DocumentFileType,
        sizeBytes: row.size_bytes,
        pageCount: row.page_count,
        passageCount: row.passage_count,
        uploadDate: row.upload_date,
        isBuiltIn: Boolean(row.is_built_in),
        ...(row.public_url ? { publicUrl: row.public_url } : {}),
        status: row.status as 'ready' | 'processing' | 'error',
      },
      previewText,
      truncated: row.passage_count > maxPassages,
    };
  }

  public deleteDocument(id: string): boolean {
    const deleteTx = this.db.transaction((docId: string) => {
      const rowIds = this.db
        .prepare('SELECT rowid FROM passages WHERE doc_id = ?')
        .all(docId) as Array<{ rowid: number | bigint }>;

      const delVec = this.db.prepare('DELETE FROM passage_vectors WHERE passage_rowid = ?');
      for (const r of rowIds) {
        delVec.run(BigInt(r.rowid));
      }

      const info = this.db.prepare('DELETE FROM documents WHERE id = ?').run(docId);
      return info.changes > 0;
    });

    return deleteTx(id);
  }

  public clearDocuments(onlyCustom: boolean = false): number {
    const clearTx = this.db.transaction(() => {
      if (!onlyCustom) {
        this.db.exec('DELETE FROM passage_vectors');
        const info = this.db.prepare('DELETE FROM documents').run();
        return info.changes;
      }

      const customDocs = this.db
        .prepare('SELECT id FROM documents WHERE is_built_in = 0')
        .all() as Array<{ id: string }>;

      let removed = 0;
      for (const doc of customDocs) {
        if (this.deleteDocument(doc.id)) removed++;
      }
      return removed;
    });

    return clearTx();
  }

  private insertDocumentWithVectors(doc: Omit<DocumentItem, 'passages' | 'rawText'>, passages: PassageItem[], vectors: Float32Array[]): void {
    const insertDoc = this.db.prepare(`
      INSERT OR REPLACE INTO documents (
        id, title, filename, file_type, size_bytes, page_count, passage_count, upload_date, is_built_in, public_url, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertPassage = this.db.prepare(`
      INSERT INTO passages (
        id, doc_id, doc_title, page_number, passage_index, text, clean_text, word_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const insertVector = this.db.prepare(`
      INSERT INTO passage_vectors (passage_rowid, embedding) VALUES (?, ?)
    `);

    const tx = this.db.transaction(() => {
      // Remove any pre-existing vectors if replacing
      const oldRowIds = this.db
        .prepare('SELECT rowid FROM passages WHERE doc_id = ?')
        .all(doc.id) as Array<{ rowid: number | bigint }>;
      const delVec = this.db.prepare('DELETE FROM passage_vectors WHERE passage_rowid = ?');
      for (const r of oldRowIds) {
        delVec.run(BigInt(r.rowid));
      }
      this.db.prepare('DELETE FROM passages WHERE doc_id = ?').run(doc.id);

      insertDoc.run(
        doc.id,
        doc.title,
        doc.filename,
        doc.fileType,
        doc.sizeBytes,
        doc.pageCount,
        passages.length,
        doc.uploadDate,
        doc.isBuiltIn ? 1 : 0,
        doc.publicUrl || null,
        'ready'
      );

      for (let i = 0; i < passages.length; i++) {
        const p = passages[i];
        const info = insertPassage.run(
          p.id,
          doc.id,
          p.docTitle,
          p.pageNumber,
          p.passageIndex,
          p.text,
          p.cleanText,
          p.wordCount
        );
        insertVector.run(BigInt(info.lastInsertRowid), toVecBuffer(vectors[i]));
      }
    });

    tx();
  }

  /**
   * Parses PDF / TXT / MD buffer (supporting multi-hundred-page textbooks up to 100 MB / 2,000 pages),
   * chunks into overlapping passages with page citations, embeds via local Xenova/all-MiniLM-L6-v2,
   * and persists documents + passages + 384-d vectors in SQLite + sqlite-vec.
   */
  public async ingestDocumentBuffer(params: {
    buffer: Buffer;
    originalFilename: string;
  }): Promise<{ document: StoredDocumentSummary; ingestionLatencyMs: number }> {
    const start = Date.now();
    const { buffer, originalFilename } = params;

    if (!originalFilename || !buffer || buffer.byteLength === 0) {
      throw new Error('Uploaded file is empty.');
    }

    if (originalFilename.includes('../') || originalFilename.includes('..\\')) {
      throw new Error('Path traversal sequences (..) in filename are rejected.');
    }

    const nameLower = originalFilename.toLowerCase();
    for (const ext of FORBIDDEN_EXTENSIONS) {
      if (nameLower.endsWith(ext)) {
        throw new Error(`Executable file extension "${ext}" is strictly forbidden.`);
      }
    }

    if (buffer.byteLength > MAX_RAG_FILE_SIZE_BYTES) {
      throw new Error(
        `File size (${(buffer.byteLength / (1024 * 1024)).toFixed(1)} MB) exceeds the 100 MB limit.`
      );
    }

    let fileType: DocumentFileType;
    if (nameLower.endsWith('.pdf')) {
      fileType = 'pdf';
    } else if (nameLower.endsWith('.txt')) {
      fileType = 'txt';
    } else if (nameLower.endsWith('.md')) {
      fileType = 'md';
    } else {
      throw new Error('Unsupported file type. Please upload a PDF, TXT, or MD document.');
    }

    const cleanFilename = sanitizeFilenameLocal(originalFilename);
    const title =
      cleanFilename
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .trim() || 'Uploaded Textbook';

    const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const extractedPages: Array<{ pageNumber: number; text: string }> = [];
    let reportedPageCount = 0;

    if (fileType === 'pdf') {
      let pdfDoc: Awaited<ReturnType<typeof pdfjs.getDocument>['promise']> | null = null;
      try {
        const loadingTask = pdfjs.getDocument({
          data: new Uint8Array(buffer),
          verbosity: 0,
        });
        pdfDoc = await loadingTask.promise;
        reportedPageCount = pdfDoc.numPages;

        if (reportedPageCount === 0) {
          throw new Error('The PDF file contains 0 pages.');
        }

        if (reportedPageCount > MAX_RAG_PDF_PAGES) {
          throw new Error(
            `PDF has ${reportedPageCount} pages, exceeding the ${MAX_RAG_PDF_PAGES}-page ceiling.`
          );
        }

        let totalExtractedChars = 0;
        for (let pageNum = 1; pageNum <= reportedPageCount; pageNum++) {
          const page = await pdfDoc.getPage(pageNum);
          const textContent = await page.getTextContent();
          const pageText = textContent.items
            .map((item: any) => ('str' in item ? item.str : ''))
            .join(' ')
            .replace(/\s+/g, ' ')
            .trim();

          if (pageText) {
            extractedPages.push({ pageNumber: pageNum, text: pageText });
            totalExtractedChars += pageText.length;
          }
        }

        if (totalExtractedChars < 30) {
          throw new Error(
            'This PDF appears to be a scanned image or lacks an extractable text layer. FitMind requires text-based PDF documents.'
          );
        }
      } finally {
        const cleanupDoc = pdfDoc as { destroy?: () => Promise<void> } | null;
        if (cleanupDoc && typeof cleanupDoc.destroy === 'function') {
          await cleanupDoc.destroy().catch(() => {});
        }
      }
    } else {
      const text = buffer.toString('utf8');
      if (!text || !text.trim()) {
        throw new Error('The uploaded document is completely empty.');
      }

      const explicitSections = text.split(/(?:\n\s*---+\s*\n|\f)/).filter((s) => s.trim().length > 0);
      if (explicitSections.length > 1) {
        explicitSections.forEach((sec, idx) => {
          extractedPages.push({ pageNumber: idx + 1, text: sec.trim() });
        });
      } else {
        // For huge plain-text textbooks without explicit page breaks, partition every ~320 words into numbered pages
        const words = text.trim().split(/\s+/);
        const WORDS_PER_VIRTUAL_PAGE = 320;
        if (words.length <= WORDS_PER_VIRTUAL_PAGE * 1.5) {
          extractedPages.push({ pageNumber: 1, text: text.trim() });
        } else {
          let pageNum = 1;
          for (let i = 0; i < words.length; i += WORDS_PER_VIRTUAL_PAGE) {
            extractedPages.push({
              pageNumber: pageNum++,
              text: words.slice(i, i + WORDS_PER_VIRTUAL_PAGE).join(' '),
            });
          }
        }
      }
      reportedPageCount = extractedPages.length;
    }

    const passages = chunkExtractedPages(extractedPages, docId, title);
    if (passages.length === 0) {
      throw new Error('No readable text passages could be extracted from this file.');
    }

    // Batch embed all passages locally with Xenova/all-MiniLM-L6-v2
    const vectors = await embedBatch(
      passages.map((p) => p.text),
      32
    );

    const uploadDate = new Date().toISOString();
    const docMeta = {
      id: docId,
      title,
      filename: cleanFilename,
      fileType,
      sizeBytes: buffer.byteLength,
      pageCount: reportedPageCount || extractedPages.length,
      passageCount: passages.length,
      uploadDate,
      isBuiltIn: false,
      status: 'ready' as const,
    };

    this.insertDocumentWithVectors(docMeta, passages, vectors);

    return {
      document: docMeta,
      ingestionLatencyMs: Date.now() - start,
    };
  }

  /**
   * Loads the 5 pre-indexed sample fitness/nutrition guides on explicit user request
   * using their pre-computed 384-d embeddings from src/retrieval/preindexedData.json (<50 ms).
   */
  public loadSampleDocuments(): { loadedCount: number; documents: StoredDocumentSummary[] } {
    const preindexedPath = path.resolve(process.cwd(), 'src/retrieval/preindexedData.json');
    if (!fs.existsSync(preindexedPath)) {
      throw new Error('Pre-indexed sample bundle is unavailable on disk.');
    }

    const raw = JSON.parse(fs.readFileSync(preindexedPath, 'utf8')) as {
      documents: DocumentItem[];
      denseEmbeddingsBase64: Record<string, string>;
    };

    const existingIds = new Set(this.listDocuments().map((d) => d.id));
    let loadedCount = 0;

    for (const doc of raw.documents) {
      if (existingIds.has(doc.id)) continue;

      const vectors: Float32Array[] = doc.passages.map((p) => {
        const b64 = raw.denseEmbeddingsBase64[p.id];
        const buf = Buffer.from(b64, 'base64');
        return new Float32Array(
          buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)
        );
      });

      this.insertDocumentWithVectors(
        {
          id: doc.id,
          title: doc.title,
          filename: doc.filename,
          fileType: doc.fileType,
          sizeBytes: doc.sizeBytes,
          pageCount: doc.pageCount,
          passageCount: doc.passageCount,
          uploadDate: doc.uploadDate,
          isBuiltIn: true,
          publicUrl: doc.publicUrl,
          status: 'ready',
        },
        doc.passages,
        vectors
      );
      loadedCount++;
    }

    return {
      loadedCount,
      documents: this.listDocuments(),
    };
  }

  /**
   * Executes persistent cosine KNN vector retrieval via SQLite + sqlite-vec.
   */
  public async searchVectors(
    query: string,
    options?: {
      topK?: number;
      relevanceThreshold?: number;
      filterDocId?: string;
    }
  ): Promise<DenseRetrievalResult> {
    const startTime = performance.now();
    const topK = Math.max(1, Math.min(20, options?.topK ?? 4));
    const relevanceThreshold = options?.relevanceThreshold ?? 0.25;
    const filterDocId = options?.filterDocId;

    const stats = this.getStats();
    const trimmed = query.trim();

    if (!trimmed || stats.passageCount === 0) {
      return {
        query,
        queryTerms: [],
        totalDocsSearched: stats.documentCount,
        totalPassagesSearched: stats.passageCount,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: 0,
        retrievedAt: new Date().toISOString(),
        retrievalMethod: 'dense',
        modelId: EMBEDDING_MODEL_ID,
        embeddingDimension: EMBEDDING_DIM,
        backend: 'sqlite-vec',
      };
    }

    const queryVec = await embedText(trimmed);
    const queryBuf = toVecBuffer(queryVec);

    let scopedPassagesCount = stats.passageCount;
    let scopedDocsCount = stats.documentCount;
    if (filterDocId) {
      const cntRow = this.db
        .prepare('SELECT COUNT(*) AS cnt FROM passages WHERE doc_id = ?')
        .get(filterDocId) as { cnt: number };
      scopedPassagesCount = cntRow?.cnt || 0;
      scopedDocsCount = scopedPassagesCount > 0 ? 1 : 0;
    }

    if (scopedPassagesCount === 0) {
      return {
        query,
        queryTerms: [],
        totalDocsSearched: 0,
        totalPassagesSearched: 0,
        rankedPassages: [],
        topScore: 0,
        isBelowThreshold: true,
        relevanceThreshold,
        retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
        retrievedAt: new Date().toISOString(),
        retrievalMethod: 'dense',
        modelId: EMBEDDING_MODEL_ID,
        embeddingDimension: EMBEDDING_DIM,
        backend: 'sqlite-vec',
      };
    }

    interface KnnRow {
      passage_rowid: number | bigint;
      distance: number;
      id: string;
      doc_id: string;
      doc_title: string;
      page_number: number;
      passage_index: number;
      text: string;
      clean_text: string;
      word_count: number;
    }

    let rows: KnnRow[] = [];

    if (filterDocId) {
      // Request all KNN distances so filtering by doc_id never loses relevant hits
      rows = this.db
        .prepare(
          `WITH knn AS (
             SELECT passage_rowid, distance
             FROM passage_vectors
             WHERE embedding MATCH ? AND k = ?
           )
           SELECT knn.passage_rowid, knn.distance, p.id, p.doc_id, p.doc_title, p.page_number, p.passage_index, p.text, p.clean_text, p.word_count
           FROM knn
           JOIN passages p ON p.rowid = knn.passage_rowid
           WHERE p.doc_id = ?
           ORDER BY knn.distance ASC
           LIMIT ?`
        )
        .all(queryBuf, stats.passageCount, filterDocId, topK) as KnnRow[];
    } else {
      const k = Math.min(topK, stats.passageCount);
      rows = this.db
        .prepare(
          `WITH knn AS (
             SELECT passage_rowid, distance
             FROM passage_vectors
             WHERE embedding MATCH ? AND k = ?
           )
           SELECT knn.passage_rowid, knn.distance, p.id, p.doc_id, p.doc_title, p.page_number, p.passage_index, p.text, p.clean_text, p.word_count
           FROM knn
           JOIN passages p ON p.rowid = knn.passage_rowid
           ORDER BY knn.distance ASC`
        )
        .all(queryBuf, k) as KnnRow[];
    }

    const rankedPassages: RankedPassage[] = rows.map((row) => {
      // For L2-normalized vectors in sqlite-vec distance_metric=cosine: distance = 1 - cosineSimilarity
      const similarity = Math.max(0, Math.min(1, Math.round((1 - row.distance) * 1000) / 1000));
      return {
        passage: {
          id: row.id,
          docId: row.doc_id,
          docTitle: row.doc_title,
          pageNumber: row.page_number,
          passageIndex: row.passage_index,
          text: row.text,
          cleanText: row.clean_text,
          wordCount: row.word_count,
        },
        score: similarity,
        matchedTerms: [],
        termContributions: [],
        explanation: `SQLite sqlite-vec KNN cosine similarity: ${similarity.toFixed(3)} (${EMBEDDING_DIM}-d ${EMBEDDING_MODEL_ID})`,
      };
    });

    const topScore = rankedPassages[0]?.score ?? 0;
    const isBelowThreshold = topScore < relevanceThreshold;

    return {
      query,
      queryTerms: [],
      totalDocsSearched: scopedDocsCount,
      totalPassagesSearched: scopedPassagesCount,
      rankedPassages,
      topScore,
      isBelowThreshold,
      relevanceThreshold,
      retrievalLatencyMs: Math.round((performance.now() - startTime) * 10) / 10,
      retrievedAt: new Date().toISOString(),
      retrievalMethod: 'dense',
      modelId: EMBEDDING_MODEL_ID,
      embeddingDimension: EMBEDDING_DIM,
      backend: 'sqlite-vec',
    };
  }

  /**
   * Executes server-side TF-IDF lexical retrieval over passages stored in SQLite
   * so Library dual-retrieval comparison works seamlessly on 200+ page textbooks without sending raw corpora to the browser.
   */
  public searchLexical(
    query: string,
    options?: {
      topK?: number;
      relevanceThreshold?: number;
      filterDocId?: string;
    }
  ): RetrievalResult {
    const topK = Math.max(1, Math.min(20, options?.topK ?? 3));
    const relevanceThreshold = options?.relevanceThreshold ?? 0.12;
    const filterDocId = options?.filterDocId;

    const passageRows = (
      filterDocId
        ? this.db
            .prepare(
              `SELECT id, doc_id, doc_title, page_number, passage_index, text, clean_text, word_count
               FROM passages WHERE doc_id = ?`
            )
            .all(filterDocId)
        : this.db
            .prepare(
              `SELECT id, doc_id, doc_title, page_number, passage_index, text, clean_text, word_count
               FROM passages`
            )
            .all()
    ) as Array<{
      id: string;
      doc_id: string;
      doc_title: string;
      page_number: number;
      passage_index: number;
      text: string;
      clean_text: string;
      word_count: number;
    }>;

    const passages: PassageItem[] = passageRows.map((r) => ({
      id: r.id,
      docId: r.doc_id,
      docTitle: r.doc_title,
      pageNumber: r.page_number,
      passageIndex: r.passage_index,
      text: r.text,
      cleanText: r.clean_text,
      wordCount: r.word_count,
    }));

    const tfidfIndex = new TfIdfCorpusIndex();
    tfidfIndex.buildIndex(passages);
    const result = tfidfIndex.query(query, topK, relevanceThreshold, filterDocId);

    return {
      ...result,
      retrievalMethod: 'tfidf',
    };
  }
}

export const vectorStore = new SqliteVectorStore();
