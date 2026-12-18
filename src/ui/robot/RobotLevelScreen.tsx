import { useCallback, useEffect, useRef, useState } from 'react';
import { CodeEditor } from '../CodeEditor';
import { assetUrl, type AssetKey } from '../../render/assetManifest';
import { COMMAND_DOCS, ROBOT_CHAPTERS } from '../../data/robot/robotLevels';
import type { CodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { runRobotLevel } from '../../engine/robot/robotSim';
import { runPidLab } from '../../engine/robot/pidSim';
import type { PidRunResult, RobotLevel, RobotLevelRun } from '../../engine/robot/robotTypes';
import { RobotGridBoard } from './RobotGridBoard';
import { PidLabView } from './PidLabView';
import { soundFx } from '../../audio/soundFx';

interface RobotLevelScreenProps {
  level: RobotLevel;
  levelNumber: number;
  initialCode: string;
  bestStars: number;
  runner: CodeRunnerAdapter | null;
  reducedMotion: boolean;
  hasNext: boolean;
  onBack: () => void;
  onNext: () => void;
  onCodeChange: (code: string) => void;
  onResult: (stars: number, code: string) => void;
}

type Phase =
  | { kind: 'IDLE' }
  | { kind: 'RUNNING' }
  | { kind: 'PLAYING'; grid?: RobotLevelRun; pid?: PidRunResult }
  | { kind: 'DONE'; grid?: RobotLevelRun; pid?: PidRunResult };

const SPEEDS = [
  { label: '1×', ms: 420 },
  { label: '2×', ms: 210 },
  { label: '4×', ms: 90 },
];

const CHAPTER_ICON: Record<number, AssetKey> = {
  1: 'robotCarriageSide',
  2: 'robotManaCrystal',
  3: 'robotCrystalEye',
  4: 'robotCrystalEye',
  5: 'robotMazeScroll',
  6: 'robotReins',
};

export function RobotLevelScreen({
  level,
  levelNumber,
  initialCode,
  bestStars,
  runner,
  reducedMotion,
  hasNext,
  onBack,
  onNext,
  onCodeChange,
  onResult,
}: RobotLevelScreenProps) {
  const [code, setCode] = useState(initialCode);
  const [phase, setPhase] = useState<Phase>({ kind: 'IDLE' });
  const [playhead, setPlayhead] = useState(0);
  const [speedIdx, setSpeedIdx] = useState(1);
  const [showHint, setShowHint] = useState(false);
  const [focusTrigger, setFocusTrigger] = useState(0);
  const timerRef = useRef<number | null>(null);
  const runIdRef = useRef(0);

  const chapter = ROBOT_CHAPTERS.find((c) => c.id === level.chapter)!;
  const stepMs = reducedMotion ? 0 : SPEEDS[speedIdx].ms;

  const stopTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => stopTimer, []);

  // Reset when switching level
  useEffect(() => {
    stopTimer();
    setCode(initialCode);
    setPhase({ kind: 'IDLE' });
    setPlayhead(0);
    setShowHint(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [level.id]);

  const totalFrames =
    phase.kind === 'PLAYING' || phase.kind === 'DONE'
      ? phase.grid
        ? phase.grid.run.frames.length
        : phase.pid?.samples.length ?? 0
      : 0;

  const finish = useCallback(
    (grid?: RobotLevelRun, pid?: PidRunResult) => {
      stopTimer();
      setPhase({ kind: 'DONE', grid, pid });
      const status = grid ? grid.status : pid!.status;
      const stars = grid ? grid.stars : pid!.stars;
      if (status === 'WIN') {
        soundFx.playVictory();
        onResult(stars, code);
      } else {
        soundFx.playTimeoutOrCrash();
      }
    },
    [code, onResult]
  );

  const handleRun = useCallback(async () => {
    if (phase.kind === 'RUNNING' || phase.kind === 'PLAYING') return;
    stopTimer();
    const runId = ++runIdRef.current;
    setPhase({ kind: 'RUNNING' });
    setPlayhead(0);
    soundFx.playRoundStart();
    let grid: RobotLevelRun | undefined;
    let pid: PidRunResult | undefined;
    if (level.kind === 'grid') {
      grid = runner ? await runner.runRobot({ level, code }) : runRobotLevel(level, code);
    } else {
      pid = runner ? await runner.runPid({ lab: level.lab, code }) : runPidLab(level.lab, code);
    }
    if (runId !== runIdRef.current) return;
    const frames = grid ? grid.run.frames.length : pid!.samples.length;
    if (frames <= 1 || reducedMotion) {
      setPlayhead(Math.max(0, frames - 1));
      finish(grid, pid);
      return;
    }
    setPhase({ kind: 'PLAYING', grid, pid });
    // PID samples are dense (20 per second): replay at ~real time, faster with speed.
    const interval = grid ? SPEEDS[speedIdx].ms : Math.max(8, Math.round(50 / (speedIdx + 1)));
    let i = 0;
    timerRef.current = window.setInterval(() => {
      i += 1;
      if (i >= frames - 1) {
        setPlayhead(frames - 1);
        finish(grid, pid);
        return;
      }
      setPlayhead(i);
    }, interval);
  }, [phase.kind, level, code, runner, reducedMotion, speedIdx, finish]);

  const handleReset = () => {
    stopTimer();
    runIdRef.current++;
    setPhase({ kind: 'IDLE' });
    setPlayhead(0);
  };

  const handleSkip = () => {
    if (phase.kind !== 'PLAYING') return;
    setPlayhead(totalFrames - 1);
    finish(phase.grid, phase.pid);
  };

  const handleRestoreStarter = () => {
    setCode(level.starterCode);
    onCodeChange(level.starterCode);
    setFocusTrigger((n) => n + 1);
    handleReset();
  };

  const busy = phase.kind === 'RUNNING' || phase.kind === 'PLAYING';
  const result = phase.kind === 'DONE' ? phase.grid ?? phase.pid : null;
  const resultStatus = phase.kind === 'DONE' ? (phase.grid ? phase.grid.status : phase.pid!.status) : null;
  const resultStars = phase.kind === 'DONE' ? (phase.grid ? phase.grid.stars : phase.pid!.stars) : 0;
  const resultMessage = phase.kind === 'DONE' ? (phase.grid ? phase.grid.run.message : phase.pid!.message) : '';
  const errorLine = phase.kind === 'DONE' ? (phase.grid ? phase.grid.run.errorLine : phase.pid!.errorLine) : undefined;
  const gridRun = phase.kind === 'PLAYING' || phase.kind === 'DONE' ? phase.grid : undefined;
  const pidRun = phase.kind === 'PLAYING' || phase.kind === 'DONE' ? phase.pid : undefined;
  const currentLine = gridRun ? gridRun.run.frames[Math.min(playhead, gridRun.run.frames.length - 1)]?.line : undefined;
  const shownWorld = level.kind === 'grid' ? level.worlds[gridRun ? gridRun.worldIndex : 0] : null;

  return (
    <div className="relative min-h-[100dvh] w-full bg-[#0F172A] text-[#FFF8E7]">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${assetUrl('robotAcademyBg')})` }}
        aria-hidden="true"
      />
      {/* Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b-2 border-[#C88F2B] bg-[#1E2538]/95 px-3 py-2 backdrop-blur-xs sm:px-4">
        <button
          type="button"
          onClick={onBack}
          className="flex min-h-[44px] cursor-pointer items-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#131A26] px-3 font-code text-xs font-bold text-[#F7C95C] transition hover:border-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
        >
          ← Bản đồ bài
        </button>
        <img src={assetUrl(CHAPTER_ICON[level.chapter])} alt="" className="h-9 w-9 object-contain" />
        <div className="min-w-0 flex-1">
          <div className="font-code text-[11px] font-bold text-[#F7C95C]">{chapter.title}</div>
          <h1 className="font-fantasy truncate text-sm font-bold sm:text-base">
            Màn {levelNumber}: {level.title}
          </h1>
        </div>
        <div className="flex items-center gap-0.5" aria-label={`Kỷ lục ${bestStars} trên 3 sao`}>
          {[0, 1, 2].map((i) => (
            <img key={i} src={assetUrl(i < bestStars ? 'iconStarFilled' : 'iconStarEmpty')} alt="" className="h-6 w-6 object-contain" />
          ))}
        </div>
      </header>

      <main className="relative z-10 mx-auto grid max-w-[1400px] grid-cols-1 gap-4 p-3 sm:p-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        {/* LEFT: simulation */}
        <section aria-label="Sân mô phỏng" className="flex min-w-0 flex-col gap-3">
          <div className="rounded-2xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 p-3">
            <p className="text-sm font-semibold text-[#FFF8E7] sm:text-base">{level.brief}</p>
            {level.kind === 'grid' && level.worlds.length > 1 && (
              <p className="mt-1 font-code text-[11px] font-bold text-[#7DD3FC]">
                Code sẽ được thử trên {level.worlds.length} bản đồ biến thể
                {gridRun ? ` · đang xem bản đồ #${gridRun.worldIndex + 1}` : ''}
              </p>
            )}
          </div>

          {level.kind === 'grid' && shownWorld && (
            <RobotGridBoard world={shownWorld} frames={gridRun?.run.frames ?? []} playhead={playhead} stepMs={stepMs} />
          )}
          {level.kind === 'pid' && <PidLabView lab={level.lab} samples={pidRun?.samples ?? []} playhead={playhead} />}

          {/* Playback controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-code text-[11px] font-bold text-[#D6CBB8]">Tốc độ:</span>
            {SPEEDS.map((s, i) => (
              <button
                key={s.label}
                type="button"
                disabled={busy}
                aria-pressed={speedIdx === i}
                onClick={() => setSpeedIdx(i)}
                className={`min-h-[36px] min-w-[44px] cursor-pointer rounded-lg border-2 px-2 font-code text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-50 ${
                  speedIdx === i ? 'border-[#F7C95C] bg-[#F7C95C] text-[#2B1B10]' : 'border-[#C88F2B]/60 bg-[#131A26] text-[#FFF8E7]'
                }`}
              >
                {s.label}
              </button>
            ))}
            {phase.kind === 'PLAYING' && (
              <button
                type="button"
                onClick={handleSkip}
                className="min-h-[36px] cursor-pointer rounded-lg border-2 border-[#C88F2B]/60 bg-[#131A26] px-3 font-code text-xs font-bold text-[#FFF8E7] hover:border-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
              >
                Bỏ qua ⏭
              </button>
            )}
            {currentLine !== undefined && currentLine > 0 && (
              <span className="rounded-md bg-[#135D96] px-2 py-1 font-code text-[11px] font-bold text-white" aria-live="polite">
                Đang chạy dòng {currentLine}
              </span>
            )}
          </div>

          {/* Result */}
          <div aria-live="polite">
            {phase.kind === 'RUNNING' && (
              <div className="rounded-2xl border-2 border-[#38BDF8]/70 bg-[#1E2538]/92 p-3 font-code text-sm text-[#7DD3FC]">
                Đang niệm câu thần chú…
              </div>
            )}
            {result && resultStatus && (
              <div
                className={`rounded-2xl border-2 p-3 ${
                  resultStatus === 'WIN' ? 'border-[#34D399] bg-[#0F2A22]/95' : resultStatus === 'FAIL' ? 'border-[#FBBF24] bg-[#2A2210]/95' : 'border-[#F43F5E] bg-[#2A1016]/95'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <strong className="font-fantasy text-base">
                    {resultStatus === 'WIN' ? 'Hoàn thành!' : resultStatus === 'FAIL' ? 'Chưa đạt' : 'Lỗi câu thần chú'}
                  </strong>
                  {resultStatus === 'WIN' && (
                    <span className="flex items-center gap-0.5" aria-label={`${resultStars} sao`}>
                      {[0, 1, 2].map((i) => (
                        <img key={i} src={assetUrl(i < resultStars ? 'iconStarFilled' : 'iconStarEmpty')} alt="" className="h-6 w-6 object-contain" />
                      ))}
                    </span>
                  )}
                </div>
                <p className="mt-1 text-sm text-[#FFF8E7]">
                  {resultMessage}
                  {errorLine ? ` (dòng ${errorLine})` : ''}
                </p>
                {resultStatus === 'WIN' && gridRun && resultStars < 3 && (
                  <p className="mt-1 text-xs text-[#D6CBB8]">
                    {!gridRun.conceptUsed && 'Sao 2: hãy dùng đúng kiến thức của bài. '}
                    {level.kind === 'grid' && gridRun.codeLines > level.targetLines && `Sao 3: rút gọn còn ≤ ${level.targetLines} dòng (hiện ${gridRun.codeLines}).`}
                  </p>
                )}
                {resultStatus === 'WIN' && pidRun && resultStars < 3 && (
                  <p className="mt-1 text-xs text-[#D6CBB8]">
                    {level.kind === 'pid' && level.lab === 'line-pid'
                      ? 'Thêm sao: giảm sai số trung bình (< 0.095 cho 2 sao, < 0.07 cho 3 sao).'
                      : 'Thêm sao: ổn định trong nửa thời gian đầu và vượt quá đích không quá 0.2 ô.'}
                  </p>
                )}
                {pidRun && (
                  <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1 font-code text-[11px] sm:grid-cols-4">
                    <div>
                      <dt className="text-[#D6CBB8]">Sai số cuối</dt>
                      <dd className="font-bold">{pidRun.metrics.finalError.toFixed(3)}</dd>
                    </div>
                    <div>
                      <dt className="text-[#D6CBB8]">Sai số TB</dt>
                      <dd className="font-bold">{pidRun.metrics.meanAbsError.toFixed(3)}</dd>
                    </div>
                    <div>
                      <dt className="text-[#D6CBB8]">Vượt quá</dt>
                      <dd className="font-bold">{pidRun.metrics.overshoot.toFixed(2)}</dd>
                    </div>
                    <div>
                      <dt className="text-[#D6CBB8]">Ổn định sau</dt>
                      <dd className="font-bold">{pidRun.metrics.settleTime === null ? '—' : `${pidRun.metrics.settleTime.toFixed(1)}s`}</dd>
                    </div>
                  </dl>
                )}
                {resultStatus === 'WIN' && hasNext && (
                  <button
                    type="button"
                    onClick={onNext}
                    className="mt-3 min-h-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#F4B942] px-4 font-code text-sm font-black text-[#2B1B10] shadow-md hover:brightness-110 focus-visible:outline-2 focus-visible:outline-[#FFF8E7]"
                  >
                    Màn tiếp theo →
                  </button>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: lesson + code */}
        <section aria-label="Bài học và câu thần chú" className="flex min-w-0 flex-col gap-3">
          <details open className="group rounded-2xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 p-3">
            <summary className="flex min-h-[32px] cursor-pointer items-center gap-2 font-fantasy text-sm font-bold text-[#F7C95C]">
              Bài học · {chapter.fantasy}
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-[#FFF8E7]">{level.lesson}</p>
          </details>

          <div className="flex min-h-[260px] flex-col overflow-hidden rounded-2xl border-2 border-[#C88F2B] bg-[#0B0F17]">
            <div className="flex items-center justify-between border-b border-[#263248] px-3 py-1.5">
              <span className="font-code text-[11px] font-bold text-[#D6CBB8]">cau_than_chu.py · Python</span>
              <span className="font-code text-[10px] text-[#8294AC]">Ctrl+Enter để chạy</span>
            </div>
            <div className="h-[280px] sm:h-[320px]">
              <CodeEditor
                value={code}
                onChange={(v) => {
                  setCode(v);
                  onCodeChange(v);
                }}
                onSubmitShortcut={handleRun}
                disabled={busy}
                focusTrigger={focusTrigger}
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRun}
              disabled={busy}
              className="min-h-[48px] flex-1 cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#F4B942] px-5 font-code text-sm font-black tracking-wide text-[#2B1B10] shadow-[0_6px_16px_rgba(0,0,0,0.4)] transition hover:brightness-110 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-[#FFF8E7] disabled:cursor-not-allowed disabled:opacity-55"
            >
              {busy ? 'Đang chạy…' : '▶ Chạy'}
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/70 bg-[#131A26] px-4 font-code text-xs font-bold text-[#FFF8E7] hover:border-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
            >
              Về vị trí đầu
            </button>
            <button
              type="button"
              onClick={() => setShowHint((v) => !v)}
              aria-expanded={showHint}
              className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/70 bg-[#131A26] px-4 font-code text-xs font-bold text-[#F7C95C] hover:border-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
            >
              Gợi ý
            </button>
            <button
              type="button"
              onClick={handleRestoreStarter}
              disabled={busy}
              className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B]/40 bg-[#131A26] px-3 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#B53024] focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:opacity-50"
            >
              Code mẫu ban đầu
            </button>
          </div>
          {showHint && (
            <p className="rounded-xl border-2 border-[#F7C95C]/60 bg-[#2A2210]/90 p-3 text-sm text-[#FFF8E7]" role="note">
              {level.hint}
            </p>
          )}

          {level.kind === 'grid' ? (
            <div className="rounded-2xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 p-3">
              <h2 className="font-fantasy text-sm font-bold text-[#F7C95C]">Câu thần chú điều khiển cỗ xe</h2>
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {level.commands.map((c) => {
                  const d = COMMAND_DOCS[c];
                  return (
                    <li key={c} className="rounded-lg bg-[#131A26] px-2.5 py-1.5">
                      <code className="font-code text-xs font-bold text-[#7DD3FC]">{d.name}</code>
                      <span className="ml-1.5 text-[11px] font-semibold text-[#F7C95C]">{d.fantasy}</span>
                      <p className="text-[11px] leading-snug text-[#D6CBB8]">{d.desc}</p>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11px] text-[#D6CBB8]">
                ★ Qua màn · ★ Dùng đúng kiến thức bài · ★ Code gọn (≤ {level.targetLines} dòng)
              </p>
            </div>
          ) : (
            <div className="rounded-2xl border-2 border-[#C88F2B]/70 bg-[#1E2538]/92 p-3 text-[12px] leading-relaxed text-[#D6CBB8]">
              <h2 className="font-fantasy text-sm font-bold text-[#F7C95C]">Dây Cương Phép Thuật</h2>
              <p className="mt-1">
                Mỗi 0,05 giây, cỗ xe gọi hàm <code className="font-code text-[#7DD3FC]">dieu_khien(sai_so, tong_sai_so, toc_do_sai_so)</code> của bạn.
                Số bạn return là lực ghì cương (bị giới hạn trong ±3 đến ±4).
              </p>
              <ul className="mt-1 list-disc pl-5">
                <li><b className="text-[#FFF8E7]">sai_so</b>: còn cách đích bao xa (hoặc lệch khỏi tâm Đường Rune).</li>
                <li><b className="text-[#FFF8E7]">tong_sai_so</b>: sai số cộng dồn theo thời gian (dùng cho KI).</li>
                <li><b className="text-[#FFF8E7]">toc_do_sai_so</b>: sai số đang thay đổi nhanh cỡ nào (dùng cho KD).</li>
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
