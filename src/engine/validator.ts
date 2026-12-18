import { buildStarterCode, type ArenaLevel, type ArenaProblem, type NearMissKind } from '../data/shortquests';
import type {
  FloorBossSpec,
  OutputMatchMode,
} from '../data/tower/types';
import { arenaStepLimit, type ArenaTestPacket } from './testGenerator';
import type { TowerRandomTestPacket } from './towerTestGenerator';
import { coachTip, type CoachKind } from './errorCoach';
import {
  executePythonFunction,
  executePythonScript,
  MAX_OPERATION_STEPS,
  type PyAstSummary,
  type PyScriptExecResult,
} from './pythonRunner';

export type ValidationTier =
  | 'TIER1_WIN'
  | 'TIER2_VALID_SLOW'
  | 'TIER3_NEAR_MISS'
  | 'HARD_FAIL';

export interface DuelEvaluationRequest {
  problem: ArenaProblem;
  playerCode: string;
  randomTest: ArenaTestPacket;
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
  /** v7 field name for the canvas "critical" FX. v8: true when the speed bonus fires. */
  isLuckUpset: boolean;
  shouldRacePlayback: boolean;
  playerOutput?: unknown;
  expectedOutput?: unknown;
  reasonShort: string;
  errorLine?: number;
  stepLimitHit: boolean;
  /** v8: step budget used for this test (max(2000, 4·N²)). */
  stepLimit?: number;
  /** v8: cấp 3, số bước ≤ Robot (hoà thì người chơi được). */
  speedBonus?: boolean;
  /** v8: nộp đúng trước mốc nộp giả lập của Robot. */
  fastBonus?: boolean;
  /** v8: loại lỗi, để gợi ý theo lỗi và ghi log. */
  errorKind?: CoachKind;
  /** v8: 1 câu gợi ý theo lỗi (≤ 15 từ). */
  coachTip?: string | null;
}

function deepEqual(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((v, i) => deepEqual(v, b[i]));
  }
  return false;
}

function formatShort(val: unknown): string {
  if (val === undefined || val === null) return 'None';
  try {
    const s = JSON.stringify(val).replace(/,/g, ', ');
    return s.length > 26 ? `${s.slice(0, 23)}...` : s;
  } catch {
    return String(val);
  }
}

/**
 * Gần đúng ±1 chỉ cho đề trả về chỉ số hoặc số đếm (sửa B7).
 * Đề trả về giá trị (`none`) chỉ chấp nhận lỗi "trả về xâu thay vì số".
 */
export function isNearMissOutput(got: unknown, expected: unknown, kind: NearMissKind): boolean {
  if (got === null || got === undefined) return false;

  if (typeof got === 'string' && typeof expected === 'number' && got.trim() !== '' && Number(got.trim()) === expected) {
    return true;
  }
  if (kind === 'none') return false;

  if (typeof got === 'number' && typeof expected === 'number') {
    return Math.abs(got - expected) <= 1;
  }

  if (kind === 'index' && Array.isArray(got) && Array.isArray(expected) && got.length === expected.length) {
    if (got.length === 2 && got[0] === expected[1] && got[1] === expected[0]) return true;
    return got.every(
      (v, i) => typeof v === 'number' && typeof expected[i] === 'number' && Math.abs(v - (expected[i] as number)) <= 1
    );
  }
  return false;
}

