/**
 * Block coding <-> Python for the robot mode.
 * Blocks cover the subset students use in chapters 1-5 (commands, for-range, while, if/elif/else, def + call).
 * pythonToBlocks returns null when the code uses anything outside that subset, so the UI keeps text mode.
 */

export interface BlockCond {
  sensor: string;
  negate: boolean;
}

export type Block =
  | { id: string; kind: 'cmd'; cmd: string; n: number | null }
  | { id: string; kind: 'call'; name: string }
  | { id: string; kind: 'repeat'; times: number; varName: string; body: Block[] }
  | { id: string; kind: 'while'; cond: BlockCond; body: Block[] }
  | { id: string; kind: 'if'; branches: { cond: BlockCond; body: Block[] }[]; elseBody: Block[] | null }
  | { id: string; kind: 'def'; name: string; body: Block[] };

export type BlockKind = Block['kind'];

export const ACTION_COMMANDS = ['move', 'turn_left', 'turn_right', 'attack', 'pick_up'] as const;
export const SENSOR_COMMANDS = [
  'front_is_clear',
  'left_is_clear',
  'right_is_clear',
  'monster_ahead',
  'at_goal',
  'on_gem',
  'line_ahead',
  'line_left',
  'line_right',
] as const;

let seq = 0;
export const newBlockId = () => `b${Date.now().toString(36)}${(seq++).toString(36)}`;

const IND = '    ';

function condToPy(c: BlockCond): string {
  return `${c.negate ? 'not ' : ''}${c.sensor}()`;
}

/** Python text plus, for each generated line (1-based index - 1), the id of the block that produced it. */
export function blocksToPython(blocks: Block[]): { code: string; lineBlocks: string[] } {
  const lines: string[] = [];
  const owners: string[] = [];
  const emit = (depth: number, text: string, id: string) => {
    lines.push(IND.repeat(depth) + text);
    owners.push(id);
  };
  const body = (bs: Block[], depth: number, ownerId: string) => {
    if (bs.length === 0) emit(depth, 'pass', ownerId);
    else walk(bs, depth);
  };
  const walk = (bs: Block[], depth: number) => {
    for (const b of bs) {
      switch (b.kind) {
        case 'cmd':
          emit(depth, `${b.cmd}(${b.cmd === 'move' && b.n && b.n > 1 ? b.n : ''})`, b.id);
          break;
        case 'call':
          emit(depth, `${b.name}()`, b.id);
          break;
        case 'repeat':
          emit(depth, `for ${b.varName} in range(${b.times}):`, b.id);
          body(b.body, depth + 1, b.id);
          break;
        case 'while':
          emit(depth, `while ${condToPy(b.cond)}:`, b.id);
          body(b.body, depth + 1, b.id);
          break;
        case 'if':
          b.branches.forEach((br, i) => {
            emit(depth, `${i === 0 ? 'if' : 'elif'} ${condToPy(br.cond)}:`, b.id);
            body(br.body, depth + 1, b.id);
          });
          if (b.elseBody) {
            emit(depth, 'else:', b.id);
            body(b.elseBody, depth + 1, b.id);
          }
          break;
        case 'def':
          if (lines.length && lines[lines.length - 1] !== '') {
            lines.push('');
            owners.push(b.id);
          }
          emit(depth, `def ${b.name}():`, b.id);
          body(b.body, depth + 1, b.id);
          lines.push('');
          owners.push(b.id);
          break;
      }
    }
  };
  walk(blocks, 0);
  while (lines.length && lines[lines.length - 1] === '') {
    lines.pop();
    owners.pop();
  }
  return { code: lines.join('\n') + '\n', lineBlocks: owners };
}

interface Line {
  depth: number;
  text: string;
}

const SENSOR_RE = new RegExp(`^(not\\s+)?(${SENSOR_COMMANDS.join('|')})\\(\\)$`);

function parseCond(s: string): BlockCond | null {
  const m = SENSOR_RE.exec(s.trim());
  return m ? { sensor: m[2], negate: Boolean(m[1]) } : null;
}

