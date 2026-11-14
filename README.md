# FitMind — Evidence-Informed NLP Fitness and Wellness Assistant

**FitMind** is an end-to-end, scientifically grounded, explainable fitness and wellness coaching application built **100% in TypeScript**. It combines:
1. **Interactive Conversational Coaching**: Evidence-based exercise programming, progressive overload, injury-aware movement substitutions, and nutrition principles.
2. **Offline NLP Pipeline (Zero External API Calls)**: Negation-preserving preprocessing (`Intl.Segmenter`), **Compromise.js Part-of-Speech (POS) tagging** mapped to Penn Treebank tags, **Compromise.js Named Entity Recognition (`compromise`)** layered with fitness domain lexicons and bounded Levenshtein typo recovery, **384-d `Xenova/all-MiniLM-L6-v2` Sentence Embedding + Cosine Similarity / Softmax Linear Head** intent classification (`24/24` held-out accuracy), and structured slot extraction with provenance tracking.
3. **Persistent SQLite + `sqlite-vec` Textbook RAG Engine**: Server-side multi-hundred-page PDF/TXT/MD extraction (`pdfjs-dist`, up to 100 MB / 2,000 pages per textbook), overlapping passage chunking, local `Xenova/all-MiniLM-L6-v2` 384-d vectorization persisted on disk (`data/fitmind_vectors.db`), cosine KNN search, side-by-side TF-IDF comparison, and bracketed citation grounding in Gemini chat.
4. **Adaptive Plan Manager & Version Diffing**: Multi-session weekly workout routines, progression guidelines (2-RIR calibration, no fixed universal beginner loads), and automated version diffing when goals or constraints change.
5. **Quality Assurance, Security & Demonstration Suite**: Live evaluation dashboards with un-hardcoded metrics (Intent Accuracy, Confusion Matrix, Macro-F1, Precision@k, Recall@k, MRR), 10 automated security & safety audits, and 8 interactive student defense presentation scenarios.

---

## 1. System Architecture

### Architectural Overview

```mermaid
flowchart TD
    subgraph Client ["Client Browser (React + TypeScript)"]
        UI["User Interface (Chat, Plan, NLP Lab, Library, Test Suite, Demo)"]
        Store["Session State (sessionStorage: Profile, Plan, Chat)"]
        
        subgraph NLP_Frontend ["Offline Linguistic Layer"]
            Prep["1. Preprocessor (Intl.Segmenter + Negation Preservation)"]
            POS["2. POS Tagger (Compromise.js Statistical/Lexicon Tagger -> PTB)"]
            NER["3. NER Engine (Compromise.js NER + Domain Lexicons + Typo Recovery)"]
            Slots["5. Slot Extractor (Structured JSON + Provenance)"]
        end
    end

    subgraph Server ["TypeScript Backend (Node.js + Express on :3000)"]
        IntentRoute["4. /api/nlp/intent (Xenova/all-MiniLM-L6-v2 384-d Cosine + Softmax Head)"]
        RagIngest["/api/rag/upload (pdfjs-dist 2,000-page parser -> MiniLM Batch Embedder)"]
        VectorDB[("SQLite + sqlite-vec (data/fitmind_vectors.db)")]
        RagSearch["/api/rag/search (sqlite-vec Cosine KNN + TF-IDF Dual Search)"]
        ChatRoute["/api/chat Proxy + Auto-RAG Grounding"]
        SecFilter["Safety Filter & Red-Flag Emergency Scanner"]
        ModelCascade["Gemini Model Cascade (for Coach Chat only)"]
    end

    UI --> Prep --> POS --> NER --> IntentRoute --> Slots --> UI
    UI --> RagIngest --> VectorDB
    UI --> RagSearch --> VectorDB
    UI --> ChatRoute --> RagSearch --> SecFilter --> ModelCascade --> ChatRoute --> UI
```

### Module Responsibilities

| Module | File Path | Primary Responsibility |
|---|---|---|
| **NLP Pipeline** | `/src/nlp/pipeline.ts` | Orchestrates `analyzeTextAsync`: preprocessing, Compromise.js POS & NER, MiniLM-L6-v2 intent classification (`/api/nlp/intent`), and slot extraction (`0` external NLP APIs). |
| **Local ONNX Embedder** | `/src/server/localEmbedder.ts` | Singleton `Xenova/all-MiniLM-L6-v2` (`q8`) ONNX embedder generating normalized 384-d vectors in ~5–15 ms on cached weights. |
| **Semantic Intent Scorer** | `/src/nlp/modules/semanticIntentScorer.ts` | Scores 384-d query vectors against 12 class centroids, nearest prototypes, and a regularized Softmax linear head with OOV domain gating. |
| **Compromise Lexicon Setup** | `/src/nlp/modules/compromiseSetup.ts` | Registers fitness acronyms (`WHO`, `ACSM`, `NSCA`) and domain verbs (`sprint`, `deadlift`, `squat`) once inside Compromise.js via `nlp.extend(...)`. |
| **Preprocessor** | `/src/nlp/modules/preprocessing.ts` | Contraction expansion (`can't` -> `cannot`), `Intl.Segmenter` sentence boundary splitting, negation marker preservation, and character-indexed tokenization. |
| **POS Tagger** | `/src/nlp/modules/posTagger.ts` | Uses **Compromise.js** (`nlp(text).json({ terms: true })`) to classify arbitrary English tokens dynamically and maps tags to Penn Treebank codes (`VB`, `VBD`, `VBG`, `NN`, `NNS`, `NNP`, `CD`, `JJ`, `RB`, `IN`, `MD`). |
| **Named Entity Recognizer** | `/src/nlp/modules/ner.ts` | Uses **Compromise.js** (`#Value #Unit`, `#Value #Duration`, `#Date`, `.people()`, `.organizations()`, `.places()`, `.values()`) layered with longest-first fitness lexicons and bounded Levenshtein (`<= 1`) typo recovery. |
| **Slot Extractor** | `/src/nlp/modules/slotExtractor.ts` | Extracts structured workout & safety parameters (`equipment`, `weight_quantity`, `frequency_per_week`, `session_duration_minutes`, `injuries_or_restrictions`) with source provenance. |
| **SQLite Vector Store** | `/src/server/vectorStore.ts` | Persistent `better-sqlite3` + `sqlite-vec` database (`data/fitmind_vectors.db`) supporting up to 100 MB / 2,000-page textbooks, starting empty (`0` docs) by default, and dual cosine KNN + TF-IDF search. |
| **Security & Safety** | `/src/utils/security.ts` | Content sanitization (XSS, null bytes), prompt injection detection, red-flag medical checks, and 10 automated security audits. |
| **Server Backend** | `/server.ts` | Express server on port `3000` hosting `/api/nlp/intent`, `/api/nlp/ner`, `/api/rag/*` SQLite vector endpoints, `/api/chat` Gemini cascade, and Vite middleware. |

