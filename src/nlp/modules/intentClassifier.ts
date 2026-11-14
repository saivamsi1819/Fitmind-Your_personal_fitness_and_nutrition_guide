import { IntentCategory, IntentPrediction } from '../types';
import { TRAINING_SAMPLES } from '../data/trainingData';

export const INTENT_LABELS: Record<IntentCategory, string> = {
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

export const ROUTING_EXPLANATIONS: Record<IntentCategory, { action: string; explanation: string }> = {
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
  'i', 'me', 'my', 'myself', 'we', 'our', 'you', 'your', 'it', 'its', 'this',
  'that', 'these', 'those', 'and', 'or', 'if', 'have', 'has', 'had', 'what',
  'which', 'who', 'today', 'want', 'need', 'get', 'sure', 'doing',
]);

const NEGATION_CUES = new Set([
  'not', 'no', 'never', 'without', 'cannot', 'cant', 'dont', 'doesnt', 'wont', 'avoid',
]);

const CLAUSE_BREAKS = new Set([',', '.', ';', '!', '?', 'but', 'instead', 'however', 'while']);

interface ExtractedFeatures {
  features: string[];
  unigramTokens: string[];
}

function tokenizeForClassifier(text: string): string[] {
  return extractClassifierFeatures(text).features;
}

/**
 * Extracts unigrams, negation-scoped tokens (neg_<token>), and adjacent bigrams (bi_<w1>_<w2>).
 * Clause-bounded negation scoping ensures phrases like "not want to lose weight, I want muscle"
 * suppress "lose"/"weight" votes while keeping the subsequent positive clause intact.
 */
function extractClassifierFeatures(text: string): ExtractedFeatures {
  const rawChunks = text
    .toLowerCase()
    .replace(/([,.;!?])/g, ' $1 ')
    .replace(/[^a-z0-9_,\.;!?\-\s]/g, ' ')
    .split(/\s+/)
    .filter(Boolean);

  const features: string[] = [];
  const unigramTokens: string[] = [];
  let negWindowRemaining = 0;

  for (const chunk of rawChunks) {
    if (CLAUSE_BREAKS.has(chunk)) {
      negWindowRemaining = 0;
      continue;
    }

    if (NEGATION_CUES.has(chunk)) {
      negWindowRemaining = 4;
      features.push(chunk);
      unigramTokens.push(chunk);
      continue;
    }

    if (chunk.length <= 1 || STOP_WORDS.has(chunk)) {
      if (negWindowRemaining > 0) negWindowRemaining--;
      continue;
    }

    if (negWindowRemaining > 0) {
      const negTok = `neg_${chunk}`;
      features.push(negTok);
      unigramTokens.push(negTok);
      negWindowRemaining--;
    } else {
      features.push(chunk);
      unigramTokens.push(chunk);
    }
  }

  // Add adjacent bigrams over scoped tokens to capture compound concepts (e.g., knee_position, bench_press)
  for (let i = 0; i < unigramTokens.length - 1; i++) {
    features.push(`bi_${unigramTokens[i]}_${unigramTokens[i + 1]}`);
  }

  return { features, unigramTokens };
}

