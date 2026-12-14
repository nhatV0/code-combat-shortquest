import { DEFAULT_HERO_ID } from './fantasyRegistry';

export const SAVE_STORAGE_KEY_V1 = 'codecombat_shortquest_save_v1';
export const SAVE_STORAGE_KEY_V2 = 'codecombat_save_v2';
export const SAVE_STORAGE_KEY = 'codecombat_save_v3';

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

export interface LocalDemoProfile {
  id: string;
  displayName: string;
  className: string;
  selectedHeroId: string;
  updatedAt: number;
}

export interface AuthSaveState {
  mode: 'local_demo';
  activeProfileId: string | null;
  profiles: LocalDemoProfile[];
}

export interface CodeCombatSaveV3 {
  version: 3;
  muted: boolean;
  auth: AuthSaveState;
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

export function createDefaultAuthState(): AuthSaveState {
  return {
    mode: 'local_demo',
    activeProfileId: null,
    profiles: [],
  };
}

const DEFAULT_SAVE_V3: CodeCombatSaveV3 = {
  version: 3,
  muted: false,
  auth: createDefaultAuthState(),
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

function sanitizeTower(raw?: Partial<TowerProgressSave>): TowerProgressSave {
  return {
    unlockedFloor: Math.max(1, Math.min(13, raw?.unlockedFloor ?? 1)),
    teacherUnlockAll: Boolean(raw?.teacherUnlockAll),
    tutorialLabDone: Boolean(raw?.tutorialLabDone),
    tutorialBossDone: Boolean(raw?.tutorialBossDone),
    graduated: Boolean(raw?.graduated),
    floors: raw?.floors ?? {},
  };
}

function sanitizeRecords(raw?: Partial<SaveRecords>): SaveRecords {
  return {
    wins: raw?.wins ?? 0,
    losses: raw?.losses ?? 0,
    bestCombo: raw?.bestCombo ?? 0,
    bestAvgSteps: raw?.bestAvgSteps ?? null,
    totalMatches: raw?.totalMatches ?? 0,
  };
}

function sanitizeAuth(raw?: Partial<AuthSaveState>): AuthSaveState {
  const profiles: LocalDemoProfile[] = Array.isArray(raw?.profiles)
    ? raw.profiles
        .filter((p): p is LocalDemoProfile => Boolean(p && typeof p.id === 'string'))
        .slice(0, 6)
        .map((p) => ({
          id: p.id,
          displayName: String(p.displayName || 'Tân Binh').slice(0, 24),
          className: String(p.className || '').slice(0, 12),
          selectedHeroId: p.selectedHeroId || DEFAULT_HERO_ID,
          updatedAt: typeof p.updatedAt === 'number' ? p.updatedAt : Date.now(),
        }))
    : [];
  const activeProfileId =
    raw?.activeProfileId && profiles.some((p) => p.id === raw.activeProfileId)
      ? raw.activeProfileId
      : profiles[0]?.id ?? null;

  return {
    mode: 'local_demo',
    activeProfileId,
    profiles,
  };
}

export function loadSaveDataV3(): CodeCombatSaveV3 {
  try {
    const rawV3 = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV3) {
      const parsed = JSON.parse(rawV3) as Partial<CodeCombatSaveV3>;
      if (parsed.version === 3) {
        return {
          version: 3,
          muted: Boolean(parsed.muted),
          auth: sanitizeAuth(parsed.auth),
          shortQuest: {
            activeMatch: parsed.shortQuest?.activeMatch ?? null,
            records: sanitizeRecords(parsed.shortQuest?.records),
          },
          tower: sanitizeTower(parsed.tower),
        };
      }
    }

    // Auto-migrate v2 -> v3 preserving 100% Tower & ShortQuest progress
    const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY_V2);
    if (rawV2) {
      const v2 = JSON.parse(rawV2) as Partial<CodeCombatSaveV2>;
      if (v2.version === 2) {
        const migrated: CodeCombatSaveV3 = {
          version: 3,
          muted: Boolean(v2.muted),
          auth: createDefaultAuthState(),
          shortQuest: {
            activeMatch: v2.shortQuest?.activeMatch ?? null,
            records: sanitizeRecords(v2.shortQuest?.records),
          },
          tower: sanitizeTower(v2.tower),
        };
        persistSaveDataV3(migrated);
        return migrated;
      }
    }

    // Auto-migrate legacy v1 ShortQuest progress -> v3
    const rawV1 = window.localStorage.getItem(SAVE_STORAGE_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as Partial<ShortQuestSaveV1>;
      if (v1.version === 1) {
        const migrated: CodeCombatSaveV3 = {
          version: 3,
          muted: Boolean(v1.muted),
          auth: createDefaultAuthState(),
          shortQuest: {
            activeMatch: v1.activeMatch ?? null,
            records: sanitizeRecords(v1.records),
          },
          tower: createDefaultTowerSave(),
        };
        persistSaveDataV3(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore storage/parse failures safely
  }
  return structuredClone(DEFAULT_SAVE_V3);
}

export function persistSaveDataV3(data: CodeCombatSaveV3): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota/privacy mode failures safely
  }
}

export function resetSaveDataV3(): CodeCombatSaveV3 {
  const fresh = structuredClone(DEFAULT_SAVE_V3);
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V2);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V1);
  } catch {
    // Ignore
  }
  return fresh;
}

