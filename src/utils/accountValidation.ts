import {
  ActiveExamSession,
  ExamAttempt,
  ReminderSettings,
} from '../types/exam';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'nluan5517@gmail.com';

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  studentCodePattern: /^[A-Z0-9_-]{4,32}$/,
  passwordMinLength: 4,
  passwordMaxLength: 64,
  emailMaxLength: 200,
  fullNameMaxLength: 120,
  schoolMaxLength: 160,
  gradeMaxLength: 40,
  targetAwardMaxLength: 120,
  notesMaxLength: 300,
  examTitleMaxLength: 160,
  maxAnswersPerAttempt: 30,
} as const;

export function normalizeEmail(raw: string | null | undefined): string {
  return (raw ?? '').trim().toLowerCase().slice(0, BLUEPRINT_LIMITS.emailMaxLength);
}

export function isBootstrappedAdminEmail(email: string | null | undefined): boolean {
  return normalizeEmail(email) === BOOTSTRAPPED_ADMIN_EMAIL;
}

export function normalizeStudentCode(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

function randomSixDigits(): number {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const arr = new Uint32Array(1);
    cryptoObj.getRandomValues(arr);
    // Keep within 10000..999999 so codes look like TE-013575 (6 digits, may start with 0)
    return 10000 + (arr[0] % 990000);
  }
  return 10000 + Math.floor(Math.random() * 990000);
}

export function generateStudentCode(sequenceHint?: number): string {
  if (typeof sequenceHint === 'number' && sequenceHint >= 0) {
    return `TE-${String(sequenceHint).padStart(6, '0')}`;
  }
  return `TE-${String(randomSixDigits()).padStart(6, '0')}`;
}

export function generateUniqueStudentCode(
  usedCodes: Set<string>,
  startSequence?: number
): string {
  if (typeof startSequence === 'number' && startSequence >= 0) {
    for (let attempt = 0; attempt < 5000; attempt += 1) {
      const candidate = generateStudentCode(startSequence + attempt);
      if (!usedCodes.has(candidate)) {
        usedCodes.add(candidate);
        return candidate;
      }
    }
  }

  for (let attempt = 0; attempt < 10000; attempt += 1) {
    const candidate = generateStudentCode();
    if (!usedCodes.has(candidate)) {
      usedCodes.add(candidate);
      return candidate;
    }
  }

  let seq = 1;
  while (usedCodes.has(generateStudentCode(seq))) {
    seq += 1;
  }
  const fallback = generateStudentCode(seq);
  usedCodes.add(fallback);
  return fallback;
}

export const DEFAULT_STUDENT_PASSWORD = 'Teky@123';

export const AVATAR_IDS = [
  'owl',
  'rocket',
  'robot',
  'astronaut',
  'fox',
  'cat',
  'python',
  'trophy',
] as const;

export type ValidAvatarId = (typeof AVATAR_IDS)[number];

export function normalizeAvatarId(raw: unknown): ValidAvatarId {
  const val = String(raw ?? '').trim().toLowerCase();
  return (AVATAR_IDS as readonly string[]).includes(val)
    ? (val as ValidAvatarId)
    : 'owl';
}

export function pickDefaultAvatarId(seed: string): ValidAvatarId {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_IDS[hash % AVATAR_IDS.length];
}

const PASSWORD_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateStudentPassword(length = 8): string {
  const safeLen = Math.max(6, Math.min(16, length));
  let result = '';
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(safeLen);
    cryptoObj.getRandomValues(bytes);
    for (let i = 0; i < safeLen; i += 1) {
      result += PASSWORD_ALPHABET[bytes[i] % PASSWORD_ALPHABET.length];
    }
    return result;
  }
  for (let i = 0; i < safeLen; i += 1) {
    result += PASSWORD_ALPHABET[Math.floor(Math.random() * PASSWORD_ALPHABET.length)];
  }
  return result;
}

export function validateStudentPassword(
  rawPassword: string
): { valid: boolean; password: string; errorVi?: string } {
  const trimmed = rawPassword.trim();
  if (trimmed.length < BLUEPRINT_LIMITS.passwordMinLength) {
    return {
      valid: false,
      password: trimmed,
      errorVi: `Mật khẩu phải có ít nhất ${BLUEPRINT_LIMITS.passwordMinLength} ký tự.`,
    };
  }
  if (trimmed.length > BLUEPRINT_LIMITS.passwordMaxLength) {
    return {
      valid: false,
      password: trimmed,
      errorVi: `Mật khẩu tối đa ${BLUEPRINT_LIMITS.passwordMaxLength} ký tự.`,
    };
  }
  return { valid: true, password: trimmed };
}

async function sha256Bytes(text: string): Promise<Uint8Array> {
  const data = new TextEncoder().encode(text);
  const digest = await globalThis.crypto.subtle.digest('SHA-256', data);
  return new Uint8Array(digest);
}

export async function computeStudentProofKey(
  rawStudentCode: string,
  rawPassword: string
): Promise<string> {
  const code = normalizeStudentCode(rawStudentCode);
  const password = rawPassword.trim();
  const bytes = await sha256Bytes(`HKICO_V1:${code}:${password}`);
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeVerifierHashBase64(proofKeyHex: string): Promise<string> {
  const bytes = await sha256Bytes(proofKeyHex);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  if (typeof btoa === 'function') {
    return btoa(binary);
  }
  return Buffer.from(bytes).toString('base64');
}

export function normalizeGrade(raw: string | number | null | undefined): string {
  const str = String(raw ?? '').trim();
  if (!str) return 'Lớp 6';
  if (/5/.test(str)) return 'Lớp 5';
  if (/7/.test(str)) return 'Lớp 7';
  if (/6/.test(str)) return 'Lớp 6';
  return str.slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
}

export interface StudentAccountDraftInput {
  studentCode: string;
  email: string;
  fullName: string;
  school: string;
  grade: string;
  targetAward: string;
  notes: string;
  password?: string;
}

export interface StudentAccountValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: {
    studentCode: string;
    email: string;
    fullName: string;
    school: string;
    grade: string;
    targetAward: string;
    notes: string;
    password?: string;
  };
}

