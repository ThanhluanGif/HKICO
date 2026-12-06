import {
  ActiveExamSession,
  AgeGroupId,
  CourseSubject,
  ExamAttempt,
  ReminderSettings,
  SUBJECT_ORDER,
  UserAccountDoc,
  UserRole,
} from '../types/exam';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'nluan5517@gmail.com';
export const SUPERADMIN_ACTOR_ID = 'SUPERADMIN';

export const GRADE_OPTIONS = [
  'Lớp 1',
  'Lớp 2',
  'Lớp 3',
  'Lớp 4',
  'Lớp 5',
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
] as const;

export const BLUEPRINT_LIMITS = {
  idPattern: /^[a-zA-Z0-9_-]+$/,
  idMaxLength: 128,
  studentCodePattern: /^[A-Z0-9][A-Z0-9_-]{2,31}$/,
  classCodePattern: /^[A-Z0-9_-]{3,32}$/,
  passwordMinLength: 6,
  passwordMaxLength: 64,
  emailMaxLength: 200,
  phoneMaxLength: 20,
  fullNameMaxLength: 120,
  classNameMaxLength: 120,
  teacherNameMaxLength: 120,
  scheduleMaxLength: 120,
  descriptionMaxLength: 300,
  schoolMaxLength: 160,
  gradeMaxLength: 40,
  targetAwardMaxLength: 120,
  notesMaxLength: 300,
  examTitleMaxLength: 160,
  maxAnswersPerAttempt: 30,
} as const;

export function normalizePhone(raw: string | null | undefined): string {
  return (raw ?? '')
    .trim()
    .replace(/[^\d+\s.-]/g, '')
    .replace(/\s+/g, ' ')
    .slice(0, BLUEPRINT_LIMITS.phoneMaxLength);
}

export function validatePhone(raw: string | null | undefined): {
  valid: boolean;
  phone: string;
  errorVi?: string;
} {
  const cleaned = normalizePhone(raw);
  if (!cleaned) {
    return { valid: true, phone: '' };
  }
  const digits = cleaned.replace(/\D/g, '');
  if (digits.length < 8 || digits.length > 15) {
    return {
      valid: false,
      phone: cleaned,
      errorVi: 'Số điện thoại liên hệ phải có từ 8 đến 15 chữ số (ví dụ: 0912345678).',
    };
  }
  return { valid: true, phone: cleaned };
}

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

export function accountCodeToAuthEmail(rawCode: string): string {
  const normalized = normalizeStudentCode(rawCode);
  return normalized ? `${normalized.toLowerCase()}@hkico.local` : '';
}

export function normalizeClassCode(raw: string | null | undefined): string {
  return (raw ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 32);
}

export function normalizeSubject(raw: unknown): CourseSubject {
  const val = String(raw ?? '').trim().toLowerCase();
  if (val === 'scratch' || val === 'python' || val === 'blockly') {
    return val;
  }
  return 'blockly';
}

export function getSubjectByGrade(grade: string): CourseSubject {
  const normalized = normalizeGrade(grade);
  const match = normalized.match(/\d+/);
  const num = match ? Number(match[0]) : 6;
  if (num >= 1 && num <= 4) return 'scratch';
  if (num >= 8 && num <= 12) return 'python';
  return 'blockly';
}

export function getAgeGroupByGrade(
  grade: string | number | null | undefined
): AgeGroupId {
  const normalized = normalizeGrade(grade);
  const match = normalized.match(/\d+/);
  const num = match ? Number(match[0]) : 6;
  if (num >= 1 && num <= 5) return 'elementary_1_5';
  if (num >= 10 && num <= 12) return 'high_10_12';
  return 'middle_6_9';
}

export function isSuperadminRole(role: UserRole | 'admin' | null | undefined): boolean {
  return role === 'superadmin' || role === 'admin';
}

export function isStaffRole(role: UserRole | 'admin' | null | undefined): boolean {
  return role === 'superadmin' || role === 'teacher' || role === 'admin';
}

export function isParentRole(role: UserRole | 'admin' | null | undefined): boolean {
  return role === 'parent';
}

/**
 * Resolves the exact list of HKICO courses a user is allowed to access.
 * - Superadmins can access all 3 courses (Scratch, Blockly, Python).
 * - Teachers can access the subjects granted by Superadmin (defaulting to all 3 if unspecified).
 * - Students are strictly locked to their assigned classroom's subject,
 *   or (if not yet placed in a class) their admin-assigned course / grade subject.
 */
