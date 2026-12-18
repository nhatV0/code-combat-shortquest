export const MAX_OPERATION_STEPS = 2000;
const MAX_RECURSION_DEPTH = 90;

export type RunStatus = 'OK' | 'SYNTAX_ERROR' | 'RUNTIME_ERROR' | 'STEP_LIMIT';

export interface PyAstSummary {
  binOps: string[];
  definedFns: string[];
  calls: string[];
  usesFor: boolean;
  usesWhile: boolean;
  usesIf: boolean;
  usesElif: boolean;
  usesDel: boolean;
  usesGlobal: boolean;
  usesBreak: boolean;
}

export interface PyExecResult {
  status: RunStatus;
  output?: unknown;
  stdout?: string;
  steps: number;
  tracePoints: number[];
  errorMessage?: string;
  errorLine?: number;
  astSummary?: PyAstSummary;
}

export interface PyScriptOptions {
  stdinLines?: string[];
  preboundVars?: Record<string, unknown>;
  maxSteps?: number;
  /** Host (JS) functions exposed as Python builtins, e.g. robot commands. Throw to halt the script. */
  hostFunctions?: Record<string, HostFunction>;
}

/** A JS function callable from Python. Receives plain JS args and the calling source line. */
export type HostFunction = (args: unknown[], line: number) => unknown;

function registerHostFunctions(env: Env, fns: Record<string, HostFunction> | undefined): void {
  if (!fns) return;
  for (const [name, fn] of Object.entries(fns)) {
    env.set(name, {
      __pyType: 'builtin',
      name,
      call: (args, _kw, rt, line) => {
        rt.tick(1);
        try {
          return jsToPy(fn(args.map((a) => pyToJs(a)), line));
        } catch (err) {
          if (err instanceof PyRuntimeError || err instanceof StepLimitError) throw err;
          throw new PyRuntimeError(err instanceof Error ? err.message : String(err), line);
        }
      },
    });
  }
}

export interface PyScriptExecResult {
  status: RunStatus;
  stdout: string;
  stdoutLines: string[];
  steps: number;
  tracePoints: number[];
  errorMessage?: string;
  errorLine?: number;
  astSummary?: PyAstSummary;
}

class PySyntaxError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

class PyRuntimeError extends Error {
  line: number;
  constructor(message: string, line: number) {
    super(message);
    this.line = line;
  }
}

class StepLimitError extends Error {
  constructor() {
    super(`Vượt giới hạn ${MAX_OPERATION_STEPS} bước`);
  }
}

class ReturnSignal {
  value: PyValue;
  constructor(value: PyValue) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

// Internal Python value wrappers for exact list / tuple / set / dict semantics
export interface PyTuple {
  __pyType: 'tuple';
  items: PyValue[];
}
export interface PySet {
  __pyType: 'set';
  map: Map<string, PyValue>;
}
export interface PyDict {
  __pyType: 'dict';
  map: Map<string, { key: PyValue; value: PyValue }>;
}
export interface PyFunction {
  __pyType: 'fn';
  name: string;
  params: string[];
  defaults: Array<Expr | null>;
  body: Stmt[];
  closure: Env;
}
export interface PyBuiltin {
  __pyType: 'builtin';
  name: string;
  call: (args: PyValue[], kwargs: Record<string, PyValue>, rt: Runtime, line: number) => PyValue;
}

export type PyValue =
  | number
  | string
  | boolean
  | null
  | PyValue[]
  | PyTuple
  | PySet
  | PyDict
  | PyFunction
  | PyBuiltin;

function isPyObj(v: PyValue, kind: string): boolean {
  return typeof v === 'object' && v !== null && !Array.isArray(v) && (v as { __pyType?: string }).__pyType === kind;
}

function pyHashKey(v: PyValue, line: number): string {
  if (v === null) return 'N:';
  if (typeof v === 'boolean') return `B:${v ? 1 : 0}`;
  if (typeof v === 'number') return `D:${v}`;
  if (typeof v === 'string') return `S:${v}`;
  if (isPyObj(v, 'tuple')) {
    return `T:[${(v as PyTuple).items.map((x) => pyHashKey(x, line)).join(',')}]`;
  }
  throw new PyRuntimeError('Kiểu dữ liệu không thể băm làm khóa', line);
}

export function pyToJs(v: PyValue): unknown {
  if (v === null || typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.map(pyToJs);
  if (isPyObj(v, 'tuple')) return (v as PyTuple).items.map(pyToJs);
  if (isPyObj(v, 'set')) return Array.from((v as PySet).map.values()).map(pyToJs);
  if (isPyObj(v, 'dict')) {
    const out: Record<string, unknown> = {};
    for (const entry of (v as PyDict).map.values()) {
      out[String(entry.key)] = pyToJs(entry.value);
    }
    return out;
  }
  return null;
}

export function jsToPy(v: unknown): PyValue {
  if (v === null || v === undefined) return null;
  if (typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean') return v;
  if (Array.isArray(v)) return v.map(jsToPy);
  if (typeof v === 'object') {
    const map = new Map<string, { key: PyValue; value: PyValue }>();
    for (const [k, val] of Object.entries(v as Record<string, unknown>)) {
      map.set(`S:${k}`, { key: k, value: jsToPy(val) });
    }
    return { __pyType: 'dict', map };
  }
  return null;
}

function pyTruthy(v: PyValue): boolean {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  if (isPyObj(v, 'tuple')) return (v as PyTuple).items.length > 0;
  if (isPyObj(v, 'set')) return (v as PySet).map.size > 0;
  if (isPyObj(v, 'dict')) return (v as PyDict).map.size > 0;
  return true;
}

function pyEqual(a: PyValue, b: PyValue): boolean {
  if (a === b) return true;
  if (typeof a === 'boolean' && typeof b === 'number') return (a ? 1 : 0) === b;
  if (typeof a === 'number' && typeof b === 'boolean') return a === (b ? 1 : 0);
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((x, i) => pyEqual(x, b[i]));
  }
  if (isPyObj(a, 'tuple') && isPyObj(b, 'tuple')) {
    const ta = (a as PyTuple).items;
    const tb = (b as PyTuple).items;
    return ta.length === tb.length && ta.every((x, i) => pyEqual(x, tb[i]));
  }
  return false;
}

function pyCompare(a: PyValue, b: PyValue, line: number): number {
  if (typeof a === 'number' && typeof b === 'number') return a - b;
  if (typeof a === 'string' && typeof b === 'string') return a < b ? -1 : a > b ? 1 : 0;
  if (Array.isArray(a) && Array.isArray(b)) {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      const d = pyCompare(a[i], b[i], line);
      if (d !== 0) return d;
    }
    return a.length - b.length;
  }
  if (isPyObj(a, 'tuple') && isPyObj(b, 'tuple')) {
    const ta = (a as PyTuple).items;
    const tb = (b as PyTuple).items;
    const len = Math.min(ta.length, tb.length);
    for (let i = 0; i < len; i++) {
      const d = pyCompare(ta[i], tb[i], line);
      if (d !== 0) return d;
    }
    return ta.length - tb.length;
  }
  throw new PyRuntimeError('Không thể so sánh hai kiểu dữ liệu khác nhau', line);
}

// =========================================================================
// 1. LEXER (Python indentation INDENT / DEDENT + brackets tracking)
// =========================================================================
type TokType =
  | 'NEWLINE' | 'INDENT' | 'DEDENT' | 'EOF'
  | 'IDENT' | 'NUMBER' | 'STRING' | 'KEYWORD' | 'OP' | 'PUNCT';

interface Token {
  type: TokType;
  value: string;
  line: number;
  isFloat?: boolean;
}

const KEYWORDS = new Set([
  'def', 'return', 'if', 'elif', 'else', 'for', 'while', 'in', 'not',
  'and', 'or', 'is', 'break', 'continue', 'pass', 'True', 'False', 'None',
  'del', 'global',
]);

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  const indentStack: number[] = [0];
  let bracketDepth = 0;
  const lines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let inTripleQuote: string | null = null;
  let tripleBuf = '';
  let tripleStartLine = 1;

  for (let li = 0; li < lines.length; li++) {
    const lineNo = li + 1;
    const raw = lines[li];
    let i = 0;

    if (inTripleQuote) {
      const closeIdx = raw.indexOf(inTripleQuote);
      if (closeIdx === -1) {
        tripleBuf += raw + '\n';
        continue;
      }
      tripleBuf += raw.slice(0, closeIdx);
      tokens.push({ type: 'STRING', value: tripleBuf, line: tripleStartLine });
      inTripleQuote = null;
      tripleBuf = '';
      i = closeIdx + 3;
    } else {
      // Check blank or comment-only line
      let spaces = 0;
      while (i < raw.length && (raw[i] === ' ' || raw[i] === '\t')) {
        spaces += raw[i] === '\t' ? 4 : 1;
        i++;
      }
      if (i >= raw.length || raw[i] === '#') continue;

      if (bracketDepth === 0) {
        const top = indentStack[indentStack.length - 1];
        if (spaces > top) {
          indentStack.push(spaces);
          tokens.push({ type: 'INDENT', value: '', line: lineNo });
        } else if (spaces < top) {
          while (indentStack.length > 1 && spaces < indentStack[indentStack.length - 1]) {
            indentStack.pop();
            tokens.push({ type: 'DEDENT', value: '', line: lineNo });
          }
          if (spaces !== indentStack[indentStack.length - 1]) {
            throw new PySyntaxError('Lỗi thụt lề không khớp (IndentationError)', lineNo);
          }
        }
      }
    }

    while (i < raw.length) {
      const ch = raw[i];
      if (ch === ' ' || ch === '\t') {
        i++;
        continue;
      }
      if (ch === '#') break;

      // Triple-quoted string literal ("""...""" or '''...''')
      const triple = raw.slice(i, i + 3);
      if (triple === '"""' || triple === "'''") {
        i += 3;
        const closeIdx = raw.indexOf(triple, i);
        if (closeIdx !== -1) {
          tokens.push({ type: 'STRING', value: raw.slice(i, closeIdx), line: lineNo });
          i = closeIdx + 3;
        } else {
          inTripleQuote = triple;
          tripleBuf = raw.slice(i) + '\n';
          tripleStartLine = lineNo;
          i = raw.length;
        }
        continue;
      }

      // Single-line string literal
      if (ch === '"' || ch === "'") {
        const quote = ch;
        let str = '';
        i++;
        let closed = false;
        while (i < raw.length) {
          if (raw[i] === '\\' && i + 1 < raw.length) {
            const nxt = raw[i + 1];
            str += nxt === 'n' ? '\n' : nxt === 't' ? '\t' : nxt;
            i += 2;
          } else if (raw[i] === quote) {
            i++;
            closed = true;
            break;
          } else {
            str += raw[i++];
          }
        }
        if (!closed) throw new PySyntaxError('Chuỗi chưa đóng dấu nháy', lineNo);
        tokens.push({ type: 'STRING', value: str, line: lineNo });
        continue;
      }

      // Number
      if (/[0-9]/.test(ch)) {
        let num = '';
        while (i < raw.length && /[0-9._]/.test(raw[i])) {
          if (raw[i] !== '_') num += raw[i];
          i++;
        }
        tokens.push({ type: 'NUMBER', value: num, line: lineNo, isFloat: num.includes('.') });
        continue;
      }

      // Identifier or Keyword
      if (/[A-Za-z_]/.test(ch)) {
        let id = '';
        while (i < raw.length && /[A-Za-z0-9_]/.test(raw[i])) {
          id += raw[i++];
        }
        tokens.push({ type: KEYWORDS.has(id) ? 'KEYWORD' : 'IDENT', value: id, line: lineNo });
        continue;
      }

      // Multi-char operators
      const three = raw.slice(i, i + 3);
      if (three === '//=' || three === '**=') {
        tokens.push({ type: 'OP', value: three, line: lineNo });
        i += 3;
        continue;
      }
      const two = raw.slice(i, i + 2);
      if (['==', '!=', '<=', '>=', '//', '**', '+=', '-=', '*=', '/=', '%=', '->'].includes(two)) {
        tokens.push({ type: 'OP', value: two, line: lineNo });
        i += 2;
        continue;
      }

      if ('+-*/%<>=!'.includes(ch)) {
        tokens.push({ type: 'OP', value: ch, line: lineNo });
        i++;
        continue;
      }

      if ('()[]{}:,.'.includes(ch)) {
        if ('([{'.includes(ch)) bracketDepth++;
        if (')]}'.includes(ch)) bracketDepth = Math.max(0, bracketDepth - 1);
        tokens.push({ type: 'PUNCT', value: ch, line: lineNo });
        i++;
        continue;
      }

      throw new PySyntaxError(`Ký tự không hợp lệ '${ch}'`, lineNo);
    }

    if (bracketDepth === 0 && !inTripleQuote) {
      tokens.push({ type: 'NEWLINE', value: '\n', line: lineNo });
    }
  }

