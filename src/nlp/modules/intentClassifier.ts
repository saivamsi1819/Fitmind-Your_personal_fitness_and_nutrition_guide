import { IntentCategory, IntentPrediction } from '../types';
import { TRAINING_SAMPLES } from '../data/trainingData';

const INTENT_LABELS: Record<IntentCategory, string> = {
  weight_loss: 'Weight & Fat Loss',
  muscle_gain: 'Muscle Gain & Hypertrophy',
  workout_plan: 'Workout Routine & Split Planning',
  exercise_instruction: 'Exercise Form & Technique Instructions',
  nutrition_advice: 'Nutrition & Macronutrient Guidance',
  recovery_and_rest: 'Recovery, Sleep & Fatigue Management',
  equipment_and_weights: 'Equipment Selection & Load Guidance',
  progress_tracking: 'Progressive Overload & Periodization Tracking',
  document_question: 'Scientific Literature & Guidelines Inquiries',
  injury_or_safety: 'Injury Assessment & Movement Restrictions',
  greeting: 'Social Greeting & Salutation',
  other_or_unknown: 'Out of Domain / General Non-Fitness',
};

const ROUTING_EXPLANATIONS: Record<IntentCategory, { action: string; explanation: string }> = {
  weight_loss: {
    action: 'Route to Caloric Deficit & Sustainable Fat Loss Engine',
    explanation: 'Focuses on progressive caloric deficit, high protein satiety, and non-exercise physical activity (NEAT).',
  },
  muscle_gain: {
    action: 'Route to Hypertrophy Programming Engine',
    explanation: 'Calculates volume targets (10-20 sets/muscle/week), mechanical tension progression, and lean caloric surplus.',
  },
  workout_plan: {
    action: 'Route to Schedule & Split Generator',
    explanation: 'Designs balanced push/pull/legs or upper/lower weekly distributions fitting user time constraints.',
  },
  exercise_instruction: {
    action: 'Route to Biomechanical Form Coach',
    explanation: 'Provides setup cues, joint angle guidelines, safety checkpoints, and common error corrections.',
  },
  nutrition_advice: {
    action: 'Route to Evidence-Based Nutrition Fundamentals',
    explanation: 'Supplies protein distribution (1.6-2.2g/kg), meal timing, and safe hydration/supplement education.',
  },
  recovery_and_rest: {
    action: 'Route to Sleep & Systemic Fatigue Engine',
    explanation: 'Prescribes active recovery days, sleep hygiene protocols, and deload strategies for elevated DOMS.',
  },
  equipment_and_weights: {
    action: 'Route to Equipment Substitution & Weight Selection',
    explanation: 'Maps available equipment to equivalent biomechanical movement patterns without requiring unavailable gear.',
  },
  progress_tracking: {
    action: 'Route to Overload & Periodization Matrix',
    explanation: 'Tracks RPE benchmarks, volume load, and scheduled deload cycles to overcome plateaus.',
  },
  document_question: {
    action: 'Route to Exercise Physiology Citation Engine',
    explanation: 'Summarizes scientific consensus from ACSM, NSCA, and ISSN clinical research literature.',
  },
  injury_or_safety: {
    action: 'Trigger Immediate Safety Triage & Exercise Substitution',
    explanation: 'Screens for red-flag acute symptoms, enforces medical caveats, and substitutes aggravating movements.',
  },
  greeting: {
    action: 'Route to Warm Welcome & Orientation Flow',
    explanation: 'Welcomes user, introduces FitMind capabilities, and offers guided onboarding or starter suggestions.',
  },
  other_or_unknown: {
    action: 'Route to Friendly Domain Boundary Notice',
    explanation: 'Politely clarifies that FitMind specializes in fitness, health, and exercise, directing user back to wellness goals.',
  },
};

// Stopwords that carry no intent value (preserving negation words like 'not', 'no', 'avoid', 'pain')
const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'being', 'been',
  'in', 'on', 'at', 'to', 'for', 'with', 'by', 'about', 'as', 'into', 'like',
  'through', 'after', 'over', 'between', 'out', 'against', 'during', 'before',
  'of', 'off', 'from', 'up', 'down', 'then', 'once', 'here', 'there', 'when',
  'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
  'other', 'some', 'such', 'only', 'own', 'same', 'so', 'than', 'too', 'very',
  'can', 'will', 'just', 'should', 'now', 'could', 'would', 'does', 'did', 'do',
]);

function tokenizeForClassifier(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9_\-\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP_WORDS.has(w));
}

class MultinomialNaiveBayesClassifier {
  private vocabulary: string[] = [];
  private vocabIndex: Map<string, number> = new Map();
  private idfWeights: number[] = [];
  private classPriors: Map<IntentCategory, number> = new Map();
  private classWordWeights: Map<IntentCategory, Float64Array> = new Map();
  private classTotalWeights: Map<IntentCategory, number> = new Map();
  private isTrained = false;

