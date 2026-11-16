import React, { useState, useEffect } from 'react';
import { Header } from './components/Header';
import { ChatArea } from './components/ChatArea';
import { OnboardingFlow } from './components/OnboardingFlow';
import { ProfileModal } from './components/ProfileModal';
import { NlpLabView } from './components/NlpLabView';
import { FitnessLibraryView } from './components/FitnessLibraryView';
import { ResetConfirmModal } from './components/ResetConfirmModal';
import {
  ActiveTab,
  ChatMessage,
  FitnessProfile,
  CitationItem,
  FitnessPlan,
  RetrievalMethod,
  RetrievalResult,
} from './types';
import { analyzeTextAsync } from './nlp/pipeline';
import { fetchRagDocuments, RagDocumentSummary, searchRagDense } from './retrieval/ragApi';
import { PlanManager } from './components/PlanManager';
import { Phase4TestSuite } from './components/Phase4TestSuite';
import { VisualGuideView } from './components/VisualGuideView';
import { HighlightedEquipmentText } from './components/EquipmentText';
import {
  generatePersonalizedPlan,
  buildRecommendationTrace,
  buildPlanFromCoachSuggestion,
} from './utils/planGenerator';

const INITIAL_PROFILE: FitnessProfile = {
  primaryGoal: '',
  experienceLevel: '',
  ageRange: '',
  trainingDaysPerWeek: 3,
  sessionDurationMinutes: 45,
  workoutLocation: 'commercial_gym',
  availableEquipment: ['Bodyweight'],
  exercisePreferences: ['Strength Training'],
  dislikedMovements: '',
  injuriesOrLimitations: '',
  dietaryPreferences: [],
  sleepHoursPerNight: '7-8 hours',
  energyRecoveryNotes: '',
  completedSessionsCount: 0,
  completedSessionIds: [],
  completedExerciseIds: [],
};

