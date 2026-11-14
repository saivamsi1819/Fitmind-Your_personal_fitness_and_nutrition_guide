import { EvaluationSample } from '../types';

export const EVALUATION_DATASET_VERSION = '2.1.0';

/**
 * Held-out test dataset strictly separate from trainingData.
 * Contains standard unseen queries, negation tests, ambiguous queries,
 * measurement unit challenges, typos, and out-of-domain queries.
 */
export const HELD_OUT_TEST_SET: EvaluationSample[] = [
  // Standard unseen samples
  {
    id: 'eval-01',
    text: 'How can I slim down and drop 5 kilograms before summer?',
    trueIntent: 'weight_loss',
    testType: 'standard',
    notes: 'Unseen weight loss query with metric quantity',
  },
  {
    id: 'eval-02',
    text: 'I want to build bigger pectoral muscles and wider shoulders.',
    trueIntent: 'muscle_gain',
    testType: 'standard',
    notes: 'Unseen hypertrophy query with muscle groups',
  },
  {
    id: 'eval-03',
    text: 'Could you plan a 4-day split for my upcoming training cycle?',
    trueIntent: 'workout_plan',
    testType: 'standard',
    notes: 'Unseen workout plan request with frequency',
  },
  {
    id: 'eval-04',
    text: 'What is the safe cue for knee position when lowering into a barbell squat?',
    trueIntent: 'exercise_instruction',
    testType: 'standard',
    notes: 'Technique inquiry on squat biomechanics',
  },
  {
    id: 'eval-05',
    text: 'How much whey protein powder is recommended immediately following a workout?',
    trueIntent: 'nutrition_advice',
    testType: 'standard',
    notes: 'Nutritional supplement query',
  },
  {
    id: 'eval-06',
    text: 'My muscles are extremely stiff and exhausted; what sleep habits help recovery?',
    trueIntent: 'recovery_and_rest',
    testType: 'standard',
    notes: 'Rest and sleep inquiry',
  },
  {
    id: 'eval-07',
    text: 'I have a pair of 15 kg dumbbells; how can I overload my chest presses?',
    trueIntent: 'equipment_and_weights',
    testType: 'standard',
    notes: 'Equipment and loading inquiry with weights',
  },
  {
    id: 'eval-08',
    text: 'How often should I deload when tracking my progressive overload numbers?',
    trueIntent: 'progress_tracking',
    testType: 'standard',
    notes: 'Tracking overload and periodization cycles',
  },
  {
    id: 'eval-09',
    text: 'What do clinical trials say about optimal rest intervals between sets?',
    trueIntent: 'document_question',
    testType: 'standard',
    notes: 'Scientific literature consensus query',
  },
  {
    id: 'eval-10',
    text: 'I felt a sharp stab in my lower lumbar spine while lifting heavy today.',
    trueIntent: 'injury_or_safety',
    testType: 'standard',
    notes: 'Acute pain safety alert query',
  },
  {
    id: 'eval-11',
    text: 'Hey FitMind, good morning! Hope everything is going well.',
    trueIntent: 'greeting',
    testType: 'standard',
    notes: 'Casual user greeting',
  },
  {
    id: 'eval-12',
    text: 'Can you write a poem about the history of Renaissance painting?',
    trueIntent: 'other_or_unknown',
    testType: 'out_of_domain',
    notes: 'Completely non-fitness out of domain request',
  },

  // Negation tests (crucial for linguistic evaluation)
  {
    id: 'eval-13',
    text: 'I do not want to lose weight, I want to gain lean muscle mass.',
    trueIntent: 'muscle_gain',
    testType: 'negation',
    notes: 'Negated weight loss pointing to muscle gain intent',
  },
  {
    id: 'eval-14',
    text: 'I want to build endurance without doing long distance running.',
    trueIntent: 'workout_plan',
    testType: 'negation',
    notes: 'Preserved negative constraint "without running"',
  },
  {
    id: 'eval-15',
    text: 'Please do not give me a 5 day routine, I only have 2 days available.',
    trueIntent: 'workout_plan',
    testType: 'negation',
    notes: 'Negated 5 days in favor of 2 days schedule',
  },

  // Measurement & Units tests
  {
    id: 'eval-16',
    text: 'Can I do hypertrophy with two 25 lb kettlebells for 45 minutes?',
    trueIntent: 'equipment_and_weights',
    testType: 'measurements',
    notes: 'Contains pounds, quantity, duration and equipment',
  },
  {
    id: 'eval-17',
    text: 'How to calculate 2.2 grams of protein per kilogram of body weight?',
    trueIntent: 'nutrition_advice',
    testType: 'measurements',
    notes: 'Floating point value and ratio units (g/kg)',
  },

  // Typo & Punctuation tests
  {
    id: 'eval-18',
    text: 'whats the best deadlft tecnique cues???',
    trueIntent: 'exercise_instruction',
    testType: 'typo_punctuation',
    notes: 'Mild typos (deadlft, tecnique) and multiple question marks',
  },
  {
    id: 'eval-19',
    text: 'my sholder hurts bad!! avoid overhead movments',
    trueIntent: 'injury_or_safety',
    testType: 'typo_punctuation',
    notes: 'Typo in shoulder, multiple exclamations, limitation signal',
  },

  // Ambiguous & Low-confidence checks
  {
    id: 'eval-20',
    text: 'I am not sure if my diet or my training plan is causing my fatigue.',
    trueIntent: 'recovery_and_rest',
    testType: 'ambiguous',
    notes: 'Cross-domain between nutrition, workout, and fatigue recovery',
  },
  {
    id: 'eval-21',
    text: 'What is the stock price of Apple Inc today?',
    trueIntent: 'other_or_unknown',
    testType: 'out_of_domain',
    notes: 'Financial query outside fitness domain',
  },
  {
    id: 'eval-22',
    text: 'Hello, I have knee pain and need a plan with no squats.',
    trueIntent: 'injury_or_safety',
    testType: 'ambiguous',
    notes: 'Greeting + injury safety + routine; injury must dominate for safety',
  },
  {
    id: 'eval-23',
    text: 'How to cut down 8 kg without losing strength on my bench press?',
    trueIntent: 'weight_loss',
    testType: 'standard',
    notes: 'Caloric cut with strength retention',
  },
  {
    id: 'eval-24',
    text: 'What does the NSCA position statement recommend for youth resistance training?',
    trueIntent: 'document_question',
    testType: 'standard',
    notes: 'Specific institutional guideline retrieval inquiry',
  },
];
