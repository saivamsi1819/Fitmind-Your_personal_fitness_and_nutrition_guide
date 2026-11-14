# FitMind Capstone Project — Comprehensive Presentation & Code Architecture Manual

This manual is engineered specifically for your **NLP Capstone Project Defense and Presentation**. It explains what every file in the repository does while diving deeply into the **TypeScript + Compromise.js NLP pipeline, Intent Classifier, NER, POS Tagger, Retrieval Engine, and Express backend** with verbatim code snippets you can explain directly to your professor.

---

## Part 1: Comprehensive File-by-File Architectural Reference

### 1. Root & Backend Files
* **`/server.ts`**: The Node.js and Express backend server running on port `3000`. It loads `.env` via `dotenv`, mounts Vite middleware in development mode, exposes `GET /api/health`, `GET /api/nlp/status`, and `POST /api/nlp/ner` (backed directly in TypeScript by Compromise.js `extractNamedEntitiesBatch`), enforces emergency medical red-flag scanning on `POST /api/chat`, and invokes `@google/genai` through a Flash model cascade while keeping `GEMINI_API_KEY` isolated on the server.
* **`/package.json`**: Declares runtime and dev dependencies (`compromise`, `@google/genai`, `@huggingface/transformers`, `pdfjs-dist`, `express`, `react`, `lucide-react`, `dotenv`, `tsx`, `typescript`, `vite`) and scripts (`dev`, `build`, `start`, `lint`, `preindex`).
* **`/tsconfig.json` & `/vite.config.ts`**: Configures strict TypeScript compilation and Vite bundling with Tailwind CSS v4.
* **`/.env.example` & `/.gitignore`**: Documents environment configuration (`GEMINI_API_KEY`, `PORT`) and excludes secrets and build artifacts (`node_modules/`, `dist/`, `.env`).
* **`/README.md`, `/Presentation.md` & `/Workflow.md`**: Architectural specifications, workflow walkthroughs, and academic defense guides.

### 2. Frontend Entry & Root Application (`/src/`)
* **`/src/main.tsx`**: Bootstraps React 19 (`createRoot`) inside `<StrictMode>` and loads `index.css`.
* **`/src/index.css`**: Configures Tailwind CSS v4 utilities, editorial serif/sans fonts, and warm clinical color variables.
* **`/src/App.tsx`**: Root React orchestrator managing active views (`chat`, `plan`, `visual-guide`, `nlp-lab`, `library`, `demo`, `test-suite`), `sessionStorage` persistence, synchronous execution of `analyzeText()` prior to chat completion, hybrid document retrieval, and Workout Plan JSON synchronization.

### 3. Frontend UI Components (`/src/components/`)
* **`/src/components/Header.tsx`**: Top navigation bar with tab controls, goal summary badge, and session reset button.
* **`/src/components/ChatArea.tsx`**: Conversational coach stream with inline RAG citations `[1]`, interactive equipment tags, retry support, and expandable NLP Diagnostic Drawers.
* **`/src/components/PlanManager.tsx`**: Renders the multi-day workout split, exercise mechanics, Daily Nutrition targets, 2-RIR progression, and version diffs when athlete constraints update.
* **`/src/components/VisualGuideView.tsx`**: Interactive biomechanical equipment and exercise visual guide with keyword search and modal zoom.
* **`/src/components/NlpLabView.tsx`**: Live interactive **NLP Inspection Lab** presenting Intent Classification confidence bars, Structured Slot Provenance tables, **Compromise.js NER entity spans**, **Compromise.js Penn Treebank POS tags**, Negation-Preserved Tokens, and dynamic Confusion Matrix / Linguistic Benchmark panels.
* **`/src/components/FitnessLibraryView.tsx`**: Uploads local `.pdf`, `.txt`, and `.md` documents and displays indexed scientific reference corpora.
* **`/src/components/OnboardingFlow.tsx` & `/src/components/ProfileModal.tsx`**: Captures and updates athlete profile preferences cleanly inside `sessionStorage`.
* **`/src/components/EquipmentText.tsx`, `/src/components/MarkdownRenderer.tsx`, `/src/components/ResetConfirmModal.tsx`**: Shared UI helpers for inline equipment highlights, markdown formatting, and confirmation dialogs.
* **`/src/components/DemonstrationMode.tsx` & `/src/components/Phase4TestSuite.tsx`**: Automates the 8 professor defense scenarios and the 10-case end-to-end NLP & security test suite.

