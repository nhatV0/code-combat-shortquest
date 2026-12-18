import { DEFAULT_HERO_ID } from '../data/fantasyRegistry';

export const SAVE_STORAGE_KEY_V1 = 'codecombat_shortquest_save_v1';
export const SAVE_STORAGE_KEY_V2 = 'codecombat_save_v2';
export const SAVE_STORAGE_KEY_V3 = 'codecombat_save_v3';
export const SAVE_STORAGE_KEY = 'codecombat_save_v4';

export const MAX_TOWER_STARS = 117; // 13 floors * 3 stages * 3 stars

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
  /** v8 Đấu trường: cấp độ của trận. Trận v7 (5 ải cố định) không có trường này. */
  level?: 1 | 2 | 3;
  /** v8: các đề đã bốc cho trận (theo thứ tự hiệp). */
  problemIds?: string[];
  /** v8: máu tối đa của Robot ở cấp này. */
  botMaxHp?: number;
  /** v8: mã trận để gom log. */
  matchId?: string;
}

/** Trận đang dở có thuộc Đấu trường v8 không (trận v7 cũ thì bỏ qua, thành tích vẫn giữ). */
export function isArenaActiveMatch(m: ActiveMatchSave | null | undefined): m is ActiveMatchSave & {
  level: 1 | 2 | 3;
  problemIds: string[];
  botMaxHp: number;
} {
  return Boolean(
    m &&
      (m.level === 1 || m.level === 2 || m.level === 3) &&
      Array.isArray(m.problemIds) &&
      m.problemIds.length > 0 &&
      typeof m.botMaxHp === 'number'
  );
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

export type FloorStarsTuple = [number, number, number]; // [stage1Blocks, stage2DebugMob, stage3Boss] (0..3 each)

export interface TowerProgressSave {
  unlockedFloor: number; // 1..13
  teacherUnlockAll: boolean;
  tutorialLabDone: boolean;
  tutorialBossDone: boolean;
  guidedOnboardingDone: boolean;
  graduated: boolean;
  floors: Record<number, FloorProgressSave>;
  stageStars: Record<number, FloorStarsTuple>;
  collectedRelicIds: string[];
}

export interface CodeCombatSaveV2 {
  version: 2;
  muted: boolean;
  shortQuest: {
    activeMatch: ActiveMatchSave | null;
    records: SaveRecords;
  };
  tower: Omit<TowerProgressSave, 'guidedOnboardingDone' | 'stageStars' | 'collectedRelicIds'>;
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
  tower: Partial<TowerProgressSave>;
}

export interface CodeCombatSaveV4 {
  version: 4;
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
    guidedOnboardingDone: false,
    graduated: false,
    floors: {},
    stageStars: {},
    collectedRelicIds: [],
  };
}

export function createDefaultAuthState(): AuthSaveState {
  return {
    mode: 'local_demo',
    activeProfileId: null,
    profiles: [],
  };
}

