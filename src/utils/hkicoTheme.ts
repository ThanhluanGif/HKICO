import type { CourseSubject, ExamAttempt, ExamPaper, UserRole } from '../types/exam';
import type { HkicoGroup, SkillNode } from '../types/knowledgeGraph';
import {
  KNOWLEDGE_GRAPH_EDGES,
  KNOWLEDGE_GRAPH_SKILLS,
} from '../data/knowledgeGraphSeed';
import {
  getHkicoGroupBySubject,
  getPrerequisiteSkillIds,
  recommendNextSkills,
  resolveHkico2026GroupByGrade,
  tagQuestionDraft,
} from './knowledgeGraph';

export type WorkspaceDensity = 'standard' | 'compact';

export interface HkicoWorkspaceTheme {
  group: HkicoGroup;
  density: WorkspaceDensity;
  groupLabel: string;
  gradeRange: string;
  languageLabel: string;
  styleNote: string;
  /** Semantic Tailwind token classes (WCAG AA >= 4.5:1 guaranteed) */
  badgeClass: string;
  accentDotClass: string;
  accentTextClass: string;
  softSurfaceClass: string;
  primaryButtonClass: string;
  cardRadiusClass: string;
  headingScaleClass: string;
}

export const HKICO_GROUP_THEMES: Record<HkicoGroup, Omit<HkicoWorkspaceTheme, 'density'>> = {
  A: {
    group: 'A',
    groupLabel: 'Nhóm A',
    gradeRange: 'Lớp 2–4',
    languageLabel: 'Scratch 3.0',
    styleNote: 'Chữ rõ, bo góc mềm, tập trung từng bước trực quan cho Tiểu học',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    accentDotClass: 'bg-amber-500',
    accentTextClass: 'text-amber-800',
    softSurfaceClass: 'border-amber-200/80 bg-amber-50/50',
    primaryButtonClass:
      'bg-[#0B2242] text-white hover:bg-[#133463] focus-visible:outline-amber-600',
    cardRadiusClass: 'rounded-2xl',
    headingScaleClass: 'text-xl sm:text-2xl',
  },
  B: {
    group: 'B',
    groupLabel: 'Nhóm B',
    gradeRange: 'Lớp 5–7',
    languageLabel: 'Blockly',
    styleNote: 'Sáng gọn, bản đồ hành trình kỹ năng, huy hiệu & luyện đề trọng tâm',
    badgeClass: 'border-blue-200 bg-blue-50 text-blue-800',
    accentDotClass: 'bg-blue-600',
    accentTextClass: 'text-blue-800',
    softSurfaceClass: 'border-blue-200/80 bg-blue-50/50',
    primaryButtonClass:
      'bg-[#0B2242] text-white hover:bg-[#133463] focus-visible:outline-sky-600',
    cardRadiusClass: 'rounded-2xl',
    headingScaleClass: 'text-xl sm:text-2xl',
  },
  C: {
    group: 'C',
    groupLabel: 'Nhóm C',
    gradeRange: 'Lớp 8–12',
    languageLabel: 'Python 3',
    styleNote: 'Gọn sắc nét, mật độ dữ liệu cao, tối ưu phân tích thuật toán & thi bấm giờ',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    accentDotClass: 'bg-emerald-600',
    accentTextClass: 'text-emerald-800',
    softSurfaceClass: 'border-emerald-200/80 bg-emerald-50/50',
    primaryButtonClass:
      'bg-[#0B2242] text-white hover:bg-[#133463] focus-visible:outline-emerald-600',
    cardRadiusClass: 'rounded-xl',
    headingScaleClass: 'text-lg sm:text-xl',
  },
};

/**
 * Xác định theme token theo thể lệ HKICO 2026:
 * - Học sinh: ưu tiên theo môn đang chọn nếu hợp lệ, kết hợp khối lớp để bật density compact cho Lớp 10–12.
 * - Phụ huynh / Giáo viên / Admin: theo môn đang xem (mặc định Nhóm B · Blockly).
 */
export function resolveWorkspaceTheme(params: {
  grade?: string;
  subject?: CourseSubject;
  role?: UserRole;
}): HkicoWorkspaceTheme {
  const gradeRes = resolveHkico2026GroupByGrade(params.grade);
  const subjectGroup: HkicoGroup | null = params.subject
    ? getHkicoGroupBySubject(params.subject)
    : null;

  const group: HkicoGroup = subjectGroup ?? gradeRes.group ?? 'B';
  const density: WorkspaceDensity =
    group === 'C' &&
    (gradeRes.densityVariant === 'compact' ||
      params.role === 'teacher' ||
      params.role === 'superadmin')
      ? 'compact'
      : 'standard';

  return {
    ...HKICO_GROUP_THEMES[group],
    density,
  };
}

export type SkillMasteryStatus =
  | 'mastered'
  | 'learning'
  | 'weak'
  | 'ready'
  | 'locked';

export interface SkillMapNodeState {
  skill: SkillNode;
  mastery: number; // 0..1
  masteryPercent: number; // 0..100
  attemptsCount: number;
  correctCount: number;
  status: SkillMasteryStatus;
  prerequisiteIds: string[];
  prerequisiteNames: string[];
}