export function getAllowedSubjectsForAccount(params: {
  role: UserRole | 'admin';
  teacherAllowedSubjects?: readonly CourseSubject[] | null;
  unlockedSubjects?: readonly CourseSubject[] | null;
  activePassSubjects?: readonly CourseSubject[] | null;
  classSubject?: CourseSubject | null;
  preferredSubject?: CourseSubject | null;
  grade?: string;
}): CourseSubject[] {
  if (isSuperadminRole(params.role)) {
    return [...SUBJECT_ORDER];
  }
  const unlocked = Array.isArray(params.unlockedSubjects)
    ? params.unlockedSubjects.map((s) => normalizeSubject(s))
    : [];
  const activePasses = Array.isArray(params.activePassSubjects)
    ? params.activePassSubjects.map((s) => normalizeSubject(s))
    : [];

  if (params.role === 'teacher') {
    const baseTeacher =
      params.teacherAllowedSubjects && params.teacherAllowedSubjects.length > 0
        ? params.teacherAllowedSubjects.map((s) => normalizeSubject(s))
        : [...SUBJECT_ORDER];
    return Array.from(new Set([...baseTeacher, ...unlocked, ...activePasses]));
  }

  const baseStudent: CourseSubject[] = params.classSubject
    ? [normalizeSubject(params.classSubject)]
    : params.preferredSubject
      ? [normalizeSubject(params.preferredSubject)]
      : [getSubjectByGrade(params.grade ?? 'Lớp 6')];

  return Array.from(new Set([...baseStudent, ...unlocked, ...activePasses]));
}

