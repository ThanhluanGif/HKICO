import type { CourseSubject, ExamPaper, Question, TopicCategory } from '../types/exam';
import type {
  DraftDifficultyLevel,
  HkicoGroup,
  QuestionSkillDraftReport,
  QuestionSkillTagDraft,
  SkillEdge,
  SkillEdgeType,
  SkillNode,
} from '../types/knowledgeGraph';
import {
  KNOWLEDGE_GRAPH_EDGES,
  KNOWLEDGE_GRAPH_SKILLS,
} from '../data/knowledgeGraphSeed';

const VALID_EDGE_TYPES = new Set<SkillEdgeType>([
  'prerequisite',
  'reinforces',
  'extends',
  'sibling',
]);

/** Ánh xạ môn học hiện có sang nhóm thi HKICO 2026 (A/B/C). */
export function getHkicoGroupBySubject(subject: CourseSubject): HkicoGroup {
  if (subject === 'scratch') return 'A';
  if (subject === 'python') return 'C';
  return 'B';
}

/** Ánh xạ nhóm thi HKICO 2026 sang môn học tương ứng. */
export function getSubjectByHkicoGroup(group: HkicoGroup): CourseSubject {
  if (group === 'A') return 'scratch';
  if (group === 'C') return 'python';
  return 'blockly';
}

export interface GradeGroupResolution {
  gradeNumber: number | null;
  group: HkicoGroup | null;
  isEligibleHkico2026: boolean;
  /** Nhóm C (Lớp 8–12) hỗ trợ biến thể mật độ gọn cho Lớp 10–12 ở Lát 2 */
  densityVariant: 'standard' | 'compact';
  note?: string;
}

/**
 * Phân nhóm tự động theo thể lệ HKICO 2026 từ chuỗi khối lớp (ví dụ "Lớp 5", "7A1", "10").
 * - Lớp 2–4  -> Nhóm A (Scratch)
 * - Lớp 5–7  -> Nhóm B (Blockly)
 * - Lớp 8–12 -> Nhóm C (Python; Lớp 10–12 gắn cờ densityVariant = 'compact')
 * - Lớp 1    -> ngoài thể lệ HKICO 2026 (`group: null`, `isEligibleHkico2026: false`)
 */
export function resolveHkico2026GroupByGrade(
  gradeInput: string | number | null | undefined
): GradeGroupResolution {
  const raw = String(gradeInput ?? '').trim();
  const match = raw.match(/\d{1,2}/);
  if (!match) {
    return {
      gradeNumber: null,
      group: null,
      isEligibleHkico2026: false,
      densityVariant: 'standard',
      note: 'Chưa xác định được khối lớp hợp lệ (Lớp 2–12).',
    };
  }
  const num = Number(match[0]);
  if (num === 1) {
    return {
      gradeNumber: 1,
      group: null,
      isEligibleHkico2026: false,
      densityVariant: 'standard',
      note: 'Lớp 1 nằm ngoài thể lệ HKICO 2026 (chỉ hỗ trợ mở rộng chế độ làm quen về sau).',
    };
  }
  if (num >= 2 && num <= 4) {
    return {
      gradeNumber: num,
      group: 'A',
      isEligibleHkico2026: true,
      densityVariant: 'standard',
    };
  }
  if (num >= 5 && num <= 7) {
    return {
      gradeNumber: num,
      group: 'B',
      isEligibleHkico2026: true,
      densityVariant: 'standard',
    };
  }
  if (num >= 8 && num <= 12) {
    return {
      gradeNumber: num,
      group: 'C',
      isEligibleHkico2026: true,
      densityVariant: num >= 10 ? 'compact' : 'standard',
    };
  }
  return {
    gradeNumber: null,
    group: null,
    isEligibleHkico2026: false,
    densityVariant: 'standard',
    note: 'Khối lớp vượt ngoài phạm vi phổ thông (2–12).',
  };
}

/** Tạo docId chuẩn khớp Firestore Rules cho `student_skill/{uid_skillId}`. */
export function buildStudentSkillDocId(studentUid: string, skillId: string): string {
  return `${studentUid.trim()}_${skillId.trim()}`;
}

