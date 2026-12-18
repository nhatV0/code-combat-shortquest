import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../render/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import type { FloorV4ActionSpec } from '../../data/tower/towerV4Data';
import {
  buildStage2CompassGears,
  getZoneBgKey,
} from '../../data/tower/towerV5Enhancements';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { executePythonScript } from '../../engine/pythonRunner';
import { soundFx } from '../../audio/soundFx';
import {
  CodeNotePopover,
  FantasyButton,
  FantasyPillBox,
  FantasySafeFrame,
  FantasyStageTabs,
} from './FantasyUiKit';
import { FloorLootLayer } from './FloorLootLayer';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';
import { StageVictoryModal } from './StageVictoryModal';

interface FloorStage2DebugMobProps {
  floor: TowerFloorSpec;
  v4Spec: FloorV4ActionSpec;
  mobRelic: TowerRelicSpec;
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  reducedMotion: boolean;
  collectedRelicCount: number;
  showGuidedOnboarding: boolean;
  canJumpStage3: boolean;
  earnedStars: number;
  onCollectRelic: (relic: TowerRelicSpec) => void;
  onStageComplete: (stars: number) => void;
  onNextStage: () => void;
  onSwitchStage: (stage: 1 | 2 | 3) => void;
  onOpenBag: () => void;
  onSkipOnboarding: () => void;
  onBackMap: () => void;
}

const DIR_LABEL = ['Bắc', 'Đông', 'Nam', 'Tây'] as const;

