import type {
  BlocklyLabBlock,
  BlocklyRunResult,
  CompareOp,
  ScratchLabBlock,
  ScratchPenSegment,
  ScratchRunResult,
} from './codingLabEngine';

/* ============================================================================
   1. BLOCKLY JSON SERIALIZATION TYPES (ZERO DOM DEPENDENCY)
   ============================================================================ */

export interface BlocklyVariableDef {
  name: string;
  id: string;
  type?: string;
}

export interface BlocklySerializedInput {
  block?: BlocklySerializedBlock;
  shadow?: BlocklySerializedBlock;
}

export interface BlocklySerializedBlock {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, BlocklySerializedInput>;
  extraState?: Record<string, unknown>;
  next?: {
    block?: BlocklySerializedBlock;
    shadow?: BlocklySerializedBlock;
  };
}

export interface BlocklyWorkspaceState {
  blocks?: {
    languageVersion: number;
    blocks: BlocklySerializedBlock[];
  };
  variables?: BlocklyVariableDef[];
}

/* ============================================================================
   2. TOOLBOX DEFINITIONS (GOOGLE BLOCKLY DEMO CODE + SCRATCH 3.0)
   ============================================================================ */

const shadowNum = (n: number) => ({
  shadow: { type: 'math_number', fields: { NUM: n } },
});

const shadowText = (t: string) => ({
  shadow: { type: 'text', fields: { TEXT: t } },
});

export const BLOCKLY_DEMO_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Logic',
      colour: '#5B80A5',
      contents: [
        { kind: 'block', type: 'controls_if' },
        {
          kind: 'block',
          type: 'controls_if',
          extraState: { hasElse: true },
        },
        {
          kind: 'block',
          type: 'logic_compare',
          inputs: { A: shadowNum(0), B: shadowNum(0) },
        },
        { kind: 'block', type: 'logic_operation' },
        { kind: 'block', type: 'logic_negate' },
        { kind: 'block', type: 'logic_boolean' },
        { kind: 'block', type: 'logic_ternary' },
      ],
    },
    {
      kind: 'category',
      name: 'Loops',
      colour: '#5BA55B',
      contents: [
        {
          kind: 'block',
          type: 'controls_repeat_ext',
          inputs: { TIMES: shadowNum(10) },
        },
        { kind: 'block', type: 'controls_whileUntil' },
        {
          kind: 'block',
          type: 'controls_for',
          inputs: {
            FROM: shadowNum(1),
            TO: shadowNum(10),
            BY: shadowNum(1),
          },
        },
        { kind: 'block', type: 'controls_forEach' },
        { kind: 'block', type: 'controls_flow_statements' },
      ],
    },
    {
      kind: 'category',
      name: 'Math',
      colour: '#5B67A5',
      contents: [
        { kind: 'block', type: 'math_number', fields: { NUM: 123 } },
        {
          kind: 'block',
          type: 'math_arithmetic',
          inputs: { A: shadowNum(1), B: shadowNum(1) },
        },
        {
          kind: 'block',
          type: 'math_modulo',
          inputs: { DIVIDEND: shadowNum(17), DIVISOR: shadowNum(5) },
        },
        {
          kind: 'block',
          type: 'math_single',
          inputs: { NUM: shadowNum(9) },
        },
        {
          kind: 'block',
          type: 'math_number_property',
          inputs: { NUMBER_TO_CHECK: shadowNum(4) },
        },
        {
          kind: 'block',
          type: 'math_round',
          inputs: { NUM: shadowNum(3.1) },
        },
        {
          kind: 'block',
          type: 'math_random_int',
          inputs: { FROM: shadowNum(1), TO: shadowNum(100) },
        },
        { kind: 'block', type: 'math_on_list' },
      ],
    },
    {
      kind: 'category',
      name: 'Text',
      colour: '#5BA58C',
      contents: [
        { kind: 'block', type: 'text', fields: { TEXT: 'HKICO' } },
        {
          kind: 'block',
          type: 'text_print',
          inputs: { TEXT: shadowText('abc') },
        },
        { kind: 'block', type: 'text_join' },
        {
          kind: 'block',
          type: 'text_length',
          inputs: { VALUE: shadowText('abc') },
        },
        {
          kind: 'block',
          type: 'text_changeCase',
          inputs: { TEXT: shadowText('abc') },
        },
        {
          kind: 'block',
          type: 'text_reverse',
          inputs: { TEXT: shadowText('HKICO') },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Lists',
      colour: '#745BA5',
      contents: [
        { kind: 'block', type: 'lists_create_with' },
        {
          kind: 'block',
          type: 'lists_repeat',
          inputs: { NUM: shadowNum(5) },
        },
        { kind: 'block', type: 'lists_length' },
        { kind: 'block', type: 'lists_isEmpty' },
      ],
    },
    { kind: 'sep' },
    {
      kind: 'category',
      name: 'Variables',
      colour: '#A55B80',
      custom: 'VARIABLE',
    },
  ],
};

