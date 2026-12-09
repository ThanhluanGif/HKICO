import type { CourseSubject } from '../types/exam';

/* ============================================================================
   1. SCRATCH 3.0 VISUAL BLOCK RUNTIME
   ============================================================================ */

export type ScratchBlockType =
  | 'go_to'
  | 'move'
  | 'turn_right'
  | 'turn_left'
  | 'pen_down'
  | 'pen_up'
  | 'set_var'
  | 'change_var'
  | 'say'
  | 'repeat';

export interface ScratchLabBlock {
  id: string;
  type: ScratchBlockType;
  x?: number;
  y?: number;
  steps?: number;
  degrees?: number;
  varName?: string;
  value?: number;
  text?: string;
  times?: number;
  children?: ScratchLabBlock[];
}

export interface ScratchPenSegment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface ScratchRunResult {
  ok: boolean;
  errorVi?: string;
  x: number;
  y: number;
  direction: number; // Scratch heading: 90 = right, 0 = up, 180 = down, -90 = left
  penDown: boolean;
  penSegments: ScratchPenSegment[];
  sayHistory: string[];
  variables: Record<string, number>;
  executedSteps: number;
}

export function executeScratchProgram(blocks: ScratchLabBlock[]): ScratchRunResult {
  let x = 0;
  let y = 0;
  let direction = 90;
  let penDown = false;
  const penSegments: ScratchPenSegment[] = [];
  const sayHistory: string[] = [];
  const variables: Record<string, number> = {};
  let executedSteps = 0;
  const MAX_STEPS = 1200;

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const runList = (list: ScratchLabBlock[]) => {
    for (const blk of list) {
      if (executedSteps >= MAX_STEPS) {
        throw new Error('Chương trình vượt quá 1.200 bước thực thi.');
      }
      executedSteps += 1;

      switch (blk.type) {
        case 'go_to': {
          const nx = Number.isFinite(Number(blk.x)) ? Number(blk.x) : 0;
          const ny = Number.isFinite(Number(blk.y)) ? Number(blk.y) : 0;
          if (penDown) {
            penSegments.push({ x1: x, y1: y, x2: nx, y2: ny });
          }
          x = round2(nx);
          y = round2(ny);
          break;
        }
        case 'move': {
          const dist = Number.isFinite(Number(blk.steps)) ? Number(blk.steps) : 0;
          // Scratch heading: 0 = up (+y), 90 = right (+x)
          const rad = ((90 - direction) * Math.PI) / 180;
          const nx = round2(x + Math.cos(rad) * dist);
          const ny = round2(y + Math.sin(rad) * dist);
          if (penDown && dist !== 0) {
            penSegments.push({ x1: x, y1: y, x2: nx, y2: ny });
          }
          x = nx;
          y = ny;
          break;
        }
        case 'turn_right': {
          const deg = Number.isFinite(Number(blk.degrees)) ? Number(blk.degrees) : 0;
          direction = ((direction + deg + 180) % 360 + 360) % 360 - 180;
          if (direction === -180) direction = 180;
          break;
        }
        case 'turn_left': {
          const deg = Number.isFinite(Number(blk.degrees)) ? Number(blk.degrees) : 0;
          direction = ((direction - deg + 180) % 360 + 360) % 360 - 180;
          if (direction === -180) direction = 180;
          break;
        }
        case 'pen_down':
          penDown = true;
          break;
        case 'pen_up':
          penDown = false;
          break;
        case 'set_var': {
          const key = (blk.varName || 'x').trim() || 'x';
          variables[key] = Number.isFinite(Number(blk.value)) ? Number(blk.value) : 0;
          break;
        }
        case 'change_var': {
          const key = (blk.varName || 'x').trim() || 'x';
          const delta = Number.isFinite(Number(blk.value)) ? Number(blk.value) : 0;
          variables[key] = round2((variables[key] ?? 0) + delta);
          break;
        }
        case 'say': {
          const raw = String(blk.text ?? '').trim();
          if (raw && Object.prototype.hasOwnProperty.call(variables, raw)) {
            sayHistory.push(String(variables[raw]));
          } else {
            sayHistory.push(raw);
          }
          break;
        }
        case 'repeat': {
          const count = Math.max(0, Math.min(200, Math.floor(Number(blk.times) || 0)));
          for (let i = 0; i < count; i += 1) {
            runList(blk.children ?? []);
          }
          break;
        }
      }
    }
  };

  try {
    runList(blocks);
    return {
      ok: true,
      x,
      y,
      direction,
      penDown,
      penSegments,
      sayHistory,
      variables,
      executedSteps,
    };
  } catch (err) {
    return {
      ok: false,
      errorVi: err instanceof Error ? err.message : 'Lỗi chạy chương trình Scratch.',
      x,
      y,
      direction,
      penDown,
      penSegments,
      sayHistory,
      variables,
      executedSteps,
    };
  }
}

/* ============================================================================
   2. BLOCKLY VISUAL BLOCK RUNTIME + LIVE JS GENERATOR
   ============================================================================ */

export type BlocklyBlockType =
  | 'set_var'
  | 'change_var'
  | 'count_loop'
  | 'repeat'
  | 'if_compare'
  | 'print';

export type CompareOp = '==' | '!=' | '>' | '>=' | '<' | '<=';

export interface BlocklyLabBlock {
  id: string;
  type: BlocklyBlockType;
  varName?: string;
  expr?: string; // Number literal or variable name or simple arithmetic like "tong + i"
  loopVar?: string;
  from?: number;
  to?: number;
  by?: number;
  times?: number;
  op?: CompareOp;
  compareValue?: number;
  children?: BlocklyLabBlock[];
}

export interface BlocklyRunResult {
  ok: boolean;
  errorVi?: string;
  outputs: string[];
  variables: Record<string, number>;
  jsCode: string;
  executedSteps: number;
}

function evalSimpleNumericExpr(
  rawExpr: string,
  vars: Record<string, number>
): number {
  const expr = rawExpr.trim();
  if (!expr) return 0;
  if (/^-?\d+(\.\d+)?$/.test(expr)) return Number(expr);
  if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(expr)) {
    return vars[expr] ?? 0;
  }
  const binary = expr.match(
    /^([a-zA-Z_][a-zA-Z0-9_]*|-?\d+(?:\.\d+)?)\s*([+\-*/%])\s*([a-zA-Z_][a-zA-Z0-9_]*|-?\d+(?:\.\d+)?)$/
  );
  if (binary) {
    const left = evalSimpleNumericExpr(binary[1], vars);
    const op = binary[2];
    const right = evalSimpleNumericExpr(binary[3], vars);
    if (op === '+') return left + right;
    if (op === '-') return left - right;
    if (op === '*') return left * right;
    if (op === '/') return right === 0 ? 0 : left / right;
    if (op === '%') return right === 0 ? 0 : left % right;
  }
  return 0;
}

export function generateBlocklyJsCode(blocks: BlocklyLabBlock[], indent = ''): string {
  const lines: string[] = [];
  for (const blk of blocks) {
    switch (blk.type) {
      case 'set_var':
        lines.push(`${indent}var ${blk.varName || 'x'} = ${blk.expr || '0'};`);
        break;
      case 'change_var':
        lines.push(`${indent}${blk.varName || 'x'} = (${blk.varName || 'x'} || 0) + (${blk.expr || '1'});`);
        break;
      case 'count_loop': {
        const lv = blk.loopVar || 'i';
        const from = blk.from ?? 1;
        const to = blk.to ?? 5;
        const by = blk.by ?? 1;
        const cmp = by >= 0 ? '<=' : '>=';
        lines.push(`${indent}for (var ${lv} = ${from}; ${lv} ${cmp} ${to}; ${lv} += ${by}) {`);
        const inner = generateBlocklyJsCode(blk.children ?? [], `${indent}  `);
        if (inner) lines.push(inner);
        lines.push(`${indent}}`);
        break;
      }
      case 'repeat': {
        const times = blk.times ?? 3;
        lines.push(`${indent}for (var count = 0; count < ${times}; count++) {`);
        const inner = generateBlocklyJsCode(blk.children ?? [], `${indent}  `);
        if (inner) lines.push(inner);
        lines.push(`${indent}}`);
        break;
      }
      case 'if_compare': {
        const vn = blk.varName || 'x';
        const op = blk.op || '>';
        const val = blk.compareValue ?? 0;
        lines.push(`${indent}if (${vn} ${op} ${val}) {`);
        const inner = generateBlocklyJsCode(blk.children ?? [], `${indent}  `);
        if (inner) lines.push(inner);
        lines.push(`${indent}}`);
        break;
      }
      case 'print':
        lines.push(`${indent}window.alert(${blk.expr || '0'});`);
        break;
    }
  }
  return lines.join('\n');
}

