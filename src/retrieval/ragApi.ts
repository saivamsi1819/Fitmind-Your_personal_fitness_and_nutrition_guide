import {
  DenseRetrievalResult,
  DocumentFileType,
  RetrievalResult,
} from './types';

export interface RagDocumentSummary {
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

export interface RagStoreStats {
  dbPath: string;
  documentCount: number;
  passageCount: number;
  vectorDimension: number;
  modelId: string;
  backend: 'sqlite-vec';
  maxFileSizeMb: number;
  maxPdfPages: number;
}

export async function fetchRagDocuments(): Promise<{
  documents: RagDocumentSummary[];
  stats: RagStoreStats;
}> {
  const res = await fetch('/api/rag/documents');
  if (!res.ok) {
    throw new Error('Failed to load document library from SQLite.');
  }
  return res.json();
}

export async function fetchRagDocumentPreview(id: string): Promise<{
  document: RagDocumentSummary;
  previewText: string;
  truncated: boolean;
}> {
  const res = await fetch(`/api/rag/documents/${encodeURIComponent(id)}`);
  if (!res.ok) {
    throw new Error('Failed to load document preview.');
  }
  return res.json();
}

export async function uploadRagDocument(file: File): Promise<{
  document: RagDocumentSummary;
  ingestionLatencyMs: number;
  stats: RagStoreStats;
}> {
  const formData = new FormData();
  formData.append('file', file);

  const res = await fetch('/api/rag/upload', {
    method: 'POST',
    body: formData,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to upload and vectorize document.');
  }
  return data;
}

export async function searchRagDense(
  query: string,
  options?: { topK?: number; relevanceThreshold?: number; filterDocId?: string }
): Promise<{ denseResult: DenseRetrievalResult; stats: RagStoreStats }> {
  const res = await fetch('/api/rag/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      topK: options?.topK ?? 4,
      relevanceThreshold: options?.relevanceThreshold ?? 0.25,
      filterDocId: options?.filterDocId,
      mode: 'dense',
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'SQLite vector search failed.');
  }
  return data;
}

export async function searchRagDual(
  query: string,
  options?: { topK?: number; relevanceThreshold?: number; filterDocId?: string }
): Promise<{
  denseResult: DenseRetrievalResult;
  tfidfResult: RetrievalResult;
  stats: RagStoreStats;
}> {
  const res = await fetch('/api/rag/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query,
      topK: options?.topK ?? 3,
      relevanceThreshold: options?.relevanceThreshold ?? 0.25,
      filterDocId: options?.filterDocId,
      mode: 'dual',
    }),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Dual RAG search failed.');
  }
  return data;
}

export async function loadRagSampleDocuments(): Promise<{
  loadedCount: number;
  documents: RagDocumentSummary[];
  stats: RagStoreStats;
}> {
  const res = await fetch('/api/rag/load-samples', { method: 'POST' });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to load sample documents.');
  }
  return data;
}

export async function deleteRagDocument(id: string): Promise<{
  removed: boolean;
  documents: RagDocumentSummary[];
  stats: RagStoreStats;
}> {
  const res = await fetch(`/api/rag/documents/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to delete document.');
  }
  return data;
}

export async function clearRagDocuments(scope: 'custom' | 'all' = 'custom'): Promise<{
  removedCount: number;
  documents: RagDocumentSummary[];
  stats: RagStoreStats;
}> {
  const res = await fetch(`/api/rag/documents?scope=${scope}`, {
    method: 'DELETE',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data?.error || 'Failed to clear documents.');
  }
  return data;
}
