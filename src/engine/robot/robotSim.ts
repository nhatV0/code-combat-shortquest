import { executePythonScript, type HostFunction } from '../pythonRunner';
import type {
  Heading,
  RobotFrame,
  RobotGridLevel,
  RobotLevelRun,
  RobotPose,
  RobotWinRule,
  RobotWorldDef,
  RobotWorldRun,
} from './robotTypes';

/** Max physical actions per world ("mana" of the enchanted carriage). */
export const ROBOT_MAX_ACTIONS = 400;
/** Interpreter step budget per world (BFS needs more than the duel default). */
export const ROBOT_MAX_STEPS = 60000;

const MONSTER_HP: Record<string, number> = { S: 1, O: 2, K: 3 };
const BLOCKING = new Set(['#', 'R', 'B']);

export const HEADINGS: Heading[] = ['N', 'E', 'S', 'W'];
const DELTA: Record<Heading, [number, number]> = {
  N: [-1, 0],
  E: [0, 1],
  S: [1, 0],
  W: [0, -1],
};

export function turnLeftOf(h: Heading): Heading {
  return HEADINGS[(HEADINGS.indexOf(h) + 3) % 4];
}
export function turnRightOf(h: Heading): Heading {
  return HEADINGS[(HEADINGS.indexOf(h) + 1) % 4];
}

export interface MonsterState {
  id: string;
  kind: 'S' | 'O' | 'K';
  r: number;
  c: number;
  hp: number;
  maxHp: number;
}

export interface ParsedWorld {
  width: number;
  height: number;
  /** Static terrain: '.', '-', '#', 'R', 'B', 'G'. */
  terrain: string[][];
  monsters: MonsterState[];
  gems: Array<{ id: string; r: number; c: number }>;
  goal: [number, number] | null;
}

export function parseWorld(def: RobotWorldDef): ParsedWorld {
  const height = def.rows.length;
  const width = Math.max(...def.rows.map((r) => r.length));
  const terrain: string[][] = [];
  const monsters: MonsterState[] = [];
  const gems: ParsedWorld['gems'] = [];
  let goal: [number, number] | null = null;
  for (let r = 0; r < height; r++) {
    const row: string[] = [];
    for (let c = 0; c < width; c++) {
      const ch = def.rows[r][c] ?? '#';
      const upper = ch.toUpperCase();
      if (upper in MONSTER_HP) {
        const kind = upper as MonsterState['kind'];
        monsters.push({ id: `m${r}_${c}`, kind, r, c, hp: MONSTER_HP[kind], maxHp: MONSTER_HP[kind] });
        row.push(ch === upper ? '.' : '-');
      } else if (ch === '*') {
        gems.push({ id: `g${r}_${c}`, r, c });
        row.push('.');
      } else if (ch === 'G') {
        goal = [r, c];
        row.push('G');
      } else {
        row.push(ch);
      }
    }
    terrain.push(row);
  }
  return { width, height, terrain, monsters, gems, goal };
}

/** Plain map for get_map(): terrain + live monsters (as letters) + gems ('*'). */
function renderMap(world: ParsedWorld): string[] {
  const grid = world.terrain.map((row) => row.slice());
  for (const g of world.gems) grid[g.r][g.c] = '*';
  for (const m of world.monsters) if (m.hp > 0) grid[m.r][m.c] = m.kind;
  return grid.map((row) => row.join(''));
}

/** BFS shortest number of moves from start to goal (monsters & obstacles block). */
export function shortestPathLength(def: RobotWorldDef, monstersBlock = true): number | null {
  const w = parseWorld(def);
  if (!w.goal) return null;
  const blocked = (r: number, c: number) =>
    r < 0 || c < 0 || r >= w.height || c >= w.width || BLOCKING.has(w.terrain[r][c]) ||
    (monstersBlock && w.monsters.some((m) => m.r === r && m.c === c));
  const dist = new Map<string, number>();
  const [sr, sc] = def.start;
  const q: Array<[number, number]> = [[sr, sc]];
  dist.set(`${sr},${sc}`, 0);
  while (q.length) {
    const [r, c] = q.shift()!;
    const d = dist.get(`${r},${c}`)!;
    if (r === w.goal[0] && c === w.goal[1]) return d;
    for (const [dr, dc] of Object.values(DELTA)) {
      const nr = r + dr;
      const nc = c + dc;
      if (blocked(nr, nc) || dist.has(`${nr},${nc}`)) continue;
      dist.set(`${nr},${nc}`, d + 1);
      q.push([nr, nc]);
    }
  }
  return null;
}

class RobotHalt extends Error {}