  if (inTripleQuote) {
    throw new PySyntaxError('Chuỗi ba dấu nháy chưa đóng', tripleStartLine);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', value: '', line: lines.length });
  }
  tokens.push({ type: 'EOF', value: '', line: lines.length });
  return tokens;
}

// =========================================================================
// 2. AST DEFINITIONS & RECURSIVE-DESCENT PARSER
// =========================================================================
type Stmt =
  | { kind: 'def'; name: string; params: string[]; defaults: Array<Expr | null>; body: Stmt[]; line: number }
  | { kind: 'return'; value: Expr | null; line: number }
  | { kind: 'if'; branches: Array<{ cond: Expr; body: Stmt[] }>; elseBody: Stmt[]; line: number }
  | { kind: 'while'; cond: Expr; body: Stmt[]; line: number }
  | { kind: 'for'; targets: Target[]; iter: Expr; body: Stmt[]; line: number }
  | { kind: 'assign'; targets: Target[]; value: Expr; line: number }
  | { kind: 'augassign'; target: Target; op: string; value: Expr; line: number }
  | { kind: 'del'; target: Expr; line: number }
  | { kind: 'global'; names: string[]; line: number }
  | { kind: 'expr'; expr: Expr; line: number }
  | { kind: 'break'; line: number }
  | { kind: 'continue'; line: number }
  | { kind: 'pass'; line: number };

type Target =
  | { kind: 'var'; name: string; line: number }
  | { kind: 'index'; obj: Expr; index: Expr; line: number }
  | { kind: 'tuple'; items: Target[]; line: number };

type Expr =
  | { kind: 'literal'; value: number | string | boolean | null; isFloat?: boolean; line: number }
  | { kind: 'var'; name: string; line: number }
  | { kind: 'list'; items: Expr[]; line: number }
  | { kind: 'tuple'; items: Expr[]; line: number }
  | { kind: 'dict'; pairs: Array<[Expr, Expr]>; line: number }
  | { kind: 'set'; items: Expr[]; line: number }
  | { kind: 'listcomp'; expr: Expr; targets: Target[]; iter: Expr; cond: Expr | null; line: number }
  | { kind: 'unary'; op: string; operand: Expr; line: number }
  | { kind: 'binary'; op: string; left: Expr; right: Expr; line: number }
  | { kind: 'compare'; left: Expr; ops: string[]; rights: Expr[]; line: number }
  | { kind: 'ternary'; body: Expr; cond: Expr; orelse: Expr; line: number }
  | { kind: 'call'; callee: Expr; args: Expr[]; kwargs: Array<[string, Expr]>; line: number }
  | { kind: 'attr'; obj: Expr; name: string; line: number }
  | { kind: 'index'; obj: Expr; index: Expr; line: number }
  | { kind: 'slice'; obj: Expr; start: Expr | null; stop: Expr | null; step: Expr | null; line: number };