export const SCRATCH_3_TOOLBOX = {
  kind: 'categoryToolbox',
  contents: [
    {
      kind: 'category',
      name: 'Sự kiện',
      colour: '#FFBF00',
      contents: [{ kind: 'block', type: 'scratch_when_flag' }],
    },
    {
      kind: 'category',
      name: 'Chuyển động',
      colour: '#4C97FF',
      contents: [
        {
          kind: 'block',
          type: 'scratch_go_to',
          inputs: { X: shadowNum(0), Y: shadowNum(0) },
        },
        {
          kind: 'block',
          type: 'scratch_move',
          inputs: { STEPS: shadowNum(50) },
        },
        {
          kind: 'block',
          type: 'scratch_turn_right',
          inputs: { DEGREES: shadowNum(90) },
        },
        {
          kind: 'block',
          type: 'scratch_turn_left',
          inputs: { DEGREES: shadowNum(90) },
        },
        {
          kind: 'block',
          type: 'scratch_point_in_direction',
          inputs: { DIR: shadowNum(90) },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Bút vẽ (Pen)',
      colour: '#0FBD8C',
      contents: [
        { kind: 'block', type: 'scratch_pen_down' },
        { kind: 'block', type: 'scratch_pen_up' },
        { kind: 'block', type: 'scratch_pen_clear' },
      ],
    },
    {
      kind: 'category',
      name: 'Hiển thị',
      colour: '#9966FF',
      contents: [
        {
          kind: 'block',
          type: 'scratch_say',
          inputs: { MSG: shadowText('Xin chào!') },
        },
      ],
    },
    {
      kind: 'category',
      name: 'Điều khiển',
      colour: '#FFAB19',
      contents: [
        {
          kind: 'block',
          type: 'scratch_repeat',
          inputs: { TIMES: shadowNum(4) },
        },
        {
          kind: 'block',
          type: 'scratch_if',
        },
      ],
    },
    {
      kind: 'category',
      name: 'Phép toán',
      colour: '#59C059',
      contents: [
        {
          kind: 'block',
          type: 'math_arithmetic',
          inputs: { A: shadowNum(1), B: shadowNum(1) },
        },
        {
          kind: 'block',
          type: 'math_modulo',
          inputs: { DIVIDEND: shadowNum(10), DIVISOR: shadowNum(3) },
        },
        {
          kind: 'block',
          type: 'logic_compare',
          inputs: { A: shadowNum(0), B: shadowNum(0) },
        },
        { kind: 'block', type: 'math_number', fields: { NUM: 10 } },
        { kind: 'block', type: 'text', fields: { TEXT: 'score' } },
      ],
    },
    {
      kind: 'category',
      name: 'Biến số',
      colour: '#FF8C1A',
      contents: [
        {
          kind: 'block',
          type: 'scratch_set_var',
          fields: { VAR: 'score' },
          inputs: { VALUE: shadowNum(0) },
        },
        {
          kind: 'block',
          type: 'scratch_change_var',
          fields: { VAR: 'score' },
          inputs: { DELTA: shadowNum(1) },
        },
        {
          kind: 'block',
          type: 'scratch_var_reporter',
          fields: { VAR: 'score' },
        },
      ],
    },
  ],
};

/* ============================================================================
   3. CONVERTERS: EXERCISE STARTERS/SOLUTIONS -> BLOCKLY JSON WORKSPACE STATE
   ============================================================================ */

function chainBlocks(blocks: BlocklySerializedBlock[]): BlocklySerializedBlock | undefined {
  if (blocks.length === 0) return undefined;
  const cloned = blocks.map((b) => ({ ...b }));
  for (let i = 0; i < cloned.length - 1; i += 1) {
    cloned[i].next = { block: cloned[i + 1] };
  }
  return cloned[0];
}

function makeVarId(name: string): string {
  const clean = name.trim() || 'x';
  return `var_${clean.replace(/[^a-zA-Z0-9_]/g, '_')}`;
}

function registerVar(vars: Map<string, BlocklyVariableDef>, rawName: string): BlocklyVariableDef {
  const name = rawName.trim() || 'x';
  const id = makeVarId(name);
  if (!vars.has(id)) {
    vars.set(id, { id, name, type: '' });
  }
  return vars.get(id)!;
}

function makeNumInput(n: number): BlocklySerializedInput {
  return {
    shadow: { type: 'math_number', fields: { NUM: n } },
    block: { type: 'math_number', fields: { NUM: n } },
  };
}

function makeTextInput(t: string): BlocklySerializedInput {
  return {
    shadow: { type: 'text', fields: { TEXT: t } },
    block: { type: 'text', fields: { TEXT: t } },
  };
}

const COMPARE_OP_TO_BLOCKLY: Record<CompareOp, string> = {
  '==': 'EQ',
  '!=': 'NEQ',
  '<': 'LT',
  '<=': 'LTE',
  '>': 'GT',
  '>=': 'GTE',
};

function exprStringToBlocklyInput(
  rawExpr: string,
  vars: Map<string, BlocklyVariableDef>
): BlocklySerializedInput {
  const expr = (rawExpr || '0').trim();

  // Numeric literal
  if (/^-?\d+(?:\.\d+)?$/.test(expr)) {
    return makeNumInput(Number(expr));
  }

  // Binary expression: left op right (supports +, -, *, /, %)
  const binMatch = expr.match(/^([a-zA-Z_]\w*|-?\d+(?:\.\d+)?)\s*([+\-*/%])\s*([a-zA-Z_]\w*|-?\d+(?:\.\d+)?)$/);
  if (binMatch) {
    const [, left, op, right] = binMatch;
    if (op === '%') {
      return {
        block: {
          type: 'math_modulo',
          inputs: {
            DIVIDEND: exprStringToBlocklyInput(left, vars),
            DIVISOR: exprStringToBlocklyInput(right, vars),
          },
        },
      };
    }
    const opMap: Record<string, string> = {
      '+': 'ADD',
      '-': 'MINUS',
      '*': 'MULTIPLY',
      '/': 'DIVIDE',
    };
    return {
      block: {
        type: 'math_arithmetic',
        fields: { OP: opMap[op] ?? 'ADD' },
        inputs: {
          A: exprStringToBlocklyInput(left, vars),
          B: exprStringToBlocklyInput(right, vars),
        },
      },
    };
  }

  // Single variable identifier
  if (/^[a-zA-Z_]\w*$/.test(expr)) {
    const v = registerVar(vars, expr);
    return {
      block: {
        type: 'variables_get',
        fields: { VAR: { id: v.id } },
      },
    };
  }

  return makeTextInput(expr);
}

function convertBlocklyList(
  list: BlocklyLabBlock[],
  vars: Map<string, BlocklyVariableDef>
): BlocklySerializedBlock[] {
  const out: BlocklySerializedBlock[] = [];

  for (const blk of list) {
    switch (blk.type) {
      case 'set_var': {
        const v = registerVar(vars, blk.varName || 'x');
        out.push({
          type: 'variables_set',
          fields: { VAR: { id: v.id } },
          inputs: {
            VALUE: exprStringToBlocklyInput(blk.expr ?? '0', vars),
          },
        });
        break;
      }
      case 'change_var': {
        const v = registerVar(vars, blk.varName || 'x');
        out.push({
          type: 'math_change',
          fields: { VAR: { id: v.id } },
          inputs: {
            DELTA: exprStringToBlocklyInput(blk.expr ?? '1', vars),
          },
        });
        break;
      }
      case 'count_loop': {
        const v = registerVar(vars, blk.loopVar || 'i');
        const bodyHead = chainBlocks(convertBlocklyList(blk.children ?? [], vars));
        out.push({
          type: 'controls_for',
          fields: { VAR: { id: v.id } },
          inputs: {
            FROM: makeNumInput(blk.from ?? 1),
            TO: makeNumInput(blk.to ?? 10),
            BY: makeNumInput(blk.by ?? 1),
            ...(bodyHead ? { DO: { block: bodyHead } } : {}),
          },
        });
        break;
      }
      case 'repeat': {
        const bodyHead = chainBlocks(convertBlocklyList(blk.children ?? [], vars));
        out.push({
          type: 'controls_repeat_ext',
          inputs: {
            TIMES: makeNumInput(blk.times ?? 4),
            ...(bodyHead ? { DO: { block: bodyHead } } : {}),
          },
        });
        break;
      }
      case 'if_compare': {
        const v = registerVar(vars, blk.varName || 'x');
        const bodyHead = chainBlocks(convertBlocklyList(blk.children ?? [], vars));
        out.push({
          type: 'controls_if',
          inputs: {
            IF0: {
              block: {
                type: 'logic_compare',
                fields: { OP: COMPARE_OP_TO_BLOCKLY[blk.op ?? '>='] ?? 'GTE' },
                inputs: {
                  A: {
                    block: {
                      type: 'variables_get',
                      fields: { VAR: { id: v.id } },
                    },
                  },
                  B: makeNumInput(blk.compareValue ?? 0),
                },
              },
            },
            ...(bodyHead ? { DO0: { block: bodyHead } } : {}),
          },
        });
        break;
      }
      case 'print': {
        out.push({
          type: 'text_print',
          inputs: {
            TEXT: exprStringToBlocklyInput(blk.expr ?? '""', vars),
          },
        });
        break;
      }
    }
  }

  return out;
}

export function blocklyBlocksToBlocklyState(blocks: BlocklyLabBlock[]): BlocklyWorkspaceState {
  const vars = new Map<string, BlocklyVariableDef>();
  const converted = convertBlocklyList(blocks, vars);
  const head = chainBlocks(converted);
  if (head) {
    head.x = 32;
    head.y = 26;
  }
  return {
    blocks: {
      languageVersion: 0,
      blocks: head ? [head] : [],
    },
    variables: Array.from(vars.values()),
  };
}

function convertScratchList(list: ScratchLabBlock[], knownVars: Set<string>): BlocklySerializedBlock[] {
  const out: BlocklySerializedBlock[] = [];

  for (const blk of list) {
    switch (blk.type) {
      case 'go_to':
        out.push({
          type: 'scratch_go_to',
          inputs: {
            X: makeNumInput(blk.x ?? 0),
            Y: makeNumInput(blk.y ?? 0),
          },
        });
        break;
      case 'move':
        out.push({
          type: 'scratch_move',
          inputs: { STEPS: makeNumInput(blk.steps ?? 50) },
        });
        break;
      case 'turn_right':
        out.push({
          type: 'scratch_turn_right',
          inputs: { DEGREES: makeNumInput(blk.degrees ?? 90) },
        });
        break;
      case 'turn_left':
        out.push({
          type: 'scratch_turn_left',
          inputs: { DEGREES: makeNumInput(blk.degrees ?? 90) },
        });
        break;
      case 'pen_down':
        out.push({ type: 'scratch_pen_down' });
        break;
      case 'pen_up':
        out.push({ type: 'scratch_pen_up' });
        break;
      case 'set_var': {
        const varName = (blk.varName || 'score').trim() || 'score';
        knownVars.add(varName);
        out.push({
          type: 'scratch_set_var',
          fields: { VAR: varName },
          inputs: { VALUE: makeNumInput(blk.value ?? 0) },
        });
        break;
      }
      case 'change_var': {
        const varName = (blk.varName || 'score').trim() || 'score';
        knownVars.add(varName);
        out.push({
          type: 'scratch_change_var',
          fields: { VAR: varName },
          inputs: { DELTA: makeNumInput(blk.value ?? 1) },
        });
        break;
      }
      case 'say': {
        const raw = String(blk.text ?? '').trim();
        if (raw && knownVars.has(raw)) {
          out.push({
            type: 'scratch_say',
            inputs: {
              MSG: {
                shadow: { type: 'text', fields: { TEXT: raw } },
                block: { type: 'scratch_var_reporter', fields: { VAR: raw } },
              },
            },
          });
        } else {
          out.push({
            type: 'scratch_say',
            inputs: { MSG: makeTextInput(raw || 'Xin chào!') },
          });
        }
        break;
      }
      case 'repeat': {
        const bodyHead = chainBlocks(convertScratchList(blk.children ?? [], knownVars));
        out.push({
          type: 'scratch_repeat',
          inputs: {
            TIMES: makeNumInput(blk.times ?? 4),
            ...(bodyHead ? { DO: { block: bodyHead } } : {}),
          },
        });
        break;
      }
    }
  }

  return out;
}

export function scratchBlocksToBlocklyState(blocks: ScratchLabBlock[]): BlocklyWorkspaceState {
  const knownVars = new Set<string>();
  const body = convertScratchList(blocks, knownVars);
  const hat: BlocklySerializedBlock = {
    type: 'scratch_when_flag',
    x: 32,
    y: 26,
  };
  const chain = chainBlocks([hat, ...body]);
  return {
    blocks: {
      languageVersion: 0,
      blocks: chain ? [chain] : [hat],
    },
  };
}

/* ============================================================================
   4. PURE-TYPESCRIPT CSP-SAFE BLOCKLY AST EVALUATOR (ZERO eval / Function)
   ============================================================================ */

type RuntimeVal = number | string | boolean | null | RuntimeVal[];

class FlowSignal {
  constructor(public readonly kind: 'BREAK' | 'CONTINUE') {}
}

function getInputBlock(
  blk: BlocklySerializedBlock,
  inputName: string
): BlocklySerializedBlock | undefined {
  const inp = blk.inputs?.[inputName];
  if (!inp) return undefined;
  return inp.block ?? inp.shadow;
}

function resolveVarNameFromField(
  fieldVal: unknown,
  varIdToName: Map<string, string>
): string {
  if (typeof fieldVal === 'string') {
    return varIdToName.get(fieldVal) ?? fieldVal;
  }
  if (fieldVal && typeof fieldVal === 'object') {
    const obj = fieldVal as { id?: unknown; name?: unknown };
    if (typeof obj.name === 'string' && obj.name.trim()) return obj.name.trim();
    if (typeof obj.id === 'string') return varIdToName.get(obj.id) ?? obj.id;
  }
  return 'x';
}

function toNum(v: RuntimeVal): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : 0;
  if (typeof v === 'boolean') return v ? 1 : 0;
  if (typeof v === 'string') {
    const n = Number(v.trim());
    return Number.isFinite(n) ? n : 0;
  }
  return 0;
}

function toStr(v: RuntimeVal): string {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return `[${v.map(toStr).join(', ')}]`;
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  return String(v);
}

function toBool(v: RuntimeVal): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (typeof v === 'string') return v.length > 0;
  if (Array.isArray(v)) return v.length > 0;
  return false;
}

