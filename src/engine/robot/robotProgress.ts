import { ROBOT_LEVELS } from '../../data/robot/robotLevels';

export const ROBOT_SAVE_KEY = 'codecombat_robot_v1';

export interface RobotLevelProgress {
  stars: number;
  code: string;
}

export interface RobotSaveV1 {
  version: 1;
  levels: Record<string, RobotLevelProgress>;
  unlockAll: boolean;
}

export function createDefaultRobotSave(): RobotSaveV1 {
  return { version: 1, levels: {}, unlockAll: false };
}

/** Defensive load: corrupted data falls back to a fresh save instead of a blank screen. */
export function loadRobotSave(storage: Pick<Storage, 'getItem'> | undefined = globalThis.localStorage): RobotSaveV1 {
  try {
    const raw = storage?.getItem(ROBOT_SAVE_KEY);
    if (!raw) return createDefaultRobotSave();
    const parsed = JSON.parse(raw) as Partial<RobotSaveV1>;
    if (parsed.version !== 1 || typeof parsed.levels !== 'object' || parsed.levels === null) {
      return createDefaultRobotSave();
    }
    const levels: Record<string, RobotLevelProgress> = {};
    for (const [id, p] of Object.entries(parsed.levels)) {
      if (!ROBOT_LEVELS.some((l) => l.id === id) || typeof p !== 'object' || p === null) continue;
      const stars = Math.max(0, Math.min(3, Math.trunc(Number((p as RobotLevelProgress).stars) || 0)));
      const code = typeof (p as RobotLevelProgress).code === 'string' ? (p as RobotLevelProgress).code.slice(0, 8000) : '';
      levels[id] = { stars, code };
    }
    return { version: 1, levels, unlockAll: parsed.unlockAll === true };
  } catch {
    return createDefaultRobotSave();
  }
}

export function persistRobotSave(save: RobotSaveV1, storage: Pick<Storage, 'setItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.setItem(ROBOT_SAVE_KEY, JSON.stringify(save));
  } catch {
    /* storage full or blocked: progress stays in memory */
  }
}

export function clearRobotSave(storage: Pick<Storage, 'removeItem'> | undefined = globalThis.localStorage): void {
  try {
    storage?.removeItem(ROBOT_SAVE_KEY);
  } catch {
    /* ignore */
  }
}

/** A level is open when the previous one has at least 1 star (or the teacher unlocked all). */
export function isRobotLevelUnlocked(save: RobotSaveV1, levelId: string): boolean {
  if (save.unlockAll) return true;
  const idx = ROBOT_LEVELS.findIndex((l) => l.id === levelId);
  if (idx <= 0) return idx === 0;
  return (save.levels[ROBOT_LEVELS[idx - 1].id]?.stars ?? 0) > 0;
}

export function recordRobotResult(save: RobotSaveV1, levelId: string, stars: number, code: string): RobotSaveV1 {
  const prev = save.levels[levelId];
  return {
    ...save,
    levels: {
      ...save.levels,
      [levelId]: { stars: Math.max(prev?.stars ?? 0, stars), code },
    },
  };
}

export function saveRobotDraft(save: RobotSaveV1, levelId: string, code: string): RobotSaveV1 {
  const prev = save.levels[levelId];
  return { ...save, levels: { ...save.levels, [levelId]: { stars: prev?.stars ?? 0, code } } };
}

export function getRobotTotals(save: RobotSaveV1): { stars: number; maxStars: number; cleared: number; total: number } {
  let stars = 0;
  let cleared = 0;
  for (const l of ROBOT_LEVELS) {
    const s = save.levels[l.id]?.stars ?? 0;
    stars += s;
    if (s > 0) cleared++;
  }
  return { stars, maxStars: ROBOT_LEVELS.length * 3, cleared, total: ROBOT_LEVELS.length };
}
