# FitMind Capstone Project — Technical Workflow, Tech Stack & NLP Deep-Dive Manual

This document explains the FitMind technology stack, step-by-step workflows across every tab in the web application, and exact code details for our **100% pure-TypeScript, zero-API-call NLP pipeline**.

---

## 1. Technology Stack & Architecture Rationale

| Technology / Library | Role & Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **React 19 & TypeScript** | Frontend UI components, hooks, and strict NLP/domain typing. | Keeps the entire UI, NLP pipeline, retrieval engine, and backend strongly typed in one language with zero serialization bugs. |
| **Vite 8 & Tailwind CSS 4** | Fast development bundler and utility-first CSS framework. | Sub-second rebuilds and consistent editorial styling without scattered CSS files. |
| **Node.js & Express (`/server.ts`)** | Backend server listening on port `3000`. | Serves offline `/api/nlp/ner` & `/api/nlp/status` endpoints, enforces medical safety gates, and proxies `/api/chat` to protect `GEMINI_API_KEY`. |
| **Pure-TypeScript Offline NLP Pipeline (`/src/nlp/`)** | Contraction-preserving tokenization, Penn Treebank POS tagging, **3-Layer Named Entity Recognition**, Naive Bayes Intent Classifier, and Slot Extraction. | Replaces external black-box Compromise.js and avoids brittle subprocesses: executes deterministically in `< 1 ms` with **zero external API calls** and works 100% offline. |
| **TF-IDF + `pdfjs-dist` + `@huggingface/transformers`** | Client-side PDF parsing, overlapping passage chunking, TF-IDF cosine ranking, and local MiniLM dense embeddings. | Grounds workout answers in user-uploaded scientific PDFs with exact `[1]` citations without any cloud vector database. |
| **Google GenAI SDK (`@google/genai`)** | Conversational fitness coach response synthesis on `POST /api/chat`. | Generates adaptive prose & workout updates *after* local NLP slots, safety rules, and evidence passages have already been computed deterministically. |

---

## 2. Step-by-Step Subpage Workflow (What Happens Under the Hood)

### Tab 1: Overview & Chat (`ChatArea.tsx` -> `App.tsx` -> `pipeline.ts` -> `server.ts`)
1. **User Interaction**: The user submits a prompt such as *"Build a 4-day hypertrophy program with 20 kg dumbbells"*.
2. **Synchronous Local NLP Execution (Zero API Calls)**:
   - `App.tsx` runs `analyzeText(text, profile)` from `/src/nlp/pipeline.ts`.
   - `preprocessing.ts` expands contractions and splits sentences via `Intl.Segmenter` while flagging prohibitive negations.
   - `posTagger.ts` assigns Penn Treebank syntactic tags (`CD`, `JJ`, `NN`, `NNS`, `VB`).
   - `ner.ts` extracts contextual entities (`4-day` -> `FREQUENCY`, `20 kg` -> `QUANTITY`) and fitness entities (`dumbbells` -> `EQUIPMENT`) with character offsets.
   - `intentClassifier.ts` computes TF-IDF + Naive Bayes posterior probabilities across 12 classes -> `muscle_gain` / `workout_plan`.
   - `slotExtractor.ts` builds the grounded constraint JSON (`frequency_per_week: 4`, `weight_quantity: 20`, `weight_unit: 'kg'`, `equipment: ['dumbbells']`) with full provenance.
3. **In-Browser RAG Evidence Search**: `indexStore.ts` searches indexed guidelines using TF-IDF cosine similarity (threshold `0.12`).
4. **Secure Server-Side Coach Request**: `App.tsx` sends `{ messages, userProfile, nlpSlots, retrievedPassages }` to `POST /api/chat`. `/server.ts` scans for medical red flags first, then streams/cascades across Gemini Flash models using server-side credentials.
5. **UI Update**: `ChatArea.tsx` renders the coach response, clickable citations, and an expandable **NLP Breakdown** card showing the exact intent confidence, entities, and slots used.

