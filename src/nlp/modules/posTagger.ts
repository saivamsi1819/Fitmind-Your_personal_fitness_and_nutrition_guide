import { PosResult, PosTagItem } from '../types';

const DETERMINERS = new Set([
  'a', 'an', 'the', 'this', 'that', 'these', 'those', 'my', 'your', 'our',
  'their', 'his', 'her', 'its', 'some', 'any', 'every', 'each', 'all', 'no',
]);

const CONJUNCTIONS = new Set(['and', 'or', 'but', 'nor', 'yet', 'so', 'while']);

const PREPOSITIONS = new Set([
  'with', 'without', 'for', 'to', 'from', 'in', 'on', 'at', 'by', 'of',
  'during', 'between', 'over', 'under', 'around', 'through', 'per', 'as',
  'into', 'about', 'after', 'before', 'outside', 'inside',
]);

const PRONOUNS = new Set(['i', 'me', 'you', 'we', 'us', 'they', 'them', 'it', 'he', 'she', 'what', 'which', 'where', 'how', 'when', 'why']);

const MODAL_VERBS = new Set(['can', 'cannot', 'could', 'should', 'would', 'will', 'may', 'might', 'must']);

const VERBS = new Set([
  'be', 'is', 'am', 'are', 'was', 'were', 'do', 'does', 'did', 'have', 'has', 'had',
  'build', 'create', 'design', 'make', 'program', 'plan', 'track', 'lose', 'gain',
  'burn', 'improve', 'increase', 'decrease', 'reduce', 'adapt', 'modify', 'replace',
  'sprint', 'run', 'jog', 'walk', 'lift', 'squat', 'deadlift', 'press', 'row', 'curl',
  'pull', 'push', 'stretch', 'warm', 'cool', 'cut', 'bulk', 'rest', 'recover',
  'eat', 'drink', 'consume', 'train', 'workout', 'work', 'avoid', 'include', 'exclude',
  'hurt', 'hurts', 'feel', 'felt', 'want', 'need', 'check', 'explain', 'help', 'start',
  'flare', 'brace', 'breathe', 'recommend', 'suggest',
]);

const ADVERBS = new Set([
  'not', 'never', 'always', 'often', 'sometimes', 'usually', 'safely', 'slowly',
  'quickly', 'rapidly', 'gradually', 'consistently', 'properly', 'heavily', 'lightly',
  'only', 'just', 'still', 'also', 'very', 'too', 'more', 'less', 'well', 'now',
]);

const ADJECTIVES = new Set([
  'heavy', 'light', 'strong', 'weak', 'sharp', 'dull', 'sore', 'tight', 'stiff',
  'lean', 'vegan', 'vegetarian', 'ketogenic', 'healthy', 'safe', 'joint', 'flat',
  'incline', 'adjustable', 'upper', 'lower', 'full', 'daily', 'weekly', 'moderate',
  'vigorous', 'intense', 'quick', 'beginner', 'intermediate', 'advanced', 'practical',
  'sore', 'exhausted', 'optimal', 'lumbar', 'bulgarian', 'romanian', 'high', 'low',
]);

const MEASUREMENT_UNITS = new Set([
  'kg', 'kgs', 'kilogram', 'kilograms', 'lb', 'lbs', 'pound', 'pounds',
  'g', 'grams', 'gram', 'min', 'mins', 'minute', 'minutes', 'hour', 'hours',
  'hr', 'hrs', 'day', 'days', 'week', 'weeks', 'set', 'sets', 'rep', 'reps',
  'kcal', 'calories', 'cal',
]);

const SINGULAR_NOUN_EXCEPTIONS = new Set(['press', 'fitness', 'stress', 'progress', 'mass', 'tennis', 'plantar', 'leg', 'bodyweight']);

/**
 * Assigns a Penn Treebank grammatical tag and fitness functional role to a single normalized token.
 */
