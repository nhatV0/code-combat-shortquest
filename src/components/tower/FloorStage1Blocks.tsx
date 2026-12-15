import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS } from '../../data/tower/relics';
import type { FloorV4ActionSpec, Stage1BlockItem } from '../../data/tower/towerV4Data';
import {
  getStage1BlockNote,
  getZoneBgKey,
  getZoneSceneTitle,
} from '../../data/tower/towerV5Enhancements';
import type { TowerFloorSpec } from '../../data/tower/types';
import { executePythonScript } from '../../engine/pythonRunner';
import { soundFx } from '../../game/soundFx';
import {
  CodeNotePopover,
  FantasyButton,
  FantasyHudPlaque,
  FantasyWideBar,
} from './FantasyUiKit';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';
import { StageVictoryModal } from './StageVictoryModal';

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

type StoneScanPhase = 'idle' | 'scanning' | 'pass' | 'reject' | 'loop';

export function FloorStage1Blocks({
  floor,
  v4Spec,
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
  const timersRef = useRef<number[]>([]);
  const stage1 = v4Spec.stage1;
  const zoneBgKey = getZoneBgKey(floor.floor);
  const zoneTitle = getZoneSceneTitle(floor.floor);

  const blockById = useMemo(
    () => new Map(stage1.blocks.map((b) => [b.id, b])),
    [stage1.blocks]
  );

  const [assembledIds, setAssembledIds] = useState<string[]>([]);
  const [scanPhase, setScanPhase] = useState<StoneScanPhase>('idle');
  const [scanIdx, setScanIdx] = useState<number>(-1);
  const [fallingIds, setFallingIds] = useState<string[]>([]);
  const [usedRetry, setUsedRetry] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [lastOutput, setLastOutput] = useState<string | null>(null);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [awardedStars, setAwardedStars] = useState(earnedStars);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((x) => x !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
  }, []);

  // Keep best earned stars synced upward without resetting puzzle progress!
  useEffect(() => {
    setAwardedStars((prev) => Math.max(prev, earnedStars));
  }, [earnedStars]);

  const resetPuzzle = useCallback(() => {
    clearTimers();
    setAssembledIds([]);
    setScanPhase('idle');
    setScanIdx(-1);
    setFallingIds([]);
    setUsedRetry(false);
    setStatusNote(null);
    setLastOutput(null);
    setVictoryOpen(false);
  }, [clearTimers]);

  // Reset ONLY when switching floor
  useEffect(() => {
    resetPuzzle();
    setAwardedStars(earnedStars);
    return () => clearTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor.floor]);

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

  const isBusy = scanPhase === 'scanning' || scanPhase === 'reject';

  const handleAddBlock = (id: string) => {
    if (isBusy || assembledIds.includes(id)) return;
    soundFx.playBlockSnap();
    setAssembledIds((prev) => [...prev, id]);
    setScanPhase('idle');
    setStatusNote(null);
  };

  const handleRemoveBlock = (id: string) => {
    if (isBusy) return;
    setAssembledIds((prev) => prev.filter((x) => x !== id));
    setScanPhase('idle');
    setStatusNote(null);
  };

  const handleEmergencyStopLoop = () => {
    clearTimers();
    setAssembledIds((prev) => prev.filter((id) => blockById.get(id)?.category !== 'trap'));
    setScanPhase('idle');
    setStatusNote('Đã ngắt vòng lặp! Lắp khối tăng i = i + 1 để dừng an toàn.');
  };

  const triggerStoneRejectFall = useCallback(
    (reasonText: string) => {
      setUsedRetry(true);
      setScanPhase('reject');
      setStatusNote(reasonText);
      soundFx.playStoneFallReject();

      // Mark trap stones if any, otherwise drop the last placed stone so student adjusts cleanly
      const trapIds = assembledBlocks.filter((b) => b.category === 'trap').map((b) => b.id);
      const dropIds =
        trapIds.length > 0
          ? trapIds
          : assembledBlocks.length > 0
          ? [assembledBlocks[assembledBlocks.length - 1].id]
          : [];
      setFallingIds(dropIds);

      schedule(() => {
        setAssembledIds((prev) => prev.filter((id) => !dropIds.includes(id)));
        setFallingIds([]);
        setScanIdx(-1);
        setScanPhase('idle');
      }, reducedMotion ? 160 : 760);
    },
    [assembledBlocks, reducedMotion, schedule]
  );

  const handleCheckStones = () => {
    if (isBusy) return;
    if (!assembledBlocks.length) {
      setStatusNote('Chạm mảnh cổ ngữ để lắp lên Phiến Đá trước.');
      return;
    }

    clearTimers();
    setScanPhase('scanning');
    setScanIdx(0);
    setStatusNote(null);

    const stepDelay = reducedMotion ? 40 : 380;
    const total = assembledBlocks.length;

    // Slow sequential glow sweep across every assembled rune stone
    for (let i = 0; i < total; i++) {
      schedule(() => {
        setScanIdx(i);
        soundFx.playStoneScanTick(i);
      }, i * stepDelay);
    }

    schedule(() => {
      try {
        const res = executePythonScript(assembledCode, {
          stdinLines: stage1.stdinLines,
          maxSteps: 600,
        });

        if (res.status === 'STEP_LIMIT') {
          setUsedRetry(true);
          setScanPhase('loop');
          setStatusNote('Vòng while lặp vô hạn! Bấm NGẮT KHẨN CẤP.');
          soundFx.playStoneFallReject();
          return;
        }

        if (res.status !== 'OK') {
          triggerStoneRejectFall(`Phiến đá lệch cú pháp (${res.errorMessage || 'kiểm tra mảnh bẫy'})`);
          return;
        }

        const actual = normalizeOut(res.stdout);
        const expected = normalizeOut(stage1.expectedStdout);
        setLastOutput(actual || '(trống)');

        if (actual === expected) {
          const stars = usedRetry ? 2 : 3;
          setScanPhase('pass');
          setAwardedStars((prev) => Math.max(prev, stars));
          onStageComplete(stars);
          schedule(() => {
            setVictoryOpen(true);
          }, reducedMotion ? 80 : 480);
        } else {
          triggerStoneRejectFall(
            `Ra "${actual.replace(/\n/g, ' | ')}", cần "${expected.replace(/\n/g, ' | ')}"`
          );
        }
      } catch {
        triggerStoneRejectFall('Mạch phiến đá chưa hợp lệ, hãy thử lắp lại!');
      }
    }, total * stepDelay + (reducedMotion ? 30 : 180));
  };

  // Floor 1 Guided Pointer targets
  const firstGood = stage1.blocks.find((b) => b.category !== 'trap');
  const secondGood = stage1.blocks.filter((b) => b.category !== 'trap')[1];
  let guideTarget: string | null = null;
  let guideLabel = '';
  let guideStepText = '';
  if (showGuidedOnboarding && floor.floor === 1 && !victoryOpen && scanPhase === 'idle') {
    if (firstGood && !assembledIds.includes(firstGood.id)) {
      guideTarget = 'block-first';
      guideLabel = 'Chạm lắp mảnh đầu';
      guideStepText = 'Bước 1/3';
    } else if (secondGood && !assembledIds.includes(secondGood.id)) {
      guideTarget = 'block-second';
      guideLabel = 'Chạm lắp mảnh 2';
      guideStepText = 'Bước 2/3';
    } else {
      guideTarget = 'btn-run-stage1';
      guideLabel = 'Bấm KIỂM TRA phiến đá!';
      guideStepText = 'Bước 3/3';
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#141A29] text-[#FFF8E7]">
      {/* Fullscreen Zone Fantasy Background (NO combat arena strip in Stage 1!) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={assetUrl(zoneBgKey)}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/62 via-[#0F172A]/32 to-[#0F172A]/75" />
      </div>

      {/* Top Fantasy HUD Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5">
        <FantasyButton variant="wood" onClick={onBackMap} className="min-w-[104px]">
          ← Bản đồ
        </FantasyButton>

        <FantasyHudPlaque className="px-4">
          <span className="rounded-md bg-[#F4B942] px-2 py-0.5 font-code text-[11px] font-black text-[#2B1B10]">
            1. Phiến đá
          </span>
          <button
            type="button"
            disabled={!canJumpStage2 && !victoryOpen}
            onClick={() => onSwitchStage(2)}
            className="min-h-[44px] cursor-pointer rounded-md px-2 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            2. La bàn
          </button>
          <button
            type="button"
            disabled={!canJumpStage3}
            onClick={() => onSwitchStage(3)}
            className="min-h-[44px] cursor-pointer rounded-md px-2 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-40"
          >
            3. Boss
          </button>
        </FantasyHudPlaque>

        <FantasyButton variant="wood" onClick={onOpenBag} className="min-w-[96px]">
          <img src={assetUrl('relicPrismChest')} alt="" className="h-5 w-5 object-contain" />
          <span>
            {collectedRelicCount}/{TOWER_RELICS.length}
          </span>
        </FantasyButton>
      </header>

      {/* Main Responsive Content (Mobile Portrait 375px + PC 1280px) */}
      <main className="relative z-10 mx-auto flex w-full max-w-5xl flex-1 flex-col gap-3 px-3 py-3 sm:px-5">
        {/* Ultra-Minimal Fantasy Mission Bar (full details inside ? popover!) */}
        <FantasyWideBar>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-md bg-[#135D96] px-2 py-0.5 font-code text-[11px] font-bold text-[#FFFFFF]">
              T{floor.floor} · {zoneTitle}
            </span>
            <span className="font-code text-xs font-bold text-[#34D399]">
              Ra: {stage1.expectedStdout.replace(/\n/g, ' | ')}
            </span>
            {stage1.stdinLines && stage1.stdinLines.length > 0 && (
              <span className="font-code text-[11px] font-semibold text-[#38BDF8]">
                (Vào: {stage1.stdinLines.join(', ')})
              </span>
            )}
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
            <CodeNotePopover
              title={`Nhiệm vụ Tầng ${floor.floor} · Bài ${floor.lessonNumber}`}
              body={`${stage1.mission}. Gợi ý: ${stage1.hint}`}
              sample={`Đầu ra cần đạt: ${stage1.expectedStdout.replace(/\n/g, ' | ')}`}
              triggerLabel="?"
            />
          </div>
        </FantasyWideBar>

        {/* Puzzle Stage: Rune Stone Tablet + Rune Tray */}
        <section className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-12">
          {/* Center/Left: Ornate Rune Stone Tablet Frame */}
          <div className="relative flex min-h-[250px] flex-col justify-center px-6 py-7 sm:min-h-[300px] sm:px-10 sm:py-9 lg:col-span-7">
            <img
              src={assetUrl('propRuneTabletFrame')}
              alt=""
              draggable={false}
              className={`pointer-events-none absolute inset-0 h-full w-full object-fill transition-all duration-300 ${
                scanPhase === 'pass'
                  ? 'drop-shadow-[0_0_24px_rgba(52,211,153,0.85)]'
                  : scanPhase === 'reject' || scanPhase === 'loop'
                  ? 'drop-shadow-[0_0_22px_rgba(251,113,133,0.85)]'
                  : 'drop-shadow-[0_14px_30px_rgba(0,0,0,0.6)]'
              }`}
            />

            <div className="relative z-10 flex flex-col gap-2">
              {assembledEntries.length === 0 ? (
                <div className="py-10 text-center font-code text-xs font-bold text-[#D6CBB8]/90">
                  Chạm mảnh cổ ngữ để ghép lên Phiến Đá
                </div>
              ) : (
                assembledEntries.map((entry, idx) => {
                  const isGlowing =
                    scanPhase === 'pass' || (scanPhase === 'scanning' && idx <= scanIdx);
                  const isFalling =
                    scanPhase === 'reject' && fallingIds.includes(entry.block.id);

                  return (
                    <motion.div
                      key={entry.block.id}
                      initial={reducedMotion ? false : { opacity: 0, scale: 0.92 }}
                      animate={
                        isFalling
                          ? reducedMotion
                            ? { opacity: 0.25 }
                            : {
                                x: [0, -6, 6, -4, 0, 8],
                                y: [0, 0, 0, -14, 42, 130],
                                rotate: [0, 0, 0, -4, 10, 18],
                                opacity: [1, 1, 1, 1, 0.7, 0],
                              }
                          : { x: 0, y: 0, rotate: 0, scale: 1, opacity: 1 }
                      }
                      transition={
                        isFalling
                          ? { duration: 0.72, ease: 'easeIn' }
                          : { type: 'spring', stiffness: 280, damping: 24 }
                      }
                      style={{ marginLeft: `${Math.min(entry.indent * 16, 48)}px` }}
                      className="relative flex min-h-[52px] items-center justify-between gap-2 px-4 py-2"
                    >
                      <img
                        src={assetUrl('propRuneBlockTile')}
                        alt=""
                        draggable={false}
                        className={`pointer-events-none absolute inset-0 h-full w-full object-fill transition ${
                          isFalling
                            ? 'brightness-90 hue-rotate-[-30deg] saturate-200 drop-shadow-[0_0_16px_rgba(239,68,68,0.95)]'
                            : isGlowing
                            ? 'brightness-115 drop-shadow-[0_0_16px_rgba(52,211,153,0.9)]'
                            : 'drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]'
                        }`}
                      />
                      {isFalling && (
                        <span className="pointer-events-none absolute inset-1 rounded-md bg-[#EF4444]/35" />
                      )}
                      {isGlowing && !isFalling && (
                        <span className="pointer-events-none absolute inset-1 rounded-md bg-[#34D399]/22" />
                      )}

                      <div className="relative z-10 min-w-0 flex-1 text-xs font-extrabold text-[#2B1B10] sm:text-sm">
                        {entry.lines.map((ln, li) => (
                          <div key={li}>
                            <GlossaryCodeLine code={ln.trimStart()} tone="light" />
                          </div>
                        ))}
                      </div>

                      <div className="relative z-10 flex shrink-0 items-center gap-1">
                        <CodeNotePopover
                          title={entry.block.code.split('\n')[0]}
                          body={getStage1BlockNote(entry.block)}
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveBlock(entry.block.id)}
                          aria-label={`Gỡ mảnh ${entry.block.code}`}
                          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#9A6816] bg-[#2B1B10]/85 font-code text-sm font-black text-[#FFF8E7] hover:bg-[#B53024] disabled:opacity-40"
                        >
                          ×
                        </button>
                      </div>
                    </motion.div>
                  );
                })
              )}

              {/* Floor 6 Infinite Loop Emergency Stop */}
              {scanPhase === 'loop' && (
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#FB7185] bg-[#4C0519]/95 px-3 py-2">
                  <span className="font-code text-xs font-bold text-[#FECDD3]">
                    Lặp vô hạn (STEP_LIMIT)!
                  </span>
                  <FantasyButton variant="gold" onClick={handleEmergencyStopLoop}>
                    NGẮT KHẨN CẤP
                  </FantasyButton>
                </div>
              )}
            </div>
          </div>

          {/* Right / Bottom: Rune Block Selection Tray */}
          <div className="flex flex-col gap-2 lg:col-span-5">
            <div className="flex items-center justify-between px-1">
              <span className="font-fantasy text-xs font-bold tracking-wider text-[#F7C95C] drop-shadow">
                MẢNH CỔ NGỮ (Chạm ? xem chú thích)
              </span>
              {lastOutput && (
                <span className="rounded-md bg-[#1E2538]/90 px-2 py-0.5 font-code text-[11px] font-bold text-[#34D399]">
                  Ra: {lastOutput.replace(/\n/g, ' | ')}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-1">
              {stage1.blocks.map((block) => {
                const used = assembledIds.includes(block.id);
                const guideAttr =
                  block.id === firstGood?.id
                    ? 'block-first'
                    : block.id === secondGood?.id
                    ? 'block-second'
                    : undefined;

                return (
                  <div
                    key={block.id}
                    className={`flex items-center gap-1.5 transition ${used ? 'opacity-40' : ''}`}
                  >
                    <button
                      type="button"
                      data-guide-target={guideAttr}
                      disabled={used || isBusy}
                      onClick={() => handleAddBlock(block.id)}
                      className="relative flex min-h-[52px] flex-1 cursor-pointer items-center justify-between gap-2 border-0 bg-transparent px-4 py-2 text-left transition-transform active:scale-[0.98] disabled:cursor-not-allowed"
                    >
                      <img
                        src={assetUrl('propRuneBlockTile')}
                        alt=""
                        draggable={false}
                        className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_4px_10px_rgba(0,0,0,0.45)]"
                      />
                      <span className="relative z-10 font-code text-xs font-extrabold text-[#2B1B10] sm:text-sm">
                        <GlossaryCodeLine
                          code={block.code}
                          tone="light"
                          interactive={!used}
                          focusable={false}
                        />
                      </span>
                    </button>

                    {/* Dedicated sibling ? tooltip trigger (valid HTML5 nesting + effortless Mobile tap!) */}
                    <CodeNotePopover
                      title={block.code.split('\n')[0]}
                      body={getStage1BlockNote(block)}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Bottom Action Bar */}
        <footer className="mt-auto flex flex-wrap items-center justify-between gap-2.5 pb-1">
          <div className="min-w-0 flex-1">
            {statusNote && (
              <div className="inline-block rounded-xl border border-[#C88F2B] bg-[#1E2538]/92 px-3 py-1.5 font-code text-xs font-bold text-[#F7C95C] shadow">
                {statusNote}
              </div>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            <FantasyButton variant="wood" onClick={resetPuzzle} disabled={isBusy}>
              ĐẶT LẠI
            </FantasyButton>
            <FantasyButton
              variant="gold"
              guideTarget="btn-run-stage1"
              onClick={handleCheckStones}
              disabled={isBusy || assembledBlocks.length === 0}
              className="min-w-[148px]"
            >
              {scanPhase === 'scanning' ? 'ĐANG QUÉT...' : 'KIỂM TRA'}
            </FantasyButton>
          </div>
        </footer>
      </main>

      {/* End-of-Stage Victory Celebration Modal (Sequential 1->2->3 Star Light-Up + Item Stats) */}
      <StageVictoryModal
        open={victoryOpen}
        title="MỞ ẤN PHIẾN ĐÁ!"
        subtitle={`Tầng ${floor.floor} · Chặng 1 hoàn thành`}
        stars={awardedStars || 3}
        earnedRelic={null}
        collectedRelicCount={collectedRelicCount}
        nextLabel="QUA LA BÀN →"
        reducedMotion={reducedMotion}
        onReplay={resetPuzzle}
        onNext={onNextStage}
        onOpenBag={onOpenBag}
      />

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