  constructor() {
    this.train();
  }

  public train(): void {
    const samples = TRAINING_SAMPLES;
    const totalDocs = samples.length;

    // 1. Build vocabulary and document frequencies
    const docFrequencies: Map<string, number> = new Map();
    const classDocCounts: Map<IntentCategory, number> = new Map();

    for (const sample of samples) {
      classDocCounts.set(sample.intent, (classDocCounts.get(sample.intent) || 0) + 1);
      const tokens = Array.from(new Set(tokenizeForClassifier(sample.text)));
      for (const t of tokens) {
        docFrequencies.set(t, (docFrequencies.get(t) || 0) + 1);
      }
    }

    // Filter vocabulary: words appearing at least once
    this.vocabulary = Array.from(docFrequencies.keys()).sort();
    this.vocabIndex = new Map(this.vocabulary.map((w, idx) => [w, idx]));
    const vocabSize = this.vocabulary.length;

    // 2. Compute smooth IDF: ln((1 + N) / (1 + df)) + 1
    this.idfWeights = this.vocabulary.map((w) => {
      const df = docFrequencies.get(w) || 1;
      return Math.log((1 + totalDocs) / (1 + df)) + 1;
    });

    // 3. Compute class priors: log(N_c / N)
    for (const [intent, count] of classDocCounts.entries()) {
      this.classPriors.set(intent, Math.log(count / totalDocs));
      this.classWordWeights.set(intent, new Float64Array(vocabSize));
      this.classTotalWeights.set(intent, 0);
    }

    // 4. Compute weighted TF-IDF counts per class
    for (const sample of samples) {
      const tokens = tokenizeForClassifier(sample.text);
      const classWeights = this.classWordWeights.get(sample.intent)!;
      let totalAdded = 0;

      for (const token of tokens) {
        const idx = this.vocabIndex.get(token);
        if (idx !== undefined) {
          const weight = 1 * this.idfWeights[idx];
          classWeights[idx] += weight;
          totalAdded += weight;
        }
      }
      this.classTotalWeights.set(
        sample.intent,
        (this.classTotalWeights.get(sample.intent) || 0) + totalAdded
      );
    }

    this.isTrained = true;
  }

  /**
   * Predicts intent probabilities using Multinomial Naive Bayes with Laplace smoothing
   * and softmax normalization.
   */
  public predict(inputText: string): IntentPrediction {
    if (!this.isTrained) this.train();

    const tokens = tokenizeForClassifier(inputText);
    const alpha = 1.0; // Laplace smoothing
    const vocabSize = this.vocabulary.length;

    const logPosteriors: { intent: IntentCategory; logProb: number }[] = [];

    // Calculate unnormalized log posterior for each class
    for (const [intent, priorLog] of this.classPriors.entries()) {
      let logProb = priorLog;
      const wordWeights = this.classWordWeights.get(intent)!;
      const totalWeight = this.classTotalWeights.get(intent) || 0;
      const denom = totalWeight + alpha * vocabSize;

      for (const token of tokens) {
        const idx = this.vocabIndex.get(token);
        let weight = 0;
        if (idx !== undefined) {
          weight = wordWeights[idx];
        }
        // Laplace smoothed word likelihood
        const wordLikelihood = (weight + alpha) / denom;
        logProb += Math.log(wordLikelihood);
      }

      logPosteriors.push({ intent, logProb });
    }

    // Numerical stability: Softmax using max log-prob subtraction
    const maxLog = Math.max(...logPosteriors.map((p) => p.logProb));
    const expValues = logPosteriors.map((p) => ({
      intent: p.intent,
      exp: Math.exp(p.logProb - maxLog),
    }));
    const sumExp = expValues.reduce((acc, curr) => acc + curr.exp, 0);

    const probabilities = expValues
      .map((item) => ({
        intent: item.intent,
        label: INTENT_LABELS[item.intent],
        probability: Math.round((item.exp / sumExp) * 1000) / 1000,
      }))
      .sort((a, b) => b.probability - a.probability);

    const top = probabilities[0];
    const second = probabilities[1] || { probability: 0 };
    const marginToNext = Math.round((top.probability - second.probability) * 1000) / 1000;

    // Uncertainty detection:
    // Low confidence if top prob < 0.28 or margin between top 2 is < 0.06
    const isLowConfidence = top.probability < 0.28 || marginToNext < 0.06;

    const routing = ROUTING_EXPLANATIONS[top.intent];

    return {
      intent: top.intent,
      intentLabel: top.label,
      confidence: top.probability,
      probabilities,
      isLowConfidence,
      marginToNext,
      routingAction: routing.action,
      routingExplanation: routing.explanation,
    };
  }
}

// Singleton classifier instance
export const intentClassifier = new MultinomialNaiveBayesClassifier();
