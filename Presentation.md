# FitMind Capstone Project — Codebase Presentation & Architecture Manual

This manual provides a comprehensive, file-by-file breakdown of the FitMind codebase. It is specifically structured for your **NLP Capstone Project Presentation**, focusing heavily on backend architecture, natural language processing (NLP) pipelines, hybrid retrieval-augmented generation (RAG), and key code snippets you can readily explain when questioned by your professor.

---

## 1. Executive Architecture Overview

FitMind is built as a **Full-Stack Single Page Application (SPA)** with a modular TypeScript architecture:
- **Frontend**: React 18, Vite, Tailwind CSS, Lucide icons. Operates on a responsive `1360px` max-width editorial layout designed for optimal laptop presentation.
- **Backend**: Node.js & Express (`/server.ts`), acting as a secure server-side proxy handling API routing, conversation history sanitization, safety guardrails, and model cascade orchestration via `@google/genai`.
- **NLP & RAG Engine**: Pure TypeScript NLP feature extraction pipeline (`/src/nlp/`) and hybrid retrieval engine (`/src/retrieval/`) combining TF-IDF cosine similarity with client-side dense embeddings (`all-MiniLM-L6-v2` via Transformers.js).

---

## 2. Detailed File Breakdown (Backend & NLP Focus)

### A. Backend & Server (`/server.ts`)
* **Purpose**: Serves the Express backend API (`/api/chat`, `/api/health`), mounts Vite middleware in development mode, manages system instructions, enforces safety guardrails (red-flag medical warnings, extreme caloric restriction defense), and executes a resilient model cascade (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, etc.).
* **Key Code Snippet to Explain to Professor**:
  ```ts
  // Model Cascade & Resilient Generation in server.ts
  const MODEL_CASCADE = [
    'gemini-3.5-flash-lite',
    'gemini-3.5-flash',
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
  ];
  const generateWithCascade = async (): Promise<string> => {
    let lastError: unknown = null;
    for (let attempt = 0; attempt < 2; attempt++) {
      for (const modelName of MODEL_CASCADE) {
        try {
          const resp = await ai.models.generateContent({
            model: modelName,
            contents,
            config: {
              systemInstruction: systemPromptWithProfile,
              temperature: 0.7,
              topP: 0.95,
            },
          });
          if (resp && resp.text) return resp.text;
        } catch (err) {
          lastError = err;
        }
      }
    }
    throw lastError;
  };
  ```
  * *Professor Explanation*: "We implemented a fault-tolerant model cascade pattern. If a specific model checkpoint experiences transient load or rate-limiting, the server automatically fails over to the next candidate model while preserving conversation context."

---

### B. NLP Engine (`/src/nlp/`)

#### 1. Pipeline Orchestrator (`/src/nlp/pipeline.ts`)
* **Purpose**: Combines preprocessing, tokenization, POS tagging, NER slot extraction, intent classification, and linguistic benchmarking into a single cohesive NLP analysis pass.

#### 2. Intent Classifier (`/src/nlp/modules/intentClassifier.ts`)
* **Purpose**: Classifies user prompts into 7 distinct fitness intents (`workout_plan`, `exercise_form`, `nutrition_diet`, `joint_pain_safety`, `recovery_sleep`, `equipment_inquiry`, `other_or_unknown`) using keyword scoring and regex pattern matching with confidence scoring.
* **Key Code Snippet**:
  ```ts
  export function classifyIntent(text: string): { intent: FitnessIntent; confidence: number; routingAction: string } {
    const lower = text.toLowerCase();
    let bestMatch: FitnessIntent = 'other_or_unknown';
    let highestScore = 0.15;
    for (const [intentKey, patternList] of Object.entries(INTENT_PATTERNS)) {
      let matches = 0;
      for (const pattern of patternList) {
        if (pattern.test(lower)) matches++;
      }
      const score = Math.min(0.98, 0.35 + matches * 0.25);
      if (matches > 0 && score > highestScore) {
        highestScore = score;
        bestMatch = intentKey as FitnessIntent;
      }
    }
    return { intent: bestMatch, confidence: highestScore, routingAction: `Route to ${bestMatch} handler` };
  }
  ```

#### 3. Named Entity Recognition & Slot Extractor (`/src/nlp/modules/slotExtractor.ts` & `ner.ts`)
* **Purpose**: Extracts structured semantic entities (equipment names like *Dumbbells*, *Resistance Bands*, training frequency like *3 days/week*, weight quantities, and injury restrictions) from unstructured natural language text.

#### 4. Linguistic Analysis (`/src/nlp/modules/posTagger.ts`, `preprocessing.ts`, `linguisticBenchmark.ts`, `evaluator.ts`)
* **Purpose**: Provides rule-based Part-of-Speech (POS) tagging (identifying nouns, verbs, adjectives), text normalization (lowercasing, punctuation stripping, stop-word removal), and benchmark evaluation metrics (precision, recall, F1-score for intent classification and slot extraction).

---

### C. Retrieval & RAG Engine (`/src/retrieval/`)

#### 1. Index Store & Chunker (`/src/retrieval/indexStore.ts` & `chunker.ts`)
* **Purpose**: Manages document ingestion, chunking (sliding window with token overlap), and unified querying across both TF-IDF and Dense Vector search.

#### 2. TF-IDF Retrieval (`/src/retrieval/tfidf.ts`)
* **Purpose**: Implements classical Term Frequency-Inverse Document Frequency vector space modeling with cosine similarity for keyword-based document search.

#### 3. Dense Vector Embeddings (`/src/retrieval/denseEmbeddings.ts`)
* **Purpose**: Implements semantic dense vector retrieval using client-side sentence embedding models (`all-MiniLM-L6-v2`) and cosine similarity vector math.

---

### D. Utils & Plan Generator (`/src/utils/planGenerator.ts` & `visualCatalog.ts`)
* **Purpose**: Contains the algorithmic fitness plan generator, 2-RIR progression calculators, safe weight calibration rules, joint-friendly exercise substitution logic, and the daily nutrition meal-by-meal generator (`generateSessionNutrition`).

---

### E. Frontend Components (`/src/components/`) — *Brief Overview*
* `App.tsx`: Root SPA controller managing tab switching, session storage sync, and API communication.
* `Header.tsx`: Navigation bar with tab buttons, active indicators, and reset modal triggers.
* `ChatArea.tsx`: Interactive AI chat interface displaying rich markdown messages, citations, and intent badges.
* `PlanManager.tsx`: Workout Plan module displaying day tabs, exercise cards with visual proper-form buttons, and the **Daily Nutrition & Meal Breakdown** card.
* `VisualGuideView.tsx`: Visual gallery showcasing 17 anatomical exercise diagrams and 7 equipment items with lightbox zoom.
* `NlpLabView.tsx`: Interactive NLP Inspection Lab showing live tokenization, POS tags, NER entities, intent classification, and vector retrieval scores.
* `FitnessLibraryView.tsx`: Document Library for browsing, uploading, and managing RAG source PDFs.
* `DemonstrationMode.tsx`, `Phase4TestSuite.tsx`, `ProfileModal.tsx`: Evaluation and profile management modules.

---
*Manual compiled specifically for your capstone defense and presentation.*
