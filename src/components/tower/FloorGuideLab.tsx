import { useCallback, useEffect, useRef, useState } from 'react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import type { LabRunResult } from '../../engine/validator';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { CodeEditor } from '../CodeEditor';
import { DiagramRenderer } from './diagrams/DiagramRenderer';
import { LAB_TUTORIAL_STEPS, OnboardingSpotlight } from './OnboardingSpotlight';

interface FloorGuideLabProps {
  floor: TowerFloorSpec;
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  reducedMotion: boolean;
  showFirstTimeTutorial: boolean;
  canSkipDirectly: boolean;
  onTutorialComplete: () => void;
  onLabComplete: () => void;
  onBackMap: () => void;
}

export function FloorGuideLab({
  floor,
  assets,
  runner,
  reducedMotion,
  showFirstTimeTutorial,
  canSkipDirectly,
  onTutorialComplete,
  onLabComplete,
  onBackMap,
}: FloorGuideLabProps) {
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const [stepIdx, setStepIdx] = useState(0);
  const [completedIds, setCompletedIds] = useState<Set<string>>(() => new Set());
  const [code, setCode] = useState(floor.labSteps[0]?.starterCode ?? '');
  const [running, setRunning] = useState(false);
  const [lastResult, setLastResult] = useState<LabRunResult | null>(null);
  const [showHint, setShowHint] = useState(false);
  const [gateHighlight, setGateHighlight] = useState<'neutral' | 'player' | 'bot' | 'slow'>('neutral');
  const [focusTrigger, setFocusTrigger] = useState(1);

  // Floor 1 mandatory-with-Skip onboarding state
  const [tutOpen, setTutOpen] = useState(showFirstTimeTutorial);
  const [tutStep, setTutStep] = useState(0);

  const currentStep = floor.labSteps[stepIdx];
  const allStepsDone = floor.labSteps.every((s) => completedIds.has(s.id));

  useEffect(() => {
    setStepIdx(0);
    setCompletedIds(new Set());
    setCode(floor.labSteps[0]?.starterCode ?? '');
    setLastResult(null);
    setShowHint(false);
    setGateHighlight('neutral');
    setFocusTrigger((n) => n + 1);
    arenaRef.current?.resetVisuals();
    arenaRef.current?.setPoses('focus', 'idle');
  }, [floor]);

  const selectStep = (idx: number) => {
    setStepIdx(idx);
    setCode(floor.labSteps[idx].starterCode);
    setLastResult(null);
    setShowHint(false);
    setGateHighlight('neutral');
    setFocusTrigger((n) => n + 1);
  };

  const handleRunLab = useCallback(async () => {
    if (!runner || !currentStep || running || tutOpen) return;
    setRunning(true);
    try {
      const res = await runner.runLab({ step: currentStep, code });
      setLastResult(res);
      if (res.passed) {
        setCompletedIds((prev) => {
          const next = new Set(prev);
          next.add(currentStep.id);
          return next;
        });
        if (res.triggeredExpectedError) {
          setGateHighlight('slow');
          arenaRef.current?.triggerLabPulseFx('err');
          soundFx.playNearMiss();
        } else {
          setGateHighlight('player');
          arenaRef.current?.triggerLabPulseFx('ok');
          soundFx.playLabStep();
        }
      } else {
        setGateHighlight('bot');
        soundFx.playValidSlow();
      }
    } finally {
      setRunning(false);
    }
  }, [code, currentStep, runner, running, tutOpen]);

  const handleTutorialNext = () => {
    if (tutStep < LAB_TUTORIAL_STEPS.length - 1) {
      setTutStep((s) => s + 1);
    } else {
      setTutOpen(false);
      onTutorialComplete();
    }
  };

  const handleTutorialSkip = () => {
    setTutOpen(false);
    onTutorialComplete();
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      {/* Compact Arena Strip */}
      <section className="relative h-[136px] w-full shrink-0 border-b border-[#263248] sm:h-[152px]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          reducedMotion={reducedMotion}
          playerAuraActive={allStepsDone}
          botBossActive={false}
          nearMissShieldActive={Boolean(lastResult?.triggeredExpectedError)}
          telegraphActive={false}
          gateHighlight={gateHighlight}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-2.5 sm:px-4">
          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              onClick={onBackMap}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#0B0F17]/90 px-3 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              ← Bản đồ
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#22D3EE]/35 bg-[#0B0F17]/90 px-2.5 py-1.5 font-code text-xs font-bold text-[#22D3EE]">
              <img src={assetUrl('iconLab')} alt="" className="h-4 w-3.5 object-contain" />
              TẦNG {floor.floor} · PHÒNG LAB (KHÔNG MẤT HP)
            </span>
          </div>

          <div className="pointer-events-auto flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setTutStep(0);
                setTutOpen(true);
              }}
              title="Xem lại hướng dẫn thao tác"
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#263248] bg-[#0B0F17]/90 font-code text-xs font-bold text-[#94A3B8] hover:border-[#22D3EE] hover:text-[#22D3EE]"
            >
              ?
            </button>
            {canSkipDirectly && !allStepsDone && (
              <button
                type="button"
                onClick={onLabComplete}
                className="min-h-[44px] cursor-pointer rounded-lg border border-[#FBBF24]/45 bg-[#0B0F17]/90 px-3 font-code text-xs font-semibold text-[#FBBF24] hover:bg-[#1C2536]"
              >
                Vào Quái →
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Main Split Content: Guide + Diagram (Left) | Interactive Code Lab + Console (Right) */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 gap-4 p-4 lg:grid-cols-12">
        {/* Left Column: Takeaways + Interactive Diagrams + Stepper */}
        <section className="flex flex-col gap-3 lg:col-span-5">
          <div className="rounded-xl border border-[#263248] bg-[#131A26] p-4">
            <div className="font-code text-xs font-bold" style={{ color: floor.accentHex }}>
              BÀI {floor.lessonNumber}: {floor.lessonTitle.toUpperCase()}
            </div>
            <ul className="mt-2.5 flex flex-col gap-1.5 text-xs leading-relaxed text-[#CBD5E1]">
              {floor.keyTakeaways.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="font-code font-bold text-[#22D3EE]">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Interactive Diagrams DIA-* */}
          {floor.diagrams.map((diaId) => (
            <DiagramRenderer key={diaId} id={diaId} />
          ))}

          {/* Lab Checklist Pills */}
          <div className="rounded-xl border border-[#263248] bg-[#131A26] p-3">
            <div className="mb-2 font-code text-[11px] font-bold text-[#94A3B8]">
              CHECKLIST THỰC HÀNH ({completedIds.size}/{floor.labSteps.length})
            </div>
            <div className="flex flex-col gap-1.5">
              {floor.labSteps.map((st, idx) => {
                const done = completedIds.has(st.id);
                const active = idx === stepIdx;
                return (
                  <button
                    key={st.id}
                    type="button"
                    onClick={() => selectStep(idx)}
                    className={`flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition ${
                      active
                        ? 'border-[#22D3EE] bg-[#22D3EE]/12 text-[#F1F5F9]'
                        : done
                        ? 'border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                        : 'border-[#263248] bg-[#0F1520] text-[#94A3B8] hover:border-[#334155]'
                    }`}
                  >
                    <span className="font-medium">
                      {idx + 1}. {st.title}
                    </span>
                    <span className="shrink-0 font-code text-[10px] font-bold">
                      {done ? 'ĐẠT' : st.isErrorExperiment ? 'THỬ LỖI' : 'LÀM'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Right Column: Active Lab Step Instruction + Editor + Console */}
        <section className="flex min-h-[420px] flex-col overflow-hidden rounded-xl border border-[#263248] bg-[#131A26] lg:col-span-7">
          {currentStep && (
            <div className="border-b border-[#263248] bg-[#0F1520] p-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-code text-xs font-bold text-[#22D3EE]">
                  Mốc {stepIdx + 1}/{floor.labSteps.length}: {currentStep.title}
                </span>
                <div className="flex items-center gap-2">
                  {currentStep.stdinLines && (
                    <span className="rounded border border-[#263248] bg-[#131A26] px-2 py-0.5 font-code text-[10px] text-[#FBBF24]">
                      stdin: {currentStep.stdinLines.join(' | ')}
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowHint((v) => !v)}
                    className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded border border-[#FBBF24]/40 bg-[#131A26] px-3 font-code text-[11px] text-[#FBBF24] hover:bg-[#1C2536]"
                  >
                    <img src={assetUrl('iconHint')} alt="" className="h-3.5 w-3 object-contain" />
                    Gợi ý
                  </button>
                </div>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-[#CBD5E1]">
                {currentStep.instruction}
              </p>
              {showHint && (
                <div className="mt-2 rounded-lg border border-[#FBBF24]/35 bg-[#FBBF24]/10 px-2.5 py-1.5 font-code text-[11px] text-[#FDE68A]">
                  {currentStep.hint}
                </div>
              )}
            </div>
          )}

          {/* CodeMirror Editor */}
          <div className="min-h-[210px] flex-1">
            <CodeEditor
              value={code}
              onChange={setCode}
              onSubmitShortcut={handleRunLab}
              disabled={running || tutOpen}
              focusTrigger={focusTrigger}
            />
          </div>

          {/* Console Output Box */}
          <div className="border-t border-[#263248] bg-[#090D14] px-3.5 py-2.5 font-code text-xs">
            <div className="mb-1 flex items-center justify-between text-[10px] text-[#8294AC]">
              <span>CONSOLE OUTPUT</span>
              {lastResult && <span>{lastResult.steps} bước</span>}
            </div>
            {lastResult ? (
              <div className="flex flex-col gap-1">
                {lastResult.stdout && (
                  <pre className="max-h-24 overflow-auto whitespace-pre-wrap text-[#34D399]">
                    {lastResult.stdout}
                  </pre>
                )}
                {lastResult.errorMessage && (
                  <div className="text-[#FBBF24]">
                    [Dòng {lastResult.errorLine ?? 1}] {lastResult.errorMessage}
                  </div>
                )}
                <div
                  className={`text-[11px] font-semibold ${
                    lastResult.passed ? 'text-[#34D399]' : 'text-[#FB7185]'
                  }`}
                >
                  {lastResult.feedback}
                </div>
              </div>
            ) : (
              <div className="text-[#8294AC]">Bấm CHẠY THỬ (hoặc Ctrl+Enter) để xem đầu ra...</div>
            )}
          </div>

          {/* Action Footer */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#263248] bg-[#0F1520] px-3.5 py-2.5">
            <button
              type="button"
              onClick={() => currentStep && setCode(currentStep.starterCode)}
              className="min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#131A26] px-3.5 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              Khôi phục mẫu
            </button>

            <div className="flex items-center gap-2">
              {lastResult?.passed && stepIdx < floor.labSteps.length - 1 && (
                <button
                  type="button"
                  onClick={() => selectStep(stepIdx + 1)}
                  className="h-11 cursor-pointer rounded-lg border border-[#34D399]/50 bg-[#34D399]/15 px-4 font-code text-xs font-bold text-[#34D399] hover:bg-[#34D399]/25"
                >
                  Mốc tiếp →
                </button>
              )}

              {allStepsDone ? (
                <button
                  type="button"
                  onClick={onLabComplete}
                  className="h-11 min-w-[168px] cursor-pointer rounded-lg bg-[#34D399] px-5 font-code text-xs font-bold tracking-wide text-[#06281E] shadow-[0_0_16px_rgba(52,211,153,0.28)] transition hover:brightness-110 active:scale-[0.97]"
                >
                  VÀO ĐÁNH QUÁI →
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRunLab}
                  disabled={running}
                  className="h-11 min-w-[132px] cursor-pointer rounded-lg bg-[#22D3EE] px-5 font-code text-xs font-bold tracking-wide text-[#08202B] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition hover:brightness-110 active:scale-[0.97] disabled:opacity-50"
                >
                  {running ? 'ĐANG CHẠY...' : 'CHẠY THỬ'}
                </button>
              )}
            </div>
          </div>
        </section>
      </main>

      {/* Floor 1 Mandatory-with-Skip Onboarding Nhịp A */}
      <OnboardingSpotlight
        open={tutOpen}
        stepIndex={tutStep}
        steps={LAB_TUTORIAL_STEPS}
        badgeLabel="HƯỚNG DẪN MÀN 1 · LAB"
        reducedMotion={reducedMotion}
        onNext={handleTutorialNext}
        onSkip={handleTutorialSkip}
      />
    </div>
  );
}