export function validateStudentAccountInput(
  input: StudentAccountDraftInput,
  options: { requirePassword?: boolean } = {}
): StudentAccountValidationResult {
  const studentCode = normalizeStudentCode(input.studentCode);
  const email = normalizeEmail(input.email);
  const fullName = input.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  const school = input.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  const grade = input.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
  const targetAward = input.targetAward.trim().slice(0, BLUEPRINT_LIMITS.targetAwardMaxLength);
  const notes = input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);

  if (!BLUEPRINT_LIMITS.studentCodePattern.test(studentCode)) {
    return {
      valid: false,
      errorVi:
        'Mã học sinh phải dài 4–32 ký tự và chỉ gồm chữ in hoa, số, gạch ngang (-) hoặc gạch dưới (_).',
    };
  }
  if (!fullName) {
    return { valid: false, errorVi: 'Vui lòng nhập họ và tên học sinh.' };
  }
  if (!school) {
    return { valid: false, errorVi: 'Vui lòng nhập tên trường học.' };
  }
  if (!grade) {
    return { valid: false, errorVi: 'Vui lòng chọn khối lớp.' };
  }
  if (email && (!email.includes('@') || !email.includes('.'))) {
    return { valid: false, errorVi: 'Địa chỉ email Google chưa đúng định dạng.' };
  }

  let cleanPassword: string | undefined;
  if (options.requirePassword || (input.password && input.password.trim().length > 0)) {
    const pwRes = validateStudentPassword(input.password ?? '');
    if (!pwRes.valid) {
      return { valid: false, errorVi: pwRes.errorVi };
    }
    cleanPassword = pwRes.password;
  }

  return {
    valid: true,
    sanitized: {
      studentCode,
      email,
      fullName,
      school,
      grade,
      targetAward: targetAward || 'Huy chương Vàng HKICO',
      notes,
      password: cleanPassword,
    },
  };
}

export function sanitizeReminderSettings(rs: ReminderSettings): ReminderSettings {
  const validDays = Array.from(
    new Set(rs.daysOfWeek.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))
  );
  return {
    enabled: Boolean(rs.enabled),
    timeOfDay: /^\d{2}:\d{2}$/.test(rs.timeOfDay) ? rs.timeOfDay : '19:30',
    daysOfWeek: validDays.length > 0 ? validDays : [1, 2, 3, 4, 5, 6],
    dailyQuestionGoal: Math.max(1, Math.min(200, Math.round(rs.dailyQuestionGoal || 20))),
    soundAlert: Boolean(rs.soundAlert),
    browserNotifications: Boolean(rs.browserNotifications),
    focusWeakTopicReminder: Boolean(rs.focusWeakTopicReminder),
    lastDismissedDate: rs.lastDismissedDate ? rs.lastDismissedDate.slice(0, 16) : null,
  };
}

export function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.idMaxLength);
  return cleaned || `id_${Date.now()}`;
}

export function buildFirestoreAttemptFields(uid: string, attempt: ExamAttempt) {
  const id = sanitizeId(attempt.id);
  const examIdKey = String(attempt.examId).slice(0, 32);
  return {
    id,
    userId: uid,
    examIdKey,
    examTitle:
      attempt.examTitle.trim().slice(0, BLUEPRINT_LIMITS.examTitleMaxLength) || 'Bài thi HKICO',
    mode: attempt.mode,
    studentName:
      attempt.studentName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Thí sinh',
    studentSchool:
      attempt.studentSchool.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength) || 'Trường học',
    startedAt: attempt.startedAt.slice(0, 64),
    completedAt: attempt.completedAt.slice(0, 64),
    durationSeconds: Math.max(0, Math.min(86400, Math.round(attempt.durationSeconds))),
    timeLimitSeconds:
      attempt.timeLimitSeconds === null
        ? null
        : Math.max(0, Math.min(86400, Math.round(attempt.timeLimitSeconds))),
    timedOut: Boolean(attempt.timedOut),
    score: attempt.score,
    answers: attempt.answers.slice(0, BLUEPRINT_LIMITS.maxAnswersPerAttempt),
  };
}

export function buildFirestoreSessionFields(uid: string, session: ActiveExamSession) {
  return {
    userId: uid,
    examIdKey: String(session.examId).slice(0, 32),
    examTitle:
      session.examTitle.trim().slice(0, BLUEPRINT_LIMITS.examTitleMaxLength) || 'Bài thi HKICO',
    mode: session.mode,
    questionIds: session.questionIds.slice(0, BLUEPRINT_LIMITS.maxAnswersPerAttempt),
    currentIndex: Math.max(0, Math.min(29, Math.floor(session.currentIndex))),
    answers: session.answers,
    checkedInPractice: session.checkedInPractice,
    flaggedIds: session.flaggedIds.slice(0, BLUEPRINT_LIMITS.maxAnswersPerAttempt),
    startedAt: session.startedAt.slice(0, 64),
    remainingSeconds:
      session.remainingSeconds === null
        ? null
        : Math.max(0, Math.min(86400, Math.round(session.remainingSeconds))),
    totalLimitSeconds:
      session.totalLimitSeconds === null
        ? null
        : Math.max(0, Math.min(86400, Math.round(session.totalLimitSeconds))),
  };
}