class Parser {
  private tokens: Token[];
  private pos = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)];
  }

  private advance(): Token {
    const t = this.peek();
    if (this.pos < this.tokens.length - 1) this.pos++;
    return t;
  }

  private match(type: TokType, value?: string): boolean {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      this.advance();
      return true;
    }
    return false;
  }

  private expect(type: TokType, value?: string, msg?: string): Token {
    const t = this.peek();
    if (t.type === type && (value === undefined || t.value === value)) {
      return this.advance();
    }
    throw new PySyntaxError(msg || `Thiếu '${value || type}' gần '${t.value || t.type}'`, t.line);
  }

  private skipNewlines(): void {
    while (this.peek().type === 'NEWLINE') this.advance();
  }

  parseProgram(): Stmt[] {
    const stmts: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'EOF') {
      stmts.push(this.parseStmt());
      this.skipNewlines();
    }
    return stmts;
  }

  private parseBlock(): Stmt[] {
    this.expect('PUNCT', ':', "Thiếu dấu ':'");
    // Support single-line suite: `if x == target: return i`
    if (this.peek().type !== 'NEWLINE') {
      const single = this.parseSimpleStmt();
      this.match('NEWLINE');
      return [single];
    }
    this.expect('NEWLINE');
    this.expect('INDENT', undefined, 'Thiếu thụt lề sau dấu :');
    const body: Stmt[] = [];
    this.skipNewlines();
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      body.push(this.parseStmt());
      this.skipNewlines();
    }
    this.expect('DEDENT', undefined, 'Lỗi đóng khối thụt lề');
    return body;
  }

  private parseStmt(): Stmt {
    const t = this.peek();
    if (t.type === 'KEYWORD') {
      if (t.value === 'def') return this.parseDef();
      if (t.value === 'if') return this.parseIf();
      if (t.value === 'while') return this.parseWhile();
      if (t.value === 'for') return this.parseFor();
    }
    const s = this.parseSimpleStmt();
    if (this.peek().type !== 'EOF' && this.peek().type !== 'DEDENT') {
      this.expect('NEWLINE', undefined, 'Cú pháp không hợp lệ cuối dòng');
    }
    return s;
  }

  private parseSimpleStmt(): Stmt {
    const t = this.peek();
    if (t.type === 'KEYWORD') {
      if (t.value === 'return') {
        this.advance();
        if (this.peek().type === 'NEWLINE' || this.peek().type === 'EOF' || this.peek().type === 'DEDENT') {
          return { kind: 'return', value: null, line: t.line };
        }
        return { kind: 'return', value: this.parseTupleOrExpr(), line: t.line };
      }
      if (t.value === 'break') {
        this.advance();
        return { kind: 'break', line: t.line };
      }
      if (t.value === 'continue') {
        this.advance();
        return { kind: 'continue', line: t.line };
      }
      if (t.value === 'pass') {
        this.advance();
        return { kind: 'pass', line: t.line };
      }
      if (t.value === 'del') {
        this.advance();
        const target = this.parsePostfix();
        return { kind: 'del', target, line: t.line };
      }
      if (t.value === 'global') {
        this.advance();
        const names = [this.expect('IDENT', undefined, "Thiếu tên biến sau 'global'").value];
        while (this.match('PUNCT', ',')) {
          names.push(this.expect('IDENT', undefined, "Thiếu tên biến trong 'global'").value);
        }
        return { kind: 'global', names, line: t.line };
      }
    }

    const first = this.parseTupleOrExpr();
    const nxt = this.peek();
    if (nxt.type === 'OP' && nxt.value === '=') {
      const targets: Target[] = [this.exprToTarget(first)];
      this.advance();
      let rhs = this.parseTupleOrExpr();
      while (this.peek().type === 'OP' && this.peek().value === '=') {
        targets.push(this.exprToTarget(rhs));
        this.advance();
        rhs = this.parseTupleOrExpr();
      }
      return { kind: 'assign', targets, value: rhs, line: t.line };
    }
    if (nxt.type === 'OP' && ['+=', '-=', '*=', '/=', '//=', '%=', '**='].includes(nxt.value)) {
      this.advance();
      const val = this.parseExpr();
      return { kind: 'augassign', target: this.exprToTarget(first), op: nxt.value.slice(0, -1), value: val, line: t.line };
    }
    return { kind: 'expr', expr: first, line: t.line };
  }

  private exprToTarget(expr: Expr): Target {
    if (expr.kind === 'var') return { kind: 'var', name: expr.name, line: expr.line };
    if (expr.kind === 'index') return { kind: 'index', obj: expr.obj, index: expr.index, line: expr.line };
    if (expr.kind === 'tuple' || expr.kind === 'list') {
      return { kind: 'tuple', items: expr.items.map((x) => this.exprToTarget(x)), line: expr.line };
    }
    throw new PySyntaxError('Biến gán không hợp lệ', expr.line);
  }

  private skipTypeAnnotation(): void {
    let depth = 0;
    while (this.peek().type !== 'EOF') {
      const t = this.peek();
      if (t.type === 'PUNCT' && '([{'.includes(t.value)) depth++;
      else if (t.type === 'PUNCT' && ')]}'.includes(t.value)) {
        if (depth === 0) break;
        depth--;
      } else if (depth === 0 && (t.value === ',' || t.value === ':' || t.value === '=')) {
        break;
      }
      this.advance();
    }
  }

  private parseDef(): Stmt {
    const tok = this.expect('KEYWORD', 'def');
    const name = this.expect('IDENT', undefined, 'Thiếu tên hàm').value;
    this.expect('PUNCT', '(');
    const params: string[] = [];
    const defaults: Array<Expr | null> = [];
    while (!this.match('PUNCT', ')')) {
      const p = this.expect('IDENT', undefined, 'Tên tham số không hợp lệ').value;
      params.push(p);
      // Skip optional type hint `: list[int]`
      if (this.match('PUNCT', ':')) {
        this.skipTypeAnnotation();
      }
      if (this.match('OP', '=')) {
        defaults.push(this.parseExpr());
      } else {
        defaults.push(null);
      }
      if (!this.match('PUNCT', ',')) {
        this.expect('PUNCT', ')', "Thiếu ')' trong khai báo hàm");
        break;
      }
    }
    // Optional return type annotation `-> int`
    if (this.match('OP', '->')) {
      this.skipTypeAnnotation();
    }
    const body = this.parseBlock();
    return { kind: 'def', name, params, defaults, body, line: tok.line };
  }

  private parseIf(): Stmt {
    const tok = this.expect('KEYWORD', 'if');
    const branches: Array<{ cond: Expr; body: Stmt[] }> = [];
    const cond = this.parseExpr();
    const body = this.parseBlock();
    branches.push({ cond, body });
    this.skipNewlines();
    while (this.match('KEYWORD', 'elif')) {
      const c = this.parseExpr();
      const b = this.parseBlock();
      branches.push({ cond: c, body: b });
      this.skipNewlines();
    }
    let elseBody: Stmt[] = [];
    if (this.match('KEYWORD', 'else')) {
      elseBody = this.parseBlock();
    }
    return { kind: 'if', branches, elseBody, line: tok.line };
  }

  private parseWhile(): Stmt {
    const tok = this.expect('KEYWORD', 'while');
    const cond = this.parseExpr();
    const body = this.parseBlock();
    return { kind: 'while', cond, body, line: tok.line };
  }

  private parseFor(): Stmt {
    const tok = this.expect('KEYWORD', 'for');
    const targets: Target[] = [];
    targets.push({ kind: 'var', name: this.expect('IDENT', undefined, 'Thiếu biến vòng lặp for').value, line: tok.line });
    while (this.match('PUNCT', ',')) {
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'in') break;
      targets.push({ kind: 'var', name: this.expect('IDENT').value, line: this.peek().line });
    }
    this.expect('KEYWORD', 'in', "Thiếu từ khóa 'in' trong vòng for");
    const iter = this.parseTupleOrExpr();
    const body = this.parseBlock();
    return { kind: 'for', targets, iter, body, line: tok.line };
  }

  private parseTupleOrExpr(): Expr {
    const first = this.parseExpr();
    if (!this.match('PUNCT', ',')) return first;
    const items = [first];
    while (
      this.peek().type !== 'NEWLINE' &&
      this.peek().type !== 'EOF' &&
      this.peek().type !== 'DEDENT' &&
      !(this.peek().type === 'OP' && this.peek().value === '=') &&
      !(this.peek().type === 'PUNCT' && ':)]}'.includes(this.peek().value))
    ) {
      items.push(this.parseExpr());
      if (!this.match('PUNCT', ',')) break;
    }
    return { kind: 'tuple', items, line: first.line };
  }

  private parseExpr(): Expr {
    const body = this.parseOr();
    if (this.match('KEYWORD', 'if')) {
      const cond = this.parseOr();
      this.expect('KEYWORD', 'else', "Thiếu 'else' trong biểu thức điều kiện");
      const orelse = this.parseExpr();
      return { kind: 'ternary', body, cond, orelse, line: body.line };
    }
    return body;
  }

  private parseOr(): Expr {
    let left = this.parseAnd();
    while (this.match('KEYWORD', 'or')) {
      left = { kind: 'binary', op: 'or', left, right: this.parseAnd(), line: left.line };
    }
    return left;
  }

  private parseAnd(): Expr {
    let left = this.parseNot();
    while (this.match('KEYWORD', 'and')) {
      left = { kind: 'binary', op: 'and', left, right: this.parseNot(), line: left.line };
    }
    return left;
  }

  private parseNot(): Expr {
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'not') {
      const tok = this.advance();
      return { kind: 'unary', op: 'not', operand: this.parseNot(), line: tok.line };
    }
    return this.parseCompare();
  }

  private parseCompare(): Expr {
    const left = this.parseAdd();
    const ops: string[] = [];
    const rights: Expr[] = [];
    while (true) {
      const t = this.peek();
      if (t.type === 'OP' && ['==', '!=', '<', '<=', '>', '>='].includes(t.value)) {
        this.advance();
        ops.push(t.value);
        rights.push(this.parseAdd());
      } else if (t.type === 'KEYWORD' && t.value === 'in') {
        this.advance();
        ops.push('in');
        rights.push(this.parseAdd());
      } else if (t.type === 'KEYWORD' && t.value === 'not' && this.peek(1).type === 'KEYWORD' && this.peek(1).value === 'in') {
        this.advance();
        this.advance();
        ops.push('not in');
        rights.push(this.parseAdd());
      } else if (t.type === 'KEYWORD' && t.value === 'is') {
        this.advance();
        if (this.match('KEYWORD', 'not')) {
          ops.push('is not');
        } else {
          ops.push('is');
        }
        rights.push(this.parseAdd());
      } else {
        break;
      }
    }
    if (ops.length === 0) return left;
    return { kind: 'compare', left, ops, rights, line: left.line };
  }

  private parseAdd(): Expr {
    let left = this.parseMul();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const op = this.advance().value;
      left = { kind: 'binary', op, left, right: this.parseMul(), line: left.line };
    }
    return left;
  }

  private parseMul(): Expr {
    let left = this.parseUnary();
    while (this.peek().type === 'OP' && ['*', '/', '//', '%'].includes(this.peek().value)) {
      const op = this.advance().value;
      left = { kind: 'binary', op, left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  private parseUnary(): Expr {
    if (this.peek().type === 'OP' && (this.peek().value === '-' || this.peek().value === '+')) {
      const tok = this.advance();
      return { kind: 'unary', op: tok.value, operand: this.parseUnary(), line: tok.line };
    }
    return this.parsePower();
  }

  private parsePower(): Expr {
    const left = this.parsePostfix();
    if (this.match('OP', '**')) {
      return { kind: 'binary', op: '**', left, right: this.parseUnary(), line: left.line };
    }
    return left;
  }

  private parsePostfix(): Expr {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('PUNCT', '(')) {
        const args: Expr[] = [];
        const kwargs: Array<[string, Expr]> = [];
        while (!this.match('PUNCT', ')')) {
          if (this.peek().type === 'IDENT' && this.peek(1).type === 'OP' && this.peek(1).value === '=') {
            const k = this.advance().value;
            this.advance();
            kwargs.push([k, this.parseExpr()]);
          } else {
            const firstArg = this.parseExpr();
            // Support generator expression inside call: sum(x for x in arr if cond)
            if (this.match('KEYWORD', 'for')) {
              const comp = this.finishComp(firstArg);
              args.push(comp);
            } else {
              args.push(firstArg);
            }
          }
          if (!this.match('PUNCT', ',')) {
            this.expect('PUNCT', ')', "Thiếu ')' trong lời gọi hàm");
            break;
          }
        }
        expr = { kind: 'call', callee: expr, args, kwargs, line: expr.line };
      } else if (this.match('PUNCT', '[')) {
        let start: Expr | null = null;
        if (this.peek().value !== ':') {
          start = this.parseExpr();
        }
        if (this.match('PUNCT', ':')) {
          let stop: Expr | null = null;
          let step: Expr | null = null;
          if (this.peek().value !== ':' && this.peek().value !== ']') {
            stop = this.parseExpr();
          }
          if (this.match('PUNCT', ':')) {
            if (this.peek().value !== ']') {
              step = this.parseExpr();
            }
          }
          this.expect('PUNCT', ']', "Thiếu ']' trong phép cắt lát");
          expr = { kind: 'slice', obj: expr, start, stop, step, line: expr.line };
        } else {
          this.expect('PUNCT', ']', "Thiếu ']' khi truy cập chỉ số");
          expr = { kind: 'index', obj: expr, index: start!, line: expr.line };
        }
      } else if (this.match('PUNCT', '.')) {
        const name = this.expect('IDENT', undefined, 'Thiếu tên thuộc tính sau dấu .').value;
        expr = { kind: 'attr', obj: expr, name, line: expr.line };
      } else {
        break;
      }
    }
    return expr;
  }

  private finishComp(itemExpr: Expr): Expr {
    const targets: Target[] = [{ kind: 'var', name: this.expect('IDENT').value, line: itemExpr.line }];
    while (this.match('PUNCT', ',')) {
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'in') break;
      targets.push({ kind: 'var', name: this.expect('IDENT').value, line: this.peek().line });
    }
    this.expect('KEYWORD', 'in');
    const iter = this.parseOr();
    let cond: Expr | null = null;
    if (this.match('KEYWORD', 'if')) {
      cond = this.parseOr();
    }
    return { kind: 'listcomp', expr: itemExpr, targets, iter, cond, line: itemExpr.line };
  }

  private parsePrimary(): Expr {
    const t = this.peek();
    if (t.type === 'NUMBER') {
      this.advance();
      return { kind: 'literal', value: Number(t.value), isFloat: t.isFloat, line: t.line };
    }
    if (t.type === 'STRING') {
      this.advance();
      return { kind: 'literal', value: t.value, line: t.line };
    }
    if (t.type === 'KEYWORD') {
      if (t.value === 'True') { this.advance(); return { kind: 'literal', value: true, line: t.line }; }
      if (t.value === 'False') { this.advance(); return { kind: 'literal', value: false, line: t.line }; }
      if (t.value === 'None') { this.advance(); return { kind: 'literal', value: null, line: t.line }; }
    }
    if (t.type === 'IDENT') {
      this.advance();
      return { kind: 'var', name: t.value, line: t.line };
    }
    if (this.match('PUNCT', '(')) {
      if (this.match('PUNCT', ')')) {
        return { kind: 'tuple', items: [], line: t.line };
      }
      const first = this.parseExpr();
      if (this.match('PUNCT', ',')) {
        const items = [first];
        while (!this.match('PUNCT', ')')) {
          items.push(this.parseExpr());
          if (!this.match('PUNCT', ',')) {
            this.expect('PUNCT', ')');
            break;
          }
        }
        return { kind: 'tuple', items, line: t.line };
      }
      this.expect('PUNCT', ')', "Thiếu ')'");
      return first;
    }
    if (this.match('PUNCT', '[')) {
      if (this.match('PUNCT', ']')) return { kind: 'list', items: [], line: t.line };
      const first = this.parseExpr();
      if (this.match('KEYWORD', 'for')) {
        const comp = this.finishComp(first);
        this.expect('PUNCT', ']', "Thiếu ']' đóng list comprehension");
        return comp;
      }
      const items = [first];
      while (this.match('PUNCT', ',')) {
        if (this.peek().value === ']') break;
        items.push(this.parseExpr());
      }
      this.expect('PUNCT', ']', "Thiếu ']'");
      return { kind: 'list', items, line: t.line };
    }
    if (this.match('PUNCT', '{')) {
      if (this.match('PUNCT', '}')) return { kind: 'dict', pairs: [], line: t.line };
      const first = this.parseExpr();
      if (this.match('PUNCT', ':')) {
        const firstVal = this.parseExpr();
        const pairs: Array<[Expr, Expr]> = [[first, firstVal]];
        while (this.match('PUNCT', ',')) {
          if (this.peek().value === '}') break;
          const k = this.parseExpr();
          this.expect('PUNCT', ':');
          const v = this.parseExpr();
          pairs.push([k, v]);
        }
        this.expect('PUNCT', '}', "Thiếu '}'");
        return { kind: 'dict', pairs, line: t.line };
      }
      const items = [first];
      while (this.match('PUNCT', ',')) {
        if (this.peek().value === '}') break;
        items.push(this.parseExpr());
      }
      this.expect('PUNCT', '}', "Thiếu '}'");
      return { kind: 'set', items, line: t.line };
    }
    throw new PySyntaxError(`Biểu thức không hợp lệ gần '${t.value || t.type}'`, t.line);
  }
}

