import React, { useState } from 'react';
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
} from 'lucide-react';
import { FitnessPlan, FitnessProfile, PlanVersionDiff, UserFeedback, FitnessGoal, ExperienceLevel } from '../types';
import { adjustPlanWithFeedback, generatePersonalizedPlan } from '../utils/planGenerator';

interface PlanManagerProps {
  currentPlan: FitnessPlan | null;
  previousPlan: FitnessPlan | null;
  onUpdatePlan: (newPlan: FitnessPlan, diff?: PlanVersionDiff) => void;
  profile: FitnessProfile;
  onUpdateProfile: (updated: FitnessProfile) => void;
  onNavigateToChat: (prefilledQuery?: string) => void;
  onNavigateToLibrary: () => void;
}

export const PlanManager: React.FC<PlanManagerProps> = ({
  currentPlan,
  previousPlan,
  onUpdatePlan,
  profile,
  onUpdateProfile,
  onNavigateToChat,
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

  const activePlan = currentPlan || generatePersonalizedPlan({ profile });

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

  return (
    <div className="flex-1 overflow-y-auto bg-[#fbf8f2] px-4 py-8 sm:px-8 text-[#19211c]">
      <div className="mx-auto max-w-5xl space-y-8">
        {/* Module Header (Matches Screenshot 2 Module header) */}
        <div className="space-y-2">
          <div className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
            MODULE B · WORKOUT ARCHITECTURE
          </div>
          <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-4">
            <div>
              <h1 className="font-serif-editorial text-4xl sm:text-5xl font-bold tracking-tight text-[#19211c]">
                Training schedule & exercises.
              </h1>
              <p className="mt-2 text-sm text-[#576159] max-w-2xl leading-relaxed">
                Every session is structured with dynamic warm-ups, calibrated working sets, 2-RIR progression, and targeted modifications.
              </p>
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

        {/* Days Tab Bar (Matches Screenshot 2 tabs) */}
        <div className="flex items-center space-x-2 border-b border-[#e8e1d3] pb-1 overflow-x-auto">
          {activePlan.sessions.map((session, idx) => {
            const isSelected = idx === selectedDayIndex;
            return (
              <button
                key={session.id}
                onClick={() => setSelectedDayIndex(idx)}
                className={`py-2 px-4 rounded-lg text-xs font-medium transition-all whitespace-nowrap ${
                  isSelected
                    ? 'bg-[#1f4d36] text-white font-semibold shadow-sm'
                    : 'text-[#576159] hover:bg-[#f4efe4] hover:text-[#19211c]'
                }`}
              >
                <span>{session.dayName}: {session.focus}</span>
              </button>
            );
          })}
        </div>

        {/* Exercise Cards Grid (Styled exactly like Screenshot 2 "Room & lab cards") */}
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-[#838e85]">
            <span className="font-mono text-[11px] uppercase tracking-wider">
              {currentSession.exercises.length} EXERCISES IN THIS SESSION · ~{currentSession.estimatedDurationMinutes} MINS
            </span>
            <span>2–3 Reps in Reserve (RPE 6–7)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {currentSession.exercises.map((exercise, idx) => (
              <div
                key={exercise.id}
                className="flex flex-col justify-between rounded-2xl border border-[#e8e1d3] bg-[#ffffff] overflow-hidden shadow-sm hover:border-[#1f4d36] transition-all group"
              >
                {/* Visual Header Illustration Box (Matches the sage-green illustration card in screenshot) */}
                <div className="bg-[#eef4f0] p-6 text-center border-b border-[#e8e1d3]">
                  <span className="font-mono text-[10px] text-[#1f4d36] font-semibold tracking-wider uppercase block mb-2">
                    EXERCISE 0{idx + 1}
                  </span>
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-xl bg-[#ffffff] text-[#1f4d36] shadow-sm mb-2">
                    <Dumbbell className="h-6 w-6" />
                  </div>
                  <span className="text-[11px] text-[#576159] font-medium">
                    {exercise.targetMuscles.join(', ')}
                  </span>
                </div>

                {/* Card Content Area */}
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#838e85] mb-1">
                      <span className="font-mono uppercase text-[10px] text-[#ad5733] font-semibold">
                        {exercise.equipment}
                      </span>
                      <span className="rounded-md bg-[#f4efe4] px-2 py-0.5 text-[10px] text-[#576159] font-medium">
                        Standard
                      </span>
                    </div>

                    <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c] leading-tight">
                      {exercise.name}
                    </h3>
                    <p className="text-xs text-[#576159] mt-1.5 leading-relaxed">
                      {exercise.purpose}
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

                  {/* Modification Pill */}
                  <div className="rounded-xl bg-[#fbf8f2] border border-[#e8e1d3] p-3 text-xs space-y-1">
                    <span className="text-[10px] font-mono uppercase text-[#ad5733] font-semibold block">
                      JOINT-SAFE MODIFICATION:
                    </span>
                    <p className="text-[11px] text-[#576159] leading-snug">
                      {exercise.modification}
                    </p>
                  </div>

                  {/* Card Footer Link */}
                  <div className="pt-2">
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
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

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
