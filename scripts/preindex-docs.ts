import fs from 'fs';
import path from 'path';
import * as pdfjs from 'pdfjs-dist/legacy/build/pdf.mjs';
import { pipeline, env } from '@huggingface/transformers';
import { chunkDocument, cleanPassageText } from '../src/retrieval/chunker';
import { tokenizeForTfIdf } from '../src/retrieval/tfidf';
import { DENSE_MODEL_ID, l2Normalize } from '../src/retrieval/denseEmbeddings';
import { DocumentItem, PassageItem } from '../src/retrieval/types';

interface BuiltInDocSpec {
  id: string;
  title: string;
  filename: string;
  assetPath: string;
  publicUrl: string;
}

const BUILT_IN_SPECS: BuiltInDocSpec[] = [
  {
    id: 'builtin-who-fao-healthy-diets',
    title: 'WHO & FAO: What Are Healthy Diets?',
    filename: 'nlp_doc_one_fcc13d9c.pdf',
    assetPath: 'public/assets/aistudio/nlp_doc_one_fcc13d9c.pdf',
    publicUrl: '/assets/aistudio/nlp_doc_one_fcc13d9c.pdf',
  },
  {
    id: 'builtin-phe-eatwell-research',
    title: 'PHE: From Plate to Guide — Eatwell Model Research',
    filename: 'nlp_doc_two_e171bbad.pdf',
    assetPath: 'public/assets/aistudio/nlp_doc_two_e171bbad.pdf',
    publicUrl: '/assets/aistudio/nlp_doc_two_e171bbad.pdf',
  },
  {
    id: 'builtin-cdc-workplace-breaks',
    title: 'CDC: Physical Activity Breaks for the Workplace',
    filename: 'nlp_doc_three_abc35f8a.pdf',
    assetPath: 'public/assets/aistudio/nlp_doc_three_abc35f8a.pdf',
    publicUrl: '/assets/aistudio/nlp_doc_three_abc35f8a.pdf',
  },
  {
    id: 'builtin-phe-everybody-active-approach',
    title: 'PHE: Everybody Active, Every Day — Evidence-Based Approach',
    filename: 'nlp_doc_four_fc8b1d31.pdf',
    assetPath: 'public/assets/aistudio/nlp_doc_four_fc8b1d31.pdf',
    publicUrl: '/assets/aistudio/nlp_doc_four_fc8b1d31.pdf',
  },
  {
    id: 'builtin-phe-everybody-active-evidence',
    title: 'PHE: Everybody Active, Every Day — What Works (Evidence)',
    filename: 'nlp_doc_five_95543aac.pdf',
    assetPath: 'public/assets/aistudio/nlp_doc_five_95543aac.pdf',
    publicUrl: '/assets/aistudio/nlp_doc_five_95543aac.pdf',
  },
];

function float32ToBase64(vec: Float32Array): string {
  const bytes = new Uint8Array(vec.buffer, vec.byteOffset, vec.byteLength);
  return Buffer.from(bytes).toString('base64');
}

async function extractPdfPages(filePath: string) {
  const absPath = path.resolve(process.cwd(), filePath);
  const buffer = fs.readFileSync(absPath);
  const data = new Uint8Array(buffer);
  const pdfDoc = await pdfjs.getDocument({ data, verbosity: 0 }).promise;

  const pages: Array<{ pageNumber: number; text: string }> = [];
  for (let pageNum = 1; pageNum <= pdfDoc.numPages; pageNum++) {
    const page = await pdfDoc.getPage(pageNum);
    const textContent = await page.getTextContent();
    const pageText = textContent.items
      .map((item: any) => ('str' in item ? item.str : ''))
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();

    if (pageText) {
      pages.push({ pageNumber: pageNum, text: pageText });
    }
  }

  return {
    sizeBytes: buffer.byteLength,
    pageCount: pdfDoc.numPages,
    pages,
  };
}

function round6(num: number): number {
  return Math.round(num * 1_000_000) / 1_000_000;
}

