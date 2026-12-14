export type TowerStageGroup = 1 | 2 | 3 | 4;

export type ExecMode = 'script' | 'function';

export type OutputMatchMode = 'exact_lines' | 'tokens' | 'float_tokens';

export type DiagramId =
  | 'DIA-16-01'
  | 'DIA-17-01'
  | 'DIA-18-01'
  | 'DIA-19-01'
  | 'DIA-19-02'
  | 'DIA-20-01'
  | 'DIA-20-02'
  | 'DIA-21-01'
  | 'DIA-21-02'
  | 'DIA-22-01'
  | 'DIA-22-02'
  | 'DIA-23-01'
  | 'DIA-23-02'
  | 'DIA-24-01'
  | 'DIA-24-02'
  | 'DIA-25-01'
  | 'DIA-25-02'
  | 'DIA-26-01'
  | 'DIA-27-01'
  | 'DIA-27-02'
  | 'DIA-28-01'
  | 'DIA-28-02';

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

export interface DiscoveryWarmup {
  prompt: string;
  options: string[];
  correctIndex: number;
  insight: string;
}

export interface LabStepCheck {
  /** Expected execution status; defaults to 'OK'. Set to 'SYNTAX_ERROR' | 'RUNTIME_ERROR' | 'STEP_LIMIT' for intentional error-lab steps! */
  expectStatus?: 'OK' | 'SYNTAX_ERROR' | 'RUNTIME_ERROR' | 'STEP_LIMIT';
  /** Substring expected inside errorMessage when expectStatus !== 'OK' */
  errorIncludes?: string;
  /** Expected stdout match when expectStatus === 'OK' */
  expectStdout?: string;
  expectStdoutIncludes?: string;
  matchMode?: OutputMatchMode;
  /** Optional AST requirements */
  requireBinOp?: string;
  requireCall?: string;
  requireDefFn?: string;
  requireUsesFor?: boolean;
  requireUsesWhile?: boolean;
  requireUsesIf?: boolean;
  requireUsesDel?: boolean;
  requireUsesGlobal?: boolean;
}

export interface LabStepSpec {
  id: string;
  title: string;
  instruction: string;
  isErrorExperiment?: boolean;
  starterCode: string;
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  hint: string;
  check: LabStepCheck;
}

export interface QuizQuestionSpec {
  id: string;
  prompt: string;
  codeSnippet?: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface MobTestCase {
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  args?: unknown[];
  expectedStdout?: string;
  expectedReturn?: unknown;
}

export interface MobCodeTaskSpec {
  title: string;
  prompt: string;
  isBugFix?: boolean;
  execMode: ExecMode;
  fnName?: string;
  fnSignature: string;
  starterCode: string;
  examples: [TowerExample, TowerExample];
  hintLine: string;
  matchMode?: OutputMatchMode;
  cases: MobTestCase[];
  requireBinOp?: string;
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
  sgkPages: string;
  stageGroup: TowerStageGroup;
  stageLabel: string;
  execMode: ExecMode;
  accentHex: string;
  unitSummary: string;
  keyTakeaways: string[];
  diagrams: DiagramId[];
  warmup: DiscoveryWarmup;
  labSteps: LabStepSpec[];
  mobName: string;
  quizQuestions: QuizQuestionSpec[];
  mobTask: MobCodeTaskSpec;
  boss: FloorBossSpec;
}
