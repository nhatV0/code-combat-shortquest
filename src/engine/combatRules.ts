/**
 * Pure deterministic combat & scoring rules (src/engine/).
 * Zero DOM/window/Date.now/Math.random dependencies so Vitest can verify 100% deterministically.
 */

export const MAX_PLAYER_HP = 100;

export interface TowerDuelState {
  playerHp: number;
  botHp: number;
  maxBossHp: number;
  combo: number;
  maxCombo: number;
  lossStreak: number;
  bestSteps: number | null;
}

export interface TowerRoundResolutionInput {
  outcome: 'WIN' | 'VALID_SLOW' | 'FAIL';
  playerSteps?: number;
  isLuckUpset?: boolean;
}

export interface TowerRoundResolutionResult {
  nextState: TowerDuelState;
  bossDamage: number;
  playerDamage: number;
  healedHp: number;
  victory: boolean;
  defeat: boolean;
  victoryStars: 1 | 2 | 3;
}

/**
 * GAME_SPEC v7.0 — Tower Stage 3 (1-Shot Dứt Điểm):
 * - TIER1_WIN: Instant 100% HP finish in 1 round (no repetitive re-submitting the same code!).
 * - TIER2_VALID_SLOW: Deals 50% maxBossHp damage + player takes 15 dmg & unlocks optimization hint.
 * - HARD_FAIL / Timeout: Player takes 30 dmg.
 */
export function resolveTowerStage3Round(
  state: TowerDuelState,
  input: TowerRoundResolutionInput
): TowerRoundResolutionResult {
  let nextPlayerHp = state.playerHp;
  let nextBotHp = state.botHp;
  let nextCombo = state.combo;
  let nextMaxCombo = state.maxCombo;
  let nextLossStreak = state.lossStreak;
  let nextBestSteps = state.bestSteps;
  let bossDamage = 0;
  let playerDamage = 0;
  let healedHp = 0;

  if (input.outcome === 'WIN') {
    nextCombo = state.combo + 1;
    nextMaxCombo = Math.max(state.maxCombo, nextCombo);
    nextLossStreak = 0;
    if (typeof input.playerSteps === 'number') {
      nextBestSteps =
        nextBestSteps === null ? input.playerSteps : Math.min(nextBestSteps, input.playerSteps);
    }
    // 1-Shot knockout!
    bossDamage = state.botHp;
    nextBotHp = 0;
  } else if (input.outcome === 'VALID_SLOW') {
    // Valid output but slower than target: deal 50% max HP damage & gentle -15 HP feedback
    bossDamage = Math.min(state.botHp, Math.ceil(state.maxBossHp * 0.5));
    nextBotHp = Math.max(0, state.botHp - bossDamage);
    playerDamage = 15;
    nextPlayerHp = Math.max(0, state.playerHp - playerDamage);
    nextCombo = 0;
    nextLossStreak = state.lossStreak + 1;
    if (typeof input.playerSteps === 'number') {
      nextBestSteps =
        nextBestSteps === null ? input.playerSteps : Math.min(nextBestSteps, input.playerSteps);
    }
  } else {
    playerDamage = 30;
    nextPlayerHp = Math.max(0, state.playerHp - playerDamage);
    nextCombo = 0;
    nextLossStreak = state.lossStreak + 1;
  }

  const victory = nextBotHp <= 0;
  const defeat = !victory && nextPlayerHp <= 0;
  const victoryStars: 1 | 2 | 3 = nextPlayerHp >= 85 ? 3 : nextPlayerHp >= 50 ? 2 : 1;

  return {
    nextState: {
      playerHp: nextPlayerHp,
      botHp: nextBotHp,
      maxBossHp: state.maxBossHp,
      combo: nextCombo,
      maxCombo: nextMaxCombo,
      lossStreak: nextLossStreak,
      bestSteps: nextBestSteps,
    },
    bossDamage,
    playerDamage,
    healedHp,
    victory,
    defeat,
    victoryStars,
  };
}

export interface ShortQuestCombatState {
  stage: number;
  totalStages: number;
  playerHp: number;
  botHp: number;
  combo: number;
  maxCombo: number;
  lossStreak: number;
}

export interface ShortQuestResolutionInput {
  outcome: 'WIN' | 'VALID_SLOW' | 'FAIL';
  isLuckUpset?: boolean;
}

