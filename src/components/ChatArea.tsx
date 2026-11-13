import React, { useState, useRef, useEffect } from 'react';
import {
  Send,
  User,
  RotateCcw,
  Copy,
  Check,
  ShieldAlert,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Loader2,
  BookOpen,
} from 'lucide-react';
import { ChatMessage, FitnessProfile, RetrievalMethod, DenseIndexState } from '../types';
import { MarkdownRenderer } from '../utils/markdownRenderer';

interface ChatAreaProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (content: string) => void;
  onRetry: () => void;
  profile: FitnessProfile;
  onOpenProfile: () => void;
  onStartOnboarding: () => void;
  showOnboardingBanner: boolean;
  onOpenNlpLab?: (query?: string) => void;
  onOpenLibrary?: () => void;
  onOpenPlan?: () => void;
  retrievalMethod: RetrievalMethod;
  onChangeRetrievalMethod: (method: RetrievalMethod) => void;
  uploadedDocCount: number;
  denseState: DenseIndexState;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isLoading,
  onSendMessage,
  onRetry,
  profile,
  onStartOnboarding,
  onOpenLibrary,
  onOpenPlan,
  retrievalMethod,
  onChangeRetrievalMethod,
  uploadedDocCount,
  denseState,
}) => {
  const [inputText, setInputText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedNlpIds, setExpandedNlpIds] = useState<Record<string, boolean>>({});
  const [expandedCitationIds, setExpandedCitationIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    scrollToBottom('smooth');
  }, [messages, isLoading]);

  const handleSend = () => {
    const trimmed = inputText.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setInputText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const starters = [
    'Build a 3-day hypertrophy program tailored to my equipment',
    'How should I structure protein intake across my meals for muscle recovery?',
    'What are joint-safe exercise substitutions for lower back stiffness?',
    'How do I distinguish rest between sets from inter-session recovery?',
  ];

  const hasUserMessages = messages.some((m) => m.role === 'user');

  return (
    <div className="flex h-full flex-col bg-[#fbf8f2] text-[#19211c]">
      {/* Scrollable Conversation Stream */}
      <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-4xl space-y-8">
          {/* Editorial Hero Banner (Matches Screenshot 1 Hero exact style) */}
          {!hasUserMessages && (
            <div className="pt-2 pb-6">
              {/* Module kicker */}
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                FITMIND INTELLIGENCE · ADAPTIVE COACHING
              </div>

              {/* Large editorial serif headline */}
              <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                <div className="lg:col-span-7 space-y-4">
                  <h1 className="font-serif-editorial text-4xl sm:text-5xl lg:text-[54px] font-bold tracking-tight text-[#19211c] leading-[1.08]">
                    Master your routine.
                    <br />
                    Train with evidence.
                  </h1>

                  <p className="text-sm sm:text-base text-[#576159] leading-relaxed max-w-lg">
                    FitMind pairs local NLP intelligence with exercise science guidelines to generate personalized workout splits, joint-safe movement modifications, and sustainable nutrition habits.
                  </p>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <button
                      onClick={onStartOnboarding}
                      className="flex items-center space-x-2 rounded-full bg-[#1f4d36] px-5 py-2.5 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] transition-all"
                    >
                      <span>Configure your profile</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      onClick={onOpenPlan}
                      className="flex items-center space-x-1.5 rounded-full border border-[#d9d0bf] bg-white px-4 py-2 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-colors"
                    >
                      <span>View active plan</span>
                    </button>
                  </div>

                  <div className="pt-3 flex items-center space-x-3 text-xs text-[#838e85]">
                    <span>Weekdays & weekends</span>
                    <span>·</span>
                    <span>100% session privacy</span>
                    <span>·</span>
                    <span>ACSM & ISSN grounded</span>
                  </div>
                </div>

                {/* Hero Preview Card (Matches Screenshot 1 "Reservation Preview" card exactly) */}
                <div className="lg:col-span-5">
                  <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#838e85]">
                        COACHING PROFILE
                      </span>
                      <span className="rounded-full bg-[#eef4f0] px-2.5 py-0.5 text-[11px] font-semibold text-[#1f4d36] flex items-center space-x-1">
                        <span>✓</span>
                        <span>{profile.primaryGoal ? 'Configured' : 'Ready'}</span>
                      </span>
                    </div>

                    <div>
                      <span className="font-mono text-xs text-[#ad5733] font-semibold">
                        ACTIVE TARGET
                      </span>
                      <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c] mt-0.5">
                        {profile.primaryGoal
                          ? profile.primaryGoal.replace(/_/g, ' ')
                          : 'General Fitness & Longevity'}
                      </h3>
                      <p className="text-xs text-[#576159] mt-1">
                        {profile.trainingDaysPerWeek || 3} days per week · ~
                        {profile.sessionDurationMinutes || 45} mins per session
                      </p>
                    </div>

                    {/* Schedule strip like the Mon-Sun row in screenshot */}
                    <div className="border-t border-[#f4efe4] pt-3">
                      <div className="flex items-center justify-between text-xs text-[#576159] mb-2">
                        <span>Weekly Frequency</span>
                        <span className="font-mono text-xs font-medium">
                          {profile.trainingDaysPerWeek || 3} Sessions / Week
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                          const isActive = i === 0 || i === 2 || i === 4;
                          return (
                            <div
                              key={day}
                              className={`py-1.5 rounded-md text-[10px] font-medium transition-colors ${
                                isActive
                                  ? 'bg-[#1f4d36] text-white font-semibold'
                                  : 'bg-[#f4efe4] text-[#838e85]'
                              }`}
                            >
                              {day}
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Recovery notice banner */}
                    <div className="rounded-xl bg-[#f4efe4] p-3 text-xs text-[#576159] flex items-center space-x-2">
                      <span className="text-[#1f4d36] font-bold">ℹ</span>
                      <span>
                        48-72h inter-session recovery planned between identical muscle groups.
                      </span>
                    </div>
                  </div>

                  <p className="mt-3 text-[11px] text-[#838e85] flex items-center space-x-1.5">
                    <span className="text-[#1f4d36]">🛡</span>
                    <span>Recommendations strictly respect injuries and medical constraints.</span>
                  </p>
                </div>
              </div>

              {/* Starter Query Cards (Clean white cards with terracotta kickers) */}
              <div className="mt-10 border-t border-[#e8e1d3] pt-6">
                <span className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block mb-3">
                  SUGGESTED CONVERSATION TOPICS
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {starters.map((starter, idx) => (
                    <button
                      key={idx}
                      onClick={() => onSendMessage(starter)}
                      className="text-left rounded-xl border border-[#e8e1d3] bg-[#ffffff] p-4 hover:border-[#1f4d36] hover:shadow-sm transition-all group"
                    >
                      <div className="flex items-center justify-between text-[11px] text-[#838e85] mb-1">
                        <span className="font-mono">PROMPT 0{idx + 1}</span>
                        <ArrowRight className="h-3 w-3 text-[#1f4d36] opacity-0 group-hover:opacity-100 transition-opacity" />
                      </div>
                      <p className="text-xs sm:text-[13px] font-medium text-[#19211c] leading-snug">
                        {starter}
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {messages.map((message) => {
            const isUser = message.role === 'user';
            const isError = message.isError;
            const isSafetyAlert = message.isSafetyAlert;

            return (
              <div
                key={message.id}
                className={`flex w-full ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {isUser ? (
                  /* User message bubble */
                  <div className="flex max-w-[85%] sm:max-w-[75%] space-x-2.5 flex-row-reverse space-x-reverse items-end">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1f4d36] text-white shadow-xs">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tr-xs bg-[#1f4d36] text-white px-5 py-3.5 shadow-sm text-sm font-sans-ui font-medium leading-relaxed">
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    </div>
                  </div>
                ) : (
                  /* Assistant message card */
                  <div className="w-full flex space-x-3.5 items-start">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7] font-serif-editorial font-bold text-sm shadow-2xs mt-1">
                      {isSafetyAlert ? <ShieldAlert className="h-4 w-4 text-[#ad5733]" /> : 'FM'}
                    </div>

                    <div className="flex-1 min-w-0 rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 sm:p-7 shadow-sm text-[#19211c]">
                      {/* Card Header */}
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#f4efe4] pb-3 mb-4">
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold block">
                            MODULE A · EVIDENCE COACHING
                          </span>
                          <h4 className="font-serif-editorial text-base font-bold text-[#19211c]">
                            FitMind Coach
                          </h4>
                        </div>

                        <div className="flex items-center space-x-2">
                          {message.isPersonalized && (
                            <span className="rounded-full bg-[#eef4f0] px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1f4d36] border border-[#d2e3d7]">
                              ✓ PERSONALIZED
                            </span>
                          )}
                          {isSafetyAlert && (
                            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[10px] font-mono font-bold text-red-800 border border-red-200">
                              ⚠️ SAFETY DIRECTIVE
                            </span>
                          )}
                          <span className="text-[11px] text-[#838e85] font-mono">
                            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      {/* Card Content */}
                      <div className="text-[#19211c] font-sans-ui text-sm sm:text-[14px] leading-relaxed">
                        <MarkdownRenderer content={message.content} />
                      </div>

                      {/* Retry on Error */}
                      {isError && (
                        <div className="mt-4 flex items-center space-x-2 border-t border-[#fecaca] pt-3">
                          <button
                            onClick={onRetry}
                            className="flex items-center space-x-1.5 rounded-full bg-[#fee2e2] px-4 py-1.5 text-xs font-semibold text-[#991b1b] hover:bg-[#fca5a5] transition-colors"
                          >
                            <RotateCcw className="h-3 w-3" />
                            <span>Retry Request</span>
                          </button>
                        </div>
                      )}

                      {/* Expandable Document Citations Drawer */}
                      {message.citations && message.citations.length > 0 && (
                        <div className="mt-5 border-t border-[#f4efe4] pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedCitationIds((prev) => ({
                                ...prev,
                                [message.id]: !prev[message.id],
                              }))
                            }
                            className="flex items-center space-x-2 text-xs font-semibold text-[#576159] hover:text-[#19211c] transition-colors"
                          >
                            <BookOpen className="h-3.5 w-3.5 text-[#1f4d36]" />
                            <span className="font-mono text-[10px] uppercase text-[#ad5733] font-bold">
                              {message.retrievalMethod === 'dense'
                                ? 'RAG EVIDENCE (DENSE EMBEDDINGS):'
                                : 'RAG EVIDENCE (TF-IDF):'}
                            </span>
                            <span className="text-[#19211c]">
                              {message.citations.length} cited{' '}
                              {message.citations.length === 1 ? 'passage' : 'passages'}
                            </span>
                            {expandedCitationIds[message.id] ? (
                              <ChevronUp className="h-3.5 w-3.5 text-[#576159]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-[#576159]" />
                            )}
                          </button>

                          {expandedCitationIds[message.id] && (
                            <div className="mt-2.5 space-y-2.5 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-xs">
                              {message.citations.map((cit) => (
                                <div
                                  key={`${message.id}-cit-${cit.citationIndex}-${cit.passageId}`}
                                  className="border-l-2 border-[#1f4d36] pl-3 py-0.5 space-y-1"
                                >
                                  <div className="flex items-center justify-between text-[11px]">
                                    <span className="font-semibold text-[#1f4d36]">
                                      [{cit.citationIndex}] {cit.docTitle} · Page {cit.pageNumber}
                                    </span>
                                    <span className="font-mono text-[#576159]">
                                      Score: {cit.score.toFixed(3)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#576159] leading-relaxed">
                                    {cit.snippet}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Expandable NLP Details Drawer */}
                      {message.nlpAnalysis && (
                        <div className="mt-5 border-t border-[#f4efe4] pt-3">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedNlpIds((prev) => ({
                                ...prev,
                                [message.id]: !prev[message.id],
                              }))
                            }
                            className="flex items-center space-x-2 text-xs font-semibold text-[#576159] hover:text-[#19211c] transition-colors"
                          >
                            <span className="font-mono text-[10px] uppercase text-[#ad5733] font-bold">
                              NLP DIAGNOSTIC:
                            </span>
                            <span className="text-[#19211c]">
                              {message.nlpAnalysis.intent.intentLabel} (
                              {(message.nlpAnalysis.intent.confidence * 100).toFixed(0)}%)
                            </span>
                            {expandedNlpIds[message.id] ? (
                              <ChevronUp className="h-3.5 w-3.5 text-[#576159]" />
                            ) : (
                              <ChevronDown className="h-3.5 w-3.5 text-[#576159]" />
                            )}
                          </button>

                          {expandedNlpIds[message.id] && (
                            <div className="mt-2.5 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-xs space-y-2">
                              <div className="grid grid-cols-2 gap-2 text-[11px]">
                                <div>
                                  <span className="text-[#838e85] block font-mono text-[10px] uppercase">Classified Intent:</span>
                                  <span className="font-semibold text-[#19211c]">
                                    {message.nlpAnalysis.intent.intent}
                                  </span>
                                </div>
                                <div>
                                  <span className="text-[#838e85] block font-mono text-[10px] uppercase">Posterior Confidence:</span>
                                  <span className="font-mono font-semibold text-[#1f4d36]">
                                    {(message.nlpAnalysis.intent.confidence * 100).toFixed(1)}%
                                  </span>
                                </div>
                              </div>

                              {message.nlpAnalysis.structuredSlots && (
                                <div className="border-t border-[#e8e1d3] pt-2 text-[11px]">
                                  <span className="text-[#838e85] block font-mono text-[10px] uppercase">Structured Slots Extracted:</span>
                                  <span className="font-mono text-[10px] text-[#576159] block mt-0.5">
                                    {JSON.stringify(
                                      {
                                        equipment: message.nlpAnalysis.structuredSlots.equipment,
                                        frequency: message.nlpAnalysis.structuredSlots.frequency_per_week,
                                        weight: message.nlpAnalysis.structuredSlots.weight_quantity,
                                        injuries: message.nlpAnalysis.structuredSlots.injuries_or_restrictions,
                                      },
                                      null,
                                      1
                                    )}
                                  </span>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Card Action Footer */}
                      <div className="mt-4 flex items-center justify-between border-t border-[#f4efe4] pt-3 text-[11px] text-[#838e85]">
                        <span className="font-mono text-[10px]">
                          {message.citations && message.citations.length > 0
                            ? `GROUNDED VIA ${
                                message.retrievalMethod === 'dense' ? 'DENSE EMBEDDINGS' : 'TF-IDF'
                              }`
                            : 'EVIDENCE VERIFIED'}
                        </span>
                        <button
                          onClick={() => handleCopy(message.id, message.content)}
                          className="flex items-center space-x-1 text-[#838e85] hover:text-[#19211c] transition-colors"
                          title="Copy response"
                        >
                          {copiedId === message.id ? (
                            <>
                              <Check className="h-3 w-3 text-[#1f4d36]" />
                              <span className="text-[#1f4d36] font-semibold">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>Copy response</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {/* Loading Indicator */}
          {isLoading && (
            <div className="flex items-center space-x-3 text-xs text-[#576159]">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#eef4f0] text-[#1f4d36]">
                <span className="font-serif-editorial font-bold text-sm">FM</span>
              </div>
              <div className="flex items-center space-x-2 rounded-xl border border-[#e8e1d3] bg-white px-4 py-2.5 shadow-sm">
                <div className="h-2 w-2 rounded-full bg-[#1f4d36] animate-pulse" />
                <span>
                  {uploadedDocCount > 0 &&
                  retrievalMethod === 'dense' &&
                  denseState.modelStatus === 'loading'
                    ? denseState.downloadStatusText
                    : uploadedDocCount > 0 &&
                      retrievalMethod === 'dense' &&
                      denseState.isIndexing
                    ? `Generating semantic chunk embeddings (${denseState.indexedCount}/${denseState.totalPassagesToIndex})...`
                    : 'Consulting exercise science literature...'}
                </span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Composer Box */}
      <div className="border-t border-[#e8e1d3] bg-[#fbf8f2] px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="relative rounded-2xl border border-[#d9d0bf] bg-[#ffffff] p-2 shadow-sm focus-within:border-[#1f4d36] focus-within:ring-1 focus-within:ring-[#1f4d36] transition-all">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a workout, recovery, or nutrition question (e.g., 'Build me a 3-day dumbbell routine')..."
              rows={2}
              className="w-full resize-none bg-transparent px-3 py-2 text-sm text-[#19211c] placeholder-[#838e85] focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#f4efe4] pt-2 px-2 text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="hidden sm:inline text-[11px] text-[#838e85]">
                  Press <kbd className="font-mono text-[10px] bg-[#f4efe4] px-1 py-0.5 rounded">Enter</kbd> to send
                </span>

                {/* RAG Retrieval Method Selector */}
                <div className="flex items-center space-x-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold">
                    RAG:
                  </span>
                  <div className="inline-flex items-center rounded-full border border-[#e8e1d3] bg-[#fbf8f2] p-0.5">
                    <button
                      type="button"
                      onClick={() => onChangeRetrievalMethod('tfidf')}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        retrievalMethod === 'tfidf'
                          ? 'bg-[#1f4d36] text-white'
                          : 'text-[#576159] hover:text-[#19211c]'
                      }`}
                    >
                      TF-IDF
                    </button>
                    <button
                      type="button"
                      onClick={() => onChangeRetrievalMethod('dense')}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                        retrievalMethod === 'dense'
                          ? 'bg-[#1f4d36] text-white'
                          : 'text-[#576159] hover:text-[#19211c]'
                      }`}
                    >
                      Dense (MiniLM)
                    </button>
                  </div>

                  {retrievalMethod === 'dense' &&
                    (denseState.modelStatus === 'loading' || denseState.isIndexing) && (
                      <span className="inline-flex items-center space-x-1 text-[11px] text-[#1f4d36]">
                        <Loader2 className="h-3 w-3 animate-spin" />
                        <span>
                          {denseState.modelStatus === 'loading'
                            ? `${denseState.downloadProgress}%`
                            : `${denseState.indexedCount}/${denseState.totalPassagesToIndex}`}
                        </span>
                      </span>
                    )}

                  {retrievalMethod === 'dense' && denseState.modelStatus === 'error' && (
                    <button
                      type="button"
                      onClick={onOpenLibrary}
                      className="text-[11px] text-[#991b1b] hover:underline"
                    >
                      Model error · check Library
                    </button>
                  )}

                  {uploadedDocCount === 0 && (
                    <button
                      type="button"
                      onClick={onOpenLibrary}
                      className="text-[11px] text-[#838e85] hover:text-[#1f4d36] hover:underline"
                    >
                      ({uploadedDocCount} docs uploaded)
                    </button>
                  )}
                </div>
              </div>

              <button
                onClick={handleSend}
                disabled={!inputText.trim() || isLoading}
                className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-4 py-1.5 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] disabled:opacity-40 transition-all"
              >
                <span>Send message</span>
                <Send className="h-3 w-3" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
