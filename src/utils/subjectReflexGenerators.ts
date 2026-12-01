import { EXAM_FIGURE_MANIFEST } from '../data/examFigureManifest';
import {
  BLOCKLY_CURRICULUM_QUESTION_META,
  BLOCKLY_CURRICULUM_QUESTIONS,
  BlocklyChapterId,
} from '../data/blocklyCurriculum';
import {
  PYTHON_GENERATED_EXAM_ID,
  SCRATCH_CURRICULUM_QUESTIONS,
  SCRATCH_GENERATED_EXAM_ID,
} from '../data/curriculumLibrary';
import {
  BlockVisualNode,
  CourseSubject,
  ExamAttempt,
  ExamOption,
  ExamPaper,
  OptionLetter,
  Question,
  TopicCategory,
} from '../types/exam';
import {
  renderBlockStacksToSvgDataUrl,
  renderCodeToExamSheetSvgDataUrl,
  renderQuestionVisualToAuthenticImageUrl,
} from './authenticBlockImageRenderer';
import {
  BlueprintId,
  createSeededRng,
  CustomExamScoringConfig,
  DifficultyDistribution,
  DifficultyPresetId,
  generateBlocklyReflexExam,
  GeneratedReflexExamResult,
  HKICO_BLUEPRINTS,
  normalizeDifficultyDistribution,
} from './examMixerAndGenerator';

