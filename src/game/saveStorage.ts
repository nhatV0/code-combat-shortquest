export const SAVE_STORAGE_KEY_V1 = 'codecombat_shortquest_save_v1';
export const SAVE_STORAGE_KEY = 'codecombat_save_v2';

export interface RoundHistoryEntry {
  stage: number;
  questId: string;
  outcome: 'WIN' | 'VALID_SLOW' | 'FAIL';
  playerSteps: number;
  botSteps: number;
  isLuckUpset: boolean;
}

export interface ActiveMatchSave {
  stage: number;
  playerHp: number;
  botHp: number;
  combo: number;
  maxCombo: number;
  lossStreak: number;
  usedQuestIds: string[];
  roundHistory: RoundHistoryEntry[];
  bonusHintUnlocked: boolean;
}

export interface SaveRecords {
  wins: number;
  losses: number;
  bestCombo: number;
  bestAvgSteps: number | null;
  totalMatches: number;
}

export interface ShortQuestSaveV1 {
  version: 1;
  activeMatch: ActiveMatchSave | null;
  records: SaveRecords;
  muted: boolean;
}

export interface FloorProgressSave {
  labDone: boolean;
  mobDone: boolean;
  bossDone: boolean;
  bestBossSteps: number | null;
}

export interface TowerProgressSave {
  unlockedFloor: number; // 1..13
  teacherUnlockAll: boolean;
  tutorialLabDone: boolean;
  tutorialBossDone: boolean;
  graduated: boolean;
  floors: Record<number, FloorProgressSave>;
}

export interface CodeCombatSaveV2 {
  version: 2;
  muted: boolean;
  shortQuest: {
    activeMatch: ActiveMatchSave | null;
    records: SaveRecords;
  };
  tower: TowerProgressSave;
}

const DEFAULT_RECORDS: SaveRecords = {
  wins: 0,
  losses: 0,
  bestCombo: 0,
  bestAvgSteps: null,
  totalMatches: 0,
};

export function createDefaultTowerSave(): TowerProgressSave {
  return {
    unlockedFloor: 1,
    teacherUnlockAll: false,
    tutorialLabDone: false,
    tutorialBossDone: false,
    graduated: false,
    floors: {},
  };
}

const DEFAULT_SAVE_V2: CodeCombatSaveV2 = {
  version: 2,
  muted: false,
  shortQuest: {
    activeMatch: null,
    records: { ...DEFAULT_RECORDS },
  },
  tower: createDefaultTowerSave(),
};

export function getFloorProgress(tower: TowerProgressSave, floorNum: number): FloorProgressSave {
  return (
    tower.floors[floorNum] ?? {
      labDone: false,
      mobDone: false,
      bossDone: false,
      bestBossSteps: null,
    }
  );
}

export function loadSaveDataV2(): CodeCombatSaveV2 {
  try {
    const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV2) {
      const parsed = JSON.parse(rawV2) as Partial<CodeCombatSaveV2>;
      if (parsed.version === 2) {
        return {
          version: 2,
          muted: Boolean(parsed.muted),
          shortQuest: {
            activeMatch: parsed.shortQuest?.activeMatch ?? null,
            records: {
              wins: parsed.shortQuest?.records?.wins ?? 0,
              losses: parsed.shortQuest?.records?.losses ?? 0,
              bestCombo: parsed.shortQuest?.records?.bestCombo ?? 0,
              bestAvgSteps: parsed.shortQuest?.records?.bestAvgSteps ?? null,
              totalMatches: parsed.shortQuest?.records?.totalMatches ?? 0,
            },
          },
          tower: {
            unlockedFloor: Math.max(1, Math.min(13, parsed.tower?.unlockedFloor ?? 1)),
            teacherUnlockAll: Boolean(parsed.tower?.teacherUnlockAll),
            tutorialLabDone: Boolean(parsed.tower?.tutorialLabDone),
            tutorialBossDone: Boolean(parsed.tower?.tutorialBossDone),
            graduated: Boolean(parsed.tower?.graduated),
            floors: parsed.tower?.floors ?? {},
          },
        };
      }
    }

    // Auto-migrate legacy v1 ShortQuest progress cleanly
    const rawV1 = window.localStorage.getItem(SAVE_STORAGE_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as Partial<ShortQuestSaveV1>;
      if (v1.version === 1) {
        const migrated: CodeCombatSaveV2 = {
          version: 2,
          muted: Boolean(v1.muted),
          shortQuest: {
            activeMatch: v1.activeMatch ?? null,
            records: {
              wins: v1.records?.wins ?? 0,
              losses: v1.records?.losses ?? 0,
              bestCombo: v1.records?.bestCombo ?? 0,
              bestAvgSteps: v1.records?.bestAvgSteps ?? null,
              totalMatches: v1.records?.totalMatches ?? 0,
            },
          },
          tower: createDefaultTowerSave(),
        };
        persistSaveDataV2(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore storage/parse failures safely
  }
  return structuredClone(DEFAULT_SAVE_V2);
}

export function persistSaveDataV2(data: CodeCombatSaveV2): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota/privacy mode failures safely
  }
}

export function resetSaveDataV2(): CodeCombatSaveV2 {
  const fresh = structuredClone(DEFAULT_SAVE_V2);
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V1);
  } catch {
    // Ignore
  }
  return fresh;
}

// Backward-compatible helpers kept intact
export function loadSaveData(): ShortQuestSaveV1 {
  const v2 = loadSaveDataV2();
  return {
    version: 1,
    activeMatch: v2.shortQuest.activeMatch,
    records: v2.shortQuest.records,
    muted: v2.muted,
  };
}

export function persistSaveData(data: ShortQuestSaveV1): void {
  const v2 = loadSaveDataV2();
  v2.muted = data.muted;
  v2.shortQuest = {
    activeMatch: data.activeMatch,
    records: data.records,
  };
  persistSaveDataV2(v2);
}

export function resetSaveData(): ShortQuestSaveV1 {
  const fresh = resetSaveDataV2();
  return {
    version: 1,
    activeMatch: fresh.shortQuest.activeMatch,
    records: fresh.shortQuest.records,
    muted: fresh.muted,
  };
}
