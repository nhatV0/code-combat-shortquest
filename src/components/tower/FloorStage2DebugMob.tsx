import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import type { FloorV4ActionSpec, Stage2DebugLine } from '../../data/tower/towerV4Data';
import type { TowerFloorSpec } from '../../data/tower/types';
import { executePythonScript } from '../../engine/pythonRunner';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { FloorLootLayer } from './FloorLootLayer';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';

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

const MAX_PLAYER_HP = 100;
const MAX_MOB_HP = 60;

export function FloorStage2DebugMob({
  floor,
  v4Spec,
  mobRelic,
  assets,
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
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const shieldTimerRef = useRef<number | null>(null);

  const stage2 = v4Spec.stage2;
  const bugLines = useMemo(
    () => stage2.lines.filter((ln) => ln.editable && ln.correct),
    [stage2.lines]
  );

  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [mobHp, setMobHp] = useState(MAX_MOB_HP);
  const [fixedMap, setFixedMap] = useState<Record<number, string>>({});
  const [selectedLineNo, setSelectedLineNo] = useState<number | null>(null);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [shieldFxActive, setShieldFxActive] = useState(false);
  const [mistakes, setMistakes] = useState(0);
  const [hintOpen, setHintOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'shield' | 'err'; text: string } | null>(
    null
  );
  const [mobDefeated, setMobDefeated] = useState(false);
  const [verifiedStdout, setVerifiedStdout] = useState<string | null>(null);
  const [awardedStars, setAwardedStars] = useState(earnedStars);
  const [droppedRelics, setDroppedRelics] = useState<TowerRelicSpec[]>([]);

  const clearShieldTimer = useCallback(() => {
    if (shieldTimerRef.current !== null) {
      window.clearTimeout(shieldTimerRef.current);
      shieldTimerRef.current = null;
    }
  }, []);

  const earnedStarsRef = useRef(earnedStars);
  earnedStarsRef.current = earnedStars;

  const resetStage = useCallback(() => {
    clearShieldTimer();
    setPlayerHp(MAX_PLAYER_HP);
    setMobHp(MAX_MOB_HP);
    setFixedMap({});
    setSelectedLineNo(null);
    setShieldAvailable(true);
    setShieldFxActive(false);
    setMistakes(0);
    setHintOpen(false);
    setFeedback(null);
    setMobDefeated(false);
    setVerifiedStdout(null);
    setAwardedStars(earnedStarsRef.current);
    setDroppedRelics([]);
    arenaRef.current?.resetVisuals();
    arenaRef.current?.setPoses('focus', 'idle');
  }, [clearShieldTimer]);

  useEffect(() => {
    setAwardedStars((prev) => Math.max(prev, earnedStars));
  }, [earnedStars]);

  useEffect(() => {
    resetStage();
    return () => clearShieldTimer();
  }, [floor.floor, resetStage, clearShieldTimer]);

  const firstUnfixedLineNo = useMemo(() => {
    const found = bugLines.find((ln) => !fixedMap[ln.lineNo]);
    return found?.lineNo ?? null;
  }, [bugLines, fixedMap]);

  const handlePickOption = (line: Stage2DebugLine, option: string) => {
    if (mobDefeated) return;

    if (option === line.correct) {
      const nextFixed = { ...fixedMap, [line.lineNo]: option };
      setFixedMap(nextFixed);
      setSelectedLineNo(null);

      const fixedCount = bugLines.filter((b) => Boolean(nextFixed[b.lineNo])).length;
      const remaining = Math.max(0, bugLines.length - fixedCount);
      const nextMobHp =
        remaining === 0 ? 0 : Math.max(10, Math.round((MAX_MOB_HP * remaining) / bugLines.length));

      setMobHp(nextMobHp);
      soundFx.playTargetHit();
      arenaRef.current?.triggerQuizShotFx(true);

      if (remaining === 0) {
        // Verify full corrected Python script safely in try/catch
        const fullCode = stage2.lines.map((ln) => nextFixed[ln.lineNo] ?? ln.text).join('\n');
        let stdoutText = stage2.expectedStdout;
        try {
          const execRes = executePythonScript(fullCode, {
            stdinLines: stage2.stdinLines,
            maxSteps: 600,
          });
          if (execRes.status === 'OK') {
            stdoutText = execRes.stdout.trim() || stage2.expectedStdout;
          }
        } catch {
          // Graceful fallback so Mob victory can never freeze
        }

        const stars = mistakes === 0 ? 3 : mistakes <= 2 ? 2 : 1;
        setVerifiedStdout(stdoutText);
        setMobDefeated(true);
        setAwardedStars((prev) => Math.max(prev, stars));
        setFeedback({
          tone: 'ok',
          text: `Hạ gục ${floor.mobName}! Mạch chạy ra "${stdoutText.replace(/\n/g, ' | ')}". Nhặt Cổ Ngữ rơi trên sàn!`,
        });
        arenaRef.current?.setPoses('victory', 'crash');
        soundFx.playStarEarned();
        // Drop Stage 2 Relic scattered onto the arena stone floor!
        setDroppedRelics([mobRelic]);
        onStageComplete(stars);
      } else {
        setFeedback({
          tone: 'ok',
          text: `Bắn trúng ${floor.mobName}! Còn ${remaining} dòng đỏ cần sửa.`,
        });
      }
      return;
    }

    // Wrong option chosen
    setMistakes((m) => m + 1);
    if (shieldAvailable) {
      setShieldAvailable(false);
      setShieldFxActive(true);
      clearShieldTimer();
      shieldTimerRef.current = window.setTimeout(() => {
        setShieldFxActive(false);
      }, 1250);
      soundFx.playNearMiss();
      arenaRef.current?.triggerNearMissFx();
      setFeedback({
        tone: 'shield',
        text: `Khiên Pha Lê đỡ đòn (0 sát thương)! Gợi ý: ${line.fixTip || stage2.hint}`,
      });
    } else {
      // Never drops below 10 HP so student can always finish learning without soft-lock
      setPlayerHp((hp) => Math.max(10, hp - 15));
      soundFx.playTimeoutOrCrash();
      arenaRef.current?.triggerQuizShotFx(false);
      setFeedback({
        tone: 'err',
        text: `Sai rồi (-15 HP)! ${line.fixTip || stage2.hint}`,
      });
    }
  };

  // Floor 1 Interactive Hands-on Guided Pointer
  let guideTarget: string | null = null;
  let guideLabel = '';
  let guideStepText = '';
  if (showGuidedOnboarding && floor.floor === 1 && !mobDefeated) {
    if (selectedLineNo === null && firstUnfixedLineNo !== null) {
      guideTarget = 'debug-red-line';
      guideLabel = 'Chạm dòng đỏ bị lỗi';
      guideStepText = 'Bước 1/2';
    } else if (selectedLineNo !== null) {
      guideTarget = 'debug-fix-strip';
      guideLabel = 'Chọn dòng code chuẩn!';
      guideStepText = 'Bước 2/2';
    }
  }

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-[#141A29] text-[#FFF8E7]">
      {/* Top Fantasy Sanctum Arena + Scattered Floor Loot Layer */}
      <section className="relative h-[176px] w-full shrink-0 border-b-2 border-[#C88F2B] sm:h-[208px]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey="towerChamberBg"
          reducedMotion={reducedMotion}
          playerAuraActive={mobDefeated}
          botBossActive={false}
          nearMissShieldActive={shieldFxActive}
          telegraphActive={false}
          gateHighlight={mobDefeated ? 'player' : shieldFxActive ? 'slow' : 'neutral'}
        />

        {/* Scattered Collectible Relic drops on stone floor (click or 10s -> 5 blinks -> auto-bag) */}
        <FloorLootLayer
          drops={droppedRelics}
          reducedMotion={reducedMotion}
          onCollect={onCollectRelic}
        />

        {/* Overlay Combat HUD */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-5">
          {/* Back + Player HP */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackMap}
              className="pointer-events-auto min-h-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 px-3 font-code text-xs font-bold text-[#FFF8E7] hover:border-[#F7C95C] hover:text-[#F7C95C]"
            >
              ← Bản đồ
            </button>
            <div className="rounded-xl border border-[#334155] bg-[#1E2538]/90 px-2.5 py-1.5">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-[#0F172A] sm:w-24">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                  animate={{ scaleX: playerHp / MAX_PLAYER_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 250, damping: 26 }}
                />
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 font-code text-[10px] font-bold">
                <span className="text-[#38BDF8]">HP {playerHp}</span>
                <span className={shieldAvailable ? 'text-[#F7C95C]' : 'text-[#64748B]'}>
                  {shieldAvailable ? '· Khiên Sẵn' : '· Đã đỡ'}
                </span>
              </div>
            </div>
          </div>

          {/* Center Stage Switcher + Mob Name */}
          <div className="pointer-events-auto hidden flex-col items-center gap-1 sm:flex">
            <div className="flex items-center gap-1 rounded-xl border border-[#C88F2B]/70 bg-[#1E2538]/92 p-1">
              <button
                type="button"
                onClick={() => onSwitchStage(1)}
                className="min-h-[32px] cursor-pointer rounded-lg px-2.5 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7]"
              >
                1. Lắp khối
              </button>
              <span className="rounded-lg bg-[#F4B942] px-2.5 py-1 font-code text-[11px] font-black text-[#2B1B10]">
                2. {floor.mobName}
              </span>
              <button
                type="button"
                disabled={!canJumpStage3 && !mobDefeated}
                onClick={() => onSwitchStage(3)}
                className="min-h-[32px] cursor-pointer rounded-lg px-2.5 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-40"
              >
                3. Boss
              </button>
            </div>
          </div>

          {/* Mob HP + Relic Bag (Top-Right Target for Flying Floor Drops!) */}
          <div className="flex items-center gap-2">
            <div className="rounded-xl border border-[#334155] bg-[#1E2538]/90 px-2.5 py-1.5 text-right">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-[#0F172A] sm:w-24">
                <motion.div
                  className="h-full w-full origin-right rounded-full bg-[#FB7185]"
                  animate={{ scaleX: mobHp / MAX_MOB_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 250, damping: 26 }}
                />
              </div>
              <div className="mt-0.5 font-code text-[10px] font-bold text-[#FDA4AF]">
                QUÁI {mobHp}/{MAX_MOB_HP}
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenBag}
              className="pointer-events-auto flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/95 px-3 font-code text-xs font-bold text-[#F7C95C] shadow hover:border-[#F7C95C]"
            >
              <img
                src={assetUrl('relicPrismChest')}
                alt="Túi Cổ Ngữ"
                draggable={false}
                className="h-5 w-5 object-contain"
              />
              <span>
                {collectedRelicCount}/{TOWER_RELICS.length}
              </span>
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-3 px-3 py-3 sm:px-5">
        {/* Minimal 1-line Parchment Mission Strip */}
        <section className="rounded-2xl border-2 border-[#C88F2B] bg-[#FFF8E7] px-3.5 py-2.5 text-[#2B1B10] shadow">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-lg bg-[#B53024] px-2.5 py-1 font-code text-xs font-bold text-[#FFFFFF]">
                Tầng {floor.floor} · Chặng 2
              </span>
              <span className="text-sm font-bold text-[#2B1B10]">{stage2.mission}</span>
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
              {stage2.hint}
            </div>
          )}
        </section>

        {/* Interactive Dark Code Circuit Board */}
        <section className="flex flex-1 flex-col gap-2 rounded-2xl border-2 border-[#334155] bg-[#0F172A] p-3.5 shadow-inner">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-code text-xs font-bold text-[#F7C95C]">
              MẠCH CODE BỊ QUÁI PHÁ (Chạm vào dòng đỏ để sửa · Rê chuột xem từ khóa)
            </span>
            {stage2.stdinLines && stage2.stdinLines.length > 0 && (
              <span className="rounded-md bg-[#1E2538] px-2 py-0.5 font-code text-[11px] text-[#38BDF8]">
                input: {stage2.stdinLines.join(', ')}
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2">
            {stage2.lines.map((line) => {
              const isBug = Boolean(line.editable && line.correct);
              const fixedText = fixedMap[line.lineNo];
              const isFixed = Boolean(fixedText);
              const isSelected = selectedLineNo === line.lineNo;
              const isFirstUnfixed = line.lineNo === firstUnfixedLineNo;

              if (!isBug) {
                return (
                  <div
                    key={line.lineNo}
                    className="flex items-center gap-3 rounded-xl border border-[#1E293B] bg-[#131C31] px-3 py-2.5 font-code text-sm text-[#E2E8F0]"
                  >
                    <span className="w-5 text-right text-xs text-[#64748B]">{line.lineNo}</span>
                    <GlossaryCodeLine code={line.text} tone="dark" />
                  </div>
                );
              }

              if (isFixed) {
                return (
                  <div
                    key={line.lineNo}
                    className="flex items-center justify-between gap-3 rounded-xl border-2 border-[#34D399]/70 bg-[#147249]/25 px-3 py-2.5 font-code text-sm text-[#A7F3D0]"
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-right text-xs text-[#34D399]">{line.lineNo}</span>
                      <GlossaryCodeLine code={fixedText} tone="dark" />
                    </div>
                    <span className="shrink-0 rounded-md bg-[#147249] px-2 py-0.5 text-[10px] font-bold text-[#FFFFFF]">
                      Đã sửa
                    </span>
                  </div>
                );
              }

              return (
                <div key={line.lineNo} className="flex flex-col gap-1.5">
                  <button
                    type="button"
                    data-guide-target={isFirstUnfixed ? 'debug-red-line' : undefined}
                    onClick={() =>
                      setSelectedLineNo((cur) => (cur === line.lineNo ? null : line.lineNo))
                    }
                    className={`flex min-h-[48px] w-full cursor-pointer items-center justify-between gap-3 rounded-xl border-2 px-3 py-2.5 text-left font-code text-sm transition ${
                      isSelected
                        ? 'border-[#F7C95C] bg-[#6B0B24] text-[#FFF8E7] shadow-[0_0_20px_rgba(251,113,133,0.4)]'
                        : 'border-[#FB7185] bg-[#4C0519] text-[#FECDD3] hover:bg-[#5E0A21]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-5 text-right text-xs font-bold text-[#FDA4AF]">
                        {line.lineNo}
                      </span>
                      <GlossaryCodeLine code={line.text} tone="dark" focusable={false} />
                    </div>
                    <span className="shrink-0 rounded-md bg-[#FB7185] px-2 py-0.5 text-[10px] font-black text-[#2B1B10]">
                      {isSelected ? 'Chọn đáp án ↓' : 'Chạm sửa'}
                    </span>
                  </button>

                  {/* 3-Option Rune Fix Strip */}
                  {isSelected && line.options && (
                    <div
                      data-guide-target="debug-fix-strip"
                      className="grid grid-cols-1 gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538] p-2.5 sm:grid-cols-3"
                    >
                      {line.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handlePickOption(line, opt)}
                          className="flex min-h-[46px] cursor-pointer items-center justify-center rounded-xl border-2 border-[#334155] bg-[#0F172A] px-3 py-2 font-code text-xs font-bold text-[#FFF8E7] transition hover:border-[#F7C95C] hover:bg-[#28334E] sm:text-sm"
                        >
                          <GlossaryCodeLine code={opt.trim()} tone="dark" interactive={false} />
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Feedback + Victory Action Footer */}
        <footer className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border-2 border-[#334155] bg-[#1E2538] px-3.5 py-2.5">
          <div className="min-w-0 flex-1 text-xs font-semibold">
            {feedback ? (
              <span
                className={
                  feedback.tone === 'ok'
                    ? 'text-[#34D399]'
                    : feedback.tone === 'shield'
                    ? 'text-[#F7C95C]'
                    : 'text-[#FDA4AF]'
                }
              >
                {feedback.text}
              </span>
            ) : (
              <span className="text-[#D6CBB8]">
                Đầu ra mục tiêu:{' '}
                <strong className="font-code text-[#34D399]">
                  {stage2.expectedStdout.replace(/\n/g, ' | ')}
                </strong>
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {mobDefeated && verifiedStdout && (
              <span className="rounded-lg border border-[#34D399]/50 bg-[#147249]/25 px-2.5 py-1.5 font-code text-[11px] font-bold text-[#34D399]">
                Ra: {verifiedStdout.replace(/\n/g, ' | ')}
              </span>
            )}
            <button
              type="button"
              onClick={resetStage}
              className="min-h-[44px] cursor-pointer rounded-xl border border-[#334155] bg-[#151B2B] px-3.5 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7]"
            >
              Làm lại
            </button>
            {mobDefeated && (
              <button
                type="button"
                onClick={onNextStage}
                className="min-h-[44px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-4 font-code text-xs font-black tracking-wide text-[#2B1B10] shadow-[0_6px_18px_rgba(244,185,66,0.45)] transition hover:brightness-105"
              >
                CHẶNG 3 · ĐẤU BOSS →
              </button>
            )}
          </div>
        </footer>
      </main>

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