export interface ShortQuestResolutionResult {
  nextState: ShortQuestCombatState;
  bossDamage: number;
  playerDamage: number;
  healedHp: number;
  bonusHintUnlocked: boolean;
  matchStatus: 'CONTINUE' | 'MATCH_VICTORY' | 'MATCH_DEFEAT';
}

/**
 * GAME_SPEC v7.0 — ShortQuest 1v1 (5 stages, 100 HP each):
 * - WIN: 35 dmg (+10 if combo >= 2, +5 if Luck Upset), +10 HP heal at combo === 2.
 * - VALID_SLOW: player -15 HP, unlocks hint next round.
 * - FAIL / Timeout: player -30 HP, unlocks hint if lossStreak >= 2.
 */
export function resolveShortQuestRound(
  state: ShortQuestCombatState,
  input: ShortQuestResolutionInput
): ShortQuestResolutionResult {
  let nextPlayerHp = state.playerHp;
  let nextBotHp = state.botHp;
  let nextCombo = state.combo;
  let nextMaxCombo = state.maxCombo;
  let nextLossStreak = state.lossStreak;
  let bossDamage = 0;
  let playerDamage = 0;
  let healedHp = 0;
  let bonusHintUnlocked = false;

  if (input.outcome === 'WIN') {
    nextCombo = state.combo + 1;
    nextMaxCombo = Math.max(state.maxCombo, nextCombo);
    nextLossStreak = 0;
    bossDamage = 35 + (nextCombo >= 2 ? 10 : 0) + (input.isLuckUpset ? 5 : 0);
    nextBotHp = Math.max(0, state.botHp - bossDamage);
    if (nextCombo === 2) {
      healedHp = Math.min(MAX_PLAYER_HP - state.playerHp, 10);
      nextPlayerHp = Math.min(MAX_PLAYER_HP, state.playerHp + 10);
    }
  } else if (input.outcome === 'VALID_SLOW') {
    playerDamage = 15;
    nextPlayerHp = Math.max(0, state.playerHp - playerDamage);
    nextCombo = 0;
    nextLossStreak = state.lossStreak + 1;
    bonusHintUnlocked = true;
  } else {
    playerDamage = 30;
    nextPlayerHp = Math.max(0, state.playerHp - playerDamage);
    nextCombo = 0;
    nextLossStreak = state.lossStreak + 1;
    bonusHintUnlocked = nextLossStreak >= 2;
  }

  let matchStatus: 'CONTINUE' | 'MATCH_VICTORY' | 'MATCH_DEFEAT' = 'CONTINUE';
  if (nextBotHp <= 0) {
    matchStatus = 'MATCH_VICTORY';
  } else if (nextPlayerHp <= 0) {
    matchStatus = 'MATCH_DEFEAT';
  } else if (state.stage >= state.totalStages) {
    matchStatus = nextPlayerHp >= nextBotHp ? 'MATCH_VICTORY' : 'MATCH_DEFEAT';
  }

  return {
    nextState: {
      stage: state.stage,
      totalStages: state.totalStages,
      playerHp: nextPlayerHp,
      botHp: nextBotHp,
      combo: nextCombo,
      maxCombo: nextMaxCombo,
      lossStreak: nextLossStreak,
    },
    bossDamage,
    playerDamage,
    healedHp,
    bonusHintUnlocked,
    matchStatus,
  };
}

// =========================================================================
// v8.0 — ĐẤU TRƯỜNG: 1 Robot, 3 cấp độ, "đúng trước, nhanh sau"
// =========================================================================

export type ArenaLevelNum = 1 | 2 | 3;

export interface ArenaRuleConfig {
  roundsPerMatch: number;
  botMaxHp: number;
  wrongDamage: number;
  timeoutDamage: number;
}

export const ARENA_BASE_DAMAGE = 35;
export const ARENA_SPEED_BONUS = 10;
export const ARENA_FAST_BONUS = 5;
export const ARENA_COMBO_BONUS = 5;

export interface ArenaMatchState {
  roundIndex: number; // 1-based
  totalRounds: number;
  playerHp: number;
  botHp: number;
  botMaxHp: number;
  combo: number;
  maxCombo: number;
}

