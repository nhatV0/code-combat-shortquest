import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../assets/assetManifest';
import { getQuestForStage, SHORTQUESTS } from '../data/shortquests';
import type { WorkerCodeRunnerAdapter } from '../engine/codeRunnerAdapter';
import { generateRandomTest, type RandomTestPacket } from '../engine/testGenerator';
import type { DuelEvaluationResult } from '../engine/validator';
import type { ActiveMatchSave, RoundHistoryEntry, SaveRecords } from '../game/saveStorage';
import { soundFx } from '../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from './ArenaCanvas';
import { CodeEditor } from './CodeEditor';

type GameFsmState =
  | 'TITLE_OVERLAY'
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
  | 'MATCH_VICTORY'
  | 'MATCH_DEFEAT';

const ROUND_TIME_SEC = 60;
const MAX_HP = 100;
const TOTAL_STAGES = SHORTQUESTS.length;

interface RoundFeedbackBanner {
  tone: 'win' | 'slow' | 'nearmiss' | 'fail';
  text: string;
}

interface ShortQuestModeProps {
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  activeMatch: ActiveMatchSave | null;
  records: SaveRecords;
  muted: boolean;
  reducedMotion: boolean;
  onSaveShortQuest: (nextActive: ActiveMatchSave | null, nextRecords: SaveRecords) => void;
  onResetShortQuest: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
}

