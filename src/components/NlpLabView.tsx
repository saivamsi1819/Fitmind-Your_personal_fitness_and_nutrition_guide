import React, { useState, useEffect } from 'react';
import {
  FlaskConical,
  Play,
  RotateCcw,
  Sparkles,
  ArrowLeft,
  Cpu,
  Layers,
  Terminal,
  Database,
  ShieldAlert,
  CheckCircle2,
  AlertTriangle,
  Info,
  ChevronDown,
  ChevronUp,
  BarChart3,
  MessageSquare,
  FileCode,
} from 'lucide-react';
import { FitnessProfile, NlpAnalysisResult } from '../types';
import { analyzeText } from '../nlp/pipeline';
import { runEvaluation } from '../nlp/modules/evaluator';

interface NlpLabViewProps {
  onBackToChat: () => void;
  latestUserChatMessage?: string;
  profile?: FitnessProfile;
}

const EXAMPLE_QUERIES = [
  'Build a 4-day hypertrophy program with 20 kg dumbbells',
  'I have sharp lower back pain and cannot do heavy deadlifts',
  'How much protein should a vegan eat to lose weight without cardio?',
  'Where should my elbows flare during a flat bench press?',
  'What does the scientific literature say about hypertrophy rep ranges?',
  'What is the capital city of France and its population?',
];

