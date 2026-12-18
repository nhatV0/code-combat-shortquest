import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../render/assetManifest';
import {
  ALL_LEVELS,
  ARENA_LEVELS,
  buildStarterCode,
  getProblemById,
  getProblemsForLevel,
  type ArenaLevel,
  type ArenaProblem,
} from '../data/shortquests';
import type { WorkerCodeRunnerAdapter } from '../engine/codeRunnerAdapter';
import {
  applyArenaWrongAttempt,
  arenaVictoryStars,
  MAX_PLAYER_HP,
  resolveArenaRound,
  suggestLevelChange,
  type ArenaMatchState,
} from '../engine/combatRules';
import { generateArenaTest, pickMatchProblems, type ArenaTestPacket } from '../engine/testGenerator';
import type { DuelEvaluationResult } from '../engine/validator';
import {
  isArenaActiveMatch,
  type ActiveMatchSave,
  type LocalDemoProfile,
  type RoundHistoryEntry,
  type SaveRecords,
} from '../engine/saveStorage';
import {
  appendAttempt,
  buildAttemptsCsv,
  csvFileName,
  getLevelStats,
  recordMatchResult,
  type ArenaLogResult,
  type ArenaStoreV8,
} from '../engine/arenaLog';
import { soundFx } from '../audio/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../render/ArenaCanvas';
import { CodeEditor } from './CodeEditor';
import { GuidedPointerOverlay } from './tower/GuidedPointerOverlay';

type ArenaFsm =
  | 'LEVEL_SELECT'
  | 'ROUND_INTRO'
  | 'CODING'
  | 'VALIDATING'
  | 'RACE'
  | 'ROUND_END'
  | 'MATCH_END';

type FeedbackTone = 'win' | 'slow' | 'shield' | 'fail' | 'info';

interface Feedback {
  tone: FeedbackTone;
  icon: string;
  text: string;
}

interface DamagePop {
  id: number;
  side: 'player' | 'bot';
  value: number;
}

interface ShortQuestModeProps {
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  activeMatch: ActiveMatchSave | null;
  records: SaveRecords;
  muted: boolean;
  reducedMotion: boolean;
  profile: LocalDemoProfile;
  profiles: LocalDemoProfile[];
  arenaStore: ArenaStoreV8;
  onUpdateArenaStore: (updater: (prev: ArenaStoreV8) => ArenaStoreV8) => void;
  onSaveShortQuest: (nextActive: ActiveMatchSave | null, nextRecords: SaveRecords) => void;
  onToggleMute: () => void;
  onGoHome: () => void;
}

const MAX_HP = MAX_PLAYER_HP;

const LEVEL_TINT: Record<ArenaLevel, { filter: string; ring: string; bg: string }> = {
  1: { filter: 'hue-rotate(-150deg) saturate(1.1)', ring: '#34D399', bg: 'from-[#0E3B2E] to-[#14532D]' },
  2: { filter: 'hue-rotate(-40deg)', ring: '#60A5FA', bg: 'from-[#0F2747] to-[#1E3A8A]' },
  3: { filter: 'hue-rotate(95deg) saturate(1.35)', ring: '#F43F5E', bg: 'from-[#3F0D17] to-[#7F1D1D]' },
};

const ONBOARD_STEPS: { target: string; label: string }[] = [
  { target: 'arena-examples', label: 'Đoán quy luật' },
  { target: 'arena-editor', label: 'Viết hàm' },
  { target: 'arena-run', label: 'Bấm Chạy' },
];

function Stars({ count, max = 3, size = 'h-4 w-4' }: { count: number; max?: number; size?: string }) {
  return (
    <span className="inline-flex shrink-0 items-center gap-0.5" aria-label={`${count} trên ${max} sao`}>
      {Array.from({ length: max }, (_, i) => (
        <img
          key={i}
          src={assetUrl(i < count ? 'iconStarFilled' : 'iconStarEmpty')}
          alt=""
          className={`${size} shrink-0 object-contain`}
        />
      ))}
    </span>
  );
}

/** Nút biểu tượng + nhãn ≤ 2 từ. Trên màn hẹp có thể ẩn nhãn, vẫn giữ aria-label + tooltip. */
function IconButton({
  icon,
  label,
  onClick,
  disabled,
  hideLabelOnMobile = false,
  tone = 'dark',
  guide,
  className = '',
  badge,
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  disabled?: boolean;
  hideLabelOnMobile?: boolean;
  tone?: 'dark' | 'gold' | 'green' | 'light';
  guide?: string;
  className?: string;
  badge?: React.ReactNode;
}) {
  const toneCls =
    tone === 'gold'
      ? 'border-[#9A6816] bg-[#F4B942] text-[#2B1B10] hover:brightness-105'
      : tone === 'green'
      ? 'border-[#065F46] bg-[#34D399] text-[#06281E] hover:brightness-105'
      : tone === 'light'
      ? 'border-[#C88F2B] bg-[#FFFFFF] text-[#2B1B10] hover:bg-[#FEF3C7]'
      : 'border-[#C88F2B]/80 bg-[#1E2538]/92 text-[#F7C95C] hover:border-[#F7C95C]';
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      data-guide-target={guide}
      className={`relative inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 px-2.5 font-code text-xs font-black shadow-md transition disabled:cursor-not-allowed disabled:opacity-40 ${toneCls} ${className}`}
    >
      <span className="text-base leading-none" aria-hidden="true">
        {icon}
      </span>
      <span className={hideLabelOnMobile ? 'hidden sm:inline' : ''}>{label}</span>
      {badge}
    </button>
  );
}

function HpBar({
  value,
  max,
  side,
  color,
  icon,
  reducedMotion,
  label,
}: {
  value: number;
  max: number;
  side: 'left' | 'right';
  color: string;
  icon: 'iconHp' | 'iconBoss';
  reducedMotion: boolean;
  label: string;
}) {
  return (
    <div
      className={`flex items-center gap-1.5 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-2 py-1.5 shadow-md ${
        side === 'right' ? 'flex-row-reverse' : ''
      }`}
      role="meter"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={value}
      title={`${label}: ${value}/${max}`}
    >
      <img src={assetUrl(icon)} alt="" className="h-5 w-5 object-contain" />
      <div className="h-2.5 w-12 overflow-hidden rounded-full bg-[#0F172A] sm:w-28">
        <motion.div
          className={`h-full w-full rounded-full ${side === 'right' ? 'origin-right' : 'origin-left'}`}
          style={{ backgroundColor: color }}
          animate={{ scaleX: Math.max(0, value) / max }}
          transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
        />
      </div>
    </div>
  );
}