function normalizeCode(code: string): string {
  return code
    .split('\n')
    .map((l) => l.replace(/#.*$/, '').trim())
    .filter((l) => l !== '' && l !== 'pass')
    .join('\n');
}

/** Code mẫu chưa sửa (kể cả chỉ thêm comment hoặc `pass`). */
export function isUntouchedStarter(code: string, problem: ArenaProblem): boolean {
  return normalizeCode(code) === normalizeCode(buildStarterCode(problem));
}

/** Tìm dòng `def solve(...)` để kiểm số tham số (lỗi hay gặp: đổi/thêm tham số). */
function findSignature(code: string, fnName: string): { line: number; params: string[] } | null {
  const lines = code.split('\n');
  const re = new RegExp(`^def\\s+${fnName}\\s*\\(([^)]*)\\)`);
  for (let i = 0; i < lines.length; i++) {
    const m = lines[i].match(re);
    if (m) {
      const params = m[1]
        .split(',')
        .map((x) => x.trim())
        .filter(Boolean);
      return { line: i + 1, params };
    }
  }
  return null;
}

function sameKind(a: unknown, b: unknown): boolean {
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b);
  return typeof a === typeof b;
}

/**
 * v8 — Luật chấm "đúng trước, nhanh sau" (GAME_SPEC §v8):
 * - Đúng (test ngẫu nhiên + mọi sanity case) ⇒ thắng hiệp. Cấp 1–2 luôn TIER1_WIN.
 *   Cấp 3: số bước ≤ Robot ⇒ TIER1_WIN + thưởng tốc độ; nhiều bước hơn ⇒ TIER2_VALID_SLOW
 *   (vẫn gây sát thương, chỉ không có thưởng). Hoà số bước ⇒ ưu tiên người chơi (sửa B2).
 * - Giới hạn bước max(2000, 4·N²) (sửa B1).
 * - Khiên chỉ khi code chạy được và sai một chút; code mẫu / lỗi cú pháp / lỗi chạy
 *   luôn HARD_FAIL (sửa B5). Gần đúng ±1 theo `nearMissKind` (sửa B7).
 */
export function evaluateDuel(req: DuelEvaluationRequest): DuelEvaluationResult {
  const { problem, playerCode, randomTest, shieldAvailable, playerElapsedMs, botSimulatedSubmitMs } = req;
  const level: ArenaLevel = problem.level;
  const stepLimit = arenaStepLimit(randomTest.sizeN);
  const runOpts = { maxSteps: stepLimit };

  const botRun = executePythonFunction(problem.botCode, problem.fnName, randomTest.args, runOpts);
  const botSteps = Math.max(1, botRun.steps);

  const base = {
    botSteps,
    botTrace: botRun.tracePoints,
    isLuckUpset: false,
    stepLimit,
    speedBonus: false,
    fastBonus: false,
  };

  const fail = (
    errorKind: CoachKind,
    reasonShort: string,
    extra: Partial<DuelEvaluationResult> = {}
  ): DuelEvaluationResult => ({
    ...base,
    tier: 'HARD_FAIL',
    playerSteps: 0,
    playerTrace: [0],
    shouldRacePlayback: false,
    reasonShort,
    stepLimitHit: false,
    errorKind,
    ...extra,
  });

  if (isUntouchedStarter(playerCode, problem)) {
    return fail('STARTER', 'Chưa viết code', {
      coachTip: coachTip({ kind: 'STARTER', code: playerCode }),
    });
  }

  const sig = findSignature(playerCode, problem.fnName);
  if (sig && sig.params.length !== problem.params.length) {
    return fail('SYNTAX', `Lỗi dòng ${sig.line}`, {
      errorLine: sig.line,
      coachTip: `Giữ đúng dòng: def ${problem.fnName}(${problem.params.join(', ')}):`,
    });
  }

  const playerRaceRun = executePythonFunction(playerCode, problem.fnName, randomTest.args, runOpts);

  if (playerRaceRun.status === 'STEP_LIMIT') {
    return fail('STEP_LIMIT', `Quá ${stepLimit} bước`, {
      playerSteps: stepLimit,
      playerTrace: playerRaceRun.tracePoints,
      stepLimitHit: true,
      coachTip: coachTip({ kind: 'STEP_LIMIT', code: playerCode }),
    });
  }

  if (playerRaceRun.status === 'SYNTAX_ERROR' || playerRaceRun.status === 'RUNTIME_ERROR') {
    const kind: CoachKind = playerRaceRun.status === 'SYNTAX_ERROR' ? 'SYNTAX' : 'RUNTIME';
    const line = playerRaceRun.errorLine ?? 1;
    return fail(kind, `Lỗi dòng ${line}`, {
      playerSteps: playerRaceRun.steps,
      playerTrace: playerRaceRun.tracePoints,
      errorLine: line,
      coachTip: coachTip({ kind, errorMessage: playerRaceRun.errorMessage, code: playerCode }),
    });
  }

  // Chấm đúng/sai: test ngẫu nhiên + toàn bộ sanity case (chống viết cứng đáp án).
  const cases: { got: unknown; expected: unknown; ok: boolean; status: string }[] = [
    {
      got: playerRaceRun.output,
      expected: randomTest.expected,
      ok: deepEqual(playerRaceRun.output, randomTest.expected),
      status: playerRaceRun.status,
    },
  ];
  for (const sc of problem.sanityCases) {
    const r = executePythonFunction(playerCode, problem.fnName, sc.args, runOpts);
    cases.push({ got: r.output, expected: sc.expected, ok: r.status === 'OK' && deepEqual(r.output, sc.expected), status: r.status });
  }
  const passed = cases.filter((c) => c.ok).length;

  if (passed < cases.length) {
    const firstBad = cases.find((c) => !c.ok)!;
    const crashed = cases.some((c) => c.status !== 'OK');
    const nearMiss =
      !crashed &&
      (cases.filter((c) => !c.ok).every((c) => isNearMissOutput(c.got, c.expected, problem.nearMissKind)) ||
        passed >= cases.length - 1);

    let errorKind: CoachKind = 'WRONG';
    if (firstBad.got === null || firstBad.got === undefined) errorKind = 'NO_RETURN';
    else if (!sameKind(firstBad.got, firstBad.expected)) errorKind = 'WRONG_TYPE';

    const reasonShort = `${formatShort(firstBad.got)} ≠ ${formatShort(firstBad.expected)}`;
    const tip = coachTip({ kind: errorKind, code: playerCode, got: firstBad.got, expected: firstBad.expected });

    if (shieldAvailable && nearMiss && errorKind === 'WRONG') {
      return {
        ...base,
        tier: 'TIER3_NEAR_MISS',
        playerSteps: playerRaceRun.steps,
        playerTrace: playerRaceRun.tracePoints,
        shouldRacePlayback: false,
        playerOutput: firstBad.got,
        expectedOutput: firstBad.expected,
        reasonShort,
        stepLimitHit: false,
        errorKind,
        coachTip: tip,
      };
    }
    return fail(errorKind, reasonShort, {
      playerSteps: playerRaceRun.steps,
      playerTrace: playerRaceRun.tracePoints,
      shouldRacePlayback: false,
      playerOutput: firstBad.got,
      expectedOutput: firstBad.expected,
      coachTip: tip,
    });
  }

  // Đúng hết. Số bước chỉ dùng để thưởng, và chỉ ở cấp 3.
  const playerSteps = Math.max(1, playerRaceRun.steps);
  const speedBonus = level === 3 && playerSteps <= botSteps;
  const fastBonus = playerElapsedMs <= botSimulatedSubmitMs;
  const tier: ValidationTier = level === 3 && !speedBonus ? 'TIER2_VALID_SLOW' : 'TIER1_WIN';

  return {
    ...base,
    tier,
    playerSteps,
    playerTrace: playerRaceRun.tracePoints,
    isLuckUpset: speedBonus,
    speedBonus,
    fastBonus,
    shouldRacePlayback: true,
    playerOutput: playerRaceRun.output,
    expectedOutput: randomTest.expected,
    reasonShort: level === 3 ? `${playerSteps} vs ${botSteps} bước` : 'Đúng',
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

export interface ScriptSandboxRequest {
  code: string;
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  maxSteps?: number;
}

export function runScriptSandbox(req: ScriptSandboxRequest): PyScriptExecResult {
  return executePythonScript(req.code, {
    stdinLines: req.stdinLines,
    preboundVars: req.preboundVars,
    maxSteps: req.maxSteps ?? 600,
  });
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
        isNearMissOutput(mismatchGot, mismatchExp, 'index') ||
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
