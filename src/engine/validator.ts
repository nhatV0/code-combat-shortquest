import type { ShortQuest } from '../data/shortquests';
import type { RandomTestPacket } from './testGenerator';
import { executePythonFunction, MAX_OPERATION_STEPS } from './pythonRunner';

export type ValidationTier =
  | 'TIER1_WIN'
  | 'TIER2_VALID_SLOW'
  | 'TIER3_NEAR_MISS'
  | 'HARD_FAIL';

export interface DuelEvaluationRequest {
  quest: ShortQuest;
  playerCode: string;
  randomTest: RandomTestPacket;
  shieldAvailable: boolean;
  playerElapsedMs: number;
  botSimulatedSubmitMs: number;
}

export interface DuelEvaluationResult {
  tier: ValidationTier;
  playerSteps: number;
  botSteps: number;
  playerTrace: number[];
  botTrace: number[];
  isLuckUpset: boolean;
  shouldRacePlayback: boolean;
  playerOutput?: unknown;
  expectedOutput?: unknown;
  reasonShort: string;
  errorLine?: number;
  stepLimitHit: boolean;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  return false;
}

function formatShort(val: unknown): string {
  if (val === undefined) return 'None';
  try {
    const s = JSON.stringify(val);
    return s.length > 26 ? `${s.slice(0, 23)}...` : s;
  } catch {
    return String(val);
  }
}

function isNearMissOutput(got: unknown, expected: unknown): boolean {
  if (got === null || got === undefined) return false;

  // Off-by-one integer
  if (typeof got === 'number' && typeof expected === 'number') {
    if (Math.abs(got - expected) <= 1) return true;
  }

  // Stringified number vs number
  if (typeof got === 'string' && typeof expected === 'number' && Number(got.trim()) === expected) {
    return true;
  }

  // Reversed 2-element pair or off-by-one index pair (e.g. [1,0] vs [0,1] or [1,2] vs [0,1])
  if (Array.isArray(got) && Array.isArray(expected) && got.length === expected.length) {
    if (got.length === 2 && got[0] === expected[1] && got[1] === expected[0]) return true;
    const allCloseNums = got.every(
      (v, i) => typeof v === 'number' && typeof expected[i] === 'number' && Math.abs(v - (expected[i] as number)) <= 1
    );
    if (allCloseNums) return true;
  }

  return false;
}