/** Tạo docId chuẩn khớp Firestore Rules cho `review_queue/{uid_qId}`. */
export function buildReviewQueueDocId(studentUid: string, questionId: string): string {
  return `${studentUid.trim()}_${questionId.trim()}`;
}

export interface KnowledgeGraphValidationResult {
  valid: boolean;
  errors: string[];
}

/**
 * Kiểm tra toàn vẹn cấu trúc Knowledge Graph:
 * - Không trùng skillId / edgeId
 * - Mọi cạnh đều trỏ tới skill tồn tại và không tự trỏ chính mình
 * - Mọi cạnh `prerequisite` tạo thành đồ thị không chu trình (DAG)
 */
export function validateKnowledgeGraph(
  skills: SkillNode[] = KNOWLEDGE_GRAPH_SKILLS,
  edges: SkillEdge[] = KNOWLEDGE_GRAPH_EDGES
): KnowledgeGraphValidationResult {
  const errors: string[] = [];
  const skillIds = new Set<string>();

  for (const s of skills) {
    if (!s.id || !/^[a-z0-9_]+$/.test(s.id)) {
      errors.push(`Skill ID không hợp lệ: "${s.id}"`);
    }
    if (skillIds.has(s.id)) {
      errors.push(`Trùng Skill ID: "${s.id}"`);
    }
    skillIds.add(s.id);
    if (!s.name.trim()) {
      errors.push(`Skill "${s.id}" bị thiếu tên hiển thị.`);
    }
    if (!Array.isArray(s.groups) || s.groups.length === 0) {
      errors.push(`Skill "${s.id}" phải thuộc ít nhất 1 nhóm thi (A/B/C).`);
    }
  }

  const edgeIds = new Set<string>();
  const prereqAdj = new Map<string, string[]>();

  for (const e of edges) {
    if (!e.id || !/^[a-z0-9_]+$/.test(e.id)) {
      errors.push(`Edge ID không hợp lệ: "${e.id}"`);
    }
    if (edgeIds.has(e.id)) {
      errors.push(`Trùng Edge ID: "${e.id}"`);
    }
    edgeIds.add(e.id);

    if (!VALID_EDGE_TYPES.has(e.type)) {
      errors.push(`Edge "${e.id}" có loại không hợp lệ: "${String(e.type)}"`);
    }
    if (!skillIds.has(e.from)) {
      errors.push(`Edge "${e.id}" tham chiếu from không tồn tại: "${e.from}"`);
    }
    if (!skillIds.has(e.to)) {
      errors.push(`Edge "${e.id}" tham chiếu to không tồn tại: "${e.to}"`);
    }
    if (e.from === e.to) {
      errors.push(`Edge "${e.id}" tự nối vào chính nó ("${e.from}").`);
    }

    if (e.type === 'prerequisite') {
      const list = prereqAdj.get(e.from) ?? [];
      list.push(e.to);
      prereqAdj.set(e.from, list);
    }
  }

  // Phát hiện chu trình trên đồ thị cạnh prerequisite (DFS 3 trạng thái: 0=unvisited, 1=visiting, 2=visited)
  const state = new Map<string, 0 | 1 | 2>();
  const hasCycle = (nodeId: string): boolean => {
    state.set(nodeId, 1);
    for (const next of prereqAdj.get(nodeId) ?? []) {
      const nextState = state.get(next) ?? 0;
      if (nextState === 1) return true;
      if (nextState === 0 && hasCycle(next)) return true;
    }
    state.set(nodeId, 2);
    return false;
  };

  for (const id of skillIds) {
    if ((state.get(id) ?? 0) === 0 && hasCycle(id)) {
      errors.push(`Phát hiện chu trình prerequisite liên quan tới skill "${id}".`);
      break;
    }
  }

  return { valid: errors.length === 0, errors };
}

/** Trả về danh sách skillId tiên quyết trực tiếp cần học trước `skillId`. */
export function getPrerequisiteSkillIds(
  skillId: string,
  edges: SkillEdge[] = KNOWLEDGE_GRAPH_EDGES
): string[] {
  return edges
    .filter((e) => e.type === 'prerequisite' && e.to === skillId)
    .map((e) => e.from);
}

