# FitMind — Evidence-Informed NLP Fitness and Wellness Assistant

**FitMind** is an end-to-end, scientifically grounded, explainable fitness and wellness coaching application built **100% in TypeScript**. It combines:
1. **Interactive Conversational Coaching**: Evidence-based exercise programming, progressive overload, injury-aware movement substitutions, and nutrition principles.
2. **Offline TypeScript + Compromise.js NLP Pipeline (Zero External API Calls)**: Negation-preserving preprocessing (`Intl.Segmenter`), **Compromise.js Part-of-Speech (POS) tagging** mapped to Penn Treebank tags, **Compromise.js Named Entity Recognition (`compromise`)** layered with fitness domain lexicons and bounded Levenshtein typo recovery, TF-IDF Multinomial Naive Bayes intent classification with Lidstone smoothing, and structured slot extraction with provenance tracking.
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
        
        subgraph NLP_Frontend ["TypeScript + Compromise.js Offline NLP Pipeline"]
            Prep["1. Preprocessor (Intl.Segmenter + Negation Preservation)"]
            POS["2. POS Tagger (Compromise.js Statistical/Lexicon Tagger -> PTB)"]
            NER["3. NER Engine (Compromise.js NER + Domain Lexicons + Typo Recovery)"]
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
        NlpRoute["/api/nlp/ner & /api/nlp/status (Compromise.js NER Engine)"]
        ChatRoute["/api/chat Proxy Endpoint"]
        SecFilter["Safety Filter & Red-Flag Emergency Scanner"]
        ModelCascade["Gemini Model Cascade (for Coach Chat only)"]
    end

    UI --> Prep --> POS --> NER --> Intent --> Slots --> UI
    UI --> ChatRoute --> SecFilter --> ModelCascade --> ChatRoute --> UI
```

### Module Responsibilities

| Module | File Path | Primary Responsibility |
|---|---|---|
| **NLP Pipeline** | `/src/nlp/pipeline.ts` | Synchronous TypeScript orchestrator chaining preprocessing, Compromise.js POS tagging, Compromise.js NER, intent classification, and slot extraction (`0` external API calls). |
| **Compromise Lexicon Setup** | `/src/nlp/modules/compromiseSetup.ts` | Registers fitness acronyms (`WHO`, `ACSM`, `NSCA`) and domain verbs (`sprint`, `deadlift`, `squat`) once inside Compromise.js via `nlp.extend(...)`. |
| **Preprocessor** | `/src/nlp/modules/preprocessing.ts` | Contraction expansion (`can't` -> `cannot`), `Intl.Segmenter` sentence boundary splitting, negation marker preservation, and character-indexed tokenization. |
| **POS Tagger** | `/src/nlp/modules/posTagger.ts` | Uses **Compromise.js** (`nlp(text).json({ terms: true })`) to classify arbitrary English tokens dynamically and maps tags to Penn Treebank codes (`VB`, `VBD`, `VBG`, `NN`, `NNS`, `NNP`, `CD`, `JJ`, `RB`, `IN`, `MD`). |
| **Named Entity Recognizer** | `/src/nlp/modules/ner.ts` | Uses **Compromise.js** (`#Value #Unit`, `#Value #Duration`, `#Date`, `.people()`, `.organizations()`, `.places()`, `.values()`) layered with longest-first fitness lexicons and bounded Levenshtein (`<= 1`) typo recovery. |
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
- **Offline NLP Stack (TypeScript + Compromise.js)**:
  - **`compromise` (Compromise.js)**: Built-in English lexicon (~14,000+ words) and rule/morphological tagger powering both **POS Tagging** (`/src/nlp/modules/posTagger.ts`) and **Named Entity Recognition** (`/src/nlp/modules/ner.ts`)
  - Contraction-preserving tokenizer & `Intl.Segmenter` (`/src/nlp/modules/preprocessing.ts`)
  - TF-IDF Multinomial Naive Bayes Intent Classifier (`/src/nlp/modules/intentClassifier.ts`)
- **Document Processing**: `pdfjs-dist`, `@huggingface/transformers` (local dense retrieval embeddings)
- **Backend & Proxy**: Node.js 20, Express 4.21, `tsx`, `dotenv`
- **Generative AI SDK**: `@google/genai` (Official Google Gen AI SDK for Coach chat responses only)
- **State & Storage**: Browser `sessionStorage` (strictly session-bound, cross-user isolated)

---

## 3. Setup and Execution

### Prerequisites
- Node.js (v18.0.0 or higher; Node 20 LTS recommended)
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
   Open your browser at `http://localhost:3000`. All NLP analysis, Compromise.js NER, Compromise.js POS tagging, Intent Classification, Slot Extraction, and Benchmarks execute locally in TypeScript without external NLP API calls.

