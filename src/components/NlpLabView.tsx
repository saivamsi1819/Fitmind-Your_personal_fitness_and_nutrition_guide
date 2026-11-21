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
  MessageSquare,
  FileCode,
} from 'lucide-react';
import { FitnessProfile, NlpAnalysisResult } from '../types';
import { analyzeText, analyzeTextAsync } from '../nlp/pipeline';
import { TRAINING_SAMPLES } from '../nlp/data/trainingData';

interface NlpLabViewProps {
  onBackToChat: () => void;
  latestUserChatMessage?: string;
  profile?: FitnessProfile;
}

const EXAMPLE_QUERIES = [
  'Build a 4-day hypertrophy program with 20 kg dumbbells',
  'Barack Obama met Sundar Pichai at Google headquarters in Mountain View, California.',
  'Vamsi and Priya Sharma presented Windows 11 at Stanford University in London.',
  'Dr. Stuart McGill at ACSM recommends Romanian deadlifts with 20 kg dumbbells in London',
  'I have sharp lower back pain and cannot do heavy deadlifts',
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
  const [analysisResult, setAnalysisResult] = useState<NlpAnalysisResult | null>(() =>
    analyzeText('Build a 4-day hypertrophy program with 20 kg dumbbells', profile)
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [activePanel, setActivePanel] = useState<
    'preprocessing' | 'pos' | 'ner' | 'intent' | 'slots'
  >('intent');

  /**
   * Executes the full NLP pipeline using local ONNX Xenova/all-MiniLM-L6-v2 intent classification
   * + Compromise.js POS & NER (zero external API calls).
   */
  const executeAnalysis = async (query: string) => {
    if (!query.trim()) return;
    setIsAnalyzing(true);
    try {
      const res = await analyzeTextAsync(query, profile);
      setAnalysisResult(res);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Ensure initial analysis runs MiniLM classifier on mount
  useEffect(() => {
    void executeAnalysis(inputText);
  }, []);

  const handleAnalyze = () => {
    void executeAnalysis(inputText);
  };

  const handleClear = () => {
    setInputText('');
    setAnalysisResult(null);
  };

  const handleLoadLatestChat = () => {
    if (latestUserChatMessage) {
      setInputText(latestUserChatMessage);
      executeAnalysis(latestUserChatMessage);
    }
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto px-4 py-6 sm:px-8 lg:px-12 bg-[#fbf8f2] text-[#19211c] font-sans-ui">
      <div className="mx-auto max-w-[1360px] space-y-6">
        {/* Navigation Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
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
              100% Local TypeScript NLP (Zero API Calls)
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
                  Inspect text normalization, Compromise.js POS, open-domain Xenova/bert-base-NER + domain entities, Xenova/all-MiniLM-L6-v2 intent classification, and structured slots
                </p>
              </div>
            </div>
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
            placeholder="Type any sentence — people's names, companies, cities, events, or fitness queries..."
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
                    executeAnalysis(q);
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
                disabled={!inputText.trim() || isAnalyzing}
                className="flex items-center space-x-1.5 rounded-full bg-[#1f4d36] px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-[#163827] transition-opacity disabled:opacity-40"
              >
                <Play className="h-3 w-3 fill-current" />
                <span>{isAnalyzing ? 'Running Local Models...' : 'Execute NLP Pipeline'}</span>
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
                      <span>Sentence Embedding Intent Prediction (Xenova/all-MiniLM-L6-v2)</span>
                    </h2>
                    <p className="text-[11px] text-[#576159]">
                      384-d semantic vectors scored across {TRAINING_SAMPLES.length} training prototypes (12 classes × 80) + regularized Softmax linear head
                    </p>
                  </div>
                  <div className="text-right font-mono text-[11px] text-[#576159]">
                    <div>Latency: {analysisResult.pipelineLatencyMs} ms</div>
                    {analysisResult.intent.knownVocabCoverage !== undefined && (
                      <div>
                        Semantic alignment: {(analysisResult.intent.knownVocabCoverage * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>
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
                        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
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

                {/* Feature Attribution: Per-Token Log-Likelihood Delta */}
                {analysisResult.intent.topTokenContributions &&
                  analysisResult.intent.topTokenContributions.length > 0 && (
                    <div className="border-t border-[#f4efe4] pt-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                        <h4 className="text-xs font-bold text-[#19211c]">
                          Semantic Evidence Attribution (Nearest Training Prototypes vs. Runner-Up Centroid):
                        </h4>
                        {analysisResult.intent.oovRejectionTriggered && (
                          <span className="rounded-full bg-[#ad5733]/10 border border-[#ad5733]/30 px-2.5 py-0.5 text-[10px] font-mono font-semibold text-[#ad5733]">
                            OOV Gate Active (Out-of-Domain Rejected)
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        {analysisResult.intent.topTokenContributions.map((contrib, i) => (
                          <div
                            key={`${contrib.feature}-${i}`}
                            className="flex items-center justify-between rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 truncate">
                              <code className="font-mono font-semibold text-[#19211c]">
                                {contrib.feature}
                              </code>
                              <span className="ml-1.5 text-[10px] font-mono uppercase text-[#838e85]">
                                {contrib.kind === 'semantic_prototype' ? 'proto' : contrib.kind}
                              </span>
                            </div>
                            <span
                              className={`font-mono text-[11px] font-bold shrink-0 ml-2 ${
                                contrib.logLikelihoodDelta >= 0 ? 'text-[#1f4d36]' : 'text-[#ad5733]'
                              }`}
                            >
                              {contrib.logLikelihoodDelta >= 0 ? '+' : ''}
                              {contrib.logLikelihoodDelta.toFixed(2)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                {/* Educational Explanation Box */}
                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-2 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>How Sentence Embedding Intent Classification Powers FitMind:</span>
                  </span>
                  <p>
                    <strong>Semantic Understanding:</strong> Encoding queries into a 384-d unit vector with local ONNX <code className="text-[#1f4d36]">Xenova/all-MiniLM-L6-v2</code> captures paraphrases and synonyms naturally (for example, matching <em>&quot;shed belly weight&quot;</em> to <code>weight_loss</code> even if &quot;shed&quot; never appeared verbatim in training).
                  </p>
                  <p>
                    <strong>Limitations:</strong> Highly ambiguous prompts trigger a low-confidence margin warning, while multi-entity constraints rely on Compromise.js NER and the Structured Slot extractor.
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
                      Open-domain deep-learning NER via local <code className="text-[#1f4d36]">Xenova/bert-base-NER</code> (People, Organizations, Locations, Misc) + Compromise.js general/quantitative NER + optional fitness lexicon layer
                    </p>
                  </div>
                  <span className="text-xs text-[#1f4d36] font-bold">
                    {analysisResult.entities.length} Entities Detected
                  </span>
                </div>

                {analysisResult.entities.length === 0 ? (
                  <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-6 text-center text-xs text-[#576159]">
                    No discrete entities detected in this sentence. Try typing people&apos;s names (e.g. &quot;Sundar Pichai&quot;), organizations (&quot;Google&quot;), locations (&quot;London&quot;), events (&quot;Nobel Prize&quot;), quantities (&quot;20 kg&quot;), or exercises.
                  </div>
                ) : (
                  <>
                    {/* Inline Highlighted Span Ribbon */}
                    <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 space-y-2">
                      <span className="text-[10px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold block">
                        INLINE ENTITY SPAN ANNOTATION
                      </span>
                      <div className="text-sm leading-loose text-[#19211c]">
                        {(() => {
                          const text = analysisResult.inputText;
                          const sorted = [...analysisResult.entities].sort(
                            (a, b) => a.startOffset - b.startOffset
                          );
                          const nodes: React.ReactNode[] = [];
                          let cursor = 0;
                          sorted.forEach((ent, i) => {
                            if (ent.startOffset > cursor) {
                              nodes.push(
                                <span key={`plain-${i}`}>
                                  {text.slice(cursor, ent.startOffset)}
                                </span>
                              );
                            }
                            if (ent.startOffset >= cursor) {
                              const isInjury = ent.category === 'injury_limitation';
                              nodes.push(
                                <span
                                  key={`ent-${i}`}
                                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 mx-0.5 text-xs font-semibold ${
                                    isInjury
                                      ? 'bg-red-50 border-red-200 text-red-900'
                                      : ent.detectionMethod === 'bert_transformer_ner'
                                      ? 'bg-purple-50 border-purple-200 text-purple-900'
                                      : ent.detectionMethod === 'compromise_ner'
                                      ? 'bg-blue-50 border-blue-200 text-blue-900'
                                      : ent.detectionMethod === 'fuzzy_gazetteer_ner'
                                      ? 'bg-amber-50 border-amber-200 text-amber-900'
                                      : 'bg-[#eef4f0] border-[#d2e3d7] text-[#1f4d36]'
                                  }`}
                                >
                                  <span>{text.slice(ent.startOffset, ent.endOffset)}</span>
                                  <span className="text-[9px] font-mono uppercase opacity-75">
                                    {ent.entityTag || ent.category.replace(/_/g, ' ')}
                                  </span>
                                </span>
                              );
                              cursor = ent.endOffset;
                            }
                          });
                          if (cursor < text.length) {
                            nodes.push(<span key="plain-tail">{text.slice(cursor)}</span>);
                          }
                          return nodes;
                        })()}
                      </div>
                    </div>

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
                                    ent.detectionMethod === 'bert_transformer_ner'
                                      ? 'bg-purple-50 text-purple-800 border border-purple-200'
                                      : ent.detectionMethod === 'compromise_ner'
                                      ? 'bg-blue-50 text-blue-800 border border-blue-200'
                                      : ent.detectionMethod === 'fuzzy_gazetteer_ner'
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-[#eef4f0] text-[#1f4d36] border border-[#d2e3d7]'
                                  }`}
                                >
                                  {ent.detectionMethod === 'bert_transformer_ner'
                                    ? `Xenova/bert-base-NER (${ent.entityTag}${ent.confidence !== undefined ? ` · ${Math.round(ent.confidence * 100)}%` : ''})`
                                    : ent.detectionMethod === 'compromise_ner'
                                    ? `Compromise.js NER (${ent.entityTag || 'NER'})`
                                    : ent.detectionMethod === 'fuzzy_gazetteer_ner'
                                    ? `Fuzzy Typo Recovery → ${ent.normalizedValue}`
                                    : 'Custom Fitness Lexicon'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                <div className="rounded-xl border border-[#e8e1d3] bg-[#fbf8f2] p-4 text-xs space-y-1.5 text-[#576159]">
                  <span className="font-bold text-[#19211c] flex items-center space-x-1.5">
                    <Info className="h-3.5 w-3.5 text-[#1f4d36]" />
                    <span>Open-Domain Xenova/bert-base-NER + Hybrid Layer Architecture:</span>
                  </span>
                  <p>
                    Local ONNX <code className="text-[#1f4d36]">Xenova/bert-base-NER</code> runs unrestricted across any topic to classify People (<code className="text-[#1f4d36]">PER</code>), Organizations (<code className="text-[#1f4d36]">ORG</code>), Locations (<code className="text-[#1f4d36]">LOC</code>), and Miscellaneous proper nouns (<code className="text-[#1f4d36]">MISC</code>) with full BIO WordPiece subword reconstruction and confidence scores. Compromise.js complements it with lowercase name fallback and numeric/temporal parsing, while fitness lexicons and Levenshtein typo recovery add optional domain tags — 100% offline in project <code className="text-[#1f4d36]">.cache/</code>.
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
                      Compromise.js statistical/lexicon POS analysis mapped to Penn Treebank tags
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
          </div>
        )}
      </div>
    </div>
  );
};
