import React, { useState } from 'react';
import {
  Target,
  Dumbbell,
  Calendar,
  ShieldAlert,
  Apple,
  ArrowRight,
  ArrowLeft,
  Check,
  ChevronLeft,
  Sparkles,
  Info,
  Eye,
} from 'lucide-react';
import { FitnessGoal, FitnessProfile, ExperienceLevel, WorkoutLocation } from '../types';
import { findEquipmentByTerm } from '../utils/visualCatalog';

interface OnboardingFlowProps {
  currentProfile: FitnessProfile;
  onComplete: (profile: FitnessProfile) => void;
  onDismiss: () => void;
  onOpenEquipment?: (equipmentId: string) => void;
}

export const OnboardingFlow: React.FC<OnboardingFlowProps> = ({
  currentProfile,
  onComplete,
  onDismiss,
  onOpenEquipment,
}) => {
  const [step, setStep] = useState(1);
  const totalSteps = 6;

  // Local draft profile state
  const [draft, setDraft] = useState<FitnessProfile>({
    primaryGoal: currentProfile.primaryGoal || 'general_fitness',
    experienceLevel: currentProfile.experienceLevel || 'beginner',
    ageRange: currentProfile.ageRange || '25-34',
    trainingDaysPerWeek: currentProfile.trainingDaysPerWeek || 3,
    sessionDurationMinutes: currentProfile.sessionDurationMinutes || 45,
    workoutLocation: currentProfile.workoutLocation || 'commercial_gym',
    availableEquipment: currentProfile.availableEquipment || ['Dumbbells', 'Bodyweight'],
    exercisePreferences: currentProfile.exercisePreferences || ['Strength Training'],
    dislikedMovements: currentProfile.dislikedMovements || '',
    injuriesOrLimitations: currentProfile.injuriesOrLimitations || '',
    dietaryPreferences: currentProfile.dietaryPreferences || ['High Protein'],
    sleepHoursPerNight: currentProfile.sleepHoursPerNight || '7-8 hours',
    energyRecoveryNotes: currentProfile.energyRecoveryNotes || '',
  });

  const goals: { id: FitnessGoal; label: string; desc: string }[] = [
    { id: 'general_fitness', label: 'General Fitness & Energy', desc: 'Balanced health, mobility, and stamina' },
    { id: 'muscle_gain', label: 'Muscle Gain & Hypertrophy', desc: 'Build lean mass and physique definition' },
    { id: 'strength', label: 'Raw Strength & Power', desc: 'Compound movement mastery and load progression' },
    { id: 'weight_loss', label: 'Weight & Fat Loss', desc: 'Caloric expenditure with lean muscle preservation' },
    { id: 'endurance', label: 'Cardiovascular Endurance', desc: 'Aerobic capacity, stamina, and respiratory fitness' },
    { id: 'flexibility', label: 'Flexibility & Joint Health', desc: 'Range of motion, posture, and injury resilience' },
  ];

  const experienceLevels: { id: ExperienceLevel; label: string; desc: string }[] = [
    { id: 'beginner', label: 'Beginner', desc: 'New to structured workouts or returning after a long break' },
    { id: 'intermediate', label: 'Intermediate', desc: '1-3 years of consistent training; familiar with compound lifts' },
    { id: 'advanced', label: 'Advanced', desc: '3+ years of systematic periodization and high training capacity' },
  ];

  const ageRanges = ['Under 18', '18-24', '25-34', '35-44', '45-54', '55-64', '65+'];

  const equipmentOptions = [
    'Bodyweight',
    'Yoga Mat',
    'Dumbbells',
    'Barbell & Plates',
    'Resistance Bands',
    'Kettlebells',
    'Pull-up Bar',
    'Weight Bench',
    'Squat Rack',
    'Cardio Machines (Treadmill/Row/Bike)',
    'Full Commercial Gym Access',
  ];

  const workoutLocations: { id: WorkoutLocation; label: string }[] = [
    { id: 'commercial_gym', label: 'Commercial Gym' },
    { id: 'home', label: 'Home Gym / Living Room' },
    { id: 'outdoors', label: 'Outdoors / Park' },
    { id: 'hybrid', label: 'Hybrid (Gym & Home)' },
  ];

  const preferenceOptions = [
    'Strength Training',
    'HIIT',
    'Calisthenics',
    'Mobility & Yoga',
    'Running',
    'Cycling',
    'Circuit Training',
  ];

  const dietOptions = [
    'Omnivore',
    'High Protein',
    'Vegetarian',
    'Vegan',
    'Pescatarian',
    'Keto / Low-Carb',
    'Mediterranean',
    'Gluten-Free',
    'Dairy-Free',
  ];

  const sleepOptions = ['< 6 hours (High fatigue risk)', '6-7 hours', '7-8 hours (Optimal)', '8+ hours'];

  const toggleEquipment = (item: string) => {
    setDraft((prev) => {
      const exists = prev.availableEquipment.includes(item);
      return {
        ...prev,
        availableEquipment: exists
          ? prev.availableEquipment.filter((eq) => eq !== item)
          : [...prev.availableEquipment, item],
      };
    });
  };

  const togglePreference = (item: string) => {
    setDraft((prev) => {
      const exists = prev.exercisePreferences.includes(item);
      return {
        ...prev,
        exercisePreferences: exists
          ? prev.exercisePreferences.filter((p) => p !== item)
          : [...prev.exercisePreferences, item],
      };
    });
  };

  const toggleDiet = (item: string) => {
    setDraft((prev) => {
      const exists = prev.dietaryPreferences.includes(item);
      return {
        ...prev,
        dietaryPreferences: exists
          ? prev.dietaryPreferences.filter((d) => d !== item)
          : [...prev.dietaryPreferences, item],
      };
    });
  };

  const handleNext = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      onComplete({
        ...draft,
        lastUpdated: new Date().toISOString(),
      });
    }
  };

  const handleSkipQuestion = () => {
    if (step < totalSteps) {
      setStep(step + 1);
    } else {
      onComplete({
        ...draft,
        lastUpdated: new Date().toISOString(),
      });
    }
  };

  return (
    <div className="relative overflow-hidden rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 sm:p-7 shadow-sm text-[#19211c] font-sans-ui">
      {/* Header bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-2 border-b border-[#e8e1d3] pb-4">
        <div className="flex items-center space-x-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7]">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] block">
              STEP {step} OF {totalSteps} · PROFILE ONBOARDING
            </span>
            <h3 className="font-serif-editorial text-xl font-bold text-[#19211c]">
              Personalize Your Coaching Parameters
            </h3>
            <p className="text-xs text-[#576159]">
              Anchoring FitMind's linguistic reasoning to your physical baseline
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            type="button"
            onClick={onDismiss}
            className="flex items-center space-x-1.5 rounded-full border border-[#e8e1d3] px-3.5 py-1.5 text-xs text-[#576159] hover:bg-[#fbf8f2] hover:text-[#19211c] transition-colors"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Back to Intro</span>
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="mt-4 h-1.5 w-full rounded-full bg-[#f4efe4]">
        <div
          className="h-full rounded-full bg-[#1f4d36] transition-all duration-300"
          style={{ width: `${(step / totalSteps) * 100}%` }}
        />
      </div>

      {/* Step Contents */}
      <div className="relative mt-6 min-h-[260px]">
        {/* STEP 1: Primary Goal */}
        {step === 1 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#1f4d36]">
              <Target className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                What is your primary fitness or wellness objective?
              </h4>
            </div>
            <p className="text-xs text-[#576159]">
              FitMind uses this to anchor program volume, rep targets, and cardiovascular intensity.
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {goals.map((g) => {
                const isSelected = draft.primaryGoal === g.id;
                return (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, primaryGoal: g.id })}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#1f4d36] bg-[#eef4f0] text-[#19211c] shadow-sm'
                        : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#19211c]">{g.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#1f4d36]" />}
                    </div>
                    <span className="mt-1 text-[11px] text-[#576159] leading-normal">{g.desc}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* STEP 2: Experience Level & Age Range */}
        {step === 2 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#1f4d36]">
              <Dumbbell className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                What is your current training experience level?
              </h4>
            </div>
            <p className="text-xs text-[#576159]">
              This helps calibrate exercise complexity, rest periods, and warm-up recommendations.
            </p>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {experienceLevels.map((lvl) => {
                const isSelected = draft.experienceLevel === lvl.id;
                return (
                  <button
                    key={lvl.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, experienceLevel: lvl.id })}
                    className={`flex flex-col rounded-xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#1f4d36] bg-[#eef4f0] text-[#19211c] shadow-sm'
                        : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#19211c]">{lvl.label}</span>
                      {isSelected && <Check className="h-3.5 w-3.5 text-[#1f4d36]" />}
                    </div>
                    <span className="mt-1 text-[11px] text-[#576159] leading-normal">{lvl.desc}</span>
                  </button>
                );
              })}
            </div>

            {/* Optional Age Bracket */}
            <div className="mt-4 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold text-[#19211c]">
                  Age Range <span className="text-[10px] text-[#576159] font-normal">(Optional — aids joint recovery & heart rate zones)</span>
                </label>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {ageRanges.map((age) => (
                  <button
                    key={age}
                    type="button"
                    onClick={() => setDraft({ ...draft, ageRange: age })}
                    className={`rounded-full px-3 py-1 text-xs transition-colors ${
                      draft.ageRange === age
                        ? 'bg-[#1f4d36] text-white font-semibold'
                        : 'bg-[#ffffff] border border-[#e8e1d3] text-[#576159] hover:border-[#1f4d36]/50'
                    }`}
                  >
                    {age}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* STEP 3: Frequency & Duration */}
        {step === 3 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#1f4d36]">
              <Calendar className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                How often and how long do you want to train?
              </h4>
            </div>
            <p className="text-xs text-[#576159]">
              FitMind will construct a weekly split that fits your schedule without overtraining.
            </p>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                <label className="text-xs font-semibold text-[#19211c]">
                  Available Days per Week: <span className="text-[#1f4d36] font-bold">{draft.trainingDaysPerWeek} days</span>
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[2, 3, 4, 5, 6].map((days) => (
                    <button
                      key={days}
                      type="button"
                      onClick={() => setDraft({ ...draft, trainingDaysPerWeek: days })}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-bold transition-all ${
                        draft.trainingDaysPerWeek === days
                          ? 'bg-[#1f4d36] text-white shadow-sm'
                          : 'bg-[#ffffff] border border-[#e8e1d3] text-[#576159] hover:border-[#1f4d36]/50'
                      }`}
                    >
                      {days}d
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#576159]">
                  {draft.trainingDaysPerWeek === 3
                    ? 'Recommended: 3-day Full Body split'
                    : draft.trainingDaysPerWeek === 4
                    ? 'Recommended: 4-day Upper/Lower split'
                    : 'Recommended: Push / Pull / Legs or hybrid split'}
                </p>
              </div>

              <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4">
                <label className="text-xs font-semibold text-[#19211c]">
                  Session Duration: <span className="text-[#1f4d36] font-bold">{draft.sessionDurationMinutes} mins</span>
                </label>
                <div className="mt-3 flex flex-wrap gap-2">
                  {[20, 30, 45, 60, 75].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setDraft({ ...draft, sessionDurationMinutes: mins })}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-all ${
                        draft.sessionDurationMinutes === mins
                          ? 'bg-[#1f4d36] text-white font-semibold'
                          : 'bg-[#ffffff] border border-[#e8e1d3] text-[#576159] hover:border-[#1f4d36]/50'
                      }`}
                    >
                      {mins} mins
                    </button>
                  ))}
                </div>
                <p className="mt-2 text-[11px] text-[#576159]">
                  Includes warmup sets and cooldown mobility.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Equipment & Location */}
        {step === 4 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#1f4d36]">
              <Dumbbell className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                Where will you train, and what equipment do you have access to?
              </h4>
            </div>
            <p className="text-xs text-[#576159]">
              Select all equipment you have. FitMind will only prescribe movements you can perform.
            </p>

            <div>
              <label className="text-xs font-semibold text-[#19211c]">Workout Environment</label>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {workoutLocations.map((loc) => (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => setDraft({ ...draft, workoutLocation: loc.id })}
                    className={`rounded-xl border px-3 py-2 text-center text-xs transition-colors ${
                      draft.workoutLocation === loc.id
                        ? 'border-[#1f4d36] bg-[#eef4f0] text-[#1f4d36] font-semibold'
                        : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                    }`}
                  >
                    {loc.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#19211c]">
                Available Equipment <span className="text-[10px] text-[#576159] font-normal">(Select all that apply)</span>
              </label>
              <div className="mt-2 flex flex-wrap gap-2">
                {equipmentOptions.map((item) => {
                  const isChecked = draft.availableEquipment.includes(item);
                  const matchedVisual = findEquipmentByTerm(item);
                  return (
                    <div
                      key={item}
                      className={`inline-flex items-center rounded-full border text-xs transition-all ${
                        isChecked
                          ? 'border-[#1f4d36] bg-[#eef4f0] text-[#1f4d36] font-semibold shadow-sm'
                          : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleEquipment(item)}
                        className="flex items-center space-x-1.5 pl-3.5 pr-2.5 py-1.5"
                      >
                        <span className={`h-2 w-2 rounded-full ${isChecked ? 'bg-[#1f4d36]' : 'bg-[#e8e1d3]'}`} />
                        <span>{item}</span>
                      </button>
                      {matchedVisual && onOpenEquipment && (
                        <button
                          type="button"
                          onClick={() => onOpenEquipment(matchedVisual.id)}
                          className="pr-3 pl-1 py-1.5 text-[10px] font-mono underline decoration-[#1f4d36]/70 underline-offset-2 text-[#1f4d36] hover:text-[#173b29] inline-flex items-center space-x-0.5 border-l border-[#d9d0bf]/60"
                          title={`View ${matchedVisual.name} photo in Visual Guide`}
                        >
                          <Eye className="h-3 w-3" />
                          <span>photo</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Injuries & Movement Restrictions (CRITICAL SAFETY) */}
        {step === 5 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#ad5733]">
              <ShieldAlert className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                Any injuries, joint sensitivities, or movement restrictions?
              </h4>
            </div>
            <div className="rounded-xl border border-[#ad5733]/30 bg-[#ad5733]/5 p-3 text-xs text-[#ad5733] leading-relaxed flex items-start space-x-2">
              <Info className="h-4 w-4 shrink-0 text-[#ad5733] mt-0.5" />
              <span>
                <strong>Safety First:</strong> This step is strictly confidential and session-bound. FitMind uses this to automatically substitute potentially compromising exercises (e.g. replacing deep barbell squats with goblet squats for knee issues).
              </span>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#19211c]">
                Quick Tags or Specific Details <span className="text-[10px] text-[#576159] font-normal">(Optional & skippable)</span>
              </label>
              <div className="flex flex-wrap gap-1.5">
                {['No injuries (Healthy)', 'Lower Back Sensitivity', 'Knee Discomfort', 'Shoulder Impingement', 'Wrist Strain', 'Neck / Upper Traps'].map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      if (tag.includes('No injuries')) {
                        setDraft({ ...draft, injuriesOrLimitations: 'None / No current movement restrictions' });
                      } else {
                        const current = (draft.injuriesOrLimitations || '')
                          .replace('None / No current movement restrictions', '')
                          .trim();
                        const existing = current
                          .split(',')
                          .map((s) => s.trim())
                          .filter(Boolean);
                        if (!existing.includes(tag)) {
                          existing.push(tag);
                        }
                        setDraft({
                          ...draft,
                          injuriesOrLimitations: existing.join(', '),
                        });
                      }
                    }}
                    className="rounded-full border border-[#e8e1d3] bg-[#ffffff] px-3 py-1 text-xs text-[#576159] hover:border-[#1f4d36] hover:text-[#1f4d36] transition-colors"
                  >
                    + {tag}
                  </button>
                ))}
              </div>

              <textarea
                value={draft.injuriesOrLimitations || ''}
                onChange={(e) => setDraft({ ...draft, injuriesOrLimitations: e.target.value })}
                placeholder="e.g., Mild lower back tightness during deadlifts, prefer to avoid heavy spinal loading..."
                rows={2}
                className="w-full rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3 text-xs text-[#19211c] placeholder-[#7d887f] focus:border-[#1f4d36] focus:outline-none focus:ring-1 focus:ring-[#1f4d36]"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-[#19211c]">
                Disliked Movements <span className="text-[10px] text-[#576159] font-normal">(Optional)</span>
              </label>
              <input
                type="text"
                value={draft.dislikedMovements || ''}
                onChange={(e) => setDraft({ ...draft, dislikedMovements: e.target.value })}
                placeholder="e.g., Burpees, running, overhead press..."
                className="w-full rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] px-3 py-2 text-xs text-[#19211c] placeholder-[#7d887f] focus:border-[#1f4d36] focus:outline-none focus:ring-1 focus:ring-[#1f4d36]"
              />
            </div>
          </div>
        )}

        {/* STEP 6: Nutrition & Recovery */}
        {step === 6 && (
          <div className="space-y-4">
            <div className="flex items-center space-x-2 text-[#1f4d36]">
              <Apple className="h-4 w-4" />
              <h4 className="font-serif-editorial text-lg font-bold text-[#19211c]">
                Dietary Preferences & Sleep Patterns
              </h4>
            </div>
            <p className="text-xs text-[#576159]">
              Helps calibrate recovery recommendations and macronutrient guidance. Completely skippable.
            </p>

            <div>
              <label className="text-xs font-semibold text-[#19211c]">
                Dietary Pattern / Preferences
              </label>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {dietOptions.map((diet) => {
                  const isChecked = draft.dietaryPreferences.includes(diet);
                  return (
                    <button
                      key={diet}
                      type="button"
                      onClick={() => toggleDiet(diet)}
                      className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                        isChecked
                          ? 'border-[#1f4d36] bg-[#eef4f0] text-[#1f4d36] font-semibold'
                          : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                      }`}
                    >
                      {diet}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-[#19211c]">
                Typical Sleep per Night
              </label>
              <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {sleepOptions.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => setDraft({ ...draft, sleepHoursPerNight: opt })}
                    className={`flex items-center justify-center rounded-xl border p-2.5 text-center text-xs transition-colors ${
                      draft.sleepHoursPerNight === opt
                        ? 'border-[#1f4d36] bg-[#eef4f0] text-[#1f4d36] font-semibold'
                        : 'border-[#e8e1d3] bg-[#ffffff] text-[#576159] hover:border-[#1f4d36]/50'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Navigation Bar */}
      <div className="mt-6 flex items-center justify-between border-t border-[#e8e1d3] pt-4">
        {step > 1 ? (
          <button
            type="button"
            onClick={() => setStep(step - 1)}
            className="flex items-center space-x-1.5 rounded-full border border-[#e8e1d3] bg-[#ffffff] px-4 py-2 text-xs font-medium text-[#576159] hover:bg-[#fbf8f2] transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" />
            <span>Previous</span>
          </button>
        ) : (
          <div />
        )}

        <div className="flex items-center space-x-2">
          {/* Skip this question if optional */}
          {step > 1 && (
            <button
              type="button"
              onClick={handleSkipQuestion}
              className="rounded-full px-3 py-1.5 text-xs text-[#576159] hover:text-[#19211c] transition-colors"
            >
              Skip this step
            </button>
          )}

          <button
            type="button"
            onClick={handleNext}
            className="flex items-center space-x-2 rounded-full bg-[#1f4d36] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#163827] transition-opacity"
          >
            <span>{step === totalSteps ? 'Complete Profile & Start' : 'Continue'}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
