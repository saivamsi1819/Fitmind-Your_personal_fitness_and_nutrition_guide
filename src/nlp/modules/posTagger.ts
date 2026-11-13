import nlp from 'compromise';
import { PosResult, PosTagItem } from '../types';

interface CompromiseTerm {
  text: string;
  tags: string[];
}

interface CompromiseSentence {
  terms: CompromiseTerm[];
}

/**
 * Maps compromise POS tags to standard grammatical categories,
 * human-readable descriptions, and role in fitness NLP requests.
 */
function mapCompromiseTag(tags: string[]): {
  primaryTag: string;
  category: PosTagItem['category'];
  description: string;
  role: string;
} {
  const tagSet = new Set(tags);

  if (tagSet.has('Verb')) {
    if (tagSet.has('Modal')) {
      return {
        primaryTag: 'MD (Modal Verb)',
        category: 'Verb',
        description: 'Modal auxiliary verb expressing possibility or necessity',
        role: 'Identifies user intent certainty or condition (e.g., "can", "should")',
      };
    }
    if (tagSet.has('Infinitive') || tagSet.has('Imperative')) {
      return {
        primaryTag: 'VB (Base Verb / Imperative)',
        category: 'Verb',
        description: 'Base form verb expressing an action command or desire',
        role: 'Primary fitness action or command (e.g., "build", "squat", "lose")',
      };
    }
    return {
      primaryTag: 'V (Verb)',
      category: 'Verb',
      description: 'Action, state, or occurrence',
      role: 'Action in workout instruction or goal',
    };
  }

  if (tagSet.has('NumericValue') || tagSet.has('Value') || tagSet.has('Cardinal')) {
    return {
      primaryTag: 'CD (Cardinal Number)',
      category: 'Value',
      description: 'Numerical quantity or measurement value',
      role: 'Quantifies sets, reps, weight values, or days (e.g., "4", "20", "3")',
    };
  }

  if (tagSet.has('Unit')) {
    return {
      primaryTag: 'NN (Unit of Measure)',
      category: 'Noun',
      description: 'Standard measurement unit',
      role: 'Identifies measurement scale (e.g., "kg", "lbs", "mins")',
    };
  }

  if (tagSet.has('Noun')) {
    if (tagSet.has('Plural')) {
      return {
        primaryTag: 'NNS (Noun Plural)',
        category: 'Noun',
        description: 'Plural object, equipment, or muscle group',
        role: 'Physical equipment or multi-joint targets (e.g., "dumbbells", "squats")',
      };
    }
    if (tagSet.has('ProperNoun')) {
      return {
        primaryTag: 'NNP (Proper Noun)',
        category: 'Noun',
        description: 'Named entity, brand, or formal terminology',
        role: 'Specific exercise names, institutions, or programs (e.g., "FitMind", "ACSM")',
      };
    }
    return {
      primaryTag: 'NN (Noun Singular)',
      category: 'Noun',
      description: 'Singular object, concept, or body part',
      role: 'Primary fitness entity, equipment, or muscle (e.g., "hypertrophy", "bench")',
    };
  }

  if (tagSet.has('Adjective')) {
    return {
      primaryTag: 'JJ (Adjective)',
      category: 'Adjective',
      description: 'Descriptive property or intensity modifier',
      role: 'Qualifies intensity, load, or preference (e.g., "heavy", "lean", "sharp")',
    };
  }

  if (tagSet.has('Adverb')) {
    return {
      primaryTag: 'RB (Adverb)',
      category: 'Adverb',
      description: 'Modifier of verbs, adjectives, or frequency',
      role: 'Specifies frequency, negation, or degree (e.g., "safely", "not", "consistently")',
    };
  }

  if (tagSet.has('Preposition') || tagSet.has('Connector')) {
    return {
      primaryTag: 'IN (Preposition / Connector)',
      category: 'Preposition',
      description: 'Preposition indicating relationship or instrument',
      role: 'Connects exercise to equipment or constraints (e.g., "with", "without", "for")',
    };
  }

  if (tagSet.has('Determiner')) {
    return {
      primaryTag: 'DT (Determiner)',
      category: 'Determiner',
      description: 'Reference determiner (articles, quantifiers)',
      role: 'Syntactic boundary or quantification (e.g., "a", "the", "every")',
    };
  }

  if (tagSet.has('Conjunction')) {
    return {
      primaryTag: 'CC (Coordinating Conjunction)',
      category: 'Conjunction',
      description: 'Connective coordinating two clauses or items',
      role: 'Combines multi-part requests (e.g., "and", "or", "but")',
    };
  }

  // Fallback
  return {
    primaryTag: tags[0] || 'UNK',
    category: 'Other',
    description: tags.join(', ') || 'Unclassified term',
    role: 'Syntactic constituent',
  };
}

/**
 * Performs Part-of-Speech tagging using compromise NLP.
 * Extracts tokens, mapped Penn-Treebank tags, descriptions,
 * and identifies core Actions (verbs), Objects (nouns), and Modifiers.
 */
const IMPERATIVE_FITNESS_VERBS = new Set([
  'sprint', 'run', 'jog', 'walk', 'lift', 'squat', 'deadlift', 'press', 'row',
  'pull', 'push', 'stretch', 'warm', 'cool', 'build', 'design', 'program',
  'plan', 'track', 'cut', 'bulk', 'rest', 'recover', 'breathe', 'brace',
]);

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

  const doc = nlp(clean);
  const jsonSentences: CompromiseSentence[] = doc.json();

  const tags: PosTagItem[] = [];
  const actionsIdentified: string[] = [];
  const objectsIdentified: string[] = [];
  const modifiersIdentified: string[] = [];

  for (const sentence of jsonSentences) {
    if (!sentence.terms) continue;
    for (let idx = 0; idx < sentence.terms.length; idx++) {
      const term = sentence.terms[idx];
      const normalizedWord = term.text.toLowerCase().replace(/[^a-z]/g, '');
      const nextTerm = sentence.terms[idx + 1];
      const nextTags = new Set(nextTerm?.tags || []);

      // Disambiguate imperative fitness verbs at sentence start when followed by modifier/object/preposition
      const effectiveTags =
        idx === 0 &&
        IMPERATIVE_FITNESS_VERBS.has(normalizedWord) &&
        !term.tags.includes('Verb') &&
        (nextTags.has('Adverb') || nextTags.has('Preposition') || nextTags.has('Determiner') || nextTags.has('Noun') || !nextTerm)
          ? ['Verb', 'Imperative', ...term.tags.filter((t) => t !== 'Noun')]
          : term.tags;

      const { primaryTag, category, description, role } = mapCompromiseTag(effectiveTags);

      tags.push({
        token: term.text,
        tag: primaryTag,
        category,
        description,
        grammaticalRole: role,
      });

      if (category === 'Verb' && !actionsIdentified.includes(term.text.toLowerCase())) {
        actionsIdentified.push(term.text.toLowerCase());
      } else if (category === 'Noun' && !objectsIdentified.includes(term.text.toLowerCase())) {
        objectsIdentified.push(term.text.toLowerCase());
      } else if ((category === 'Adjective' || category === 'Adverb') && !modifiersIdentified.includes(term.text.toLowerCase())) {
        modifiersIdentified.push(term.text.toLowerCase());
      }
    }
  }

  return {
    tags,
    actionsIdentified,
    objectsIdentified,
    modifiersIdentified,
  };
}