export function isSubjectAllowed(
  subject: CourseSubject,
  allowedSubjects: readonly CourseSubject[]
): boolean {
  return allowedSubjects.includes(subject);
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
  'student_boy_3d',
  'student_girl_3d',
  'student_cap_3d',
  'student_grad_3d',
  'teacher_mentor_3d',
  'teacher_tech_3d',
  'teacher_glasses_3d',
  'admin_director_3d',
  'admin_leader_3d',
  'admin_crown_3d',
  'mecha_fox_3d',
  'cyber_owl_3d',
  'astro_panda_3d',
  'quantum_bot_3d',
  'dragon_coder_3d',
  'holo_champion_3d',
  'kid_ninja_3d',
  'kid_dino_3d',
  'kid_unicorn_3d',
  'kid_shiba_3d',
  'kid_astronaut_3d',
  'kid_phoenix_3d',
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

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export async function computeEmailSha256Hex(rawEmail: string): Promise<string> {
  const email = normalizeEmail(rawEmail);
  const bytes = await sha256Bytes(email);
  return bytesToHex(bytes);
}

export async function computeStudentProofKey(
  rawStudentCode: string,
  rawPassword: string
): Promise<string> {
  const code = normalizeStudentCode(rawStudentCode);
  const password = rawPassword.trim();
  const bytes = await sha256Bytes(`HKICO_V1:${code}:${password}`);
  return bytesToHex(bytes);
}

export async function computeVerifierHashBase64(proofKeyHex: string): Promise<string> {
  const bytes = await sha256Bytes(proofKeyHex);
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  const stdBase64 =
    typeof btoa === 'function' ? btoa(binary) : Buffer.from(bytes).toString('base64');
  // Firestore Security Rules Bytes.toBase64() uses base64url ('-' and '_' instead of '+' and '/')
  return stdBase64.replace(/\+/g, '-').replace(/\//g, '_');
}

export function normalizeGrade(raw: string | number | null | undefined): string {
  const str = String(raw ?? '').trim();
  if (!str) return 'Lớp 6';
  // Match two-digit grades 10-12 before single-digit grades 1-9
  const twoDigit = str.match(/\b(10|11|12)\b/) || str.match(/(10|11|12)/);
  if (twoDigit) return `Lớp ${twoDigit[1]}`;
  const singleDigit = str.match(/\b([1-9])\b/) || str.match(/([1-9])/);
  if (singleDigit) return `Lớp ${singleDigit[1]}`;
  return str.slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
}

/**
 * Returns the Vietnamese academic-year start year (new school year begins August 1).
 * E.g. Nov 2026 -> 2026 (2026–2027); May 2027 -> 2026 (2026–2027); Aug 2027 -> 2027 (2027–2028).
 */
export function getSchoolYearStartYear(date: Date = new Date()): number {
  const year = date.getFullYear();
  const month = date.getMonth(); // 0 = Jan ... 7 = Aug
  return month >= 7 ? year : year - 1;
}

export function formatSchoolYearLabel(date: Date = new Date()): string {
  const startYear = getSchoolYearStartYear(date);
  return `${startYear}–${startYear + 1}`;
}

/**
 * Automatically advances a student's grade by +1 for each elapsed academic year
 * since the anchor school year (capped at Lớp 12). Admin labels remain unchanged.
 */
export function resolveCurrentGrade(
  baseGrade: string,
  gradeBaseYear?: number | null,
  fallbackCreatedAt?: string | null,
  now: Date = new Date()
): string {
  const trimmed = String(baseGrade ?? '').trim();
  if (!trimmed) return 'Lớp 6';
  if (trimmed === 'Quản trị viên') return 'Quản trị viên';

  const normalized = normalizeGrade(trimmed);
  const match = normalized.match(/\d+/);
  if (!match) return normalized;

  const baseNum = Number(match[0]);
  if (!Number.isFinite(baseNum) || baseNum < 1 || baseNum > 12) {
    return normalized;
  }

  let anchorYear: number;
  if (
    typeof gradeBaseYear === 'number' &&
    Number.isFinite(gradeBaseYear) &&
    gradeBaseYear >= 2000 &&
    gradeBaseYear <= 2100
  ) {
    anchorYear = Math.floor(gradeBaseYear);
  } else if (fallbackCreatedAt) {
    const parsed = new Date(fallbackCreatedAt);
    anchorYear = Number.isNaN(parsed.getTime())
      ? getSchoolYearStartYear(now)
      : getSchoolYearStartYear(parsed);
  } else {
    anchorYear = getSchoolYearStartYear(now);
  }

  const currentSchoolYear = getSchoolYearStartYear(now);
  const yearsElapsed = Math.max(0, currentSchoolYear - anchorYear);
  const effectiveNum = Math.min(12, baseNum + yearsElapsed);
  return `Lớp ${effectiveNum}`;
}

export interface ClassGroupDraftInput {
  classCode: string;
  className: string;
  subject: CourseSubject;
  teacherId?: string;
  teacherUid?: string;
  teacherName: string;
  teacherEmail?: string;
  schedule?: string;
  description?: string;
  chatEnabled?: boolean;
}

export interface ClassGroupValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: {
    classId: string;
    classCode: string;
    className: string;
    subject: CourseSubject;
    teacherId: string;
    teacherUid: string;
    teacherName: string;
    teacherEmail: string;
    schedule: string;
    description: string;
    chatEnabled: boolean;
  };
}

export function validateClassGroupInput(
  input: ClassGroupDraftInput
): ClassGroupValidationResult {
  const classCode = normalizeClassCode(input.classCode);
  const className = input.className.trim().slice(0, BLUEPRINT_LIMITS.classNameMaxLength);
  const subject = normalizeSubject(input.subject);
  const teacherId = (input.teacherId ?? '').trim().slice(0, BLUEPRINT_LIMITS.idMaxLength);
  const teacherUid = (input.teacherUid ?? '').trim().slice(0, BLUEPRINT_LIMITS.idMaxLength);
  const teacherName = input.teacherName.trim().slice(0, BLUEPRINT_LIMITS.teacherNameMaxLength);
  const teacherEmail = normalizeEmail(input.teacherEmail);
  const schedule = (input.schedule ?? '').trim().slice(0, BLUEPRINT_LIMITS.scheduleMaxLength);
  const description = (input.description ?? '').trim().slice(0, BLUEPRINT_LIMITS.descriptionMaxLength);

  if (!BLUEPRINT_LIMITS.classCodePattern.test(classCode)) {
    return {
      valid: false,
      errorVi:
        'Mã lớp phải dài 3–32 ký tự và chỉ gồm chữ in hoa, số, gạch ngang (-) hoặc gạch dưới (_).',
    };
  }
  if (!className) {
    return { valid: false, errorVi: 'Vui lòng nhập tên lớp học.' };
  }
  if (!teacherName) {
    return { valid: false, errorVi: 'Vui lòng nhập tên giáo viên phụ trách lớp.' };
  }
  if (teacherEmail && (!teacherEmail.includes('@') || !teacherEmail.includes('.'))) {
    return { valid: false, errorVi: 'Email giáo viên chưa đúng định dạng.' };
  }

  return {
    valid: true,
    sanitized: {
      classId: classCode,
      classCode,
      className,
      subject,
      teacherId,
      teacherUid,
      teacherName,
      teacherEmail,
      schedule,
      description,
      chatEnabled: input.chatEnabled ?? true,
    },
  };
}

export interface TeacherAccountDraftInput {
  teacherCode: string;
  email: string;
  fullName: string;
  phone?: string;
  school: string;
  allowedSubjects: CourseSubject[];
  canCreateClasses?: boolean;
  canAutoApproveClasses?: boolean;
  canManageStudents?: boolean;
  notes?: string;
  password?: string;
}

export interface TeacherAccountValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: {
    teacherCode: string;
    email: string;
    fullName: string;
    phone: string;
    school: string;
    allowedSubjects: CourseSubject[];
    canCreateClasses: boolean;
    canAutoApproveClasses: boolean;
    canManageStudents: boolean;
    notes: string;
    password?: string;
  };
}