// =========================================================================
// 2.5 AST SUMMARY COLLECTOR (Anti-hardcode & Lab Step Checks)
// =========================================================================
function collectAstSummary(stmts: Stmt[]): PyAstSummary {
  const binOps = new Set<string>();
  const definedFns = new Set<string>();
  const calls = new Set<string>();
  let usesFor = false;
  let usesWhile = false;
  let usesIf = false;
  let usesElif = false;
  let usesDel = false;
  let usesGlobal = false;
  let usesBreak = false;

  const walkExpr = (e: Expr | null | undefined): void => {
    if (!e) return;
    switch (e.kind) {
      case 'binary':
        binOps.add(e.op);
        walkExpr(e.left);
        walkExpr(e.right);
        break;
      case 'unary':
        walkExpr(e.operand);
        break;
      case 'compare':
        walkExpr(e.left);
        e.rights.forEach(walkExpr);
        break;
      case 'ternary':
        walkExpr(e.body);
        walkExpr(e.cond);
        walkExpr(e.orelse);
        break;
      case 'list':
      case 'tuple':
      case 'set':
        e.items.forEach(walkExpr);
        break;
      case 'dict':
        e.pairs.forEach(([k, v]) => { walkExpr(k); walkExpr(v); });
        break;
      case 'listcomp':
        walkExpr(e.expr);
        walkExpr(e.iter);
        walkExpr(e.cond);
        break;
      case 'index':
        walkExpr(e.obj);
        walkExpr(e.index);
        break;
      case 'slice':
        walkExpr(e.obj);
        walkExpr(e.start);
        walkExpr(e.stop);
        walkExpr(e.step);
        break;
      case 'attr':
        walkExpr(e.obj);
        break;
      case 'call':
        if (e.callee.kind === 'var') calls.add(e.callee.name);
        else if (e.callee.kind === 'attr') calls.add(`.${e.callee.name}`);
        walkExpr(e.callee);
        e.args.forEach(walkExpr);
        e.kwargs.forEach(([, ve]) => walkExpr(ve));
        break;
    }
  };

  const walkStmts = (list: Stmt[]): void => {
    for (const s of list) {
      switch (s.kind) {
        case 'def':
          definedFns.add(s.name);
          s.defaults.forEach(walkExpr);
          walkStmts(s.body);
          break;
        case 'return':
          walkExpr(s.value);
          break;
        case 'if':
          usesIf = true;
          if (s.branches.length > 1) usesElif = true;
          for (const br of s.branches) {
            walkExpr(br.cond);
            walkStmts(br.body);
          }
          walkStmts(s.elseBody);
          break;
        case 'while':
          usesWhile = true;
          walkExpr(s.cond);
          walkStmts(s.body);
          break;
        case 'for':
          usesFor = true;
          walkExpr(s.iter);
          walkStmts(s.body);
          break;
        case 'assign':
          walkExpr(s.value);
          break;
        case 'augassign':
          binOps.add(s.op);
          walkExpr(s.value);
          break;
        case 'del':
          usesDel = true;
          walkExpr(s.target);
          break;
        case 'global':
          usesGlobal = true;
          break;
        case 'break':
          usesBreak = true;
          break;
        case 'expr':
          walkExpr(s.expr);
          break;
      }
    }
  };

  walkStmts(stmts);
  return {
    binOps: Array.from(binOps),
    definedFns: Array.from(definedFns),
    calls: Array.from(calls),
    usesFor,
    usesWhile,
    usesIf,
    usesElif,
    usesDel,
    usesGlobal,
    usesBreak,
  };
}

function pyFormatValue(v: PyValue, isFloat = false, reprStr = false): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') {
    if (isFloat && Number.isInteger(v)) return `${v}.0`;
    return String(v);
  }
  if (typeof v === 'string') {
    return reprStr ? `'${v}'` : v;
  }
  if (Array.isArray(v)) {
    return `[${v.map((x) => pyFormatValue(x, false, true)).join(', ')}]`;
  }
  if (isPyObj(v, 'tuple')) {
    const items = (v as PyTuple).items;
    if (items.length === 1) return `(${pyFormatValue(items[0], false, true)},)`;
    return `(${items.map((x) => pyFormatValue(x, false, true)).join(', ')})`;
  }
  if (isPyObj(v, 'set')) {
    const vals = Array.from((v as PySet).map.values());
    return vals.length ? `{${vals.map((x) => pyFormatValue(x, false, true)).join(', ')}}` : 'set()';
  }
  if (isPyObj(v, 'dict')) {
    const entries = Array.from((v as PyDict).map.values());
    return `{${entries.map((e) => `${pyFormatValue(e.key, false, true)}: ${pyFormatValue(e.value, false, true)}`).join(', ')}}`;
  }
  if (isPyObj(v, 'fn')) return `<function ${(v as PyFunction).name}>`;
  if (isPyObj(v, 'builtin')) return `<built-in function ${(v as PyBuiltin).name}>`;
  return String(v);
}

// =========================================================================
// 3. ENVIRONMENT & ALGORITHMIC STEP-COUNTED EVALUATOR
// =========================================================================
class Env {
  vars = new Map<string, PyValue>();
  floatVars = new Set<string>();
  globalNames = new Set<string>();
  parent: Env | null;
  root: Env;
  constructor(parent: Env | null = null) {
    this.parent = parent;
    this.root = parent ? parent.root : this;
  }
  markGlobal(name: string): void {
    this.globalNames.add(name);
  }
  get(name: string): PyValue | undefined {
    if (this.globalNames.has(name)) {
      return this.root.vars.get(name);
    }
    if (this.vars.has(name)) return this.vars.get(name);
    return this.parent?.get(name);
  }
  isFloatVar(name: string): boolean {
    if (this.globalNames.has(name)) return this.root.floatVars.has(name);
    if (this.vars.has(name)) return this.floatVars.has(name);
    return this.parent?.isFloatVar(name) ?? false;
  }
  set(name: string, val: PyValue, isFloat = false): void {
    const target = this.globalNames.has(name) ? this.root : this;
    target.vars.set(name, val);
    if (isFloat && typeof val === 'number') target.floatVars.add(name);
    else target.floatVars.delete(name);
  }
  del(name: string): boolean {
    const target = this.globalNames.has(name) ? this.root : this;
    target.floatVars.delete(name);
    return target.vars.delete(name);
  }
}

class Runtime {
  steps = 0;
  maxSteps = MAX_OPERATION_STEPS;
  tracePoints: number[] = [0];
  depth = 0;
  stdoutChunks: string[] = [];
  stdinLines: string[] = [];
  stdinCursor = 0;
  lastWasFloat = false;
  lastCallArgFloats: boolean[] = [];

  tick(cost = 1): void {
    this.steps += Math.max(1, Math.round(cost));
    if (this.steps > this.maxSteps) {
      throw new StepLimitError();
    }
    if (this.tracePoints.length < 180) {
      this.tracePoints.push(this.steps);
    }
  }

  toIterable(v: PyValue, line: number): PyValue[] {
    if (Array.isArray(v)) return v;
    if (isPyObj(v, 'tuple')) return (v as PyTuple).items;
    if (isPyObj(v, 'set')) return Array.from((v as PySet).map.values());
    if (isPyObj(v, 'dict')) return Array.from((v as PyDict).map.values()).map((e) => e.key);
    if (typeof v === 'string') return v.split('');
    throw new PyRuntimeError('Đối tượng không thể duyệt vòng lặp', line);
  }

  execStmts(stmts: Stmt[], env: Env): void {
    for (const s of stmts) {
      this.execStmt(s, env);
    }
  }

