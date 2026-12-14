import { motion } from 'motion/react';
import { assetUrl } from '../../assets/assetManifest';
import { TOWER_FLOORS, TOWER_STAGE_META } from '../../data/tower';
import type { TowerStageGroup } from '../../data/tower/types';
import { getFloorProgress, type TowerProgressSave } from '../../game/saveStorage';

interface TowerMapViewProps {
  towerSave: TowerProgressSave;
  muted: boolean;
  reducedMotion: boolean;
  onSelectFloor: (floor: number, phase?: 'intro' | 'lab' | 'mob' | 'boss') => void;
  onToggleTeacherUnlock: () => void;
  onToggleMute: () => void;
  onResetTower: () => void;
  onGoHome: () => void;
  onGoShortQuest: () => void;
}

const STAGE_ORDER: TowerStageGroup[] = [1, 2, 3, 4];

export function TowerMapView({
  towerSave,
  muted,
  reducedMotion,
  onSelectFloor,
  onToggleTeacherUnlock,
  onToggleMute,
  onResetTower,
  onGoHome,
  onGoShortQuest,
}: TowerMapViewProps) {
  const clearedCount = TOWER_FLOORS.filter((f) => getFloorProgress(towerSave, f.floor).bossDone).length;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-[#0B0F17] text-[#F1F5F9]">
      {/* Subtle full-bleed Tower Map background image */}
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-55"
        style={{ backgroundImage: `url(${assetUrl('towerMapBg')})` }}
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0B0F17]/75 via-[#0B0F17]/55 to-[#0B0F17]/90" />

      {/* Top Sticky Bar */}
      <header className="sticky top-0 z-20 border-b border-[#263248] bg-[#0B0F17]/90 backdrop-blur-xs">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onGoHome}
              className="flex h-11 cursor-pointer items-center gap-1.5 rounded-lg border border-[#263248] bg-[#131A26] px-3 font-code text-xs font-semibold text-[#94A3B8] transition hover:border-[#334155] hover:text-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-[#22D3EE]"
            >
              ← TRANG CHỦ
            </button>
            <div className="flex items-center gap-2">
              <img src={assetUrl('iconTower')} alt="Tháp Tân Thủ" className="h-7 w-6 object-contain" />
              <div>
                <h1 className="font-code text-sm font-bold tracking-wider text-[#F1F5F9] sm:text-base">
                  THÁP <span className="text-[#22D3EE]">TÂN THỦ</span>
                </h1>
                <p className="font-code text-[11px] text-[#94A3B8]">
                  Tin học 10 KNTT (Bài 16 → 28) · Đã chốt <span className="font-bold text-[#34D399]">{clearedCount}/13</span> tầng
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onToggleTeacherUnlock}
              aria-pressed={towerSave.teacherUnlockAll}
              className={`h-11 cursor-pointer rounded-lg border px-3 font-code text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-[#FBBF24] ${
                towerSave.teacherUnlockAll
                  ? 'border-[#FBBF24] bg-[#FBBF24]/15 text-[#FBBF24]'
                  : 'border-[#263248] bg-[#131A26] text-[#94A3B8] hover:border-[#334155] hover:text-[#F1F5F9]'
              }`}
            >
              {towerSave.teacherUnlockAll ? 'CHẾ ĐỘ GV: ĐÃ MỞ 13 TẦNG' : 'CHẾ ĐỘ GV: MỞ KHÓA'}
            </button>

            <button
              type="button"
              onClick={onToggleMute}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#263248] bg-[#131A26] font-code text-xs font-bold text-[#94A3B8] transition hover:border-[#334155] hover:text-[#F1F5F9]"
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            >
              {muted ? 'OFF' : 'SFX'}
            </button>

            <button
              type="button"
              onClick={onResetTower}
              className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg border border-[#263248] bg-[#131A26] font-code text-sm font-bold text-[#94A3B8] transition hover:border-[#FB7185]/60 hover:text-[#FB7185]"
              title="Đặt lại tiến trình Tháp Tân Thủ"
              aria-label="Đặt lại tiến trình Tháp Tân Thủ"
            >
              ↺
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable 4-Stage Tower Map */}
      <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 py-6">
        {/* Graduation Banner */}
        {towerSave.graduated && (
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#34D399]/50 bg-[#131A26]/95 p-4 shadow-[0_0_24px_rgba(52,211,153,0.16)]"
          >
            <div className="flex items-center gap-3">
              <img src={assetUrl('iconTrophy')} alt="Tốt nghiệp" className="h-11 w-10 object-contain" />
              <div>
                <div className="font-code text-sm font-bold text-[#34D399]">
                  ĐÃ TỐT NGHIỆP THÁP TÂN THỦ (13/13 TẦNG)!
                </div>
                <p className="text-xs text-[#94A3B8]">
                  Bạn đã làm chủ toàn bộ chương trình Python Tin học 10 và sẵn sàng chinh phục Đấu trường ShortQuest.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onGoShortQuest}
              className="h-11 cursor-pointer rounded-lg bg-[#34D399] px-5 font-code text-xs font-bold tracking-wide text-[#06281E] transition hover:brightness-110"
            >
              VÀO SHORTQUEST ARENA →
            </button>
          </motion.div>
        )}

        {/* 4 Stages -> 13 Floor Cards */}
        {STAGE_ORDER.map((stageNum) => {
          const meta = TOWER_STAGE_META[stageNum];
          const floors = TOWER_FLOORS.filter((f) => f.stageGroup === stageNum);

          return (
            <section key={stageNum} className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#263248]/80 pb-2">
                <div className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-full"
                    style={{ backgroundColor: meta.accent }}
                  />
                  <h2 className="font-code text-sm font-bold tracking-wide text-[#F1F5F9]">
                    {meta.label}
                  </h2>
                </div>
                <span className="font-code text-xs text-[#94A3B8]">{meta.subtitle}</span>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {floors.map((floor) => {
                  const prog = getFloorProgress(towerSave, floor.floor);
                  const unlocked = towerSave.teacherUnlockAll || floor.floor <= towerSave.unlockedFloor;
                  const isCurrent = unlocked && !prog.bossDone && floor.floor === towerSave.unlockedFloor;

                  return (
                    <div
                      key={floor.floor}
                      className={`flex flex-col justify-between rounded-xl border p-4 backdrop-blur-xs transition ${
                        !unlocked
                          ? 'border-[#1E293B] bg-[#0F1520]/75 opacity-60'
                          : prog.bossDone
                          ? 'border-[#34D399]/45 bg-[#131A26]/95'
                          : isCurrent
                          ? 'border-[#22D3EE]/60 bg-[#131A26]/95 shadow-[0_0_20px_rgba(34,211,238,0.14)]'
                          : 'border-[#263248] bg-[#131A26]/92 hover:border-[#334155]'
                      }`}
                    >
                      <div>
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span
                              className="inline-flex h-7 items-center rounded-md px-2 font-code text-xs font-bold"
                              style={{
                                backgroundColor: `${floor.accentHex}1F`,
                                color: floor.accentHex,
                                border: `1px solid ${floor.accentHex}55`,
                              }}
                            >
                              TẦNG {floor.floor}
                            </span>
                            <span className="font-code text-xs text-[#94A3B8]">
                              Bài {floor.lessonNumber}
                            </span>
                          </div>
                          <span className="rounded border border-[#263248] bg-[#0B0F17] px-2 py-0.5 font-code text-[10px] text-[#94A3B8]">
                            {floor.execMode === 'function' ? 'def' : 'Script'}
                          </span>
                        </div>

                        <h3 className="mt-2.5 text-sm font-bold text-[#F1F5F9]">
                          {floor.lessonTitle}
                        </h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#94A3B8]">
                          {floor.unitSummary}
                        </p>

                        {/* 3-Phase Status Row */}
                        <div className="mt-3 grid grid-cols-3 gap-1.5 font-code text-[10px]">
                          <button
                            type="button"
                            disabled={!unlocked}
                            onClick={() => onSelectFloor(floor.floor, 'lab')}
                            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg border transition ${
                              !unlocked
                                ? 'cursor-not-allowed border-[#1E293B] bg-[#0B0F17]/60 text-[#8294AC]'
                                : prog.labDone
                                ? 'cursor-pointer border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                                : 'cursor-pointer border-[#263248] bg-[#0F1520] text-[#94A3B8] hover:border-[#22D3EE]/50 hover:text-[#F1F5F9]'
                            }`}
                          >
                            <img src={assetUrl('iconLab')} alt="" className="h-3.5 w-3 object-contain" />
                            <span>Lab</span>
                          </button>

                          <button
                            type="button"
                            disabled={!unlocked || (!prog.labDone && !towerSave.teacherUnlockAll)}
                            onClick={() => onSelectFloor(floor.floor, 'mob')}
                            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg border transition ${
                              !unlocked || (!prog.labDone && !towerSave.teacherUnlockAll)
                                ? 'cursor-not-allowed border-[#1E293B] bg-[#0B0F17]/60 text-[#8294AC]'
                                : prog.mobDone
                                ? 'cursor-pointer border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                                : 'cursor-pointer border-[#263248] bg-[#0F1520] text-[#FBBF24] hover:border-[#FBBF24]/60'
                            }`}
                          >
                            <img src={assetUrl('iconQuiz')} alt="" className="h-3.5 w-3 object-contain" />
                            <span>Quái</span>
                          </button>

                          <button
                            type="button"
                            disabled={!unlocked || (!prog.mobDone && !towerSave.teacherUnlockAll)}
                            onClick={() => onSelectFloor(floor.floor, 'boss')}
                            className={`flex min-h-[44px] items-center justify-center gap-1 rounded-lg border transition ${
                              !unlocked || (!prog.mobDone && !towerSave.teacherUnlockAll)
                                ? 'cursor-not-allowed border-[#1E293B] bg-[#0B0F17]/60 text-[#8294AC]'
                                : prog.bossDone
                                ? 'cursor-pointer border-[#34D399]/40 bg-[#34D399]/10 text-[#34D399]'
                                : 'cursor-pointer border-[#FB7185]/45 bg-[#FB7185]/10 text-[#FB7185] hover:border-[#FB7185]'
                            }`}
                          >
                            <img src={assetUrl('iconBoss')} alt="" className="h-3.5 w-3 object-contain" />
                            <span>Boss</span>
                          </button>
                        </div>
                      </div>

                      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#263248]/70 pt-3">
                        <span className="font-code text-[11px] text-[#8294AC]">
                          {prog.bestBossSteps !== null
                            ? `Kỷ lục Boss: ${prog.bestBossSteps} bước`
                            : `Boss: ${floor.boss.bossName}`}
                        </span>
                        <button
                          type="button"
                          disabled={!unlocked}
                          onClick={() => onSelectFloor(floor.floor, 'intro')}
                          className={`min-h-[44px] min-w-[104px] rounded-lg px-3.5 font-code text-xs font-bold transition focus-visible:outline-2 focus-visible:outline-[#22D3EE] ${
                            !unlocked
                              ? 'cursor-not-allowed border border-[#263248] bg-[#0F1520] text-[#8294AC]'
                              : prog.bossDone
                              ? 'cursor-pointer border border-[#34D399]/50 bg-[#34D399]/15 text-[#34D399] hover:bg-[#34D399]/25'
                              : 'cursor-pointer bg-[#22D3EE] text-[#08202B] hover:brightness-110 active:scale-[0.97]'
                          }`}
                        >
                          {!unlocked ? 'CHƯA MỞ' : prog.bossDone ? 'LUYỆN LẠI' : 'VÀO TẦNG'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
