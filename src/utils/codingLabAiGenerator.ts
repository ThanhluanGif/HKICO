import type { CourseSubject } from '../types/exam';
import {
  type BlocklyLabBlock,
  type BlocklyRunResult,
  type CodingLabExercise,
  executeBlocklyProgram,
  executePythonCode,
  executeScratchProgram,
  type LabCheckResult,
  type PythonRunResult,
  type ScratchLabBlock,
  type ScratchRunResult,
} from './codingLabEngine';

export type CodingLabDifficulty = 'Cơ bản' | 'Trung bình' | 'Nâng cao';

export interface CodingLabTopicOption {
  id: string;
  label: string;
  chapterId: string;
  description: string;
}

export const SUBJECT_CODING_TOPICS: Record<CourseSubject, CodingLabTopicOption[]> = {
  scratch: [
    {
      id: 'sc_coords',
      label: 'Tọa độ & Chuyển động',
      chapterId: 'sc_ch1',
      description: 'Di chuyển go to x/y, move steps và hướng nhân vật',
    },
    {
      id: 'sc_vars',
      label: 'Biến số & Hiển thị',
      chapterId: 'sc_ch2',
      description: 'Khởi tạo set, cộng dồn change và nói giá trị biến',
    },
    {
      id: 'sc_loops',
      label: 'Vòng lặp Repeat',
      chapterId: 'sc_ch3',
      description: 'Tích lũy biến và lặp chuyển động bằng repeat',
    },
    {
      id: 'sc_pen',
      label: 'Bút vẽ Pen & Đa giác',
      chapterId: 'sc_ch5',
      description: 'Vẽ hình vuông, tam giác, ngũ giác, lục giác đều',
    },
  ],
  blockly: [
    {
      id: 'blk_math',
      label: 'Phép toán & Chia dư (%)',
      chapterId: 'ch1',
      description: 'Biểu thức số học, chia lấy dư và cập nhật biến',
    },
    {
      id: 'blk_logic',
      label: 'Rẽ nhánh If / So sánh',
      chapterId: 'ch1',
      description: 'So sánh điều kiện >=, <=, == và cộng thưởng',
    },
    {
      id: 'blk_count',
      label: 'Vòng lặp Count With',
      chapterId: 'ch2',
      description: 'Tính tổng dãy số theo bước nhảy chẵn/lẻ/bội số',
    },
    {
      id: 'blk_algo',
      label: 'Tích lũy & Giai thừa',
      chapterId: 'ch3',
      description: 'Tính tích dãy số, giai thừa và lũy thừa bằng vòng lặp',
    },
  ],
  python: [
    {
      id: 'py_math',
      label: 'Toán tử // % và Biến',
      chapterId: 'py_ch1',
      description: 'Chia nguyên, chia dư, tính toán giá trị số nguyên',
    },
    {
      id: 'py_string',
      label: 'Chuỗi & Slicing',
      chapterId: 'py_ch2',
      description: 'Cắt chuỗi [:k], đảo ngược [::-1], upper/lower',
    },
    {
      id: 'py_branch',
      label: 'Rẽ nhánh if / elif / else',
      chapterId: 'py_ch3',
      description: 'Phân loại điểm, kiểm tra điều kiện nhiều nhánh',
    },
    {
      id: 'py_loop',
      label: 'Vòng lặp for + range()',
      chapterId: 'py_ch4',
      description: 'Lọc số chia hết, đếm và tính tổng theo điều kiện',
    },
    {
      id: 'py_func',
      label: 'Hàm & Đệ quy',
      chapterId: 'py_ch5',
      description: 'Định nghĩa def, đệ quy tổng/giai thừa/Fibonacci',
    },
  ],
};

export type SerializableCodingCheck =
  | { kind: 'scratch_x'; label: string; expected: number; tolerance?: number }
  | { kind: 'scratch_y'; label: string; expected: number; tolerance?: number }
  | { kind: 'scratch_var'; label: string; varName: string; expected: number }
  | { kind: 'scratch_say_last'; label: string; expected: string }
  | { kind: 'scratch_pen_count'; label: string; expected: number }
  | { kind: 'blockly_var'; label: string; varName: string; expected: number }
  | { kind: 'blockly_output'; label: string; index: number; expected: string }
  | { kind: 'python_output'; label: string; index: number; expected: string };

export interface GeneratedCodingExerciseDto {
  id: string;
  subject: CourseSubject;
  topicId: string;
  topicLabel: string;
  chapterId: string;
  title: string;
  difficulty: CodingLabDifficulty;
  goal: string;
  steps: string[];
  hints: string[];
  source: 'gemini' | 'synthesizer';
  createdAt: number;
  starterScratch?: ScratchLabBlock[];
  solutionScratch?: ScratchLabBlock[];
  starterBlockly?: BlocklyLabBlock[];
  solutionBlockly?: BlocklyLabBlock[];
  starterPython?: string;
  solutionPython?: string;
  checks: SerializableCodingCheck[];
}

export interface ExtendedCodingLabExercise extends CodingLabExercise {
  topicId: string;
  topicLabel: string;
  isAiGenerated?: boolean;
  aiSource?: 'gemini' | 'synthesizer';
}