  execStmt(stmt: Stmt, env: Env): void {
    this.tick(1);
    switch (stmt.kind) {
      case 'pass':
        return;
      case 'break':
        throw new BreakSignal();
      case 'continue':
        throw new ContinueSignal();
      case 'return': {
        const v = stmt.value ? this.evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(v);
      }
      case 'def': {
        env.set(stmt.name, {
          __pyType: 'fn',
          name: stmt.name,
          params: stmt.params,
          defaults: stmt.defaults,
          body: stmt.body,
          closure: env,
        });
        return;
      }
      case 'global': {
        for (const name of stmt.names) {
          env.markGlobal(name);
        }
        return;
      }
      case 'del': {
        this.execDel(stmt.target, env, stmt.line);
        return;
      }
      case 'expr': {
        this.evalExpr(stmt.expr, env);
        return;
      }
      case 'assign': {
        const val = this.evalExpr(stmt.value, env);
        const isFloat = this.lastWasFloat;
        for (const tgt of stmt.targets) {
          this.assignTarget(tgt, val, env, isFloat);
        }
        return;
      }
      case 'augassign': {
        const cur = this.readTarget(stmt.target, env);
        const curFloat = this.lastWasFloat;
        const rhs = this.evalExpr(stmt.value, env);
        const rhsFloat = this.lastWasFloat;
        const res = this.applyBinary(stmt.op, cur, rhs, stmt.line, curFloat, rhsFloat);
        this.assignTarget(stmt.target, res, env, this.lastWasFloat);
        return;
      }
      case 'if': {
        for (const br of stmt.branches) {
          if (pyTruthy(this.evalExpr(br.cond, env))) {
            this.execStmts(br.body, env);
            return;
          }
        }
        if (stmt.elseBody.length > 0) {
          this.execStmts(stmt.elseBody, env);
        }
        return;
      }
      case 'while': {
        while (pyTruthy(this.evalExpr(stmt.cond, env))) {
          this.tick(1);
          try {
            this.execStmts(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }
      case 'for': {
        const items = this.toIterable(this.evalExpr(stmt.iter, env), stmt.line);
        for (let i = 0; i < items.length; i++) {
          this.tick(1);
          if (stmt.targets.length === 1) {
            this.assignTarget(stmt.targets[0], items[i], env);
          } else {
            this.assignTarget({ kind: 'tuple', items: stmt.targets, line: stmt.line }, items[i], env);
          }
          try {
            this.execStmts(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        return;
      }
    }
  }

  private execDel(target: Expr, env: Env, line: number): void {
    if (target.kind === 'var') {
      if (!env.del(target.name)) {
        throw new PyRuntimeError(`NameError: Biến '${target.name}' chưa tồn tại để xóa`, line);
      }
      return;
    }
    if (target.kind === 'index') {
      const obj = this.evalExpr(target.obj, env);
      const idx = this.evalExpr(target.index, env);
      if (Array.isArray(obj)) {
        if (typeof idx !== 'number') throw new PyRuntimeError('Chỉ số list phải là số nguyên', line);
        const norm = idx < 0 ? obj.length + idx : idx;
        if (norm < 0 || norm >= obj.length) throw new PyRuntimeError('IndexError: Chỉ số xóa vượt biên mảng', line);
        this.tick(Math.max(1, obj.length - norm));
        obj.splice(norm, 1);
        return;
      }
      if (typeof obj === 'string') {
        throw new PyRuntimeError('TypeError: Xâu kí tự (str) bất biến, không thể dùng del trên kí tự', line);
      }
      if (isPyObj(obj, 'dict')) {
        const k = pyHashKey(idx, line);
        if (!(obj as PyDict).map.delete(k)) {
          throw new PyRuntimeError(`KeyError: Không tìm thấy khóa '${String(idx)}'`, line);
        }
        return;
      }
      throw new PyRuntimeError('TypeError: Không hỗ trợ lệnh del trên kiểu dữ liệu này', line);
    }
    if (target.kind === 'slice') {
      const obj = this.evalExpr(target.obj, env);
      if (!Array.isArray(obj)) {
        throw new PyRuntimeError('TypeError: Chỉ hỗ trợ del lát cắt trên danh sách (list)', line);
      }
      const n = obj.length;
      const rawStart = target.start ? this.evalExpr(target.start, env) : null;
      const rawStop = target.stop ? this.evalExpr(target.stop, env) : null;
      let start = rawStart === null ? 0 : Math.trunc(Number(rawStart));
      let stop = rawStop === null ? n : Math.trunc(Number(rawStop));
      if (start < 0) start = Math.max(0, n + start);
      if (stop < 0) stop = Math.max(0, n + stop);
      start = Math.max(0, Math.min(n, start));
      stop = Math.max(start, Math.min(n, stop));
      this.tick(Math.max(1, n - start));
      obj.splice(start, stop - start);
      return;
    }
    throw new PyRuntimeError('Cú pháp lệnh del không hợp lệ', line);
  }

  private readTarget(t: Target, env: Env): PyValue {
    if (t.kind === 'var') {
      const v = env.get(t.name);
      if (v === undefined) throw new PyRuntimeError(`NameError: Biến '${t.name}' chưa được khai báo`, t.line);
      this.lastWasFloat = typeof v === 'number' && (!Number.isInteger(v) || env.isFloatVar(t.name));
      return v;
    }
    if (t.kind === 'index') {
      const obj = this.evalExpr(t.obj, env);
      const idx = this.evalExpr(t.index, env);
      this.lastWasFloat = false;
      return this.getIndex(obj, idx, t.line);
    }
    throw new PyRuntimeError('Không thể đọc mục tiêu gán', t.line);
  }

  private assignTarget(t: Target, val: PyValue, env: Env, isFloat = false): void {
    if (t.kind === 'var') {
      env.set(t.name, val, isFloat);
      return;
    }
    if (t.kind === 'tuple') {
      const seq = this.toIterable(val, t.line);
      if (seq.length !== t.items.length) {
        throw new PyRuntimeError(`ValueError: Không khớp số phần tử giải nén (${seq.length} vs ${t.items.length})`, t.line);
      }
      for (let i = 0; i < t.items.length; i++) {
        const elemFloat = typeof seq[i] === 'number' && !Number.isInteger(seq[i] as number);
        this.assignTarget(t.items[i], seq[i], env, elemFloat);
      }
      return;
    }
    if (t.kind === 'index') {
      const obj = this.evalExpr(t.obj, env);
      const idx = this.evalExpr(t.index, env);
      if (Array.isArray(obj)) {
        if (typeof idx !== 'number') throw new PyRuntimeError('TypeError: Chỉ số list phải là số nguyên', t.line);
        const norm = idx < 0 ? obj.length + idx : idx;
        if (norm < 0 || norm >= obj.length) throw new PyRuntimeError('IndexError: Chỉ số vượt biên mảng', t.line);
        obj[norm] = val;
        return;
      }
      if (typeof obj === 'string') {
        throw new PyRuntimeError("TypeError: Xâu kí tự (str) bất biến, không thể gán s[i] = ...", t.line);
      }
      if (isPyObj(obj, 'dict')) {
        const k = pyHashKey(idx, t.line);
        (obj as PyDict).map.set(k, { key: idx, value: val });
        return;
      }
      throw new PyRuntimeError('TypeError: Không hỗ trợ gán chỉ số trên kiểu này', t.line);
    }
  }

  private getIndex(obj: PyValue, idx: PyValue, line: number): PyValue {
    this.tick(1);
    if (Array.isArray(obj)) {
      if (typeof idx !== 'number') throw new PyRuntimeError('Chỉ số list phải là số nguyên', line);
      const norm = idx < 0 ? obj.length + idx : idx;
      if (norm < 0 || norm >= obj.length) throw new PyRuntimeError('Chỉ số vượt biên mảng', line);
      return obj[norm];
    }
    if (isPyObj(obj, 'tuple')) {
      const items = (obj as PyTuple).items;
      if (typeof idx !== 'number') throw new PyRuntimeError('Chỉ số tuple phải là số nguyên', line);
      const norm = idx < 0 ? items.length + idx : idx;
      if (norm < 0 || norm >= items.length) throw new PyRuntimeError('Chỉ số vượt biên tuple', line);
      return items[norm];
    }
    if (typeof obj === 'string') {
      if (typeof idx !== 'number') throw new PyRuntimeError('Chỉ số chuỗi phải là số nguyên', line);
      const norm = idx < 0 ? obj.length + idx : idx;
      if (norm < 0 || norm >= obj.length) throw new PyRuntimeError('Chỉ số vượt biên chuỗi', line);
      return obj[norm];
    }
    if (isPyObj(obj, 'dict')) {
      const entry = (obj as PyDict).map.get(pyHashKey(idx, line));
      if (!entry) throw new PyRuntimeError(`Không tìm thấy khóa '${String(idx)}' trong dict`, line);
      return entry.value;
    }
    throw new PyRuntimeError('Đối tượng không hỗ trợ truy cập chỉ số', line);
  }

  private evalIn(needle: PyValue, container: PyValue, line: number): boolean {
    if (isPyObj(container, 'set')) {
      this.tick(1); // O(1) hash lookup
      return (container as PySet).map.has(pyHashKey(needle, line));
    }
    if (isPyObj(container, 'dict')) {
      this.tick(1); // O(1) hash lookup
      return (container as PyDict).map.has(pyHashKey(needle, line));
    }
    if (Array.isArray(container) || isPyObj(container, 'tuple')) {
      // Realistic linear scan: early exit when found!
      const items = Array.isArray(container) ? container : (container as PyTuple).items;
      for (let i = 0; i < items.length; i++) {
        this.tick(1);
        if (pyEqual(items[i], needle)) return true;
      }
      return false;
    }
    if (typeof container === 'string' && typeof needle === 'string') {
      this.tick(Math.max(1, container.length));
      return container.includes(needle);
    }
    throw new PyRuntimeError('Toán tử in không hợp lệ trên kiểu dữ liệu này', line);
  }

  private applyBinary(op: string, a: PyValue, b: PyValue, line: number, aFloat = false, bFloat = false): PyValue {
    this.lastWasFloat = false;
    if (op === '+') {
      if (typeof a === 'number' && typeof b === 'number') {
        const res = a + b;
        this.lastWasFloat = aFloat || bFloat || !Number.isInteger(res);
        return res;
      }
      if (typeof a === 'string' && typeof b === 'string') return a + b;
      if (Array.isArray(a) && Array.isArray(b)) {
        this.tick(a.length + b.length);
        return [...a, ...b];
      }
    }
    if (op === '*') {
      if (typeof a === 'number' && typeof b === 'number') {
        const res = a * b;
        this.lastWasFloat = aFloat || bFloat || !Number.isInteger(res);
        return res;
      }
      if (Array.isArray(a) && typeof b === 'number') {
        const res: PyValue[] = [];
        for (let i = 0; i < b; i++) res.push(...a);
        this.tick(Math.max(1, res.length));
        return res;
      }
      if (typeof a === 'number' && Array.isArray(b)) {
        const res: PyValue[] = [];
        for (let i = 0; i < a; i++) res.push(...b);
        this.tick(Math.max(1, res.length));
        return res;
      }
      if (typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, Math.floor(b)));
      if (typeof a === 'number' && typeof b === 'string') return b.repeat(Math.max(0, Math.floor(a)));
    }
    if (typeof a === 'number' && typeof b === 'number') {
      if (op === '-') {
        const res = a - b;
        this.lastWasFloat = aFloat || bFloat || !Number.isInteger(res);
        return res;
      }
      if (op === '/') {
        if (b === 0) throw new PyRuntimeError('ZeroDivisionError: Chia cho 0', line);
        this.lastWasFloat = true;
        return a / b;
      }
      if (op === '//') {
        if (b === 0) throw new PyRuntimeError('ZeroDivisionError: Chia lấy nguyên cho 0', line);
        this.lastWasFloat = aFloat || bFloat;
        return Math.floor(a / b);
      }
      if (op === '%') {
        if (b === 0) throw new PyRuntimeError('ZeroDivisionError: Chia lấy dư cho 0', line);
        const res = ((a % b) + b) % b;
        this.lastWasFloat = aFloat || bFloat || !Number.isInteger(res);
        return res;
      }
      if (op === '**') {
        const res = Math.pow(a, b);
        this.lastWasFloat = aFloat || bFloat || b < 0 || !Number.isInteger(res);
        return res;
      }
    }
    throw new PyRuntimeError(`TypeError: Phép toán '${op}' không hỗ trợ hai kiểu dữ liệu này`, line);
  }

  evalExpr(expr: Expr, env: Env): PyValue {
    this.lastWasFloat = false;
    switch (expr.kind) {
      case 'literal':
        this.lastWasFloat = Boolean(expr.isFloat);
        return expr.value;
      case 'var': {
        const v = env.get(expr.name);
        if (v === undefined) throw new PyRuntimeError(`NameError: Biến '${expr.name}' chưa được khai báo`, expr.line);
        this.lastWasFloat = typeof v === 'number' && (!Number.isInteger(v) || env.isFloatVar(expr.name));
        return v;
      }
      case 'list':
        return expr.items.map((x) => this.evalExpr(x, env));
      case 'tuple':
        return { __pyType: 'tuple', items: expr.items.map((x) => this.evalExpr(x, env)) };
      case 'dict': {
        const map = new Map<string, { key: PyValue; value: PyValue }>();
        for (const [ke, ve] of expr.pairs) {
          const k = this.evalExpr(ke, env);
          const v = this.evalExpr(ve, env);
          map.set(pyHashKey(k, expr.line), { key: k, value: v });
        }
        return { __pyType: 'dict', map };
      }
      case 'set': {
        const map = new Map<string, PyValue>();
        for (const it of expr.items) {
          const v = this.evalExpr(it, env);
          map.set(pyHashKey(v, expr.line), v);
        }
        return { __pyType: 'set', map };
      }
      case 'listcomp': {
        const items = this.toIterable(this.evalExpr(expr.iter, env), expr.line);
        const out: PyValue[] = [];
        const scope = new Env(env);
        for (const it of items) {
          this.tick(1);
          if (expr.targets.length === 1) this.assignTarget(expr.targets[0], it, scope);
          else this.assignTarget({ kind: 'tuple', items: expr.targets, line: expr.line }, it, scope);
          if (!expr.cond || pyTruthy(this.evalExpr(expr.cond, scope))) {
            out.push(this.evalExpr(expr.expr, scope));
          }
        }
        return out;
      }
      case 'unary': {
        const val = this.evalExpr(expr.operand, env);
        if (expr.op === 'not') return !pyTruthy(val);
        if (typeof val === 'number') return expr.op === '-' ? -val : +val;
        throw new PyRuntimeError(`Toán tử một ngôi '${expr.op}' không hợp lệ`, expr.line);
      }
      case 'binary': {
        if (expr.op === 'and') {
          const l = this.evalExpr(expr.left, env);
          return pyTruthy(l) ? this.evalExpr(expr.right, env) : l;
        }
        if (expr.op === 'or') {
          const l = this.evalExpr(expr.left, env);
          return pyTruthy(l) ? l : this.evalExpr(expr.right, env);
        }
        const l = this.evalExpr(expr.left, env);
        const lFloat = this.lastWasFloat;
        const r = this.evalExpr(expr.right, env);
        const rFloat = this.lastWasFloat;
        return this.applyBinary(expr.op, l, r, expr.line, lFloat, rFloat);
      }
      case 'compare': {
        let prev = this.evalExpr(expr.left, env);
        for (let i = 0; i < expr.ops.length; i++) {
          const op = expr.ops[i];
          const cur = this.evalExpr(expr.rights[i], env);
          this.tick(1);
          let ok = false;
          if (op === '==') ok = pyEqual(prev, cur);
          else if (op === '!=') ok = !pyEqual(prev, cur);
          else if (op === '<') ok = pyCompare(prev, cur, expr.line) < 0;
          else if (op === '<=') ok = pyCompare(prev, cur, expr.line) <= 0;
          else if (op === '>') ok = pyCompare(prev, cur, expr.line) > 0;
          else if (op === '>=') ok = pyCompare(prev, cur, expr.line) >= 0;
          else if (op === 'in') ok = this.evalIn(prev, cur, expr.line);
          else if (op === 'not in') ok = !this.evalIn(prev, cur, expr.line);
          else if (op === 'is') ok = prev === cur;
          else if (op === 'is not') ok = prev !== cur;
          if (!ok) return false;
          prev = cur;
        }
        return true;
      }
      case 'ternary': {
        return pyTruthy(this.evalExpr(expr.cond, env))
          ? this.evalExpr(expr.body, env)
          : this.evalExpr(expr.orelse, env);
      }
      case 'index': {
        return this.getIndex(this.evalExpr(expr.obj, env), this.evalExpr(expr.index, env), expr.line);
      }
      case 'slice': {
        const obj = this.evalExpr(expr.obj, env);
        const isStr = typeof obj === 'string';
        const seq = isStr ? obj.split('') : Array.isArray(obj) ? obj : isPyObj(obj, 'tuple') ? (obj as PyTuple).items : null;
        if (!seq) throw new PyRuntimeError('Không hỗ trợ cắt lát trên kiểu này', expr.line);
        const n = seq.length;
        const stepVal = expr.step ? this.evalExpr(expr.step, env) : 1;
        if (typeof stepVal !== 'number' || stepVal === 0) throw new PyRuntimeError('Bước slice không hợp lệ', expr.line);
        const step = Math.trunc(stepVal);
        const rawStart = expr.start ? this.evalExpr(expr.start, env) : null;
        const rawStop = expr.stop ? this.evalExpr(expr.stop, env) : null;
        let start = rawStart === null ? (step > 0 ? 0 : n - 1) : Math.trunc(Number(rawStart));
        let stop = rawStop === null ? (step > 0 ? n : -1) : Math.trunc(Number(rawStop));
        if (rawStart !== null && start < 0) start = Math.max(step > 0 ? 0 : -1, n + start);
        if (rawStop !== null && stop < 0) stop = Math.max(-1, n + stop);
        const out: PyValue[] = [];
        if (step > 0) {
          for (let i = Math.max(0, start); i < Math.min(n, stop); i += step) {
            out.push(seq[i]);
          }
        } else {
          for (let i = Math.min(n - 1, start); i > Math.max(-1, stop); i += step) {
            out.push(seq[i]);
          }
        }
        this.tick(Math.max(1, out.length));
        return isStr ? out.join('') : isPyObj(obj, 'tuple') ? { __pyType: 'tuple', items: out } : out;
      }
      case 'attr': {
        const obj = this.evalExpr(expr.obj, env);
        return this.resolveMethod(obj, expr.name, expr.line);
      }
      case 'call': {
        const callee = this.evalExpr(expr.callee, env);
        const args: PyValue[] = [];
        const argFloats: boolean[] = [];
        for (const a of expr.args) {
          args.push(this.evalExpr(a, env));
          argFloats.push(this.lastWasFloat);
        }
        const kwargs: Record<string, PyValue> = {};
        for (const [k, ve] of expr.kwargs) kwargs[k] = this.evalExpr(ve, env);
        this.lastCallArgFloats = argFloats;
        return this.callFunction(callee, args, kwargs, expr.line);
      }
    }
  }

  private resolveMethod(obj: PyValue, name: string, line: number): PyBuiltin {
    if (Array.isArray(obj)) {
      if (name === 'append') return { __pyType: 'builtin', name, call: (a) => { this.tick(1); obj.push(a[0]); return null; } };
      if (name === 'pop') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(1);
        if (obj.length === 0) throw new PyRuntimeError('pop trên list rỗng', line);
        if (a.length === 0) return obj.pop()!;
        const idx = Number(a[0]);
        const norm = idx < 0 ? obj.length + idx : idx;
        return obj.splice(norm, 1)[0];
      } };
      if (name === 'sort') return { __pyType: 'builtin', name, call: (_a, kw) => {
        const n = obj.length;
        this.tick(Math.max(1, Math.ceil(n * Math.log2(Math.max(2, n)))));
        const rev = Boolean(kw.reverse && pyTruthy(kw.reverse));
        obj.sort((x, y) => (rev ? -pyCompare(x, y, line) : pyCompare(x, y, line)));
        return null;
      } };
      if (name === 'reverse') return { __pyType: 'builtin', name, call: () => { this.tick(Math.max(1, obj.length)); obj.reverse(); return null; } };
      if (name === 'copy') return { __pyType: 'builtin', name, call: () => { this.tick(Math.max(1, obj.length)); return [...obj]; } };
      if (name === 'extend') return { __pyType: 'builtin', name, call: (a) => {
        const items = this.toIterable(a[0], line);
        this.tick(Math.max(1, items.length));
        obj.push(...items);
        return null;
      } };
      if (name === 'index') return { __pyType: 'builtin', name, call: (a) => {
        for (let i = 0; i < obj.length; i++) {
          this.tick(1);
          if (pyEqual(obj[i], a[0])) return i;
        }
        throw new PyRuntimeError('Không tìm thấy phần tử trong list.index()', line);
      } };
      if (name === 'insert') return { __pyType: 'builtin', name, call: (a) => {
        if (a.length < 2) throw new PyRuntimeError('TypeError: list.insert() cần 2 đối số (vị trí, giá trị)', line);
        let idx = Math.trunc(Number(a[0]));
        if (idx < 0) idx = Math.max(0, obj.length + idx);
        if (idx > obj.length) idx = obj.length;
        this.tick(Math.max(1, obj.length - idx + 1));
        obj.splice(idx, 0, a[1]);
        return null;
      } };
      if (name === 'remove') return { __pyType: 'builtin', name, call: (a) => {
        if (a.length < 1) throw new PyRuntimeError('TypeError: list.remove() cần 1 đối số', line);
        for (let i = 0; i < obj.length; i++) {
          this.tick(1);
          if (pyEqual(obj[i], a[0])) {
            obj.splice(i, 1);
            return null;
          }
        }
        throw new PyRuntimeError('ValueError: Không tìm thấy phần tử trong list.remove()', line);
      } };
      if (name === 'clear') return { __pyType: 'builtin', name, call: () => {
        this.tick(1);
        obj.length = 0;
        return null;
      } };
      if (name === 'count') return { __pyType: 'builtin', name, call: (a) => {
        let c = 0;
        for (let i = 0; i < obj.length; i++) {
          this.tick(1);
          if (pyEqual(obj[i], a[0])) c++;
        }
        return c;
      } };
    }

    if (isPyObj(obj, 'dict')) {
      const d = obj as PyDict;
      if (name === 'get') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(1);
        const e = d.map.get(pyHashKey(a[0], line));
        return e ? e.value : (a.length > 1 ? a[1] : null);
      } };
      if (name === 'keys') return { __pyType: 'builtin', name, call: () => { this.tick(1); return Array.from(d.map.values()).map((e) => e.key); } };
      if (name === 'values') return { __pyType: 'builtin', name, call: () => { this.tick(1); return Array.from(d.map.values()).map((e) => e.value); } };
      if (name === 'items') return { __pyType: 'builtin', name, call: () => {
        this.tick(1);
        return Array.from(d.map.values()).map((e): PyTuple => ({ __pyType: 'tuple', items: [e.key, e.value] }));
      } };
      if (name === 'pop') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(1);
        const k = pyHashKey(a[0], line);
        const e = d.map.get(k);
        if (e) { d.map.delete(k); return e.value; }
        if (a.length > 1) return a[1];
        throw new PyRuntimeError('Không tìm thấy khóa trong dict.pop()', line);
      } };
      if (name === 'setdefault') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(1);
        const k = pyHashKey(a[0], line);
        const e = d.map.get(k);
        if (e) return e.value;
        const defVal = a.length > 1 ? a[1] : null;
        d.map.set(k, { key: a[0], value: defVal });
        return defVal;
      } };
    }

    if (isPyObj(obj, 'set')) {
      const s = obj as PySet;
      if (name === 'add') return { __pyType: 'builtin', name, call: (a) => { this.tick(1); s.map.set(pyHashKey(a[0], line), a[0]); return null; } };
      if (name === 'remove') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(1);
        const k = pyHashKey(a[0], line);
        if (!s.map.has(k)) throw new PyRuntimeError('Không tìm thấy phần tử trong set.remove()', line);
        s.map.delete(k);
        return null;
      } };
      if (name === 'discard') return { __pyType: 'builtin', name, call: (a) => { this.tick(1); s.map.delete(pyHashKey(a[0], line)); return null; } };
    }

    if (typeof obj === 'string') {
      if (name === 'lower') return { __pyType: 'builtin', name, call: () => { this.tick(1); return obj.toLowerCase(); } };
      if (name === 'upper') return { __pyType: 'builtin', name, call: () => { this.tick(1); return obj.toUpperCase(); } };
      if (name === 'title') return { __pyType: 'builtin', name, call: () => {
        this.tick(1);
        return obj.toLowerCase().replace(/(^|[^\p{L}\p{N}])(\p{L})/gu, (_m, sep: string, ch: string) => sep + ch.toUpperCase());
      } };
      if (name === 'strip') return { __pyType: 'builtin', name, call: () => { this.tick(1); return obj.trim(); } };
      if (name === 'split') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(Math.max(1, Math.ceil(obj.length / 8)));
        if (a.length && a[0] !== null) {
          const sep = String(a[0]);
          if (sep === '') throw new PyRuntimeError('ValueError: Dấu phân cách split() không được rỗng', line);
          return obj.split(sep);
        }
        const trimmed = obj.trim();
        return trimmed ? trimmed.split(/\s+/) : [];
      } };
      if (name === 'join') return { __pyType: 'builtin', name, call: (a) => {
        const items = this.toIterable(a[0], line);
        this.tick(Math.max(1, items.length));
        return items.map((x) => {
          if (typeof x !== 'string') throw new PyRuntimeError('TypeError: join() chỉ nối được danh sách xâu kí tự', line);
          return x;
        }).join(obj);
      } };
      if (name === 'find') return { __pyType: 'builtin', name, call: (a) => {
        if (a.length < 1 || typeof a[0] !== 'string') {
          throw new PyRuntimeError('TypeError: str.find() cần đối số kiểu xâu (str)', line);
        }
        const sub = a[0];
        let start = a.length >= 2 && a[1] !== null ? Math.trunc(Number(a[1])) : 0;
        let end = a.length >= 3 && a[2] !== null ? Math.trunc(Number(a[2])) : obj.length;
        if (start < 0) start = Math.max(0, obj.length + start);
        if (end < 0) end = Math.max(0, obj.length + end);
        start = Math.min(obj.length, start);
        end = Math.min(obj.length, Math.max(start, end));
        const slice = obj.slice(start, end);
        const rel = slice.indexOf(sub);
        const scanned = rel === -1 ? slice.length : rel + sub.length;
        this.tick(Math.max(1, Math.ceil(scanned / 6)));
        return rel === -1 ? -1 : start + rel;
      } };
      if (name === 'count') return { __pyType: 'builtin', name, call: (a) => {
        const sub = String(a[0]);
        this.tick(Math.max(1, Math.ceil(obj.length / 4)));
        if (sub === '') return obj.length + 1;
        let c = 0;
        let pos = 0;
        while ((pos = obj.indexOf(sub, pos)) !== -1) {
          c++;
          pos += sub.length;
        }
        return c;
      } };
      if (name === 'replace') return { __pyType: 'builtin', name, call: (a) => {
        this.tick(Math.max(1, Math.ceil(obj.length / 4)));
        return obj.split(String(a[0])).join(String(a[1]));
      } };
      if (name === 'isdigit') return { __pyType: 'builtin', name, call: () => { this.tick(1); return obj.length > 0 && /^[0-9]+$/.test(obj); } };
      if (name === 'isalpha') return { __pyType: 'builtin', name, call: () => { this.tick(1); return obj.length > 0 && /^\p{L}+$/u.test(obj); } };
      if (name === 'startswith') return { __pyType: 'builtin', name, call: (a) => { this.tick(1); return obj.startsWith(String(a[0])); } };
      if (name === 'endswith') return { __pyType: 'builtin', name, call: (a) => { this.tick(1); return obj.endsWith(String(a[0])); } };
    }

    throw new PyRuntimeError(`Không tồn tại phương thức '.${name}'`, line);
  }

  callFunction(callee: PyValue, args: PyValue[], kwargs: Record<string, PyValue>, line: number): PyValue {
    if (isPyObj(callee, 'builtin')) {
      return (callee as PyBuiltin).call(args, kwargs, this, line);
    }
    if (isPyObj(callee, 'fn')) {
      const fn = callee as PyFunction;
      if (this.depth >= MAX_RECURSION_DEPTH) {
        throw new PyRuntimeError('RecursionError: Vượt giới hạn độ sâu đệ quy', line);
      }
      const requiredCount = fn.defaults.filter((d) => d === null).length;
      if (args.length < requiredCount || args.length > fn.params.length) {
        throw new PyRuntimeError(
          `TypeError: Hàm '${fn.name}()' cần ${requiredCount} đối số, nhận ${args.length}`,
          line
        );
      }
      this.depth++;
      const scope = new Env(fn.closure);
      const passedFloats = this.lastCallArgFloats;
      for (let i = 0; i < fn.params.length; i++) {
        if (i < args.length) {
          const isF = Boolean(passedFloats[i]) || (typeof args[i] === 'number' && !Number.isInteger(args[i] as number));
          scope.set(fn.params[i], args[i], isF);
        } else {
          const defExpr = fn.defaults[i];
          const val = defExpr ? this.evalExpr(defExpr, fn.closure) : null;
          scope.set(fn.params[i], val, this.lastWasFloat);
        }
      }
      try {
        this.execStmts(fn.body, scope);
        this.lastWasFloat = false;
        return null;
      } catch (sig) {
        if (sig instanceof ReturnSignal) return sig.value;
        throw sig;
      } finally {
        this.depth--;
      }
    }
    throw new PyRuntimeError('Đối tượng không thể gọi như hàm', line);
  }
}

