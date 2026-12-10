import type {
  AssignedExamRecord,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  ParentReminderPref,
  Question,
  StudentVirtualWalletState,
  UserAccountDoc,
} from '../types/exam';
export type { ParentReminderPref, StudentVirtualWalletState };
import { getTopicLabelForSubject } from '../types/exam';
import type { SpacedReviewSummary } from './spacedReview';

/* ============================================================================
   1. STUDENT HOME: SMART 1-CLICK "CONTINUE" RESOLVER
   ============================================================================ */

export interface StudentNextAction {
  kind: 'resume_exam' | 'assigned_exam' | 'spaced_review' | 'coding_lab' | 'start_exam';
  badge: string;
  title: string;
  subtitle: string;
  ctaLabel: string;
  examId?: number;
  questionIds?: string[];
}

export function resolveStudentNextAction(params: {
  hasActiveSession: boolean;
  activeSessionTitle?: string;
  activeAssignments: AssignedExamRecord[];
  spacedReview: SpacedReviewSummary;
  attempts: ExamAttempt[];
  subjectExams: ExamPaper[];
  subject: CourseSubject;
}): StudentNextAction {
  if (params.hasActiveSession) {
    return {
      kind: 'resume_exam',
      badge: 'Đang làm dở',
      title: params.activeSessionTitle || 'Tiếp tục bài thi đang làm dở',
      subtitle: 'Bài làm của bạn đã được lưu tự động. Bấm để quay lại làm tiếp ngay.',
      ctaLabel: 'Tiếp tục bài thi',
    };
  }

  const urgentAssignment = [...params.activeAssignments].sort((a, b) =>
    (a.dueDate || '9999').localeCompare(b.dueDate || '9999')
  )[0];
  if (urgentAssignment) {
    return {
      kind: 'assigned_exam',
      badge: 'Bài giáo viên giao',
      title: urgentAssignment.title || 'Bài tập giáo viên giao',
      subtitle: urgentAssignment.dueDate
        ? `Hạn nộp: ${urgentAssignment.dueDate}`
        : 'Hoàn thành bài giao từ giáo viên để giữ chuỗi học tốt.',
      ctaLabel: 'Làm bài giao ngay',
      examId: typeof urgentAssignment.examId === 'number' ? urgentAssignment.examId : undefined,
    };
  }

  if (params.spacedReview.dueItems.length > 0) {
    const dueIds = params.spacedReview.dueItems.slice(0, 10).map((item) => item.questionId);
    return {
      kind: 'spaced_review',
      badge: `Ôn câu sai (${dueIds.length} câu)`,
      title: `Ôn lại ${dueIds.length} câu từng nhầm đến hạn hôm nay`,
      subtitle: 'Hệ thống lặp ngắt quãng 1–3–7 ngày giúp nhớ sâu, không lặp lại lỗi cũ.',
      ctaLabel: 'Ôn ngay câu sai',
      questionIds: dueIds,
    };
  }

  const attemptedExamIds = new Set(
    params.attempts.map((a) => (typeof a.examId === 'number' ? a.examId : -1))
  );
  const nextExam =
    params.subjectExams.find((e) => !attemptedExamIds.has(e.id)) ?? params.subjectExams[0];
  if (nextExam) {
    return {
      kind: 'start_exam',
      badge: 'Gợi ý hôm nay',
      title: nextExam.title,
      subtitle: `${nextExam.questionCount} câu chuẩn HKICO · ${nextExam.durationMinutes} phút luyện phản xạ.`,
      ctaLabel: 'Bắt đầu luyện đề',
      examId: nextExam.id,
    };
  }

  return {
    kind: 'coding_lab',
    badge: 'Thực hành Code',
    title: 'Mở phòng thực hành Code kéo-thả & Python',
    subtitle: 'Hoàn thành bài tập step-by-step và kiểm chứng kết quả ngay trên trình duyệt.',
    ctaLabel: 'Vào Code Lab',
  };
}

/* ============================================================================
   2. STUDENT VIRTUAL REWARDS SHOP (XU ECONOMY — RETENTION WITHOUT REAL PRIZES)
   ============================================================================ */

