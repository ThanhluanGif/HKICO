import type {
  CourseSubject,
  KnowledgeResourceScope,
  SubjectPassMap,
  UserRole,
} from '../types/exam';

export type StudyDocPassPlanId = 'doc_2h' | 'doc_24h' | 'doc_7d';

export interface StudyDocPassPlan {
  id: StudyDocPassPlanId;
  label: string;
  durationLabel: string;
  durationMs: number;
  costCoins: number;
  description: string;
  recommended?: boolean;
}

export const STUDY_DOC_PASS_PLANS: readonly StudyDocPassPlan[] = [
  {
    id: 'doc_2h',
    label: 'Vé đọc nhanh 2 giờ',
    durationLabel: '2 giờ',
    durationMs: 2 * 60 * 60 * 1000,
    costCoins: 25,
    description: 'Phù hợp tra cứu nhanh giáo trình & chuyên đề trọng tâm.',
  },
  {
    id: 'doc_24h',
    label: 'Vé đọc 24 giờ',
    durationLabel: '24 giờ',
    durationMs: 24 * 60 * 60 * 1000,
    costCoins: 55,
    description: 'Mở toàn bộ tài liệu chung của môn trong trọn 1 ngày.',
    recommended: true,
  },
  {
    id: 'doc_7d',
    label: 'Vé đọc tuần 7 ngày',
    durationLabel: '7 ngày',
    durationMs: 7 * 24 * 60 * 60 * 1000,
    costCoins: 140,
    description: 'Tiết kiệm nhất khi ôn nước rút toàn bộ tài liệu chung.',
  },
] as const;

const VALID_SUBJECTS: readonly CourseSubject[] = ['scratch', 'blockly', 'python'];

export function sanitizeDocPasses(raw: unknown): SubjectPassMap {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return {};
  }
  const src = raw as Record<string, unknown>;
  const out: SubjectPassMap = {};
  for (const subj of VALID_SUBJECTS) {
    const val = src[subj];
    if (typeof val === 'string') {
      const trimmed = val.trim();
      if (trimmed.length > 0 && trimmed.length <= 64 && Number.isFinite(Date.parse(trimmed))) {
        out[subj] = trimmed;
      }
    }
  }
  return out;
}

export function getDocPassRemainingMs(
  docPasses: SubjectPassMap | undefined,
  subject: CourseSubject,
  nowMs: number = Date.now()
): number {
  const iso = docPasses?.[subject];
  if (!iso) return 0;
  const expiresMs = Date.parse(iso);
  if (!Number.isFinite(expiresMs)) return 0;
  return Math.max(0, expiresMs - nowMs);
}

export function isDocPassActive(
  docPasses: SubjectPassMap | undefined,
  subject: CourseSubject,
  nowMs: number = Date.now()
): boolean {
  return getDocPassRemainingMs(docPasses, subject, nowMs) > 0;
}

