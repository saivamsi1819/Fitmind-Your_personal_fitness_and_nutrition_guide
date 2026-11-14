import { EntityCategory, ExtractedEntity } from '../types';
import { ensureCompromiseConfigured } from './compromiseSetup';

interface CompromiseOffsetTerm {
  text?: string;
  normal?: string;
  tags?: string[];
  offset?: {
    index: number;
    start: number;
    length: number;
  };
}

interface CompromiseOffsetMatch {
  text: string;
  terms?: CompromiseOffsetTerm[];
  offset?: {
    index: number;
    start: number;
    length: number;
  };
  number?: {
    num?: number;
    unit?: string;
  };
}

// Fitness-domain phrases (Compromise covers standard English NER; these supply clinical/fitness specialization)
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

const WEIGHT_UNITS = new Set(['kg', 'kgs', 'kilogram', 'kilograms', 'lb', 'lbs', 'pound', 'pounds', 'g', 'gram', 'grams', 'oz', 'ounce', 'ounces']);

/**
 * Computes bounded Levenshtein edit distance with early exit for typo-tolerant entity matching.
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
 * Checks whether a candidate character span [start, end) overlaps any already recorded entity span.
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
 * Computes exact punctuation-free [startOffset, endOffset) bounds from a Compromise match's terms.
 */
function getTrimmedSpan(match: CompromiseOffsetMatch, sourceText: string): { start: number; end: number; exactText: string } | null {
  const terms = match.terms?.filter((t) => t.offset && typeof t.offset.start === 'number');
  if (terms && terms.length > 0) {
    const start = terms[0].offset!.start;
    const last = terms[terms.length - 1].offset!;
    const end = last.start + last.length;
    if (start >= 0 && end > start && end <= sourceText.length) {
      return { start, end, exactText: sourceText.slice(start, end) };
    }
  }
  if (match.offset && typeof match.offset.start === 'number' && match.offset.length > 0) {
    const start = match.offset.start;
    const cleaned = match.text.replace(/[.,!?;:]+$/, '');
    const end = start + cleaned.length;
    if (start >= 0 && end > start && end <= sourceText.length) {
      return { start, end, exactText: sourceText.slice(start, end) };
    }
  }
  return null;
}

/**
 * Extracts Named Entities using Compromise.js as the primary general NLP recognizer
 * (Values, Units, Durations, Dates, People, Organizations, Places, Cardinals),
 * supplemented by non-overlapping fitness domain phrases and typo-tolerant fuzzy matching.
 */
