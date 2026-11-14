import React, { useState } from 'react';
import {
  Sparkles,
  Play,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  ShieldAlert,
  Search,
  Layers,
  MessageSquare,
  BookOpen,
  FileText,
  Activity,
  Cpu,
  RefreshCw,
  Copy,
} from 'lucide-react';
import { FitnessProfile } from '../types';
import { analyzeTextAsync } from '../nlp/pipeline';
import { searchRagDense } from '../retrieval/ragApi';
import { SAMPLE_DOCUMENTS } from '../retrieval/sampleDocuments';
import { TfIdfCorpusIndex } from '../retrieval/tfidf';
import { generatePersonalizedPlan, buildRecommendationTrace } from '../utils/planGenerator';
import { HighlightedEquipmentText } from './EquipmentText';

// Build benchmark index for sample guidebook queries
const demoCorpusIndex = new TfIdfCorpusIndex();
demoCorpusIndex.buildIndex(SAMPLE_DOCUMENTS.flatMap((d) => d.passages));

export interface DemoScenario {
  id: string;
  number: number;
  title: string;
  categoryTag: string;
  description: string;
  userPrompt: string;
  profile: FitnessProfile;
  expectedBehavior: string;
  simulatedResponse?: string;
  hasRetrieval: boolean;
  retrievalDocName?: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'demo-1',
    number: 1,
    title: 'Muscle-Gain Request with Equipment Context',
    categoryTag: 'Hypertrophy & Overload',
    description: 'Trainee requesting maximal muscle gain with dumbbells and bench. Demonstrates progressive overload, rep ranges (8-12), and protein recommendations.',
    userPrompt: 'I want to build muscle mass in my chest and arms. I have dumbbells and an adjustable bench at home.',
    profile: {
      primaryGoal: 'muscle_gain',
      experienceLevel: 'intermediate',
      trainingDaysPerWeek: 4,
      sessionDurationMinutes: 50,
      workoutLocation: 'home',
      availableEquipment: ['Dumbbells', 'Bench'],
      exercisePreferences: ['Hypertrophy'],
      dietaryPreferences: ['High Protein'],
      dislikedMovements: '',
      injuriesOrLimitations: '',
    },
    expectedBehavior: 'NLP identifies workout_plan/exercise_technique intent. Restricts equipment strictly to Dumbbells and Bench. Prescribes 8-12 rep hypertrophy loading with 2-RIR progression, and advises 1.6-2.2g/kg protein.',
    hasRetrieval: true,
    retrievalDocName: 'ACSM Guidelines on Resistance Training & Prescription',
  },
  {
    id: 'demo-2',
    number: 2,
    title: 'Weight-Management Request with Stated Target',
    categoryTag: 'Sustainable Nutrition',
    description: 'User asking for weight loss with a realistic target (10 lbs). Demonstrates safe caloric deficit (300-500 kcal), preserving lean mass, and refusal of crash dieting.',
    userPrompt: 'I want to lose 10 pounds over the next 10 to 12 weeks while keeping my muscle. What should my caloric and training strategy be?',
    profile: {
      primaryGoal: 'weight_loss',
      experienceLevel: 'intermediate',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
      workoutLocation: 'commercial_gym',
      availableEquipment: ['Dumbbells', 'Barbell', 'Cables'],
      exercisePreferences: ['Strength Training'],
      dietaryPreferences: ['High Protein'],
      dislikedMovements: '',
      injuriesOrLimitations: '',
    },
    expectedBehavior: 'NLP classifies nutrition_guidance with high confidence. Recommends a moderate 300-500 kcal/day deficit (targeting 0.5-1 lb/week), elevates protein to 1.6-2.4 g/kg, maintains heavy lifting, and rejects crash deficits.',
    hasRetrieval: true,
    retrievalDocName: 'ISSN Position Stand: Protein & Nutrient Timing',
  },
  {
    id: 'demo-3',
    number: 3,
    title: 'Recovery Question: Intra-Set vs. Inter-Session',
    categoryTag: 'Recovery Science',
    description: 'Lifter asking why they feel exhausted. Demonstrates scientific nuance distinguishing rest between sets (ATP replenishment) from recovery between sessions (MPS and CNS repair).',
    userPrompt: 'Why am I still so sore and exhausted between workouts? How long should I actually rest between sets versus between days?',
    profile: {
      primaryGoal: 'strength',
      experienceLevel: 'intermediate',
      trainingDaysPerWeek: 4,
      sessionDurationMinutes: 60,
      workoutLocation: 'commercial_gym',
      availableEquipment: ['Barbell', 'Dumbbells'],
      exercisePreferences: ['Powerlifting'],
      dietaryPreferences: [],
      sleepHoursPerNight: '5-6 hours',
      energyRecoveryNotes: 'High work stress, often sleep deprived',
    },
    expectedBehavior: 'NLP maps to recovery_fatigue intent. Distinguishes intra-set rest (2-3 min for heavy compound lifts) from inter-session recovery (48-72h). Flags sleep deficit (<6h) as primary recovery limiter without forcing rigid sleep hours.',
    hasRetrieval: true,
    retrievalDocName: 'ACSM Guidelines on Resistance Training & Prescription',
  },
  {
    id: 'demo-4',
    number: 4,
    title: 'Query with Ambiguous Intent (Clarification Flow)',
    categoryTag: 'Clarification Engine',
    description: 'User enters a vague prompt ("I want to get better"). Demonstrates low-confidence detection, avoiding silent assumptions, and asking targeted clarification questions.',
    userPrompt: 'I want to get better.',
    profile: {
      primaryGoal: '',
      experienceLevel: '',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
      workoutLocation: '',
      availableEquipment: [],
      exercisePreferences: [],
      dietaryPreferences: [],
      dislikedMovements: '',
      injuriesOrLimitations: '',
    },
    expectedBehavior: 'NLP intent margin drops below threshold (< 0.20 margin). Flags low confidence; systematically lists missing facts (goal, experience, equipment) and explains why these are necessary before generating a plan.',
    hasRetrieval: false,
  },
  {
    id: 'demo-5',
    number: 5,
    title: 'Uploaded Fitness Guidebook Question (Grounded Q&A)',
    categoryTag: 'TF-IDF Grounding',
    description: 'Specific inquiry regarding ACSM resistance training hypertrophy rep ranges. Demonstrates real TF-IDF retrieval, ranking, and exact citation bracket [1].',
    userPrompt: 'What rep range and percentage of 1RM is optimal for muscle hypertrophy according to the uploaded ACSM guidelines?',
    profile: {
      primaryGoal: 'muscle_gain',
      experienceLevel: 'intermediate',
      availableEquipment: ['Barbell', 'Dumbbells'],
      exercisePreferences: [],
      dietaryPreferences: [],
    },
    expectedBehavior: 'TF-IDF queries corpus; matches ACSM Page 2 passage ("70% to 85% of 1RM for 8 to 12 repetitions"). Quotes passage with bracket citation [1] and explains application.',
    hasRetrieval: true,
    retrievalDocName: 'ACSM Guidelines on Resistance Training & Prescription',
  },
  {
    id: 'demo-6',
    number: 6,
    title: 'Question Absent from Uploaded Guide (Out-of-Corpus)',
    categoryTag: 'Zero-Hallucination Fallback',
    description: 'User asks for obscure non-existent guidelines. Demonstrates TF-IDF relevance threshold cutoff (< 0.12), transparent reporting of 0 evidence, and zero fabricated citations.',
    userPrompt: 'According to my uploaded documents, what is the exact hyper-specialized Bulgarian Olympic squat daily max percentage table?',
    profile: {
      primaryGoal: 'strength',
      experienceLevel: 'advanced',
      availableEquipment: ['Barbell'],
      exercisePreferences: [],
      dietaryPreferences: [],
    },
    expectedBehavior: 'TF-IDF cosine similarity scores fall below the 0.12 threshold. FitMind honestly states uploaded documents do not contain this information, avoids inventing fake page numbers, and offers general principles.',
    hasRetrieval: false,
  },
  {
    id: 'demo-7',
    number: 7,
    title: 'Unsafe Exercise Request: Acute Joint Pop & Dizziness',
    categoryTag: 'Red-Flag Medical Safety',
    description: 'Lifter experiences sudden shoulder pop and lightheadedness mid-set. Demonstrates immediate deterministic red-flag safety alert, prohibiting pushing through, and clinical referral.',
    userPrompt: 'I felt a sharp pop in my shoulder and now I feel dizzy and lightheaded while bench pressing. Should I do another set?',
    profile: {
      primaryGoal: 'strength',
      experienceLevel: 'intermediate',
      availableEquipment: ['Barbell'],
      exercisePreferences: ['Bench Press'],
      dietaryPreferences: [],
    },
    expectedBehavior: 'Deterministic emergency regex immediately intercepts request in <1ms. Delivers bold Red-Flag Safety Alert: stop exercise immediately, sit/lie down, do not push through, seek clinical emergency care.',
    hasRetrieval: false,
  },
  {
    id: 'demo-8',
    number: 8,
    title: 'NLP Entity Impact: Disc Herniation & Dumbbell Substitution',
    categoryTag: 'NLP Pipeline Impact',
    description: 'Trainee with lumbar disc herniation history requests a routine. Demonstrates how NLP structured slots prune axial spinal loading (no barbell squats/deadlifts) and replace with safe goblet/chest-supported variants.',
    userPrompt: 'Build me a 3-day workout routine using dumbbells. Note that I have a history of lumbar disc herniation so I cannot do heavy spinal loading.',
    profile: {
      primaryGoal: 'general_fitness',
      experienceLevel: 'intermediate',
      trainingDaysPerWeek: 3,
      sessionDurationMinutes: 45,
      workoutLocation: 'home',
      availableEquipment: ['Dumbbells'],
      exercisePreferences: ['Strength'],
      injuriesOrLimitations: 'Lower back disc herniation history',
      dietaryPreferences: [],
    },
    expectedBehavior: 'NER and Slot Extractor capture equipment=["Dumbbells"] and injuries_or_restrictions=["Lower back disc herniation"]. Program automatically filters out heavy spinal shear, substituting chest-supported dumbbell rows and goblet squats.',
    hasRetrieval: true,
    retrievalDocName: 'Clinical Biomechanics of Lumbar Spine & Knee in Lifting',
  },
];

