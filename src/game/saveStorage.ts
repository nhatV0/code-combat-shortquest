export const SAVE_STORAGE_KEY = 'codecombat_shortquest_save_v1';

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

const DEFAULT_SAVE: ShortQuestSaveV1 = {
  version: 1,
  activeMatch: null,
  records: {
    wins: 0,
    losses: 0,
    bestCombo: 0,
    bestAvgSteps: null,
    totalMatches: 0,
  },
  muted: false,
};

export function loadSaveData(): ShortQuestSaveV1 {
  try {
    const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
    if (!raw) return structuredClone(DEFAULT_SAVE);
    const parsed = JSON.parse(raw) as Partial<ShortQuestSaveV1>;
    if (parsed.version !== 1) return structuredClone(DEFAULT_SAVE);
    return {
      version: 1,
      activeMatch: parsed.activeMatch ?? null,
      records: {
        wins: parsed.records?.wins ?? 0,
        losses: parsed.records?.losses ?? 0,
        bestCombo: parsed.records?.bestCombo ?? 0,
        bestAvgSteps: parsed.records?.bestAvgSteps ?? null,
        totalMatches: parsed.records?.totalMatches ?? 0,
      },
      muted: Boolean(parsed.muted),
    };
  } catch {
    return structuredClone(DEFAULT_SAVE);
  }
}

export function persistSaveData(data: ShortQuestSaveV1): void {
  try {
    window.localStorage.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota/privacy mode failures safely
  }
}

export function resetSaveData(): ShortQuestSaveV1 {
  const fresh = structuredClone(DEFAULT_SAVE);
  try {
    window.localStorage.removeItem(SAVE_STORAGE_KEY);
  } catch {
    // Ignore
  }
  return fresh;
}
