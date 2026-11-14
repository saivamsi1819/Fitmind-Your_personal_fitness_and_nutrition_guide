import nlp from 'compromise';

let initialized = false;

/**
 * Registers domain-specific fitness acronyms, imperative verbs, and ambiguous nouns
 * once inside Compromise.js so POS tagging and NER analyze fitness phrasing accurately.
 */
export function ensureCompromiseConfigured(): typeof nlp {
  if (!initialized) {
    nlp.extend({
      words: {
        // Exercise & training verbs often ambiguous with nouns when capitalized at start of prompt
        sprint: 'Verb',
        deadlift: 'Verb',
        squat: 'Verb',
        lunge: 'Verb',
        hydrate: 'Verb',
        deload: 'Verb',
        // Sports science / clinical organizations
        WHO: 'Organization',
        ACSM: 'Organization',
        CDC: 'Organization',
        FAO: 'Organization',
        NSCA: 'Organization',
        ISSN: 'Organization',
        AHA: 'Organization',
        PHE: 'Organization',
        FitMind: 'Organization',
        // Common fitness domain nouns & modifiers
        hypertrophy: 'Noun',
        dumbbells: 'Plural',
        dumbbell: 'Noun',
        barbells: 'Plural',
        barbell: 'Noun',
        kettlebells: 'Plural',
        kettlebell: 'Noun',
        pulldowns: 'Plural',
        pulldown: 'Noun',
        lumbar: 'Adjective',
        romanian: 'Adjective',
      },
    });
    initialized = true;
  }
  return nlp;
}