/**
 * Gợi ý kỹ năng tiếp theo nên học cho học sinh dựa trên cạnh `prerequisite`:
 * - Kỹ năng thuộc nhóm thi đang chọn
 * - Chưa đạt mastery >= threshold
 * - Toàn bộ kỹ năng tiên quyết trực tiếp đã đạt mastery >= threshold
 */
export function recommendNextSkills(params: {
  group: HkicoGroup;
  masteryBySkillId: Record<string, number>;
  masteryThreshold?: number;
  skills?: SkillNode[];
  edges?: SkillEdge[];
}): SkillNode[] {
  const threshold = params.masteryThreshold ?? 0.75;
  const skills = params.skills ?? KNOWLEDGE_GRAPH_SKILLS;
  const edges = params.edges ?? KNOWLEDGE_GRAPH_EDGES;

  const groupSkills = skills
    .filter((s) => s.groups.includes(params.group))
    .sort((a, b) => a.order - b.order);

  return groupSkills.filter((skill) => {
    const currentMastery = params.masteryBySkillId[skill.id] ?? 0;
    if (currentMastery >= threshold) return false;
    const prereqs = getPrerequisiteSkillIds(skill.id, edges);
    return prereqs.every((preId) => (params.masteryBySkillId[preId] ?? 0) >= threshold);
  });
}

/** Default fallback skill theo cặp (subject, topic) đảm bảo 100% câu hỏi luôn có >= 1 skill hợp lệ. */
const PRIMARY_SKILL_BY_SUBJECT_TOPIC: Record<
  CourseSubject,
  Record<TopicCategory, string>
> = {
  scratch: {
    blockly_core: 'scr_core_events',
    colour_turtle: 'scr_stage_coords',
    variables: 'scr_var_state',
    math: 'scr_math_ops',
    logic: 'scr_logic_if',
    loops: 'scr_loop_repeat',
    text: 'scr_text_join',
    functions: 'scr_func_broadcast',
    lists: 'scr_list_ops',
  },
  blockly: {
    blockly_core: 'blk_core_workspace',
    variables: 'blk_var_trace',
    math: 'blk_math_random',
    logic: 'blk_logic_branch',
    loops: 'blk_loop_count',
    text: 'blk_text_ops',
    lists: 'blk_list_ops',
    colour_turtle: 'blk_turtle_colour',
    functions: 'blk_func_params',
  },
  python: {
    blockly_core: 'py_core_syntax',
    variables: 'py_var_scope',
    math: 'py_math_operators',
    logic: 'py_logic_boolean',
    loops: 'py_loop_for_while',
    text: 'py_str_slice_methods',
    lists: 'py_list_collections',
    functions: 'py_func_def_call',
    colour_turtle: 'py_math_operators',
  },
};

function buildQuestionSearchText(question: Question): string {
  const parts: string[] = [
    question.prompt,
    question.explanationVi,
    question.commonMistakeVi,
    ...question.options.map((opt) => `${opt.text ?? ''} ${opt.code ?? ''}`),
  ];
  if (question.visual) {
    if ('code' in question.visual && question.visual.code) {
      parts.push(question.visual.code);
    }
    if ('sceneType' in question.visual && question.visual.sceneType) {
      parts.push(question.visual.sceneType);
    }
    if ('caption' in question.visual && question.visual.caption) {
      parts.push(question.visual.caption);
    }
  }
  return parts.join(' ').toLowerCase();
}

/**
 * Quy đổi độ khó nháp sang thang 1–5 dựa trên:
 * - difficulty gốc (`basic` / `intermediate` / `advanced`)
 * - vòng thi (`preliminary` vs `national_final`)
 * - vị trí câu trong đề (những câu cuối thường nâng cao hơn) và độ phức tạp câu hỏi
 */