export function resolveTopicForBuiltinExercise(ex: CodingLabExercise): {
  topicId: string;
  topicLabel: string;
} {
  const topics = SUBJECT_CODING_TOPICS[ex.subject];
  if (ex.subject === 'blockly') {
    if (ex.id === 'lab-blk-2') {
      return { topicId: 'blk_logic', topicLabel: 'Rẽ nhánh If / So sánh' };
    }
    if (ex.id === 'lab-blk-1') {
      return { topicId: 'blk_math', topicLabel: 'Phép toán & Chia dư (%)' };
    }
  }
  const byChap = topics.find((t) => t.chapterId === ex.chapterId);
  if (byChap) return { topicId: byChap.id, topicLabel: byChap.label };
  return {
    topicId: topics[topics.length - 1]?.id ?? 'general',
    topicLabel: topics[topics.length - 1]?.label ?? 'Tổng hợp',
  };
}

function runChecksOnScratch(
  res: ScratchRunResult,
  checks: SerializableCodingCheck[]
): LabCheckResult[] {
  return checks.map((c) => {
    switch (c.kind) {
      case 'scratch_x': {
        const tol = c.tolerance ?? 1.2;
        return {
          label: c.label,
          passed: Math.abs(res.x - c.expected) <= tol,
          detail: `Hiện tại x = ${res.x}`,
        };
      }
      case 'scratch_y': {
        const tol = c.tolerance ?? 1.2;
        return {
          label: c.label,
          passed: Math.abs(res.y - c.expected) <= tol,
          detail: `Hiện tại y = ${res.y}`,
        };
      }
      case 'scratch_var':
        return {
          label: c.label,
          passed: res.variables[c.varName] === c.expected,
          detail: `Hiện tại ${c.varName} = ${res.variables[c.varName] ?? 'chưa có'}`,
        };
      case 'scratch_say_last': {
        const actual = res.sayHistory[res.sayHistory.length - 1] ?? '';
        return {
          label: c.label,
          passed: actual === c.expected,
          detail: `Nhân vật nói: "${actual || 'chưa nói'}"`,
        };
      }
      case 'scratch_pen_count':
        return {
          label: c.label,
          passed: res.penSegments.length === c.expected,
          detail: `Số nét vẽ: ${res.penSegments.length}/${c.expected}`,
        };
      default:
        return { label: c.label, passed: false, detail: 'Kiểm tra không khớp môn Scratch.' };
    }
  });
}

function runChecksOnBlockly(
  res: BlocklyRunResult,
  checks: SerializableCodingCheck[]
): LabCheckResult[] {
  return checks.map((c) => {
    switch (c.kind) {
      case 'blockly_var':
        return {
          label: c.label,
          passed: res.variables[c.varName] === c.expected,
          detail: `Hiện tại ${c.varName} = ${res.variables[c.varName] ?? 'chưa có'}`,
        };
      case 'blockly_output': {
        const actual = res.outputs[c.index] ?? '';
        return {
          label: c.label,
          passed: actual === c.expected,
          detail: `Đầu ra dòng ${c.index + 1}: "${actual || 'trống'}"`,
        };
      }
      default:
        return { label: c.label, passed: false, detail: 'Kiểm tra không khớp môn Blockly.' };
    }
  });
}

function runChecksOnPython(
  res: PythonRunResult,
  checks: SerializableCodingCheck[]
): LabCheckResult[] {
  return checks.map((c) => {
    if (c.kind === 'python_output') {
      const actual = res.outputs[c.index] ?? '';
      return {
        label: c.label,
        passed: actual === c.expected,
        detail: `Dòng ${c.index + 1}: "${actual || 'trống'}"`,
      };
    }
    return { label: c.label, passed: false, detail: 'Kiểm tra không khớp môn Python.' };
  });
}

export function hydrateGeneratedExercise(
  dto: GeneratedCodingExerciseDto,
  displayNumber: number
): ExtendedCodingLabExercise {
  return {
    id: dto.id,
    subject: dto.subject,
    topicId: dto.topicId,
    topicLabel: dto.topicLabel,
    chapterId: dto.chapterId,
    number: displayNumber,
    title: dto.title,
    difficulty: dto.difficulty,
    goal: dto.goal,
    steps: dto.steps,
    hints: dto.hints,
    isAiGenerated: true,
    aiSource: dto.source,
    starterScratch: dto.starterScratch,
    solutionScratch: dto.solutionScratch,
    starterBlockly: dto.starterBlockly,
    solutionBlockly: dto.solutionBlockly,
    starterPython: dto.starterPython,
    solutionPython: dto.solutionPython,
    evaluateScratch:
      dto.subject === 'scratch'
        ? (res) => runChecksOnScratch(res, dto.checks)
        : undefined,
    evaluateBlockly:
      dto.subject === 'blockly'
        ? (res) => runChecksOnBlockly(res, dto.checks)
        : undefined,
    evaluatePython:
      dto.subject === 'python'
        ? (res) => runChecksOnPython(res, dto.checks)
        : undefined,
  };
}

/**
 * Verifies that a generated exercise DTO is structurally valid AND its own reference
 * solution passes 100% of checks in our deterministic runtime.
 */
