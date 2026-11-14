import fs from 'fs';
import path from 'path';
import { TRAINING_SAMPLES } from '../src/nlp/data/trainingData';
import { embedBatch, EMBEDDING_DIM, EMBEDDING_MODEL_ID } from '../src/server/localEmbedder';
import { IntentCategory } from '../src/nlp/types';

/**
 * Trains a Multinomial Logistic Regression linear head (W, b) over L2-normalized 384-d MiniLM vectors
 * using cross-entropy gradient descent with L2 regularization.
 */
function trainLinearHead(
  vectors: number[][],
  labels: IntentCategory[],
  classes: IntentCategory[]
): { weights: Record<string, number[]>; bias: Record<string, number> } {
  const numClasses = classes.length;
  const W: number[][] = Array.from({ length: numClasses }, () => new Array(EMBEDDING_DIM).fill(0));
  const b: number[] = new Array(numClasses).fill(0);
  const classToIdx = new Map(classes.map((c, i) => [c, i]));

  const epochs = 180;
  const lr = 0.6;
  const l2Reg = 0.002;
  const n = vectors.length;

  for (let epoch = 0; epoch < epochs; epoch++) {
    const gradW: number[][] = Array.from({ length: numClasses }, () => new Array(EMBEDDING_DIM).fill(0));
    const gradB: number[] = new Array(numClasses).fill(0);

    for (let s = 0; s < n; s++) {
      const x = vectors[s];
      const targetIdx = classToIdx.get(labels[s])!;

      // Forward logits
      const logits = new Array(numClasses).fill(0);
      let maxLogit = -Infinity;
      for (let c = 0; c < numClasses; c++) {
        let sum = b[c];
        const wc = W[c];
        for (let d = 0; d < EMBEDDING_DIM; d++) {
          sum += wc[d] * x[d];
        }
        logits[c] = sum;
        if (sum > maxLogit) maxLogit = sum;
      }

      // Softmax
      let expSum = 0;
      const probs = new Array(numClasses).fill(0);
      for (let c = 0; c < numClasses; c++) {
        const e = Math.exp(logits[c] - maxLogit);
        probs[c] = e;
        expSum += e;
      }
      for (let c = 0; c < numClasses; c++) {
        probs[c] /= expSum;
      }

      // Cross-entropy gradients
      for (let c = 0; c < numClasses; c++) {
        const diff = probs[c] - (c === targetIdx ? 1 : 0);
        gradB[c] += diff;
        const gwc = gradW[c];
        for (let d = 0; d < EMBEDDING_DIM; d++) {
          gwc[d] += diff * x[d];
        }
      }
    }

    // SGD parameter update
    for (let c = 0; c < numClasses; c++) {
      b[c] -= lr * (gradB[c] / n);
      for (let d = 0; d < EMBEDDING_DIM; d++) {
        W[c][d] -= lr * (gradW[c][d] / n + l2Reg * W[c][d]);
      }
    }
  }

  const weights: Record<string, number[]> = {};
  const bias: Record<string, number> = {};
  const round5 = (v: number) => Math.round(v * 100000) / 100000;

  classes.forEach((cls, c) => {
    weights[cls] = W[c].map(round5);
    bias[cls] = round5(b[c]);
  });

  return { weights, bias };
}

async function main() {
  console.log(`Embedding ${TRAINING_SAMPLES.length} training prototypes with ${EMBEDDING_MODEL_ID}...`);
  const texts = TRAINING_SAMPLES.map((s) => s.text);
  const floatVecs = await embedBatch(texts, 32);
  const round5 = (v: number) => Math.round(v * 100000) / 100000;
  const vectors = floatVecs.map((v) => Array.from(v).map(round5));

  const classes = Array.from(new Set(TRAINING_SAMPLES.map((s) => s.intent))) as IntentCategory[];
  const centroids: Record<string, number[]> = {};

  for (const intent of classes) {
    const sum = new Array(EMBEDDING_DIM).fill(0);
    let count = 0;
    for (let i = 0; i < TRAINING_SAMPLES.length; i++) {
      if (TRAINING_SAMPLES[i].intent === intent) {
        count++;
        for (let d = 0; d < EMBEDDING_DIM; d++) {
          sum[d] += vectors[i][d];
        }
      }
    }
    const norm = Math.sqrt(sum.reduce((acc, x) => acc + x * x, 0)) || 1;
    centroids[intent] = sum.map((x) => round5(x / norm));
  }

  console.log('Training regularized Softmax Linear Head on 384-d embeddings...');
  const { weights, bias } = trainLinearHead(
    vectors,
    TRAINING_SAMPLES.map((s) => s.intent),
    classes
  );

  const payload = {
    version: 1,
    modelId: EMBEDDING_MODEL_ID,
    dimension: EMBEDDING_DIM,
    classes,
    centroids,
    linearHead: { weights, bias },
    prototypes: TRAINING_SAMPLES.map((s, i) => ({
      text: s.text,
      intent: s.intent,
      embedding: vectors[i],
    })),
  };

  const outPath = path.resolve(process.cwd(), 'src/nlp/data/intentEmbeddings.json');
  fs.writeFileSync(outPath, JSON.stringify(payload));
  const kb = (fs.statSync(outPath).size / 1024).toFixed(1);
  console.log(`Saved ${outPath} (${kb} KB)`);
}

main().catch((err) => {
  console.error('Failed to build intent embeddings:', err);
  process.exit(1);
});