function buildCompactTfIdfSnapshot(passages: PassageItem[]) {
  const vocabulary = new Set<string>();
  const docFrequencies = new Map<string, number>();
  const passageTokenCounts: Array<{ passageId: string; counts: Map<string, number> }> = [];

  for (const passage of passages) {
    const tokens = tokenizeForTfIdf(passage.text);
    const counts = new Map<string, number>();
    for (const t of tokens) {
      counts.set(t, (counts.get(t) || 0) + 1);
    }
    passageTokenCounts.push({ passageId: passage.id, counts });

    for (const term of counts.keys()) {
      vocabulary.add(term);
      docFrequencies.set(term, (docFrequencies.get(term) || 0) + 1);
    }
  }

  const N = passages.length;
  const idfWeights: Record<string, number> = {};
  const dfRecord: Record<string, number> = {};

  for (const term of vocabulary) {
    const df = docFrequencies.get(term) || 0;
    dfRecord[term] = df;
    idfWeights[term] = round6(Math.log((1 + N) / (1 + df)) + 1);
  }

  const passageVectors: Record<
    string,
    { norm: number; weights: Record<string, number> }
  > = {};

  for (const { passageId, counts } of passageTokenCounts) {
    const weights: Record<string, number> = {};
    let sumSquares = 0;

    for (const [term, freq] of counts.entries()) {
      const idf = idfWeights[term] || 1;
      const tf = 1 + Math.log(freq);
      const tfidf = tf * idf;
      weights[term] = round6(tfidf);
      sumSquares += tfidf * tfidf;
    }

    passageVectors[passageId] = {
      norm: round6(Math.sqrt(sumSquares)),
      weights,
    };
  }

  return {
    totalPassages: N,
    totalDocuments: new Set(passages.map((p) => p.docId)).size,
    docFrequencies: dfRecord,
    idfWeights,
    passageVectors,
    generatedAt: new Date().toISOString(),
  };
}

async function main() {
  console.log('1. Extracting & chunking the 5 PDF documents...');
  const documents: DocumentItem[] = [];
  const allPassages: PassageItem[] = [];

  for (const spec of BUILT_IN_SPECS) {
    const extracted = await extractPdfPages(spec.assetPath);
    const cleanedPages = extracted.pages.map((p) => ({
      pageNumber: p.pageNumber,
      text: cleanPassageText(p.text),
    }));

    const passages = chunkDocument(
      {
        title: spec.title,
        filename: spec.filename,
        fileType: 'pdf',
        sizeBytes: extracted.sizeBytes,
        pages: cleanedPages,
        pageCount: extracted.pageCount,
        rawText: '',
      },
      spec.id
    );

    const docItem: DocumentItem = {
      id: spec.id,
      title: spec.title,
      filename: spec.filename,
      fileType: 'pdf',
      sizeBytes: extracted.sizeBytes,
      pageCount: extracted.pageCount,
      passageCount: passages.length,
      uploadDate: new Date().toISOString(),
      isBuiltIn: true,
      publicUrl: spec.publicUrl,
      status: 'ready',
      passages,
    };

    documents.push(docItem);
    allPassages.push(...passages);
    console.log(
      `   - ${spec.title}: ${extracted.pageCount} pages -> ${passages.length} passages`
    );
  }

  console.log(`\nTotal built-in passages: ${allPassages.length}`);
  console.log('2. Pre-computing TF-IDF sparse index snapshot...');
  const tfidfSnapshot = buildCompactTfIdfSnapshot(allPassages);

  console.log(`3. Loading ${DENSE_MODEL_ID} locally to pre-compute 384-d embeddings...`);
  env.allowLocalModels = false;
  const extractor = await pipeline('feature-extraction', DENSE_MODEL_ID, {
    dtype: 'q8',
  });

  const denseEmbeddingsBase64: Record<string, string> = {};
  const startTime = Date.now();

  for (let i = 0; i < allPassages.length; i++) {
    const p = allPassages[i];
    const output = await extractor(p.text, {
      pooling: 'mean',
      normalize: true,
    });
    const raw =
      output.data instanceof Float32Array
        ? output.data
        : Float32Array.from(output.data as number[]);
    const normalized = l2Normalize(raw);
    denseEmbeddingsBase64[p.id] = float32ToBase64(normalized);

    if ((i + 1) % 50 === 0 || i === allPassages.length - 1) {
      console.log(`   - Embedded ${i + 1}/${allPassages.length} passages`);
    }
  }

  const elapsedSec = ((Date.now() - startTime) / 1000).toFixed(1);
  console.log(`   Done embedding in ${elapsedSec}s.`);

  const outPayload = {
    version: 1,
    generatedAt: new Date().toISOString(),
    modelId: DENSE_MODEL_ID,
    embeddingDimension: 384,
    documents,
    tfidfSnapshot,
    denseEmbeddingsBase64,
  };

  const outPath = path.resolve(process.cwd(), 'src/retrieval/preindexedData.json');
  fs.writeFileSync(outPath, JSON.stringify(outPayload));
  const stats = fs.statSync(outPath);
  console.log(
    `\n4. Wrote ${outPath} (${(stats.size / (1024 * 1024)).toFixed(2)} MB)`
  );
}

main().catch((err) => {
  console.error('Pre-indexing failed:', err);
  process.exit(1);
});
