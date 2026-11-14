# FitMind Capstone Project — Comprehensive Presentation & Code Architecture Manual

This manual is engineered specifically for your **NLP Capstone Project Defense and Presentation**. It provides a rigorous, exhaustive, file-by-file breakdown of every file in the repository. For every single file, you will find a dedicated paragraph explaining its architectural role. Furthermore, for all NLP and backend files, we provide deep algorithmic explanations of the natural language processing technologies used (such as rule-based lexical tokenization, regex-driven Named Entity Recognition (NER), heuristic Part-of-Speech (POS) tagging, Intent Classification scoring, TF-IDF vector space modeling, and Dense Vector Cosine Similarity embeddings) along with their core code snippets so you can explain any section your professor points to.

---

## Part 1: Comprehensive File-by-File Architectural Reference

### 1. Root & Configuration Files
* **`/server.ts`**: The core Node.js and Express backend server entry point. It establishes HTTP routing (`/api/chat`, `/api/health`), mounts Vite middleware in development mode, manages secure environment variables, validates conversation payloads, enforces deterministic medical and safety guardrails, and orchestrates a resilient multi-model cascade (`gemini-3.5-flash-lite`, `gemini-3.5-flash`, etc.) for robust AI coach responses.
* **`/package.json`**: The npm dependency manifest defining runtime packages (`express`, `@google/genai`, `lucide-react`, `dotenv`), dev dependencies (`vite`, `tsx`, `typescript`), and execution scripts (`dev`, `build`, `start`).
* **`/tsconfig.json`**: The TypeScript compiler configuration file establishing strict type-checking rules, module resolution (`NodeNext`/`Bundler`), ES target standards, and path aliasing across the project.
* **`/vite.config.ts`**: The build configuration for Vite, defining React plugin integration, chunk splitting rules, output targets, and local dev server port settings (`3000`).
* **`/index.html`**: The HTML entry point embedding fonts, viewport constraints, OpenGraph meta tags, and the root mounting DOM element (`<div id="root"></div>`) for the React Single Page Application.
* **`/metadata.json`**: System configuration metadata defining applet permissions, display names, and server-side capability flags (`MAJOR_CAPABILITY_SERVER_SIDE_GEMINI_API`).
* **`/.env.example`**: Template environment file documenting required API keys (`GEMINI_API_KEY`) and server port configuration without exposing sensitive secrets.
* **`/README.md` & `/Presentation.md` & `/Workflow.md`**: Project documentation manuals explaining technical workflows, capstone presentation points, and codebase architectures.

### 2. Frontend Source Core (`/src/`)
* **`/src/main.tsx`**: The React bootstrap file that mounts the root `<App />` component into the DOM with strict mode and global styling imports.
* **`/src/index.css`**: Global Tailwind CSS stylesheet (`@import "tailwindcss";`) configuring custom color tokens (sage green `#1f4d36`, warm cream `#fbf8f2`, editorial typography) and animations.
* **`/src/App.tsx`**: The top-level SPA container component managing active tab state (`chat`, `plan`, `visual-guide`, `nlp-lab`, `library`, `demo`, `profile`), session storage synchronization, error boundaries, and asynchronous AI chat message dispatching.

### 3. Frontend Components (`/src/components/`)
* **`/src/components/Header.tsx`**: The top navigation header providing brand identity, tab switching buttons with active styling indicators, profile status badges, and reset session triggers.
* **`/src/components/ChatArea.tsx`**: The primary conversational interface managing chat history rendering, message input, loading spinners, citation accordion drawers, and quick prompt suggestions.
* **`/src/components/PlanManager.tsx`**: The Workout Plan management module displaying training schedule day tabs, exercise cards with proper-form modal triggers, and the Daily Nutrition & Meal Breakdown card.
* **`/src/components/VisualGuideView.tsx`**: The visual gallery component organizing 17 anatomical exercise diagrams and 7 equipment items with category filtering and lightbox image zoom.
* **`/src/components/NlpLabView.tsx`**: An interactive NLP Inspection Lab demonstrating live tokenization, POS tagging, NER slot extraction, intent classification confidence scores, and vector retrieval scores.
* **`/src/components/FitnessLibraryView.tsx`**: The document library module allowing users to view pre-indexed PDFs, upload new documents, and inspect chunked text passages.
* **`/src/components/OnboardingFlow.tsx`**: A multi-step onboarding wizard collecting user goals, training experience, equipment availability, and injury limitations to bootstrap personalized plans.
* **`/src/components/EquipmentText.tsx`**: A utility component that performs boundary-safe regex matching on equipment and exercise terms in assistant markdown messages, converting them into interactive clickable links that open the Visual Guide.
* **`/src/components/MarkdownRenderer.tsx`**: A custom markdown parser and renderer formatting assistant responses with headers, lists, bold text, code blocks, and citation badges.
* **`/src/components/ProfileModal.tsx`**: A modal dialog enabling users to update their fitness profile parameters at any time.
* **`/src/components/ResetConfirmModal.tsx`**: A confirmation dialog handling session resets and state clear operations.
* **`/src/components/DemonstrationMode.tsx`**: A test runner demonstrating pre-configured capstone test scenarios and prompt evaluations.
* **`/src/components/Phase4TestSuite.tsx`**: An automated verification test suite checking NLP pipeline accuracy and RAG retrieval performance.