function createGlobalEnv(): Env {
  const env = new Env(null);
  const reg = (name: string, call: PyBuiltin['call']) => {
    env.set(name, { __pyType: 'builtin', name, call });
  };

  reg('len', (a, _kw, rt, line) => {
    rt.tick(1);
    const v = a[0];
    if (Array.isArray(v) || typeof v === 'string') return v.length;
    if (isPyObj(v, 'tuple')) return (v as PyTuple).items.length;
    if (isPyObj(v, 'set')) return (v as PySet).map.size;
    if (isPyObj(v, 'dict')) return (v as PyDict).map.size;
    throw new PyRuntimeError('len() không hỗ trợ kiểu này', line);
  });

  reg('range', (a, _kw, rt, line) => {
    let start = 0, stop = 0, step = 1;
    if (a.length === 1) stop = Math.trunc(Number(a[0]));
    else if (a.length === 2) { start = Math.trunc(Number(a[0])); stop = Math.trunc(Number(a[1])); }
    else if (a.length >= 3) { start = Math.trunc(Number(a[0])); stop = Math.trunc(Number(a[1])); step = Math.trunc(Number(a[2])); }
    if (step === 0) throw new PyRuntimeError('range() step không thể bằng 0', line);
    const out: number[] = [];
    if (step > 0) {
      for (let i = start; i < stop; i += step) {
        out.push(i);
        if (out.length > MAX_OPERATION_STEPS) throw new StepLimitError();
      }
    } else {
      for (let i = start; i > stop; i += step) {
        out.push(i);
        if (out.length > MAX_OPERATION_STEPS) throw new StepLimitError();
      }
    }
    rt.tick(1);
    return out;
  });

  reg('enumerate', (a, _kw, rt, line) => {
    const seq = rt.toIterable(a[0], line);
    const start = a.length > 1 ? Math.trunc(Number(a[1])) : 0;
    rt.tick(1);
    return seq.map((v, idx): PyTuple => ({ __pyType: 'tuple', items: [start + idx, v] }));
  });

  reg('zip', (a, _kw, rt, line) => {
    const seqs = a.map((x) => rt.toIterable(x, line));
    const minLen = seqs.length ? Math.min(...seqs.map((s) => s.length)) : 0;
    const out: PyTuple[] = [];
    for (let i = 0; i < minLen; i++) {
      out.push({ __pyType: 'tuple', items: seqs.map((s) => s[i]) });
    }
    rt.tick(1);
    return out;
  });

  reg('reversed', (a, _kw, rt, line) => {
    const seq = [...rt.toIterable(a[0], line)].reverse();
    rt.tick(Math.max(1, seq.length));
    return seq;
  });

  reg('sorted', (a, kw, rt, line) => {
    const seq = [...rt.toIterable(a[0], line)];
    const n = seq.length;
    rt.tick(Math.max(1, Math.ceil(n * Math.log2(Math.max(2, n)))));
    const rev = Boolean(kw.reverse && pyTruthy(kw.reverse));
    seq.sort((x, y) => (rev ? -pyCompare(x, y, line) : pyCompare(x, y, line)));
    return seq;
  });

  reg('min', (a, _kw, rt, line) => {
    const seq = a.length === 1 ? rt.toIterable(a[0], line) : a;
    if (seq.length === 0) throw new PyRuntimeError('min() trên chuỗi rỗng', line);
    let best = seq[0];
    rt.tick(seq.length);
    for (let i = 1; i < seq.length; i++) {
      if (pyCompare(seq[i], best, line) < 0) best = seq[i];
    }
    return best;
  });

  reg('max', (a, _kw, rt, line) => {
    const seq = a.length === 1 ? rt.toIterable(a[0], line) : a;
    if (seq.length === 0) throw new PyRuntimeError('max() trên chuỗi rỗng', line);
    let best = seq[0];
    rt.tick(seq.length);
    for (let i = 1; i < seq.length; i++) {
      if (pyCompare(seq[i], best, line) > 0) best = seq[i];
    }
    return best;
  });

  reg('sum', (a, _kw, rt, line) => {
    const seq = rt.toIterable(a[0], line);
    let total = a.length > 1 ? Number(a[1]) : 0;
    rt.tick(Math.max(1, seq.length));
    for (const v of seq) total += Number(v);
    return total;
  });

  reg('print', (a, kw, rt) => {
    rt.tick(1);
    const sep = kw.sep !== undefined && kw.sep !== null ? String(kw.sep) : ' ';
    const end = kw.end !== undefined && kw.end !== null ? String(kw.end) : '\n';
    const floats = rt.lastCallArgFloats;
    const text = a.map((v, idx) => pyFormatValue(v, Boolean(floats[idx]), false)).join(sep) + end;
    rt.stdoutChunks.push(text);
    return null;
  });

  reg('input', (_a, _kw, rt, line) => {
    rt.tick(1);
    if (rt.stdinCursor >= rt.stdinLines.length) {
      throw new PyRuntimeError('EOFError: Hết dữ liệu đầu vào cho input()', line);
    }
    return rt.stdinLines[rt.stdinCursor++];
  });

  reg('type', (a, _kw, rt, line) => {
    rt.tick(1);
    if (a.length < 1) throw new PyRuntimeError('TypeError: type() cần 1 đối số', line);
    const v = a[0];
    const isFloatHint = Boolean(rt.lastCallArgFloats[0]);
    if (v === null) return "<class 'NoneType'>";
    if (typeof v === 'boolean') return "<class 'bool'>";
    if (typeof v === 'number') {
      return !Number.isInteger(v) || isFloatHint ? "<class 'float'>" : "<class 'int'>";
    }
    if (typeof v === 'string') return "<class 'str'>";
    if (Array.isArray(v)) return "<class 'list'>";
    if (isPyObj(v, 'tuple')) return "<class 'tuple'>";
    if (isPyObj(v, 'set')) return "<class 'set'>";
    if (isPyObj(v, 'dict')) return "<class 'dict'>";
    if (isPyObj(v, 'fn') || isPyObj(v, 'builtin')) return "<class 'function'>";
    return "<class 'object'>";
  });

  reg('divmod', (a, _kw, rt, line) => {
    rt.tick(1);
    if (a.length < 2 || typeof a[0] !== 'number' || typeof a[1] !== 'number') {
      throw new PyRuntimeError('TypeError: divmod() cần 2 số', line);
    }
    if (a[1] === 0) throw new PyRuntimeError('ZeroDivisionError: divmod() chia cho 0', line);
    const q = Math.floor(a[0] / a[1]);
    const r = ((a[0] % a[1]) + a[1]) % a[1];
    return { __pyType: 'tuple', items: [q, r] };
  });

  reg('abs', (a, _kw, rt, line) => {
    rt.tick(1);
    if (typeof a[0] !== 'number') throw new PyRuntimeError('TypeError: abs() cần đối số kiểu số', line);
    rt.lastWasFloat = Boolean(rt.lastCallArgFloats[0]) || !Number.isInteger(a[0]);
    return Math.abs(a[0]);
  });

  reg('int', (a, _kw, rt, line) => {
    rt.tick(1);
    rt.lastWasFloat = false;
    if (a.length === 0) return 0;
    const v = a[0];
    if (typeof v === 'boolean') return v ? 1 : 0;
    if (typeof v === 'number') return Math.trunc(v);
    if (typeof v === 'string') {
      const s = v.trim();
      if (!/^[+-]?\d+$/.test(s)) {
        throw new PyRuntimeError(`ValueError: không thể ép '${v}' sang số nguyên int()`, line);
      }
      return parseInt(s, 10);
    }
    throw new PyRuntimeError('TypeError: int() không hỗ trợ kiểu dữ liệu này', line);
  });

  reg('float', (a, _kw, rt, line) => {
    rt.tick(1);
    rt.lastWasFloat = true;
    if (a.length === 0) return 0.0;
    const v = a[0];
    if (typeof v === 'boolean') return v ? 1.0 : 0.0;
    if (typeof v === 'number') return v;
    if (typeof v === 'string') {
      const s = v.trim();
      if (s === 'inf' || s === '+inf') return Infinity;
      if (s === '-inf') return -Infinity;
      if (!/^[+-]?(\d+(\.\d*)?|\.\d+)([eE][+-]?\d+)?$/.test(s)) {
        throw new PyRuntimeError(`ValueError: không thể ép '${v}' sang số thực float()`, line);
      }
      return Number(s);
    }
    throw new PyRuntimeError('TypeError: float() không hỗ trợ kiểu dữ liệu này', line);
  });

  reg('str', (a, _kw, rt) => {
    rt.tick(1);
    if (a.length === 0) return '';
    return pyFormatValue(a[0], Boolean(rt.lastCallArgFloats[0]), false);
  });
  reg('bool', (a) => pyTruthy(a[0]));
  reg('list', (a, _kw, rt, line) => (a.length ? [...rt.toIterable(a[0], line)] : []));
  reg('tuple', (a, _kw, rt, line) => ({ __pyType: 'tuple', items: a.length ? [...rt.toIterable(a[0], line)] : [] }));
  reg('set', (a, _kw, rt, line) => {
    const map = new Map<string, PyValue>();
    if (a.length) {
      const seq = rt.toIterable(a[0], line);
      rt.tick(Math.max(1, seq.length));
      for (const it of seq) map.set(pyHashKey(it, line), it);
    }
    return { __pyType: 'set', map };
  });
  reg('dict', () => ({ __pyType: 'dict', map: new Map() }));
  reg('any', (a, _kw, rt, line) => {
    const seq = rt.toIterable(a[0], line);
    for (const x of seq) { rt.tick(1); if (pyTruthy(x)) return true; }
    return false;
  });
  reg('all', (a, _kw, rt, line) => {
    const seq = rt.toIterable(a[0], line);
    for (const x of seq) { rt.tick(1); if (!pyTruthy(x)) return false; }
    return true;
  });
  reg('round', (a, _kw, rt, line) => {
    rt.tick(1);
    if (a.length < 1 || typeof a[0] !== 'number') {
      throw new PyRuntimeError('TypeError: round() cần đối số kiểu số', line);
    }
    if (a.length >= 2 && a[1] !== null) {
      const digits = Math.trunc(Number(a[1]));
      const factor = Math.pow(10, digits);
      rt.lastWasFloat = digits > 0;
      return Math.round((a[0] + Number.EPSILON) * factor) / factor;
    }
    rt.lastWasFloat = false;
    return Math.round(a[0]);
  });
  reg('ord', (a, _kw, rt, line) => {
    rt.tick(1);
    if (typeof a[0] !== 'string' || a[0].length !== 1) {
      throw new PyRuntimeError('TypeError: ord() cần đúng 1 kí tự', line);
    }
    return a[0].charCodeAt(0);
  });
  reg('chr', (a, _kw, rt, line) => {
    rt.tick(1);
    if (typeof a[0] !== 'number') throw new PyRuntimeError('TypeError: chr() cần số nguyên', line);
    return String.fromCharCode(Math.trunc(a[0]));
  });

  return env;
}

