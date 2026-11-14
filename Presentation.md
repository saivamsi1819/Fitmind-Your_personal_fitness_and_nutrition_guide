# FitMind Capstone Project — Comprehensive Presentation & Code Architecture Manual

This manual is engineered specifically for your **NLP Capstone Project Defense and Presentation**. It gives a complete paragraph-by-paragraph explanation of every file in the repository—keeping frontend descriptions concise while diving deeply into the **100% pure-TypeScript backend, NLP algorithms, Multi-Layer NER, Intent Classifier, Retrieval Engine, and verbatim code snippets** so you can explain any block your professor points to.

---

## Part 1: Comprehensive File-by-File Architectural Reference

### 1. Root & Backend Files
* **`/server.ts`**: This is the core Node.js and Express backend server entry point listening on port `3000`. It safely loads `.env` secrets via `dotenv`, mounts Vite middleware in development mode (`vite.middlewares`) or serves the compiled production `dist/` assets, exposes `GET /api/health` and the offline pure-TypeScript NER endpoints (`GET /api/nlp/status` and `POST /api/nlp/ner` powered directly by `extractNamedEntitiesBatch`), and implements the `POST /api/chat` proxy route. Inside `/api/chat`, it executes server-side clinical red-flag scanning before invoking the `@google/genai` SDK with an automated fallback cascade across multiple Gemini Flash models so `GEMINI_API_KEY` never leaks to the browser.
* **`/package.json`**: Defines the project's TypeScript/Node dependencies (`express`, `react`, `@google/genai`, `@huggingface/transformers`, `pdfjs-dist`, `lucide-react`, `dotenv`) and execution scripts (`dev`, `build`, `start`, `lint`, `preindex`). All NLP modules run purely in TypeScript with zero Python services and zero `compromise` dependencies.
* **`/tsconfig.json` & `/vite.config.ts`**: Configures strict TypeScript compilation (`ES2022`, JSX support, path resolution) and Vite's React + Tailwind CSS v4 bundler pipeline.
* **`/.env.example` & `/.gitignore`**: Documents safe environment setup (`GEMINI_API_KEY`, `PORT`) without committing secrets and keeps build artifacts (`dist/`, `node_modules/`, `.env`) out of version control.
* **`/README.md`, `/Presentation.md` & `/Workflow.md`**: Complete academic and technical documentation detailing system architecture, pure-TypeScript NLP algorithms, offline execution, and step-by-step web workflows.

### 2. Frontend Entry & Root Application (`/src/`)
* **`/src/main.tsx`**: The lightweight React 19 entry point that mounts `<App />` into `#root` inside `<StrictMode>` and loads global styling from `index.css`.
* **`/src/index.css`**: Configures Tailwind CSS v4 (`@import "tailwindcss";`) along with custom editorial typography (`Newsreader` + `Inter`) and warm clinical color variables.
* **`/src/App.tsx`**: Acts as the root controller coordinating navigation tabs (`chat`, `plan`, `visual-guide`, `nlp-lab`, `library`, `demo`, `test-suite`, `profile`), `sessionStorage` isolation, synchronous execution of the pure-TypeScript `analyzeText(text, profile)` pipeline before every `/api/chat` call, TF-IDF passage retrieval, and plan synchronization.

### 3. Frontend UI Components (`/src/components/`)
* **`/src/components/Header.tsx`**: Renders the top navigation bar across all workspaces alongside active athlete goal indicators and the session reset trigger.
* **`/src/components/ChatArea.tsx`**: Displays user/coach message streams, inline cited evidence chips `[1]`, interactive equipment quick-links, retry controls, and an expandable **NLP Diagnostic Inspector** displaying detected intent, entities, and extracted slots for every prompt.
* **`/src/components/PlanManager.tsx`**: Presents the structured weekly workout split, step-by-step exercise guides, Daily Nutrition & Meal Breakdown, 2-RIR autoregulation rules, and live version diff badges when the user updates equipment or injuries.
* **`/src/components/VisualGuideView.tsx`**: Interactive visual exercise and equipment library allowing keyword search, category filtering, and modal inspection of proper biomechanics.
* **`/src/components/NlpLabView.tsx`**: The live interactive **NLP Lab** dashboard where professors and users can test arbitrary sentences (or preset linguistic challenges) and inspect all five NLP stages synchronously with zero API calls: Negation-Preserved Tokenization, Penn Treebank POS Tags, **Multi-Layer NER highlights (`Contextual Rule`, `Custom Fitness Lexicon`, `Fuzzy Typo Recovery`)**, Naive Bayes Intent confidence bars, Structured Slot Provenance tables, and Held-Out Benchmark confusion matrices.
* **`/src/components/FitnessLibraryView.tsx`**: Lets users inspect pre-indexed guidelines (ACSM, WHO) or upload local `.pdf`, `.txt`, and `.md` files parsed entirely inside the browser via `pdfjs-dist`.
* **`/src/components/OnboardingFlow.tsx` & `/src/components/ProfileModal.tsx`**: Guides initial user onboarding (goals, training frequency, equipment, injuries) and lets users dynamically update constraints without losing conversation history.
* **`/src/components/EquipmentText.tsx`, `/src/components/MarkdownRenderer.tsx`, `/src/components/ResetConfirmModal.tsx`**: Helper UI renderers for inline equipment glossary highlights, safe markdown formatting, and sessionStorage wipe confirmation.
* **`/src/components/DemonstrationMode.tsx` & `/src/components/Phase4TestSuite.tsx`**: Automates all 8 professor defense demonstration scenarios and executes the 10-case end-to-end NLP & Safety validation suite synchronously offline.

