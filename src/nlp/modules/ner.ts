import { EntityCategory, ExtractedEntity } from '../types';

// Domain-specific fitness lexicons
const EXERCISE_NAMES = [
  'squats', 'squat', 'back squat', 'front squat', 'goblet squat', 'bulgarian split squats', 'box squats',
  'bench press', 'incline bench press', 'dumbbell bench press', 'floor press',
  'deadlifts', 'deadlift', 'romanian deadlift', 'romanian deadlifts', 'rdl', 'sumo deadlift', 'trap bar deadlift',
  'overhead press', 'military press', 'shoulder press', 'push press',
  'pull-ups', 'pullups', 'pull up', 'chin-ups', 'chinups', 'lat pulldown', 'lat pulldowns',
  'rows', 'barbell row', 'dumbbell row', 'chest-supported dumbbell rows', 'cable row', 'pendlay row',
  'lunges', 'walking lunges', 'reverse lunges',
  'bicep curls', 'biceps curl', 'hammer curls', 'tricep extensions', 'skull crushers',
  'push-ups', 'pushups', 'push up', 'incline push-ups', 'dips', 'chest dips',
  'plank', 'planks', 'hanging leg raises', 'crunches', 'ab rollout',
  'running', 'sprinting', 'cycling', 'walking', 'burpees', 'jumping jacks', 'jumping',
  'glute bridge', 'hip thrust', 'pallof press', 'dead bug', 'lateral raise',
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
  'shoulders', 'deltoids', 'delts', 'anterior deltoids', 'rotator cuff',
  'arms', 'biceps', 'triceps', 'forearms',
  'legs', 'quadriceps', 'quads', 'hamstrings', 'glutes', 'calves',
  'core', 'abdominals', 'abs', 'obliques', 'lower back', 'lumbar spine',
  'knees', 'knee', 'elbow', 'elbows', 'shoulder', 'spine', 'hip', 'hips',
];

const FOOD_NUTRITION_ITEMS = [
  'protein', 'high protein', 'whey protein', 'whey', 'casein', 'creatine', 'creatine monohydrate',
  'carbohydrates', 'carbs', 'fats', 'calories', 'caloric deficit', 'caloric surplus',
  'vegan', 'vegetarian', 'keto', 'ketogenic', 'gluten-free', 'omnivore',
  'chicken breast', 'eggs', 'egg whites', 'greek yogurt', 'tofu', 'tempeh', 'lentils',
  'oats', 'oatmeal', 'rice', 'salmon', 'tuna', 'peanut butter', 'peanut allergy', 'protein powder',
  'electrolytes', 'water', 'caffeine', 'bcaa', 'multivitamin',
];

const INJURY_LIMITATIONS = [
  'sharp pain', 'shooting pain', 'sharp pop', 'pain', 'hurts', 'swelling', 'swelled', 'swollen',
  'lower back pain', 'lumbar disc herniation', 'disc herniation', 'herniated disc', 'sciatica',
  'knee pain', 'knee tendonitis', 'patellar tendonitis', 'meniscus tear',
  'shoulder impingement', 'rotator cuff tear', 'labrum tear',
  'wrist strain', 'tennis elbow', 'golfer elbow', 'tendonitis',
  'plantar fasciitis', 'shin splints', 'muscle tear', 'cramp', 'dizziness', 'lightheaded',
];

const KNOWN_ORGS = new Set(['WHO', 'FAO', 'CDC', 'ACSM', 'PHE', 'ISSN', 'NSCA', 'AHA', 'FitMind']);
const KNOWN_LOCATIONS = new Set(['France', 'Paris', 'London', 'New York', 'California', 'USA', 'UK']);

/**
 * Computes bounded Levenshtein edit distance with early abort threshold for typo-tolerant entity matching.
 */
function boundedLevenshtein(a: string, b: string, maxDist: number): number {
  if (Math.abs(a.length - b.length) > maxDist) return maxDist + 1;
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = dp[0];
    dp[0] = i;
    let rowMin = dp[0];
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
      if (dp[j] < rowMin) rowMin = dp[j];
    }
    if (rowMin > maxDist) return maxDist + 1;
  }
  return dp[b.length];
}

/**
 * Checks whether candidate span [start, end) overlaps any already recorded entity span.
 */
function overlapsExisting(entities: ExtractedEntity[], start: number, end: number): boolean {
  return entities.some(
    (e) =>
      (start >= e.startOffset && start < e.endOffset) ||
      (end > e.startOffset && end <= e.endOffset) ||
      (start <= e.startOffset && end >= e.endOffset)
  );
}