export interface VirtualRewardItem {
  id: string;
  category: 'title' | 'frame' | 'badge';
  name: string;
  description: string;
  costXu: number;
  /** Short typographic series code (replaces generic emoji icons). */
  icon: string;
  accentClass: string;
  ribbonClass: string;
}

export const VIRTUAL_REWARD_ITEMS: VirtualRewardItem[] = [
  {
    id: 'title_explorer',
    category: 'title',
    name: 'Nhà Thám Hiểm Thuật Toán',
    description: 'Danh hiệu hiển thị cạnh tên trên Trang chủ và Đấu trường.',
    costXu: 20,
    icon: 'EXP',
    accentClass: 'bg-sky-50 border-sky-200 text-sky-900',
    ribbonClass: 'bg-[#0B2242] text-sky-200 border-sky-400/40',
  },
  {
    id: 'title_block_master',
    category: 'title',
    name: 'Bậc Thầy Khối Lệnh',
    description: 'Dành cho bạn nhỏ làm chủ Scratch / Blockly không sai vòng lặp.',
    costXu: 45,
    icon: 'BLK',
    accentClass: 'bg-amber-50 border-amber-200 text-amber-900',
    ribbonClass: 'bg-amber-950 text-amber-200 border-amber-400/50',
  },
  {
    id: 'title_python_ace',
    category: 'title',
    name: 'Kiến Trúc Sư Python',
    description: 'Danh hiệu cao cấp dành cho học sinh chinh phục tư duy thuật toán.',
    costXu: 70,
    icon: 'PY3',
    accentClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    ribbonClass: 'bg-emerald-950 text-emerald-200 border-emerald-400/50',
  },
  {
    id: 'frame_gold',
    category: 'frame',
    name: 'Khung Huy Chương Vàng HKICO',
    description: 'Viền vàng rực rỡ quanh Avatar trong góc học tập & thành tích.',
    costXu: 60,
    icon: 'GOLD',
    accentClass: 'bg-amber-50 border-amber-300 text-amber-900',
    ribbonClass: 'bg-amber-500 text-white border-amber-300',
  },
  {
    id: 'frame_cyber',
    category: 'frame',
    name: 'Khung Cyber Neon Xanh',
    description: 'Viền xanh công nghệ sắc nét cho hồ sơ đấu trường.',
    costXu: 50,
    icon: 'CYB',
    accentClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    ribbonClass: 'bg-sky-600 text-white border-sky-300',
  },
  {
    id: 'frame_emerald',
    category: 'frame',
    name: 'Khung Lục Bảo Tư Duy',
    description: 'Viền xanh ngọc tinh gọn cho học sinh bền bỉ mỗi tuần.',
    costXu: 40,
    icon: 'EMR',
    accentClass: 'bg-emerald-50 border-emerald-200 text-emerald-900',
    ribbonClass: 'bg-emerald-600 text-white border-emerald-300',
  },
  {
    id: 'badge_streak_hero',
    category: 'badge',
    name: 'Con Dấu Bền Bỉ 7 Ngày',
    description: 'Chứng nhận tinh thần tự học đều đặn mỗi tuần trên HKICO Arena.',
    costXu: 35,
    icon: '7D',
    accentClass: 'bg-rose-50 border-rose-200 text-rose-900',
    ribbonClass: 'bg-rose-700 text-rose-50 border-rose-300',
  },
  {
    id: 'badge_code_craft',
    category: 'badge',
    name: 'Con Dấu Thợ Rèn Code Lab',
    description: 'Ghi nhận khả năng giải trọn vẹn thử thách lập trình trực tuyến.',
    costXu: 30,
    icon: 'LAB',
    accentClass: 'bg-sky-50 border-sky-200 text-sky-900',
    ribbonClass: 'bg-sky-800 text-sky-50 border-sky-300',
  },
  {
    id: 'badge_olympiad_star',
    category: 'badge',
    name: 'Con Dấu Đấu Sĩ Olympic',
    description: 'Biểu trưng danh dự cho học sinh sẵn sàng bước vào vòng chung kết.',
    costXu: 80,
    icon: 'OLY',
    accentClass: 'bg-indigo-50 border-indigo-200 text-indigo-900',
    ribbonClass: 'bg-[#0B2242] text-amber-300 border-amber-400/50',
  },
];