export interface StudentSkillMapSummary {
  group: HkicoGroup;
  nodes: SkillMapNodeState[];
  masteredCount: number;
  learningCount: number;
  weakCount: number;
  totalSkills: number;
  overallPercent: number;
  recommendedNext: SkillNode[];
  strongSkills: SkillMapNodeState[];
  weakSkills: SkillMapNodeState[];
}

/**
 * Tính Bản đồ kỹ năng thực tế cho học sinh (hoặc phụ huynh xem con)
 * từ lịch sử `attempts` và Knowledge Graph `KNOWLEDGE_GRAPH_SKILLS` / `KNOWLEDGE_GRAPH_EDGES`.
 */
export function computeStudentSkillMap(params: {
  group: HkicoGroup;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
}): StudentSkillMapSummary {
  const groupSkills = KNOWLEDGE_GRAPH_SKILLS.filter((s) =>
    s.groups.includes(params.group)
  ).sort((a, b) => a.order - b.order);

  const skillNameMap = new Map(KNOWLEDGE_GRAPH_SKILLS.map((s) => [s.id, s.name]));

  // Map questionId -> skillIds (cached per call via tagQuestionDraft)
  const questionSkillMap = new Map<string, string[]>();
  for (const exam of params.exams) {
    if (getHkicoGroupBySubject(exam.subject) !== params.group) continue;
    for (const q of exam.questions) {
      const draft = tagQuestionDraft(q, exam);
      questionSkillMap.set(q.id, draft.skillIds);
    }
  }

  // Fallback skill by topic within this group when answering custom/drill questions not in ALL_EXAMS
  const fallbackByTopic = new Map<string, string>();
  for (const s of groupSkills) {
    if (!fallbackByTopic.has(s.topicId)) {
      fallbackByTopic.set(s.topicId, s.id);
    }
  }

  const counters = new Map<string, { attempts: number; correct: number }>();
  for (const att of params.attempts) {
    for (const ans of att.answers) {
      if (ans.isSkipped) continue;
      let skillIds = questionSkillMap.get(ans.questionId);
      if (!skillIds || skillIds.length === 0) {
        const fb = fallbackByTopic.get(ans.topic);
        if (fb) skillIds = [fb];
      }
      if (!skillIds) continue;
      for (const sid of skillIds) {
        if (!groupSkills.some((s) => s.id === sid)) continue;
        const curr = counters.get(sid) ?? { attempts: 0, correct: 0 };
        curr.attempts += 1;
        if (ans.isCorrect) curr.correct += 1;
        counters.set(sid, curr);
      }
    }
  }

  const masteryBySkillId: Record<string, number> = {};
  for (const s of groupSkills) {
    const c = counters.get(s.id);
    masteryBySkillId[s.id] = c && c.attempts > 0 ? c.correct / c.attempts : 0;
  }

  const nodes: SkillMapNodeState[] = groupSkills.map((skill) => {
    const c = counters.get(skill.id) ?? { attempts: 0, correct: 0 };
    const mastery = c.attempts > 0 ? c.correct / c.attempts : 0;
    const masteryPercent = Math.round(mastery * 100);
    const prereqIds = getPrerequisiteSkillIds(skill.id, KNOWLEDGE_GRAPH_EDGES).filter(
      (pid) => groupSkills.some((gs) => gs.id === pid)
    );
    const prereqsMet = prereqIds.every((pid) => (masteryBySkillId[pid] ?? 0) >= 0.75);

    let status: SkillMasteryStatus;
    if (c.attempts > 0) {
      if (mastery >= 0.75) status = 'mastered';
      else if (mastery >= 0.4) status = 'learning';
      else status = 'weak';
    } else {
      status = prereqsMet ? 'ready' : 'locked';
    }

    return {
      skill,
      mastery,
      masteryPercent,
      attemptsCount: c.attempts,
      correctCount: c.correct,
      status,
      prerequisiteIds: prereqIds,
      prerequisiteNames: prereqIds.map((id) => skillNameMap.get(id) ?? id),
    };
  });

  const masteredCount = nodes.filter((n) => n.status === 'mastered').length;
  const learningCount = nodes.filter((n) => n.status === 'learning').length;
  const weakCount = nodes.filter((n) => n.status === 'weak').length;
  const totalSkills = nodes.length;
  const overallPercent =
    totalSkills > 0 ? Math.round((masteredCount / totalSkills) * 100) : 0;

  const recommendedNext = recommendNextSkills({
    group: params.group,
    masteryBySkillId,
    masteryThreshold: 0.75,
  }).slice(0, 3);

  const strongSkills = nodes
    .filter((n) => n.attemptsCount > 0 && n.mastery >= 0.75)
    .sort((a, b) => b.mastery - a.mastery || b.attemptsCount - a.attemptsCount)
    .slice(0, 4);

  const weakSkills = nodes
    .filter((n) => n.attemptsCount > 0 && n.mastery < 0.75)
    .sort((a, b) => a.mastery - b.mastery || b.attemptsCount - a.attemptsCount)
    .slice(0, 4);

  return {
    group: params.group,
    nodes,
    masteredCount,
    learningCount,
    weakCount,
    totalSkills,
    overallPercent,
    recommendedNext,
    strongSkills,
    weakSkills,
  };
}
