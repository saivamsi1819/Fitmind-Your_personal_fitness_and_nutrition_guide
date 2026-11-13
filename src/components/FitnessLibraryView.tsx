import React, { useState, useEffect, useRef } from 'react';
import {
  Upload,
  FileText,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  ArrowLeft,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  DocumentItem,
  RetrievalResult,
  DenseRetrievalResult,
  DenseIndexState,
} from '../retrieval/types';
import { documentLibrary } from '../retrieval/indexStore';
import { extractDocument } from '../retrieval/extractor';
import { chunkDocument } from '../retrieval/chunker';

interface FitnessLibraryViewProps {
  onBackToChat: () => void;
  onAskInChat?: (query: string, filterDocId?: string) => void;
}

export const FitnessLibraryView: React.FC<FitnessLibraryViewProps> = ({
  onBackToChat,
}) => {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [selectedDocId, setSelectedDocId] = useState<string>('all');
  const [viewingDoc, setViewingDoc] = useState<DocumentItem | null>(null);

  // Search State (Dual Independent Retrieval)
  const [searchQuery, setSearchQuery] = useState('');
  const [tfidfResult, setTfidfResult] = useState<RetrievalResult | null>(null);
  const [denseResult, setDenseResult] = useState<DenseRetrievalResult | null>(null);
  const [isSearchingTfidf, setIsSearchingTfidf] = useState(false);
  const [isSearchingDense, setIsSearchingDense] = useState(false);
  const [showTfidfDetails, setShowTfidfDetails] = useState(false);
  const [showDenseDetails, setShowDenseDetails] = useState(false);
  const [emptyQueryWarning, setEmptyQueryWarning] = useState(false);

  // Dense Model & Indexing Progress State
  const [denseState, setDenseState] = useState<DenseIndexState>(() =>
    documentLibrary.getDenseState()
  );

  // Upload State
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setDocuments(documentLibrary.getAllDocuments());
    setDenseState(documentLibrary.getDenseState());

    const unsubscribeDocs = documentLibrary.subscribe(() => {
      const docs = documentLibrary.getAllDocuments();
      setDocuments(docs);
      if (docs.length === 0) {
        setTfidfResult(null);
        setDenseResult(null);
        setSelectedDocId('all');
      }
    });

    const unsubscribeDense = documentLibrary.subscribeDenseState((nextState) => {
      setDenseState(nextState);
    });

    return () => {
      unsubscribeDocs();
      unsubscribeDense();
    };
  }, []);

  const executeDualSearch = async (queryText: string, filterId?: string) => {
    const trimmed = queryText.trim();
    if (!trimmed) {
      setEmptyQueryWarning(true);
      return;
    }
    if (documents.length === 0) return;

    setEmptyQueryWarning(false);

    // 1. Run synchronous TF-IDF retrieval (Top 3 chunks)
    setIsSearchingTfidf(true);
    const lexicalResult = documentLibrary.query(trimmed, 3, 0.12, filterId);
    setTfidfResult(lexicalResult);
    setIsSearchingTfidf(false);

    // 2. Run asynchronous local Dense Embedding retrieval independently (Top 3 chunks)
    setIsSearchingDense(true);
    try {
      const semanticResult = await documentLibrary.queryDense(trimmed, 3, 0.25, filterId);
      setDenseResult(semanticResult);
    } finally {
      setIsSearchingDense(false);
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
      const extracted = await extractDocument(file);
      const docId = `upload-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`;
      const passages = chunkDocument(extracted, docId);

      const newDoc: DocumentItem = {
        id: docId,
        title: extracted.title,
        filename: extracted.filename,
        fileType: extracted.fileType,
        sizeBytes: extracted.sizeBytes,
        pageCount: extracted.pageCount,
        passageCount: passages.length,
        uploadDate: new Date().toISOString(),
        isBuiltIn: false,
        status: 'ready',
        passages,
        rawText: extracted.rawText,
      };

      documentLibrary.addDocument(newDoc);
      setSelectedDocId(newDoc.id);
      setUploadSuccess(
        `Indexed "${newDoc.title}" (${passages.length} passages). TF-IDF is ready; local semantic embeddings are generating.`
      );
      if (fileInputRef.current) fileInputRef.current.value = '';

      if (searchQuery.trim()) {
        setTimeout(() => {
          void executeDualSearch(searchQuery, newDoc.id);
        }, 50);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      setUploadError(msg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDocument = (id: string) => {
    documentLibrary.removeDocument(id);
    if (viewingDoc?.id === id) setViewingDoc(null);
    if (selectedDocId === id) setSelectedDocId('all');
    setTfidfResult(null);
    setDenseResult(null);
  };

  const handleClearUserUploads = () => {
    documentLibrary.clearUserUploadedDocuments();
    if (viewingDoc && !viewingDoc.isBuiltIn) setViewingDoc(null);
    setSelectedDocId('all');
    setTfidfResult(null);
    setDenseResult(null);
  };

  const handleRestoreBuiltIns = () => {
    documentLibrary.restoreBuiltInDocuments();
    setTfidfResult(null);
    setDenseResult(null);
  };

  const totalReadyPassages = documents.reduce(
    (sum, doc) => sum + (doc.status === 'ready' ? doc.passages.length : 0),
    0
  );
  const hasMissingBuiltIns = documentLibrary.hasMissingBuiltInDocuments();
  const hasUserUploads = documents.some((d) => !d.isBuiltIn);
  const allChunksPreindexed =
    totalReadyPassages > 0 && denseState.indexedPassageCount >= totalReadyPassages;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-8 sm:px-8 lg:px-12 bg-[#fbf8f2] text-[#19211c]">
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Module Header */}
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
            MODULE C · DUAL EVIDENCE RETRIEVAL
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#19211c]">
                Document library & citations.
              </h1>
              <p className="mt-2 text-sm text-[#576159] max-w-2xl leading-relaxed">
                Upload custom fitness literature, research papers, or training guidelines. Passages are chunked once and indexed in-browser by both lexical TF-IDF and local 384-dim dense embeddings (all-MiniLM-L6-v2).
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
          <div className="flex items-center justify-between">
            <h2 className="font-serif-editorial text-xl font-bold text-[#19211c]">
              Upload Fitness Guidebook
            </h2>
            <span className="text-xs text-[#838e85] font-mono">PDF, TXT, MD · Max 10 MB</span>
          </div>

          <div
            onClick={() => fileInputRef.current?.click()}
            className="cursor-pointer rounded-xl border border-dashed border-[#d9d0bf] hover:border-[#1f4d36] bg-[#fbf8f2] p-8 text-center transition-all hover:bg-[#eef4f0]"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.txt,.md"
              onChange={handleFileUpload}
              className="hidden"
            />
            <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-[#ffffff] text-[#1f4d36] shadow-sm mb-3">
              <Upload className="h-5 w-5" />
            </div>
            <p className="text-xs sm:text-sm font-semibold text-[#19211c]">
              {isUploading
                ? 'Extracting text and chunking passages...'
                : 'Click to select or drop a fitness guide'}
            </p>
            <p className="mt-1 text-xs text-[#838e85]">
              Only your uploaded file is stored in session memory and processed locally in your browser.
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
        {documents.length > 0 ? (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4efe4] pb-3">
              <h2 className="font-serif-editorial text-xl font-bold text-[#19211c]">
                Indexed Guidebooks ({documents.length})
              </h2>
              <div className="flex items-center space-x-3">
                {hasMissingBuiltIns && (
                  <button
                    onClick={handleRestoreBuiltIns}
                    className="text-xs font-medium text-[#1f4d36] hover:underline transition-colors"
                  >
                    Restore 5 pre-indexed guides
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
                          {doc.isBuiltIn ? 'Pre-indexed' : 'Uploaded'}
                        </span>
                      </div>
                      <p className="text-xs text-[#838e85] mt-0.5">
                        {doc.fileType.toUpperCase()} · {(doc.sizeBytes / 1024).toFixed(1)} KB ·{' '}
                        {doc.pageCount} {doc.pageCount === 1 ? 'page' : 'pages'} · {doc.passageCount}{' '}
                        passages
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center space-x-2 shrink-0">
                    <button
                      onClick={() => setViewingDoc(viewingDoc?.id === doc.id ? null : doc)}
                      className="rounded-full border border-[#d9d0bf] bg-white px-3 py-1.5 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-colors"
                    >
                      {viewingDoc?.id === doc.id ? 'Close' : 'View text'}
                    </button>
                    <button
                      onClick={() => handleDeleteDocument(doc.id)}
                      className="p-1.5 text-[#838e85] hover:text-[#ad5733] transition-colors"
                      title="Delete uploaded file"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Local Dense Embedding Model & Chunk Progress Status */}
            <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center space-x-2">
                  {(denseState.modelStatus === 'loading' || denseState.isIndexing) && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-[#1f4d36]" />
                  )}
                  {(denseState.modelStatus === 'ready' || allChunksPreindexed) &&
                    !denseState.isIndexing &&
                    denseState.modelStatus !== 'error' && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1f4d36]" />
                    )}
                  {denseState.modelStatus === 'error' && (
                    <AlertTriangle className="h-3.5 w-3.5 text-[#ad5733]" />
                  )}
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold">
                    LOCAL DENSE MODEL · {denseState.displayModelName}
                  </span>
                </div>

                <div className="flex items-center space-x-3 text-[11px] text-[#576159] font-mono">
                  <span>
                    Embedded: {denseState.indexedPassageCount}/{totalReadyPassages} chunks
                  </span>
                  {denseState.modelStatus === 'error' && (
                    <button
                      onClick={() => void documentLibrary.retryDenseIndexing()}
                      className="inline-flex items-center space-x-1 text-[#1f4d36] hover:underline font-sans-ui font-semibold"
                    >
                      <RefreshCw className="h-3 w-3" />
                      <span>Retry model</span>
                    </button>
                  )}
                </div>
              </div>

              {denseState.modelStatus === 'loading' && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-[#576159]">
                    {denseState.downloadStatusText} (First-time setup downloads model weights once into browser cache; UI stays responsive.)
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8e1d3]">
                    <div
                      className="h-full bg-[#1f4d36] transition-all duration-300"
                      style={{ width: `${denseState.downloadProgress}%` }}
                    />
                  </div>
                </div>
              )}

              {denseState.isIndexing && denseState.modelStatus !== 'loading' && (
                <div className="space-y-1.5">
                  <p className="text-[11px] text-[#576159]">
                    Generating 384-dimensional local chunk embeddings ({denseState.indexedCount} /{' '}
                    {denseState.totalPassagesToIndex})...
                  </p>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#e8e1d3]">
                    <div
                      className="h-full bg-[#1f4d36] transition-all duration-200"
                      style={{
                        width: `${Math.round(
                          (denseState.indexedCount / Math.max(1, denseState.totalPassagesToIndex)) *
                            100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              )}

              {denseState.modelStatus === 'error' && denseState.errorMessage && (
                <p className="text-[11px] text-[#991b1b]">{denseState.errorMessage}</p>
              )}

              {denseState.modelStatus === 'idle' && allChunksPreindexed && !denseState.isIndexing && (
                <p className="text-[11px] text-[#576159]">
                  {denseState.indexedPassageCount} chunk vectors pre-indexed at build time (zero client chunk computation). Only the lightweight query encoder loads locally once on first semantic search.
                </p>
              )}

              {denseState.modelStatus === 'ready' && !denseState.isIndexing && (
                <p className="text-[11px] text-[#576159]">
                  Model loaded in-browser ({denseState.backend.toUpperCase()} backend). No document text is sent to external embedding APIs.
                </p>
              )}
            </div>

            {viewingDoc && (
              <div className="mt-4 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 space-y-2">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-2">
                  <span className="text-xs font-semibold text-[#1f4d36]">
                    Extracted Text: {viewingDoc.title}
                  </span>
                  <button
                    onClick={() => setViewingDoc(null)}
                    className="text-xs text-[#838e85] hover:text-[#19211c]"
                  >
                    Close
                  </button>
                </div>
                <div className="max-h-60 overflow-y-auto text-xs text-[#576159] leading-relaxed font-mono whitespace-pre-wrap">
                  {viewingDoc.rawText ||
                    viewingDoc.passages
                      .map((p) => `[Page ${p.pageNumber}] ${p.text}`)
                      .join('\n\n')}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-8 text-center text-[#838e85] shadow-sm space-y-3">
            <FileText className="mx-auto h-8 w-8 text-[#d9d0bf]" />
            <div>
              <p className="text-sm font-semibold text-[#19211c]">No documents currently active</p>
              <p className="text-xs text-[#576159] mt-1">
                Upload a custom PDF, TXT, or MD file above, or restore the 5 pre-indexed evidence guides.
              </p>
            </div>
            {hasMissingBuiltIns && (
              <button
                onClick={handleRestoreBuiltIns}
                className="rounded-full bg-[#1f4d36] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#173b29] transition-colors"
              >
                Restore 5 pre-indexed guides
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
                  Compare Retrieval Within Uploaded Evidence
                </h2>
                <p className="text-xs text-[#576159] mt-0.5">
                  Runs both lexical TF-IDF and dense MiniLM embeddings independently on the exact same chunks.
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
                placeholder="Search indexed guides (e.g. 'free sugars intake', '150 minutes physical activity', 'desk stretching breaks')..."
                className="flex-1 rounded-full border border-[#d9d0bf] bg-[#ffffff] px-4 py-2 text-xs sm:text-sm text-[#19211c] placeholder-[#838e85] focus:border-[#1f4d36] focus:outline-none"
              />
              <button
                onClick={handleSearch}
                disabled={isSearchingTfidf || isSearchingDense}
                className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white hover:bg-[#173b29] disabled:opacity-40 transition-colors shrink-0"
              >
                {isSearchingDense ? 'Searching both...' : 'Compare Retrieval'}
              </button>
            </div>

            {emptyQueryWarning && (
              <p className="text-xs text-[#ad5733]">
                Enter a search query first to compare TF-IDF and Dense Embedding results.
              </p>
            )}

            {/* Curated Lexical vs. Semantic Benchmark Queries */}
            <div className="space-y-1.5">
              <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                BENCHMARK QUERIES (LEXICAL VS. SEMANTIC STRESS TESTS)
              </span>
              <div className="flex flex-wrap gap-2">
                {[
                  {
                    label: 'Exact Keyword · Sugar & Fat Limits',
                    query: 'free sugars intake less than 10% total energy saturated fats',
                  },
                  {
                    label: 'Semantic Paraphrase · Desk Movement',
                    query: 'stretching and movement breaks at an office desk',
                  },
                  {
                    label: 'Paraphrase · Consumer Plate Guide',
                    query: 'visual food plate model consumer understanding',
                  },
                  {
                    label: 'Negative Control · Out-of-Corpus',
                    query: 'Russian conjugated squat periodization chart',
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
              !isSearchingDense &&
              !denseResult.errorMessage &&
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

            {/* Side-by-Side Comparison Panels (stacked on mobile, 2 columns on lg+) */}
            {(tfidfResult || denseResult || isSearchingDense) && (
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
                      Sparse bag-of-words vectors scored with sublinear <em>TF = 1 + ln(freq)</em> and smoothed{' '}
                      <em>IDF = ln((1+N)/(1+DF)) + 1</em> via cosine similarity. Excels on exact keywords.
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
                      No matching lexical terms found in the uploaded document chunks.
                    </p>
                  ) : (
                    <div className="space-y-5">
                      {tfidfResult?.rankedPassages.map((rp, idx) => {
                        const inDense = Boolean(
                          denseResult &&
                            !denseResult.errorMessage &&
                            denseResult.rankedPassages.some((d) => d.passage.id === rp.passage.id)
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
                                {denseResult && !denseResult.errorMessage && (
                                  <span className="text-[10px] font-mono text-[#838e85]">
                                    {inDense ? 'Shared Top-3' : 'Lexical-only'}
                                  </span>
                                )}
                                <span className="font-mono text-[#576159] font-semibold">
                                  Score: {rp.score.toFixed(3)}
                                </span>
                              </div>
                            </div>
                            {rp.termContributions.length > 0 ? (
                              <p className="text-[11px] font-mono text-[#838e85]">
                                Term weights:{' '}
                                {rp.termContributions
                                  .slice(0, 4)
                                  .map((tc) => `${tc.term} (+${tc.product.toFixed(3)})`)
                                  .join(' · ')}
                              </p>
                            ) : (
                              rp.matchedTerms.length > 0 && (
                                <p className="text-[11px] font-mono text-[#838e85]">
                                  Matched terms: {rp.matchedTerms.slice(0, 6).join(', ')}
                                </p>
                              )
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

                {/* PANEL B: DENSE EMBEDDING RETRIEVAL */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between border-b border-[#f4efe4] pb-3">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                        PANEL B · SEMANTIC VECTORS (384-D)
                      </span>
                      <h3 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                        Dense Embedding Retrieval
                      </h3>
                      {denseResult ? (
                        <p className="text-[11px] text-[#838e85]">
                          Top {denseResult.rankedPassages.length} of {denseResult.totalPassagesSearched} chunks ·{' '}
                          {denseResult.retrievalLatencyMs} ms · {denseResult.backend.toUpperCase()}
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#838e85]">
                          {denseState.displayModelName}
                        </p>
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
                      Encodes text locally into L2-normalized 384-dimensional vectors via{' '}
                      <em>{denseState.displayModelName}</em> with mean pooling, then computes vector cosine similarity. Captures synonyms and paraphrased intent.
                    </div>
                  )}

                  {isSearchingDense && (
                    <div className="flex items-center space-x-2.5 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs text-[#576159]">
                      <Loader2 className="h-4 w-4 animate-spin text-[#1f4d36] shrink-0" />
                      <span>
                        {denseState.modelStatus === 'loading'
                          ? denseState.downloadStatusText
                          : denseState.isIndexing
                          ? `Embedding chunks (${denseState.indexedCount}/${denseState.totalPassagesToIndex})...`
                          : 'Computing query embedding & semantic cosine similarity...'}
                      </span>
                    </div>
                  )}

                  {!isSearchingDense && denseResult?.errorMessage && (
                    <div className="rounded-xl border border-[#fecaca] bg-[#fff5f5] p-3.5 text-xs text-[#991b1b] space-y-2">
                      <p>{denseResult.errorMessage}</p>
                      <button
                        onClick={() => {
                          void documentLibrary.retryDenseIndexing().then(() => handleSearch());
                        }}
                        className="inline-flex items-center space-x-1 font-semibold text-[#1f4d36] hover:underline"
                      >
                        <RefreshCw className="h-3 w-3" />
                        <span>Retry dense search</span>
                      </button>
                    </div>
                  )}

                  {!isSearchingDense && denseResult && !denseResult.errorMessage && (
                    <>
                      {denseResult.isBelowThreshold && (
                        <div className="rounded-xl border border-[#fed7aa] bg-[#fffaf0] p-3 text-xs text-[#7c2d12]">
                          <strong>Low semantic similarity (top score: {denseResult.topScore.toFixed(3)}):</strong>{' '}
                          Top score fell below threshold ({denseResult.relevanceThreshold}).
                        </div>
                      )}

                      {denseResult.rankedPassages.length === 0 ? (
                        <p className="text-xs text-[#838e85] italic py-2">
                          No passages available to score.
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
                                  Semantic vector match · 384-dim cosine similarity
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

