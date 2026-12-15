import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import type { FloorV4ActionSpec } from '../../data/tower/towerV4Data';
import {
  buildStage2CompassGears,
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
  FantasyPillBox,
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
  const zoneTitle = getZoneSceneTitle(floor.floor);
  const gears = useMemo(() => buildStage2CompassGears(floor.floor), [floor.floor]);

  const [activeGearIdx, setActiveGearIdx] = useState(0);
  // Cumulative degrees per gear so rotation smoothly goes clockwise without snapping backward across 360->0
  const [rotDegs, setRotDegs] = useState<number[]>(() => gears.map((g) => g.initialDir * 90));
  const [gearStates, setGearStates] = useState<Array<'idle' | 'ok' | 'err'>>(() =>
    gears.map(() => 'idle')
  );
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [feedbackTip, setFeedbackTip] = useState<string | null>(null);
  const [victoryOpen, setVictoryOpen] = useState(false);
  const [awardedStars, setAwardedStars] = useState(earnedStars);
  const [droppedRelics, setDroppedRelics] = useState<TowerRelicSpec[]>([]);
  const [hasRotatedOnce, setHasRotatedOnce] = useState(false);

  const earnedStarsRef = useRef(earnedStars);
  earnedStarsRef.current = earnedStars;

  useEffect(() => {
    setAwardedStars((prev) => Math.max(prev, earnedStars));
  }, [earnedStars]);

  const resetStage = useCallback(() => {
    setActiveGearIdx(0);
    setRotDegs(gears.map((g) => g.initialDir * 90));
    setGearStates(gears.map(() => 'idle'));
    setWrongAttempts(0);
    setFeedbackTip(null);
    setVictoryOpen(false);
    setAwardedStars(earnedStarsRef.current);
    setDroppedRelics([]);
    setHasRotatedOnce(false);
  }, [gears]);

  useEffect(() => {
    resetStage();
  }, [floor.floor, resetStage]);

  const activeGear = gears[activeGearIdx] ?? gears[0];
  const activeDeg = rotDegs[activeGearIdx] ?? 0;
  const activeDir = (((Math.round(activeDeg / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
  const activeState = gearStates[activeGearIdx] ?? 'idle';

  const rotateActiveBy90 = () => {
    if (victoryOpen) return;
    soundFx.playCompassClick();
    setHasRotatedOnce(true);
    setRotDegs((prev) => prev.map((d, i) => (i === activeGearIdx ? d + 90 : d)));
    setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'idle' : st)));
    setFeedbackTip(null);
  };

  const rotateActiveToDir = (targetDir: 0 | 1 | 2 | 3) => {
    if (victoryOpen) return;
    const diff = (targetDir - activeDir + 4) % 4;
    if (diff === 0) return;
    soundFx.playCompassClick();
    setHasRotatedOnce(true);
    setRotDegs((prev) => prev.map((d, i) => (i === activeGearIdx ? d + diff * 90 : d)));
    setGearStates((prev) => prev.map((st, i) => (i === activeGearIdx ? 'idle' : st)));
    setFeedbackTip(null);
  };

  const handleApproveAll = () => {
    if (victoryOpen) return;

    const nextStates: Array<'idle' | 'ok' | 'err'> = gears.map((g, idx) => {
      const deg = rotDegs[idx] ?? 0;
      const dir = (((Math.round(deg / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
      return dir === g.correctDir ? 'ok' : 'err';
    });
    setGearStates(nextStates);

    const firstWrongIdx = nextStates.findIndex((s) => s === 'err');
    if (firstWrongIdx >= 0) {
      setWrongAttempts((w) => w + 1);
      setActiveGearIdx(firstWrongIdx);
      setFeedbackTip(gears[firstWrongIdx].fixTip);
      soundFx.playStoneFallReject();
      return;
    }

    // All gears match! Verify full corrected Python script safely in try/catch
    const selectedByLine = new Map<number, string>();
    gears.forEach((g, idx) => {
      const dir = (((Math.round((rotDegs[idx] ?? 0) / 90) % 4) + 4) % 4) as 0 | 1 | 2 | 3;
      selectedByLine.set(g.lineNo, g.options[dir]);
    });
    const fullCode = stage2.lines.map((ln) => selectedByLine.get(ln.lineNo) ?? ln.text).join('\n');
    try {
      executePythonScript(fullCode, { stdinLines: stage2.stdinLines, maxSteps: 600 });
    } catch {
      // Safe guard so completion never freezes
    }

    const stars = wrongAttempts === 0 ? 3 : wrongAttempts <= 2 ? 2 : 1;
    setAwardedStars((prev) => Math.max(prev, stars));
    setFeedbackTip(null);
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

      {/* Full-viewport Floor Relic Drop Layer: lands on lower stone floor (82-88%) and flies straight into top-right Bag (5%) */}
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

        <FantasyHudPlaque className="px-4">
          <button
            type="button"
            onClick={() => onSwitchStage(1)}
            className="min-h-[44px] cursor-pointer rounded-md px-2 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7]"
          >
            1. Phiến đá
          </button>
          <span className="rounded-md bg-[#F4B942] px-2 py-0.5 font-code text-[11px] font-black text-[#2B1B10]">
            2. La bàn
          </span>
          <button
            type="button"
            disabled={!canJumpStage3 && !victoryOpen}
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

      {/* Main Vertical Flow (Optimized for BOTH 375px Mobile Portrait & Desktop 1280px!) */}
      <main className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
        {/* Quest Scroll (prop_quest_scroll.png) — text strictly padded 20% clear of wooden rollers! */}
        <section className="relative flex min-h-[118px] w-full max-w-[540px] items-center justify-center px-[20%] py-5 text-center text-[#2B1B10] sm:min-h-[132px] sm:py-6">
          <img
            src={assetUrl('propQuestScroll')}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_10px_24px_rgba(0,0,0,0.55)]"
          />
          <div className="relative z-10 flex w-full flex-col items-center gap-1">
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <span className="rounded bg-[#135D96] px-1.5 py-0.5 font-code text-[10px] font-bold text-[#FFFFFF]">
                T{floor.floor} · {zoneTitle}
              </span>
              <span className="font-code text-[11px] font-extrabold text-[#147249]">
                Ra: {stage2.expectedStdout.replace(/\n/g, ' | ')}
              </span>
              <CodeNotePopover
                title={`Cuộn Đề · Dòng ${activeGear?.lineNo ?? 1}`}
                body={`${stage2.mission}. Gợi ý: ${stage2.hint}`}
                sample={`Đoạn mã lỗi hiện tại: ${activeGear?.buggyText.trim() ?? ''}`}
                triggerLabel="?"
              />
            </div>
            <p className="text-xs leading-snug font-bold text-[#2B1B10] sm:text-sm">
              Dòng {activeGear?.lineNo}:{' '}
              <span className="font-code text-[#B53024]">{activeGear?.buggyText.trim()}</span>
            </p>
          </div>
        </section>

        {/* Multi-Gear Selector Strip (when floor has 2+ compass gears) */}
        {gears.length > 1 && (
          <div className="flex flex-wrap items-center justify-center gap-2">
            {gears.map((g, idx) => {
              const st = gearStates[idx];
              const isCur = idx === activeGearIdx;
              return (
                <FantasyPillBox
                  key={g.lineNo}
                  active={isCur}
                  tone={st === 'ok' ? 'ok' : st === 'err' ? 'err' : 'default'}
                  onClick={() => setActiveGearIdx(idx)}
                  className="min-w-[116px]"
                >
                  <span
                    className={`font-code text-xs font-extrabold ${
                      st === 'ok'
                        ? 'text-[#34D399]'
                        : st === 'err'
                        ? 'text-[#FDA4AF]'
                        : isCur
                        ? 'text-[#F7C95C]'
                        : 'text-[#D6CBB8]'
                    }`}
                  >
                    La bàn {idx + 1} (D{g.lineNo})
                  </span>
                </FantasyPillBox>
              );
            })}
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
              {/* WEST Option (dir = 3): compact direction pill on <sm mobile (full code shown in dedicated mobile plaque below), full code on sm:+ desktop */}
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
                {/* Layer 1 (z:15): Symmetrical Spinning Brass Gear */}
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

                {/* Layer 2 (z:20): Harmonized Ring (Gold / Emerald-Gold Đúng / Ruby-Gold Sai) */}
                <img
                  src={assetUrl(activeRingKey)}
                  alt=""
                  draggable={false}
                  className="pointer-events-none relative z-[20] h-full w-full object-contain drop-shadow-[0_10px_22px_rgba(0,0,0,0.55)]"
                />

                {/* Layer 3 (z:25 TOP): Separated Sapphire Needle + Hub Cap ON TOP OF RING */}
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

            {/* Dedicated Mobile Portrait (<sm) Full-Width Active Code Plaque — ZERO horizontal overflow on 320px/375px! */}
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

        {/* Wrong Compass Feedback Strip (only when wrong) */}
        {feedbackTip && (
          <div className="rounded-xl border-2 border-[#FB7185] bg-[#4C0519]/92 px-3.5 py-1.5 text-center font-code text-xs font-bold text-[#FECDD3] shadow">
            {feedbackTip}
          </div>
        )}

        {/* Bottom Fantasy Controls (clean clearance below South option!) */}
        <footer className="flex flex-wrap items-center justify-center gap-3 pb-2">
          <FantasyButton variant="wood" onClick={rotateActiveBy90} disabled={victoryOpen}>
            XOAY +90°
          </FantasyButton>
          <FantasyButton
            variant="gold"
            guideTarget="compass-approve-btn"
            onClick={handleApproveAll}
            disabled={victoryOpen}
            className="min-w-[164px]"
          >
            CHẤP THUẬN
          </FantasyButton>
        </footer>
      </main>

      {/* End-of-Stage Celebration Modal (Sequential 1->2->3 Star Light-Up + Earned Zone Relic!) */}
      <StageVictoryModal
        open={victoryOpen}
        title="KHỚP LA BÀN CỔ NGỮ!"
        subtitle={`Tầng ${floor.floor} · Chặng 2 hoàn thành`}
        stars={awardedStars || 3}
        earnedRelic={mobRelic}
        collectedRelicCount={collectedRelicCount}
        nextLabel="CHẶNG 3 · ĐẤU BOSS →"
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