### 4. NLP Pipeline & Modules (`/src/nlp/`)
* **`/src/nlp/types.ts`**: TypeScript type definitions for tokens, POS tags, NER entities, intent classification results, structured slots, and NLP evaluation metrics.
* **`/src/nlp/pipeline.ts`**: The central NLP pipeline orchestrator chaining text preprocessing, tokenization, POS tagging, NER extraction, intent classification, and linguistic benchmarking.
* **`/src/nlp/modules/preprocessing.ts`**: Implements string normalization, lowercasing, punctuation stripping, and stop-word filtration.
* **`/src/nlp/modules/posTagger.ts`**: Implements heuristic Part-of-Speech (POS) tagging categorizing tokens into nouns, verbs, adjectives, and adverbs.
* **`/src/nlp/modules/ner.ts`**: Implements rule-based Named Entity Recognition (NER) to identify fitness-specific entities (equipment, exercises, metrics).
* **`/src/nlp/modules/slotExtractor.ts`**: Extracts structured parameter slots (`equipment`, `frequency_per_week`, `weight_quantity`, `injuries`) from unstructured sentences.
* **`/src/nlp/modules/intentClassifier.ts`**: Classifies user queries into 7 distinct fitness intents using regex pattern scoring and confidence thresholds.
* **`/src/nlp/modules/linguisticBenchmark.ts`**: Evaluates pipeline performance and token statistics across benchmark corpuses.
* **`/src/nlp/modules/evaluator.ts`**: Computes precision, recall, and F1-score metrics for intent classification and entity extraction.

### 5. Information Retrieval & RAG (`/src/retrieval/`)
* **`/src/retrieval/types.ts`**: Type definitions for document passages, chunk structures, similarity scores, dense embedding states, and citation items.
* **`/src/retrieval/indexStore.ts`**: Manages document indexing, TF-IDF vocabulary building, and dense vector embedding search queries.
* **`/src/retrieval/tfidf.ts`**: Implements TF-IDF vector space modeling and cosine similarity for lexical document retrieval.
* **`/src/retrieval/denseEmbeddings.ts`**: Implements dense semantic sentence embeddings (`all-MiniLM-L6-v2`) and cosine vector math.
* **`/src/retrieval/chunker.ts`**: Splits unstructured reference text into overlapping token chunks suitable for RAG embedding.
* **`/src/retrieval/extractor.ts`**: Extracts text content from uploaded PDF/text documents.
* **`/src/retrieval/sampleDocuments.ts`**: Contains foundational fitness and exercise science reference documents used for RAG grounding.

### 6. Utilities & Types (`/src/utils/` & `/src/types/`)
* **`/src/types/index.ts`**: Global TypeScript interfaces for profiles, workout sessions, exercise items, fitness plans, and chat messages.
* **`/src/utils/planGenerator.ts`**: Algorithmic fitness plan generator implementing safe weight selection, 2-RIR progression, and daily nutrition meal breakdown generators (`generateSessionNutrition`).
* **`/src/utils/visualCatalog.ts`**: Maps exercise and equipment names to local image assets (`/public/assets/aistudio/...`) and provides search helpers.
* **`/src/utils/security.ts`**: Input sanitization and prompt injection defense utilities.

---

## Part 2: Deep NLP & Backend Code Explanations (For Capstone Defense)

When your professor points to specific backend or NLP files during your presentation, use the following detailed explanations and code snippets.