### 4. Core NLP Pipeline & Modules (`/src/nlp/`)
* **`/src/nlp/types.ts`**: Defines TypeScript contracts for every NLP stage (`PreprocessedText`, `PosResult`, `ExtractedEntity` with `detectionMethod: 'compromise_ner' | 'fitness_domain_rule' | 'fuzzy_gazetteer_ner'`, `IntentPrediction`, `StructuredSlots`, `NlpAnalysisResult`).
* **`/src/nlp/modules/compromiseSetup.ts`**: Configures Compromise.js **once** (`ensureCompromiseConfigured()`) via `nlp.extend({ words: ... })` so fitness domain terms like `sprint`, `deadlift`, `squat`, `WHO`, `ACSM`, `NSCA`, and `dumbbells` disambiguate accurately alongside Compromise's built-in 14,000-word English dictionary.
* **`/src/nlp/pipeline.ts`**: Executes the full 5-stage synchronous pipeline (`analyzeText`) combining preprocessing, Compromise.js POS tagging, Compromise.js NER, TF-IDF Naive Bayes Intent Classification, and Slot Extraction in a few milliseconds offline with zero external API calls.
* **`/src/nlp/modules/preprocessing.ts`**: Expands English contractions (`can't` -> `cannot`), splits sentences using Unicode `Intl.Segmenter`, tokenizes input cleanly, and preserves prohibitive safety terms (`no`, `not`, `never`, `without`, `avoid`, `pain`).
* **`/src/nlp/modules/posTagger.ts`**: Uses **Compromise.js (`nlp(clean).json({ terms: true })`)** instead of hardcoded word arrays to analyze arbitrary English sentences and map native Compromise tags into Penn Treebank codes (`VB`, `VBD`, `VBG`, `MD`, `NN`, `NNS`, `NNP`, `CD`, `JJ`, `RB`, `IN`, `DT`, `CC`, `PRP`).
* **`/src/nlp/modules/ner.ts`**: Uses **Compromise.js** (`#Value (day|days)`, `#Value #Unit`, `#Value #Duration`, `#Date`, `.people()`, `.organizations()`, `.places()`, `.values()`) with exact punctuation-free character offsets (`getTrimmedSpan`), layered with longest-first fitness lexicons (`INJURY`, `EXERCISE`, `EQUIPMENT`, `ANATOMY`, `NUTRITION`) and bounded Levenshtein (`<= 1`) typo recovery.
* **`/src/nlp/modules/slotExtractor.ts`**: Consolidates Compromise NER entities, fitness domain rules, intent classification, and optional user profiles into structured workout slots with provenance tracking (`ner_standard`, `ner_fitness_rule`, `classifier`, `user_profile`) and strict non-hallucination (`null` for unknowns).
* **`/src/nlp/modules/intentClassifier.ts`**: 12-class Multinomial Naive Bayes classifier weighted with smoothed IDF features, unigrams + bigrams, clause-bounded negation scoping (`neg_`), Levenshtein typo lookup, OOV domain rejection, and Softmax probabilities.
* **`/src/nlp/modules/linguisticBenchmark.ts` & `/src/nlp/modules/evaluator.ts`**: Evaluates real live performance across the 10 linguistic challenges (`quantity`, `duration`, `negation`, `fitness_terminology`, `pos_tagging`) and the 24 held-out intent test cases.

