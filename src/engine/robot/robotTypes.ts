/** Robot Academy — shared types for the tile-grid robot simulator & PID lab. */

export type Heading = 'N' | 'E' | 'S' | 'W';

/**
 * Terrain legend (one char per tile):
 *  '.' floor            '-' rune line floor (line-following sensors see it)
 *  '#' stone pillar      'R' boulder            'B' bush        (blocking)
 *  'G' goal portal (also counts as line)
 *  '*' gem on floor
 *  'S' slime (1 HP)      'O' goblin (2 HP)      'K' skeleton (3 HP)
 *  's' 'o' 'k'           same monsters standing on a rune line tile
 */
export interface RobotWorldDef {
  rows: string[];
  start: [row: number, col: number, heading: Heading];
}

export interface RobotWinRule {
  reachGoal?: boolean;
  defeatAll?: boolean;
  collectAll?: boolean;
  /** Robot may only step on rune-line tiles (line following chapter). */
  stayOnLine?: boolean;
  /** move() count must not exceed the BFS shortest path (maze chapter). */
  shortestPath?: boolean;
}

export type RobotConcept = 'none' | 'for' | 'def' | 'while' | 'if' | 'nested-for';

export interface RobotGridLevel {
  kind: 'grid';
  id: string;
  chapter: number;
  title: string;
  brief: string;
  /** Short teaching note shown in the lesson panel (Vietnamese). */
  lesson: string;
  commands: string[];
  starterCode: string;
  hint: string;
  worlds: RobotWorldDef[];
  win: RobotWinRule;
  concept: RobotConcept;
  targetLines: number;
  /** Reference solution, verified by Vitest across every world variant. */
  solution: string;
}

export type PidLabKind = 'stop-p' | 'stop-pd' | 'stop-pid' | 'line-pid';

export interface RobotPidLevel {
  kind: 'pid';
  id: string;
  chapter: number;
  title: string;
  brief: string;
  lesson: string;
  lab: PidLabKind;
  starterCode: string;
  hint: string;
  solution: string;
}

export type RobotLevel = RobotGridLevel | RobotPidLevel;

export interface RobotPose {
  r: number;
  c: number;
  dir: Heading;
}

export type RobotFrameKind =
  | 'start'
  | 'move'
  | 'turn'
  | 'attack'
  | 'hit'
  | 'kill'
  | 'pick'
  | 'miss'
  | 'crash';

export interface RobotFrame {
  kind: RobotFrameKind;
  pose: RobotPose;
  line: number;
  /** Tile affected by attack/pick/crash. */
  target?: [number, number];
  /** Remaining monster HP after a hit. */
  hp?: number;
}

export type RobotRunStatus = 'WIN' | 'FAIL' | 'ERROR';

export interface RobotWorldRun {
  status: RobotRunStatus;
  frames: RobotFrame[];
  message: string;
  errorLine?: number;
  moves: number;
  actions: number;
  stdout: string;
}

export interface RobotLevelRun {
  status: RobotRunStatus;
  /** Index of the world shown (first failing world, else world 0). */
  worldIndex: number;
  run: RobotWorldRun;
  worldsPassed: number;
  worldsTotal: number;
  stars: number;
  codeLines: number;
  conceptUsed: boolean;
}

export interface PidSample {
  t: number;
  /** Position (stop labs) or forward distance (line lab). */
  x: number;
  /** Lateral position (line lab only). */
  y: number;
  /** Line centre at this x (line lab only). */
  lineY: number;
  e: number;
  u: number;
}

export interface PidRunResult {
  status: RobotRunStatus;
  message: string;
  errorLine?: number;
  samples: PidSample[];
  metrics: {
    finalError: number;
    overshoot: number;
    settleTime: number | null;
    meanAbsError: number;
    crashed: boolean;
  };
  stars: number;
}