export function extractNamedEntities(text: string): ExtractedEntity[] {
  if (!text || !text.trim()) return [];

  const nlp = ensureCompromiseConfigured();
  const doc = nlp(text);
  const entities: ExtractedEntity[] = [];

  const pushIfFree = (entity: ExtractedEntity) => {
    if (!overlapsExisting(entities, entity.startOffset, entity.endOffset)) {
      entities.push(entity);
    }
  };

  // 1. Compromise NER: Training Frequencies (e.g., "3 days a week", "4-day")
  const freqMatches = [
    ...(doc.match('#Value (day|days) (a|per) week').json({ offset: true }) as CompromiseOffsetMatch[]),
    ...(doc.match('#Value (day|days)').json({ offset: true }) as CompromiseOffsetMatch[]),
  ];
  for (const m of freqMatches) {
    const span = getTrimmedSpan(m, text);
    if (!span) continue;
    const numTerm = m.terms?.find((t) => t.tags?.includes('Value') || /^\d+$/.test(t.normal || ''));
    const numVal = numTerm ? parseInt(numTerm.normal || numTerm.text || '0', 10) : null;
    if (numVal && numVal >= 1 && numVal <= 7) {
      pushIfFree({
        text: span.exactText,
        category: 'frequency',
        categoryLabel: 'Training Frequency',
        startOffset: span.start,
        endOffset: span.end,
        detectionMethod: 'compromise_ner',
        entityTag: 'FREQUENCY',
        normalizedValue: `${numVal} days/week`,
      });
    }
  }

  // 2. Compromise NER: Weight & Mass Quantities ("#Value #Unit", e.g., "140 kg", "35 lb", "20 kg")
  const unitMatches = doc.match('#Value #Unit').json({ offset: true }) as CompromiseOffsetMatch[];
  for (const m of unitMatches) {
    const span = getTrimmedSpan(m, text);
    if (!span || !m.terms || m.terms.length < 2) continue;
    const unitRaw = (m.terms[m.terms.length - 1].normal || m.terms[m.terms.length - 1].text || '').toLowerCase();
    const numRaw = m.terms[0].normal || m.terms[0].text || '';
    const numVal = parseFloat(numRaw);
    if (WEIGHT_UNITS.has(unitRaw) && !Number.isNaN(numVal)) {
      pushIfFree({
        text: span.exactText,
        category: 'quantity_weight',
        categoryLabel: 'Weight / Mass',
        startOffset: span.start,
        endOffset: span.end,
        detectionMethod: 'compromise_ner',
        entityTag: 'QUANTITY',
        normalizedValue: `${numVal} ${unitRaw}`,
      });
    }
  }

  // 3. Compromise NER: Session Durations ("#Value #Duration", e.g., "45 minutes", "1 hour")
  const durationMatches = doc.match('#Value #Duration').json({ offset: true }) as CompromiseOffsetMatch[];
  for (const m of durationMatches) {
    const span = getTrimmedSpan(m, text);
    if (!span || !m.terms || m.terms.length < 2) continue;
    const durUnit = (m.terms[m.terms.length - 1].normal || m.terms[m.terms.length - 1].text || '').toLowerCase();
    if (/^(sec|secs|second|seconds|min|mins|minute|minutes|hour|hours|hr|hrs)$/.test(durUnit)) {
      const val = parseFloat(m.terms[0].normal || m.terms[0].text || '0');
      const mins = durUnit.startsWith('h') ? Math.round(val * 60) : durUnit.startsWith('s') ? Math.round(val / 60) : Math.round(val);
      pushIfFree({
        text: span.exactText,
        category: 'duration_time',
        categoryLabel: 'Duration / Time',
        startOffset: span.start,
        endOffset: span.end,
        detectionMethod: 'compromise_ner',
        entityTag: 'TIME',
        normalizedValue: `${mins} mins`,
      });
    }
  }

  // 4. Compromise NER: Temporal Ranges & Dates (e.g., "10 to 12 weeks", "2 weeks", "Monday")
  const dateMatches = [
    ...(doc.match('#Value to #Value (week|weeks|month|months|year|years)').json({ offset: true }) as CompromiseOffsetMatch[]),
    ...(doc.match('#Value (week|weeks|month|months|year|years)').json({ offset: true }) as CompromiseOffsetMatch[]),
    ...(doc.match('#Date').json({ offset: true }) as CompromiseOffsetMatch[]),
  ];
  for (const m of dateMatches) {
    const span = getTrimmedSpan(m, text);
    if (!span) continue;
    pushIfFree({
      text: span.exactText,
      category: 'date_temporal',
      categoryLabel: 'Temporal / Date',
      startOffset: span.start,
      endOffset: span.end,
      detectionMethod: 'compromise_ner',
      entityTag: 'DATE',
      normalizedValue: span.exactText,
    });
  }

  // 5. Compromise NER: People, Organizations & Geopolitical Places
  const namedGroups: Array<{ matches: CompromiseOffsetMatch[]; label: string; tag: string }> = [
    { matches: doc.people().json({ offset: true }) as CompromiseOffsetMatch[], label: 'Person', tag: 'PERSON' },
    { matches: doc.organizations().json({ offset: true }) as CompromiseOffsetMatch[], label: 'Organization', tag: 'ORG' },
    { matches: doc.places().json({ offset: true }) as CompromiseOffsetMatch[], label: 'Geopolitical Location', tag: 'GPE' },
  ];
  for (const group of namedGroups) {
    for (const m of group.matches) {
      const span = getTrimmedSpan(m, text);
      if (!span) continue;
      pushIfFree({
        text: span.exactText,
        category: 'named_entity_general',
        categoryLabel: group.label,
        startOffset: span.start,
        endOffset: span.end,
        detectionMethod: 'compromise_ner',
        entityTag: group.tag,
        normalizedValue: span.exactText,
      });
    }
  }

  // 6. Compromise NER: Remaining Numeric Values (sets, reps, calorie counts)
  const valueMatches = doc.numbers().json({ offset: true }) as CompromiseOffsetMatch[];
  for (const m of valueMatches) {
    const span = getTrimmedSpan(m, text);
    if (!span) continue;
    const numeric = m.number?.num ?? parseFloat(span.exactText);
    if (!Number.isNaN(numeric)) {
      pushIfFree({
        text: span.exactText,
        category: 'cardinal_value',
        categoryLabel: 'Numeric Cardinal',
        startOffset: span.start,
        endOffset: span.end,
        detectionMethod: 'compromise_ner',
        entityTag: 'CARDINAL',
        normalizedValue: numeric,
      });
    }
  }

  // 7. Fitness Domain Phrases via Compromise .match() (longest-first so compound terms stay intact)
  const domainGroups: Array<{ items: string[]; category: EntityCategory; label: string; tag: string }> = [
    { items: INJURY_LIMITATIONS, category: 'injury_limitation', label: 'Injury / Safety Limitation', tag: 'INJURY' },
    { items: EXERCISE_NAMES, category: 'exercise_name', label: 'Exercise Movement', tag: 'EXERCISE' },
    { items: EQUIPMENT_ITEMS, category: 'equipment', label: 'Gym Equipment', tag: 'EQUIPMENT' },
    { items: MUSCLE_GROUPS, category: 'muscle_body_part', label: 'Muscle / Joint Area', tag: 'ANATOMY' },
    { items: FOOD_NUTRITION_ITEMS, category: 'dietary_nutrition', label: 'Dietary & Nutrition', tag: 'NUTRITION' },
  ];

  for (const group of domainGroups) {
    const sortedTerms = [...group.items].sort((a, b) => b.length - a.length);
    for (const phrase of sortedTerms) {
      const escapedPhrase = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(`\\b${escapedPhrase}\\b`, 'gi');
      let match: RegExpExecArray | null;
      while ((match = regex.exec(text)) !== null) {
        pushIfFree({
          text: match[0],
          category: group.category,
          categoryLabel: group.label,
          startOffset: match.index,
          endOffset: match.index + match[0].length,
          detectionMethod: 'fitness_domain_rule',
          entityTag: group.tag,
          normalizedValue: match[0],
        });
      }
    }
  }

  // 8. Typo-Tolerant Fuzzy Gazetteer Recovery (Levenshtein edit distance = 1)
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
 * Extracts named entities across multiple input strings synchronously via Compromise.js NER.
 */
export function extractNamedEntitiesBatch(texts: string[]): ExtractedEntity[][] {
  return texts.map((t) => extractNamedEntities(t));
}
