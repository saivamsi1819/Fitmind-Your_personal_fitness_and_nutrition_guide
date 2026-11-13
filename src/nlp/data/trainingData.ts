import { IntentCategory } from '../types';

export interface TrainingSample {
  text: string;
  intent: IntentCategory;
}

export const TRAINING_DATASET_VERSION = '2.1.0';

export const TRAINING_SAMPLES: TrainingSample[] = [
  // 1. weight_loss
  { text: 'How do I lose fat while maintaining lean muscle?', intent: 'weight_loss' },
  { text: 'What is a safe caloric deficit to lose 10 pounds?', intent: 'weight_loss' },
  { text: 'Best low impact cardio exercises for burning belly fat', intent: 'weight_loss' },
  { text: 'I want to drop body fat percentage without starving', intent: 'weight_loss' },
  { text: 'How many steps per day are needed for steady weight loss?', intent: 'weight_loss' },
  { text: 'Can I do intermittent fasting to cut weight safely?', intent: 'weight_loss' },
  { text: 'Cardio vs weights for maximum fat loss efficiency', intent: 'weight_loss' },
  { text: 'How to overcome a weight loss plateau without crash dieting', intent: 'weight_loss' },
  { text: 'Healthy sustainable deficit meal plan for slimming down', intent: 'weight_loss' },
  { text: 'Cutting phase strategy for female endurance athletes', intent: 'weight_loss' },
  { text: 'How can I slim down and reduce fat before the summer?', intent: 'weight_loss' },
  { text: 'How to cut down weight without sacrificing strength on lifts', intent: 'weight_loss' },

  // 2. muscle_gain
  { text: 'Build a 4-day hypertrophy program with progressive overload', intent: 'muscle_gain' },
  { text: 'How to maximize bicep and tricep muscle growth', intent: 'muscle_gain' },
  { text: 'What rep range is optimal for building lean mass and hypertrophy?', intent: 'muscle_gain' },
  { text: 'How much volume per muscle group per week to trigger growth?', intent: 'muscle_gain' },
  { text: 'Clean bulking guidelines to gain muscle without excess fat', intent: 'muscle_gain' },
  { text: 'Hypertrophy program focusing on chest and shoulder width', intent: 'muscle_gain' },
  { text: 'How to use double progression for building larger legs', intent: 'muscle_gain' },
  { text: 'Best compound exercises for back thickness and lat spread', intent: 'muscle_gain' },
  { text: 'I want to get bigger arms and shoulders at home', intent: 'muscle_gain' },
  { text: 'Upper lower split targeted for maximum muscular hypertrophy', intent: 'muscle_gain' },

  // 3. workout_plan
  { text: 'Create a 3-day full body workout routine for beginners', intent: 'workout_plan' },
  { text: 'Design a weekly split for someone with 4 days available', intent: 'workout_plan' },
  { text: 'Push pull legs workout schedule for intermediate lifters', intent: 'workout_plan' },
  { text: 'What should my daily workout plan look like this week?', intent: 'workout_plan' },
  { text: 'Give me a 45-minute home workout routine for Tuesday', intent: 'workout_plan' },
  { text: 'How should I structure my 5 day training split?', intent: 'workout_plan' },
  { text: 'Need a calendar plan for 3 days gym and 2 days cardio', intent: 'workout_plan' },
  { text: 'Full body circuit routine with 1 minute rest intervals', intent: 'workout_plan' },
  { text: 'What is a balanced weekly program for general strength and stamina?', intent: 'workout_plan' },
  { text: 'Workout split for busy professionals with limited time', intent: 'workout_plan' },

  // 4. exercise_instruction
  { text: 'How do I perform a conventional barbell deadlift with correct form?', intent: 'exercise_instruction' },
  { text: 'Where should my elbows flare during a flat bench press?', intent: 'exercise_instruction' },
  { text: 'Step by step technique instructions for Bulgarian split squats', intent: 'exercise_instruction' },
  { text: 'How deep should I go when performing a back squat?', intent: 'exercise_instruction' },
  { text: 'Proper hand placement and shoulder engagement for pull-ups', intent: 'exercise_instruction' },
  { text: 'Check my overhead press form cues and hip stability', intent: 'exercise_instruction' },
  { text: 'How to engage lats properly during seated cable rows', intent: 'exercise_instruction' },
  { text: 'Technique tips for kettlebell swings to avoid rounding the back', intent: 'exercise_instruction' },
  { text: 'What is the correct tempo for barbell Romanian deadlifts?', intent: 'exercise_instruction' },
  { text: 'How to do diamond pushups without straining wrists', intent: 'exercise_instruction' },

  // 5. nutrition_advice
  { text: 'How many grams of protein should I consume per day for my body weight?', intent: 'nutrition_advice' },
  { text: 'High protein vegetarian meal sources to hit 140g protein daily', intent: 'nutrition_advice' },
  { text: 'What should I eat 2 hours before an intense strength training session?', intent: 'nutrition_advice' },
  { text: 'Is whey protein safe and when should I take it post-workout?', intent: 'nutrition_advice' },
  { text: 'Macronutrient breakdown percentage for carbs fats and proteins', intent: 'nutrition_advice' },
  { text: 'Do I need creatine monohydrate and what is the optimal dose?', intent: 'nutrition_advice' },
  { text: 'Healthy snack options to fuel evening gym sessions', intent: 'nutrition_advice' },
  { text: 'How much water and electrolytes should I drink during workouts?', intent: 'nutrition_advice' },
  { text: 'Vegan post workout recovery smoothie recipe with protein', intent: 'nutrition_advice' },
  { text: 'Difference between casein and whey protein for overnight recovery', intent: 'nutrition_advice' },

  // 6. recovery_and_rest
  { text: 'How many rest days do I need between heavy leg workouts?', intent: 'recovery_and_rest' },
  { text: 'Why are my legs so sore 2 days after squats (DOMS)?', intent: 'recovery_and_rest' },
  { text: 'What are good active recovery activities for my off day?', intent: 'recovery_and_rest' },
  { text: 'How does 6 hours of sleep affect muscle recovery and cortisol?', intent: 'recovery_and_rest' },
  { text: 'Do massage guns and foam rolling speed up tissue recovery?', intent: 'recovery_and_rest' },
  { text: 'Signs of overtraining syndrome and central nervous system fatigue', intent: 'recovery_and_rest' },
  { text: 'How to use cold showers or hot baths for athletic recovery', intent: 'recovery_and_rest' },
  { text: 'Should I workout if I am still sore from two days ago?', intent: 'recovery_and_rest' },
  { text: 'Stretching and breathing routine to lower heart rate after lifting', intent: 'recovery_and_rest' },
  { text: 'How to manage chronic fatigue while training 5 days a week', intent: 'recovery_and_rest' },

  // 7. equipment_and_weights
  { text: 'Can I build a great physique with only 20 kg adjustable dumbbells?', intent: 'equipment_and_weights' },
  { text: 'What weight dumbbell should a beginner start with for shoulder press?', intent: 'equipment_and_weights' },
  { text: 'Best resistance band substitutions for cable machine movements', intent: 'equipment_and_weights' },
  { text: 'How to substitute barbell bench press when I only have dumbbells at home', intent: 'equipment_and_weights' },
  { text: 'Essential equipment needed for setting up a garage home gym', intent: 'equipment_and_weights' },
  { text: 'What is the standard weight of an Olympic barbell?', intent: 'equipment_and_weights' },
  { text: 'Can resistance bands build as much muscle as free weights?', intent: 'equipment_and_weights' },
  { text: 'How to load kettlebells for progressive resistance', intent: 'equipment_and_weights' },
  { text: 'Dumbbell only routine variations for squats and lunges', intent: 'equipment_and_weights' },
  { text: 'Do I need lifting straps or weightlifting belt for deadlifts?', intent: 'equipment_and_weights' },

  // 8. progress_tracking
  { text: 'How do I know when it is time to increase the weight on my lifts?', intent: 'progress_tracking' },
  { text: 'What is Rate of Perceived Exertion (RPE) and how do I track it?', intent: 'progress_tracking' },
  { text: 'When should I schedule a deload week in my training program?', intent: 'progress_tracking' },
  { text: 'Why is the scale not moving even though I look leaner in photos?', intent: 'progress_tracking' },
  { text: 'How to track volume load sets multiplied by reps multiplied by weight', intent: 'progress_tracking' },
  { text: 'How often should I measure waist circumference and weigh myself?', intent: 'progress_tracking' },
  { text: 'Signs that my strength is plateauing and how to cycle periodization', intent: 'progress_tracking' },
  { text: 'Using 1RM one rep max percentage formulas to calculate training loads', intent: 'progress_tracking' },
  { text: 'How to keep a training log book for progressive overload tracking', intent: 'progress_tracking' },
  { text: 'Difference between linear periodization and undulating periodization', intent: 'progress_tracking' },

  // 9. document_question
  { text: 'What does the scientific literature say about hypertrophy rep ranges?', intent: 'document_question' },
  { text: 'Summarize ACSM guidelines for adult cardiovascular exercise', intent: 'document_question' },
  { text: 'What did recent sports medicine studies conclude about static stretching?', intent: 'document_question' },
  { text: 'What are the ISSN consensus findings on creatine supplementation?', intent: 'document_question' },
  { text: 'What does exercise physiology research say about meal timing?', intent: 'document_question' },
  { text: 'Explain the mechanism of mechanical tension versus metabolic stress', intent: 'document_question' },
  { text: 'Is there scientific evidence supporting fasting before morning cardio?', intent: 'document_question' },
  { text: 'Cite evidence on protein distribution across 4 daily meals', intent: 'document_question' },
  { text: 'What do clinical guidelines say about resistance training in older adults?', intent: 'document_question' },
  { text: 'Summary of peer reviewed meta-analyses on weekly set volume', intent: 'document_question' },

  // 10. injury_or_safety
  { text: 'I feel sharp shooting pain in my lower back during deadlifts', intent: 'injury_or_safety' },
  { text: 'My right knee hurts and swells whenever I do deep squats', intent: 'injury_or_safety' },
  { text: 'What exercises should I avoid if I have shoulder rotator cuff impingement?', intent: 'injury_or_safety' },
  { text: 'I heard a pop in my elbow while doing heavy bench press', intent: 'injury_or_safety' },
  { text: 'Safe exercise modifications for lumbar disc herniation history', intent: 'injury_or_safety' },
  { text: 'Wrist tendonitis hurts when doing barbell front squats or curls', intent: 'injury_or_safety' },
  { text: 'I am feeling dizzy and nauseous during my leg workout', intent: 'injury_or_safety' },
  { text: 'How to train around patellar tendon discomfort without aggravating it', intent: 'injury_or_safety' },
  { text: 'Neck strain after performing heavy shrugs or overhead pressing', intent: 'injury_or_safety' },
  { text: 'Severe calf cramp and sudden tight pain during sprinting', intent: 'injury_or_safety' },

  // 11. greeting
  { text: 'Hello FitMind coach how are you doing today?', intent: 'greeting' },
  { text: 'Hi there! Ready to start my fitness journey', intent: 'greeting' },
  { text: 'Good morning coach, what are we working on today?', intent: 'greeting' },
  { text: 'Hey FitMind, can you assist me with training advice?', intent: 'greeting' },
  { text: 'Hi! I am new here and excited to learn', intent: 'greeting' },
  { text: 'Good evening! Hope you can guide me today', intent: 'greeting' },
  { text: 'Greetings FitMind, let us talk about fitness', intent: 'greeting' },
  { text: 'Hey there coach, looking forward to working out', intent: 'greeting' },
  { text: 'Hello! I need some guidance on health and wellness', intent: 'greeting' },
  { text: 'Hi FitMind! Hope you are having a productive day', intent: 'greeting' },

  // 12. other_or_unknown
  { text: 'What is the capital city of France and its population?', intent: 'other_or_unknown' },
  { text: 'Write a python script to parse JSON files', intent: 'other_or_unknown' },
  { text: 'Who directed the movie Inception in 2010?', intent: 'other_or_unknown' },
  { text: 'Explain the difference between quantum mechanics and general relativity', intent: 'other_or_unknown' },
  { text: 'What is the best recipe for baking chocolate chip cookies?', intent: 'other_or_unknown' },
  { text: 'Can you help me fix a syntax error in my javascript code?', intent: 'other_or_unknown' },
  { text: 'What is the exchange rate between Euro and Japanese Yen?', intent: 'other_or_unknown' },
  { text: 'Who won the FIFA World Cup soccer championship in 2022?', intent: 'other_or_unknown' },
  { text: 'Tell me a fictional story about a space pirate on Mars', intent: 'other_or_unknown' },
  { text: 'How does photosynthesis convert sunlight into chemical energy?', intent: 'other_or_unknown' },
];