export const EMPTY_VIRTUAL_WALLET: StudentVirtualWalletState = {
  ownedIds: [],
  equippedTitleId: null,
  equippedFrameId: null,
  spentXu: 0,
  claimedQuestDates: [],
};

export const DEFAULT_PARENT_REMINDER_PREF: ParentReminderPref = {
  dailyStudyTime: '19:30',
  notifyOnMissedDay: true,
  notifyBeforeDueExam: true,
};

export function sanitizeVirtualWallet(raw: unknown): StudentVirtualWalletState {
  if (!raw || typeof raw !== 'object') return { ...EMPTY_VIRTUAL_WALLET, ownedIds: [] };
  const parsed = raw as Partial<StudentVirtualWalletState>;
  const ownedSet = new Set<string>();
  if (Array.isArray(parsed.ownedIds)) {
    for (const id of parsed.ownedIds) {
      if (typeof id === 'string' && id.trim() && ownedSet.size < 30) {
        ownedSet.add(id.trim().slice(0, 60));
      }
    }
  }
  const ownedIds = Array.from(ownedSet);
  const equippedTitleId =
    typeof parsed.equippedTitleId === 'string' && ownedSet.has(parsed.equippedTitleId)
      ? parsed.equippedTitleId
      : null;
  const equippedFrameId =
    typeof parsed.equippedFrameId === 'string' && ownedSet.has(parsed.equippedFrameId)
      ? parsed.equippedFrameId
      : null;
  const spentXu =
    typeof parsed.spentXu === 'number' && Number.isFinite(parsed.spentXu)
      ? Math.min(100_000, Math.max(0, Math.round(parsed.spentXu)))
      : 0;
  const claimedSet = new Set<string>();
  if (Array.isArray(parsed.claimedQuestDates)) {
    for (const d of parsed.claimedQuestDates) {
      if (typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
        claimedSet.add(d.trim());
      }
    }
  }
  const claimedQuestDates = Array.from(claimedSet).sort().slice(-30);
  return { ownedIds, equippedTitleId, equippedFrameId, spentXu, claimedQuestDates };
}

export function sanitizeParentReminderPref(raw: unknown): ParentReminderPref {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PARENT_REMINDER_PREF };
  const p = raw as Partial<ParentReminderPref>;
  const timeMatch =
    typeof p.dailyStudyTime === 'string' && /^\d{2}:\d{2}$/.test(p.dailyStudyTime.trim())
      ? p.dailyStudyTime.trim()
      : DEFAULT_PARENT_REMINDER_PREF.dailyStudyTime;
  return {
    dailyStudyTime: timeMatch,
    notifyOnMissedDay: p.notifyOnMissedDay !== false,
    notifyBeforeDueExam: p.notifyBeforeDueExam !== false,
  };
}

export function mergeStudentWallets(
  cloud?: StudentVirtualWalletState | null,
  local?: StudentVirtualWalletState | null
): StudentVirtualWalletState {
  const c = sanitizeVirtualWallet(cloud);
  const l = sanitizeVirtualWallet(local);
  if (c.ownedIds.length === 0 && c.spentXu === 0) return l;
  if (l.ownedIds.length === 0 && l.spentXu === 0) return c;
  const mergedOwned = Array.from(new Set([...c.ownedIds, ...l.ownedIds])).slice(0, 30);
  const ownedSet = new Set(mergedOwned);
  const equippedTitleId =
    (c.equippedTitleId && ownedSet.has(c.equippedTitleId) ? c.equippedTitleId : null) ??
    (l.equippedTitleId && ownedSet.has(l.equippedTitleId) ? l.equippedTitleId : null);
  const equippedFrameId =
    (c.equippedFrameId && ownedSet.has(c.equippedFrameId) ? c.equippedFrameId : null) ??
    (l.equippedFrameId && ownedSet.has(l.equippedFrameId) ? l.equippedFrameId : null);
  const mergedClaims = Array.from(
    new Set([...(c.claimedQuestDates ?? []), ...(l.claimedQuestDates ?? [])])
  )
    .sort()
    .slice(-30);
  return {
    ownedIds: mergedOwned,
    equippedTitleId,
    equippedFrameId,
    spentXu: Math.max(c.spentXu, l.spentXu),
    claimedQuestDates: mergedClaims,
  };
}