export function computeDraftDifficulty1to5(
  question: Question,
  exam: Pick<ExamPaper, 'roundType' | 'questionCount'>
): DraftDifficultyLevel {
  const isFinal = exam.roundType === 'national_final';
  const positionRatio =
    exam.questionCount > 0 ? question.number / exam.questionCount : 0.5;
  const corpus = buildQuestionSearchText(question);
  const hasComplexSignal =
    /\b(nested|recursion|recursive|bitwise|clone|mutator|sub-list|comprehension|lambda|__init__)\b/.test(
      corpus
    );

  if (question.difficulty === 'basic') {
    if (isFinal && (positionRatio >= 0.7 || hasComplexSignal)) return 2;
    return 1;
  }

  if (question.difficulty === 'intermediate') {
    if (isFinal && (positionRatio >= 0.75 || hasComplexSignal)) return 4;
    if (!isFinal && positionRatio <= 0.35 && !hasComplexSignal) return 2;
    return 3;
  }

  // advanced
  if (isFinal && (positionRatio >= 0.6 || hasComplexSignal)) return 5;
  return 4;
}

/**
 * Gắn thẻ NHÁP `skillIds` / `difficulty (1–5)` / `group (A/B/C)` cho 1 câu hỏi.
 * Không sửa dữ liệu gốc — chỉ tạo bản ghi nháp để chủ dự án duyệt.
 */
