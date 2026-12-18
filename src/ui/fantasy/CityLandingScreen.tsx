import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl } from '../../render/assetManifest';
import {
  CITY_BUILDINGS,
  CITY_CLOUDS,
  CITY_DUNGEON_SLOTS,
  getHeroById,
  type CityBuildingSpec,
  type CityDungeonSlotSpec,
} from '../../data/fantasyRegistry';
import type { LocalDemoProfile, SaveRecords } from '../../engine/saveStorage';
import { soundFx } from '../../audio/soundFx';

interface CityLandingScreenProps {
  profile: LocalDemoProfile;
  clearedFloors: number;
  unlockedFloor: number;
  graduated: boolean;
  shortQuestRecords: SaveRecords;
  hasActiveShortQuest: boolean;
  activeShortQuestStage: number | null;
  muted: boolean;
  onEnterTower: () => void;
  onEnterShortQuest: () => void;
  onEnterRobot: () => void;
  robotClearedLevels: number;
  robotTotalLevels: number;
  onToggleMute: () => void;
  onResetEverything: () => void;
  onBackToLogin: () => void;
}

type CityFsmState = 'CITY_IDLE' | 'BUILDING_ENTERING';

function getPlayerRankTitle(clearedFloors: number, graduated: boolean): string {
  if (graduated || clearedFloors >= 13) return 'Đại Pháp Sư Python';
  if (clearedFloors >= 10) return 'Kỵ Sĩ Cổ Ngữ';
  if (clearedFloors >= 4) return 'Học Đồ Tháp Cổ';
  return 'Tân Binh Học Viện';
}