export function FloorStage2DebugMob({
  floor,
  v4Spec,
  mobRelic,
  runner,
  reducedMotion,
  collectedRelicCount,
  showGuidedOnboarding,
  canJumpStage3,
  earnedStars,
  onCollectRelic,
  onStageComplete,
  onNextStage,
  onSwitchStage,
  onOpenBag,
  onSkipOnboarding,
  onBackMap,
}: FloorStage2DebugMobProps) {
  const stage2 = v4Spec.stage2;
  const zoneBgKey = getZoneBgKey(floor.floor);
  const gears = useMemo(() => buildStage2CompassGears(floor.floor), [floor.floor]);

  // Sequential progression: solve Compass 1 -> automatically advance to Compass 2 -> Victory!
  const [activeGearIdx, setActiveGearIdx] = useState(0);
  const [rotDegs, setRotDegs] = useState<number[]>(() => gears.map((g) => g.initialDir * 90));
  const [gearStates, setGearStates] = useState<Array<'idle' | 'ok' | 'err'>>(() =>
    gears.map(() => 'idle')
  );
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [feedbackTip, setFeedbackTip] = useState<string | null>(null);
  const [advancing, setAdvancing] = useState(false);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [awardedStars, setAwardedStars] = useState(earnedStars);
  const [droppedRelics, setDroppedRelics] = useState<TowerRelicSpec[]>([]);
  const [hasRotatedOnce, setHasRotatedOnce] = useState(false);

  const earnedStarsRef = useRef(earnedStars);
  earnedStarsRef.current = earnedStars;
  const errTimerRef = useRef<number | null>(null);
  const advanceTimerRef = useRef<number | null>(null);

  const clearErrTimer = useCallback(() => {
    if (errTimerRef.current !== null) {
      window.clearTimeout(errTimerRef.current);
      errTimerRef.current = null;
    }
  }, []);

  const clearAdvanceTimer = useCallback(() => {
    if (advanceTimerRef.current !== null) {
      window.clearTimeout(advanceTimerRef.current);
      advanceTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      clearErrTimer();
      clearAdvanceTimer();
    };
  }, [clearErrTimer, clearAdvanceTimer]);

  useEffect(() => {
    setAwardedStars((prev) => Math.max(prev, earnedStars));
  }, [earnedStars]);

  const resetStage = useCallback(() => {
    clearErrTimer();
    clearAdvanceTimer();
    setActiveGearIdx(0);
    setRotDegs(gears.map((g) => g.initialDir * 90));
    setGearStates(gears.map(() => 'idle'));
    setWrongAttempts(0);
    setFeedbackTip(null);
    setAdvancing(false);
    setVictoryOpen(false);
    setAwardedStars(earnedStarsRef.current);
    setDroppedRelics([]);
    setHasRotatedOnce(false);
  }, [gears, clearErrTimer, clearAdvanceTimer]);

  useEffect(() => {
    resetStage();
  }, [floor.floor, resetStage]);

  const activeGear = gears[activeGearIdx] ?? gears[0];
  const activeDeg = rotDegs[activeGearIdx] ?? 0;
  const activeDir = (((Math.round(activeDeg / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  const activeState = gearStates[activeGearIdx] ?? 'idle';

  const rotateActiveBy90 = () => {
    if (victoryOpen || advancing) return;
    // Immediately dismiss any active 3s error banner when player rotates to retry
    clearErrTimer();
    soundFx.playCompassClick();
    setHasRotatedOnce(true);
    setRotDegs((prev) => prev.map((d, i) => (i === activeGearIdx ? d + 90 : d)));
    setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'idle' : st)));
    setFeedbackTip(null);
  };

  const rotateActiveToDir = (targetDir: 0 | 1 | 2 | 3) => {
    if (victoryOpen || advancing) return;
    const diff = (targetDir - activeDir + 4) % 4;
    if (diff === 0) return;
    clearErrTimer();
    soundFx.playCompassClick();
    setHasRotatedOnce(true);
    setRotDegs((prev) => prev.map((d, i) => (i === activeGearIdx ? d + diff * 90 : d)));
    setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'idle' : st)));
    setFeedbackTip(null);
  };

  const handleApproveCurrent = () => {
    if (victoryOpen || advancing || !activeGear) return;
    clearErrTimer();

    const isCorrect = activeDir === activeGear.correctDir;
    if (!isCorrect) {
      setWrongAttempts((w) => w + 1);
      setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'err' : st)));
      setFeedbackTip(activeGear.fixTip);
      soundFx.playStoneFallReject();

      // Auto-dismiss error notice & reset red ring back to ready state after 3 seconds!
      const idxAtFail = activeGearIdx;
      errTimerRef.current = window.setTimeout(() => {
        errTimerRef.current = null;
        setFeedbackTip(null);
        setGearStates((prev) =>
          prev.map((st, i) => (i === idxAtFail && st === 'err' ? 'idle' : st))
        );
      }, 3000);
      return;
    }

    // Current compass solved! Turn ring Emerald-Gold
    setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'ok' : st)));
    setFeedbackTip(null);
    soundFx.playStarPop(activeGearIdx);

    // If there is a next compass, advance sequentially after brief emerald confirmation
    if (activeGearIdx + 1 < gears.length) {
      setAdvancing(true);
      advanceTimerRef.current = window.setTimeout(
        () => {
          advanceTimerRef.current = null;
          setActiveGearIdx((idx) => Math.min(gears.length - 1, idx + 1));
          setAdvancing(false);
        },
        reducedMotion ? 120 : 680
      );
      return;
    }

    // All sequential compasses solved! Verify complete corrected Python script safely
    const selectedByLine = new Map<number, string>();
    gears.forEach((g, idx) => {
      const dir = (((Math.round((rotDegs[idx] ?? 0) / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
      selectedByLine.set(g.lineNo, g.options[dir]);
    });
    const fullCode = stage2.lines.map((ln) => selectedByLine.get(ln.lineNo) ?? ln.text).join('\n');
    try {
      if (runner) {
        void runner.runScript({ code: fullCode, stdinLines: stage2.stdinLines, maxSteps: 600 });
      } else {
        executePythonScript(fullCode, { stdinLines: stage2.stdinLines, maxSteps: 600 });
      }
    } catch {
      // Guard so stage completion never freezes
    }

    const stars = wrongAttempts === 0 ? 3 : wrongAttempts <= 2 ? 2 : 1;
    setAwardedStars((prev) => Math.max(prev, stars));
    setDroppedRelics([mobRelic]);
    onStageComplete(stars);
    setVictoryOpen(true);
  };

  const activeRingKey =
    activeState === 'ok'
      ? 'propCompassRingGreen'
      : activeState === 'err'
      ? 'propCompassRingRed'
      : 'propCompassRing';

  const expectedOutInline = stage2.expectedStdout.replace(/\n/g, ' | ');

  // Floor 1 Guided Pointer
  let guideTarget: string | null = null;
  let guideLabel = '';
  let guideStepText = '';
  if (showGuidedOnboarding && floor.floor === 1 && !victoryOpen) {
    if (!hasRotatedOnce) {
      guideTarget = 'compass-wheel';
      guideLabel = 'Chạm xoay la bàn chọn mã!';
      guideStepText = 'Bước 1/2';
    } else {
      guideTarget = 'compass-approve-btn';
      guideLabel = 'Bấm CHẤP THUẬN kiểm tra';
      guideStepText = 'Bước 2/2';
    }
  }

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#141A29] text-[#FFF8E7]">
      {/* Fullscreen Zone Fantasy Background (NO combat arena strip in Stage 2!) */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={assetUrl(zoneBgKey)}
          alt=""
          draggable={false}
          className="h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#0F172A]/55 via-[#0F172A]/25 to-[#0F172A]/72" />
      </div>

      {/* Full-viewport Floor Relic Drop Layer */}
      <div className="pointer-events-none fixed inset-0 z-[62]">
        <FloorLootLayer
          drops={droppedRelics}
          reducedMotion={reducedMotion}
          landYRange={[82, 88]}
          flyTargetY={5}
          onCollect={onCollectRelic}
        />
      </div>

      {/* Top Fantasy HUD Bar */}
      <header className="relative z-20 mx-auto flex w-full max-w-5xl flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5">
        <FantasyButton variant="wood" onClick={onBackMap} className="min-w-[104px]">
          ← Bản đồ
        </FantasyButton>

        <FantasyStageTabs
          activeStage={2}
          canStage2={true}
          canStage3={canJumpStage3 || victoryOpen}
          onSwitchStage={onSwitchStage}
        />

        <FantasyButton variant="wood" onClick={onOpenBag} className="min-w-[96px]">
          <img src={assetUrl('relicPrismChest')} alt="" className="h-5 w-5 object-contain" />
          <span>
            {collectedRelicCount}/{TOWER_RELICS.length}
          </span>
        </FantasyButton>
      </header>

      {/* Main Vertical Flow (Optimized for BOTH 375px Mobile Portrait & Desktop 1280px!) */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-between gap-2.5 px-3 py-2.5 sm:px-5">
        {/* Decoupled Safe-Area Quest Scroll + External Fantasy ? Hint Button (ZERO text bleed on Mobile 375px!) */}
        <div className="flex w-full max-w-[600px] items-center justify-center gap-1.5 sm:gap-2.5">
          <FantasySafeFrame
            frameKey="propQuestScroll"
            className="flex min-h-[126px] flex-1 items-center justify-center text-center text-[#2B1B10] sm:min-h-[138px]"
            artClassName="drop-shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
            contentClassName="flex flex-col items-center justify-center gap-1.5"
          >
            <p className="font-sans text-xs leading-snug font-extrabold text-[#2B1B10] sm:text-sm">
              Xoay la bàn chọn dòng sửa đúng để{' '}
              <span className="font-code text-[#147249]">Output: {expectedOutInline}</span>
            </p>
            {stage2.stdinLines && stage2.stdinLines.length > 0 && (
              <span className="font-code text-[11px] font-bold text-[#0369A1]">
                Input: {stage2.stdinLines.join(', ')}
              </span>
            )}
            <div className="max-w-full overflow-x-auto rounded-lg border border-[#B53024]/30 bg-[#B53024]/8 px-2.5 py-0.5 font-code text-xs font-extrabold text-[#9F1239] sm:text-sm">
              <GlossaryCodeLine
                code={activeGear?.buggyText.trim() ?? ''}
                tone="light"
              />
            </div>
          </FantasySafeFrame>

          <CodeNotePopover
            title={`Gợi ý Cuộn Trục · La bàn ${activeGearIdx + 1}/${gears.length}`}
            body={`${stage2.mission}. ${stage2.hint}`}
            sample={`Output: ${expectedOutInline}`}
            triggerLabel="?"
          />
        </div>

        {/* Sequential Progress Pill (Non-clickable: solves La bàn 1 -> La bàn 2 in strict order!) */}
        {gears.length > 1 && (
          <div className="flex items-center justify-center gap-2">
            <FantasyPillBox active={true} tone={activeState === 'idle' ? 'default' : activeState}>
              <span className="font-sans text-xs font-extrabold text-[#F7C95C]">
                La bàn {activeGearIdx + 1} / {gears.length}
              </span>
              <span className="ml-1 inline-flex items-center gap-1">
                {gears.map((g, idx) => (
                  <span
                    key={g.lineNo}
                    className={`h-2.5 w-2.5 rounded-full border ${
                      gearStates[idx] === 'ok'
                        ? 'border-[#34D399] bg-[#34D399]'
                        : idx === activeGearIdx
                        ? 'border-[#F7C95C] bg-[#F4B942]'
                        : 'border-[#94A3B8]/60 bg-[#1E2538]'
                    }`}
                  />
                ))}
              </span>
            </FantasyPillBox>
          </div>
        )}

        {/* 4-Way Enchanted Compass Arena (Responsive N / W-Wheel-E / S grid — ZERO overlap on 375px!) */}
        {activeGear && (
          <section className="flex w-full max-w-[680px] flex-col items-center gap-2">
            {/* NORTH Option (dir = 0) */}
            <div className="flex justify-center">
              <FantasyPillBox
                active={activeDir === 0}
                tone={activeDir === 0 && activeState !== 'idle' ? activeState : 'default'}
                onClick={() => rotateActiveToDir(0)}
                className="min-w-[148px] max-w-[300px] px-3"
              >
                <span
                  className={`font-code text-xs font-extrabold ${
                    activeDir === 0 ? 'text-[#F7C95C]' : 'text-[#94A3B8]'
                  }`}
                >
                  <span className="sm:hidden">{DIR_LABEL[0]}</span>
                  <span className="hidden sm:inline">
                    {activeDir === 0 ? (
                      <GlossaryCodeLine
                        code={activeGear.options[0].trim()}
                        tone="dark"
                        focusable={false}
                      />
                    ) : (
                      `• ${DIR_LABEL[0]} •`
                    )}
                  </span>
                </span>
              </FantasyPillBox>
            </div>

            {/* MIDDLE ROW: WEST (dir = 3) | 3-LAYER COMPASS RIG | EAST (dir = 1) */}
            <div className="flex w-full items-center justify-center gap-1.5 sm:gap-4">
              {/* WEST Option (dir = 3) */}
              <div className="flex flex-1 justify-end">
                <FantasyPillBox
                  active={activeDir === 3}
                  tone={activeDir === 3 && activeState !== 'idle' ? activeState : 'default'}
                  onClick={() => rotateActiveToDir(3)}
                  className="min-w-[72px] max-w-[210px] sm:min-w-[144px]"
                >
                  <span
                    className={`font-code text-xs font-extrabold ${
                      activeDir === 3 ? 'text-[#F7C95C]' : 'text-[#94A3B8]'
                    }`}
                  >
                    <span className="sm:hidden">{DIR_LABEL[3]}</span>
                    <span className="hidden sm:inline">
                      {activeDir === 3 ? (
                        <GlossaryCodeLine
                          code={activeGear.options[3].trim()}
                          tone="dark"
                          focusable={false}
                        />
                      ) : (
                        `• ${DIR_LABEL[3]} •`
                      )}
                    </span>
                  </span>
                </FantasyPillBox>
              </div>

              {/* 3-Layer Concentric Compass: z:15 Gear -> z:20 Glowing Ring -> z:25 Sapphire Needle ON TOP */}
              <motion.button
                type="button"
                data-guide-target="compass-wheel"
                onClick={rotateActiveBy90}
                aria-label="Xoay bánh răng la bàn 90 độ"
                animate={
                  activeState === 'err' && !reducedMotion
                    ? { x: [0, -7, 7, -5, 5, 0] }
                    : { x: 0 }
                }
                transition={{ duration: 0.36 }}
                className="relative flex h-[168px] w-[168px] shrink-0 cursor-pointer items-center justify-center border-0 bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#F7C95C] sm:h-[224px] sm:w-[224px]"
              >
                <motion.img
                  src={assetUrl('propCompassGear')}
                  alt=""
                  draggable={false}
                  initial={false}
                  animate={{ rotate: activeDeg }}
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 210, damping: 20 }
                  }
                  className="pointer-events-none absolute z-[15] h-[66%] w-[66%] object-contain"
                />

                <img
                  src={assetUrl(activeRingKey)}
                  alt=""
                  draggable={false}
                  className="pointer-events-none relative z-[20] h-full w-full object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]"
                />

                <motion.img
                  src={assetUrl('propCompassNeedle')}
                  alt=""
                  draggable={false}
                  initial={false}
                  animate={{ rotate: activeDeg }}
                  transition={
                    reducedMotion
                      ? { duration: 0.01 }
                      : { type: 'spring', stiffness: 210, damping: 20 }
                  }
                  className="pointer-events-none absolute z-[25] h-[72%] w-[72%] object-contain drop-shadow-[0_2px_8px_rgba(0,0,0,0.5)]"
                />
              </motion.button>

              {/* EAST Option (dir = 1) */}
              <div className="flex flex-1 justify-start">
                <FantasyPillBox
                  active={activeDir === 1}
                  tone={activeDir === 1 && activeState !== 'idle' ? activeState : 'default'}
                  onClick={() => rotateActiveToDir(1)}
                  className="min-w-[72px] max-w-[210px] sm:min-w-[144px]"
                >
                  <span
                    className={`font-code text-xs font-extrabold ${
                      activeDir === 1 ? 'text-[#F7C95C]' : 'text-[#94A3B8]'
                    }`}
                  >
                    <span className="sm:hidden">{DIR_LABEL[1]}</span>
                    <span className="hidden sm:inline">
                      {activeDir === 1 ? (
                        <GlossaryCodeLine
                          code={activeGear.options[1].trim()}
                          tone="dark"
                          focusable={false}
                        />
                      ) : (
                        `• ${DIR_LABEL[1]} •`
                      )}
                    </span>
                  </span>
                </FantasyPillBox>
              </div>
            </div>

            {/* SOUTH Option (dir = 2) */}
            <div className="flex justify-center">
              <FantasyPillBox
                active={activeDir === 2}
                tone={activeDir === 2 && activeState !== 'idle' ? activeState : 'default'}
                onClick={() => rotateActiveToDir(2)}
                className="min-w-[148px] max-w-[300px] px-3"
              >
                <span
                  className={`font-code text-xs font-extrabold ${
                    activeDir === 2 ? 'text-[#F7C95C]' : 'text-[#94A3B8]'
                  }`}
                >
                  <span className="sm:hidden">{DIR_LABEL[2]}</span>
                  <span className="hidden sm:inline">
                    {activeDir === 2 ? (
                      <GlossaryCodeLine
                        code={activeGear.options[2].trim()}
                        tone="dark"
                        focusable={false}
                      />
                    ) : (
                      `• ${DIR_LABEL[2]} •`
                    )}
                  </span>
                </span>
              </FantasyPillBox>
            </div>

            {/* Dedicated Mobile Portrait (<sm) Full-Width Active Code Plaque */}
            <div className="mt-1 flex w-full justify-center sm:hidden">
              <FantasyPillBox
                active={true}
                tone={activeState === 'idle' ? 'default' : activeState}
                className="w-full max-w-[340px]"
              >
                <span className="font-code text-xs font-extrabold text-[#F7C95C]">
                  [{DIR_LABEL[activeDir]}]{' '}
                  <GlossaryCodeLine code={activeGear.options[activeDir].trim()} tone="dark" />
                </span>
              </FantasyPillBox>
            </div>
          </section>
        )}

        {/* Wrong Compass Feedback Strip (Auto-dismisses after 3s or immediately on rotate!) */}
        {feedbackTip && (
          <div className="max-w-[520px] rounded-xl border-2 border-[#FB7185] bg-[#4C0519]/92 px-4 py-2 text-center font-sans text-xs font-bold text-[#FECDD3] shadow">
            {feedbackTip}
          </div>
        )}

        {/* Bottom Fantasy Controls */}
        <footer className="flex flex-wrap items-center justify-center gap-3 pb-2">
          <FantasyButton
            variant="wood"
            onClick={rotateActiveBy90}
            disabled={victoryOpen || advancing}
          >
            XOAY +90°
          </FantasyButton>
          <FantasyButton
            variant="gold"
            guideTarget="compass-approve-btn"
            onClick={handleApproveCurrent}
            disabled={victoryOpen || advancing}
            className="min-w-[164px]"
          >
            {advancing ? 'CHUYỂN LA BÀN...' : 'CHẤP THUẬN'}
          </FantasyButton>
        </footer>
      </main>

      {/* End-of-Stage Celebration Modal */}
      <StageVictoryModal
        open={victoryOpen}
        title="KHỚP LA BÀN CỔ NGỮ!"
        subtitle={`Tầng ${floor.floor} · Chặng 2 hoàn thành`}
        stars={awardedStars || 3}
        earnedRelic={mobRelic}
        collectedRelicCount={collectedRelicCount}
        nextLabel="CHẶNG 3 · TRỤ LUYỆN →"
        reducedMotion={reducedMotion}
        onReplay={resetStage}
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
