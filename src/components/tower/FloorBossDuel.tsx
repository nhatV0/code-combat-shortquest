import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import type { FloorV4ActionSpec } from '../../data/tower/towerV4Data';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { generateTowerRandomTest, type TowerRandomTestPacket } from '../../engine/towerTestGenerator';
import { evaluateTowerBossDuel, type DuelEvaluationResult } from '../../engine/validator';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { CodeEditor } from '../CodeEditor';
import { FloorLootLayer } from './FloorLootLayer';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';

type BossFsm =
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
  v4Spec: FloorV4ActionSpec;
  bossRelic: TowerRelicSpec;
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  muted: boolean;
  reducedMotion: boolean;
  collectedRelicCount: number;
  showFirstTimeTutorial: boolean;
  onTutorialComplete: () => void;
  onCollectRelic: (relic: TowerRelicSpec) => void;
  onOpenBag: () => void;
  onSwitchStage: (stage: 1 | 2 | 3) => void;
  onToggleMute: () => void;
  onBossVictory: (bestSteps: number, stars: number) => void;
  onBackMap: () => void;
}

const MAX_PLAYER_HP = 100;

export function FloorBossDuel({
  floor,
  v4Spec,
  bossRelic,
  assets,
  runner,
  muted,
  reducedMotion,
  collectedRelicCount,
  showFirstTimeTutorial,
  onTutorialComplete,
  onCollectRelic,
  onOpenBag,
  onSwitchStage,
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

  const [fsm, setFsm] = useState<BossFsm>('ROUND_INTRO');
  const [tutOpen, setTutOpen] = useState(showFirstTimeTutorial);

  const [roundNum, setRoundNum] = useState(1);
  const [playerHp, setPlayerHp] = useState(MAX_PLAYER_HP);
  const [botHp, setBotHp] = useState(maxBossHp);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lossStreak, setLossStreak] = useState(0);
  const [bestSteps, setBestSteps] = useState<number | null>(null);
  const [victoryStars, setVictoryStars] = useState(3);
  const [droppedRelics, setDroppedRelics] = useState<TowerRelicSpec[]>([]);

  const [code, setCode] = useState(boss.starterCode);
  const [timeLeft, setTimeLeft] = useState(roundSec);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [hintAvailable, setHintAvailable] = useState(false);
  const [activeTest, setActiveTest] = useState<TowerRandomTestPacket | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'win' | 'slow' | 'nearmiss' | 'fail';
    text: string;
  } | null>(null);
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
    setVictoryStars(3);
    setDroppedRelics([]);
    startRound(1, false, false);
  }, [maxBossHp, startRound]);

  // Boot duel cleanly on floor switch
  useEffect(() => {
    setTutOpen(showFirstTimeTutorial);
    startFreshDuel();
    return () => clearAllTimers();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [floor.floor]);

  const applyRoundResolution = useCallback(
    (
      outcome: 'WIN' | 'VALID_SLOW' | 'FAIL',
      evalRes: DuelEvaluationResult | null,
      customReason?: string
    ) => {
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
          const stars = nextPlayerHp >= 85 ? 3 : nextPlayerHp >= 50 ? 2 : 1;
          setVictoryStars(stars);
          arenaRef.current?.setPoses('victory', 'crash');
          soundFx.playVictory();
          soundFx.playStarEarned();
          setDroppedRelics([bossRelic]);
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
    [bestSteps, bossRelic, botHp, combo, lossStreak, maxCombo, playerHp, reducedMotion, scheduleTimer]
  );

  // Pure 1-second timer (paused while Guided Pointer tutOpen is showing!)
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

  const handleTutorialDismiss = useCallback(() => {
    setTutOpen(false);
    onTutorialComplete();
  }, [onTutorialComplete]);

  const handleInsertQuickKey = (snippet: string) => {
    if (fsm !== 'CODING_ACTIVE' && fsm !== 'NEAR_MISS_SHIELD') return;
    soundFx.playBlockSnap();
    setCode((prev) => {
      const needsNewline =
        snippet.startsWith('def ') ||
        snippet.startsWith('for ') ||
        snippet.startsWith('while ') ||
        snippet.startsWith('if ') ||
        snippet.startsWith('elif ') ||
        snippet.startsWith('else:');
      if (!prev.trim()) return snippet;
      if (needsNewline && !prev.endsWith('\n')) return `${prev}\n${snippet}`;
      return `${prev}${snippet}`;
    });
    setFocusTrigger((n) => n + 1);
  };

  const handleRunDuel = useCallback(async () => {
    if (fsm !== 'CODING_ACTIVE' || cooldownActive) return;
    if (tutOpen) {
      handleTutorialDismiss();
    }

    const now = performance.now();
    if (now - lastSubmitMsRef.current < 900) return;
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

    const req = {
      boss,
      playerCode: code,
      randomTest,
      shieldAvailable,
      playerElapsedMs,
      botSimulatedSubmitMs,
    };

    try {
      const result = runner
        ? await runner.evaluateTowerBoss(req)
        : evaluateTowerBossDuel(req);

      if (token !== runTokenRef.current) return;

      if (result.tier === 'TIER3_NEAR_MISS') {
        setShieldAvailable(false);
        setFsm('NEAR_MISS_SHIELD');
        setFeedback({ tone: 'nearmiss', text: `Khiên Pha Lê: ${result.reasonShort}` });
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
        winner:
          result.tier === 'TIER1_WIN'
            ? 'player'
            : result.tier === 'TIER2_VALID_SLOW'
            ? 'bot'
            : 'crash',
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
      setFeedback({ tone: 'fail', text: 'Lỗi hệ thống chạy mã — thử bấm ĐUA lại!' });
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
    handleTutorialDismiss,
    lossStreak,
    roundNum,
    runner,
    scheduleTimer,
    shieldAvailable,
    tutOpen,
  ]);

  const handleNextRound = useCallback(() => {
    if (fsm !== 'ROUND_TRANSITION') return;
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

  const isInputEditable = fsm === 'CODING_ACTIVE' || fsm === 'NEAR_MISS_SHIELD';
  const showTelegraph = fsm === 'CODING_ACTIVE' && !tutOpen && timeLeft <= 15;
  const timePct = Math.max(0, Math.min(100, (timeLeft / roundSec) * 100));

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden overflow-x-clip bg-[#141A29] text-[#FFF8E7]">
      {/* BAND 1: FANTASY SANCTUM ARENA STRIP + SCATTERED FLOOR LOOT LAYER */}
      <section className="relative h-[28%] min-h-[176px] max-h-[245px] w-full shrink-0 border-b-2 border-[#C88F2B]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey="towerChamberBg"
          reducedMotion={reducedMotion}
          playerAuraActive={combo >= 2 || fsm === 'BOSS_VICTORY'}
          botBossActive={true}
          nearMissShieldActive={fsm === 'NEAR_MISS_SHIELD'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        {/* Scattered Boss Relic drops on the arena stone floor (always clickable even on Victory!) */}
        <FloorLootLayer
          drops={droppedRelics}
          reducedMotion={reducedMotion}
          onCollect={onCollectRelic}
        />

        {/* HUD Row */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-1 px-2 pt-2.5 sm:px-4 sm:pt-3">
          {/* Player HP + Back */}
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
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 font-code text-[10px] font-bold">
                <span className="text-[#38BDF8]">HP {playerHp}</span>
                {combo >= 2 && (
                  <span className="inline-flex items-center gap-0.5 rounded-full bg-[#147249]/80 px-1.5 py-0.5 text-[10px] text-[#34D399]">
                    x{combo}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Center Floor Boss Label + Timer + Stage Switcher */}
          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 rounded-xl border border-[#C88F2B]/70 bg-[#1E2538]/92 px-2.5 py-1">
              <button
                type="button"
                onClick={() => onSwitchStage(1)}
                className="pointer-events-auto hidden min-h-[44px] cursor-pointer items-center px-2 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] md:inline-flex"
              >
                1.Khối
              </button>
              <button
                type="button"
                onClick={() => onSwitchStage(2)}
                className="pointer-events-auto hidden min-h-[44px] cursor-pointer items-center px-2 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] md:inline-flex"
              >
                2.Quái
              </button>
              <span className="inline-flex items-center gap-1 font-code text-xs font-extrabold text-[#F7C95C]">
                <img src={assetUrl('iconBoss')} alt="" className="h-4 w-3.5 object-contain" />
                T{floor.floor} · {boss.bossName}
              </span>
              <span
                className={`font-code text-xs font-black tabular-nums ${
                  showTelegraph ? 'text-[#FB7185]' : 'text-[#FFF8E7]'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="h-1.5 w-28 overflow-hidden rounded-full bg-[#1E2538] sm:w-40">
              <div
                className={`h-full w-full origin-left transition-transform duration-300 ${
                  showTelegraph ? 'bg-[#FB7185]' : 'bg-[#F4B942]'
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C88F2B]/80 bg-[#1E2538]/94 px-2.5 py-0.5 font-code text-[11px] font-bold text-[#F7C95C]"
                >
                  <img src={assetUrl('iconDice')} alt="" className="h-4 w-3.5 object-contain" />
                  <span>{activeTest.badgeLabel}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Boss HP + Bag + Controls */}
          <div className="flex items-center gap-1.5">
            <div className="rounded-xl border border-[#334155] bg-[#1E2538]/90 px-2.5 py-1.5 text-right">
              <div className="h-2 w-16 overflow-hidden rounded-full bg-[#0F172A] sm:w-24">
                <motion.div
                  className="h-full w-full origin-right rounded-full bg-[#F43F5E]"
                  animate={{ scaleX: botHp / maxBossHp }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="mt-0.5 font-code text-[10px] font-bold text-[#FDA4AF]">
                BOSS {botHp}
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={onOpenBag}
                title="Mở Túi Đồ Cổ Ngữ"
                className="flex min-h-[44px] cursor-pointer items-center gap-1 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/95 px-2.5 font-code text-xs font-bold text-[#F7C95C] hover:border-[#F7C95C]"
              >
                <img
                  src={assetUrl('relicPrismChest')}
                  alt="Túi Cổ Ngữ"
                  draggable={false}
                  className="h-5 w-5 object-contain"
                />
                <span className="hidden sm:inline">
                  {collectedRelicCount}/{TOWER_RELICS.length}
                </span>
              </button>
              <button
                type="button"
                onClick={onToggleMute}
                className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#334155] bg-[#1E2538]/92 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7] sm:flex"
              >
                {muted ? 'OFF' : 'SFX'}
              </button>
              <button
                type="button"
                onClick={startFreshDuel}
                title="Đấu lại Boss từ đầu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-[#334155] bg-[#1E2538]/92 font-code text-sm font-bold text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7]"
              >
                ↺
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* LOWER WORKSPACE: Either Boss Victory/Defeat Panel OR Compact Prompt + Code Editor */}
      {fsm === 'BOSS_VICTORY' || fsm === 'BOSS_DEFEAT' ? (
        <main className="mx-auto flex min-h-0 w-full max-w-4xl flex-1 flex-col items-center justify-center p-4">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex w-full max-w-xl flex-col items-center gap-4 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-5 text-center text-[#2B1B10] shadow-[0_18px_46px_rgba(0,0,0,0.55)]"
          >
            <div className="flex items-center gap-2">
              {fsm === 'BOSS_VICTORY' ? (
                [1, 2, 3].map((n) => (
                  <img
                    key={n}
                    src={assetUrl(n <= victoryStars ? 'iconStarFilled' : 'iconStarEmpty')}
                    alt=""
                    draggable={false}
                    className="h-10 w-10 object-contain"
                  />
                ))
              ) : (
                <img src={assetUrl('iconBoss')} alt="" className="h-12 w-12 object-contain" />
              )}
            </div>

            <h2
              className={`font-fantasy text-xl font-bold tracking-wide sm:text-2xl ${
                fsm === 'BOSS_VICTORY' ? 'text-[#147249]' : 'text-[#B53024]'
              }`}
            >
              {fsm === 'BOSS_VICTORY'
                ? floor.floor === 13
                  ? 'TỐT NGHIỆP THÁP TÂN THỦ!'
                  : `CHỐT XONG TẦNG ${floor.floor} (BÀI ${floor.lessonNumber})!`
                : `${boss.bossName.toUpperCase()} VẪN ĐỨNG VỮNG!`}
            </h2>

            {fsm === 'BOSS_VICTORY' && (
              <p className="text-xs font-semibold text-[#5A3E2B]">
                Bảo Thạch <strong>{bossRelic.name}</strong> vừa rơi trên sàn đấu phía trên — bấm nhặt ngay hoặc chờ tự thu vào Túi Cổ Ngữ!
              </p>
            )}

            <div className="grid w-full max-w-sm grid-cols-3 gap-2">
              <div className="rounded-xl border border-[#C88F2B]/50 bg-[#FFFFFF] px-3 py-2">
                <div className="font-code text-[10px] font-bold text-[#5A3E2B]">HP CÒN</div>
                <div className="font-code text-base font-black text-[#135D96]">{playerHp}</div>
              </div>
              <div className="rounded-xl border border-[#C88F2B]/50 bg-[#FFFFFF] px-3 py-2">
                <div className="font-code text-[10px] font-bold text-[#5A3E2B]">BƯỚC TỐT</div>
                <div className="font-code text-base font-black text-[#147249]">
                  {bestSteps ?? '—'}
                </div>
              </div>
              <div className="rounded-xl border border-[#C88F2B]/50 bg-[#FFFFFF] px-3 py-2">
                <div className="font-code text-[10px] font-bold text-[#5A3E2B]">COMBO</div>
                <div className="font-code text-base font-black text-[#B53024]">x{maxCombo}</div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
              {fsm === 'BOSS_VICTORY' ? (
                <>
                  <button
                    type="button"
                    onClick={() => onBossVictory(bestSteps ?? 10, victoryStars)}
                    className="min-h-[48px] min-w-[210px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-code text-sm font-black text-[#2B1B10] shadow transition hover:brightness-105"
                  >
                    {floor.floor === 13
                      ? 'NHẬN HUY HIỆU TỐT NGHIỆP →'
                      : `MỞ KHÓA TẦNG ${floor.floor + 1} →`}
                  </button>
                  <button
                    type="button"
                    onClick={startFreshDuel}
                    className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-4 font-code text-xs font-bold text-[#2B1B10] hover:bg-[#FEF3C7]"
                  >
                    Đấu lại
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={startFreshDuel}
                    className="min-h-[48px] min-w-[160px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-code text-sm font-black text-[#2B1B10]"
                  >
                    ĐẤU LẠI NGAY
                  </button>
                  <button
                    type="button"
                    onClick={onBackMap}
                    className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-4 font-code text-xs font-bold text-[#2B1B10]"
                  >
                    Về Bản đồ
                  </button>
                </>
              )}
            </div>
          </motion.div>
        </main>
      ) : (
        <>
          {/* BAND 2: MINIMAL 1-LINE PARCHMENT BOSS SPEC STRIP */}
          <section className="mx-auto flex w-full max-w-5xl shrink-0 flex-col gap-1.5 px-3 py-2 sm:px-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#FFF8E7] px-3 py-2 text-[#2B1B10]">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#6D28D9] px-2 py-0.5 font-code text-[11px] font-bold text-[#FFFFFF]">
                    Chặng 3 · Boss
                  </span>
                  <GlossaryCodeLine
                    code={boss.fnSignature}
                    tone="light"
                    className="text-xs font-extrabold sm:text-sm"
                  />
                </div>
                <p className="mt-0.5 text-xs font-semibold text-[#5A3E2B]">{boss.promptShort}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {boss.examples.slice(0, 2).map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#C88F2B]/60 bg-[#FFFFFF] px-2 py-1 font-code text-[11px] text-[#2B1B10]"
                  >
                    <span className="text-[#5A3E2B]">{ex.inputLabel}</span>
                    <span className="mx-1 font-bold text-[#135D96]">→</span>
                    <span className="font-bold text-[#147249]">{ex.outputLabel}</span>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* BAND 3: CODE EDITOR + QUICK KEYS + PRIMARY ACTION */}
          <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-3 pb-3 sm:px-4">
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-2 border-[#334155] bg-[#0F172A]">
              {/* Top-Right Shield + Hint Icons */}
              <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                <div
                  title={shieldAvailable ? 'Khiên Pha Lê: Sẵn sàng (đỡ lỗi gần đúng)' : 'Khiên: Đã dùng'}
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                    shieldAvailable
                      ? 'border-[#F7C95C]/50 bg-[#1E2538]/90 opacity-100'
                      : 'border-transparent bg-transparent opacity-25'
                  }`}
                >
                  <img src={assetUrl('iconShield')} alt="Khiên" className="h-5 w-5 object-contain" />
                </div>

                <button
                  type="button"
                  onClick={() => setHintRevealed((v) => !v)}
                  disabled={!hintAvailable && !hintRevealed}
                  title={
                    hintAvailable ? 'Xem 1 dòng gợi ý tối ưu' : `Mở sau ${Math.floor(roundSec / 2)}s`
                  }
                  className={`flex h-11 w-11 items-center justify-center rounded-lg border transition ${
                    hintAvailable || hintRevealed
                      ? 'cursor-pointer border-[#F7C95C]/60 bg-[#1E2538] hover:border-[#F7C95C]'
                      : 'cursor-not-allowed border-transparent bg-transparent opacity-25'
                  }`}
                >
                  <img src={assetUrl('iconHint')} alt="Gợi ý" className="h-5 w-5 object-contain" />
                </button>
              </div>

              <AnimatePresence>
                {hintRevealed && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="border-b border-[#C88F2B]/50 bg-[#1E2538] px-3.5 py-2 pr-24 font-code text-xs text-[#F7C95C]"
                  >
                    Gợi ý: {boss.hintLine}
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

              {/* Clickable Quick Keys Bar (reduces syntax typing friction!) */}
              <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-[#1E293B] bg-[#151D2F] px-3 py-1.5">
                <span className="font-code text-[10px] font-bold text-[#94A3B8]">PHÍM NHANH:</span>
                {v4Spec.stage3QuickKeys.map((qk, i) => (
                  <button
                    key={i}
                    type="button"
                    disabled={!isInputEditable}
                    onClick={() => handleInsertQuickKey(qk)}
                    className="min-h-[44px] cursor-pointer rounded-lg border border-[#334155] bg-[#1E2538] px-3 font-code text-xs font-bold text-[#38BDF8] transition hover:border-[#F7C95C] hover:text-[#F7C95C] disabled:opacity-40"
                  >
                    {qk === '\n' ? '↵ xuống dòng' : qk}
                  </button>
                ))}
              </div>

              {/* Action Bar */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#263248] bg-[#1E2538] px-3 py-2">
                <div className="min-w-0 flex-1">
                  {feedback ? (
                    <div
                      className={`inline-flex max-w-full items-center gap-2 truncate rounded-lg border px-2.5 py-1 font-code text-xs font-semibold ${
                        feedback.tone === 'win'
                          ? 'border-[#34D399]/50 bg-[#147249]/25 text-[#34D399]'
                          : feedback.tone === 'slow'
                          ? 'border-[#60A5FA]/50 bg-[#135D96]/25 text-[#93C5FD]'
                          : feedback.tone === 'nearmiss'
                          ? 'border-[#F7C95C]/50 bg-[#F4B942]/15 text-[#F7C95C]'
                          : 'border-[#FB7185]/50 bg-[#4C0519]/75 text-[#FECDD3]'
                      }`}
                    >
                      <span className="truncate">{feedback.text}</span>
                    </div>
                  ) : (
                    <span className="font-code text-[11px] text-[#D6CBB8]">
                      Hiệp {roundNum} · Bot: {boss.botStrategyTag} · Ctrl+Enter
                    </span>
                  )}
                </div>

                {fsm === 'ROUND_TRANSITION' ? (
                  <button
                    type="button"
                    onClick={handleNextRound}
                    className="min-h-[44px] min-w-[136px] cursor-pointer rounded-xl border-2 border-[#34D399] bg-[#147249] px-5 font-code text-xs font-black tracking-wide text-[#FFFFFF] shadow transition hover:brightness-110"
                  >
                    HIỆP TIẾP ↵
                  </button>
                ) : (
                  <button
                    type="button"
                    data-guide-target="boss-run-btn"
                    onClick={handleRunDuel}
                    disabled={fsm !== 'CODING_ACTIVE' || cooldownActive}
                    className="min-h-[44px] min-w-[120px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-code text-sm font-black tracking-wide text-[#2B1B10] shadow transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {fsm === 'CODE_VALIDATE' || fsm === 'RACE_PLAYBACK' ? '...' : 'ĐUA'}
                  </button>
                )}
              </div>
            </div>
          </main>
        </>
      )}

      {/* Hands-on Pointer for Floor 1 Boss (pauses countdown without blocking click!) */}
      <GuidedPointerOverlay
        active={tutOpen && fsm === 'CODING_ACTIVE'}
        targetId="boss-run-btn"
        label="Chỉnh code rồi bấm ĐUA!"
        stepText="Đấu Boss"
        onSkip={handleTutorialDismiss}
      />
    </div>
  );
}