export type ReflexSourceMode = 'real_images_only' | 'hybrid_real_images' | 'pure_variants';

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickOne<T>(rng: () => number, items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

const LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

function makeNumericOptions(
  correctVal: number,
  distractors: number[],
  rng: () => number,
  suffix = ''
): { options: ExamOption[]; correctAnswer: OptionLetter } {
  const unique = new Set<number>([correctVal]);
  for (const d of distractors) {
    if (Number.isFinite(d) && d !== correctVal) unique.add(d);
    if (unique.size >= 4) break;
  }
  let bump = 1;
  while (unique.size < 4) {
    unique.add(correctVal + bump);
    if (unique.size < 4) unique.add(correctVal - bump);
    bump += 2;
  }
  const vals = shuffleWithRng(Array.from(unique).slice(0, 4), rng);
  const options: ExamOption[] = vals.map((v, i) => ({
    letter: LETTERS[i],
    text: `${v}${suffix}`,
  }));
  const idx = vals.indexOf(correctVal);
  return { options, correctAnswer: LETTERS[Math.max(0, idx)] };
}

function makeTextOptions(
  correctText: string,
  distractors: string[],
  rng: () => number
): { options: ExamOption[]; correctAnswer: OptionLetter } {
  const unique: string[] = [correctText];
  for (const d of distractors) {
    if (d && !unique.includes(d)) unique.push(d);
    if (unique.length >= 4) break;
  }
  while (unique.length < 4) {
    unique.push(`Không xác định (${unique.length})`);
  }
  const vals = shuffleWithRng(unique.slice(0, 4), rng);
  const options: ExamOption[] = vals.map((t, i) => ({
    letter: LETTERS[i],
    text: t,
  }));
  const idx = vals.indexOf(correctText);
  return { options, correctAnswer: LETTERS[Math.max(0, idx)] };
}

interface GenericReflexFamily {
  id: string;
  topic: TopicCategory;
  difficulty: Question['difficulty'];
  build: (ctx: { rng: () => number; seed: number; index: number }) => Question;
}

// ============================================================================
// AUTHENTIC SCRATCH 3.0 REFLEX GENERATORS (Rendered as crisp Scratch 3.0 SVGs)
// ============================================================================

function scratchHatFlag(): BlockVisualNode {
  return {
    color: 'scratch_events',
    shape: 'hat',
    parts: [{ type: 'label', text: 'when ⚑ clicked' }],
  };
}

function withScratchAuthenticImage(
  q: Omit<Question, 'figureUrls'>,
  stacks: BlockVisualNode[][],
  caption?: string
): Question {
  const imgUrl = renderBlockStacksToSvgDataUrl(stacks, {
    caption: caption ?? 'Scratch 3.0 · Đề phản xạ HKICO',
    theme: 'scratch',
  });
  return {
    ...q,
    figureUrls: [imgUrl],
  };
}

const SCRATCH_REFLEX_FAMILIES: GenericReflexFamily[] = [
  {
    id: 'sc_var_change',
    topic: 'variables',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const start = randInt(rng, 4, 18);
      const delta1 = randInt(rng, 3, 12);
      const delta2 = -randInt(rng, 2, 9);
      const ans = start + delta1 + delta2;
      const varName = pickOne(rng, ['score', 'points', 'number of days', 'coins']);
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'set' },
              { type: 'var', text: varName },
              { type: 'label', text: 'to' },
              { type: 'num', text: String(start) },
            ],
          },
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'change' },
              { type: 'var', text: varName },
              { type: 'label', text: 'by' },
              { type: 'num', text: String(delta1) },
            ],
          },
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'change' },
              { type: 'var', text: varName },
              { type: 'label', text: 'by' },
              { type: 'num', text: String(delta2) },
            ],
          },
          {
            color: 'scratch_looks',
            parts: [
              { type: 'label', text: 'say' },
              { type: 'var', text: varName },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [start + delta1 - delta2, delta2, start + delta1],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'variables',
          difficulty: 'basic',
          prompt: `Quan sát đoạn lệnh Scratch trong hình. Khi bấm Cờ xanh, nhân vật sẽ nói (say) giá trị nào của biến "${varName}"?`,
          options,
          correctAnswer,
          explanationVi: `Khởi tạo ${varName} = ${start}. Sau đó cộng ${delta1} được ${start + delta1}, rồi cộng (${delta2}) được ${ans}.`,
          commonMistakeVi: `Nhầm dấu âm của khối change by ${delta2} hoặc nhầm change thành set.`,
        },
        stacks
      );
    },
  },
  {
    id: 'sc_xy_motion',
    topic: 'blockly_core',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const x0 = randInt(rng, -8, 8) * 10;
      const y0 = randInt(rng, -6, 6) * 10;
      const dx = randInt(rng, 2, 7) * 10;
      const dy = pickOne(rng, [-40, -30, -20, 20, 30, 40]);
      const fx = x0 + dx;
      const fy = y0 + dy;
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_motion',
            parts: [
              { type: 'label', text: 'go to x:' },
              { type: 'num', text: String(x0) },
              { type: 'label', text: 'y:' },
              { type: 'num', text: String(y0) },
            ],
          },
          {
            color: 'scratch_motion',
            parts: [
              { type: 'label', text: 'point in direction' },
              { type: 'num', text: '90' },
            ],
          },
          {
            color: 'scratch_motion',
            parts: [
              { type: 'label', text: 'move' },
              { type: 'num', text: String(dx) },
              { type: 'label', text: 'steps' },
            ],
          },
          {
            color: 'scratch_motion',
            parts: [
              { type: 'label', text: 'change y by' },
              { type: 'num', text: String(dy) },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeTextOptions(
        `(${fx}, ${fy})`,
        [`(${x0 - dx}, ${fy})`, `(${fx}, ${y0 - dy})`, `(${dx}, ${dy})`],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'blockly_core',
          difficulty: 'basic',
          prompt:
            'Sau khi bấm Cờ xanh và chạy hết các khối chuyển động trong hình, tọa độ (x, y) cuối cùng của nhân vật trên sân khấu Scratch là bao nhiêu?',
          options,
          correctAnswer,
          explanationVi: `Nhân vật bắt đầu tại (${x0}, ${y0}), hướng 90° (sang phải). Lệnh move ${dx} steps cộng ${dx} vào x → x = ${fx}. Lệnh change y by ${dy} cập nhật y = ${y0} + (${dy}) = ${fy}.`,
          commonMistakeVi: 'Cộng nhầm bước move vào trục y hoặc quên cộng vào tọa độ ban đầu.',
        },
        stacks
      );
    },
  },
  {
    id: 'sc_repeat_accum',
    topic: 'loops',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const start = randInt(rng, 2, 10);
      const times = randInt(rng, 3, 6);
      const step = randInt(rng, 2, 7);
      const ans = start + times * step;
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'set' },
              { type: 'var', text: 'total' },
              { type: 'label', text: 'to' },
              { type: 'num', text: String(start) },
            ],
          },
          {
            color: 'scratch_control',
            parts: [
              { type: 'label', text: 'repeat' },
              { type: 'num', text: String(times) },
            ],
            children: [
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'change' },
                  { type: 'var', text: 'total' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: String(step) },
                ],
              },
            ],
          },
          {
            color: 'scratch_looks',
            parts: [
              { type: 'label', text: 'say' },
              { type: 'var', text: 'total' },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [times * step, start + step, start + (times - 1) * step],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'loops',
          difficulty: 'basic',
          prompt: 'Khi bấm Cờ xanh, nhân vật sẽ nói giá trị cuối cùng nào của biến total?',
          options,
          correctAnswer,
          explanationVi: `Ban đầu total = ${start}. Vòng lặp repeat ${times} tăng total thêm ${step} mỗi lượt: ${start} + ${times} × ${step} = ${ans}.`,
          commonMistakeVi: `Quên cộng giá trị khởi tạo ${start} nên ra ${times * step}.`,
        },
        stacks
      );
    },
  },
  {
    id: 'sc_if_else_contains',
    topic: 'logic',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const pairs = [
        { word: 'scratch', ch: 'c', has: true },
        { word: 'coding', ch: 'z', has: false },
        { word: 'hkico', ch: 'k', has: true },
        { word: 'banana', ch: 'p', has: false },
        { word: 'robot', ch: 'o', has: true },
      ];
      const picked = pickOne(rng, pairs);
      const ifStart = randInt(rng, 2, 6);
      const ifTimes = randInt(rng, 3, 5);
      const ifStep = randInt(rng, 2, 4);
      const elseVal = randInt(rng, 5, 14);
      const ifResult = ifStart + ifTimes * ifStep;
      const ans = picked.has ? ifResult : elseVal;
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'set' },
              { type: 'var', text: 'ans' },
              { type: 'label', text: 'to' },
              { type: 'num', text: '0' },
            ],
          },
          {
            color: 'scratch_control',
            parts: [
              { type: 'label', text: 'if' },
              {
                type: 'block',
                block: {
                  color: 'scratch_operators',
                  shape: 'boolean',
                  parts: [
                    { type: 'str', text: picked.word },
                    { type: 'label', text: 'contains' },
                    { type: 'str', text: picked.ch },
                    { type: 'label', text: '?' },
                  ],
                },
              },
              { type: 'label', text: 'then' },
            ],
            children: [
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'ans' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: String(ifStart) },
                ],
              },
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: String(ifTimes) },
                ],
                children: [
                  {
                    color: 'scratch_variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'ans' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: String(ifStep) },
                    ],
                  },
                ],
              },
            ],
            elseChildren: [
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'set' },
                  { type: 'var', text: 'ans' },
                  { type: 'label', text: 'to' },
                  { type: 'num', text: String(elseVal) },
                ],
              },
            ],
          },
          {
            color: 'scratch_looks',
            parts: [
              { type: 'label', text: 'say' },
              { type: 'var', text: 'ans' },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [picked.has ? elseVal : ifResult, ifTimes * ifStep, 0],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'logic',
          difficulty: 'intermediate',
          prompt:
            'Quan sát đoạn lệnh rẽ nhánh Scratch trong hình. Sau khi bấm Cờ xanh, nhân vật sẽ nói ra giá trị nào?',
          options,
          correctAnswer,
          explanationVi: picked.has
            ? `Chuỗi "${picked.word}" có chứa "${picked.ch}" nên điều kiện đúng → chạy nhánh if: ${ifStart} + ${ifTimes} × ${ifStep} = ${ifResult}.`
            : `Chuỗi "${picked.word}" KHÔNG chứa "${picked.ch}" nên điều kiện sai → chạy nhánh else: đặt ans = ${elseVal}.`,
          commonMistakeVi: 'Chọn nhầm nhánh if/else hoặc cộng cả 2 nhánh vào nhau.',
        },
        stacks
      );
    },
  },
  {
    id: 'sc_nested_loop_sum',
    topic: 'loops',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const outer = randInt(rng, 2, 4);
      const inner = randInt(rng, 3, 5);
      const step = randInt(rng, 2, 5);
      const bonus = randInt(rng, 1, 4);
      const ans = outer * (inner * step + bonus);
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'set' },
              { type: 'var', text: 'sum' },
              { type: 'label', text: 'to' },
              { type: 'num', text: '0' },
            ],
          },
          {
            color: 'scratch_control',
            parts: [
              { type: 'label', text: 'repeat' },
              { type: 'num', text: String(outer) },
            ],
            children: [
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: String(inner) },
                ],
                children: [
                  {
                    color: 'scratch_variables',
                    parts: [
                      { type: 'label', text: 'change' },
                      { type: 'var', text: 'sum' },
                      { type: 'label', text: 'by' },
                      { type: 'num', text: String(step) },
                    ],
                  },
                ],
              },
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'change' },
                  { type: 'var', text: 'sum' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: String(bonus) },
                ],
              },
            ],
          },
          {
            color: 'scratch_looks',
            parts: [
              { type: 'label', text: 'say' },
              { type: 'var', text: 'sum' },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [outer * inner * step + bonus, (outer + inner) * step + bonus, outer * inner * (step + bonus)],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'loops',
          difficulty: 'intermediate',
          prompt:
            'Quan sát vòng lặp lồng nhau trong Scratch. Khi chương trình kết thúc, nhân vật nói ra số nào?',
          options,
          correctAnswer,
          explanationVi: `Mỗi vòng ngoài thực hiện: vòng trong cộng ${inner} × ${step} = ${inner * step}, rồi cộng thêm ${bonus} → mỗi vòng ngoài tăng ${inner * step + bonus}. Sau ${outer} vòng ngoài: ${outer} × ${inner * step + bonus} = ${ans}.`,
          commonMistakeVi: `Chỉ cộng bonus ${bonus} đúng 1 lần thay vì ${outer} lần (ra ${outer * inner * step + bonus}).`,
        },
        stacks
      );
    },
  },
  {
    id: 'sc_pen_rosette',
    topic: 'colour_turtle',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const shapes = [
        { sides: 3, name: 'tam giác đều', angle: 120 },
        { sides: 4, name: 'hình vuông', angle: 90 },
        { sides: 5, name: 'ngũ giác đều', angle: 72 },
        { sides: 6, name: 'lục giác đều', angle: 60 },
      ];
      const sh = pickOne(rng, shapes);
      const outer = pickOne(rng, [6, 8, 9, 10, 12]);
      const outerAngle = 360 / outer;
      const sideLen = randInt(rng, 4, 8) * 10;
      const totalDist = outer * sh.sides * sideLen;
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          { color: 'scratch_pen', parts: [{ type: 'label', text: 'erase all' }] },
          { color: 'scratch_pen', parts: [{ type: 'label', text: 'pen down' }] },
          {
            color: 'scratch_control',
            parts: [
              { type: 'label', text: 'repeat' },
              { type: 'num', text: String(outer) },
            ],
            children: [
              {
                color: 'scratch_control',
                parts: [
                  { type: 'label', text: 'repeat' },
                  { type: 'num', text: String(sh.sides) },
                ],
                children: [
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'move' },
                      { type: 'num', text: String(sideLen) },
                      { type: 'label', text: 'steps' },
                    ],
                  },
                  {
                    color: 'scratch_motion',
                    parts: [
                      { type: 'label', text: 'turn ↻' },
                      { type: 'num', text: String(sh.angle) },
                      { type: 'label', text: 'degrees' },
                    ],
                  },
                ],
              },
              {
                color: 'scratch_motion',
                parts: [
                  { type: 'label', text: 'turn ↻' },
                  { type: 'num', text: String(outerAngle) },
                  { type: 'label', text: 'degrees' },
                ],
              },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        totalDist,
        [sh.sides * sideLen, outer * sideLen, (outer + sh.sides) * sideLen],
        rng,
        ' bước'
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'colour_turtle',
          difficulty: 'advanced',
          prompt: `Đoạn lệnh Bút vẽ (Pen) dưới đây vẽ hoa văn gồm ${outer} ${sh.name} xoay đều quanh tâm. Tổng độ dài đường bút vẽ (tính theo steps) mà nhân vật đã vẽ là bao nhiêu?`,
          options,
          correctAnswer,
          explanationVi: `Mỗi ${sh.name} có ${sh.sides} cạnh × ${sideLen} bước = ${sh.sides * sideLen} bước. Vòng ngoài lặp ${outer} lần nên tổng độ dài nét vẽ = ${outer} × ${sh.sides * sideLen} = ${totalDist} bước.`,
          commonMistakeVi: 'Chỉ tính chu vi 1 hình hoặc cộng số lần lặp thay vì nhân.',
        },
        stacks
      );
    },
  },
  {
    id: 'sc_repeat_until_counter',
    topic: 'loops',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const start = randInt(rng, 1, 4);
      const step = randInt(rng, 3, 6);
      const limitVal = start + step * randInt(rng, 3, 5) - 1;
      let cur = start;
      let count = 0;
      while (!(cur > limitVal)) {
        cur += step;
        count += 1;
      }
      const stacks: BlockVisualNode[][] = [
        [
          scratchHatFlag(),
          {
            color: 'scratch_variables',
            parts: [
              { type: 'label', text: 'set' },
              { type: 'var', text: 'n' },
              { type: 'label', text: 'to' },
              { type: 'num', text: String(start) },
            ],
          },
          {
            color: 'scratch_control',
            parts: [
              { type: 'label', text: 'repeat until' },
              {
                type: 'block',
                block: {
                  color: 'scratch_operators',
                  shape: 'boolean',
                  parts: [
                    { type: 'var', text: 'n' },
                    { type: 'label', text: '>' },
                    { type: 'num', text: String(limitVal) },
                  ],
                },
              },
            ],
            children: [
              {
                color: 'scratch_variables',
                parts: [
                  { type: 'label', text: 'change' },
                  { type: 'var', text: 'n' },
                  { type: 'label', text: 'by' },
                  { type: 'num', text: String(step) },
                ],
              },
            ],
          },
          {
            color: 'scratch_looks',
            parts: [
              { type: 'label', text: 'say' },
              { type: 'var', text: 'n' },
            ],
          },
        ],
      ];
      const { options, correctAnswer } = makeNumericOptions(
        cur,
        [cur - step, limitVal, cur + step],
        rng
      );
      return withScratchAuthenticImage(
        {
          id: `gen-sc-${seed}-${index}`,
          examId: SCRATCH_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'loops',
          difficulty: 'advanced',
          prompt:
            'Quan sát khối vòng lặp repeat until trong Scratch. Sau khi vòng lặp dừng lại, nhân vật sẽ nói giá trị nào của biến n?',
          options,
          correctAnswer,
          explanationVi: `Bắt đầu n = ${start}. Mỗi lượt tăng ${step}: sau ${count} lượt, n = ${cur} là giá trị đầu tiên thỏa n > ${limitVal}, nên vòng lặp dừng và nói ${cur}.`,
          commonMistakeVi: `Dừng sớm ở giá trị ${cur - step} (chưa lớn hơn ${limitVal}) hoặc nhầm thành ${limitVal}.`,
        },
        stacks
      );
    },
  },
];