export function normalizeTeacherCapabilities(input: {
  canCreateClasses?: boolean;
  canAutoApproveClasses?: boolean;
  canManageStudents?: boolean;
}): {
  canCreateClasses: boolean;
  canAutoApproveClasses: boolean;
  canManageStudents: boolean;
} {
  const canAutoApproveClasses = Boolean(input.canAutoApproveClasses);
  const canCreateClasses = canAutoApproveClasses
    ? true
    : (input.canCreateClasses ?? true);
  const canManageStudents = input.canManageStudents ?? true;
  return {
    canCreateClasses,
    canAutoApproveClasses,
    canManageStudents,
  };
}

export function matchTeacherByEmail<T extends { email: string }>(
  teachers: readonly T[],
  rawEmail: string | null | undefined
): T | null {
  const cleanEmail = normalizeEmail(rawEmail);
  if (!cleanEmail) return null;
  return teachers.find((t) => normalizeEmail(t.email) === cleanEmail) ?? null;
}

export function generateTeacherCode(sequenceHint?: number): string {
  if (typeof sequenceHint === 'number' && sequenceHint >= 1) {
    return `GV-${String(sequenceHint).padStart(4, '0')}`;
  }
  return `GV-${String(1000 + (randomSixDigits() % 9000))}`;
}

export function generateUniqueTeacherCode(
  usedCodes: Set<string>,
  startSequence = 1
): string {
  for (let i = startSequence; i < startSequence + 5000; i += 1) {
    const candidate = generateTeacherCode(i);
    if (!usedCodes.has(candidate)) {
      usedCodes.add(candidate);
      return candidate;
    }
  }
  const fallback = generateTeacherCode();
  usedCodes.add(fallback);
  return fallback;
}

export function validateTeacherAccountInput(
  input: TeacherAccountDraftInput
): TeacherAccountValidationResult {
  const teacherCode = normalizeStudentCode(input.teacherCode);
  const email = normalizeEmail(input.email);
  const phoneCheck = validatePhone(input.phone);
  const fullName = input.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  const school = input.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  const notes = (input.notes ?? '').trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  const allowedSubjects = Array.from(
    new Set((input.allowedSubjects ?? []).map((s) => normalizeSubject(s)))
  );
  const capabilities = normalizeTeacherCapabilities(input);

  if (!BLUEPRINT_LIMITS.studentCodePattern.test(teacherCode)) {
    return {
      valid: false,
      errorVi:
        'Mã giáo viên phải dài 4–32 ký tự (chữ in hoa, số, gạch ngang hoặc gạch dưới, ví dụ: GV-0001).',
    };
  }
  if (!email || !email.includes('@') || !email.includes('.')) {
    return {
      valid: false,
      errorVi: 'Vui lòng nhập email Google hợp lệ để giáo viên đăng nhập.',
    };
  }
  if (isBootstrappedAdminEmail(email)) {
    return {
      valid: false,
      errorVi: 'Email này đang là Superadmin duy nhất của hệ thống.',
    };
  }
  if (!fullName) {
    return { valid: false, errorVi: 'Vui lòng nhập họ và tên giáo viên.' };
  }
  if (!phoneCheck.valid) {
    return { valid: false, errorVi: phoneCheck.errorVi };
  }
  if (allowedSubjects.length === 0) {
    return {
      valid: false,
      errorVi: 'Vui lòng cấp ít nhất 1 môn học cho giáo viên.',
    };
  }

  let cleanPassword: string | undefined;
  if (input.password && input.password.trim().length > 0) {
    const pwRes = validateStudentPassword(input.password);
    if (!pwRes.valid) {
      return { valid: false, errorVi: pwRes.errorVi };
    }
    cleanPassword = pwRes.password;
  }

  return {
    valid: true,
    sanitized: {
      teacherCode,
      email,
      fullName,
      phone: phoneCheck.phone,
      school: school || 'Trung tâm HKICO Arena',
      allowedSubjects,
      canCreateClasses: capabilities.canCreateClasses,
      canAutoApproveClasses: capabilities.canAutoApproveClasses,
      canManageStudents: capabilities.canManageStudents,
      notes,
      ...(cleanPassword ? { password: cleanPassword } : {}),
    },
  };
}

