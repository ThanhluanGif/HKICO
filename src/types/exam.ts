export type OptionLetter = 'A' | 'B' | 'C' | 'D' | 'E';

export type CourseSubject = 'scratch' | 'blockly' | 'python';

export const SUBJECT_ORDER: CourseSubject[] = ['scratch', 'blockly', 'python'];

export interface SubjectCatalogMeta {
  id: CourseSubject;
  label: string;
  shortTitle: string;
  title: string;
  gradeRange: string;
  subtitle: string;
  description: string;
  pdfUrl: string;
  pdfLabel: string;
  examCount: number;
  questionCount: number;
  accentHex: string;
}

export const SUBJECT_INFO: Record<CourseSubject, SubjectCatalogMeta> = {
  scratch: {
    id: 'scratch',
    label: 'Scratch',
    shortTitle: 'Scratch · Lớp 1–4',
    title: 'HKICO Scratch',
    gradeRange: 'Lớp 1 – 4',
    subtitle: 'Tư duy khối lệnh trực quan, tọa độ sân khấu, nhân vật & clone',
    description:
      'Bộ 12 đề thi HKICO môn Scratch (240 câu hỏi) gồm 9 đề chuẩn Quốc gia FERMAT và 3 đề HKICO Quốc tế dành cho học sinh Tiểu học khối 1, 2, 3, 4 với sơ đồ sân khấu, bút vẽ Pen và khối lệnh Scratch 3.0 trực quan.',
    pdfUrl: '/assets/study-docs/hkico-scratch-on-tap.pdf',
    pdfLabel: 'Tài liệu ôn tập HKICO Scratch (PDF)',
    examCount: 12,
    questionCount: 240,
    accentHex: '#EA580C',
  },
  blockly: {
    id: 'blockly',
    label: 'Blockly',
    shortTitle: 'Blockly · Lớp 5–7',
    title: 'HKICO Blockly',
    gradeRange: 'Lớp 5 – 7',
    subtitle: 'Khối lệnh tư duy thuật toán, biến, danh sách, hàm & XML',
    description:
      'Bộ 14 đề thi HKICO môn Blockly (276 câu hỏi) gồm 9 đề Vòng loại & Chung kết Quốc gia cùng 5 đề luyện tập chuyên sâu (Q01–Q100) dành cho học sinh khối 5, 6, 7.',
    pdfUrl: '/assets/study-docs/hkico-blockly-on-tap.pdf',
    pdfLabel: 'Tài liệu ôn tập HKICO Blockly (PDF)',
    examCount: 14,
    questionCount: 276,
    accentHex: '#2563EB',
  },
  python: {
    id: 'python',
    label: 'Python',
    shortTitle: 'Python · Lớp 8–12',
    title: 'HKICO Python',
    gradeRange: 'Lớp 8 – 12',
    subtitle: 'Ngôn ngữ Python, cấu trúc dữ liệu, hàm, đệ quy & lập trình OOP',
    description:
      'Bộ 9 đề thi HKICO môn Python (176 câu hỏi) dành cho học sinh THCS & THPT khối 8–12, phân tích code từng dòng và bẫy lỗi thường gặp.',
    pdfUrl: '/assets/study-docs/hkico-python-on-tap.pdf',
    pdfLabel: 'Tài liệu ôn tập HKICO Python (PDF)',
    examCount: 9,
    questionCount: 176,
    accentHex: '#059669',
  },
};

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

export function getTopicLabelForSubject(
  topic: TopicCategory,
  subject?: CourseSubject
): string {
  if (subject === 'scratch') {
    const scratchOverrides: Partial<Record<TopicCategory, string>> = {
      lists: 'Danh sách & Mảng (Lists)',
      colour_turtle: 'Chuyển động, Ngoại hình & Pen',
      functions: 'Khối của tôi & Broadcast',
      blockly_core: 'Sân khấu, Sự kiện & Clone',
    };
    return scratchOverrides[topic] ?? TOPIC_LABELS[topic];
  }
  if (subject === 'python') {
    const pythonOverrides: Partial<Record<TopicCategory, string>> = {
      lists: 'List, Tuple, Set & Dictionary',
      text: 'Chuỗi & Định dạng (Strings)',
      colour_turtle: 'Turtle, Vẽ hình & Hàm dựng sẵn',
      blockly_core: 'Cú pháp, Scope, File & OOP',
    };
    return pythonOverrides[topic] ?? TOPIC_LABELS[topic];
  }
  return TOPIC_LABELS[topic];
}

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
  | 'neutral'
  | 'scratch_motion'
  | 'scratch_looks'
  | 'scratch_sound'
  | 'scratch_events'
  | 'scratch_control'
  | 'scratch_sensing'
  | 'scratch_operators'
  | 'scratch_variables'
  | 'scratch_list'
  | 'scratch_pen'
  | 'scratch_myblocks';