export function ShortQuestMode({
  assets,
  runner,
  activeMatch,
  records,
  muted,
  reducedMotion,
  profile,
  profiles,
  arenaStore,
  onUpdateArenaStore,
  onSaveShortQuest,
  onToggleMute,
  onGoHome,
}: ShortQuestModeProps) {
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const roundStartMsRef = useRef(0);
  const lastSubmitMsRef = useRef(0);
  const timersRef = useRef<number[]>([]);
  const runTokenRef = useRef(0);
  const timeoutFiredRef = useRef(false);
  const popIdRef = useRef(0);

  const [fsm, setFsm] = useState<ArenaFsm>('LEVEL_SELECT');

  // Match
  const [level, setLevel] = useState<ArenaLevel>(1);
  const [matchId, setMatchId] = useState('');
  const [problemIds, setProblemIds] = useState<string[]>([]);
  const [match, setMatch] = useState<ArenaMatchState>({
    roundIndex: 1,
    totalRounds: 3,
    playerHp: MAX_HP,
    botHp: ARENA_LEVELS[1].botMaxHp,
    botMaxHp: ARENA_LEVELS[1].botMaxHp,
    combo: 0,
    maxCombo: 0,
  });
  const [roundHistory, setRoundHistory] = useState<RoundHistoryEntry[]>([]);
  const [matchHints, setMatchHints] = useState(0);
  const [matchResult, setMatchResult] = useState<{ won: boolean; stars: number; suggestion: 'up' | 'down' | null } | null>(
    null
  );

  // Round
  const [code, setCode] = useState('');
  const [timeLeft, setTimeLeft] = useState(ARENA_LEVELS[1].roundTimeSec);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [hintTier, setHintTier] = useState(0); // 0..3 tầng đã mở
  const [hintPanelOpen, setHintPanelOpen] = useState(false);
  const [wrongAttempts, setWrongAttempts] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [descriptionViewed, setDescriptionViewed] = useState(false);
  const [activeTest, setActiveTest] = useState<ArenaTestPacket | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [errorLine, setErrorLine] = useState<number | null>(null);
  const [gateHighlight, setGateHighlight] = useState<'neutral' | 'player' | 'bot' | 'slow'>('neutral');
  const [focusTrigger, setFocusTrigger] = useState(0);
  const [damagePops, setDamagePops] = useState<DamagePop[]>([]);

  // Modals & onboarding
  const [showBoard, setShowBoard] = useState(false);
  const [boardLevel, setBoardLevel] = useState<ArenaLevel>(1);
  const [showExport, setShowExport] = useState(false);
  const [studentCodeDraft, setStudentCodeDraft] = useState(arenaStore.studentCode);
  const [onboardStep, setOnboardStep] = useState<number | null>(null);

  const cfg = ARENA_LEVELS[level];
  const problem: ArenaProblem | null = useMemo(() => {
    const id = problemIds[match.roundIndex - 1];
    return id ? getProblemById(id) ?? null : null;
  }, [problemIds, match.roundIndex]);

  const resumable = isArenaActiveMatch(activeMatch) ? activeMatch : null;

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

  useEffect(() => () => clearAllTimers(), [clearAllTimers]);

  const popDamage = useCallback(
    (side: 'player' | 'bot', value: number) => {
      if (value <= 0) return;
      const id = ++popIdRef.current;
      setDamagePops((p) => [...p, { id, side, value }]);
      scheduleTimer(() => setDamagePops((p) => p.filter((d) => d.id !== id)), 1100);
    },
    [scheduleTimer]
  );

  const logAttempt = useCallback(
    (entry: { tier: string; result: ArenaLogResult; attempt: number; problemId: string; round: number }) => {
      const elapsedSec = Math.max(0, (performance.now() - roundStartMsRef.current) / 1000);
      onUpdateArenaStore((prev) =>
        appendAttempt(prev, {
          ts: Date.now(),
          profileId: profile.id,
          level,
          problemId: entry.problemId,
          matchId,
          round: entry.round,
          attempt: entry.attempt,
          tier: entry.tier,
          result: entry.result,
          elapsedSec,
          hintsOpened: hintTier,
          descriptionViewed,
        })
      );
    },
    [descriptionViewed, hintTier, level, matchId, onUpdateArenaStore, profile.id]
  );

  // -------------------------------------------------------------------------
  // Round lifecycle
  // -------------------------------------------------------------------------

  const beginRound = useCallback(
    (lv: ArenaLevel, ids: string[], roundIndex: number) => {
      clearAllTimers();
      runTokenRef.current += 1;
      timeoutFiredRef.current = false;
      const token = runTokenRef.current;
      const p = getProblemById(ids[roundIndex - 1]);
      setCode(p ? buildStarterCode(p) : '');
      setTimeLeft(ARENA_LEVELS[lv].roundTimeSec);
      setShieldAvailable(true);
      setHintTier(0);
      setHintPanelOpen(false);
      setWrongAttempts(0);
      setAttempts(0);
      setDescriptionViewed(false);
      setActiveTest(null);
      setFeedback(null);
      setErrorLine(null);
      setGateHighlight('neutral');
      setFsm('ROUND_INTRO');
      arenaRef.current?.resetVisuals();
      arenaRef.current?.setPoses('focus', 'idle');
      soundFx.playRoundStart();
      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        roundStartMsRef.current = performance.now();
        setFocusTrigger((n) => n + 1);
        setFsm('CODING');
      }, reducedMotion ? 40 : 260);
    },
    [clearAllTimers, reducedMotion, scheduleTimer]
  );

  const startMatch = useCallback(
    (lv: ArenaLevel) => {
      const c = ARENA_LEVELS[lv];
      const seed = (Date.now() ^ (lv * 7919)) >>> 0;
      const ids = pickMatchProblems(getProblemsForLevel(lv), c.roundsPerMatch, seed).map((p) => p.id);
      const id = `m${Date.now().toString(36)}`;
      const state: ArenaMatchState = {
        roundIndex: 1,
        totalRounds: ids.length,
        playerHp: MAX_HP,
        botHp: c.botMaxHp,
        botMaxHp: c.botMaxHp,
        combo: 0,
        maxCombo: 0,
      };
      setLevel(lv);
      setMatchId(id);
      setProblemIds(ids);
      setMatch(state);
      setRoundHistory([]);
      setMatchHints(0);
      setMatchResult(null);
      onSaveShortQuest(
        {
          stage: 1,
          playerHp: MAX_HP,
          botHp: c.botMaxHp,
          combo: 0,
          maxCombo: 0,
          lossStreak: 0,
          usedQuestIds: [],
          roundHistory: [],
          bonusHintUnlocked: false,
          level: lv,
          problemIds: ids,
          botMaxHp: c.botMaxHp,
          matchId: id,
        },
        records
      );
      if (!arenaStore.onboardingDone) setOnboardStep(0);
      beginRound(lv, ids, 1);
    },
    [arenaStore.onboardingDone, beginRound, onSaveShortQuest, records]
  );

  const resumeMatch = useCallback(() => {
    if (!resumable) return;
    const lv = resumable.level;
    setLevel(lv);
    setMatchId(resumable.matchId ?? `m${Date.now().toString(36)}`);
    setProblemIds(resumable.problemIds);
    setMatch({
      roundIndex: resumable.stage,
      totalRounds: resumable.problemIds.length,
      playerHp: resumable.playerHp,
      botHp: resumable.botHp,
      botMaxHp: resumable.botMaxHp,
      combo: resumable.combo,
      maxCombo: resumable.maxCombo,
    });
    setRoundHistory(resumable.roundHistory);
    setMatchHints(0);
    setMatchResult(null);
    beginRound(lv, resumable.problemIds, resumable.stage);
  }, [beginRound, resumable]);

  const concludeMatch = useCallback(
    (won: boolean, finalState: ArenaMatchState, history: RoundHistoryEntry[]) => {
      const stars = won ? arenaVictoryStars(finalState.playerHp) : 0;
      const validSteps = history.filter((h) => h.outcome !== 'FAIL').map((h) => h.playerSteps);
      const avgSteps = validSteps.length ? Math.round(validSteps.reduce((a, b) => a + b, 0) / validSteps.length) : null;
      const nextRecords: SaveRecords = {
        wins: records.wins + (won ? 1 : 0),
        losses: records.losses + (won ? 0 : 1),
        bestCombo: Math.max(records.bestCombo, finalState.maxCombo),
        bestAvgSteps:
          avgSteps !== null && (records.bestAvgSteps === null || avgSteps < records.bestAvgSteps)
            ? avgSteps
            : records.bestAvgSteps,
        totalMatches: records.totalMatches + 1,
      };
      onSaveShortQuest(null, nextRecords);

      const prevRecent = getLevelStats(arenaStore, profile.id, level).recent;
      const suggestion = suggestLevelChange([...prevRecent, won], level);
      onUpdateArenaStore((prev) => recordMatchResult(prev, profile.id, level, won, stars));
      setMatchResult({ won, stars, suggestion });

      if (won) {
        arenaRef.current?.setPoses('victory', 'crash');
        soundFx.playVictory();
      } else {
        arenaRef.current?.setPoses('crash', 'victory');
        soundFx.playDefeat();
      }
      setFsm('MATCH_END');
    },
    [arenaStore, level, onSaveShortQuest, onUpdateArenaStore, profile.id, records]
  );

  const persistProgress = useCallback(
    (state: ArenaMatchState, history: RoundHistoryEntry[]) => {
      onSaveShortQuest(
        {
          stage: state.roundIndex,
          playerHp: state.playerHp,
          botHp: state.botHp,
          combo: state.combo,
          maxCombo: state.maxCombo,
          lossStreak: 0,
          usedQuestIds: problemIds.slice(0, state.roundIndex - 1),
          roundHistory: history,
          bonusHintUnlocked: false,
          level,
          problemIds,
          botMaxHp: state.botMaxHp,
          matchId,
        },
        records
      );
    },
    [level, matchId, onSaveShortQuest, problemIds, records]
  );

  const finishRound = useCallback(
    (outcome: 'WIN' | 'VALID_SLOW' | 'TIMEOUT', evalRes: DuelEvaluationResult | null) => {
      if (!problem) return;
      const resolved = resolveArenaRound(match, cfg, {
        outcome,
        speedBonus: evalRes?.speedBonus,
        fastBonus: evalRes?.fastBonus,
        descriptionViewed,
      });
      const { nextState, bossDamage, bonusDamage, playerDamage, matchStatus } = resolved;

      if (outcome === 'TIMEOUT') {
        soundFx.playTimeoutOrCrash();
        setGateHighlight('bot');
        arenaRef.current?.triggerCrashFx();
        arenaRef.current?.setPoses('crash', 'victory');
        popDamage('player', playerDamage);
        setFeedback({ tone: 'fail', icon: '⏰', text: 'Hết giờ' });
      } else {
        soundFx.playTargetHit();
        if (bonusDamage > 0) soundFx.playComboUp();
        setGateHighlight(outcome === 'WIN' ? 'player' : 'slow');
        arenaRef.current?.triggerTargetHitFx({
          isLuckUpset: Boolean(evalRes?.speedBonus),
          comboUp: nextState.combo >= 2,
          isBoss: level === 3,
        });
        arenaRef.current?.setPoses('victory', 'crash');
        popDamage('bot', bossDamage);
        const parts = ['Đúng'];
        if (evalRes?.speedBonus) parts.push('⚡ Nhanh hơn Robot');
        else if (level === 3 && evalRes) parts.push(`${evalRes.playerSteps} vs ${evalRes.botSteps} bước`);
        setFeedback({ tone: outcome === 'WIN' ? 'win' : 'slow', icon: '✔', text: parts.join(' · ') });
      }

      const entry: RoundHistoryEntry = {
        stage: match.roundIndex,
        questId: problem.id,
        outcome: outcome === 'TIMEOUT' ? 'FAIL' : outcome,
        playerSteps: evalRes?.playerSteps ?? 0,
        botSteps: evalRes?.botSteps ?? 0,
        isLuckUpset: Boolean(evalRes?.speedBonus),
      };
      const history = [...roundHistory, entry];
      setRoundHistory(history);
      setMatch(nextState);
      setMatchHints((h) => h + hintTier);

      const token = runTokenRef.current;
      scheduleTimer(() => {
        if (token !== runTokenRef.current) return;
        if (matchStatus !== 'CONTINUE') {
          concludeMatch(matchStatus === 'MATCH_VICTORY', nextState, history);
          return;
        }
        const advanced = { ...nextState, roundIndex: nextState.roundIndex + 1 };
        persistProgress(advanced, history);
        setFsm('ROUND_END');
      }, reducedMotion ? 200 : 900);
    },
    [
      cfg,
      concludeMatch,
      descriptionViewed,
      hintTier,
      level,
      match,
      persistProgress,
      popDamage,
      problem,
      reducedMotion,
      roundHistory,
      scheduleTimer,
    ]
  );

  const handleNextRound = useCallback(() => {
    if (fsm !== 'ROUND_END') return;
    const next = match.roundIndex + 1;
    setMatch((m) => ({ ...m, roundIndex: next }));
    beginRound(level, problemIds, next);
  }, [beginRound, fsm, level, match.roundIndex, problemIds]);

  // Countdown
  useEffect(() => {
    if (fsm !== 'CODING') return;
    const interval = window.setInterval(() => setTimeLeft((t) => Math.max(0, t - 1)), 1000);
    return () => window.clearInterval(interval);
  }, [fsm]);

  useEffect(() => {
    if (fsm !== 'CODING' || !problem) return;
    if (timeLeft === 15) {
      arenaRef.current?.setPoses('focus', 'telegraph');
      soundFx.playTelegraph();
    }
    if (timeLeft === 0 && !timeoutFiredRef.current) {
      timeoutFiredRef.current = true;
      logAttempt({ tier: 'TIMEOUT', result: 'HET_GIO', attempt: attempts + 1, problemId: problem.id, round: match.roundIndex });
      finishRound('TIMEOUT', null);
    }
  }, [attempts, finishRound, fsm, logAttempt, match.roundIndex, problem, timeLeft]);

  const handleRun = useCallback(async () => {
    if (fsm !== 'CODING' || !problem || !runner) return;
    const now = performance.now();
    if (now - lastSubmitMsRef.current < 900) return;
    lastSubmitMsRef.current = now;
    if (onboardStep !== null) setOnboardStep(null);

    const token = runTokenRef.current;
    const attemptNo = attempts + 1;
    setAttempts(attemptNo);
    setFsm('VALIDATING');
    setFeedback(null);
    setErrorLine(null);

    const randomTest = generateArenaTest(problem, (Date.now() ^ (attemptNo * 4099)) >>> 0);
    setActiveTest(randomTest);
    const playerElapsedMs = Math.max(500, now - roundStartMsRef.current);

    let result: DuelEvaluationResult;
    try {
      result = await runner.evaluate({
        problem,
        playerCode: code,
        randomTest,
        shieldAvailable,
        playerElapsedMs,
        botSimulatedSubmitMs: cfg.botSubmitMs,
      });
    } catch {
      if (token !== runTokenRef.current) return;
      setFeedback({ tone: 'fail', icon: '⚠', text: 'Lỗi hệ thống, thử lại' });
      setFsm('CODING');
      return;
    }
    if (token !== runTokenRef.current) return;

    const base = { attempt: attemptNo, problemId: problem.id, round: match.roundIndex };

    if (result.tier === 'TIER3_NEAR_MISS') {
      logAttempt({ ...base, tier: result.tier, result: 'GAN_DUNG' });
      setShieldAvailable(false);
      setWrongAttempts((w) => w + 1);
      soundFx.playNearMiss();
      arenaRef.current?.triggerNearMissFx();
      setFeedback({ tone: 'shield', icon: '🛡', text: `Gần đúng: ${result.reasonShort}` });
      setFsm('CODING');
      return;
    }

    if (result.tier === 'HARD_FAIL') {
      logAttempt({ ...base, tier: result.tier, result: 'SAI' });
      setWrongAttempts((w) => w + 1);
      const wrong = applyArenaWrongAttempt(match, cfg);
      setMatch(wrong.nextState);
      popDamage('player', wrong.playerDamage);
      soundFx.playTimeoutOrCrash();
      arenaRef.current?.triggerCrashFx();
      setGateHighlight('bot');
      setErrorLine(result.errorLine ?? null);
      setFeedback({
        tone: 'fail',
        icon: result.errorLine ? '✖' : '≠',
        text: result.coachTip ?? result.reasonShort,
      });
      if (wrong.matchStatus === 'MATCH_DEFEAT') {
        const history = [...roundHistory];
        scheduleTimer(() => {
          if (token === runTokenRef.current) concludeMatch(false, wrong.nextState, history);
        }, reducedMotion ? 150 : 700);
        setFsm('VALIDATING');
        return;
      }
      setFsm('CODING');
      return;
    }

    // Đúng: TIER1_WIN hoặc TIER2_VALID_SLOW (chỉ cấp 3)
    logAttempt({ ...base, tier: result.tier, result: result.tier === 'TIER1_WIN' ? 'DUNG' : 'DUNG_CHAM' });
    setFsm('RACE');
    soundFx.playRaceStart();
    arenaRef.current?.startRace({
      playerSteps: result.playerSteps,
      botSteps: result.botSteps,
      playerTrace: result.playerTrace,
      botTrace: result.botTrace,
      winner: result.tier === 'TIER1_WIN' ? 'player' : 'bot',
      isLuckUpset: Boolean(result.speedBonus),
      comboActive: match.combo + 1 >= 2,
      isBossStage: level === 3,
      onOvertake: () => {
        if (token === runTokenRef.current) soundFx.playOvertake();
      },
      onComplete: () => {
        if (token !== runTokenRef.current) return;
        finishRound(result.tier === 'TIER1_WIN' ? 'WIN' : 'VALID_SLOW', result);
      },
    });
  }, [
    attempts,
    cfg,
    code,
    concludeMatch,
    finishRound,
    fsm,
    level,
    logAttempt,
    match,
    onboardStep,
    popDamage,
    problem,
    reducedMotion,
    roundHistory,
    runner,
    scheduleTimer,
    shieldAvailable,
  ]);

  useEffect(() => {
    if (fsm !== 'ROUND_END') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') {
        e.preventDefault();
        handleNextRound();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [fsm, handleNextRound]);

  const openNextHint = useCallback(() => {
    setHintPanelOpen(true);
    setHintTier((t) => Math.min(3, Math.max(t, 1)));
  }, []);

  const advanceHint = useCallback(() => setHintTier((t) => Math.min(3, t + 1)), []);

  const insertSkeleton = useCallback(() => {
    if (!problem) return;
    setCode(problem.hints.skeleton + '\n');
    setFocusTrigger((n) => n + 1);
  }, [problem]);

  const finishOnboarding = useCallback(() => {
    setOnboardStep(null);
    onUpdateArenaStore((prev) => ({ ...prev, onboardingDone: true }));
  }, [onUpdateArenaStore]);

  const exportCsv = useCallback(() => {
    const codeTrim = studentCodeDraft.trim();
    onUpdateArenaStore((prev) => ({ ...prev, studentCode: codeTrim }));
    const nameOf = (pid: string) => profiles.find((p) => p.id === pid)?.displayName ?? '';
    const csv = buildAttemptsCsv(arenaStore.attempts, codeTrim || profile.displayName, nameOf);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = csvFileName(codeTrim || profile.displayName, Date.now());
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, [arenaStore.attempts, onUpdateArenaStore, profile.displayName, profiles, studentCodeDraft]);

  // -------------------------------------------------------------------------
  // Derived UI
  // -------------------------------------------------------------------------

  const inMatch = fsm !== 'LEVEL_SELECT';
  const isEditable = fsm === 'CODING';
  const showTelegraph = fsm === 'CODING' && timeLeft <= 15;
  const timePct = Math.max(0, Math.min(100, (timeLeft / cfg.roundTimeSec) * 100));
  const botMarkPct = Math.max(0, Math.min(100, 100 - (cfg.botSubmitMs / 1000 / cfg.roundTimeSec) * 100));
  const descUnlocked = cfg.showDescription || wrongAttempts >= 2;
  const showDescription = cfg.showDescription || descriptionViewed;

  const levelSuggestions = useMemo(() => {
    const out: Partial<Record<ArenaLevel, 'up' | 'down'>> = {};
    for (const lv of ALL_LEVELS) {
      const s = suggestLevelChange(getLevelStats(arenaStore, profile.id, lv).recent, lv);
      if (s === 'up') out[(lv + 1) as ArenaLevel] = 'up';
      if (s === 'down') out[(lv - 1) as ArenaLevel] = 'down';
    }
    return out;
  }, [arenaStore, profile.id]);

  const boardRows = useMemo(() => {
    return profiles
      .map((p) => ({ profile: p, stats: getLevelStats(arenaStore, p.id, boardLevel) }))
      .filter((r) => r.stats.wins + r.stats.losses > 0)
      .sort((a, b) => b.stats.wins - a.stats.wins || b.stats.bestStars - a.stats.bestStars)
      .slice(0, 10);
  }, [arenaStore, boardLevel, profiles]);

  const levelSelectOnboard = fsm === 'LEVEL_SELECT' && !arenaStore.onboardingDone && !showBoard && !showExport;
  const correctRounds = roundHistory.filter((h) => h.outcome !== 'FAIL').length;

  return (
    <div className="relative flex h-[100dvh] min-h-[100dvh] w-full flex-col overflow-hidden overflow-x-clip bg-[#141A29] text-[#FFF8E7]">
      {/* BAND 1: ARENA */}
      <section className="relative h-[30%] min-h-[180px] max-h-[260px] w-full shrink-0 border-b-[3px] border-[#C88F2B] shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey="shortquestArenaBg"
          opponentKind="fantasy_rival"
          reducedMotion={reducedMotion}
          playerAuraActive={match.combo >= 2}
          botBossActive={inMatch && level === 3}
          nearMissShieldActive={feedback?.tone === 'shield'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        {inMatch && (
          <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-1 px-2 pt-2 sm:px-4">
            <div className="pointer-events-auto flex items-center gap-1.5">
              <IconButton icon="⌂" label="Thành phố" onClick={onGoHome} hideLabelOnMobile />
              <div className="relative">
                <HpBar
                  value={match.playerHp}
                  max={MAX_HP}
                  side="left"
                  color="#22D3EE"
                  icon="iconHp"
                  reducedMotion={reducedMotion}
                  label="Máu của bạn"
                />
                <AnimatePresence>
                  {damagePops
                    .filter((d) => d.side === 'player')
                    .map((d) => (
                      <motion.span
                        key={d.id}
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 22 }}
                        exit={{ opacity: 0 }}
                        className="absolute top-6 left-8 font-code text-base font-black text-[#FB7185] drop-shadow"
                      >
                        -{d.value}
                      </motion.span>
                    ))}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex flex-col items-center gap-1">
              <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-2 py-1.5 shadow-md sm:gap-2 sm:px-2.5">
                <span className="hidden sm:inline-flex">
                  <Stars count={cfg.stars} size="h-3.5 w-3.5" />
                </span>
                <div className="flex items-center gap-1" aria-label={`Hiệp ${match.roundIndex} trên ${match.totalRounds}`}>
                  {Array.from({ length: match.totalRounds }, (_, i) => {
                    const h = roundHistory[i];
                    const cur = i + 1 === match.roundIndex && fsm !== 'MATCH_END';
                    return (
                      <span
                        key={i}
                        className={`h-2 rounded-full transition-all ${
                          h
                            ? h.outcome === 'FAIL'
                              ? 'w-2 bg-[#FB7185]'
                              : 'w-2 bg-[#34D399]'
                            : cur
                            ? 'w-4 bg-[#F4B942]'
                            : 'w-2 bg-[#475569]'
                        }`}
                      />
                    );
                  })}
                </div>
                <span
                  className={`font-code text-xs font-black tabular-nums ${showTelegraph ? 'text-[#FB7185]' : 'text-[#F7C95C]'}`}
                  aria-label={`Còn ${timeLeft} giây`}
                >
                  ⏱{timeLeft}
                </span>
              </div>
              <div
                className="relative h-1.5 w-28 rounded-full border border-[#C88F2B]/60 bg-[#1E2538] sm:w-40"
                title="Mốc Robot nộp bài"
              >
                <div
                  className={`h-full w-full origin-left rounded-full transition-transform duration-300 ${
                    showTelegraph ? 'bg-[#FB7185]' : 'bg-[#F4B942]'
                  }`}
                  style={{ transform: `scaleX(${timePct / 100})` }}
                />
                <span
                  className="absolute -top-[5px] h-3 w-1 rounded-sm bg-[#C084FC] shadow"
                  style={{ left: `${botMarkPct}%` }}
                  aria-label="Mốc Robot nộp bài"
                />
              </div>
              {activeTest && (
                <span className="inline-flex items-center gap-1 rounded-full border border-[#C88F2B] bg-[#1E2538]/95 px-2 py-0.5 font-code text-[11px] font-bold text-[#F7C95C]">
                  <img src={assetUrl('iconDice')} alt="Test ngẫu nhiên" className="h-3.5 w-3 object-contain" />
                  {activeTest.badgeLabel}
                </span>
              )}
            </div>

            <div className="pointer-events-auto flex items-center gap-1.5">
              <div className="relative">
                <HpBar
                  value={match.botHp}
                  max={match.botMaxHp}
                  side="right"
                  color={level === 3 ? '#F43F5E' : '#C084FC'}
                  icon="iconBoss"
                  reducedMotion={reducedMotion}
                  label="Máu Robot"
                />
                <AnimatePresence>
                  {damagePops
                    .filter((d) => d.side === 'bot')
                    .map((d) => (
                      <motion.span
                        key={d.id}
                        initial={{ opacity: 0, y: 4, scale: 0.8 }}
                        animate={{ opacity: 1, y: 22, scale: 1.15 }}
                        exit={{ opacity: 0 }}
                        className="absolute top-6 right-8 font-code text-lg font-black text-[#F7C95C] drop-shadow"
                      >
                        -{d.value}
                      </motion.span>
                    ))}
                </AnimatePresence>
              </div>
              <div className="hidden sm:block">
                <IconButton icon={muted ? '🔇' : '🔊'} label={muted ? 'Bật tiếng' : 'Tắt tiếng'} onClick={onToggleMute} hideLabelOnMobile />
              </div>
            </div>
          </div>
        )}
      </section>

      {/* BAND 2: ĐỀ — ví dụ dạng thẻ có mũi tên */}
      {inMatch && problem && (
        <section className="mx-auto flex w-full max-w-5xl shrink-0 flex-col gap-1.5 px-3 py-2 sm:px-4">
          <div className="flex flex-wrap items-center gap-1.5" data-guide-target="arena-examples">
            {problem.examples.map((ex, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 rounded-lg border border-[#C88F2B]/60 bg-[#1E2538] px-2 py-1 font-code text-xs"
              >
                <span className="text-[#D6CBB8]">{ex.input}</span>
                <span className="font-black text-[#F7C95C]" aria-label="cho ra">
                  →
                </span>
                <span className="font-bold text-[#34D399]">{ex.output}</span>
              </div>
            ))}
            {!cfg.showDescription && !descriptionViewed && (
              <button
                type="button"
                onClick={() => descUnlocked && setDescriptionViewed(true)}
                disabled={!descUnlocked}
                aria-label={descUnlocked ? 'Xem mô tả (mất thưởng)' : 'Mô tả mở sau 2 lần sai'}
                title={descUnlocked ? 'Xem mô tả (mất thưởng)' : 'Mở sau 2 lần sai'}
                className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-lg border border-dashed border-[#C88F2B]/70 px-2 font-code text-[11px] font-bold text-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-45"
              >
                <span aria-hidden="true">{descUnlocked ? '📜' : '🔒'}</span>
                Mô tả
              </button>
            )}
          </div>
          {showDescription && (
            <p className="line-clamp-2 font-code text-xs text-[#FDE68A]">
              <span aria-hidden="true">📜 </span>
              {problem.description}
            </p>
          )}
        </section>
      )}

      {/* BAND 3: CODE */}
      {inMatch && problem && (
        <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-3 pb-3 sm:px-4">
          <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-[3px] border-[#C88F2B] bg-[#12192B] shadow-[0_14px_36px_rgba(0,0,0,0.55)]">
            <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
              <div
                title={shieldAvailable ? 'Khiên sẵn sàng' : 'Khiên đã dùng'}
                aria-label={shieldAvailable ? 'Khiên sẵn sàng' : 'Khiên đã dùng'}
                className={`flex h-10 w-10 items-center justify-center rounded-lg border transition ${
                  shieldAvailable ? 'border-[#FBBF24]/30 bg-[#1C2536]/80' : 'border-transparent opacity-25'
                }`}
              >
                <img src={assetUrl('iconShield')} alt="" className="h-6 w-5 object-contain" />
              </div>
            </div>

            <AnimatePresence>
              {hintPanelOpen && hintTier > 0 && (
                <motion.div
                  initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  className="border-b border-[#FBBF24]/30 bg-[#FBBF24]/8 px-3 py-2 pr-14"
                >
                  <div className="flex items-start gap-2">
                    <img src={assetUrl('iconHint')} alt="" className="mt-0.5 h-4 w-4 shrink-0 object-contain" />
                    <div className="min-w-0 flex-1">
                      <div className="mb-1 flex items-center gap-1" aria-label={`Gợi ý tầng ${hintTier} trên 3`}>
                        {[1, 2, 3].map((t) => (
                          <span
                            key={t}
                            className={`h-1.5 w-5 rounded-full ${t <= hintTier ? 'bg-[#FBBF24]' : 'bg-[#475569]'}`}
                          />
                        ))}
                      </div>
                      {hintTier === 1 && <p className="line-clamp-2 font-code text-xs text-[#FDE68A]">{problem.hints.ask}</p>}
                      {hintTier === 2 && (
                        <p className="line-clamp-2 font-code text-xs text-[#FDE68A]">{problem.hints.direction}</p>
                      )}
                      {hintTier === 3 && (
                        <pre className="max-h-28 overflow-auto rounded-md bg-[#0F1520] p-2 font-code text-[11px] leading-snug text-[#FDE68A]">
                          {problem.hints.skeleton}
                        </pre>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      {hintTier < 3 && (
                        <button
                          type="button"
                          onClick={advanceHint}
                          aria-label="Gợi ý tiếp"
                          title="Gợi ý tiếp"
                          className="min-h-[32px] cursor-pointer rounded-md border border-[#FBBF24]/50 px-2 font-code text-[11px] font-bold text-[#FBBF24]"
                        >
                          ＋ Tiếp
                        </button>
                      )}
                      {hintTier === 3 && (
                        <button
                          type="button"
                          onClick={insertSkeleton}
                          aria-label="Chèn khung code"
                          title="Chèn khung code"
                          className="min-h-[32px] cursor-pointer rounded-md border border-[#FBBF24]/50 px-2 font-code text-[11px] font-bold text-[#FBBF24]"
                        >
                          ⤵ Chèn
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setHintPanelOpen(false)}
                        aria-label="Đóng gợi ý"
                        title="Đóng gợi ý"
                        className="min-h-[32px] cursor-pointer rounded-md px-2 font-code text-xs text-[#D6CBB8]"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="min-h-0 flex-1" data-guide-target="arena-editor">
              <CodeEditor
                value={code}
                onChange={(v) => {
                  setCode(v);
                  if (errorLine !== null) setErrorLine(null);
                }}
                onSubmitShortcut={handleRun}
                disabled={!isEditable}
                focusTrigger={focusTrigger}
                errorLine={errorLine}
              />
            </div>

            <div className="flex shrink-0 items-center gap-2 border-t border-[#263248] bg-[#0F1520] px-2 py-2 sm:px-3">
              <IconButton
                icon="💡"
                label="Gợi ý"
                hideLabelOnMobile
                onClick={hintPanelOpen && hintTier > 0 && hintTier < 3 ? advanceHint : openNextHint}
                disabled={!isEditable}
                badge={
                  hintTier > 0 ? (
                    <span className="absolute -top-1.5 -right-1.5 rounded-full bg-[#FBBF24] px-1.5 text-[10px] font-black text-[#2B1B10]">
                      {hintTier}
                    </span>
                  ) : undefined
                }
              />
              <div className="min-w-0 flex-1" aria-live="polite">
                {feedback && (
                  <div
                    className={`flex max-w-full items-center gap-1.5 rounded-md border px-2 py-1 font-code text-xs font-semibold ${
                      feedback.tone === 'win'
                        ? 'border-[#34D399]/40 bg-[#34D399]/12 text-[#34D399]'
                        : feedback.tone === 'slow'
                        ? 'border-[#60A5FA]/40 bg-[#60A5FA]/12 text-[#93C5FD]'
                        : feedback.tone === 'shield'
                        ? 'border-[#FBBF24]/40 bg-[#FBBF24]/12 text-[#FBBF24]'
                        : feedback.tone === 'info'
                        ? 'border-[#475569] bg-[#1E2538] text-[#D6CBB8]'
                        : 'border-[#EF4444]/40 bg-[#EF4444]/12 text-[#FB7185]'
                    }`}
                  >
                    <span aria-hidden="true">{feedback.icon}</span>
                    {errorLine && <span className="shrink-0 font-black">L{errorLine}</span>}
                    <span className="line-clamp-2">{feedback.text}</span>
                  </div>
                )}
              </div>
              {fsm === 'ROUND_END' ? (
                <IconButton icon="▶" label="Hiệp tiếp" onClick={handleNextRound} tone="green" className="min-w-[110px]" />
              ) : (
                <IconButton
                  icon={fsm === 'VALIDATING' || fsm === 'RACE' ? '…' : '▶'}
                  label="Chạy"
                  onClick={handleRun}
                  disabled={fsm !== 'CODING'}
                  tone="gold"
                  guide="arena-run"
                  className="min-w-[88px]"
                />
              )}
            </div>
          </div>
        </main>
      )}

      {/* MÀN CHỌN CẤP: 3 thẻ hình lớn */}
      {fsm === 'LEVEL_SELECT' && (
        <div className="absolute inset-0 z-30 flex flex-col overflow-y-auto bg-[#141A29]/88 backdrop-blur-xs">
          <div className="flex items-center justify-between gap-2 px-3 pt-3 sm:px-6">
            <IconButton icon="⌂" label="Thành phố" onClick={onGoHome} />
            <div className="flex items-center gap-1.5">
              <IconButton icon="🏆" label="Bảng vàng" onClick={() => setShowBoard(true)} hideLabelOnMobile />
              <IconButton
                icon="⬇"
                label="Xuất CSV"
                onClick={() => {
                  setStudentCodeDraft(arenaStore.studentCode);
                  setShowExport(true);
                }}
                hideLabelOnMobile
              />
              <IconButton icon={muted ? '🔇' : '🔊'} label={muted ? 'Bật tiếng' : 'Tắt tiếng'} onClick={onToggleMute} hideLabelOnMobile />
            </div>
          </div>

          <div className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-4 px-3 py-4 sm:px-6">
            <div className="flex items-center gap-2">
              <img src={assetUrl('iconBoss')} alt="" className="h-7 w-7 object-contain" />
              <h1 className="font-fantasy text-xl font-bold tracking-wider text-[#F7C95C] sm:text-2xl">ĐẤU TRƯỜNG</h1>
            </div>

            <div className="grid w-full grid-cols-3 gap-2 sm:gap-4">
              {ALL_LEVELS.map((lv) => {
                const c = ARENA_LEVELS[lv];
                const tint = LEVEL_TINT[lv];
                const stats = getLevelStats(arenaStore, profile.id, lv);
                const sug = levelSuggestions[lv];
                return (
                  <motion.button
                    key={lv}
                    type="button"
                    onClick={() => startMatch(lv)}
                    whileHover={reducedMotion ? undefined : { y: -4 }}
                    whileTap={reducedMotion ? undefined : { scale: 0.97 }}
                    aria-label={`Cấp ${lv}: ${c.label}`}
                    data-guide-target={lv === 1 ? 'arena-level-1' : undefined}
                    className={`relative flex cursor-pointer flex-col items-center gap-1.5 overflow-hidden rounded-2xl border-[3px] bg-gradient-to-b ${tint.bg} px-1.5 pt-2 pb-3 shadow-[0_14px_32px_rgba(0,0,0,0.5)] sm:px-3 sm:pt-4`}
                    style={{ borderColor: tint.ring }}
                  >
                    {sug && (
                      <span
                        className="absolute top-1.5 left-1.5 z-10 animate-bounce rounded-full bg-[#F4B942] px-1.5 py-0.5 font-code text-[11px] font-black text-[#2B1B10]"
                        aria-label={sug === 'up' ? 'Gợi ý lên cấp' : 'Gợi ý xuống cấp'}
                        title={sug === 'up' ? 'Gợi ý lên cấp' : 'Gợi ý xuống cấp'}
                      >
                        {sug === 'up' ? '⬆' : '⬇'}
                      </span>
                    )}
                    <img
                      src={assetUrl('rivalMageBody')}
                      alt=""
                      className="h-20 w-auto object-contain drop-shadow-[0_8px_10px_rgba(0,0,0,0.55)] sm:h-36"
                      style={{ filter: tint.filter, transform: lv === 3 ? 'scale(1.08)' : undefined }}
                    />
                    <Stars count={c.stars} size="h-4 w-4 sm:h-5 sm:w-5" />
                    <span className="font-fantasy text-sm font-bold tracking-wide text-[#FFF8E7] sm:text-lg">{c.label}</span>
                    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 font-code text-[10px] font-bold text-[#D6CBB8] sm:text-xs">
                      <span title="Thời gian mỗi hiệp" aria-label={`${c.roundTimeSec} giây mỗi hiệp`}>
                        ⏱{c.roundTimeSec}
                      </span>
                      <span title="Số hiệp" aria-label={`${c.roundsPerMatch} hiệp`}>
                        ⚔{c.roundsPerMatch}
                      </span>
                      <span title="Số trận thắng" aria-label={`Đã thắng ${stats.wins} trận`} className="inline-flex items-center gap-0.5">
                        <img src={assetUrl('iconTrophy')} alt="" className="h-3 w-3 object-contain" />
                        {stats.wins}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {resumable && (
              <IconButton
                icon="▶"
                label="Đấu tiếp"
                tone="gold"
                onClick={resumeMatch}
                badge={
                  <span className="ml-1 inline-flex items-center gap-1">
                    <Stars count={ARENA_LEVELS[resumable.level].stars} size="h-3 w-3" />
                    <span className="text-[11px]">
                      {resumable.stage}/{resumable.problemIds.length}
                    </span>
                  </span>
                }
              />
            )}
          </div>
        </div>
      )}

      {/* KẾT THÚC TRẬN */}
      <AnimatePresence>
        {fsm === 'MATCH_END' && matchResult && (
          <motion.div
            key="arena-end"
            initial={reducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-[#141A29]/85 p-4 backdrop-blur-xs"
          >
            <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-5 text-center text-[#2B1B10] shadow-[0_22px_54px_rgba(0,0,0,0.65)]">
              <div className="relative">
                <img
                  src={assetUrl('rivalMageBody')}
                  alt={matchResult.won ? 'Robot thua' : 'Robot thắng'}
                  className="h-24 w-auto object-contain"
                  style={{
                    filter: `${LEVEL_TINT[level].filter} ${matchResult.won ? 'grayscale(0.7) brightness(0.8)' : ''}`,
                    transform: matchResult.won ? 'rotate(-12deg)' : undefined,
                  }}
                />
                <span className="absolute -right-4 -bottom-1 text-3xl" aria-hidden="true">
                  {matchResult.won ? '💫' : '😎'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <img src={assetUrl(matchResult.won ? 'iconTrophy' : 'iconBoss')} alt="" className="h-8 w-8 object-contain" />
                <h2
                  className={`font-fantasy text-2xl font-bold tracking-wider ${
                    matchResult.won ? 'text-[#147249]' : 'text-[#B53024]'
                  }`}
                >
                  {matchResult.won ? 'CHIẾN THẮNG' : 'THUA RỒI'}
                </h2>
              </div>
              {matchResult.won && <Stars count={matchResult.stars} size="h-8 w-8" />}

              <div className="grid w-full grid-cols-3 gap-2">
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-[#C88F2B]/60 bg-white px-2 py-2" title="Hiệp đúng">
                  <span aria-hidden="true">✔</span>
                  <span className="font-code text-base font-black" aria-label={`${correctRounds} trên ${roundHistory.length} hiệp đúng`}>
                    {correctRounds}/{roundHistory.length || match.totalRounds}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-[#C88F2B]/60 bg-white px-2 py-2" title="Gợi ý đã mở">
                  <img src={assetUrl('iconHint')} alt="" className="h-4 w-4 object-contain" />
                  <span className="font-code text-base font-black" aria-label={`${matchHints} gợi ý`}>
                    {matchHints}
                  </span>
                </div>
                <div className="flex flex-col items-center gap-0.5 rounded-xl border border-[#C88F2B]/60 bg-white px-2 py-2" title="Combo cao nhất">
                  <img src={assetUrl('iconCombo')} alt="" className="h-4 w-4 object-contain" />
                  <span className="font-code text-base font-black">x{match.maxCombo}</span>
                </div>
              </div>

              {matchResult.suggestion && (
                <IconButton
                  icon={matchResult.suggestion === 'up' ? '⬆' : '⬇'}
                  label={matchResult.suggestion === 'up' ? 'Lên cấp' : 'Xuống cấp'}
                  tone="green"
                  onClick={() => startMatch((matchResult.suggestion === 'up' ? level + 1 : level - 1) as ArenaLevel)}
                  className="w-full"
                />
              )}

              <div className="flex w-full items-center gap-2">
                <IconButton icon="↺" label="Đấu lại" tone="gold" onClick={() => startMatch(level)} className="flex-1" />
                <IconButton
                  icon="★"
                  label="Chọn cấp"
                  tone="light"
                  onClick={() => {
                    arenaRef.current?.resetVisuals();
                    setFsm('LEVEL_SELECT');
                  }}
                  className="flex-1"
                />
                <IconButton icon="⌂" label="Thành phố" tone="light" onClick={onGoHome} hideLabelOnMobile />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* BẢNG VÀNG theo cấp */}
      {showBoard && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-label="Bảng vàng"
        >
          <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-4 text-[#2B1B10]">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <img src={assetUrl('iconTrophy')} alt="" className="h-6 w-6 object-contain" />
                <span className="font-fantasy text-lg font-bold">Bảng vàng</span>
              </div>
              <button
                type="button"
                onClick={() => setShowBoard(false)}
                aria-label="Đóng"
                title="Đóng"
                className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg font-code text-lg"
              >
                ✕
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5" role="tablist">
              {ALL_LEVELS.map((lv) => (
                <button
                  key={lv}
                  type="button"
                  role="tab"
                  aria-selected={boardLevel === lv}
                  aria-label={`Cấp ${lv}: ${ARENA_LEVELS[lv].label}`}
                  onClick={() => setBoardLevel(lv)}
                  className={`flex min-h-[44px] cursor-pointer items-center justify-center rounded-lg border-2 ${
                    boardLevel === lv ? 'border-[#9A6816] bg-[#F4B942]' : 'border-[#C88F2B]/50 bg-white'
                  }`}
                >
                  <Stars count={ARENA_LEVELS[lv].stars} size="h-4 w-4" />
                </button>
              ))}
            </div>
            <ol className="flex max-h-72 flex-col gap-1 overflow-y-auto">
              {boardRows.length === 0 && (
                <li className="py-6 text-center text-3xl" aria-label="Chưa có ai">
                  🏟️
                </li>
              )}
              {boardRows.map((r, i) => (
                <li
                  key={r.profile.id}
                  className={`flex items-center gap-2 rounded-lg border px-2 py-1.5 ${
                    r.profile.id === profile.id ? 'border-[#9A6816] bg-[#FEF3C7]' : 'border-[#C88F2B]/40 bg-white'
                  }`}
                >
                  <span className="w-6 text-center font-code text-sm font-black">{i < 3 ? ['🥇', '🥈', '🥉'][i] : i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm font-bold">{r.profile.displayName}</span>
                  <span className="inline-flex items-center gap-0.5 font-code text-xs font-black" aria-label={`${r.stats.wins} trận thắng`}>
                    <img src={assetUrl('iconTrophy')} alt="" className="h-3.5 w-3.5 object-contain" />
                    {r.stats.wins}
                  </span>
                  <Stars count={r.stats.bestStars} size="h-3.5 w-3.5" />
                </li>
              ))}
            </ol>
          </div>
        </div>
      )}

      {/* XUẤT CSV cho giáo viên */}
      {showExport && (
        <div
          className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          role="dialog"
          aria-label="Xuất CSV"
        >
          <div className="flex w-full max-w-sm flex-col gap-3 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-4 text-[#2B1B10]">
            <div className="flex items-center justify-between">
              <span className="font-fantasy text-lg font-bold">⬇ Xuất CSV</span>
              <button
                type="button"
                onClick={() => setShowExport(false)}
                aria-label="Đóng"
                title="Đóng"
                className="min-h-[44px] min-w-[44px] cursor-pointer rounded-lg font-code text-lg"
              >
                ✕
              </button>
            </div>
            <label className="flex flex-col gap-1 text-xs font-bold">
              <span>🪪 Mã học sinh</span>
              <input
                value={studentCodeDraft}
                onChange={(e) => setStudentCodeDraft(e.target.value.slice(0, 40))}
                placeholder={profile.displayName}
                className="min-h-[44px] rounded-lg border-2 border-[#C88F2B] bg-white px-3 font-code text-sm"
                aria-label="Tên hoặc mã học sinh"
              />
            </label>
            <div className="flex items-center gap-2 font-code text-xs font-bold text-[#5A3E2B]">
              <span aria-hidden="true">📝</span>
              <span aria-label={`${arenaStore.attempts.length} lượt nộp`}>{arenaStore.attempts.length}</span>
            </div>
            <IconButton
              icon="⬇"
              label="Tải về"
              tone="gold"
              onClick={exportCsv}
              disabled={arenaStore.attempts.length === 0}
              className="w-full"
            />
          </div>
        </div>
      )}

      {/* Hướng dẫn lần đầu: con trỏ chỉ dẫn từng bước */}
      <GuidedPointerOverlay
        active={levelSelectOnboard}
        targetId="arena-level-1"
        label="Chọn cấp"
        stepText="1/4"
        onSkip={finishOnboarding}
        skipLabel="Bỏ qua"
      />
      <GuidedPointerOverlay
        active={onboardStep !== null && fsm === 'CODING'}
        targetId={onboardStep !== null ? ONBOARD_STEPS[onboardStep]?.target ?? null : null}
        label={onboardStep !== null ? ONBOARD_STEPS[onboardStep]?.label ?? '' : ''}
        stepText={onboardStep !== null ? `${onboardStep + 2}/4` : undefined}
        skipLabel={onboardStep !== null && onboardStep >= ONBOARD_STEPS.length - 1 ? 'Xong' : 'Tiếp ›'}
        onSkip={() => {
          if (onboardStep === null) return;
          if (onboardStep >= ONBOARD_STEPS.length - 1) finishOnboarding();
          else setOnboardStep(onboardStep + 1);
        }}
      />
    </div>
  );
}
