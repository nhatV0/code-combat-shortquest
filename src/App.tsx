import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, preloadGameAssets, type LoadedAssetMap } from './assets/assetManifest';
import { ShortQuestMode } from './components/ShortQuestMode';
import { TowerMode } from './components/tower/TowerMode';
import { TOWER_FLOORS } from './data/tower';
import { WorkerCodeRunnerAdapter } from './engine/codeRunnerAdapter';
import {
  createDefaultTowerSave,
  getFloorProgress,
  loadSaveDataV2,
  persistSaveDataV2,
  resetSaveDataV2,
  type ActiveMatchSave,
  type CodeCombatSaveV2,
  type SaveRecords,
  type TowerProgressSave,
} from './game/saveStorage';
import { soundFx } from './game/soundFx';
import { useReducedMotion } from './hooks/useReducedMotion';

type AppMode = 'BOOT' | 'TITLE_HUB' | 'TOWER' | 'SHORTQUEST';

export function App() {
  const reducedMotion = useReducedMotion();
  const runnerRef = useRef<WorkerCodeRunnerAdapter | null>(null);

  const [mode, setMode] = useState<AppMode>('BOOT');
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [assets, setAssets] = useState<LoadedAssetMap>({});
  const [save, setSave] = useState<CodeCombatSaveV2>(() => loadSaveDataV2());

  // Boot: preload all 29 Runtime Assets (?v=20261214b) & initialize shared Web Worker
  useEffect(() => {
    let active = true;
    soundFx.setMuted(save.muted);
    runnerRef.current = new WorkerCodeRunnerAdapter();

    preloadGameAssets((loaded, total) => {
      if (active) setLoadProgress(Math.round((loaded / total) * 100));
    })
      .then(({ images, failed }) => {
        if (!active) return;
        setAssets(images);
        if (failed.length === Object.keys(images).length + failed.length) {
          setLoadError('Không thể tải tài nguyên đồ họa.');
        }
        setMode('TITLE_HUB');
      })
      .catch(() => {
        if (active) {
          setLoadError('Lỗi khởi tạo tài nguyên.');
          setMode('TITLE_HUB');
        }
      });

    return () => {
      active = false;
      runnerRef.current?.dispose();
      soundFx.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSave = useCallback((updater: (prev: CodeCombatSaveV2) => CodeCombatSaveV2) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveDataV2(next);
      return next;
    });
  }, []);

  const handleToggleMute = useCallback(() => {
    updateSave((prev) => {
      const nextMuted = !prev.muted;
      soundFx.setMuted(nextMuted);
      return { ...prev, muted: nextMuted };
    });
  }, [updateSave]);

  const handleUpdateTowerSave = useCallback(
    (updater: (prev: TowerProgressSave) => TowerProgressSave) => {
      updateSave((prev) => ({
        ...prev,
        tower: updater(prev.tower),
      }));
    },
    [updateSave]
  );

  const handleResetTower = useCallback(() => {
    updateSave((prev) => ({
      ...prev,
      tower: createDefaultTowerSave(),
    }));
  }, [updateSave]);

  const handleSaveShortQuest = useCallback(
    (nextActive: ActiveMatchSave | null, nextRecords: SaveRecords) => {
      updateSave((prev) => ({
        ...prev,
        shortQuest: {
          activeMatch: nextActive,
          records: nextRecords,
        },
      }));
    },
    [updateSave]
  );

  const handleResetShortQuest = useCallback(() => {
    updateSave((prev) => ({
      ...prev,
      shortQuest: {
        activeMatch: null,
        records: { wins: 0, losses: 0, bestCombo: 0, bestAvgSteps: null, totalMatches: 0 },
      },
    }));
  }, [updateSave]);

  const handleResetEverything = useCallback(() => {
    const fresh = resetSaveDataV2();
    soundFx.setMuted(fresh.muted);
    setSave(fresh);
  }, []);

  if (mode === 'BOOT') {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-3 bg-[#0B0F17] text-[#F1F5F9]">
        <div className="h-1.5 w-44 overflow-hidden rounded-full bg-[#1C2536]">
          <div
            className="h-full w-full origin-left bg-[#22D3EE] transition-transform duration-150"
            style={{ transform: `scaleX(${loadProgress / 100})` }}
          />
        </div>
        <span className="font-code text-xs text-[#94A3B8]">Đang tải tài nguyên ({loadProgress}%)</span>
      </div>
    );
  }

  if (mode === 'TOWER') {
    return (
      <TowerMode
        assets={assets}
        runner={runnerRef.current}
        towerSave={save.tower}
        muted={save.muted}
        reducedMotion={reducedMotion}
        onUpdateTowerSave={handleUpdateTowerSave}
        onResetTower={handleResetTower}
        onToggleMute={handleToggleMute}
        onGoHome={() => setMode('TITLE_HUB')}
        onGoShortQuest={() => setMode('SHORTQUEST')}
      />
    );
  }

  if (mode === 'SHORTQUEST') {
    return (
      <ShortQuestMode
        assets={assets}
        runner={runnerRef.current}
        activeMatch={save.shortQuest.activeMatch}
        records={save.shortQuest.records}
        muted={save.muted}
        reducedMotion={reducedMotion}
        onSaveShortQuest={handleSaveShortQuest}
        onResetShortQuest={handleResetShortQuest}
        onToggleMute={handleToggleMute}
        onGoHome={() => setMode('TITLE_HUB')}
      />
    );
  }

  // TITLE_HUB — Clean Dual-Mode Selector
  const clearedFloors = TOWER_FLOORS.filter((f) => getFloorProgress(save.tower, f.floor).bossDone).length;

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col items-center justify-center overflow-x-clip bg-[#0B0F17] p-5 text-[#F1F5F9]">
      <div
        className="pointer-events-none fixed inset-0 bg-cover bg-center opacity-45"
        style={{ backgroundImage: `url(${assetUrl('towerMapBg')})` }}
      />
      <div className="pointer-events-none fixed inset-0 bg-gradient-to-b from-[#0B0F17]/75 via-[#0B0F17]/65 to-[#0B0F17]/92" />

      <div className="relative z-10 flex w-full max-w-4xl flex-col items-center gap-7">
        {/* Top utility row */}
        <div className="flex w-full items-center justify-end gap-2">
          <button
            type="button"
            onClick={handleToggleMute}
            className="h-11 cursor-pointer rounded-lg border border-[#263248] bg-[#131A26]/90 px-3.5 font-code text-xs font-bold text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            {save.muted ? 'ÂM THANH: OFF' : 'ÂM THANH: SFX'}
          </button>
          {(clearedFloors > 0 || save.shortQuest.records.totalMatches > 0) && (
            <button
              type="button"
              onClick={handleResetEverything}
              className="h-11 cursor-pointer rounded-lg border border-[#263248] bg-[#131A26]/90 px-3.5 font-code text-xs text-[#8294AC] hover:border-[#FB7185]/50 hover:text-[#FB7185]"
            >
              Đặt lại toàn bộ
            </button>
          )}
        </div>

        {/* Title */}
        <motion.div
          initial={reducedMotion ? false : { opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center gap-2 text-center"
        >
          <span className="rounded-full border border-[#22D3EE]/35 bg-[#22D3EE]/10 px-3 py-1 font-code text-[11px] font-semibold tracking-wider text-[#22D3EE]">
            PYTHON ARENA · TIN HỌC 10 KNTT
          </span>
          <h1 className="font-code text-3xl font-bold tracking-[0.12em] text-[#F1F5F9] sm:text-5xl">
            CODE <span className="text-[#22D3EE]">COMBAT</span>
          </h1>
          {loadError && <span className="font-code text-xs text-[#FBBF24]">{loadError}</span>}
        </motion.div>

        {/* Two Mode Cards */}
        <div className="grid w-full grid-cols-1 gap-4 md:grid-cols-2">
          {/* Card 1: THÁP TÂN THỦ (Primary Campaign) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="flex flex-col justify-between rounded-2xl border border-[#22D3EE]/55 bg-[#131A26]/95 p-6 shadow-[0_0_30px_rgba(34,211,238,0.12)]"
          >
            <div>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <img src={assetUrl('iconTower')} alt="Tháp Tân Thủ" className="h-10 w-9 object-contain" />
                  <div>
                    <div className="font-code text-[11px] font-semibold text-[#22D3EE]">
                      CHIẾN DỊCH HỌC TẬP · 13 TẦNG
                    </div>
                    <h2 className="font-code text-xl font-bold text-[#F1F5F9]">THÁP TÂN THỦ</h2>
                  </div>
                </div>
                {save.tower.graduated && (
                  <img src={assetUrl('iconTrophy')} alt="Đã tốt nghiệp" className="h-9 w-8 object-contain" />
                )}
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Lộ trình chuẩn Tin học 10 (Bài 16 → Bài 28): <strong>Hướng dẫn &amp; Phòng Lab → Đánh Quái → Đấu Boss chốt đơn vị bài</strong>. Từ lệnh <code>print()</code> đầu tiên đến thiết kế hàm <code>def</code>.
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 font-code text-[11px]">
                <span className="rounded-md border border-[#263248] bg-[#0B0F17] px-2.5 py-1 text-[#34D399]">
                  Đã chốt: {clearedFloors}/13 tầng
                </span>
                <span className="rounded-md border border-[#263248] bg-[#0B0F17] px-2.5 py-1 text-[#22D3EE]">
                  Mở đến: Tầng {save.tower.unlockedFloor}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('TOWER')}
              className="mt-5 h-12 w-full cursor-pointer rounded-xl bg-[#22D3EE] font-code text-sm font-bold tracking-wide text-[#08202B] shadow-[0_0_20px_rgba(34,211,238,0.28)] transition hover:brightness-110 active:scale-[0.98]"
            >
              {clearedFloors > 0 ? `TIẾP TỤC · TẦNG ${save.tower.unlockedFloor}` : 'CHINH PHỤC TẦNG 1'}
            </button>
          </motion.div>

          {/* Card 2: SHORTQUEST ARENA (5-Stage Algorithm Gauntlet) */}
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: reducedMotion ? 0 : 0.06 }}
            className="flex flex-col justify-between rounded-2xl border border-[#263248] bg-[#131A26]/92 p-6"
          >
            <div>
              <div className="flex items-center gap-2.5">
                <img src={assetUrl('iconBoss')} alt="ShortQuest" className="h-10 w-9 object-contain" />
                <div>
                  <div className="font-code text-[11px] font-semibold text-[#FB7185]">
                    ĐẤU TRƯỜNG THUẬT TOÁN · 5 ẢI
                  </div>
                  <h2 className="font-code text-xl font-bold text-[#F1F5F9]">SHORTQUEST</h2>
                </div>
              </div>

              <p className="mt-3 text-xs leading-relaxed text-[#94A3B8]">
                Đấu 1v1 đua tốc độ <strong>Operation Steps</strong> với Bot AI 5 cấp độ bằng hàm <code>def solve(...)</code> trên Test Case ngẫu nhiên (phù hợp sau khi tốt nghiệp Tháp Tân Thủ).
              </p>

              <div className="mt-4 flex flex-wrap items-center gap-2 font-code text-[11px]">
                <span className="rounded-md border border-[#263248] bg-[#0B0F17] px-2.5 py-1 text-[#94A3B8]">
                  Thắng: <b className="text-[#34D399]">{save.shortQuest.records.wins}</b>
                </span>
                <span className="rounded-md border border-[#263248] bg-[#0B0F17] px-2.5 py-1 text-[#94A3B8]">
                  Combo max: <b className="text-[#FBBF24]">x{save.shortQuest.records.bestCombo}</b>
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setMode('SHORTQUEST')}
              className="mt-5 h-12 w-full cursor-pointer rounded-xl border border-[#22D3EE]/45 bg-[#1C2536] font-code text-sm font-bold tracking-wide text-[#22D3EE] transition hover:bg-[#22D3EE]/15 active:scale-[0.98]"
            >
              {save.shortQuest.activeMatch
                ? `TIẾP SHORTQUEST · ẢI ${save.shortQuest.activeMatch.stage}`
                : 'VÀO SHORTQUEST ARENA'}
            </button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}

export default App;
