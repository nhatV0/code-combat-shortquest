import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../render/assetManifest';
import { getQuestForStage, SHORTQUESTS } from '../data/shortquests';
import type { WorkerCodeRunnerAdapter } from '../engine/codeRunnerAdapter';
import { MAX_PLAYER_HP, resolveShortQuestRound } from '../engine/combatRules';
import { generateRandomTest, type RandomTestPacket } from '../engine/testGenerator';
import type { DuelEvaluationResult } from '../engine/validator';
import type { ActiveMatchSave, RoundHistoryEntry, SaveRecords } from '../engine/saveStorage';
import { soundFx } from '../audio/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../render/ArenaCanvas';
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
const MAX_HP = MAX_PLAYER_HP;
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
      const resolved = resolveShortQuestRound(
        {
          stage,
          totalStages: TOTAL_STAGES,
          playerHp,
          botHp,
          combo,
          maxCombo,
          lossStreak,
        },
        {
          outcome,
          isLuckUpset: evalRes?.isLuckUpset,
        }
      );

      const {
        nextState,
        bossDamage,
        playerDamage,
        healedHp,
        bonusHintUnlocked: nextBonusHint,
        matchStatus,
      } = resolved;

      if (outcome === 'WIN' && evalRes) {
        if (healedHp > 0) {
          soundFx.playComboUp();
        }
        soundFx.playTargetHit();
        setGateHighlight('player');
        arenaRef.current?.triggerTargetHitFx({
          isLuckUpset: evalRes.isLuckUpset,
          comboUp: nextState.combo >= 2,
          isBoss: stage === 5,
        });
        setFeedback({
          tone: 'win',
          text: `${evalRes.reasonShort} · -${bossDamage} HP${healedHp > 0 ? ` · +${healedHp} HP` : ''}`,
        });
        setFsm('ROUND_PLAYER_WIN');
      } else if (outcome === 'VALID_SLOW' && evalRes) {
        soundFx.playValidSlow();
        setGateHighlight('slow');
        arenaRef.current?.triggerValidSlowFx();
        setFeedback({
          tone: 'slow',
          text: `${evalRes.reasonShort} · -${playerDamage} HP`,
        });
        setFsm('ROUND_VALID_SLOW');
      } else {
        soundFx.playTimeoutOrCrash();
        setGateHighlight('bot');
        arenaRef.current?.triggerCrashFx();
        setFeedback({
          tone: 'fail',
          text: `${customReason || evalRes?.reasonShort || 'Hết giờ'} · -${playerDamage} HP`,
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

      setPlayerHp(nextState.playerHp);
      setBotHp(nextState.botHp);
      setCombo(nextState.combo);
      setMaxCombo(nextState.maxCombo);
      setLossStreak(nextState.lossStreak);
      setRoundHistory(nextHistory);
      setBonusHintUnlocked(nextBonusHint);

      const token = runTokenRef.current;
      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        if (matchStatus === 'MATCH_VICTORY') {
          concludeMatch(true, nextHistory, nextState.maxCombo);
          return;
        }
        if (matchStatus === 'MATCH_DEFEAT') {
          concludeMatch(false, nextHistory, nextState.maxCombo);
          return;
        }

        const nextStage = stage + 1;
        onSaveShortQuest(
          {
            stage: nextStage,
            playerHp: nextState.playerHp,
            botHp: nextState.botHp,
            combo: nextState.combo,
            maxCombo: nextState.maxCombo,
            lossStreak: nextState.lossStreak,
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
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden overflow-x-clip bg-[#141A29] text-[#FFF8E7]">
      {/* BAND 1: TOP FANTASY ARENA STRIP */}
      <section className="relative h-[32%] min-h-[196px] max-h-[272px] w-full shrink-0 border-b-[3px] border-[#C88F2B] shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey="shortquestArenaBg"
          opponentKind="fantasy_rival"
          reducedMotion={reducedMotion}
          playerAuraActive={combo >= 2}
          botBossActive={stage === 5}
          nearMissShieldActive={fsm === 'NEAR_MISS_SHIELD'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-1 px-2 pt-2 sm:px-4 sm:pt-2.5">
          <div className="flex items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={onGoHome}
              className="pointer-events-auto min-h-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-3 font-code text-xs font-bold text-[#F7C95C] shadow-md hover:border-[#F7C95C]"
            >
              ← Thành phố
            </button>
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-2.5 py-1.5 shadow-md">
              <img src={assetUrl('iconHp')} alt="Máu" className="hidden h-5 w-5 object-contain sm:block" />
              <div className="flex flex-col gap-0.5">
                <div className="h-2 w-14 overflow-hidden rounded-full bg-[#0F172A] sm:w-24">
                  <motion.div
                    className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                    animate={{ scaleX: playerHp / MAX_HP }}
                    transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                  />
                </div>
                <div className="flex items-center gap-1.5 font-code text-[10px] font-bold">
                  <span className="text-[#FFF8E7]">Máu {playerHp}/{MAX_HP}</span>
                  {combo >= 2 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#34D399]/20 px-1.5 py-0.5 text-[10px] font-bold text-[#34D399]">
                      <img src={assetUrl('iconCombo')} alt="Combo" className="h-3 w-3 object-contain" />
                      x{combo}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-center gap-1">
            <div className="flex items-center gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-3 py-1.5 shadow-md">
              <div className="flex items-center gap-1" aria-label={`Ải ${stage}/${TOTAL_STAGES}`}>
                {SHORTQUESTS.map((q) => {
                  const done = q.stage < stage;
                  const current = q.stage === stage;
                  return (
                    <span
                      key={q.id}
                      className={`h-2 rounded-full transition-colors ${
                        current
                          ? q.stage === 5
                            ? 'w-4 bg-[#F43F5E]'
                            : 'w-4 bg-[#F4B942]'
                          : done
                          ? 'w-2 bg-[#34D399]'
                          : 'w-2 bg-[#475569]'
                      }`}
                    />
                  );
                })}
              </div>
              <span
                className={`font-code text-xs font-black tabular-nums ${
                  showTelegraph ? 'text-[#FB7185]' : 'text-[#F7C95C]'
                }`}
              >
                {timeLeft}s
              </span>
            </div>

            <div className="h-1.5 w-24 overflow-hidden rounded-full border border-[#C88F2B]/60 bg-[#1E2538] sm:w-36">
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
                  className="inline-flex items-center gap-1.5 rounded-full border border-[#C88F2B] bg-[#1E2538]/95 px-2.5 py-0.5 font-code text-[11px] font-bold text-[#F7C95C]"
                >
                  <img src={assetUrl('iconDice')} alt="Test ngẫu nhiên" className="h-4 w-3.5 object-contain" />
                  <span>{activeTest.badgeLabel}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <div className="flex items-center gap-1.5">
            <div className="flex flex-col items-end gap-0.5 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-2.5 py-1.5 shadow-md">
              <div className="h-2 w-14 overflow-hidden rounded-full bg-[#0F172A] sm:w-24">
                <motion.div
                  className={`h-full w-full origin-right rounded-full ${stage === 5 ? 'bg-[#F43F5E]' : 'bg-[#C084FC]'}`}
                  animate={{ scaleX: botHp / MAX_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <div className="flex items-center gap-1 font-code text-[10px] font-bold">
                {stage === 5 && <span className="text-[#F43F5E]">BOSS</span>}
                <span className="text-[#FFF8E7]">Địch {botHp}/{MAX_HP}</span>
              </div>
            </div>

            <div className="pointer-events-auto flex items-center gap-1">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 text-[#F7C95C] shadow-md transition hover:border-[#F7C95C] sm:flex"
              >
                <span className="font-code text-xs font-bold">{muted ? 'OFF' : 'SFX'}</span>
              </button>
              <button
                type="button"
                onClick={startFreshMatch}
                aria-label="Chơi lại từ đầu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 text-[#F7C95C] shadow-md transition hover:border-[#F7C95C]"
              >
                <span className="font-code text-sm font-bold">↺</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* BAND 2: FANTASY SPEC STRIP */}
      <section className="mx-auto flex w-full max-w-5xl shrink-0 flex-wrap items-center justify-between gap-2 px-4 py-2.5">
        <div className="font-code text-sm font-bold text-[#F7C95C] sm:text-[15px]">
          {quest.fnSignature}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {quest.examples.map((ex, idx) => (
            <div
              key={idx}
              className="rounded-lg border border-[#C88F2B]/60 bg-[#1E2538] px-2.5 py-1 font-code text-xs text-[#FFF8E7]"
            >
              <span className="text-[#D6CBB8]">{ex.inputLabel}</span>
              <span className="mx-1.5 font-bold text-[#F7C95C]">→</span>
              <span className="font-bold text-[#34D399]">{ex.outputLabel}</span>
            </div>
          ))}
        </div>
      </section>

      {/* BAND 3: FANTASY GRIMOIRE CODE EDITOR */}
      <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-4 pb-3.5">
        <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-[3px] border-[#C88F2B] bg-[#12192B] shadow-[0_14px_36px_rgba(0,0,0,0.55)]">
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
                className="h-11 min-w-[128px] cursor-pointer rounded-xl border-2 border-[#065F46] bg-[#34D399] px-5 font-code text-sm font-black tracking-wide text-[#06281E] shadow"
              >
                ẢI TIẾP ↵
              </button>
            ) : (
              <button
                type="button"
                onClick={handleRunDuel}
                disabled={fsm !== 'CODING_ACTIVE' || cooldownActive}
                className="h-11 min-w-[128px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-code text-sm font-black tracking-wide text-[#2B1B10] shadow transition hover:brightness-105 disabled:opacity-45"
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
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#141A29]/82 p-4 backdrop-blur-xs"
          >
            <div className="flex w-full max-w-sm flex-col items-center gap-5 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-6 text-center text-[#2B1B10] shadow-[0_22px_54px_rgba(0,0,0,0.65)]">
              <span className="rounded-full bg-[#B53024] px-3 py-1 font-code text-[11px] font-bold tracking-wider text-[#FFFFFF]">
                ĐẤU TRƯỜNG MA PHÁP · 1v1
              </span>
              <h1 className="font-fantasy text-2xl font-bold tracking-wider text-[#2B1B10] sm:text-3xl">
                SHORTQUEST
              </h1>
              <p className="text-xs font-semibold text-[#5A3E2B]">
                5 ải đua tốc độ thuật toán Python · Test ngẫu nhiên lật kèo
              </p>

              <div className="flex w-full flex-col items-center gap-2.5">
                <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
                  {activeMatch && (
                    <button
                      type="button"
                      onClick={resumeSavedMatch}
                      className="min-h-[46px] flex-1 cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-4 font-code text-xs font-black text-[#2B1B10] hover:bg-[#FEF3C7]"
                    >
                      TIẾP · ẢI {activeMatch.stage}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={startFreshMatch}
                    className="min-h-[46px] flex-1 cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-fantasy text-sm font-bold tracking-wider text-[#2B1B10] shadow transition hover:brightness-105"
                  >
                    VÀO TRẬN
                  </button>
                </div>

                <div className="flex items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={onGoHome}
                    className="min-h-[44px] cursor-pointer rounded-lg px-3 font-code text-xs font-bold text-[#5A3E2B] hover:text-[#135D96]"
                  >
                    ← Thành phố
                  </button>
                  {(activeMatch || records.totalMatches > 0) && (
                    <button
                      type="button"
                      onClick={onResetShortQuest}
                      className="min-h-[44px] cursor-pointer rounded-lg px-3 font-code text-xs font-bold text-[#B53024] hover:underline"
                    >
                      Đặt lại
                    </button>
                  )}
                </div>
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
            className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#141A29]/85 p-4 backdrop-blur-xs"
          >
            <div className="flex w-full max-w-md flex-col items-center gap-5 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-6 text-center text-[#2B1B10] shadow-[0_22px_54px_rgba(0,0,0,0.65)]">
              <h2
                className={`font-fantasy text-2xl font-bold tracking-wider sm:text-3xl ${
                  fsm === 'MATCH_VICTORY' ? 'text-[#147249]' : 'text-[#B53024]'
                }`}
              >
                {fsm === 'MATCH_VICTORY' ? 'CHIẾN THẮNG ĐẤU TRƯỜNG!' : 'THẤT BẠI — ĐẤU LẠI NGAY!'}
              </h2>

              <div className="grid w-full grid-cols-3 gap-2.5">
                <div className="flex flex-col items-center gap-1 rounded-xl border border-[#C88F2B]/60 bg-[#FFFFFF] px-3 py-2.5">
                  <img src={assetUrl('iconHp')} alt="Tỉ số" className="h-5 w-5 object-contain" />
                  <span className="font-code text-base font-black text-[#2B1B10]">{summaryStats.scoreLabel}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl border border-[#C88F2B]/60 bg-[#FFFFFF] px-3 py-2.5">
                  <img src={assetUrl('iconDice')} alt="Bước TB" className="h-5 w-5 object-contain" />
                  <span className="font-code text-base font-black text-[#135D96]">{summaryStats.avgStepsLabel}</span>
                </div>
                <div className="flex flex-col items-center gap-1 rounded-xl border border-[#C88F2B]/60 bg-[#FFFFFF] px-3 py-2.5">
                  <img src={assetUrl('iconCombo')} alt="Combo" className="h-5 w-5 object-contain" />
                  <span className="font-code text-base font-black text-[#147249]">{summaryStats.maxComboLabel}</span>
                </div>
              </div>

              <div className="flex w-full flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={startFreshMatch}
                  className="min-h-[46px] flex-1 cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-5 font-fantasy text-sm font-bold text-[#2B1B10] shadow transition hover:brightness-105"
                >
                  ĐẤU LẠI
                </button>
                <button
                  type="button"
                  onClick={onGoHome}
                  className="min-h-[46px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-5 font-code text-xs font-bold text-[#2B1B10] hover:bg-[#FEF3C7]"
                >
                  Thành phố
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