/**
 * Bounded Levenshtein edit distance (early-exits if exceeding maxDist) for typo recovery
 * without substring false positives (e.g. "deadlft" -> "deadlift", but "painting" !-> "pain").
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

    // 1. Build vocabulary and document frequencies across unigrams, negation tokens, and bigrams
    const docFrequencies: Map<string, number> = new Map();
    const classDocCounts: Map<IntentCategory, number> = new Map();

    for (const sample of samples) {
      classDocCounts.set(sample.intent, (classDocCounts.get(sample.intent) || 0) + 1);
      const uniqueFeatures = Array.from(new Set(tokenizeForClassifier(sample.text)));
      for (const f of uniqueFeatures) {
        docFrequencies.set(f, (docFrequencies.get(f) || 0) + 1);
      }
    }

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
      const features = tokenizeForClassifier(sample.text);
      const classWeights = this.classWordWeights.get(sample.intent)!;
      let totalAdded = 0;

      for (const feat of features) {
        const idx = this.vocabIndex.get(feat);
        if (idx !== undefined) {
          const baseWeight = feat.startsWith('bi_') ? 0.5 : 1.0;
          const weight = baseWeight * this.idfWeights[idx];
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
   * Resolves OOV unigrams >= 6 characters against known unigram vocabulary using edit distance <= 2
   * (or <= 1 for 5-char words) so realistic user typos ("deadlft", "tecnique") still match cleanly.
   */
  private resolveTypoOrExact(token: string): string {
    if (this.vocabIndex.has(token) || token.startsWith('bi_') || token.startsWith('neg_') || token.length < 6) {
      return token;
    }
    const maxDist = 1;
    let bestWord = token;
    for (const candidate of this.vocabulary) {
      if (candidate.startsWith('bi_') || candidate.startsWith('neg_') || candidate.length < 6) continue;
      if (boundedLevenshtein(token, candidate, maxDist) <= 1) {
        bestWord = candidate;
        break;
      }
    }
    return bestWord;
  }

  /**
   * Computes smoothed log-likelihood log P(feature | intent) for a single feature.
   */
  private getFeatureLogLikelihood(feature: string, intent: IntentCategory, alpha: number): number {
    const vocabSize = this.vocabulary.length;
    const wordWeights = this.classWordWeights.get(intent)!;
    const totalWeight = this.classTotalWeights.get(intent) || 0;
    const denom = totalWeight + alpha * vocabSize;
    const idx = this.vocabIndex.get(feature);
    const weight = idx !== undefined ? wordWeights[idx] : 0;
    return Math.log((weight + alpha) / denom);
  }

  /**
   * Predicts intent probabilities using Multinomial Naive Bayes with Lidstone smoothing,
   * OOV domain coverage checking, typo recovery, and per-feature log-likelihood attribution.
   */
  public predict(inputText: string): IntentPrediction {
    if (!this.isTrained) this.train();

    const rawExtracted = extractClassifierFeatures(inputText);
    const unigramTokens = rawExtracted.unigramTokens.map((t) => this.resolveTypoOrExact(t));
    const features = rawExtracted.features.map((f) =>
      f.startsWith('bi_') ? f : this.resolveTypoOrExact(f)
    );
    const alpha = 0.5;

    // Calculate in-domain vocabulary coverage across unigram tokens
    const knownUnigrams = unigramTokens.filter((t) => this.vocabIndex.has(t)).length;
    const knownVocabCoverage =
      unigramTokens.length > 0 ? Math.round((knownUnigrams / unigramTokens.length) * 1000) / 1000 : 0;

    // Out-of-Vocabulary Gate: when >=3 content words exist and <=25% appear in fitness training vocabulary
    const oovRejectionTriggered =
      unigramTokens.length >= 3 && knownVocabCoverage <= 0.25;

    const logPosteriors: { intent: IntentCategory; logProb: number }[] = [];

    // Calculate unnormalized log posterior for each class
    for (const [intent, priorLog] of this.classPriors.entries()) {
      let logProb = priorLog;

      for (const feat of features) {
        logProb += this.getFeatureLogLikelihood(feat, intent, alpha);
      }

      if (oovRejectionTriggered && intent === 'other_or_unknown') {
        // Explicit OOV prior shift: prevents Laplace denominator bias from defaulting OOV queries to 'greeting'
        logProb += 3.5;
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
    const second = probabilities[1] || { intent: 'other_or_unknown' as IntentCategory, probability: 0 };
    const marginToNext = Math.round((top.probability - second.probability) * 1000) / 1000;

    // Compute per-feature log-likelihood delta: log P(f | top) - log P(f | runnerUp)
    const seenFeat = new Set<string>();
    const topTokenContributions = features
      .filter((f) => {
        if (f.startsWith('ch_') || seenFeat.has(f)) return false;
        seenFeat.add(f);
        return this.vocabIndex.has(f);
      })
      .map((feat) => {
        const llTop = this.getFeatureLogLikelihood(feat, top.intent, alpha);
        const llSecond = this.getFeatureLogLikelihood(feat, second.intent, alpha);
        const kind: 'unigram' | 'bigram' | 'negated' = feat.startsWith('bi_')
          ? 'bigram'
          : feat.startsWith('neg_')
          ? 'negated'
          : 'unigram';
        return {
          feature: feat,
          kind,
          logLikelihoodDelta: Math.round((llTop - llSecond) * 1000) / 1000,
        };
      })
      .sort((a, b) => Math.abs(b.logLikelihoodDelta) - Math.abs(a.logLikelihoodDelta))
      .slice(0, 6);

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
      topTokenContributions,
      knownVocabCoverage,
      oovRejectionTriggered,
    };
  }
}

// Singleton fallback classifier instance
export const intentClassifier = new MultinomialNaiveBayesClassifier();

/**
 * Classifies a query asynchronously using the local server-side ONNX
 * Xenova/all-MiniLM-L6-v2 sentence embedding + Softmax Linear Head classifier (/api/nlp/intent).
 * Zero external API calls. Falls back to in-memory NB only if the local backend is unreachable.
 */
export async function classifyIntentAsync(text: string): Promise<IntentPrediction> {
  if (!text || !text.trim()) {
    return intentClassifier.predict(text || '');
  }

  try {
    const res = await fetch('/api/nlp/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text }),
    });
    if (res.ok) {
      const data = (await res.json()) as { prediction?: IntentPrediction };
      if (data?.prediction) {
        return data.prediction;
      }
    }
  } catch {
    // Fallback below if running in an isolated environment without server
  }

  return intentClassifier.predict(text);
}

/**
 * Batch semantic intent classification using local /api/nlp/intent.
 */
export async function classifyIntentBatchAsync(texts: string[]): Promise<IntentPrediction[]> {
  if (!texts || texts.length === 0) return [];

  try {
    const res = await fetch('/api/nlp/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ texts }),
    });
    if (res.ok) {
      const data = (await res.json()) as { predictions?: IntentPrediction[] };
      if (Array.isArray(data?.predictions) && data.predictions.length === texts.length) {
        return data.predictions;
      }
    }
  } catch {
    // Fallback below
  }

  return texts.map((t) => intentClassifier.predict(t));
}