export function getEquippedFrameRingClass(frameId?: string | null): string {
  if (frameId === 'frame_gold') {
    return 'ring-2 ring-amber-400 ring-offset-2';
  }
  if (frameId === 'frame_cyber') {
    return 'ring-2 ring-sky-400 ring-offset-2';
  }
  if (frameId === 'frame_emerald') {
    return 'ring-2 ring-emerald-400 ring-offset-2';
  }
  return '';
}

const REWARD_WALLET_PREFIX = 'hkico_virtual_rewards_v1_';

export function computeEarnedStudentXu(params: {
  attempts: ExamAttempt[];
  streakDays: number;
  completedLabCount: number;
  claimedQuestCount?: number;
}): number {
  const fromExams = params.attempts.reduce((sum, a) => {
    const base = 10;
    const accuracyBonus = a.score.accuracyPercent >= 80 ? 10 : a.score.accuracyPercent >= 60 ? 5 : 0;
    return sum + base + accuracyBonus;
  }, 0);
  const fromStreak = Math.min(200, Math.max(0, params.streakDays) * 5);
  const fromLabs = Math.max(0, params.completedLabCount) * 8;
  const fromDailyChests = Math.max(0, params.claimedQuestCount ?? 0) * 25;
  return fromExams + fromStreak + fromLabs + fromDailyChests;
}

export function loadStudentRewardWallet(uid: string): StudentVirtualWalletState {
  try {
    const raw = localStorage.getItem(`${REWARD_WALLET_PREFIX}${uid || 'guest'}`);
    if (!raw) {
      return { ...EMPTY_VIRTUAL_WALLET, ownedIds: [] };
    }
    return sanitizeVirtualWallet(JSON.parse(raw));
  } catch {
    return { ...EMPTY_VIRTUAL_WALLET, ownedIds: [] };
  }
}

export function saveStudentRewardWallet(uid: string, wallet: StudentVirtualWalletState): void {
  try {
    localStorage.setItem(`${REWARD_WALLET_PREFIX}${uid || 'guest'}`, JSON.stringify(wallet));
  } catch {
    // Ignore quota errors
  }
}

export function redeemStudentReward(params: {
  wallet: StudentVirtualWalletState;
  totalEarnedXu: number;
  itemId: string;
}):
  | { ok: true; wallet: StudentVirtualWalletState }
  | { ok: false; errorVi: string } {
  const item = VIRTUAL_REWARD_ITEMS.find((i) => i.id === params.itemId);
  if (!item) return { ok: false, errorVi: 'Không tìm thấy vật phẩm phần thưởng.' };
  if (params.wallet.ownedIds.includes(item.id)) {
    return { ok: false, errorVi: 'Bạn đã sở hữu phần thưởng này rồi.' };
  }
  const availableXu = Math.max(0, params.totalEarnedXu - params.wallet.spentXu);
  if (availableXu < item.costXu) {
    return {
      ok: false,
      errorVi: `Cần thêm ${item.costXu - availableXu} Xu nữa để đổi "${item.name}".`,
    };
  }
  const nextWallet: StudentVirtualWalletState = {
    ownedIds: [...params.wallet.ownedIds, item.id],
    equippedTitleId:
      item.category === 'title' ? item.id : params.wallet.equippedTitleId,
    equippedFrameId:
      item.category === 'frame' ? item.id : params.wallet.equippedFrameId,
    spentXu: params.wallet.spentXu + item.costXu,
    claimedQuestDates: params.wallet.claimedQuestDates ?? [],
  };
  return { ok: true, wallet: nextWallet };
}

/* ============================================================================
   3. TEACHER ANALYTICS: TOP MOST-MISSED CLASS QUESTIONS & RECENT SUBMISSIONS
   ============================================================================ */

