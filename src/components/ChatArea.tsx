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
  BookOpen,
} from 'lucide-react';
import { ChatMessage, FitnessProfile } from '../types';
import { MarkdownRenderer } from '../utils/markdownRenderer';
import { HighlightedEquipmentText } from './EquipmentText';
import { documentLibrary } from '../retrieval/indexStore';

interface ChatAreaProps {
  messages: ChatMessage[];
  isLoading: boolean;
  onSendMessage: (content: string) => void;
  onRetry: () => void;
  profile: FitnessProfile;
  onOpenProfile: () => void;
  onStartOnboarding: () => void;
  showOnboardingBanner: boolean;
  showIntroOverview: boolean;
  onResumeConversation?: () => void;
  onOpenNlpLab?: (query?: string) => void;
  onOpenLibrary?: () => void;
  onOpenPlan?: () => void;
  onOpenEquipment?: (equipmentId: string) => void;
}

export const ChatArea: React.FC<ChatAreaProps> = ({
  messages,
  isLoading,
  onSendMessage,
  onRetry,
  profile,
  onStartOnboarding,
  showIntroOverview,
  onResumeConversation,
  onOpenLibrary,
  onOpenPlan,
  onOpenEquipment,
}) => {
  const [inputText, setInputText] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedNlpIds, setExpandedNlpIds] = useState<Record<string, boolean>>({});
  const [expandedCitationIds, setExpandedCitationIds] = useState<Record<string, boolean>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  useEffect(() => {
    if (showIntroOverview) {
      scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      scrollToBottom('smooth');
    }
  }, [messages, isLoading, showIntroOverview]);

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
    'What do WHO and FAO healthy diet guidelines recommend for daily sugars, fats, and carbohydrates?',
    'How much weekly moderate and vigorous physical activity do adults need according to Everybody Active, Every Day?',
    'Suggest practical workplace desk physical activity breaks from the CDC resource guide',
    'Build a 3-day hypertrophy and joint-safe strength routine tailored to my equipment',
  ];
  const indexedDocs = documentLibrary.getAllDocuments();

  const hasConversation = messages.length > 1;
  const shouldShowIntro = showIntroOverview;

  const daysPerWeek = profile.trainingDaysPerWeek || 3;
  const activeDayIndices = (() => {
    switch (daysPerWeek) {
      case 2:
        return new Set([0, 3]); // Mon, Thu
      case 4:
        return new Set([0, 1, 3, 4]); // Mon, Tue, Thu, Fri
      case 5:
        return new Set([0, 1, 2, 3, 4]); // Mon-Fri
      case 6:
        return new Set([0, 1, 2, 3, 4, 5]); // Mon-Sat
      default:
        return new Set([0, 2, 4]); // Mon, Wed, Fri
    }
  })();

  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputText(e.target.value);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 140)}px`;
    }
  };

  return (
    <div className="flex h-full min-h-0 flex-col bg-[#fbf8f2] text-[#19211c]">
      {/* Scrollable Conversation Stream */}
      <div ref={scrollContainerRef} className="flex-1 min-h-0 overflow-y-auto px-4 py-8 sm:px-8 lg:px-12">
        <div className="mx-auto max-w-[1360px] space-y-8">
          {/* Editorial Hero Banner (Main Intro Page) */}
          {shouldShowIntro && (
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

                    {hasConversation && onResumeConversation && (
                      <button
                        onClick={onResumeConversation}
                        className="flex items-center space-x-1.5 rounded-full border border-[#1f4d36]/40 bg-[#eef4f0] px-4 py-2 text-xs font-medium text-[#1f4d36] hover:bg-[#d2e3d7]/60 transition-colors"
                      >
                        <span>Resume conversation</span>
                      </button>
                    )}
                  </div>

                  <div className="pt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#838e85]">
                    <span>Weekdays & weekends</span>
                    <span>·</span>
                    <span>100% session privacy</span>
                    <span>·</span>
                    <span>{indexedDocs.length} pre-indexed WHO, CDC & PHE guides</span>
                  </div>
                </div>

                {/* Hero Preview Card */}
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
                      <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c] mt-0.5 capitalize">
                        {profile.primaryGoal
                          ? profile.primaryGoal.replace(/_/g, ' ')
                          : 'General Fitness & Longevity'}
                      </h3>
                      <p className="text-xs text-[#576159] mt-1">
                        {daysPerWeek} days per week · ~{profile.sessionDurationMinutes || 45} mins per session
                      </p>
                    </div>

                    {/* Schedule strip */}
                    <div className="border-t border-[#f4efe4] pt-3">
                      <div className="flex items-center justify-between text-xs text-[#576159] mb-2">
                        <span>Weekly Frequency</span>
                        <span className="font-mono text-xs font-medium">
                          {daysPerWeek} Sessions / Week
                        </span>
                      </div>
                      <div className="grid grid-cols-7 gap-1 text-center">
                        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, i) => {
                          const isActive = activeDayIndices.has(i);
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

              {/* Pre-Indexed Evidence Corpus Strip */}
              {indexedDocs.length > 0 && (
                <div className="mt-8 rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 shadow-sm">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-[#f4efe4] pb-3 mb-3.5">
                    <div className="flex items-center space-x-2">
                      <BookOpen className="h-4 w-4 text-[#1f4d36]" />
                      <div>
                        <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                          PRE-INDEXED KNOWLEDGE BASE · RAG ACTIVE
                        </span>
                        <h3 className="font-serif-editorial text-base font-bold text-[#19211c]">
                          {indexedDocs.length} Evidence Guides Ready for Overview & Chat Grounding
                        </h3>
                      </div>
                    </div>
                    {onOpenLibrary && (
                      <button
                        type="button"
                        onClick={onOpenLibrary}
                        className="inline-flex items-center space-x-1 text-xs font-medium text-[#1f4d36] hover:underline shrink-0"
                      >
                        <span>Explore in Library</span>
                        <ArrowRight className="h-3 w-3" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {indexedDocs.slice(0, 5).map((doc) => (
                      <div
                        key={doc.id}
                        className="rounded-xl border border-[#f4efe4] bg-[#fbf8f2] px-3 py-2.5 text-xs"
                      >
                        <p className="font-semibold text-[#19211c] truncate" title={doc.title}>
                          {doc.title}
                        </p>
                        <p className="text-[11px] font-mono text-[#838e85] mt-0.5">
                          {doc.pageCount} pages · {doc.passageCount} chunks
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Starter Query Cards */}
              <div className="mt-8 border-t border-[#e8e1d3] pt-6">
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
                        <HighlightedEquipmentText
                          text={starter}
                          onEquipmentClick={onOpenEquipment}
                          variant="subtle"
                        />
                      </p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Chat Messages */}
          {!shouldShowIntro && messages.map((message) => {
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
                  <div className="flex max-w-[88%] sm:max-w-[75%] space-x-2.5 flex-row-reverse space-x-reverse items-end">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#1f4d36] text-white shadow-sm">
                      <User className="h-4 w-4" />
                    </div>
                    <div className="rounded-2xl rounded-tr-sm bg-[#1f4d36] text-white px-5 py-3.5 shadow-sm text-sm font-sans-ui font-medium leading-relaxed break-words">
                      <p className="whitespace-pre-wrap">
                        <HighlightedEquipmentText
                          text={message.content}
                          onEquipmentClick={onOpenEquipment}
                          variant="on-dark"
                        />
                      </p>
                    </div>
                  </div>
                ) : (
                  /* Assistant message card */
                  <div className="w-full flex space-x-3 sm:space-x-3.5 items-start">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7] font-serif-editorial font-bold text-sm shadow-sm mt-1">
                      {isSafetyAlert ? <ShieldAlert className="h-4 w-4 text-[#ad5733]" /> : 'FM'}
                    </div>

                    <div className="flex-1 min-w-0 rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 sm:p-7 shadow-sm text-[#19211c]">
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

                        <div className="flex flex-wrap items-center gap-2">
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
                        <MarkdownRenderer
                          content={message.content}
                          onEquipmentClick={onOpenEquipment}
                        />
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
                              DOCUMENT CITATIONS:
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
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                    <span className="font-semibold text-[#1f4d36]">
                                      [{cit.citationIndex}] {cit.docTitle} · Page {cit.pageNumber}
                                    </span>
                                    <span className="font-mono text-[#576159]">
                                      Score: {cit.score.toFixed(3)}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-[#576159] leading-relaxed">
                                    <HighlightedEquipmentText
                                      text={cit.snippet}
                                      onEquipmentClick={onOpenEquipment}
                                    />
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
                            <div className="mt-2.5 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-xs space-y-2.5">
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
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
                                <div className="border-t border-[#e8e1d3] pt-2.5 text-[11px] space-y-1.5">
                                  <span className="text-[#838e85] block font-mono text-[10px] uppercase">
                                    Structured Slots Extracted:
                                  </span>
                                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-[10px] text-[#576159]">
                                    <div className="rounded-lg bg-white border border-[#e8e1d3] px-2.5 py-1.5">
                                      <span className="text-[#838e85]">Equipment: </span>
                                      <span className="text-[#19211c] font-semibold">
                                        {message.nlpAnalysis.structuredSlots.equipment?.length ? (
                                          <HighlightedEquipmentText
                                            text={message.nlpAnalysis.structuredSlots.equipment.join(', ')}
                                            onEquipmentClick={onOpenEquipment}
                                          />
                                        ) : (
                                          'None'
                                        )}
                                      </span>
                                    </div>
                                    <div className="rounded-lg bg-white border border-[#e8e1d3] px-2.5 py-1.5">
                                      <span className="text-[#838e85]">Frequency: </span>
                                      <span className="text-[#19211c] font-semibold">
                                        {message.nlpAnalysis.structuredSlots.frequency_per_week || 'Unspecified'}
                                      </span>
                                    </div>
                                    <div className="rounded-lg bg-white border border-[#e8e1d3] px-2.5 py-1.5">
                                      <span className="text-[#838e85]">Weight: </span>
                                      <span className="text-[#19211c] font-semibold">
                                        {message.nlpAnalysis.structuredSlots.weight_quantity || 'None'}
                                      </span>
                                    </div>
                                    <div className="rounded-lg bg-white border border-[#e8e1d3] px-2.5 py-1.5">
                                      <span className="text-[#838e85]">Injuries: </span>
                                      <span className="text-[#19211c] font-semibold">
                                        {message.nlpAnalysis.structuredSlots.injuries_or_restrictions?.length
                                          ? message.nlpAnalysis.structuredSlots.injuries_or_restrictions.join(', ')
                                          : 'None'}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Card Action Footer */}
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#f4efe4] pt-3 text-[11px] text-[#838e85]">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="font-mono text-[10px]">EVIDENCE VERIFIED</span>
                          {message.planSnapshot && onOpenPlan && (
                            <button
                              type="button"
                              onClick={onOpenPlan}
                              className="inline-flex items-center space-x-1 font-semibold text-[#1f4d36] hover:underline"
                            >
                              <span>Synced to Workout Plan</span>
                              <ArrowRight className="h-3 w-3" />
                            </button>
                          )}
                        </div>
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
                <span>Consulting exercise science literature...</span>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>
      </div>

      {/* Input Composer Box */}
      <div className="border-t border-[#e8e1d3] bg-[#fbf8f2] px-4 py-4 sm:px-8 lg:px-12 shrink-0">
        <div className="mx-auto max-w-[1360px]">
          <div className="relative rounded-2xl border border-[#d9d0bf] bg-[#ffffff] p-2 shadow-sm focus-within:border-[#1f4d36] focus-within:ring-1 focus-within:ring-[#1f4d36] transition-all">
            <textarea
              ref={textareaRef}
              value={inputText}
              onChange={handleTextareaChange}
              onKeyDown={handleKeyDown}
              placeholder="Ask a workout, recovery, or nutrition question (e.g., 'Build me a 3-day dumbbell routine')..."
              rows={2}
              className="w-full max-h-36 resize-none bg-transparent px-3 py-2 text-sm text-[#19211c] placeholder-[#838e85] focus:outline-none"
            />

            <div className="flex items-center justify-between border-t border-[#f4efe4] pt-2 px-2 text-xs">
              <span className="text-[11px] text-[#838e85]">
                Press <kbd className="font-mono text-[10px] bg-[#f4efe4] px-1 py-0.5 rounded">Enter</kbd> to send
              </span>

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
