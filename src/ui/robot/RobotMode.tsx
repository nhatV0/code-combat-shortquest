import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import { assetUrl, type AssetKey } from '../../render/assetManifest';
import { ROBOT_CHAPTERS, ROBOT_LEVELS } from '../../data/robot/robotLevels';
import type { CodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import {
  getRobotTotals,
  isRobotLevelUnlocked,
  persistRobotSave,
  recordRobotResult,
  saveRobotDraft,
  type RobotSaveV1,
} from '../../engine/robot/robotProgress';
import { RobotLevelScreen } from './RobotLevelScreen';
import { soundFx } from '../../audio/soundFx';
import { GemButton, Icon, TabButton, cssAssetUrl } from './robotIcons';

interface RobotModeProps {
  runner: CodeRunnerAdapter | null;
  save: RobotSaveV1;
  onSaveChange: (next: RobotSaveV1) => void;
  reducedMotion: boolean;
  muted: boolean;
  onToggleMute: () => void;
  onGoHome: () => void;
}

const LEGEND: { assets: AssetKey[]; fantasy: string; robot: string }[] = [
  { assets: ['robotCarriageSide'], fantasy: 'Cỗ Xe Ma Thuật', robot: 'Robot' },
  { assets: ['robotCrystalEye'], fantasy: 'Mắt Pha Lê', robot: 'Cảm biến' },
  { assets: [], fantasy: 'Đá Dò Rune', robot: 'Dò line' },
  { assets: ['robotMazeScroll', 'robotCompass'], fantasy: 'Bản Đồ · La Bàn', robot: 'Mê cung' },
  { assets: ['robotReins'], fantasy: 'Dây Cương', robot: 'PID' },
];

const CHAPTER_ART: Record<number, AssetKey> = {
  1: 'robotCarriageSide',
  2: 'robotManaCrystal',
  3: 'robotCrystalEye',
  4: 'robotCompass',
  5: 'robotMazeScroll',
  6: 'robotReins',
};

export function RobotMode({ runner, save, onSaveChange, reducedMotion, muted, onToggleMute, onGoHome }: RobotModeProps) {
  const [activeId, setActiveId] = useState<string | null>(() => {
    const id = new URLSearchParams(window.location.search).get('robotLevel');
    return id && ROBOT_LEVELS.some((l) => l.id === id) ? id : null;
  });
  const totals = getRobotTotals(save);

  const update = useCallback(
    (next: RobotSaveV1) => {
      persistRobotSave(next);
      onSaveChange(next);
    },
    [onSaveChange]
  );

  const activeIdx = activeId ? ROBOT_LEVELS.findIndex((l) => l.id === activeId) : -1;
  const active = activeIdx >= 0 ? ROBOT_LEVELS[activeIdx] : null;

  const nextUnlockedId = useMemo(
    () => ROBOT_LEVELS.find((l) => isRobotLevelUnlocked(save, l.id) && (save.levels[l.id]?.stars ?? 0) === 0)?.id ?? null,
    [save]
  );

  if (active) {
    const next = ROBOT_LEVELS[activeIdx + 1];
    return (
      <RobotLevelScreen
        key={active.id}
        level={active}
        levelNumber={activeIdx + 1}
        initialCode={save.levels[active.id]?.code || active.starterCode}
        bestStars={save.levels[active.id]?.stars ?? 0}
        runner={runner}
        reducedMotion={reducedMotion}
        hasNext={Boolean(next)}
        onBack={() => setActiveId(null)}
        onNext={() => next && setActiveId(next.id)}
        onCodeChange={(code) => update(saveRobotDraft(save, active.id, code))}
        onResult={(stars, code) => update(recordRobotResult(save, active.id, stars, code))}
      />
    );
  }

  return (
    <div className="relative min-h-[100dvh] w-full overflow-x-clip bg-[#0F172A] text-[#FFF8E7]" style={{ '--robot-frame': cssAssetUrl('uiPanelSquareCard'), '--robot-frame-lg': cssAssetUrl('uiPanelModalLg'), '--robot-bar': cssAssetUrl('uiBoxWideBar') } as CSSProperties}>
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url(${assetUrl('robotAcademyBg')})` }}
        aria-hidden="true"
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0F172A]/55 via-[#0F172A]/35 to-[#0F172A]/80" aria-hidden="true" />

      <header className="relative z-20 flex flex-wrap items-center gap-2 p-3 sm:p-4">
        <GemButton gem="blue" label="Về Thành phố" showLabel={false} onClick={onGoHome} icon={<Icon name="back" className="h-5 w-5" />} />
        <div className="robot-bar flex min-w-0 flex-1 items-center gap-2.5">
          <img src={assetUrl('robotCarriageSide')} alt="" className="h-10 w-12 shrink-0 object-contain" />
          <div className="min-w-0">
            <h1 className="font-fantasy truncate text-sm font-bold sm:text-lg">Học Viện Cỗ Xe Ma Thuật</h1>
            <p className="truncate font-code text-[11px] font-bold text-[#F7C95C]">
              Robot · Python · {totals.cleared}/{totals.total} màn · {totals.stars}/{totals.maxStars} ★
            </p>
          </div>
        </div>
        <GemButton
          gem={muted ? 'red' : 'green'}
          label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          showLabel={false}
          pressed={!muted}
          onClick={onToggleMute}
          icon={<Icon name={muted ? 'soundOff' : 'soundOn'} className="h-5 w-5" />}
        />
      </header>

      <main className="relative z-10 mx-auto flex max-w-[1200px] flex-col gap-4 px-3 pb-10 sm:px-4">
        {/* Picture legend: fantasy object = robotics part */}
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-5 [&>li:last-child:nth-child(odd)]:col-span-2 sm:[&>li:last-child:nth-child(odd)]:col-span-1" aria-label="Chú giải: đồ vật phép thuật ứng với bộ phận robot">
          {LEGEND.map((it) => (
            <li
              key={it.robot}
              className="robot-frame flex items-center gap-2"
              title={`${it.fantasy} = ${it.robot}`}
            >
              <span className="flex shrink-0 -space-x-2">
                {it.assets.length === 0 && (
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0B0F17]">
                    <Icon name="rune" className="h-9 w-9" />
                  </span>
                )}
                {it.assets.map((a) => (
                  <img key={a} src={assetUrl(a)} alt="" className="h-11 w-11 object-contain" draggable={false} />
                ))}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[11px] font-semibold text-[#F7C95C]">{it.fantasy}</span>
                <span className="flex items-center gap-1 font-code text-xs font-black text-[#FFF8E7]">
                  <span className="text-[#7DD3FC]">=</span> {it.robot}
                </span>
              </span>
            </li>
          ))}
        </ul>

        {ROBOT_CHAPTERS.map((ch) => {
          const levels = ROBOT_LEVELS.filter((l) => l.chapter === ch.id);
          const chStars = levels.reduce((a, l) => a + (save.levels[l.id]?.stars ?? 0), 0);
          return (
            <section key={ch.id} aria-labelledby={`robot-ch-${ch.id}`} className="robot-frame-lg p-1 sm:p-2">
              <div className="flex items-center gap-3">
                <img src={assetUrl(CHAPTER_ART[ch.id])} alt="" className="h-12 w-12 shrink-0 object-contain" />
                <div className="min-w-0 flex-1">
                  <h2 id={`robot-ch-${ch.id}`} className="font-fantasy text-sm font-bold sm:text-base">
                    {ch.title}
                  </h2>
                  <p className="font-code text-[11px] font-bold text-[#F7C95C]">
                    <span className="text-[#7DD3FC]">{ch.subtitle}</span>
                  </p>
                </div>
                <span className="shrink-0 rounded-lg bg-[#131A26] px-2 py-1 font-code text-[11px] font-bold text-[#FFF8E7]">
                  {chStars}/{levels.length * 3} ★
                </span>
              </div>
              <ol className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {levels.map((l) => {
                  const n = ROBOT_LEVELS.indexOf(l) + 1;
                  const unlocked = isRobotLevelUnlocked(save, l.id);
                  const stars = save.levels[l.id]?.stars ?? 0;
                  const isNext = l.id === nextUnlockedId;
                  return (
                    <li key={l.id}>
                      <button
                        type="button"
                        disabled={!unlocked}
                        onClick={() => {
                          soundFx.playBuildingEnter();
                          setActiveId(l.id);
                        }}
                        className={`robot-bar flex min-h-[64px] w-full cursor-pointer items-center gap-2.5 text-left transition hover:brightness-115 focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed disabled:opacity-45 ${
                          isNext ? 'drop-shadow-[0_0_10px_rgba(247,201,92,0.85)] brightness-110' : ''
                        }`}
                      >
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-[#C88F2B] bg-[#0B0F17] font-code text-sm font-black text-[#F7C95C]">
                          {unlocked ? (
                            n
                          ) : (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-label="Đang khóa">
                              <rect x="5" y="11" width="14" height="10" rx="2" />
                              <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                            </svg>
                          )}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-bold">{l.title}</span>
                          <span className="flex items-center gap-0.5" aria-label={`${stars} trên 3 sao`}>
                            {[0, 1, 2].map((i) => (
                              <img key={i} src={assetUrl(i < stars ? 'iconStarFilled' : 'iconStarEmpty')} alt="" className="h-4 w-4 object-contain" />
                            ))}
                            {l.kind === 'pid' && <span className="ml-1 font-code text-[10px] font-bold text-[#7DD3FC]">PID</span>}
                          </span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>
          );
        })}

        <div className="flex flex-wrap items-center gap-2">
          <TabButton active={save.unlockAll} onClick={() => update({ ...save, unlockAll: !save.unlockAll })} label="Dành cho giáo viên" className="min-h-[44px] px-5">
            <Icon name="key" className="h-4 w-4" />
            {save.unlockAll ? 'GV: đã mở hết' : 'GV: mở hết màn'}
          </TabButton>
        </div>
      </main>
    </div>
  );
}
