import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import type { TowerFloorSpec } from '../../data/tower/types';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { soundFx } from '../../game/soundFx';
import { ArenaCanvas, type ArenaCanvasHandle } from '../ArenaCanvas';
import { CodeEditor } from '../CodeEditor';

interface FloorMobBattleProps {
  floor: TowerFloorSpec;
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  reducedMotion: boolean;
  onMobDefeated: () => void;
  onBackMap: () => void;
}

const MOB_MAX_HP = 60;
const PLAYER_MAX_HP = 100;

export function FloorMobBattle({
  floor,
  assets,
  runner,
  reducedMotion,
  onMobDefeated,
  onBackMap,
}: FloorMobBattleProps) {
  const arenaRef = useRef<ArenaCanvasHandle | null>(null);
  const [wave, setWave] = useState<'quiz' | 'code' | 'victory' | 'defeat'>('quiz');
  const [playerHp, setPlayerHp] = useState(PLAYER_MAX_HP);
  const [mobHp, setMobHp] = useState(MOB_MAX_HP);

  // Wave 1: 5 audited Quiz questions (each correct deals 8 dmg -> up to 40 dmg)
  const [qIdx, setQIdx] = useState(0);
  const [pickedOpt, setPickedOpt] = useState<number | null>(null);
  const [correctCount, setCorrectCount] = useState(0);

  // Wave 2: Short code / Bug-fix task finishing off Mob HP
  const [code, setCode] = useState(floor.mobTask.starterCode);
  const [shieldAvailable, setShieldAvailable] = useState(true);
  const [showHint, setShowHint] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'warn' | 'err'; text: string } | null>(null);
  const [gateHighlight, setGateHighlight] = useState<'neutral' | 'player' | 'bot' | 'slow'>('neutral');
  const [focusTrigger, setFocusTrigger] = useState(0);

  const restartMob = useCallback(() => {
    setWave('quiz');
    setPlayerHp(PLAYER_MAX_HP);
    setMobHp(MOB_MAX_HP);
    setQIdx(0);
    setPickedOpt(null);
    setCorrectCount(0);
    setCode(floor.mobTask.starterCode);
    setShieldAvailable(true);
    setShowHint(false);
    setFeedback(null);
    setGateHighlight('neutral');
    arenaRef.current?.resetVisuals();
    arenaRef.current?.setPoses('focus', 'idle');
  }, [floor]);

  useEffect(() => {
    restartMob();
  }, [restartMob]);

  const currentQ = floor.quizQuestions[qIdx];

  const handleQuizAnswer = (optIdx: number) => {
    if (pickedOpt !== null || !currentQ) return;
    setPickedOpt(optIdx);
    const isRight = optIdx === currentQ.correctIndex;
    arenaRef.current?.triggerQuizShotFx(isRight);
    if (isRight) {
      soundFx.playTargetHit();
      setCorrectCount((c) => c + 1);
      setMobHp((hp) => Math.max(20, hp - 8));
      setGateHighlight('player');
    } else {
      soundFx.playValidSlow();
      setPlayerHp((hp) => Math.max(10, hp - 12));
      setGateHighlight('bot');
    }
  };

  const handleNextQuestion = () => {
    if (qIdx < floor.quizQuestions.length - 1) {
      setQIdx((i) => i + 1);
      setPickedOpt(null);
      setGateHighlight('neutral');
    } else {
      // Transition to Wave 2 Code / Bug-Fix
      setWave('code');
      setGateHighlight('neutral');
      setFocusTrigger((n) => n + 1);
      soundFx.playRoundStart();
    }
  };

  const handleSubmitMobCode = useCallback(async () => {
    if (!runner || evaluating || wave !== 'code') return;
    setEvaluating(true);
    try {
      const res = await runner.evaluateMob({
        task: floor.mobTask,
        playerCode: code,
        shieldAvailable,
      });
      if (res.passed) {
        setMobHp(0);
        setGateHighlight('player');
        arenaRef.current?.triggerTargetHitFx({ isLuckUpset: false, comboUp: false, isBoss: false });
        soundFx.playVictory();
        setFeedback({ tone: 'ok', text: res.reasonShort });
        setWave('victory');
      } else if (res.nearMiss) {
        setShieldAvailable(false);
        setShowHint(true);
        arenaRef.current?.triggerNearMissFx();
        soundFx.playNearMiss();
        setFeedback({ tone: 'warn', text: `Khiên Gần Đúng (0 DMG): ${res.reasonShort}` });
      } else {
        const nextHp = Math.max(0, playerHp - 25);
        setPlayerHp(nextHp);
        setShowHint(true);
        arenaRef.current?.triggerCrashFx();
        soundFx.playTimeoutOrCrash();
        setFeedback({ tone: 'err', text: `${res.reasonShort} · -25 HP` });
        if (nextHp <= 0) {
          soundFx.playDefeat();
          setWave('defeat');
        }
      }
    } finally {
      setEvaluating(false);
    }
  }, [code, evaluating, floor.mobTask, playerHp, runner, shieldAvailable, wave]);

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      {/* Arena Band (Mob Rig — botBossActive = false) */}
      <section className="relative h-[22%] min-h-[164px] max-h-[210px] w-full shrink-0 border-b border-[#263248]">
        <ArenaCanvas
          ref={arenaRef}
          assets={assets}
          reducedMotion={reducedMotion}
          playerAuraActive={correctCount >= 3}
          botBossActive={false}
          nearMissShieldActive={feedback?.tone === 'warn'}
          telegraphActive={false}
          gateHighlight={gateHighlight}
        />

        {/* HUD Overlay */}
        <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-4">
          {/* Player HP */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackMap}
              className="pointer-events-auto min-h-[44px] cursor-pointer rounded-lg border border-[#263248] bg-[#0B0F17]/90 px-3 font-code text-xs text-[#94A3B8] hover:text-[#F1F5F9]"
            >
              ← Map
            </button>
            <div className="flex flex-col gap-1">
              <div className="h-2 w-24 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-28">
                <motion.div
                  className="h-full w-full origin-left rounded-full bg-[#22D3EE]"
                  animate={{ scaleX: playerHp / PLAYER_MAX_HP }}
                  transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
                />
              </div>
              <span className="font-code text-[11px] text-[#F1F5F9]">HP {playerHp}</span>
            </div>
          </div>

          {/* Center Wave Badge */}
          <div className="inline-flex items-center gap-1.5 rounded-full border border-[#FBBF24]/45 bg-[#0B0F17]/90 px-3 py-1 font-code text-xs font-bold text-[#FBBF24]">
            <img src={assetUrl('iconQuiz')} alt="" className="h-4 w-3.5 object-contain" />
            {wave === 'quiz'
              ? `SÓNG 1 · TRẮC NGHIỆM (${qIdx + 1}/${floor.quizQuestions.length})`
              : wave === 'code'
              ? `SÓNG 2 · ${floor.mobTask.isBugFix ? 'GỠ BUG KẾT LIỄU' : 'CODE KẾT LIỄU'}`
              : wave === 'victory'
              ? `ĐÃ HẠ ${floor.mobName.toUpperCase()}!`
              : 'THỬ LẠI QUÁI TẦNG'}
          </div>

          {/* Mob HP */}
          <div className="flex flex-col items-end gap-1">
            <div className="h-2 w-24 overflow-hidden rounded-full bg-[#1C2536] ring-1 ring-[#263248] sm:w-28">
              <motion.div
                className="h-full w-full origin-right rounded-full bg-[#FB7185]"
                animate={{ scaleX: mobHp / MOB_MAX_HP }}
                transition={reducedMotion ? { duration: 0 } : { type: 'spring', stiffness: 260, damping: 28 }}
              />
            </div>
            <span className="font-code text-[11px] text-[#FB7185]">
              {floor.mobName} · {mobHp}
            </span>
          </div>
        </div>
      </section>

      {/* Wave 1: 5 Audited MCQs */}
      {wave === 'quiz' && currentQ && (
        <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col justify-center p-4">
          <div className="rounded-xl border border-[#263248] bg-[#131A26] p-5">
            <div className="mb-2 flex items-center justify-between font-code text-xs text-[#94A3B8]">
              <span>Câu {qIdx + 1} / {floor.quizQuestions.length} · Trả lời đúng bắn tia gây 8 sát thương</span>
              <span className="text-[#34D399]">Đúng: {correctCount}</span>
            </div>

            <h2 className="text-base font-bold leading-relaxed text-[#F1F5F9]">
              {currentQ.prompt}
            </h2>

            {currentQ.codeSnippet && (
              <pre className="mt-3 overflow-x-auto rounded-lg border border-[#263248] bg-[#0B0F17] p-3 font-code text-xs text-[#22D3EE]">
                {currentQ.codeSnippet}
              </pre>
            )}

            <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {currentQ.options.map((opt, idx) => {
                const answered = pickedOpt !== null;
                const isRight = idx === currentQ.correctIndex;
                const isPicked = idx === pickedOpt;
                let style =
                  'border-[#263248] bg-[#0F1520] text-[#F1F5F9] hover:border-[#22D3EE]/60';
                if (answered) {
                  if (isRight) style = 'border-[#34D399] bg-[#34D399]/15 text-[#34D399] font-semibold';
                  else if (isPicked) style = 'border-[#FB7185] bg-[#FB7185]/15 text-[#FB7185]';
                  else style = 'border-[#1E293B] bg-[#0B0F17] text-[#8294AC]';
                }
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => handleQuizAnswer(idx)}
                    className={`min-h-[48px] cursor-pointer rounded-lg border px-3.5 py-2.5 text-left text-sm transition ${style}`}
                  >
                    <span className="mr-2 font-code font-bold">{String.fromCharCode(65 + idx)}.</span>
                    {opt}
                  </button>
                );
              })}
            </div>

            {pickedOpt !== null && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#263248] bg-[#0F1520] p-3">
                <p className="flex-1 text-xs leading-relaxed text-[#CBD5E1]">
                  <span
                    className={`mr-1.5 font-code font-bold ${
                      pickedOpt === currentQ.correctIndex ? 'text-[#34D399]' : 'text-[#FB7185]'
                    }`}
                  >
                    {pickedOpt === currentQ.correctIndex ? 'CHÍNH XÁC!' : 'CHƯA ĐÚNG:'}
                  </span>
                  {currentQ.explanation}
                </p>
                <button
                  type="button"
                  onClick={handleNextQuestion}
                  className="h-11 min-w-[140px] cursor-pointer rounded-lg bg-[#22D3EE] px-4 font-code text-xs font-bold text-[#08202B] hover:brightness-110"
                >
                  {qIdx < floor.quizQuestions.length - 1 ? 'CÂU TIẾP →' : 'VÀO SÓNG 2 →'}
                </button>
              </div>
            )}
          </div>
        </main>
      )}

      {/* Wave 2: Short Code / Bug-Fix Finisher */}
      {wave === 'code' && (
        <main className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col gap-3 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#263248] bg-[#131A26] px-4 py-3">
            <div>
              <div className="flex items-center gap-2 font-code text-xs font-bold text-[#FBBF24]">
                <span>{floor.mobTask.title}</span>
                <span className="rounded bg-[#0B0F17] px-2 py-0.5 text-[10px] text-[#22D3EE]">
                  {floor.mobTask.fnSignature}
                </span>
              </div>
              <p className="mt-1 text-xs text-[#CBD5E1]">{floor.mobTask.prompt}</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {floor.mobTask.examples.map((ex, i) => (
                <div key={i} className="rounded-lg border border-[#263248] bg-[#0B0F17] px-2.5 py-1 font-code text-[11px]">
                  <span className="text-[#94A3B8]">{ex.inputLabel}</span>
                  <span className="mx-1 text-[#22D3EE]">→</span>
                  <span className="font-bold text-[#F1F5F9]">{ex.outputLabel}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex min-h-[280px] flex-1 flex-col overflow-hidden rounded-xl border border-[#263248] bg-[#131A26]">
            <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5">
              <div
                title={shieldAvailable ? 'Khiên Gần Đúng sẵn sàng' : 'Đã dùng Khiên'}
                className={`flex h-11 w-11 items-center justify-center rounded-lg border ${
                  shieldAvailable ? 'border-[#FBBF24]/40 bg-[#1C2536]' : 'border-transparent opacity-30'
                }`}
              >
                <img src={assetUrl('iconShield')} alt="Khiên" className="h-5 w-4.5 object-contain" />
              </div>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#FBBF24]/40 bg-[#1C2536] hover:border-[#FBBF24]"
                title="Xem gợi ý"
              >
                <img src={assetUrl('iconHint')} alt="Gợi ý" className="h-5 w-4.5 object-contain" />
              </button>
            </div>

            {showHint && (
              <div className="border-b border-[#FBBF24]/30 bg-[#FBBF24]/10 px-3.5 py-2 pr-28 font-code text-xs text-[#FDE68A]">
                {floor.mobTask.hintLine}
              </div>
            )}

            <div className="min-h-0 flex-1">
              <CodeEditor
                value={code}
                onChange={setCode}
                onSubmitShortcut={handleSubmitMobCode}
                disabled={evaluating}
                focusTrigger={focusTrigger}
              />
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-[#263248] bg-[#0F1520] px-3.5 py-2.5">
              <div className="min-w-0 flex-1 font-code text-xs">
                {feedback ? (
                  <span
                    className={
                      feedback.tone === 'ok'
                        ? 'text-[#34D399]'
                        : feedback.tone === 'warn'
                        ? 'text-[#FBBF24]'
                        : 'text-[#FB7185]'
                    }
                  >
                    {feedback.text}
                  </span>
                ) : (
                  <span className="text-[#8294AC]">Ctrl+Enter để tung đòn kết liễu Quái</span>
                )}
              </div>
              <button
                type="button"
                onClick={handleSubmitMobCode}
                disabled={evaluating}
                className="h-11 min-w-[136px] cursor-pointer rounded-lg bg-[#22D3EE] px-5 font-code text-xs font-bold text-[#08202B] shadow-[0_0_16px_rgba(34,211,238,0.28)] transition hover:brightness-110 disabled:opacity-50"
              >
                {evaluating ? 'ĐANG CHẤM...' : 'KẾT LIỄU'}
              </button>
            </div>
          </div>
        </main>
      )}

      {/* Victory / Defeat Overlays */}
      {(wave === 'victory' || wave === 'defeat') && (
        <main className="mx-auto flex flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
          <img
            src={assetUrl(wave === 'victory' ? 'iconBoss' : 'iconShield')}
            alt=""
            className="h-14 w-12 object-contain"
          />
          <h2
            className={`font-code text-2xl font-bold ${
              wave === 'victory' ? 'text-[#34D399]' : 'text-[#FB7185]'
            }`}
          >
            {wave === 'victory'
              ? `ĐÃ HẠ GỤC ${floor.mobName.toUpperCase()}!`
              : 'CHƯA HẠ ĐƯỢC QUÁI — THỬ LẠI NGAY!'}
          </h2>
          <p className="max-w-md text-sm text-[#94A3B8]">
            {wave === 'victory'
              ? `Bạn đã đạt ${correctCount}/5 câu trắc nghiệm và hoàn tất thử thách thực hành. Cánh cửa đấu Boss ${floor.boss.bossName} chốt Bài ${floor.lessonNumber} đã mở!`
              : 'Đừng lo! Hãy xem lại gợi ý và thử lại ngay trong < 3 giây.'}
          </p>
          <div className="flex items-center gap-3">
            {wave === 'victory' ? (
              <button
                type="button"
                onClick={onMobDefeated}
                className="h-12 min-w-[200px] cursor-pointer rounded-lg bg-[#FB7185] px-6 font-code text-sm font-bold text-[#1A050B] shadow-[0_0_20px_rgba(251,113,133,0.3)] transition hover:brightness-110"
              >
                ĐẤU BOSS CHỐT TẦNG →
              </button>
            ) : (
              <button
                type="button"
                onClick={restartMob}
                className="h-12 min-w-[160px] cursor-pointer rounded-lg bg-[#22D3EE] px-6 font-code text-sm font-bold text-[#08202B]"
              >
                ĐÁNH LẠI QUÁI
              </button>
            )}
          </div>
        </main>
      )}
    </div>
  );
}