export function formatDocRemainingTimeVi(remainingMs: number): string {
  const safeMs = Math.max(0, Math.floor(remainingMs));
  const totalSeconds = Math.floor(safeMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  if (days > 0) {
    return `${days} ngày ${hours} giờ ${String(minutes).padStart(2, '0')} phút`;
  }
  if (hours > 0) {
    return `${hours} giờ ${String(minutes).padStart(2, '0')} phút ${String(seconds).padStart(2, '0')} giây`;
  }
  return `${String(minutes).padStart(2, '0')} phút ${String(seconds).padStart(2, '0')} giây`;
}

export type StudyDocAccessReason =
  | 'superadmin'
  | 'course_purchased'
  | 'subject_pass'
  | 'doc_coin_pass'
  | 'teacher_own_doc'
  | 'teacher_curriculum_free'
  | 'classroom_doc'
  | 'guest_blocked'
  | 'requires_course_or_coins';

export interface StudyDocAccessDecision {
  allowed: boolean;
  reason: StudyDocAccessReason;
  expiresAt: string | null;
  remainingMs: number | null;
  isTimedAccess: boolean;
  labelVi: string;
}

export function evaluateCommonStudyDocAccess(params: {
  role: UserRole;
  isGuest: boolean;
  subject: CourseSubject;
  unlockedSubjects?: CourseSubject[];
  subjectPasses?: SubjectPassMap;
  classSubject?: CourseSubject | null;
  docPasses?: SubjectPassMap;
  nowMs?: number;
}): StudyDocAccessDecision {
  const nowMs = params.nowMs ?? Date.now();
  const { role, isGuest, subject } = params;

  if (isGuest) {
    return {
      allowed: false,
      reason: 'guest_blocked',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Tài liệu bảo vệ bản quyền — cần đăng nhập tài khoản STTL.',
    };
  }

  if (role === 'superadmin') {
    return {
      allowed: true,
      reason: 'superadmin',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Toàn quyền Superadmin',
    };
  }

  const hasPurchasedCourse =
    role === 'student' &&
    (Boolean(params.unlockedSubjects?.includes(subject)) ||
      params.classSubject === subject);

  if (hasPurchasedCourse) {
    return {
      allowed: true,
      reason: 'course_purchased',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Đã sở hữu khóa học — xem toàn bộ tài liệu môn',
    };
  }

  const subjectPassRemaining = getDocPassRemainingMs(params.subjectPasses, subject, nowMs);
  if (subjectPassRemaining > 0 && params.subjectPasses?.[subject]) {
    return {
      allowed: true,
      reason: 'subject_pass',
      expiresAt: params.subjectPasses[subject]!,
      remainingMs: subjectPassRemaining,
      isTimedAccess: true,
      labelVi: 'Đang mở bằng Thẻ khóa học có thời hạn',
    };
  }

  const docPassRemaining = getDocPassRemainingMs(params.docPasses, subject, nowMs);
  if (docPassRemaining > 0 && params.docPasses?.[subject]) {
    return {
      allowed: true,
      reason: 'doc_coin_pass',
      expiresAt: params.docPasses[subject]!,
      remainingMs: docPassRemaining,
      isTimedAccess: true,
      labelVi: 'Đang mở tài liệu chung bằng Xu có thời hạn',
    };
  }

  if (role === 'teacher') {
    return {
      allowed: true,
      reason: 'teacher_curriculum_free',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Giáo viên được xem toàn bộ tài liệu và giáo trình giảng dạy trên hệ thống.',
    };
  }

  return {
    allowed: false,
    reason: 'requires_course_or_coins',
    expiresAt: null,
    remainingMs: null,
    isTimedAccess: false,
    labelVi:
      'Học sinh đã mua khóa học/vào lớp của môn này được xem trực tiếp. Bạn cũng có thể mở khóa nhanh bằng Xu theo thời gian.',
  };
}

export function evaluateTeacherResourceAccess(params: {
  role: UserRole;
  isGuest: boolean;
  actorId: string;
  resource: {
    scope: KnowledgeResourceScope;
    authorId: string;
    subject: CourseSubject;
  };
  commonAccess: StudyDocAccessDecision;
}): StudyDocAccessDecision {
  if (params.role === 'superadmin') {
    return {
      allowed: true,
      reason: 'superadmin',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Toàn quyền Superadmin',
    };
  }

  if (
    params.role === 'teacher' &&
    params.actorId &&
    params.resource.authorId === params.actorId
  ) {
    return {
      allowed: true,
      reason: 'teacher_own_doc',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Tài liệu do chính Thầy/Cô tải lên (miễn phí không giới hạn)',
    };
  }

  if (params.resource.scope === 'class' || params.resource.scope === 'student') {
    if (params.isGuest) {
      return {
        allowed: false,
        reason: 'guest_blocked',
        expiresAt: null,
        remainingMs: null,
        isTimedAccess: false,
        labelVi: 'Tài liệu lớp học riêng cần đăng nhập.',
      };
    }
    return {
      allowed: true,
      reason: 'classroom_doc',
      expiresAt: null,
      remainingMs: null,
      isTimedAccess: false,
      labelVi: 'Tài liệu nội bộ lớp học của giáo viên',
    };
  }

  // Common library resource (`scope === 'subject'`) follows course-purchase / timed Xu access
  return params.commonAccess;
}

export function unlockDocPassWithCoins(params: {
  coinBalance: number;
  docPasses?: SubjectPassMap;
  subject: CourseSubject;
  planId: StudyDocPassPlanId;
  nowMs?: number;
}):
  | {
      ok: true;
      costCoins: number;
      nextCoinBalance: number;
      nextDocPasses: SubjectPassMap;
      expiresAt: string;
      plan: StudyDocPassPlan;
      messageVi: string;
    }
  | { ok: false; errorVi: string } {
  const plan = STUDY_DOC_PASS_PLANS.find((p) => p.id === params.planId);
  if (!plan) {
    return { ok: false, errorVi: 'Gói mở khóa tài liệu không hợp lệ.' };
  }

  const safeBalance =
    typeof params.coinBalance === 'number' && Number.isFinite(params.coinBalance)
      ? Math.max(0, Math.floor(params.coinBalance))
      : 0;

  if (safeBalance < plan.costCoins) {
    const missing = plan.costCoins - safeBalance;
    return {
      ok: false,
      errorVi: `Bạn cần ${plan.costCoins.toLocaleString('vi-VN')} Xu để mở ${plan.label} (còn thiếu ${missing.toLocaleString('vi-VN')} Xu). Hãy nạp thêm Xu QR hoặc làm nhiệm vụ nhận thưởng.`,
    };
  }

  const nowMs = params.nowMs ?? Date.now();
  const cleanPasses = sanitizeDocPasses(params.docPasses);
  const existingExpiryMs = cleanPasses[params.subject]
    ? Date.parse(cleanPasses[params.subject]!)
    : 0;
  const baseMs =
    Number.isFinite(existingExpiryMs) && existingExpiryMs > nowMs
      ? existingExpiryMs
      : nowMs;
  const nextExpiresAt = new Date(baseMs + plan.durationMs).toISOString();

  const nextDocPasses: SubjectPassMap = {
    ...cleanPasses,
    [params.subject]: nextExpiresAt,
  };
  const nextCoinBalance = safeBalance - plan.costCoins;

  return {
    ok: true,
    costCoins: plan.costCoins,
    nextCoinBalance,
    nextDocPasses,
    expiresAt: nextExpiresAt,
    plan,
    messageVi: `Đã mở khóa Tài liệu chung (${plan.label}) bằng ${plan.costCoins} Xu! Số dư còn lại: ${nextCoinBalance.toLocaleString('vi-VN')} Xu.`,
  };
}

export interface CaptureKeyEventLike {
  key?: string;
  code?: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  altKey?: boolean;
}

/**
 * Detects browser-observable screenshot, print, save, copy, and DevTools shortcuts
 * to immediately trigger the STTL anti-capture privacy shield.
 */
export function isScreenshotOrCaptureShortcut(evt: CaptureKeyEventLike): boolean {
  const key = (evt.key ?? '').toLowerCase();
  const code = (evt.code ?? '').toLowerCase();
  const ctrlOrMeta = Boolean(evt.ctrlKey || evt.metaKey);

  // PrintScreen key (Windows / Linux)
  if (key === 'printscreen' || code === 'printscreen' || key === 'snapshot') {
    return true;
  }

  // macOS screenshot shortcuts: Cmd+Shift+3 / 4 / 5 / 6
  if (evt.metaKey && evt.shiftKey && ['3', '4', '5', '6', 'digit3', 'digit4', 'digit5', 'digit6'].includes(key || code)) {
    return true;
  }
  if (evt.metaKey && evt.shiftKey && ['digit3', 'digit4', 'digit5', 'digit6'].includes(code)) {
    return true;
  }

  // Windows Snipping Tool / Browser screenshot: Win+Shift+S / Ctrl+Shift+S
  if (ctrlOrMeta && evt.shiftKey && (key === 's' || code === 'keys')) {
    return true;
  }

  // Print / Save / Copy / View-Source
  if (ctrlOrMeta && ['p', 's', 'c', 'u'].includes(key)) {
    return true;
  }

  // DevTools: F12 or Ctrl/Cmd+Shift+I/J/C
  if (key === 'f12' || code === 'f12') {
    return true;
  }
  if (ctrlOrMeta && evt.shiftKey && ['i', 'j', 'c'].includes(key)) {
    return true;
  }

  return false;
}

/**
 * Detects modifier keys that precede OS-level screenshot chords
 * (e.g. Win+Shift+S, Cmd+Shift+3/4/5, Ctrl+Shift+S, Alt+PrintScreen)
 * so the viewer can synchronously blackout the canvas BEFORE the OS captures the frame.
 */
export function isPreemptiveCaptureModifier(evt: CaptureKeyEventLike): boolean {
  const key = (evt.key ?? '').toLowerCase();
  const code = (evt.code ?? '').toLowerCase();

  if (key === 'meta' || key === 'os' || code === 'metaleft' || code === 'metaright') {
    return true;
  }
  if (evt.metaKey && evt.shiftKey) {
    return true;
  }
  if (evt.ctrlKey && evt.shiftKey) {
    return true;
  }
  if (evt.altKey && (key === 'printscreen' || code === 'printscreen')) {
    return true;
  }
  return false;
}

export const STUDY_DOC_GUARD_POLICY = {
  MAX_VIOLATIONS: 3,
  VIOLATION_WINDOW_MS: 30 * 60 * 1000, // 30 minutes rolling window
  LOCKOUT_DURATION_MS: 15 * 60 * 1000, // max 15 minutes lockout on strike 3+
  LOCKOUT_DURATIONS_BY_STRIKE_MS: [
    60 * 1000, // Strike 1: immediate 1-minute temporary lock
    5 * 60 * 1000, // Strike 2: immediate 5-minute temporary lock
    15 * 60 * 1000, // Strike 3+: immediate 15-minute temporary lock
  ] as readonly number[],
  DEBOUNCE_MS: 1200, // avoid double-counting keydown + blur from one OS screenshot chord
} as const;

export interface StudyDocViolationState {
  count: number;
  lastViolationAtMs: number;
  lockedUntilMs: number | null;
  lastReason: string | null;
}

export const EMPTY_VIOLATION_STATE: StudyDocViolationState = {
  count: 0,
  lastViolationAtMs: 0,
  lockedUntilMs: null,
  lastReason: null,
};

export function normalizeViolationState(
  raw: Partial<StudyDocViolationState> | null | undefined,
  nowMs: number = Date.now()
): StudyDocViolationState {
  if (!raw || typeof raw !== 'object') {
    return { ...EMPTY_VIOLATION_STATE };
  }
  const lockedUntilMs =
    typeof raw.lockedUntilMs === 'number' &&
    Number.isFinite(raw.lockedUntilMs) &&
    raw.lockedUntilMs > nowMs
      ? raw.lockedUntilMs
      : null;

  const lastViolationAtMs =
    typeof raw.lastViolationAtMs === 'number' && Number.isFinite(raw.lastViolationAtMs)
      ? raw.lastViolationAtMs
      : 0;

  const withinWindow =
    lastViolationAtMs > 0 &&
    nowMs - lastViolationAtMs <= STUDY_DOC_GUARD_POLICY.VIOLATION_WINDOW_MS;

  const rawCount =
    typeof raw.count === 'number' && Number.isFinite(raw.count)
      ? Math.max(0, Math.floor(raw.count))
      : 0;

  const count = lockedUntilMs
    ? Math.max(1, rawCount)
    : withinWindow
    ? Math.min(rawCount, STUDY_DOC_GUARD_POLICY.MAX_VIOLATIONS)
    : 0;

  return {
    count,
    lastViolationAtMs: count > 0 || lockedUntilMs ? lastViolationAtMs : 0,
    lockedUntilMs,
    lastReason:
      (count > 0 || lockedUntilMs) && typeof raw.lastReason === 'string'
        ? raw.lastReason
        : null,
  };
}

export function getActiveDocLockoutRemainingMs(
  state: StudyDocViolationState,
  nowMs: number = Date.now()
): number {
  if (!state.lockedUntilMs || !Number.isFinite(state.lockedUntilMs)) return 0;
  return Math.max(0, state.lockedUntilMs - nowMs);
}

export interface RecordViolationResult {
  nextState: StudyDocViolationState;
  debounced: boolean;
  shouldLockout: boolean;
  lockDurationMs: number;
}

export function recordStudyDocViolation(params: {
  prevState: StudyDocViolationState;
  reason: string;
  nowMs?: number;
}): RecordViolationResult {
  const nowMs = params.nowMs ?? Date.now();
  const normalized = normalizeViolationState(params.prevState, nowMs);

  // Already temporarily locked — preserve current lock without double-incrementing
  if (normalized.lockedUntilMs && normalized.lockedUntilMs > nowMs) {
    return {
      nextState: {
        ...normalized,
        lastReason: params.reason,
      },
      debounced: true,
      shouldLockout: true,
      lockDurationMs: normalized.lockedUntilMs - nowMs,
    };
  }

  // Debounce rapid duplicate events from a single OS screenshot action (e.g., keydown + blur)
  if (
    normalized.lastViolationAtMs > 0 &&
    nowMs - normalized.lastViolationAtMs < STUDY_DOC_GUARD_POLICY.DEBOUNCE_MS
  ) {
    const strikeIdx = Math.max(
      0,
      Math.min(
        STUDY_DOC_GUARD_POLICY.LOCKOUT_DURATIONS_BY_STRIKE_MS.length - 1,
        Math.max(1, normalized.count) - 1
      )
    );
    const lockDurationMs =
      STUDY_DOC_GUARD_POLICY.LOCKOUT_DURATIONS_BY_STRIKE_MS[strikeIdx];
    return {
      nextState: {
        ...normalized,
        lockedUntilMs: normalized.lockedUntilMs ?? nowMs + lockDurationMs,
        lastReason: params.reason,
      },
      debounced: true,
      shouldLockout: true,
      lockDurationMs,
    };
  }

  const nextCount = normalized.count + 1;
  const strikeIdx = Math.max(
    0,
    Math.min(
      STUDY_DOC_GUARD_POLICY.LOCKOUT_DURATIONS_BY_STRIKE_MS.length - 1,
      nextCount - 1
    )
  );
  const lockDurationMs =
    STUDY_DOC_GUARD_POLICY.LOCKOUT_DURATIONS_BY_STRIKE_MS[strikeIdx];

  const nextState: StudyDocViolationState = {
    count: nextCount,
    lastViolationAtMs: nowMs,
    lockedUntilMs: nowMs + lockDurationMs,
    lastReason: params.reason,
  };

  return {
    nextState,
    debounced: false,
    shouldLockout: true,
    lockDurationMs,
  };
}