/**
 * Pure-TypeScript Multi-Layer Named Entity Recognition (NER) Engine.
 * Runs synchronously offline with zero external API calls and zero Python dependencies, combining:
 * 1. Contextual quantity, duration, frequency, temporal, numeric cardinal, ORG/GPE span rules.
 * 2. Longest-first custom fitness domain lexicons (exercises, equipment, muscles, nutrition, injuries).
 * 3. Bounded Levenshtein typo-tolerant recovery for domain equipment and exercises.
 */
export function extractNamedEntities(text: string): ExtractedEntity[] {
  if (!text || !text.trim()) return [];

  const entities: ExtractedEntity[] = [];

  const pushIfFree = (entity: ExtractedEntity) => {
    if (!overlapsExisting(entities, entity.startOffset, entity.endOffset)) {
      entities.push(entity);
    }
  };

  // 1. Compound Frequencies (e.g., "4-day", "3 days a week", "5 days/week")
  const freqRegex = /\b([1-7])\s*[- ]?(?:day|days)(?:\s+(?:a|per|\/)\s*week)?\b/gi;
  let fMatch: RegExpExecArray | null;
  while ((fMatch = freqRegex.exec(text)) !== null) {
    pushIfFree({
      text: fMatch[0],
      category: 'frequency',
      categoryLabel: 'Training Frequency',
      startOffset: fMatch.index,
      endOffset: fMatch.index + fMatch[0].length,
      detectionMethod: 'contextual_rule_ner',
      entityTag: 'FREQUENCY',
      normalizedValue: `${fMatch[1]} days/week`,
    });
  }

  // 2. Weight & Mass Quantities (e.g., "20 kg", "140 kg", "35 lb", "200g")
  const weightRegex = /\b(\d+(?:\.\d+)?)\s*(kg|kgs|kilograms?|lbs?|pounds?|grams?|g|oz|ounces?)\b/gi;
  let wMatch: RegExpExecArray | null;
  while ((wMatch = weightRegex.exec(text)) !== null) {
    pushIfFree({
      text: wMatch[0],
      category: 'quantity_weight',
      categoryLabel: 'Weight / Mass',
      startOffset: wMatch.index,
      endOffset: wMatch.index + wMatch[0].length,
      detectionMethod: 'contextual_rule_ner',
      entityTag: 'QUANTITY',
      normalizedValue: `${parseFloat(wMatch[1])} ${wMatch[2].toLowerCase()}`,
    });
  }

  // 3. Session Durations & Temporal Spans (e.g., "45 minutes", "1 hour", "30-minute", "90 sec")
  const durationRegex = /\b(\d+(?:\.\d+)?)\s*[- ]?(min|mins|minute|minutes|hour|hours|hr|hrs|sec|secs|seconds?)\b/gi;
  let dMatch: RegExpExecArray | null;
  while ((dMatch = durationRegex.exec(text)) !== null) {
    const val = parseFloat(dMatch[1]);
    const unit = dMatch[2].toLowerCase();
    const mins = unit.startsWith('h') ? Math.round(val * 60) : unit.startsWith('s') ? Math.round(val / 60) : Math.round(val);
    pushIfFree({
      text: dMatch[0],
      category: 'duration_time',
      categoryLabel: 'Duration / Time',
      startOffset: dMatch.index,
      endOffset: dMatch.index + dMatch[0].length,
      detectionMethod: 'contextual_rule_ner',
      entityTag: 'TIME',
      normalizedValue: `${mins} mins`,
    });
  }

  // 4. Temporal / Date Expressions (e.g., "10 to 12 weeks", "2 weeks", "600 calories")
  const dateRegex = /\b(\d+(?:\s*(?:to|-)\s*\d+)?)\s*(weeks?|months?|years?)\b/gi;
  let dtMatch: RegExpExecArray | null;
  while ((dtMatch = dateRegex.exec(text)) !== null) {
    pushIfFree({
      text: dtMatch[0],
      category: 'date_temporal',
      categoryLabel: 'Temporal / Timeline',
      startOffset: dtMatch.index,
      endOffset: dtMatch.index + dtMatch[0].length,
      detectionMethod: 'contextual_rule_ner',
      entityTag: 'DATE',
      normalizedValue: dtMatch[0],
    });
  }

  // 5. Organizations, Locations & Named Proper Nouns (e.g., WHO, FAO, CDC, ACSM, France)
  const properRegex = /\b([A-Z]{2,6}|[A-Z][a-z]+(?:\s+[A-Z][a-z]+)*)\b/g;
  let pMatch: RegExpExecArray | null;
  while ((pMatch = properRegex.exec(text)) !== null) {
    const token = pMatch[0];
    if (pMatch.index === 0 && !KNOWN_ORGS.has(token) && !KNOWN_LOCATIONS.has(token)) {
      continue;
    }
    if (KNOWN_ORGS.has(token)) {
      pushIfFree({
        text: token,
        category: 'named_entity_general',
        categoryLabel: 'Organization',
        startOffset: pMatch.index,
        endOffset: pMatch.index + token.length,
        detectionMethod: 'contextual_rule_ner',
        entityTag: 'ORG',
        normalizedValue: token,
      });
    } else if (KNOWN_LOCATIONS.has(token)) {
      pushIfFree({
        text: token,
        category: 'named_entity_general',
        categoryLabel: 'Geopolitical Location',
        startOffset: pMatch.index,
        endOffset: pMatch.index + token.length,
        detectionMethod: 'contextual_rule_ner',
        entityTag: 'GPE',
        normalizedValue: token,
      });
    }
  }

  // 6. Numeric Cardinals (sets, reps, standalone counts not already consumed by weights/durations)
  const cardinalRegex = /\b\d+(?:\.\d+)?\b/g;
  let cMatch: RegExpExecArray | null;
  while ((cMatch = cardinalRegex.exec(text)) !== null) {
    pushIfFree({
      text: cMatch[0],
      category: 'cardinal_value',
      categoryLabel: 'Numeric Cardinal',
      startOffset: cMatch.index,
      endOffset: cMatch.index + cMatch[0].length,
      detectionMethod: 'contextual_rule_ner',
      entityTag: 'CARDINAL',
      normalizedValue: parseFloat(cMatch[0]),
    });
  }

  // 7. Custom Fitness Domain Rules (longest-first phrase matching)
  const findDomainMatches = (term: string, category: EntityCategory, categoryLabel: string, tag: string) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b${escaped}\\b`, 'gi');
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      pushIfFree({
        text: match[0],
        category,
        categoryLabel,
        startOffset: match.index,
        endOffset: match.index + match[0].length,
        detectionMethod: 'fitness_domain_rule',
        entityTag: tag,
        normalizedValue: match[0],
      });
    }
  };

  const domainGroups: Array<{ items: string[]; category: EntityCategory; label: string; tag: string }> = [
    { items: INJURY_LIMITATIONS, category: 'injury_limitation', label: 'Injury / Safety Limitation', tag: 'INJURY' },
    { items: EXERCISE_NAMES, category: 'exercise_name', label: 'Exercise Movement', tag: 'EXERCISE' },
    { items: EQUIPMENT_ITEMS, category: 'equipment', label: 'Gym Equipment', tag: 'EQUIPMENT' },
    { items: MUSCLE_GROUPS, category: 'muscle_body_part', label: 'Muscle / Joint Area', tag: 'ANATOMY' },
    { items: FOOD_NUTRITION_ITEMS, category: 'dietary_nutrition', label: 'Dietary & Nutrition', tag: 'NUTRITION' },
  ];

  for (const group of domainGroups) {
    const sortedTerms = [...group.items].sort((a, b) => b.length - a.length);
    for (const term of sortedTerms) {
      findDomainMatches(term, group.category, group.label, group.tag);
    }
  }

  // 8. Typo-tolerant Fuzzy Equipment & Exercise Recovery (Levenshtein edit distance = 1)
  const wordRegex = /[A-Za-z]{5,}/g;
  let wTok: RegExpExecArray | null;
  while ((wTok = wordRegex.exec(text)) !== null) {
    const word = wTok[0];
    const cleanWord = word.toLowerCase();
    const start = wTok.index;
    const end = start + word.length;
    if (overlapsExisting(entities, start, end)) continue;

    let recovered = false;
    for (const eq of EQUIPMENT_ITEMS) {
      if (!eq.includes(' ') && eq.length >= 5 && boundedLevenshtein(cleanWord, eq, 1) === 1) {
        pushIfFree({
          text: word,
          category: 'equipment',
          categoryLabel: 'Gym Equipment (Typo Corrected)',
          startOffset: start,
          endOffset: end,
          detectionMethod: 'fuzzy_gazetteer_ner',
          entityTag: 'EQUIPMENT',
          normalizedValue: eq,
        });
        recovered = true;
        break;
      }
    }
    if (recovered) continue;

    for (const ex of EXERCISE_NAMES) {
      if (!ex.includes(' ') && ex.length >= 5 && boundedLevenshtein(cleanWord, ex, 1) === 1) {
        pushIfFree({
          text: word,
          category: 'exercise_name',
          categoryLabel: 'Exercise Movement (Typo Corrected)',
          startOffset: start,
          endOffset: end,
          detectionMethod: 'fuzzy_gazetteer_ner',
          entityTag: 'EXERCISE',
          normalizedValue: ex,
        });
        break;
      }
    }
  }

  return entities.sort((a, b) => a.startOffset - b.startOffset);
}

/**
 * Extracts named entities across multiple input strings synchronously.
 */
export function extractNamedEntitiesBatch(texts: string[]): ExtractedEntity[][] {
  return texts.map((t) => extractNamedEntities(t));
}
