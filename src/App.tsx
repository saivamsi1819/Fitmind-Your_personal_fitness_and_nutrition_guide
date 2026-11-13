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
  DenseIndexState,
} from './types';
import { analyzeText } from './nlp/pipeline';
import { documentLibrary } from './retrieval/indexStore';
import { PlanManager } from './components/PlanManager';
import { Phase4TestSuite } from './components/Phase4TestSuite';
import { EvaluationDashboard } from './components/EvaluationDashboard';
import { DemonstrationMode } from './components/DemonstrationMode';
import { generatePersonalizedPlan, buildRecommendationTrace } from './utils/planGenerator';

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
  const [retrievalMethod, setRetrievalMethod] = useState<RetrievalMethod>('tfidf');
  const [uploadedDocCount, setUploadedDocCount] = useState<number>(() =>
    documentLibrary.getAllDocuments().length
  );
  const [denseState, setDenseState] = useState<DenseIndexState>(() =>
    documentLibrary.getDenseState()
  );
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    return !profile.primaryGoal;
  });
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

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

  // Subscribe to document library & dense embedding engine status
  useEffect(() => {
    setUploadedDocCount(documentLibrary.getAllDocuments().length);
    setDenseState(documentLibrary.getDenseState());

    const unsubDocs = documentLibrary.subscribe(() => {
      setUploadedDocCount(documentLibrary.getAllDocuments().length);
    });
    const unsubDense = documentLibrary.subscribeDenseState((next) => {
      setDenseState(next);
    });

    return () => {
      unsubDocs();
      unsubDense();
    };
  }, []);

  // Send message to server Gemini endpoint
  const handleSendMessage = async (text: string) => {
    if (!text.trim() || isLoading) return;

    setLastUserPrompt(text);
    const activeMethod = retrievalMethod;
    const nlpAnalysis = analyzeText(text, profile);

    const userMessage: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      role: 'user',
      content: text,
      timestamp: new Date().toISOString(),
      nlpAnalysis,
    };

    const updatedMessages = [...messages, userMessage];
    setMessages(updatedMessages);
    setIsLoading(true);

    // Background retry loop: automatically retries up to 3 times if transient errors occur
    const maxAttempts = 3;
    let attempt = 0;
    let success = false;
    let lastErrorDetail = 'Server communication error';

    try {
      // Phase 3 Retrieval: Execute strictly the selected retrieval pipeline (TF-IDF OR Dense)
      let retrievalResult: RetrievalResult;
      if (activeMethod === 'dense') {
        retrievalResult = await documentLibrary.queryDense(text, 3, 0.25);
      } else {
        retrievalResult = documentLibrary.query(text, 3, 0.12);
      }

      const hasRelevantPassages =
        retrievalResult.rankedPassages.length > 0 && !retrievalResult.isBelowThreshold;

      const retrievedPassagesPayload = hasRelevantPassages
        ? retrievalResult.rankedPassages.map((rp) => ({
            id: rp.passage.id,
            docTitle: rp.passage.docTitle,
            pageNumber: rp.passage.pageNumber,
            text: rp.passage.text,
            score: rp.score,
            matchedTerms: rp.matchedTerms,
          }))
        : [];

      const citations: CitationItem[] = hasRelevantPassages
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

            // Automatically bootstrap or align active plan if user discusses workout plans
            if (!currentPlan || nlpAnalysis.intent.intent === 'workout_plan') {
              const freshPlan = generatePersonalizedPlan({
                profile,
                userPrompt: text,
                detectedIntent: nlpAnalysis.intent.intent,
                detectedEquipment: nlpAnalysis.structuredSlots.equipment,
                retrievedCitations: citations,
              });
              if (!currentPlan) {
                setCurrentPlan(freshPlan);
              }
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

  // Retry the last failed message
  const handleRetry = () => {
    if (lastUserPrompt) {
      handleSendMessage(lastUserPrompt);
    }
  };

  // Onboarding completion
  const handleOnboardingComplete = (newProfile: FitnessProfile) => {
    setProfile(newProfile);
    setShowOnboarding(false);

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

I have configured your personalized weekly workout routine in the **Active Plan** tab. I will adapt all routine programming, rest intervals, and exercise selections to this profile. You can edit this anytime by clicking **Fitness Profile** in the top navigation.

What would you like to focus on first today?`,
      timestamp: new Date().toISOString(),
      isPersonalized: true,
    };

    setMessages((prev) => [...prev, confirmationMessage]);
  };

  // Session reset
  const handleResetSession = (clearProfileToo: boolean) => {
    setMessages([INITIAL_GREETING]);
    setLastUserPrompt(null);
    if (clearProfileToo) {
      setProfile(INITIAL_PROFILE);
      setCurrentPlan(null);
      setPreviousPlan(null);
      setShowOnboarding(true);
      documentLibrary.clearAllDocuments();
      sessionStorage.removeItem('fitmind_profile');
      sessionStorage.removeItem('fitmind_plan');
      sessionStorage.removeItem('fitmind_prev_plan');
      sessionStorage.removeItem('fitmind_user_uploaded_documents');
    }
    sessionStorage.removeItem('fitmind_chat');
    setActiveTab('chat');
  };

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#fbf8f2] font-sans-ui text-[#19211c] antialiased selection:bg-[#1f4d36] selection:text-white">
      {/* Top Header */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        profile={profile}
        onOpenResetModal={() => setIsResetModalOpen(true)}
      />

      {/* Main Body */}
      <main className="relative flex flex-1 flex-col overflow-hidden">
        {activeTab === 'chat' && (
          <div className="flex h-full flex-col">
            {/* Conversational Onboarding Flow */}
            {showOnboarding && (
              <div className="border-b border-[#e8e1d3] bg-[#fbf8f2] px-4 py-4 sm:px-6">
                <div className="mx-auto max-w-4xl">
                  <OnboardingFlow
                    currentProfile={profile}
                    onComplete={handleOnboardingComplete}
                    onDismiss={() => setShowOnboarding(false)}
                  />
                </div>
              </div>
            )}

            {/* Chat conversation */}
            <div className="flex-1 overflow-hidden">
              <ChatArea
                messages={messages}
                isLoading={isLoading}
                onSendMessage={handleSendMessage}
                onRetry={handleRetry}
                profile={profile}
                onOpenProfile={() => setIsProfileModalOpen(true)}
                onStartOnboarding={() => setShowOnboarding(true)}
                showOnboardingBanner={showOnboarding}
                onOpenNlpLab={(query) => {
                  if (query) setLastUserPrompt(query);
                  setActiveTab('nlp-lab');
                }}
                onOpenLibrary={() => setActiveTab('library')}
                onOpenPlan={() => setActiveTab('plan')}
                retrievalMethod={retrievalMethod}
                onChangeRetrievalMethod={setRetrievalMethod}
                uploadedDocCount={uploadedDocCount}
                denseState={denseState}
              />
            </div>
          </div>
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
              if (prefilledQuery) {
                handleSendMessage(prefilledQuery);
              }
              setActiveTab('chat');
            }}
            onNavigateToLibrary={() => setActiveTab('library')}
          />
        )}

        {activeTab === 'test-suite' && <Phase4TestSuite />}

        {activeTab === 'profile' && (
          <div className="flex-1 overflow-y-auto px-4 py-8 sm:px-8 bg-[#fbf8f2]">
            <div className="mx-auto max-w-4xl space-y-6">
              <div className="space-y-1">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                  MEMBER PARAMETERS · ATHLETIC PROFILE
                </div>
                <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-4">
                  <h1 className="font-serif-editorial text-4xl font-bold tracking-tight text-[#19211c]">
                    Your coaching parameters.
                  </h1>
                  <button
                    onClick={() => setIsProfileModalOpen(true)}
                    className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] transition-all"
                  >
                    <span>Edit parameters</span>
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 sm:p-8 shadow-sm">
                {/* Profile Readout Cards */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Primary Goal
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c]">
                      {profile.primaryGoal ? profile.primaryGoal.replace(/_/g, ' ') : 'Not yet set'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Experience Level
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c]">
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

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
                      Workout Location
                    </span>
                    <p className="mt-1 font-serif-editorial text-xl font-bold text-[#19211c]">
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
                            {eq}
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
                    onClick={() => setActiveTab('chat')}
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

        {activeTab === 'evaluation' && <EvaluationDashboard />}

        {activeTab === 'demo' && (
          <DemonstrationMode
            onLoadScenarioToChat={(prompt, scenarioProfile) => {
              setProfile(scenarioProfile);
              setActiveTab('chat');
              handleSendMessage(prompt);
            }}
          />
        )}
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