### 5. Retrieval, Utilities & Types (`/src/retrieval/`, `/src/utils/`, `/src/types/`)
* **`/src/retrieval/`**: In-browser `pdfjs-dist` parser, recursive 150–250 word chunker, Sublinear TF-IDF cosine engine (`0.12` gate), and `@huggingface/transformers` local `all-MiniLM-L6-v2` dense vector search.
* **`/src/utils/planGenerator.ts`, `visualCatalog.ts`, `security.ts`**: Dynamic workout/macro builder, visual asset mapping, and 10 automated XSS, prompt-injection, and medical safety regression checks.
* **`/src/types/index.ts`**: Shared TypeScript interfaces for athlete profiles, workout sessions, nutrition plans, and chat history.

---

## Part 2: Deep NLP Code Explanations (For Capstone Defense)

### 1. Compromise.js Part-of-Speech Tagging (`/src/nlp/modules/posTagger.ts`)
* **NLP Technology Used**: Compromise.js statistical/lexicon POS tagger mapped to **Penn Treebank** grammatical categories.
* **Why We Use Compromise Instead of Hardcoded Word Arrays**: Hardcoding small word lists fails on any unseen everyday word (like `"walked"`, `"quietly"`, `"beside"`, `"golden"`). Compromise ships an extensible English lexicon and contextual phrase rules that analyze arbitrary English grammar dynamically offline.
* **Code Snippet (`/src/nlp/modules/posTagger.ts`)**:
  ```ts
  const nlp = ensureCompromiseConfigured();
  const doc = nlp(clean);
  const sentences = doc.json({ terms: true }) as CompromiseDocSentence[];

  for (const sentence of sentences) {
    for (const term of sentence.terms || []) {
      const { primaryTag, category } = mapCompromiseTagsToPennTreebank(
        token,
        term.tags || [],
        globalIdx++
      );
  ```

### 2. Compromise.js Named Entity Recognition (`/src/nlp/modules/ner.ts`)
* **NLP Technology Used**: **Compromise.js NER** (`#Value #Unit`, `#Value #Duration`, `.people()`, `.organizations()`, `.places()`, `.values()`) + Longest-First Domain Lexicons + Bounded Levenshtein Distance (`<= 1`).
* **Code Snippet (`/src/nlp/modules/ner.ts`)**:
  ```ts
  const unitMatches = doc.match('#Value #Unit').json({ offset: true });
  const durationMatches = doc.match('#Value #Duration').json({ offset: true });
  const orgMatches = doc.organizations().json({ offset: true });
  const placeMatches = doc.places().json({ offset: true });
  const personMatches = doc.people().json({ offset: true });
  ```
* **Capstone Explanation**: *"Compromise extracts general entities like weights (`20 kg`), durations (`45 minutes`), training frequencies (`4-day`), people, places, and organizations directly with character offsets—without writing brittle regexes for every possible phrasing. On top of Compromise, we layer clinical fitness phrases (`lumbar disc herniation`) sorted longest-first and bounded Levenshtein (`<= 1`) typo recovery so misspellings like `dumbbels` are still recovered."*

### 3. TF-IDF + Multinomial Naive Bayes Intent Classifier (`/src/nlp/modules/intentClassifier.ts`)
* **NLP Technology Used**: Unigram + Bigram Multinomial Naive Bayes with Lidstone smoothing (`alpha = 0.5`), IDF feature weighting, and clause-bounded negation scoping (`neg_`).
* **Code Snippet (`/src/nlp/modules/intentClassifier.ts`)**:
  ```ts
  let logProb = priorLog;
  for (const feat of features) {
    logProb += this.getFeatureLogLikelihood(feat, intent, alpha);
  }
  if (oovRejectionTriggered && intent === 'other_or_unknown') {
    logProb += 3.5; // Prevents non-fitness queries from defaulting to greeting
  }
  ```