const INITIAL_GREETING: ChatMessage = {
  id: 'msg-welcome-01',
  role: 'assistant',
  content: `👋 **Welcome to FitMind!** I'm your evidence-informed fitness and wellness coach (Phase 1 Foundation).

I can help you build science-backed workout splits, adapt exercises for joint discomfort, calculate macronutrient guidelines, and establish sustainable recovery habits.

💡 **Quick tip:** To receive personalized recommendations tailored to your exact equipment, schedule, and injury considerations, complete the quick onboarding above or ask any fitness question to begin!`,
  timestamp: new Date().toISOString(),
  isPersonalized: false,
};

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat');
  const [profile, setProfile] = useState<FitnessProfile>(() => {
    try {
      const saved = sessionStorage.getItem('fitmind_profile');
      return saved ? JSON.parse(saved) : INITIAL_PROFILE;
    } catch {
      return INITIAL_PROFILE;
    }
  });

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = sessionStorage.getItem('fitmind_chat');
      return saved ? JSON.parse(saved) : [INITIAL_GREETING];
    } catch {
      return [INITIAL_GREETING];
    }
  });

  const [isLoading, setIsLoading] = useState(false);
  const [lastUserPrompt, setLastUserPrompt] = useState<string | null>(null);
  const [showIntroOverview, setShowIntroOverview] = useState<boolean>(true);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [focusedEquipmentId, setFocusedEquipmentId] = useState<string | null>(null);
  const [visualReturnTab, setVisualReturnTab] = useState<ActiveTab | null>(null);
  const [indexedDocuments, setIndexedDocuments] = useState<RagDocumentSummary[]>([]);

  const syncRagDocuments = async () => {
    try {
      const res = await fetchRagDocuments();
      setIndexedDocuments(res.documents);
      return res.documents.length;
    } catch {
      return 0;
    }
  };

  useEffect(() => {
    void syncRagDocuments();
  }, []);

  const [currentPlan, setCurrentPlan] = useState<FitnessPlan | null>(() => {
    try {
      const saved = sessionStorage.getItem('fitmind_plan');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  const [previousPlan, setPreviousPlan] = useState<FitnessPlan | null>(() => {
    try {
      const saved = sessionStorage.getItem('fitmind_prev_plan');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });

  // Sync to session storage (strictly session-bound)
  useEffect(() => {
    try {
      sessionStorage.setItem('fitmind_profile', JSON.stringify(profile));
    } catch (e) {
      console.warn('Session storage write error:', e);
    }
  }, [profile]);

  useEffect(() => {
    try {
      sessionStorage.setItem('fitmind_chat', JSON.stringify(messages));
    } catch (e) {
      console.warn('Session storage write error:', e);
    }
  }, [messages]);

  useEffect(() => {
    try {
      if (currentPlan) {
        sessionStorage.setItem('fitmind_plan', JSON.stringify(currentPlan));
      }
    } catch (e) {
      console.warn('Session storage write error:', e);
    }
  }, [currentPlan]);

  useEffect(() => {
    try {
      if (previousPlan) {
        sessionStorage.setItem('fitmind_prev_plan', JSON.stringify(previousPlan));
      }
    } catch (e) {
      console.warn('Session storage write error:', e);
    }
  }, [previousPlan]);

  /**
   * Submits user message to local NLP pipeline and server-side chat proxy.
   */
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    setLastUserPrompt(text);
    setShowOnboarding(false);
    setShowIntroOverview(false);
    setIsLoading(true);

    // Run MiniLM semantic intent classification + NLP pipeline and SQLite vector RAG search
    const nlpAnalysis = await analyzeTextAsync(text, profile);

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      nlpAnalysis,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);

    // Background retry loop: automatically retries up to 3 times if transient errors occur
    const maxAttempts = 3;
    let attempt = 0;
    let success = false;
    let lastErrorDetail = 'Server communication error';

    try {
      // Phase 3 Retrieval: Query persistent SQLite + sqlite-vec dense KNN vector index (384-d MiniLM)
      let activeMethod: RetrievalMethod = 'dense';
      let retrievalResult: RetrievalResult | undefined;

      try {
        const ragResponse = await searchRagDense(text, {
          topK: 4,
          relevanceThreshold: 0.25,
        });
        if (ragResponse.stats.documentCount !== indexedDocuments.length) {
          void syncRagDocuments();
        }
        if (ragResponse.stats.documentCount > 0) {
          retrievalResult = ragResponse.denseResult;
        }
      } catch (ragErr) {
        console.warn('SQLite RAG search skipped:', ragErr);
      }

      const hasRelevantPassages = Boolean(
        retrievalResult &&
          retrievalResult.rankedPassages.length > 0 &&
          !retrievalResult.isBelowThreshold
      );

      const retrievedPassagesPayload =
        hasRelevantPassages && retrievalResult
          ? retrievalResult.rankedPassages.map((rp) => ({
              id: rp.passage.id,
              docTitle: rp.passage.docTitle,
              pageNumber: rp.passage.pageNumber,
              text: rp.passage.text,
              score: rp.score,
              matchedTerms: rp.matchedTerms,
            }))
          : [];

      const citations: CitationItem[] =
        hasRelevantPassages && retrievalResult
          ? retrievalResult.rankedPassages.map((rp, idx) => ({
              citationIndex: idx + 1,
              passageId: rp.passage.id,
              docTitle: rp.passage.docTitle,
              pageNumber: rp.passage.pageNumber,
              snippet: rp.passage.text.slice(0, 220) + (rp.passage.text.length > 220 ? '...' : ''),
              score: rp.score,
            }))
          : [];
      while (attempt < maxAttempts && !success) {
        attempt++;
        try {
          const response = await fetch('/api/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              messages: updatedMessages.map((m) => ({
                role: m.role,
                content: m.content,
              })),
              profile,
              nlp: nlpAnalysis,
              retrievalMethod: activeMethod,
              retrievedPassages: retrievedPassagesPayload,
            }),
          });

          const rawText = await response.text();
          let data: any = null;

          try {
            data = JSON.parse(rawText);
          } catch {
            if (attempt < maxAttempts) {
              await new Promise((r) => setTimeout(r, 1000));
              continue;
            }
            throw new Error('Temporary gateway delay. Please try again.');
          }

          if (!response.ok) {
            lastErrorDetail = data?.error || 'Server request failed';
            if (attempt < maxAttempts) {
              await new Promise((r) => setTimeout(r, 1000));
              continue;
            }
            break;
          }

          if (data?.message) {
            const recommendationTrace = buildRecommendationTrace(
              profile,
              nlpAnalysis.intent.intent,
              nlpAnalysis.intent.confidence,
              text,
              citations
            );

            // Sync coach-suggested workout directly into Workout Plan whenever coach proposes exercises/routines
            const coachSuggestedPlan = buildPlanFromCoachSuggestion({
              suggestedPlan: data.suggestedPlan || null,
              coachMarkdown: data.message.content,
              profile,
              userPrompt: text,
              retrievedCitations: citations,
              previousVersion: currentPlan?.version || 0,
            });

            if (coachSuggestedPlan) {
              if (currentPlan) {
                setPreviousPlan(currentPlan);
              }
              setCurrentPlan(coachSuggestedPlan);
            } else if (!currentPlan && nlpAnalysis.intent.intent === 'workout_plan') {
              const freshPlan = generatePersonalizedPlan({
                profile,
                userPrompt: text,
                detectedIntent: nlpAnalysis.intent.intent,
                detectedEquipment: nlpAnalysis.structuredSlots.equipment,
                retrievedCitations: citations,
              });
              setCurrentPlan(freshPlan);
            }

            const assistantMsg: ChatMessage = {
              id: `msg-${Date.now()}`,
              role: 'assistant',
              content: data.message.content,
              timestamp: data.message.timestamp || new Date().toISOString(),
              isPersonalized: Boolean(data.message.isPersonalized),
              isSafetyAlert: Boolean(data.message.isSafetyAlert),
              retrievalMethod: activeMethod,
              retrievalResult: hasRelevantPassages ? retrievalResult : undefined,
              citations: hasRelevantPassages ? citations : undefined,
              recommendationTrace,
              ...(coachSuggestedPlan ? { planSnapshot: coachSuggestedPlan } : {}),
            };
            setMessages((prev) => [...prev, assistantMsg]);
            success = true;
            return;
          }
        } catch (subErr: unknown) {
          lastErrorDetail = subErr instanceof Error ? subErr.message : 'Network error';
          if (attempt < maxAttempts) {
            await new Promise((r) => setTimeout(r, 1200));
            continue;
          }
        }
      }

      if (!success) {
        const errorMessage: ChatMessage = {
          id: `msg-err-${Date.now()}`,
          role: 'assistant',
          content: `⚠️ **Unable to complete request**\n\n${lastErrorDetail}\n\nYou can click **Retry Request** below or adjust your prompt.`,
          timestamp: new Date().toISOString(),
          isError: true,
          isPersonalized: false,
        };
        setMessages((prev) => [...prev, errorMessage]);
      }
    } catch (err: unknown) {
      console.error('Chat error:', err);
      const errStr = err instanceof Error ? err.message : 'Network error';
      const netErrorMessage: ChatMessage = {
        id: `msg-err-${Date.now()}`,
        role: 'assistant',
        content: `⚠️ **Network Connection Error**\n\nCould not reach the FitMind server (${errStr}). Please verify your connection, then click **Retry Request**.`,
        timestamp: new Date().toISOString(),
        isError: true,
        isPersonalized: false,
      };
      setMessages((prev) => [...prev, netErrorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Retries the last failed message request.
   */
  const handleRetry = () => {
    if (lastUserPrompt) {
      handleSendMessage(lastUserPrompt);
    }
  };

  /**
   * Saves user profile and bootstraps personalized workout plan.
   */
  const handleOnboardingComplete = (newProfile: FitnessProfile) => {
    setProfile(newProfile);
    setShowOnboarding(false);
    setShowIntroOverview(false);

    // Bootstrap personalized plan
    const newPlan = generatePersonalizedPlan({ profile: newProfile });
    setCurrentPlan(newPlan);

    const goalLabel = newProfile.primaryGoal
      ? newProfile.primaryGoal.replace(/_/g, ' ')
      : 'General Fitness';

    const confirmationMessage: ChatMessage = {
      id: `msg-onboard-${Date.now()}`,
      role: 'assistant',
      content: `🎯 **Your FitMind Profile is Now Configured!**

- **Primary Goal:** ${goalLabel.toUpperCase()}
- **Experience Level:** ${newProfile.experienceLevel || 'Not specified'}
- **Training Frequency:** ${newProfile.trainingDaysPerWeek} days/week (~${newProfile.sessionDurationMinutes} min/session)
- **Available Equipment:** ${newProfile.availableEquipment.length > 0 ? newProfile.availableEquipment.join(', ') : 'Bodyweight only'}
${newProfile.injuriesOrLimitations ? `- **Health/Joint Precautions:** ${newProfile.injuriesOrLimitations}` : ''}

I have configured your personalized weekly workout routine in the **Workout Plan** tab. I will adapt all routine programming, rest intervals, and exercise selections to this profile. You can edit this anytime from the **Profile** tab.

What would you like to focus on first today?`,
      timestamp: new Date().toISOString(),
      isPersonalized: true,
    };

    setMessages((prev) => [...prev, confirmationMessage]);
  };

  /**
   * Clears chat state and session storage.
   */
  const handleResetSession = (clearProfileToo: boolean) => {
    setMessages([INITIAL_GREETING]);
    setLastUserPrompt(null);
    if (clearProfileToo) {
      setProfile(INITIAL_PROFILE);
      setCurrentPlan(null);
      setPreviousPlan(null);
      sessionStorage.removeItem('fitmind_profile');
      sessionStorage.removeItem('fitmind_plan');
      sessionStorage.removeItem('fitmind_prev_plan');
    }
    sessionStorage.removeItem('fitmind_chat');
    setShowOnboarding(false);
    setShowIntroOverview(true);
    setActiveTab('chat');
  };

  const TAB_LABELS: Record<ActiveTab, string> = {
    chat: 'Overview & Chat',
    plan: 'Workout Plan',
    'visual-guide': 'Visual Guide',
    'nlp-lab': 'NLP Lab',
    library: 'Library',
    'test-suite': 'Test Suite',
    profile: 'Profile',
  };

  /**
   * Navigates to the Visual Guide for a selected equipment item or exercise.
   */
  const handleOpenEquipment = (equipmentId: string, sourceTab?: ActiveTab) => {
    const returnSource = sourceTab || activeTab;
    setVisualReturnTab(returnSource !== 'visual-guide' ? returnSource : null);
    setFocusedEquipmentId(equipmentId);
    setShowOnboarding(false);
    setIsProfileModalOpen(false);
    setActiveTab('visual-guide');
  };

  const hasConversationHistory = messages.length > 1;

  return (
    <div className="flex h-screen w-full flex-col overflow-hidden bg-[#fbf8f2] font-sans-ui text-[#19211c] antialiased selection:bg-[#1f4d36] selection:text-white">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          setShowOnboarding(false);
          if (tab === 'chat') {
            setShowIntroOverview(!hasConversationHistory);
            void syncRagDocuments();
          }
        }}
        profile={profile}
        onOpenResetModal={() => setIsResetModalOpen(true)}
        onLogoClick={() => {
          setActiveTab('chat');
          setShowOnboarding(false);
          setShowIntroOverview(true);
          setIsProfileModalOpen(false);
          setIsResetModalOpen(false);
          void syncRagDocuments();
        }}
      />

      {/* Main Body */}
      <main className="relative flex flex-1 min-h-0 flex-col overflow-hidden">
        {activeTab === 'chat' && (
          showOnboarding ? (
            <div className="flex-1 min-h-0 overflow-y-auto bg-[#fbf8f2] px-4 py-8 sm:px-8 lg:px-12">
              <div className="mx-auto max-w-5xl">
                <OnboardingFlow
                  currentProfile={profile}
                  onComplete={handleOnboardingComplete}
                  onDismiss={() => setShowOnboarding(false)}
                  onOpenEquipment={(id) => handleOpenEquipment(id, 'chat')}
                />
              </div>
            </div>
          ) : (
            <div className="flex-1 min-h-0 overflow-hidden">
              <ChatArea
                messages={messages}
                isLoading={isLoading}
                onSendMessage={handleSendMessage}
                onRetry={handleRetry}
                profile={profile}
                onOpenProfile={() => setIsProfileModalOpen(true)}
                onStartOnboarding={() => setShowOnboarding(true)}
                showOnboardingBanner={showOnboarding}
                showIntroOverview={showIntroOverview}
                onResumeConversation={() => setShowIntroOverview(false)}
                onOpenNlpLab={(query) => {
                  if (query) setLastUserPrompt(query);
                  setActiveTab('nlp-lab');
                }}
                onOpenLibrary={() => setActiveTab('library')}
                onOpenPlan={() => setActiveTab('plan')}
                onOpenEquipment={(id) => handleOpenEquipment(id, 'chat')}
                indexedDocuments={indexedDocuments}
              />
            </div>
          )
        )}

        {activeTab === 'plan' && (
          <PlanManager
            currentPlan={currentPlan}
            previousPlan={previousPlan}
            onUpdatePlan={(newPlan, _diff) => {
              if (currentPlan) {
                setPreviousPlan(currentPlan);
              }
              setCurrentPlan(newPlan);
            }}
            profile={profile}
            onUpdateProfile={(updated) => {
              setProfile(updated);
            }}
            onNavigateToChat={(prefilledQuery) => {
              setShowOnboarding(false);
              setShowIntroOverview(false);
              setActiveTab('chat');
              if (prefilledQuery) {
                handleSendMessage(prefilledQuery);
              }
            }}
            onNavigateToLibrary={() => setActiveTab('library')}
            onOpenEquipment={(id) => handleOpenEquipment(id, 'plan')}
          />
        )}

        {activeTab === 'visual-guide' && (
          <VisualGuideView
            focusedVisualId={focusedEquipmentId}
            onSelectVisualFocus={setFocusedEquipmentId}
            returnTabLabel={visualReturnTab ? TAB_LABELS[visualReturnTab] : null}
            onReturnBack={
              visualReturnTab
                ? () => {
                    setActiveTab(visualReturnTab);
                  }
                : undefined
            }
            onAskCoachAboutItem={(item) => {
              setShowOnboarding(false);
              setShowIntroOverview(false);
              setActiveTab('chat');
              if (item.kind === 'exercise') {
                handleSendMessage(
                  `Can you explain proper form cues, common mistakes to avoid, and joint-friendly regressions for ${item.name}?`
                );
              } else {
                handleSendMessage(
                  `What exercises can I perform using ${item.name}, and what form and safety cues should I keep in mind?`
                );
              }
            }}
          />
        )}

        {activeTab === 'test-suite' && <Phase4TestSuite />}

        {activeTab === 'profile' && (
          <div className="flex-1 min-h-0 overflow-y-auto px-4 py-8 sm:px-8 lg:px-12 bg-[#fbf8f2]">
            <div className="mx-auto max-w-[1360px] space-y-6">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                  MEMBER PARAMETERS · ATHLETIC PROFILE
                </div>
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <h1 className="font-serif-editorial text-3xl sm:text-4xl font-bold tracking-tight text-[#19211c]">
                    Your coaching parameters.
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      onClick={() => {
                        setActiveTab('chat');
                        setShowOnboarding(true);
                      }}
                      className="flex items-center space-x-1.5 rounded-full border border-[#d9d0bf] bg-white px-4 py-2 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-all"
                    >
                      <span>6-Step Wizard</span>
                    </button>
                    <button
                      onClick={() => setIsProfileModalOpen(true)}
                      className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] transition-all"
                    >
                      <span>Edit parameters</span>
                    </button>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 sm:p-8 shadow-sm">
                {/* Profile Readout Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Primary Goal
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c] capitalize">
                      {profile.primaryGoal ? profile.primaryGoal.replace(/_/g, ' ') : 'Not yet set'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Experience Level
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c] capitalize">
                      {profile.experienceLevel ? profile.experienceLevel : 'Not yet set'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Schedule & Frequency
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c]">
                      {profile.trainingDaysPerWeek || 3} days/week (~{profile.sessionDurationMinutes || 45} mins)
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 sm:col-span-2">
                    {(() => {
                      const fallbackKey = [
                        profile.primaryGoal,
                        profile.experienceLevel,
                        profile.trainingDaysPerWeek,
                        profile.sessionDurationMinutes,
                        (profile.availableEquipment || []).join('|'),
                        profile.injuriesOrLimitations || '',
                      ].join('::');
                      const activePlanForProfile = currentPlan || generatePersonalizedPlan({ profile });
                      const scopeKey = currentPlan ? currentPlan.id : `default:${fallbackKey}`;
                      const doneSessionIds = profile.completedSessionIds || [];
                      const doneExerciseIds = profile.completedExerciseIds || [];
                      const activeDaySession =
                        activePlanForProfile.sessions.find((s) => {
                          const doneInDay = s.exercises.filter((ex) =>
                            doneExerciseIds.includes(`${scopeKey}:${s.id}:${ex.id}`)
                          ).length;
                          return doneInDay > 0 && doneInDay < s.exercises.length;
                        }) ||
                        activePlanForProfile.sessions.find(
                          (s) => !doneSessionIds.includes(`${scopeKey}:${s.id}`)
                        ) ||
                        activePlanForProfile.sessions[activePlanForProfile.sessions.length - 1];
                      const totalDailyExercises = activeDaySession ? activeDaySession.exercises.length : 0;
                      const doneDailyExercises = activeDaySession
                        ? activeDaySession.exercises.filter((ex) =>
                            doneExerciseIds.includes(`${scopeKey}:${activeDaySession.id}:${ex.id}`)
                          ).length
                        : 0;
                      const dailyPercent =
                        totalDailyExercises > 0
                          ? Math.round((doneDailyExercises / totalDailyExercises) * 100)
                          : 0;
                      return (
                        <div className="space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                              Daily Training Progress{activeDaySession ? ` · ${activeDaySession.dayName.split(':')[0]}` : ''}
                            </span>
                            <span className="font-mono text-xs font-bold text-[#1f4d36]">
                              {doneDailyExercises} / {totalDailyExercises} exercises ({dailyPercent}%)
                            </span>
                          </div>
                          <div className="h-2.5 w-full rounded-full bg-[#e8e1d3] overflow-hidden">
                            <div
                              className="h-full rounded-full bg-[#1f4d36] transition-all duration-300"
                              style={{ width: `${dailyPercent}%` }}
                            />
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Workout Location
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c] capitalize">
                      {profile.workoutLocation ? profile.workoutLocation.replace(/_/g, ' ') : 'Commercial Gym'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 sm:col-span-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Available Equipment
                    </span>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {profile.availableEquipment.length > 0 ? (
                        profile.availableEquipment.map((eq) => (
                          <span
                            key={eq}
                            className="rounded-full bg-[#ffffff] border border-[#d9d0bf] px-3 py-1 text-xs text-[#19211c] font-medium"
                          >
                            <HighlightedEquipmentText
                              text={eq}
                              onEquipmentClick={(id) => handleOpenEquipment(id, 'profile')}
                            />
                          </span>
                        ))
                      ) : (
                        <span className="text-xs text-[#838e85]">Bodyweight only</span>
                      )}
                    </div>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 sm:col-span-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Injuries & Movement Limitations
                    </span>
                    <p className="mt-1 text-xs text-[#576159]">
                      {profile.injuriesOrLimitations || 'None reported (Standard movement mechanics apply)'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 sm:col-span-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Diet & Recovery
                    </span>
                    <p className="mt-1 text-xs text-[#576159]">
                      Diet: {profile.dietaryPreferences.length > 0 ? profile.dietaryPreferences.join(', ') : 'Omnivore'} | Sleep: {profile.sleepHoursPerNight || '7-8 hours'}
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex justify-end">
                  <button
                    onClick={() => {
                      setShowOnboarding(false);
                      setShowIntroOverview(!hasConversationHistory);
                      setActiveTab('chat');
                    }}
                    className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white hover:bg-[#173b29] transition-all"
                  >
                    Go to Coach Chat
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'nlp-lab' && (
          <NlpLabView
            onBackToChat={() => setActiveTab('chat')}
            latestUserChatMessage={lastUserPrompt || ''}
            profile={profile}
          />
        )}

        {activeTab === 'library' && <FitnessLibraryView onBackToChat={() => setActiveTab('chat')} />}
      </main>

      {/* Edit Profile Modal */}
      <ProfileModal
        profile={profile}
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
        onSave={(updated) => {
          setProfile(updated);
          setShowOnboarding(false);
          const freshPlan = generatePersonalizedPlan({ profile: updated });
          if (currentPlan) {
            setPreviousPlan(currentPlan);
          }
          setCurrentPlan(freshPlan);
        }}
      />

      {/* Reset Session Confirmation Modal */}
      <ResetConfirmModal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleResetSession}
      />
    </div>
  );
}
