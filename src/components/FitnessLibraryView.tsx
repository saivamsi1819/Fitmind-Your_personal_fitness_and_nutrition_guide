import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  Database,
} from 'lucide-react';
import {
  RetrievalResult,
  DenseRetrievalResult,
} from '../retrieval/types';
import {
  RagDocumentSummary,
  RagStoreStats,
  fetchRagDocuments,
  fetchRagDocumentPreview,
  uploadRagDocument,
  searchRagDual,
  loadRagSampleDocuments,
  deleteRagDocument,
  clearRagDocuments,
} from '../retrieval/ragApi';

interface FitnessLibraryViewProps {
  onBackToChat: () => void;
  onAskInChat?: (query: string, filterDocId?: string) => void;
}

export const FitnessLibraryView: React.FC<FitnessLibraryViewProps> = ({
  onBackToChat,
}) => {
  const [documents, setDocuments] = useState<RagDocumentSummary[]>([]);
  const [ragStats, setRagStats] = useState<RagStoreStats | null>(null);
  const [isLoadingDocs, setIsLoadingDocs] = useState(true);
  const [selectedDocId, setSelectedDocId] = useState<string>('all');

  const [viewingDoc, setViewingDoc] = useState<{
    doc: RagDocumentSummary;
    previewText: string;
    truncated: boolean;
  } | null>(null);
  const [isLoadingPreview, setIsLoadingPreview] = useState(false);

  // Search State (Dual Independent Retrieval backed by SQLite passages + sqlite-vec KNN)
  const [searchQuery, setSearchQuery] = useState('');
  const [tfidfResult, setTfidfResult] = useState<RetrievalResult | null>(null);
  const [denseResult, setDenseResult] = useState<DenseRetrievalResult | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [showTfidfDetails, setShowTfidfDetails] = useState(false);
  const [showDenseDetails, setShowDenseDetails] = useState(false);
  const [emptyQueryWarning, setEmptyQueryWarning] = useState(false);

  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const refreshLibrary = async () => {
    setIsLoadingDocs(true);
    try {
      const data = await fetchRagDocuments();
      setDocuments(data.documents);
      setRagStats(data.stats);
      if (data.documents.length === 0) {
        setTfidfResult(null);
        setDenseResult(null);
        setSelectedDocId('all');
      }
    } catch (err: unknown) {
      console.warn('Could not fetch SQLite documents:', err);
    } finally {
      setIsLoadingDocs(false);
    }
  };

  useEffect(() => {
    void refreshLibrary();
  }, []);

  const executeDualSearch = async (queryText: string, filterId?: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setEmptyQueryWarning(true);
      return;
    }
    if (documents.length === 0) return;

    setEmptyQueryWarning(false);
    setSearchError(null);
    setIsSearching(true);

    try {
      const data = await searchRagDual(trimmed, {
        topK: 3,
        relevanceThreshold: 0.25,
        filterDocId: filterId,
      });
      setTfidfResult(data.tfidfResult);
      setDenseResult(data.denseResult);
      setRagStats(data.stats);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setSearchError(msg);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSearch = () => {
    const filterId = selectedDocId === 'all' ? undefined : selectedDocId;
    void executeDualSearch(searchQuery, filterId);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await uploadRagDocument(file);
      await refreshLibrary();
      setSelectedDocId(res.document.id);
      setUploadSuccess(
        `Persisted "${res.document.title}" (${res.document.pageCount} pages, ${res.document.passageCount} passages) to SQLite + sqlite-vec in ${(res.ingestionLatencyMs / 1000).toFixed(1)}s.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';

      if (searchQuery.trim()) {
        setTimeout(() => {
          void executeDualSearch(searchQuery, res.document.id);
        }, 50);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleTogglePreview = async (doc: RagDocumentSummary) => {
    if (viewingDoc?.doc.id === doc.id) {
      setViewingDoc(null);
      return;
    }
    setIsLoadingPreview(true);
    try {
      const data = await fetchRagDocumentPreview(doc.id);
      setViewingDoc({
        doc: data.document,
        previewText: data.previewText,
        truncated: data.truncated,
      });
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : String(err));
    } finally {
      setIsLoadingPreview(false);
    }
  };

  const handleDeleteDocument = async (id: string) => {
    try {
      const res = await deleteRagDocument(id);
      setDocuments(res.documents);
      setRagStats(res.stats);
      if (viewingDoc?.doc.id === id) setViewingDoc(null);
      if (selectedDocId === id) setSelectedDocId('all');
      setTfidfResult(null);
      setDenseResult(null);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleClearUserUploads = async () => {
    try {
      const res = await clearRagDocuments('custom');
      setDocuments(res.documents);
      setRagStats(res.stats);
      if (viewingDoc && !viewingDoc.doc.isBuiltIn) setViewingDoc(null);
      setSelectedDocId('all');
      setTfidfResult(null);
      setDenseResult(null);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleRestoreBuiltIns = async () => {
    setUploadError(null);
    try {
      const res = await loadRagSampleDocuments();
      setDocuments(res.documents);
      setRagStats(res.stats);
      setTfidfResult(null);
      setDenseResult(null);
    } catch (err: unknown) {
      setUploadError(err instanceof Error ? err.message : String(err));
    }
  };

  const totalReadyPassages = documents.reduce(
    (sum, doc) => sum + (doc.status === 'ready' ? doc.passageCount : 0),
    0
  );
  const totalPages = documents.reduce((sum, doc) => sum + doc.pageCount, 0);
  const builtInCount = documents.filter((d) => d.isBuiltIn).length;
  const hasMissingBuiltIns = builtInCount < 5;
  const hasUserUploads = documents.some((d) => !d.isBuiltIn);

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-8 sm:px-8 lg:px-12 bg-[#fbf8f2] text-[#19211c]">
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Module Header */}
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
            MODULE C · SQLITE + SQLITE-VEC RAG ENGINE
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#19211c]">
                Document library &amp; textbook RAG.
              </h1>
              <p className="mt-2 text-sm text-[#576159] max-w-2xl leading-relaxed">
                Upload multi-hundred-page bodybuilding &amp; nutrition textbooks (PDF, TXT, MD). Passages are chunked on the server, embedded into 384-d vectors via local <code className="font-mono text-xs text-[#1f4d36]">Xenova/all-MiniLM-L6-v2</code>, and persisted across restarts in <code className="font-mono text-xs text-[#1f4d36]">SQLite + sqlite-vec</code>.
              </p>
            </div>
            <button
              onClick={onBackToChat}
              className="flex items-center space-x-1.5 text-xs font-medium text-[#1f4d36] hover:underline shrink-0"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to coach</span>
            </button>
          </div>
        </div>

        {/* Upload Card */}
        <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-serif-editorial text-xl font-bold text-[#19211c]">
              Upload Textbook or Evidence Guide
            </h2>
            <span className="text-xs text-[#838e85] font-mono">
              PDF, TXT, MD · Up to {ragStats?.maxFileSizeMb ?? 100} MB · Up to {ragStats?.maxPdfPages ?? 2000} pages
            </span>
          </div>

          <div
            onClick={() => !isUploading && fileInputRef.current?.click()}
            className={`rounded-xl border border-dashed border-[#d9d0bf] bg-[#fbf8f2] p-8 text-center transition-all ${
              isUploading ? 'opacity-75 cursor-wait' : 'cursor-pointer hover:border-[#1f4d36] hover:bg-[#eef4f0]'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleFileUpload}
              disabled={isUploading}
              className="hidden"
            />
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#ffffff] text-[#1f4d36] shadow-sm mb-3">
              {isUploading ? (
                <Loader2 className="h-5 w-5 animate-spin" />
              ) : (
                <Upload className="h-5 w-5" />
              )}
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#19211c]">
              {isUploading
                ? 'Extracting pages, chunking text, generating 384-d MiniLM embeddings & saving to SQLite...'
                : 'Click to select a 200+ page bodybuilding / nutrition PDF or TXT textbook'}
            </p>
            <p className="mt-1 text-xs text-[#838e85]">
              Indexed once onto disk (<code className="font-mono">data/fitmind_vectors.db</code>) and automatically retrieved during Gemini chat queries.
            </p>
          </div>

          {uploadSuccess && (
            <div className="flex items-center space-x-2 rounded-xl bg-[#eef4f0] border border-[#d2e3d8] p-3 text-xs text-[#1f4d36]">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{uploadSuccess}</span>
            </div>
          )}
          {uploadError && (
            <div className="flex items-start space-x-2 rounded-xl bg-[#fff5f5] border border-[#fecaca] p-3 text-xs text-[#991b1b]">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{uploadError}</span>
            </div>
          )}
        </div>

        {/* Document List */}
        {isLoadingDocs ? (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-8 text-center text-xs text-[#576159] flex items-center justify-center space-x-2">
            <Loader2 className="h-4 w-4 animate-spin text-[#1f4d36]" />
            <span>Loading SQLite vector database index...</span>
          </div>
        ) : documents.length > 0 ? (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4efe4] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#19211c]">
                Persisted Textbooks &amp; Guides ({documents.length})
              </h2>
              <div className="flex items-center space-x-3">
                {hasMissingBuiltIns && (
                  <button
                    onClick={handleRestoreBuiltIns}
                    className="text-xs font-medium text-[#1f4d36] hover:underline transition-colors"
                  >
                    Load 5 sample guides
                  </button>
                )}
                {hasUserUploads && (
                  <button
                    onClick={handleClearUserUploads}
                    className="text-xs text-[#838e85] hover:text-[#ad5733] transition-colors"
                  >
                    Remove custom uploads
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-2">
              {documents.map((doc) => (
                <div
                  key={doc.id}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4"
                >
                  <div className="flex items-center space-x-3.5 min-w-0">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#eef4f0] text-[#1f4d36]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-[#19211c] truncate">{doc.title}</h3>
                        <span
                          className={`text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full border shrink-0 ${
                            doc.isBuiltIn
                              ? 'bg-[#eef4f0] border-[#d2e3d8] text-[#1f4d36]'
                              : 'bg-[#fbf8f2] border-[#d9d0bf] text-[#576159]'
                          }`}
                        >
                          {doc.isBuiltIn ? 'Sample Guide' : 'SQLite Vectorized'}
                        </span>
                      </div>
                      <p className="text-xs text-[#838e85] mt-0.5">
                        {doc.fileType.toUpperCase()} ·{' '}
                        {doc.sizeBytes >= 1024 * 1024
                          ? `${(doc.sizeBytes / (1024 * 1024)).toFixed(2)} MB`
                          : `${(doc.sizeBytes / 1024).toFixed(1)} KB`}{' '}
                        · {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} · {doc.passageCount} passages
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => void handleTogglePreview(doc)}
                      disabled={isLoadingPreview}
                      className="rounded-full border border-[#d9d0bf] bg-white px-3 py-1.5 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-colors"
                    >
                      {viewingDoc?.doc.id === doc.id ? 'Close' : 'View text'}
                    </button>
                    <button
                      onClick={() => void handleDeleteDocument(doc.id)}
                      className="p-1.5 text-[#838e85] hover:text-[#ad5733] transition-colors"
                      title="Delete textbook and its SQLite vectors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Persistent SQLite + sqlite-vec Database Status */}
            <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-xs space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  <Database className="h-3.5 w-3.5 text-[#1f4d36]" />
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold">
                    SQLITE + SQLITE-VEC VECTOR DATABASE · {ragStats?.modelId || 'Xenova/all-MiniLM-L6-v2'}
                  </span>
                </div>
                <div className="flex items-center space-x-3 text-[11px] text-[#576159] font-mono">
                  <span>{totalPages} pages</span>
                  <span>·</span>
                  <span>{totalReadyPassages} vectors (384-d cosine KNN)</span>
                </div>
              </div>
              <p className="text-[11px] text-[#576159]">
                All textbook chunks and 384-dimensional embeddings are stored persistently in SQLite (<code className="font-mono text-[#1f4d36]">data/fitmind_vectors.db</code>). Zero vectors vanish on refresh and zero text is sent to external embedding APIs.
              </p>
            </div>

            {viewingDoc && (
              <div className="mt-4 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-2">
                  <span className="text-xs font-semibold text-[#1f4d36]">
                    Extracted Passages Preview: {viewingDoc.doc.title}
                    {viewingDoc.truncated ? ' (Showing first 120 passages)' : ''}
                  </span>
                  <button
                    onClick={() => setViewingDoc(null)}
                    className="text-xs text-[#838e85] hover:text-[#19211c]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-64 overflow-y-auto text-xs text-[#576159] leading-relaxed font-mono whitespace-pre-wrap">
                  {viewingDoc.previewText}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-8 text-center text-[#838e85] shadow-sm space-y-3">
            <FileText className="mx-auto h-8 w-8 text-[#d9d0bf]" />
            <div>
              <p className="text-sm font-semibold text-[#19211c]">SQLite library is empty (0 documents)</p>
              <p className="text-xs text-[#576159] mt-1">
                Upload your multi-hundred-page bodybuilding or nutrition textbooks above, or optionally load the 5 sample guides.
              </p>
            </div>
            {hasMissingBuiltIns && (
              <button
                onClick={handleRestoreBuiltIns}
                className="rounded-full bg-[#1f4d36] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#173b29] transition-colors"
              >
                Load 5 sample guides
              </button>
            )}
          </div>
        )}

        {/* Dual Search & Side-by-Side Comparison Section */}
        {documents.length > 0 && (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <h2 className="font-serif-editorial text-xl font-bold text-[#19211c]">
                  Compare Retrieval Within SQLite Evidence
                </h2>
                <p className="text-xs text-[#576159] mt-0.5">
                  Runs lexical TF-IDF and <code className="font-mono text-[#1f4d36]">sqlite-vec</code> 384-d cosine KNN search side-by-side over the indexed passages.
                </p>
              </div>
              {documents.length > 1 && (
                <select
                  value={selectedDocId}
                  onChange={(e) => setSelectedDocId(e.target.value)}
                  className="rounded-full border border-[#d9d0bf] bg-[#fbf8f2] px-3 py-1.5 text-xs text-[#19211c] focus:border-[#1f4d36] focus:outline-none"
                >
                  <option value="all">All indexed files ({documents.length})</option>
                  {documents.map((doc) => (
                    <option key={doc.id} value={doc.id}>
                      {doc.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  if (emptyQueryWarning) setEmptyQueryWarning(false);
                }}
                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                placeholder="Query your textbooks (e.g. 'optimal weekly sets for hypertrophy', 'daily protein per kg for cutting', 'progressive overload')..."
                className="flex-1 rounded-full border border-[#d9d0bf] bg-[#ffffff] px-4 py-2 text-xs sm:text-sm text-[#19211c] placeholder-[#838e85] focus:border-[#1f4d36] focus:outline-none"
              />
              <button
                onClick={handleSearch}
                disabled={isSearching}
                className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white hover:bg-[#173b29] disabled:opacity-40 transition-colors shrink-0"
              >
                {isSearching ? 'Searching SQLite...' : 'Search RAG Index'}
              </button>
            </div>

            {emptyQueryWarning && (
              <p className="text-xs text-[#ad5733]">
                Enter a search query first to compare TF-IDF and SQLite vector KNN results.
              </p>
            )}

            {searchError && (
              <div className="rounded-xl border border-[#fecaca] bg-[#fff5f5] p-3 text-xs text-[#991b1b]">
                {searchError}
              </div>
            )}

            {/* Benchmark & Domain Preset Queries */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                EXAMPLE TEXTBOOK &amp; BENCHMARK QUERIES
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    label: 'Bodybuilding · Hypertrophy Volume & Reps',
                    query: 'optimal weekly training volume sets and rep ranges for muscle hypertrophy',
                  },
                  {
                    label: 'Nutrition · Protein Intake & Caloric Deficit',
                    query: 'daily protein requirements per kilogram bodyweight during fat loss',
                  },
                  {
                    label: 'Biomechanics · Recovery & Rest Periods',
                    query: 'rest intervals between sets for compound lifts and recovery',
                  },
                  {
                    label: 'Negative Control · Out-of-Corpus',
                    query: 'quarterly corporate tax depreciation schedule',
                  },
                ].map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      setSearchQuery(preset.query);
                      const filterId = selectedDocId === 'all' ? undefined : selectedDocId;
                      void executeDualSearch(preset.query, filterId);
                    }}
                    className="rounded-lg border border-[#e8e1d3] bg-[#fbf8f2] px-2.5 py-1 text-[11px] font-medium text-[#576159] hover:border-[#1f4d36] hover:text-[#1f4d36] transition-colors"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Overlap & Agreement Diagnostics Bar */}
            {tfidfResult &&
              denseResult &&
              !isSearching &&
              (tfidfResult.rankedPassages.length > 0 || denseResult.rankedPassages.length > 0) && (() => {
                const tfidfIds = new Set(tfidfResult.rankedPassages.map((r) => r.passage.id));
                const denseIds = new Set(denseResult.rankedPassages.map((r) => r.passage.id));
                const sharedCount = Array.from(tfidfIds).filter((id) => denseIds.has(id)).length;
                const unionSize = new Set([...tfidfIds, ...denseIds]).size;
                const jaccard = unionSize > 0 ? sharedCount / unionSize : 0;

                return (
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
                    <div>
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold block">
                        RANK AGREEMENT DIAGNOSTICS
                      </span>
                      <span className="text-[#19211c] font-medium">
                        {sharedCount} shared chunk{sharedCount === 1 ? '' : 's'} in Top 3 ·{' '}
                        {unionSize - sharedCount} method-unique discoveries
                      </span>
                    </div>
                    <div className="flex items-center space-x-4 font-mono text-[11px] text-[#576159]">
                      <span>Overlap@3: {sharedCount}/3</span>
                      <span>Jaccard: {jaccard.toFixed(2)}</span>
                      <span>
                        ΔTopScore: {(denseResult.topScore - tfidfResult.topScore >= 0 ? '+' : '')}
                        {(denseResult.topScore - tfidfResult.topScore).toFixed(3)}
                      </span>
                    </div>
                  </div>
                );
              })()}

            {/* Side-by-Side Comparison Panels */}
            {(tfidfResult || denseResult || isSearching) && (
              <div className="mt-6 border-t border-[#f4efe4] pt-6 grid grid-cols-1 lg:grid-cols-2 gap-8">
                {/* PANEL A: TF-IDF RETRIEVAL */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between border-b border-[#f4efe4] pb-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                        PANEL A · LEXICAL MATCHING
                      </span>
                      <h3 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                        TF-IDF Retrieval
                      </h3>
                      {tfidfResult && (
                        <p className="text-[11px] text-[#838e85]">
                          Top {tfidfResult.rankedPassages.length} of {tfidfResult.totalPassagesSearched} chunks ·{' '}
                          {tfidfResult.retrievalLatencyMs} ms
                        </p>
                      )}
                    </div>
                    <button
                      onClick={() => setShowTfidfDetails(!showTfidfDetails)}
                      className="text-xs text-[#1f4d36] hover:underline shrink-0"
                    >
                      {showTfidfDetails ? 'Hide math' : 'TF-IDF math'}
                    </button>
                  </div>

                  {showTfidfDetails && (
                    <div className="rounded-xl bg-[#fbf8f2] p-3 text-xs text-[#576159] border border-[#e8e1d3]">
                      Sparse bag-of-words vectors scored over SQLite passages with sublinear <em>TF = 1 + ln(freq)</em> and smoothed{' '}
                      <em>IDF = ln((1+N)/(1+DF)) + 1</em>. Excels on exact terminology.
                    </div>
                  )}

                  {tfidfResult && tfidfResult.isBelowThreshold && (
                    <div className="rounded-xl border border-[#fed7aa] bg-[#fffaf0] p-3 text-xs text-[#7c2d12]">
                      <strong>Low lexical match (top score: {tfidfResult.topScore.toFixed(3)}):</strong>{' '}
                      No passages exceeded the TF-IDF threshold ({tfidfResult.relevanceThreshold}).
                    </div>
                  )}

                  {tfidfResult && tfidfResult.rankedPassages.length === 0 ? (
                    <p className="text-xs text-[#838e85] italic py-2">
                      No matching lexical terms found in SQLite chunks.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      {tfidfResult?.rankedPassages.map((rp, idx) => {
                        const inDense = Boolean(
                          denseResult?.rankedPassages.some((d) => d.passage.id === rp.passage.id)
                        );
                        return (
                          <div
                            key={`tfidf-${rp.passage.id}`}
                            className="border-l-2 border-[#1f4d36] pl-4 py-0.5 space-y-1.5"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="font-semibold text-[#1f4d36]">
                                #{idx + 1} · {rp.passage.docTitle} · Page {rp.passage.pageNumber}
                              </span>
                              <div className="flex items-center space-x-2">
                                {denseResult && (
                                  <span className="text-[10px] font-mono text-[#838e85]">
                                    {inDense ? 'Shared Top-3' : 'Lexical-only'}
                                  </span>
                                )}
                                <span className="font-mono text-[#576159] font-semibold">
                                  Score: {rp.score.toFixed(3)}
                                </span>
                              </div>
                            </div>
                            {rp.termContributions.length > 0 && (
                              <p className="text-[11px] font-mono text-[#838e85]">
                                Term weights:{' '}
                                {rp.termContributions
                                  .slice(0, 4)
                                  .map((tc) => `${tc.term} (+${tc.product.toFixed(3)})`)
                                  .join(' · ')}
                              </p>
                            )}
                            <p className="text-sm text-[#19211c] leading-relaxed whitespace-pre-line">
                              {rp.passage.text}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* PANEL B: SQLITE + SQLITE-VEC DENSE KNN RETRIEVAL */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between border-b border-[#f4efe4] pb-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                        PANEL B · SQLITE-VEC COSINE KNN (384-D)
                      </span>
                      <h3 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                        SQLite Vector RAG Retrieval
                      </h3>
                      {denseResult ? (
                        <p className="text-[11px] text-[#838e85]">
                          Top {denseResult.rankedPassages.length} of {denseResult.totalPassagesSearched} vectors ·{' '}
                          {denseResult.retrievalLatencyMs} ms · {denseResult.backend.toUpperCase()}
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#838e85]">Xenova/all-MiniLM-L6-v2</p>
                      )}
                    </div>
                    <button
                      onClick={() => setShowDenseDetails(!showDenseDetails)}
                      className="text-xs text-[#1f4d36] hover:underline shrink-0"
                    >
                      {showDenseDetails ? 'Hide math' : 'Vector math'}
                    </button>
                  </div>

                  {showDenseDetails && (
                    <div className="rounded-xl bg-[#fbf8f2] p-3 text-xs text-[#576159] border border-[#e8e1d3]">
                      Encodes the query into a 384-d unit vector via local <em>all-MiniLM-L6-v2</em>, then runs native SQLite KNN lookup (<code className="font-mono">passage_vectors MATCH ?</code>) with cosine distance metric. Captures synonyms, concepts, and paraphrases across multi-hundred-page textbooks.
                    </div>
                  )}

                  {isSearching && (
                    <div className="flex items-center space-x-2.5 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs text-[#576159]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1f4d36] shrink-0" />
                      <span>Querying SQLite + sqlite-vec vector index...</span>
                    </div>
                  )}

                  {!isSearching && denseResult && (
                    <>
                      {denseResult.isBelowThreshold && (
                        <div className="rounded-xl border border-[#fed7aa] bg-[#fffaf0] p-3 text-xs text-[#7c2d12]">
                          <strong>Low semantic similarity (top score: {denseResult.topScore.toFixed(3)}):</strong>{' '}
                          Top score fell below threshold ({denseResult.relevanceThreshold}).
                        </div>
                      )}

                      {denseResult.rankedPassages.length === 0 ? (
                        <p className="text-xs text-[#838e85] italic py-2">
                          No matching vectors found in SQLite.
                        </p>
                      ) : (
                        <div className="space-y-5">
                          {denseResult.rankedPassages.map((rp, idx) => {
                            const inTfidf = Boolean(
                              tfidfResult?.rankedPassages.some((t) => t.passage.id === rp.passage.id)
                            );
                            return (
                              <div
                                key={`dense-${rp.passage.id}`}
                                className="border-l-2 border-[#ad5733] pl-4 py-0.5 space-y-1.5"
                              >
                                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                  <span className="font-semibold text-[#1f4d36]">
                                    #{idx + 1} · {rp.passage.docTitle} · Page {rp.passage.pageNumber}
                                  </span>
                                  <div className="flex items-center space-x-2">
                                    {tfidfResult && (
                                      <span className="text-[10px] font-mono text-[#838e85]">
                                        {inTfidf ? 'Shared Top-3' : 'Semantic-only'}
                                      </span>
                                    )}
                                    <span className="font-mono text-[#576159] font-semibold">
                                      Score: {rp.score.toFixed(3)}
                                    </span>
                                  </div>
                                </div>
                                <p className="text-[11px] font-mono text-[#838e85]">
                                  sqlite-vec KNN match · 384-d cosine similarity
                                </p>
                                <p className="text-sm text-[#19211c] leading-relaxed whitespace-pre-line">
                                  {rp.passage.text}
                                </p>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