4. **Verifying Backend NER Endpoints**:
   ```bash
   curl http://localhost:3000/api/nlp/status
   curl -X POST http://localhost:3000/api/nlp/ner \
     -H "Content-Type: application/json" \
     -d '{"text":"Build a 4-day hypertrophy program with 20 kg dumbbells at ACSM in Paris"}'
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
FitMind uses an automated **Server-Side Model Cascade** in `server.ts` for AI Coach chat (`/api/chat`) while keeping all Named Entity Recognition, POS tagging, and linguistic parsing strictly local and API-free:
1. `gemini-3.5-flash-lite` (Ultra-fast, lowest latency)
2. `gemini-3.5-flash` (General high-intelligence default)
3. `gemini-3.1-flash-lite` (High rate-limit tolerance backup)
4. `gemini-3.8-flash` (Advanced reasoning backup)

### Request Limits & Safeguards
- **Max Input Length**: 2,500 characters per chat message (`10,000` characters per NER payload; up to `64` texts per batch).
- **Request Timeout**: 24 seconds for Gemini chat; synchronous `< 2 ms` local execution for NLP analysis.
- **Payload Sanitization**: Server strips stack traces and internal errors before returning JSON.

---

## 5. NLP Algorithms and Implementation

### 1. Preprocessing & Negation Preservation (`preprocessing.ts`)
- Contraction expansion (`can't` -> `cannot`, `won't` -> `will not`) and `Intl.Segmenter` sentence segmentation.
- Preserves prohibitive words (`not`, `cannot`, `never`, `without`, `avoid`, `no`) so that restrictions like *"no squats"* or *"cannot lift heavy"* are never stripped.

### 2. Compromise.js Part-of-Speech Tagging (`posTagger.ts`)
- Uses `compromise` (`nlp(text).json({ terms: true })`) with domain extensions in `compromiseSetup.ts` rather than searching hardcoded word arrays.
- Maps Compromise's grammatical tags (`Verb`, `PastTense`, `Gerund`, `Modal`, `Noun`, `Plural`, `ProperNoun`, `Unit`, `Value`, `Adjective`, `Adverb`, `Preposition`, `Determiner`, `Conjunction`, `Pronoun`) into Penn Treebank labels (`VB`, `VBD`, `VBG`, `MD`, `NN`, `NNS`, `NNP`, `CD`, `JJ`, `RB`, `IN`, `DT`, `CC`, `PRP`).

### 3. Compromise.js Named Entity Recognition (`ner.ts`)
- **Layer 1 — Compromise.js Standard NER (`compromise_ner`)**: Uses Compromise matchers `#Value (day|days)`, `#Value #Unit`, `#Value #Duration`, `#Date`, `.people()`, `.organizations()`, `.places()`, and `.values()` with exact trimmed character offsets (`{ offset: true }`).
- **Layer 2 — Longest-First Fitness Domain Lexicons (`fitness_domain_rule`)**: Captures multi-word injuries (`lumbar disc herniation`), exercises (`bulgarian split squats`), equipment (`adjustable bench`), muscles (`quadriceps`), and nutrition items (`vegan`, `creatine monohydrate`).
- **Layer 3 — Typo-Tolerant Fuzzy Gazetteer (`fuzzy_gazetteer_ner`)**: Bounded Levenshtein edit distance (`<= 1`) recovers misspelled equipment and exercise terms (e.g., `"dumbbels"` -> `"dumbbells"`).

### 4. Intent Classification (`intentClassifier.ts`)
- **Algorithm**: TF-IDF Feature Extractor + Multinomial Naive Bayes with Lidstone smoothing (`alpha = 0.5`).
- **Classes (12)**: `workout_plan`, `exercise_instruction`, `muscle_gain`, `weight_loss`, `nutrition_advice`, `recovery_and_rest`, `equipment_and_weights`, `progress_tracking`, `document_question`, `injury_or_safety`, `greeting`, `other_or_unknown`.
- **Confidence & Margin Gating**: Computes true posterior probability distribution via Softmax.

### 5. Structured Slot Extraction (`slotExtractor.ts`)
- Generates a deterministic JSON schema containing `equipment`, `target_muscles`, `frequency_per_week`, `session_duration_minutes`, `weight_quantity`, `weight_unit`, and `injuries_or_restrictions`.
- Includes a **provenance map** recording whether each field came from Compromise standard NER (`ner_standard`), fitness lexicon rules (`ner_fitness_rule`), `classifier`, or `user_profile`.

---

## 6. Document Indexing and Retrieval, Security & Evaluation
- **Document Indexing (`src/retrieval/`)**: Supports `.pdf`, `.txt`, and `.md` up to 10 MB; recursive 150–250 word chunking; Sublinear TF-IDF cosine ranking (gated at `0.12`) + local MiniLM dense embeddings (`all-MiniLM-L6-v2`).
- **Security Audits (`SEC-01` – `SEC-10`)**: Validates XSS sanitization, prompt injection defense, red-flag emergency medical interception, and session isolation.
- **Evaluations**: `10 / 10` (`100%`) Linguistic Extraction benchmark accuracy and dynamic 24-query Intent Classification confusion matrix & F1 metrics.
