export type TowerStageGroup = 1 | 2 | 3 | 4;

export type ExecMode = 'script' | 'function';

export type OutputMatchMode = 'exact_lines' | 'tokens' | 'float_tokens';

export type TowerGeneratorKind =
  | 'tower_f01_mul_table'
  | 'tower_f02_time_split'
  | 'tower_f03_heron'
  | 'tower_f04_electricity'
  | 'tower_f05_chicken_dog'
  | 'tower_f06_while_step3'
  | 'tower_f07_proper_divisors'
  | 'tower_f08_pattern_123'
  | 'tower_f09_has_digit'
  | 'tower_f10_overlap_find'
  | 'tower_f11_prime_fn'
  | 'tower_f12_ucln_fn'
  | 'tower_f13_valid_date_fn';

export interface TowerExample {
  inputLabel: string;
  outputLabel: string;
}

export interface BossSanityCase {
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  args?: unknown[];
  expectedStdout?: string;
  expectedReturn?: unknown;
}

export interface FloorBossSpec {
  bossName: string;
  bossTitle: string;
  bossHp: number; // 70 (Stage 1-2) or 100 (Stage 3-4)
  roundTimeSec: number; // 90 -> 75 -> 70 -> 60
  execMode: ExecMode;
  fnName?: string;
  fnSignature: string;
  promptShort: string;
  starterCode: string;
  examples: [TowerExample, TowerExample, TowerExample];
  hintLine: string;
  generator: TowerGeneratorKind;
  matchMode?: OutputMatchMode;
  requireBinOp?: string;
  requireDefFns?: string[];
  sanityCases: BossSanityCase[];
  botCode: string;
  botStrategyTag: string;
  optimalReferenceCode: string;
}

export interface TowerFloorSpec {
  floor: number; // 1..13
  lessonNumber: number; // 16..28
  lessonTitle: string;
  stageGroup: TowerStageGroup;
  execMode: ExecMode;
  boss: FloorBossSpec;
}