export function evaluateDuel(req: DuelEvaluationRequest): DuelEvaluationResult {
  const { quest, playerCode, randomTest, shieldAvailable, playerElapsedMs, botSimulatedSubmitMs } = req;

  // Run Bot on the exact same Random Test Case first so race comparison is always ready
  const botRun = executePythonFunction(quest.botCode, quest.fnName, randomTest.args);
  const botSteps = Math.max(1, botRun.steps);

  // 1. Run Player on Random Test Case
  const playerRaceRun = executePythonFunction(playerCode, quest.fnName, randomTest.args);

  if (playerRaceRun.status === 'STEP_LIMIT') {
    return {
      tier: 'HARD_FAIL',
      playerSteps: MAX_OPERATION_STEPS,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: false,
      reasonShort: `Quá tải > ${MAX_OPERATION_STEPS} bước`,
      stepLimitHit: true,
    };
  }

  if (playerRaceRun.status === 'SYNTAX_ERROR' || playerRaceRun.status === 'RUNTIME_ERROR') {
    if (shieldAvailable) {
      return {
        tier: 'TIER3_NEAR_MISS',
        playerSteps: playerRaceRun.steps,
        botSteps,
        playerTrace: playerRaceRun.tracePoints,
        botTrace: botRun.tracePoints,
        isLuckUpset: false,
        shouldRacePlayback: false,
        reasonShort: `Dòng ${playerRaceRun.errorLine ?? 1}: ${playerRaceRun.errorMessage ?? 'Lỗi cú pháp'}`,
        errorLine: playerRaceRun.errorLine ?? 1,
        stepLimitHit: false,
      };
    }
    return {
      tier: 'HARD_FAIL',
      playerSteps: playerRaceRun.steps,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: false,
      reasonShort: `Dòng ${playerRaceRun.errorLine ?? 1}: ${playerRaceRun.errorMessage ?? 'Lỗi chạy code'}`,
      errorLine: playerRaceRun.errorLine ?? 1,
      stepLimitHit: false,
    };
  }

  // 2. Check Anti-Hardcode Sanity Cases (separate from displayed examples)
  let sanityPassed = 0;
  let failedSanity: { got: unknown; expected: unknown } | null = null;
  for (const sc of quest.sanityCases) {
    const r = executePythonFunction(playerCode, quest.fnName, sc.args);
    if (r.status === 'OK' && deepEqual(r.output, sc.expected)) {
      sanityPassed++;
    } else if (!failedSanity) {
      failedSanity = { got: r.output, expected: sc.expected };
    }
  }

  const raceMatched = deepEqual(playerRaceRun.output, randomTest.expected);

  // 3. Evaluate Tier 3 (Near-Miss Shield) if output slightly missed and shield is ready
  if (!raceMatched || sanityPassed < quest.sanityCases.length) {
    const mismatchGot = !raceMatched ? playerRaceRun.output : failedSanity?.got;
    const mismatchExp = !raceMatched ? randomTest.expected : failedSanity?.expected;
    const nearMiss =
      isNearMissOutput(mismatchGot, mismatchExp) ||
      (raceMatched && sanityPassed > 0) ||
      (!raceMatched && sanityPassed === quest.sanityCases.length);

    if (shieldAvailable && nearMiss) {
      return {
        tier: 'TIER3_NEAR_MISS',
        playerSteps: playerRaceRun.steps,
        botSteps,
        playerTrace: playerRaceRun.tracePoints,
        botTrace: botRun.tracePoints,
        isLuckUpset: false,
        shouldRacePlayback: false,
        playerOutput: mismatchGot,
        expectedOutput: mismatchExp,
        reasonShort: `Got ${formatShort(mismatchGot)} ≠ ${formatShort(mismatchExp)}`,
        stepLimitHit: false,
      };
    }

    // Wrong output on race test (still plays short race crash visual unless sanity-hardcode failed)
    return {
      tier: 'HARD_FAIL',
      playerSteps: playerRaceRun.steps,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: !raceMatched ? true : false,
      playerOutput: mismatchGot,
      expectedOutput: mismatchExp,
      reasonShort: `Got ${formatShort(mismatchGot)} ≠ ${formatShort(mismatchExp)}`,
      stepLimitHit: false,
    };
  }

  // 4. Both Sanity + Random Race Test PASSED 100%! Now compare algorithmic speed!
  const playerSteps = Math.max(1, playerRaceRun.steps);
  const playerWonSpeed =
    playerSteps < botSteps || (playerSteps === botSteps && playerElapsedMs <= botSimulatedSubmitMs);

  if (playerWonSpeed) {
    // Luck Upset bonus (+5 DMG critical) when random test favored early exit / skewed profile
    const isLuckUpset =
      (randomTest.profile === 'BEST' || randomTest.profile === 'SKEWED') &&
      playerSteps <= Math.ceil(botSteps * 0.72);

    return {
      tier: 'TIER1_WIN',
      playerSteps,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset,
      shouldRacePlayback: true,
      playerOutput: playerRaceRun.output,
      expectedOutput: randomTest.expected,
      reasonShort: isLuckUpset
        ? `Lật kèo · ${playerSteps} vs ${botSteps} bước`
        : `${playerSteps} vs ${botSteps} bước`,
      stepLimitHit: false,
    };
  }

  // Tier 2: Valid logic, just slower than Bot -> gentle penalty, no harsh red fail!
  return {
    tier: 'TIER2_VALID_SLOW',
    playerSteps,
    botSteps,
    playerTrace: playerRaceRun.tracePoints,
    botTrace: botRun.tracePoints,
    isLuckUpset: false,
    shouldRacePlayback: true,
    playerOutput: playerRaceRun.output,
    expectedOutput: randomTest.expected,
    reasonShort: `Đúng · ${playerSteps} vs ${botSteps} bước`,
    stepLimitHit: false,
  };
}
