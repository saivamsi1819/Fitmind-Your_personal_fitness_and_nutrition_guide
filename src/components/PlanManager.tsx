import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  ChevronDown,
  ChevronUp,
  ArrowRight,
  Sparkles,
  Check,
  Dumbbell,
  Shield,
  RotateCcw,
  Eye,
  Utensils,
} from 'lucide-react';
import { FitnessPlan, FitnessProfile, PlanVersionDiff, UserFeedback, FitnessGoal, ExperienceLevel } from '../types';
import { adjustPlanWithFeedback, generatePersonalizedPlan, generateSessionNutrition } from '../utils/planGenerator';
import { HighlightedEquipmentText } from './EquipmentText';
import { findExerciseByTerm } from '../utils/visualCatalog';

interface PlanManagerProps {
  currentPlan: FitnessPlan | null;
  previousPlan: FitnessPlan | null;
  onUpdatePlan: (newPlan: FitnessPlan, diff?: PlanVersionDiff) => void;
  profile: FitnessProfile;
  onUpdateProfile: (updated: FitnessProfile) => void;
  onNavigateToChat: (prefilledQuery?: string) => void;
  onNavigateToLibrary: () => void;
  onOpenEquipment?: (equipmentId: string) => void;
}

export const PlanManager: React.FC<PlanManagerProps> = ({
  currentPlan,
  previousPlan,
  onUpdatePlan,
  profile,
  onUpdateProfile,
  onNavigateToChat,
  onOpenEquipment,
}) => {
  const [selectedDayIndex, setSelectedDayIndex] = useState(0);
  const [isExplanationOpen, setIsExplanationOpen] = useState(true);
  const [activeDiff, setActiveDiff] = useState<PlanVersionDiff | null>(null);
  const [feedbackSuccess, setFeedbackSuccess] = useState<string | null>(null);
  const [showAdjustDrawer, setShowAdjustDrawer] = useState(false);

  // Quick edit state
  const [editGoal, setEditGoal] = useState<FitnessGoal | ''>(profile.primaryGoal || 'general_fitness');
  const [editDays, setEditDays] = useState<number>(profile.trainingDaysPerWeek || 3);
  const [editLevel, setEditLevel] = useState<ExperienceLevel | ''>(profile.experienceLevel || 'beginner');
  const [editEquipment, setEditEquipment] = useState<string[]>(profile.availableEquipment || ['Bodyweight']);

  const fallbackPlanKey = [
    profile.primaryGoal,
    profile.experienceLevel,
    profile.trainingDaysPerWeek,
    profile.sessionDurationMinutes,
    (profile.availableEquipment || []).join('|'),
    profile.injuriesOrLimitations || '',
  ].join('::');

  const fallbackPlan = useMemo(
    () => generatePersonalizedPlan({ profile }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [fallbackPlanKey]
  );

  const activePlan = currentPlan || fallbackPlan;

  useEffect(() => {
    setEditGoal(profile.primaryGoal || 'general_fitness');
    setEditDays(profile.trainingDaysPerWeek || 3);
    setEditLevel(profile.experienceLevel || 'beginner');
    setEditEquipment(profile.availableEquipment || ['Bodyweight']);
  }, [profile]);

  useEffect(() => {
    setSelectedDayIndex(0);
  }, [activePlan.id]);

  useEffect(() => {
    if (selectedDayIndex >= activePlan.sessions.length) {
      setSelectedDayIndex(0);
    }
  }, [activePlan.sessions.length, selectedDayIndex]);

  const handleApplyFeedback = (type: UserFeedback['type'], notes?: string) => {
    const { updatedPlan, diff } = adjustPlanWithFeedback(activePlan, type, profile, notes);
    onUpdatePlan(updatedPlan, diff);
    setActiveDiff(diff);
    setFeedbackSuccess(`Plan adjusted for "${type.replace(/_/g, ' ')}"`);
    setTimeout(() => setFeedbackSuccess(null), 4000);
  };

  const handleApplyQuickProfileUpdate = () => {
    const updatedProfile: FitnessProfile = {
      ...profile,
      primaryGoal: editGoal || profile.primaryGoal,
      trainingDaysPerWeek: editDays,
      experienceLevel: editLevel || profile.experienceLevel,
      availableEquipment: editEquipment,
      lastUpdated: new Date().toISOString(),
    };
    onUpdateProfile(updatedProfile);

    const { updatedPlan, diff } = adjustPlanWithFeedback(activePlan, 'goal_change', updatedProfile);
    onUpdatePlan(updatedPlan, diff);
    setActiveDiff(diff);
    setShowAdjustDrawer(false);
    setFeedbackSuccess('Schedule and equipment parameters updated.');
    setTimeout(() => setFeedbackSuccess(null), 4000);
  };

  const currentSession = activePlan.sessions[selectedDayIndex] || activePlan.sessions[0];

  const planScopeKey = currentPlan ? currentPlan.id : `default:${fallbackPlanKey}`;
  const getSessionCompletionKey = (sessionId: string) => `${planScopeKey}:${sessionId}`;
  const getExerciseCompletionKey = (sessionId: string, exerciseId: string) =>
    `${planScopeKey}:${sessionId}:${exerciseId}`;

  const completedSessionKeys = profile.completedSessionIds || [];
  const completedExerciseKeys = profile.completedExerciseIds || [];

  const isCurrentSessionCompleted = currentSession
    ? completedSessionKeys.includes(getSessionCompletionKey(currentSession.id))
    : false;

  const currentSessionDoneExerciseCount = currentSession
    ? currentSession.exercises.filter((ex) =>
        completedExerciseKeys.includes(getExerciseCompletionKey(currentSession.id, ex.id))
      ).length
    : 0;

  const totalDailyExercises = currentSession ? currentSession.exercises.length : 0;
  const dailyProgressPercent =
    totalDailyExercises > 0
      ? Math.round((currentSessionDoneExerciseCount / totalDailyExercises) * 100)
      : 0;

  const handleToggleExerciseCompleted = (exerciseId: string) => {
    if (!currentSession) return;
    const exKey = getExerciseCompletionKey(currentSession.id, exerciseId);
    const wasDone = completedExerciseKeys.includes(exKey);
    const nextExerciseKeys = wasDone
      ? completedExerciseKeys.filter((id) => id !== exKey)
      : [...completedExerciseKeys, exKey];

    const allSessionExercisesDone =
      currentSession.exercises.length > 0 &&
      currentSession.exercises.every((ex) =>
        nextExerciseKeys.includes(getExerciseCompletionKey(currentSession.id, ex.id))
      );

    const sessionKey = getSessionCompletionKey(currentSession.id);
    let nextSessionKeys = completedSessionKeys;
    if (allSessionExercisesDone && !completedSessionKeys.includes(sessionKey)) {
      nextSessionKeys = [...completedSessionKeys, sessionKey];
    } else if (!allSessionExercisesDone && completedSessionKeys.includes(sessionKey)) {
      nextSessionKeys = completedSessionKeys.filter((id) => id !== sessionKey);
    }

    onUpdateProfile({
      ...profile,
      completedExerciseIds: nextExerciseKeys,
      completedSessionIds: nextSessionKeys,
      completedSessionsCount: nextSessionKeys.length,
      lastUpdated: new Date().toISOString(),
    });
  };

  const handleToggleSessionCompleted = () => {
    if (!currentSession) return;
    const sessionKey = getSessionCompletionKey(currentSession.id);
    const alreadyDone = completedSessionKeys.includes(sessionKey);
    const sessionExerciseKeys = currentSession.exercises.map((ex) =>
      getExerciseCompletionKey(currentSession.id, ex.id)
    );

    const nextSessionKeys = alreadyDone
      ? completedSessionKeys.filter((id) => id !== sessionKey)
      : [...completedSessionKeys, sessionKey];

    const nextExerciseKeys = alreadyDone
      ? completedExerciseKeys.filter((id) => !sessionExerciseKeys.includes(id))
      : Array.from(new Set([...completedExerciseKeys, ...sessionExerciseKeys]));

    onUpdateProfile({
      ...profile,
      completedExerciseIds: nextExerciseKeys,
      completedSessionIds: nextSessionKeys,
      completedSessionsCount: nextSessionKeys.length,
      lastUpdated: new Date().toISOString(),
    });
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#fbf8f2] px-4 py-8 sm:px-8 lg:px-12 text-[#19211c]">
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Module Header */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
            {activePlan.suggestedByCoach
              ? `COACH-SUGGESTED ROUTINE · VERSION ${activePlan.version}`
              : 'MODULE B · WORKOUT ARCHITECTURE'}
          </div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            <div>
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#19211c]">
                {activePlan.suggestedByCoach ? activePlan.title : 'Training schedule & exercises.'}
              </h1>
              <p className="mt-2 text-sm text-[#576159] max-w-2xl leading-relaxed">
                {activePlan.suggestedByCoach ? (
                  <HighlightedEquipmentText
                    text={activePlan.description}
                    onEquipmentClick={onOpenEquipment}
                  />
                ) : (
                  'Every session is structured with dynamic warm-ups, calibrated working sets, 2-RIR progression, and targeted modifications.'
                )}
              </p>
              {activePlan.coachSummary && (
                <p className="mt-1.5 text-xs font-mono text-[#1f4d36]">
                  <HighlightedEquipmentText
                    text={activePlan.coachSummary}
                    onEquipmentClick={onOpenEquipment}
                    variant="subtle"
                  />
                </p>
              )}
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              <button
                onClick={() => setShowAdjustDrawer(!showAdjustDrawer)}
                className="flex items-center space-x-1.5 rounded-full border border-[#d9d0bf] bg-white px-4 py-2 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-colors"
              >
                <span>Adjust schedule</span>
              </button>

              <button
                onClick={() => onNavigateToChat('I want to adjust my exercise routine')}
                className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-4 py-2 text-xs font-medium text-white shadow-sm hover:bg-[#173b29] transition-all"
              >
                <span>Ask coach</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Feedback alert message */}
        {feedbackSuccess && (
          <div className="rounded-xl bg-[#eef4f0] border border-[#d2e3d8] p-3 text-xs text-[#1f4d36] flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <Check className="h-4 w-4 shrink-0" />
              <span>{feedbackSuccess}</span>
            </div>
            {activeDiff && (
              <span className="font-mono text-[11px]">
                v{activeDiff.fromVersion} → v{activeDiff.toVersion}
              </span>
            )}
          </div>
        )}

        {/* Quick Adjust Drawer */}
        {showAdjustDrawer && (
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-[#f4efe4] pb-3">
              <h3 className="font-serif-editorial text-xl font-bold text-[#19211c]">
                Update Training Parameters
              </h3>
              <button
                onClick={() => setShowAdjustDrawer(false)}
                className="text-xs text-[#838e85] hover:text-[#19211c]"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="text-[11px] font-mono uppercase text-[#838e85] block mb-1">
                  Training Frequency
                </label>
                <select
                  value={editDays}
                  onChange={(e) => setEditDays(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#d9d0bf] bg-[#ffffff] p-2 text-xs text-[#19211c]"
                >
                  <option value={2}>2 Days / Week</option>
                  <option value={3}>3 Days / Week</option>
                  <option value={4}>4 Days / Week</option>
                  <option value={5}>5 Days / Week</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono uppercase text-[#838e85] block mb-1">
                  Primary Goal
                </label>
                <select
                  value={editGoal}
                  onChange={(e) => setEditGoal(e.target.value as FitnessGoal)}
                  className="w-full rounded-lg border border-[#d9d0bf] bg-[#ffffff] p-2 text-xs text-[#19211c]"
                >
                  <option value="general_fitness">General Fitness</option>
                  <option value="muscle_gain">Muscle Hypertrophy</option>
                  <option value="strength">Strength & Power</option>
                  <option value="weight_loss">Weight Management</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-mono uppercase text-[#838e85] block mb-1">
                  Experience Level
                </label>
                <select
                  value={editLevel}
                  onChange={(e) => setEditLevel(e.target.value as ExperienceLevel)}
                  className="w-full rounded-lg border border-[#d9d0bf] bg-[#ffffff] p-2 text-xs text-[#19211c]"
                >
                  <option value="beginner">Beginner (&lt;1 yr)</option>
                  <option value="intermediate">Intermediate (1-3 yrs)</option>
                  <option value="advanced">Advanced (3+ yrs)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={handleApplyQuickProfileUpdate}
                className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-medium text-white hover:bg-[#173b29] transition-all"
              >
                Regenerate workout routine
              </button>
            </div>
          </div>
        )}

        {/* Days Tab Bar */}
        <div className="flex flex-wrap items-center gap-2 border-b border-[#e8e1d3] pb-3">
          {activePlan.sessions.map((session, idx) => {
            const isSelected = idx === selectedDayIndex;
            const isDone = completedSessionKeys.includes(getSessionCompletionKey(session.id));
            return (
              <button
                key={session.id}
                onClick={() => setSelectedDayIndex(idx)}
                className={`inline-flex items-center space-x-1.5 py-2 px-4 rounded-lg text-xs font-medium transition-all ${
                  isSelected
                    ? 'bg-[#1f4d36] text-white font-semibold shadow-sm'
                    : 'text-[#576159] hover:bg-[#f4efe4] hover:text-[#19211c]'
                }`}
              >
                {isDone && (
                  <Check
                    className={`h-3.5 w-3.5 shrink-0 ${
                      isSelected ? 'text-[#d2e3d7]' : 'text-[#1f4d36]'
                    }`}
                  />
                )}
                <span>{session.dayName}: {session.focus}</span>
              </button>
            );
          })}
        </div>

        {/* Daily Progress Bar & Exercise Cards Grid */}
        {currentSession && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                  DAILY TRAINING PROGRESS · {currentSession.dayName.toUpperCase()}
                </span>
                <p className="text-sm font-semibold text-[#19211c] mt-0.5">
                  {currentSessionDoneExerciseCount} of {totalDailyExercises} exercises completed
                  <span className="text-xs font-normal text-[#576159] ml-2">
                    ({isCurrentSessionCompleted ? 'Session complete' : 'Complete all exercises to finish today’s session'})
                  </span>
                </p>
              </div>
              <span className="font-serif-editorial text-2xl font-bold text-[#1f4d36]">
                {dailyProgressPercent}%
              </span>
            </div>

            <div
              className="h-2.5 w-full rounded-full bg-[#f4efe4] overflow-hidden"
              role="progressbar"
              aria-valuenow={dailyProgressPercent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Daily training progress"
            >
              <div
                className="h-full rounded-full bg-[#1f4d36] transition-all duration-300"
                style={{ width: `${dailyProgressPercent}%` }}
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
              {currentSession.exercises.map((ex, exIdx) => {
                const isExDone = completedExerciseKeys.includes(
                  getExerciseCompletionKey(currentSession.id, ex.id)
                );
                return (
                  <button
                    key={`chip-${ex.id}`}
                    type="button"
                    onClick={() => handleToggleExerciseCompleted(ex.id)}
                    className={`inline-flex items-center space-x-1 rounded-md border px-2 py-0.5 text-[10px] font-mono transition-colors cursor-pointer ${
                      isExDone
                        ? 'border-[#d2e3d7] bg-[#eef4f0] text-[#1f4d36] font-semibold'
                        : 'border-[#e8e1d3] bg-[#fbf8f2] text-[#7d887f] hover:border-[#1f4d36]/40'
                    }`}
                  >
                    {isExDone && <Check className="h-3 w-3" />}
                    <span>0{exIdx + 1}. {ex.name.split('(')[0].trim()}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#838e85]">
            <div className="flex flex-wrap items-center gap-3">
              <span className="font-mono text-[11px] uppercase tracking-wider">
                {currentSessionDoneExerciseCount}/{currentSession.exercises.length} EXERCISES COMPLETED · ~{currentSession.estimatedDurationMinutes} MINS
              </span>
              <span className="text-[#d9d0bf]">·</span>
              <span>2–3 Reps in Reserve (RPE 6–7)</span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={isCurrentSessionCompleted}
              onClick={handleToggleSessionCompleted}
              className={`inline-flex items-center space-x-2.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                isCurrentSessionCompleted
                  ? 'border-[#1f4d36] bg-[#1f4d36] text-white shadow-sm'
                  : 'border-[#d9d0bf] bg-white text-[#19211c] hover:border-[#1f4d36]'
              }`}
            >
              <span
                className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors ${
                  isCurrentSessionCompleted ? 'bg-white/25' : 'bg-[#e8e1d3]'
                }`}
              >
                <span
                  className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-sm transition-transform ${
                    isCurrentSessionCompleted ? 'translate-x-3.5' : 'translate-x-0.5'
                  }`}
                />
              </span>
              <span>Session Completed</span>
              {isCurrentSessionCompleted && <Check className="h-3.5 w-3.5" />}
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentSession.exercises.map((exercise, idx) => {
              const matchedFormVisual = findExerciseByTerm(exercise.name);
              const isExerciseDone = completedExerciseKeys.includes(
                getExerciseCompletionKey(currentSession.id, exercise.id)
              );
              return (
              <div
                key={exercise.id}
                className={`flex flex-col justify-between rounded-2xl border bg-[#ffffff] overflow-hidden shadow-sm transition-all group ${
                  isExerciseDone
                    ? 'border-[#1f4d36] ring-1 ring-[#1f4d36]/20'
                    : 'border-[#e8e1d3] hover:border-[#1f4d36]'
                }`}
              >
                {/* Visual Header Illustration Box */}
                <div className="bg-[#eef4f0] p-5 text-center border-b border-[#e8e1d3]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[10px] text-[#1f4d36] font-semibold tracking-wider uppercase">
                      EXERCISE 0{idx + 1}
                    </span>
                    {matchedFormVisual && onOpenEquipment && (
                      <button
                        type="button"
                        onClick={() => onOpenEquipment(matchedFormVisual.id)}
                        className="inline-flex items-center space-x-1 rounded-full bg-white border border-[#d2e3d7] px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#ad5733] hover:border-[#ad5733] transition-colors"
                        title={`Open ${matchedFormVisual.name} in Visual Guide`}
                      >
                        <Eye className="h-3 w-3" />
                        <span>Proper Form</span>
                      </button>
                    )}
                  </div>

                  {matchedFormVisual ? (
                    <button
                      type="button"
                      onClick={() => onOpenEquipment?.(matchedFormVisual.id)}
                      className="mx-auto mb-2.5 flex h-40 w-full items-center justify-center rounded-xl bg-white border border-[#d2e3d7] p-2 overflow-hidden shadow-sm hover:border-[#ad5733] transition-colors cursor-pointer"
                      title={`Inspect ${matchedFormVisual.name} proper form`}
                    >
                      <img
                        src={matchedFormVisual.imagePath}
                        alt={`${exercise.name} proper form`}
                        loading="lazy"
                        className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  ) : (
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#ffffff] text-[#1f4d36] shadow-sm mb-2">
                      <Dumbbell className="h-6 w-6" />
                    </div>
                  )}

                  <span className="text-[11px] text-[#576159] font-medium block">
                    {(exercise.targetMuscles && exercise.targetMuscles.length > 0
                      ? exercise.targetMuscles
                      : ['Full Body']
                    ).join(', ')}
                  </span>
                </div>

                {/* Card Content Area */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#838e85] mb-1">
                      <span className="font-mono uppercase text-[10px] text-[#ad5733] font-semibold">
                        <HighlightedEquipmentText
                          text={exercise.equipment}
                          onEquipmentClick={onOpenEquipment}
                        />
                      </span>
                      <span className="rounded-md bg-[#f4efe4] px-2 py-0.5 text-[10px] text-[#576159] font-medium">
                        Standard
                      </span>
                    </div>

                    <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c] leading-tight">
                      <HighlightedEquipmentText
                        text={exercise.name}
                        onEquipmentClick={onOpenEquipment}
                        variant="subtle"
                      />
                    </h3>
                    <p className="text-xs text-[#576159] mt-1.5 leading-relaxed">
                      <HighlightedEquipmentText
                        text={exercise.purpose}
                        onEquipmentClick={onOpenEquipment}
                        variant="subtle"
                      />
                    </p>
                  </div>

                  {/* Sets, Reps & Rest Badge Row */}
                  <div className="space-y-2 border-t border-[#f4efe4] pt-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#838e85]">Volume:</span>
                      <span className="font-mono font-semibold text-[#19211c]">
                        {exercise.sets} sets × {exercise.repsOrDuration}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[#838e85]">Rest interval:</span>
                      <span className="font-mono text-[#576159]">
                        {exercise.restBetweenSets}
                      </span>
                    </div>
                  </div>

                  {/* Technique Cue */}
                  {exercise.techniqueReminders && (
                    <div className="rounded-xl bg-[#eef4f0]/60 border border-[#d2e3d7] p-3 text-xs space-y-1">
                      <span className="text-[10px] font-mono uppercase text-[#1f4d36] font-semibold block">
                        TECHNIQUE CUE:
                      </span>
                      <p className="text-[11px] text-[#19211c] leading-snug">
                        <HighlightedEquipmentText
                          text={exercise.techniqueReminders}
                          onEquipmentClick={onOpenEquipment}
                          variant="subtle"
                        />
                      </p>
                    </div>
                  )}

                  {/* Modification Pill */}
                  <div className="rounded-xl bg-[#fbf8f2] border border-[#e8e1d3] p-3 text-xs space-y-1">
                    <span className="text-[10px] font-mono uppercase text-[#ad5733] font-semibold block">
                      JOINT-SAFE MODIFICATION:
                    </span>
                    <p className="text-[11px] text-[#576159] leading-snug">
                      <HighlightedEquipmentText
                        text={exercise.modification}
                        onEquipmentClick={onOpenEquipment}
                        variant="subtle"
                      />
                    </p>
                  </div>

                  {/* Card Footer Link & Exercise Completion Toggle */}
                  <div className="pt-2 flex items-center justify-between gap-2 border-t border-[#f4efe4]">
                    <button
                      onClick={() =>
                        onNavigateToChat(
                          `Can you provide detailed technique cues and form reminders for ${exercise.name}?`
                        )
                      }
                      className="inline-flex items-center space-x-1 text-xs font-semibold text-[#1f4d36] hover:text-[#173b29] transition-colors"
                    >
                      <span>Technique guide</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleExerciseCompleted(exercise.id)}
                      aria-pressed={isExerciseDone}
                      className={`inline-flex items-center space-x-1.5 rounded-full border px-3 py-1 text-[11px] font-semibold transition-all cursor-pointer ${
                        isExerciseDone
                          ? 'border-[#1f4d36] bg-[#1f4d36] text-white shadow-sm'
                          : 'border-[#d9d0bf] bg-[#fbf8f2] text-[#19211c] hover:border-[#1f4d36]'
                      }`}
                    >
                      <Check className={`h-3 w-3 ${isExerciseDone ? 'opacity-100' : 'opacity-45'}`} />
                      <span>{isExerciseDone ? 'Completed' : 'Mark Complete'}</span>
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
        )}

        {/* Daily Nutrition & Meal Breakdown for Current Session */}
        {(() => {
          const nutritionGuidance = currentSession.nutritionGuidance || generateSessionNutrition(currentSession.dayNumber, activePlan.goal as string);
          return (
          <div className="rounded-2xl border border-[#d2e3d7] bg-[#eef4f0]/60 p-6 sm:p-8 space-y-6 shadow-sm">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#d2e3d7] pb-4">
              <div>
                <div className="flex items-center space-x-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1f4d36] text-white shadow-sm">
                    <Utensils className="h-5 w-5" />
                  </div>
                  <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
                    Daily Nutrition & Meal Breakdown ({currentSession.dayName.split(':')[0]})
                  </h3>
                </div>
                <p className="text-xs text-[#576159] mt-1.5 max-w-3xl leading-relaxed">
                  {nutritionGuidance.dailyRationale}
                </p>
              </div>

              <div className="flex items-center space-x-3 shrink-0">
                <div className="rounded-xl bg-white border border-[#d2e3d7] px-4 py-2 text-center shadow-sm">
                  <span className="text-[10px] font-mono uppercase text-[#838e85] block">Target Calories</span>
                  <span className="font-mono text-sm font-bold text-[#1f4d36]">
                    ~{nutritionGuidance.totalCalories} kcal
                  </span>
                </div>
                <div className="rounded-xl bg-white border border-[#d2e3d7] px-3.5 py-2 text-center shadow-sm">
                  <span className="text-[10px] font-mono uppercase text-[#838e85] block">Macros (P / C / F)</span>
                  <span className="font-mono text-xs font-semibold text-[#19211c]">
                    {nutritionGuidance.macros.protein} / {nutritionGuidance.macros.carbs} / {nutritionGuidance.macros.fats}
                  </span>
                </div>
              </div>
            </div>

            {/* Meals Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {nutritionGuidance.meals.map((meal, mIdx) => (
                <div
                  key={mIdx}
                  className="rounded-xl border border-[#d2e3d7] bg-white p-5 space-y-3 shadow-sm hover:border-[#1f4d36] transition-colors flex flex-col justify-between"
                >
                  <div className="flex items-center justify-between border-b border-[#f4efe4] pb-2.5">
                    <span className="font-mono text-[11px] font-bold text-[#1f4d36] uppercase tracking-wider">
                      {meal.mealName}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-[#ad5733] bg-[#fdf8f5] px-2.5 py-0.5 rounded-full border border-[#f5ded0]">
                      {meal.calories} kcal · {meal.macros}
                    </span>
                  </div>

                  <div className="space-y-2 text-xs flex-1">
                    <p className="text-[#19211c] font-medium leading-relaxed">
                      <span className="font-semibold text-[#576159]">Foods & Portions:</span> {meal.foods}
                    </p>
                    <p className="text-[#576159] text-[11px] bg-[#fbf8f2] p-3 rounded-lg border border-[#e8e1d3] leading-relaxed">
                      <span className="font-semibold text-[#1f4d36] uppercase text-[10px] block mb-0.5 font-mono">Why this diet is helpful:</span>
                      {meal.helpfulnessRationale}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
          );
        })()}

        {/* Scientific Rationale & Progression Guidelines */}
        <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm space-y-6">
          <div className="border-b border-[#f4efe4] pb-3">
            <span className="text-[11px] font-mono uppercase text-[#ad5733] font-semibold block">
              PROGRESSION & EVIDENCE BASE
            </span>
            <h2 className="font-serif-editorial text-2xl font-bold text-[#19211c] mt-0.5">
              How this routine is calibrated for your body
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs text-[#576159] leading-relaxed">
            <div className="space-y-2">
              <h4 className="font-bold text-[#19211c] text-sm">
                Safe Weight Selection & Calibration
              </h4>
              <p>{activePlan.progression.safeWeightSelectionProcess}</p>
              <p className="font-mono text-[11px] text-[#1f4d36]">
                RIR Protocol: {activePlan.progression.rpeGuidance}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-bold text-[#19211c] text-sm">
                Inter-Session Recovery Dynamics
              </h4>
              <p>{activePlan.recoveryAndNutrition.intraSetRestVsInterSessionRecovery}</p>
              <p className="font-mono text-[11px] text-[#1f4d36]">
                Sleep Target: {activePlan.recoveryAndNutrition.sleepRecommendations}
              </p>
            </div>
          </div>

          {/* User Feedback Strip */}
          <div className="border-t border-[#f4efe4] pt-4">
            <span className="text-[11px] font-mono uppercase text-[#838e85] block mb-2">
              RECORD SESSION FEEDBACK TO AUTO-ADAPT:
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { type: 'too_hard' as const, label: 'Too heavy / challenging' },
                { type: 'too_easy' as const, label: 'Too light / easy' },
                { type: 'not_enough_time' as const, label: 'Need shorter sessions' },
                { type: 'pain_discomfort' as const, label: 'Experienced joint discomfort' },
              ].map((fb) => (
                <button
                  key={fb.type}
                  onClick={() => handleApplyFeedback(fb.type)}
                  className="rounded-full border border-[#d9d0bf] bg-[#fbf8f2] px-3.5 py-1.5 text-xs text-[#19211c] hover:border-[#1f4d36] hover:bg-white transition-colors"
                >
                  {fb.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