/**
 * AuthAdapter interface (currently implemented by LocalDemoAuthAdapter).
 * Future remote account / tournament login only needs to swap this adapter.
 */
export interface AuthAdapter {
  getActiveProfile(auth: AuthSaveState): LocalDemoProfile | null;
  signInDemo(
    auth: AuthSaveState,
    input: { displayName: string; className?: string }
  ): AuthSaveState;
  selectProfile(auth: AuthSaveState, profileId: string): AuthSaveState;
  signOut(auth: AuthSaveState): AuthSaveState;
}

export const LocalDemoAuthAdapter: AuthAdapter = {
  getActiveProfile(auth) {
    if (!auth.activeProfileId) return null;
    return auth.profiles.find((p) => p.id === auth.activeProfileId) ?? null;
  },

  signInDemo(auth, input) {
    const cleanName = input.displayName.trim().slice(0, 24) || 'Hiệp Sĩ Tân Binh';
    const cleanClass = (input.className ?? '').trim().slice(0, 12);
    const now = Date.now();

    const existing = auth.profiles.find(
      (p) =>
        p.displayName.toLowerCase() === cleanName.toLowerCase() &&
        p.className.toLowerCase() === cleanClass.toLowerCase()
    );

    if (existing) {
      const updated: LocalDemoProfile = { ...existing, updatedAt: now };
      const rest = auth.profiles.filter((p) => p.id !== existing.id);
      return {
        mode: 'local_demo',
        activeProfileId: updated.id,
        profiles: [updated, ...rest].slice(0, 6),
      };
    }

    const created: LocalDemoProfile = {
      id: `demo_${now.toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      displayName: cleanName,
      className: cleanClass,
      selectedHeroId: DEFAULT_HERO_ID,
      updatedAt: now,
    };

    return {
      mode: 'local_demo',
      activeProfileId: created.id,
      profiles: [created, ...auth.profiles].slice(0, 6),
    };
  },

  selectProfile(auth, profileId) {
    const found = auth.profiles.find((p) => p.id === profileId);
    if (!found) return auth;
    const updated: LocalDemoProfile = { ...found, updatedAt: Date.now() };
    const rest = auth.profiles.filter((p) => p.id !== profileId);
    return {
      mode: 'local_demo',
      activeProfileId: updated.id,
      profiles: [updated, ...rest].slice(0, 6),
    };
  },

  signOut(auth) {
    return {
      ...auth,
      activeProfileId: null,
    };
  },
};

// Backward-compatible v2 & v1 helpers kept intact
export function loadSaveDataV2(): CodeCombatSaveV2 {
  const v3 = loadSaveDataV3();
  return {
    version: 2,
    muted: v3.muted,
    shortQuest: v3.shortQuest,
    tower: v3.tower,
  };
}

export function persistSaveDataV2(data: CodeCombatSaveV2): void {
  const v3 = loadSaveDataV3();
  persistSaveDataV3({
    ...v3,
    muted: data.muted,
    shortQuest: data.shortQuest,
    tower: data.tower,
  });
}

export function resetSaveDataV2(): CodeCombatSaveV2 {
  const fresh = resetSaveDataV3();
  return {
    version: 2,
    muted: fresh.muted,
    shortQuest: fresh.shortQuest,
    tower: fresh.tower,
  };
}

export function loadSaveData(): ShortQuestSaveV1 {
  const v3 = loadSaveDataV3();
  return {
    version: 1,
    activeMatch: v3.shortQuest.activeMatch,
    records: v3.shortQuest.records,
    muted: v3.muted,
  };
}

export function persistSaveData(data: ShortQuestSaveV1): void {
  const v3 = loadSaveDataV3();
  persistSaveDataV3({
    ...v3,
    muted: data.muted,
    shortQuest: {
      activeMatch: data.activeMatch,
      records: data.records,
    },
  });
}

export function resetSaveData(): ShortQuestSaveV1 {
  const fresh = resetSaveDataV3();
  return {
    version: 1,
    activeMatch: fresh.shortQuest.activeMatch,
    records: fresh.shortQuest.records,
    muted: fresh.muted,
  };
}