export function verifyGeneratedExercise(dto: GeneratedCodingExerciseDto): boolean {
  if (
    !dto ||
    !dto.id ||
    !dto.title?.trim() ||
    !dto.goal?.trim() ||
    !Array.isArray(dto.steps) ||
    dto.steps.length === 0 ||
    !Array.isArray(dto.checks) ||
    dto.checks.length === 0
  ) {
    return false;
  }

  try {
    if (dto.subject === 'scratch') {
      if (!Array.isArray(dto.solutionScratch) || dto.solutionScratch.length === 0) return false;
      const res = executeScratchProgram(dto.solutionScratch);
      if (!res.ok) return false;
      const checks = runChecksOnScratch(res, dto.checks);
      return checks.length > 0 && checks.every((c) => c.passed);
    }
    if (dto.subject === 'blockly') {
      if (!Array.isArray(dto.solutionBlockly) || dto.solutionBlockly.length === 0) return false;
      const res = executeBlocklyProgram(dto.solutionBlockly);
      if (!res.ok) return false;
      const checks = runChecksOnBlockly(res, dto.checks);
      return checks.length > 0 && checks.every((c) => c.passed);
    }
    if (dto.subject === 'python') {
      if (!dto.solutionPython?.trim()) return false;
      const res = executePythonCode(dto.solutionPython);
      if (!res.ok) return false;
      const checks = runChecksOnPython(res, dto.checks);
      return checks.length > 0 && checks.every((c) => c.passed);
    }
  } catch {
    return false;
  }
  return false;
}

/* ============================================================================
   PARAMETRIC VERIFIED AI EXERCISE SYNTHESIZER (GUARANTEED 100% SOLVABLE)
   ============================================================================ */

function createRng(seed: number): () => number {
  let s = (seed >>> 0) || 123456789;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pick<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length) % items.length];
}

export interface SynthesizeExercisesParams {
  subject: CourseSubject;
  topicId?: string;
  difficulty?: CodingLabDifficulty | 'all';
  count?: number;
  seed?: number;
  customPrompt?: string;
}