export function validateChatMessageInput(
  rawText: string,
  options?: { hasAttachment?: boolean }
): {
  valid: boolean;
  text: string;
  errorVi?: string;
} {
  const cleaned = rawText.trim().slice(0, 2000);
  if (!cleaned && !options?.hasAttachment) {
    return { valid: false, text: '', errorVi: 'Vui lòng nhập nội dung tin nhắn.' };
  }
  return { valid: true, text: cleaned };
}

export interface StudentAccountDraftInput {
  studentCode: string;
  email: string;
  phone?: string;
  fullName: string;
  school: string;
  grade: string;
  targetAward: string;
  notes: string;
  classCode?: string;
  classId?: string;
  preferredSubject?: CourseSubject;
  password?: string;
}

export interface StudentAccountValidationResult {
  valid: boolean;
  errorVi?: string;
  sanitized?: {
    studentCode: string;
    email: string;
    phone: string;
    fullName: string;
    school: string;
    grade: string;
    targetAward: string;
    notes: string;
    classCode: string;
    classId: string;
    preferredSubject?: CourseSubject;
    password?: string;
  };
}

export function validateStudentAccountInput(
  input: StudentAccountDraftInput,
  options: { requirePassword?: boolean } = {}
): StudentAccountValidationResult {
  const studentCode = normalizeStudentCode(input.studentCode);
  const email = normalizeEmail(input.email);
  const phoneCheck = validatePhone(input.phone);
  const fullName = input.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  const school = input.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  const grade = input.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
  const targetAward = input.targetAward.trim().slice(0, BLUEPRINT_LIMITS.targetAwardMaxLength);
  const notes = input.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  const classCode = normalizeClassCode(input.classCode ?? input.classId ?? '');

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
  if (!phoneCheck.valid) {
    return { valid: false, errorVi: phoneCheck.errorVi };
  }
  if (classCode && !BLUEPRINT_LIMITS.classCodePattern.test(classCode)) {
    return {
      valid: false,
      errorVi:
        'Mã lớp phải dài 3–32 ký tự và chỉ gồm chữ in hoa, số, gạch ngang (-) hoặc gạch dưới (_).',
    };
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
      phone: phoneCheck.phone,
      fullName,
      school,
      grade,
      targetAward: targetAward || 'Huy chương Vàng HKICO',
      notes,
      classCode,
      classId: classCode,
      ...(input.preferredSubject
        ? { preferredSubject: normalizeSubject(input.preferredSubject) }
        : {}),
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

export function sanitizeNonEmptyId(raw: string | null | undefined): string {
  const trimmed = (raw ?? '').trim();
  if (!trimmed) return '';
  return trimmed.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, BLUEPRINT_LIMITS.idMaxLength);
}

/**
 * Merges a live `users/{uid}` snapshot onto the resolved in-memory account state
 * without letting empty `teacherId` or legacy UID-based `accountId` overwrite
 * authoritative teacher/superadmin identities resolved from `teacher_accounts`.
 */
export function mergeLiveUserProfile(
  prev: UserAccountDoc,
  latest: UserAccountDoc
): UserAccountDoc {
  const isStaff = isStaffRole(prev.role);
  const preservedRole: UserRole = isSuperadminRole(prev.role)
    ? 'superadmin'
    : prev.role === 'teacher'
    ? 'teacher'
    : latest.role;

  return {
    ...prev,
    email: isStaff ? prev.email || latest.email : latest.email || prev.email,
    displayName: latest.displayName,
    phone: latest.phone,
    school: latest.school,
    grade: latest.grade,
    ...(typeof latest.gradeBaseYear === 'number'
      ? { gradeBaseYear: latest.gradeBaseYear }
      : {}),
    studentCode: isStaff
      ? prev.studentCode || latest.studentCode
      : latest.studentCode || prev.studentCode,
    accountId: isStaff
      ? prev.accountId || latest.accountId
      : latest.accountId || prev.accountId,
    teacherId: isStaff
      ? prev.teacherId || latest.teacherId || ''
      : latest.teacherId || prev.teacherId || '',
    classId: latest.classId ?? '',
    classCode: latest.classCode ?? '',
    preferredSubject: latest.preferredSubject ?? prev.preferredSubject,
    targetAward: latest.targetAward,
    reminderSettings: latest.reminderSettings,
    role: preservedRole,
    status: latest.status,
    coinBalance: latest.coinBalance,
    unlockedSubjects: latest.unlockedSubjects,
    subjectPasses: latest.subjectPasses,
    docPasses: latest.docPasses ?? prev.docPasses,
    lastDailyCoinResetKey: latest.lastDailyCoinResetKey,
    lastWeeklyCoinResetKey: latest.lastWeeklyCoinResetKey,
    unlockedAvatars: latest.unlockedAvatars,
    aiProCredits: latest.aiProCredits,
    avatarId: latest.avatarId,
    ...(latest.linkedStudentAccountId || prev.linkedStudentAccountId
      ? {
          linkedStudentAccountId:
            latest.linkedStudentAccountId ?? prev.linkedStudentAccountId,
        }
      : {}),
    ...(latest.linkedStudentCode || prev.linkedStudentCode
      ? { linkedStudentCode: latest.linkedStudentCode ?? prev.linkedStudentCode }
      : {}),
    ...(latest.linkedStudentName || prev.linkedStudentName
      ? { linkedStudentName: latest.linkedStudentName ?? prev.linkedStudentName }
      : {}),
    ...(typeof latest.xp === 'number'
      ? { xp: latest.xp }
      : typeof prev.xp === 'number'
      ? { xp: prev.xp }
      : {}),
    ...(typeof latest.level === 'number'
      ? { level: latest.level }
      : typeof prev.level === 'number'
      ? { level: prev.level }
      : {}),
    ...(typeof latest.streakDays === 'number'
      ? { streakDays: latest.streakDays }
      : typeof prev.streakDays === 'number'
      ? { streakDays: prev.streakDays }
      : {}),
    ...(typeof latest.longestStreak === 'number'
      ? { longestStreak: latest.longestStreak }
      : typeof prev.longestStreak === 'number'
      ? { longestStreak: prev.longestStreak }
      : {}),
    ...(latest.lastStudyDateKey || prev.lastStudyDateKey
      ? { lastStudyDateKey: latest.lastStudyDateKey ?? prev.lastStudyDateKey }
      : {}),
    ...(latest.badgeIds || prev.badgeIds
      ? { badgeIds: latest.badgeIds ?? prev.badgeIds }
      : {}),
    ...(typeof latest.weeklyXp === 'number'
      ? { weeklyXp: latest.weeklyXp }
      : typeof prev.weeklyXp === 'number'
      ? { weeklyXp: prev.weeklyXp }
      : {}),
    ...(latest.weeklyXpWeekKey || prev.weeklyXpWeekKey
      ? { weeklyXpWeekKey: latest.weeklyXpWeekKey ?? prev.weeklyXpWeekKey }
      : {}),
    ...(prev.role === 'teacher'
      ? prev.allowedSubjects
        ? { allowedSubjects: prev.allowedSubjects }
        : {}
      : latest.allowedSubjects
      ? { allowedSubjects: latest.allowedSubjects }
      : {}),
  };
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

export type TeacherAuthLookupErrorKind = 'quota' | 'network' | 'permission' | 'unknown';

export function classifyTeacherAuthLookupError(
  error: unknown,
  email: string
): { kind: TeacherAuthLookupErrorKind; code: string; reasonVi: string } {
  const code = String((error as { code?: unknown })?.code ?? '').trim().toLowerCase();
  const rawMsg = error instanceof Error ? error.message : String(error ?? '');
  const combined = `${code} ${rawMsg}`.toLowerCase();

  if (
    code === 'resource-exhausted' ||
    combined.includes('resource-exhausted') ||
    combined.includes('quota exceeded')
  ) {
    return {
      kind: 'quota',
      code: code || 'resource-exhausted',
      reasonVi:
        'Hệ thống dữ liệu Firestore vừa chạm hạn mức đọc/ghi miễn phí trong ngày (Quota exceeded), nên tạm thời chưa thể kiểm tra hồ sơ Giáo viên. Vui lòng thử lại khi hạn mức được mở lại hoặc nâng cấp gói Firebase.',
    };
  }

  if (
    code === 'unavailable' ||
    code === 'network-request-failed' ||
    code === 'deadline-exceeded' ||
    combined.includes('offline') ||
    combined.includes('unavailable')
  ) {
    return {
      kind: 'network',
      code: code || 'unavailable',
      reasonVi:
        'Không thể kết nối máy chủ xác thực quyền Giáo viên. Vui lòng kiểm tra kết nối mạng và thử lại.',
    };
  }

  if (
    code === 'permission-denied' ||
    code === 'unauthenticated' ||
    combined.includes('permission-denied') ||
    combined.includes('insufficient permissions')
  ) {
    return {
      kind: 'permission',
      code: code || 'permission-denied',
      reasonVi: `Phiên Google "${email}" chưa đọc được hồ sơ Giáo viên trên Firestore (${code || 'permission-denied'}). Vui lòng tải lại trang (F5) và đăng nhập lại; nếu vẫn lặp lại, nhờ Superadmin bấm "Cập nhật" lại hồ sơ giáo viên để đồng bộ.`,
    };
  }

  return {
    kind: 'unknown',
    code: code || 'unknown',
    reasonVi: `Chưa thể xác thực quyền Giáo viên cho "${email}" (${code || 'lỗi kết nối'}). Vui lòng tải lại trang và thử lại.`,
  };
}

export interface InitialStudentProfileInput {
  profileId: string;
  accountId: string;
  studentCode: string;
  sessionStudentCode?: string;
  email?: string;
  emailFallback?: string;
  phone?: string;
  fullName: string;
  school: string;
  grade: string;
  gradeBaseYear?: number;
  targetAward?: string;
  teacherId?: string;
  classId?: string;
  classCode?: string;
  preferredSubject?: CourseSubject;
  avatarId?: string;
  reminderSettings: ReminderSettings;
  dailyCoinResetKey: string;
  weeklyCoinResetKey: string;
  welcomeCoins: number;
  welcomeAiCredits: number;
}

/**
 * Builds both the full Firestore create payload and a strictly minimal fallback payload
 * guaranteed to satisfy `isValidUserProfile` and `canStudentCreateProfile` in firestore.rules.
 */
export function buildInitialStudentUserProfilePayloads(input: InitialStudentProfileInput): {
  userDoc: UserAccountDoc;
  fullCreateData: Record<string, unknown>;
  minimalCreateData: Record<string, unknown>;
} {
  const safeStudentCode = (
    input.sessionStudentCode?.trim() ||
    input.studentCode.trim()
  )
    .toUpperCase()
    .slice(0, 32);
  const safeClassId =
    input.classId && BLUEPRINT_LIMITS.classCodePattern.test(input.classId.trim().toUpperCase())
      ? input.classId.trim().toUpperCase()
      : '';
  const safeClassCode =
    input.classCode && BLUEPRINT_LIMITS.classCodePattern.test(input.classCode.trim().toUpperCase())
      ? input.classCode.trim().toUpperCase()
      : safeClassId;
  const safeGrade =
    input.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength) || 'Lớp 6';
  const safeDisplayName =
    input.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
    'Thí sinh HKICO';
  const safeSchool =
    input.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength) || 'Trường học';
  const safeTargetAward = (input.targetAward || 'Huy chương Vàng HKICO')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.targetAwardMaxLength);
  const safeEmail = normalizeEmail(input.emailFallback || input.email);
  const safePhone = normalizePhone(input.phone);
  const safeTeacherId = (input.teacherId ?? '').trim().slice(0, 128);
  const safePreferredSubject = input.preferredSubject
    ? normalizeSubject(input.preferredSubject)
    : getSubjectByGrade(safeGrade);
  const safeAvatarId = normalizeAvatarId(
    input.avatarId ?? pickDefaultAvatarId(safeStudentCode || input.profileId)
  );
  const safeReminderSettings = sanitizeReminderSettings(input.reminderSettings);
  const hasValidGradeBaseYear =
    typeof input.gradeBaseYear === 'number' &&
    Number.isFinite(input.gradeBaseYear) &&
    input.gradeBaseYear >= 2000 &&
    input.gradeBaseYear <= 2100;
  const safeCoins = Math.max(0, Math.min(120, Math.round(input.welcomeCoins)));
  const safeAiCredits = Math.max(0, Math.min(5, Math.round(input.welcomeAiCredits)));
  const safeDailyKey = input.dailyCoinResetKey.trim().slice(0, 16);
  const safeWeeklyKey = input.weeklyCoinResetKey.trim().slice(0, 16);

  const userDoc: UserAccountDoc = {
    uid: input.profileId,
    email: safeEmail,
    phone: safePhone,
    displayName: safeDisplayName,
    school: safeSchool,
    grade: safeGrade,
    ...(hasValidGradeBaseYear ? { gradeBaseYear: Math.floor(input.gradeBaseYear!) } : {}),
    targetAward: safeTargetAward,
    studentCode: safeStudentCode,
    accountId: input.accountId,
    teacherId: safeTeacherId,
    classId: safeClassId,
    classCode: safeClassCode,
    preferredSubject: safePreferredSubject,
    unlockedSubjects: [],
    subjectPasses: {},
    lastDailyCoinResetKey: safeDailyKey,
    lastWeeklyCoinResetKey: safeWeeklyKey,
    unlockedAvatars: [],
    coinBalance: safeCoins,
    aiProCredits: safeAiCredits,
    avatarId: safeAvatarId,
    role: 'student',
    status: 'active',
    reminderSettings: safeReminderSettings,
  };

  // Omit empty `subjectPasses` map on create; mapUserProfile defaults missing subjectPasses to {}
  const { subjectPasses: _omitEmptyPasses, ...fullCreateData } = userDoc;

  // Minimal required-only payload satisfying every invariant in isValidUserProfile & canStudentCreateProfile
  const minimalCreateData: Record<string, unknown> = {
    uid: input.profileId,
    email: safeEmail,
    displayName: safeDisplayName,
    school: safeSchool,
    grade: safeGrade,
    targetAward: safeTargetAward,
    studentCode: safeStudentCode,
    accountId: input.accountId,
    role: 'student',
    status: 'active',
    reminderSettings: safeReminderSettings,
  };

  return {
    userDoc,
    fullCreateData,
    minimalCreateData,
  };
}