// ============================================================================
// AUTHENTIC PYTHON 3 REFLEX GENERATORS (Rendered as crisp HKICO exam code sheets)
// ============================================================================

function withPythonExamImage(
  q: Omit<Question, 'figureUrls'>,
  code: string,
  caption?: string
): Question {
  const imgUrl = renderCodeToExamSheetSvgDataUrl(code, {
    language: 'python',
    caption: caption ?? 'Python 3 · Đề phản xạ HKICO',
    showLineNumbers: true,
  });
  return {
    ...q,
    figureUrls: [imgUrl],
  };
}

const PYTHON_REFLEX_FAMILIES: GenericReflexFamily[] = [
  {
    id: 'py_arith_floor_mod',
    topic: 'math',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const a = randInt(rng, 17, 45);
      const b = randInt(rng, 3, 7);
      const c = randInt(rng, 2, 5);
      const q = Math.floor(a / b);
      const r = a % b;
      const ans = q * c + r;
      const code = `a = ${a}\nb = ${b}\nc = ${c}\nres = (a // b) * c + (a % b)\nprint(res)`;
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [q + r * c, Math.floor((a * c) / b), q * c],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'math',
          difficulty: 'basic',
          prompt: 'Đoạn chương trình Python 3 trong hình sẽ in ra kết quả nào?',
          options,
          correctAnswer,
          explanationVi: `${a} // ${b} = ${q} (chia lấy nguyên) và ${a} % ${b} = ${r} (chia lấy dư). Suy ra res = ${q} * ${c} + ${r} = ${ans}.`,
          commonMistakeVi: 'Nhầm lẫn giữa phép chia lấy nguyên (//) và chia lấy dư (%).',
        },
        code
      );
    },
  },
  {
    id: 'py_string_slice',
    topic: 'text',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const words = ['HKICO2025', 'ALGORITHM', 'PYTHON311', 'COMPUTING', 'DEVELOPER'];
      const w = pickOne(rng, words);
      const start = randInt(rng, 1, 3);
      const stop = randInt(rng, start + 3, w.length - 1);
      const ans = w.slice(start, stop);
      const code = `s = "${w}"\nprint(s[${start}:${stop}])`;
      const { options, correctAnswer } = makeTextOptions(
        ans,
        [w.slice(start, stop + 1), w.slice(start - 1, stop), w.slice(start, stop).split('').reverse().join('')],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'text',
          difficulty: 'basic',
          prompt: 'Kết quả in ra màn hình của đoạn mã cắt lát chuỗi (slicing) Python dưới đây là gì?',
          options,
          correctAnswer,
          explanationVi: `Chỉ số Python bắt đầu từ 0. s[${start}:${stop}] lấy từ ký tự ở chỉ số ${start} đến ${stop - 1} (không bao gồm chỉ số ${stop}), kết quả là "${ans}".`,
          commonMistakeVi: `Lấy luôn ký tự tại chỉ số kết thúc ${stop} (ra "${w.slice(start, stop + 1)}").`,
        },
        code
      );
    },
  },
  {
    id: 'py_for_range_sum',
    topic: 'loops',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const start = randInt(rng, 1, 4);
      const step = randInt(rng, 2, 4);
      const stop = start + step * randInt(rng, 3, 5);
      let total = 0;
      const vals: number[] = [];
      for (let i = start; i < stop; i += step) {
        total += i;
        vals.push(i);
      }
      const code = `total = 0\nfor i in range(${start}, ${stop}, ${step}):\n    total += i\nprint(total)`;
      const { options, correctAnswer } = makeNumericOptions(
        total,
        [total + stop, total - vals[vals.length - 1], vals.length],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'loops',
          difficulty: 'intermediate',
          prompt: 'Đoạn mã Python sử dụng vòng lặp for và range() dưới đây in ra số nào?',
          options,
          correctAnswer,
          explanationVi: `range(${start}, ${stop}, ${step}) sinh các giá trị: ${vals.join(', ')} (không lấy ${stop}). Tổng = ${vals.join(' + ')} = ${total}.`,
          commonMistakeVi: `Cộng cả giá trị cận trên ${stop} vào tổng (ra ${total + stop}).`,
        },
        code
      );
    },
  },
  {
    id: 'py_if_elif_chain',
    topic: 'logic',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const x = randInt(rng, 10, 30);
      const t1 = x - randInt(rng, 2, 5);
      const t2 = x - randInt(rng, 6, 9);
      const add1 = randInt(rng, 3, 7);
      const add2 = randInt(rng, 8, 12);
      const code = `x = ${x}\nif x > ${t1}:\n    x += ${add1}\nelif x > ${t2}:\n    x += ${add2}\nelse:\n    x -= 5\nprint(x)`;
      const ans = x + add1;
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [x + add1 + add2, x + add2, x - 5],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'logic',
          difficulty: 'intermediate',
          prompt: 'Quan sát cấu trúc rẽ nhánh if / elif / else trong Python. Giá trị được in ra là bao nhiêu?',
          options,
          correctAnswer,
          explanationVi: `Vì x = ${x} > ${t1} đúng ngay ở nhánh if đầu tiên, x tăng thêm ${add1} thành ${ans}. Toàn bộ nhánh elif và else phía sau bị bỏ qua.`,
          commonMistakeVi: `Chạy tiếp nhánh elif vì thấy x > ${t2} cũng đúng (ra ${x + add1 + add2}).`,
        },
        code
      );
    },
  },
  {
    id: 'py_list_mutate',
    topic: 'lists',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const a = randInt(rng, 2, 6);
      const b = randInt(rng, 7, 12);
      const c = randInt(rng, 3, 8);
      const d = randInt(rng, 4, 9);
      const arr = [a, b, c];
      arr.push(d);
      const popped = arr.splice(1, 1)[0];
      const ans = arr.reduce((s, v) => s + v, 0);
      const code = `nums = [${a}, ${b}, ${c}]\nnums.append(${d})\nnums.pop(1)\nprint(sum(nums))`;
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [a + b + c + d, a + b + c + d - a, popped],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'lists',
          difficulty: 'intermediate',
          prompt: 'Đoạn chương trình thao tác trên danh sách (List) Python dưới đây in ra kết quả nào?',
          options,
          correctAnswer,
          explanationVi: `Ban đầu nums = [${a}, ${b}, ${c}]. append(${d}) → [${a}, ${b}, ${c}, ${d}]. pop(1) xóa phần tử ở chỉ số 1 (giá trị ${popped}) → còn [${arr.join(', ')}]. Tổng = ${ans}.`,
          commonMistakeVi: `Nhầm pop(1) xóa phần tử đầu tiên (chỉ số 0) thay vì phần tử thứ hai (chỉ số 1).`,
        },
        code
      );
    },
  },
  {
    id: 'py_recursion_trace',
    topic: 'functions',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const base = randInt(rng, 1, 3);
      const mul = pickOne(rng, [2, 3]);
      const add = randInt(rng, 1, 4);
      const n = randInt(rng, 3, 4);
      const calc = (k: number): number => (k <= 1 ? base : mul * calc(k - 1) + add);
      const ans = calc(n);
      const code = `def f(n):\n    if n <= 1:\n        return ${base}\n    return ${mul} * f(n - 1) + ${add}\n\nprint(f(${n}))`;
      const { options, correctAnswer } = makeNumericOptions(
        ans,
        [calc(n - 1), mul * n + add, ans + add],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'functions',
          difficulty: 'advanced',
          prompt: 'Truy vết hàm đệ quy Python trong hình. Lệnh print(f(' + n + ')) in ra giá trị nào?',
          options,
          correctAnswer,
          explanationVi: `f(1) = ${base}; f(2) = ${mul}×${base}+${add} = ${calc(2)}; f(3) = ${mul}×${calc(2)}+${add} = ${calc(3)}${n === 4 ? `; f(4) = ${mul}×${calc(3)}+${add} = ${calc(4)}` : ''}.`,
          commonMistakeVi: 'Quên cộng hệ số hằng ở mỗi tầng đệ quy hoặc dừng sai ở n = 0.',
        },
        code
      );
    },
  },
  {
    id: 'py_while_continue_break',
    topic: 'loops',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const limit = randInt(rng, 6, 9);
      const skip = randInt(rng, 2, 4);
      let i = 0;
      let s = 0;
      while (i < limit) {
        i += 1;
        if (i % skip === 0) continue;
        s += i;
      }
      const code = `i = 0\ns = 0\nwhile i < ${limit}:\n    i += 1\n    if i % ${skip} == 0:\n        continue\n    s += i\nprint(s)`;
      const fullSum = (limit * (limit + 1)) / 2;
      const { options, correctAnswer } = makeNumericOptions(
        s,
        [fullSum, fullSum - s, s + limit],
        rng
      );
      return withPythonExamImage(
        {
          id: `gen-py-${seed}-${index}`,
          examId: PYTHON_GENERATED_EXAM_ID,
          number: index + 1,
          topic: 'loops',
          difficulty: 'advanced',
          prompt: 'Quan sát vòng lặp while có lệnh continue trong Python. Chương trình in ra giá trị nào của s?',
          options,
          correctAnswer,
          explanationVi: `Biến i chạy từ 1 đến ${limit}. Khi i chia hết cho ${skip}, lệnh continue bỏ qua bước s += i. Tổng các số từ 1..${limit} không chia hết cho ${skip} là ${s}.`,
          commonMistakeVi: `Nhầm continue thành break (dừng ngay khi gặp bội đầu tiên của ${skip}) hoặc cộng tất cả từ 1..${limit} (ra ${fullSum}).`,
        },
        code
      );
    },
  },
];