/** Run student code inside one world. Pure & deterministic (safe in Web Worker). */
export function runRobotWorld(def: RobotWorldDef, code: string, win: RobotWinRule): RobotWorldRun {
  const world = parseWorld(def);
  const pose: RobotPose = { r: def.start[0], c: def.start[1], dir: def.start[2] };
  const frames: RobotFrame[] = [{ kind: 'start', pose: { ...pose }, line: 0 }];
  let actions = 0;
  let moves = 0;
  let failMessage: string | null = null;

  const inBounds = (r: number, c: number) => r >= 0 && c >= 0 && r < world.height && c < world.width;
  const monsterAt = (r: number, c: number) => world.monsters.find((m) => m.hp > 0 && m.r === r && m.c === c);
  const isLine = (r: number, c: number) => inBounds(r, c) && (world.terrain[r][c] === '-' || world.terrain[r][c] === 'G');
  const isClear = (r: number, c: number) =>
    inBounds(r, c) && !BLOCKING.has(world.terrain[r][c]) && !monsterAt(r, c);
  const ahead = (h: Heading): [number, number] => [pose.r + DELTA[h][0], pose.c + DELTA[h][1]];

  const spend = (line: number) => {
    actions++;
    if (actions > ROBOT_MAX_ACTIONS) {
      failMessage = `Cỗ xe cạn mana sau ${ROBOT_MAX_ACTIONS} hành động (vòng lặp không dừng?)`;
      frames.push({ kind: 'crash', pose: { ...pose }, line });
      throw new RobotHalt(failMessage);
    }
  };

  const crash = (line: number, target: [number, number], why: string): never => {
    failMessage = why;
    frames.push({ kind: 'crash', pose: { ...pose }, line, target });
    throw new RobotHalt(why);
  };

  const describeBlock = (r: number, c: number): string => {
    if (!inBounds(r, c)) return 'Cỗ xe lao ra khỏi bản đồ';
    const m = monsterAt(r, c);
    if (m) return `Cỗ xe đâm vào ${MONSTER_NAMES[m.kind]} — hãy attack() trước`;
    const t = world.terrain[r][c];
    if (t === '#') return 'Cỗ xe đâm vào cột đá rune';
    if (t === 'R') return 'Cỗ xe đâm vào tảng đá rêu';
    return 'Cỗ xe đâm vào bụi cây gai';
  };

  const doMove = (line: number) => {
    spend(line);
    const [nr, nc] = ahead(pose.dir);
    if (!isClear(nr, nc)) crash(line, [nr, nc], describeBlock(nr, nc));
    if (win.stayOnLine && !isLine(nr, nc)) crash(line, [nr, nc], 'Cỗ xe rời khỏi Đường Rune phát sáng');
    pose.r = nr;
    pose.c = nc;
    moves++;
    frames.push({ kind: 'move', pose: { ...pose }, line });
  };

  const host: Record<string, HostFunction> = {
    move: (args, line) => {
      const n = args.length ? Math.trunc(Number(args[0])) : 1;
      if (!Number.isFinite(n) || n < 0) throw new Error('move(n) cần số ô không âm');
      for (let i = 0; i < n; i++) doMove(line);
      return null;
    },
    turn_left: (_a, line) => {
      spend(line);
      pose.dir = turnLeftOf(pose.dir);
      frames.push({ kind: 'turn', pose: { ...pose }, line });
      return null;
    },
    turn_right: (_a, line) => {
      spend(line);
      pose.dir = turnRightOf(pose.dir);
      frames.push({ kind: 'turn', pose: { ...pose }, line });
      return null;
    },
    attack: (_a, line) => {
      spend(line);
      const [tr, tc] = ahead(pose.dir);
      const m = monsterAt(tr, tc);
      if (!m) {
        frames.push({ kind: 'miss', pose: { ...pose }, line, target: [tr, tc] });
        return false;
      }
      m.hp -= 1;
      frames.push({ kind: m.hp > 0 ? 'hit' : 'kill', pose: { ...pose }, line, target: [tr, tc], hp: m.hp });
      return true;
    },
    pick_up: (_a, line) => {
      spend(line);
      const idx = world.gems.findIndex((g) => g.r === pose.r && g.c === pose.c);
      if (idx < 0) {
        frames.push({ kind: 'miss', pose: { ...pose }, line, target: [pose.r, pose.c] });
        return false;
      }
      world.gems.splice(idx, 1);
      frames.push({ kind: 'pick', pose: { ...pose }, line, target: [pose.r, pose.c] });
      return true;
    },
    front_is_clear: () => isClear(...ahead(pose.dir)),
    left_is_clear: () => isClear(...ahead(turnLeftOf(pose.dir))),
    right_is_clear: () => isClear(...ahead(turnRightOf(pose.dir))),
    monster_ahead: () => Boolean(monsterAt(...ahead(pose.dir))),
    at_goal: () => Boolean(world.goal && world.goal[0] === pose.r && world.goal[1] === pose.c),
    on_gem: () => world.gems.some((g) => g.r === pose.r && g.c === pose.c),
    line_ahead: () => isLine(...ahead(pose.dir)),
    line_left: () => isLine(...ahead(turnLeftOf(pose.dir))),
    line_right: () => isLine(...ahead(turnRightOf(pose.dir))),
    get_map: () => renderMap(world),
    get_position: () => [pose.r, pose.c],
    get_goal: () => (world.goal ? [world.goal[0], world.goal[1]] : null),
    get_heading: () => pose.dir,
  };

  const exec = executePythonScript(code, { hostFunctions: host, maxSteps: ROBOT_MAX_STEPS });
  const stdout = exec.stdout;
  const base = { frames, moves, actions, stdout };

  if (exec.status !== 'OK') {
    if (failMessage) {
      return { ...base, status: 'FAIL', message: failMessage, errorLine: exec.errorLine };
    }
    const msg =
      exec.status === 'STEP_LIMIT'
        ? 'Câu thần chú chạy quá lâu — có vòng lặp vô hạn không?'
        : exec.errorMessage ?? 'Lỗi câu thần chú';
    return { ...base, status: 'ERROR', message: msg, errorLine: exec.errorLine };
  }

  const missing: string[] = [];
  if (win.reachGoal && !(world.goal && pose.r === world.goal[0] && pose.c === world.goal[1])) {
    missing.push('chưa tới Cổng Dịch Chuyển');
  }
  if (win.defeatAll && world.monsters.some((m) => m.hp > 0)) missing.push('còn quái chưa bị hạ');
  if (win.collectAll && world.gems.length > 0) missing.push(`còn ${world.gems.length} Pha Lê Mana chưa nhặt`);
  if (win.shortestPath && missing.length === 0) {
    const best = shortestPathLength(def);
    if (best !== null && moves > best) missing.push(`đi ${moves} ô, đường ngắn nhất chỉ ${best} ô`);
  }
  if (missing.length) {
    return { ...base, status: 'FAIL', message: `Cỗ xe đã dừng nhưng ${missing.join(', ')}.` };
  }
  return { ...base, status: 'WIN', message: `Hoàn thành với ${moves} bước đi, ${actions} hành động.` };
}

