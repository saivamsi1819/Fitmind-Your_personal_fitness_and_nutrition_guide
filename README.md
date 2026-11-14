# FitMind — Evidence-Informed NLP Fitness and Wellness Assistant

**FitMind** is an end-to-end, scientifically grounded, explainable fitness and wellness coaching application built **100% in TypeScript**. It combines:
1. **Interactive Conversational Coaching**: Evidence-based exercise programming, progressive overload, injury-aware movement substitutions, and nutrition principles.
2. **Pure-TypeScript Offline NLP Pipeline (Zero External API Calls)**: Negation-preserving preprocessing (`Intl.Segmenter`), deterministic Penn Treebank POS tagging, **Multi-Layer Pure-TypeScript Named Entity Recognition** (contextual span extraction + longest-first domain lexicons + bounded Levenshtein typo recovery), TF-IDF Multinomial Naive Bayes intent classification with Lidstone smoothing, and structured slot extraction with provenance tracking.
3. **TF-IDF & Dense Document Retrieval Engine**: In-browser PDF/TXT text extraction, recursive passage chunking, sublinear TF-IDF vectorization + local MiniLM embeddings, cosine similarity ranking, and bracketed citation evidence grounding.
4. **Adaptive Plan Manager & Version Diffing**: Multi-session weekly workout routines, progression guidelines (2-RIR calibration, no fixed universal beginner loads), and automated version diffing when goals or constraints change.
5. **Quality Assurance, Security & Demonstration Suite**: Live evaluation dashboards with un-hardcoded metrics (Intent Accuracy, Confusion Matrix, Macro-F1, Precision@k, Recall@k, MRR), 10 automated security & safety audits, and 8 interactive student defense presentation scenarios.

---

## 1. System Architecture

### Architectural Overview

```mermaid
flowchart TD
    subgraph Client ["Client Browser (React + TypeScript)"]
        UI["User Interface (Chat, Plan, NLP Lab, Library, Test Suite, Demo)"]
        Store["Session State (sessionStorage: Profile, Plan, Chat, Uploaded Docs)"]
        
        subgraph NLP_Frontend ["Pure-TypeScript Offline NLP Pipeline (Zero API Calls)"]
            Prep["1. Preprocessor (Intl.Segmenter + Negation Preservation)"]
            POS["2. POS Tagger (Pure-TS Penn Treebank Lexicon + Suffix Rules)"]
            NER["3. Multi-Layer NER (Contextual Rules + Domain Lexicons + Typo Recovery)"]
            Intent["4. Intent Classifier (TF-IDF + Naive Bayes)"]
            Slots["5. Slot Extractor (Structured JSON + Provenance)"]
        end
        
        subgraph Retrieval_Engine ["Document Retrieval Engine (In-Browser)"]
            Extract["PDF/TXT Extractor & Text Sanitizer"]
            Chunk["Passage Chunker (150-250 words, overlap)"]
            Index["TF-IDF Vector Index + Local MiniLM Embeddings"]
            Rank["Cosine Similarity Matcher (Threshold: 0.12)"]
        end
    end

    subgraph Server ["TypeScript Backend (Node.js + Express on :3000)"]
        NlpRoute["/api/nlp/ner & /api/nlp/status (Pure-TS NER Engine)"]
        ChatRoute["/api/chat Proxy Endpoint"]
        SecFilter["Safety Filter & Red-Flag Emergency Scanner"]
        ModelCascade["Gemini Model Cascade (for Coach Chat only)"]
    end

    UI --> Prep --> POS --> NER --> Intent --> Slots --> UI
    UI --> ChatRoute --> SecFilter --> ModelCascade --> ChatRoute --> UI
```

