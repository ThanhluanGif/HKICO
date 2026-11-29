export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type ExamRoundType = 'preliminary' | 'national_final';

export type ExamMode = 'practice' | 'mock' | 'weak_drill';

export type TopicCategory =
  | 'loops'
  | 'lists'
  | 'text'
  | 'logic'
  | 'math'
  | 'variables'
  | 'functions'
  | 'colour_turtle'
  | 'blockly_core';

export const TOPIC_LABELS: Record<TopicCategory, string> = {
  loops: 'Vòng lặp (Loops)',
  lists: 'Danh sách (Lists)',
  text: 'Xử lý chuỗi (Text)',
  logic: 'Logic & Điều kiện',
  math: 'Toán học & Ngẫu nhiên',
  variables: 'Biến (Variables)',
  functions: 'Hàm (Functions)',
  colour_turtle: 'Màu sắc & Hình vẽ',
  blockly_core: 'Kiến trúc Blockly & XML',
};

export type BlockColor =
  | 'variables'
  | 'loops'
  | 'logic'
  | 'math'
  | 'text'
  | 'lists'
  | 'colour'
  | 'functions'
  | 'turtle'
  | 'neutral';

export interface BlockInlinePart {
  type: 'label' | 'var' | 'num' | 'str' | 'dropdown' | 'gear' | 'hole' | 'block';
  text?: string;
  block?: BlockVisualNode;
  highlightRedCircle?: boolean;
}

export interface BlockVisualNode {
  color: BlockColor;
  parts: BlockInlinePart[];
  children?: BlockVisualNode[];
  elseLabel?: string;
  elseChildren?: BlockVisualNode[];
  elseIfBranches?: Array<{
    parts: BlockInlinePart[];
    children: BlockVisualNode[];
  }>;
  highlightBottomGapRedCircle?: boolean;
  isStatement?: boolean;
}

export type QuestionVisual =
  | {
      kind: 'blocks';
      caption?: string;
      stacks: BlockVisualNode[][];
    }
  | {
      kind: 'code';
      language: 'javascript' | 'xml';
      caption?: string;
      code: string;
    }
  | {
      kind: 'blocks_and_code';
      caption?: string;
      stacks: BlockVisualNode[][];
      language: 'javascript' | 'xml';
      code: string;
    }
  | {
      kind: 'maze';
      caption?: string;
      stacks: BlockVisualNode[][];
    }
  | {
      kind: 'star_turtle';
      caption?: string;
    }
  | {
      kind: 'parabola_graph';
      caption?: string;
      stacks: BlockVisualNode[][];
    }
  | {
      kind: 'mutator_diagram';
      caption?: string;
      mode: 'explain' | 'count_elseif';
    };

export interface ExamOption {
  letter: OptionLetter;
  text?: string;
  blocks?: BlockVisualNode[];
}

export interface Question {
  id: string;
  examId: number;
  number: number;
  topic: TopicCategory;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  prompt: string;
  visual?: QuestionVisual;
  options: ExamOption[];
  correctAnswer: OptionLetter;
  explanationVi: string;
  commonMistakeVi: string;
}

export interface ExamPaper {
  id: number;
  title: string;
  subtitle: string;
  roundType: ExamRoundType;
  yearLabel: string;
  questionCount: number;
  durationMinutes: number;
  correctPoints: number;
  wrongPenalty: number;
  basePoints: number;
  maxScore: number;
  pdfStartPage: number;
  questions: Question[];
}

export interface AnswerRecord {
  questionId: string;
  examId: number;
  questionNumber: number;
  topic: TopicCategory;
  selectedOption: OptionLetter | null;
  correctOption: OptionLetter;
  isCorrect: boolean;
  isSkipped: boolean;
  timeSpentSeconds?: number;
}

export interface ScoreBreakdown {
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalQuestions: number;
  basePoints: number;
  correctPointsTotal: number;
  wrongPenaltyTotal: number;
  finalScore: number;
  maxScore: number;
  accuracyPercent: number;
  predictedAward: string;
}

export interface ExamAttempt {
  id: string;
  examId: number | 'weak_drill';
  examTitle: string;
  mode: ExamMode;
  studentName: string;
  studentSchool: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  timeLimitSeconds: number | null;
  timedOut: boolean;
  score: ScoreBreakdown;
  answers: AnswerRecord[];
}

export interface ActiveExamSession {
  examId: number | 'weak_drill';
  examTitle: string;
  mode: ExamMode;
  questionIds: string[];
  currentIndex: number;
  answers: Record<string, OptionLetter | null>;
  checkedInPractice: Record<string, boolean>;
  flaggedIds: string[];
  startedAt: string;
  remainingSeconds: number | null;
  totalLimitSeconds: number | null;
}

export interface TopicPerformance {
  topic: TopicCategory;
  label: string;
  totalAttempted: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  accuracyPercent: number;
  weaknessScore: number;
  status: 'weak' | 'developing' | 'strong' | 'untested';
}

export interface SmartRecommendation {
  topic: TopicCategory;
  label: string;
  accuracyPercent: number;
  wrongCount: number;
  totalAttempted: number;
  reasonVi: string;
  suggestedQuestionIds: string[];
  priority: 'high' | 'medium';
}

export interface LeaderboardEntry {
  id: string;
  studentName: string;
  school: string;
  avatarId?: string;
  examId: number;
  examTitle: string;
  mode: ExamMode;
  score: number;
  maxScore: number;
  accuracyPercent: number;
  durationSeconds: number;
  completedAt: string;
  isCurrentUser?: boolean;
  isAppParticipant?: boolean;
}

export interface ReminderSettings {
  enabled: boolean;
  timeOfDay: string; // "HH:MM"
  daysOfWeek: number[]; // 0 (Sun) - 6 (Sat)
  dailyQuestionGoal: number;
  soundAlert: boolean;
  browserNotifications: boolean;
  focusWeakTopicReminder: boolean;
  lastDismissedDate: string | null; // YYYY-MM-DD
}

export type UserRole = 'admin' | 'student';

export type AccountStatus = 'active' | 'suspended';

export type AvatarId =
  | 'owl'
  | 'rocket'
  | 'robot'
  | 'astronaut'
  | 'fox'
  | 'cat'
  | 'python'
  | 'trophy';

export interface StudentProfile {
  name: string;
  school: string;
  grade: string;
  targetAward: string;
  avatarId?: AvatarId;
  email?: string;
  studentCode?: string;
  role?: UserRole;
  status?: AccountStatus;
}

export interface ProvisionedStudentAccount {
  id: string;
  studentCode: string;
  email: string;
  fullName: string;
  school: string;
  grade: string;
  targetAward: string;
  notes: string;
  avatarId?: AvatarId;
  status: AccountStatus;
  credentialVersion: number;
  hasPassword: boolean;
  claimedUid: string | null;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface UserAccountDoc {
  uid: string;
  email: string;
  displayName: string;
  school: string;
  grade: string;
  targetAward: string;
  studentCode: string;
  accountId: string;
  avatarId?: AvatarId;
  role: UserRole;
  status: AccountStatus;
  reminderSettings: ReminderSettings;
}

export interface SupportChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export type SupportMessageStatus = 'open' | 'replied';

export interface SupportMessage {
  id: string;
  profileId: string;
  studentCode: string;
  studentName: string;
  contactEmail: string;
  subject: string;
  message: string;
  chatTranscript: string;
  status: SupportMessageStatus;
  adminReply: string;
  repliedByEmail: string;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