### Tab 2: My Workout Plan (`PlanManager.tsx` & `/src/utils/planGenerator.ts`)
1. **User Interaction**: User inspects weekly workouts, exercises, or edits equipment/injuries in Profile.
2. **Background Processing**: `planGenerator.ts` adapts weekly split exercises using extracted constraints (e.g., substituting spine-loaded movements when lumbar disc herniation is present), computes Daily Nutrition macro targets, and tracks plan version diffs inside `sessionStorage`.

### Tab 3: NLP Lab (`NlpLabView.tsx` & `/src/nlp/`)
1. **User Interaction**: User types custom text, clicks a quick preset, or switches to **6. Benchmarks & Confusion Matrix**.
2. **Background Processing (100% Synchronous Offline)**:
   - Calls `analyzeText(inputText, profile)` immediately on click/Enter—no network latency, no external API calls, and no external setup errors.
   - Renders 6 interactive diagnostic views:
     1. **Preprocessing & Negation Preservation** (original vs. expanded tokens + safety flags)
     2. **Penn Treebank POS Tags** (`VB`, `NN`, `NNS`, `CD`, `JJ`, `RB`)
     3. **Named Entities (NER)** (inline highlighted spans badged by `Contextual Rule`, `Custom Fitness Lexicon`, and `Fuzzy Typo Recovery`)
     4. **Intent Classification** (all 12 posterior probabilities + decision margin)
     5. **Structured Slot JSON & Provenance** (showing exact field sources and `null` for missing slots)
     6. **Evaluations & Confusion Matrix** (`runEvaluation()` over 24 held-out prompts + `runLinguisticBenchmark()` over 10 extraction challenges).

### Tab 4: Visual Guide (`VisualGuideView.tsx` & `/src/utils/visualCatalog.ts`)
1. **User Interaction**: Filters or searches exercises/equipment cards.
2. **Background Processing**: Resolves anatomical tags and exercise mechanics from `visualCatalog.ts` directly in browser memory.

### Tab 5: Fitness Library (`FitnessLibraryView.tsx` & `/src/retrieval/`)
1. **User Interaction**: Uploads a `.pdf`, `.txt`, or `.md` document.
2. **Background Processing**: `security.ts` validates filename/size (`<= 10MB`), `extractor.ts` extracts text page-by-page using `pdfjs-dist` inside the browser, `chunker.ts` slices overlapping 150–250 word passages, and `indexStore.ts` builds the searchable TF-IDF + MiniLM index.

### Tab 6 & 7: Demo Mode (`DemonstrationMode.tsx`) & Test Suite (`Phase4TestSuite.tsx`)
1. **User Interaction**: Runs the 8 capstone defense scenarios or executes the 10-case automated verification suite.
2. **Background Processing**: Invokes `analyzeText`, TF-IDF search, and `runSecurityAuditSuite()` synchronously to demonstrate live pass/fail proof directly to your professor.

---

## 3. Deep Dive: Offline Pure-TypeScript NLP Modules & Key Code Lines

### 1. Multi-Layer Pure-TypeScript NER (`/src/nlp/modules/ner.ts`)
* **How It Works**:
  1. **Layer 1 (`contextual_rule_ner`)**: Pattern extractors capture compound training frequencies (`4-day`, `3 days a week` -> `FREQUENCY`), metric/imperial weights (`20 kg`, `35 lb` -> `QUANTITY`), session durations normalized to integer minutes (`1 hour` -> `60 mins` / `TIME`), timelines (`10 to 12 weeks` -> `DATE`), organizations & locations (`WHO`, `ACSM`, `France` -> `ORG` / `GPE`), and standalone numeric values (`CARDINAL`).
  2. **Layer 2 (`fitness_domain_rule`)**: Sorts every domain lexicon (`INJURY_LIMITATIONS`, `EXERCISE_NAMES`, `EQUIPMENT_ITEMS`, `MUSCLE_GROUPS`, `FOOD_NUTRITION_ITEMS`) descending by character length so compound concepts (`lumbar disc herniation`, `chest-supported dumbbell rows`) match before sub-words.
  3. **Layer 3 (`fuzzy_gazetteer_ner`)**: Runs bounded Levenshtein distance (`<= 1`) against single-word domain equipment and exercise lexicons so misspellings like `"dumbbels"` still populate structured workout slots cleanly.
