# FitMind Capstone Project — Technical Workflow, Tech Stack & NLP Deep-Dive Manual

This document explains the FitMind technology stack, step-by-step workflows across each subpage, and exact mechanisms behind **Compromise.js POS Tagging, Compromise.js NER, TF-IDF Naive Bayes Intent Classification, and Document Retrieval**.

---

## 1. Technology Stack & Architecture Rationale

| Technology / Library | Role & Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **React 19 & TypeScript** | Frontend UI components, hooks, and strict NLP/domain typing. | Unified type-safe codebase across UI, NLP, retrieval, and backend. |
| **Vite 8 & Tailwind CSS 4** | Development bundler and utility-first CSS framework. | Fast hot builds and clean clinical styling without scattered CSS files. |
| **Node.js & Express (`/server.ts`)** | Backend server on port `3000`. | Serves offline `/api/nlp/ner` & `/api/nlp/status`, enforces medical safety red-flag scanning, and proxies `/api/chat` to protect `GEMINI_API_KEY`. |
| **Compromise.js (`compromise`)** | Offline statistical/lexicon **POS Tagging** and **Named Entity Recognition** (`compromiseSetup.ts`, `posTagger.ts`, `ner.ts`). | Analyzes arbitrary English grammar, numbers, units, durations, dates, people, organizations, and places cleanly in TypeScript without hardcoded English POS word lists or external API calls. |
| **TF-IDF + Multinomial Naive Bayes** | 12-class **Intent Classification** with Lidstone smoothing, clause negation scoping, and Softmax probabilities. | Deterministic, explainable classification with per-token log-odds attribution and ambiguity detection. |
| **PDF.js + TF-IDF + MiniLM Embeddings** | In-browser document parsing, passage chunking, and threshold-gated RAG retrieval (`/src/retrieval/`). | Grounds coach advice in user PDFs with exact `[1]` citations without an external vector database. |
| **Google GenAI SDK (`@google/genai`)** | Conversational workout coaching (`/api/chat`). | Generates adaptive fitness explanations and synced JSON splits grounded by local NLP slots and retrieved citations. |

---

## 2. Step-by-Step Subpage Workflow

### Tab 1: Overview & Chat (`ChatArea.tsx` -> `App.tsx` -> `pipeline.ts` -> `server.ts`)
1. **User Interaction**: User submits a prompt (e.g., *"Build a 4-day hypertrophy program with 20 kg dumbbells at ACSM guidelines"*).
2. **Synchronous Local NLP Execution (`analyzeText`)**:
   - **Preprocessing (`preprocessing.ts`)**: Expands contractions and tokenizes while flagging safety negations (`no`, `cannot`, `pain`).
   - **Compromise.js POS Tagging (`posTagger.ts`)**: `nlp(clean).json({ terms: true })` classifies every token (`Build` -> `VB`, `4` -> `CD`, `dumbbells` -> `NNS`, `ACSM` -> `NNP`).
   - **Compromise.js + Domain NER (`ner.ts`)**: Extracts `4-day` (`FREQUENCY`), `20 kg` (`QUANTITY`), `ACSM` (`ORG`) via Compromise, `dumbbells` (`EQUIPMENT`) via domain lexicon, and any single-char typos via Levenshtein recovery.
   - **Intent Classifier (`intentClassifier.ts`)**: Scores features via IDF-weighted Naive Bayes + Softmax (`muscle_gain`).
   - **Slot Extractor (`slotExtractor.ts`)**: Builds structured JSON constraints (`frequency_per_week: 4`, `weight_quantity: 20`, `weight_unit: 'kg'`, `equipment: ['dumbbells']`) with source provenance.
3. **In-Browser Document Retrieval**: Searches indexed library passages using TF-IDF (`>= 0.12`) or local MiniLM dense embeddings (`>= 0.25`).
4. **Server-Side Coach Call (`/api/chat`)**: Checks medical red flags first; otherwise injects Profile + Deterministic NLP Slots + Citations into Gemini and returns grounded prose plus optional `FITMIND_PLAN_JSON` to sync the **Workout Plan** tab.

### Tab 2: NLP Lab (`NlpLabView.tsx`)
- Runs `analyzeText()` live offline on arbitrary text and inspects all 6 diagnostic tabs:
  1. Intent Prediction & Log-Odds Word Attribution
  2. Structured Slots & Provenance JSON
  3. **Compromise.js + Fitness Domain NER Spans**
  4. **Compromise.js Penn Treebank POS Tags**
  5. Contraction & Negation-Preserved Tokens
  6. Held-Out Confusion Matrix (24 tests) & Linguistic Benchmark (`10 / 10`)

### Tabs 3–7: Workout Plan, Visual Guide, Fitness Library, Demo Mode & Test Suite
- **Workout Plan (`PlanManager.tsx`)**: Updates splits and 2-RIR targets automatically with version diffing.
- **Fitness Library (`FitnessLibraryView.tsx`)**: Extracts PDF/TXT pages locally via `pdfjs-dist` with `0.12` anti-hallucination similarity gating.
- **Demo Mode & Test Suite**: Executes all 8 professor defense scripts and 10 automated security/NLP validation checks cleanly.

---

## 3. How Intent & Entity Extraction Enhance Project Results

1. **No LLM Constraint Hallucination**: Missing fields remain `null` in `structuredSlots` rather than letting an LLM invent days/equipment the user never stated.
2. **Real General-English Grammar Support**: Using Compromise.js in POS Tagging and NER handles unseen English words and sentence structures dynamically instead of breaking outside a fixed toy list.
3. **Clinical Safety & Negation Fidelity**: Clause-scoped `neg_` features prevent *"I do not want weight loss"* from routing to `weight_loss`, while injury entities trigger immediate exercise substitution directives and red-flag medical emergency stops.
4. **Transparent Auditability**: Every token tag, entity offset, intent log-odds contribution, and slot provenance can be inspected live in **NLP Lab**.
