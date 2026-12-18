import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl } from '../../render/assetManifest';
import { getTowerFloor, TOWER_FLOORS } from '../../data/tower';
import { getFloorRelics, TOWER_RELICS } from '../../data/tower/relics';
import {
  getFloorWaypoint,
  TOWER_MAP_WAYPOINTS,
  ZONE_META_V4,
} from '../../data/tower/towerV4Data';
import {
  getFloorProgress,
  getFloorStageStars,
  getFloorTotalStars,
  getTotalTowerStars,
  MAX_TOWER_STARS,
  type TowerProgressSave,
} from '../../engine/saveStorage';
import { FantasyButton, FantasySafeFrame } from './FantasyUiKit';

interface TowerClimbMapViewProps {
  towerSave: TowerProgressSave;
  initialFloor: number;
  muted: boolean;
  reducedMotion: boolean;
  onSelectFloor: (floorNum: number, stage?: 1 | 2 | 3) => void;
  onOpenBag: () => void;
  onToggleTeacherUnlock: () => void;
  onToggleMute: () => void;
  onResetTower: () => void;
  onGoHome: () => void;
  onGoShortQuest: () => void;
}

function StarRow({ count, sizeClass = 'h-3.5 w-3.5' }: { count: number; sizeClass?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${count} trên 3 sao`}>
      {[1, 2, 3].map((n) => (
        <img
          key={n}
          src={assetUrl(n <= count ? 'iconStarFilled' : 'iconStarEmpty')}
          alt=""
          draggable={false}
          className={`${sizeClass} object-contain`}
        />
      ))}
    </span>
  );
}

export function TowerClimbMapView({
  towerSave,
  initialFloor,
  muted,
  reducedMotion,
  onSelectFloor,
  onOpenBag,
  onToggleTeacherUnlock,
  onToggleMute,
  onResetTower,
  onGoHome,
  onGoShortQuest,
}: TowerClimbMapViewProps) {
  const [selectedFloor, setSelectedFloor] = useState<number>(
    Math.max(1, Math.min(13, initialFloor || towerSave.unlockedFloor))
  );
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    setSelectedFloor((prev) => Math.max(1, Math.min(13, prev)));
  }, [towerSave.unlockedFloor]);

  const totalStars = getTotalTowerStars(towerSave);
  const clearedFloors = TOWER_FLOORS.filter((f) => getFloorProgress(towerSave, f.floor).bossDone).length;
  const collectedSet = new Set(towerSave.collectedRelicIds ?? []);

  const activeFloorSpec = getTowerFloor(selectedFloor);
  const activeWp = getFloorWaypoint(selectedFloor);
  const activeProg = getFloorProgress(towerSave, selectedFloor);
  const [s1Stars, s2Stars, s3Stars] = getFloorStageStars(towerSave, selectedFloor);
  const floorStarSum = s1Stars + s2Stars + s3Stars;
  const activeFloorUnlocked =
    towerSave.teacherUnlockAll || selectedFloor <= towerSave.unlockedFloor;
  const activeRelics = getFloorRelics(selectedFloor);

  // Recommend the next unfinished stage inside the selected floor
  const recommendedStage: 1 | 2 | 3 = !activeProg.labDone
    ? 1
    : !activeProg.mobDone
    ? 2
    : !activeProg.bossDone
    ? 3
    : 1;

  const polylinePoints = TOWER_MAP_WAYPOINTS.map((w) => `${w.left},${w.top}`).join(' ');

  return (
    <div className="flex min-h-[100dvh] w-full flex-col bg-[#141A29] text-[#FFF8E7]">
      {/* Top Royal HUD Bar */}
      <header className="sticky top-0 z-30 border-b-2 border-[#C88F2B] bg-[#1E2538]/95 px-3 py-2.5 backdrop-blur-xs sm:px-5">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <FantasyButton variant="wood" onClick={onGoHome}>
              ← Thành phố
            </FantasyButton>
            <div>
              <h1 className="font-fantasy text-sm font-bold tracking-wider text-[#F7C95C] sm:text-base">
                THÁP TÂN THỦ · 13 TẦNG
              </h1>
              <p className="font-code text-[11px] text-[#D6CBB8]">
                Tin học 10 (Bài 16 → 28) · {clearedFloors}/13 Tầng
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            {/* Total Stars Pill */}
            <div
              title={`Tổng sao đã đạt: ${totalStars}/${MAX_TOWER_STARS}`}
              className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#C88F2B]/60 bg-[#151B2B] px-3 font-code text-xs font-bold text-[#F7C95C]"
            >
              <img
                src={assetUrl('iconStarFilled')}
                alt="Sao"
                draggable={false}
                className="h-5 w-5 object-contain"
              />
              <span>
                {totalStars}/{MAX_TOWER_STARS}
              </span>
            </div>

            {/* Relic Bag Button */}
            <FantasyButton variant="wood" onClick={onOpenBag}>
              <img
                src={assetUrl('relicPrismChest')}
                alt="Túi Cổ Ngữ"
                draggable={false}
                className="h-5 w-5 object-contain"
              />
              <span>
                Túi ({towerSave.collectedRelicIds.length}/{TOWER_RELICS.length})
              </span>
            </FantasyButton>

            {/* Teacher Unlock Toggle */}
            <button
              type="button"
              onClick={onToggleTeacherUnlock}
              title="Mở khóa toàn bộ 13 Tầng để trình chiếu hoặc kiểm tra"
              className={`min-h-[44px] cursor-pointer rounded-xl border-2 px-3 font-code text-xs font-bold transition ${
                towerSave.teacherUnlockAll
                  ? 'border-[#F7C95C] bg-[#F4B942] text-[#2B1B10]'
                  : 'border-[#334155] bg-[#151B2B] text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7]'
              }`}
            >
              {towerSave.teacherUnlockAll ? 'GV: MỞ HẾT' : 'Chế độ GV'}
            </button>

            {/* Mute Toggle */}
            <button
              type="button"
              onClick={onToggleMute}
              className="min-h-[44px] min-w-[44px] cursor-pointer rounded-xl border border-[#334155] bg-[#151B2B] px-2.5 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#C88F2B] hover:text-[#FFF8E7]"
            >
              {muted ? 'OFF' : 'SFX'}
            </button>

            {/* Inline 2-step Reset Tower */}
            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="min-h-[44px] cursor-pointer rounded-xl border border-[#334155] bg-[#151B2B] px-2.5 font-code text-xs font-bold text-[#D6CBB8] hover:border-[#FB7185] hover:text-[#FB7185]"
              >
                Reset
              </button>
            ) : (
              <div className="flex items-center gap-1 rounded-xl border border-[#FB7185] bg-[#4C0519] px-2 py-1">
                <button
                  type="button"
                  onClick={() => {
                    onResetTower();
                    setSelectedFloor(1);
                    setConfirmReset(false);
                  }}
                  className="min-h-[44px] cursor-pointer rounded-lg bg-[#FB7185] px-3 font-code text-[11px] font-bold text-[#2B1B10]"
                >
                  Xóa Tháp
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="min-h-[44px] cursor-pointer rounded-lg bg-[#1E2538] px-3 font-code text-[11px] font-bold text-[#FFF8E7]"
                >
                  Hủy
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-3 px-3 py-3 sm:px-5 sm:py-4">
        {/* Graduation Banner */}
        {towerSave.graduated && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border-2 border-[#34D399] bg-[#147249]/25 px-4 py-2.5">
            <div className="flex items-center gap-2.5">
              <img
                src={assetUrl('iconTrophy')}
                alt=""
                draggable={false}
                className="h-9 w-9 object-contain"
              />
              <div>
                <div className="font-fantasy text-sm font-bold text-[#F7C95C]">
                  ĐÃ TỐT NGHIỆP THÁP TÂN THỦ (13/13 TẦNG)
                </div>
                <div className="text-xs text-[#FFF8E7]">
                  Sẵn sàng thử sức Đấu trường ShortQuest hoặc luyện tiếp 117 sao &amp; 26 Cổ Ngữ!
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoShortQuest}
              className="min-h-[44px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#F4B942] px-4 font-code text-xs font-extrabold text-[#2B1B10] transition hover:brightness-105"
            >
              VÀO SHORTQUEST →
            </button>
          </div>
        )}

        {/* Unified Seamless Fantasy Map + Streamlined Floor Command Bar */}
        <div className="flex flex-col">
        {/* Interactive 16:9 Fantasy Tower Climb Map */}
        <section className="fantasy-map-scroll w-full overflow-x-auto rounded-t-2xl border-[3px] border-b-0 border-[#C88F2B] bg-[#1E2538] shadow-[0_18px_48px_rgba(0,0,0,0.62)]">
          <div className="relative aspect-[16/9] min-w-[760px] w-full select-none overflow-hidden">
            {/* Sunlit Fantasy Climb Map Background */}
            <img
              src={assetUrl('towerClimbMapBg')}
              alt="Bản đồ Leo Tháp Tân Thủ 13 Tầng"
              draggable={false}
              className="h-full w-full object-cover"
            />

            {/* Subtle top/bottom vignette for clear HUD readability */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-14 bg-gradient-to-b from-[#141A29]/65 to-transparent" />

            {/* Zone Legend Pills (top-left on map) */}
            <div className="pointer-events-none absolute top-2.5 left-3 z-10 flex flex-wrap gap-1.5">
              {([1, 2, 3, 4] as const).map((z) => {
                const zm = ZONE_META_V4[z];
                return (
                  <span
                    key={z}
                    className="rounded-lg border border-black/25 px-2 py-0.5 font-code text-[10px] font-bold shadow"
                    style={{ backgroundColor: zm.badgeBg, color: zm.badgeText }}
                  >
                    V{z}: {zm.name.split('·')[1]?.trim()}
                  </span>
                );
              })}
            </div>

            {/* Golden Dashed Path Connecting the 13 Locked Waypoints */}
            <svg
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 z-10 h-full w-full"
              aria-hidden="true"
            >
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="rgba(30, 37, 56, 0.72)"
                strokeWidth="1.25"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={polylinePoints}
                fill="none"
                stroke="#F7C95C"
                strokeWidth="0.6"
                strokeDasharray="1.8 1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>

            {/* 13 Interactive Floor Pedestals */}
            {TOWER_MAP_WAYPOINTS.map((wp) => {
              const unlocked = towerSave.teacherUnlockAll || wp.floor <= towerSave.unlockedFloor;
              const prog = getFloorProgress(towerSave, wp.floor);
              const fStars = getFloorTotalStars(towerSave, wp.floor);
              const isSelected = selectedFloor === wp.floor;
              const zm = ZONE_META_V4[wp.zone];

              return (
                <button
                  key={wp.floor}
                  type="button"
                  onClick={() => setSelectedFloor(wp.floor)}
                  onDoubleClick={() => {
                    if (unlocked) onSelectFloor(wp.floor);
                  }}
                  aria-label={`Tầng ${wp.floor}: ${wp.shortName}, ${fStars} trên 9 sao${
                    unlocked ? '' : ', chưa mở khóa'
                  }`}
                  className={`group absolute z-20 flex -translate-x-1/2 -translate-y-1/2 cursor-pointer flex-col items-center focus-visible:outline-2 focus-visible:outline-[#F7C95C] ${
                    isSelected ? 'z-30' : ''
                  }`}
                  style={{ left: `${wp.left}%`, top: `${wp.top}%` }}
                >
                  {/* Circular Pedestal Disc (>=44px tap target) */}
                  <span
                    className={`flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] font-code text-sm font-black shadow-[0_6px_14px_rgba(0,0,0,0.55)] transition-transform group-hover:scale-110 ${
                      isSelected
                        ? 'scale-110 border-[#FFF8E7] ring-4 ring-[#F7C95C]/80'
                        : prog.bossDone
                        ? 'border-[#F7C95C]'
                        : unlocked
                        ? 'border-[#FFF8E7]/90'
                        : 'border-[#64748B] opacity-70 grayscale-[0.4]'
                    }`}
                    style={{
                      backgroundColor: unlocked ? zm.badgeBg : '#1E2538',
                      color: unlocked ? zm.badgeText : '#94A3B8',
                    }}
                  >
                    {wp.floor}
                  </span>

                  {/* Mini Star Count Pill below pedestal */}
                  <span
                    className={`mt-0.5 inline-flex items-center gap-0.5 rounded-full border px-1.5 py-0.5 font-code text-[10px] font-extrabold leading-none shadow ${
                      isSelected
                        ? 'border-[#F7C95C] bg-[#1E2538] text-[#F7C95C]'
                        : 'border-[#C88F2B]/60 bg-[#1E2538]/92 text-[#FFF8E7]'
                    }`}
                  >
                    <img
                      src={assetUrl(fStars > 0 ? 'iconStarFilled' : 'iconStarEmpty')}
                      alt=""
                      draggable={false}
                      className="h-3 w-3 object-contain"
                    />
                    <span>{unlocked ? `${fStars}/9` : 'Khóa'}</span>
                  </span>
                </button>
              );
            })}

            {/* Animated Hero Avatar Medallion walking smoothly via GPU transform only */}
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-30"
              initial={false}
              animate={{ x: `${activeWp.left}%`, y: `${activeWp.top}%` }}
              transition={
                reducedMotion
                  ? { duration: 0.01 }
                  : { type: 'spring', stiffness: 170, damping: 22 }
              }
            >
              <div className="absolute top-0 left-0 flex -translate-x-1/2 -translate-y-[150%] flex-col items-center">
                <div className="flex h-11 w-11 items-center justify-center rounded-full border-[2.5px] border-[#F7C95C] bg-[#1E2538] p-1 shadow-[0_6px_18px_rgba(247,201,92,0.55)]">
                  <img
                    src={assetUrl('heroMageAvatar')}
                    alt=""
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>
                <span className="mt-0.5 whitespace-nowrap rounded-md border border-[#C88F2B] bg-[#1E2538]/95 px-1.5 py-0.5 font-code text-[10px] font-bold text-[#F7C95C] shadow">
                  T{activeWp.floor} · {activeWp.shortName}
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Streamlined Fantasy Floor Command Card — Seamless with Map (Title + Stars + 2 Relics w/ ? Silhouette + CTA) */}
        <FantasySafeFrame
          frameKey="uiPanelModalLg"
          className="-mt-1 text-[#FFF8E7] shadow-[0_14px_34px_rgba(0,0,0,0.6)]"
          contentClassName="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center"
        >
          {/* Left: Floor Name + Stars */}
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <h2 className="font-fantasy text-lg font-extrabold text-[#F7C95C] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)] sm:text-xl">
              Tầng {activeFloorSpec.floor} · {activeFloorSpec.lessonTitle}
            </h2>

            <div className="flex flex-wrap items-center gap-2">
              <StarRow count={Math.min(3, Math.ceil(floorStarSum / 3))} sizeClass="h-5 w-5" />
              <span className="font-code text-xs font-extrabold text-[#EAE0CE]">
                {floorStarSum}/9 ★
              </span>
            </div>
          </div>

          {/* Right: 2 Floor Relic Slots (Locked = Dark Silhouette + ?) + Primary Gold CTA */}
          <div className="flex w-full flex-wrap items-center justify-between gap-3 sm:w-auto sm:justify-end">
            <div className="flex items-center gap-2.5">
              {[activeRelics.mob, activeRelics.boss].map((rel) => {
                const owned = collectedSet.has(rel.id);
                return (
                  <button
                    key={rel.id}
                    type="button"
                    onClick={onOpenBag}
                    title={
                      owned
                        ? `${rel.name} (${rel.tierLabel})`
                        : `Vật phẩm chưa mở khóa · Tầng ${rel.floor} (${
                            rel.source === 'mob' ? 'Chặng 2' : 'Chặng 3'
                          })`
                    }
                    className="relative flex h-13 w-13 cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#0F1524]/85 p-1.5 transition hover:border-[#F7C95C] hover:brightness-115 active:scale-95"
                  >
                    <img
                      src={assetUrl(rel.iconKey)}
                      alt={owned ? rel.name : 'Vật phẩm chưa mở khóa'}
                      draggable={false}
                      className={`h-9 w-9 object-contain transition ${
                        owned
                          ? 'drop-shadow-[0_2px_8px_rgba(247,201,92,0.55)]'
                          : 'brightness-0 opacity-45'
                      }`}
                    />
                    {!owned && (
                      <span className="font-fantasy pointer-events-none absolute inset-0 flex items-center justify-center text-xl font-black text-[#F7C95C] drop-shadow-[0_2px_5px_rgba(0,0,0,0.95)]">
                        ?
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {activeFloorUnlocked ? (
              <FantasyButton
                variant="gold"
                onClick={() => onSelectFloor(selectedFloor, recommendedStage)}
                className="min-h-[52px] min-w-[168px]"
              >
                VÀO TẦNG {selectedFloor} →
              </FantasyButton>
            ) : (
              <div className="relative flex min-h-[52px] flex-col items-center justify-center px-4 py-2 text-center font-sans text-[11px] font-bold text-[#F7C95C]">
                <img
                  src={assetUrl('uiHudPlaque')}
                  alt=""
                  draggable={false}
                  className="pointer-events-none absolute inset-0 h-full w-full object-fill"
                />
                <span className="relative z-10">Chốt Tầng {selectedFloor - 1} để mở</span>
                <span className="relative z-10 text-[10px] font-normal text-[#D6CBB8]">
                  (hoặc bật Chế độ GV)
                </span>
              </div>
            )}
          </div>
        </FantasySafeFrame>
        </div>
      </main>
    </div>
  );
}