export const MONSTER_NAMES: Record<MonsterState['kind'], string> = {
  S: 'Slime Xanh',
  O: 'Yêu Tinh',
  K: 'Kỵ Sĩ Xương',
};

/** Count meaningful code lines (no blanks, no comment-only lines). */
export function countCodeLines(code: string): number {
  return code
    .replace(/\r\n/g, '\n')
    .split('\n')
    .filter((l) => l.trim() !== '' && !l.trim().startsWith('#')).length;
}

function conceptUsed(level: RobotGridLevel, code: string): boolean {
  const src = code.replace(/#.*$/gm, '');
  switch (level.concept) {
    case 'none':
      return true;
    case 'for':
      return /^\s*for\s+\w+/m.test(src);
    case 'nested-for':
      return /^\s*for\s[\s\S]*^\s+for\s/m.test(src);
    case 'def':
      return /^\s*def\s+\w+\s*\(/m.test(src);
    case 'while':
      return /^\s*while\s/m.test(src);
    case 'if':
      return /^\s*if\s/m.test(src);
  }
}

/** Run the code against every world variant. All must WIN for the level to pass. */
export function runRobotLevel(level: RobotGridLevel, code: string): RobotLevelRun {
  let shown: RobotWorldRun | null = null;
  let shownIndex = 0;
  let passed = 0;
  for (let i = 0; i < level.worlds.length; i++) {
    const run = runRobotWorld(level.worlds[i], code, level.win);
    if (i === 0) shown = run;
    if (run.status === 'WIN') {
      passed++;
    } else {
      shown = run;
      shownIndex = i;
      break;
    }
  }
  const run = shown!;
  const codeLines = countCodeLines(code);
  const used = conceptUsed(level, code);
  const allPass = passed === level.worlds.length;
  if (allPass && level.worlds.length > 1) {
    run.message = `Vượt qua cả ${level.worlds.length} bản đồ biến thể! ${run.message}`;
  } else if (!allPass && shownIndex > 0) {
    run.message = `Bản đồ biến thể #${shownIndex + 1}: ${run.message}`;
  }
  const stars = allPass ? 1 + (used ? 1 : 0) + (codeLines <= level.targetLines ? 1 : 0) : 0;
  return {
    status: allPass ? 'WIN' : run.status,
    worldIndex: shownIndex,
    run,
    worldsPassed: passed,
    worldsTotal: level.worlds.length,
    stars,
    codeLines,
    conceptUsed: used,
  };
}
