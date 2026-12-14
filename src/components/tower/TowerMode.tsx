import { useState } from 'react';
import { motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../assets/assetManifest';
import { getTowerFloor } from '../../data/tower';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import { getFloorProgress, type TowerProgressSave } from '../../game/saveStorage';
import { FloorBossDuel } from './FloorBossDuel';
import { FloorGuideLab } from './FloorGuideLab';
import { FloorIntroModal } from './FloorIntroModal';
import { FloorMobBattle } from './FloorMobBattle';
import { TowerMapView } from './TowerMapView';

type TowerViewState = 'MAP' | 'INTRO' | 'LAB' | 'MOB' | 'BOSS' | 'GRADUATION';

interface TowerModeProps {
  assets: LoadedAssetMap;
  runner: WorkerCodeRunnerAdapter | null;
  towerSave: TowerProgressSave;
  muted: boolean;
  reducedMotion: boolean;
  onUpdateTowerSave: (updater: (prev: TowerProgressSave) => TowerProgressSave) => void;
  onResetTower: () => void;
  onToggleMute: () => void;
  onGoHome: () => void;
  onGoShortQuest: () => void;
}

export function TowerMode({
  assets,
  runner,
  towerSave,
  muted,
  reducedMotion,
  onUpdateTowerSave,
  onResetTower,
  onToggleMute,
  onGoHome,
  onGoShortQuest,
}: TowerModeProps) {
  const [view, setView] = useState<TowerViewState>('MAP');
  const [activeFloorNum, setActiveFloorNum] = useState<number>(towerSave.unlockedFloor);

  const floor = getTowerFloor(activeFloorNum);
  const floorProg = getFloorProgress(towerSave, floor.floor);

  const handleSelectFloor = (floorNum: number, phase: 'intro' | 'lab' | 'mob' | 'boss' = 'intro') => {
    setActiveFloorNum(floorNum);
    if (phase === 'lab') setView('LAB');
    else if (phase === 'mob') setView('MOB');
    else if (phase === 'boss') setView('BOSS');
    else setView('INTRO');
  };

  const handleLabComplete = () => {
    onUpdateTowerSave((prev) => {
      const cur = getFloorProgress(prev, floor.floor);
      return {
        ...prev,
        floors: {
          ...prev.floors,
          [floor.floor]: { ...cur, labDone: true },
        },
      };
    });
    setView('MOB');
  };

  const handleMobDefeated = () => {
    onUpdateTowerSave((prev) => {
      const cur = getFloorProgress(prev, floor.floor);
      return {
        ...prev,
        floors: {
          ...prev.floors,
          [floor.floor]: { ...cur, labDone: true, mobDone: true },
        },
      };
    });
    setView('BOSS');
  };

  const handleBossVictory = (bestSteps: number) => {
    const isFinalFloor = floor.floor === 13;
    onUpdateTowerSave((prev) => {
      const cur = getFloorProgress(prev, floor.floor);
      const nextBest =
        cur.bestBossSteps === null ? bestSteps : Math.min(cur.bestBossSteps, bestSteps);
      return {
        ...prev,
        unlockedFloor: Math.min(13, Math.max(prev.unlockedFloor, floor.floor + 1)),
        graduated: prev.graduated || isFinalFloor,
        floors: {
          ...prev.floors,
          [floor.floor]: {
            labDone: true,
            mobDone: true,
            bossDone: true,
            bestBossSteps: nextBest,
          },
        },
      };
    });

    if (isFinalFloor) {
      setView('GRADUATION');
    } else {
      setActiveFloorNum(floor.floor + 1);
      setView('MAP');
    }
  };

  if (view === 'MAP') {
    return (
      <TowerMapView
        towerSave={towerSave}
        muted={muted}
        reducedMotion={reducedMotion}
        onSelectFloor={handleSelectFloor}
        onToggleTeacherUnlock={() =>
          onUpdateTowerSave((prev) => ({ ...prev, teacherUnlockAll: !prev.teacherUnlockAll }))
        }
        onToggleMute={onToggleMute}
        onResetTower={onResetTower}
        onGoHome={onGoHome}
        onGoShortQuest={onGoShortQuest}
      />
    );
  }

  if (view === 'INTRO') {
    return (
      <FloorIntroModal
        floor={floor}
        reducedMotion={reducedMotion}
        onStartLab={() => setView('LAB')}
        onBackMap={() => setView('MAP')}
      />
    );
  }

  if (view === 'LAB') {
    return (
      <FloorGuideLab
        floor={floor}
        assets={assets}
        runner={runner}
        reducedMotion={reducedMotion}
        showFirstTimeTutorial={floor.floor === 1 && !towerSave.tutorialLabDone}
        canSkipDirectly={floorProg.labDone || towerSave.teacherUnlockAll}
        onTutorialComplete={() =>
          onUpdateTowerSave((prev) => ({ ...prev, tutorialLabDone: true }))
        }
        onLabComplete={handleLabComplete}
        onBackMap={() => setView('MAP')}
      />
    );
  }

  if (view === 'MOB') {
    return (
      <FloorMobBattle
        floor={floor}
        assets={assets}
        runner={runner}
        reducedMotion={reducedMotion}
        onMobDefeated={handleMobDefeated}
        onBackMap={() => setView('MAP')}
      />
    );
  }

  if (view === 'BOSS') {
    return (
      <FloorBossDuel
        floor={floor}
        assets={assets}
        runner={runner}
        muted={muted}
        reducedMotion={reducedMotion}
        showFirstTimeTutorial={floor.floor === 1 && !towerSave.tutorialBossDone}
        onTutorialComplete={() =>
          onUpdateTowerSave((prev) => ({ ...prev, tutorialBossDone: true }))
        }
        onToggleMute={onToggleMute}
        onBossVictory={handleBossVictory}
        onBackMap={() => setView('MAP')}
      />
    );
  }

  // GRADUATION SCREEN (after defeating Grand Sentinel-28 at Floor 13)
  return (
    <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#0B0F17] p-6 text-center text-[#F1F5F9]">
      <motion.div
        initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
        animate={{ opacity: 1, scale: 1 }}
        className="flex max-w-lg flex-col items-center gap-5 rounded-2xl border border-[#34D399]/50 bg-[#131A26] p-8 shadow-[0_0_40px_rgba(52,211,153,0.18)]"
      >
        <img src={assetUrl('iconTrophy')} alt="Huy hiệu Tốt nghiệp" className="h-20 w-18 object-contain" />
        <h1 className="font-code text-2xl font-bold tracking-wider text-[#34D399] sm:text-3xl">
          TỐT NGHIỆP THÁP TÂN THỦ!
        </h1>
        <p className="text-sm leading-relaxed text-[#CBD5E1]">
          Chúc mừng bạn đã chinh phục đủ <strong>13/13 Tầng (Tin học 10 · Bài 16 → Bài 28)</strong> và đánh bại Trùm Cuối <span className="font-code text-[#C084FC]">Grand Sentinel-28</span>! Bạn đã sẵn sàng bước vào Đấu trường Thuật toán <strong>ShortQuest</strong>!
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onGoShortQuest}
            className="h-12 min-w-[210px] cursor-pointer rounded-lg bg-[#22D3EE] px-6 font-code text-sm font-bold text-[#08202B] shadow-[0_0_20px_rgba(34,211,238,0.3)] transition hover:brightness-110"
          >
            VÀO SHORTQUEST ARENA →
          </button>
          <button
            type="button"
            onClick={() => setView('MAP')}
            className="h-12 cursor-pointer rounded-lg border border-[#263248] bg-[#0F1520] px-5 font-code text-xs font-semibold text-[#94A3B8] hover:text-[#F1F5F9]"
          >
            Xem lại Bản đồ 13 Tầng
          </button>
        </div>
      </motion.div>
    </div>
  );
}