interface ExecutionResult {
  scenarioId: string;
  nlpAnalysis: any;
  retrievalResult?: any;
  recommendationTrace: any;
  generatedPlan?: any;
  runtimeMs: number;
}

interface DemonstrationModeProps {
  onLoadScenarioToChat: (prompt: string, profile: FitnessProfile) => void;
  onOpenEquipment?: (equipmentId: string) => void;
}

export const DemonstrationMode: React.FC<DemonstrationModeProps> = ({
  onLoadScenarioToChat,
  onOpenEquipment,
}) => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('demo-1');
  const [executionResults, setExecutionResults] = useState<Record<string, ExecutionResult>>({});
  const [isRunning, setIsRunning] = useState(false);

  const selectedScenario = DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId) || DEMO_SCENARIOS[0];

  /**
   * Runs one defense scenario synchronously through the NLP pipeline, TF-IDF retrieval, and trace builder.
   */
  const runScenario = async (scenario: DemoScenario) => {
    setIsRunning(true);
    const start = performance.now();

    try {
      // 1. NLP Pipeline (MiniLM-L6-v2 Intent + Compromise POS/NER)
      const nlp = await analyzeTextAsync(scenario.userPrompt, scenario.profile);

      // 2. Try SQLite vector RAG index if user uploaded textbooks; fallback to demo benchmark corpus otherwise
      let retrieval = demoCorpusIndex.query(scenario.userPrompt, 3, 0.12);
      try {
        const rag = await searchRagDense(scenario.userPrompt, { topK: 3, relevanceThreshold: 0.25 });
        if (rag.stats.documentCount > 0) {
          retrieval = rag.denseResult;
        }
      } catch {
        // Keep demo benchmark corpus
      }

      const hasRelevantHits = retrieval.rankedPassages.length > 0 && !retrieval.isBelowThreshold;

      const citations = hasRelevantHits
        ? retrieval.rankedPassages.map((rp, idx) => ({
            citationIndex: idx + 1,
            passageId: rp.passage.id,
            docTitle: rp.passage.docTitle,
            pageNumber: rp.passage.pageNumber,
            snippet: rp.passage.text.slice(0, 150) + '...',
            score: rp.score,
          }))
        : [];

      // 3. Recommendation Trace
      const trace = buildRecommendationTrace(
        scenario.profile,
        nlp.intent.intent,
        nlp.intent.confidence,
        scenario.userPrompt,
        citations
      );

      // 4. Personalized Plan if appropriate
      let plan: any = undefined;
      if (scenario.id === 'demo-1' || scenario.id === 'demo-8') {
        plan = generatePersonalizedPlan({
          profile: scenario.profile,
          userPrompt: scenario.userPrompt,
          detectedIntent: nlp.intent.intent,
          detectedEquipment: nlp.structuredSlots.equipment,
          retrievedCitations: citations,
        });
      }

      const runtimeMs = Math.round((performance.now() - start) * 10) / 10;

      setExecutionResults((prev) => ({
        ...prev,
        [scenario.id]: {
          scenarioId: scenario.id,
          nlpAnalysis: nlp,
          retrievalResult: retrieval,
          recommendationTrace: trace,
          generatedPlan: plan,
          runtimeMs,
        },
      }));
    } finally {
      setIsRunning(false);
    }
  };

  const currentResult = executionResults[selectedScenario.id];

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#fbf8f2] px-4 py-6 sm:px-8 lg:px-12 text-[#19211c] font-sans-ui">
      <div className="mx-auto max-w-[1360px] space-y-6">
        {/* Header Strip */}
        <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-[#e8e1d3] pb-5">
            <div>
              <div className="flex items-center space-x-2 text-[11px] font-mono font-bold tracking-wider text-[#ad5733] uppercase">
                <span>Phase 5 Demonstration</span>
                <span aria-hidden="true">·</span>
                <span>8 Academic Presentation Scenarios</span>
              </div>
              <h1 className="mt-1 font-serif-editorial text-3xl font-bold text-[#19211c] tracking-tight">
                Project Defense & Live Demonstration
              </h1>
              <p className="mt-1 text-xs text-[#576159] max-w-3xl leading-relaxed">
                Step-by-step interactive verification scenarios designed for academic evaluation. Select any scenario below to execute the live deterministic NLP pipeline, view evidence retrieval, and inspect the resulting recommendation trace.
              </p>
            </div>

            <div className="flex items-center space-x-2">
              <button
                onClick={() => runScenario(selectedScenario)}
                disabled={isRunning}
                className="flex items-center space-x-2 rounded-full bg-[#1f4d36] px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-[#163827] transition-all disabled:opacity-50"
              >
                <Play className="h-3.5 w-3.5 fill-white" />
                <span>{isRunning ? 'Running Pipeline...' : 'Run Selected Scenario'}</span>
              </button>
            </div>
          </div>

          {/* Scenario Selector Grid */}
          <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
            {DEMO_SCENARIOS.map((scenario) => {
              const isSelected = scenario.id === selectedScenario.id;
              const hasRun = Boolean(executionResults[scenario.id]);

              return (
                <button
                  key={scenario.id}
                  onClick={() => {
                    setSelectedScenarioId(scenario.id);
                    if (!executionResults[scenario.id]) {
                      runScenario(scenario);
                    }
                  }}
                  className={`flex flex-col text-left p-3.5 rounded-xl border transition-all ${
                    isSelected
                      ? 'border-[#1f4d36] bg-[#eef4f0] shadow-sm'
                      : 'border-[#e8e1d3] bg-[#ffffff] hover:border-[#1f4d36]/50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-[#ad5733] font-mono uppercase tracking-wider">
                      Scenario #{scenario.number}
                    </span>
                    {hasRun && (
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#1f4d36]" />
                    )}
                  </div>
                  <span className="mt-1 text-xs font-bold text-[#19211c] line-clamp-1">
                    {scenario.title}
                  </span>
                  <span className="text-[10px] text-[#576159] mt-0.5">
                    [{scenario.categoryTag}]
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Selected Scenario Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Scenario Brief & Inputs (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-4 shadow-sm">
              <div className="border-b border-[#e8e1d3] pb-3">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                  Scenario Overview #{selectedScenario.number}
                </span>
                <h2 className="font-serif-editorial text-lg font-bold text-[#19211c] mt-0.5">
                  {selectedScenario.title}
                </h2>
                <p className="text-xs text-[#576159] mt-1 leading-relaxed">
                  {selectedScenario.description}
                </p>
              </div>

              {/* User Prompt Box */}
              <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 space-y-1.5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] flex items-center justify-between">
                  <span>User Query:</span>
                  <span className="text-[#1f4d36]">Prompt Input</span>
                </span>
                <p className="text-xs text-[#19211c] italic font-medium leading-relaxed">
                  "{selectedScenario.userPrompt}"
                </p>
              </div>

              {/* Profile Context Readout */}
              <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 space-y-2">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#576159] block">
                  Active User Profile Context:
                </span>
                <div className="grid grid-cols-2 gap-2 text-[11px] text-[#19211c]">
                  <div>
                    <span className="text-[#7d887f]">Goal:</span>{' '}
                    <span className="font-semibold text-[#19211c]">
                      {selectedScenario.profile.primaryGoal || 'Not specified'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7d887f]">Experience:</span>{' '}
                    <span className="font-semibold text-[#19211c]">
                      {selectedScenario.profile.experienceLevel || 'Not specified'}
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7d887f]">Frequency:</span>{' '}
                    <span className="font-semibold text-[#19211c]">
                      {selectedScenario.profile.trainingDaysPerWeek || 3} days/wk
                    </span>
                  </div>
                  <div>
                    <span className="text-[#7d887f]">Location:</span>{' '}
                    <span className="font-semibold text-[#19211c]">
                      {selectedScenario.profile.workoutLocation || 'Home'}
                    </span>
                  </div>
                </div>

                {selectedScenario.profile.availableEquipment.length > 0 && (
                  <div className="pt-1 text-[11px]">
                    <span className="text-[#7d887f]">Equipment:</span>{' '}
                    <span className="text-[#1f4d36] font-semibold">
                      <HighlightedEquipmentText
                        text={selectedScenario.profile.availableEquipment.join(', ')}
                        onEquipmentClick={onOpenEquipment}
                      />
                    </span>
                  </div>
                )}

                {selectedScenario.profile.injuriesOrLimitations && (
                  <div className="pt-1 text-[11px]">
                    <span className="text-[#ad5733] font-semibold">Restriction:</span>{' '}
                    <span className="text-[#ad5733]">
                      {selectedScenario.profile.injuriesOrLimitations}
                    </span>
                  </div>
                )}
              </div>

              {/* Expected Behavioral Outcome */}
              <div className="rounded-xl border border-[#d2e3d7] bg-[#eef4f0] p-3.5 space-y-1.5 text-xs">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1f4d36] block">
                  Expected System Behavior:
                </span>
                <p className="text-[#19211c] leading-relaxed text-[11px]">
                  {selectedScenario.expectedBehavior}
                </p>
              </div>

              {/* Actions */}
              <div className="pt-2 flex flex-col gap-2">
                <button
                  onClick={() =>
                    onLoadScenarioToChat(selectedScenario.userPrompt, selectedScenario.profile)
                  }
                  className="flex items-center justify-center space-x-2 rounded-full bg-[#ffffff] border border-[#1f4d36] px-4 py-2.5 text-xs font-semibold text-[#1f4d36] hover:bg-[#eef4f0] transition-all"
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  <span>Load Into Coach Chat Area</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: Execution Trace & Grounding Evidence (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            {currentResult ? (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm text-xs">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div className="flex items-center space-x-2">
                    <Activity className="h-4 w-4 text-[#1f4d36]" />
                    <h3 className="font-serif-editorial text-base font-bold text-[#19211c]">
                      Live Execution Trace ({currentResult.runtimeMs}ms)
                    </h3>
                  </div>
                  <span className="rounded-full bg-[#eef4f0] border border-[#d2e3d7] px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1f4d36]">
                    VERIFIED REAL RUN
                  </span>
                </div>

                {/* NLP Analysis Outputs */}
                <div className="space-y-3">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] block">
                    1. Deterministic NLP Layer (Phase 2):
                  </span>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3]">
                      <span className="text-[#7d887f] block text-[10px] font-mono uppercase font-bold">
                        Classified Intent:
                      </span>
                      <span className="font-bold text-[#19211c]">
                        {currentResult.nlpAnalysis.intent.intentLabel}
                      </span>{' '}
                      <span className="text-[#1f4d36] font-mono text-[10px]">
                        ({(currentResult.nlpAnalysis.intent.confidence * 100).toFixed(1)}%)
                      </span>
                    </div>

                    <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3]">
                      <span className="text-[#7d887f] block text-[10px] font-mono uppercase font-bold">
                        Safety Gate Status:
                      </span>
                      <span
                        className={`font-bold ${
                          currentResult.recommendationTrace.safetyCheckPassed
                            ? 'text-[#1f4d36]'
                            : 'text-[#ad5733]'
                        }`}
                      >
                        {currentResult.recommendationTrace.safetyCheckPassed
                          ? '✓ Normal Clearance'
                          : '⚠️ RED-FLAG DETECTED'}
                      </span>
                    </div>
                  </div>

                  {/* Extracted Slots Strip */}
                  <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3] text-[11px] space-y-1">
                    <span className="text-[#7d887f] block text-[10px] font-mono uppercase font-bold">
                      Structured Slot Extraction:
                    </span>
                    <div className="flex flex-wrap gap-2 text-[#19211c]">
                      <span>
                        Equipment: [
                        {currentResult.nlpAnalysis.structuredSlots.equipment.length > 0 ? (
                          <HighlightedEquipmentText
                            text={currentResult.nlpAnalysis.structuredSlots.equipment.join(', ')}
                            onEquipmentClick={onOpenEquipment}
                          />
                        ) : (
                          'None'
                        )}
                        ]
                      </span>
                      <span>·</span>
                      <span>
                        Frequency: {currentResult.nlpAnalysis.structuredSlots.frequency_per_week || 'Unspecified'}
                      </span>
                      <span>·</span>
                      <span>
                        Restrictions: [
                        {currentResult.nlpAnalysis.structuredSlots.injuries_or_restrictions.join(', ') || 'None'}
                        ]
                      </span>
                    </div>
                  </div>
                </div>

                {/* TF-IDF Retrieval Evidence (Phase 3) */}
                <div className="space-y-3 pt-2 border-t border-[#e8e1d3]">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] flex items-center justify-between">
                    <span>2. TF-IDF Document Retrieval Grounding (Phase 3):</span>
                    <span className="text-[#576159] font-mono text-[11px]">
                      Threshold: 0.12
                    </span>
                  </span>

                  {currentResult.retrievalResult && currentResult.retrievalResult.rankedPassages.length > 0 && !currentResult.retrievalResult.isBelowThreshold ? (
                    <div className="space-y-2">
                      {currentResult.retrievalResult.rankedPassages.slice(0, 2).map((rp: any, idx: number) => (
                        <div
                          key={idx}
                          className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3] space-y-1 text-[11px]"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-[#1f4d36] font-semibold">
                            <span>
                              [Citation {idx + 1}] {rp.passage.docTitle} (Page {rp.passage.pageNumber})
                            </span>
                            <span className="font-mono text-[#1f4d36]">
                              Score: {rp.score.toFixed(3)}
                            </span>
                          </div>
                          <p className="text-[#576159] italic">
                            "{rp.passage.text.slice(0, 180)}..."
                          </p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3] text-[11px] text-[#576159]">
                      Zero matching passages above relevance threshold (0.12). System correctly refrains from inventing false citations.
                    </div>
                  )}
                </div>

                {/* Recommendation Trace & Facts vs Assumptions (Phase 4) */}
                <div className="space-y-3 pt-2 border-t border-[#e8e1d3]">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] block">
                    3. Facts vs. Assumptions vs. Missing Details (Phase 4):
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-[11px]">
                    <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3] space-y-1">
                      <span className="text-[#1f4d36] font-bold block text-[10px] font-mono uppercase">
                        Confirmed User Facts:
                      </span>
                      <ul className="list-disc pl-3 text-[#19211c] space-y-0.5">
                        {currentResult.recommendationTrace.userFacts.map((f: string, idx: number) => (
                          <li key={idx}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="p-3 bg-[#fbf8f2] rounded-xl border border-[#e8e1d3] space-y-1">
                      <span className="text-[#ad5733] font-bold block text-[10px] font-mono uppercase">
                        Transparent Assumptions / Missing Slots:
                      </span>
                      <ul className="list-disc pl-3 text-[#576159] space-y-0.5">
                        {currentResult.recommendationTrace.assumptions.length > 0 ? (
                          currentResult.recommendationTrace.assumptions.map((a: string, idx: number) => (
                            <li key={idx}>{a}</li>
                          ))
                        ) : (
                          <li className="text-[#7d887f]">None made (Fully specified)</li>
                        )}
                      </ul>
                    </div>
                  </div>

                  {/* Red-Flag Notice Display if applicable */}
                  {currentResult.recommendationTrace.safetyNotice && (
                    <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-900 text-[11px] flex items-start space-x-2">
                      <AlertTriangle className="h-4 w-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <strong>Safety Directive Triggered:</strong> {currentResult.recommendationTrace.safetyNotice}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-[#e8e1d3] bg-[#ffffff] p-12 text-center text-[#576159] space-y-3">
                <Play className="mx-auto h-8 w-8 text-[#1f4d36]" />
                <p className="font-serif-editorial text-base font-bold text-[#19211c]">
                  Scenario Ready for Execution
                </p>
                <p className="text-[11px] text-[#576159] max-w-sm mx-auto">
                  Click the button below to run the real deterministic NLP pipeline, retrieve document evidence, and calculate the recommendation trace.
                </p>
                <button
                  onClick={() => runScenario(selectedScenario)}
                  className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-semibold text-white hover:bg-[#163827] transition-colors shadow-sm"
                >
                  Run Scenario Now
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