### 4. Core NLP Engine (`/src/nlp/`)
* **`/src/nlp/types.ts`**: Defines strict TypeScript contracts for the entire linguistic pipeline, including `PreprocessedText`, `PosToken`, `PosResult`, `ExtractedEntity` (recording exact `startOffset`, `endOffset`, `detectionMethod: 'contextual_rule_ner' | 'fitness_domain_rule' | 'fuzzy_gazetteer_ner'`, and `entityTag`), `IntentClassificationResult`, `StructuredSlots`, and `NlpAnalysisResult`.
* **`/src/nlp/pipeline.ts`**: Serves as the synchronous entry point (`analyzeText(rawText, userProfile)`). It chains preprocessing, POS tagging, Multi-Layer NER, intent classification, and slot extraction deterministically in `< 1 ms` per utterance without calling any external API or subprocess.
* **`/src/nlp/modules/preprocessing.ts`**: Implements contraction expansion (`can't` -> `cannot`, `won't` -> `will not`), standard Unicode sentence boundary splitting via `Intl.Segmenter`, character-indexed whitespace/punctuation tokenization, and strict preservation of prohibitive negation tokens (`no`, `not`, `never`, `without`, `avoid`) for clinical safety.
* **`/src/nlp/modules/posTagger.ts`**: A pure-TypeScript deterministic Part-of-Speech tagger mapping each token into Penn Treebank syntactic tags (`VB`, `NN`, `NNS`, `CD`, `JJ`, `RB`, `IN`, `MD`) using closed-class grammar tables, domain lexicons, numeric detection, and morphological suffix rules (`-ing`, `-ed`, `-ly`, `-tion`).
* **`/src/nlp/modules/ner.ts`**: Replaces Compromise.js with a synchronous **3-Layer Pure-TypeScript Named Entity Recognizer** (`extractNamedEntities` and `extractNamedEntitiesBatch`). Layer 1 (`contextual_rule_ner`) captures frequencies (`4-day`), weights (`20 kg`, `35 lb`), normalized durations (`1 hour` -> `60 mins`), timelines (`10 to 12 weeks`), known ORGs/GPEs (`WHO`, `ACSM`, `France`), and numeric cardinals. Layer 2 (`fitness_domain_rule`) performs longest-first matching across curated injury, exercise, equipment, muscle, and nutrition lexicons. Layer 3 (`fuzzy_gazetteer_ner`) uses dynamic-programming bounded Levenshtein distance (`<= 1`) to recover misspelled domain terms such as `"dumbbels"` -> `"dumbbells"`.
* **`/src/nlp/modules/slotExtractor.ts`**: Transforms classified intents, POS tokens, and NER spans into a structured JSON constraint schema (`equipment`, `target_muscles`, `frequency_per_week`, `session_duration_minutes`, `weight_quantity`, `weight_unit`, `injuries_or_restrictions`, `dietary_preferences`) with explicit provenance (`ner_standard`, `ner_fitness_rule`, `classifier`, `user_profile`) and zero field hallucination.
* **`/src/nlp/modules/intentClassifier.ts`**: A supervised **Multinomial Naive Bayes** classifier trained on 12 fitness intents using TF-IDF n-gram weighting, Lidstone add-alpha smoothing (`alpha = 0.5`), clause-bounded negation prefixing (`neg_`), Softmax posterior probabilities, and low-margin ambiguity gating.
* **`/src/nlp/modules/linguisticBenchmark.ts` & `/src/nlp/modules/evaluator.ts`**: Evaluates both the 10-case linguistic extraction suite (units, durations, negations, injuries, exercises) and the 24-utterance held-out intent confusion matrix with un-hardcoded Accuracy, Macro Precision, Macro Recall, and Macro-F1 scores.

### 5. Retrieval, Utilities & Core Domain Types (`/src/retrieval/`, `/src/utils/`, `/src/types/`)
* **`/src/retrieval/` (`types.ts`, `extractor.ts`, `chunker.ts`, `tfidf.ts`, `denseEmbeddings.ts`, `indexStore.ts`, `evaluator.ts`, `sampleDocuments.ts`)**: Implements an in-browser hybrid search engine using `pdfjs-dist` extraction, 150–250 word overlapping chunking, sublinear TF-IDF cosine ranking (gated at `0.12` relevance threshold to reject out-of-corpus hallucinations), and local `all-MiniLM-L6-v2` dense vector embeddings.
* **`/src/utils/planGenerator.ts`, `visualCatalog.ts`, `security.ts`**: Dynamically generates 2-RIR periodized workout plans and macro calculations synchronized to extracted slots, maps equipment names to visual assets, and enforces XSS sanitization plus 10 automated security and medical-safety regression checks.
* **`/src/types/index.ts`**: Central TypeScript definitions for `FitnessProfile`, `FitnessPlan`, `WorkoutSession`, `DailyNutritionGuidance`, `ChatMessage`, and `UploadedDocument`.