export type ArenaMatchStatus = 'CONTINUE' | 'MATCH_VICTORY' | 'MATCH_DEFEAT';

export interface ArenaRoundInput {
  /** WIN = đúng (TIER1), VALID_SLOW = đúng nhưng nhiều bước hơn Robot (chỉ cấp 3), TIMEOUT = hết giờ. */
  outcome: 'WIN' | 'VALID_SLOW' | 'TIMEOUT';
  speedBonus?: boolean;
  fastBonus?: boolean;
  /** Đã mở "Xem mô tả" ⇒ không được thưởng thêm sát thương. */
  descriptionViewed?: boolean;
}

export interface ArenaRoundResult {
  nextState: ArenaMatchState;
  bossDamage: number;
  bonusDamage: number;
  playerDamage: number;
  matchStatus: ArenaMatchStatus;
}

function finalStatus(state: ArenaMatchState, isLastRound: boolean): ArenaMatchStatus {
  if (state.botHp <= 0) return 'MATCH_VICTORY';
  if (state.playerHp <= 0) return 'MATCH_DEFEAT';
  if (isLastRound) {
    // So tỉ lệ máu còn lại; hoà thì người chơi thắng.
    return state.playerHp / MAX_PLAYER_HP >= state.botHp / state.botMaxHp ? 'MATCH_VICTORY' : 'MATCH_DEFEAT';
  }
  return 'CONTINUE';
}

/** Kết thúc 1 hiệp (đúng hoặc hết giờ). */
export function resolveArenaRound(
  state: ArenaMatchState,
  cfg: ArenaRuleConfig,
  input: ArenaRoundInput
): ArenaRoundResult {
  let { playerHp, botHp, combo, maxCombo } = state;
  let bossDamage = 0;
  let bonusDamage = 0;
  let playerDamage = 0;

  if (input.outcome === 'TIMEOUT') {
    playerDamage = cfg.timeoutDamage;
    playerHp = Math.max(0, playerHp - playerDamage);
    combo = 0;
  } else {
    combo += 1;
    maxCombo = Math.max(maxCombo, combo);
    if (!input.descriptionViewed) {
      if (input.outcome === 'WIN' && input.speedBonus) bonusDamage += ARENA_SPEED_BONUS;
      if (input.fastBonus) bonusDamage += ARENA_FAST_BONUS;
      if (combo >= 2) bonusDamage += ARENA_COMBO_BONUS;
    }
    bossDamage = ARENA_BASE_DAMAGE + bonusDamage;
    botHp = Math.max(0, botHp - bossDamage);
  }

  const nextState: ArenaMatchState = { ...state, playerHp, botHp, combo, maxCombo };
  return {
    nextState,
    bossDamage,
    bonusDamage,
    playerDamage,
    matchStatus: finalStatus(nextState, state.roundIndex >= state.totalRounds),
  };
}

/** Nộp sai trong hiệp (hiệp vẫn tiếp tục). Khiên đỡ thì không gọi hàm này. */
export function applyArenaWrongAttempt(
  state: ArenaMatchState,
  cfg: ArenaRuleConfig
): { nextState: ArenaMatchState; playerDamage: number; matchStatus: ArenaMatchStatus } {
  const playerHp = Math.max(0, state.playerHp - cfg.wrongDamage);
  const nextState = { ...state, playerHp, combo: 0 };
  return {
    nextState,
    playerDamage: cfg.wrongDamage,
    matchStatus: playerHp <= 0 ? 'MATCH_DEFEAT' : 'CONTINUE',
  };
}

export function arenaVictoryStars(playerHp: number): 1 | 2 | 3 {
  return playerHp >= 85 ? 3 : playerHp >= 50 ? 2 : 1;
}

/** 3 trận thắng liền ⇒ gợi ý lên cấp; 3 trận thua liền ⇒ gợi ý xuống cấp. Chỉ gợi ý. */
export function suggestLevelChange(recentResults: boolean[], level: ArenaLevelNum): 'up' | 'down' | null {
  if (recentResults.length < 3) return null;
  const last3 = recentResults.slice(-3);
  if (level < 3 && last3.every(Boolean)) return 'up';
  if (level > 1 && last3.every((r) => !r)) return 'down';
  return null;
}