export interface BlockInlinePart {
  type:
    | 'label'
    | 'var'
    | 'num'
    | 'str'
    | 'dropdown'
    | 'gear'
    | 'hole'
    | 'block'
    | 'color_swatch';
  text?: string;
  color?: string;
  block?: BlockVisualNode;
  highlightRedCircle?: boolean;
}

export interface BlockVisualNode {
  color: BlockColor;
  shape?: 'stack' | 'hat' | 'reporter' | 'boolean' | 'cap';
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

export type ScratchSceneType =
  | 'xy_grid'
  | 'pen_square'
  | 'pen_hexagon'
  | 'pen_spiral_36'
  | 'pen_rosette_12'
  | 'pen_rosette_15'
  | 'stage_cat_basketball'
  | 'stage_cat_soccer'
  | 'stage_bat'
  | 'stage_pong_tunnel'
  | 'stage_shark_fish'
  | 'stage_three_cats'
  | 'stage_clone_trail'
  | 'stage_cat_clones';

export type QuestionVisual =
  | {
      kind: 'blocks';
      caption?: string;
      stacks: BlockVisualNode[][];
    }
  | {
      kind: 'code';
      language: 'javascript' | 'xml' | 'python';
      caption?: string;
      code: string;
      showLineNumbers?: boolean;
    }
  | {
      kind: 'blocks_and_code';
      caption?: string;
      stacks: BlockVisualNode[][];
      language: 'javascript' | 'xml' | 'python';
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
    }
  | {
      kind: 'scratch_scene';
      caption?: string;
      sceneType: ScratchSceneType;
      stacks?: BlockVisualNode[][];
    };

export interface ExamOption {
  letter: OptionLetter;
  text?: string;
  code?: string;
  codeLanguage?: 'python' | 'javascript' | 'xml';
  blocks?: BlockVisualNode[];
  imageUrl?: string;
}

export interface Question {
  id: string;
  examId: number;
  number: number;
  topic: TopicCategory;
  difficulty: 'basic' | 'intermediate' | 'advanced';
  prompt: string;
  visual?: QuestionVisual;
  figureUrls?: string[];
  sourceRef?: string;
  options: ExamOption[];
  correctAnswer: OptionLetter;
  explanationVi: string;
  commonMistakeVi: string;
}

export interface ExamPaper {
  id: number;
  subject: CourseSubject;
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
  tabSwitchCount?: number;
  tabSwitchEvents?: string[];
  assignmentId?: string;
  contestCode?: string;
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
  assignmentId?: string;
  isContest?: boolean;
  contestCode?: string;
  contestEndAt?: string | null;
  antiTabSwitch?: boolean;
  tabSwitchCount?: number;
  tabSwitchEvents?: string[];
  customQuestions?: Question[];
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
  subject?: CourseSubject;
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
  xp?: number;
  level?: number;
  streakDays?: number;
  weeklyXp?: number;
  classId?: string;
  weekKey?: string;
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

export type UserRole = 'superadmin' | 'teacher' | 'student' | 'parent';

export type AccountStatus = 'active' | 'suspended';

export type ClassApprovalStatus =
  | 'pending_approval'
  | 'active'
  | 'rejected'
  | 'archived';

export type AvatarId =
  | 'owl'
  | 'rocket'
  | 'robot'
  | 'astronaut'
  | 'fox'
  | 'cat'
  | 'python'
  | 'trophy'
  | 'student_boy_3d'
  | 'student_girl_3d'
  | 'student_cap_3d'
  | 'student_grad_3d'
  | 'teacher_mentor_3d'
  | 'teacher_tech_3d'
  | 'teacher_glasses_3d'
  | 'admin_director_3d'
  | 'admin_leader_3d'
  | 'admin_crown_3d'
  | 'mecha_fox_3d'
  | 'cyber_owl_3d'
  | 'astro_panda_3d'
  | 'quantum_bot_3d'
  | 'dragon_coder_3d'
  | 'holo_champion_3d'
  | 'kid_ninja_3d'
  | 'kid_dino_3d'
  | 'kid_unicorn_3d'
  | 'kid_shiba_3d'
  | 'kid_astronaut_3d'
  | 'kid_phoenix_3d';

export interface TeacherAccount {
  id: string;
  teacherCode: string;
  email: string;
  emailHash: string;
  fullName: string;
  phone?: string;
  school: string;
  allowedSubjects: CourseSubject[];
  canCreateClasses: boolean;
  canAutoApproveClasses?: boolean;
  canManageStudents: boolean;
  status: AccountStatus;
  credentialVersion?: number;
  hasPassword?: boolean;
  notes: string;
  claimedUid: string | null;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassGroup {
  id: string;
  classCode: string;
  className: string;
  subject: CourseSubject;
  teacherId?: string;
  teacherUid?: string;
  teacherName: string;
  teacherEmail: string;
  schedule: string;
  description: string;
  status: ClassApprovalStatus;
  chatEnabled?: boolean;
  approvedByUid?: string;
  approvedAt?: string | null;
  rejectionReason?: string;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClassMember {
  accountId: string;
  studentCode: string;
  fullName: string;
  school: string;
  grade: string;
  gradeBaseYear?: number;
  avatarId?: AvatarId;
  classId: string;
  classCode: string;
  joinedAt: string;
}

export type SubjectPassMap = Partial<Record<CourseSubject, string>>;

export interface StudentProfile {
  name: string;
  phone?: string;
  school: string;
  grade: string;
  gradeBaseYear?: number;
  targetAward: string;
  avatarId?: AvatarId;
  email?: string;
  contactEmail?: string;
  accountCode?: string;
  studentCode?: string;
  classId?: string;
  classCode?: string;
  teacherUid?: string;
  preferredSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  role?: UserRole;
  status?: AccountStatus;
  linkedStudentUid?: string;
  linkedStudentUids?: string[];
  linkedStudentAccountId?: string;
  linkedStudentCode?: string;
  linkedStudentName?: string;
  // Legacy optional fields kept optional so existing utils compile cleanly
  unlockedSubjects?: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  docPasses?: SubjectPassMap;
  unlockedAvatars?: AvatarId[];
  coinBalance?: number;
  aiProCredits?: number;
  lastDailyCoinResetKey?: string;
  lastWeeklyCoinResetKey?: string;
  isGuest?: boolean;
  xp?: number;
  level?: number;
  streakDays?: number;
  longestStreak?: number;
  lastStudyDateKey?: string;
  badgeIds?: string[];
  weeklyXp?: number;
  weeklyXpWeekKey?: string;
}

export interface ProvisionedStudentAccount {
  id: string;
  studentCode: string;
  email: string;
  contactEmail?: string;
  phone?: string;
  fullName: string;
  school: string;
  grade: string;
  gradeBaseYear?: number;
  targetAward: string;
  notes: string;
  classId?: string;
  classCode?: string;
  teacherId?: string;
  teacherUid?: string;
  preferredSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  avatarId?: AvatarId;
  status: AccountStatus;
  credentialVersion: number;
  hasPassword: boolean;
  claimedUid: string | null;
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentVirtualWalletState {
  ownedIds: string[];
  equippedTitleId: string | null;
  equippedFrameId: string | null;
  spentXu: number;
  claimedQuestDates?: string[];
}

export interface ParentReminderPref {
  dailyStudyTime: string;
  notifyOnMissedDay: boolean;
  notifyBeforeDueExam: boolean;
}

export interface CodingLabSubmissionDoc {
  id: string;
  studentUid: string;
  studentName: string;
  studentCode: string;
  classId: string;
  teacherUid: string;
  subject: CourseSubject;
  exerciseId: string;
  exerciseTitle: string;
  codeSnapshot: string;
  passed: boolean;
  passedChecks: number;
  totalChecks: number;
  updatedAt: string;
}

export interface AttemptReviewDoc {
  id: string;
  attemptId: string;
  targetType: 'exam' | 'code_lab';
  studentUid: string;
  studentName: string;
  examTitle: string;
  teacherUid: string;
  teacherName: string;
  comment: string;
  sentToParent: boolean;
  sentKudo: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ArenaClassMemberStanding {
  rank: number;
  displayName: string;
  studentCode: string;
  isMe: boolean;
  recent7dAttempts: number;
  avgAccuracyPercent: number;
  improvementDelta: number;
  progressScore: number;
}

export interface ArenaClanStanding {
  rank: number;
  classId: string;
  classCode: string;
  className: string;
  subject: CourseSubject;
  memberCount: number;
  active7dCount: number;
  weeklyPoints: number;
  isMyClass: boolean;
}

export interface ArenaStandingsPayload {
  ok: true;
  anonymized: boolean;
  myClassCode: string;
  myClassName: string;
  classStandings: ArenaClassMemberStanding[];
  clanStandings: ArenaClanStanding[];
}

export interface UserAccountDoc {
  uid: string;
  email: string;
  contactEmail?: string;
  phone?: string;
  displayName: string;
  school: string;
  grade: string;
  gradeBaseYear?: number;
  targetAward: string;
  accountCode?: string;
  studentCode: string;
  accountId: string;
  teacherId?: string;
  teacherUid?: string;
  classId?: string;
  classCode?: string;
  preferredSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  avatarId?: AvatarId;
  role: UserRole;
  status: AccountStatus;
  linkedStudentUid?: string;
  linkedStudentUids?: string[];
  linkedStudentAccountId?: string;
  linkedStudentCode?: string;
  linkedStudentName?: string;
  createdByUid?: string;
  notes?: string;
  lastActiveAt?: string;
  loginCount?: number;
  reminderSettings: ReminderSettings;
  virtualWallet?: StudentVirtualWalletState;
  parentReminderPref?: ParentReminderPref;
  // Legacy optional fields kept optional for compatibility
  unlockedSubjects?: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  docPasses?: SubjectPassMap;
  unlockedAvatars?: AvatarId[];
  coinBalance?: number;
  aiProCredits?: number;
  lastDailyCoinResetKey?: string;
  lastWeeklyCoinResetKey?: string;
  canCreateClasses?: boolean;
  canAutoApproveClasses?: boolean;
  canManageStudents?: boolean;
  xp?: number;
  level?: number;
  streakDays?: number;
  longestStreak?: number;
  lastStudyDateKey?: string;
  badgeIds?: string[];
  weeklyXp?: number;
  weeklyXpWeekKey?: string;
}

export interface AppDailyVisitStats {
  dateKey: string;
  totalVisits: number;
  studentVisits: number;
  teacherVisits: number;
  parentVisits: number;
  adminVisits: number;
  updatedAt: string;
}

export type DeviceSlotType = 'mobile_tablet' | 'desktop';

export interface DeviceSessionSlot {
  slotType: DeviceSlotType;
  accountId: string;
  deviceId: string;
  sessionNonce: string;
  deviceLabel: string;
  platformLabel: string;
  signedInAt: string;
  updatedAt: string;
}

export interface DeviceConflictState {
  accountUid: string;
  accountId: string;
  accountLabel: string;
  slotType: DeviceSlotType;
  activeDeviceLabel: string;
  activeSignedInAt: string;
}

export interface GuestUsageState {
  examsUsed: number;
  aiMessagesUsed: number;
  curriculumLessonsOpened: string[];
  lastUpdatedAt: string;
}

export type KnowledgeResourceCategory =
  | 'lesson_note'
  | 'exam_tip'
  | 'worked_example'
  | 'practice_sheet'
  | 'reference_doc';

export type KnowledgeResourceScope = 'subject' | 'class' | 'student';

export type DocumentAuditStatus = 'approved_common' | 'classroom_only' | 'rejected';

export interface TeacherKnowledgeResource {
  id: string;
  title: string;
  subject: CourseSubject;
  category: KnowledgeResourceCategory;
  summary: string;
  contentText: string;
  diagramDataUrl: string;
  topics: TopicCategory[];
  scope: KnowledgeResourceScope;
  classId: string;
  classCode: string;
  studentAccountId: string;
  studentName: string;
  authorId: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
  createdByUid: string;
  aiAuditStatus?: Exclude<DocumentAuditStatus, 'rejected'>;
  aiAuditNote?: string;
  aiDetectedCompetition?: string;
  aiScannedAt?: string;
  /** True when full original multi-page PDF binary chunks are stored in Firestore subcollection */
  hasPdfFile?: boolean;
  pdfFileName?: string;
  pdfPageCount?: number;
  pdfChunkCount?: number;
  pdfSizeBytes?: number;
  createdAt: string;
  updatedAt: string;
}

export type AppNotificationKind =
  | 'coin'
  | 'payment'
  | 'reminder'
  | 'warning'
  | 'document'
  | 'ai_audit'
  | 'info';

export interface AppNotificationAction {
  label: string;
  onClick: () => void;
}

export interface AppNotificationItem {
  id: string;
  kind: AppNotificationKind;
  title: string;
  message: string;
  detail?: string;
  mascotVariant?: 'buddy' | 'guardian';
  primaryAction?: AppNotificationAction;
  secondaryAction?: AppNotificationAction;
  acknowledgeLabel?: string;
}

export type RoadmapTargetType = 'class' | 'student';

export interface AiLearningRoadmapWeek {
  weekNumber: number;
  title: string;
  objective: string;
  focusTopics: TopicCategory[];
  recommendedResources: string[];
  practiceDrill: {
    blueprintId: 'preliminary' | 'national_final' | 'quick_reflex';
    difficultyPreset: 'standard' | 'final_boost' | 'hardcore';
    topics: TopicCategory[];
    note: string;
  };
  teacherActionNote: string;
}

export interface AiLearningRoadmap {
  id: string;
  title: string;
  subject: CourseSubject;
  targetType: RoadmapTargetType;
  classId: string;
  classCode: string;
  className: string;
  studentAccountId: string;
  studentName: string;
  goal: string;
  durationWeeks: number;
  sourceResourceIds: string[];
  summaryVi: string;
  strengthsVi: string[];
  focusGapsVi: string[];
  weakTopics: TopicCategory[];
  weeks: AiLearningRoadmapWeek[];
  teacherNotes: string;
  generatedByModel: string;
  authorId: string;
  authorName: string;
  authorRole: 'superadmin' | 'teacher';
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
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

export type ConversationType =
  | 'student_teacher'
  | 'class_group'
  | 'teacher_superadmin'
  | 'teacher_teacher'
  | 'teacher_lounge';

export type PermissionRequestCategory =
  | ''
  | 'subject_access'
  | 'class_approval'
  | 'student_quota'
  | 'general';

export type PermissionRequestStatus =
  | ''
  | 'pending'
  | 'approved'
  | 'resolved'
  | 'rejected';

export interface ChatConversation {
  id: string;
  type: ConversationType;
  title: string;
  classId: string;
  subject: '' | CourseSubject;
  participantIds: string[];
  participantLabels: Record<string, string>;
  lastMessageText: string;
  lastMessageAt: string | null;
  lastSenderId: string;
  lastSenderName: string;
  lastReadAtByParticipant: Record<string, string>;
  requestCategory: PermissionRequestCategory;
  requestStatus: PermissionRequestStatus;
  createdByActorId: string;
  createdAt: string;
  updatedAt: string;
}

export type ChatMediaType = '' | 'image' | 'audio';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  senderRole: UserRole;
  senderName: string;
  text: string;
  attachmentType: '' | 'question' | 'permission_request';
  attachmentLabel: string;
  attachmentQuestionId: string;
  mediaType?: ChatMediaType;
  mediaDataUrl?: string;
  mediaMimeType?: string;
  mediaDurationSec?: number;
  mediaFileName?: string;
  isRecalled?: boolean;
  recalledAt?: string | null;
  recalledById?: string;
  recalledByName?: string;
  deletedForActorIds?: string[];
  forwardedFromName?: string;
  forwardedFromMessageId?: string;
  createdAt: string;
}

export type PaymentOrderStatus = 'pending' | 'paid' | 'cancelled';

export type PaymentAutoUnlockMode = 'coins_only' | 'single_subject' | 'all_subjects';

export type PaymentPassPlanChoice = '' | 'pass_7d' | 'pass_30d' | 'pass_90d' | 'pass_365d';

export interface PaymentConfig {
  id: 'payment_config';
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferPrefix: string;
  autoUnlockEnabled: boolean;
  webhookInstructionsNote: string;
  updatedByUid: string;
  updatedAt: string;
}

export interface PaymentOrder {
  id: string;
  userId: string;
  ownerAuthUid?: string;
  studentCode: string;
  userName: string;
  userEmail: string;
  packageId: string;
  packageTitle: string;
  coins: number;
  bonusCoins: number;
  amountVnd: number;
  transferCode: string;
  bankCode: string;
  bankAccountNumber: string;
  bankAccountName: string;
  autoUnlockMode: PaymentAutoUnlockMode;
  targetSubject: '' | CourseSubject;
  targetPassPlan: PaymentPassPlanChoice;
  status: PaymentOrderStatus;
  fulfilled: boolean;
  studentReportedPaidAt: string | null;
  paidAt: string | null;
  confirmedByUid: string;
  webhookTxRef: string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface EconomyPackageOverride {
  id: 'starter_300' | 'conqueror_900' | 'champion_2200';
  title: string;
  coins: number;
  bonusCoins: number;
  priceVnd: number;
  badge?: string;
  description?: string;
}

export interface EconomyPassPriceOverride {
  pass_24h: number;
  pass_7d: number;
  pass_30d: number;
  pass_90d?: number;
  pass_365d?: number;
}

export interface EconomyAiPackPriceOverride {
  ai_pack_5: number;
  ai_pack_20: number;
  ai_pack_50: number;
}

export interface EconomyPricingConfig {
  packages: EconomyPackageOverride[];
  passPricesCoins: EconomyPassPriceOverride;
  aiPackPricesCoins: EconomyAiPackPriceOverride;
  referralBonusCoins: number;
  updatedAt?: string;
}

export interface GiftCodeSummary {
  code: string;
  coins: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  note: string;
  createdAt: string;
}

export interface ServerBankConfigFallback {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  transferPrefix: string;
  autoUnlockEnabled: boolean;
  webhookInstructionsNote: string;
}

export type TrafficVisitorRole = 'guest' | 'student' | 'teacher' | 'superadmin';

export interface TrafficRoleCounts {
  guest: number;
  student: number;
  teacher: number;
  superadmin: number;
}

export interface TrafficHourlyPoint {
  hour: number;
  hourLabel: string;
  visits: number;
  uniqueVisitors: number;
}

export type TrafficTimeSlotId = 'night_early' | 'morning' | 'afternoon' | 'evening';

export interface TrafficTimeSlotSummary {
  id: TrafficTimeSlotId;
  label: string;
  rangeLabel: string;
  visits: number;
  sharePercent: number;
}

export interface TrafficDailyPoint {
  dateKey: string;
  dayLabel: string;
  visits: number;
  uniqueVisitors: number;
}

export interface TrafficMonthlyPoint {
  monthKey: string;
  monthNumber: number;
  monthLabel: string;
  visits: number;
  uniqueVisitors: number;
  growthPercent: number | null;
}

export interface TrafficYearlyPoint {
  yearKey: string;
  visits: number;
  uniqueVisitors: number;
  activeDays: number;
  avgDailyVisits: number;
  growthPercent: number | null;
}

export interface TrafficRecentVisit {
  id: string;
  timestamp: string;
  dateKey: string;
  hour: number;
  role: TrafficVisitorRole;
  actorLabel: string;
  view: string;
}

export interface TrafficAnalyticsReport {
  selectedDate: string;
  selectedMonth: string;
  selectedYear: string;
  availableYears: string[];
  summary: {
    totalAllTimeVisits: number;
    todayVisits: number;
    todayUniqueVisitors: number;
    selectedDateVisits: number;
    selectedDateUniqueVisitors: number;
    selectedDateDeltaPercent: number | null;
    peakHour: number | null;
    peakHourLabel: string;
    peakHourVisits: number;
    selectedMonthVisits: number;
    selectedMonthUniqueVisitors: number;
    selectedMonthDeltaPercent: number | null;
    selectedYearVisits: number;
    selectedYearUniqueVisitors: number;
    selectedYearDeltaPercent: number | null;
  };
  selectedDateRoles: TrafficRoleCounts;
  selectedMonthRoles: TrafficRoleCounts;
  hourlySeries: TrafficHourlyPoint[];
  timeSlots: TrafficTimeSlotSummary[];
  monthlyDailySeries: TrafficDailyPoint[];
  yearlyMonthlySeries: TrafficMonthlyPoint[];
  yearlyComparison: TrafficYearlyPoint[];
  recentVisits: TrafficRecentVisit[];
}

export type StarRatingValue = 1 | 2 | 3 | 4 | 5;

export type RatingAutoReplyTemplates = Record<StarRatingValue, string>;

export interface WebsiteRatingRecord {
  id: string;
  visitorId: string;
  userId: string;
  userRole: TrafficVisitorRole;
  userName: string;
  userCode: string;
  userEmail: string;
  stars: StarRatingValue;
  comment: string;
  autoReplyMessage: string;
  requiresFollowUp: boolean;
  followUpQuestion: string;
  followUpAnswer: string;
  followUpAnsweredAt: string | null;
  superadminReply: string;
  superadminRepliedBy: string;
  superadminRepliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface WebsiteRatingSummary {
  totalCount: number;
  averageStars: number;
  lowRatingCount: number;
  followUpAnsweredCount: number;
  superadminRepliedCount: number;
  distribution: Record<StarRatingValue, number>;
}

export type LegalDocumentId =
  | 'owner_info'
  | 'terms'
  | 'privacy'
  | 'payment_policy'
  | 'refund_complaint';

export interface BusinessLegalProfile {
  businessName: string;
  businessType: string;
  ownerFullName: string;
  registrationNumber: string;
  taxCode: string;
  issuedDate: string;
  issuedBy: string;
  businessAddress: string;
  hotline: string;
  contactEmail: string;
  supportHours: string;
  websiteDomain: string;
  serviceDescription: string;
  moitNoticeNumber: string;
  updatedAt: string;
}

export type AgeGroupId = 'elementary_1_5' | 'middle_6_9' | 'high_10_12';

export type QuestionApprovalStatus = 'pending' | 'approved' | 'rejected';

export interface TeacherCustomQuestion extends Question {
  subject: CourseSubject;
  teacherUid: string;
  createdByUid: string;
  sourceFileName?: string;
  approvalStatus?: QuestionApprovalStatus;
  reviewedByUid?: string;
  isFlaggedError?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ContestSubmissionEntry {
  studentUid: string;
  studentCode: string;
  studentName: string;
  finalScore: number;
  maxScore: number;
  accuracyPercent: number;
  durationSeconds: number;
  tabSwitchCount: number;
  submittedAt: string;
}

export interface AssignedExamRecord {
  id: string;
  title: string;
  subject: CourseSubject;
  teacherId: string;
  teacherName: string;
  classId: string;
  classCode: string;
  examMode: 'official_exam' | 'custom_questions';
  questionIds: string[];
  examId?: number | null;
  dueDate?: string | null;
  instructions?: string | null;
  status: 'active' | 'archived';
  isContest?: boolean;
  contestCode?: string | null;
  contestStartAt?: string | null;
  contestEndAt?: string | null;
  contestDurationMinutes?: number | null;
  antiTabSwitch?: boolean;
  isWeeklyQuest?: boolean;
  targetStudentUids?: string[];
  customQuestions?: Question[];
  createdByUid: string;
  createdAt: string;
  updatedAt: string;
}

export interface AppFeatureSettings {
  spacedReviewEnabled: boolean;
  streakAndBadgesEnabled: boolean;
  weeklyReportZaloEnabled: boolean;
  weeklyQuestEnabled: boolean;
  questionReportEnabled: boolean;
  anonymizeContestNames: boolean;
  defaultWeeklyQuestCount: number;
  updatedByUid?: string;
  updatedAt?: string;
}

export type AuditLogAction =
  | 'role_change'
  | 'class_delete'
  | 'password_reset'
  | 'feature_toggle'
  | 'question_approve'
  | 'question_reject'
  | 'report_resolve';

export interface AuditLogEntry {
  id: string;
  action: AuditLogAction;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  targetId: string;
  targetLabel: string;
  detail: string;
  createdAt: string;
}

export type QuestionReportKind = 'question_error' | 'ai_explanation';
export type QuestionReportStatus = 'open' | 'resolved' | 'dismissed';

export interface QuestionReportDoc {
  id: string;
  kind: QuestionReportKind;
  questionId: string;
  examTitle?: string;
  subject?: CourseSubject;
  reason: string;
  reporterUid: string;
  reporterName: string;
  reporterRole: UserRole;
  classId?: string;
  status: QuestionReportStatus;
  resolvedByUid?: string;
  resolvedNote?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StudentKudoDoc {
  id: string;
  studentUid: string;
  senderUid: string;
  senderName: string;
  senderRole: UserRole;
  emoji: string;
  message: string;
  createdAt: string;
}

export interface TeacherRegistrationRequest {
  id: string;
  email: string;
  fullName: string;
  school: string;
  phone?: string;
  notes?: string;
  allowedSubjects: CourseSubject[];
  status: 'pending' | 'approved' | 'rejected';
  requestedByUid: string;
  reviewedByUid?: string;
  rejectionReason?: string;
  createdAt: string;
  updatedAt: string;
}





