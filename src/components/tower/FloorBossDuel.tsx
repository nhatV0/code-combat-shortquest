import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import type { FloorV4ActionSpec } from '../../data/tower/towerV4Data';
import { getZoneBgKey, getZoneSceneTitle } from '../../data/tower/towerV5Enhancements';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { generateTowerRandomTest, type TowerRandomTestPacket } from '../../engine/towerTestGenerator';
import { evaluateTowerBossDuel, type DuelEvaluationResult } from '../../engine/validator';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { CodeEditor } from '../CodeEditor';
import {
  CodeNotePopover,
  FantasyButton,
  FantasyHudPlaque,
  FantasyPillBox,
  FantasyWideBar,
} from './FantasyUiKit';
import { FloorLootLayer } from './FloorLootLayer';
import { GlossaryCodeLine } from './GlossaryCodeLine';
import { GuidedPointerOverlay } from './GuidedPointerOverlay';
import { StageVictoryModal } from './StageVictoryModal';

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
  const zoneBgKey = getZoneBgKey(floor.floor);
  const zoneTitle = getZoneSceneTitle(floor.floor);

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

  useEffect(() => {
    if (fsm !== 'CODING_ACTIVE' || tutOpen) return;
    const interval = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(interval);
  }, [fsm, tutOpen]);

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
      const result = runner ? await runner.evaluateTowerBoss(req) : evaluateTowerBossDuel(req);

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
      {/* Unified Seamless Zone Fantasy Backdrop behind lower Grimoire Editor too! */}
      <div className="pointer-events-none fixed inset-0 z-0">
        <img
          src={assetUrl(zoneBgKey)}
          alt=""
          draggable={false}
          className="h-full w-full scale-105 object-cover blur-[2px]"
        />
        <div className="absolute inset-0 bg-[#101626]/74" />
      </div>

      {/* BAND 1: EXPANDED DYNAMIC-ZONE COMBAT ARENA + SCATTERED BOSS TREASURE FLOOR */}
      <section className="relative z-10 h-[34%] min-h-[192px] max-h-[280px] w-full shrink-0 border-b-[3px] border-[#C88F2B] shadow-[0_8px_24px_rgba(0,0,0,0.55)]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          bgAssetKey={zoneBgKey}
          reducedMotion={reducedMotion}
          playerAuraActive={combo >= 2 || fsm === 'BOSS_VICTORY'}
          botBossActive={true}
          nearMissShieldActive={fsm === 'NEAR_MISS_SHIELD'}
          telegraphActive={showTelegraph}
          gateHighlight={gateHighlight}
        />

        {/* Scattered Boss Treasure drops directly onto the stone arena floor (zero text box!) */}
        <FloorLootLayer
          drops={droppedRelics}
          reducedMotion={reducedMotion}
          onCollect={onCollectRelic}
        />

        {/* Fantasy HUD Row */}
        <div className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-1 px-2 pt-2 sm:px-4 sm:pt-2.5">
          {/* Left: Fantasy Wood Back + HP Plaque */}
          <div className="flex items-center gap-1.5">
            <FantasyButton
              variant="wood"
              onClick={onBackMap}
              className="pointer-events-auto min-w-[92px] px-3"
            >
              ← Bản đồ
            </FantasyButton>

            <FantasyHudPlaque className="px-3">
              <div className="flex flex-col gap-0.5">
                <div className="h-2 w-14 overflow-hidden rounded-full bg-[#0F172A] sm:w-22">
                  <motion.div
                    className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                    animate={{ scaleX: playerHp / MAX_PLAYER_HP }}
                    transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                  />
                </div>
                <div className="flex items-center gap-1 font-code text-[10px] font-bold">
                  <span className="text-[#38BDF8]">HP {playerHp}</span>
                  {combo >= 2 && <span className="text-[#34D399]">x{combo}</span>}
                </div>
              </div>
            </FantasyHudPlaque>
          </div>

          {/* Center: Stage Switcher + Boss Name + Timer Plaque */}
          <div className="flex flex-col items-center gap-1">
            <FantasyHudPlaque className="px-3">
              <button
                type="button"
                onClick={() => onSwitchStage(1)}
                className="pointer-events-auto hidden min-h-[44px] cursor-pointer items-center px-1.5 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] md:inline-flex"
              >
                1.Đá
              </button>
              <button
                type="button"
                onClick={() => onSwitchStage(2)}
                className="pointer-events-auto hidden min-h-[44px] cursor-pointer items-center px-1.5 font-code text-[11px] font-bold text-[#D6CBB8] hover:text-[#FFF8E7] md:inline-flex"
              >
                2.La bàn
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
            </FantasyHudPlaque>

            <div className="h-1.5 w-28 overflow-hidden rounded-full border border-[#C88F2B]/60 bg-[#1E2538] sm:w-40">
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
                  <img src={assetUrl('iconDice')} alt="" className="h-4 w-3.5 object-contain" />
                  <span>{activeTest.badgeLabel}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          {/* Right: Boss HP Plaque + Bag + Controls */}
          <div className="flex items-center gap-1">
            <FantasyHudPlaque className="px-3">
              <div className="flex flex-col items-end gap-0.5">
                <div className="h-2 w-14 overflow-hidden rounded-full bg-[#0F172A] sm:w-22">
                  <motion.div
                    className="h-full w-full origin-right rounded-full bg-[#F43F5E]"
                    animate={{ scaleX: botHp / maxBossHp }}
                    transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                  />
                </div>
                <span className="font-code text-[10px] font-bold text-[#FDA4AF]">BOSS {botHp}</span>
              </div>
            </FantasyHudPlaque>

            <div className="pointer-events-auto flex items-center gap-1">
              <FantasyButton
                variant="wood"
                onClick={onOpenBag}
                title="Mở Túi Đồ Cổ Ngữ"
                className="px-2.5"
              >
                <img
                  src={assetUrl('relicPrismChest')}
                  alt="Túi"
                  draggable={false}
                  className="h-5 w-5 object-contain"
                />
                <span className="hidden sm:inline">
                  {collectedRelicCount}/{TOWER_RELICS.length}
                </span>
              </FantasyButton>
              <button
                type="button"
                onClick={onToggleMute}
                className="hidden h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 font-code text-xs font-bold text-[#F7C95C] hover:border-[#F7C95C] sm:flex"
              >
                {muted ? 'OFF' : 'SFX'}
              </button>
              <button
                type="button"
                onClick={startFreshDuel}
                title="Đấu lại Boss từ đầu"
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 font-code text-sm font-bold text-[#F7C95C] hover:border-[#F7C95C]"
              >
                ↺
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* LOWER FANTASY GRIMOIRE WORKSPACE */}
      {fsm === 'BOSS_VICTORY' ? (
        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-4xl flex-1 items-center justify-center overflow-y-auto px-3 py-2">
          <StageVictoryModal
            open={true}
            inlineMode={true}
            title={floor.floor === 13 ? 'TỐT NGHIỆP THÁP!' : `CHỐT XONG TẦNG ${floor.floor}!`}
            subtitle={`HP ${playerHp} · Bước tốt ${bestSteps ?? '—'} · Combo x${maxCombo}`}
            stars={victoryStars}
            earnedRelic={bossRelic}
            collectedRelicCount={collectedRelicCount}
            nextLabel={
              floor.floor === 13 ? 'NHẬN HUY HIỆU →' : `MỞ TẦNG ${floor.floor + 1} →`
            }
            reducedMotion={reducedMotion}
            onReplay={startFreshDuel}
            onNext={() => onBossVictory(bestSteps ?? 10, victoryStars)}
            onOpenBag={onOpenBag}
          />
        </main>
      ) : fsm === 'BOSS_DEFEAT' ? (
        <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-lg flex-1 items-center justify-center p-4">
          <div className="relative flex w-full flex-col items-center gap-4 px-7 py-8 text-center">
            <img
              src={assetUrl('uiPanelModalLg')}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 h-full w-full object-fill drop-shadow-[0_18px_40px_rgba(0,0,0,0.75)]"
            />
            <img src={assetUrl('iconBoss')} alt="" className="relative z-10 h-14 w-14 object-contain" />
            <h2 className="font-fantasy relative z-10 text-xl font-bold text-[#FDA4AF]">
              {boss.bossName.toUpperCase()} VẪN ĐỨNG VỮNG!
            </h2>
            <div className="relative z-10 flex flex-wrap justify-center gap-3">
              <FantasyButton variant="wood" onClick={onBackMap}>
                VỀ BẢN ĐỒ
              </FantasyButton>
              <FantasyButton variant="gold" onClick={startFreshDuel}>
                ĐẤU LẠI NGAY
              </FantasyButton>
            </div>
          </div>
        </main>
      ) : (
        <>
          {/* BAND 2: COMPACT FANTASY WIDE BAR SPEC */}
          <section className="relative z-10 mx-auto w-full max-w-5xl shrink-0 px-3 pt-2 pb-1.5 sm:px-4">
            <FantasyWideBar>
              <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                <span className="rounded-md bg-[#6D28D9] px-2 py-0.5 font-code text-[11px] font-bold text-[#FFFFFF]">
                  {zoneTitle}
                </span>
                <GlossaryCodeLine
                  code={boss.fnSignature}
                  tone="dark"
                  className="text-xs font-extrabold sm:text-sm"
                />
                <CodeNotePopover
                  title={`Đề Boss Tầng ${floor.floor} · Bài ${floor.lessonNumber}`}
                  body={boss.promptShort}
                  sample={boss.examples
                    .slice(0, 2)
                    .map((ex) => `${ex.inputLabel} → ${ex.outputLabel}`)
                    .join(' | ')}
                  triggerLabel="?"
                />
              </div>

              <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
                {boss.examples.slice(0, 2).map((ex, idx) => (
                  <div
                    key={idx}
                    className="rounded-lg border border-[#C88F2B]/60 bg-[#0F172A]/85 px-2 py-0.5 font-code text-[11px] text-[#FFF8E7]"
                  >
                    <span className="text-[#D6CBB8]">{ex.inputLabel}</span>
                    <span className="mx-1 font-bold text-[#F7C95C]">→</span>
                    <span className="font-bold text-[#34D399]">{ex.outputLabel}</span>
                  </div>
                ))}
              </div>
            </FantasyWideBar>
          </section>

          {/* BAND 3: FANTASY GRIMOIRE CODE EDITOR FRAME */}
          <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-3 pb-3 sm:px-4">
            <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border-[3px] border-[#C88F2B] bg-[#12192B]/92 shadow-[0_14px_36px_rgba(0,0,0,0.65),inset_0_0_0_1px_rgba(247,201,92,0.28)] backdrop-blur-xs">
              {/* Top-Right Shield + Hint Icons */}
              <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
                <div
                  title={shieldAvailable ? 'Khiên Pha Lê: Sẵn sàng (đỡ lỗi gần đúng)' : 'Khiên: Đã dùng'}
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition ${
                    shieldAvailable
                      ? 'border-[#F7C95C]/60 bg-[#1E2538]/92 opacity-100'
                      : 'border-transparent bg-transparent opacity-25'
                  }`}
                >
                  <img src={assetUrl('iconShield')} alt="Khiên" className="h-6 w-6 object-contain" />
                </div>

                <button
                  type="button"
                  onClick={() => setHintRevealed((v) => !v)}
                  disabled={!hintAvailable && !hintRevealed}
                  title={
                    hintAvailable ? 'Xem 1 dòng gợi ý tối ưu' : `Mở sau ${Math.floor(roundSec / 2)}s`
                  }
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border-2 transition ${
                    hintAvailable || hintRevealed
                      ? 'cursor-pointer border-[#F7C95C]/70 bg-[#1E2538] hover:border-[#F7C95C]'
                      : 'cursor-not-allowed border-transparent bg-transparent opacity-25'
                  }`}
                >
                  <img src={assetUrl('iconHint')} alt="Gợi ý" className="h-6 w-6 object-contain" />
                </button>
              </div>

              <AnimatePresence>
                {hintRevealed && (
                  <motion.div
                    initial={reducedMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="border-b border-[#C88F2B]/60 bg-[#1E2538]/95 px-3.5 py-2 pr-28 font-code text-xs text-[#F7C95C]"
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

              {/* Fantasy Pill Quick Keys Bar */}
              <div className="flex shrink-0 flex-wrap items-center gap-1.5 border-t border-[#C88F2B]/40 bg-[#182135]/95 px-3 py-1.5">
                <span className="font-code text-[10px] font-bold text-[#F7C95C]">PHÍM NHANH:</span>
                {v4Spec.stage3QuickKeys.map((qk, i) => (
                  <FantasyPillBox
                    key={i}
                    disabled={!isInputEditable}
                    onClick={() => handleInsertQuickKey(qk)}
                    className="min-h-[44px]"
                  >
                    <span className="font-code text-xs font-extrabold text-[#38BDF8]">
                      {qk === '\n' ? '↵ xuống dòng' : qk}
                    </span>
                  </FantasyPillBox>
                ))}
              </div>

              {/* Fantasy Action Bar */}
              <div className="flex shrink-0 items-center justify-between gap-3 border-t border-[#C88F2B]/55 bg-[#1E2538]/96 px-3 py-2">
                <div className="min-w-0 flex-1">
                  {feedback ? (
                    <div
                      className={`inline-flex max-w-full items-center gap-2 truncate rounded-lg border px-2.5 py-1 font-code text-xs font-semibold ${
                        feedback.tone === 'win'
                          ? 'border-[#34D399]/60 bg-[#147249]/30 text-[#34D399]'
                          : feedback.tone === 'slow'
                          ? 'border-[#60A5FA]/60 bg-[#135D96]/30 text-[#93C5FD]'
                          : feedback.tone === 'nearmiss'
                          ? 'border-[#F7C95C]/60 bg-[#F4B942]/18 text-[#F7C95C]'
                          : 'border-[#FB7185]/60 bg-[#4C0519]/80 text-[#FECDD3]'
                      }`}
                    >
                      <span className="truncate">{feedback.text}</span>
                    </div>
                  ) : (
                    <span className="font-code text-[11px] text-[#D6CBB8]">
                      Hiệp {roundNum} · {boss.botStrategyTag} · Ctrl+Enter
                    </span>
                  )}
                </div>

                {fsm === 'ROUND_TRANSITION' ? (
                  <FantasyButton variant="gold" onClick={handleNextRound} className="min-w-[144px]">
                    HIỆP TIẾP ↵
                  </FantasyButton>
                ) : (
                  <FantasyButton
                    variant="gold"
                    guideTarget="boss-run-btn"
                    onClick={handleRunDuel}
                    disabled={fsm !== 'CODING_ACTIVE' || cooldownActive}
                    className="min-w-[132px]"
                  >
                    {fsm === 'CODE_VALIDATE' || fsm === 'RACE_PLAYBACK' ? '...' : 'ĐUA'}
                  </FantasyButton>
                )}
              </div>
            </div>
          </main>
        </>
      )}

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
