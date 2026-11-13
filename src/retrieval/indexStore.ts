import {
  DocumentItem,
  PassageItem,
  RetrievalResult,
  DenseRetrievalResult,
  DenseIndexState,
} from './types';
import { TfIdfCorpusIndex } from './tfidf';
import { DenseEmbeddingIndex } from './denseEmbeddings';

const STORAGE_KEY = 'fitmind_user_uploaded_documents';

class DocumentLibraryManager {
  private documents: DocumentItem[] = [];
  private index: TfIdfCorpusIndex;
  private denseIndex: DenseEmbeddingIndex;
  private listeners: Array<() => void> = [];

  constructor() {
    this.index = new TfIdfCorpusIndex();
    this.denseIndex = new DenseEmbeddingIndex();
    this.initialize();
  }

  private initialize(): void {
    // Only restore user-uploaded documents from session storage; start clean with 0 files
    try {
      const saved = sessionStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          this.documents = parsed;
        }
      }
    } catch (e) {
      console.warn('Could not restore documents from session storage:', e);
      this.documents = [];
    }
    this.rebuildIndex();
  }

  private saveToStorage(): void {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.documents));
    } catch (e) {
      console.warn('Session storage quota exceeded for documents:', e);
    }
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  public subscribeDenseState(listener: (state: DenseIndexState) => void): () => void {
    return this.denseIndex.subscribe(listener);
  }

  public getDenseState(): DenseIndexState {
    return this.denseIndex.getState();
  }

  private notify(): void {
    this.listeners.forEach((l) => l());
  }

  public getAllDocuments(): DocumentItem[] {
    return [...this.documents];
  }

  public getDocumentById(id: string): DocumentItem | undefined {
    return this.documents.find((d) => d.id === id);
  }

  public getAllPassages(): PassageItem[] {
    const allPassages: PassageItem[] = [];
    for (const doc of this.documents) {
      if (doc.status === 'ready') {
        allPassages.push(...doc.passages);
      }
    }
    return allPassages;
  }

  public addDocument(doc: DocumentItem): void {
    // Replace any document with the same id
    this.documents = this.documents.filter((d) => d.id !== doc.id);
    this.documents.push(doc);
    this.saveToStorage();
    this.rebuildIndex();
    this.notify();
  }

  public removeDocument(id: string): void {
    this.documents = this.documents.filter((d) => d.id !== id);
    this.saveToStorage();
    this.rebuildIndex();
    this.notify();
  }

  public clearAllDocuments(): void {
    this.documents = [];
    this.saveToStorage();
    this.rebuildIndex();
    this.notify();
  }

  public rebuildIndex(): void {
    const passages = this.getAllPassages();
    // 1. Synchronous lexical TF-IDF index rebuild
    this.index.buildIndex(passages);
    // 2. Immediately prune stale dense vectors & asynchronously embed new chunks
    this.denseIndex.prunePassagesNotIn(passages);
    if (passages.length > 0) {
      void this.denseIndex.syncPassages(passages);
    } else {
      void this.denseIndex.syncPassages([]);
    }
  }

  public async retryDenseIndexing(): Promise<void> {
    this.denseIndex.resetError();
    const passages = this.getAllPassages();
    await this.denseIndex.syncPassages(passages);
  }

  /**
   * Executes synchronous lexical TF-IDF cosine similarity retrieval.
   */
  public query(
    queryString: string,
    topK: number = 4,
    relevanceThreshold: number = 0.12,
    filterDocId?: string
  ): RetrievalResult {
    const result = this.index.query(queryString, topK, relevanceThreshold, filterDocId);
    return {
      ...result,
      retrievalMethod: 'tfidf',
    };
  }

  /**
   * Executes local dense semantic embedding retrieval (all-MiniLM-L6-v2).
   */
  public async queryDense(
    queryString: string,
    topK: number = 3,
    relevanceThreshold: number = 0.25,
    filterDocId?: string
  ): Promise<DenseRetrievalResult> {
    const passages = this.getAllPassages();
    return this.denseIndex.query(queryString, passages, topK, relevanceThreshold, filterDocId);
  }

  public getIndexStats() {
    return this.index.getStats();
  }

  public resetToDefaults(): void {
    // Clear out documents and keep library clean
    this.clearAllDocuments();
  }
}

// Global singleton instance
export const documentLibrary = new DocumentLibraryManager();