function buildScratchGenerated(
  topicId: string,
  difficulty: CodingLabDifficulty,
  rng: () => number,
  uid: string
): GeneratedCodingExerciseDto {
  const now = Date.now();
  const topic =
    SUBJECT_CODING_TOPICS.scratch.find((t) => t.id === topicId) ??
    SUBJECT_CODING_TOPICS.scratch[0];

  if (topic.id === 'sc_coords') {
    const startY = pick(rng, [-40, -20, 20, 40, 60]);
    const steps = pick(rng, [50, 70, 80, 90, 110]);
    const startX = pick(rng, [-30, -20, 0, 10]);
    const targetX = startX + steps;
    return {
      id: uid,
      subject: 'scratch',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Di chuyển nhân vật tới tọa độ (${targetX}, ${startY})`,
      difficulty,
      goal: `Đặt nhân vật ở (${startX}, ${startY}) rồi đi thẳng sang phải ${steps} bước để dừng đúng tại (${targetX}, ${startY}).`,
      steps: [
        `Chỉnh khối "go to x: ${startX} y: ${startY}" để đặt vị trí xuất phát.`,
        `Đặt khối "move ${steps} steps" (hướng mặc định 90° sang phải).`,
        'Bấm "Chạy Cờ Xanh" và đối chiếu tọa độ x, y trên sân khấu.',
      ],
      hints: [
        `Từ x = ${startX} đi sang phải ${steps} bước sẽ tới x = ${startX} + ${steps} = ${targetX}.`,
      ],
      source: 'synthesizer',
      createdAt: now,
      starterScratch: [
        { id: `${uid}-s1`, type: 'go_to', x: startX, y: 0 },
        { id: `${uid}-s2`, type: 'move', steps: 20 },
      ],
      solutionScratch: [
        { id: `${uid}-sol1`, type: 'go_to', x: startX, y: startY },
        { id: `${uid}-sol2`, type: 'move', steps },
      ],
      checks: [
        { kind: 'scratch_x', label: `Tọa độ ngang x = ${targetX}`, expected: targetX },
        { kind: 'scratch_y', label: `Tọa độ dọc y = ${startY}`, expected: startY },
      ],
    };
  }

  if (topic.id === 'sc_vars') {
    const initVal = pick(rng, [8, 12, 15, 20, 25]);
    const delta = pick(rng, [7, 9, 14, 18, 22]);
    const expected = initVal + delta;
    const varName = pick(rng, ['diem', 'xu', 'score']);
    return {
      id: uid,
      subject: 'scratch',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Cập nhật biến ${varName} đạt ${expected} & nói kết quả`,
      difficulty,
      goal: `Khởi tạo biến ${varName} = ${initVal}, tăng thêm ${delta} rồi cho nhân vật nói ra ${expected}.`,
      steps: [
        `Đặt khối "set ${varName} to ${initVal}".`,
        `Kéo thêm khối "change ${varName} by ${delta}" từ nhóm Biến số.`,
        `Gắn khối "say" hiển thị biến ${varName} ở cuối.`,
      ],
      hints: [`${initVal} + ${delta} = ${expected}. Nhớ dùng khối change để cộng thêm.`],
      source: 'synthesizer',
      createdAt: now,
      starterScratch: [
        { id: `${uid}-s1`, type: 'set_var', varName, value: initVal },
        { id: `${uid}-s2`, type: 'say', text: varName },
      ],
      solutionScratch: [
        { id: `${uid}-sol1`, type: 'set_var', varName, value: initVal },
        { id: `${uid}-sol2`, type: 'change_var', varName, value: delta },
        { id: `${uid}-sol3`, type: 'say', text: varName },
      ],
      checks: [
        {
          kind: 'scratch_var',
          label: `Giá trị biến ${varName} = ${expected}`,
          varName,
          expected,
        },
        {
          kind: 'scratch_say_last',
          label: `Nhân vật nói đúng "${expected}"`,
          expected: String(expected),
        },
      ],
    };
  }

  if (topic.id === 'sc_loops') {
    const startVal = pick(rng, [2, 4, 6, 10]);
    const times = pick(rng, [3, 5, 6, 7]);
    const step = pick(rng, [2, 4, 5]);
    const expected = startVal + times * step;
    return {
      id: uid,
      subject: 'scratch',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Vòng lặp Repeat ${times} lần cộng dồn ${step}`,
      difficulty,
      goal: `Khởi tạo tong = ${startVal}, lặp lại ${times} lần mỗi lần cộng ${step} để đạt ${expected} và nói ra.`,
      steps: [
        `Đặt biến tong = ${startVal}.`,
        `Chỉnh vòng lặp repeat ${times} lần với khối bên trong "change tong by ${step}".`,
        `Giữ khối "say tong" ngay dưới vòng lặp rồi chạy kiểm tra.`,
      ],
      hints: [`Kết quả: ${startVal} + ${times} × ${step} = ${expected}.`],
      source: 'synthesizer',
      createdAt: now,
      starterScratch: [
        { id: `${uid}-s1`, type: 'set_var', varName: 'tong', value: startVal },
        {
          id: `${uid}-s2`,
          type: 'repeat',
          times: 2,
          children: [{ id: `${uid}-s3`, type: 'change_var', varName: 'tong', value: step }],
        },
        { id: `${uid}-s4`, type: 'say', text: 'tong' },
      ],
      solutionScratch: [
        { id: `${uid}-sol1`, type: 'set_var', varName: 'tong', value: startVal },
        {
          id: `${uid}-sol2`,
          type: 'repeat',
          times,
          children: [{ id: `${uid}-sol3`, type: 'change_var', varName: 'tong', value: step }],
        },
        { id: `${uid}-sol4`, type: 'say', text: 'tong' },
      ],
      checks: [
        { kind: 'scratch_var', label: `Biến tong = ${expected}`, varName: 'tong', expected },
        {
          kind: 'scratch_say_last',
          label: `Nhân vật nói "${expected}"`,
          expected: String(expected),
        },
      ],
    };
  }

  // sc_pen: regular polygons (triangle 3, square 4, pentagon 5, hexagon 6, octagon 8)
  const poly = pick(rng, [
    { name: 'tam giác đều', sides: 3, deg: 120, len: 80, sx: -40, sy: 30 },
    { name: 'hình vuông', sides: 4, deg: 90, len: 70, sx: -35, sy: 35 },
    { name: 'ngũ giác đều', sides: 5, deg: 72, len: 55, sx: -28, sy: 40 },
    { name: 'lục giác đều', sides: 6, deg: 60, len: 45, sx: -22, sy: 42 },
  ]);
  return {
    id: uid,
    subject: 'scratch',
    topicId: topic.id,
    topicLabel: topic.label,
    chapterId: topic.chapterId,
    title: `Bút vẽ Pen: Vẽ ${poly.name} (${poly.sides} cạnh)`,
    difficulty,
    goal: `Đưa nhân vật tới (${poly.sx}, ${poly.sy}), hạ bút (pen down) và vẽ ${poly.name} cạnh ${poly.len} bước khép kín.`,
    steps: [
      `Đặt nhân vật ở (${poly.sx}, ${poly.sy}) và hạ bút "pen down".`,
      `Đặt vòng lặp "repeat ${poly.sides}" chứa "move ${poly.len} steps" và "turn ↻ ${poly.deg} degrees".`,
      'Chạy Cờ Xanh để quan sát đa giác khép kín trên sân khấu.',
    ],
    hints: [`Góc xoay ngoài đa giác ${poly.sides} cạnh = 360 ÷ ${poly.sides} = ${poly.deg}°.`],
    source: 'synthesizer',
    createdAt: now,
    starterScratch: [
      { id: `${uid}-s1`, type: 'go_to', x: poly.sx, y: poly.sy },
      { id: `${uid}-s2`, type: 'pen_down' },
      {
        id: `${uid}-s3`,
        type: 'repeat',
        times: poly.sides,
        children: [
          { id: `${uid}-s4`, type: 'move', steps: poly.len },
          { id: `${uid}-s5`, type: 'turn_right', degrees: 90 },
        ],
      },
    ],
    solutionScratch: [
      { id: `${uid}-sol1`, type: 'go_to', x: poly.sx, y: poly.sy },
      { id: `${uid}-sol2`, type: 'pen_down' },
      {
        id: `${uid}-sol3`,
        type: 'repeat',
        times: poly.sides,
        children: [
          { id: `${uid}-sol4`, type: 'move', steps: poly.len },
          { id: `${uid}-sol5`, type: 'turn_right', degrees: poly.deg },
        ],
      },
    ],
    checks: [
      {
        kind: 'scratch_pen_count',
        label: `Vẽ đủ ${poly.sides} cạnh bút vẽ`,
        expected: poly.sides,
      },
      {
        kind: 'scratch_x',
        label: `Khép kín về x = ${poly.sx}`,
        expected: poly.sx,
        tolerance: 2,
      },
      {
        kind: 'scratch_y',
        label: `Khép kín về y = ${poly.sy}`,
        expected: poly.sy,
        tolerance: 2,
      },
    ],
  };
}

function buildBlocklyGenerated(
  topicId: string,
  difficulty: CodingLabDifficulty,
  rng: () => number,
  uid: string
): GeneratedCodingExerciseDto {
  const now = Date.now();
  const topic =
    SUBJECT_CODING_TOPICS.blockly.find((t) => t.id === topicId) ??
    SUBJECT_CODING_TOPICS.blockly[0];

  if (topic.id === 'blk_math') {
    const dividend = pick(rng, [23, 29, 34, 41, 47, 53]);
    const divisor = pick(rng, [4, 5, 6, 7]);
    const rem = dividend % divisor;
    return {
      id: uid,
      subject: 'blockly',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Tính số dư ${dividend} chia ${divisor} và in kết quả`,
      difficulty,
      goal: `Dùng khối remainder of (chia lấy dư) gán biến r = ${dividend} % ${divisor}, sau đó in r (${rem}).`,
      steps: [
        `Sửa 2 ô số trong khối remainder of thành ${dividend} và ${divisor}.`,
        'Kiểm tra khối print in đúng biến r.',
        'Bấm "Chạy & Kiểm tra" và đối chiếu mã JavaScript / Python sinh tự động.',
      ],
      hints: [`${dividend} = ${divisor} × ${Math.floor(dividend / divisor)} + ${rem}, vậy số dư là ${rem}.`],
      source: 'synthesizer',
      createdAt: now,
      starterBlockly: [
        { id: `${uid}-b1`, type: 'set_var', varName: 'r', expr: `${dividend} % 2` },
        { id: `${uid}-b2`, type: 'print', expr: 'r' },
      ],
      solutionBlockly: [
        { id: `${uid}-sol1`, type: 'set_var', varName: 'r', expr: `${dividend} % ${divisor}` },
        { id: `${uid}-sol2`, type: 'print', expr: 'r' },
      ],
      checks: [
        { kind: 'blockly_var', label: `Biến r = ${rem}`, varName: 'r', expected: rem },
        { kind: 'blockly_output', label: `In ra đúng "${rem}"`, index: 0, expected: String(rem) },
      ],
    };
  }

  if (topic.id === 'blk_logic') {
    const score = pick(rng, [76, 82, 88, 92]);
    const threshold = pick(rng, [70, 75, 80]);
    const bonus = pick(rng, [15, 20, 25]);
    return {
      id: uid,
      subject: 'blockly',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Rẽ nhánh If: Thưởng ${bonus} điểm khi đạt từ ${threshold}`,
      difficulty,
      goal: `Cho diem = ${score}, thuong = 0. Nếu diem >= ${threshold} thì cộng ${bonus} vào thuong và in ra ${bonus}.`,
      steps: [
        `Giữ diem = ${score} và thuong = 0.`,
        `Đổi phép so sánh trong khối if thành ">=" và ngưỡng là ${threshold}.`,
        `Đặt lượng cộng trong khối change thuong by thành ${bonus}, rồi bấm Chạy.`,
      ],
      hints: [`Vì ${score} >= ${threshold} là đúng nên khối bên trong if sẽ chạy và thuong = ${bonus}.`],
      source: 'synthesizer',
      createdAt: now,
      starterBlockly: [
        { id: `${uid}-b1`, type: 'set_var', varName: 'diem', expr: String(score) },
        { id: `${uid}-b2`, type: 'set_var', varName: 'thuong', expr: '0' },
        {
          id: `${uid}-b3`,
          type: 'if_compare',
          varName: 'diem',
          op: '<',
          compareValue: threshold,
          children: [{ id: `${uid}-b4`, type: 'change_var', varName: 'thuong', expr: '5' }],
        },
        { id: `${uid}-b5`, type: 'print', expr: 'thuong' },
      ],
      solutionBlockly: [
        { id: `${uid}-sol1`, type: 'set_var', varName: 'diem', expr: String(score) },
        { id: `${uid}-sol2`, type: 'set_var', varName: 'thuong', expr: '0' },
        {
          id: `${uid}-sol3`,
          type: 'if_compare',
          varName: 'diem',
          op: '>=',
          compareValue: threshold,
          children: [
            { id: `${uid}-sol4`, type: 'change_var', varName: 'thuong', expr: String(bonus) },
          ],
        },
        { id: `${uid}-sol5`, type: 'print', expr: 'thuong' },
      ],
      checks: [
        { kind: 'blockly_var', label: `Biến thuong = ${bonus}`, varName: 'thuong', expected: bonus },
        {
          kind: 'blockly_output',
          label: `In ra đúng "${bonus}"`,
          index: 0,
          expected: String(bonus),
        },
      ],
    };
  }

  if (topic.id === 'blk_count') {
    const cfg = pick(rng, [
      { from: 1, to: 9, by: 2, label: 'các số lẻ từ 1 đến 9' },
      { from: 3, to: 15, by: 3, label: 'bội số của 3 từ 3 đến 15' },
      { from: 2, to: 12, by: 2, label: 'các số chẵn từ 2 đến 12' },
      { from: 5, to: 20, by: 5, label: 'bội số của 5 từ 5 đến 20' },
    ]);
    let expected = 0;
    for (let i = cfg.from; i <= cfg.to; i += cfg.by) expected += i;
    return {
      id: uid,
      subject: 'blockly',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Count With: Tính tổng ${cfg.label}`,
      difficulty,
      goal: `Dùng count with i from ${cfg.from} to ${cfg.to} by ${cfg.by} để cộng dồn vào tong (kết quả ${expected}) và in ra.`,
      steps: [
        'Khởi tạo tong = 0.',
        `Sửa tham số vòng lặp count with: from = ${cfg.from}, to = ${cfg.to}, by = ${cfg.by}.`,
        `Kiểm tra khối change tong by i nằm bên trong vòng lặp, in tong ở ngoài.`,
      ],
      hints: [`Các giá trị i lần lượt được cộng vào tong sẽ cho tổng đúng bằng ${expected}.`],
      source: 'synthesizer',
      createdAt: now,
      starterBlockly: [
        { id: `${uid}-b1`, type: 'set_var', varName: 'tong', expr: '0' },
        {
          id: `${uid}-b2`,
          type: 'count_loop',
          loopVar: 'i',
          from: 1,
          to: 5,
          by: 1,
          children: [{ id: `${uid}-b3`, type: 'change_var', varName: 'tong', expr: 'i' }],
        },
        { id: `${uid}-b4`, type: 'print', expr: 'tong' },
      ],
      solutionBlockly: [
        { id: `${uid}-sol1`, type: 'set_var', varName: 'tong', expr: '0' },
        {
          id: `${uid}-sol2`,
          type: 'count_loop',
          loopVar: 'i',
          from: cfg.from,
          to: cfg.to,
          by: cfg.by,
          children: [{ id: `${uid}-sol3`, type: 'change_var', varName: 'tong', expr: 'i' }],
        },
        { id: `${uid}-sol4`, type: 'print', expr: 'tong' },
      ],
      checks: [
        { kind: 'blockly_var', label: `Tổng tong = ${expected}`, varName: 'tong', expected },
        {
          kind: 'blockly_output',
          label: `In ra "${expected}"`,
          index: 0,
          expected: String(expected),
        },
      ],
    };
  }

  // blk_algo: factorial or power accumulation
  const n = pick(rng, [4, 6]);
  let fact = 1;
  for (let i = 1; i <= n; i += 1) fact *= i;
  return {
    id: uid,
    subject: 'blockly',
    topicId: topic.id,
    topicLabel: topic.label,
    chapterId: topic.chapterId,
    title: `Vòng lặp tính giai thừa ${n}! = ${fact}`,
    difficulty,
    goal: `Khởi tạo kq = 1, lặp i từ 1 đến ${n} với phép nhân kq = kq * i và in kết quả ${fact}.`,
    steps: [
      'Đặt biến kq = 1 (phép nhân phải bắt đầu từ 1).',
      `Chỉnh vòng lặp count with i from 1 to ${n} by 1.`,
      'Bên trong vòng lặp dùng khối set kq to (kq × i), sau đó in kq.',
    ],
    hints: [`${n}! = 1 × 2 × ... × ${n} = ${fact}.`],
    source: 'synthesizer',
    createdAt: now,
    starterBlockly: [
      { id: `${uid}-b1`, type: 'set_var', varName: 'kq', expr: '1' },
      {
        id: `${uid}-b2`,
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: 3,
        by: 1,
        children: [{ id: `${uid}-b3`, type: 'set_var', varName: 'kq', expr: 'kq * i' }],
      },
      { id: `${uid}-b4`, type: 'print', expr: 'kq' },
    ],
    solutionBlockly: [
      { id: `${uid}-sol1`, type: 'set_var', varName: 'kq', expr: '1' },
      {
        id: `${uid}-sol2`,
        type: 'count_loop',
        loopVar: 'i',
        from: 1,
        to: n,
        by: 1,
        children: [{ id: `${uid}-sol3`, type: 'set_var', varName: 'kq', expr: 'kq * i' }],
      },
      { id: `${uid}-sol4`, type: 'print', expr: 'kq' },
    ],
    checks: [
      { kind: 'blockly_var', label: `Giai thừa kq = ${fact}`, varName: 'kq', expected: fact },
      { kind: 'blockly_output', label: `In ra "${fact}"`, index: 0, expected: String(fact) },
    ],
  };
}

