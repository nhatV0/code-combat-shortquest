import { useCallback, useEffect, useRef, useState } from 'react';
import { preloadGameAssets, type LoadedAssetMap } from './render/assetManifest';
import { CityLandingScreen } from './ui/fantasy/CityLandingScreen';
import { LoginGateScreen } from './ui/fantasy/LoginGateScreen';
import { ShortQuestMode } from './ui/ShortQuestMode';
import { TowerMode } from './ui/tower/TowerMode';
import { RobotMode } from './ui/robot/RobotMode';
import { clearRobotSave, createDefaultRobotSave, getRobotTotals, loadRobotSave, type RobotSaveV1 } from './engine/robot/robotProgress';
import { TOWER_FLOORS } from './data/tower';
import { WorkerCodeRunnerAdapter } from './engine/codeRunnerAdapter';
import { DEFAULT_HERO_ID } from './data/fantasyRegistry';
import {
  createDefaultTowerSave,
  getFloorProgress,
  isArenaActiveMatch,
  loadSaveDataV4,
  LocalDemoAuthAdapter,
  persistSaveDataV4,
  resetSaveDataV4,
  type ActiveMatchSave,
  type CodeCombatSaveV4,
  type LocalDemoProfile,
  type SaveRecords,
  type TowerProgressSave,
} from './engine/saveStorage';
import { soundFx } from './audio/soundFx';
import { loadArenaStore, persistArenaStore, type ArenaStoreV8 } from './engine/arenaLog';
import { useReducedMotion } from './ui/hooks/useReducedMotion';

type AppMode = 'BOOT' | 'LOGIN_GATE' | 'CITY_LANDING' | 'TOWER' | 'SHORTQUEST' | 'ROBOT';

const FALLBACK_PROFILE: LocalDemoProfile = {
  id: 'demo_guest',
  displayName: 'Hiệp Sĩ Tân Binh',
  className: '',
  selectedHeroId: DEFAULT_HERO_ID,
  updatedAt: 0,
};