export interface UserPreferencesPatchInput {
  displayName: string;
  phone?: string;
  school: string;
  grade?: string;
  targetAward: string;
  avatarId?: string;
  preferredSubject?: CourseSubject;
  reminderSettings: ReminderSettings;
}

/**
 * Builds a Firestore-safe `users/{profileId}` preferences update payload that respects
 * student immutability constraints (never mutating `grade` for students).
 */
export function buildUserPreferencesUpdatePayload(
  patch: UserPreferencesPatchInput,
  options?: { allowGradeEdit?: boolean; allowPreferredSubjectEdit?: boolean }
): Record<string, unknown> {
  const allowGradeEdit = options?.allowGradeEdit ?? patch.grade !== undefined;
  const allowPreferredSubjectEdit =
    options?.allowPreferredSubjectEdit ?? patch.preferredSubject !== undefined;
  return {
    displayName:
      patch.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
      'Thí sinh HKICO',
    ...(patch.phone !== undefined ? { phone: normalizePhone(patch.phone) } : {}),
    school:
      patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength) ||
      'Trường học',
    ...(allowGradeEdit && patch.grade !== undefined
      ? {
          grade:
            patch.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength) || 'Lớp 6',
        }
      : {}),
    targetAward:
      patch.targetAward.trim().slice(0, BLUEPRINT_LIMITS.targetAwardMaxLength) ||
      'Huy chương Vàng HKICO',
    ...(patch.avatarId !== undefined
      ? { avatarId: normalizeAvatarId(patch.avatarId) }
      : {}),
    ...(allowPreferredSubjectEdit && patch.preferredSubject !== undefined
      ? { preferredSubject: normalizeSubject(patch.preferredSubject) }
      : {}),
    reminderSettings: sanitizeReminderSettings(patch.reminderSettings),
  };
}


