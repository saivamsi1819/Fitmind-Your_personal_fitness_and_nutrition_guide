import nlp from 'compromise';
import { EntityCategory, ExtractedEntity } from '../types';

// Fitness Domain Gazetteers
const EXERCISE_NAMES = [
  'squats', 'squat', 'back squat', 'front squat', 'goblet squat', 'bulgarian split squats',
  'bench press', 'incline bench press', 'dumbbell bench press', 'floor press',
  'deadlifts', 'deadlift', 'romanian deadlift', 'rdl', 'sumo deadlift', 'trap bar deadlift',
  'overhead press', 'military press', 'shoulder press', 'push press',
  'pull-ups', 'pullups', 'pull up', 'chin-ups', 'chinups', 'lat pulldown', 'lat pulldowns',
  'rows', 'barbell row', 'dumbbell row', 'cable row', 'pendlay row',
  'lunges', 'walking lunges', 'reverse lunges',
  'bicep curls', 'biceps curl', 'hammer curls', 'tricep extensions', 'skull crushers',
  'push-ups', 'pushups', 'push up', 'dips', 'chest dips',
  'plank', 'planks', 'hanging leg raises', 'crunches', 'ab rollout',
  'running', 'sprinting', 'cycling', 'burpees', 'jumping jacks',
];

const EQUIPMENT_ITEMS = [
  'dumbbells', 'dumbbell', 'barbell', 'barbells', 'kettlebell', 'kettlebells',
  'resistance bands', 'resistance band', 'loop bands', 'bands',
  'pull-up bar', 'chin-up bar', 'squat rack', 'power cage', 'smith machine',
  'cable machine', 'cables', 'leg press', 'leg curl machine', 'lat pulldown machine',
  'bench', 'flat bench', 'incline bench', 'adjustable bench',
  'bodyweight', 'calisthenics', 'treadmill', 'rowing machine', 'stationary bike',
];

const MUSCLE_GROUPS = [
  'chest', 'pecs', 'pectorals', 'upper chest',
  'back', 'lats', 'latissimus', 'rhomboids', 'upper back',
  'shoulders', 'deltoids', 'delts', 'rotator cuff',
  'arms', 'biceps', 'triceps', 'forearms',
  'legs', 'quadriceps', 'quads', 'hamstrings', 'glutes', 'calves',
  'core', 'abdominals', 'abs', 'obliques', 'lower back', 'lumbar spine',
  'knees', 'knee', 'elbow', 'elbows', 'shoulder', 'spine', 'hip', 'hips',
];

const FOOD_NUTRITION_ITEMS = [
  'protein', 'whey protein', 'whey', 'casein', 'creatine', 'creatine monohydrate',
  'carbohydrates', 'carbs', 'fats', 'calories', 'caloric deficit', 'caloric surplus',
  'chicken breast', 'eggs', 'egg whites', 'greek yogurt', 'tofu', 'tempeh', 'lentils',
  'oats', 'oatmeal', 'rice', 'salmon', 'tuna', 'peanut butter', 'protein powder',
  'electrolytes', 'water', 'caffeine', 'bcaa', 'multivitamin',
];

const INJURY_LIMITATIONS = [
  'sharp pain', 'shooting pain', 'pain', 'hurts', 'swelling', 'swelled',
  'lower back pain', 'disc herniation', 'herniated disc', 'sciatica',
  'knee pain', 'patellar tendonitis', 'meniscus tear',
  'shoulder impingement', 'rotator cuff tear', 'labrum tear',
  'wrist strain', 'tennis elbow', 'golfer elbow', 'tendonitis',
  'plantar fasciitis', 'shin splints', 'muscle tear', 'cramp', 'dizziness',
];

/**
 * Extracts entities combining:
 * 1. Standard pretrained NLP from compromise (Values, Durations, Dates, Units)
 * 2. Fitness domain rules (Exercises, Equipment, Muscle Groups, Nutrition, Injuries)
 * Returns exact startOffset and endOffset for each match.
 */