export function App() {
  const reducedMotion = useReducedMotion();
  const runnerRef = useRef<WorkerCodeRunnerAdapter | null>(null);

  const [mode, setMode] = useState<AppMode>('BOOT');
  const [loadProgress, setLoadProgress] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [assets, setAssets] = useState<LoadedAssetMap>({});
  const [save, setSave] = useState<CodeCombatSaveV4>(() => loadSaveDataV4());
  const [robotSave, setRobotSave] = useState<RobotSaveV1>(() => loadRobotSave());
  const [arenaStore, setArenaStore] = useState<ArenaStoreV8>(() => loadArenaStore());

  const updateArenaStore = useCallback((updater: (prev: ArenaStoreV8) => ArenaStoreV8) => {
    setArenaStore((prev) => {
      const next = updater(prev);
      persistArenaStore(next);
      return next;
    });
  }, []);

  // Boot: preload all runtime assets & initialize shared Web Worker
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
        const params = new URLSearchParams(window.location.search);
        const debugScreen = params.get('debug') === 'rig' ? params.get('screen') : null;
        if (debugScreen === 'shortquest') {
          setMode('SHORTQUEST');
        } else if (debugScreen === 'robot') {
          setMode('ROBOT');
        } else if (debugScreen === 'tower') {
          setMode('TOWER');
        } else {
          setMode('LOGIN_GATE');
        }
      })
      .catch(() => {
        if (active) {
          setLoadError('Lỗi khởi tạo tài nguyên.');
          const params = new URLSearchParams(window.location.search);
        const debugScreen = params.get('debug') === 'rig' ? params.get('screen') : null;
        if (debugScreen === 'shortquest') {
          setMode('SHORTQUEST');
        } else if (debugScreen === 'robot') {
          setMode('ROBOT');
        } else if (debugScreen === 'tower') {
          setMode('TOWER');
        } else {
          setMode('LOGIN_GATE');
        }
        }
      });

    return () => {
      active = false;
      runnerRef.current?.dispose();
      soundFx.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const updateSave = useCallback((updater: (prev: CodeCombatSaveV4) => CodeCombatSaveV4) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveDataV4(next);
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

  const handleEnterKingdom = useCallback(
    (input: { displayName: string; className: string }) => {
      updateSave((prev) => ({
        ...prev,
        auth: LocalDemoAuthAdapter.signInDemo(prev.auth, input),
      }));
      setMode('CITY_LANDING');
    },
    [updateSave]
  );

  const handleQuickSelectProfile = useCallback(
    (profileId: string) => {
      updateSave((prev) => ({
        ...prev,
        auth: LocalDemoAuthAdapter.selectProfile(prev.auth, profileId),
      }));
      setMode('CITY_LANDING');
    },
    [updateSave]
  );

  const handleBackToLogin = useCallback(() => {
    setMode('LOGIN_GATE');
  }, []);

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

  const handleResetEverything = useCallback(() => {
    const fresh = resetSaveDataV4();
    soundFx.setMuted(fresh.muted);
    setSave(fresh);
    clearRobotSave();
    setRobotSave(createDefaultRobotSave());
  }, []);

  if (mode === 'BOOT') {
    return (
      <div className="flex min-h-[100dvh] w-full flex-col items-center justify-center gap-3.5 bg-[#1E2538] text-[#FFF8E7]">
        <div className="font-fantasy text-lg font-bold tracking-widest text-[#F7C95C]">
          CODE COMBAT
        </div>
        <div className="h-2 w-52 overflow-hidden rounded-full border border-[#C88F2B]/60 bg-[#0F172A]">
          <div
            className="h-full w-full origin-left bg-[#F4B942] transition-transform duration-150"
            style={{ transform: `scaleX(${loadProgress / 100})` }}
          />
        </div>
        <span className="font-code text-xs text-[#D6CBB8]">
          Đang mở cổng Vương Quốc ({loadProgress}%)
        </span>
      </div>
    );
  }

  if (mode === 'LOGIN_GATE') {
    return (
      <LoginGateScreen
        auth={save.auth}
        muted={save.muted}
        loadError={loadError}
        onEnterKingdom={handleEnterKingdom}
        onQuickSelectProfile={handleQuickSelectProfile}
        onToggleMute={handleToggleMute}
      />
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
        onGoHome={() => setMode('CITY_LANDING')}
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
        profile={LocalDemoAuthAdapter.getActiveProfile(save.auth) ?? FALLBACK_PROFILE}
        profiles={save.auth.profiles.length ? save.auth.profiles : [FALLBACK_PROFILE]}
        arenaStore={arenaStore}
        onUpdateArenaStore={updateArenaStore}
        onSaveShortQuest={handleSaveShortQuest}
        onToggleMute={handleToggleMute}
        onGoHome={() => setMode('CITY_LANDING')}
      />
    );
  }

  if (mode === 'ROBOT') {
    return (
      <RobotMode
        runner={runnerRef.current}
        save={robotSave}
        onSaveChange={setRobotSave}
        reducedMotion={reducedMotion}
        muted={save.muted}
        onToggleMute={handleToggleMute}
        onGoHome={() => setMode('CITY_LANDING')}
      />
    );
  }

  // CITY_LANDING — Gunny-style Fantasy Kingdom City Map (2 Static Fortresses + 5 Spinning Blue Dungeons)
  const clearedFloors = TOWER_FLOORS.filter((f) => getFloorProgress(save.tower, f.floor).bossDone).length;
  const robotTotals = getRobotTotals(robotSave);
  const activeProfile = LocalDemoAuthAdapter.getActiveProfile(save.auth) ?? FALLBACK_PROFILE;

  return (
    <CityLandingScreen
      profile={activeProfile}
      clearedFloors={clearedFloors}
      unlockedFloor={save.tower.unlockedFloor}
      graduated={save.tower.graduated}
      shortQuestRecords={save.shortQuest.records}
      hasActiveShortQuest={isArenaActiveMatch(save.shortQuest.activeMatch)}
      activeShortQuestStage={
        isArenaActiveMatch(save.shortQuest.activeMatch) ? save.shortQuest.activeMatch.stage : null
      }
      muted={save.muted}
      onEnterTower={() => setMode('TOWER')}
      onEnterShortQuest={() => setMode('SHORTQUEST')}
      onEnterRobot={() => setMode('ROBOT')}
      robotClearedLevels={robotTotals.cleared}
      robotTotalLevels={robotTotals.total}
      onToggleMute={handleToggleMute}
      onResetEverything={handleResetEverything}
      onBackToLogin={handleBackToLogin}
    />
  );
}

export default App;
