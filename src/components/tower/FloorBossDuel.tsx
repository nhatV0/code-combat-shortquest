import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { generateTowerRandomTest, type TowerRandomTestPacket } from '../../engine/towerTestGenerator';
import type { DuelEvaluationResult } from '../../engine/validator';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { CodeEditor } from '../CodeEditor';
import { BOSS_TUTORIAL_STEPS, OnboardingSpotlight } from './OnboardingSpotlight';

type BossFsm =
  | 'TUTORIAL_BOSS'
  | 'ROUND_INTRO'
  | 'CODING_ACTIVE'
  | 'CODE_VALIDATE'
  | 'NEAR_MISS_SHIELD'
  | 'RACE_PLAYBACK'
  | 'ROUND_PLAYER_WIN'
  | 'ROUND_VALID_SLOW'
  | 'ROUND_PLAYER_FAIL'
  | 'TIMEOUT_CRASH'
  | 'ROUND_TRANSITION'
  | 'BOSS_VICTORY'
  | 'BOSS_DEFEAT';

interface FloorBossDuelProps {
  floor: TowerFloorSpec;
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  muted: boolean;
  reducedMotion: boolean;
  showFirstTimeTutorial: boolean;
  onTutorialComplete: () => void;
  onToggleMute: () => void;
  onBossVictory: (bestSteps: number) => void;
  onBackMap: () => void;
}

const MAX_PLAYER_HP = 100;

