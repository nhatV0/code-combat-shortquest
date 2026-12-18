import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { CodeEditor } from '../CodeEditor';
import { assetUrl, type AssetKey } from '../../render/assetManifest';
import { COMMAND_DOCS, ROBOT_CHAPTERS } from '../../data/robot/robotLevels';
import type { CodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { runRobotLevel } from '../../engine/robot/robotSim';
import { PID_LABS, runPidLab } from '../../engine/robot/pidSim';
import type { PidLabKind, PidRunResult, RobotLevel, RobotLevelRun, RobotWinRule } from '../../engine/robot/robotTypes';
import { AssetIcon, CommandIcon, GemButton, Icon, TabButton, commandSnippet, cssAssetUrl } from './robotIcons';
import { FantasyButton } from '../tower/FantasyUiKit';
import { BlockEditor } from './BlockEditor';
import { blocksSupported, blocksToPython, pythonToBlocks, structuralKinds, type Block } from '../../engine/robot/blocks';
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

const EDIT_MODE_KEY = 'codecombat_robot_editmode';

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
  const [insertReq, setInsertReq] = useState<{
    text: string;
    id: number;
  } | null>(null);
  const canBlocks = level.kind === 'grid' && blocksSupported(level.solution);
  const [blocks, setBlocks] = useState<Block[] | null>(() => (canBlocks ? pythonToBlocks(initialCode) : null));
  const [editMode, setEditMode] = useState<'blocks' | 'code'>(() => {
    if (!canBlocks || !blocks) return 'code';
    const saved = localStorage.getItem(EDIT_MODE_KEY);
    return saved === 'code' || saved === 'blocks' ? saved : level.chapter <= 4 ? 'blocks' : 'code';
  });
  const [modeNotice, setModeNotice] = useState(false);
  const blockKinds = useMemo(() => structuralKinds(level.solution), [level.solution]);
  const lineBlocks = useMemo(() => (blocks ? blocksToPython(blocks).lineBlocks : []), [blocks]);

  const applyBlocks = (next: Block[]) => {
    setBlocks(next);
    const py = blocksToPython(next).code;
    setCode(py);
    onCodeChange(py);
  };

  const switchMode = (mode: 'blocks' | 'code') => {
    if (mode === editMode) return;
    if (mode === 'blocks') {
      const parsed = pythonToBlocks(code);
      if (!parsed) {
        setModeNotice(true);
        window.setTimeout(() => setModeNotice(false), 4000);
        return;
      }
      setBlocks(parsed);
    }
    setModeNotice(false);
    setEditMode(mode);
    localStorage.setItem(EDIT_MODE_KEY, mode);
  };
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
    phase.kind === 'PLAYING' || phase.kind === 'DONE' ? (phase.grid ? phase.grid.run.frames.length : (phase.pid?.samples.length ?? 0)) : 0;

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
    [code, onResult],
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
    if (canBlocks) setBlocks(pythonToBlocks(level.starterCode));
    setCode(level.starterCode);
    onCodeChange(level.starterCode);
    setFocusTrigger((n) => n + 1);
    handleReset();
  };

  const busy = phase.kind === 'RUNNING' || phase.kind === 'PLAYING';
  const result = phase.kind === 'DONE' ? (phase.grid ?? phase.pid) : null;
  const resultStatus = phase.kind === 'DONE' ? (phase.grid ? phase.grid.status : phase.pid!.status) : null;
  const resultStars = phase.kind === 'DONE' ? (phase.grid ? phase.grid.stars : phase.pid!.stars) : 0;
  const resultMessage = phase.kind === 'DONE' ? (phase.grid ? phase.grid.run.message : phase.pid!.message) : '';
  const errorLine = phase.kind === 'DONE' ? (phase.grid ? phase.grid.run.errorLine : phase.pid!.errorLine) : undefined;
  const gridRun = phase.kind === 'PLAYING' || phase.kind === 'DONE' ? phase.grid : undefined;
  const pidRun = phase.kind === 'PLAYING' || phase.kind === 'DONE' ? phase.pid : undefined;
  const currentLine = gridRun ? gridRun.run.frames[Math.min(playhead, gridRun.run.frames.length - 1)]?.line : undefined;
  const shownWorld = level.kind === 'grid' ? level.worlds[gridRun ? gridRun.worldIndex : 0] : null;

  const goals = level.kind === 'grid' ? goalChips(level.win) : [];
  const starChecks = buildStarChecks(level, gridRun, pidRun, resultStatus);

  return (
    <div
      className="relative min-h-[100dvh] w-full bg-[#0F172A] text-[#FFF8E7]"
      style={
        {
          '--robot-frame': cssAssetUrl('uiPanelSquareCard'),
          '--robot-frame-lg': cssAssetUrl('uiPanelModalLg'),
          '--robot-bar': cssAssetUrl('uiBoxWideBar'),
        } as CSSProperties
      }
    >
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-25"
        style={{ backgroundImage: `url(${assetUrl('robotAcademyBg')})` }}
        aria-hidden="true"
      />
      {/* Header */}
      <header className="sticky top-0 z-30 flex flex-wrap items-center gap-2 border-b-2 border-[#C88F2B] bg-[#1E2538]/95 px-3 py-2 backdrop-blur-xs sm:px-4">
        <GemButton gem="blue" label="Về bản đồ bài" showLabel={false} onClick={onBack} icon={<Icon name="map" className="h-5 w-5" />} />
        <img src={assetUrl(CHAPTER_ICON[level.chapter])} alt="" className="h-9 w-9 object-contain" />
        <div className="min-w-0 flex-1">
          <div className="font-code text-[11px] font-bold text-[#F7C95C]">{chapter.title}</div>
          <h1 className="font-fantasy truncate text-sm font-bold sm:text-base">
            {levelNumber}. {level.title}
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
          {/* Mission: goal pictures + one short line */}
          <div className="flex flex-wrap items-center gap-2 robot-frame p-1">
            {goals.map((g) => (
              <span
                key={g.key}
                title={g.label}
                className="flex items-center gap-1.5 rounded-xl border-2 border-[#C88F2B]/60 bg-[#131A26] px-2 py-1 font-code text-[11px] font-bold text-[#FFF8E7]"
              >
                {g.icon}
                {g.label}
              </span>
            ))}
            {level.kind === 'pid' && (
              <span className="flex items-center gap-1.5 rounded-xl border-2 border-[#C88F2B]/60 bg-[#131A26] px-2 py-1 font-code text-[11px] font-bold">
                <AssetIcon asset="robotReins" className="h-6 w-6" />
                PID
              </span>
            )}
            <p className="min-w-[12rem] flex-1 text-sm font-semibold text-[#FFF8E7]">{level.brief}</p>
            {level.kind === 'grid' && level.worlds.length > 1 && (
              <span
                className="flex items-center gap-1 rounded-xl bg-[#131A26] px-2 py-1 text-[#7DD3FC]"
                title={`Code được thử trên ${level.worlds.length} bản đồ`}
                aria-label={`Code được thử trên ${level.worlds.length} bản đồ${gridRun ? `, đang xem bản đồ ${gridRun.worldIndex + 1}` : ''}`}
              >
                <Icon name="map" className="h-4 w-4" />
                {level.worlds.map((_, i) => (
                  <span
                    key={i}
                    className={`flex h-5 w-5 items-center justify-center rounded-md border font-code text-[10px] font-black ${
                      gridRun && gridRun.worldIndex === i ? 'border-[#F7C95C] bg-[#F7C95C] text-[#2B1B10]' : 'border-[#7DD3FC]/60'
                    }`}
                  >
                    {i + 1}
                  </span>
                ))}
              </span>
            )}
          </div>

          <div className="robot-frame-lg">
            {level.kind === 'grid' && shownWorld && (
              <RobotGridBoard world={shownWorld} frames={gridRun?.run.frames ?? []} playhead={playhead} stepMs={stepMs} />
            )}
            {level.kind === 'pid' && <PidLabView lab={level.lab} samples={pidRun?.samples ?? []} playhead={playhead} />}
          </div>

          {/* Playback controls */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[#D6CBB8]" title="Tốc độ phát lại" aria-label="Tốc độ phát lại">
              <Icon name="speed" className="h-5 w-5" />
            </span>
            {SPEEDS.map((s, i) => (
              <TabButton key={s.label} active={speedIdx === i} disabled={busy} onClick={() => setSpeedIdx(i)} label={`Tốc độ ${s.label}`}>
                {s.label}
              </TabButton>
            ))}
            {phase.kind === 'PLAYING' && (
              <GemButton
                gem="purple"
                label="Bỏ qua"
                showLabel={false}
                size="h-10 w-10"
                onClick={handleSkip}
                icon={<Icon name="skip" className="h-4 w-4" />}
              />
            )}
            {currentLine !== undefined && currentLine > 0 && (
              <span
                className="flex items-center gap-1 rounded-md bg-[#135D96] px-2 py-1 font-code text-[11px] font-bold text-white"
                aria-live="polite"
                aria-label={`Đang chạy dòng ${currentLine}`}
              >
                <Icon name="play" className="h-3 w-3" />
                dòng {currentLine}
              </span>
            )}
          </div>

          {/* Result */}
          <div aria-live="polite">
            {phase.kind === 'RUNNING' && (
              <div className="robot-frame flex items-center gap-2 p-1 font-code text-sm text-[#7DD3FC]">
                <AssetIcon asset="robotCarriageSide" className="h-7 w-9 animate-pulse" />
                Đang chạy…
              </div>
            )}
            {result && resultStatus && (
              <div
                className={`robot-frame p-1 shadow-[inset_0_0_0_9999px] ${
                  resultStatus === 'WIN' ? 'shadow-[#34D399]/10' : resultStatus === 'FAIL' ? 'shadow-[#FBBF24]/10' : 'shadow-[#F43F5E]/12'
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  {resultStatus === 'WIN' ? (
                    <AssetIcon asset="iconTrophy" className="h-9 w-9" />
                  ) : (
                    <span
                      className={`flex h-9 w-9 items-center justify-center rounded-full ${resultStatus === 'FAIL' ? 'bg-[#FBBF24] text-[#2B1B10]' : 'bg-[#F43F5E] text-white'}`}
                    >
                      <Icon name={resultStatus === 'FAIL' ? 'reset' : 'cross'} className="h-5 w-5" />
                    </span>
                  )}
                  <strong className="font-fantasy text-base">
                    {resultStatus === 'WIN' ? 'Hoàn thành!' : resultStatus === 'FAIL' ? 'Chưa đạt' : 'Lỗi code'}
                  </strong>
                  {resultStatus === 'WIN' && (
                    <span className="flex items-center gap-0.5" aria-label={`${resultStars} sao`}>
                      {[0, 1, 2].map((i) => (
                        <img
                          key={i}
                          src={assetUrl(i < resultStars ? 'iconStarFilled' : 'iconStarEmpty')}
                          alt=""
                          className="h-6 w-6 object-contain"
                        />
                      ))}
                    </span>
                  )}
                  {errorLine ? (
                    <span className="rounded-md bg-[#F43F5E] px-2 py-0.5 font-code text-[11px] font-bold text-white">dòng {errorLine}</span>
                  ) : null}
                </div>
                <p className="mt-1 text-sm text-[#FFF8E7]">{resultMessage}</p>
                {resultStatus === 'WIN' && <StarChecklist checks={starChecks} />}
                {pidRun && (
                  <dl className="mt-2 grid grid-cols-2 gap-2 font-code text-[11px] sm:grid-cols-4">
                    <Metric
                      icon={<Icon name="target" className="h-4 w-4" />}
                      label="Sai số cuối"
                      value={pidRun.metrics.finalError.toFixed(3)}
                    />
                    <Metric
                      icon={<Icon name="sigma" className="h-4 w-4" />}
                      label="Sai số TB"
                      value={pidRun.metrics.meanAbsError.toFixed(3)}
                    />
                    <Metric icon={<Icon name="bolt" className="h-4 w-4" />} label="Vượt quá" value={pidRun.metrics.overshoot.toFixed(2)} />
                    <Metric
                      icon={<Icon name="clock" className="h-4 w-4" />}
                      label="Ổn định"
                      value={pidRun.metrics.settleTime === null ? '—' : `${pidRun.metrics.settleTime.toFixed(1)}s`}
                    />
                  </dl>
                )}
                {resultStatus === 'WIN' && hasNext && (
                  <FantasyButton variant="gold" onClick={onNext} className="mt-3 min-h-[52px] px-7">
                    Màn tiếp
                    <Icon name="play" className="h-4 w-4" />
                  </FantasyButton>
                )}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT: code + command buttons */}
        <section aria-label="Bài học và câu thần chú" className="flex min-w-0 flex-col gap-3">
          <details className="group robot-frame p-1">
            <summary className="flex min-h-[32px] cursor-pointer list-none items-center gap-2 font-fantasy text-sm font-bold text-[#F7C95C]">
              <Icon name="book" className="h-5 w-5" />
              Bài học
              <span className="ml-auto font-code text-[11px] text-[#D6CBB8] group-open:hidden">bấm để mở</span>
            </summary>
            <p className="mt-2 text-sm leading-relaxed text-[#FFF8E7]">{level.lesson}</p>
          </details>

          <div className="robot-frame-lg flex min-h-[260px] flex-col">
            <div className="flex flex-wrap items-center gap-2 border-b border-[#263248] px-2 pb-2">
              {canBlocks ? (
                <span className="flex gap-1" role="group" aria-label="Kiểu viết code">
                  <TabButton
                    active={editMode === 'blocks'}
                    onClick={() => switchMode('blocks')}
                    disabled={busy}
                    label="Khối lệnh"
                    className="min-h-[38px] px-4"
                  >
                    <Icon name="map" className="h-4 w-4" />
                    Khối
                  </TabButton>
                  <TabButton
                    active={editMode === 'code'}
                    onClick={() => switchMode('code')}
                    disabled={busy}
                    label="Mã Python"
                    className="min-h-[38px] px-4"
                  >
                    <span className="font-black">{'</>'}</span>
                    Mã
                  </TabButton>
                </span>
              ) : (
                <span className="font-code text-[11px] font-bold text-[#D6CBB8]">cau_than_chu.py</span>
              )}
              {editMode === 'code' && (
                <kbd
                  className="ml-auto rounded border border-[#263248] px-1.5 font-code text-[10px] text-[#8294AC]"
                  title="Ctrl+Enter để chạy"
                >
                  Ctrl+↵
                </kbd>
              )}
            </div>
            {modeNotice && (
              <p
                className="mt-2 flex items-center gap-1.5 rounded-md bg-[#2A2210] px-2 py-1 font-code text-[11px] font-bold text-[#FDE68A]"
                role="status"
              >
                <Icon name="cross" className="h-3.5 w-3.5" />
                Code này có lệnh chưa đổi được thành khối
              </p>
            )}
            {editMode === 'blocks' && blocks && level.kind === 'grid' ? (
              <div className="pt-2">
                <BlockEditor
                  blocks={blocks}
                  onChange={applyBlocks}
                  commands={level.commands}
                  kinds={blockKinds}
                  activeBlockId={currentLine ? lineBlocks[currentLine - 1] : undefined}
                  disabled={busy}
                />
              </div>
            ) : (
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
                  insertRequest={insertReq}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <FantasyButton
              variant="gold"
              onClick={handleRun}
              disabled={busy}
              title="Chạy (Ctrl+Enter)"
              className="min-h-[60px] flex-1 text-base sm:text-base"
            >
              <Icon name="play" className="h-5 w-5" />
              {busy ? 'Đang chạy…' : 'Chạy'}
            </FantasyButton>
            <GemButton gem="green" label="Làm lại" onClick={handleReset} icon={<Icon name="reset" className="h-5 w-5" />} />
            <GemButton
              gem="blue"
              label="Gợi ý"
              pressed={showHint}
              onClick={() => setShowHint((v) => !v)}
              icon={<span className="text-lg font-black leading-none">?</span>}
            />
            <GemButton
              gem="red"
              label="Code gốc"
              disabled={busy}
              onClick={handleRestoreStarter}
              icon={<Icon name="restore" className="h-5 w-5" />}
            />
          </div>
          {showHint && (
            <p className="flex gap-2 rounded-xl border-2 border-[#F7C95C]/60 bg-[#2A2210]/90 p-3 text-sm text-[#FFF8E7]" role="note">
              <AssetIcon asset="iconHint" className="h-6 w-6 shrink-0" />
              {level.hint}
            </p>
          )}

          {level.kind === 'grid' ? (
            <div className="robot-frame p-1">
              {editMode === 'code' && (
                <>
                  <h2 className="flex items-center gap-2 font-fantasy text-sm font-bold text-[#F7C95C]">
                    <Icon name="plus" className="h-4 w-4" />
                    Bấm để thêm lệnh
                  </h2>
                  <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-3">
                    {level.commands.map((c) => {
                      const d = COMMAND_DOCS[c];
                      return (
                        <li key={c}>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              setInsertReq({
                                text: commandSnippet(c),
                                id: Date.now(),
                              })
                            }
                            title={`${d.fantasy}: ${d.desc}`}
                            aria-label={`Thêm lệnh ${d.name}. ${d.fantasy}: ${d.desc}`}
                            className="robot-bar flex min-h-[52px] w-full cursor-pointer items-center gap-2 text-left transition hover:brightness-125 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <CommandIcon command={c} />
                            <span className="min-w-0">
                              <code className="block truncate font-code text-xs font-bold text-[#7DD3FC]">{d.name}</code>
                              <span className="block truncate text-[10px] font-semibold text-[#F7C95C]">{d.fantasy}</span>
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
              <div className="mt-2 flex flex-wrap items-center gap-1.5" aria-label="Cách nhận 3 sao">
                <StarRule icon={<AssetIcon asset="robotPortalGate" className="h-5 w-5" />} text="Qua màn" />
                <StarRule icon={<Icon name="book" className="h-4 w-4" />} text={CONCEPT_LABEL[level.concept]} />
                <StarRule icon={<Icon name="scissors" className="h-4 w-4" />} text={`≤ ${level.targetLines} dòng`} />
              </div>
            </div>
          ) : (
            <PidVariables lab={level.lab} />
          )}
        </section>
      </main>
    </div>
  );
}

const CONCEPT_LABEL: Record<string, string> = {
  none: 'Đúng bài',
  for: 'Dùng for',
  'nested-for': 'for lồng',
  def: 'Dùng def',
  while: 'Dùng while',
  if: 'Dùng if',
};

function goalChips(win: RobotWinRule): { key: string; label: string; icon: ReactNode }[] {
  const out: { key: string; label: string; icon: ReactNode }[] = [];
  if (win.collectAll)
    out.push({
      key: 'gem',
      label: 'Nhặt hết',
      icon: <AssetIcon asset="robotManaCrystal" className="h-6 w-6" />,
    });
  if (win.defeatAll)
    out.push({
      key: 'mon',
      label: 'Hạ hết quái',
      icon: <AssetIcon asset="robotSlime" className="h-6 w-6" />,
    });
  if (win.stayOnLine)
    out.push({
      key: 'line',
      label: 'Bám rune',
      icon: <Icon name="rune" className="h-6 w-6" />,
    });
  if (win.shortestPath)
    out.push({
      key: 'bfs',
      label: 'Đường ngắn nhất',
      icon: <Icon name="bolt" className="h-5 w-5 text-[#F7C95C]" />,
    });
  if (win.reachGoal)
    out.push({
      key: 'goal',
      label: 'Tới cổng',
      icon: <AssetIcon asset="robotPortalGate" className="h-6 w-6" />,
    });
  return out;
}

type StarCheck = { key: string; ok: boolean; icon: ReactNode; label: string };

function buildStarChecks(
  level: RobotLevel,
  gridRun: RobotLevelRun | undefined,
  pidRun: PidRunResult | undefined,
  status: string | null,
): StarCheck[] {
  const win = status === 'WIN';
  if (level.kind === 'grid' && gridRun) {
    return [
      {
        key: 'win',
        ok: win,
        icon: <AssetIcon asset="robotPortalGate" className="h-5 w-5" />,
        label: 'Qua màn',
      },
      {
        key: 'concept',
        ok: gridRun.conceptUsed,
        icon: <Icon name="book" className="h-4 w-4" />,
        label: CONCEPT_LABEL[level.concept],
      },
      {
        key: 'lines',
        ok: gridRun.codeLines <= level.targetLines,
        icon: <Icon name="scissors" className="h-4 w-4" />,
        label: `${gridRun.codeLines}/${level.targetLines} dòng`,
      },
    ];
  }
  if (level.kind === 'pid' && pidRun) {
    const m = pidRun.metrics;
    if (level.lab === 'line-pid') {
      return [
        {
          key: 'win',
          ok: win,
          icon: <Icon name="rune" className="h-5 w-5" />,
          label: 'Không lệch rune',
        },
        {
          key: 'm2',
          ok: m.meanAbsError < 0.095,
          icon: <Icon name="sigma" className="h-4 w-4" />,
          label: 'TB < 0.095',
        },
        {
          key: 'm3',
          ok: m.meanAbsError < 0.07,
          icon: <Icon name="sigma" className="h-4 w-4" />,
          label: 'TB < 0.07',
        },
      ];
    }
    const half = PID_LABS[level.lab].duration / 2;
    return [
      {
        key: 'win',
        ok: win,
        icon: <Icon name="target" className="h-4 w-4" />,
        label: 'Dừng ở đích',
      },
      {
        key: 'fast',
        ok: m.settleTime !== null && m.settleTime <= half,
        icon: <Icon name="clock" className="h-4 w-4" />,
        label: `≤ ${half}s`,
      },
      {
        key: 'over',
        ok: m.overshoot <= 0.2,
        icon: <Icon name="bolt" className="h-4 w-4" />,
        label: 'Vượt ≤ 0.2',
      },
    ];
  }
  return [];
}

function StarChecklist({ checks }: { checks: StarCheck[] }) {
  if (!checks.length) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-1.5">
      {checks.map((c) => (
        <li
          key={c.key}
          className={`flex items-center gap-1.5 rounded-lg border-2 px-2 py-1 font-code text-[11px] font-bold ${
            c.ok ? 'border-[#34D399]/70 bg-[#34D399]/10 text-[#A7F3D0]' : 'border-[#FBBF24]/60 bg-[#FBBF24]/10 text-[#FDE68A]'
          }`}
          aria-label={`${c.label}: ${c.ok ? 'đạt' : 'chưa đạt'}`}
        >
          <img src={assetUrl(c.ok ? 'iconStarFilled' : 'iconStarEmpty')} alt="" className="h-4 w-4 object-contain" />
          {c.icon}
          {c.label}
          <Icon name={c.ok ? 'check' : 'cross'} className="h-3.5 w-3.5" />
        </li>
      ))}
    </ul>
  );
}

function StarRule({ icon, text }: { icon: ReactNode; text: string }) {
  return (
    <span className="flex items-center gap-1 rounded-lg bg-[#131A26] px-2 py-1 font-code text-[11px] font-bold text-[#D6CBB8]">
      <img src={assetUrl('iconStarFilled')} alt="" className="h-4 w-4 object-contain" />
      {icon}
      {text}
    </span>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-1.5 rounded-lg bg-[#131A26]/80 px-2 py-1">
      <span className="text-[#7DD3FC]">{icon}</span>
      <div>
        <dt className="text-[10px] text-[#D6CBB8]">{label}</dt>
        <dd className="font-bold">{value}</dd>
      </div>
    </div>
  );
}

function PidVariables({ lab }: { lab: PidLabKind }) {
  const limit = PID_LABS[lab].outputLimit;
  const vars = [
    {
      k: 'P',
      color: 'bg-[#7DD3FC] text-[#0B0F17]',
      name: 'sai_so',
      icon: <Icon name="target" className="h-5 w-5" />,
      label: 'Còn cách đích',
    },
    {
      k: 'I',
      color: 'bg-[#C084FC] text-[#0B0F17]',
      name: 'tong_sai_so',
      icon: <Icon name="sigma" className="h-5 w-5" />,
      label: 'Cộng dồn',
    },
    {
      k: 'D',
      color: 'bg-[#34D399] text-[#0B0F17]',
      name: 'toc_do_sai_so',
      icon: <Icon name="bolt" className="h-5 w-5" />,
      label: 'Đổi nhanh cỡ nào',
    },
  ];
  return (
    <div className="robot-frame p-1">
      <h2 className="flex items-center gap-2 font-fantasy text-sm font-bold text-[#F7C95C]">
        <AssetIcon asset="robotReins" className="h-7 w-7" />
        Dây Cương Phép Thuật
        <span
          className="ml-auto flex items-center gap-1 rounded-md bg-[#131A26] px-2 py-0.5 font-code text-[10px] text-[#D6CBB8]"
          title="Mỗi 0,05 giây hàm được gọi 1 lần"
        >
          <Icon name="clock" className="h-3.5 w-3.5" />
          0,05s
        </span>
      </h2>
      <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-3">
        {vars.map((v) => (
          <li key={v.k} className="flex items-center gap-2 rounded-xl bg-[#131A26] px-2 py-1.5">
            <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-code text-sm font-black ${v.color}`}>
              {v.k}
            </span>
            <span className="text-[#D6CBB8]">{v.icon}</span>
            <span className="min-w-0">
              <code className="block truncate font-code text-[11px] font-bold text-[#7DD3FC]">{v.name}</code>
              <span className="block truncate text-[10px] font-semibold text-[#F7C95C]">{v.label}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-2 flex items-center gap-1.5 font-code text-[11px] text-[#D6CBB8]">
        <Icon name="speed" className="h-4 w-4 text-[#F7C95C]" />
        return = lực ghì cương (tối đa ±{limit})
      </p>
    </div>
  );
}