const DEFAULT_SAVE_V4: CodeCombatSaveV4 = {
  version: 4,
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

export function getFloorStageStars(tower: TowerProgressSave, floorNum: number): FloorStarsTuple {
  const tuple = tower.stageStars?.[floorNum];
  if (Array.isArray(tuple) && tuple.length === 3) {
    return [
      Math.max(0, Math.min(3, Number(tuple[0]) || 0)),
      Math.max(0, Math.min(3, Number(tuple[1]) || 0)),
      Math.max(0, Math.min(3, Number(tuple[2]) || 0)),
    ];
  }
  // Derive baseline stars from legacy lab/mob/boss completion flags if migrating
  const prog = getFloorProgress(tower, floorNum);
  return [prog.labDone ? 3 : 0, prog.mobDone ? 3 : 0, prog.bossDone ? 3 : 0];
}

export function getFloorTotalStars(tower: TowerProgressSave, floorNum: number): number {
  const [s1, s2, s3] = getFloorStageStars(tower, floorNum);
  return s1 + s2 + s3;
}

export function getTotalTowerStars(tower: TowerProgressSave): number {
  let sum = 0;
  for (let f = 1; f <= 13; f++) {
    sum += getFloorTotalStars(tower, f);
  }
  return sum;
}

export function recordFloorStageStars(
  tower: TowerProgressSave,
  floorNum: number,
  stage: 1 | 2 | 3,
  stars: number
): TowerProgressSave {
  const clamped = Math.max(0, Math.min(3, Math.round(stars)));
  const prev = getFloorStageStars(tower, floorNum);
  const nextTuple: FloorStarsTuple = [...prev] as FloorStarsTuple;
  nextTuple[stage - 1] = Math.max(prev[stage - 1], clamped);
  return {
    ...tower,
    stageStars: {
      ...tower.stageStars,
      [floorNum]: nextTuple,
    },
  };
}

export function collectRelicsIntoTower(
  tower: TowerProgressSave,
  relicIds: string[]
): TowerProgressSave {
  if (!relicIds.length) return tower;
  const set = new Set(tower.collectedRelicIds ?? []);
  let changed = false;
  for (const id of relicIds) {
    if (id && !set.has(id)) {
      set.add(id);
      changed = true;
    }
  }
  if (!changed) return tower;
  return {
    ...tower,
    collectedRelicIds: Array.from(set),
  };
}

function sanitizeTower(raw?: Partial<TowerProgressSave>): TowerProgressSave {
  const floors = raw?.floors ?? {};
  const stageStars: Record<number, FloorStarsTuple> = {};
  if (raw?.stageStars && typeof raw.stageStars === 'object') {
    for (const [k, val] of Object.entries(raw.stageStars)) {
      const fn = Number(k);
      if (fn >= 1 && fn <= 13 && Array.isArray(val) && val.length === 3) {
        stageStars[fn] = [
          Math.max(0, Math.min(3, Number(val[0]) || 0)),
          Math.max(0, Math.min(3, Number(val[1]) || 0)),
          Math.max(0, Math.min(3, Number(val[2]) || 0)),
        ];
      }
    }
  }
  const collectedRelicIds = Array.isArray(raw?.collectedRelicIds)
    ? Array.from(new Set(raw.collectedRelicIds.filter((x): x is string => typeof x === 'string')))
    : [];

  return {
    unlockedFloor: Math.max(1, Math.min(13, raw?.unlockedFloor ?? 1)),
    teacherUnlockAll: Boolean(raw?.teacherUnlockAll),
    tutorialLabDone: Boolean(raw?.tutorialLabDone),
    tutorialBossDone: Boolean(raw?.tutorialBossDone),
    guidedOnboardingDone: Boolean(raw?.guidedOnboardingDone),
    graduated: Boolean(raw?.graduated),
    floors,
    stageStars,
    collectedRelicIds,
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

export function loadSaveDataV4(): CodeCombatSaveV4 {
  try {
    const rawV4 = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (rawV4) {
      const parsed = JSON.parse(rawV4) as Partial<CodeCombatSaveV4>;
      if (parsed.version === 4) {
        return {
          version: 4,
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

    // Auto-migrate v3 -> v4
    const rawV3 = window.localStorage.getItem(SAVE_STORAGE_KEY_V3);
    if (rawV3) {
      const v3 = JSON.parse(rawV3) as Partial<CodeCombatSaveV3>;
      if (v3.version === 3) {
        const migrated: CodeCombatSaveV4 = {
          version: 4,
          muted: Boolean(v3.muted),
          auth: sanitizeAuth(v3.auth),
          shortQuest: {
            activeMatch: v3.shortQuest?.activeMatch ?? null,
            records: sanitizeRecords(v3.shortQuest?.records),
          },
          tower: sanitizeTower(v3.tower),
        };
        persistSaveDataV4(migrated);
        return migrated;
      }
    }

    // Auto-migrate v2 -> v4
    const rawV2 = window.localStorage.getItem(SAVE_STORAGE_KEY_V2);
    if (rawV2) {
      const v2 = JSON.parse(rawV2) as Partial<CodeCombatSaveV2>;
      if (v2.version === 2) {
        const migrated: CodeCombatSaveV4 = {
          version: 4,
          muted: Boolean(v2.muted),
          auth: createDefaultAuthState(),
          shortQuest: {
            activeMatch: v2.shortQuest?.activeMatch ?? null,
            records: sanitizeRecords(v2.shortQuest?.records),
          },
          tower: sanitizeTower(v2.tower),
        };
        persistSaveDataV4(migrated);
        return migrated;
      }
    }

    // Auto-migrate v1 -> v4
    const rawV1 = window.localStorage.getItem(SAVE_STORAGE_KEY_V1);
    if (rawV1) {
      const v1 = JSON.parse(rawV1) as Partial<ShortQuestSaveV1>;
      if (v1.version === 1) {
        const migrated: CodeCombatSaveV4 = {
          version: 4,
          muted: Boolean(v1.muted),
          auth: createDefaultAuthState(),
          shortQuest: {
            activeMatch: v1.activeMatch ?? null,
            records: sanitizeRecords(v1.records),
          },
          tower: createDefaultTowerSave(),
        };
        persistSaveDataV4(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore storage/parse failures safely
  }
  return structuredClone(DEFAULT_SAVE_V4);
}

export function persistSaveDataV4(data: CodeCombatSaveV4): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota/privacy mode failures safely
  }
}

export function resetSaveDataV4(): CodeCombatSaveV4 {
  const fresh = structuredClone(DEFAULT_SAVE_V4);
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V3);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V2);
    window.localStorage.removeItem(SAVE_STORAGE_KEY_V1);
  } catch {
    // Ignore
  }
  return fresh;
}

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

// Backward-compatible helpers kept intact
export function loadSaveDataV3(): CodeCombatSaveV3 {
  const v4 = loadSaveDataV4();
  return {
    version: 3,
    muted: v4.muted,
    auth: v4.auth,
    shortQuest: v4.shortQuest,
    tower: v4.tower,
  };
}

export function persistSaveDataV3(data: CodeCombatSaveV3): void {
  const cur = loadSaveDataV4();
  persistSaveDataV4({
    ...cur,
    muted: data.muted,
    auth: data.auth,
    shortQuest: data.shortQuest,
    tower: sanitizeTower(data.tower),
  });
}

export function resetSaveDataV3(): CodeCombatSaveV3 {
  const fresh = resetSaveDataV4();
  return {
    version: 3,
    muted: fresh.muted,
    auth: fresh.auth,
    shortQuest: fresh.shortQuest,
    tower: fresh.tower,
  };
}

export function loadSaveDataV2(): CodeCombatSaveV2 {
  const v4 = loadSaveDataV4();
  return {
    version: 2,
    muted: v4.muted,
    shortQuest: v4.shortQuest,
    tower: v4.tower,
  };
}

export function persistSaveDataV2(data: CodeCombatSaveV2): void {
  const cur = loadSaveDataV4();
  persistSaveDataV4({
    ...cur,
    muted: data.muted,
    shortQuest: data.shortQuest,
    tower: sanitizeTower(data.tower),
  });
}

export function resetSaveDataV2(): CodeCombatSaveV2 {
  const fresh = resetSaveDataV4();
  return {
    version: 2,
    muted: fresh.muted,
    shortQuest: fresh.shortQuest,
    tower: fresh.tower,
  };
}

export function loadSaveData(): ShortQuestSaveV1 {
  const v4 = loadSaveDataV4();
  return {
    version: 1,
    activeMatch: v4.shortQuest.activeMatch,
    records: v4.shortQuest.records,
    muted: v4.muted,
  };
}

export function persistSaveData(data: ShortQuestSaveV1): void {
  const cur = loadSaveDataV4();
  persistSaveDataV4({
    ...cur,
    muted: data.muted,
    shortQuest: {
      activeMatch: data.activeMatch,
      records: data.records,
    },
  });
}

export function resetSaveData(): ShortQuestSaveV1 {
  const fresh = resetSaveDataV4();
  return {
    version: 1,
    activeMatch: fresh.shortQuest.activeMatch,
    records: fresh.shortQuest.records,
    muted: fresh.muted,
  };
}