function isPrimeInt(n: number): boolean {
  if (!Number.isInteger(n) || n < 2) return false;
  if (n === 2) return true;
  if (n % 2 === 0) return false;
  for (let d = 3; d * d <= n; d += 2) {
    if (n % d === 0) return false;
  }
  return true;
}

function roundClean(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function evalExpressionBlock(
  blk: BlocklySerializedBlock | undefined,
  env: Record<string, RuntimeVal>,
  varIdToName: Map<string, string>
): RuntimeVal {
  if (!blk) return 0;

  switch (blk.type) {
    case 'math_number':
      return Number(blk.fields?.NUM ?? 0);

    case 'text':
      return String(blk.fields?.TEXT ?? '');

    case 'logic_boolean':
      return String(blk.fields?.BOOL ?? 'TRUE') === 'TRUE';

    case 'logic_null':
      return null;

    case 'variables_get': {
      const name = resolveVarNameFromField(blk.fields?.VAR, varIdToName);
      return env[name] ?? 0;
    }

    case 'scratch_var_reporter': {
      const name = String(blk.fields?.VAR ?? 'score').trim() || 'score';
      return env[name] ?? 0;
    }

    case 'math_arithmetic': {
      const a = toNum(evalExpressionBlock(getInputBlock(blk, 'A'), env, varIdToName));
      const b = toNum(evalExpressionBlock(getInputBlock(blk, 'B'), env, varIdToName));
      const op = String(blk.fields?.OP ?? 'ADD');
      switch (op) {
        case 'ADD':
          return roundClean(a + b);
        case 'MINUS':
          return roundClean(a - b);
        case 'MULTIPLY':
          return roundClean(a * b);
        case 'DIVIDE':
          if (b === 0) throw new Error('Lỗi chia cho 0 trong khối phép chia.');
          return roundClean(a / b);
        case 'POWER':
          return roundClean(Math.pow(a, b));
        default:
          return 0;
      }
    }

    case 'math_modulo': {
      const a = toNum(evalExpressionBlock(getInputBlock(blk, 'DIVIDEND'), env, varIdToName));
      const b = toNum(evalExpressionBlock(getInputBlock(blk, 'DIVISOR'), env, varIdToName));
      if (b === 0) throw new Error('Lỗi chia lấy dư cho 0.');
      return roundClean(a % b);
    }

    case 'math_single': {
      const n = toNum(evalExpressionBlock(getInputBlock(blk, 'NUM'), env, varIdToName));
      const op = String(blk.fields?.OP ?? 'ROOT');
      switch (op) {
        case 'ROOT':
          return roundClean(Math.sqrt(n));
        case 'ABS':
          return Math.abs(n);
        case 'NEG':
          return -n;
        case 'LN':
          return roundClean(Math.log(n));
        case 'LOG10':
          return roundClean(Math.log10(n));
        case 'EXP':
          return roundClean(Math.exp(n));
        case 'POW10':
          return roundClean(Math.pow(10, n));
        default:
          return n;
      }
    }

    case 'math_round': {
      const n = toNum(evalExpressionBlock(getInputBlock(blk, 'NUM'), env, varIdToName));
      const op = String(blk.fields?.OP ?? 'ROUND');
      if (op === 'ROUNDUP') return Math.ceil(n);
      if (op === 'ROUNDDOWN') return Math.floor(n);
      return Math.round(n);
    }

    case 'math_number_property': {
      const n = toNum(
        evalExpressionBlock(getInputBlock(blk, 'NUMBER_TO_CHECK'), env, varIdToName)
      );
      const prop = String(blk.fields?.PROPERTY ?? 'EVEN');
      switch (prop) {
        case 'EVEN':
          return n % 2 === 0;
        case 'ODD':
          return Math.abs(n % 2) === 1;
        case 'PRIME':
          return isPrimeInt(n);
        case 'WHOLE':
          return Number.isInteger(n);
        case 'POSITIVE':
          return n > 0;
        case 'NEGATIVE':
          return n < 0;
        case 'DIVISIBLE_BY': {
          const d = toNum(evalExpressionBlock(getInputBlock(blk, 'DIVISOR'), env, varIdToName));
          return d !== 0 && n % d === 0;
        }
        default:
          return false;
      }
    }

    case 'math_random_int': {
      const from = Math.ceil(toNum(evalExpressionBlock(getInputBlock(blk, 'FROM'), env, varIdToName)));
      const to = Math.floor(toNum(evalExpressionBlock(getInputBlock(blk, 'TO'), env, varIdToName)));
      const lo = Math.min(from, to);
      const hi = Math.max(from, to);
      return Math.floor(Math.random() * (hi - lo + 1)) + lo;
    }

    case 'math_on_list': {
      const listVal = evalExpressionBlock(getInputBlock(blk, 'LIST'), env, varIdToName);
      const nums = Array.isArray(listVal) ? listVal.map(toNum) : [];
      if (nums.length === 0) return 0;
      const op = String(blk.fields?.OP ?? 'SUM');
      if (op === 'MIN') return Math.min(...nums);
      if (op === 'MAX') return Math.max(...nums);
      const sum = nums.reduce((acc, v) => acc + v, 0);
      if (op === 'AVERAGE') return roundClean(sum / nums.length);
      return roundClean(sum);
    }

    case 'logic_compare': {
      const a = evalExpressionBlock(getInputBlock(blk, 'A'), env, varIdToName);
      const b = evalExpressionBlock(getInputBlock(blk, 'B'), env, varIdToName);
      const op = String(blk.fields?.OP ?? 'EQ');
      const bothNum = typeof a === 'number' && typeof b === 'number';
      switch (op) {
        case 'EQ':
          return bothNum ? a === b : toStr(a) === toStr(b);
        case 'NEQ':
          return bothNum ? a !== b : toStr(a) !== toStr(b);
        case 'LT':
          return toNum(a) < toNum(b);
        case 'LTE':
          return toNum(a) <= toNum(b);
        case 'GT':
          return toNum(a) > toNum(b);
        case 'GTE':
          return toNum(a) >= toNum(b);
        default:
          return false;
      }
    }

    case 'logic_operation': {
      const op = String(blk.fields?.OP ?? 'AND');
      const a = toBool(evalExpressionBlock(getInputBlock(blk, 'A'), env, varIdToName));
      if (op === 'AND') {
        return a && toBool(evalExpressionBlock(getInputBlock(blk, 'B'), env, varIdToName));
      }
      return a || toBool(evalExpressionBlock(getInputBlock(blk, 'B'), env, varIdToName));
    }

    case 'logic_negate':
      return !toBool(evalExpressionBlock(getInputBlock(blk, 'BOOL'), env, varIdToName));

    case 'logic_ternary': {
      const cond = toBool(evalExpressionBlock(getInputBlock(blk, 'IF'), env, varIdToName));
      return evalExpressionBlock(
        getInputBlock(blk, cond ? 'THEN' : 'ELSE'),
        env,
        varIdToName
      );
    }

    case 'text_join': {
      const count = Number(blk.extraState?.itemCount ?? 2);
      const pieces: string[] = [];
      for (let i = 0; i < count; i += 1) {
        const sub = getInputBlock(blk, `ADD${i}`);
        if (sub) pieces.push(toStr(evalExpressionBlock(sub, env, varIdToName)));
      }
      return pieces.join('');
    }

    case 'text_length': {
      const v = evalExpressionBlock(getInputBlock(blk, 'VALUE'), env, varIdToName);
      return toStr(v).length;
    }

    case 'text_isEmpty': {
      const v = evalExpressionBlock(getInputBlock(blk, 'VALUE'), env, varIdToName);
      return toStr(v).length === 0;
    }

    case 'text_changeCase': {
      const text = toStr(evalExpressionBlock(getInputBlock(blk, 'TEXT'), env, varIdToName));
      const mode = String(blk.fields?.CASE ?? 'UPPERCASE');
      if (mode === 'UPPERCASE') return text.toUpperCase();
      if (mode === 'LOWERCASE') return text.toLowerCase();
      return text.replace(/\b\w/g, (ch) => ch.toUpperCase());
    }

    case 'text_reverse': {
      const text = toStr(evalExpressionBlock(getInputBlock(blk, 'TEXT'), env, varIdToName));
      return text.split('').reverse().join('');
    }

    case 'lists_create_with': {
      const count = Number(blk.extraState?.itemCount ?? 3);
      const items: RuntimeVal[] = [];
      for (let i = 0; i < count; i += 1) {
        const sub = getInputBlock(blk, `ADD${i}`);
        if (sub) items.push(evalExpressionBlock(sub, env, varIdToName));
      }
      return items;
    }

    case 'lists_repeat': {
      const item = evalExpressionBlock(getInputBlock(blk, 'ITEM'), env, varIdToName);
      const times = Math.max(
        0,
        Math.min(200, Math.floor(toNum(evalExpressionBlock(getInputBlock(blk, 'NUM'), env, varIdToName))))
      );
      return Array.from({ length: times }, () => item);
    }

    case 'lists_length': {
      const v = evalExpressionBlock(getInputBlock(blk, 'VALUE'), env, varIdToName);
      return Array.isArray(v) ? v.length : toStr(v).length;
    }

    case 'lists_isEmpty': {
      const v = evalExpressionBlock(getInputBlock(blk, 'VALUE'), env, varIdToName);
      return Array.isArray(v) ? v.length === 0 : toStr(v).length === 0;
    }

    default:
      return 0;
  }
}

export function executeBlocklyWorkspaceState(state: BlocklyWorkspaceState): BlocklyRunResult {
  const varIdToName = new Map<string, string>();
  for (const v of state.variables ?? []) {
    if (v.id && v.name) varIdToName.set(v.id, v.name);
  }

  const env: Record<string, RuntimeVal> = {};
  const outputs: string[] = [];
  let executedSteps = 0;
  const MAX_STEPS = 2500;

  const tick = () => {
    executedSteps += 1;
    if (executedSteps > MAX_STEPS) {
      throw new Error('Chương trình vượt quá 2.500 bước thực thi (kiểm tra vòng lặp vô hạn).');
    }
  };

  const runChain = (start?: BlocklySerializedBlock): FlowSignal | null => {
    let curr: BlocklySerializedBlock | undefined = start;
    while (curr) {
      tick();
      const signal = runSingle(curr);
      if (signal) return signal;
      curr = curr.next?.block;
    }
    return null;
  };

  const runSingle = (blk: BlocklySerializedBlock): FlowSignal | null => {
    switch (blk.type) {
      case 'variables_set': {
        const name = resolveVarNameFromField(blk.fields?.VAR, varIdToName);
        env[name] = evalExpressionBlock(getInputBlock(blk, 'VALUE'), env, varIdToName);
        return null;
      }

      case 'math_change': {
        const name = resolveVarNameFromField(blk.fields?.VAR, varIdToName);
        const delta = toNum(evalExpressionBlock(getInputBlock(blk, 'DELTA'), env, varIdToName));
        env[name] = roundClean(toNum(env[name] ?? 0) + delta);
        return null;
      }

      case 'text_print': {
        const val = evalExpressionBlock(getInputBlock(blk, 'TEXT'), env, varIdToName);
        outputs.push(toStr(val));
        return null;
      }

      case 'controls_if': {
        const elseIfCount = Number(blk.extraState?.elseIfCount ?? 0);
        const hasElse = Boolean(blk.extraState?.hasElse);
        let matched = false;
        for (let i = 0; i <= elseIfCount; i += 1) {
          const cond = toBool(evalExpressionBlock(getInputBlock(blk, `IF${i}`), env, varIdToName));
          if (cond) {
            matched = true;
            return runChain(getInputBlock(blk, `DO${i}`));
          }
        }
        if (!matched && hasElse) {
          return runChain(getInputBlock(blk, 'ELSE'));
        }
        return null;
      }

      case 'controls_repeat_ext':
      case 'controls_repeat': {
        const times =
          blk.type === 'controls_repeat'
            ? Number(blk.fields?.TIMES ?? 0)
            : toNum(evalExpressionBlock(getInputBlock(blk, 'TIMES'), env, varIdToName));
        const safeTimes = Math.max(0, Math.min(500, Math.floor(times)));
        const body = getInputBlock(blk, 'DO');
        for (let i = 0; i < safeTimes; i += 1) {
          tick();
          const sig = runChain(body);
          if (sig?.kind === 'BREAK') break;
        }
        return null;
      }

      case 'controls_whileUntil': {
        const mode = String(blk.fields?.MODE ?? 'WHILE');
        const body = getInputBlock(blk, 'DO');
        while (true) {
          tick();
          const cond = toBool(evalExpressionBlock(getInputBlock(blk, 'BOOL'), env, varIdToName));
          const keep = mode === 'UNTIL' ? !cond : cond;
          if (!keep) break;
          const sig = runChain(body);
          if (sig?.kind === 'BREAK') break;
        }
        return null;
      }

      case 'controls_for': {
        const name = resolveVarNameFromField(blk.fields?.VAR, varIdToName);
        const from = toNum(evalExpressionBlock(getInputBlock(blk, 'FROM'), env, varIdToName));
        const to = toNum(evalExpressionBlock(getInputBlock(blk, 'TO'), env, varIdToName));
        const rawBy = Math.abs(
          toNum(evalExpressionBlock(getInputBlock(blk, 'BY'), env, varIdToName))
        );
        const step = rawBy === 0 ? 1 : from <= to ? rawBy : -rawBy;
        const body = getInputBlock(blk, 'DO');

        if (step > 0) {
          for (let cur = from; cur <= to + 1e-9; cur = roundClean(cur + step)) {
            tick();
            env[name] = cur;
            const sig = runChain(body);
            if (sig?.kind === 'BREAK') break;
          }
        } else {
          for (let cur = from; cur >= to - 1e-9; cur = roundClean(cur + step)) {
            tick();
            env[name] = cur;
            const sig = runChain(body);
            if (sig?.kind === 'BREAK') break;
          }
        }
        return null;
      }

      case 'controls_forEach': {
        const name = resolveVarNameFromField(blk.fields?.VAR, varIdToName);
        const listVal = evalExpressionBlock(getInputBlock(blk, 'LIST'), env, varIdToName);
        const items = Array.isArray(listVal) ? listVal : [];
        const body = getInputBlock(blk, 'DO');
        for (const item of items) {
          tick();
          env[name] = item;
          const sig = runChain(body);
          if (sig?.kind === 'BREAK') break;
        }
        return null;
      }

      case 'controls_flow_statements': {
        const flow = String(blk.fields?.FLOW ?? 'BREAK');
        return new FlowSignal(flow === 'CONTINUE' ? 'CONTINUE' : 'BREAK');
      }

      default:
        return null;
    }
  };

  const toNumericVars = (): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(env)) {
      if (typeof v === 'number' && Number.isFinite(v)) {
        out[k] = v;
      }
    }
    return out;
  };

  try {
    const topBlocks = state.blocks?.blocks ?? [];
    for (const root of topBlocks) {
      runChain(root);
    }
    return {
      ok: true,
      outputs,
      variables: toNumericVars(),
      jsCode: '',
      executedSteps,
    };
  } catch (err) {
    return {
      ok: false,
      errorVi: err instanceof Error ? err.message : 'Lỗi thực thi chương trình Blockly.',
      outputs,
      variables: toNumericVars(),
      jsCode: '',
      executedSteps,
    };
  }
}

