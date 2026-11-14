# FitMind Capstone Project — Technical Workflow, Tech Stack & NLP Deep-Dive Manual

This document provides a comprehensive technical walkthrough of the FitMind architecture, step-by-step subpage workflows, detailed NLP algorithms, and essential capstone defense talking points for your institute professor.

---

## 1. Technology Stack & Architecture Rationale

| Technology / Library | Role & Purpose | Why We Chose It |
| :--- | :--- | :--- |
| **React 18 & TypeScript** | Frontend UI components and type-safe state management. | Ensures robust component modularity, strict type safety, and maintainable code for complex capstone features. |
| **Vite** | Lightning-fast frontend build tool and development server. | Instant Hot Module Replacement (HMR) and optimized production bundling. |
| **Tailwind CSS** | Utility-first CSS styling framework. | Enables a sophisticated warm editorial aesthetic (sage green & warm cream palette) with zero layout clutter. |
| **Node.js & Express** | Backend server runtime and middleware proxy (`/server.ts`). | Secures API keys on the server side, handles request validation, and orchestrates model cascades. |
| **Google GenAI SDK (`@google/genai`)** | Generative AI integration (`gemini-3.5-flash-lite`, etc.). | Provides modern, high-speed LLM inference with system instructions and grounding support. |
| **TF-IDF & Cosine Similarity** | Keyword-based information retrieval in RAG. | Offers robust, deterministic lexical matching without requiring heavy cloud vector databases. |
| **Dense Vector Embeddings** | Semantic similarity search (`all-MiniLM-L6-v2`). | Enables semantic conceptual matching between user queries and fitness library documents. |

---

## 2. Step-by-Step Subpage Workflow

When a user navigates through the application tabs, here is exactly what happens behind the scenes:

### Tab 1: Overview & Chat (`ChatArea.tsx` & `server.ts`)
1. **User Interaction**: User types a prompt (e.g., *"Build me a 3-day dumbbell workout for muscle gain"*).
2. **Background Processing**:
   - Client runs local NLP feature extraction (`analyzeText` in `/src/nlp/pipeline.ts`) to determine intent and extract slots.
   - Client queries the local document library (`documentLibrary.query`) using TF-IDF or Dense Embeddings to retrieve relevant reference passages.
3. **API Call**: POST request sent to `/api/chat` with `{ messages, profile, nlp, retrievedPassages, retrievalMethod }`.
4. **Backend Processing**:
   - Server checks for acute medical emergency keywords (deterministic safety check).
   - Server constructs a rich system prompt combining professional coaching instructions, active user profile constraints, NLP analysis, and RAG document evidence.
   - Server executes the resilient model cascade (`gemini-3.5-flash-lite`) and extracts any hidden JSON workout synchronization blocks (`<!--FITMIND_PLAN_JSON ... -->`).
5. **UI Rendering**: Assistant response is rendered with markdown formatting, clickable citations `[1]`, and automatic synchronization into the Workout Plan tab.

### Tab 2: Workout Plan (`PlanManager.tsx` & `planGenerator.ts`)
1. **User Interaction**: User switches to the "Workout Plan" tab to view their personalized weekly routine.
2. **Background Processing**:
   - `PlanManager` reads `currentPlan` from state or session storage. If none exists, it generates a personalized plan via `generatePersonalizedPlan()`.
   - For each session day, it renders exercise cards containing proper-form buttons, volume, rest intervals, and technique cues.
   - It also dynamically computes and renders the **Daily Nutrition & Meal Breakdown** card (Breakfast, Lunch, Dinner, Snack, Calories, Macros, and helpfulness rationale).
3. **User Action (Feedback loop)**: User clicks "Too heavy / challenging" or "Adjust schedule".
4. **Background Processing**: `adjustPlanWithFeedback()` recalculates volumes, set counts, and regressions, producing a version diff (`v1 → v2`).

### Tab 3: Visual Guide (`VisualGuideView.tsx` & `visualCatalog.ts`)
1. **User Interaction**: User clicks on an equipment name (e.g., *Dumbbells*) or an exercise proper-form button.
2. **Background Processing**:
   - The app navigates to the Visual Guide tab and filters the visual catalog (17 anatomical exercise diagrams and 7 equipment reference items stored in `/public/assets/aistudio/...`).
   - Clicking an item opens a high-resolution lightbox inspection modal with muscle highlight badges and equipment usage guides.