function buildPythonGenerated(
  topicId: string,
  difficulty: CodingLabDifficulty,
  rng: () => number,
  uid: string
): GeneratedCodingExerciseDto {
  const now = Date.now();
  const topic =
    SUBJECT_CODING_TOPICS.python.find((t) => t.id === topicId) ??
    SUBJECT_CODING_TOPICS.python[0];

  if (topic.id === 'py_math') {
    const n = pick(rng, [37, 43, 52, 65, 74]);
    const k = pick(rng, [5, 6, 7, 8]);
    const q = Math.floor(n / k);
    const r = n % k;
    return {
      id: uid,
      subject: 'python',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Tính thương nguyên & số dư của ${n} chia ${k}`,
      difficulty,
      goal: `Với n = ${n}, tính q = n // ${k} và r = n % ${k}, sau đó in q ở dòng 1 và r ở dòng 2.`,
      steps: [
        `Tính thương nguyên q = n // ${k}.`,
        `Tính số dư r = n % ${k}.`,
        'In lần lượt q và r rồi nhấn Ctrl/Cmd + Enter để chấm.',
      ],
      hints: [`${n} // ${k} = ${q} và ${n} % ${k} = ${r}.`],
      source: 'synthesizer',
      createdAt: now,
      starterPython: `n = ${n}\nq = 0\nr = 0\nprint(q)\nprint(r)\n`,
      solutionPython: `n = ${n}\nq = n // ${k}\nr = n % ${k}\nprint(q)\nprint(r)\n`,
      checks: [
        { kind: 'python_output', label: `Dòng 1 in thương nguyên ${q}`, index: 0, expected: String(q) },
        { kind: 'python_output', label: `Dòng 2 in số dư ${r}`, index: 1, expected: String(r) },
      ],
    };
  }

  if (topic.id === 'py_string') {
    const sample = pick(rng, [
      { word: 'OLYMPIAD', k: 4 },
      { word: 'STEAMLAB', k: 5 },
      { word: 'PYTH0N26', k: 6 },
    ]);
    const prefix = sample.word.slice(0, sample.k);
    const reversed = sample.word.split('').reverse().join('');
    return {
      id: uid,
      subject: 'python',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Slicing chuỗi "${sample.word}"`,
      difficulty,
      goal: `Cho s = "${sample.word}", in ${sample.k} ký tự đầu ("${prefix}") ở dòng 1 và chuỗi đảo ngược ("${reversed}") ở dòng 2.`,
      steps: [
        `Dùng s[:${sample.k}] để cắt ${sample.k} ký tự đầu.`,
        'Dùng s[::-1] để đảo ngược toàn bộ chuỗi.',
        'In 2 kết quả trên 2 dòng riêng biệt.',
      ],
      hints: [`Cú pháp: print(s[:${sample.k}]) và print(s[::-1]).`],
      source: 'synthesizer',
      createdAt: now,
      starterPython: `s = "${sample.word}"\nprint(s[:2])\nprint(s)\n`,
      solutionPython: `s = "${sample.word}"\nprint(s[:${sample.k}])\nprint(s[::-1])\n`,
      checks: [
        { kind: 'python_output', label: `Dòng 1 in "${prefix}"`, index: 0, expected: prefix },
        { kind: 'python_output', label: `Dòng 2 in "${reversed}"`, index: 1, expected: reversed },
      ],
    };
  }

  if (topic.id === 'py_branch') {
    const hi = pick(rng, [80, 85, 90]);
    const mid = hi - 20;
    const test1 = hi + 4;
    const test2 = mid + 5;
    return {
      id: uid,
      subject: 'python',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Phân loại hạng điểm (>= ${hi} / >= ${mid})`,
      difficulty,
      goal: `Viết hàm rank(p): >= ${hi} trả về "A", >= ${mid} trả về "B", ngược lại trả về "C". In rank(${test1}) và rank(${test2}).`,
      steps: [
        `Kiểm tra nhánh if p >= ${hi}: return "A".`,
        `Thêm nhánh elif p >= ${mid}: return "B".`,
        'Trả về "C" ở nhánh else và chạy kiểm tra.',
      ],
      hints: ['Luôn đặt điều kiện lớn hơn ở trên để tránh rơi nhầm nhánh.'],
      source: 'synthesizer',
      createdAt: now,
      starterPython: `def rank(p):\n    if p >= ${hi}:\n        return "A"\n    # Bổ sung elif và else\n    return "C"\n\nprint(rank(${test1}))\nprint(rank(${test2}))\n`,
      solutionPython: `def rank(p):\n    if p >= ${hi}:\n        return "A"\n    elif p >= ${mid}:\n        return "B"\n    else:\n        return "C"\n\nprint(rank(${test1}))\nprint(rank(${test2}))\n`,
      checks: [
        { kind: 'python_output', label: `rank(${test1}) -> "A"`, index: 0, expected: 'A' },
        { kind: 'python_output', label: `rank(${test2}) -> "B"`, index: 1, expected: 'B' },
      ],
    };
  }

  if (topic.id === 'py_loop') {
    const limit = pick(rng, [15, 25, 30]);
    const div = pick(rng, [4, 5]);
    let expected = 0;
    for (let i = 1; i <= limit; i += 1) {
      if (i % div === 0) expected += i;
    }
    return {
      id: uid,
      subject: 'python',
      topicId: topic.id,
      topicLabel: topic.label,
      chapterId: topic.chapterId,
      title: `Tính tổng số chia hết cho ${div} trong 1..${limit}`,
      difficulty,
      goal: `Dùng for i in range(1, ${limit + 1}) để cộng các số chia hết cho ${div} vào total (kết quả ${expected}) và in ra.`,
      steps: [
        'Khởi tạo total = 0.',
        `Duyệt i trong range(1, ${limit + 1}), kiểm tra if i % ${div} == 0 thì total += i.`,
        `In total để nhận đúng ${expected}.`,
      ],
      hints: [`range(1, ${limit + 1}) duyệt đủ các số từ 1 đến ${limit}.`],
      source: 'synthesizer',
      createdAt: now,
      starterPython: `total = 0\nfor i in range(1, ${limit + 1}):\n    pass\nprint(total)\n`,
      solutionPython: `total = 0\nfor i in range(1, ${limit + 1}):\n    if i % ${div} == 0:\n        total += i\nprint(total)\n`,
      checks: [
        {
          kind: 'python_output',
          label: `In đúng tổng ${expected}`,
          index: 0,
          expected: String(expected),
        },
      ],
    };
  }

  // py_func: recursive sum 1..n or factorial
  const n = pick(rng, [6, 8, 9]);
  const expected = (n * (n + 1)) / 2;
  return {
    id: uid,
    subject: 'python',
    topicId: topic.id,
    topicLabel: topic.label,
    chapterId: topic.chapterId,
    title: `Hàm đệ quy tính tổng 1 + 2 + ... + ${n}`,
    difficulty,
    goal: `Hoàn thiện hàm đệ quy tong_n(n) trả về tổng từ 1 đến n, sau đó in tong_n(${n}) = ${expected}.`,
    steps: [
      'Đặt điều kiện dừng: if n <= 1: return n.',
      'Trả về lời gọi đệ quy: return n + tong_n(n - 1).',
      `In tong_n(${n}) để kiểm tra kết quả ${expected}.`,
    ],
    hints: [`tong_n(${n}) = ${n} + tong_n(${n - 1}) = ${expected}.`],
    source: 'synthesizer',
    createdAt: now,
    starterPython: `def tong_n(n):\n    if n <= 1:\n        return n\n    return 0\n\nprint(tong_n(${n}))\n`,
    solutionPython: `def tong_n(n):\n    if n <= 1:\n        return n\n    return n + tong_n(n - 1)\n\nprint(tong_n(${n}))\n`,
    checks: [
      {
        kind: 'python_output',
        label: `tong_n(${n}) trả về đúng ${expected}`,
        index: 0,
        expected: String(expected),
      },
    ],
  };
}

