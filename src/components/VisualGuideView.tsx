import React, { useEffect, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Dumbbell,
  Eye,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {
  ALL_VISUAL_ITEMS,
  EQUIPMENT_VISUALS,
  EXERCISE_VISUALS,
  VisualCatalogItem,
  getVisualItemById,
} from '../utils/visualCatalog';

interface VisualGuideViewProps {
  focusedVisualId: string | null;
  onSelectVisualFocus: (id: string | null) => void;
  returnTabLabel?: string | null;
  onReturnBack?: () => void;
  onAskCoachAboutItem?: (item: VisualCatalogItem) => void;
}

export const VisualGuideView: React.FC<VisualGuideViewProps> = ({
  focusedVisualId,
  onSelectVisualFocus,
  returnTabLabel,
  onReturnBack,
  onAskCoachAboutItem,
}) => {
  const [sectionTab, setSectionTab] = useState<'all' | 'exercise' | 'equipment'>('all');
  const [zoomedItem, setZoomedItem] = useState<VisualCatalogItem | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const focusedItem = getVisualItemById(focusedVisualId);

  // Ensure focused item's section is visible and scroll smoothly into view
  useEffect(() => {
    if (!focusedVisualId) return;
    const item = getVisualItemById(focusedVisualId);
    if (item && sectionTab !== 'all' && sectionTab !== item.kind) {
      setSectionTab('all');
    }

    const timer = window.setTimeout(() => {
      const targetEl = cardRefs.current[focusedVisualId];
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 90);

    return () => window.clearTimeout(timer);
  }, [focusedVisualId, sectionTab]);

  const showExercises = sectionTab === 'all' || sectionTab === 'exercise';
  const showEquipment = sectionTab === 'all' || sectionTab === 'equipment';

  const renderCard = (item: VisualCatalogItem) => {
    const isFocused = focusedVisualId === item.id;
    const isExercise = item.kind === 'exercise';
    const indexBadge = isExercise ? `FORM 0${item.order}` : `EQUIP 0${item.order}`;

    return (
      <div
        key={item.id}
        id={`visual-${item.id}`}
        ref={(el) => {
          cardRefs.current[item.id] = el;
        }}
        className={`flex flex-col justify-between rounded-2xl border bg-[#ffffff] overflow-hidden transition-all ${
          isFocused
            ? isExercise
              ? 'border-[#ad5733] ring-2 ring-[#ad5733] shadow-lg'
              : 'border-[#1f4d36] ring-2 ring-[#1f4d36] shadow-lg'
            : 'border-[#e8e1d3] shadow-sm hover:border-[#1f4d36]/70'
        }`}
      >
        <div>
          {/* Visual Image Frame */}
          <div className="relative h-64 w-full bg-white border-b border-[#e8e1d3] p-3 flex items-center justify-center overflow-hidden group">
            <img
              src={item.imagePath}
              alt={item.name}
              loading="lazy"
              className="max-h-full max-w-full object-contain transition-transform duration-300 group-hover:scale-[1.03]"
            />

            <span
              className={`absolute top-3 left-3 rounded-md border px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider ${
                isExercise
                  ? 'bg-[#fff5ef] border-[#f2d0be] text-[#ad5733]'
                  : 'bg-[#fbf8f2]/95 border-[#e8e1d3] text-[#1f4d36]'
              }`}
            >
              {indexBadge}
            </span>

            <button
              type="button"
              onClick={() => setZoomedItem(item)}
              className="absolute top-3 right-3 inline-flex items-center space-x-1 rounded-full border border-[#e8e1d3] bg-white/95 px-2.5 py-1 text-[11px] font-medium text-[#576159] hover:border-[#1f4d36] hover:text-[#1f4d36] shadow-sm transition-colors"
              title={`Enlarge ${item.name}`}
            >
              <Eye className="h-3 w-3" />
              <span>Inspect</span>
            </button>

            {isFocused && (
              <span
                className={`absolute bottom-3 left-3 rounded-full px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-wider text-white shadow-sm ${
                  isExercise ? 'bg-[#ad5733]' : 'bg-[#1f4d36]'
                }`}
              >
                Selected Reference
              </span>
            )}
          </div>

          {/* Card Content */}
          <div className="p-5 space-y-4">
            <div>
              <span
                className={`font-mono text-[10px] uppercase tracking-wider font-semibold block ${
                  isExercise ? 'text-[#ad5733]' : 'text-[#1f4d36]'
                }`}
              >
                {item.category}
              </span>
              <h2 className="font-serif-editorial text-2xl font-bold text-[#19211c] mt-0.5 leading-tight">
                {item.name}
              </h2>
              <p className="mt-1.5 text-xs text-[#576159] leading-relaxed">{item.description}</p>
            </div>

            {isExercise ? (
              <>
                {/* Target Muscles Strip */}
                <div className="flex flex-wrap gap-1.5">
                  {item.targetMuscles.map((muscle) => (
                    <span
                      key={muscle}
                      className="rounded-md bg-[#fbf8f2] border border-[#e8e1d3] px-2 py-0.5 text-[10px] font-medium text-[#576159]"
                    >
                      {muscle}
                    </span>
                  ))}
                </div>

                {/* Proper Form Cues */}
                <div className="space-y-1.5 border-t border-[#f4efe4] pt-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#1f4d36] font-semibold block">
                    PROPER FORM CHECKLIST
                  </span>
                  <ul className="space-y-1.5 text-xs text-[#19211c]">
                    {item.formCues.map((cue, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1f4d36] shrink-0" />
                        <span className="leading-snug text-[12px] text-[#576159]">{cue}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Common Mistake Warning */}
                <div className="rounded-xl border border-[#f2d0be] bg-[#fff8f5] p-3 space-y-1">
                  <div className="flex items-center space-x-1.5 text-[#ad5733]">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                      FORM GUARDRAIL
                    </span>
                  </div>
                  <p className="text-[11px] text-[#7c2d12] leading-relaxed">
                    {item.commonMistakeToAvoid}
                  </p>
                </div>
              </>
            ) : (
              <>
                {/* Primary Training Uses */}
                <div className="space-y-1.5 border-t border-[#f4efe4] pt-3">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-[#838e85] font-semibold block">
                    PRIMARY COACHING APPLICATIONS
                  </span>
                  <ul className="space-y-1 text-xs text-[#19211c]">
                    {item.primaryUses.map((useCase, idx) => (
                      <li key={idx} className="flex items-start space-x-2">
                        <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-[#1f4d36] shrink-0" />
                        <span className="leading-snug text-[12px] text-[#576159]">{useCase}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Setup & Safety Cue */}
                <div className="rounded-xl border border-[#d2e3d7] bg-[#eef4f0]/60 p-3 space-y-1">
                  <div className="flex items-center space-x-1.5 text-[#1f4d36]">
                    <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                    <span className="font-mono text-[10px] font-bold uppercase tracking-wider">
                      SETUP &amp; FORM SAFETY CUE
                    </span>
                  </div>
                  <p className="text-[11px] text-[#19211c] leading-relaxed">
                    {item.setupAndSafetyCue}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="border-t border-[#f4efe4] px-5 py-3.5 bg-[#fbf8f2]/60 flex items-center justify-between gap-2">
          <span
            className="text-[10px] font-mono text-[#838e85] truncate"
            title={item.aliases.join(', ')}
          >
            Links: {item.aliases.slice(0, 2).join(', ')}
          </span>

          {onAskCoachAboutItem && (
            <button
              type="button"
              onClick={() => onAskCoachAboutItem(item)}
              className={`inline-flex items-center space-x-1 text-xs font-semibold shrink-0 transition-colors ${
                isExercise
                  ? 'text-[#ad5733] hover:text-[#8c4324]'
                  : 'text-[#1f4d36] hover:text-[#173b29]'
              }`}
            >
              <span>{isExercise ? 'Ask form tips' : 'Ask coach'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="flex-1 min-h-0 overflow-y-auto bg-[#fbf8f2] px-4 py-8 sm:px-8 lg:px-12 text-[#19211c]">
      <div className="mx-auto max-w-[1360px] space-y-8">
        {/* Header Bar */}
        <div className="space-y-3 border-b border-[#e8e1d3] pb-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="text-[11px] font-mono uppercase tracking-wider text-[#ad5733] font-semibold">
              VISUAL REFERENCE · EQUIPMENT &amp; EXERCISE FORM ATLAS
            </span>

            {onReturnBack && returnTabLabel && (
              <button
                type="button"
                onClick={onReturnBack}
                className="inline-flex items-center space-x-1.5 rounded-full border border-[#d9d0bf] bg-white px-4 py-1.5 text-xs font-medium text-[#19211c] hover:bg-[#f4efe4] transition-colors shadow-sm"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-[#1f4d36]" />
                <span>Back to {returnTabLabel}</span>
              </button>
            )}
          </div>

          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
            <div>
              <h1 className="font-serif-editorial text-3xl sm:text-5xl font-bold tracking-tight text-[#19211c]">
                Equipment &amp; Proper Form Guide
              </h1>
              <p className="mt-2 text-sm text-[#576159] max-w-3xl leading-relaxed">
                Click any underlined{' '}
                <span className="font-semibold text-[#1f4d36] underline decoration-[#1f4d36] decoration-2 underline-offset-2">
                  equipment term
                </span>{' '}
                or{' '}
                <span className="font-semibold text-[#ad5733] underline decoration-[#ad5733] decoration-2 underline-offset-2">
                  exercise name
                </span>{' '}
                anywhere in Coach Chat or Workout Plans to jump straight to its visual demonstration and technique cues.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <span className="inline-flex items-center space-x-1.5 rounded-full bg-[#fff5ef] border border-[#f2d0be] px-3.5 py-1.5 text-xs font-medium text-[#ad5733]">
                <Activity className="h-3.5 w-3.5" />
                <span>{EXERCISE_VISUALS.length} Exercise Form Diagrams</span>
              </span>
              <span className="inline-flex items-center space-x-1.5 rounded-full bg-[#eef4f0] border border-[#d2e3d7] px-3.5 py-1.5 text-xs font-medium text-[#1f4d36]">
                <Dumbbell className="h-3.5 w-3.5" />
                <span>{EQUIPMENT_VISUALS.length} Equipment Visuals</span>
              </span>
            </div>
          </div>
        </div>

        {/* Focused Direct Link Banner */}
        {focusedItem && (
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-sm ${
              focusedItem.kind === 'exercise'
                ? 'border-[#ad5733] bg-[#fff5ef]'
                : 'border-[#1f4d36] bg-[#eef4f0]'
            }`}
          >
            <div className="flex items-start sm:items-center space-x-3">
              <div
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                  focusedItem.kind === 'exercise' ? 'bg-[#ad5733]' : 'bg-[#1f4d36]'
                }`}
              >
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#ad5733] block">
                  DIRECT LINK TARGET ·{' '}
                  {focusedItem.kind === 'exercise'
                    ? `EXERCISE FORM 0${focusedItem.order}`
                    : `EQUIP 0${focusedItem.order}`}
                </span>
                <p className="text-sm font-semibold text-[#19211c]">
                  Highlighting{' '}
                  <span
                    className={`font-serif-editorial text-base font-bold ${
                      focusedItem.kind === 'exercise' ? 'text-[#ad5733]' : 'text-[#1f4d36]'
                    }`}
                  >
                    {focusedItem.name}
                  </span>{' '}
                  — {focusedItem.category}
                </p>
              </div>
            </div>

            <div className="flex items-center space-x-2 shrink-0">
              {onReturnBack && returnTabLabel && (
                <button
                  type="button"
                  onClick={onReturnBack}
                  className="rounded-full bg-[#1f4d36] px-4 py-1.5 text-xs font-medium text-white hover:bg-[#173b29] transition-colors"
                >
                  Return to {returnTabLabel}
                </button>
              )}
              <button
                type="button"
                onClick={() => onSelectVisualFocus(null)}
                className="rounded-full border border-[#d9d0bf] bg-white px-3.5 py-1.5 text-xs font-medium text-[#576159] hover:text-[#19211c] transition-colors"
              >
                Clear highlight
              </button>
            </div>
          </div>
        )}

        {/* Category Tabs & Quick Jump Strip */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'all' as const, label: `All Visuals (${ALL_VISUAL_ITEMS.length})` },
              { id: 'exercise' as const, label: `Lower-Body Proper Form (${EXERCISE_VISUALS.length})` },
              { id: 'equipment' as const, label: `Training Equipment (${EQUIPMENT_VISUALS.length})` },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setSectionTab(tab.id)}
                className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
                  sectionTab === tab.id
                    ? 'bg-[#1f4d36] text-white font-semibold shadow-sm'
                    : 'border border-[#d9d0bf] bg-white text-[#576159] hover:border-[#1f4d36] hover:text-[#19211c]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(sectionTab === 'equipment' ? [] : EXERCISE_VISUALS).map((ex) => (
              <button
                key={ex.id}
                type="button"
                onClick={() => onSelectVisualFocus(ex.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  focusedVisualId === ex.id
                    ? 'bg-[#fff5ef] border border-[#ad5733] text-[#ad5733] font-semibold'
                    : 'border border-[#e8e1d3] bg-white text-[#576159] hover:border-[#ad5733]/70 hover:text-[#ad5733]'
                }`}
              >
                Form: {ex.name.split('(')[0].trim()}
              </button>
            ))}

            {(sectionTab === 'exercise' ? [] : EQUIPMENT_VISUALS).map((eq) => (
              <button
                key={eq.id}
                type="button"
                onClick={() => onSelectVisualFocus(eq.id)}
                className={`rounded-full px-3 py-1 text-[11px] font-medium transition-all ${
                  focusedVisualId === eq.id
                    ? 'bg-[#eef4f0] border border-[#1f4d36] text-[#1f4d36] font-semibold'
                    : 'border border-[#e8e1d3] bg-white text-[#576159] hover:border-[#1f4d36]/70 hover:text-[#1f4d36]'
                }`}
              >
                Gear: {eq.name}
              </button>
            ))}
          </div>
        </div>

        {/* Section 1: Proper Exercise Form Diagrams */}
        {showExercises && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8e1d3] pb-2">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#ad5733] block">
                  SECTION A · BIOMECHANICS &amp; ANATOMICAL FORM
                </span>
                <h2 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
                  Exercise Proper Form Library
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#838e85]">
                {EXERCISE_VISUALS.length} Lower-Body, Upper Push/Pull &amp; Core Movements Indexed
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {EXERCISE_VISUALS.map(renderCard)}
            </div>
          </section>
        )}

        {/* Section 2: Training Equipment Reference */}
        {showEquipment && (
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e8e1d3] pb-2">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-[#1f4d36] block">
                  SECTION B · TRAINING HARDWARE
                </span>
                <h2 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
                  Equipment Visual Reference
                </h2>
              </div>
              <span className="font-mono text-[11px] text-[#838e85]">
                {EQUIPMENT_VISUALS.length} Equipment Items Indexed
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {EQUIPMENT_VISUALS.map(renderCard)}
            </div>
          </section>
        )}
      </div>

      {/* Full Image Inspection Modal */}
      {zoomedItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#19211c]/60 p-4 backdrop-blur-sm"
          onClick={() => setZoomedItem(null)}
        >
          <div
            className="relative w-full max-w-3xl rounded-2xl border border-[#e8e1d3] bg-white p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#f4efe4] pb-3">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-[#ad5733] font-semibold">
                  {zoomedItem.kind === 'exercise'
                    ? `FORM 0${zoomedItem.order}`
                    : `EQUIP 0${zoomedItem.order}`}{' '}
                  · {zoomedItem.category}
                </span>
                <h3 className="font-serif-editorial text-2xl font-bold text-[#19211c]">
                  {zoomedItem.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setZoomedItem(null)}
                className="rounded-lg p-1.5 text-[#838e85] hover:bg-[#f4efe4] hover:text-[#19211c] transition-colors"
                aria-label="Close image preview"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex items-center justify-center rounded-xl border border-[#e8e1d3] bg-white p-4 max-h-[60vh] overflow-hidden">
              <img
                src={zoomedItem.imagePath}
                alt={zoomedItem.name}
                className="max-h-[54vh] max-w-full object-contain"
              />
            </div>

            {zoomedItem.kind === 'exercise' ? (
              <p className="text-xs text-[#576159] leading-relaxed">
                <strong className="text-[#ad5733]">Form Guardrail:</strong>{' '}
                {zoomedItem.commonMistakeToAvoid}
              </p>
            ) : (
              <p className="text-xs text-[#576159] leading-relaxed">
                <strong className="text-[#1f4d36]">Safety Cue:</strong>{' '}
                {zoomedItem.setupAndSafetyCue}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