---

## Part 2: Deep NLP & Backend Code Explanations (For Capstone Defense)

### 1. Multi-Layer Pure-TypeScript Named Entity Recognition (`/src/nlp/modules/ner.ts`)
* **NLP Technology Used**: Deterministic 3-Layer Entity Extraction (`Contextual Pattern Rules` + `Longest-First Domain Lexicons` + `Bounded Levenshtein Typo Recovery`).
* **Why We Replaced Compromise.js With This Engine**: External heuristic libraries (`compromise`) and heavyweight external runtimes introduce fragile failure modes and split multi-word fitness concepts incorrectly. Writing our NER engine directly in TypeScript guarantees **sub-millisecond offline execution, zero external API calls, exact character offsets, and deterministic clinical safety coverage**.
* **Code Snippet 1 — Bounded Levenshtein Typo Recovery (`/src/nlp/modules/ner.ts`)**:
  ```ts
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
  ```
  *How to explain it*: *"We use space-optimized dynamic programming (`O(min(m,n))` memory) with early row-minimum pruning (`if (rowMin > maxDist) return`). If a user types `dumbbels`, our fuzzy gazetteer finds edit distance `1` from `dumbbells` and tags it without burning compute on unrelated words."*
* **Code Snippet 2 — Non-Overlapping Longest-First Lexicon Extraction (`/src/nlp/modules/ner.ts`)**:
  ```ts
  for (const group of domainGroups) {
    const sortedTerms = [...group.items].sort((a, b) => b.length - a.length);
    for (const term of sortedTerms) {
      findDomainMatches(term, group.category, group.label, group.tag);
    }
  }
  ```
  *How to explain it*: *"Sorting terms longest-first combined with `overlapsExisting` ensures compound clinical entities like `lumbar disc herniation` are captured intact rather than being fragmented into `lower back` and `pain`."*

### 2. Negation-Preserving Preprocessing & Penn Treebank POS Tagger (`/src/nlp/modules/preprocessing.ts` & `posTagger.ts`)
* **NLP Technology Used**: `Intl.Segmenter` Unicode sentence boundary detection + Contraction Expansion + Rule/Lexicon Morphological POS Tagging.
* **Code Snippet (`/src/nlp/modules/preprocessing.ts`)**:
  ```ts
  const rawParagraph = rawText
    .replace(/\bcan't\b/gi, 'cannot')
    .replace(/\bwon't\b/gi, 'will not')
    .replace(/\bdon't\b/gi, 'do not');
  ```
  *How to explain it*: *"Standard search pipelines strip stopwords like `not` or `no`. In fitness coaching, removing `not` turns `cannot do squats` into `do squats`—a dangerous safety bug. We expand contractions explicitly first and protect every prohibitive negation token downstream."*

### 3. TF-IDF + Multinomial Naive Bayes Intent Classifier (`/src/nlp/modules/intentClassifier.ts`)
* **NLP Technology Used**: Multinomial Naive Bayes with Lidstone Laplace smoothing (`alpha`), unigram + bigram features, and clause-bounded negation scoping (`neg_`).
* **Code Snippet (`/src/nlp/modules/intentClassifier.ts`)**:
  ```ts
  // Log-likelihood scoring prevents floating-point underflow on long prompts
  let score = Math.log(classPrior);
  for (const [feature, tfidfWeight] of Object.entries(queryFeatures)) {
    const smoothedProb = (featureCount + alpha) / (totalClassMass + alpha * vocabSize);
    score += tfidfWeight * Math.log(smoothedProb);
  }
  ```
  *How to explain it*: *"We operate in log-probability space with Lidstone smoothing so unseen words never produce zero probability. We then apply Softmax to convert scores into normalized confidence percentages and trigger clarification questions whenever the top-two class margin is too narrow."*

### 4. Backend Express API Proxy & Medical Safety Gate (`/server.ts`)
* **Backend Responsibility**: Hosts synchronous offline NER routes (`GET /api/nlp/status`, `POST /api/nlp/ner`) and `/api/chat` LLM coaching while enforcing emergency red-flag screening before calling Gemini.
* **Code Snippet (`/server.ts`)**:
  ```ts
  app.post('/api/nlp/ner', (req: Request, res: Response): void => {
    // Validates text (<=10,000 chars) or texts[] (<=64 items), then invokes pure-TS NER
    const results = extractNamedEntitiesBatch(inputList);
    res.json({
      engine: 'FitMind Contextual + Domain NER (TypeScript)',
      entities: typeof text === 'string' ? results[0] || [] : undefined,
      results,
    });
  });
  ```
  *How to explain it*: *"Notice that `/api/nlp/ner` executes our pure-TypeScript NER module directly inside Express memory. It needs zero external APIs, zero Python subprocesses, and returns deterministic entities with exact character spans in under a millisecond."*