export function executeBlocklyProgram(blocks: BlocklyLabBlock[]): BlocklyRunResult {
  const variables: Record<string, number> = {};
  const outputs: string[] = [];
  let executedSteps = 0;
  const MAX_STEPS = 1500;
  const jsCode = generateBlocklyJsCode(blocks);

  const runList = (list: BlocklyLabBlock[]) => {
    for (const blk of list) {
      if (executedSteps >= MAX_STEPS) {
        throw new Error('Chương trình vượt quá 1.500 bước thực thi.');
      }
      executedSteps += 1;

      switch (blk.type) {
        case 'set_var': {
          const name = (blk.varName || 'x').trim() || 'x';
          variables[name] = evalSimpleNumericExpr(blk.expr || '0', variables);
          break;
        }
        case 'change_var': {
          const name = (blk.varName || 'x').trim() || 'x';
          const delta = evalSimpleNumericExpr(blk.expr || '1', variables);
          variables[name] = (variables[name] ?? 0) + delta;
          break;
        }
        case 'count_loop': {
          const lv = (blk.loopVar || 'i').trim() || 'i';
          const from = Number(blk.from ?? 1);
          const to = Number(blk.to ?? 5);
          const by = Number(blk.by ?? 1) || 1;
          let guard = 0;
          if (by > 0) {
            for (let i = from; i <= to && guard < 300; i += by, guard += 1) {
              variables[lv] = i;
              runList(blk.children ?? []);
            }
          } else {
            for (let i = from; i >= to && guard < 300; i += by, guard += 1) {
              variables[lv] = i;
              runList(blk.children ?? []);
            }
          }
          break;
        }
        case 'repeat': {
          const times = Math.max(0, Math.min(200, Math.floor(Number(blk.times) || 0)));
          for (let k = 0; k < times; k += 1) {
            runList(blk.children ?? []);
          }
          break;
        }
        case 'if_compare': {
          const left = evalSimpleNumericExpr(blk.varName || 'x', variables);
          const right = Number(blk.compareValue ?? 0);
          const op = blk.op || '>';
          let cond = false;
          if (op === '==') cond = left === right;
          else if (op === '!=') cond = left !== right;
          else if (op === '>') cond = left > right;
          else if (op === '>=') cond = left >= right;
          else if (op === '<') cond = left < right;
          else if (op === '<=') cond = left <= right;
          if (cond) runList(blk.children ?? []);
          break;
        }
        case 'print': {
          const raw = (blk.expr ?? '').trim();
          if (
            (raw.startsWith('"') && raw.endsWith('"')) ||
            (raw.startsWith("'") && raw.endsWith("'"))
          ) {
            outputs.push(raw.slice(1, -1));
          } else {
            outputs.push(String(evalSimpleNumericExpr(raw, variables)));
          }
          break;
        }
      }
    }
  };

  try {
    runList(blocks);
    return { ok: true, outputs, variables, jsCode, executedSteps };
  } catch (err) {
    return {
      ok: false,
      errorVi: err instanceof Error ? err.message : 'Lỗi chạy khối Blockly.',
      outputs,
      variables,
      jsCode,
      executedSteps,
    };
  }
}

/* ============================================================================
   3. SAFE MINI PYTHON 3 INTERPRETER (Zero eval / Zero external runtime)
   ============================================================================ */

type PyVal =
  | number
  | string
  | boolean
  | null
  | PyVal[]
  | { __pyFunc: true; params: string[]; body: PyLine[] };

interface PyLine {
  indent: number;
  text: string;
  lineNo: number;
}

export interface PythonRunResult {
  ok: boolean;
  errorVi?: string;
  outputs: string[];
  variables: Record<string, string>;
  executedSteps: number;
}

class ReturnSignal {
  constructor(public value: PyVal) {}
}
class BreakSignal {}
class ContinueSignal {}

function pyToString(v: PyVal): string {
  if (v === null) return 'None';
  if (typeof v === 'boolean') return v ? 'True' : 'False';
  if (typeof v === 'number') return String(v);
  if (typeof v === 'string') return v;
  if (Array.isArray(v)) {
    return `[${v
      .map((item) => (typeof item === 'string' ? `'${item}'` : pyToString(item)))
      .join(', ')}]`;
  }
  return '<function>';
}

function pyTruthy(v: PyVal): boolean {
  if (v === null || v === false || v === 0 || v === '') return false;
  if (Array.isArray(v)) return v.length > 0;
  return true;
}