* **Key Lines of Code**:
  ```ts
  // Layer 1: Weight quantity extraction preserving exact character spans
  const weightRegex = /\b(\d+(?:\.\d+)?)\s*(kg|kgs|kilograms?|lbs?|pounds?|grams?|g|oz|ounces?)\b/gi;
  // Layer 2: Longest-first matching ensures multi-word injuries win over single words
  const sortedTerms = [...group.items].sort((a, b) => b.length - a.length);
  // Layer 3: Typo recovery within edit distance = 1
  if (!eq.includes(' ') && eq.length >= 5 && boundedLevenshtein(cleanWord, eq, 1) === 1) { ... }
  ```

### 2. Slot Extraction With Provenance (`/src/nlp/modules/slotExtractor.ts`)
* **Why It Matters**: Large Language Models often invent missing user facts (`4 days` or `barbell` when the user didn't mention them). FitMind forces every coaching response to respect deterministic extracted slots (`null` stays `null`).
* **Key Lines of Code**:
  ```ts
  // Normalizes both contextual frequencies ("4-day") and profile defaults with full source tracking
  const freqEntity = nerEntities.find((e) => e.category === 'frequency');
  if (freqEntity) {
    const numMatch = String(freqEntity.normalizedValue).match(/(\d+)\s*[- ]?days?/i);
    if (numMatch) {
      frequencyPerWeek = parseInt(numMatch[1], 10);
      provenance.frequency_per_week = freqEntity.detectionMethod === 'contextual_rule_ner' ? 'ner_standard' : 'ner_fitness_rule';
    }
  }
  ```

### 3. TF-IDF Retrieval & Anti-Hallucination Threshold (`/src/retrieval/tfidf.ts`)
* **How It Works**: Computes sublinear TF (`1 + ln(freq)`) * smoothed IDF (`ln((1 + N) / (1 + DF)) + 1`), then ranks chunks by L2-normalized cosine similarity.
* **Why Threshold `0.12` Is Critical**: If a user asks about an unsupported topic absent from their uploaded PDFs, all cosine similarity scores fall below `0.12`, triggering an honest evidence gap response rather than fabricated page numbers.

---

## 4. Key Capstone Defense Talking Points for Your Professor

1. **"What are you using for Named Entity Recognition in the NLP Lab, and does it call any external APIs?"**
   * *Answer*: "We replaced Compromise.js with our own **100% pure-TypeScript Multi-Layer Named Entity Recognizer** (`/src/nlp/modules/ner.ts`). It executes completely offline in under a millisecond with **zero external API calls**, combining contextual pattern rules (`FREQUENCY`, `QUANTITY`, `TIME`, `DATE`, `ORG`, `GPE`, `CARDINAL`), longest-first fitness domain lexicons (`INJURY`, `EXERCISE`, `EQUIPMENT`, `ANATOMY`, `NUTRITION`), and bounded Levenshtein typo recovery."
2. **"How do you prevent false positives when users type negative constraints like 'no squats' or 'I cannot lift weights'?"**
   * *Answer*: "Our preprocessor expands contractions (`can't` -> `cannot`) and retains negation tokens rather than stripping them as stopwords, and our Naive Bayes classifier prefixes subsequent tokens in that clause with `neg_` so negative safety phrases stay clearly distinguished from affirmative goals."
3. **"Why is the Gemini API still in `server.ts`, and how is it kept separate from NLP?"**
   * *Answer*: "All linguistic analysis—Tokenization, POS tagging, NER, Intent Classification, Slot Extraction, and TF-IDF Retrieval—runs 100% deterministically in TypeScript without Gemini. Only the final conversational coaching synthesis in `/api/chat` calls Gemini on the server side, strictly grounded by our already-extracted NLP slots and retrieved PDF citations."