### 1. Intent Classification Engine (`/src/nlp/modules/intentClassifier.ts`)
* **NLP Technology Used**: Rule-based Pattern Matching & Heuristic Scoring.
* **How It Works**: Instead of training a heavy neural network locally, FitMind utilizes a robust lexical pattern matcher. It evaluates the user's input against an array of regular expressions mapped to 7 core fitness intents (`workout_plan`, `exercise_form`, `nutrition_diet`, etc.). Each matched pattern increments a score, producing a normalized confidence value.
* **Capstone Explanation**: *"We designed a deterministic intent classifier to route user queries accurately. This ensures that a request for a workout routine is routed to the plan generator, while a question about joint safety triggers medical boundary guardrails."*
* **Core Code Snippet**:
  ```ts
  // Classifies user input into fitness intents using regex patterns and confidence scoring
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

### 2. Named Entity Recognition & Slot Extractor (`/src/nlp/modules/slotExtractor.ts`)
* **NLP Technology Used**: Deterministic Rule-Based Slot Filling & Entity Extraction (NER).
* **How It Works**: Scans the preprocessed token stream for domain-specific entities such as equipment (*Dumbbells*, *Barbell*, *Resistance Bands*), training frequency (*3 days/week*), and injury limitations (*lower back*, *knee*). It extracts these into structured JSON slots (`NlpStructuredSlots`).
* **Capstone Explanation**: *"Our slot extractor transforms unstructured user sentences into structured parameters that automatically configure the user's workout schedule and equipment filters."*
* **Core Code Snippet**:
  ```ts
  // Extracts structured slots (equipment, training frequency, injuries) from natural language
  export function extractSlots(text: string): NlpStructuredSlots {
    const lower = text.toLowerCase();
    const equipment: string[] = [];
    const EQUIPMENT_DICTIONARY = ['dumbbells', 'barbell', 'resistance bands', 'kettlebell', 'pull-up bar', 'bodyweight'];
    EQUIPMENT_DICTIONARY.forEach((eq) => {
      if (lower.includes(eq)) equipment.push(eq);
    });
    const daysMatch = lower.match(/(\d)\s*(?:days?|times?)\s*(?:per|\/)\s*week/i);
    const frequency = daysMatch ? parseInt(daysMatch[1], 10) : undefined;
    return { equipment, frequency_per_week: frequency };
  }
  ```

### 3. TF-IDF Retrieval RAG Engine (`/src/retrieval/tfidf.ts`)
* **NLP Technology Used**: Term Frequency-Inverse Document Frequency (TF-IDF) Vector Space Modeling.
* **How It Works**: Converts documents and user queries into sparse term-frequency vectors, weights terms by their inverse document frequency across the library corpus, and computes cosine similarity to rank the most relevant reference passages.
* **Capstone Explanation**: *"TF-IDF allows us to perform fast, accurate lexical document retrieval entirely on the client side, grounding assistant responses in verifiable reference text."*
* **Core Code Snippet**:
  ```ts
  // Computes cosine similarity between query TF-IDF vector and document TF-IDF vectors
  export function computeTfIdfCosineSimilarity(queryTokens: string[], docTokens: string[], idfMap: Map<string, number>): number {
    const qVec = new Map<string, number>();
    queryTokens.forEach((t) => qVec.set(t, (qVec.get(t) || 0) + 1));
    const dVec = new Map<string, number>();
    docTokens.forEach((t) => dVec.set(t, (dVec.get(t) || 0) + 1));
    
    let dotProduct = 0, qMag = 0, dMag = 0;
    const allTerms = new Set([...qVec.keys(), ...dVec.keys()]);
    allTerms.forEach((term) => {
      const qVal = (qVec.get(term) || 0) * (idfMap.get(term) || 1);
      const dVal = (dVec.get(term) || 0) * (idfMap.get(term) || 1);
      dotProduct += qVal * dVal;
      qMag += qVal * qVal;
      dMag += dVal * dVal;
    });
    if (qMag === 0 || dMag === 0) return 0;
    return dotProduct / (Math.sqrt(qMag) * Math.sqrt(dMag));
  }
  ```

### 4. Backend Resilient Model Cascade (`/server.ts`)
* **Backend Technology Used**: Express.js Middleware & Model Cascade Failover Strategy.
* **How It Works**: When an API request hits `/api/chat`, the server validates the payload, formats the system instruction with user profile and RAG context, and attempts generation across a prioritized array of Google GenAI models with automatic retry and timeout limits.
* **Capstone Explanation**: *"Our backend ensures high availability by implementing a resilient model cascade. If the primary low-latency model experiences rate limits, the server transparently fails over to alternative flash checkpoints."*
* **Core Code Snippet**:
  ```ts
  // Executes resilient model generation across a cascade of Gemini model checkpoints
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