export function tagQuestionDraft(
  question: Question,
  exam: Pick<ExamPaper, 'id' | 'title' | 'subject' | 'roundType' | 'questionCount'>,
  skills: SkillNode[] = KNOWLEDGE_GRAPH_SKILLS
): QuestionSkillTagDraft {
  const group = getHkicoGroupBySubject(exam.subject);
  const corpus = buildQuestionSearchText(question);
  const subjectSkills = skills.filter((s) => s.subject === exam.subject);
  const validSkillIds = new Set(subjectSkills.map((s) => s.id));

  const fallbackPrimary = PRIMARY_SKILL_BY_SUBJECT_TOPIC[exam.subject][question.topic];
  let primarySkillId = fallbackPrimary;
  const reasons: string[] = [];

  // Tinh chỉnh chuyên biệt theo nội dung từng nhóm thi để tăng độ chính xác thẻ nháp
  if (exam.subject === 'scratch') {
    if (
      question.topic === 'blockly_core' &&
      /\b(clone|bản sao|myself)\b/.test(corpus)
    ) {
      primarySkillId = 'scr_core_clones';
      reasons.push('khớp từ khóa clone/bản sao');
    } else if (
      question.topic === 'colour_turtle' &&
      /\b(pen|stamp|rosette|spiral|hexagon|square|polygon|draw|bút vẽ|đa giác)\b/.test(
        corpus
      )
    ) {
      primarySkillId = 'scr_pen_geometry';
      reasons.push('khớp từ khóa bút vẽ Pen/hình học');
    }
  } else if (exam.subject === 'blockly') {
    if (
      question.topic === 'blockly_core' &&
      /\b(javascript|equivalent|respective code|window\.alert|same as)\b/.test(corpus)
    ) {
      primarySkillId = 'blk_code_equiv';
      reasons.push('khớp từ khóa đối chiếu Blockly <-> JavaScript');
    } else if (
      question.topic === 'loops' &&
      /\b(while|until|break|continue|nested|lồng nhau|vòng lặp lồng)\b/.test(corpus)
    ) {
      primarySkillId = 'blk_loop_nested';
      reasons.push('khớp từ khóa vòng lặp lồng/while/break');
    } else if (
      question.topic === 'lists' &&
      /\b(sub-list|sort|delimiter|make list from text|make text from list|reverse|sắp xếp)\b/.test(
        corpus
      )
    ) {
      primarySkillId = 'blk_list_transform';
      reasons.push('khớp từ khóa biến đổi danh sách (sub-list/sort/delimiter)');
    }
  } else if (exam.subject === 'python') {
    if (
      question.topic === 'functions' &&
      /\b(recursion|recursive|lambda|map\(|filter\(|factorial|fibonacci|đệ quy)\b/.test(
        corpus
      )
    ) {
      primarySkillId = 'py_func_recursion';
      reasons.push('khớp từ khóa đệ quy/lambda/map/filter');
    } else if (
      question.topic === 'blockly_core' &&
      /\b(class |class\b|__init__|try\b|except\b|open\(|module|import |oop)\b/.test(
        corpus
      )
    ) {
      primarySkillId = 'py_core_oop_files';
      reasons.push('khớp từ khóa OOP/try-except/file/module');
    }
  }

  // Tìm tối đa 1 kỹ năng phụ cùng môn nếu nội dung câu hỏi giao thoa rõ rệt (>= 2 từ khóa khớp)
  let secondarySkillId: string | null = null;
  let bestSecondaryScore = 0;
  for (const skill of subjectSkills) {
    if (skill.id === primarySkillId) continue;
    let hits = 0;
    for (const kw of skill.keywords) {
      if (kw.length >= 3 && corpus.includes(kw.toLowerCase())) {
        hits += 1;
      }
    }
    if (hits >= 2 && hits > bestSecondaryScore) {
      bestSecondaryScore = hits;
      secondarySkillId = skill.id;
    }
  }

  const skillIds = [primarySkillId];
  if (secondarySkillId && validSkillIds.has(secondarySkillId)) {
    skillIds.push(secondarySkillId);
    reasons.push(`liên kết phụ ${secondarySkillId} (${bestSecondaryScore} từ khóa)`);
  }

  // Đánh giá độ tin cậy gắn thẻ để chủ dự án ưu tiên rà soát
  const primarySkill = subjectSkills.find((s) => s.id === primarySkillId);
  const primaryKeywordHits = (primarySkill?.keywords ?? []).filter((kw) =>
    corpus.includes(kw.toLowerCase())
  ).length;

  let confidence: 'high' | 'medium' | 'review' = 'medium';
  if (reasons.length > 0 || primaryKeywordHits >= 2) {
    confidence = 'high';
  } else if (primaryKeywordHits === 0) {
    confidence = 'review';
    reasons.push(`gán mặc định theo topic "${question.topic}" — cần rà soát`);
  } else {
    reasons.push(`khớp topic "${question.topic}" + ${primaryKeywordHits} từ khóa`);
  }

  const difficulty = computeDraftDifficulty1to5(question, exam);

  return {
    questionId: question.id,
    examId: exam.id,
    examTitle: exam.title,
    subject: exam.subject,
    topic: question.topic,
    group,
    difficulty,
    legacyDifficulty: question.difficulty,
    skillIds,
    confidence,
    reason: reasons.join('; '),
    approved: false,
  };
}

/** Tạo toàn bộ báo cáo gắn thẻ NHÁP cho toàn bộ ngân hàng đề hiện có. */
export function generateQuestionSkillDraftReport(
  exams: ExamPaper[],
  generatedAt = new Date().toISOString()
): QuestionSkillDraftReport {
  const items: QuestionSkillTagDraft[] = [];
  const byGroup: Record<HkicoGroup, number> = { A: 0, B: 0, C: 0 };
  const byDifficulty: Record<DraftDifficultyLevel, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };
  const byConfidence: Record<'high' | 'medium' | 'review', number> = {
    high: 0,
    medium: 0,
    review: 0,
  };
  const coveredSkills = new Set<string>();

  for (const exam of exams) {
    for (const q of exam.questions) {
      const draft = tagQuestionDraft(q, exam);
      items.push(draft);
      byGroup[draft.group] += 1;
      byDifficulty[draft.difficulty] += 1;
      byConfidence[draft.confidence] += 1;
      for (const sid of draft.skillIds) coveredSkills.add(sid);
    }
  }

  return {
    schemaVersion: '1.0.0-draft',
    generatedAt,
    status: 'draft_pending_review',
    sourceBankTotals: {
      exams: exams.length,
      questions: items.length,
    },
    summary: {
      byGroup,
      byDifficulty,
      byConfidence,
      skillsCoveredCount: coveredSkills.size,
      totalSkillsCount: KNOWLEDGE_GRAPH_SKILLS.length,
    },
    skillsCount: KNOWLEDGE_GRAPH_SKILLS.length,
    edgesCount: KNOWLEDGE_GRAPH_EDGES.length,
    items,
  };
}