export function executePythonScript(code: string, options: PyScriptOptions = {}): PyScriptExecResult {
  const rt = new Runtime();
  rt.maxSteps = options.maxSteps ?? MAX_OPERATION_STEPS;
  rt.stdinLines = options.stdinLines ? [...options.stdinLines] : [];
  rt.stdinCursor = 0;

  try {
    const tokens = tokenize(code);
    const parser = new Parser(tokens);
    const program = parser.parseProgram();
    const astSummary = collectAstSummary(program);
    const env = createGlobalEnv();

    // Pre-bind context variables (e.g. Floor 2 before input() is introduced)
    if (options.preboundVars) {
      for (const [k, rawVal] of Object.entries(options.preboundVars)) {
        const pyVal = jsToPy(structuredClone(rawVal));
        const isF = typeof rawVal === 'number' && !Number.isInteger(rawVal);
        env.set(k, pyVal, isF);
      }
    }
    registerHostFunctions(env, options.hostFunctions);

    rt.execStmts(program, env);
    const stdout = rt.stdoutChunks.join('');
    const stdoutLines = stdout.replace(/\r\n/g, '\n').split('\n');
    if (stdoutLines.length > 0 && stdoutLines[stdoutLines.length - 1] === '') {
      stdoutLines.pop();
    }
    return {
      status: 'OK',
      stdout,
      stdoutLines,
      steps: Math.max(1, rt.steps),
      tracePoints: rt.tracePoints,
      astSummary,
    };
  } catch (err) {
    const stdout = rt.stdoutChunks.join('');
    const stdoutLines = stdout ? stdout.replace(/\r\n/g, '\n').split('\n') : [];
    if (err instanceof StepLimitError) {
      return {
        status: 'STEP_LIMIT',
        stdout,
        stdoutLines,
        steps: rt.maxSteps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
      };
    }
    if (err instanceof PySyntaxError) {
      return {
        status: 'SYNTAX_ERROR',
        stdout,
        stdoutLines,
        steps: rt.steps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
        errorLine: err.line,
      };
    }
    if (err instanceof PyRuntimeError) {
      return {
        status: 'RUNTIME_ERROR',
        stdout,
        stdoutLines,
        steps: rt.steps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
        errorLine: err.line,
      };
    }
    return {
      status: 'RUNTIME_ERROR',
      stdout,
      stdoutLines,
      steps: rt.steps,
      tracePoints: rt.tracePoints,
      errorMessage: err instanceof Error ? err.message : 'Lỗi thực thi không xác định',
      errorLine: 1,
    };
  }
}