export function ShortQuestMode({
  assets,
  runner,
  activeMatch,
  records,
  muted,
  reducedMotion,
  onSaveShortQuest,
  onResetShortQuest,
  onToggleMute,
  onGoHome,
}: ShortQuestModeProps) {
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const roundStartMsRef = useRef<number>(0);
  const lastSubmitMsRef = useRef<number>(0);
  const timersRef = useRef<number[]>([]);
  const runTokenRef = useRef<number>(0);
  const timeoutFiredRef = useRef<boolean>(false);

  const [fsm, setFsm] = useState<GameFsmState>('TITLE_OVERLAY');

  // Match state (locked strictly to plan-game balance)
  const [stage, setStage] = useState(1);
  const [playerHp, setPlayerHp] = useState(MAX_HP);
  const [botHp, setBotHp] = useState(MAX_HP);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [lossStreak, setLossStreak] = useState(0);
  const [roundHistory, setRoundHistory] = useState<RoundHistoryEntry[]>([]);
  const [bonusHintUnlocked, setBonusHintUnlocked] = useState(false);

  // Round state
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(ROUND_TIME_SEC);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [hintRevealed, setHintRevealed] = useState(false);
  const [hintAvailable, setHintAvailable] = useState(false);
  const [activeTest, setActiveTest] = useState<RandomTestPacket | null>(null);
  const [feedback, setFeedback] = useState<RoundFeedbackBanner | null>(null);
  const [gateHighlight, setGateHighlight] = useState<'neutral' | 'player' | 'bot' | 'slow'>('neutral');
  const [cooldownActive, setCooldownActive] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);

  const quest = useMemo(() => getQuestForStage(stage), [stage]);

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

  useEffect(() => {
    return () => clearAllTimers();
  }, [clearAllTimers]);

  const startRound = useCallback(
    (targetStage: number, unlockFreeHint: boolean) => {
      clearAllTimers();
      runTokenRef.current += 1;
      timeoutFiredRef.current = false;
      const token = runTokenRef.current;
      const q = getQuestForStage(targetStage);
      setStage(targetStage);
      setCode(q.starterCode);
      setTimeLeft(ROUND_TIME_SEC);
      setShieldAvailable(true);
      setHintRevealed(false);
      setHintAvailable(unlockFreeHint);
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
    [clearAllTimers, reducedMotion, scheduleTimer]
  );

  const startFreshMatch = useCallback(() => {
    setPlayerHp(MAX_HP);
    setBotHp(MAX_HP);
    setCombo(0);
    setMaxCombo(0);
    setLossStreak(0);
    setRoundHistory([]);
    setBonusHintUnlocked(false);
    onSaveShortQuest(
      {
        stage: 1,
        playerHp: MAX_HP,
        botHp: MAX_HP,
        combo: 0,
        maxCombo: 0,
        lossStreak: 0,
        usedQuestIds: [],
        roundHistory: [],
        bonusHintUnlocked: false,
      },
      records
    );
    startRound(1, false);
  }, [onSaveShortQuest, records, startRound]);

  const resumeSavedMatch = useCallback(() => {
    if (!activeMatch) {
      startFreshMatch();
      return;
    }
    setPlayerHp(activeMatch.playerHp);
    setBotHp(activeMatch.botHp);
    setCombo(activeMatch.combo);
    setMaxCombo(activeMatch.maxCombo);
    setLossStreak(activeMatch.lossStreak);
    setRoundHistory(activeMatch.roundHistory);
    setBonusHintUnlocked(activeMatch.bonusHintUnlocked);
    startRound(activeMatch.stage, activeMatch.bonusHintUnlocked || activeMatch.lossStreak >= 2);
  }, [activeMatch, startFreshMatch, startRound]);

  const concludeMatch = useCallback(
    (won: boolean, finalHistory: RoundHistoryEntry[], finalMaxCombo: number) => {
      const validSteps = finalHistory.filter((h) => h.outcome !== 'FAIL').map((h) => h.playerSteps);
      const avgSteps = validSteps.length
        ? Math.round(validSteps.reduce((a, b) => a + b, 0) / validSteps.length)
        : null;

      const nextRecords: SaveRecords = {
        wins: records.wins + (won ? 1 : 0),
        losses: records.losses + (won ? 0 : 1),
        bestCombo: Math.max(records.bestCombo, finalMaxCombo),
        bestAvgSteps:
          avgSteps !== null && (records.bestAvgSteps === null || avgSteps < records.bestAvgSteps)
            ? avgSteps
            : records.bestAvgSteps,
        totalMatches: records.totalMatches + 1,
      };

      onSaveShortQuest(null, nextRecords);
      if (won) {
        arenaRef.current?.setPoses('victory', 'crash');
        soundFx.playVictory();
        setFsm('MATCH_VICTORY');
      } else {
        arenaRef.current?.setPoses('crash', 'victory');
        soundFx.playDefeat();
        setFsm('MATCH_DEFEAT');
      }
    },
    [onSaveShortQuest, records]
  );

  const applyRoundResolution = useCallback(
    (outcome: 'WIN' | 'VALID_SLOW' | 'FAIL', evalRes: DuelEvaluationResult | null, customReason?: string) => {
      let nextPlayerHp = playerHp;
      let nextBotHp = botHp;
      let nextCombo = combo;
      let nextMaxCombo = maxCombo;
      let nextLossStreak = lossStreak;
      let nextBonusHint = false;

      if (outcome === 'WIN' && evalRes) {
        nextCombo = combo + 1;
        nextMaxCombo = Math.max(maxCombo, nextCombo);
        nextLossStreak = 0;

        const dmg = 35 + (nextCombo >= 2 ? 10 : 0) + (evalRes.isLuckUpset ? 5 : 0);
        nextBotHp = Math.max(0, botHp - dmg);

        const didHeal = nextCombo === 2;
        if (didHeal) {
          nextPlayerHp = Math.min(MAX_HP, playerHp + 10);
          soundFx.playComboUp();
        }
        soundFx.playTargetHit();
        setGateHighlight('player');
        arenaRef.current?.triggerTargetHitFx({
          isLuckUpset: evalRes.isLuckUpset,
          comboUp: nextCombo >= 2,
          isBoss: stage === 5,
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
        nextBonusHint = true;
        soundFx.playValidSlow();
        setGateHighlight('slow');
        arenaRef.current?.triggerValidSlowFx();
        setFeedback({
          tone: 'slow',
          text: `${evalRes.reasonShort} · -15 HP`,
        });
        setFsm('ROUND_VALID_SLOW');
      } else {
        nextPlayerHp = Math.max(0, playerHp - 30);
        nextCombo = 0;
        nextLossStreak = lossStreak + 1;
        nextBonusHint = nextLossStreak >= 2;
        soundFx.playTimeoutOrCrash();
        setGateHighlight('bot');
        arenaRef.current?.triggerCrashFx();
        setFeedback({
          tone: 'fail',
          text: `${customReason || evalRes?.reasonShort || 'Hết giờ'} · -30 HP`,
        });
        setFsm(customReason ? 'TIMEOUT_CRASH' : 'ROUND_PLAYER_FAIL');
      }

      const entry: RoundHistoryEntry = {
        stage,
        questId: quest.id,
        outcome,
        playerSteps: evalRes?.playerSteps ?? 0,
        botSteps: evalRes?.botSteps ?? 0,
        isLuckUpset: evalRes?.isLuckUpset ?? false,
      };
      const nextHistory = [...roundHistory, entry];

      setPlayerHp(nextPlayerHp);
      setBotHp(nextBotHp);
      setCombo(nextCombo);
      setMaxCombo(nextMaxCombo);
      setLossStreak(nextLossStreak);
      setRoundHistory(nextHistory);
      setBonusHintUnlocked(nextBonusHint);

      const token = runTokenRef.current;
      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        if (nextBotHp <= 0) {
          concludeMatch(true, nextHistory, nextMaxCombo);
          return;
        }
        if (nextPlayerHp <= 0) {
          concludeMatch(false, nextHistory, nextMaxCombo);
          return;
        }
        if (stage >= TOTAL_STAGES) {
          concludeMatch(nextPlayerHp >= nextBotHp, nextHistory, nextMaxCombo);
          return;
        }

        const nextStage = stage + 1;
        onSaveShortQuest(
          {
            stage: nextStage,
            playerHp: nextPlayerHp,
            botHp: nextBotHp,
            combo: nextCombo,
            maxCombo: nextMaxCombo,
            lossStreak: nextLossStreak,
            usedQuestIds: nextHistory.map((h) => h.questId),
            roundHistory: nextHistory,
            bonusHintUnlocked: nextBonusHint,
          },
          records
        );
        setFsm('ROUND_TRANSITION');
      }, reducedMotion ? 180 : 620);
    },
    [
      botHp,
      combo,
      concludeMatch,
      lossStreak,
      maxCombo,
      onSaveShortQuest,
      playerHp,
      quest.id,
      records,
      reducedMotion,
      roundHistory,
      scheduleTimer,
      stage,
    ]
  );

  useEffect(() => {
    if (fsm !== 'CODING_ACTIVE') return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [fsm]);

  useEffect(() => {
    if (fsm !== 'CODING_ACTIVE') return;
    if (timeLeft === 30) setHintAvailable(true);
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
  }, [fsm, timeLeft, applyRoundResolution]);

  const handleRunDuel = useCallback(async () => {
    if (fsm !== 'CODING_ACTIVE' || cooldownActive) return;

    const now = performance.now();
    if (now - lastSubmitMsRef.current < 1000) return;
    lastSubmitMsRef.current = now;

    if (!code.trim()) {
      setFeedback({ tone: 'nearmiss', text: 'Chưa có nội dung hàm' });
      return;
    }

    const token = runTokenRef.current;
    setFsm('CODE_VALIDATE');
    setFeedback(null);

    const randomTest = generateRandomTest(quest.generator, stage, Date.now() ^ (stage * 4099));
    setActiveTest(randomTest);

    const botSimulatedSubmitMs = (lossStreak >= 2 ? 32000 : 22000) - stage * 1800;
    const playerElapsedMs = Math.max(500, now - roundStartMsRef.current);

    try {
      if (!runner) return;
      const result = await runner.evaluate({
        quest,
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
        isBossStage: stage === 5,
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
    code,
    combo,
    cooldownActive,
    fsm,
    lossStreak,
    quest,
    runner,
    scheduleTimer,
    shieldAvailable,
    stage,
  ]);

  const handleNextRound = useCallback(() => {
    if (fsm !== 'ROUND_TRANSITION') return;
    startRound(stage + 1, bonusHintUnlocked || lossStreak >= 2);
  }, [bonusHintUnlocked, fsm, lossStreak, stage, startRound]);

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

  const summaryStats = useMemo(() => {
    const wins = roundHistory.filter((r) => r.outcome === 'WIN').length;
    const valid = roundHistory.filter((r) => r.outcome !== 'FAIL');
    const avgSteps = valid.length
      ? Math.round(valid.reduce((acc, r) => acc + r.playerSteps, 0) / valid.length)
      : 0;
    return {
      scoreLabel: `${wins}/${roundHistory.length || 1}`,
      avgStepsLabel: avgSteps > 0 ? `${avgSteps}` : '—',
      maxComboLabel: `x${maxCombo}`,
    };
  }, [roundHistory, maxCombo]);

  const isInputEditable = fsm === 'CODING_ACTIVE' || fsm === 'NEAR_MISS_SHIELD';
  const showTelegraph = fsm === 'CODING_ACTIVE' && timeLeft <= 15;
  const timePct = Math.max(0, Math.min(100, (timeLeft / ROUND_TIME_SEC) * 100));

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      {/* BAND 1: TOP ARENA STRIP */}
      <section className="relative h-[28%] min-h-[172px] max-h-[250px] w-full shrink-0 border-b border-[#263248]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          reducedMotion={reducedMotion}
          playerAuraActive={combo >= 2}
          botBossActive={stage === 5}
          nearMissShieldActive={fsm === 'NEAR_MISS_SHIELD'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-1 px-2 pt-2.5 sm:px-4 sm:pt-3">
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            <button
              type="button"
              onClick={onGoHome}
              className="pointer-events-auto min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#0B0F17]/90 px-3 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              ← Hub
            </button>
            <img src={assetUrl('iconHp')} alt="HP" className="hidden h-6 w-5.5 object-contain sm:block" />
            <div className="flex flex-col gap-1">
              <div className="h-2 w-14 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-24 md:w-28">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                  animate={{ scaleX: playerHp / MAX_HP }}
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

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-1.5 sm:gap-2.5">
              <div className="flex items-center gap-1 sm:gap-1.5" aria-label={`Ải ${stage}/${TOTAL_STAGES}`}>
                {SHORTQUESTS.map((q) => {
                  const done = q.stage < stage;
                  const current = q.stage === stage;
                  return (
                    <span
                      key={q.id}
                      className={`h-2 rounded-full transition-colors ${
                        current
                          ? q.stage === 5
                            ? 'w-4 bg-[#F43F5E] sm:w-5'
                            : 'w-4 bg-[#22D3EE] sm:w-5'
                          : done
                          ? 'w-2 bg-[#34D399]'
                          : 'w-2 bg-[#263248]'
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`font-code text-xs font-semibold tabular-nums ${
                  showTelegraph ? 'text-[#FB7185]' : 'text-[#94A3B8]'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="h-1 w-20 overflow-hidden rounded-full bg-[#1C2536] sm:w-32 md:w-40">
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

          <div className="flex items-center gap-1 sm:gap-2">
            <div className="flex flex-col items-end gap-1">
              <div className="h-2 w-14 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-24 md:w-28">
                <motion.div
                  className={`h-full w-full origin-right rounded-full ${stage === 5 ? 'bg-[#F43F5E]' : 'bg-[#FB7185]'}`}
                  animate={{ scaleX: botHp / MAX_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="flex items-center gap-1.5 font-code text-[11px] text-[#94A3B8]">
                {stage === 5 && <span className="font-semibold text-[#F43F5E]">BOSS</span>}
                <span className="text-[#F1F5F9]">{botHp}</span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[#94A3B8] transition hover:border-[#263248] hover:bg-[#131A26] hover:text-[#F1F5F9]"
              >
                <span className="font-code text-xs font-bold">{muted ? 'OFF' : 'SFX'}</span>
              </button>
              <button
                type="button"
                onClick={startFreshMatch}
                aria-label="Chơi lại từ đầu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-transparent text-[#94A3B8] transition hover:border-[#263248] hover:bg-[#131A26] hover:text-[#F1F5F9]"
              >
                <span className="font-code text-sm font-bold">↺</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: SPEC STRIP */}
      <section className="mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-3">
        <div className="font-code text-sm font-semibold text-[#22D3EE] sm:text-[15px]">
          {quest.fnSignature}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quest.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#263248] bg-[#131A26] px-2.5 py-1 font-code text-xs text-[#F1F5F9]"
            >
              <span className="text-[#94A3B8]">{ex.inputLabel}</span>
              <span className="mx-1.5 text-[#22D3EE]">→</span>
              <span className="font-semibold text-[#F1F5F9]">{ex.outputLabel}</span>
            </div>
          ))}
        </div>
      </section>

      {/* BAND 3: CODE EDITOR */}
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
              title={hintAvailable ? 'Xem 1 dòng gợi ý' : 'Mở sau 30s'}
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
                {quest.hintLine}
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
                <span className="font-code text-[11px] text-[#8294AC]">Ctrl+Enter</span>
              )}
            </div>

            {fsm === 'ROUND_TRANSITION' ? (
              <button
                type="button"
                onClick={handleNextRound}
                className="h-11 min-w-[120px] cursor-pointer rounded-lg bg-[#34D399] px-5 text-sm font-bold tracking-wide text-[#06281E]"
              >
                TIẾP ↵
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunDuel}
                disabled={fsm !== 'CODING_ACTIVE' || cooldownActive}
                className="h-11 min-w-[120px] cursor-pointer rounded-lg bg-[#22D3EE] px-5 text-sm font-bold tracking-wide text-[#08202B] disabled:opacity-45"
              >
                {fsm === 'CODE_VALIDATE' || fsm === 'RACE_PLAYBACK' ? '...' : 'ĐUA'}
              </button>
            )}
          </div>
        </div>
      </main>

      {/* OVERLAYS */}
      <AnimatePresence>
        {fsm === 'TITLE_OVERLAY' && (
          <motion.div
            key="sq-title"
            initial={reducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-[#0B0F17]/92 backdrop-blur-xs"
          >
            <h1 className="font-code text-3xl font-bold tracking-[0.14em] text-[#F1F5F9] sm:text-4xl">
              SHORT<span className="text-[#22D3EE]">QUEST</span>
            </h1>

            <div className="flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                {activeMatch && (
                  <button
                    type="button"
                    onClick={resumeSavedMatch}
                    className="h-12 min-w-[144px] cursor-pointer rounded-lg border border-[#22D3EE]/50 bg-[#131A26] px-5 text-sm font-bold text-[#22D3EE]"
                  >
                    TIẾP · ẢI {activeMatch.stage}
                  </button>
                )}
                <button
                  type="button"
                  onClick={startFreshMatch}
                  className="h-12 min-w-[148px] cursor-pointer rounded-lg bg-[#22D3EE] px-6 text-sm font-bold text-[#08202B]"
                >
                  VÀO TRẬN
                </button>
              </div>

              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={onGoHome}
                  className="h-11 cursor-pointer rounded-lg px-4 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
                >
                  ← Về Trang chủ
                </button>
                {(activeMatch || records.totalMatches > 0) && (
                  <button
                    type="button"
                    onClick={onResetShortQuest}
                    className="h-11 cursor-pointer rounded-lg px-4 font-code text-xs text-[#8294AC] hover:text-[#FB7185]"
                  >
                    Đặt lại ShortQuest
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}

        {(fsm === 'MATCH_VICTORY' || fsm === 'MATCH_DEFEAT') && (
          <motion.div
            key="sq-summary"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-30 flex flex-col items-center justify-center gap-6 bg-[#0B0F17]/90 backdrop-blur-xs"
          >
            <h2
              className={`font-code text-3xl font-bold tracking-[0.14em] ${
                fsm === 'MATCH_VICTORY' ? 'text-[#34D399]' : 'text-[#FB7185]'
              }`}
            >
              {fsm === 'MATCH_VICTORY' ? 'CHIẾN THẮNG' : 'THẤT BẠI'}
            </h2>

            <div className="grid grid-cols-3 gap-3">
              <div className="flex min-w-[96px] flex-col items-center gap-1.5 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconHp')} alt="Tỉ số" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-lg font-bold text-[#F1F5F9]">{summaryStats.scoreLabel}</span>
              </div>
              <div className="flex min-w-[96px] flex-col items-center gap-1.5 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconDice')} alt="Bước TB" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-lg font-bold text-[#22D3EE]">{summaryStats.avgStepsLabel}</span>
              </div>
              <div className="flex min-w-[96px] flex-col items-center gap-1.5 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
                <img src={assetUrl('iconCombo')} alt="Combo" className="h-6 w-5.5 object-contain" />
                <span className="font-code text-lg font-bold text-[#34D399]">{summaryStats.maxComboLabel}</span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={startFreshMatch}
                className="h-12 min-w-[160px] cursor-pointer rounded-lg bg-[#22D3EE] px-6 text-sm font-bold text-[#08202B]"
              >
                ĐẤU LẠI
              </button>
              <button
                type="button"
                onClick={onGoHome}
                className="h-12 cursor-pointer rounded-lg border border-[#263248] bg-[#131A26] px-5 font-code text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9]"
              >
                Trang chủ
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
