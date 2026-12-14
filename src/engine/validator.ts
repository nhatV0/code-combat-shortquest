import type { ShortQuest } from '../data/shortquests';
import type {
  FloorBossSpec,
  LabStepSpec,
  MobCodeTaskSpec,
  OutputMatchMode,
} from '../data/tower/types';
import type { RandomTestPacket } from './testGenerator';
import type { TowerRandomTestPacket } from './towerTestGenerator';
import {
  executePythonFunction,
  executePythonScript,
  MAX_OPERATION_STEPS,
  type PyAstSummary,
  type RunStatus,
} from './pythonRunner';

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

// =========================================================================
// NOVICE TOWER VALIDATION (Lab Sandbox, Mob Code Wave, Dual-Mode Boss Duel)
// =========================================================================

function normalizeLines(raw: string): string[] {
  const lines = raw
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trimEnd());
  while (lines.length > 0 && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export function compareScriptOutput(
  gotStdout: string,
  expectedStdout: string,
  mode: OutputMatchMode = 'tokens'
): boolean {
  if (mode === 'exact_lines') {
    const a = normalizeLines(gotStdout);
    const b = normalizeLines(expectedStdout);
    return a.length === b.length && a.every((line, i) => line === b[i]);
  }
  const tokA = gotStdout.trim().split(/\s+/).filter(Boolean);
  const tokB = expectedStdout.trim().split(/\s+/).filter(Boolean);
  if (tokA.length !== tokB.length) return false;
  if (mode === 'float_tokens') {
    return tokA.every((va, i) => {
      const vb = tokB[i];
      if (va === vb) return true;
      const na = Number(va);
      const nb = Number(vb);
      return Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= 0.02;
    });
  }
  return tokA.every((va, i) => va === tokB[i]);
}

function isScriptNearMiss(gotStdout: string, expectedStdout: string): string | null {
  const trimmedGot = gotStdout.trim();
  const trimmedExp = expectedStdout.trim();
  if (!trimmedGot) return 'Chưa có lệnh print() xuất kết quả';
  if (trimmedGot.toLowerCase() === trimmedExp.toLowerCase()) {
    return 'Gần đúng: kiểm tra chữ HOA / chữ thường';
  }
  // Ignore punctuation/spacing mismatch on single line
  const compactGot = trimmedGot.replace(/\s+/g, '');
  const compactExp = trimmedExp.replace(/\s+/g, '');
  if (compactGot === compactExp) {
    return 'Gần đúng: kiểm tra dấu cách giữa các phần tử';
  }
  const na = Number(trimmedGot);
  const nb = Number(trimmedExp);
  if (Number.isFinite(na) && Number.isFinite(nb) && Math.abs(na - nb) <= 1.05) {
    return `Gần đúng (${trimmedGot} lệch nhẹ so với ${trimmedExp})`;
  }
  const linesGot = normalizeLines(gotStdout);
  const linesExp = normalizeLines(expectedStdout);
  if (linesGot.length > 0 && linesExp.length > 1 && Math.abs(linesGot.length - linesExp.length) <= 2) {
    return `Gần đúng: đã in ${linesGot.length}/${linesExp.length} dòng`;
  }
  return null;
}

function checkAstRequirements(
  ast: PyAstSummary | undefined,
  opts: {
    requireBinOp?: string;
    requireCall?: string;
    requireDefFn?: string;
    requireDefFns?: string[];
    requireUsesFor?: boolean;
    requireUsesWhile?: boolean;
    requireUsesIf?: boolean;
    requireUsesDel?: boolean;
    requireUsesGlobal?: boolean;
  }
): string | null {
  if (!ast) return null;
  if (opts.requireBinOp && !ast.binOps.includes(opts.requireBinOp)) {
    return `Hãy dùng phép toán '${opts.requireBinOp}' thay vì in sẵn kết quả`;
  }
  if (opts.requireCall && !ast.calls.includes(opts.requireCall)) {
    return `Hãy sử dụng lệnh '${opts.requireCall}' theo yêu cầu`;
  }
  if (opts.requireDefFn && !ast.definedFns.includes(opts.requireDefFn)) {
    return `Thiếu định nghĩa hàm '${opts.requireDefFn}(...)'`;
  }
  if (opts.requireDefFns) {
    for (const fn of opts.requireDefFns) {
      if (!ast.definedFns.includes(fn)) {
        return `Thiếu định nghĩa hàm '${fn}(...)'`;
      }
    }
  }
  if (opts.requireUsesFor && !ast.usesFor) return 'Hãy dùng vòng lặp for cho bài này';
  if (opts.requireUsesWhile && !ast.usesWhile) return 'Hãy dùng vòng lặp while cho bài này';
  if (opts.requireUsesIf && !ast.usesIf) return 'Hãy dùng câu lệnh rẽ nhánh if';
  if (opts.requireUsesDel && !ast.usesDel) return 'Hãy thực hành câu lệnh del';
  if (opts.requireUsesGlobal && !ast.usesGlobal) return 'Hãy dùng từ khóa global theo yêu cầu';
  return null;
}

export interface LabRunRequest {
  step: LabStepSpec;
  code: string;
}

export interface LabRunResult {
  passed: boolean;
  triggeredExpectedError: boolean;
  status: RunStatus;
  stdout: string;
  steps: number;
  errorMessage?: string;
  errorLine?: number;
  feedback: string;
}

export function runLabSandbox(req: LabRunRequest): LabRunResult {
  const { step, code } = req;
  const run = executePythonScript(code, {
    stdinLines: step.stdinLines,
    preboundVars: step.preboundVars,
  });

  const expectedStatus = step.check.expectStatus ?? 'OK';

  // Intentional Error-Lab experiment: student succeeds by triggering the target Python error!
  if (expectedStatus !== 'OK') {
    const statusMatched = run.status === expectedStatus;
    const msgMatched =
      !step.check.errorIncludes ||
      (run.errorMessage ?? '').toLowerCase().includes(step.check.errorIncludes.toLowerCase());

    if (statusMatched && msgMatched) {
      return {
        passed: true,
        triggeredExpectedError: true,
        status: run.status,
        stdout: run.stdout,
        steps: run.steps,
        errorMessage: run.errorMessage,
        errorLine: run.errorLine,
        feedback: `Chính xác! Bạn đã bắt được lỗi mục tiêu (${run.errorMessage ?? run.status}).`,
      };
    }
    if (run.status === 'OK') {
      return {
        passed: false,
        triggeredExpectedError: false,
        status: run.status,
        stdout: run.stdout,
        steps: run.steps,
        feedback: 'Mã chạy không lỗi — hãy giữ nguyên lỗi theo hướng dẫn để quan sát Python báo lỗi gì!',
      };
    }
    return {
      passed: false,
      triggeredExpectedError: false,
      status: run.status,
      stdout: run.stdout,
      steps: run.steps,
      errorMessage: run.errorMessage,
      errorLine: run.errorLine,
      feedback: `Đã báo lỗi khác (${run.errorMessage ?? run.status}). Xem lại gợi ý bước này.`,
    };
  }

  // Normal OK Lab step
  if (run.status !== 'OK') {
    return {
      passed: false,
      triggeredExpectedError: false,
      status: run.status,
      stdout: run.stdout,
      steps: run.steps,
      errorMessage: run.errorMessage,
      errorLine: run.errorLine,
      feedback: `Dòng ${run.errorLine ?? 1}: ${run.errorMessage ?? 'Lỗi thực thi'}`,
    };
  }

  const astErr = checkAstRequirements(run.astSummary, step.check);
  if (astErr) {
    return {
      passed: false,
      triggeredExpectedError: false,
      status: run.status,
      stdout: run.stdout,
      steps: run.steps,
      feedback: astErr,
    };
  }

  if (step.check.expectStdout !== undefined) {
    const ok = compareScriptOutput(run.stdout, step.check.expectStdout, step.check.matchMode ?? 'tokens');
    if (!ok) {
      const hintNear = isScriptNearMiss(run.stdout, step.check.expectStdout);
      return {
        passed: false,
        triggeredExpectedError: false,
        status: run.status,
        stdout: run.stdout,
        steps: run.steps,
        feedback: hintNear ?? `Đầu ra chưa khớp (cần: ${step.check.expectStdout})`,
      };
    }
  }

  if (step.check.expectStdoutIncludes !== undefined) {
    if (!run.stdout.includes(step.check.expectStdoutIncludes)) {
      return {
        passed: false,
        triggeredExpectedError: false,
        status: run.status,
        stdout: run.stdout,
        steps: run.steps,
        feedback: `Kết quả cần chứa '${step.check.expectStdoutIncludes}'`,
      };
    }
  }

  return {
    passed: true,
    triggeredExpectedError: false,
    status: run.status,
    stdout: run.stdout,
    steps: run.steps,
    feedback: 'Hoàn thành bước Lab!',
  };
}

export interface MobCodeEvalRequest {
  task: MobCodeTaskSpec;
  playerCode: string;
  shieldAvailable: boolean;
}

export interface MobCodeEvalResult {
  passed: boolean;
  nearMiss: boolean;
  steps: number;
  stdout?: string;
  reasonShort: string;
  errorLine?: number;
}

export function evaluateMobCodeTask(req: MobCodeEvalRequest): MobCodeEvalResult {
  const { task, playerCode, shieldAvailable } = req;
  let totalSteps = 0;
  let lastStdout = '';

  for (let i = 0; i < task.cases.length; i++) {
    const tc = task.cases[i];
    if (task.execMode === 'script') {
      const r = executePythonScript(playerCode, {
        stdinLines: tc.stdinLines,
        preboundVars: tc.preboundVars,
      });
      totalSteps += r.steps;
      lastStdout = r.stdout;
      if (r.status !== 'OK') {
        return {
          passed: false,
          nearMiss: shieldAvailable && r.status !== 'STEP_LIMIT',
          steps: totalSteps,
          stdout: lastStdout,
          reasonShort: `Dòng ${r.errorLine ?? 1}: ${r.errorMessage ?? 'Lỗi cú pháp'}`,
          errorLine: r.errorLine ?? 1,
        };
      }
      if (task.requireBinOp) {
        const astErr = checkAstRequirements(r.astSummary, { requireBinOp: task.requireBinOp });
        if (astErr) {
          return { passed: false, nearMiss: shieldAvailable, steps: totalSteps, stdout: lastStdout, reasonShort: astErr };
        }
      }
      const exp = tc.expectedStdout ?? '';
      if (!compareScriptOutput(r.stdout, exp, task.matchMode ?? 'tokens')) {
        const nearMsg = isScriptNearMiss(r.stdout, exp);
        return {
          passed: false,
          nearMiss: shieldAvailable && (Boolean(nearMsg) || i > 0),
          steps: totalSteps,
          stdout: lastStdout,
          reasonShort: nearMsg ?? `Test ${i + 1}: nhận '${r.stdout.trim() || '(trống)'}' ≠ '${exp}'`,
        };
      }
    } else {
      const fnName = task.fnName ?? 'solve';
      const r = executePythonFunction(playerCode, fnName, tc.args ?? []);
      totalSteps += r.steps;
      lastStdout = r.stdout ?? '';
      if (r.status !== 'OK') {
        return {
          passed: false,
          nearMiss: shieldAvailable && r.status !== 'STEP_LIMIT',
          steps: totalSteps,
          stdout: lastStdout,
          reasonShort: `Dòng ${r.errorLine ?? 1}: ${r.errorMessage ?? 'Lỗi hàm'}`,
          errorLine: r.errorLine ?? 1,
        };
      }
      if (!deepEqual(r.output, tc.expectedReturn)) {
        const nm = isNearMissOutput(r.output, tc.expectedReturn) || i > 0;
        return {
          passed: false,
          nearMiss: shieldAvailable && nm,
          steps: totalSteps,
          stdout: lastStdout,
          reasonShort: `Test ${i + 1}: nhận ${formatShort(r.output)} ≠ ${formatShort(tc.expectedReturn)}`,
        };
      }
    }
  }

  return {
    passed: true,
    nearMiss: false,
    steps: Math.max(1, Math.round(totalSteps / Math.max(1, task.cases.length))),
    stdout: lastStdout,
    reasonShort: `Chuẩn xác (${task.cases.length}/${task.cases.length} test) · Kết liễu Quái!`,
  };
}

export interface TowerBossDuelRequest {
  boss: FloorBossSpec;
  playerCode: string;
  randomTest: TowerRandomTestPacket;
  shieldAvailable: boolean;
  playerElapsedMs: number;
  botSimulatedSubmitMs: number;
}

export function evaluateTowerBossDuel(req: TowerBossDuelRequest): DuelEvaluationResult {
  const { boss, playerCode, randomTest, shieldAvailable, playerElapsedMs, botSimulatedSubmitMs } = req;

  if (boss.execMode === 'function') {
    const fnName = boss.fnName ?? 'solve';
    const botRun = executePythonFunction(boss.botCode, fnName, randomTest.args ?? []);
    const botSteps = Math.max(1, botRun.steps);

    const playerRaceRun = executePythonFunction(playerCode, fnName, randomTest.args ?? []);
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

    if (playerRaceRun.status !== 'OK') {
      return {
        tier: shieldAvailable ? 'TIER3_NEAR_MISS' : 'HARD_FAIL',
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

    const astErr = checkAstRequirements(playerRaceRun.astSummary, {
      requireBinOp: boss.requireBinOp,
      requireDefFns: boss.requireDefFns,
    });
    if (astErr) {
      return {
        tier: shieldAvailable ? 'TIER3_NEAR_MISS' : 'HARD_FAIL',
        playerSteps: playerRaceRun.steps,
        botSteps,
        playerTrace: playerRaceRun.tracePoints,
        botTrace: botRun.tracePoints,
        isLuckUpset: false,
        shouldRacePlayback: false,
        reasonShort: astErr,
        stepLimitHit: false,
      };
    }

    let sanityPassed = 0;
    let failedSanity: { got: unknown; expected: unknown } | null = null;
    for (const sc of boss.sanityCases) {
      const r = executePythonFunction(playerCode, fnName, sc.args ?? []);
      if (r.status === 'OK' && deepEqual(r.output, sc.expectedReturn)) {
        sanityPassed++;
      } else if (!failedSanity) {
        failedSanity = { got: r.output, expected: sc.expectedReturn };
      }
    }

    const raceMatched = deepEqual(playerRaceRun.output, randomTest.expectedReturn);
    if (!raceMatched || sanityPassed < boss.sanityCases.length) {
      const mismatchGot = !raceMatched ? playerRaceRun.output : failedSanity?.got;
      const mismatchExp = !raceMatched ? randomTest.expectedReturn : failedSanity?.expected;
      const nearMiss =
        isNearMissOutput(mismatchGot, mismatchExp) ||
        (raceMatched && sanityPassed > 0) ||
        (!raceMatched && sanityPassed === boss.sanityCases.length);
      return {
        tier: shieldAvailable && nearMiss ? 'TIER3_NEAR_MISS' : 'HARD_FAIL',
        playerSteps: playerRaceRun.steps,
        botSteps,
        playerTrace: playerRaceRun.tracePoints,
        botTrace: botRun.tracePoints,
        isLuckUpset: false,
        shouldRacePlayback: shieldAvailable && nearMiss ? false : !raceMatched,
        playerOutput: mismatchGot,
        expectedOutput: mismatchExp,
        reasonShort: `Got ${formatShort(mismatchGot)} ≠ ${formatShort(mismatchExp)}`,
        stepLimitHit: false,
      };
    }

    const playerSteps = Math.max(1, playerRaceRun.steps);
    const playerWonSpeed =
      playerSteps < botSteps || (playerSteps === botSteps && playerElapsedMs <= botSimulatedSubmitMs);
    if (playerWonSpeed) {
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
        expectedOutput: randomTest.expectedReturn,
        reasonShort: isLuckUpset
          ? `Lật kèo · ${playerSteps} vs ${botSteps} bước`
          : `${playerSteps} vs ${botSteps} bước`,
        stepLimitHit: false,
      };
    }

    return {
      tier: 'TIER2_VALID_SLOW',
      playerSteps,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: true,
      playerOutput: playerRaceRun.output,
      expectedOutput: randomTest.expectedReturn,
      reasonShort: `Đúng · ${playerSteps} vs ${botSteps} bước`,
      stepLimitHit: false,
    };
  }

  // SCRIPT MODE BOSS DUEL (Floors 1..10)
  const botRun = executePythonScript(boss.botCode, {
    stdinLines: randomTest.stdinLines,
    preboundVars: randomTest.preboundVars,
  });
  const botSteps = Math.max(1, botRun.steps);

  const playerRaceRun = executePythonScript(playerCode, {
    stdinLines: randomTest.stdinLines,
    preboundVars: randomTest.preboundVars,
  });

  if (playerRaceRun.status === 'STEP_LIMIT') {
    return {
      tier: 'HARD_FAIL',
      playerSteps: MAX_OPERATION_STEPS,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: false,
      reasonShort: `Quá tải > ${MAX_OPERATION_STEPS} bước (lặp vô hạn?)`,
      stepLimitHit: true,
    };
  }

  if (playerRaceRun.status !== 'OK') {
    return {
      tier: shieldAvailable ? 'TIER3_NEAR_MISS' : 'HARD_FAIL',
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

  const astErr = checkAstRequirements(playerRaceRun.astSummary, {
    requireBinOp: boss.requireBinOp,
    requireDefFns: boss.requireDefFns,
  });
  if (astErr) {
    return {
      tier: shieldAvailable ? 'TIER3_NEAR_MISS' : 'HARD_FAIL',
      playerSteps: playerRaceRun.steps,
      botSteps,
      playerTrace: playerRaceRun.tracePoints,
      botTrace: botRun.tracePoints,
      isLuckUpset: false,
      shouldRacePlayback: false,
      reasonShort: astErr,
      stepLimitHit: false,
    };
  }

  const matchMode = boss.matchMode ?? 'tokens';
  let sanityPassed = 0;
  let failedSanity: { got: string; expected: string } | null = null;
  for (const sc of boss.sanityCases) {
    const r = executePythonScript(playerCode, {
      stdinLines: sc.stdinLines,
      preboundVars: sc.preboundVars,
    });
    const exp = sc.expectedStdout ?? '';
    if (r.status === 'OK' && compareScriptOutput(r.stdout, exp, matchMode)) {
      sanityPassed++;
    } else if (!failedSanity) {
      failedSanity = { got: r.stdout.trim(), expected: exp };
    }
  }

  const expRace = randomTest.expectedStdout ?? '';
  const raceMatched = compareScriptOutput(playerRaceRun.stdout, expRace, matchMode);

  if (!raceMatched || sanityPassed < boss.sanityCases.length) {
    const mismatchGot = !raceMatched ? playerRaceRun.stdout : failedSanity?.got ?? '';
    const mismatchExp = !raceMatched ? expRace : failedSanity?.expected ?? '';
    const nearMsg = isScriptNearMiss(mismatchGot, mismatchExp);
    const nearMiss =
      Boolean(nearMsg) ||
      (raceMatched && sanityPassed > 0) ||
      (!raceMatched && sanityPassed === boss.sanityCases.length);

    if (shieldAvailable && nearMiss) {
      return {
        tier: 'TIER3_NEAR_MISS',
        playerSteps: playerRaceRun.steps,
        botSteps,
        playerTrace: playerRaceRun.tracePoints,
        botTrace: botRun.tracePoints,
        isLuckUpset: false,
        shouldRacePlayback: false,
        playerOutput: mismatchGot.trim(),
        expectedOutput: mismatchExp,
        reasonShort: nearMsg ?? `Got '${mismatchGot.trim()}' ≠ '${mismatchExp}'`,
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
      shouldRacePlayback: !raceMatched,
      playerOutput: mismatchGot.trim(),
      expectedOutput: mismatchExp,
      reasonShort: nearMsg ?? `Got '${mismatchGot.trim() || '(trống)'}' ≠ '${mismatchExp}'`,
      stepLimitHit: false,
    };
  }

  const playerSteps = Math.max(1, playerRaceRun.steps);
  const playerWonSpeed =
    playerSteps < botSteps || (playerSteps === botSteps && playerElapsedMs <= botSimulatedSubmitMs);

  if (playerWonSpeed) {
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
      playerOutput: playerRaceRun.stdout.trim(),
      expectedOutput: expRace,
      reasonShort: isLuckUpset
        ? `Lật kèo · ${playerSteps} vs ${botSteps} bước`
        : `${playerSteps} vs ${botSteps} bước`,
      stepLimitHit: false,
    };
  }

  return {
    tier: 'TIER2_VALID_SLOW',
    playerSteps,
    botSteps,
    playerTrace: playerRaceRun.tracePoints,
    botTrace: botRun.tracePoints,
    isLuckUpset: false,
    shouldRacePlayback: true,
    playerOutput: playerRaceRun.stdout.trim(),
    expectedOutput: expRace,
    reasonShort: `Đúng · ${playerSteps} vs ${botSteps} bước`,
    stepLimitHit: false,
  };
}
