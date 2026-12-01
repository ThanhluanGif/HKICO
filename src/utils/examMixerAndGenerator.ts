import {
  BlocklyChapterId,
  BLOCKLY_CURRICULUM_EXAM_ID,
  BLOCKLY_CURRICULUM_QUESTION_META,
  BLOCKLY_CURRICULUM_QUESTIONS,
  BLOCKLY_GENERATED_EXAM_ID,
} from '../data/blocklyCurriculum';
import { SCRATCH_CURRICULUM_QUESTIONS } from '../data/curriculumLibrary';
import {
  BlockVisualNode,
  CourseSubject,
  ExamAttempt,
  ExamOption,
  ExamPaper,
  ExamRoundType,
  OptionLetter,
  Question,
  TopicCategory,
} from '../types/exam';
import { renderQuestionVisualToAuthenticImageUrl } from './authenticBlockImageRenderer';

export type BlueprintId = 'preliminary' | 'national_final' | 'quick_reflex';
export type DifficultyPresetId = 'standard' | 'final_boost' | 'hardcore' | 'custom';

export interface DifficultyDistribution {
  basic: number;
  intermediate: number;
  advanced: number;
}

export interface HkicoBlueprintSpec {
  id: BlueprintId;
  label: string;
  shortLabel: string;
  description: string;
  questionCount: number;
  durationMinutes: number;
  correctPoints: number;
  wrongPenalty: number;
  basePoints: number;
  maxScore: number;
  roundType: ExamRoundType;
  presets: Record<Exclude<DifficultyPresetId, 'custom'>, DifficultyDistribution>;
}

export const HKICO_BLUEPRINTS: Record<BlueprintId, HkicoBlueprintSpec> = {
  preliminary: {
    id: 'preliminary',
    label: 'Chuẩn Vòng loại Quốc gia (16 câu · 40 phút)',
    shortLabel: 'Vòng loại (16 câu)',
    description:
      'Cấu trúc chuẩn HKICO Preliminary: 16 câu hỏi, thời lượng 40 phút, thang điểm +2 đúng / -1 sai / +16 điểm nền (tối đa 48đ).',
    questionCount: 16,
    durationMinutes: 40,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 16,
    maxScore: 48,
    roundType: 'preliminary',
    presets: {
      standard: { basic: 5, intermediate: 7, advanced: 4 },
      final_boost: { basic: 4, intermediate: 6, advanced: 6 },
      hardcore: { basic: 2, intermediate: 6, advanced: 8 },
    },
  },
  national_final: {
    id: 'national_final',
    label: 'Chuẩn Chung kết Quốc gia (20 câu · 60 phút)',
    shortLabel: 'Chung kết (20 câu)',
    description:
      'Cấu trúc chuẩn HKICO National Final: 20 câu hỏi, thời lượng 60 phút, thang điểm +4 đúng / -1 sai / +20 điểm nền (tối đa 100đ).',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    roundType: 'national_final',
    presets: {
      standard: { basic: 6, intermediate: 8, advanced: 6 },
      final_boost: { basic: 4, intermediate: 8, advanced: 8 },
      hardcore: { basic: 2, intermediate: 7, advanced: 11 },
    },
  },
  quick_reflex: {
    id: 'quick_reflex',
    label: 'Luyện Phản xạ Nhanh (10 câu · 20 phút)',
    shortLabel: 'Phản xạ nhanh (10 câu)',
    description:
      'Gói luyện phản xạ cường độ cao 10 câu trong 20 phút (+4 đúng / -1 sai / +10 nền · tối đa 50đ), giữ nguyên tỷ lệ Dễ – Trung bình – Khó.',
    questionCount: 10,
    durationMinutes: 20,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 10,
    maxScore: 50,
    roundType: 'national_final',
    presets: {
      standard: { basic: 3, intermediate: 4, advanced: 3 },
      final_boost: { basic: 2, intermediate: 4, advanced: 4 },
      hardcore: { basic: 1, intermediate: 3, advanced: 6 },
    },
  },
};

export const DIFFICULTY_PRESET_LABELS: Record<
  Exclude<DifficultyPresetId, 'custom'>,
  { label: string; subtitle: string }
> = {
  standard: {
    label: 'Chuẩn mẫu HKICO',
    subtitle: 'Cân bằng Dễ – Trung bình – Khó như đề thi thật',
  },
  final_boost: {
    label: 'Tăng tốc Chung kết',
    subtitle: 'Tăng tỷ trọng câu Trung bình & Khó để bứt phá huy chương Vàng',
  },
  hardcore: {
    label: 'Hardcore Thử thách',
    subtitle: 'Áp lực tối đa với đa số câu phân loại & bẫy thuật toán',
  },
};

/** Normalize custom counts so basic + intermediate + advanced === totalCount exactly. */
export function normalizeDifficultyDistribution(
  raw: DifficultyDistribution,
  totalCount: number
): DifficultyDistribution {
  const safeTotal = Math.max(1, Math.round(totalCount));
  let basic = Math.max(0, Math.min(safeTotal, Math.round(raw.basic)));
  let intermediate = Math.max(0, Math.min(safeTotal - basic, Math.round(raw.intermediate)));
  let advanced = Math.max(0, safeTotal - basic - intermediate);

  const sum = basic + intermediate + advanced;
  if (sum !== safeTotal) {
    const diff = safeTotal - sum;
    intermediate = Math.max(0, intermediate + diff);
    advanced = Math.max(0, safeTotal - basic - intermediate);
  }
  return { basic, intermediate, advanced };
}