export interface PyFunctionOptions {
  /** Step budget for the call (default MAX_OPERATION_STEPS). Arena v8 scales it with N. */
  maxSteps?: number;
}

export function executePythonFunction(
  code: string,
  fnName: string,
  rawArgs: unknown[],
  options: PyFunctionOptions = {}
): PyExecResult {
  const rt = new Runtime();
  rt.maxSteps = options.maxSteps ?? MAX_OPERATION_STEPS;
  try {
    const tokens = tokenize(code);
    const parser = new Parser(tokens);
    const program = parser.parseProgram();
    const astSummary = collectAstSummary(program);
    const env = createGlobalEnv();
    rt.execStmts(program, env);

    const fn = env.get(fnName);
    if (!fn || !isPyObj(fn, 'fn')) {
      return {
        status: 'SYNTAX_ERROR',
        steps: rt.steps,
        tracePoints: rt.tracePoints,
        errorMessage: `Thiếu định nghĩa hàm '${fnName}(...)'`,
        errorLine: 1,
        astSummary,
      };
    }

    // Reset setup steps so only actual algorithmic execution on test case is counted!
    rt.steps = 0;
    rt.tracePoints = [0];

    const pyArgs = rawArgs.map((arg) => jsToPy(structuredClone(arg)));
    rt.lastCallArgFloats = rawArgs.map((arg) => typeof arg === 'number' && !Number.isInteger(arg));
    const result = rt.callFunction(fn, pyArgs, {}, 1);
    return {
      status: 'OK',
      output: pyToJs(result),
      stdout: rt.stdoutChunks.join(''),
      steps: Math.max(1, rt.steps),
      tracePoints: rt.tracePoints,
      astSummary,
    };
  } catch (err) {
    if (err instanceof StepLimitError) {
      return {
        status: 'STEP_LIMIT',
        steps: rt.maxSteps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
      };
    }
    if (err instanceof PySyntaxError) {
      return {
        status: 'SYNTAX_ERROR',
        steps: rt.steps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
        errorLine: err.line,
      };
    }
    if (err instanceof PyRuntimeError) {
      return {
        status: 'RUNTIME_ERROR',
        steps: rt.steps,
        tracePoints: rt.tracePoints,
        errorMessage: err.message,
        errorLine: err.line,
      };
    }
    return {
      status: 'RUNTIME_ERROR',
      steps: rt.steps,
      tracePoints: rt.tracePoints,
      errorMessage: err instanceof Error ? err.message : 'Lỗi thực thi không xác định',
      errorLine: 1,
    };
  }
}

export interface ClosedLoopResult {
  status: RunStatus;
  ticks: number;
  errorMessage?: string;
  errorLine?: number;
  stdout: string;
}

/**
 * Parse & run a module once, then call `fnName` repeatedly in a closed loop.
 * `nextArgs(prevOutput, tick)` returns the next argument list, or null to stop.
 * Used by the PID lab: Python controller <-> JS physics simulation.
 */
export function executePythonClosedLoop(
  code: string,
  fnName: string,
  nextArgs: (prevOutput: unknown, tick: number) => unknown[] | null,
  options: { maxTicks?: number; maxStepsPerCall?: number } = {}
): ClosedLoopResult {
  const rt = new Runtime();
  const maxTicks = options.maxTicks ?? 2000;
  const perCall = options.maxStepsPerCall ?? 400;
  rt.maxSteps = MAX_OPERATION_STEPS;
  let tick = 0;
  try {
    const program = new Parser(tokenize(code)).parseProgram();
    const env = createGlobalEnv();
    rt.execStmts(program, env);
    const fn = env.get(fnName);
    if (!fn || !isPyObj(fn, 'fn')) {
      return { status: 'SYNTAX_ERROR', ticks: 0, errorMessage: `Thiếu định nghĩa hàm '${fnName}(...)'`, errorLine: 1, stdout: '' };
    }
    let out: unknown = null;
    for (tick = 0; tick < maxTicks; tick++) {
      const args = nextArgs(out, tick);
      if (args === null) break;
      rt.steps = 0;
      rt.maxSteps = perCall;
      rt.tracePoints = [0];
      rt.lastCallArgFloats = args.map((a) => typeof a === 'number');
      out = pyToJs(rt.callFunction(fn, args.map((a) => jsToPy(a)), {}, 1));
    }
    return { status: 'OK', ticks: tick, stdout: rt.stdoutChunks.join('') };
  } catch (err) {
    const stdout = rt.stdoutChunks.join('');
    if (err instanceof StepLimitError) {
      return { status: 'STEP_LIMIT', ticks: tick, errorMessage: 'Hàm điều khiển chạy quá lâu (có vòng lặp vô hạn?)', stdout };
    }
    if (err instanceof PySyntaxError) {
      return { status: 'SYNTAX_ERROR', ticks: tick, errorMessage: err.message, errorLine: err.line, stdout };
    }
    if (err instanceof PyRuntimeError) {
      return { status: 'RUNTIME_ERROR', ticks: tick, errorMessage: err.message, errorLine: err.line, stdout };
    }
    return { status: 'RUNTIME_ERROR', ticks: tick, errorMessage: err instanceof Error ? err.message : 'Lỗi thực thi', errorLine: 1, stdout };
  }
}