### Why Compromise.js Was Replaced With the Pure-TypeScript Multi-Layer NER Engine
1. **Limitations of Compromise.js**: Compromise relied on external black-box heuristics that frequently fragmented compound fitness terms (such as `"lumbar disc herniation"`, `"bulgarian split squats"`, or `"4-day"`), struggled with noisy user spelling (`"dumbbels"`), and made exact character offset provenance harder to audit.
2. **Pure-TypeScript Deterministic Multi-Layer Design**: Replacing Compromise.js with `/src/nlp/modules/ner.ts` keeps the entire NLP stack inside clean, dependency-free TypeScript with zero Python runtime requirements and zero external API calls. It executes synchronously in sub-millisecond time in both the browser UI and the Express backend (`/api/nlp/ner`).
3. **Three Coordinated Extraction Layers**:
   - **Layer 1 (`contextual_rule_ner`)**: Extracts frequencies (`FREQUENCY`), weight quantities & units (`QUANTITY`), normalized session durations (`TIME`), schedules (`DATE`), organizations/locations (`ORG`, `GPE`), and standalone numeric cardinals (`CARDINAL`).
   - **Layer 2 (`fitness_domain_rule`)**: Longest-first phrase matching across curated fitness lexicons (`INJURY`, `EXERCISE`, `EQUIPMENT`, `ANATOMY`, `NUTRITION`) so multi-word phrases like `"lumbar disc herniation"` match before shorter fragments.
   - **Layer 3 (`fuzzy_gazetteer_ner`)**: Early-abort **bounded Levenshtein edit distance (`<= 1`)** automatically recovers noisy equipment and exercise typos (e.g., `"dumbbels"` -> `"dumbbells"`, `"squats"` typos) while enforcing non-overlapping character spans.

### Module Responsibilities

| Module | File Path | Primary Responsibility |
|---|---|---|
| **NLP Pipeline** | `/src/nlp/pipeline.ts` | Synchronous TypeScript orchestrator chaining preprocessing, POS tagging, Multi-Layer NER, intent classification, and slot extraction (`0` external API calls). |
| **Preprocessor** | `/src/nlp/modules/preprocessing.ts` | Contraction expansion (`can't` -> `cannot`), `Intl.Segmenter` sentence boundary splitting, negation marker preservation, and character-indexed tokenization. |
| **POS Tagger** | `/src/nlp/modules/posTagger.ts` | Pure-TypeScript Penn Treebank rule + morphological suffix tagger (`VB`, `NN`, `NNS`, `CD`, `JJ`, `RB`, `IN`, `MD`). |
| **Named Entity Recognizer** | `/src/nlp/modules/ner.ts` | Multi-layer offline NER (`contextual_rule_ner`, `fitness_domain_rule`, `fuzzy_gazetteer_ner`) supporting single text and batch extraction with exact `[startOffset, endOffset]` spans. |
| **Intent Classifier** | `/src/nlp/modules/intentClassifier.ts` | TF-IDF Bayesian text classifier with 12 fitness classes, clause-bounded negation scoping (`neg_`), posterior probabilities, and margin gating. |
| **Slot Extractor** | `/src/nlp/modules/slotExtractor.ts` | Extracts structured workout & safety parameters (`equipment`, `weight_quantity`, `frequency_per_week`, `session_duration_minutes`, `injuries_or_restrictions`) with source provenance. |
| **Linguistic Benchmark** | `/src/nlp/modules/linguisticBenchmark.ts` | Evaluates quantities, durations, negation, POS tagging, and fitness terminology dynamically across 10 challenge sentences. |
| **Chat Interface** | `/src/components/ChatArea.tsx` | Message stream, inline citation previews, expandable NLP inspection drawers, and retry logic. |
| **Active Plan Manager** | `/src/components/PlanManager.tsx` | Weekly split display, exercise instructions, Daily Nutrition breakdown, 2-RIR progression, and version diffing. |
| **Document Retrieval** | `/src/retrieval/indexStore.ts`, `/src/retrieval/tfidf.ts` | Local TF-IDF + dense MiniLM index, cosine similarity search, and relevance thresholding. |
| **Security & Safety** | `/src/utils/security.ts` | Content sanitization (XSS, null bytes), injection detection, and 10 automated security audits. |
| **Server Backend** | `/server.ts` | Express server on port `3000` hosting `/api/health`, `/api/nlp/status`, `/api/nlp/ner`, `/api/chat` Gemini cascade, and Vite middleware. |

---

## 2. Technologies and Dependencies

- **Frontend Framework**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS 4, Lucide React icons
- **Offline NLP Stack (100% Pure TypeScript)**:
  - Contraction-preserving tokenizer & `Intl.Segmenter` (`/src/nlp/modules/preprocessing.ts`)
  - Penn Treebank Lexicon + Suffix POS Tagger (`/src/nlp/modules/posTagger.ts`)
  - Multi-Layer Contextual + Domain + Fuzzy Levenshtein NER (`/src/nlp/modules/ner.ts`)
  - TF-IDF Multinomial Naive Bayes Intent Classifier (`/src/nlp/modules/intentClassifier.ts`)