function hasRealOptionImages(q: Question): boolean {
  const manifestOpts = EXAM_FIGURE_MANIFEST[q.id]?.optionImages;
  if (manifestOpts && Object.values(manifestOpts).some(Boolean)) return true;
  return q.options.some((opt) => Boolean(opt.imageUrl && !opt.imageUrl.startsWith('data:image/svg+xml')));
}

function hasRealPromptFigures(q: Question): boolean {
  const manifestFigs = EXAM_FIGURE_MANIFEST[q.id]?.figures ?? [];
  if (manifestFigs.length > 0) return true;
  return Boolean(q.figureUrls && q.figureUrls.some((u) => u && !u.startsWith('data:image/svg+xml')));
}

function ensureQuestionHasAuthenticFigure(q: Question): Question {
  const manifest = EXAM_FIGURE_MANIFEST[q.id];
  const mergedOptions = manifest?.optionImages
    ? q.options.map((opt) => ({
        ...opt,
        imageUrl: opt.imageUrl ?? manifest.optionImages?.[opt.letter],
      }))
    : q.options;

  if (q.figureUrls && q.figureUrls.length > 0) {
    return { ...q, options: mergedOptions };
  }
  if (manifest && manifest.figures.length > 0) {
    return {
      ...q,
      figureUrls: manifest.figures,
      options: mergedOptions,
    };
  }
  if (mergedOptions.some((opt) => Boolean(opt.imageUrl))) {
    return { ...q, options: mergedOptions };
  }
  if (q.visual) {
    const rendered = renderQuestionVisualToAuthenticImageUrl(q.visual);
    if (rendered) {
      return {
        ...q,
        figureUrls: [rendered],
        options: mergedOptions,
      };
    }
  }
  return { ...q, options: mergedOptions };
}

