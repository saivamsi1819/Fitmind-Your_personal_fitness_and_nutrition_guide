import {
  DocumentItem,
  PassageItem,
  RetrievalResult,
  DenseRetrievalResult,
  DenseIndexState,
} from './types';
import { TfIdfCorpusIndex, TfIdfSnapshot } from './tfidf';
import { DenseEmbeddingIndex } from './denseEmbeddings';
import preindexedRaw from './preindexedData.json';

const STORAGE_KEY = 'fitmind_user_uploaded_documents';
const BUILTIN_ENABLED_KEY = 'fitmind_builtin_documents_enabled';

interface PreindexedBundle {
  version: number;
  generatedAt: string;
  modelId: string;
  embeddingDimension: number;
  documents: DocumentItem[];
  tfidfSnapshot: TfIdfSnapshot;
  denseEmbeddingsBase64: Record<string, string>;
}

const PREINDEXED_BUNDLE = preindexedRaw as unknown as PreindexedBundle;
const BUILT_IN_DOC_IDS = new Set(PREINDEXED_BUNDLE.documents.map((d) => d.id));

class DocumentLibraryManager {
  private documents: DocumentItem[] = [];
  private builtInsEnabled = false;
  private dismissedBuiltInIds: Set<string> = new Set();
  private index: TfIdfCorpusIndex;
  private denseIndex: DenseEmbeddingIndex;
  private listeners: Array<() => void> = [];

  constructor() {
    this.index = new TfIdfCorpusIndex();
    this.denseIndex = new DenseEmbeddingIndex();
    this.initialize();
  }

  private getBuiltInDocuments(): DocumentItem[] {
    if (!this.builtInsEnabled) return [];
    return PREINDEXED_BUNDLE.documents.filter((doc) => !this.dismissedBuiltInIds.has(doc.id));
  }

  private isBrowserStorageAvailable(): boolean {
    return typeof sessionStorage !== 'undefined';
  }

  private initialize(): void {
    let userUploadedDocs: DocumentItem[] = [];

    if (this.isBrowserStorageAvailable()) {
      try {
        this.builtInsEnabled = sessionStorage.getItem(BUILTIN_ENABLED_KEY) === 'true';
      } catch {
        this.builtInsEnabled = false;
      }

      try {
        const saved = sessionStorage.getItem(STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed)) {
            userUploadedDocs = parsed.filter((doc) => doc && !doc.isBuiltIn);
          }
        }
      } catch (e) {
        console.warn('Could not restore user-uploaded documents from session storage:', e);
        userUploadedDocs = [];
      }
    }

    // Start clean by default with zero pre-loaded built-in guides unless explicitly enabled by user
    this.documents = [...this.getBuiltInDocuments(), ...userUploadedDocs];
    this.rebuildIndex(this.builtInsEnabled && userUploadedDocs.length === 0 && this.dismissedBuiltInIds.size === 0);
  }

  private saveToStorage(): void {
    if (!this.isBrowserStorageAvailable()) return;

    try {
      // Store ONLY user-uploaded documents and opt-in flag in sessionStorage
      const userDocs = this.documents.filter((doc) => !doc.isBuiltIn);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(userDocs));
      sessionStorage.setItem(BUILTIN_ENABLED_KEY, this.builtInsEnabled ? 'true' : 'false');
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

  public getBuiltInDocumentCount(): number {
    return PREINDEXED_BUNDLE.documents.length;
  }

  public hasMissingBuiltInDocuments(): boolean {
    return PREINDEXED_BUNDLE.documents.some(
      (builtIn) => !this.documents.some((active) => active.id === builtIn.id)
    );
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
    this.documents = this.documents.filter((d) => d.id !== doc.id);
    this.documents.push(doc);
    this.saveToStorage();
    this.rebuildIndex(false);
    this.notify();
  }

  public removeDocument(id: string): void {
    if (BUILT_IN_DOC_IDS.has(id)) {
      this.dismissedBuiltInIds.add(id);
    }
    this.documents = this.documents.filter((d) => d.id !== id);
    this.saveToStorage();
    this.rebuildIndex(false);
    this.notify();
  }

  /**
   * Clears only user-uploaded files while preserving the 5 pre-indexed built-in knowledge guides.
   */
  public clearUserUploadedDocuments(): void {
    this.documents = this.documents.filter((d) => Boolean(d.isBuiltIn));
    this.saveToStorage();
    const canUseSnapshot =
      this.dismissedBuiltInIds.size === 0 && this.documents.length === PREINDEXED_BUNDLE.documents.length;
    this.rebuildIndex(canUseSnapshot);
    this.notify();
  }

  /**
   * Loads the 5 pre-indexed sample guides on user request during the session.
   */
  public restoreBuiltInDocuments(): void {
    this.builtInsEnabled = true;
    this.dismissedBuiltInIds.clear();
    const userDocs = this.documents.filter((d) => !d.isBuiltIn);
    this.documents = [...PREINDEXED_BUNDLE.documents, ...userDocs];
    this.saveToStorage();
    this.rebuildIndex(userDocs.length === 0);
    this.notify();
  }

  public clearAllDocuments(): void {
    this.builtInsEnabled = false;
    PREINDEXED_BUNDLE.documents.forEach((doc) => this.dismissedBuiltInIds.add(doc.id));
    this.documents = [];
    this.saveToStorage();
    this.rebuildIndex(false);
    this.notify();
  }

  public rebuildIndex(usePrecomputedTfIdfSnapshot: boolean = false): void {
    const passages = this.getAllPassages();

    // 1. Hydrate pre-computed TF-IDF snapshot when running exact built-in corpus, else rebuild synchronously
    if (
      usePrecomputedTfIdfSnapshot &&
      PREINDEXED_BUNDLE.tfidfSnapshot &&
      passages.length === PREINDEXED_BUNDLE.tfidfSnapshot.totalPassages
    ) {
      this.index.importSnapshot(PREINDEXED_BUNDLE.tfidfSnapshot, passages);
    } else {
      this.index.buildIndex(passages);
    }

    // 2. Hydrate pre-computed 384-dim dense embeddings for active built-in passages & prune stale entries
    this.denseIndex.prunePassagesNotIn(passages);
    if (passages.length > 0) {
      this.denseIndex.loadPrecomputedEmbeddings(
        passages,
        PREINDEXED_BUNDLE.denseEmbeddingsBase64
      );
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
    this.builtInsEnabled = false;
    this.dismissedBuiltInIds.clear();
    this.documents = [];
    this.saveToStorage();
    this.rebuildIndex(false);
    this.notify();
  }
}

// Global singleton instance
export const documentLibrary = new DocumentLibraryManager();