### Tab 4: NLP Lab (`NlpLabView.tsx`)
1. **User Interaction**: User opens the NLP Inspection Lab to evaluate linguistic features of the latest message.
2. **Background Processing**:
   - Executes the complete NLP pipeline in real-time: Tokenization & Preprocessing, Part-of-Speech Tagging, Named Entity Recognition (NER), Intent Classification with confidence scores, and Slot Extraction.
   - Displays a clean diagnostic breakdown proving how natural language is parsed into structured parameters.

### Tab 5: Library (`FitnessLibraryView.tsx` & `retrieval/`)
1. **User Interaction**: User views pre-indexed PDFs or uploads new reference documents.
2. **Background Processing**:
   - Chunker splits documents into overlapping text passages.
   - TF-IDF and Dense vector indexes are updated in real-time.

---

## 3. Deep Dive into NLP Technologies Used

### A. Intent Classification
* **Where Used**: `/src/nlp/modules/intentClassifier.ts`
* **How It Works**: Uses regex pattern dictionaries for each fitness domain (`workout_plan`, `exercise_form`, `nutrition_diet`, etc.). It scans the preprocessed token stream, counts pattern matches, and computes a normalized confidence score.
* **Why Important**: Routes user queries to specialized coaching handlers and prevents out-of-domain abuse.
* **Main Lines of Code**:
  ```ts
  export function classifyIntent(text: string) {
    const lower = text.toLowerCase();
    let bestMatch = 'other_or_unknown';
    let highestScore = 0.15;
    for (const [intentKey, patterns] of Object.entries(INTENT_PATTERNS)) {
      let matches = patterns.filter(p => p.test(lower)).length;
      let score = Math.min(0.98, 0.35 + matches * 0.25);
      if (matches > 0 && score > highestScore) {
        highestScore = score;
        bestMatch = intentKey;
      }
    }
    return { intent: bestMatch, confidence: highestScore };
  }
  ```

### B. Named Entity Recognition (NER) & Slot Extraction
* **Where Used**: `/src/nlp/modules/slotExtractor.ts`
* **How It Works**: Employs deterministic regex entity extractors to isolate equipment entities (*Dumbbells*, *Resistance Bands*), training frequencies (*3 days/week*), and injury limitations (*lower back*, *knee*).
* **Why Important**: Populates user profile slots automatically without requiring manual form inputs.
* **Main Lines of Code**:
  ```ts
  export function extractSlots(text: string): NlpStructuredSlots {
    const lower = text.toLowerCase();
    const equipment: string[] = [];
    const EQUIPMENT_DICTIONARY = ['dumbbells', 'barbell', 'resistance bands', 'kettlebell', 'pull-up bar'];
    EQUIPMENT_DICTIONARY.forEach(eq => {
      if (lower.includes(eq)) equipment.push(eq);
    });
    const daysMatch = lower.match(/(\d)\s*(?:days?|times?)\s*(?:per|\/)\s*week/i);
    const frequency = daysMatch ? parseInt(daysMatch[1], 10) : undefined;
    return { equipment, frequency_per_week: frequency };
  }
  ```

### C. Hybrid RAG (TF-IDF + Dense Embeddings)
* **Where Used**: `/src/retrieval/tfidf.ts` & `denseEmbeddings.ts`
* **How It Works**: Computes term frequency inverse document frequency cosine similarity for lexical search, and vector dot-products over normalized dense sentence embeddings for semantic retrieval.
* **Why Important**: Grounding LLM responses in verifiable document citations eliminates hallucinations and satisfies academic grading rigor.

---

## 4. Key Capstone Defense Talking Points for Your Professor

1. **"Why did you build a hybrid NLP pipeline instead of relying solely on the LLM?"**
   * *Answer*: "By performing deterministic intent classification, NER slot extraction, and TF-IDF/Dense RAG retrieval on the client and server before invoking the LLM, we achieve interpretable, explainable AI decisions, ensure strict medical safety guardrails, and provide verifiable document citations."
2. **"How does the RAG system prevent hallucinations?"**
   * *Answer*: "Retrieved document chunks are injected into the system prompt with explicit instructions to cite passage indices `[1], [2]`. If a query lacks relevant evidence, the model is instructed to state that the library does not contain the answer."
3. **"How do you handle safety boundaries?"**
   * *Answer*: "We implement a dual-layer defense: deterministic regex detection for acute medical red flags (chest pain, dizziness) that immediately short-circuits with emergency protocols, combined with system instruction boundaries prohibiting extreme caloric restriction or universal starting weights."