export const NlpLabView: React.FC<NlpLabViewProps> = ({
  onBackToChat,
  latestUserChatMessage,
  profile,
}) => {
  const [inputText, setInputText] = useState(
    'Build a 4-day hypertrophy program with 20 kg dumbbells'
  );
  const [analysisResult, setAnalysisResult] = useState<NlpAnalysisResult | null>(null);
  const [activePanel, setActivePanel] = useState<
    'preprocessing' | 'pos' | 'ner' | 'intent' | 'slots' | 'evaluation'
  >('intent');
  const [evaluationData, setEvaluationData] = useState<ReturnType<typeof runEvaluation> | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);

  // Run initial analysis on mount
  useEffect(() => {
    const res = analyzeText(inputText, profile);
    setAnalysisResult(res);
  }, []);

  const handleAnalyze = () => {
    if (!inputText.trim()) return;
    const res = analyzeText(inputText, profile);
    setAnalysisResult(res);
  };

  const handleClear = () => {
    setInputText('');
    setAnalysisResult(null);
  };

  const handleLoadLatestChat = () => {
    if (latestUserChatMessage) {
      setInputText(latestUserChatMessage);
      const res = analyzeText(latestUserChatMessage, profile);
      setAnalysisResult(res);
    }
  };

  const handleRunEvaluation = () => {
    setIsEvaluating(true);
    setTimeout(() => {
      const res = runEvaluation();
      setEvaluationData(res);
      setIsEvaluating(false);
      setActivePanel('evaluation');
    }, 100);
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-6 bg-[#fbf8f2] text-[#19211c] font-sans-ui">
      <div className="mx-auto max-w-5xl space-y-6">
        {/* Navigation Bar */}
        <div className="flex items-center justify-between">
          <button
            onClick={onBackToChat}
            className="flex items-center space-x-1.5 text-xs font-semibold text-[#1f4d36] hover:text-[#163827] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to FitMind Coach</span>
          </button>

          <div className="flex items-center space-x-2">
            <span className="rounded-full bg-[#eef4f0] px-2.5 py-0.5 text-[10px] font-mono font-bold text-[#1f4d36] border border-[#d2e3d7]">
              PHASE 2 ACTIVE
            </span>
            <span className="text-[11px] text-[#576159] font-mono">
              Deterministic In-Browser NLP
            </span>
          </div>
        </div>

        {/* Hero Title */}
        <div className="relative overflow-hidden rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-6 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7]">
                <FlaskConical className="h-6 w-6" />
              </div>
              <div>
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733] block">
                  MODULE B · LINGUISTIC PIPELINE
                </span>
                <h1 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
                  Explainable NLP Laboratory
                </h1>
                <p className="mt-0.5 text-xs text-[#576159]">
                  Inspect text normalization, POS tagging, named entities, TF-IDF Bayesian intent classification, and structured slots
                </p>
              </div>
            </div>

            <button
              onClick={handleRunEvaluation}
              disabled={isEvaluating}
              className="flex items-center space-x-1.5 rounded-full border border-[#1f4d36] bg-[#ffffff] px-4 py-2 text-xs font-semibold text-[#1f4d36] hover:bg-[#eef4f0] transition-colors shadow-sm"
            >
              <BarChart3 className="h-3.5 w-3.5" />
              <span>{isEvaluating ? 'Evaluating...' : 'Run Test-Set Evaluation'}</span>
            </button>
          </div>
        </div>

        {/* Input & Controls Box */}
        <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 shadow-sm">
          <label className="text-xs font-bold text-[#19211c] flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#ad5733]">Input Sentence to Analyze:</span>
            <span className="text-[11px] text-[#7d887f] font-normal">
              {inputText.length} characters
            </span>
          </label>

          <textarea
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            rows={3}
            placeholder="Type any fitness question, workout query, or out-of-domain sentence..."
            className="mt-2 w-full rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3 text-xs text-[#19211c] placeholder-[#7d887f] focus:border-[#1f4d36] focus:outline-none focus:ring-1 focus:ring-[#1f4d36]"
          />

          {/* Example Starter Buttons */}
          <div className="mt-3">
            <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
              Preset Test Queries:
            </span>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {EXAMPLE_QUERIES.map((q, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setInputText(q);
                    const res = analyzeText(q, profile);
                    setAnalysisResult(res);
                  }}
                  className="rounded-lg border border-[#e8e1d3] bg-[#ffffff] px-2.5 py-1 text-[11px] text-[#576159] hover:border-[#1f4d36] hover:text-[#1f4d36] transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Action Bar */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-[#e8e1d3] pt-3">
            <div className="flex items-center space-x-2">
              <button
                onClick={handleAnalyze}
                disabled={!inputText.trim()}
                className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#163827] transition-opacity disabled:opacity-40"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>Execute NLP Pipeline</span>
              </button>

              <button
                onClick={handleClear}
                className="flex items-center space-x-1.5 rounded-full border border-[#e8e1d3] bg-[#ffffff] px-3.5 py-2 text-xs font-medium text-[#576159] hover:bg-[#fbf8f2] transition-colors"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>

            {latestUserChatMessage && (
              <button
                onClick={handleLoadLatestChat}
                className="flex items-center space-x-1.5 rounded-full border border-[#1f4d36]/40 bg-[#eef4f0] px-3.5 py-1.5 text-xs font-semibold text-[#1f4d36] hover:bg-[#d2e3d7]/50 transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Analyze Latest Chat Message</span>
              </button>
            )}
          </div>
        </div>

        {/* Panel Switcher Navigation */}
        <div className="flex flex-wrap gap-2 border-b border-[#e8e1d3] pb-2">
          {[
            { id: 'intent', label: '1. Intent Classification', icon: Layers },
            { id: 'slots', label: '2. Structured Slots (JSON)', icon: Database },
            { id: 'ner', label: '3. Named Entities (NER)', icon: Cpu },
            { id: 'pos', label: '4. Part-of-Speech Tagging', icon: Terminal },
            { id: 'preprocessing', label: '5. Preprocessing & Tokens', icon: FileCode },
            { id: 'evaluation', label: '6. Test-Set Benchmark (F1/Accuracy)', icon: BarChart3 },
          ].map((tab) => {
            const Icon = tab.icon;
            const isActive = activePanel === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActivePanel(tab.id as any)}
                className={`flex items-center space-x-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-[#1f4d36] text-white font-semibold shadow-sm'
                    : 'bg-[#ffffff] border border-[#e8e1d3] text-[#576159] hover:border-[#1f4d36]/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* ANALYSIS RESULTS VIEWPORT */}
        {analysisResult && (
          <div className="space-y-6">
            {/* PANEL 1: INTENT CLASSIFICATION */}
            {activePanel === 'intent' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <Layers className="h-4 w-4 text-[#1f4d36]" />
                      <span>Multinomial Naive Bayes Intent Prediction</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Trained on 12 distinct classes using TF-IDF feature weighting and Laplace smoothing
                    </p>
                  </div>
                  <span className="font-mono text-xs text-[#576159]">
                    Latency: {analysisResult.pipelineLatencyMs} ms
                  </span>
                </div>

                {/* Top Prediction Banner */}
                <div
                  className={`rounded-xl border p-4 ${
                    analysisResult.intent.isLowConfidence
                      ? 'border-[#ad5733]/40 bg-[#ad5733]/5'
                      : 'border-[#1f4d36]/30 bg-[#eef4f0]'
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                        Predicted Intent
                      </span>
                      <h3 className="font-serif-editorial text-xl font-bold text-[#19211c]">
                        {analysisResult.intent.intentLabel}{' '}
                        <code className="text-xs font-mono font-normal text-[#1f4d36] bg-[#ffffff] border border-[#e8e1d3] px-2 py-0.5 rounded">
                          [{analysisResult.intent.intent}]
                        </code>
                      </h3>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#576159]">
                        Calculated Probability
                      </span>
                      <p className="font-serif-editorial text-2xl font-bold text-[#1f4d36]">
                        {(analysisResult.intent.confidence * 100).toFixed(1)}%
                      </p>
                    </div>
                  </div>

                  {/* Low Confidence Warning */}
                  {analysisResult.intent.isLowConfidence && (
                    <div className="mt-3 flex items-start space-x-2 rounded-lg border border-[#ad5733]/40 bg-[#ffffff] p-2.5 text-xs text-[#ad5733]">
                      <AlertTriangle className="h-4 w-4 text-[#ad5733] shrink-0 mt-0.5" />
                      <div>
                        <strong>Low Confidence / Boundary Notice:</strong> The classifier observed a small margin (
                        {(analysisResult.intent.marginToNext * 100).toFixed(1)}%) between the top candidate and alternatives. FitMind will ask a clarifying question rather than forcing assumptions.
                      </div>
                    </div>
                  )}

                  {/* Routing Action */}
                  <div className="mt-4 border-t border-[#e8e1d3] pt-3 text-xs space-y-1">
                    <div className="flex items-center space-x-1.5 text-[#1f4d36] font-semibold">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>{analysisResult.intent.routingAction}</span>
                    </div>
                    <p className="text-[#576159] text-[11px] leading-relaxed">
                      {analysisResult.intent.routingExplanation}
                    </p>
                  </div>
                </div>

                {/* Probability Distribution Chart */}
                <div>
                  <h4 className="text-xs font-bold text-[#19211c] mb-2.5">
                    Posterior Probability Distribution Across Classes:
                  </h4>
                  <div className="space-y-2">
                    {analysisResult.intent.probabilities.slice(0, 6).map((item) => (
                      <div key={item.intent} className="space-y-1 text-xs">
                        <div className="flex justify-between text-[11px]">
                          <span className="font-medium text-[#19211c]">
                            {item.label} <code className="text-[10px] text-[#576159]">({item.intent})</code>
                          </span>
                          <span className="font-mono text-[#1f4d36] font-bold">
                            {(item.probability * 100).toFixed(1)}%
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-[#f4efe4] overflow-hidden">
                          <div
                            className="h-full bg-[#1f4d36] rounded-full transition-all duration-300"
                            style={{ width: `${Math.max(item.probability * 100, 2)}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Educational Explanation Box */}
                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-2 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>How Intent Classification Powers FitMind:</span>
                  </span>
                  <p>
                    <strong>Purpose:</strong> By mapping user text to specific functional intents before generation, FitMind selects appropriate safety guidelines, prompts, and tone.
                  </p>
                  <p>
                    <strong>Limitations:</strong> Highly ambiguous, short, or multi-topic prompts require secondary slot conflict resolution, which is managed in the Structured Entity panel.
                  </p>
                </div>
              </div>
            )}

            {/* PANEL 2: STRUCTURED SLOTS (JSON) */}
            {activePanel === 'slots' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <Database className="h-4 w-4 text-[#1f4d36]" />
                      <span>Extracted Slot Schema & Provenance</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Standardized data representation passed to the coaching engine with provenance tags
                    </p>
                  </div>
                </div>

                {/* JSON Display */}
                <div className="relative rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 font-mono text-xs text-[#19211c] overflow-x-auto">
                  <pre>{JSON.stringify(analysisResult.structuredSlots, null, 2)}</pre>
                </div>

                {/* Field-by-field provenance table */}
                <div>
                  <h4 className="text-xs font-bold text-[#19211c] mb-2">
                    Slot Provenance (Source Verification):
                  </h4>
                  <div className="overflow-x-auto rounded-xl border border-[#e8e1d3]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#fbf8f2] text-[#576159] uppercase text-[10px] font-mono">
                        <tr>
                          <th className="p-2.5">Slot Name</th>
                          <th className="p-2.5">Extracted Value</th>
                          <th className="p-2.5">Provenance Source</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8e1d3] text-[#19211c]">
                        {Object.entries(analysisResult.structuredSlots.provenance).map(
                          ([slotKey, source]) => {
                            const val = (analysisResult.structuredSlots as any)[slotKey];
                            const valStr = Array.isArray(val)
                              ? val.length > 0 ? val.join(', ') : 'None'
                              : val === null || val === undefined ? 'Unknown (Not inferred)' : String(val);

                            return (
                              <tr key={slotKey} className="hover:bg-[#fbf8f2]">
                                <td className="p-2.5 font-mono text-[#1f4d36] font-semibold">{slotKey}</td>
                                <td className="p-2.5">{valStr}</td>
                                <td className="p-2.5">
                                  <span
                                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                      source === 'ner_standard'
                                        ? 'bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7]'
                                        : source === 'ner_fitness_rule'
                                        ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                        : source === 'classifier'
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : source === 'user_profile'
                                        ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                        : 'bg-[#f4efe4] text-[#576159]'
                                    }`}
                                  >
                                    {source}
                                  </span>
                                </td>
                              </tr>
                            );
                          }
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-1.5 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>Integrity Guarantee:</span>
                  </span>
                  <p>
                    FitMind adheres to strict factual slot extraction: missing attributes (such as age, target sets, or calories) are <strong>never hallucinated or inferred</strong>. If absent from both the prompt and user profile, they remain explicitly <code className="text-[#1f4d36]">null</code>.
                  </p>
                </div>
              </div>
            )}

            {/* PANEL 3: NAMED ENTITY RECOGNITION */}
            {activePanel === 'ner' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <Cpu className="h-4 w-4 text-[#1f4d36]" />
                      <span>Named Entity Recognition (NER)</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Standard pretrained entities alongside custom fitness domain gazetteers
                    </p>
                  </div>
                  <span className="text-xs text-[#1f4d36] font-bold">
                    {analysisResult.entities.length} Entities Detected
                  </span>
                </div>

                {analysisResult.entities.length === 0 ? (
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-6 text-center text-xs text-[#576159]">
                    No discrete entities detected in this sentence. Try including specific exercises (e.g. "squat"), equipment ("dumbbells"), weights ("20 kg"), or body parts ("shoulders").
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#e8e1d3]">
                    <table className="w-full text-left text-xs">
                      <thead className="bg-[#fbf8f2] text-[#576159] uppercase text-[10px] font-mono">
                        <tr>
                          <th className="p-2.5">Entity Text</th>
                          <th className="p-2.5">Category</th>
                          <th className="p-2.5">Offsets [Start, End]</th>
                          <th className="p-2.5">Detection Method</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#e8e1d3] text-[#19211c]">
                        {analysisResult.entities.map((ent, idx) => (
                          <tr key={idx} className="hover:bg-[#fbf8f2]">
                            <td className="p-2.5 font-bold text-[#19211c]">"{ent.text}"</td>
                            <td className="p-2.5">
                              <span className="rounded-md bg-[#eef4f0] border border-[#d2e3d7] px-2 py-0.5 text-[11px] text-[#1f4d36] font-medium">
                                {ent.categoryLabel}
                              </span>
                            </td>
                            <td className="p-2.5 font-mono text-[#576159]">
                              [{ent.startOffset}, {ent.endOffset}]
                            </td>
                            <td className="p-2.5">
                              <span
                                className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                                  ent.detectionMethod === 'standard_pretrained_ner'
                                    ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                    : 'bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7]'
                                }`}
                              >
                                {ent.detectionMethod === 'standard_pretrained_ner'
                                  ? 'Standard Pretrained'
                                  : 'Custom Fitness Rule'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-1.5 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>Distinction Between Standard and Custom NER:</span>
                  </span>
                  <p>
                    Standard NLP libraries naturally recognize generic numeric quantities, units, and durations ("20 kg", "4 days"). FitMind pairs this with specialized fitness lexicons recognizing exercises ("Bulgarian split squats"), equipment ("dumbbells"), and anatomical regions ("rotator cuff").
                  </p>
                </div>
              </div>
            )}

            {/* PANEL 4: PART-OF-SPEECH TAGGING */}
            {activePanel === 'pos' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <Terminal className="h-4 w-4 text-[#1f4d36]" />
                      <span>Part-of-Speech (POS) Tagging</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Syntactic tokenization and grammatical role assignment using Penn Treebank standards
                    </p>
                  </div>
                  <span className="text-xs text-[#576159] font-mono">
                    {analysisResult.pos.tags.length} Tokens Tagged
                  </span>
                </div>

                {/* Syntactic Role Summary */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                      Core Actions (Verbs)
                    </span>
                    <p className="mt-1 text-xs font-semibold text-[#19211c]">
                      {analysisResult.pos.actionsIdentified.length > 0
                        ? analysisResult.pos.actionsIdentified.join(', ')
                        : 'None detected'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                      Objects & Concepts (Nouns)
                    </span>
                    <p className="mt-1 text-xs font-semibold text-[#19211c]">
                      {analysisResult.pos.objectsIdentified.length > 0
                        ? analysisResult.pos.objectsIdentified.join(', ')
                        : 'None detected'}
                    </p>
                  </div>

                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                      Modifiers (Adj / Adv)
                    </span>
                    <p className="mt-1 text-xs font-semibold text-[#19211c]">
                      {analysisResult.pos.modifiersIdentified.length > 0
                        ? analysisResult.pos.modifiersIdentified.join(', ')
                        : 'None detected'}
                    </p>
                  </div>
                </div>

                {/* Token Table */}
                <div className="overflow-x-auto rounded-xl border border-[#e8e1d3] max-h-96">
                  <table className="w-full text-left text-xs">
                    <thead className="sticky top-0 bg-[#fbf8f2] text-[#576159] uppercase text-[10px] font-mono">
                      <tr>
                        <th className="p-2.5">Token</th>
                        <th className="p-2.5">POS Tag</th>
                        <th className="p-2.5">Grammatical Role in Fitness Request</th>
                        <th className="p-2.5">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#e8e1d3] text-[#19211c]">
                      {analysisResult.pos.tags.map((item, idx) => (
                        <tr key={idx} className="hover:bg-[#fbf8f2]">
                          <td className="p-2.5 font-bold text-[#19211c]">"{item.token}"</td>
                          <td className="p-2.5 font-mono text-[#1f4d36] font-semibold">{item.tag}</td>
                          <td className="p-2.5 text-[#19211c]">{item.grammaticalRole}</td>
                          <td className="p-2.5 text-[#576159] text-[11px]">{item.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-1.5 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>Linguistic Interpretation:</span>
                  </span>
                  <p>
                    POS tagging decomposes natural language into functional units. In workout prompts, imperative verbs (VB) specify the request action (e.g. "build", "check"), cardinal values (CD) indicate volume or intensity ("4", "20"), and nouns (NN/NNS) identify anatomical targets or equipment.
                  </p>
                </div>
              </div>
            )}

            {/* PANEL 5: PREPROCESSING & TOKENIZATION */}
            {activePanel === 'preprocessing' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <FileCode className="h-4 w-4 text-[#1f4d36]" />
                      <span>Text Normalization & Tokenization</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Preserving negation, quantities, units, and safety terms across normalization
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                      Original Input Text
                    </span>
                    <p className="mt-1 font-mono text-[#19211c]">{analysisResult.preprocessing.originalText}</p>
                  </div>

                  <div className="rounded-xl border border-[#d2e3d7] bg-[#eef4f0] p-3.5">
                    <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#1f4d36]">
                      Normalized Form
                    </span>
                    <p className="mt-1 font-mono text-[#1f4d36] font-semibold">
                      {analysisResult.preprocessing.normalizedText}
                    </p>
                  </div>
                </div>

                {/* Preserved Critical Terms */}
                <div>
                  <h4 className="text-xs font-bold text-[#19211c] mb-2">
                    Critical Negation & Safety Terms Preserved:
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {analysisResult.preprocessing.preservedTerms.length > 0 ? (
                      analysisResult.preprocessing.preservedTerms.map((term, i) => (
                        <span
                          key={i}
                          className="rounded-lg bg-red-50 border border-red-200 px-2.5 py-1 text-xs font-bold text-red-800"
                        >
                          ⚠️ {term} (Preserved)
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#7d887f]">
                        None detected (sentence does not contain negation or acute red-flags)
                      </span>
                    )}
                  </div>
                </div>

                {/* Tokens Ordered Stream */}
                <div>
                  <h4 className="text-xs font-bold text-[#19211c] mb-2">
                    Ordered Tokens Stream ({analysisResult.preprocessing.tokens.length} tokens):
                  </h4>
                  <div className="flex flex-wrap gap-1.5 p-3 rounded-xl border border-[#e8e1d3] bg-[#fbf8f2]">
                    {analysisResult.preprocessing.tokens.map((tok) => (
                      <div
                        key={tok.index}
                        className={`flex items-center space-x-1 rounded-lg px-2 py-1 text-xs border ${
                          tok.isNegationTerm
                            ? 'border-red-300 bg-red-50 text-red-800 font-bold'
                            : 'border-[#e8e1d3] bg-[#ffffff] text-[#19211c]'
                        }`}
                      >
                        <span className="text-[9px] text-[#7d887f] font-mono">#{tok.index}</span>
                        <span>{tok.text}</span>
                        {tok.punctuationChar && (
                          <span className="text-[#1f4d36] font-mono">{tok.punctuationChar}</span>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PANEL 6: TEST-SET BENCHMARK & EVALUATION */}
            {activePanel === 'evaluation' && (
              <div className="rounded-2xl border border-[#e8e1d3] bg-[#ffffff] p-5 space-y-5 shadow-sm">
                <div className="flex items-center justify-between border-b border-[#e8e1d3] pb-3">
                  <div>
                    <h2 className="font-serif-editorial text-base font-bold text-[#19211c] flex items-center space-x-2">
                      <BarChart3 className="h-4 w-4 text-[#1f4d36]" />
                      <span>Held-Out Test Set Evaluation Benchmark</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      Real un-hardcoded accuracy and Macro-F1 calculated on 24 held-out challenge queries
                    </p>
                  </div>
                  <button
                    onClick={handleRunEvaluation}
                    disabled={isEvaluating}
                    className="rounded-full bg-[#1f4d36] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#163827] transition-colors shadow-sm"
                  >
                    {isEvaluating ? 'Re-evaluating...' : 'Re-run Evaluation'}
                  </button>
                </div>

                {evaluationData ? (
                  <div className="space-y-5">
                    {/* Top Metric Cards */}
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-center">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                          Observed Accuracy
                        </span>
                        <p className="mt-1 font-serif-editorial text-2xl font-bold text-[#1f4d36]">
                          {(evaluationData.metrics.accuracy * 100).toFixed(1)}%
                        </p>
                        <span className="text-[10px] text-[#576159]">
                          {Math.round(evaluationData.metrics.accuracy * evaluationData.metrics.testCount)} / {evaluationData.metrics.testCount} Correct
                        </span>
                      </div>

                      <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-center">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                          Macro-Averaged F1
                        </span>
                        <p className="mt-1 font-serif-editorial text-2xl font-bold text-[#1f4d36]">
                          {(evaluationData.metrics.macroF1 * 100).toFixed(1)}%
                        </p>
                        <span className="text-[10px] text-[#576159]">Across 12 classes</span>
                      </div>

                      <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-center">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                          Macro Precision
                        </span>
                        <p className="mt-1 font-serif-editorial text-2xl font-bold text-[#19211c]">
                          {(evaluationData.metrics.macroPrecision * 100).toFixed(1)}%
                        </p>
                        <span className="text-[10px] text-[#576159]">Positive Predictive Value</span>
                      </div>

                      <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-3.5 text-center">
                        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-[#ad5733]">
                          Macro Recall
                        </span>
                        <p className="mt-1 font-serif-editorial text-2xl font-bold text-[#19211c]">
                          {(evaluationData.metrics.macroRecall * 100).toFixed(1)}%
                        </p>
                        <span className="text-[10px] text-[#576159]">True Positive Sensitivity</span>
                      </div>
                    </div>

                    {/* Individual Samples Table */}
                    <div>
                      <h4 className="text-xs font-bold text-[#19211c] mb-2">
                        Individual Evaluation Samples Breakdown:
                      </h4>
                      <div className="overflow-x-auto rounded-xl border border-[#e8e1d3] max-h-80">
                        <table className="w-full text-left text-xs">
                          <thead className="sticky top-0 bg-[#fbf8f2] text-[#576159] uppercase text-[10px] font-mono">
                            <tr>
                              <th className="p-2.5">Status</th>
                              <th className="p-2.5">Test Text</th>
                              <th className="p-2.5">True Intent</th>
                              <th className="p-2.5">Predicted Intent</th>
                              <th className="p-2.5">Confidence</th>
                              <th className="p-2.5">Category</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#e8e1d3] text-[#19211c]">
                            {evaluationData.sampleResults.map((sample) => (
                              <tr key={sample.id} className="hover:bg-[#fbf8f2]">
                                <td className="p-2.5">
                                  {sample.isCorrect ? (
                                    <span className="rounded-full bg-[#eef4f0] border border-[#d2e3d7] px-2 py-0.5 text-[10px] font-mono font-bold text-[#1f4d36]">
                                      PASS
                                    </span>
                                  ) : (
                                    <span className="rounded-full bg-red-50 border border-red-200 px-2 py-0.5 text-[10px] font-mono font-bold text-red-800">
                                      FAIL
                                    </span>
                                  )}
                                </td>
                                <td className="p-2.5 max-w-xs truncate text-[#19211c]">
                                  "{sample.text}"
                                </td>
                                <td className="p-2.5 font-mono text-[11px] text-[#576159]">
                                  {sample.trueIntent}
                                </td>
                                <td className="p-2.5 font-mono text-[11px] text-[#1f4d36] font-semibold">
                                  {sample.predictedIntent}
                                </td>
                                <td className="p-2.5 font-mono text-[#1f4d36] font-bold">
                                  {(sample.confidence * 100).toFixed(1)}%
                                </td>
                                <td className="p-2.5 text-[10px] text-[#576159]">
                                  {sample.testType}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-8 text-center space-y-3">
                    <BarChart3 className="mx-auto h-8 w-8 text-[#1f4d36]" />
                    <p className="text-xs text-[#576159]">
                      Click the button below to compute actual, non-hardcoded evaluation metrics across the 24 held-out test challenges (including negation, out-of-domain, typos, and units).
                    </p>
                    <button
                      onClick={handleRunEvaluation}
                      className="rounded-full bg-[#1f4d36] px-5 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#163827]"
                    >
                      Run Evaluation Benchmark
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
