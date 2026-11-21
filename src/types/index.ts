/**
 * FitnessGoal
 * -----------
 * Defines supported primary training objectives for personalized plan generation.
 */
export type FitnessGoal =
  | 'weight_loss'
  | 'muscle_gain'
  | 'strength'
  | 'endurance'
  | 'flexibility'
  | 'general_fitness';

export type ExperienceLevel = 'beginner' | 'intermediate' | 'advanced';

export type WorkoutLocation = 'commercial_gym' | 'home' | 'outdoors' | 'hybrid';

/**
 * FitnessProfile
 * --------------
 * Encapsulates the user's fitness goals, experience level, available equipment, injuries, and dietary preferences.
 */
export interface FitnessProfile {
  primaryGoal: FitnessGoal | '';
  experienceLevel: ExperienceLevel | '';
  ageRange?: string; // e.g., '18-24', '25-34', '35-44', '45-54', '55+'
  trainingDaysPerWeek?: number; // 1 to 7
  sessionDurationMinutes?: number; // e.g. 30, 45, 60, 90
  workoutLocation?: WorkoutLocation | '';
  availableEquipment: string[]; // e.g. ['Dumbbells', 'Barbell', 'Resistance Bands', 'Bodyweight', 'Pull-up Bar', 'Kettlebells']
  exercisePreferences: string[]; // e.g. ['Strength Training', 'HIIT', 'Calisthenics', 'Yoga', 'Cardio']
  dislikedMovements?: string; // e.g. 'Burpees, overhead pressing'
  injuriesOrLimitations?: string; // e.g. 'Lower back disc herniation history, knee tendonitis'
  dietaryPreferences: string[]; // e.g. ['High Protein', 'Vegetarian', 'Vegan', 'Keto', 'Omnivore', 'Gluten-Free']
  sleepHoursPerNight?: string; // e.g. '7-8 hours', '< 6 hours'
  energyRecoveryNotes?: string;
  completedSessionsCount?: number;
  completedSessionIds?: string[];
  completedExerciseIds?: string[];
  lastUpdated?: string;
}

import type { NlpAnalysisResult } from '../nlp/types';
import type {
  RetrievalResult,
  DenseRetrievalResult,
  RetrievalMethod,
  DenseIndexState,
  CitationItem,
} from '../retrieval/types';
export type {
  NlpAnalysisResult,
  RetrievalResult,
  DenseRetrievalResult,
  RetrievalMethod,
  DenseIndexState,
  CitationItem,
};

export type ActiveTab =
  | 'chat'
  | 'profile'
  | 'nlp-lab'
  | 'library'
  | 'plan'
  | 'visual-guide'
  | 'test-suite';

export interface ExerciseItem {
  id: string;
  name: string;
  purpose: string;
  sets: number;
  repsOrDuration: string;
  restBetweenSets: string;
  equipment: string;
  techniqueReminders: string;
  modification: string;
  targetMuscles: string[];
}

export interface MealNutrition {
  mealName: string;
  foods: string;
  calories: number;
  macros: string;
  helpfulnessRationale: string;
}

export interface DailyNutritionGuidance {
  totalCalories: number;
  macros: {
    protein: string;
    carbs: string;
    fats: string;
  };
  meals: MealNutrition[];
  dailyRationale: string;
}

/**
 * WorkoutSession
 * --------------
 * Represents a single training day containing warm-ups, exercises, cool-downs, and daily nutrition guidance.
 */
export interface WorkoutSession {
  id: string;
  dayNumber: number;
  dayName: string;
  focus: string;
  estimatedDurationMinutes: number;
  warmUp: string[];
  exercises: ExerciseItem[];
  coolDown: string[];
  nutritionGuidance?: DailyNutritionGuidance;
}

export interface ProgressionGuidelines {
  safeWeightSelectionProcess: string;
  rpeGuidance: string;
  overloadRules: string[];
  deloadProtocol: string;
}

export interface RecoveryAndNutritionGuidance {
  intraSetRestVsInterSessionRecovery: string;
  sleepRecommendations: string;
  nutritionPrinciples: string[];
  dietaryAccommodations: string[];
  hydrationAndEnergy: string;
}

export interface PlanExplanation {
  userGoal: string;
  matchedProfileFactors: string[];
  whyMatches: string;
  userFacts: string[];
  assumptions: string[];
  missingDetails: string[];
  scalingOptions: string[];
  safetyAndStopRules: string[];
  citations?: CitationItem[];
}

/**
 * FitnessPlan
 * -----------
 * Encapsulates a complete personalized workout routine, progression rules, and recovery guidance.
 */
export interface FitnessPlan {
  id: string;
  version: number;
  title: string;
  description: string;
  goal: FitnessGoal | string;
  level: ExperienceLevel | string;
  daysPerWeek: number;
  sessions: WorkoutSession[];
  progression: ProgressionGuidelines;
  recoveryAndNutrition: RecoveryAndNutritionGuidance;
  explanation: PlanExplanation;
  suggestedByCoach?: boolean;
  coachSummary?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PlanVersionDiff {
  fromVersion: number;
  toVersion: number;
  changedAt: string;
  triggerReason: string;
  changes: string[];
}

export interface UserFeedback {
  id: string;
  type: 'too_hard' | 'too_easy' | 'not_enough_time' | 'missing_equipment' | 'pain_discomfort' | 'general';
  notes: string;
  timestamp: string;
}

export interface RecommendationTrace {
  intent: string;
  intentConfidence: number;
  userFacts: string[];
  assumptions: string[];
  missingDetails: string[];
  safetyCheckPassed: boolean;
  safetyNotice?: string;
  documentEvidenceCount: number;
  retrievedCitations?: CitationItem[];
  safeWeightSelection: string;
  recoveryNote: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  isPersonalized?: boolean;
  isSafetyAlert?: boolean;
  isError?: boolean;
  nlpAnalysis?: NlpAnalysisResult;
  retrievalMethod?: RetrievalMethod;
  retrievalResult?: RetrievalResult;
  citations?: CitationItem[];
  recommendationTrace?: RecommendationTrace;
  planSnapshot?: FitnessPlan;
}

export interface OnboardingStep {
  id: number;
  title: string;
  category: string;
  question: string;
  description: string;
  field: keyof FitnessProfile;
  type: 'single-select' | 'multi-select' | 'text' | 'number-select';
  options?: { label: string; value: string; icon?: string; badge?: string }[];
  isOptional: boolean;
  isSensitive?: boolean;
}