export function executeScratchWorkspaceState(state: BlocklyWorkspaceState): ScratchRunResult {
  const varIdToName = new Map<string, string>();
  for (const v of state.variables ?? []) {
    if (v.id && v.name) varIdToName.set(v.id, v.name);
  }

  let x = 0;
  let y = 0;
  let direction = 90;
  let penDown = false;
  const penSegments: ScratchPenSegment[] = [];
  const sayHistory: string[] = [];
  const env: Record<string, RuntimeVal> = {};
  let executedSteps = 0;
  const MAX_STEPS = 1500;

  const round2 = (n: number) => Math.round(n * 100) / 100;

  const tick = () => {
    executedSteps += 1;
    if (executedSteps > MAX_STEPS) {
      throw new Error('Chương trình Scratch vượt quá 1.500 bước thực thi.');
    }
  };

  const runChain = (start?: BlocklySerializedBlock) => {
    let curr: BlocklySerializedBlock | undefined = start;
    while (curr) {
      tick();
      switch (curr.type) {
        case 'scratch_when_flag':
          break;
        case 'scratch_go_to': {
          const nx = round2(toNum(evalExpressionBlock(getInputBlock(curr, 'X'), env, varIdToName)));
          const ny = round2(toNum(evalExpressionBlock(getInputBlock(curr, 'Y'), env, varIdToName)));
          if (penDown) penSegments.push({ x1: x, y1: y, x2: nx, y2: ny });
          x = nx;
          y = ny;
          break;
        }
        case 'scratch_move': {
          const dist = toNum(evalExpressionBlock(getInputBlock(curr, 'STEPS'), env, varIdToName));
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
        case 'scratch_turn_right': {
          const deg = toNum(evalExpressionBlock(getInputBlock(curr, 'DEGREES'), env, varIdToName));
          direction = (((direction + deg + 180) % 360) + 360) % 360 - 180;
          if (direction === -180) direction = 180;
          break;
        }
        case 'scratch_turn_left': {
          const deg = toNum(evalExpressionBlock(getInputBlock(curr, 'DEGREES'), env, varIdToName));
          direction = (((direction - deg + 180) % 360) + 360) % 360 - 180;
          if (direction === -180) direction = 180;
          break;
        }
        case 'scratch_point_in_direction': {
          const deg = toNum(evalExpressionBlock(getInputBlock(curr, 'DIR'), env, varIdToName));
          direction = (((deg + 180) % 360) + 360) % 360 - 180;
          if (direction === -180) direction = 180;
          break;
        }
        case 'scratch_pen_down':
          penDown = true;
          break;
        case 'scratch_pen_up':
          penDown = false;
          break;
        case 'scratch_pen_clear':
          penSegments.length = 0;
          break;
        case 'scratch_set_var': {
          const name = String(curr.fields?.VAR ?? 'score').trim() || 'score';
          env[name] = toNum(evalExpressionBlock(getInputBlock(curr, 'VALUE'), env, varIdToName));
          break;
        }
        case 'scratch_change_var': {
          const name = String(curr.fields?.VAR ?? 'score').trim() || 'score';
          const delta = toNum(evalExpressionBlock(getInputBlock(curr, 'DELTA'), env, varIdToName));
          env[name] = round2(toNum(env[name] ?? 0) + delta);
          break;
        }
        case 'scratch_say': {
          const msgBlock = getInputBlock(curr, 'MSG');
          const evaluated = evalExpressionBlock(msgBlock, env, varIdToName);
          const rawStr = toStr(evaluated).trim();
          // Also resolve bare variable name typed into text pill (e.g. say "score")
          if (
            msgBlock?.type === 'text' &&
            rawStr &&
            Object.prototype.hasOwnProperty.call(env, rawStr)
          ) {
            sayHistory.push(toStr(env[rawStr]));
          } else {
            sayHistory.push(rawStr);
          }
          break;
        }
        case 'scratch_repeat': {
          const times = Math.max(
            0,
            Math.min(200, Math.floor(toNum(evalExpressionBlock(getInputBlock(curr, 'TIMES'), env, varIdToName))))
          );
          const body = getInputBlock(curr, 'DO');
          for (let i = 0; i < times; i += 1) {
            runChain(body);
          }
          break;
        }
        case 'scratch_if': {
          const cond = toBool(evalExpressionBlock(getInputBlock(curr, 'COND'), env, varIdToName));
          if (cond) {
            runChain(getInputBlock(curr, 'DO'));
          }
          break;
        }
      }
      curr = curr.next?.block;
    }
  };

  const toNumericVars = (): Record<string, number> => {
    const out: Record<string, number> = {};
    for (const [k, v] of Object.entries(env)) {
      if (typeof v === 'number' && Number.isFinite(v)) out[k] = v;
    }
    return out;
  };

  try {
    const topBlocks = state.blocks?.blocks ?? [];
    const flagStacks = topBlocks.filter((b) => b.type === 'scratch_when_flag');
    const roots = flagStacks.length > 0 ? flagStacks : topBlocks;
    for (const root of roots) {
      runChain(root);
    }
    return {
      ok: true,
      x,
      y,
      direction,
      penDown,
      penSegments,
      sayHistory,
      variables: toNumericVars(),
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
      variables: toNumericVars(),
      executedSteps,
    };
  }
}