function classifyToken(
  rawToken: string,
  idx: number,
  tokens: string[]
): {
  primaryTag: string;
  category: PosTagItem['category'];
  description: string;
  role: string;
} {
  const lower = rawToken.toLowerCase();
  const alphaOnly = lower.replace(/[^a-z0-9'-]/g, '');
  const prevLower = idx > 0 ? tokens[idx - 1].toLowerCase() : '';
  const nextLower = idx + 1 < tokens.length ? tokens[idx + 1].toLowerCase() : '';

  if (/^\d+(?:\.\d+)?$/.test(alphaOnly)) {
    return {
      primaryTag: 'CD (Cardinal Number)',
      category: 'Value',
      description: 'Numerical quantity or measurement value',
      role: 'Quantifies sets, reps, weight values, or days (e.g., "4", "20", "3")',
    };
  }

  if (MEASUREMENT_UNITS.has(alphaOnly)) {
    return {
      primaryTag: 'NN (Unit of Measure)',
      category: 'Noun',
      description: 'Standard measurement unit',
      role: 'Identifies measurement scale (e.g., "kg", "lbs", "mins")',
    };
  }

  if (MODAL_VERBS.has(alphaOnly)) {
    return {
      primaryTag: 'MD (Modal Verb)',
      category: 'Verb',
      description: 'Modal auxiliary verb expressing possibility or necessity',
      role: 'Identifies user intent certainty or constraint (e.g., "can", "cannot", "should")',
    };
  }

  if (DETERMINERS.has(alphaOnly)) {
    return {
      primaryTag: 'DT (Determiner)',
      category: 'Determiner',
      description: 'Reference determiner (articles, quantifiers)',
      role: 'Syntactic boundary or quantification (e.g., "a", "the", "every")',
    };
  }

  if (CONJUNCTIONS.has(alphaOnly)) {
    return {
      primaryTag: 'CC (Coordinating Conjunction)',
      category: 'Conjunction',
      description: 'Connective coordinating two clauses or items',
      role: 'Combines multi-part requests (e.g., "and", "or", "but")',
    };
  }

  if (PREPOSITIONS.has(alphaOnly)) {
    return {
      primaryTag: 'IN (Preposition / Connector)',
      category: 'Preposition',
      description: 'Preposition indicating relationship or instrument',
      role: 'Connects exercise to equipment or constraints (e.g., "with", "without", "for")',
    };
  }

  if (ADVERBS.has(alphaOnly) || (alphaOnly.endsWith('ly') && alphaOnly.length > 4 && !ADJECTIVES.has(alphaOnly))) {
    return {
      primaryTag: 'RB (Adverb)',
      category: 'Adverb',
      description: 'Modifier of verbs, adjectives, or frequency',
      role: 'Specifies frequency, negation, or degree (e.g., "safely", "not", "quickly")',
    };
  }

  // Disambiguate verbs from nouns using lexicon, sentence-initial imperative cue, and infinitive marker
  const isInfinitiveCue = prevLower === 'to' || MODAL_VERBS.has(prevLower);
  const isSentenceStartVerb = idx === 0 && VERBS.has(alphaOnly);
  if (
    VERBS.has(alphaOnly) ||
    isInfinitiveCue ||
    isSentenceStartVerb ||
    (alphaOnly.endsWith('ing') && !['training', 'running', 'cycling', 'sprinting', 'swelling'].includes(alphaOnly) && prevLower !== 'of')
  ) {
    return {
      primaryTag: idx === 0 ? 'VB (Base Verb / Imperative)' : 'V (Verb)',
      category: 'Verb',
      description: idx === 0 ? 'Base form verb expressing an action command or desire' : 'Action, state, or occurrence',
      role: idx === 0
        ? 'Primary fitness action or command (e.g., "build", "sprint", "program")'
        : 'Action in workout instruction or goal',
    };
  }

  if (
    ADJECTIVES.has(alphaOnly) ||
    ((alphaOnly.endsWith('ous') || alphaOnly.endsWith('ive') || alphaOnly.endsWith('able')) && alphaOnly.length > 5) ||
    (idx === 0 && !alphaOnly.endsWith('s') && nextLower && VERBS.has(nextLower) === false && ADJECTIVES.has(alphaOnly))
  ) {
    return {
      primaryTag: 'JJ (Adjective)',
      category: 'Adjective',
      description: 'Descriptive property or intensity modifier',
      role: 'Qualifies intensity, load, or preference (e.g., "heavy", "strong", "sharp")',
    };
  }

  if (PRONOUNS.has(alphaOnly)) {
    return {
      primaryTag: 'PRP (Pronoun)',
      category: 'Other',
      description: 'Personal or interrogative pronoun',
      role: 'Identifies speaker or question focus',
    };
  }

  // Proper nouns (mid-sentence capitalized acronyms/brands like ACSM, WHO, Romanian)
  if (idx > 0 && /^[A-Z]/.test(rawToken) && alphaOnly.length > 1) {
    return {
      primaryTag: 'NNP (Proper Noun)',
      category: 'Noun',
      description: 'Named entity, institution, or formal terminology',
      role: 'Specific program, organization, or proper modifier (e.g., "ACSM", "WHO")',
    };
  }

  // Plural vs singular nouns
  if (alphaOnly.endsWith('s') && alphaOnly.length > 3 && !SINGULAR_NOUN_EXCEPTIONS.has(alphaOnly)) {
    return {
      primaryTag: 'NNS (Noun Plural)',
      category: 'Noun',
      description: 'Plural object, equipment, or muscle group',
      role: 'Physical equipment or multi-joint targets (e.g., "dumbbells", "muscles", "squats")',
    };
  }

  return {
    primaryTag: 'NN (Noun Singular)',
    category: 'Noun',
    description: 'Singular object, concept, or body part',
    role: 'Primary fitness entity, equipment, or muscle (e.g., "hypertrophy", "bench", "chest")',
  };
}

/**
 * Performs deterministic Part-of-Speech tagging in pure TypeScript using lexical rules and syntactic context.
 * Extracts tokens, Penn-Treebank tags, descriptions, and core Actions, Objects, and Modifiers.
 */
export function tagPartsOfSpeech(inputText: string): PosResult {
  const clean = inputText.trim();
  if (!clean) {
    return {
      tags: [],
      actionsIdentified: [],
      objectsIdentified: [],
      modifiersIdentified: [],
    };
  }

  const rawTokens = clean
    .replace(/([.,!?;:()]+)/g, ' $1 ')
    .trim()
    .split(/\s+/)
    .filter((tok) => tok && !/^[.,!?;:()]+$/.test(tok));

  const tags: PosTagItem[] = [];
  const actionsIdentified: string[] = [];
  const objectsIdentified: string[] = [];
  const modifiersIdentified: string[] = [];

  for (let idx = 0; idx < rawTokens.length; idx++) {
    const token = rawTokens[idx];
    const { primaryTag, category, description, role } = classifyToken(token, idx, rawTokens);

    tags.push({
      token,
      tag: primaryTag,
      category,
      description,
      grammaticalRole: role,
    });

    const lower = token.toLowerCase();
    if (category === 'Verb' && !actionsIdentified.includes(lower)) {
      actionsIdentified.push(lower);
    } else if (category === 'Noun' && !objectsIdentified.includes(lower)) {
      objectsIdentified.push(lower);
    } else if (
      (category === 'Adjective' || category === 'Adverb') &&
      !modifiersIdentified.includes(lower)
    ) {
      modifiersIdentified.push(lower);
    }
  }

  return {
    tags,
    actionsIdentified,
    objectsIdentified,
    modifiersIdentified,
  };
}
