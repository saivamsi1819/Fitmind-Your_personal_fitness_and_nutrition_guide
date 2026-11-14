# FitMind Capstone Project — Technical Workflow, Tech Stack & NLP Deep-Dive Manual

This document explains the FitMind technology stack, step-by-step workflows across each subpage, and exact mechanisms behind **Compromise.js POS Tagging, Compromise.js NER, `Xenova/all-MiniLM-L6-v2` Sentence Embedding Intent Classification, and SQLite + `sqlite-vec` Textbook RAG**.

---

## 1. Technology Stack & Architecture Rationale

| Technology / Library | Role & Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **React 19 & TypeScript** | Frontend UI components, hooks, and strict NLP/domain typing. | Unified type-safe codebase across UI, NLP, retrieval, and backend. |
| **Vite 8 & Tailwind CSS 4** | Development bundler and utility-first CSS framework. | Fast hot builds and clean clinical styling without scattered CSS files. |
| **Node.js & Express (`/server.ts`)** | Backend server on port `3000`. | Serves offline `/api/nlp/intent` & `/api/nlp/ner`, manages `/api/rag/*` SQLite vector routes, enforces medical red-flag scanning, and proxies `/api/chat` to protect `GEMINI_API_KEY`. |
| **Compromise.js (`compromise`)** | Offline statistical/lexicon **POS Tagging** and **Named Entity Recognition** (`compromiseSetup.ts`, `posTagger.ts`, `ner.ts`). | Analyzes arbitrary English grammar, numbers, units, durations, dates, people, organizations, and places cleanly in TypeScript without hardcoded English POS word lists or external API calls. |
| **`Xenova/all-MiniLM-L6-v2` + Softmax Head** | 12-class **Semantic Intent Classification** (`localEmbedder.ts` + `semanticIntentScorer.ts`). | Understands paraphrases and synonyms naturally (e.g., *"shed belly weight"* -> `weight_loss`) in ~10 ms with `24/24` held-out accuracy and zero external NLP API calls. |
| **SQLite (`better-sqlite3` + `sqlite-vec`) + PDF.js** | Persistent server-side vector DB & multi-hundred-page textbook RAG (`/src/server/vectorStore.ts`). | Persists 200+ page bodybuilding & nutrition PDFs/textbooks across restarts in `data/fitmind_vectors.db` with native `vec0` cosine KNN search and exact `[1]` citations for Gemini. |
| **Google GenAI SDK (`@google/genai`)** | Conversational workout coaching (`/api/chat`). | Generates adaptive fitness explanations and synced JSON splits grounded by local NLP slots and SQLite textbook citations. |

---

## 2. Step-by-Step Subpage Workflow

### Tab 1: Overview & Chat (`ChatArea.tsx` -> `App.tsx` -> `pipeline.ts` -> `server.ts`)
1. **User Interaction**: User submits a prompt (e.g., *"Build a 4-day hypertrophy program with 20 kg dumbbells at ACSM guidelines"*).
2. **Local NLP Execution (`analyzeTextAsync`)**:
   - **Preprocessing (`preprocessing.ts`)**: Expands contractions and tokenizes while flagging safety negations (`no`, `cannot`, `pain`).
   - **Compromise.js POS Tagging (`posTagger.ts`)**: `nlp(clean).json({ terms: true })` classifies every token (`Build` -> `VB`, `4` -> `CD`, `dumbbells` -> `NNS`, `ACSM` -> `NNP`).
   - **Compromise.js + Domain NER (`ner.ts`)**: Extracts `4-day` (`FREQUENCY`), `20 kg` (`QUANTITY`), `ACSM` (`ORG`) via Compromise, `dumbbells` (`EQUIPMENT`) via domain lexicon, and any single-char typos via Levenshtein recovery.
   - **MiniLM Semantic Intent Classifier (`/api/nlp/intent` -> `semanticIntentScorer.ts`)**: Embeds query into a 384-d unit vector and scores class centroids + nearest prototypes + Softmax Linear Head (`muscle_gain` / `workout_plan`).
   - **Slot Extractor (`slotExtractor.ts`)**: Builds structured JSON constraints (`frequency_per_week: 4`, `weight_quantity: 20`, `weight_unit: 'kg'`, `equipment: ['dumbbells']`) with source provenance.
3. **SQLite + `sqlite-vec` RAG Retrieval (`/api/rag/search`)**: Queries persistent textbook vectors via cosine KNN (`>= 0.25`) to pull relevant page-cited excerpts from uploaded bodybuilding & nutrition books.
4. **Server-Side Coach Call (`/api/chat`)**: Checks medical red flags first; otherwise injects Profile + Deterministic NLP Slots + SQLite Textbook Citations into Gemini and returns grounded prose plus optional `FITMIND_PLAN_JSON` to sync the **Workout Plan** tab.

### Tab 2: NLP Lab (`NlpLabView.tsx`)
- Runs `analyzeTextAsync()` live on arbitrary text and inspects all 6 diagnostic tabs:
  1. MiniLM-L6-v2 Intent Prediction & Semantic Prototype Attribution
  2. Structured Slots & Provenance JSON
  3. **Compromise.js + Fitness Domain NER Spans**
  4. **Compromise.js Penn Treebank POS Tags**
  5. Contraction & Negation-Preserved Tokens
  6. Held-Out Confusion Matrix (24 tests, `100%`) & Linguistic Benchmark (`10 / 10`)

### Tabs 3–7: Workout Plan, Visual Guide, Fitness Library, Demo Mode & Test Suite
- **Workout Plan (`PlanManager.tsx`)**: Updates splits and 2-RIR targets automatically with version diffing.
- **Fitness Library (`FitnessLibraryView.tsx`)**: Starts clean (`0` docs by default); uploads multi-hundred-page `.pdf`, `.txt`, and `.md` textbooks (up to 100 MB / 2,000 pages) into SQLite `data/fitmind_vectors.db` (`sqlite-vec`), with side-by-side TF-IDF vs. `sqlite-vec` cosine KNN search.
- **Demo Mode & Test Suite**: Executes all 8 professor defense scripts and 10 automated security/NLP validation checks cleanly.

---

## 3. How Intent & Entity Extraction Enhance Project Results

1. **No LLM Constraint Hallucination**: Missing fields remain `null` in `structuredSlots` rather than letting an LLM invent days/equipment the user never stated.
2. **Real General-English Grammar Support**: Using Compromise.js in POS Tagging and NER handles unseen English words and sentence structures dynamically instead of breaking outside a fixed toy list.
3. **Clinical Safety & Negation Fidelity**: Clause-scoped `neg_` features prevent *"I do not want weight loss"* from routing to `weight_loss`, while injury entities trigger immediate exercise substitution directives and red-flag medical emergency stops.
4. **Transparent Auditability**: Every token tag, entity offset, intent log-odds contribution, and slot provenance can be inspected live in **NLP Lab**.