export function FloorBossDuel({
  floor,
  assets,
  runner,
  muted,
  reducedMotion,
  showFirstTimeTutorial,
  onTutorialComplete,
  onToggleMute,
  onBossVictory,
  onBackMap,
}: FloorBossDuelProps) {
  const boss = floor.boss;
  const maxBossHp = boss.bossHp;
  const roundSec = boss.roundTimeSec;

  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const roundStartMsRef = useRef(0);
  const lastSubmitMsRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const runTokenRef = useRef(0);
  const timeoutFiredRef = useRef(false);

  const [fsm, setFsm] = useState<BossFsm>(showFirstTimeTutorial ? 'TUTORIAL_BOSS' : 'ROUND_INTRO');
  const [tutStep, setTutStep] = useState(0);
  const [tutOpen, setTutOpen] = useState(showFirstTimeTutorial);

  const [roundNum, setRoundNum] = useState(1);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [botHp, setBotHp] = useState(maxBossHp);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lossStreak, setLossStreak] = useState(0);
  const [bestSteps, setBestSteps] = useState<number | null>(null);

  const [code, setCode] = useState(boss.starterCode);
  const [timeLeft, setTimeLeft] = useState(roundSec);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [hintAvailable, setHintAvailable] = useState(false);
  const [activeTest, setActiveTest] = useState<TowerRandomTestPacket | null>(null);
  const [feedback, setFeedback] = useState<{ tone: 'win' | 'slow' | 'nearmiss' | 'fail'; text: string } | null>(null);
  const [gateHighlight, setGateHighlight] = useState<'neutral' | 'player' | 'bot' | 'slow'>('neutral');
  const [cooldownActive, setCooldownActive] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const scheduleTimer = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timersRef.current = timersRef.current.filter((t) => t !== id);
      fn();
    }, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  const clearAllTimers = useCallback(() => {
    timersRef.current.forEach((id) => window.clearTimeout(id));
    timersRef.current = [];
  }, []);

  const startRound = useCallback(
    (nextRound: number, unlockHint: boolean, keepExistingCode: boolean) => {
      clearAllTimers();
      runTokenRef.current += 1;
      timeoutFiredRef.current = false;
      const token = runTokenRef.current;

      setRoundNum(nextRound);
      if (!keepExistingCode) {
        setCode(boss.starterCode);
      }
      setTimeLeft(roundSec);
      setShieldAvailable(true);
      setHintRevealed(false);
      setHintAvailable(unlockHint);
      setActiveTest(null);
      setFeedback(null);
      setGateHighlight('neutral');
      setCooldownActive(false);
      setFsm('ROUND_INTRO');

      arenaRef.current?.resetVisuals();
      arenaRef.current?.setPoses('focus', 'idle');
      soundFx.playRoundStart();

      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        roundStartMsRef.current = performance.now();
        setFocusTrigger((n) => n + 1);
        setFsm('CODING_ACTIVE');
      }, reducedMotion ? 40 : 220);
    },
    [boss.starterCode, clearAllTimers, reducedMotion, roundSec, scheduleTimer]
  );

  const startFreshDuel = useCallback(() => {
    setPlayerHp(MAX_PLAYER_HP);
    setBotHp(maxBossHp);
    setCombo(0);
    setMaxCombo(0);
    setLossStreak(0);
    setBestSteps(null);
    startRound(1, false, false);
  }, [maxBossHp, startRound]);

  // Boot duel or pause cleanly for Floor 1 Boss Onboarding Spotlight
  useEffect(() => {
    if (showFirstTimeTutorial) {
      setTutOpen(true);
      setTutStep(0);
      setFsm('TUTORIAL_BOSS');
      arenaRef.current?.resetVisuals();
      arenaRef.current?.setPoses('focus', 'idle');
    } else {
      startFreshDuel();
    }
    return () => clearAllTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor.floor]);

  const applyRoundResolution = useCallback(
    (outcome: 'WIN' | 'VALID_SLOW' | 'FAIL', evalRes: DuelEvaluationResult | null, customReason?: string) => {
      let nextPlayerHp = playerHp;
      let nextBotHp = botHp;
      let nextCombo = combo;
      let nextMaxCombo = maxCombo;
      let nextLossStreak = lossStreak;
      let nextBestSteps = bestSteps;

      if (outcome === 'WIN' && evalRes) {
        nextCombo = combo + 1;
        nextMaxCombo = Math.max(maxCombo, nextCombo);
        nextLossStreak = 0;
        nextBestSteps =
          nextBestSteps === null ? evalRes.playerSteps : Math.min(nextBestSteps, evalRes.playerSteps);

        // Locked plan-game damage: 35 base + 10 Combo>=2 + 5 Luck Upset
        const dmg = 35 + (nextCombo >= 2 ? 10 : 0) + (evalRes.isLuckUpset ? 5 : 0);
        nextBotHp = Math.max(0, botHp - dmg);

        const didHeal = nextCombo === 2;
        if (didHeal) {
          nextPlayerHp = Math.min(MAX_PLAYER_HP, playerHp + 10);
          soundFx.playComboUp();
        }
        soundFx.playTargetHit();
        setGateHighlight('player');
        arenaRef.current?.triggerTargetHitFx({
          isLuckUpset: evalRes.isLuckUpset,
          comboUp: nextCombo >= 2,
          isBoss: true,
        });
        setFeedback({
          tone: 'win',
          text: `${evalRes.reasonShort} · -${dmg} HP${didHeal ? ' · +10 HP' : ''}`,
        });
        setFsm('ROUND_PLAYER_WIN');
      } else if (outcome === 'VALID_SLOW' && evalRes) {
        nextPlayerHp = Math.max(0, playerHp - 15);
        nextCombo = 0;
        nextLossStreak = lossStreak + 1;
        soundFx.playValidSlow();
        setGateHighlight('slow');
        arenaRef.current?.triggerValidSlowFx();
        setFeedback({
          tone: 'slow',
          text: `${evalRes.reasonShort} · -15 HP (đã mở gợi ý)`,
        });
        setFsm('ROUND_VALID_SLOW');
      } else {
        nextPlayerHp = Math.max(0, playerHp - 30);
        nextCombo = 0;
        nextLossStreak = lossStreak + 1;
        soundFx.playTimeoutOrCrash();
        setGateHighlight('bot');
        arenaRef.current?.triggerCrashFx();
        setFeedback({
          tone: 'fail',
          text: `${customReason || evalRes?.reasonShort || 'Hết giờ'} · -30 HP`,
        });
        setFsm(customReason ? 'TIMEOUT_CRASH' : 'ROUND_PLAYER_FAIL');
      }

      setPlayerHp(nextPlayerHp);
      setBotHp(nextBotHp);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setLossStreak(nextLossStreak);
      setBestSteps(nextBestSteps);

      const token = runTokenRef.current;
      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        if (nextBotHp <= 0) {
          arenaRef.current?.setPoses('victory', 'crash');
          soundFx.playVictory();
          setFsm('BOSS_VICTORY');
          return;
        }
        if (nextPlayerHp <= 0) {
          arenaRef.current?.setPoses('crash', 'victory');
          soundFx.playDefeat();
          setFsm('BOSS_DEFEAT');
          return;
        }
        setFsm('ROUND_TRANSITION');
      }, reducedMotion ? 180 : 620);
    },
    [bestSteps, botHp, combo, lossStreak, maxCombo, playerHp, reducedMotion, scheduleTimer]
  );

  // Pure 1-second timer (paused automatically while tutOpen or fsm !== 'CODING_ACTIVE'!)
  useEffect(() => {
    if (fsm !== 'CODING_ACTIVE' || tutOpen) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [fsm, tutOpen]);

  // Timer side effects (free hint at half-time, Boss telegraph <= 15s, timeout)
  useEffect(() => {
    if (fsm !== 'CODING_ACTIVE' || tutOpen) return;
    if (timeLeft === Math.floor(roundSec / 2)) {
      setHintAvailable(true);
    }
    if (timeLeft === 15) {
      arenaRef.current?.setPoses('focus', 'telegraph');
      soundFx.playTelegraph();
    } else if (timeLeft > 0 && timeLeft < 15 && timeLeft % 5 === 0) {
      soundFx.playTelegraph();
    }
    if (timeLeft === 0 && !timeoutFiredRef.current) {
      timeoutFiredRef.current = true;
      applyRoundResolution('FAIL', null, 'Hết giờ');
    }
  }, [applyRoundResolution, fsm, roundSec, timeLeft, tutOpen]);

  const handleRunDuel = useCallback(async () => {
    if (fsm !== 'CODING_ACTIVE' || cooldownActive || tutOpen) return;
    const now = performance.now();
    if (now - lastSubmitMsRef.current < 1000) return;
    lastSubmitMsRef.current = now;

    if (!code.trim()) {
      setFeedback({ tone: 'nearmiss', text: 'Chưa có nội dung mã nguồn' });
      return;
    }

    const token = runTokenRef.current;
    setFsm('CODE_VALIDATE');
    setFeedback(null);

    const randomTest = generateTowerRandomTest(
      boss.generator,
      floor.floor,
      Date.now() ^ (floor.floor * 7919 + roundNum * 1013)
    );
    setActiveTest(randomTest);

    const botSimulatedSubmitMs = (lossStreak >= 2 ? 36000 : 24000) - floor.stageGroup * 2000;
    const playerElapsedMs = Math.max(500, now - roundStartMsRef.current);

    try {
      if (!runner) return;
      const result = await runner.evaluateTowerBoss({
        boss,
        playerCode: code,
        randomTest,
        shieldAvailable,
        playerElapsedMs,
        botSimulatedSubmitMs,
      });

      if (token !== runTokenRef.current) return;

      if (result.tier === 'TIER3_NEAR_MISS') {
        setShieldAvailable(false);
        setFsm('NEAR_MISS_SHIELD');
        setFeedback({ tone: 'nearmiss', text: `Khiên: ${result.reasonShort}` });
        soundFx.playNearMiss();
        arenaRef.current?.triggerNearMissFx();

        setCooldownActive(true);
        scheduleTimer(() => {
          if (token !== runTokenRef.current) return;
          setCooldownActive(false);
          setFsm('CODING_ACTIVE');
        }, 1000);
        return;
      }

      if (!result.shouldRacePlayback) {
        applyRoundResolution('FAIL', result);
        return;
      }

      setFsm('RACE_PLAYBACK');
      soundFx.playRaceStart();

      arenaRef.current?.startRace({
        playerSteps: result.playerSteps,
        botSteps: result.botSteps,
        playerTrace: result.playerTrace,
        botTrace: result.botTrace,
        winner: result.tier === 'TIER1_WIN' ? 'player' : result.tier === 'TIER2_VALID_SLOW' ? 'bot' : 'crash',
        isLuckUpset: result.isLuckUpset,
        comboActive: combo + 1 >= 2,
        isBossStage: true,
        onOvertake: () => {
          if (token === runTokenRef.current) soundFx.playOvertake();
        },
        onComplete: () => {
          if (token !== runTokenRef.current) return;
          if (result.tier === 'TIER1_WIN') applyRoundResolution('WIN', result);
          else if (result.tier === 'TIER2_VALID_SLOW') applyRoundResolution('VALID_SLOW', result);
          else applyRoundResolution('FAIL', result);
        },
      });
    } catch {
      if (token !== runTokenRef.current) return;
      setFeedback({ tone: 'fail', text: 'Lỗi hệ thống chạy mã' });
      setFsm('CODING_ACTIVE');
    }
  }, [
    applyRoundResolution,
    boss,
    code,
    combo,
    cooldownActive,
    floor.floor,
    floor.stageGroup,
    fsm,
    lossStreak,
    roundNum,
    runner,
    scheduleTimer,
    shieldAvailable,
    tutOpen,
  ]);

  const handleNextRound = useCallback(() => {
    if (fsm !== 'ROUND_TRANSITION') return;
    // Keep student's working code so they can optimize/attack the next Random Test quickly (<3s loop)!
    startRound(roundNum + 1, lossStreak >= 1, true);
  }, [fsm, lossStreak, roundNum, startRound]);

  useEffect(() => {
    if (fsm !== 'ROUND_TRANSITION') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fsm, handleNextRound]);

  const handleTutorialFinish = () => {
    setTutOpen(false);
    onTutorialComplete();
    if (fsm === 'TUTORIAL_BOSS') {
      startFreshDuel();
    }
  };

  const handleTutorialNext = () => {
    if (tutStep < BOSS_TUTORIAL_STEPS.length - 1) {
      setTutStep((s) => s + 1);
    } else {
      handleTutorialFinish();
    }
  };

  const isInputEditable = (fsm === 'CODING_ACTIVE' || fsm === 'NEAR_MISS_SHIELD') && !tutOpen;
  const showTelegraph = fsm === 'CODING_ACTIVE' && !tutOpen && timeLeft <= 15;
  const timePct = Math.max(0, Math.min(100, (timeLeft / roundSec) * 100));

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      {/* BAND 1: TOP ARENA STRIP (~28% height, Boss Crown active!) */}
      <section className="relative h-[28%] min-h-[172px] max-h-[245px] w-full shrink-0 border-b border-[#263248]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          reducedMotion={reducedMotion}
          playerAuraActive={combo >= 2}
          botBossActive={true}
          nearMissShieldActive={fsm === 'NEAR_MISS_SHIELD'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        {/* HUD Row */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1 px-2 pt-2.5 sm:px-4 sm:pt-3">
          {/* Player HP + Back */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackMap}
              className="pointer-events-auto min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#0B0F17]/90 px-3 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              ← Map
            </button>
            <img src={assetUrl('iconHp')} alt="HP" className="hidden h-6 w-5.5 object-contain sm:block" />
            <div className="flex flex-col gap-1">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-24 md:w-28">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                  animate={{ scaleX: playerHp / MAX_PLAYER_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="flex items-center gap-1.5 font-code text-[11px] text-[#94A3B8]">
                <span className="text-[#F1F5F9]">{playerHp}</span>
                {combo >= 2 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/15 px-1.5 py-0.5 text-[10px] font-semibold text-[#34D399]">
                    <img src={assetUrl('iconCombo')} alt="Combo" className="h-3.5 w-3 object-contain" />
                    x{combo}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Floor Boss Label + Timer + Random Test Dice */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1 font-code text-xs font-bold text-[#F43F5E]">
                <img src={assetUrl('iconBoss')} alt="" className="h-4 w-3.5 object-contain" />
                T{floor.floor} · {boss.bossName}
              </span>
              <span
                className={`font-code text-xs font-semibold tabular-nums ${
                  showTelegraph ? 'text-[#FB7185]' : 'text-[#94A3B8]'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="h-1 w-24 overflow-hidden rounded-full bg-[#1C2536] sm:w-36 md:w-44">
              <div
                className={`h-full w-full origin-left transition-transform duration-300 ${
                  showTelegraph ? 'bg-[#FB7185]' : 'bg-[#22D3EE]'
                }`}
                style={{ transform: `scaleX(${timePct / 100})` }}
              />
            </div>

            <AnimatePresence>
              {activeTest && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: -4 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#263248] bg-[#0B0F17]/90 px-2.5 py-0.5 font-code text-[11px] text-[#F1F5F9]"
                >
                  <img src={assetUrl('iconDice')} alt="Test ngẫu nhiên" className="h-4 w-3.5 object-contain" />
                  <span>{activeTest.badgeLabel}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Boss HP + Controls */}
          <div className="flex items-center gap-1 sm:gap-2">
            <div className="flex flex-col items-end gap-1">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-24 md:w-28">
                <motion.div
                  className="h-full w-full origin-right rounded-full bg-[#F43F5E]"
                  animate={{ scaleX: botHp / maxBossHp }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="flex items-center gap-1.5 font-code text-[11px] text-[#94A3B8]">
                <span className="font-semibold text-[#F43F5E]">BOSS</span>
                <span className="text-[#F1F5F9]">{botHp}</span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  setTutStep(0);
                  setTutOpen(true);
                }}
                title="Xem hướng dẫn đấu Boss"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-transparent font-code text-xs font-bold text-[#94A3B8] hover:border-[#263248] hover:bg-[#131A26] hover:text-[#22D3EE]"
              >
                ?
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-transparent font-code text-xs font-bold text-[#94A3B8] hover:border-[#263248] hover:bg-[#131A26] hover:text-[#F1F5F9]"
              >
                {muted ? 'OFF' : 'SFX'}
              </button>
              <button
                type="button"
                onClick={startFreshDuel}
                title="Đấu lại Boss từ đầu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-transparent font-code text-sm font-bold text-[#94A3B8] hover:border-[#263248] hover:bg-[#131A26] hover:text-[#F1F5F9]"
              >
                ↺
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: COMPACT BOSS SPEC STRIP */}
      <section className="mx-auto flex w-full max-w-5xl shrink-0 flex-col gap-1.5 px-4 py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-code text-xs font-semibold text-[#22D3EE] sm:text-sm">
            {boss.fnSignature}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {boss.examples.map((ex, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-[#263248] bg-[#131A26] px-2.5 py-1 font-code text-[11px] text-[#F1F5F9]"
              >
                <span className="text-[#94A3B8]">{ex.inputLabel}</span>
                <span className="mx-1 text-[#22D3EE]">→</span>
                <span className="font-semibold text-[#F1F5F9]">{ex.outputLabel}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs text-[#94A3B8]">{boss.promptShort}</p>
      </section>

      {/* BAND 3: CODE EDITOR + SINGLE PRIMARY ACTION */}
      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-4 pb-4">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-[10px] border border-[#263248] bg-[#131A26]">
          <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
            <div
              title={shieldAvailable ? 'Khiên Gần Đúng: Sẵn sàng' : 'Khiên Gần Đúng: Đã dùng'}
              className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                shieldAvailable
                  ? 'border-[#FBBF24]/30 bg-[#1C2536]/80 opacity-100'
                  : 'border-transparent bg-transparent opacity-25'
              }`}
            >
              <img src={assetUrl('iconShield')} alt="Khiên" className="h-6 w-5.5 object-contain" />
            </div>

            <button
              type="button"
              onClick={() => setHintRevealed((v) => !v)}
              disabled={!hintAvailable && !hintRevealed}
              title={hintAvailable ? 'Xem 1 dòng gợi ý tối ưu' : `Mở sau ${Math.floor(roundSec / 2)}s`}
              className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                hintAvailable || hintRevealed
                  ? 'cursor-pointer border-[#FBBF24]/40 bg-[#1C2536] hover:border-[#FBBF24]'
                  : 'cursor-not-allowed border-transparent bg-transparent opacity-25'
              }`}
            >
              <img src={assetUrl('iconHint')} alt="Gợi ý" className="h-6 w-5.5 object-contain" />
            </button>
          </div>

          <AnimatePresence>
            {hintRevealed && (
              <motion.div
                initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                className="border-b border-[#FBBF24]/30 bg-[#FBBF24]/8 px-3.5 py-2 pr-28 font-code text-xs text-[#FDE68A]"
              >
                {boss.hintLine}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="min-h-0 flex-1">
            <CodeEditor
              value={code}
              onChange={setCode}
              onSubmitShortcut={handleRunDuel}
              disabled={!isInputEditable}
              focusTrigger={focusTrigger}
            />
          </div>

          <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#263248] bg-[#0F1520] px-3 py-2">
            <div className="min-w-0 flex-1">
              {feedback ? (
                <div
                  className={`inline-flex max-w-full items-center gap-2 truncate rounded-md border px-2.5 py-1 font-code text-xs font-medium ${
                    feedback.tone === 'win'
                      ? 'border-[#34D399]/40 bg-[#34D399]/12 text-[#34D399]'
                      : feedback.tone === 'slow'
                      ? 'border-[#60A5FA]/40 bg-[#60A5FA]/12 text-[#60A5FA]'
                      : feedback.tone === 'nearmiss'
                      ? 'border-[#FBBF24]/40 bg-[#FBBF24]/12 text-[#FBBF24]'
                      : 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#FB7185]'
                  }`}
                >
                  <span className="truncate">{feedback.text}</span>
                </div>
              ) : (
                <span className="font-code text-[11px] text-[#8294AC]">
                  Hiệp {roundNum} · Bot: {boss.botStrategyTag} · Ctrl+Enter
                </span>
              )}
            </div>

            {fsm === 'ROUND_TRANSITION' ? (
              <button
                type="button"
                onClick={handleNextRound}
                className="h-11 min-w-[136px] cursor-pointer rounded-lg bg-[#34D399] px-5 font-code text-xs font-bold tracking-wide text-[#06281E] shadow-[0_0_16px_rgba(52,211,153,0.28)] transition hover:brightness-110 active:scale-[0.97]"
              >
                HIỆP TIẾP ↵
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunDuel}
                disabled={fsm !== 'CODING_ACTIVE' || cooldownActive || tutOpen}
                className="h-11 min-w-[120px] cursor-pointer rounded-lg bg-[#22D3EE] px-5 font-code text-sm font-bold tracking-wide text-[#08202B] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {fsm === 'CODE_VALIDATE' || fsm === 'RACE_PLAYBACK' ? '...' : 'ĐUA'}
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Boss Victory / Defeat Overlay */}
      <AnimatePresence>
        {(fsm === 'BOSS_VICTORY' || fsm === 'BOSS_DEFEAT') && (
          <motion.div
            key="boss-result"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-5 bg-[#0B0F17]/92 p-4 text-center backdrop-blur-xs"
          >
            <img
              src={assetUrl(fsm === 'BOSS_VICTORY' ? (floor.floor === 13 ? 'iconTrophy' : 'iconTower') : 'iconBoss')}
              alt=""
              className="h-16 w-14 object-contain"
            />
            <h2
              className={`font-code text-2xl font-bold tracking-wider sm:text-3xl ${
                fsm === 'BOSS_VICTORY' ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {fsm === 'BOSS_VICTORY'
                ? floor.floor === 13
                  ? 'TỐT NGHIỆP THÁP TÂN THỦ!'
                  : `CHỐT XONG TẦNG ${floor.floor} (BÀI ${floor.lessonNumber})!`
                : `${boss.bossName.toUpperCase()} VẪN ĐỨNG VỮNG!`}
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex min-w-[96px] flex-col items-center gap-1 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconHp')} alt="HP" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-base font-bold text-[#F1F5F9]">{playerHp}</span>
              </div>
              <div className="flex min-w-[96px] flex-col items-center gap-1 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconDice')} alt="Bước tốt nhất" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-base font-bold text-[#22D3EE]">
                  {bestSteps ?? '—'}
                </span>
              </div>
              <div className="flex min-w-[96px] flex-col items-center gap-1 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconCombo')} alt="Combo" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-base font-bold text-[#34D399]">x{maxCombo}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              {fsm === 'BOSS_VICTORY' ? (
                <button
                  type="button"
                  onClick={() => onBossVictory(bestSteps ?? 10)}
                  className="h-12 min-w-[200px] cursor-pointer rounded-lg bg-[#34D399] px-6 font-code text-sm font-bold text-[#06281E] shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:brightness-110"
                >
                  {floor.floor === 13 ? 'NHẬN HUY HIỆU TỐT NGHIỆP →' : `MỞ KHÓA TẦNG ${floor.floor + 1} →`}
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startFreshDuel}
                    className="h-12 min-w-[150px] cursor-pointer rounded-lg bg-[#22D3EE] px-6 font-code text-sm font-bold text-[#08202B]"
                  >
                    ĐẤU LẠI NGAY
                  </button>
                  <button
                    type="button"
                    onClick={onBackMap}
                    className="h-12 cursor-pointer rounded-lg border border-[#263248] bg-[#131A26] px-5 font-code text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9]"
                  >
                    Về Bản đồ
                  </button>
                </>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Floor 1 Mandatory-with-Skip Onboarding Nhịp B (Boss Battle) */}
      <OnboardingSpotlight
        open={tutOpen}
        stepIndex={tutStep}
        steps={BOSS_TUTORIAL_STEPS}
        badgeLabel="HƯỚNG DẪN MÀN 1 · ĐẤU BOSS"
        reducedMotion={reducedMotion}
        onNext={handleTutorialNext}
        onSkip={handleTutorialFinish}
      />
    </div>
  );
}