export function CityLandingScreen({
  profile,
  clearedFloors,
  unlockedFloor,
  graduated,
  shortQuestRecords,
  hasActiveShortQuest,
  activeShortQuestStage,
  muted,
  onEnterTower,
  onEnterShortQuest,
  onEnterRobot,
  robotClearedLevels,
  robotTotalLevels,
  onToggleMute,
  onResetEverything,
  onBackToLogin,
}: CityLandingScreenProps) {
  const [fsm, setFsm] = useState<CityFsmState>('CITY_IDLE');
  const [hoveredId, setHoveredId] = useState<CityBuildingSpec['id'] | null>(null);
  const [enteringId, setEnteringId] = useState<CityBuildingSpec['id'] | null>(null);
  const [lockedToast, setLockedToast] = useState<{ name: string; hint: string } | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  const mapScrollRef = useRef<HTMLDivElement | null>(null);
  const enterTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const hero = getHeroById(profile.selectedHeroId);
  const rankTitle = getPlayerRankTitle(clearedFloors, graduated);
  const hasAnyProgress = clearedFloors > 0 || shortQuestRecords.totalMatches > 0;

  // Center horizontal panoramic swipe map nicely on mobile viewports (< 768px)
  useEffect(() => {
    const el = mapScrollRef.current;
    if (el && el.scrollWidth > el.clientWidth) {
      el.scrollLeft = Math.round((el.scrollWidth - el.clientWidth) * 0.44);
    }
    return () => {
      if (enterTimerRef.current !== null) window.clearTimeout(enterTimerRef.current);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleBuildingHover = (id: CityBuildingSpec['id'] | null) => {
    if (fsm === 'BUILDING_ENTERING') return;
    if (id && id !== hoveredId) {
      soundFx.playBuildingHover();
    }
    setHoveredId(id);
  };

  const handleEnterBuilding = (building: CityBuildingSpec) => {
    if (fsm === 'BUILDING_ENTERING') return;
    setFsm('BUILDING_ENTERING');
    setEnteringId(building.id);
    soundFx.playBuildingEnter();
    enterTimerRef.current = window.setTimeout(() => {
      enterTimerRef.current = null;
      if (building.targetMode === 'TOWER') {
        onEnterTower();
      } else {
        onEnterShortQuest();
      }
    }, 320);
  };

  const handleTapDungeonSlot = (slot: CityDungeonSlotSpec) => {
    if (fsm === 'BUILDING_ENTERING') return;
    if (slot.activeMode === 'ROBOT') {
      setFsm('BUILDING_ENTERING');
      soundFx.playPortalEnter();
      enterTimerRef.current = window.setTimeout(() => {
        enterTimerRef.current = null;
        onEnterRobot();
      }, 320);
      return;
    }
    soundFx.playLockedSlot();
    setLockedToast({ name: slot.name, hint: slot.hint });
    if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setLockedToast(null);
    }, 2800);
  };

  const getBuildingStatusLine = (b: CityBuildingSpec): string => {
    if (b.id === 'novice_tower') {
      return graduated
        ? 'Đã tốt nghiệp 13/13 tầng'
        : `Đã chốt ${clearedFloors}/13 · Tầng ${unlockedFloor}`;
    }
    if (hasActiveShortQuest && activeShortQuestStage !== null) {
      return `Đang đấu · Hiệp ${activeShortQuestStage} · Thắng ${shortQuestRecords.wins}`;
    }
    return `Thắng ${shortQuestRecords.wins} · Combo x${shortQuestRecords.bestCombo}`;
  };

  const isEntering = fsm === 'BUILDING_ENTERING';

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#4D95D8] text-[#FFF8E7]">
      {/* Soft blurred ambient backdrop behind the 16:9 City Map stage on ultrawide/tall desktop */}
      <div
        className="pointer-events-none fixed inset-0 scale-105 bg-cover bg-center blur-md opacity-75"
        style={{ backgroundImage: `url(${assetUrl('fantasyCityBg')})` }}
      />

      {/* Gunny-Style Floating Royal Top HUD */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-40 flex flex-wrap items-start justify-between gap-2 p-3 sm:p-4">
        {/* Left: Hero Medallion + Player Name + Rank + Progress */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-2xl border-2 border-[#C88F2B] bg-[#1E2538]/92 px-3 py-2 shadow-[0_8px_24px_rgba(12,18,32,0.45)] backdrop-blur-xs">
          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full border-2 border-[#F7C95C] bg-[#0F172A] p-1">
            <img
              src={assetUrl(hero.avatarAssetKey)}
              alt={hero.name}
              className="h-full w-full object-contain"
            />
            {graduated && (
              <img
                src={assetUrl('iconTrophy')}
                alt="Đã tốt nghiệp"
                className="absolute -right-1.5 -bottom-1.5 h-5 w-5 object-contain drop-shadow"
              />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="font-fantasy truncate text-sm font-bold text-[#FFF8E7]">
                {profile.displayName}
              </span>
              {profile.className && (
                <span className="rounded-md bg-[#135D96] px-1.5 py-0.5 font-code text-[10px] font-bold text-[#FFFFFF]">
                  {profile.className}
                </span>
              )}
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-semibold text-[#F7C95C]">{rankTitle}</span>
              <span className="text-[#D6CBB8]">·</span>
              <span className="font-code font-bold text-[#FFF8E7]">
                {clearedFloors}/13 tầng
              </span>
            </div>
          </div>
        </div>

        {/* Right: Utility Buttons (Sound, Reset with Confirm, Back to Portal) */}
        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 px-3.5 font-code text-xs font-bold text-[#FFF8E7] shadow-md transition hover:border-[#F7C95C] hover:text-[#F7C95C] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
          >
            {muted ? 'ÂM: OFF' : 'ÂM: SFX'}
          </button>

          {hasAnyProgress && !confirmReset && (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/65 bg-[#1E2538]/92 px-3.5 font-code text-xs font-bold text-[#D6CBB8] shadow-md transition hover:border-[#B53024] hover:text-[#FFF8E7] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
            >
              Đặt lại
            </button>
          )}

          {hasAnyProgress && confirmReset && (
            <div className="flex items-center gap-1.5 rounded-xl border-2 border-[#B53024] bg-[#1E2538]/95 px-2 py-1 shadow-md">
              <button
                type="button"
                onClick={() => {
                  setConfirmReset(false);
                  onResetEverything();
                }}
                className="min-h-[36px] cursor-pointer rounded-lg bg-[#B53024] px-2.5 font-code text-xs font-bold text-[#FFFFFF] hover:brightness-110"
              >
                Xác nhận xóa
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[36px] cursor-pointer rounded-lg px-2 font-code text-xs font-bold text-[#D6CBB8] hover:text-[#FFF8E7]"
              >
                Hủy
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onBackToLogin}
            className="flex min-h-[44px] cursor-pointer items-center justify-center rounded-xl border-2 border-[#C88F2B]/80 bg-[#1E2538]/92 px-3.5 font-code text-xs font-bold text-[#F7C95C] shadow-md transition hover:bg-[#28324B] focus-visible:outline-2 focus-visible:outline-[#F7C95C]"
          >
            Đổi Hồ Sơ
          </button>
        </div>
      </header>

      {/* Main Panoramic 16:9 Interactive Fantasy City Map */}
      <main className="relative z-10 flex flex-1 flex-col items-center justify-center pt-[74px] pb-[84px] md:pt-0 md:pb-0">
        <div
          ref={mapScrollRef}
          className="fantasy-map-scroll flex w-full flex-1 items-center overflow-x-auto md:justify-center md:overflow-hidden"
        >
          {/* Exact 16:9 Stage Container — keeps all % anchors pixel-locked to city_map_bg.webp */}
          <div className="relative aspect-video h-[calc(100dvh-164px)] min-h-[400px] shrink-0 select-none md:h-auto md:w-[min(100vw,calc(100dvh*16/9))] md:max-w-[1680px]">
            {/* Clean Fantasy City Map Background (empty left & right plazas) */}
            <img
              src={assetUrl('fantasyCityBg')}
              alt="Bản đồ Thành phố Vương Quốc Code Combat"
              className="h-full w-full object-cover select-none"
              draggable={false}
            />

            {/* 2 Drifting Clouds (locked step-game-3 anchors) */}
            {CITY_CLOUDS.map((cloud) => (
              <div
                key={cloud.id}
                className="pointer-events-none absolute select-none"
                style={{
                  left: `${cloud.left}%`,
                  top: `${cloud.top}%`,
                  width: `${cloud.width}%`,
                  zIndex: cloud.z,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <img
                  src={assetUrl('fantasyCloud')}
                  alt=""
                  className={`h-auto w-full opacity-90 ${
                    cloud.variant === 'a' ? 'fantasy-anim-cloud-a' : 'fantasy-anim-cloud-b'
                  }`}
                  draggable={false}
                />
              </div>
            ))}

            {/* 5 Spinning Blue Dungeon Portals (Unopened Future Towers / Arenas) */}
            {CITY_DUNGEON_SLOTS.map((slot) => (
              <button
                key={slot.id}
                type="button"
                disabled={isEntering}
                onClick={() => handleTapDungeonSlot(slot)}
                title={`${slot.name} — ${slot.hint}`}
                aria-label={`${slot.name} — ${slot.hint}`}
                className="group absolute flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-full bg-transparent p-0 focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed"
                style={{
                  left: `${slot.left}%`,
                  top: `${slot.top}%`,
                  width: `${slot.width}%`,
                  zIndex: slot.z,
                  transform: 'translate(-50%, -50%)',
                }}
              >
                <div
                  className="w-full transition-transform duration-200 group-hover:scale-110"
                  style={{ transform: `scaleY(${slot.scaleY})` }}
                >
                  <img
                    src={assetUrl('vfxDungeonPortalBlue')}
                    alt={slot.name}
                    className={`aspect-square w-full object-contain drop-shadow-[0_0_10px_rgba(56,189,248,0.65)] ${
                      slot.spinDir === 'cw' ? 'fantasy-anim-dungeon-cw' : 'fantasy-anim-dungeon-ccw'
                    }`}
                    draggable={false}
                  />
                </div>
                {slot.activeMode && (
                  <img
                    src={assetUrl('robotCarriageSide')}
                    alt=""
                    draggable={false}
                    className="pointer-events-none absolute left-1/2 top-[38%] w-[78%] -translate-x-1/2 -translate-y-1/2 object-contain drop-shadow-[0_4px_6px_rgba(0,0,0,0.5)] transition-transform duration-200 group-hover:scale-110"
                  />
                )}
                {slot.activeMode ? (
                  <span className="pointer-events-none absolute -bottom-7 left-1/2 flex -translate-x-1/2 flex-col items-center whitespace-nowrap rounded-xl border-2 border-[#F7C95C] bg-[#1E2538]/95 px-2.5 py-1 shadow-[0_8px_22px_rgba(14,20,34,0.52)]">
                    <span className="font-fantasy text-[11px] font-bold tracking-wide text-[#FFF8E7]">HỌC VIỆN CỖ XE</span>
                    <span className="font-code text-[10px] font-bold text-[#7DD3FC]">
                      Robot · {robotClearedLevels}/{robotTotalLevels} màn
                    </span>
                  </span>
                ) : (
                  <span className="pointer-events-none absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-md border border-[#38BDF8]/70 bg-[#1E2538]/92 px-2 py-0.5 font-code text-[10px] font-bold text-[#FFF8E7] opacity-0 shadow-md transition-opacity duration-150 group-hover:opacity-100 group-focus-visible:opacity-100">
                    {slot.name} · Chưa mở
                  </span>
                )}
              </button>
            ))}

            {/* 2 STATIC Active Fortresses (Tháp Tân Thủ & ShortQuest Citadel — NO ground aura, NO idle bobbing) */}
            {CITY_BUILDINGS.map((b) => {
              const isHov = hoveredId === b.id;
              const isEnt = enteringId === b.id;
              const statusLine = getBuildingStatusLine(b);

              return (
                <div key={b.id}>
                  {/* Static Building Sprite Interactive Hitbox */}
                  <button
                    type="button"
                    disabled={isEntering}
                    onMouseEnter={() => handleBuildingHover(b.id)}
                    onMouseLeave={() => handleBuildingHover(null)}
                    onFocus={() => handleBuildingHover(b.id)}
                    onBlur={() => handleBuildingHover(null)}
                    onClick={() => handleEnterBuilding(b)}
                    aria-label={`${b.title} — ${statusLine}`}
                    className="group absolute cursor-pointer border-0 bg-transparent p-0 focus-visible:outline-none disabled:cursor-not-allowed"
                    style={{
                      left: `${b.left}%`,
                      top: `${b.top}%`,
                      width: `${b.width}%`,
                      transform: `translate(-${b.pivotX}%, -${b.pivotY}%)`,
                      zIndex: isHov || isEnt ? b.z + 5 : b.z,
                    }}
                  >
                    <img
                      src={assetUrl(b.assetKey)}
                      alt={b.title}
                      draggable={false}
                      className="block h-auto w-full transition-[filter] duration-200 select-none"
                      style={{
                        filter: isEnt
                          ? 'drop-shadow(0 0 22px rgba(247, 201, 92, 0.96)) brightness(1.12)'
                          : isHov
                          ? 'drop-shadow(0 0 14px rgba(247, 201, 92, 0.85)) brightness(1.06)'
                          : 'drop-shadow(0 6px 10px rgba(20, 14, 10, 0.25))',
                      }}
                    />
                  </button>

                  {/* Royal Plaque Nameplate anchored cleanly below each fortress */}
                  <button
                    type="button"
                    disabled={isEntering}
                    onMouseEnter={() => handleBuildingHover(b.id)}
                    onMouseLeave={() => handleBuildingHover(null)}
                    onFocus={() => handleBuildingHover(b.id)}
                    onBlur={() => handleBuildingHover(null)}
                    onClick={() => handleEnterBuilding(b)}
                    className={`absolute flex min-h-[46px] cursor-pointer items-center gap-2 rounded-xl border-2 px-3 py-1.5 text-left shadow-[0_8px_22px_rgba(14,20,34,0.52)] transition duration-150 focus-visible:outline-2 focus-visible:outline-[#F7C95C] disabled:cursor-not-allowed ${
                      isHov || isEnt
                        ? 'scale-[1.04] border-[#F7C95C] bg-[#1E2538]'
                        : 'border-[#C88F2B] bg-[#1E2538]/92 hover:border-[#F7C95C]'
                    }`}
                    style={{
                      left: `${b.left}%`,
                      top: `${b.top + b.labelOffsetYPct}%`,
                      transform: 'translate(-50%, -50%)',
                      zIndex: 32,
                    }}
                  >
                    <span
                      className="h-7 w-1.5 shrink-0 rounded-full"
                      style={{ backgroundColor: b.accentHex }}
                    />
                    <img
                      src={assetUrl(b.badgeIconKey)}
                      alt=""
                      className="h-6 w-5 shrink-0 object-contain"
                    />
                    <div className="whitespace-nowrap">
                      <div className="font-fantasy text-[11px] font-bold tracking-wide text-[#FFF8E7] sm:text-xs">
                        {b.title}
                      </div>
                      <div className="font-code text-[10px] font-bold text-[#F7C95C]">
                        {statusLine}
                      </div>
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {/* Floating Toast for Clicking 1 of the 5 Unopened Blue Dungeon Portals */}
        <AnimatePresence>
          {lockedToast && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 10 }}
              transition={{ duration: 0.2 }}
              role="status"
              className="pointer-events-none fixed bottom-24 left-1/2 z-40 flex w-[92vw] max-w-md -translate-x-1/2 items-center gap-3 rounded-2xl border-2 border-[#38BDF8] bg-[#1E2538]/95 px-4 py-3 shadow-[0_14px_34px_rgba(10,16,30,0.6)] md:bottom-6"
            >
              <img
                src={assetUrl('vfxDungeonPortalBlue')}
                alt=""
                className="fantasy-anim-dungeon-cw h-9 w-9 shrink-0 object-contain"
              />
              <div className="min-w-0">
                <div className="font-fantasy text-xs font-bold tracking-wide text-[#FFF8E7] sm:text-sm">
                  {lockedToast.name}
                </div>
                <div className="text-xs font-semibold text-[#F7C95C]">{lockedToast.hint}</div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Quick-Access Royal Dock (< 768px) so 375px screens also enter either fortress in 1 tap */}
        <nav
          aria-label="Lối vào nhanh các khu"
          className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-center gap-2.5 border-t-2 border-[#C88F2B] bg-[#1E2538]/95 px-3 py-2.5 backdrop-blur-xs md:hidden"
        >
          {CITY_BUILDINGS.map((b) => (
            <button
              key={b.id}
              type="button"
              disabled={isEntering}
              onClick={() => handleEnterBuilding(b)}
              className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#C88F2B] px-3 py-2 font-fantasy text-xs font-bold text-[#FFFFFF] shadow-sm active:scale-[0.98] disabled:opacity-60"
              style={{ backgroundColor: b.accentHex }}
            >
              <img src={assetUrl(b.badgeIconKey)} alt="" className="h-5 w-4 object-contain" />
              <span className="truncate">
                {b.id === 'novice_tower' ? 'Tháp Tân Thủ' : 'ShortQuest'}
              </span>
            </button>
          ))}
          <button
            type="button"
            disabled={isEntering}
            onClick={onEnterRobot}
            className="flex min-h-[46px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#C88F2B] bg-[#0E7490] px-3 py-2 font-fantasy text-xs font-bold text-[#FFFFFF] shadow-sm active:scale-[0.98] disabled:opacity-60"
          >
            <img src={assetUrl('robotCarriageSide')} alt="" className="h-5 w-6 object-contain" />
            <span className="truncate">Robot</span>
          </button>
        </nav>
      </main>
    </div>
  );
}