function splitTopLevel(input: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: '"' | "'" | null = null;
  let curr = '';
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (quote) {
      curr += ch;
      if (ch === '\\' && i + 1 < input.length) {
        curr += input[i + 1];
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      curr += ch;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth -= 1;

    if (depth === 0 && input.slice(i, i + sep.length) === sep) {
      parts.push(curr.trim());
      curr = '';
      i += sep.length - 1;
      continue;
    }
    curr += ch;
  }
  if (curr.trim() !== '' || parts.length > 0) {
    parts.push(curr.trim());
  }
  return parts;
}

function findTopLevelOperator(
  expr: string,
  ops: string[],
  rightToLeft = false
): { idx: number; op: string } | null {
  let depth = 0;
  let quote: '"' | "'" | null = null;
  let match: { idx: number; op: string } | null = null;

  for (let i = 0; i < expr.length; i += 1) {
    const ch = expr[i];
    if (quote) {
      if (ch === '\\' && i + 1 < expr.length) {
        i += 1;
      } else if (ch === quote) {
        quote = null;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '(' || ch === '[') {
      depth += 1;
      continue;
    }
    if (ch === ')' || ch === ']') {
      depth -= 1;
      continue;
    }
    if (depth !== 0) continue;

    for (const op of ops) {
      if (!expr.startsWith(op, i)) continue;
      // Word operators require whitespace/boundary around them
      if (/^[a-z]/.test(op)) {
        const prev = i > 0 ? expr[i - 1] : ' ';
        const next = i + op.length < expr.length ? expr[i + op.length] : ' ';
        if (/[a-zA-Z0-9_]/.test(prev) || /[a-zA-Z0-9_]/.test(next)) continue;
      }
      // Avoid matching single '/' inside '//' or '*' inside '**' or '=' inside '=='/'!='/'<='/>='
      if (op === '/' && expr[i + 1] === '/') continue;
      if (op === '*' && (expr[i + 1] === '*' || (i > 0 && expr[i - 1] === '*'))) continue;
      // Avoid matching unary +/- at start or right after another operator
      if ((op === '+' || op === '-') && i === 0) continue;
      if (op === '+' || op === '-') {
        const before = expr.slice(0, i).trimEnd();
        if (!before || /[+\-*/%(,<>=!]$/.test(before) || /\b(and|or|not|in)$/.test(before)) {
          continue;
        }
      }
      if (rightToLeft) {
        return { idx: i, op };
      }
      match = { idx: i, op };
      i += op.length - 1;
      break;
    }
  }
  return match;
}

function stripOuterParens(expr: string): string {
  let s = expr.trim();
  while (s.startsWith('(') && s.endsWith(')')) {
    let depth = 0;
    let quote: '"' | "'" | null = null;
    let wrapsAll = true;
    for (let i = 0; i < s.length; i += 1) {
      const ch = s[i];
      if (quote) {
        if (ch === '\\') i += 1;
        else if (ch === quote) quote = null;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        continue;
      }
      if (ch === '(') depth += 1;
      else if (ch === ')') depth -= 1;
      if (depth === 0 && i < s.length - 1) {
        wrapsAll = false;
        break;
      }
    }
    if (!wrapsAll) break;
    s = s.slice(1, -1).trim();
  }
  return s;
}

function stripComment(line: string): string {
  let quote: '"' | "'" | null = null;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === '#') return line.slice(0, i);
  }
  return line;
}

export function executePythonCode(source: string): PythonRunResult {
  const outputs: string[] = [];
  let executedSteps = 0;
  const MAX_STEPS = 4000;
  const MAX_DEPTH = 60;

  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const parsedLines: PyLine[] = [];
  for (let i = 0; i < rawLines.length; i += 1) {
    const cleaned = stripComment(rawLines[i]).replace(/\t/g, '    ');
    if (!cleaned.trim()) continue;
    const indent = cleaned.length - cleaned.trimStart().length;
    parsedLines.push({ indent, text: cleaned.trim(), lineNo: i + 1 });
  }

  const globalEnv = new Map<string, PyVal>();

  const lookupVar = (name: string, env: Map<string, PyVal>): PyVal => {
    if (env.has(name)) return env.get(name)!;
    if (globalEnv.has(name)) return globalEnv.get(name)!;
    throw new Error(`Biến "${name}" chưa được khai báo.`);
  };

  const callFunction = (
    fnName: string,
    args: PyVal[],
    env: Map<string, PyVal>,
    depth: number
  ): PyVal => {
    if (depth > MAX_DEPTH) throw new Error('Vượt quá giới hạn đệ quy (60 tầng).');

    switch (fnName) {
      case 'print':
        outputs.push(args.map((a) => pyToString(a)).join(' '));
        return null;
      case 'len': {
        const a = args[0];
        if (typeof a === 'string' || Array.isArray(a)) return a.length;
        throw new Error('len() chỉ dùng cho chuỗi hoặc danh sách.');
      }
      case 'sum': {
        const arr = args[0];
        if (!Array.isArray(arr)) throw new Error('sum() cần một danh sách số.');
        return arr.reduce<number>((acc, x) => acc + Number(x), 0);
      }
      case 'min': {
        const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.min(...items.map(Number));
      }
      case 'max': {
        const items = args.length === 1 && Array.isArray(args[0]) ? args[0] : args;
        return Math.max(...items.map(Number));
      }
      case 'abs':
        return Math.abs(Number(args[0] ?? 0));
      case 'int':
        return Math.trunc(Number(args[0] ?? 0));
      case 'float':
        return Number(args[0] ?? 0);
      case 'str':
        return pyToString(args[0] ?? '');
      case 'round':
        return Math.round(Number(args[0] ?? 0));
      case 'sorted': {
        const arr = args[0];
        if (!Array.isArray(arr)) throw new Error('sorted() cần một danh sách.');
        return [...arr].sort((a, b) => Number(a) - Number(b));
      }
      case 'list': {
        const a = args[0];
        if (Array.isArray(a)) return [...a];
        if (typeof a === 'string') return a.split('');
        return [];
      }
      case 'range': {
        let start = 0;
        let stop = 0;
        let step = 1;
        if (args.length === 1) stop = Number(args[0]);
        else if (args.length === 2) {
          start = Number(args[0]);
          stop = Number(args[1]);
        } else if (args.length >= 3) {
          start = Number(args[0]);
          stop = Number(args[1]);
          step = Number(args[2]);
        }
        if (step === 0) throw new Error('Bước nhảy range() không được bằng 0.');
        const res: number[] = [];
        if (step > 0) {
          for (let v = start; v < stop && res.length < 500; v += step) res.push(v);
        } else {
          for (let v = start; v > stop && res.length < 500; v += step) res.push(v);
        }
        return res;
      }
    }

    const fn = lookupVar(fnName, env);
    if (!fn || typeof fn !== 'object' || Array.isArray(fn) || !fn.__pyFunc) {
      throw new Error(`"${fnName}" không phải là hàm.`);
    }
    const localEnv = new Map<string, PyVal>();
    fn.params.forEach((p, idx) => {
      localEnv.set(p, args[idx] ?? null);
    });
    try {
      execBlock(fn.body, localEnv, depth + 1);
      return null;
    } catch (sig) {
      if (sig instanceof ReturnSignal) return sig.value;
      throw sig;
    }
  };

  const evalExpr = (raw: string, env: Map<string, PyVal>, depth: number): PyVal => {
    const expr = stripOuterParens(raw);
    if (!expr) return null;

    // 1. Boolean or / and
    const orOp = findTopLevelOperator(expr, ['or']);
    if (orOp) {
      const left = evalExpr(expr.slice(0, orOp.idx), env, depth);
      return pyTruthy(left) ? left : evalExpr(expr.slice(orOp.idx + 2), env, depth);
    }
    const andOp = findTopLevelOperator(expr, ['and']);
    if (andOp) {
      const left = evalExpr(expr.slice(0, andOp.idx), env, depth);
      return !pyTruthy(left) ? left : evalExpr(expr.slice(andOp.idx + 3), env, depth);
    }
    if (/^not\s+/.test(expr)) {
      return !pyTruthy(evalExpr(expr.slice(4), env, depth));
    }

    // 2. Comparisons
    const cmpOp = findTopLevelOperator(expr, ['==', '!=', '<=', '>=', '<', '>', 'in']);
    if (cmpOp) {
      const left = evalExpr(expr.slice(0, cmpOp.idx), env, depth);
      const right = evalExpr(expr.slice(cmpOp.idx + cmpOp.op.length), env, depth);
      switch (cmpOp.op) {
        case '==':
          return pyToString(left) === pyToString(right) && typeof left === typeof right;
        case '!=':
          return !(pyToString(left) === pyToString(right) && typeof left === typeof right);
        case '<':
          return Number(left) < Number(right);
        case '<=':
          return Number(left) <= Number(right);
        case '>':
          return Number(left) > Number(right);
        case '>=':
          return Number(left) >= Number(right);
        case 'in':
          if (typeof right === 'string') return right.includes(String(left));
          if (Array.isArray(right)) return right.some((item) => item === left);
          return false;
      }
    }

    // 3. Addition / Subtraction
    const addOp = findTopLevelOperator(expr, ['+', '-']);
    if (addOp) {
      const left = evalExpr(expr.slice(0, addOp.idx), env, depth);
      const right = evalExpr(expr.slice(addOp.idx + 1), env, depth);
      if (addOp.op === '+') {
        if (typeof left === 'string' && typeof right === 'string') return left + right;
        if (Array.isArray(left) && Array.isArray(right)) return [...left, ...right];
        return Number(left) + Number(right);
      }
      return Number(left) - Number(right);
    }

    // 4. Mul / Div / FloorDiv / Mod
    const mulOp = findTopLevelOperator(expr, ['//', '*', '/', '%']);
    if (mulOp) {
      const left = evalExpr(expr.slice(0, mulOp.idx), env, depth);
      const right = evalExpr(expr.slice(mulOp.idx + mulOp.op.length), env, depth);
      if (mulOp.op === '*') {
        if (typeof left === 'string') return left.repeat(Math.max(0, Number(right)));
        if (typeof right === 'string') return right.repeat(Math.max(0, Number(left)));
        return Number(left) * Number(right);
      }
      if (mulOp.op === '/') {
        if (Number(right) === 0) throw new Error('Lỗi chia cho 0 (ZeroDivisionError).');
        return Number(left) / Number(right);
      }
      if (mulOp.op === '//') {
        if (Number(right) === 0) throw new Error('Lỗi chia cho 0 (ZeroDivisionError).');
        return Math.floor(Number(left) / Number(right));
      }
      if (mulOp.op === '%') {
        const b = Number(right);
        if (b === 0) throw new Error('Lỗi chia lấy dư cho 0.');
        return ((Number(left) % b) + b) % b;
      }
    }

    // 5. Power (**)
    const powOp = findTopLevelOperator(expr, ['**'], true);
    if (powOp) {
      const left = Number(evalExpr(expr.slice(0, powOp.idx), env, depth));
      const right = Number(evalExpr(expr.slice(powOp.idx + 2), env, depth));
      return Math.pow(left, right);
    }

    // 6. Unary minus
    if (expr.startsWith('-')) {
      return -Number(evalExpr(expr.slice(1), env, depth));
    }

    // 7. Literals
    if (expr === 'True') return true;
    if (expr === 'False') return false;
    if (expr === 'None') return null;
    if (/^\d+(\.\d+)?$/.test(expr)) return Number(expr);
    if (
      (expr.startsWith('"') && expr.endsWith('"')) ||
      (expr.startsWith("'") && expr.endsWith("'"))
    ) {
      return expr.slice(1, -1);
    }
    if (expr.startsWith('[') && expr.endsWith(']')) {
      const inner = expr.slice(1, -1).trim();
      if (!inner) return [];
      return splitTopLevel(inner, ',').map((part) => evalExpr(part, env, depth));
    }

    // 8. Top-level function call: fname(args) where the closing ')' matches the opening '('
    const callPrefix = expr.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\(/);
    if (callPrefix && expr.endsWith(')')) {
      let depth = 0;
      let quote: '"' | "'" | null = null;
      let closesAtEnd = true;
      for (let i = callPrefix[1].length; i < expr.length; i += 1) {
        const ch = expr[i];
        if (quote) {
          if (ch === '\\') i += 1;
          else if (ch === quote) quote = null;
          continue;
        }
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === '(') depth += 1;
        else if (ch === ')') depth -= 1;
        if (depth === 0 && i < expr.length - 1) {
          closesAtEnd = false;
          break;
        }
      }
      if (closesAtEnd) {
        const fnName = callPrefix[1];
        const rawArgs = expr.slice(fnName.length + 1, -1).trim();
        const args = rawArgs
          ? splitTopLevel(rawArgs, ',').map((a) => evalExpr(a, env, depth))
          : [];
        return callFunction(fnName, args, env, depth);
      }
    }

    // 9. Method calls at top-level: obj.method(args)
    if (expr.endsWith(')')) {
      let depth = 0;
      let quote: '"' | "'" | null = null;
      let openParenIdx = -1;
      for (let i = expr.length - 1; i >= 0; i -= 1) {
        const ch = expr[i];
        if (quote) {
          if (ch === quote && expr[i - 1] !== '\\') quote = null;
          continue;
        }
        if (ch === '"' || ch === "'") quote = ch;
        else if (ch === ')') depth += 1;
        else if (ch === '(') {
          depth -= 1;
          if (depth === 0) {
            openParenIdx = i;
            break;
          }
        }
      }
      if (openParenIdx > 0) {
        const head = expr.slice(0, openParenIdx);
        const dotIdx = head.lastIndexOf('.');
        if (dotIdx > 0) {
          const mName = head.slice(dotIdx + 1).trim();
          if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(mName)) {
            const target = evalExpr(head.slice(0, dotIdx), env, depth);
            const rawArgs = expr.slice(openParenIdx + 1, -1).trim();
            const args = rawArgs
              ? splitTopLevel(rawArgs, ',').map((a) => evalExpr(a, env, depth))
              : [];
            if (typeof target === 'string') {
              if (mName === 'upper') return target.toUpperCase();
              if (mName === 'lower') return target.toLowerCase();
              if (mName === 'capitalize') {
                return target.length
                  ? target[0].toUpperCase() + target.slice(1).toLowerCase()
                  : '';
              }
              if (mName === 'strip') return target.trim();
              if (mName === 'replace') {
                return target.split(String(args[0] ?? '')).join(String(args[1] ?? ''));
              }
              if (mName === 'split') {
                return args.length ? target.split(String(args[0])) : target.trim().split(/\s+/);
              }
              if (mName === 'join' && Array.isArray(args[0])) {
                return args[0].map((item) => pyToString(item)).join(target);
              }
            }
            if (Array.isArray(target)) {
              if (mName === 'append') {
                target.push(args[0] ?? null);
                return null;
              }
              if (mName === 'pop') {
                return target.pop() ?? null;
              }
              if (mName === 'reverse') {
                target.reverse();
                return null;
              }
            }
            throw new Error(`Không hỗ trợ phương thức ".${mName}()".`);
          }
        }
      }
    }

    // 10. Indexing / Slicing: obj[idx] or obj[a:b:c]
    const idxMatch = expr.match(/^(.+)\[([^\]]+)\]$/);
    if (idxMatch) {
      const target = evalExpr(idxMatch[1], env, depth);
      const spec = idxMatch[2].trim();
      if (spec.includes(':')) {
        const parts = spec.split(':');
        const len = typeof target === 'string' || Array.isArray(target) ? target.length : 0;
        const step = parts[2] && parts[2].trim() ? Number(evalExpr(parts[2], env, depth)) : 1;
        if (step === 0) throw new Error('Bước slice không được bằng 0.');
        const norm = (val: number) => (val < 0 ? Math.max(0, len + val) : Math.min(len, val));
        const start =
          parts[0] && parts[0].trim()
            ? norm(Number(evalExpr(parts[0], env, depth)))
            : step > 0
            ? 0
            : len - 1;
        const end =
          parts[1] && parts[1].trim()
            ? norm(Number(evalExpr(parts[1], env, depth)))
            : step > 0
            ? len
            : -1;
        if (typeof target === 'string') {
          let out = '';
          if (step > 0) for (let i = start; i < end; i += step) out += target[i];
          else for (let i = start; i > end; i += step) out += target[i];
          return out;
        }
        if (Array.isArray(target)) {
          const out: PyVal[] = [];
          if (step > 0) for (let i = start; i < end; i += step) out.push(target[i]);
          else for (let i = start; i > end; i += step) out.push(target[i]);
          return out;
        }
      } else {
        const rawIdx = Number(evalExpr(spec, env, depth));
        if (typeof target === 'string') {
          const i = rawIdx < 0 ? target.length + rawIdx : rawIdx;
          if (i < 0 || i >= target.length) throw new Error('Chỉ số chuỗi vượt ngoài giới hạn.');
          return target[i];
        }
        if (Array.isArray(target)) {
          const i = rawIdx < 0 ? target.length + rawIdx : rawIdx;
          if (i < 0 || i >= target.length) throw new Error('Chỉ số danh sách vượt ngoài giới hạn.');
          return target[i];
        }
      }
    }

    // 11. Variable identifier
    if (/^[a-zA-Z_][a-zA-Z0-9_]*$/.test(expr)) {
      return lookupVar(expr, env);
    }

    throw new Error(`Không hiểu biểu thức "${expr}".`);
  };

  const collectIndentedBody = (
    lines: PyLine[],
    startIdx: number,
    parentIndent: number
  ): { body: PyLine[]; nextIdx: number } => {
    const body: PyLine[] = [];
    let i = startIdx;
    while (i < lines.length && lines[i].indent > parentIndent) {
      body.push(lines[i]);
      i += 1;
    }
    return { body, nextIdx: i };
  };

  const execBlock = (lines: PyLine[], env: Map<string, PyVal>, depth: number) => {
    let i = 0;
    while (i < lines.length) {
      if (executedSteps >= MAX_STEPS) {
        throw new Error('Chương trình chạy quá 4.000 bước (có thể bị vòng lặp vô hạn).');
      }
      executedSteps += 1;
      const line = lines[i];
      const text = line.text;

      if (text === 'pass') {
        i += 1;
        continue;
      }
      if (text === 'break') throw new BreakSignal();
      if (text === 'continue') throw new ContinueSignal();
      if (text === 'return' || text.startsWith('return ')) {
        const val = text === 'return' ? null : evalExpr(text.slice(7), env, depth);
        throw new ReturnSignal(val);
      }

      // Function definition
      const defMatch = text.match(/^def\s+([a-zA-Z_][a-zA-Z0-9_]*)\(([^)]*)\)\s*:$/);
      if (defMatch) {
        const fnName = defMatch[1];
        const params = defMatch[2]
          .split(',')
          .map((p) => p.trim())
          .filter(Boolean);
        const { body, nextIdx } = collectIndentedBody(lines, i + 1, line.indent);
        env.set(fnName, { __pyFunc: true, params, body });
        i = nextIdx;
        continue;
      }

      // if / elif / else chain
      if (text.startsWith('if ') && text.endsWith(':')) {
        const branches: Array<{ cond: string | null; body: PyLine[] }> = [];
        const first = collectIndentedBody(lines, i + 1, line.indent);
        branches.push({ cond: text.slice(3, -1).trim(), body: first.body });
        let cursor = first.nextIdx;

        while (cursor < lines.length && lines[cursor].indent === line.indent) {
          const t = lines[cursor].text;
          if (t.startsWith('elif ') && t.endsWith(':')) {
            const b = collectIndentedBody(lines, cursor + 1, line.indent);
            branches.push({ cond: t.slice(5, -1).trim(), body: b.body });
            cursor = b.nextIdx;
          } else if (t === 'else:') {
            const b = collectIndentedBody(lines, cursor + 1, line.indent);
            branches.push({ cond: null, body: b.body });
            cursor = b.nextIdx;
            break;
          } else {
            break;
          }
        }

        for (const br of branches) {
          if (br.cond === null || pyTruthy(evalExpr(br.cond, env, depth))) {
            execBlock(br.body, env, depth);
            break;
          }
        }
        i = cursor;
        continue;
      }

      // for loop
      const forMatch = text.match(/^for\s+([a-zA-Z_][a-zA-Z0-9_]*)\s+in\s+(.+):$/);
      if (forMatch) {
        const loopVar = forMatch[1];
        const iterable = evalExpr(forMatch[2], env, depth);
        const { body, nextIdx } = collectIndentedBody(lines, i + 1, line.indent);
        const items: PyVal[] = Array.isArray(iterable)
          ? iterable
          : typeof iterable === 'string'
          ? iterable.split('')
          : [];
        for (const item of items) {
          env.set(loopVar, item);
          try {
            execBlock(body, env, depth);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        i = nextIdx;
        continue;
      }

      // while loop
      if (text.startsWith('while ') && text.endsWith(':')) {
        const condExpr = text.slice(6, -1).trim();
        const { body, nextIdx } = collectIndentedBody(lines, i + 1, line.indent);
        while (pyTruthy(evalExpr(condExpr, env, depth))) {
          if (executedSteps >= MAX_STEPS) {
            throw new Error('Vòng lặp while vượt giới hạn 4.000 bước.');
          }
          executedSteps += 1;
          try {
            execBlock(body, env, depth);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
        }
        i = nextIdx;
        continue;
      }

      // Compound assignment: x += expr
      const augMatch = text.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*(\+=|-=|\*=|\/\/=|%=)\s*(.+)$/);
      if (augMatch) {
        const name = augMatch[1];
        const op = augMatch[2];
        const curr = lookupVar(name, env);
        const rhs = evalExpr(augMatch[3], env, depth);
        if (op === '+=') {
          if (typeof curr === 'string' && typeof rhs === 'string') env.set(name, curr + rhs);
          else if (Array.isArray(curr) && Array.isArray(rhs)) env.set(name, [...curr, ...rhs]);
          else env.set(name, Number(curr) + Number(rhs));
        } else if (op === '-=') env.set(name, Number(curr) - Number(rhs));
        else if (op === '*=') env.set(name, Number(curr) * Number(rhs));
        else if (op === '//=') env.set(name, Math.floor(Number(curr) / Number(rhs)));
        else if (op === '%=') env.set(name, Number(curr) % Number(rhs));
        i += 1;
        continue;
      }

      // Simple assignment: x = expr (not ==)
      const assignMatch = text.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s*=(?!=)\s*(.+)$/);
      if (assignMatch) {
        const name = assignMatch[1];
        const val = evalExpr(assignMatch[2], env, depth);
        env.set(name, val);
        i += 1;
        continue;
      }

      // Expression statement (e.g. print(...), arr.append(...))
      evalExpr(text, env, depth);
      i += 1;
    }
  };

  try {
    execBlock(parsedLines, globalEnv, 0);
    const vars: Record<string, string> = {};
    for (const [k, v] of globalEnv.entries()) {
      if (v && typeof v === 'object' && !Array.isArray(v) && v.__pyFunc) continue;
      vars[k] = pyToString(v);
    }
    return { ok: true, outputs, variables: vars, executedSteps };
  } catch (err) {
    return {
      ok: false,
      errorVi: err instanceof Error ? err.message : 'Lỗi cú pháp hoặc thực thi Python.',
      outputs,
      variables: {},
      executedSteps,
    };
  }
}

