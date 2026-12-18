import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { assetUrl, type LoadedAssetMap } from '../../render/assetManifest';
import { getTowerFloor } from '../../data/tower';
import { getFloorRelics, TOWER_RELICS, type TowerRelicSpec } from '../../data/tower/relics';
import { getFloorV4Spec } from '../../data/tower/towerV4Data';
import type { WorkerCodeRunnerAdapter } from '../../engine/codeRunnerAdapter';
import {
  collectRelicsIntoTower,
  getFloorProgress,
  getFloorStageStars,
  getTotalTowerStars,
  MAX_TOWER_STARS,
  recordFloorStageStars,
  type TowerProgressSave,
} from '../../engine/saveStorage';
import { FloorBossDuel } from './FloorBossDuel';
import { FloorStage1Blocks } from './FloorStage1Blocks';
import { FloorStage2DebugMob } from './FloorStage2DebugMob';
import { GlossaryUnlockProvider } from './GlossaryCodeLine';
import { RelicBagModal } from './RelicBagModal';
import { TowerClimbMapView } from './TowerClimbMapView';

type TowerViewState = 'MAP' | 'STAGE1' | 'STAGE2' | 'STAGE3' | 'GRADUATION';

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
  const [bagOpen, setBagOpen] = useState(false);
  const [lootToast, setLootToast] = useState<TowerRelicSpec | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const floor = getTowerFloor(activeFloorNum);
  const v4Spec = getFloorV4Spec(activeFloorNum);
  const floorRelics = getFloorRelics(activeFloorNum);
  const floorProg = getFloorProgress(towerSave, floor.floor);
  const [s1Stars, s2Stars] = getFloorStageStars(towerSave, floor.floor);

  const handleSelectFloor = (floorNum: number, stage: 1 | 2 | 3 = 1) => {
    setActiveFloorNum(floorNum);
    if (stage === 2) setView('STAGE2');
    else if (stage === 3) setView('STAGE3');
    else setView('STAGE1');
  };

  const handleSwitchStage = (stage: 1 | 2 | 3) => {
    if (stage === 1) setView('STAGE1');
    else if (stage === 2) setView('STAGE2');
    else setView('STAGE3');
  };

  const handleCollectRelic = useCallback(
    (relic: TowerRelicSpec) => {
      onUpdateTowerSave((prev) => collectRelicsIntoTower(prev, [relic.id]));
      setLootToast(relic);
      if (toastTimerRef.current !== null) window.clearTimeout(toastTimerRef.current);
      toastTimerRef.current = window.setTimeout(() => {
        setLootToast(null);
      }, 2800);
    },
    [onUpdateTowerSave]
  );

  const handleSkipOnboarding = useCallback(() => {
    onUpdateTowerSave((prev) => ({
      ...prev,
      guidedOnboardingDone: true,
      tutorialLabDone: true,
      tutorialBossDone: true,
    }));
  }, [onUpdateTowerSave]);

  const handleStage1Complete = useCallback(
    (stars: number) => {
      onUpdateTowerSave((prev) => {
        const cur = getFloorProgress(prev, floor.floor);
        const withStars = recordFloorStageStars(prev, floor.floor, 1, stars);
        return {
          ...withStars,
          tutorialLabDone: true,
          floors: {
            ...withStars.floors,
            [floor.floor]: { ...cur, labDone: true },
          },
        };
      });
    },
    [floor.floor, onUpdateTowerSave]
  );

  const handleStage2Complete = useCallback(
    (stars: number) => {
      onUpdateTowerSave((prev) => {
        const cur = getFloorProgress(prev, floor.floor);
        const withStars = recordFloorStageStars(prev, floor.floor, 2, stars);
        return {
          ...withStars,
          floors: {
            ...withStars.floors,
            [floor.floor]: { ...cur, labDone: true, mobDone: true },
          },
        };
      });
    },
    [floor.floor, onUpdateTowerSave]
  );

  const handleBossVictory = useCallback(
    (bestSteps: number, stars: number) => {
      const isFinalFloor = floor.floor === 13;
      onUpdateTowerSave((prev) => {
        const cur = getFloorProgress(prev, floor.floor);
        const nextBest =
          cur.bestBossSteps === null ? bestSteps : Math.min(cur.bestBossSteps, bestSteps);
        const withStars = recordFloorStageStars(prev, floor.floor, 3, stars);
        return {
          ...withStars,
          tutorialBossDone: true,
          guidedOnboardingDone: prev.guidedOnboardingDone || floor.floor === 1,
          unlockedFloor: Math.min(13, Math.max(prev.unlockedFloor, floor.floor + 1)),
          graduated: prev.graduated || isFinalFloor,
          floors: {
            ...withStars.floors,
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
    },
    [floor.floor, onUpdateTowerSave]
  );

  const collectedCount = towerSave.collectedRelicIds.length;
  const totalStars = getTotalTowerStars(towerSave);

  return (
    <GlossaryUnlockProvider
      collectedRelicIds={towerSave.collectedRelicIds}
      unlockAll={towerSave.teacherUnlockAll}
    >
      {view === 'MAP' && (
        <TowerClimbMapView
          towerSave={towerSave}
          initialFloor={activeFloorNum}
          muted={muted}
          reducedMotion={reducedMotion}
          onSelectFloor={handleSelectFloor}
          onOpenBag={() => setBagOpen(true)}
          onToggleTeacherUnlock={() =>
            onUpdateTowerSave((prev) => ({ ...prev, teacherUnlockAll: !prev.teacherUnlockAll }))
          }
          onToggleMute={onToggleMute}
          onResetTower={onResetTower}
          onGoHome={onGoHome}
          onGoShortQuest={onGoShortQuest}
        />
      )}

      {view === 'STAGE1' && (
        <FloorStage1Blocks
          floor={floor}
          v4Spec={v4Spec}
          assets={assets}
          runner={runner}
          reducedMotion={reducedMotion}
          collectedRelicCount={collectedCount}
          showGuidedOnboarding={floor.floor === 1 && !towerSave.guidedOnboardingDone}
          canJumpStage2={towerSave.teacherUnlockAll || floorProg.labDone || s1Stars > 0}
          canJumpStage3={towerSave.teacherUnlockAll || floorProg.mobDone || s2Stars > 0}
          earnedStars={s1Stars}
          onStageComplete={handleStage1Complete}
          onNextStage={() => setView('STAGE2')}
          onSwitchStage={handleSwitchStage}
          onOpenBag={() => setBagOpen(true)}
          onSkipOnboarding={handleSkipOnboarding}
          onBackMap={() => setView('MAP')}
        />
      )}

      {view === 'STAGE2' && (
        <FloorStage2DebugMob
          floor={floor}
          v4Spec={v4Spec}
          mobRelic={floorRelics.mob}
          assets={assets}
          runner={runner}
          reducedMotion={reducedMotion}
          collectedRelicCount={collectedCount}
          showGuidedOnboarding={floor.floor === 1 && !towerSave.guidedOnboardingDone}
          canJumpStage3={towerSave.teacherUnlockAll || floorProg.mobDone || s2Stars > 0}
          earnedStars={s2Stars}
          onCollectRelic={handleCollectRelic}
          onStageComplete={handleStage2Complete}
          onNextStage={() => setView('STAGE3')}
          onSwitchStage={handleSwitchStage}
          onOpenBag={() => setBagOpen(true)}
          onSkipOnboarding={handleSkipOnboarding}
          onBackMap={() => setView('MAP')}
        />
      )}

      {view === 'STAGE3' && (
        <FloorBossDuel
          floor={floor}
          v4Spec={v4Spec}
          bossRelic={floorRelics.boss}
          assets={assets}
          runner={runner}
          muted={muted}
          reducedMotion={reducedMotion}
          collectedRelicCount={collectedCount}
          showFirstTimeTutorial={floor.floor === 1 && !towerSave.guidedOnboardingDone}
          onTutorialComplete={handleSkipOnboarding}
          onCollectRelic={handleCollectRelic}
          onOpenBag={() => setBagOpen(true)}
          onSwitchStage={handleSwitchStage}
          onToggleMute={onToggleMute}
          onBossVictory={handleBossVictory}
          onBackMap={() => setView('MAP')}
        />
      )}

      {view === 'GRADUATION' && (
        <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center bg-[#141A29] p-6 text-center text-[#FFF8E7]">
          <motion.div
            initial={reducedMotion ? false : { opacity: 0, scale: 0.94 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex max-w-lg flex-col items-center gap-5 rounded-2xl border-[3px] border-[#C88F2B] bg-[#FFF8E7] p-7 text-[#2B1B10] shadow-[0_24px_60px_rgba(0,0,0,0.6)]"
          >
            <img
              src={assetUrl('iconTrophy')}
              alt="Huy hiệu Tốt nghiệp"
              draggable={false}
              className="h-20 w-20 object-contain"
            />
            <h1 className="font-fantasy text-2xl font-bold tracking-wider text-[#147249] sm:text-3xl">
              TỐT NGHIỆP THÁP TÂN THỦ!
            </h1>
            <p className="text-sm leading-relaxed font-semibold text-[#5A3E2B]">
              Bạn đã chinh phục đủ <strong>13/13 Tầng (Tin học 10 · Bài 16 → 28)</strong> và đánh bại Trùm Cuối <strong>Grand Sentinel-28</strong>!
            </p>
            <div className="grid w-full grid-cols-2 gap-3">
              <div className="flex flex-col items-center rounded-xl border border-[#C88F2B]/60 bg-[#FFFFFF] p-3">
                <img src={assetUrl('iconStarFilled')} alt="" className="h-6 w-6 object-contain" />
                <span className="mt-1 font-code text-sm font-black text-[#2B1B10]">
                  {totalStars}/{MAX_TOWER_STARS} Sao
                </span>
              </div>
              <div className="flex flex-col items-center rounded-xl border border-[#C88F2B]/60 bg-[#FFFFFF] p-3">
                <img src={assetUrl('relicPrismChest')} alt="" className="h-6 w-6 object-contain" />
                <span className="mt-1 font-code text-sm font-black text-[#2B1B10]">
                  {collectedCount}/{TOWER_RELICS.length} Cổ Ngữ
                </span>
              </div>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={onGoShortQuest}
                className="min-h-[48px] min-w-[210px] cursor-pointer rounded-xl border-2 border-[#9A6816] bg-[#F4B942] px-6 font-code text-sm font-black text-[#2B1B10] shadow transition hover:brightness-105"
              >
                VÀO SHORTQUEST ARENA →
              </button>
              <button
                type="button"
                onClick={() => setView('MAP')}
                className="min-h-[48px] cursor-pointer rounded-xl border-2 border-[#C88F2B] bg-[#FFFFFF] px-5 font-code text-xs font-bold text-[#2B1B10] hover:bg-[#FEF3C7]"
              >
                Về Bản đồ 13 Tầng
              </button>
            </div>
          </motion.div>
        </div>
      )}

      {/* Global Relic Bag Modal (accessible from Map, Stage 1, Stage 2, Stage 3) */}
      <RelicBagModal
        open={bagOpen}
        collectedIds={towerSave.collectedRelicIds}
        onClose={() => setBagOpen(false)}
      />

      {/* Floating Loot Collected Toast */}
      <AnimatePresence>
        {lootToast && (
          <motion.button
            type="button"
            initial={reducedMotion ? false : { opacity: 0, y: 18, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12 }}
            onClick={() => {
              setLootToast(null);
              setBagOpen(true);
            }}
            className="fixed right-4 bottom-4 z-[60] flex max-w-xs cursor-pointer items-center gap-2.5 rounded-2xl border-2 border-[#F7C95C] bg-[#1E2538]/96 px-3.5 py-2.5 text-left text-[#FFF8E7] shadow-[0_14px_34px_rgba(0,0,0,0.6)]"
          >
            <img
              src={assetUrl(lootToast.iconKey)}
              alt=""
              draggable={false}
              className="h-9 w-9 shrink-0 object-contain"
            />
            <div className="min-w-0">
              <div className="font-code text-[10px] font-bold text-[#F7C95C]">
                ĐÃ CẤT VÀO TÚI CỔ NGỮ
              </div>
              <div className="truncate text-xs font-extrabold text-[#FFF8E7]">
                {lootToast.name}
              </div>
              <div className="font-code text-[10px] text-[#D6CBB8]">Bấm để đọc bí kíp</div>
            </div>
          </motion.button>
        )}
      </AnimatePresence>
    </GlossaryUnlockProvider>
  );
}