export interface GenerateSubjectReflexOptions {
  subject: CourseSubject;
  blueprintId: BlueprintId;
  difficultyPreset: DifficultyPresetId;
  customDistribution?: DifficultyDistribution;
  focusChapters?: BlocklyChapterId[];
  focusTopics?: TopicCategory[];
  sourceMode?: ReflexSourceMode;
  officialExams?: ExamPaper[];
  curriculumQuestions?: Question[];
  attempts?: ExamAttempt[];
  seed?: number;
  titleOverride?: string;
}

/**
 * Generates an HKICO-compliant reflex exam for ANY subject (Scratch, Blockly, Python).
 * Supports 100% authentic PDF-cropped exam & curriculum screenshots ('real_images_only'),
 * 50/50 hybrid ('hybrid_real_images'), or pure numeric variants ('pure_variants').
 */
export function generateSubjectReflexExam(
  options: GenerateSubjectReflexOptions
): GeneratedReflexExamResult {
  const blueprint = HKICO_BLUEPRINTS[options.blueprintId];
  const seed = options.seed ?? Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  const rng = createSeededRng(seed);
  const sourceMode: ReflexSourceMode = options.sourceMode ?? 'real_images_only';

  const distribution =
    options.difficultyPreset === 'custom' && options.customDistribution
      ? normalizeDifficultyDistribution(options.customDistribution, blueprint.questionCount)
      : {
          ...blueprint.presets[
            options.difficultyPreset === 'custom' ? 'standard' : options.difficultyPreset
          ],
        };

  // Helper to synthesize pure variants for any subject
  const buildPureVariants = (
    subDist: DifficultyDistribution,
    subSeed: number
  ): Question[] => {
    if (options.subject === 'blockly') {
      const total = subDist.basic + subDist.intermediate + subDist.advanced;
      if (total <= 0) return [];
      const res = generateBlocklyReflexExam({
        blueprintId: options.blueprintId,
        difficultyPreset: 'custom',
        customDistribution: subDist,
        focusChapters: options.focusChapters,
        focusTopics: options.focusTopics,
        seed: subSeed,
      });
      return res.questions.slice(0, total).map(ensureQuestionHasAuthenticFigure);
    }

    const families =
      options.subject === 'scratch' ? SCRATCH_REFLEX_FAMILIES : PYTHON_REFLEX_FAMILIES;
    const topicFilter =
      options.focusTopics && options.focusTopics.length > 0
        ? new Set(options.focusTopics)
        : null;

    const localRng = createSeededRng(subSeed);
    const out: Question[] = [];
    const tiers: Array<{ key: Question['difficulty']; count: number }> = [
      { key: 'basic', count: subDist.basic },
      { key: 'intermediate', count: subDist.intermediate },
      { key: 'advanced', count: subDist.advanced },
    ];

    for (const { key, count } of tiers) {
      if (count <= 0) continue;
      let matched = families.filter(
        (f) => f.difficulty === key && (!topicFilter || topicFilter.has(f.topic))
      );
      if (matched.length === 0) {
        matched = families.filter((f) => !topicFilter || topicFilter.has(f.topic));
      }
      if (matched.length === 0) matched = families;
      const shuffled = shuffleWithRng(matched, localRng);
      for (let i = 0; i < count; i += 1) {
        const fam = shuffled[i % shuffled.length];
        const q = fam.build({ rng: localRng, seed: subSeed, index: out.length });
        out.push(ensureQuestionHasAuthenticFigure({ ...q, difficulty: key }));
      }
    }
    return out;
  };

  // Pool all real PDF-cropped official exam & curriculum questions for this subject
  let finalQuestions: Question[] = [];

  const subjectCurriculumQuestions =
    options.curriculumQuestions && options.curriculumQuestions.length > 0
      ? options.curriculumQuestions
      : options.subject === 'blockly'
      ? BLOCKLY_CURRICULUM_QUESTIONS
      : options.subject === 'scratch'
      ? SCRATCH_CURRICULUM_QUESTIONS
      : [];

  const hasRealExamSources =
    (options.officialExams && options.officialExams.some((e) => e.subject === options.subject)) ||
    subjectCurriculumQuestions.length > 0;

  if (sourceMode !== 'pure_variants' && hasRealExamSources) {
    const topicFilter =
      options.focusTopics && options.focusTopics.length > 0
        ? new Set(options.focusTopics)
        : null;
    const chapterFilter =
      options.subject === 'blockly' && options.focusChapters && options.focusChapters.length > 0
        ? new Set(options.focusChapters)
        : null;

    const attemptedCorrectIds = new Set<string>();
    for (const att of options.attempts ?? []) {
      for (const ans of att.answers) {
        if (ans.isCorrect) attemptedCorrectIds.add(ans.questionId);
      }
    }

    const dedupMap = new Map<string, Question>();
    const combinedRaw = [
      ...(options.officialExams ?? [])
        .filter((e) => e.subject === options.subject)
        .flatMap((e) => e.questions),
      ...subjectCurriculumQuestions,
    ];
    for (const q of combinedRaw) {
      if (!dedupMap.has(q.id) && (hasRealPromptFigures(q) || hasRealOptionImages(q))) {
        dedupMap.set(q.id, ensureQuestionHasAuthenticFigure(q));
      }
    }

    const allSubjectRealPool = Array.from(dedupMap.values());
    const matchesFocus = (q: Question): boolean => {
      if (chapterFilter) {
        const chId = BLOCKLY_CURRICULUM_QUESTION_META[q.id]?.chapterId;
        if (chId && !chapterFilter.has(chId)) return false;
      }
      if (topicFilter && !topicFilter.has(q.topic)) return false;
      return true;
    };

    const focusedPool = allSubjectRealPool.filter(matchesFocus);
    const chosenReal: Question[] = [];
    const usedIds = new Set<string>();

    const pickFromList = (candidates: Question[], need: number): number => {
      if (need <= 0) return 0;
      const priority = shuffleWithRng(
        candidates.filter((q) => !attemptedCorrectIds.has(q.id) && !usedIds.has(q.id)),
        rng
      );
      const rest = shuffleWithRng(
        candidates.filter((q) => attemptedCorrectIds.has(q.id) && !usedIds.has(q.id)),
        rng
      );
      const ordered = [...priority, ...rest];
      let taken = 0;
      for (const q of ordered) {
        if (taken >= need) break;
        chosenReal.push(q);
        usedIds.add(q.id);
        taken += 1;
      }
      return taken;
    };

    const realTarget: DifficultyDistribution =
      sourceMode === 'real_images_only'
        ? { ...distribution }
        : {
            basic: Math.floor(distribution.basic / 2),
            intermediate: Math.floor(distribution.intermediate / 2),
            advanced: Math.floor(distribution.advanced / 2),
          };

    const takeWithTopUp = (tier: Question['difficulty'], need: number): number => {
      if (need <= 0) return 0;
      let taken = pickFromList(
        focusedPool.filter((q) => q.difficulty === tier),
        need
      );
      if (taken < need && sourceMode === 'real_images_only') {
        taken += pickFromList(
          allSubjectRealPool.filter((q) => q.difficulty === tier),
          need - taken
        );
      }
      if (taken < need && sourceMode === 'real_images_only') {
        taken += pickFromList(focusedPool, need - taken);
      }
      if (taken < need && sourceMode === 'real_images_only') {
        taken += pickFromList(allSubjectRealPool, need - taken);
      }
      return taken;
    };

    const takenBasic = takeWithTopUp('basic', realTarget.basic);
    const takenInter = takeWithTopUp('intermediate', realTarget.intermediate);
    const takenAdv = takeWithTopUp('advanced', realTarget.advanced);

    const variantDist: DifficultyDistribution = {
      basic: Math.max(0, distribution.basic - takenBasic),
      intermediate: Math.max(0, distribution.intermediate - takenInter),
      advanced: Math.max(0, distribution.advanced - takenAdv),
    };
    const variants = buildPureVariants(variantDist, seed ^ 0x5a5a5a);

    // Order cleanly: basic -> intermediate -> advanced (like real HKICO paper)
    const tierOrder: Record<Question['difficulty'], number> = {
      basic: 0,
      intermediate: 1,
      advanced: 2,
    };
    finalQuestions = [...chosenReal, ...variants]
      .sort((a, b) => tierOrder[a.difficulty] - tierOrder[b.difficulty])
      .map((q, idx) => ({ ...q, number: idx + 1 }));
  } else {
    finalQuestions = buildPureVariants(distribution, seed).map((q, idx) => ({
      ...q,
      number: idx + 1,
    }));
  }

  const presetTag =
    options.difficultyPreset === 'hardcore'
      ? 'Hardcore'
      : options.difficultyPreset === 'final_boost'
      ? 'Tăng tốc'
      : options.difficultyPreset === 'custom'
      ? 'Tùy chỉnh'
      : 'Chuẩn HKICO';
  const subjLabel =
    options.subject === 'scratch'
      ? 'Scratch'
      : options.subject === 'python'
      ? 'Python'
      : 'Blockly';
  const modeTag =
    sourceMode === 'real_images_only'
      ? '100% Ảnh đề thật HKICO'
      : sourceMode === 'hybrid_real_images'
      ? 'Ảnh thật + Biến thể'
      : 'Biến thể mới';

  const scoringConfig: CustomExamScoringConfig = {
    correctPoints: blueprint.correctPoints,
    wrongPenalty: blueprint.wrongPenalty,
    basePoints: finalQuestions.length,
    roundType: blueprint.roundType,
    maxScore: finalQuestions.length * blueprint.correctPoints + finalQuestions.length,
    durationMinutes: blueprint.durationMinutes,
  };

  return {
    title:
      options.titleOverride ??
      `Đề phản xạ ${subjLabel} (${presetTag} · ${modeTag})`,
    blueprint,
    distribution,
    questions: finalQuestions,
    scoringConfig,
    seed,
  };
}