/** Deterministic seeded PRNG (Mulberry32). */
export function createSeededRng(seed: number): () => number {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let x = Math.imul(t ^ (t >>> 15), 1 | t);
    x ^= x + Math.imul(x ^ (x >>> 7), 61 | x);
    return ((x ^ (x >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function randInt(rng: () => number, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

function pickOne<T>(rng: () => number, list: readonly T[]): T {
  return list[Math.floor(rng() * list.length)];
}

export interface CustomExamScoringConfig {
  correctPoints: number;
  wrongPenalty: number;
  basePoints: number;
  roundType: ExamRoundType;
  maxScore: number;
  durationMinutes: number;
}

export interface MixExamOptions {
  subject: CourseSubject;
  exams: ExamPaper[];
  selectedExamIds: number[];
  includeCurriculumBank?: boolean;
  topics?: TopicCategory[];
  blueprintId: BlueprintId;
  difficultyPreset: DifficultyPresetId;
  customDistribution?: DifficultyDistribution;
  prioritizeWeakOrUnattempted?: boolean;
  attempts?: ExamAttempt[];
  seed?: number;
}

export interface MixedExamResult {
  title: string;
  blueprint: HkicoBlueprintSpec;
  targetDistribution: DifficultyDistribution;
  achievedDistribution: DifficultyDistribution;
  questions: Question[];
  scoringConfig: CustomExamScoringConfig;
  poolCounts: DifficultyDistribution & { total: number };
  shortfallNotice: string | null;
  seed: number;
}

/**
 * Mixes questions from selected official HKICO exams (and optionally the 36-question
 * TEKY Blockly PDF curriculum bank) strictly honoring the chosen HKICO blueprint
 * (Easy / Medium / Hard distribution, topic variety, and weak/unattempted priority).
 */
export function mixHkicoExam(options: MixExamOptions): MixedExamResult {
  const blueprint = HKICO_BLUEPRINTS[options.blueprintId];
  const seed = options.seed ?? Math.floor(Date.now() % 2_147_483_647);
  const rng = createSeededRng(seed);

  const targetDistribution =
    options.difficultyPreset === 'custom' && options.customDistribution
      ? normalizeDifficultyDistribution(options.customDistribution, blueprint.questionCount)
      : { ...blueprint.presets[options.difficultyPreset === 'custom' ? 'standard' : options.difficultyPreset] };

  // Build deduplicated candidate pool
  const selectedIdSet = new Set(options.selectedExamIds);
  const topicSet =
    options.topics && options.topics.length > 0 ? new Set(options.topics) : null;

  const poolMap = new Map<string, Question>();
  for (const exam of options.exams) {
    if (exam.subject !== options.subject) continue;
    if (selectedIdSet.size > 0 && !selectedIdSet.has(exam.id)) continue;
    for (const q of exam.questions) {
      if (topicSet && !topicSet.has(q.topic)) continue;
      if (!poolMap.has(q.id)) {
        poolMap.set(q.id, q);
      }
    }
  }

  if (options.subject === 'blockly' && options.includeCurriculumBank) {
    for (const q of BLOCKLY_CURRICULUM_QUESTIONS) {
      if (topicSet && !topicSet.has(q.topic)) continue;
      if (!poolMap.has(q.id)) {
        poolMap.set(q.id, q);
      }
    }
  } else if (options.subject === 'scratch' && options.includeCurriculumBank) {
    for (const q of SCRATCH_CURRICULUM_QUESTIONS) {
      if (topicSet && !topicSet.has(q.topic)) continue;
      if (!poolMap.has(q.id)) {
        poolMap.set(q.id, q);
      }
    }
  }

  const allPool = Array.from(poolMap.values());
  const poolCounts = {
    basic: allPool.filter((q) => q.difficulty === 'basic').length,
    intermediate: allPool.filter((q) => q.difficulty === 'intermediate').length,
    advanced: allPool.filter((q) => q.difficulty === 'advanced').length,
    total: allPool.length,
  };

  // Compute historical wrong/unattempted weights if enabled
  const wrongCountById = new Map<string, number>();
  const attemptedIds = new Set<string>();
  if (options.prioritizeWeakOrUnattempted && options.attempts) {
    for (const att of options.attempts) {
      for (const ans of att.answers) {
        attemptedIds.add(ans.questionId);
        if (!ans.isCorrect) {
          wrongCountById.set(ans.questionId, (wrongCountById.get(ans.questionId) ?? 0) + 1);
        }
      }
    }
  }

  const priorityScore = (q: Question): number => {
    if (!options.prioritizeWeakOrUnattempted) return 0;
    const wrong = wrongCountById.get(q.id) ?? 0;
    if (wrong > 0) return 3 + Math.min(3, wrong);
    if (!attemptedIds.has(q.id)) return 2;
    return 0;
  };

  const chosen: Question[] = [];
  const chosenIds = new Set<string>();
  const topicUsage = new Map<TopicCategory, number>();

  const pickFromCandidates = (candidates: Question[], count: number) => {
    if (count <= 0) return;
    const shuffled = shuffleWithRng(candidates, rng);
    for (let step = 0; step < count; step += 1) {
      let bestIdx = -1;
      let bestRank = -Infinity;
      for (let i = 0; i < shuffled.length; i += 1) {
        const cand = shuffled[i];
        if (chosenIds.has(cand.id)) continue;
        // Prefer higher weak/unattempted priority and balanced topic coverage
        const usedTopic = topicUsage.get(cand.topic) ?? 0;
        const rank = priorityScore(cand) * 4 - usedTopic * 1.5;
        if (rank > bestRank) {
          bestRank = rank;
          bestIdx = i;
        }
      }
      if (bestIdx === -1) break;
      const picked = shuffled[bestIdx];
      chosen.push(picked);
      chosenIds.add(picked.id);
      topicUsage.set(picked.topic, (topicUsage.get(picked.topic) ?? 0) + 1);
    }
  };

  const tiers: Array<keyof DifficultyDistribution> = ['basic', 'intermediate', 'advanced'];
  for (const tier of tiers) {
    const tierPool = allPool.filter((q) => q.difficulty === tier);
    pickFromCandidates(tierPool, targetDistribution[tier]);
  }

  // Graceful backfill if any tier had fewer questions than requested
  if (chosen.length < blueprint.questionCount) {
    const remainingPool = allPool.filter((q) => !chosenIds.has(q.id));
    pickFromCandidates(remainingPool, blueprint.questionCount - chosen.length);
  }

  // Order smoothly from Easy -> Medium -> Hard (standard HKICO exam flow)
  const diffOrder: Record<Question['difficulty'], number> = {
    basic: 0,
    intermediate: 1,
    advanced: 2,
  };
  chosen.sort((a, b) => diffOrder[a.difficulty] - diffOrder[b.difficulty]);

  const achievedDistribution: DifficultyDistribution = {
    basic: chosen.filter((q) => q.difficulty === 'basic').length,
    intermediate: chosen.filter((q) => q.difficulty === 'intermediate').length,
    advanced: chosen.filter((q) => q.difficulty === 'advanced').length,
  };

  let shortfallNotice: string | null = null;
  if (chosen.length < blueprint.questionCount) {
    shortfallNotice = `Kho câu hỏi đang lọc chỉ có ${chosen.length}/${blueprint.questionCount} câu. Hãy chọn thêm nguồn đề hoặc bỏ bớt bộ lọc chuyên đề để đủ khung chuẩn.`;
  } else if (
    achievedDistribution.basic !== targetDistribution.basic ||
    achievedDistribution.intermediate !== targetDistribution.intermediate ||
    achievedDistribution.advanced !== targetDistribution.advanced
  ) {
    shortfallNotice = `Một mức độ trong nguồn đề đã chọn không đủ số câu mục tiêu, hệ thống đã tự bù sang mức độ lân cận (đạt ${achievedDistribution.basic} Dễ · ${achievedDistribution.intermediate} TB · ${achievedDistribution.advanced} Khó).`;
  }

  const presetTag =
    options.difficultyPreset === 'hardcore'
      ? 'Hardcore'
      : options.difficultyPreset === 'final_boost'
      ? 'Tăng tốc'
      : options.difficultyPreset === 'custom'
      ? 'Tùy chỉnh'
      : 'Chuẩn HKICO';

  const actualCount = chosen.length;
  const maxScore = actualCount * blueprint.correctPoints + actualCount;
  const scoringConfig: CustomExamScoringConfig = {
    correctPoints: blueprint.correctPoints,
    wrongPenalty: blueprint.wrongPenalty,
    basePoints: actualCount,
    roundType: blueprint.roundType,
    maxScore,
    durationMinutes: blueprint.durationMinutes,
  };

  return {
    title: `Đề trộn ${presetTag} · ${blueprint.shortLabel}`,
    blueprint,
    targetDistribution,
    achievedDistribution,
    questions: chosen,
    scoringConfig,
    poolCounts,
    shortfallNotice,
    seed,
  };
}

// ============================================================================
// AUTO-GENERATED BLOCKLY REFLEX EXAM ENGINE (18 PARAMETRIC FAMILIES)
// ============================================================================

const LETTERS: OptionLetter[] = ['A', 'B', 'C', 'D'];

function buildShuffledOptions(
  rng: () => number,
  correctText: string,
  distractors: string[],
  blocksByText?: Map<string, BlockVisualNode[]>
): { options: ExamOption[]; correctAnswer: OptionLetter } {
  const uniqueTexts: string[] = [correctText];
  for (const d of distractors) {
    const clean = d.trim();
    if (clean && !uniqueTexts.includes(clean)) {
      uniqueTexts.push(clean);
    }
    if (uniqueTexts.length === 4) break;
  }
  // Safety guarantee: always 4 strictly distinct options
  let padIdx = 1;
  while (uniqueTexts.length < 4) {
    const candidate = `${correctText} (phương án khác ${padIdx})`;
    if (!uniqueTexts.includes(candidate)) uniqueTexts.push(candidate);
    padIdx += 1;
  }

  const shuffled = shuffleWithRng(uniqueTexts, rng);
  const options: ExamOption[] = shuffled.map((text, idx) => ({
    letter: LETTERS[idx],
    text: blocksByText ? undefined : text,
    blocks: blocksByText?.get(text),
  }));
  const correctIdx = shuffled.indexOf(correctText);
  return {
    options,
    correctAnswer: LETTERS[Math.max(0, correctIdx)],
  };
}

function buildNumericDistractors(correct: number, candidates: number[]): string[] {
  const out: string[] = [];
  const seen = new Set<number>([correct]);
  for (const c of candidates) {
    if (Number.isFinite(c) && !seen.has(c)) {
      seen.add(c);
      out.push(String(c));
    }
    if (out.length === 3) break;
  }
  let step = 1;
  while (out.length < 3) {
    const fallback = correct + step * 2;
    if (!seen.has(fallback)) {
      seen.add(fallback);
      out.push(String(fallback));
    }
    step += 1;
  }
  return out;
}

interface GeneratorContext {
  rng: () => number;
  seed: number;
  index: number;
}

interface ReflexGeneratorFamily {
  id: string;
  chapterId: BlocklyChapterId;
  topic: TopicCategory;
  difficulty: Question['difficulty'];
  build: (ctx: GeneratorContext) => Question;
}

function makeGenId(seed: number, familyId: string, index: number): string {
  return `blk_gen_${seed}_${familyId}_${index}`;
}

const REFLEX_FAMILIES: ReflexGeneratorFamily[] = [
  // ======================== BASIC (6 families) ========================
  {
    id: 'c1_remainder',
    chapterId: 'ch1',
    topic: 'math',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const b = randInt(rng, 3, 9);
      const q = randInt(rng, 2, 7);
      const r = randInt(rng, 1, b - 1);
      const a = b * q + r;
      const offset = randInt(rng, 2, 6);
      const ans = r + offset;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [q + offset, r, a - b, ans + 1, Math.max(0, ans - 1)])
      );
      return {
        id: makeGenId(seed, 'c1_remainder', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'math',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 1 (Phép chia lấy dư · Tr. 4)',
        prompt: `Quan sát khối lệnh Blockly dưới đây. Khi chạy chương trình, màn hình sẽ in ra giá trị bao nhiêu?`,
        visual: {
          kind: 'blocks',
          caption: 'Khối lệnh tính phần dư kết hợp phép cộng',
          stacks: [
            [
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'math',
                    shape: 'reporter',
                    parts: [
                      {
                        type: 'block',
                        block: {
                          color: 'math',
                          shape: 'reporter',
                          parts: [
                            { type: 'label', text: 'remainder of' },
                            { type: 'num', text: String(a) },
                            { type: 'label', text: '÷' },
                            { type: 'num', text: String(b) },
                          ],
                        },
                      },
                      { type: 'dropdown', text: '+' },
                      { type: 'num', text: String(offset) },
                    ],
                  },
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Bước 1: Tính phần dư của ${a} ÷ ${b}. Vì ${a} = ${b} × ${q} + ${r} nên remainder = ${r}. Bước 2: Cộng thêm ${offset} → ${r} + ${offset} = ${ans}.`,
        commonMistakeVi: `Nhầm thương nguyên (${q}) với phần dư (${r}) hoặc quên cộng thêm ${offset}.`,
      };
    },
  },
  {
    id: 'c1_var_change',
    chapterId: 'ch1',
    topic: 'variables',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const init = randInt(rng, 5, 25);
      const d1 = randInt(rng, 3, 12);
      const d2 = -randInt(rng, 2, 9);
      const ans = init + d1 + d2;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [init + d1 - d2, d1 + d2, init + d2, ans + 2])
      );
      return {
        id: makeGenId(seed, 'c1_var_change', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'variables',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 1 (Cập nhật biến · Tr. 10)',
        prompt:
          'Biến score được khởi tạo và cập nhật liên tiếp bằng 2 khối change. Giá trị cuối cùng in ra là bao nhiêu?',
        visual: {
          kind: 'blocks',
          caption: 'Cập nhật biến bằng set và change',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'score' },
                { type: 'label', text: 'to' },
                { type: 'num', text: String(init) },
              ],
            },
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'change' },
                { type: 'var', text: 'score' },
                { type: 'label', text: 'by' },
                { type: 'num', text: String(d1) },
              ],
            },
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'change' },
                { type: 'var', text: 'score' },
                { type: 'label', text: 'by' },
                { type: 'num', text: String(d2) },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                { type: 'var', text: 'score' },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Ban đầu score = ${init}. Sau lệnh change by ${d1}: score = ${init} + ${d1} = ${init + d1}. Sau lệnh change by ${d2}: score = ${init + d1} + (${d2}) = ${ans}.`,
        commonMistakeVi: `Nhầm change by ${d2} thành set score to ${d2} hoặc cộng nhầm dấu âm thành cộng dương.`,
      };
    },
  },
  {
    id: 'c2_repeat_seq',
    chapterId: 'ch2',
    topic: 'loops',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const start = randInt(rng, 1, 5);
      const step = randInt(rng, 2, 4);
      const times = randInt(rng, 4, 5);
      const seq = Array.from({ length: times }, (_, i) => start + i * step);
      const shiftedSeq = Array.from({ length: times }, (_, i) => start + (i + 1) * step);
      const shorterSeq = seq.slice(0, times - 1);
      const wrongStepSeq = Array.from({ length: times }, (_, i) => start + i * (step + 1));
      const ansText = seq.join(', ');
      const { options, correctAnswer } = buildShuffledOptions(rng, ansText, [
        shiftedSeq.join(', '),
        shorterSeq.join(', '),
        wrongStepSeq.join(', '),
      ]);
      return {
        id: makeGenId(seed, 'c2_repeat_seq', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'loops',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 2 (Vòng lặp repeat · Tr. 27)',
        prompt:
          'Quan sát vòng lặp repeat dưới đây. Dãy số đầy đủ được in ra theo đúng thứ tự là gì?',
        visual: {
          kind: 'blocks',
          caption: 'Vòng lặp in dãy số cách đều',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'Count' },
                { type: 'label', text: 'to' },
                { type: 'num', text: String(start) },
              ],
            },
            {
              color: 'loops',
              parts: [
                { type: 'label', text: 'repeat' },
                { type: 'num', text: String(times) },
                { type: 'label', text: 'times' },
              ],
              children: [
                {
                  color: 'text',
                  parts: [
                    { type: 'label', text: 'print' },
                    { type: 'var', text: 'Count' },
                  ],
                },
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'change' },
                    { type: 'var', text: 'Count' },
                    { type: 'label', text: 'by' },
                    { type: 'num', text: String(step) },
                  ],
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Lệnh print đứng TRƯỚC lệnh change nên vòng 1 in ${start}, sau đó mỗi vòng tăng thêm ${step}. Sau ${times} lần lặp ta được: ${ansText}.`,
        commonMistakeVi: `Tăng Count trước khi in nên ra dãy lệch 1 nhịp (${shiftedSeq.join(', ')}).`,
      };
    },
  },
  {
    id: 'c3_func_inputs',
    chapterId: 'ch3',
    topic: 'functions',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const k = randInt(rng, 2, 5);
      const a = randInt(rng, 3, 12);
      const b = randInt(rng, 4, 15);
      const ans = a * k + b;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [(a + b) * k, a + b, b * k + a, ans + k])
      );
      return {
        id: makeGenId(seed, 'c3_func_inputs', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'functions',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 3 (Hàm có tham số & return · Tr. 42)',
        prompt:
          'Cho hàm CALC nhận 2 tham số A, B và trả về giá trị như hình dưới. Khi chạy lệnh print gọi hàm CALC, kết quả in ra là bao nhiêu?',
        visual: {
          kind: 'blocks',
          caption: 'Hàm CALC có tham số đầu vào và giá trị trả về',
          stacks: [
            [
            {
              color: 'functions',
              shape: 'hat',
              parts: [
                { type: 'label', text: 'to CALC with: A, B' },
              ],
              children: [
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'set' },
                    { type: 'var', text: 'Res' },
                    { type: 'label', text: 'to' },
                    {
                      type: 'block',
                      block: {
                        color: 'math',
                        shape: 'reporter',
                        parts: [
                          {
                            type: 'block',
                            block: {
                              color: 'math',
                              shape: 'reporter',
                              parts: [
                                { type: 'var', text: 'A' },
                                { type: 'dropdown', text: '×' },
                                { type: 'num', text: String(k) },
                              ],
                            },
                          },
                          { type: 'dropdown', text: '+' },
                          { type: 'var', text: 'B' },
                        ],
                      },
                    },
                  ],
                },
                {
                  color: 'functions',
                  parts: [
                    { type: 'label', text: 'return' },
                    { type: 'var', text: 'Res' },
                  ],
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'functions',
                    shape: 'reporter',
                    parts: [
                      { type: 'label', text: `CALC with A: ${a}, B: ${b}` },
                    ],
                  },
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Truyền A = ${a}, B = ${b} vào hàm CALC: Res = (${a} × ${k}) + ${b} = ${a * k} + ${b} = ${ans}. Hàm return ${ans} cho lệnh print.`,
        commonMistakeVi: `Tính sai thứ tự phép toán thành (${a} + ${b}) × ${k} = ${(a + b) * k} hoặc tráo vị trí A và B.`,
      };
    },
  },
  {
    id: 'c4_str_length',
    chapterId: 'ch4',
    topic: 'text',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const phrases = [
        'HKICO 2026!',
        'Blockly Fun',
        'Go Team!',
        'Code & Win',
        'Hi Alex!',
        'Olympiad 10',
      ];
      const phrase = pickOne(rng, phrases);
      const ans = phrase.length;
      const noSpaceLen = phrase.replace(/\s+/g, '').length;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [noSpaceLen, ans - 1, ans + 1, ans - 2])
      );
      return {
        id: makeGenId(seed, 'c4_str_length', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'text',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 4 (Độ dài chuỗi · Tr. 47)',
        prompt: `Khối lệnh dưới đây đo độ dài của chuỗi "${phrase}". Kết quả in ra màn hình là bao nhiêu?`,
        visual: {
          kind: 'blocks',
          caption: 'Đo độ dài chuỗi kể cả khoảng trắng và dấu câu',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'Title' },
                { type: 'label', text: 'to' },
                { type: 'str', text: phrase },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'text',
                    shape: 'reporter',
                    parts: [
                      { type: 'label', text: 'length of' },
                      { type: 'var', text: 'Title' },
                    ],
                  },
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Khối length of đếm TẤT CẢ các ký tự bao gồm chữ cái, chữ số, dấu câu và cả khoảng trắng. Chuỗi "${phrase}" có đúng ${ans} ký tự.`,
        commonMistakeVi: `Bỏ qua khoảng trắng khi đếm (ra ${noSpaceLen}) hoặc trừ đi 1 vì nhầm với chỉ số cuối.`,
      };
    },
  },
  {
    id: 'c6_turtle_poly',
    chapterId: 'ch6',
    topic: 'colour_turtle',
    difficulty: 'basic',
    build: ({ rng, seed, index }) => {
      const shapes = [
        { name: 'hình tam giác đều (3 cạnh)', sides: 3, angle: 120 },
        { name: 'hình vuông (4 cạnh)', sides: 4, angle: 90 },
        { name: 'hình ngũ giác đều (5 cạnh)', sides: 5, angle: 72 },
        { name: 'hình lục giác đều (6 cạnh)', sides: 6, angle: 60 },
        { name: 'hình bát giác đều (8 cạnh)', sides: 8, angle: 45 },
      ];
      const target = pickOne(rng, shapes);
      const edge = pickOne(rng, [60, 80, 100, 120]);
      const makeBlock = (n: number, ang: number): BlockVisualNode[] => [
        {
          color: 'loops',
          parts: [
            { type: 'label', text: 'repeat' },
            { type: 'num', text: String(n) },
            { type: 'label', text: 'times' },
          ],
          children: [
            {
              color: 'turtle',
              parts: [
                { type: 'label', text: 'move forward by' },
                { type: 'num', text: String(edge) },
              ],
            },
            {
              color: 'turtle',
              parts: [
                { type: 'label', text: 'turn right ↻ by' },
                { type: 'num', text: `${ang}°` },
              ],
            },
          ],
        },
      ];

      const interiorAngle = 180 - target.angle;
      const wrongA = `repeat ${target.sides} · ${interiorAngle === target.angle ? target.angle + 30 : interiorAngle}°`;
      const wrongB = `repeat ${target.sides + 1} · ${target.angle}°`;
      const wrongC = `repeat ${target.sides} · ${Math.round(target.angle / 2)}°`;
      const correctKey = `repeat ${target.sides} · ${target.angle}°`;

      const blocksMap = new Map<string, BlockVisualNode[]>([
        [correctKey, makeBlock(target.sides, target.angle)],
        [wrongA, makeBlock(target.sides, interiorAngle === target.angle ? target.angle + 30 : interiorAngle)],
        [wrongB, makeBlock(target.sides + 1, target.angle)],
        [wrongC, makeBlock(target.sides, Math.round(target.angle / 2))],
      ]);

      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        correctKey,
        [wrongA, wrongB, wrongC],
        blocksMap
      );

      return {
        id: makeGenId(seed, 'c6_turtle_poly', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'colour_turtle',
        difficulty: 'basic',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 6 (Turtle Đa giác đều · Tr. 76–78)',
        prompt: `Để rùa Blockly Turtle vẽ chính xác một ${target.name} có độ dài cạnh ${edge}px, em cần chọn khối lệnh nào dưới đây?`,
        options,
        correctAnswer,
        explanationVi: `Đa giác đều ${target.sides} cạnh cần lặp ${target.sides} lần, mỗi lần tiến ${edge}px và quay góc ngoài bằng 360° ÷ ${target.sides} = ${target.angle}°.`,
        commonMistakeVi: `Nhầm góc quay ngoài (360° ÷ n = ${target.angle}°) với góc trong của đa giác (${interiorAngle}°).`,
      };
    },
  },

  // ======================== INTERMEDIATE (6 families) ========================
  {
    id: 'c1_logic_compound',
    chapterId: 'ch1',
    topic: 'logic',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const age = randInt(rng, 9, 17);
      const minAge = 10;
      const maxAge = 15;
      const inRange = age >= minAge && age <= maxAge;
      const orCond = age < 11 || age > 16;
      const notOr = !orCond;
      const ans = `${inRange}, ${orCond}, ${notOr}`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `${!inRange}, ${orCond}, ${notOr}`,
        `${inRange}, ${!orCond}, ${!notOr}`,
        `${inRange}, ${orCond}, ${!notOr}`,
      ]);
      return {
        id: makeGenId(seed, 'c1_logic_compound', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'logic',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 1 (Toán tử AND / OR / NOT · Tr. 16–18)',
        prompt: `Cho biến age = ${age}. Ba lệnh print dưới đây in ra kết quả lần lượt theo thứ tự nào?`,
        visual: {
          kind: 'blocks',
          caption: 'Đánh giá biểu thức logic AND, OR và NOT',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'age' },
                { type: 'label', text: 'to' },
                { type: 'num', text: String(age) },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'logic',
                    shape: 'boolean',
                    parts: [
                      { type: 'label', text: `(age ≥ ${minAge}) and (age ≤ ${maxAge})` },
                    ],
                  },
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'logic',
                    shape: 'boolean',
                    parts: [{ type: 'label', text: '(age < 11) or (age > 16)' }],
                  },
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'logic',
                    shape: 'boolean',
                    parts: [{ type: 'label', text: 'not ((age < 11) or (age > 16))' }],
                  },
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Với age = ${age}: Dòng 1: (${age} ≥ 10) AND (${age} ≤ 15) → ${inRange}. Dòng 2: (${age} < 11) OR (${age} > 16) → ${orCond}. Dòng 3: NOT(${orCond}) → ${notOr}.`,
        commonMistakeVi: `Nhầm dấu ≥ / ≤ với > / < hoặc quên đảo ngược kết quả ở khối NOT.`,
      };
    },
  },
  {
    id: 'c1_elseif_branch',
    chapterId: 'ch1',
    topic: 'logic',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const score = randInt(rng, 52, 96);
      const tGold = 85;
      const tSilver = 70;
      const tBronze = 58;
      const ans =
        score >= tGold
          ? 'Gold Medal'
          : score >= tSilver
          ? 'Silver Medal'
          : score >= tBronze
          ? 'Bronze Medal'
          : 'Certificate';
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        'Gold Medal',
        'Silver Medal',
        'Bronze Medal',
        'Certificate',
      ]);
      return {
        id: makeGenId(seed, 'c1_elseif_branch', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'logic',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 1 (Rẽ nhánh else if · Tr. 23–24)',
        prompt: `Cho cấu trúc rẽ nhánh if / else if / else với điểm số score = ${score}. Màn hình sẽ in ra kết quả nào?`,
        visual: {
          kind: 'blocks',
          caption: 'Phân loại huy chương theo chuỗi if / else if / else',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'score' },
                { type: 'label', text: 'to' },
                { type: 'num', text: String(score) },
              ],
            },
            {
              color: 'logic',
              parts: [
                { type: 'label', text: 'if' },
                { type: 'label', text: `score ≥ ${tGold} do` },
              ],
              children: [
                {
                  color: 'text',
                  parts: [
                    { type: 'label', text: 'print' },
                    { type: 'str', text: 'Gold Medal' },
                  ],
                },
              ],
              elseIfBranches: [
                {
                  parts: [{ type: 'label', text: `else if score ≥ ${tSilver} do` }],
                  children: [
                    {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'print' },
                        { type: 'str', text: 'Silver Medal' },
                      ],
                    },
                  ],
                },
                {
                  parts: [{ type: 'label', text: `else if score ≥ ${tBronze} do` }],
                  children: [
                    {
                      color: 'text',
                      parts: [
                        { type: 'label', text: 'print' },
                        { type: 'str', text: 'Bronze Medal' },
                      ],
                    },
                  ],
                },
              ],
              elseLabel: 'else',
              elseChildren: [
                {
                  color: 'text',
                  parts: [
                    { type: 'label', text: 'print' },
                    { type: 'str', text: 'Certificate' },
                  ],
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Kiểm tra từ trên xuống với score = ${score}: nhánh ĐẦU TIÊN thỏa điều kiện là "${ans}". Các nhánh else if / else phía sau đều bị bỏ qua.`,
        commonMistakeVi: `Kiểm tra ngược từ dưới lên hoặc tưởng nhiều nhánh cùng chạy nếu cùng thỏa điều kiện.`,
      };
    },
  },
  {
    id: 'c2_while_until',
    chapterId: 'ch2',
    topic: 'loops',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const useUntil = rng() < 0.5;
      const start = randInt(rng, 2, 6);
      const step = randInt(rng, 3, 5);
      const limit = start + step * randInt(rng, 3, 5) + randInt(rng, 0, step - 1);
      let count = start;
      let printed = 0;
      while (useUntil ? !(count > limit) : count <= limit) {
        printed += 1;
        count += step;
      }
      const ans = `In ${printed} lần · Count cuối = ${count}`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `In ${printed} lần · Count cuối = ${count - step}`,
        `In ${printed + 1} lần · Count cuối = ${count}`,
        `In ${Math.max(1, printed - 1)} lần · Count cuối = ${count - step}`,
      ]);
      return {
        id: makeGenId(seed, 'c2_while_until', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'loops',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 2 (repeat while vs repeat until · Tr. 28–31)',
        prompt: `Chạy chương trình dùng "${useUntil ? 'repeat until' : 'repeat while'}" dưới đây. Chữ "HKICO" được in bao nhiêu lần và giá trị biến Count ngay sau khi thoát vòng lặp là bao nhiêu?`,
        visual: {
          kind: 'blocks',
          caption: useUntil ? 'Vòng lặp repeat until' : 'Vòng lặp repeat while',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'Count' },
                { type: 'label', text: 'to' },
                { type: 'num', text: String(start) },
              ],
            },
            {
              color: 'loops',
              parts: [
                { type: 'label', text: useUntil ? 'repeat until' : 'repeat while' },
                {
                  type: 'block',
                  block: {
                    color: 'logic',
                    shape: 'boolean',
                    parts: [
                      { type: 'var', text: 'Count' },
                      { type: 'dropdown', text: useUntil ? '>' : '≤' },
                      { type: 'num', text: String(limit) },
                    ],
                  },
                },
              ],
              children: [
                {
                  color: 'text',
                  parts: [
                    { type: 'label', text: 'print' },
                    { type: 'str', text: 'HKICO' },
                  ],
                },
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'change' },
                    { type: 'var', text: 'Count' },
                    { type: 'label', text: 'by' },
                    { type: 'num', text: String(step) },
                  ],
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                { type: 'var', text: 'Count' },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Count nhận các giá trị chạy vòng lặp: ${Array.from({ length: printed }, (_, i) => start + i * step).join(', ')} (gồm ${printed} lần in). Ở lần cuối, Count tăng thêm ${step} thành ${count} (> ${limit}) nên thoát vòng lặp.`,
        commonMistakeVi: `Quên bước tăng Count cuối cùng trước khi vòng lặp kiểm tra lại điều kiện dừng (nghĩ Count cuối = ${count - step}).`,
      };
    },
  },
  {
    id: 'c3_nested_func',
    chapterId: 'ch3',
    topic: 'functions',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const a = randInt(rng, 4, 18);
      const b = randInt(rng, 5, 19);
      const c = randInt(rng, 2, 8);
      // Make (a + b) even or cleanly divisible by 2
      const bAdj = (a + b) % 2 === 0 ? b : b + 1;
      const sumVal = a + bAdj;
      const ans = sumVal / 2 + c;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [sumVal + c, (sumVal + c) / 2, sumVal / 2, ans + 2])
      );
      return {
        id: makeGenId(seed, 'c3_nested_func', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'functions',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 3 (Gọi hàm lồng nhau · Tr. 43)',
        prompt:
          'Hàm SUM(A, B) trả về A + B, còn hàm BONUS(X, Y, Z) gọi lồng hàm SUM rồi chia 2 và cộng Z. Kết quả in ra màn hình là bao nhiêu?',
        visual: {
          kind: 'blocks',
          caption: 'Gọi hàm lồng nhau (SUM bên trong BONUS)',
          stacks: [
            [
            {
              color: 'functions',
              shape: 'hat',
              parts: [{ type: 'label', text: 'to SUM with: A, B' }],
              children: [
                {
                  color: 'functions',
                  parts: [{ type: 'label', text: 'return (A + B)' }],
                },
              ],
            },
            {
              color: 'functions',
              shape: 'hat',
              parts: [{ type: 'label', text: 'to BONUS with: X, Y, Z' }],
              children: [
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'set' },
                    { type: 'var', text: 'Avg' },
                    { type: 'label', text: 'to (SUM with X, Y) ÷ 2' },
                  ],
                },
                {
                  color: 'functions',
                  parts: [{ type: 'label', text: 'return (Avg + Z)' }],
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: `print BONUS with X: ${a}, Y: ${bAdj}, Z: ${c}` },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Hàm SUM(${a}, ${bAdj}) trả về ${sumVal}. Tiếp theo Avg = ${sumVal} ÷ 2 = ${sumVal / 2}. Cuối cùng BONUS trả về ${sumVal / 2} + ${c} = ${ans}.`,
        commonMistakeVi: `Cộng cả Z rồi mới chia 2 hoặc quên phép chia ÷ 2 trước khi cộng Z.`,
      };
    },
  },
  {
    id: 'c4_substring',
    chapterId: 'ch4',
    topic: 'text',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const bank = [
        { text: 'Blockly is super fun!', start: 1, end: 7 },
        { text: 'Blockly is super fun!', start: 12, end: 16 },
        { text: 'Today is a sunny day.', start: 12, end: 16 },
        { text: 'HKICO Gold Winner!', start: 7, end: 10 },
        { text: 'Learn coding daily.', start: 7, end: 12 },
      ];
      const item = pickOne(rng, bank);
      // Blockly uses 1-based inclusive indices!
      const ans = item.text.slice(item.start - 1, item.end);
      const zeroBased = item.text.slice(item.start, item.end + 1);
      const exclEnd = item.text.slice(item.start - 1, item.end - 1);
      const plusOne = item.text.slice(item.start - 1, Math.min(item.text.length, item.end + 1));
      const { options, correctAnswer } = buildShuffledOptions(rng, `"${ans}"`, [
        `"${zeroBased}"`,
        `"${exclEnd}"`,
        `"${plusOne}"`,
      ]);
      return {
        id: makeGenId(seed, 'c4_substring', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'text',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 4 (Cắt chuỗi get substring · Tr. 50)',
        prompt: `Cho chuỗi text = "${item.text}". Khối lệnh get substring đánh số từ 1 dưới đây sẽ in ra chuỗi con nào?`,
        visual: {
          kind: 'blocks',
          caption: 'Cắt chuỗi con theo chỉ số bắt đầu từ 1 (inclusive)',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set' },
                { type: 'var', text: 'text' },
                { type: 'label', text: 'to' },
                { type: 'str', text: item.text },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                {
                  type: 'block',
                  block: {
                    color: 'text',
                    shape: 'reporter',
                    parts: [
                      { type: 'label', text: 'in text' },
                      { type: 'var', text: 'text' },
                      { type: 'label', text: 'get substring from letter #' },
                      { type: 'num', text: String(item.start) },
                      { type: 'label', text: 'to letter #' },
                      { type: 'num', text: String(item.end) },
                    ],
                  },
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Blockly đánh số ký tự từ 1 và LẤY BAO GỒM cả vị trí bắt đầu (#${item.start}) lẫn kết thúc (#${item.end}). Đếm cả dấu cách ta thu được chính xác "${ans}".`,
        commonMistakeVi: `Đếm vị trí từ 0 (ra "${zeroBased}") hoặc bỏ sót ký tự cuối tại vị trí #${item.end} (ra "${exclEnd}").`,
      };
    },
  },
  {
    id: 'c5_list_lookup',
    chapterId: 'ch5',
    topic: 'lists',
    difficulty: 'intermediate',
    build: ({ rng, seed, index }) => {
      const palette = ['Red', 'Blue', 'Green', 'Yellow', 'Purple', 'Orange'];
      const chosen = shuffleWithRng(palette, rng).slice(0, 4);
      const list = [chosen[0], chosen[1], chosen[2], chosen[1], chosen[3]];
      const missingItem = palette.find((c) => !list.includes(c)) ?? 'Pink';
      const fromEndPos = randInt(rng, 2, 4);
      const itemFromEnd = list[list.length - fromEndPos];
      const lastPos = list.lastIndexOf(chosen[1]) + 1; // 1-based -> 4
      const ans = `${itemFromEnd}, ${lastPos}, 0`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `${list[fromEndPos - 1]}, ${lastPos}, 0`,
        `${itemFromEnd}, ${list.indexOf(chosen[1]) + 1}, 0`,
        `${itemFromEnd}, ${lastPos - 1}, -1`,
      ]);
      return {
        id: makeGenId(seed, 'c5_list_lookup', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'lists',
        difficulty: 'intermediate',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 5 (Truy xuất & Tìm kiếm List · Tr. 55–57)',
        prompt: `Cho danh sách Colours = [${list.map((c) => `"${c}"`).join(', ')}]. Ba lệnh print dưới đây lần lượt in ra kết quả nào?`,
        visual: {
          kind: 'blocks',
          caption: 'Truy xuất # from end và find last occurrence',
          stacks: [
            [
            {
              color: 'lists',
              parts: [
                { type: 'label', text: `set Colours to create list with [${list.join(', ')}]` },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print in list Colours get # from end' },
                { type: 'num', text: String(fromEndPos) },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print in list Colours find last occurrence of' },
                { type: 'str', text: chosen[1] },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print in list Colours find first occurrence of' },
                { type: 'str', text: missingItem },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `1) Đếm ngược từ cuối lên vị trí ${fromEndPos} là "${itemFromEnd}". 2) "${chosen[1]}" xuất hiện lần cuối ở vị trí #${lastPos} (đánh số từ 1). 3) "${missingItem}" không có trong danh sách nên trả về 0.`,
        commonMistakeVi: `Đếm từ đầu thay vì đếm từ cuối ở lệnh # from end, hoặc nghĩ phần tử không tồn tại trả về -1 thay vì 0.`,
      };
    },
  },

  // ======================== ADVANCED (6 families) ========================
  {
    id: 'c2_break_sum',
    chapterId: 'ch2',
    topic: 'loops',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const limit = randInt(rng, 7, 10);
      const breakAt = randInt(rng, 4, limit - 1);
      let count = 1;
      let sum = 0;
      while (count <= limit) {
        sum += count;
        count += 1;
        if (count === breakAt) {
          break;
        }
      }
      const sumWithBreak = sum + breakAt;
      const fullSum = (limit * (limit + 1)) / 2;
      const ans = `Sum = ${sum}, Count = ${count}`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `Sum = ${sumWithBreak}, Count = ${count}`,
        `Sum = ${sum}, Count = ${count - 1}`,
        `Sum = ${fullSum}, Count = ${limit + 1}`,
      ]);
      return {
        id: makeGenId(seed, 'c2_break_sum', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'loops',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 2 (Cộng dồn & break out of loop · Tr. 31–33)',
        prompt:
          'Theo dõi từng vòng lặp của chương trình có lệnh cộng dồn Sum và thoát sớm break out of loop dưới đây. Kết quả in ra sau vòng lặp là gì?',
        visual: {
          kind: 'blocks',
          caption: 'Vòng lặp cộng dồn kết hợp break out of loop',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set Count to' },
                { type: 'num', text: '1' },
                { type: 'label', text: '· set Sum to' },
                { type: 'num', text: '0' },
              ],
            },
            {
              color: 'loops',
              parts: [
                { type: 'label', text: 'repeat while Count ≤' },
                { type: 'num', text: String(limit) },
              ],
              children: [
                {
                  color: 'variables',
                  parts: [{ type: 'label', text: 'set Sum to Sum + Count' }],
                },
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'change Count by' },
                    { type: 'num', text: '1' },
                  ],
                },
                {
                  color: 'logic',
                  parts: [
                    { type: 'label', text: 'if Count =' },
                    { type: 'num', text: String(breakAt) },
                    { type: 'label', text: 'do' },
                  ],
                  children: [
                    {
                      color: 'loops',
                      parts: [{ type: 'label', text: 'break out of loop' }],
                    },
                  ],
                },
              ],
            },
            {
              color: 'text',
              parts: [{ type: 'label', text: 'print Sum · print Count' }],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Sum cộng dồn các giá trị Count từ 1 đến ${breakAt - 1}: ${Array.from({ length: breakAt - 1 }, (_, i) => i + 1).join(' + ')} = ${sum}. Ngay sau khi cộng ${breakAt - 1}, lệnh change tăng Count thành ${breakAt} → điều kiện if đúng → break thoát vòng lặp ngay trước khi cộng ${breakAt}. Vậy Sum = ${sum}, Count = ${count}.`,
        commonMistakeVi: `Cộng luôn cả ${breakAt} vào Sum (ra ${sumWithBreak}) hoặc quên Count đã tăng thành ${count} trước khi break.`,
      };
    },
  },
  {
    id: 'c2_countdown_lines',
    chapterId: 'ch2',
    topic: 'loops',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const start = pickOne(rng, [12, 15, 18, 20]);
      const step = pickOne(rng, [2, 3, 4]);
      const vals: number[] = [];
      let c = start;
      while (c >= 1) {
        vals.push(c);
        c -= step;
      }
      const totalLines = vals.length + 1;
      const lastNum = vals[vals.length - 1];
      const ans = `${totalLines} dòng · số cuối là ${lastNum}`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `${vals.length} dòng · số cuối là ${lastNum}`,
        `${totalLines + 1} dòng · số cuối là ${c}`,
        `${totalLines} dòng · số cuối là ${lastNum - step}`,
      ]);
      return {
        id: makeGenId(seed, 'c2_countdown_lines', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'loops',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 2 (Đếm ngược Timer Clock · Tr. 33)',
        prompt:
          'Quan sát đồng hồ đếm ngược bước nhảy đều dưới đây. Tổng số dòng in ra (tính cả dòng "Time Out!") và con số cuối cùng được in trước "Time Out!" là gì?',
        visual: {
          kind: 'blocks',
          caption: 'Đếm ngược với bước giảm cố định',
          stacks: [
            [
            {
              color: 'variables',
              parts: [
                { type: 'label', text: 'set Count to' },
                { type: 'num', text: String(start) },
              ],
            },
            {
              color: 'loops',
              parts: [{ type: 'label', text: 'repeat while Count ≥ 1' }],
              children: [
                {
                  color: 'text',
                  parts: [
                    { type: 'label', text: 'print' },
                    { type: 'var', text: 'Count' },
                  ],
                },
                {
                  color: 'variables',
                  parts: [
                    { type: 'label', text: 'set Count to Count -' },
                    { type: 'num', text: String(step) },
                  ],
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                { type: 'str', text: 'Time Out!' },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Các số được in thỏa Count ≥ 1 là: ${vals.join(', ')} (${vals.length} dòng), số cuối cùng là ${lastNum} (vì ${lastNum} - ${step} = ${c} < 1 nên dừng). Cộng thêm 1 dòng "Time Out!" bên ngoài vòng lặp → tổng ${totalLines} dòng.`,
        commonMistakeVi: `Quên cộng dòng "Time Out!" hoặc đếm nhầm cả giá trị âm/0 (${c}) khi thoát vòng lặp.`,
      };
    },
  },
  {
    id: 'c3_func_loop_acc',
    chapterId: 'ch3',
    topic: 'functions',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const mul = randInt(rng, 2, 3);
      const add = randInt(rng, 1, 4);
      const n = randInt(rng, 3, 5);
      let total = 0;
      const steps: string[] = [];
      for (let i = 1; i <= n; i += 1) {
        const v = i * mul + add;
        total += v;
        steps.push(`F(${i})=${v}`);
      }
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(total),
        buildNumericDistractors(total, [
          total - (n * mul + add),
          total + add,
          (n * (n + 1)) / 2 * mul + add,
          total + mul,
        ])
      );
      return {
        id: makeGenId(seed, 'c3_func_loop_acc', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'functions',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 3 (Hàm return trong vòng lặp · Tr. 42–44)',
        prompt:
          'Chương trình dưới đây gọi hàm F(x) bên trong vòng lặp để cộng dồn vào biến Total. Giá trị Total được in ra cuối cùng là bao nhiêu?',
        visual: {
          kind: 'blocks',
          caption: 'Kết hợp hàm có return với vòng lặp cộng dồn',
          stacks: [
            [
            {
              color: 'functions',
              shape: 'hat',
              parts: [{ type: 'label', text: 'to F with: x' }],
              children: [
                {
                  color: 'functions',
                  parts: [{ type: 'label', text: `return (x × ${mul} + ${add})` }],
                },
              ],
            },
            {
              color: 'variables',
              parts: [{ type: 'label', text: 'set Total to 0 · set i to 1' }],
            },
            {
              color: 'loops',
              parts: [
                { type: 'label', text: 'repeat' },
                { type: 'num', text: String(n) },
                { type: 'label', text: 'times' },
              ],
              children: [
                {
                  color: 'variables',
                  parts: [{ type: 'label', text: 'change Total by (F with x: i)' }],
                },
                {
                  color: 'variables',
                  parts: [{ type: 'label', text: 'change i by 1' }],
                },
              ],
            },
            {
              color: 'text',
              parts: [
                { type: 'label', text: 'print' },
                { type: 'var', text: 'Total' },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Chạy i từ 1 đến ${n}: ${steps.join(', ')}. Tổng cộng dồn Total = ${steps.map((s) => s.split('=')[1]).join(' + ')} = ${total}.`,
        commonMistakeVi: `Chỉ cộng hằng số ${add} một lần ở cuối thay vì cộng trong mỗi lần gọi hàm F(i).`,
      };
    },
  },
  {
    id: 'c5_list_mutate',
    chapterId: 'ch5',
    topic: 'lists',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const base = [randInt(rng, 2, 5), randInt(rng, 6, 9), randInt(rng, 10, 14), randInt(rng, 15, 19)];
      const insertedVal = randInt(rng, 21, 35);
      const insertPos = 2; // 1-based
      const afterRemove = base.slice(1); // remove first
      const afterInsert = [
        ...afterRemove.slice(0, insertPos - 1),
        insertedVal,
        ...afterRemove.slice(insertPos - 1),
      ];
      // Mistake 1: set (overwrite) instead of insert
      const overwriteWrong = [...afterRemove];
      overwriteWrong[insertPos - 1] = insertedVal;
      // Mistake 2: forget remove first
      const noRemoveWrong = [
        ...base.slice(0, insertPos - 1),
        insertedVal,
        ...base.slice(insertPos - 1),
      ];
      // Mistake 3: remove last instead of first
      const removeLast = base.slice(0, -1);
      const removeLastWrong = [
        ...removeLast.slice(0, insertPos - 1),
        insertedVal,
        ...removeLast.slice(insertPos - 1),
      ];

      const ans = afterInsert.join(', ');
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        overwriteWrong.join(', '),
        noRemoveWrong.join(', '),
        removeLastWrong.join(', '),
      ]);
      return {
        id: makeGenId(seed, 'c5_list_mutate', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'lists',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 5 (remove first + insert at # · Tr. 59–63)',
        prompt:
          'Cho danh sách Numbers thực hiện liên tiếp 2 thao tác: remove first rồi insert at # 2. Danh sách cuối cùng được in ra là gì?',
        visual: {
          kind: 'blocks',
          caption: 'Biến đổi danh sách với remove và insert at #',
          stacks: [
            [
            {
              color: 'lists',
              parts: [{ type: 'label', text: `set Numbers to create list with [${base.join(', ')}]` }],
            },
            {
              color: 'lists',
              parts: [{ type: 'label', text: 'in list Numbers remove first' }],
            },
            {
              color: 'lists',
              parts: [
                { type: 'label', text: `in list Numbers insert at # ${insertPos} as` },
                { type: 'num', text: String(insertedVal) },
              ],
            },
            {
              color: 'text',
              parts: [{ type: 'label', text: 'print Numbers' }],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Bước 1: remove first xóa ${base[0]} → danh sách còn [${afterRemove.join(', ')}]. Bước 2: insert at # ${insertPos} as ${insertedVal} CHÈN ${insertedVal} vào vị trí #2 và đẩy ${afterRemove[1]} lùi về sau → [${ans}].`,
        commonMistakeVi: `Nhầm insert at # (chèn thêm) với set # (ghi đè mất ${afterRemove[1]} → ${overwriteWrong.join(', ')}).`,
      };
    },
  },
  {
    id: 'c5_foreach_filter',
    chapterId: 'ch5',
    topic: 'lists',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const nums = [
        randInt(rng, 2, 7),
        randInt(rng, 8, 13),
        randInt(rng, 3, 9),
        randInt(rng, 10, 16),
        randInt(rng, 4, 12),
      ];
      const threshold = 7;
      const wantEven = rng() < 0.5;
      const matched = nums.filter((v) => (wantEven ? v % 2 === 0 : v > threshold));
      // Ensure at least 1 matched item
      if (matched.length === 0) {
        nums[1] = wantEven ? 10 : 12;
      }
      const finalMatched = nums.filter((v) => (wantEven ? v % 2 === 0 : v > threshold));
      const ans = finalMatched.reduce((s, v) => s + v, 0);
      const totalAll = nums.reduce((s, v) => s + v, 0);
      const oppositeSum = totalAll - ans;
      const { options, correctAnswer } = buildShuffledOptions(
        rng,
        String(ans),
        buildNumericDistractors(ans, [totalAll, oppositeSum, finalMatched.length, ans + 2])
      );
      const condText = wantEven ? 'i is even' : `i > ${threshold}`;
      return {
        id: makeGenId(seed, 'c5_foreach_filter', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'lists',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 5 (Duyệt for each lọc tổng · Tr. 61)',
        prompt: `Chương trình dùng vòng lặp "for each item i in list" để cộng dồn các phần tử thỏa điều kiện (${condText}). Giá trị Sum được in ra là bao nhiêu?`,
        visual: {
          kind: 'blocks',
          caption: 'Duyệt danh sách bằng for each kết hợp điều kiện lọc',
          stacks: [
            [
            {
              color: 'variables',
              parts: [{ type: 'label', text: 'set Sum to 0' }],
            },
            {
              color: 'loops',
              parts: [
                { type: 'label', text: `for each item i in list [${nums.join(', ')}]` },
              ],
              children: [
                {
                  color: 'logic',
                  parts: [{ type: 'label', text: `if (${condText}) do` }],
                  children: [
                    {
                      color: 'variables',
                      parts: [{ type: 'label', text: 'change Sum by i' }],
                    },
                  ],
                },
              ],
            },
            {
              color: 'text',
              parts: [{ type: 'label', text: 'print Sum' }],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Các phần tử thỏa điều kiện (${condText}) là: ${finalMatched.join(', ')}. Tổng của chúng là ${finalMatched.join(' + ')} = ${ans}.`,
        commonMistakeVi: `Cộng tất cả phần tử trong danh sách (${totalAll}) hoặc cộng nhầm nhóm phần tử ngược lại (${oppositeSum}).`,
      };
    },
  },
  {
    id: 'c6_turtle_nested_pen',
    chapterId: 'ch6',
    topic: 'colour_turtle',
    difficulty: 'advanced',
    build: ({ rng, seed, index }) => {
      const outer = randInt(rng, 3, 5);
      const inner = pickOne(rng, [4, 5]);
      const angle = inner === 4 ? 90 : 144;
      const drawLen = pickOne(rng, [30, 40, 50, 60]);
      const gapLen = pickOne(rng, [80, 100, 120, 150]);
      const inkedTotal = outer * inner * drawLen;
      const totalWithPenUp = inkedTotal + outer * gapLen;
      const singleShape = inner * drawLen;
      const sumLoopWrong = (outer + inner) * drawLen;
      const ans = `${inkedTotal} pixel`;
      const { options, correctAnswer } = buildShuffledOptions(rng, ans, [
        `${totalWithPenUp} pixel`,
        `${singleShape} pixel`,
        `${sumLoopWrong} pixel`,
      ]);
      return {
        id: makeGenId(seed, 'c6_turtle_nested_pen', index),
        examId: BLOCKLY_GENERATED_EXAM_ID,
        number: index + 1,
        topic: 'colour_turtle',
        difficulty: 'advanced',
        sourceRef: 'Sinh tự động chuẩn HKICO · Chương 6 (Turtle Vòng lặp lồng & pen up · Tr. 82–83)',
        prompt:
          'Xét chương trình Turtle sử dụng vòng lặp lồng nhau kết hợp "pen up" và "pen down" dưới đây. Tổng chiều dài NÉT VẼ CÓ MỰC mà rùa vẽ lên màn hình là bao nhiêu?',
        visual: {
          kind: 'blocks',
          caption: 'Vòng lặp lồng Turtle với pen up / pen down',
          stacks: [
            [
            {
              color: 'loops',
              parts: [
                { type: 'label', text: 'repeat' },
                { type: 'num', text: String(outer) },
                { type: 'label', text: 'times' },
              ],
              children: [
                {
                  color: 'loops',
                  parts: [
                    { type: 'label', text: 'repeat' },
                    { type: 'num', text: String(inner) },
                    { type: 'label', text: 'times' },
                  ],
                  children: [
                    {
                      color: 'turtle',
                      parts: [
                        { type: 'label', text: 'move forward by' },
                        { type: 'num', text: String(drawLen) },
                      ],
                    },
                    {
                      color: 'turtle',
                      parts: [
                        { type: 'label', text: 'turn right ↻ by' },
                        { type: 'num', text: `${angle}°` },
                      ],
                    },
                  ],
                },
                { color: 'turtle', parts: [{ type: 'label', text: 'pen up' }] },
                {
                  color: 'turtle',
                  parts: [
                    { type: 'label', text: 'move forward by' },
                    { type: 'num', text: String(gapLen) },
                  ],
                },
                { color: 'turtle', parts: [{ type: 'label', text: 'pen down' }] },
                {
                  color: 'turtle',
                  parts: [
                    { type: 'label', text: 'turn right ↻ by' },
                    { type: 'num', text: `${Math.round(360 / outer)}°` },
                  ],
                },
              ],
            },
            ],
          ],
        },
        options,
        correctAnswer,
        explanationVi: `Mỗi hình có ${inner} nét × ${drawLen}px = ${singleShape}px có mực. Vòng ngoài lặp ${outer} lần nên tổng nét có mực = ${outer} × ${singleShape} = ${inkedTotal} pixel. Đoạn tiến ${gapLen}px nằm sau "pen up" nên KHÔNG vẽ mực.`,
        commonMistakeVi: `Cộng cả quãng đường di chuyển lúc đã nhấc bút pen up (ra ${totalWithPenUp} pixel) hoặc cộng số vòng lặp (${outer} + ${inner}) thay vì nhân.`,
      };
    },
  },
];

export interface GenerateReflexExamOptions {
  blueprintId: BlueprintId;
  difficultyPreset: DifficultyPresetId;
  customDistribution?: DifficultyDistribution;
  focusChapters?: BlocklyChapterId[];
  focusTopics?: TopicCategory[];
  seed?: number;
  titleOverride?: string;
}

export interface GeneratedReflexExamResult {
  title: string;
  blueprint: HkicoBlueprintSpec;
  distribution: DifficultyDistribution;
  questions: Question[];
  scoringConfig: CustomExamScoringConfig;
  seed: number;
}

/**
 * Dynamically generates a brand-new, mathematically verified Blockly HKICO exam
 * matching the official Easy / Medium / Hard blueprint and all 6 textbook chapters.
 */
export function generateBlocklyReflexExam(
  options: GenerateReflexExamOptions
): GeneratedReflexExamResult {
  const blueprint = HKICO_BLUEPRINTS[options.blueprintId];
  const seed = options.seed ?? Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0);
  const rng = createSeededRng(seed);

  const distribution =
    options.difficultyPreset === 'custom' && options.customDistribution
      ? normalizeDifficultyDistribution(options.customDistribution, blueprint.questionCount)
      : { ...blueprint.presets[options.difficultyPreset === 'custom' ? 'standard' : options.difficultyPreset] };

  const chapterFilter =
    options.focusChapters && options.focusChapters.length > 0
      ? new Set(options.focusChapters)
      : null;
  const topicFilter =
    options.focusTopics && options.focusTopics.length > 0
      ? new Set(options.focusTopics)
      : null;

  const getFamiliesForTier = (tier: Question['difficulty']): ReflexGeneratorFamily[] => {
    const tierAll = REFLEX_FAMILIES.filter((f) => f.difficulty === tier);
    const matched = tierAll.filter((f) => {
      if (chapterFilter && !chapterFilter.has(f.chapterId)) return false;
      if (topicFilter && !topicFilter.has(f.topic)) return false;
      return true;
    });
    if (matched.length > 0) return matched;
    // Fallback to chapter/topic match across any tier only if this tier has none, else tierAll
    const anyTierMatched = REFLEX_FAMILIES.filter((f) => {
      if (chapterFilter && !chapterFilter.has(f.chapterId)) return false;
      if (topicFilter && !topicFilter.has(f.topic)) return false;
      return true;
    });
    return anyTierMatched.length > 0 ? anyTierMatched : tierAll;
  };

  const questions: Question[] = [];
  const tiers: Array<{ key: Question['difficulty']; count: number }> = [
    { key: 'basic', count: distribution.basic },
    { key: 'intermediate', count: distribution.intermediate },
    { key: 'advanced', count: distribution.advanced },
  ];

  for (const { key, count } of tiers) {
    if (count <= 0) continue;
    const families = shuffleWithRng(getFamiliesForTier(key), rng);
    for (let i = 0; i < count; i += 1) {
      const fam = families[i % families.length];
      const q = fam.build({ rng, seed, index: questions.length });
      let figureUrls = q.figureUrls;
      if ((!figureUrls || figureUrls.length === 0) && q.visual) {
        const rendered = renderQuestionVisualToAuthenticImageUrl(q.visual);
        if (rendered) {
          figureUrls = [rendered];
        }
      }
      // Preserve target tier label if a chapter/topic filter borrowed from a neighboring tier
      questions.push({
        ...q,
        ...(figureUrls && figureUrls.length > 0 ? { figureUrls } : {}),
        difficulty: key,
        number: questions.length + 1,
      });
    }
  }

  const presetTag =
    options.difficultyPreset === 'hardcore'
      ? 'Hardcore'
      : options.difficultyPreset === 'final_boost'
      ? 'Tăng tốc'
      : options.difficultyPreset === 'custom'
      ? 'Tùy chỉnh'
      : 'Chuẩn HKICO';

  const scoringConfig: CustomExamScoringConfig = {
    correctPoints: blueprint.correctPoints,
    wrongPenalty: blueprint.wrongPenalty,
    basePoints: questions.length,
    roundType: blueprint.roundType,
    maxScore: questions.length * blueprint.correctPoints + questions.length,
    durationMinutes: blueprint.durationMinutes,
  };

  return {
    title:
      options.titleOverride ??
      `Đề sinh phản xạ Blockly (${presetTag}) · ${blueprint.shortLabel}`,
    blueprint,
    distribution,
    questions,
    scoringConfig,
    seed,
  };
}

/** Determine which Blockly chapters correspond to a student's weak topics. */
export function inferWeakBlocklyChapters(attempts: ExamAttempt[]): BlocklyChapterId[] {
  const topicErrors = new Map<TopicCategory, number>();
  for (const att of attempts) {
    for (const ans of att.answers) {
      if (!ans.isCorrect) {
        topicErrors.set(ans.topic, (topicErrors.get(ans.topic) ?? 0) + 1);
      }
    }
  }
  const rankedTopics = Array.from(topicErrors.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([topic]) => topic);

  const topicToChapter: Record<TopicCategory, BlocklyChapterId> = {
    math: 'ch1',
    variables: 'ch1',
    logic: 'ch1',
    loops: 'ch2',
    functions: 'ch3',
    text: 'ch4',
    lists: 'ch5',
    colour_turtle: 'ch6',
    blockly_core: 'ch6',
  };

  const chapters = new Set<BlocklyChapterId>();
  for (const t of rankedTopics) {
    chapters.add(topicToChapter[t]);
  }
  return Array.from(chapters);
}

/** Maps a chapterId to its curriculum question IDs (for quick drill launching). */
export function getCurriculumQuestionIdsByChapter(chapterId: BlocklyChapterId): string[] {
  return BLOCKLY_CURRICULUM_QUESTIONS.filter(
    (q) => BLOCKLY_CURRICULUM_QUESTION_META[q.id]?.chapterId === chapterId
  ).map((q) => q.id);
}

// ============================================================================
// LOCAL CACHE FOR DYNAMICALLY GENERATED QUESTIONS (HISTORY / RESULT RELOAD)
// ============================================================================

const GENERATED_CACHE_KEY = 'hkico_generated_questions_cache_v1';
const MAX_CACHED_GENERATED_QUESTIONS = 180;

export function loadPersistedGeneratedQuestions(): Question[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(GENERATED_CACHE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is Question =>
        Boolean(item) &&
        typeof item.id === 'string' &&
        typeof item.prompt === 'string' &&
        Array.isArray(item.options)
    );
  } catch {
    return [];
  }
}

export function persistGeneratedQuestions(newQuestions: Question[]): Question[] {
  const existing = loadPersistedGeneratedQuestions();
  const byId = new Map<string, Question>();
  for (const q of newQuestions) {
    byId.set(q.id, q);
  }
  for (const q of existing) {
    if (!byId.has(q.id)) {
      byId.set(q.id, q);
    }
  }
  const merged = Array.from(byId.values()).slice(0, MAX_CACHED_GENERATED_QUESTIONS);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(GENERATED_CACHE_KEY, JSON.stringify(merged));
    }
  } catch {
    // Ignore quota errors
  }
  return merged;
}

export { BLOCKLY_CURRICULUM_EXAM_ID, BLOCKLY_GENERATED_EXAM_ID };