---

## 2. Technologies and Dependencies

- **Frontend Framework**: React 19, TypeScript, Vite 8
- **Styling**: Tailwind CSS 4, Lucide React icons
- **Offline NLP Stack (Zero External NLP API Calls)**:
  - **`@huggingface/transformers` (`Xenova/all-MiniLM-L6-v2`)**: 384-d local ONNX sentence embeddings powering both **Intent Classification** (`semanticIntentScorer.ts`) and **Textbooks RAG Vectorization** (`vectorStore.ts`)
  - **`compromise` (Compromise.js)**: Built-in English lexicon (~14,000+ words) and rule/morphological tagger powering **POS Tagging** (`/src/nlp/modules/posTagger.ts`) and **Named Entity Recognition** (`/src/nlp/modules/ner.ts`)
  - Contraction-preserving tokenizer & `Intl.Segmenter` (`/src/nlp/modules/preprocessing.ts`)
- **Persistent Vector Database**: **`better-sqlite3` + `sqlite-vec`** (`vec0` virtual table with `distance_metric=cosine`) persisted in `data/fitmind_vectors.db`
- **Document Parsing & Upload**: `pdfjs-dist` (`pdfjs-dist/legacy/build/pdf.mjs`), `multer` (multipart upload up to 100 MB / 2,000 pages)
- **Backend & Proxy**: Node.js 22, Express 4.21, `tsx`, `dotenv`
- **Generative AI SDK**: `@google/genai` (Official Google Gen AI SDK for grounded Coach chat responses only)
- **State & Storage**: Browser `sessionStorage` (profile, chat, workout plan) + local disk SQLite (`fitmind_vectors.db`) for textbooks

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

### 4. Sentence Embedding Intent Classification (`semanticIntentScorer.ts` + `intentClassifier.ts`)
- **Algorithm**: Local ONNX `Xenova/all-MiniLM-L6-v2` (384-d unit embeddings) combined with class centroids, nearest-prototype cosine similarity, and a regularized Softmax Linear Head (`src/nlp/data/intentEmbeddings.json`). Achieves `24 / 24` (`100%`) accuracy on the held-out evaluation benchmark and generalizes naturally to synonyms/paraphrases (e.g., *"how do I shed belly weight?"* -> `weight_loss`).
- **Classes (12)**: `workout_plan`, `exercise_instruction`, `muscle_gain`, `weight_loss`, `nutrition_advice`, `recovery_and_rest`, `equipment_and_weights`, `progress_tracking`, `document_question`, `injury_or_safety`, `greeting`, `other_or_unknown`.
- **Confidence & OOV Domain Gating**: Flags low-confidence queries (`top prob < 0.28` or `margin < 0.06`) and rejects out-of-domain queries cleanly (`maxFitnessCosine < 0.30`).

### 5. Structured Slot Extraction (`slotExtractor.ts`)
- Generates a deterministic JSON schema containing `equipment`, `target_muscles`, `frequency_per_week`, `session_duration_minutes`, `weight_quantity`, `weight_unit`, and `injuries_or_restrictions`.
- Includes a **provenance map** recording whether each field came from Compromise standard NER (`ner_standard`), fitness lexicon rules (`ner_fitness_rule`), `classifier`, or `user_profile`.

---

## 6. Persistent SQLite + `sqlite-vec` RAG, Security & Evaluation
- **Textbook Indexing (`src/server/vectorStore.ts`)**: Supports `.pdf`, `.txt`, and `.md` up to `100 MB` / `2,000 pages` per file; starts cleanly empty (`0` docs) until textbooks are uploaded or samples loaded; 180-word overlapping passage chunking; local `Xenova/all-MiniLM-L6-v2` embeddings persisted in `SQLite + sqlite-vec` (`vec0` cosine KNN) with side-by-side TF-IDF comparison in the Library tab.
- **Security Audits (`SEC-01` – `SEC-10`)**: Validates XSS sanitization, prompt injection defense, red-flag emergency medical interception, 100 MB upload guard, and local data controls.
- **Evaluations**: `10 / 10` (`100%`) Linguistic Extraction benchmark accuracy and `24 / 24` (`100%`) held-out MiniLM Intent Classification accuracy.
