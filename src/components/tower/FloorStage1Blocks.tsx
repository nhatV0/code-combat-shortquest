import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS } from '../../data/tower/relics';
import type { FloorV4ActionSpec, Stage1BlockItem } from '../../data/tower/towerV4Data';
import type { TowerFloorSpec } from '../../data/tower/types';
import { executePythonScript } from '../../engine/pythonRunner';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';

interface FloorStage1BlocksProps {
  floor: TowerFloorSpec;
  v4Spec: FloorV4ActionSpec;
  assets: LoadedAssetMap;
  reducedMotion: boolean;
  collectedRelicCount: number;
  showGuidedOnboarding: boolean;
  canJumpStage2: boolean;
  canJumpStage3: boolean;
  earnedStars: number;
  onStageComplete: (stars: number) => void;
  onNextStage: () => void;
  onSwitchStage: (stage: 1 | 2 | 3) => void;
  onOpenBag: () => void;
  onSkipOnboarding: () => void;
  onBackMap: () => void;
}

interface AssembledEntry {
  block: Stage1BlockItem;
  indent: number;
  lines: string[];
}

function assembleBlocks(blocks: Stage1BlockItem[]): {
  code: string;
  entries: AssembledEntry[];
} {
  let indent = 0;
  const entries: AssembledEntry[] = [];
  const allLines: string[] = [];

  for (const block of blocks) {
    if (block.dedentBefore) {
      indent = Math.max(0, indent - 1);
    }
    const pad = '    '.repeat(indent);
    const lines = block.code.split('\n').map((ln) => `${pad}${ln}`);
    entries.push({ block, indent, lines });
    allLines.push(...lines);
    if (block.indentAfterBlock) {
      indent += 1;
    }
  }

  return { code: allLines.join('\n'), entries };
}

function normalizeOut(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd())
    .join('\n')
    .trim();
}

function extractVarPreview(entries: AssembledEntry[], upToIndex?: number): string {
  const limit = upToIndex === undefined ? entries.length : Math.min(entries.length, upToIndex + 1);
  const vars: string[] = [];
  for (let i = 0; i < limit; i++) {
    for (const raw of entries[i].block.code.split('\n')) {
      const m = raw.trim().match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*(.+)$/);
      if (m && !m[1].startsWith('if') && !m[2].startsWith('=')) {
        const val = m[2].length > 16 ? `${m[2].slice(0, 14)}…` : m[2];
        const idx = vars.findIndex((v) => v.startsWith(`${m[1]} =`));
        const entry = `${m[1]} = ${val}`;
        if (idx >= 0) vars[idx] = entry;
        else vars.push(entry);
      }
    }
  }
  return vars.length ? vars.slice(-3).join(', ') : '—';
}

const CATEGORY_BORDER: Record<Stage1BlockItem['category'], string> = {
  init: 'border-l-[#0284C7]',
  io: 'border-l-[#147249]',
  cond: 'border-l-[#D97706]',
  loop: 'border-l-[#6D28D9]',
  list: 'border-l-[#135D96]',
  func: 'border-l-[#B53024]',
  body: 'border-l-[#475569]',
  trap: 'border-l-[#0284C7]', // intentionally indistinguishable so student reads Python code
};