export function synthesizeParametricExercises(
  params: SynthesizeExercisesParams
): GeneratedCodingExerciseDto[] {
  const count = Math.max(1, Math.min(3, Math.floor(params.count ?? 2)));
  const topics = SUBJECT_CODING_TOPICS[params.subject];
  const baseSeed = params.seed ?? Date.now();
  const rng = createRng(baseSeed);
  const diffPool: CodingLabDifficulty[] = ['Cơ bản', 'Trung bình', 'Nâng cao'];
  const out: GeneratedCodingExerciseDto[] = [];
  const seenTitles = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    const topicId =
      params.topicId && params.topicId !== 'all'
        ? params.topicId
        : topics[(i + Math.floor(rng() * topics.length)) % topics.length].id;
    const diff: CodingLabDifficulty =
      params.difficulty && params.difficulty !== 'all'
        ? params.difficulty
        : diffPool[i % diffPool.length];

    let candidate: GeneratedCodingExerciseDto | null = null;
    for (let attempt = 0; attempt < 6; attempt += 1) {
      const uid = `ai-${params.subject}-${(baseSeed + i * 97 + attempt * 13).toString(36)}`;
      const built =
        params.subject === 'scratch'
          ? buildScratchGenerated(topicId, diff, rng, uid)
          : params.subject === 'blockly'
          ? buildBlocklyGenerated(topicId, diff, rng, uid)
          : buildPythonGenerated(topicId, diff, rng, uid);

      if (verifyGeneratedExercise(built) && !seenTitles.has(built.title)) {
        candidate = built;
        seenTitles.add(built.title);
        break;
      }
      if (!candidate && verifyGeneratedExercise(built)) {
        candidate = built;
      }
    }
    if (candidate) out.push(candidate);
  }

  return out;
}

/* ============================================================================
   LOCAL STORAGE PERSISTENCE FOR AI-GENERATED PRACTICE EXERCISES
   ============================================================================ */

const AI_EXERCISES_KEY_PREFIX = 'hkico_ai_coding_exercises_v1_';

export function loadSavedAiExercises(
  userScope: string,
  subject: CourseSubject
): GeneratedCodingExerciseDto[] {
  try {
    const raw = localStorage.getItem(`${AI_EXERCISES_KEY_PREFIX}${userScope || 'guest'}_${subject}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is GeneratedCodingExerciseDto =>
        Boolean(item) && typeof item === 'object' && verifyGeneratedExercise(item)
    );
  } catch {
    return [];
  }
}

export function saveAiExercises(
  userScope: string,
  subject: CourseSubject,
  items: GeneratedCodingExerciseDto[]
): void {
  try {
    localStorage.setItem(
      `${AI_EXERCISES_KEY_PREFIX}${userScope || 'guest'}_${subject}`,
      JSON.stringify(items.slice(0, 30))
    );
  } catch {
    // Ignore storage quota errors
  }
}