/** Parse the block subset of Python. Comments and blank lines are dropped. Returns null if unsupported. */
export function pythonToBlocks(code: string): Block[] | null {
  const lines: Line[] = [];
  for (const raw of code.replace(/\t/g, IND).split('\n')) {
    const noComment = raw.replace(/#.*$/, '');
    if (noComment.trim() === '') continue;
    const indent = /^ */.exec(noComment)![0].length;
    if (indent % 4 !== 0) return null;
    lines.push({ depth: indent / 4, text: noComment.trim() });
  }
  const defined = new Set<string>();
  for (const l of lines) {
    const m = /^def\s+([A-Za-z_]\w*)\s*\(\s*\)\s*:$/.exec(l.text);
    if (m) defined.add(m[1]);
  }
  let i = 0;
  let ok = true;

  const parseBody = (depth: number): Block[] => {
    const out: Block[] = [];
    while (ok && i < lines.length && lines[i].depth >= depth) {
      const l = lines[i];
      if (l.depth > depth) {
        ok = false;
        break;
      }
      const t = l.text;
      let m: RegExpExecArray | null;
      if (t === 'pass') {
        i++;
        continue;
      }
      if ((m = /^(move|turn_left|turn_right|attack|pick_up)\((\d*)\)$/.exec(t))) {
        if (m[2] && m[1] !== 'move') {
          ok = false;
          break;
        }
        out.push({ id: newBlockId(), kind: 'cmd', cmd: m[1], n: m[2] ? Number(m[2]) : null });
        i++;
        continue;
      }
      if ((m = /^([A-Za-z_]\w*)\(\)$/.exec(t)) && defined.has(m[1])) {
        out.push({ id: newBlockId(), kind: 'call', name: m[1] });
        i++;
        continue;
      }
      if ((m = /^for\s+([A-Za-z_]\w*)\s+in\s+range\((\d+)\)\s*:$/.exec(t))) {
        i++;
        out.push({ id: newBlockId(), kind: 'repeat', varName: m[1], times: Number(m[2]), body: parseBody(depth + 1) });
        continue;
      }
      if ((m = /^while\s+(.+):$/.exec(t))) {
        const cond = parseCond(m[1]);
        if (!cond) {
          ok = false;
          break;
        }
        i++;
        out.push({ id: newBlockId(), kind: 'while', cond, body: parseBody(depth + 1) });
        continue;
      }
      if ((m = /^if\s+(.+):$/.exec(t))) {
        const cond = parseCond(m[1]);
        if (!cond) {
          ok = false;
          break;
        }
        i++;
        const block: Extract<Block, { kind: 'if' }> = {
          id: newBlockId(),
          kind: 'if',
          branches: [{ cond, body: parseBody(depth + 1) }],
          elseBody: null,
        };
        while (ok && i < lines.length && lines[i].depth === depth) {
          const e = /^elif\s+(.+):$/.exec(lines[i].text);
          if (e) {
            const c = parseCond(e[1]);
            if (!c) {
              ok = false;
              break;
            }
            i++;
            block.branches.push({ cond: c, body: parseBody(depth + 1) });
            continue;
          }
          if (lines[i].text === 'else:') {
            i++;
            block.elseBody = parseBody(depth + 1);
          }
          break;
        }
        out.push(block);
        continue;
      }
      if ((m = /^def\s+([A-Za-z_]\w*)\s*\(\s*\)\s*:$/.exec(t))) {
        if (depth !== 0) {
          ok = false;
          break;
        }
        i++;
        out.push({ id: newBlockId(), kind: 'def', name: m[1], body: parseBody(depth + 1) });
        continue;
      }
      ok = false;
    }
    return out;
  };

  const blocks = parseBody(0);
  if (!ok || i < lines.length) return null;
  return blocks;
}

/** Which structural blocks a level offers, judged from its reference solution. */
export function structuralKinds(solution: string): BlockKind[] {
  const kinds: BlockKind[] = [];
  if (/^\s*for\s/m.test(solution)) kinds.push('repeat');
  if (/^\s*while\s/m.test(solution)) kinds.push('while');
  if (/^\s*if\s/m.test(solution)) kinds.push('if');
  if (/^\s*def\s/m.test(solution)) kinds.push('def');
  return kinds;
}

/** Block mode is offered when the level's reference solution fits the block subset. */
export function blocksSupported(solution: string): boolean {
  return pythonToBlocks(solution) !== null;
}

// ---- Immutable tree edits ----

type Visit = (list: Block[]) => Block[];

/** Apply `fn` to the child list identified by containerId + slot ('root' for top level). */
export function editList(blocks: Block[], target: ListRef, fn: Visit): Block[] {
  if (target.id === 'root') return fn(blocks);
  return blocks.map((b) => editInBlock(b, target, fn));
}

function editInBlock(b: Block, target: ListRef, fn: Visit): Block {
  const rec = (list: Block[]) => list.map((c) => editInBlock(c, target, fn));
  switch (b.kind) {
    case 'repeat':
    case 'while':
    case 'def':
      return { ...b, body: b.id === target.id ? fn(b.body) : rec(b.body) };
    case 'if':
      return {
        ...b,
        branches: b.branches.map((br, i) => ({
          ...br,
          body: b.id === target.id && target.slot === i ? fn(br.body) : rec(br.body),
        })),
        elseBody: b.elseBody
          ? b.id === target.id && target.slot === 'else'
            ? fn(b.elseBody)
            : rec(b.elseBody)
          : null,
      };
    default:
      return b;
  }
}

/** A child list: the root, a loop/def body, an if-branch body (slot index) or the else body. */
export interface ListRef {
  id: string;
  slot?: number | 'else';
}

export function updateBlock(blocks: Block[], id: string, fn: (b: Block) => Block): Block[] {
  const visit = (list: Block[]): Block[] =>
    list.map((b) => {
      if (b.id === id) return fn(b);
      switch (b.kind) {
        case 'repeat':
        case 'while':
        case 'def':
          return { ...b, body: visit(b.body) };
        case 'if':
          return {
            ...b,
            branches: b.branches.map((br) => ({ ...br, body: visit(br.body) })),
            elseBody: b.elseBody ? visit(b.elseBody) : null,
          };
        default:
          return b;
      }
    });
  return visit(blocks);
}

export function removeBlock(blocks: Block[], id: string): Block[] {
  const visit = (list: Block[]): Block[] =>
    list
      .filter((b) => b.id !== id)
      .map((b) => {
        switch (b.kind) {
          case 'repeat':
          case 'while':
          case 'def':
            return { ...b, body: visit(b.body) };
          case 'if':
            return {
              ...b,
              branches: b.branches.map((br) => ({ ...br, body: visit(br.body) })),
              elseBody: b.elseBody ? visit(b.elseBody) : null,
            };
          default:
            return b;
        }
      });
  return visit(blocks);
}

export function moveBlock(blocks: Block[], id: string, delta: -1 | 1): Block[] {
  const visit = (list: Block[]): Block[] => {
    const idx = list.findIndex((b) => b.id === id);
    if (idx >= 0) {
      const j = idx + delta;
      if (j < 0 || j >= list.length) return list;
      const copy = list.slice();
      [copy[idx], copy[j]] = [copy[j], copy[idx]];
      return copy;
    }
    return list.map((b) => {
      switch (b.kind) {
        case 'repeat':
        case 'while':
        case 'def':
          return { ...b, body: visit(b.body) };
        case 'if':
          return {
            ...b,
            branches: b.branches.map((br) => ({ ...br, body: visit(br.body) })),
            elseBody: b.elseBody ? visit(b.elseBody) : null,
          };
        default:
          return b;
      }
    });
  };
  return visit(blocks);
}

export function definedFunctions(blocks: Block[]): string[] {
  return blocks.filter((b): b is Extract<Block, { kind: 'def' }> => b.kind === 'def').map((b) => b.name);
}