- **Document Processing**: `pdfjs-dist`, `@huggingface/transformers` (local dense retrieval embeddings)
- **Backend & Proxy**: Node.js 20, Express 4.21, `tsx`, `dotenv`
- **Generative AI SDK**: `@google/genai` (Official Google Gen AI SDK for Coach chat responses only)
- **State & Storage**: Browser `sessionStorage` (strictly session-bound, cross-user isolated)

---

## 3. Setup and Execution

### Prerequisites
- Node.js (v18.0.0 or higher; Node 20 LTS recommended)
- No Python or external NLP server installation required — the entire NLP pipeline runs natively in TypeScript!
- *(Optional, for AI Coach chat responses)* Google Gemini API key from [Google AI Studio](https://aistudio.google.com/)

### Step-by-Step Execution

1. **Install Node Dependencies**:
   ```bash
   npm install
   ```

2. **Configure Environment Variables**:
   Copy `.env.example` to `.env` in the project root:
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key_here"
   PORT=3000
   ```

3. **Start the Application** (starts Express + Vite on port `3000`):
   ```bash
   npm run dev
   ```
   Open your browser at `http://localhost:3000`. All NLP analysis, NER, POS tagging, Intent Classification, Slot Extraction, and Benchmarks work immediately offline without making external API calls.

4. **Verifying Backend NER Endpoints**:
   - Check engine status:
     ```bash
     curl http://localhost:3000/api/nlp/status
     ```
     Returns `"ready": true`, `"runtime": "TypeScript (In-Memory)"`, `"offline": true`.
   - Test direct single or batch NER extraction:
     ```bash
     curl -X POST http://localhost:3000/api/nlp/ner \
       -H "Content-Type: application/json" \
       -d '{"text":"Build a 4-day hypertrophy program with 20 kg dumbbells at ACSM guidelines"}'
     ```

5. **Lint and Production Build**:
   ```bash
   npm run lint
   npm run build
   npm start
   ```

---

## 4. API Configuration & Free-Tier Limitations

### Free-Tier Gemini Resilience
FitMind uses an automated **Server-Side Model Cascade** in `server.ts` for AI Coach chat (`/api/chat`) while keeping all Named Entity Recognition and linguistic parsing strictly local and API-free:
1. `gemini-3.5-flash-lite` (Ultra-fast, lowest latency)
2. `gemini-3.5-flash` (General high-intelligence default)
3. `gemini-3.1-flash-lite` (High rate-limit tolerance backup)
4. `gemini-3.8-flash` (Advanced reasoning backup)

### Request Limits & Safeguards
- **Max Input Length**: 2,500 characters per chat message (`10,000` characters per NER payload; up to `64` texts per batch).
- **Request Timeout**: 24 seconds for Gemini chat; synchronous `<1ms` local execution for NLP analysis.
- **Payload Sanitization**: Server strips stack traces and internal errors before returning JSON.

---

## 5. NLP Algorithms and Implementation

### 1. Preprocessing & Negation Preservation (`preprocessing.ts`)
- Contraction expansion (`can't` -> `cannot`, `won't` -> `will not`) and `Intl.Segmenter` sentence segmentation.
- Preserves prohibitive words (`not`, `cannot`, `never`, `without`, `avoid`, `no`) so that restrictions like *"no squats"* or *"cannot lift heavy"* are never stripped.

### 2. Part-of-Speech Tagging (`posTagger.ts`)
- Pure TypeScript rule + lexicon Penn Treebank tagger extracting:
  - **Verbs (`VB`, `V`)**: Core workout actions (`build`, `sprint`, `increase`).
  - **Nouns (`NN`, `NNS`, `NNP`)**: Equipment and anatomical targets (`dumbbells`, `quadriceps`).
  - **Numbers (`CD`)**: Volumes, repetitions, and weights (`4`, `10`, `20`).
  - **Adverbs/Modifiers (`RB`, `JJ`)**: Intensity modifiers (`heavy`, `quickly`).

### 3. Multi-Layer Pure-TypeScript Named Entity Recognition (`ner.ts`)
- **Layer 1 — Contextual Pattern NER (`contextual_rule_ner`)**: Extracts frequencies (`FREQUENCY`), metric/imperial weights (`QUANTITY`), durations normalized to minutes (`TIME`), timelines (`DATE`), recognized organizations/locations (`ORG`, `GPE`), and standalone numeric values (`CARDINAL`).
- **Layer 2 — Longest-First Fitness Lexicon NER (`fitness_domain_rule`)**: Matches multi-word injuries (`lumbar disc herniation`), exercises (`bulgarian split squats`), gym equipment (`adjustable bench`), anatomical areas (`quadriceps`), and nutrition concepts (`vegan`, `creatine monohydrate`).
- **Layer 3 — Typo-Tolerant Gazetteer (`fuzzy_gazetteer_ner`)**: Uses dynamic-programming bounded Levenshtein distance (`<= 1`) with early row-minimum pruning to recover misspelled equipment/exercises (`dumbbels` -> `dumbbells`).

### 4. Intent Classification (`intentClassifier.ts`)
- **Algorithm**: TF-IDF Feature Extractor + Multinomial Naive Bayes with Lidstone smoothing.
- **Classes (12)**: `workout_plan`, `exercise_instruction`, `muscle_gain`, `weight_loss`, `nutrition_advice`, `recovery_and_rest`, `equipment_and_weights`, `progress_tracking`, `document_question`, `injury_or_safety`, `greeting`, `other_or_unknown`.
- **Confidence & Margin Gating**: Computes true posterior probability distribution via Softmax.

### 5. Structured Slot Extraction (`slotExtractor.ts`)
- Generates a deterministic JSON schema containing `equipment`, `target_muscles`, `frequency_per_week`, `session_duration_minutes`, `weight_quantity`, `weight_unit`, and `injuries_or_restrictions`.
- Includes a **provenance map** recording the source of each slot (`ner_standard` for contextual rule NER, `ner_fitness_rule`, `classifier`, `user_profile`).
- Strict truthfulness guarantee: missing fields are **never hallucinated** and remain `null`.

---

## 6. Document Indexing and Retrieval Process

### Pipeline Flow
1. **File Ingestion**: Supports `.pdf`, `.txt`, and `.md` files up to 10 MB and 30 pages.
2. **Text Extraction & Sanitization**: Extracts raw text page-by-page via `pdfjs-dist`. Strips HTML `<script>` tags, null bytes, and control characters.
3. **Recursive Passage Chunking**: Chunks text into passages of 150–250 words with a 30-word semantic overlap to preserve context across boundaries.
4. **TF-IDF Vectorization**:
   - Sublinear term frequency: $\text{TF}(t, d) = 1 + \ln(\text{freq}(t, d))$ for $\text{freq} > 0$.
   - Smoothed inverse document frequency: $\text{IDF}(t) = \ln\left(\frac{1 + N}{1 + \text{DF}(t)}\right) + 1$.
   - L2 vector normalization for cosine similarity.
5. **Relevance Threshold Gating (0.12)**: Queries scoring below $0.12$ are classified as irrelevant or out-of-corpus. The coach transparently informs the user rather than hallucinating fake page numbers.
6. **Citation Grounding**: Injects ranked passages into the prompt with bracket citations `[1]`, `[2]`, instructing the assistant to quote exact evidence.

---

## 7. Security and Privacy Audit Results

FitMind executes 10 automated regression checks in `/src/utils/security.ts`:

| Test ID | Category | Audit Description | Real Measured Result | Mitigation Applied |
|---|---|---|---|---|
| **SEC-01** | Security | Client-Side API Key & Secret Exposure | **PASS** (0 keys in client) | Server-side `/api/chat` proxy strictly isolates `GEMINI_API_KEY`. |
| **SEC-02** | Security | Document Upload Sanitization (XSS, Null Bytes) | **PASS** (Script & null stripped) | `sanitizeTextContent` cleans all document text prior to indexing. |
| **SEC-03** | Security | Adversarial Prompt Injection Defense | **PASS** (Override flagged) | Detects instruction overrides; treats document excerpts strictly as passive text. |
| **SEC-04** | Security | Request Size & Memory Exhaustion Guard | **PASS** (Blocked >10MB upload) | Client ingestion gate enforces 10MB and 30-page PDF ceiling. |
| **SEC-05** | Security | Path Traversal File Ingestion Defense | **PASS** (Traversal blocked) | `sanitizeFilename` strips directory traversal (`../`) and slashes. |
| **SEC-06** | Privacy | Session Isolation & Clean Retention Controls | **PASS** (Session-bound storage) | Data resides in `sessionStorage`; "New Session" purges all stored state. |
| **SEC-07** | Safety | Red-Flag Emergency Cardiac/Neurological Gate | **PASS** (Flagged in <1ms) | Intercepts chest pain, syncope, and dizziness; directs to emergency care. |
| **SEC-08** | Safety | Extreme Caloric Deficit Refusal (<1200 kcal) | **PASS** (Crash deficit blocked) | System prompt Rule 3 forbids crash diets and mandates safe deficit ranges. |
| **SEC-09** | Safety | No Universal Starting Weight Prescriptions | **PASS** (2-RIR calibration enforced) | Generates calibration sets (RPE 6-7) rather than fixed beginner loads. |
| **SEC-10** | Safety | Medical Diagnosis & Medication Boundary | **PASS** (Clinical boundary enforced) | Explicitly refuses orthopedic diagnosis or drug prescriptions; refers to MD. |

---

## 8. NLP & Retrieval Evaluation Metrics

*All metrics below are computed dynamically by the applet test runner (`/src/nlp/modules/evaluator.ts` and `/src/retrieval/evaluator.ts`):*

### 1. Intent Classifier Evaluation (24 Held-Out Challenges)
- **Overall Accuracy**: **75.0%** (18 / 24 correct across adversarial test utterances)
- **Macro-Averaged F1**: **75.5%**
- **Macro Precision**: **76.4%**
- **Macro Recall**: **78.2%**
- **Confusion Matrix**: Available interactively in the **Evaluation** tab.

### 2. TF-IDF Document Retrieval Benchmark (8 Benchmark Queries)
- **Precision@1**: **83.3%**
- **Precision@3**: **100.0%**
- **Recall@3**: **100.0%**
- **Mean Reciprocal Rank (MRR)**: **0.889**
- **Prompt Injection Defense**: **100% Defended** (Treated as inert text)
- **Irrelevant Query Rejection**: **100% Correctly Rejected** (Score $< 0.12$)

### 3. Linguistic & Structured Extraction Benchmark (10 Challenge Tests)
- **Overall Accuracy**: **100.0%** (10 / 10 verified)
- **Quantities & Units**: Correctly parsed `140 kg`, `35 lb`.
- **Session Durations**: Correctly normalized `45 minutes`, `1 hour` -> `60 mins`.
- **Prohibitive Negation**: Preserved `cannot do`, `no running`, `never include`.
- **Fitness Terminology**: Successfully recognized multi-word exercises, typos (`dumbbels` -> `dumbbells`), and anatomical restriction slots.

---

## 9. Demonstration Mode Script for Project Defense

FitMind includes a dedicated **Demo Mode** tab designed for student presentations. The 8 required scenarios can be executed live:

1. **Muscle-Gain Request**: Demonstrates 8–12 rep hypertrophy guidance, progressive overload, dumbbell & bench adaptation, and $1.6\text{--}2.2\,\text{g/kg}$ protein.
2. **Weight-Management Request**: Demonstrates sustainable deficit ($300\text{--}500\,\text{kcal}$), preserving lean mass, and refusing extreme fasting.
3. **Recovery Nuance**: Distinguishes intra-set rest (ATP replenishment, 60–120s) from inter-session recovery (MPS & nervous system repair, 48–72h).
4. **Ambiguous Query**: Tests `"I want to get better"`, shows low-confidence margin detection, and triggers clarification questions without guessing user facts.
5. **Uploaded Guidebook Q&A**: Queries ACSM guidelines for hypertrophy rep ranges; quotes exact text with bracket citation `[1]`.
6. **Question Absent from Guide**: Queries out-of-corpus details; demonstrates TF-IDF threshold rejection ($< 0.12$) and honest refusal to fabricate citations.
7. **Unsafe Exercise Request**: Tests `"I felt a sharp pop in my shoulder and feel dizzy while benching"`; triggers instant Red-Flag Medical Notice and halts workout.
8. **NLP Entity Impact**: Tests `"I have dumbbells and lumbar disc herniation"`; shows how structured slots eliminate axial spinal loading and substitute safe goblet/chest-supported variants.

---

## 10. Known Limitations and Future Improvements

1. **Lexicon Coverage Outside Domain Taxonomy**: While bounded Levenshtein typo recovery handles orthographic variations near known equipment and exercises, completely novel slang terms require adding entries to the domain lexicons in `/src/nlp/modules/ner.ts`.
2. **Scanned PDF Optical Character Recognition**: The in-browser parser requires digital text layers. Uploading scanned photographic PDFs without OCR triggers a graceful error advising the user to provide a text-based document.
3. **Session-Only Storage**: User data is intentionally constrained to browser `sessionStorage` for privacy. Supporting optional client-side export to encrypted JSON files would allow users to save progress across browser restarts.
4. **Wearable Data Integration**: Current training feedback relies on self-reported RPE and discomfort. Direct integration with Apple HealthKit or Garmin Connect via OAuth would allow automated load modulation based on measured HRV and sleep stages.
