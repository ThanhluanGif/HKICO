import type { CourseSubject, TopicCategory } from './exam';

/**
 * Nhóm thi chính thức theo thể lệ HKICO 2026:
 * - A: Lớp 2–4 (Scratch)
 * - B: Lớp 5–7 (Blockly) — nhóm ưu tiên giai đoạn đầu
 * - C: Lớp 8–12 (Python)
 */
export type HkicoGroup = 'A' | 'B' | 'C';

export type SkillEdgeType = 'prerequisite' | 'reinforces' | 'extends' | 'sibling';

export type DraftDifficultyLevel = 1 | 2 | 3 | 4 | 5;

export type ReviewIntervalDays = 1 | 3 | 7;

export interface KnowledgeTopicNode {
  id: TopicCategory;
  name: string;
  description: string;
  order: number;
}

/** Firestore collection: `skills/{skillId}` */
export interface SkillNode {
  id: string;
  name: string;
  topicId: TopicCategory;
  description: string;
  groups: HkicoGroup[];
  subject: CourseSubject;
  order: number;
  keywords: string[];
}

/** Firestore collection: `skill_edges/{edgeId}` */
export interface SkillEdge {
  id: string;
  from: string;
  to: string;
  type: SkillEdgeType;
  note?: string;
}

/** Firestore collection: `student_skill/{uid_skillId}` */
export interface StudentSkillRecord {
  id: string;
  studentUid: string;
  skillId: string;
  /** Mức độ thành thạo trong đoạn [0, 1] */
  mastery: number;
  attemptsCount: number;
  correctCount: number;
  lastSeen: string;
  streak: number;
  nextReview: string;
  updatedAt: string;
}

/** Firestore collection: `review_queue/{uid_qId}` */
export interface ReviewQueueItem {
  id: string;
  studentUid: string;
  questionId: string;
  skillIds: string[];
  group: HkicoGroup;
  dueAt: string;
  intervalDays: ReviewIntervalDays;
  correctStreak: number;
  wrongCount: number;
  lastReviewedAt?: string;
  updatedAt: string;
}

/** Bản ghi gắn thẻ NHÁP cho từng câu hỏi (chờ chủ dự án duyệt, không ghi đè đề chính) */
export interface QuestionSkillTagDraft {
  questionId: string;
  examId: number;
  examTitle: string;
  subject: CourseSubject;
  topic: TopicCategory;
  group: HkicoGroup;
  difficulty: DraftDifficultyLevel;
  legacyDifficulty: 'basic' | 'intermediate' | 'advanced';
  skillIds: string[];
  confidence: 'high' | 'medium' | 'review';
  reason: string;
  approved: boolean;
}

export interface QuestionSkillDraftReport {
  schemaVersion: string;
  generatedAt: string;
  status: 'draft_pending_review';
  sourceBankTotals: {
    exams: number;
    questions: number;
  };
  summary: {
    byGroup: Record<HkicoGroup, number>;
    byDifficulty: Record<DraftDifficultyLevel, number>;
    byConfidence: Record<'high' | 'medium' | 'review', number>;
    skillsCoveredCount: number;
    totalSkillsCount: number;
  };
  skillsCount: number;
  edgesCount: number;
  items: QuestionSkillTagDraft[];
}