/* ============================================================================
   4. 15 STEP-BY-STEP PRACTICAL EXERCISES (5 Scratch + 5 Blockly + 5 Python)
   ============================================================================ */

export interface LabCheckResult {
  label: string;
  passed: boolean;
  detail: string;
}

export interface CodingLabExercise {
  id: string;
  subject: CourseSubject;
  chapterId: string;
  number: number;
  title: string;
  difficulty: 'Cơ bản' | 'Trung bình' | 'Nâng cao';
  goal: string;
  steps: string[];
  hints: string[];
  starterScratch?: ScratchLabBlock[];
  solutionScratch?: ScratchLabBlock[];
  starterBlockly?: BlocklyLabBlock[];
  solutionBlockly?: BlocklyLabBlock[];
  starterPython?: string;
  solutionPython?: string;
  evaluateScratch?: (res: ScratchRunResult) => LabCheckResult[];
  evaluateBlockly?: (res: BlocklyRunResult) => LabCheckResult[];
  evaluatePython?: (res: PythonRunResult) => LabCheckResult[];
}

export const CODING_LAB_EXERCISES: CodingLabExercise[] = [
  // ===================== SCRATCH 3.0 (5 BÀI) =====================
  {
    id: 'lab-sc-1',
    subject: 'scratch',
    chapterId: 'sc_ch1',
    number: 1,
    title: 'Đưa Mèo tới đích tọa độ (60, 40)',
    difficulty: 'Cơ bản',
    goal: 'Lập trình cho nhân vật đi từ gốc tọa độ (0, 0) đến đúng vị trí x = 60, y = 40.',
    steps: [
      'Thêm khối "go to x: 0 y: 40" để đặt nhân vật ở độ cao y = 40.',
      'Thêm khối "move 60 steps" (mặc định hướng sang phải 90°) để đi tới x = 60.',
      'Bấm "Chạy Cờ Xanh" và kiểm tra tọa độ cuối trên sân khấu.',
    ],
    hints: [
      'Hướng mặc định 90° là đi sang phải (+x).',
      'Bạn có thể đặt go to x: 0 y: 40 rồi move 60 steps (hoặc dùng thẳng go to x: 60 y: 40).',
    ],
    starterScratch: [
      { id: 's1-1', type: 'go_to', x: 0, y: 0 },
      { id: 's1-2', type: 'move', steps: 20 },
    ],
    solutionScratch: [
      { id: 'sol-s1-1', type: 'go_to', x: 0, y: 40 },
      { id: 'sol-s1-2', type: 'move', steps: 60 },
    ],
    evaluateScratch: (res) => [
      {
        label: 'Tọa độ ngang x = 60',
        passed: Math.abs(res.x - 60) < 0.5,
        detail: `Hiện tại x = ${res.x}`,
      },
      {
        label: 'Tọa độ dọc y = 40',
        passed: Math.abs(res.y - 40) < 0.5,
        detail: `Hiện tại y = ${res.y}`,
      },
    ],
  },
  {
    id: 'lab-sc-2',
    subject: 'scratch',
    chapterId: 'sc_ch2',
    number: 2,
    title: 'Cộng điểm bằng biến score & nói kết quả',
    difficulty: 'Cơ bản',
    goal: 'Khởi tạo biến score = 10, cộng thêm 15 điểm rồi cho nhân vật nói giá trị của score (25).',
    steps: [
      'Thêm khối "set score to 10".',
      'Thêm khối "change score by 15".',
      'Thêm khối "say score" để nhân vật đọc ra 25.',
    ],
    hints: [
      'Nhớ dùng change (cộng thêm) chứ không dùng set lần 2.',
      'Trong khối say, nhập tên biến "score" để hiển thị giá trị của biến.',
    ],
    starterScratch: [
      { id: 's2-1', type: 'set_var', varName: 'score', value: 10 },
      { id: 's2-2', type: 'say', text: 'score' },
    ],
    solutionScratch: [
      { id: 'sol-s2-1', type: 'set_var', varName: 'score', value: 10 },
      { id: 'sol-s2-2', type: 'change_var', varName: 'score', value: 15 },
      { id: 'sol-s2-3', type: 'say', text: 'score' },
    ],
    evaluateScratch: (res) => [
      {
        label: 'Giá trị biến score = 25',
        passed: res.variables.score === 25,
        detail: `Hiện tại score = ${res.variables.score ?? 'chưa có'}`,
      },
      {
        label: 'Nhân vật nói ra "25"',
        passed: res.sayHistory[res.sayHistory.length - 1] === '25',
        detail: `Nhân vật nói: "${res.sayHistory[res.sayHistory.length - 1] ?? 'chưa nói'}"`,
      },
    ],
  },
  {
    id: 'lab-sc-3',
    subject: 'scratch',
    chapterId: 'sc_ch3',
    number: 3,
    title: 'Vòng lặp Repeat: Tích lũy 4 lần',
    difficulty: 'Cơ bản',
    goal: 'Đặt biến tong = 5, dùng vòng lặp repeat 4 lần mỗi lần tăng tong thêm 3 để đạt 17 và nói ra.',
    steps: [
      'Đặt biến tong = 5.',
      'Thêm khối "repeat 4" với khối con "change tong by 3".',
      'Thêm khối "say tong" bên dưới vòng lặp.',
    ],
    hints: ['5 + 4 × 3 = 17. Kiểm tra số lần lặp là 4 và bước cộng là 3.'],
    starterScratch: [
      { id: 's3-1', type: 'set_var', varName: 'tong', value: 5 },
      {
        id: 's3-2',
        type: 'repeat',
        times: 2,
        children: [{ id: 's3-3', type: 'change_var', varName: 'tong', value: 3 }],
      },
      { id: 's3-4', type: 'say', text: 'tong' },
    ],
    solutionScratch: [
      { id: 'sol-s3-1', type: 'set_var', varName: 'tong', value: 5 },
      {
        id: 'sol-s3-2',
        type: 'repeat',
        times: 4,
        children: [{ id: 'sol-s3-3', type: 'change_var', varName: 'tong', value: 3 }],
      },
      { id: 'sol-s3-4', type: 'say', text: 'tong' },
    ],
    evaluateScratch: (res) => [
      {
        label: 'Biến tong = 17',
        passed: res.variables.tong === 17,
        detail: `Hiện tại tong = ${res.variables.tong ?? 'chưa có'}`,
      },
      {
        label: 'Nhân vật nói "17"',
        passed: res.sayHistory[res.sayHistory.length - 1] === '17',
        detail: `Nhân vật nói: "${res.sayHistory[res.sayHistory.length - 1] ?? 'chưa nói'}"`,
      },
    ],
  },
  {
    id: 'lab-sc-4',
    subject: 'scratch',
    chapterId: 'sc_ch5',
    number: 4,
    title: 'Bút vẽ Pen: Vẽ hình vuông cạnh 80',
    difficulty: 'Trung bình',
    goal: 'Hạ bút vẽ (pen down) và dùng vòng lặp repeat 4 lần để vẽ hình vuông cạnh 80 bước.',
    steps: [
      'Thêm khối "pen down" để bắt đầu vẽ nét.',
      'Thêm vòng lặp "repeat 4" chứa 2 khối: "move 80 steps" và "turn ↻ 90 degrees".',
      'Chạy thử và quan sát hình vuông sắc nét xuất hiện trên sân khấu!',
    ],
    hints: ['Hình vuông có 4 cạnh bằng nhau và góc xoay ngoài 360° ÷ 4 = 90°.'],
    starterScratch: [
      { id: 's4-1', type: 'pen_down' },
      {
        id: 's4-2',
        type: 'repeat',
        times: 2,
        children: [
          { id: 's4-3', type: 'move', steps: 80 },
          { id: 's4-4', type: 'turn_right', degrees: 90 },
        ],
      },
    ],
    solutionScratch: [
      { id: 'sol-s4-1', type: 'pen_down' },
      {
        id: 'sol-s4-2',
        type: 'repeat',
        times: 4,
        children: [
          { id: 'sol-s4-3', type: 'move', steps: 80 },
          { id: 'sol-s4-4', type: 'turn_right', degrees: 90 },
        ],
      },
    ],
    evaluateScratch: (res) => [
      {
        label: 'Đã vẽ đủ 4 cạnh bút vẽ',
        passed: res.penSegments.length === 4,
        detail: `Số nét vẽ: ${res.penSegments.length}/4`,
      },
      {
        label: 'Quay về đúng điểm xuất phát (0, 0)',
        passed: Math.abs(res.x) < 1 && Math.abs(res.y) < 1,
        detail: `Tọa độ cuối: (${res.x}, ${res.y})`,
      },
    ],
  },
  {
    id: 'lab-sc-5',
    subject: 'scratch',
    chapterId: 'sc_ch6',
    number: 5,
    title: 'Bút vẽ Pen: Vẽ lục giác đều 6 cạnh',
    difficulty: 'Nâng cao',
    goal: 'Vẽ lục giác đều có 6 cạnh, mỗi cạnh dài 50 bước bằng góc xoay chuẩn HKICO.',
    steps: [
      'Đặt nhân vật ở (-25, 40) rồi hạ bút (pen down).',
      'Dùng vòng lặp repeat 6 lần: đi thẳng 50 bước, xoay phải 60 độ (360 ÷ 6 = 60).',
      'Chạy Cờ Xanh để kiểm chứng hình lục giác khép kín.',
    ],
    hints: ['Góc xoay ngoài của đa giác đều N cạnh luôn bằng 360 ÷ N. Với N = 6 thì góc = 60°.'],
    starterScratch: [
      { id: 's5-1', type: 'go_to', x: -25, y: 40 },
      { id: 's5-2', type: 'pen_down' },
      {
        id: 's5-3',
        type: 'repeat',
        times: 6,
        children: [
          { id: 's5-4', type: 'move', steps: 50 },
          { id: 's5-5', type: 'turn_right', degrees: 90 },
        ],
      },
    ],
    solutionScratch: [
      { id: 'sol-s5-1', type: 'go_to', x: -25, y: 40 },
      { id: 'sol-s5-2', type: 'pen_down' },
      {
        id: 'sol-s5-3',
        type: 'repeat',
        times: 6,
        children: [
          { id: 'sol-s5-4', type: 'move', steps: 50 },
          { id: 'sol-s5-5', type: 'turn_right', degrees: 60 },
        ],
      },
    ],
    evaluateScratch: (res) => [
      {
        label: 'Vẽ đủ 6 cạnh lục giác',
        passed: res.penSegments.length === 6,
        detail: `Số cạnh đã vẽ: ${res.penSegments.length}/6`,
      },
      {
        label: 'Hình khép kín về điểm bắt đầu (-25, 40)',
        passed: Math.abs(res.x - -25) < 1.5 && Math.abs(res.y - 40) < 1.5,
        detail: `Điểm cuối: (${res.x}, ${res.y})`,
      },
    ],
  },

  // ===================== BLOCKLY (5 BÀI) =====================
  {
    id: 'lab-blk-1',
    subject: 'blockly',
    chapterId: 'ch1',
    number: 1,
    title: 'Phép chia lấy dư & cập nhật biến',
    difficulty: 'Cơ bản',
    goal: 'Tính phần dư của 17 chia 5 lưu vào biến r, rồi in ra kết quả (2).',
    steps: [
      'Đặt biến r = 17 % 5.',
      'Thêm khối print(r) để in giá trị phần dư.',
      'Quan sát mã JavaScript tương đương sinh tự động bên cạnh.',
    ],
    hints: ['Trong Blockly, phép chia lấy dư tương đương toán tử %: nhập "17 % 5".'],
    starterBlockly: [
      { id: 'b1-1', type: 'set_var', varName: 'r', expr: '17 % 3' },
      { id: 'b1-2', type: 'print', expr: 'r' },
    ],
    solutionBlockly: [
      { id: 'sol-b1-1', type: 'set_var', varName: 'r', expr: '17 % 5' },
      { id: 'sol-b1-2', type: 'print', expr: 'r' },
    ],
    evaluateBlockly: (res) => [
      {
        label: 'Biến r = 2',
        passed: res.variables.r === 2,
        detail: `Hiện tại r = ${res.variables.r ?? 'chưa có'}`,
      },
      {
        label: 'In ra đúng "2"',
        passed: res.outputs[0] === '2',
        detail: `Đầu ra: "${res.outputs.join(', ') || 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-blk-2',
    subject: 'blockly',
    chapterId: 'ch1',
    number: 2,
    title: 'Rẽ nhánh If kiểm tra điểm đạt giải',
    difficulty: 'Cơ bản',
    goal: 'Đặt diem = 85; nếu diem >= 80 thì tăng thuong thêm 10 và in ra thuong (10).',
    steps: [
      'Đặt diem = 85 và thuong = 0.',
      'Tạo khối "if diem >= 80" chứa khối "change thuong by 10".',
      'Thêm khối print(thuong) ở cuối.',
    ],
    hints: ['Chú ý chọn đúng phép so sánh ">=" và giá trị ngưỡng là 80.'],
    starterBlockly: [
      { id: 'b2-1', type: 'set_var', varName: 'diem', expr: '85' },
      { id: 'b2-2', type: 'set_var', varName: 'thuong', expr: '0' },
      {
        id: 'b2-3',
        type: 'if_compare',
        varName: 'diem',
        op: '<',
        compareValue: 80,
        children: [{ id: 'b2-4', type: 'change_var', varName: 'thuong', expr: '10' }],
      },
      { id: 'b2-5', type: 'print', expr: 'thuong' },
    ],
    solutionBlockly: [
      { id: 'sol-b2-1', type: 'set_var', varName: 'diem', expr: '85' },
      { id: 'sol-b2-2', type: 'set_var', varName: 'thuong', expr: '0' },
      {
        id: 'sol-b2-3',
        type: 'if_compare',
        varName: 'diem',
        op: '>=',
        compareValue: 80,
        children: [{ id: 'sol-b2-4', type: 'change_var', varName: 'thuong', expr: '10' }],
      },
      { id: 'sol-b2-5', type: 'print', expr: 'thuong' },
    ],
    evaluateBlockly: (res) => [
      {
        label: 'Biến thuong = 10',
        passed: res.variables.thuong === 10,
        detail: `Hiện tại thuong = ${res.variables.thuong ?? 'chưa có'}`,
      },
      {
        label: 'In ra "10"',
        passed: res.outputs[0] === '10',
        detail: `Đầu ra: "${res.outputs.join(', ') || 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-blk-3',
    subject: 'blockly',
    chapterId: 'ch2',
    number: 3,
    title: 'Vòng lặp Count With: Tính tổng 1 + 2 + ... + 10',
    difficulty: 'Trung bình',
    goal: 'Dùng khối count with i from 1 to 10 by 1 để cộng dồn vào biến tong (kết quả 55) và in ra.',
    steps: [
      'Khởi tạo tong = 0.',
      'Sửa vòng lặp count with i from 1 to 10 by 1, bên trong cộng dồn tong bằng i.',
      'In giá trị tong ở ngoài vòng lặp để nhận đúng 55.',
    ],
    hints: ['Tổng từ 1 đến 10 bằng 10 × 11 / 2 = 55.'],
    starterBlockly: [
      { id: 'b3-1', type: 'set_var', varName: 'tong', expr: '0' },
      {
        id: 'b3-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 5,
        by: 1,
        children: [{ id: 'b3-3', type: 'change_var', varName: 'tong', expr: 'i' }],
      },
      { id: 'b3-4', type: 'print', expr: 'tong' },
    ],
    solutionBlockly: [
      { id: 'sol-b3-1', type: 'set_var', varName: 'tong', expr: '0' },
      {
        id: 'sol-b3-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 10,
        by: 1,
        children: [{ id: 'sol-b3-3', type: 'change_var', varName: 'tong', expr: 'i' }],
      },
      { id: 'sol-b3-4', type: 'print', expr: 'tong' },
    ],
    evaluateBlockly: (res) => [
      {
        label: 'Tổng tong = 55',
        passed: res.variables.tong === 55,
        detail: `Hiện tại tong = ${res.variables.tong ?? 'chưa có'}`,
      },
      {
        label: 'In ra đúng 1 dòng "55"',
        passed: res.outputs.length === 1 && res.outputs[0] === '55',
        detail: `Đầu ra: [${res.outputs.join(', ')}]`,
      },
    ],
  },
  {
    id: 'lab-blk-4',
    subject: 'blockly',
    chapterId: 'ch2',
    number: 4,
    title: 'Bước nhảy chẵn: Tính tổng 2 + 4 + 6 + 8 + 10',
    difficulty: 'Trung bình',
    goal: 'Dùng count with i from 2 to 10 by 2 để tính tổng các số chẵn từ 2 đến 10 (kết quả 30).',
    steps: [
      'Đặt tong = 0.',
      'Cấu hình vòng lặp count with i from 2 to 10 by 2.',
      'Cộng dồn i vào tong và in ra 30.',
    ],
    hints: ['Đổi from = 2, to = 10 và bước nhảy by = 2.'],
    starterBlockly: [
      { id: 'b4-1', type: 'set_var', varName: 'tong', expr: '0' },
      {
        id: 'b4-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 10,
        by: 1,
        children: [{ id: 'b4-3', type: 'change_var', varName: 'tong', expr: 'i' }],
      },
      { id: 'b4-4', type: 'print', expr: 'tong' },
    ],
    solutionBlockly: [
      { id: 'sol-b4-1', type: 'set_var', varName: 'tong', expr: '0' },
      {
        id: 'sol-b4-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 2,
        to: 10,
        by: 2,
        children: [{ id: 'sol-b4-3', type: 'change_var', varName: 'tong', expr: 'i' }],
      },
      { id: 'sol-b4-4', type: 'print', expr: 'tong' },
    ],
    evaluateBlockly: (res) => [
      {
        label: 'Biến tong = 30',
        passed: res.variables.tong === 30,
        detail: `Hiện tại tong = ${res.variables.tong ?? 'chưa có'}`,
      },
      {
        label: 'In ra "30"',
        passed: res.outputs[0] === '30',
        detail: `Đầu ra: "${res.outputs.join(', ') || 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-blk-5',
    subject: 'blockly',
    chapterId: 'ch3',
    number: 5,
    title: 'Tính giai thừa 5! = 120 bằng vòng lặp',
    difficulty: 'Nâng cao',
    goal: 'Khởi tạo gt = 1, dùng vòng lặp i từ 1 đến 5 để cập nhật gt = gt * i và in ra 120.',
    steps: [
      'Đặt gt = 1 (khởi tạo phép nhân phải là 1, không phải 0!).',
      'Trong vòng lặp count with i from 1 to 5 by 1, dùng khối set gt = gt * i.',
      'In kết quả gt ở cuối để nhận 120.',
    ],
    hints: ['Dùng khối "set" với biểu thức "gt * i" (không dùng change).'],
    starterBlockly: [
      { id: 'b5-1', type: 'set_var', varName: 'gt', expr: '1' },
      {
        id: 'b5-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 4,
        by: 1,
        children: [{ id: 'b5-3', type: 'set_var', varName: 'gt', expr: 'gt * i' }],
      },
      { id: 'b5-4', type: 'print', expr: 'gt' },
    ],
    solutionBlockly: [
      { id: 'sol-b5-1', type: 'set_var', varName: 'gt', expr: '1' },
      {
        id: 'sol-b5-2',
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 5,
        by: 1,
        children: [{ id: 'sol-b5-3', type: 'set_var', varName: 'gt', expr: 'gt * i' }],
      },
      { id: 'sol-b5-4', type: 'print', expr: 'gt' },
    ],
    evaluateBlockly: (res) => [
      {
        label: 'Giai thừa gt = 120',
        passed: res.variables.gt === 120,
        detail: `Hiện tại gt = ${res.variables.gt ?? 'chưa có'}`,
      },
      {
        label: 'In ra "120"',
        passed: res.outputs[0] === '120',
        detail: `Đầu ra: "${res.outputs.join(', ') || 'trống'}"`,
      },
    ],
  },

  // ===================== PYTHON 3 (5 BÀI) =====================
  {
    id: 'lab-py-1',
    subject: 'python',
    chapterId: 'py_ch1',
    number: 1,
    title: 'Chia nguyên (//) và chia lấy dư (%)',
    difficulty: 'Cơ bản',
    goal: 'Cho n = 29, tính thương nguyên q = n // 4 và số dư r = n % 4, sau đó in lần lượt q và r.',
    steps: [
      'Gán q = n // 4 để lấy phần thương nguyên (7).',
      'Gán r = n % 4 để lấy phần dư (1).',
      'Dùng print(q) và print(r) rồi bấm Chạy & Kiểm tra.',
    ],
    hints: ['Trong Python 3, toán tử // là chia lấy phần nguyên, còn / trả về số thực float.'],
    starterPython: 'n = 29\n# Bước 1 & 2: tính q và r\nq = 0\nr = 0\nprint(q)\nprint(r)\n',
    solutionPython: 'n = 29\nq = n // 4\nr = n % 4\nprint(q)\nprint(r)\n',
    evaluatePython: (res) => [
      {
        label: 'Dòng 1 in đúng thương nguyên 7',
        passed: res.outputs[0] === '7',
        detail: `Dòng 1: "${res.outputs[0] ?? 'trống'}"`,
      },
      {
        label: 'Dòng 2 in đúng số dư 1',
        passed: res.outputs[1] === '1',
        detail: `Dòng 2: "${res.outputs[1] ?? 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-py-2',
    subject: 'python',
    chapterId: 'py_ch2',
    number: 2,
    title: 'Slicing & đảo ngược chuỗi Python',
    difficulty: 'Cơ bản',
    goal: 'Cho s = "HKICO2026", in ra 5 ký tự đầu ("HKICO") ở dòng 1 và chuỗi đảo ngược ("6202OCIKH") ở dòng 2.',
    steps: [
      'Dùng slicing s[:5] để lấy 5 ký tự đầu tiên.',
      'Dùng slicing s[::-1] để đảo ngược toàn bộ chuỗi.',
      'In lần lượt 2 kết quả trên 2 dòng.',
    ],
    hints: ['s[start:stop:step] với step = -1 sẽ duyệt ngược chuỗi từ cuối về đầu.'],
    starterPython: 's = "HKICO2026"\n# In 5 ký tự đầu và chuỗi đảo ngược\nprint(s[:3])\nprint(s)\n',
    solutionPython: 's = "HKICO2026"\nprint(s[:5])\nprint(s[::-1])\n',
    evaluatePython: (res) => [
      {
        label: 'Dòng 1 in "HKICO"',
        passed: res.outputs[0] === 'HKICO',
        detail: `Dòng 1: "${res.outputs[0] ?? 'trống'}"`,
      },
      {
        label: 'Dòng 2 in "6202OCIKH"',
        passed: res.outputs[1] === '6202OCIKH',
        detail: `Dòng 2: "${res.outputs[1] ?? 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-py-3',
    subject: 'python',
    chapterId: 'py_ch3',
    number: 3,
    title: 'Phân loại huy chương HKICO bằng if / elif / else',
    difficulty: 'Trung bình',
    goal: 'Viết hàm xep_giai(score): >= 85 trả về "Gold", >= 70 trả về "Silver", còn lại trả về "Bronze". In kết quả cho 90 và 72.',
    steps: [
      'Hoàn thiện các nhánh if / elif / else trong hàm xep_giai(score).',
      'Kiểm tra thứ tự điều kiện từ cao xuống thấp (>= 85 trước >= 70).',
      'Chạy thử để in ra "Gold" ở dòng 1 và "Silver" ở dòng 2.',
    ],
    hints: ['Nhớ return chuỗi chính xác "Gold", "Silver", "Bronze" (có phân biệt chữ hoa/thường).'],
    starterPython:
      'def xep_giai(score):\n    if score >= 85:\n        return "Gold"\n    # Thêm nhánh elif và else\n    return "Bronze"\n\nprint(xep_giai(90))\nprint(xep_giai(72))\n',
    solutionPython:
      'def xep_giai(score):\n    if score >= 85:\n        return "Gold"\n    elif score >= 70:\n        return "Silver"\n    else:\n        return "Bronze"\n\nprint(xep_giai(90))\nprint(xep_giai(72))\n',
    evaluatePython: (res) => [
      {
        label: 'xep_giai(90) -> "Gold"',
        passed: res.outputs[0] === 'Gold',
        detail: `Dòng 1: "${res.outputs[0] ?? 'trống'}"`,
      },
      {
        label: 'xep_giai(72) -> "Silver"',
        passed: res.outputs[1] === 'Silver',
        detail: `Dòng 2: "${res.outputs[1] ?? 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-py-4',
    subject: 'python',
    chapterId: 'py_ch4',
    number: 4,
    title: 'Vòng lặp for + range(): Tổng số chia hết cho 3',
    difficulty: 'Trung bình',
    goal: 'Tính tổng tất cả các số nguyên từ 1 đến 20 chia hết cho 3 (3 + 6 + 9 + 12 + 15 + 18 = 63) và in ra.',
    steps: [
      'Khởi tạo total = 0.',
      'Duyệt for i in range(1, 21): kiểm tra if i % 3 == 0 thì cộng vào total.',
      'In total ra màn hình (đúng 63).',
    ],
    hints: ['Lưu ý range(1, 21) chạy từ 1 đến 20 (không bao gồm 21).'],
    starterPython:
      'total = 0\nfor i in range(1, 21):\n    # Kiểm tra chia hết cho 3\n    pass\nprint(total)\n',
    solutionPython:
      'total = 0\nfor i in range(1, 21):\n    if i % 3 == 0:\n        total += i\nprint(total)\n',
    evaluatePython: (res) => [
      {
        label: 'In đúng tổng 63',
        passed: res.outputs[0] === '63',
        detail: `Đầu ra: "${res.outputs[0] ?? 'trống'}"`,
      },
    ],
  },
  {
    id: 'lab-py-5',
    subject: 'python',
    chapterId: 'py_ch5',
    number: 5,
    title: 'Hàm đệ quy tính số Fibonacci thứ 7',
    difficulty: 'Nâng cao',
    goal: 'Hoàn thiện hàm đệ quy fib(n) (fib(0)=0, fib(1)=1, fib(n)=fib(n-1)+fib(n-2)) và in fib(7) = 13.',
    steps: [
      'Viết điều kiện dừng: if n <= 1: return n.',
      'Trả về lời gọi đệ quy: return fib(n - 1) + fib(n - 2).',
      'In ra fib(7) và kiểm chứng kết quả bằng 13.',
    ],
    hints: ['Dãy Fibonacci: 0, 1, 1, 2, 3, 5, 8, 13 → fib(7) = 13.'],
    starterPython:
      'def fib(n):\n    if n <= 1:\n        return n\n    # Trả về công thức đệ quy\n    return 0\n\nprint(fib(7))\n',
    solutionPython:
      'def fib(n):\n    if n <= 1:\n        return n\n    return fib(n - 1) + fib(n - 2)\n\nprint(fib(7))\n',
    evaluatePython: (res) => [
      {
        label: 'fib(7) trả về đúng 13',
        passed: res.outputs[0] === '13',
        detail: `Đầu ra: "${res.outputs[0] ?? 'trống'}"`,
      },
    ],
  },
];

export function getLabExercisesBySubject(subject: CourseSubject): CodingLabExercise[] {
  return CODING_LAB_EXERCISES.filter((ex) => ex.subject === subject);
}

const LAB_STORAGE_PREFIX = 'hkico_coding_lab_done_v1_';

export function loadCompletedLabIds(userScope: string): string[] {
  try {
    const raw = localStorage.getItem(`${LAB_STORAGE_PREFIX}${userScope || 'guest'}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveCompletedLabIds(userScope: string, ids: string[]): void {
  try {
    localStorage.setItem(
      `${LAB_STORAGE_PREFIX}${userScope || 'guest'}`,
      JSON.stringify(Array.from(new Set(ids)))
    );
  } catch {
    // Ignore storage errors
  }
}