export function FloorStage1Blocks({
  floor,
  v4Spec,
  assets,
  reducedMotion,
  collectedRelicCount,
  showGuidedOnboarding,
  canJumpStage2,
  canJumpStage3,
  earnedStars,
  onStageComplete,
  onNextStage,
  onSwitchStage,
  onOpenBag,
  onSkipOnboarding,
  onBackMap,
}: FloorStage1BlocksProps) {
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const stepTimerRef = useRef<number | null>(null);

  const stage1 = v4Spec.stage1;
  const blockById = useMemo(
    () => new Map(stage1.blocks.map((b) => [b.id, b])),
    [stage1.blocks]
  );

  const [assembledIds, setAssembledIds] = useState<string[]>([]);
  const [activeStepIdx, setActiveStepIdx] = useState<number | null>(null);
  const [isStepping, setIsStepping] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [usedHelpOrRetry, setUsedHelpOrRetry] = useState(false);

  const [traceOutput, setTraceOutput] = useState('—');
  const [traceStatus, setTraceStatus] = useState<'READY' | 'STEPPING' | 'OK' | 'WARN' | 'LOOP'>('READY');
  const [traceSteps, setTraceSteps] = useState(0);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [passed, setPassed] = useState(false);
  const [awardedStars, setAwardedStars] = useState(earnedStars);

  const stopStepping = useCallback(() => {
    if (stepTimerRef.current !== null) {
      window.clearInterval(stepTimerRef.current);
      stepTimerRef.current = null;
    }
    setIsStepping(false);
    setActiveStepIdx(null);
  }, []);

  // Sync awardedStars upward without resetting stage progress
  useEffect(() => {
    setAwardedStars((prev) => Math.max(prev, earnedStars));
  }, [earnedStars]);

  // Reset stage state cleanly ONLY on floor switch
  useEffect(() => {
    stopStepping();
    setAssembledIds([]);
    setHintOpen(false);
    setUsedHelpOrRetry(false);
    setTraceOutput('—');
    setTraceStatus('READY');
    setTraceSteps(0);
    setFeedback(null);
    setPassed(false);
    setAwardedStars(earnedStars);
    arenaRef.current?.resetVisuals();
    arenaRef.current?.setPoses('focus', 'idle');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor.floor, stopStepping]);

  useEffect(() => {
    return () => stopStepping();
  }, [stopStepping]);

  const assembledBlocks = useMemo(
    () =>
      assembledIds
        .map((id) => blockById.get(id))
        .filter((b): b is Stage1BlockItem => Boolean(b)),
    [assembledIds, blockById]
  );

  const { code: assembledCode, entries: assembledEntries } = useMemo(
    () => assembleBlocks(assembledBlocks),
    [assembledBlocks]
  );

  const varPreview = useMemo(
    () => extractVarPreview(assembledEntries, activeStepIdx ?? undefined),
    [assembledEntries, activeStepIdx]
  );

  const handleAddBlock = (id: string) => {
    if (isStepping) return;
    if (assembledIds.includes(id)) return;
    soundFx.playBlockSnap();
    setAssembledIds((prev) => [...prev, id]);
    setTraceStatus('READY');
    setFeedback(null);
  };

  const handleRemoveBlock = (id: string) => {
    if (isStepping) return;
    setAssembledIds((prev) => prev.filter((x) => x !== id));
    setTraceStatus('READY');
    setFeedback(null);
  };

  const handleResetBlocks = () => {
    stopStepping();
    setAssembledIds([]);
    setTraceOutput('—');
    setTraceStatus('READY');
    setTraceSteps(0);
    setFeedback(null);
    setPassed(false);
  };

  const handleEmergencyStopLoop = () => {
    stopStepping();
    // Remove trap block(s) from the infinite loop so student immediately sees the safe circuit
    setAssembledIds((prev) => prev.filter((id) => blockById.get(id)?.category !== 'trap'));
    setTraceStatus('READY');
    setTraceOutput('Đã ngắt vòng lặp an toàn');
    setFeedback('Đã ngắt khẩn cấp! Hãy lắp khối tăng biến i = i + 1 để vòng while biết dừng.');
  };

  const evaluateCircuit = useCallback(() => {
    if (!assembledBlocks.length) {
      setFeedback('Chạm ít nhất 1 khối bên phải để lắp mạch phép thuật.');
      setTraceStatus('WARN');
      return;
    }

    try {
      const res = executePythonScript(assembledCode, {
        stdinLines: stage1.stdinLines,
        maxSteps: 600,
      });

      setTraceSteps(res.steps);

      if (res.status === 'STEP_LIMIT') {
        setUsedHelpOrRetry(true);
        setTraceStatus('LOOP');
        setTraceOutput('LẶP VÔ HẠN!');
        setFeedback('Vòng while chạy mãi không dừng! Bấm NGẮT KHẨN CẤP để sửa.');
        soundFx.playNearMiss();
        arenaRef.current?.triggerNearMissFx();
        return;
      }

      if (res.status !== 'OK') {
        setUsedHelpOrRetry(true);
        setTraceStatus('WARN');
        setTraceOutput(res.errorMessage || 'Lỗi cú pháp');
        setFeedback(`Mạch chưa khớp (${res.errorMessage || 'kiểm tra thứ tự / khối bẫy'}). Không mất máu!`);
        soundFx.playNearMiss();
        arenaRef.current?.triggerNearMissFx();
        return;
      }

      const actual = normalizeOut(res.stdout);
      const expected = normalizeOut(stage1.expectedStdout);
      setTraceOutput(actual || '(trống)');

      if (actual === expected) {
        const stars = usedHelpOrRetry || hintOpen ? 2 : 3;
        setTraceStatus('OK');
        setPassed(true);
        setAwardedStars((prev) => Math.max(prev, stars));
        setFeedback(`Chuẩn xác! Đầu ra "${actual.replace(/\n/g, ' | ')}" khớp mục tiêu.`);
        soundFx.playStarEarned();
        arenaRef.current?.triggerLabPulseFx('ok');
        onStageComplete(stars);
      } else {
        setUsedHelpOrRetry(true);
        setTraceStatus('WARN');
        setFeedback(
          `Chạy được nhưng ra "${actual.replace(/\n/g, ' | ')}", cần "${expected.replace(/\n/g, ' | ')}". Thử đổi khối!`
        );
        soundFx.playNearMiss();
        arenaRef.current?.triggerLabPulseFx('err');
      }
    } catch {
      setTraceStatus('WARN');
      setFeedback('Không thể chạy thử đoạn mã này. Kiểm tra lại các khối đã lắp.');
    }
  }, [assembledBlocks.length, assembledCode, hintOpen, onStageComplete, stage1.expectedStdout, stage1.stdinLines, usedHelpOrRetry]);

  const handleRunStepByStep = () => {
    if (isStepping) return;
    if (!assembledBlocks.length) {
      setFeedback('Chạm lắp các khối lệnh trước khi chạy từng bước.');
      return;
    }
    stopStepping();
    setIsStepping(true);
    setTraceStatus('STEPPING');
    setFeedback('Đang chạy từng khối từ trên xuống dưới...');
    setActiveStepIdx(0);
    soundFx.playStepTick();

    let idx = 0;
    const stepMs = reducedMotion ? 90 : 340;
    stepTimerRef.current = window.setInterval(() => {
      idx += 1;
      if (idx >= assembledBlocks.length) {
        stopStepping();
        evaluateCircuit();
      } else {
        setActiveStepIdx(idx);
        soundFx.playStepTick();
      }
    }, stepMs);
  };

  // Floor 1 Interactive Hands-on Guided Pointer logic
  const firstCorrectBlock = stage1.blocks.find((b) => b.category !== 'trap');
  const secondCorrectBlock = stage1.blocks.filter((b) => b.category !== 'trap')[1];
  let guideTarget: string | null = null;
  let guideLabel = '';
  let guideStepText = '';
  if (showGuidedOnboarding && floor.floor === 1 && !passed) {
    if (firstCorrectBlock && !assembledIds.includes(firstCorrectBlock.id)) {
      guideTarget = 'block-first';
      guideLabel = 'Chạm lắp khối đầu';
      guideStepText = 'Bước 1/3';
    } else if (secondCorrectBlock && !assembledIds.includes(secondCorrectBlock.id)) {
      guideTarget = 'block-second';
      guideLabel = 'Chạm lắp khối thứ 2';
      guideStepText = 'Bước 2/3';
    } else {
      guideTarget = 'btn-run-stage1';
      guideLabel = 'Bấm CHẠY tung phép!';
      guideStepText = 'Bước 3/3';
    }
  }

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-[#141A29] text-[#FFF8E7]">
      {/* Compact Fantasy Sanctum Arena */}
      <section className="relative h-[136px] w-full shrink-0 border-b-2 border-[#C88F2B] sm:h-[156px]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey="towerChamberBg"
          reducedMotion={reducedMotion}
          playerAuraActive={passed}
          botBossActive={false}
          nearMissShieldActive={traceStatus === 'WARN' || traceStatus === 'LOOP'}
          telegraphActive={traceStatus === 'LOOP'}
          gateHighlight={passed ? 'player' : traceStatus === 'WARN' || traceStatus === 'LOOP' ? 'bot' : 'neutral'}
        />

        {/* Overlay HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-2.5 sm:px-5">
          <button
            type="button"
            onClick={onBackMap}
            className="pointer-events-auto min-h-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 px-3 font-code text-xs font-bold text-[#FFF8E7] hover:border-[#F7C95C] hover:text-[#F7C95C]"
          >
            ← Bản đồ
          </button>

          {/* 3-Stage Tabs */}
          <div className="pointer-events-auto flex items-center gap-1 rounded-xl border border-[#C88F2B]/70 bg-[#1E2538]/92 p-1">
            <span className="rounded-lg bg-[#F4B942] px-2.5 py-1.5 font-code text-[11px] font-black text-[#2B1B10]">
              1. Lắp khối
            </span>
            <button
              type="button"
              disabled={!canJumpStage2 && !passed}
              onClick={() => onSwitchStage(2)}
              className="min-h-[34px] cursor-pointer rounded-lg px-2.5 font-code text-[11px] font-bold text-[#D6CBB8] transition hover:text-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              2. Quái
            </button>
            <button
              type="button"
              disabled={!canJumpStage3}
              onClick={() => onSwitchStage(3)}
              className="min-h-[34px] cursor-pointer rounded-lg px-2.5 font-code text-[11px] font-bold text-[#D6CBB8] transition hover:text-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-40"
            >
              3. Boss
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenBag}
            className="pointer-events-auto flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-3 font-code text-xs font-bold text-[#F7C95C] hover:border-[#F7C95C]"
          >
            <img
              src={assetUrl('relicPrismChest')}
              alt=""
              draggable={false}
              className="h-5 w-5 object-contain"
            />
            <span>
              {collectedRelicCount}/{TOWER_RELICS.length}
            </span>
          </button>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 py-3 sm:px-5">
        {/* Minimal 1-line Parchment Mission Strip */}
        <section className="rounded-2xl border-2 border-[#C88F2B] bg-[#FFF8E7] px-3.5 py-2.5 text-[#2B1B10] shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#135D96] px-2.5 py-1 font-code text-xs font-bold text-[#FFFFFF]">
                Tầng {floor.floor} · Chặng 1
              </span>
              <span className="text-sm font-bold text-[#2B1B10]">{stage1.mission}</span>
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-0.5">
                {[1, 2, 3].map((n) => (
                  <img
                    key={n}
                    src={assetUrl(n <= awardedStars ? 'iconStarFilled' : 'iconStarEmpty')}
                    alt=""
                    draggable={false}
                    className="h-5 w-5 object-contain"
                  />
                ))}
              </span>

              <button
                type="button"
                onClick={() => setHintOpen((v) => !v)}
                className="flex min-h-[40px] cursor-pointer items-center gap-1 rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-2.5 font-code text-xs font-bold text-[#2B1B10] hover:bg-[#FEF3C7]"
              >
                <img src={assetUrl('iconHint')} alt="" className="h-4 w-4 object-contain" />
                <span>Gợi ý</span>
              </button>
            </div>
          </div>

          {hintOpen && (
            <div className="mt-2 rounded-xl border border-[#C88F2B]/70 bg-[#FEF3C7] px-3 py-1.5 text-xs font-semibold text-[#5A3E2B]">
              {stage1.hint}
            </div>
          )}
        </section>

        {/* 4-Box Live Trace HUD (Biến | Đầu ra | Trạng thái | Bước) */}
        <section className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-[#334155] bg-[#1E2538] px-3 py-2">
            <div className="font-code text-[10px] font-bold tracking-wider text-[#D6CBB8]">BIẾN</div>
            <div className="mt-0.5 truncate font-code text-xs font-semibold text-[#38BDF8]">
              {varPreview}
            </div>
          </div>
          <div className="rounded-xl border border-[#334155] bg-[#1E2538] px-3 py-2">
            <div className="font-code text-[10px] font-bold tracking-wider text-[#D6CBB8]">ĐẦU RA</div>
            <div
              className={`mt-0.5 truncate font-code text-xs font-bold ${
                traceStatus === 'OK'
                  ? 'text-[#34D399]'
                  : traceStatus === 'LOOP' || traceStatus === 'WARN'
                  ? 'text-[#FB7185]'
                  : 'text-[#FFF8E7]'
              }`}
            >
              {traceOutput.replace(/\n/g, ' | ')}
            </div>
          </div>
          <div className="rounded-xl border border-[#334155] bg-[#1E2538] px-3 py-2">
            <div className="font-code text-[10px] font-bold tracking-wider text-[#D6CBB8]">
              TRẠNG THÁI
            </div>
            <div
              className={`mt-0.5 font-code text-xs font-bold ${
                traceStatus === 'OK'
                  ? 'text-[#34D399]'
                  : traceStatus === 'LOOP'
                  ? 'text-[#FB7185]'
                  : traceStatus === 'STEPPING'
                  ? 'text-[#F7C95C]'
                  : 'text-[#FFF8E7]'
              }`}
            >
              {traceStatus === 'READY'
                ? 'Sẵn sàng (0 sát thương)'
                : traceStatus === 'STEPPING'
                ? 'Đang chạy bước...'
                : traceStatus === 'OK'
                ? 'Mạch hoàn hảo!'
                : traceStatus === 'LOOP'
                ? 'Lặp vô hạn!'
                : 'Cần chỉnh khối'}
            </div>
          </div>
          <div className="rounded-xl border border-[#334155] bg-[#1E2538] px-3 py-2">
            <div className="font-code text-[10px] font-bold tracking-wider text-[#D6CBB8]">BƯỚC</div>
            <div className="mt-0.5 font-code text-xs font-bold text-[#F7C95C]">
              {activeStepIdx !== null
                ? `Khối ${activeStepIdx + 1}/${assembledEntries.length}`
                : traceSteps > 0
                ? `${traceSteps} ops`
                : `0/${assembledEntries.length}`}
            </div>
          </div>
        </section>

        {/* Split Block Assembly Workspace */}
        <section className="grid flex-1 grid-cols-1 gap-3 lg:grid-cols-12">
          {/* Left: Assembled Magic Circuit */}
          <div className="flex flex-col rounded-2xl border-2 border-[#334155] bg-[#0F172A] p-3 lg:col-span-7">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="font-code text-xs font-bold text-[#F7C95C]">
                BẢNG MẠCH PHÉP (Rê chuột vào từ khóa để xem nghĩa)
              </span>
              {stage1.stdinLines && stage1.stdinLines.length > 0 && (
                <span className="rounded-md bg-[#1E2538] px-2 py-0.5 font-code text-[11px] text-[#38BDF8]">
                  input: {stage1.stdinLines.join(', ')}
                </span>
              )}
            </div>

            {assembledEntries.length === 0 ? (
              <div className="flex min-h-[168px] flex-1 items-center justify-center rounded-xl border-2 border-dashed border-[#334155] p-4 text-center text-xs font-semibold text-[#94A3B8]">
                Chạm các Khối Cổ Ngữ bên phải để lắp chương trình Python từ trên xuống dưới.
              </div>
            ) : (
              <div className="flex flex-1 flex-col gap-1.5">
                {assembledEntries.map((entry, idx) => {
                  const isActive = activeStepIdx === idx;
                  return (
                    <div
                      key={entry.block.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition ${
                        isActive
                          ? 'border-[#F7C95C] bg-[#28334E] shadow-[0_0_16px_rgba(247,201,92,0.35)]'
                          : 'border-[#263248] bg-[#162033]'
                      }`}
                    >
                      <div className="flex min-w-0 flex-1 items-start gap-2.5">
                        <span className="mt-0.5 font-code text-[11px] font-bold text-[#94A3B8]">
                          {idx + 1}
                        </span>
                        <div
                          className="min-w-0 flex-1 text-sm text-[#F1F5F9]"
                          style={{ paddingLeft: `${entry.indent * 18}px` }}
                        >
                          {entry.lines.map((ln, li) => (
                            <div key={li}>
                              <GlossaryCodeLine code={ln.trimStart()} tone="dark" />
                            </div>
                          ))}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={isStepping}
                        onClick={() => handleRemoveBlock(entry.block.id)}
                        aria-label={`Gỡ khối ${entry.block.code}`}
                        className="flex min-h-[38px] min-w-[38px] shrink-0 cursor-pointer items-center justify-center rounded-lg border border-[#334155] bg-[#0F172A] font-code text-sm font-bold text-[#D6CBB8] hover:border-[#FB7185] hover:text-[#FB7185] disabled:opacity-40"
                      >
                        ×
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Floor 6 Infinite Loop Emergency Stop Button */}
            {traceStatus === 'LOOP' && (
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#FB7185] bg-[#4C0519] px-3 py-2">
                <span className="text-xs font-bold text-[#FECDD3]">
                  Phát hiện vòng lặp vô hạn (STEP_LIMIT)!
                </span>
                <button
                  type="button"
                  onClick={handleEmergencyStopLoop}
                  className="min-h-[44px] animate-pulse cursor-pointer rounded-xl bg-[#FB7185] px-4 font-code text-xs font-black text-[#2B1B10] shadow"
                >
                  NGẮT KHẨN CẤP
                </button>
              </div>
            )}
          </div>

          {/* Right: Rune Block Tray */}
          <div className="flex flex-col rounded-2xl border-2 border-[#C88F2B]/70 bg-[#1E2538] p-3 lg:col-span-5">
            <div className="mb-2 font-code text-xs font-bold text-[#F7C95C]">
              KHAY KHỐI CỔ NGỮ (Chạm để lắp)
            </div>
            <div className="flex flex-col gap-2">
              {stage1.blocks.map((block) => {
                const used = assembledIds.includes(block.id);
                const guideAttr =
                  block.id === firstCorrectBlock?.id
                    ? 'block-first'
                    : block.id === secondCorrectBlock?.id
                    ? 'block-second'
                    : undefined;
                return (
                  <button
                    key={block.id}
                    type="button"
                    data-guide-target={guideAttr}
                    disabled={used || isStepping}
                    onClick={() => handleAddBlock(block.id)}
                    className={`flex min-h-[48px] w-full items-center justify-between gap-2 rounded-xl border-2 border-l-[6px] px-3 py-2 text-left transition ${
                      CATEGORY_BORDER[block.category]
                    } ${
                      used
                        ? 'cursor-not-allowed border-[#334155] bg-[#151B2B] opacity-40'
                        : 'cursor-pointer border-[#C88F2B] bg-[#FFF8E7] text-[#2B1B10] shadow-sm hover:-translate-y-0.5 hover:border-[#F7C95C]'
                    }`}
                  >
                    <span className="font-code text-xs font-bold sm:text-sm">
                      <GlossaryCodeLine
                        code={block.code}
                        tone={used ? 'dark' : 'light'}
                        interactive={!used}
                        focusable={false}
                      />
                    </span>
                    <span
                      className={`shrink-0 rounded-md px-2 py-0.5 font-code text-[10px] font-extrabold ${
                        used
                          ? 'bg-[#263248] text-[#94A3B8]'
                          : 'bg-[#EBD9B4] text-[#5A3E2B]'
                      }`}
                    >
                      {used ? 'Đã lắp' : '+ Lắp'}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Footer Controls */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#334155] bg-[#1E2538] px-3.5 py-2.5">
          <div className="min-w-0 flex-1 text-xs font-semibold text-[#FFF8E7]">
            {feedback ? (
              <span
                className={
                  passed
                    ? 'text-[#34D399]'
                    : traceStatus === 'LOOP' || traceStatus === 'WARN'
                    ? 'text-[#F7C95C]'
                    : 'text-[#FFF8E7]'
                }
              >
                {feedback}
              </span>
            ) : (
              <span className="text-[#D6CBB8]">
                Mục tiêu đầu ra: <strong className="font-code text-[#34D399]">{stage1.expectedStdout.replace(/\n/g, ' | ')}</strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleResetBlocks}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[#334155] bg-[#151B2B] px-3.5 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7]"
            >
              Đặt lại
            </button>
            <button
              type="button"
              disabled={isStepping || assembledBlocks.length === 0}
              onClick={handleRunStepByStep}
              className="min-h-[44px] cursor-pointer rounded-xl border-2 border-[#38BDF8]/70 bg-[#151B2B] px-3.5 font-code text-xs font-bold text-[#38BDF8] hover:bg-[#135D96]/30 disabled:cursor-not-allowed disabled:opacity-45"
            >
              Từng bước
            </button>
            <button
              type="button"
              data-guide-target="btn-run-stage1"
              disabled={isStepping || assembledBlocks.length === 0}
              onClick={evaluateCircuit}
              className="min-h-[44px] min-w-[116px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-4 font-code text-xs font-black tracking-wide text-[#2B1B10] shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
            >
              CHẠY PHÉP
            </button>

            {passed && (
              <button
                type="button"
                onClick={onNextStage}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-[#34D399] bg-[#147249] px-4 font-code text-xs font-black tracking-wide text-[#FFFFFF] shadow-[0_0_18px_rgba(52,211,153,0.4)] transition hover:brightness-110"
              >
                SANG CHẶNG 2 · QUÁI →
              </button>
            )}
          </div>
        </footer>
      </main>

      {/* Floor 1 Interactive Hands-on Guided Pointer */}
      <GuidedPointerOverlay
        active={Boolean(guideTarget)}
        targetId={guideTarget}
        label={guideLabel}
        stepText={guideStepText}
        onSkip={onSkipOnboarding}
      />
    </div>
  );
}