export interface ClassWrongQuestionStat {
  questionId: string;
  prompt: string;
  topicLabel: string;
  subject: CourseSubject;
  totalAnswers: number;
  wrongCount: number;
  wrongRatePercent: number;
  studentNames: string[];
}

export function aggregateClassWrongQuestions(params: {
  attemptsByStudent: Array<{ studentName: string; attempts: ExamAttempt[] }>;
  questionsMap: Map<string, Question>;
  subjectFilter?: CourseSubject | 'all';
  limitCount?: number;
}): ClassWrongQuestionStat[] {
  const bucket = new Map<
    string,
    { total: number; wrong: number; studentNames: Set<string> }
  >();

  for (const row of params.attemptsByStudent) {
    for (const att of row.attempts) {
      for (const ans of att.answers ?? []) {
        const entry = bucket.get(ans.questionId) ?? {
          total: 0,
          wrong: 0,
          studentNames: new Set<string>(),
        };
        entry.total += 1;
        if (!ans.isCorrect) {
          entry.wrong += 1;
          entry.studentNames.add(row.studentName);
        }
        bucket.set(ans.questionId, entry);
      }
    }
  }

  const results: ClassWrongQuestionStat[] = [];
  for (const [qId, stat] of bucket.entries()) {
    if (stat.wrong === 0) continue;
    const q = params.questionsMap.get(qId);
    const subj: CourseSubject =
      q && typeof q.examId === 'number'
        ? q.examId >= 200
          ? 'python'
          : q.examId >= 100
          ? 'scratch'
          : 'blockly'
        : 'blockly';
    if (params.subjectFilter && params.subjectFilter !== 'all' && subj !== params.subjectFilter) {
      continue;
    }
    results.push({
      questionId: qId,
      prompt: q?.prompt ?? `Câu hỏi ${qId}`,
      topicLabel: q ? getTopicLabelForSubject(q.topic, subj) : 'Chuyên đề HKICO',
      subject: subj,
      totalAnswers: stat.total,
      wrongCount: stat.wrong,
      wrongRatePercent: Math.round((stat.wrong / Math.max(1, stat.total)) * 100),
      studentNames: Array.from(stat.studentNames),
    });
  }

  return results
    .sort((a, b) => {
      if (b.wrongCount !== a.wrongCount) return b.wrongCount - a.wrongCount;
      return b.wrongRatePercent - a.wrongRatePercent;
    })
    .slice(0, params.limitCount ?? 15);
}

export interface TeacherSubmissionRow {
  attempt: ExamAttempt;
  studentUid: string;
  studentName: string;
  studentCode: string;
  classId: string;
  wrongCount: number;
}

export function buildRecentStudentSubmissions(
  rows: Array<{ student: UserAccountDoc; attempts: ExamAttempt[] }>,
  limitCount = 40
): TeacherSubmissionRow[] {
  const flat: TeacherSubmissionRow[] = [];
  for (const { student, attempts } of rows) {
    for (const att of attempts) {
      const wrongCount = (att.answers ?? []).filter((a) => !a.isCorrect).length;
      flat.push({
        attempt: att,
        studentUid: student.uid,
        studentName: student.displayName,
        studentCode: student.accountCode || student.studentCode || '',
        classId: student.classId || '',
        wrongCount,
      });
    }
  }
  return flat
    .sort((a, b) =>
      (b.attempt.completedAt || '').localeCompare(a.attempt.completedAt || '')
    )
    .slice(0, limitCount);
}

/* ============================================================================
   4. MULTI-CHILD PARENT LINKAGE HELPER
   ============================================================================ */

export function resolveLinkedStudentUids(user: Pick<UserAccountDoc, 'linkedStudentUid' | 'linkedStudentUids'>): string[] {
  const set = new Set<string>();
  if (user.linkedStudentUid && user.linkedStudentUid.trim()) {
    set.add(user.linkedStudentUid.trim());
  }
  for (const uid of user.linkedStudentUids ?? []) {
    if (typeof uid === 'string' && uid.trim()) {
      set.add(uid.trim());
    }
  }
  return Array.from(set);
}
