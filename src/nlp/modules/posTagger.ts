import { PosResult, PosTagItem } from '../types';
import { ensureCompromiseConfigured } from './compromiseSetup';

interface CompromiseTerm {
  text?: string;
  tags?: string[];
  normal?: string;
}

interface CompromiseDocSentence {
  terms?: CompromiseTerm[];
}

/**
 * Maps Compromise.js internal grammatical tags into standard Penn Treebank tags
 * and fitness-domain syntactic roles without relying on hardcoded English word lists.
 */
function mapCompromiseTagsToPennTreebank(
  termText: string,
  compTags: string[],
  idx: number
): {
  primaryTag: string;
  category: PosTagItem['category'];
  description: string;
  role: string;
} {
  const tagSet = new Set(compTags);

  // Numerical & Cardinal Values (CD)
  if (tagSet.has('Value') || tagSet.has('Cardinal') || tagSet.has('Ordinal')) {
    return {
      primaryTag: tagSet.has('Ordinal') ? 'JJ (Ordinal)' : 'CD (Cardinal Number)',
      category: 'Value',
      description: 'Numerical quantity, count, or measurement value identified by Compromise.js',
      role: 'Quantifies sets, reps, weight values, or days (e.g., "4", "20", "3")',
    };
  }

  // Units of Measure (NN - Unit)
  if (tagSet.has('Unit')) {
    return {
      primaryTag: 'NN (Unit of Measure)',
      category: 'Noun',
      description: 'Standard measurement unit tagged by Compromise.js',
      role: 'Identifies measurement scale (e.g., "kg", "lbs", "mins")',
    };
  }

  // Modal Verbs (MD)
  if (tagSet.has('Modal')) {
    return {
      primaryTag: 'MD (Modal Verb)',
      category: 'Verb',
      description: 'Modal auxiliary verb expressing possibility, negation, or necessity',
      role: 'Identifies user intent certainty or constraint (e.g., "can", "cannot", "should")',
    };
  }

  // Determiners (DT)
  if (tagSet.has('Determiner')) {
    return {
      primaryTag: 'DT (Determiner)',
      category: 'Determiner',
      description: 'Reference determiner (articles and quantifiers)',
      role: 'Syntactic boundary or quantification (e.g., "a", "the", "every")',
    };
  }

  // Coordinating Conjunctions (CC)
  if (tagSet.has('Conjunction')) {
    return {
      primaryTag: 'CC (Coordinating Conjunction)',
      category: 'Conjunction',
      description: 'Connective coordinating two clauses or items',
      role: 'Combines multi-part requests (e.g., "and", "or", "but")',
    };
  }

  // Prepositions & Connectors (IN)
  if (tagSet.has('Preposition')) {
    return {
      primaryTag: 'IN (Preposition / Connector)',
      category: 'Preposition',
      description: 'Preposition indicating relationship, instrument, or location',
      role: 'Connects exercise to equipment, place, or constraints (e.g., "with", "without", "for")',
    };
  }

  // Adverbs & Negation Adverbs (RB)
  if (tagSet.has('Adverb') || tagSet.has('Negative')) {
    return {
      primaryTag: 'RB (Adverb)',
      category: 'Adverb',
      description: 'Modifier of verbs, adjectives, negation, or manner',
      role: 'Specifies manner, frequency, negation, or degree (e.g., "quickly", "not", "safely")',
    };
  }

  // Verbs (VB, VBD, VBG, VBP, VBZ)
  if (tagSet.has('Verb') || tagSet.has('Infinitive') || tagSet.has('Auxiliary')) {
    let ptbCode = 'VB (Base Verb)';
    if (tagSet.has('PastTense')) ptbCode = 'VBD (Verb Past Tense)';
    else if (tagSet.has('Gerund')) ptbCode = 'VBG (Verb Gerund / Present Participle)';
    else if (tagSet.has('PresentTense') && !tagSet.has('Infinitive')) ptbCode = 'VBP (Verb Present)';
    else if (idx === 0 || tagSet.has('Imperative')) ptbCode = 'VB (Base Verb / Imperative)';

    return {
      primaryTag: ptbCode,
      category: 'Verb',
      description: 'Action, command, or state tagged by Compromise.js',
      role: idx === 0
        ? 'Primary fitness action or command (e.g., "build", "sprint", "program")'
        : 'Action in workout instruction or goal',
    };
  }

  // Adjectives (JJ)
  if (tagSet.has('Adjective') || tagSet.has('Comparable') || tagSet.has('Superlative')) {
    return {
      primaryTag: 'JJ (Adjective)',
      category: 'Adjective',
      description: 'Descriptive property or intensity modifier tagged by Compromise.js',
      role: 'Qualifies intensity, load, or preference (e.g., "heavy", "strong", "sharp")',
    };
  }

  // Pronouns (PRP)
  if (tagSet.has('Pronoun') || tagSet.has('QuestionWord')) {
    return {
      primaryTag: tagSet.has('QuestionWord') ? 'WP (Wh-Pronoun)' : 'PRP (Pronoun)',
      category: 'Other',
      description: 'Personal or interrogative pronoun',
      role: 'Identifies speaker or question focus',
    };
  }

  // Proper Nouns (NNP)
  if (tagSet.has('ProperNoun') || tagSet.has('Organization') || tagSet.has('Place') || tagSet.has('Person')) {
    return {
      primaryTag: 'NNP (Proper Noun)',
      category: 'Noun',
      description: 'Named entity, institution, or proper terminology tagged by Compromise.js',
      role: 'Specific organization, location, or formal name (e.g., "ACSM", "WHO", "London")',
    };
  }

  // Plural vs Singular Nouns (NNS / NN)
  if (tagSet.has('Plural')) {
    return {
      primaryTag: 'NNS (Noun Plural)',
      category: 'Noun',
      description: 'Plural object, equipment, or muscle group',
      role: 'Physical equipment or multi-joint targets (e.g., "dumbbells", "muscles", "squats")',
    };
  }

  return {
    primaryTag: termText.endsWith('s') && tagSet.has('Noun') && !tagSet.has('Singular')
      ? 'NNS (Noun Plural)'
      : 'NN (Noun Singular)',
    category: 'Noun',
    description: 'Singular object, concept, or body part tagged by Compromise.js',
    role: 'Primary fitness entity, equipment, or muscle (e.g., "hypertrophy", "bench", "chest")',
  };
}

/**
 * Performs Part-of-Speech tagging using Compromise.js statistical/lexicon grammar analysis,
 * converting native Compromise tags into Penn Treebank tags and summary role lists.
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

  const nlp = ensureCompromiseConfigured();
  const doc = nlp(clean);
  const sentences = doc.json({ terms: { tags: true, text: true, normal: true } }) as CompromiseDocSentence[];

  const tags: PosTagItem[] = [];
  const actionsIdentified: string[] = [];
  const objectsIdentified: string[] = [];
  const modifiersIdentified: string[] = [];

  let globalIdx = 0;
  for (const sentence of sentences) {
    for (const term of sentence.terms || []) {
      const token = (term.text || '').trim();
      if (!token) continue;

      const compTags = Array.isArray(term.tags) ? term.tags : [];
      const { primaryTag, category, description, role } = mapCompromiseTagsToPennTreebank(
        token,
        compTags,
        globalIdx++
      );

      tags.push({
        token,
        tag: primaryTag,
        category,
        description,
        grammaticalRole: role,
      });

      const lower = (term.normal || token).toLowerCase();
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
  }

  return {
    tags,
    actionsIdentified,
    objectsIdentified,
    modifiersIdentified,
  };
}