export function extractNamedEntities(text: string): ExtractedEntity[] {
  if (!text || !text.trim()) return [];

  const entities: ExtractedEntity[] = [];
  const lowerText = text.toLowerCase();

  // Helper to safely find all occurrences of a term and record offsets
  const findOccurrences = (
    term: string,
    category: EntityCategory,
    categoryLabel: string,
    detectionMethod: 'standard_pretrained_ner' | 'fitness_domain_rule',
    normalizedVal?: string | number
  ) => {
    // Word boundary regex
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    let match: RegExpExecArray | null;

    while ((match = regex.exec(text)) !== null) {
      const matchText = match[0];
      const start = match.index;
      const end = start + matchText.length;

      // Avoid overlapping duplicates
      const isOverlapping = entities.some(
        (e) => (start >= e.startOffset && start < e.endOffset) || (end > e.startOffset && end <= e.endOffset)
      );

      if (!isOverlapping) {
        entities.push({
          text: matchText,
          category,
          categoryLabel,
          startOffset: start,
          endOffset: end,
          detectionMethod,
          normalizedValue: normalizedVal || matchText,
        });
      }
    }
  };

  // 1. Standard NLP: Numbers, Values, Units (compromise)
  const doc = nlp(text);

  // Measurements with units (e.g., "20 kg", "15 lbs", "45 minutes", "4 days")
  // Regex for quantities with units
  const quantityUnitRegex = /\b(\d+(?:\.\d+)?)\s*(kg|kilograms?|lbs?|pounds?|g|grams?|min|mins|minutes?|hours?|hrs?|days?|sets?|reps?)\b/gi;
  let qMatch: RegExpExecArray | null;
  while ((qMatch = quantityUnitRegex.exec(text)) !== null) {
    const val = parseFloat(qMatch[1]);
    const unit = qMatch[2].toLowerCase();
    const isWeight = /kg|kilograms?|lbs?|pounds?|g|grams?/i.test(unit);
    const isTime = /min|mins|minutes?|hours?|hrs?/i.test(unit);
    const isFreq = /days?/i.test(unit);

    entities.push({
      text: qMatch[0],
      category: isWeight ? 'quantity_weight' : isTime ? 'duration_time' : isFreq ? 'frequency' : 'cardinal_value',
      categoryLabel: isWeight ? 'Weight / Mass' : isTime ? 'Duration / Time' : isFreq ? 'Frequency' : 'Quantity',
      startOffset: qMatch.index,
      endOffset: qMatch.index + qMatch[0].length,
      detectionMethod: 'standard_pretrained_ner',
      normalizedValue: `${val} ${unit}`,
    });
  }

  // Pure Numbers / Cardinal values not already captured
  const numbersJson = doc.numbers().json();
  if (numbersJson && Array.isArray(numbersJson)) {
    for (const num of numbersJson) {
      const numText = num.text;
      if (!numText) continue;
      findOccurrences(numText, 'cardinal_value', 'Numeric Cardinal', 'standard_pretrained_ner', num.number);
    }
  }

  // 2. Custom Fitness Rules: Exercises
  // Sort by length descending so multi-word exercises take priority ("barbell bench press" before "bench press")
  const sortedExercises = [...EXERCISE_NAMES].sort((a, b) => b.length - a.length);
  for (const ex of sortedExercises) {
    findOccurrences(ex, 'exercise_name', 'Exercise Movement', 'fitness_domain_rule');
  }

  // 3. Custom Fitness Rules: Equipment
  const sortedEquipment = [...EQUIPMENT_ITEMS].sort((a, b) => b.length - a.length);
  for (const eq of sortedEquipment) {
    findOccurrences(eq, 'equipment', 'Gym Equipment', 'fitness_domain_rule');
  }

  // 4. Custom Fitness Rules: Muscle groups and body parts
  const sortedMuscles = [...MUSCLE_GROUPS].sort((a, b) => b.length - a.length);
  for (const muscle of sortedMuscles) {
    findOccurrences(muscle, 'muscle_body_part', 'Muscle / Joint Area', 'fitness_domain_rule');
  }

  // 5. Custom Fitness Rules: Food and nutrition items
  const sortedFood = [...FOOD_NUTRITION_ITEMS].sort((a, b) => b.length - a.length);
  for (const food of sortedFood) {
    findOccurrences(food, 'dietary_nutrition', 'Dietary & Nutrition', 'fitness_domain_rule');
  }

  // 6. Custom Fitness Rules: Injury and safety flags
  const sortedInjuries = [...INJURY_LIMITATIONS].sort((a, b) => b.length - a.length);
  for (const injury of sortedInjuries) {
    findOccurrences(injury, 'injury_limitation', 'Injury / Safety Limitation', 'fitness_domain_rule');
  }

  // Sort entities by startOffset
  return entities.sort((a, b) => a.startOffset - b.startOffset);
}
