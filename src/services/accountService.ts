import {
  EmailAuthProvider,
  reauthenticateWithCredential,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  type User as FirebaseAuthUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  type DocumentData,
  type DocumentReference,
  getDoc,
  getDocFromServer,
  getDocs,
  increment,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatFriendlyFirestoreError,
  OperationType,
  reportSoftFirestoreReadError,
} from '../firebase';
import {
  ActiveExamSession,
  AppDailyVisitStats,
  AvatarId,
  ClassGroup,
  ClassMember,
  ContestSubmissionEntry,
  CourseSubject,
  ExamAttempt,
  ParentReminderPref,
  ProvisionedStudentAccount,
  ReminderSettings,
  StudentVirtualWalletState,
  SUBJECT_ORDER,
  TeacherAccount,
  UserAccountDoc,
  UserRole,
} from '../types/exam';
import {
  accountCodeToAuthEmail,
  BLUEPRINT_LIMITS,
  getSchoolYearStartYear,
  getSubjectByGrade,
  normalizeAvatarId,
  normalizeClassCode,
  normalizeEmail,
  normalizePhone,
  normalizeStudentCode,
  pickDefaultAvatarId,
  validateStudentPassword,
} from '../utils/accountValidation';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';
import {
  sanitizeParentReminderPref,
  sanitizeVirtualWallet,
  saveStudentRewardWallet,
} from '../utils/roleHubLogic';
import {
  loadPendingSubmissions,
  removePendingSubmission,
} from '../utils/examSubmissionQueue';

export const DEFAULT_REMINDER_SETTINGS: ReminderSettings = {
  enabled: false,
  timeOfDay: '19:30',
  daysOfWeek: [1, 3, 5],
  dailyQuestionGoal: 10,
  soundAlert: false,
  browserNotifications: false,
  focusWeakTopicReminder: false,
  lastDismissedDate: null,
};

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

function optionalTsToIso(val: unknown): string | undefined {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  if (val && typeof val === 'object' && 'seconds' in val && typeof (val as { seconds: unknown }).seconds === 'number') {
    return new Date((val as { seconds: number }).seconds * 1000).toISOString();
  }
  return undefined;
}

function normalizeSubjectsList(raw: unknown, fallbackGrade?: string): CourseSubject[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter(
      (s): s is CourseSubject =>
        typeof s === 'string' && (SUBJECT_ORDER as readonly string[]).includes(s)
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  if (fallbackGrade) return [getSubjectByGrade(fallbackGrade)];
  return [...SUBJECT_ORDER];
}

export function mapUserDoc(uid: string, data: Record<string, unknown>): UserAccountDoc {
  const role = (
    data.role === 'superadmin' ||
    data.role === 'teacher' ||
    data.role === 'parent' ||
    data.role === 'student'
      ? data.role
      : 'student'
  ) as UserRole;
  const accountCode = normalizeStudentCode(
    String(data.accountCode ?? data.teacherCode ?? data.studentCode ?? '')
  );
  const grade = String(data.grade ?? (role === 'student' ? 'Lớp 5' : ''));
  const allowedSubjects =
    role === 'superadmin'
      ? [...SUBJECT_ORDER]
      : normalizeSubjectsList(data.allowedSubjects, grade);
  const preferredSubject: CourseSubject =
    typeof data.preferredSubject === 'string' &&
    allowedSubjects.includes(data.preferredSubject as CourseSubject)
      ? (data.preferredSubject as CourseSubject)
      : allowedSubjects[0] ?? 'blockly';

  const avatarId = data.avatarId
    ? normalizeAvatarId(String(data.avatarId))
    : pickDefaultAvatarId(accountCode || uid);

  return {
    uid,
    email: String(data.authEmail ?? data.email ?? accountCodeToAuthEmail(accountCode)),
    contactEmail: String(data.contactEmail ?? ''),
    phone: String(data.phone ?? ''),
    displayName: String(data.fullName ?? data.displayName ?? accountCode) || 'Người dùng HKICO',
    school: String(data.school ?? ''),
    grade,
    gradeBaseYear:
      typeof data.gradeBaseYear === 'number' ? data.gradeBaseYear : getSchoolYearStartYear(),
    targetAward: String(data.targetAward ?? ''),
    accountCode,
    studentCode: accountCode,
    accountId: uid,
    teacherId: String(data.teacherUid ?? data.teacherId ?? ''),
    teacherUid: String(data.teacherUid ?? data.teacherId ?? ''),
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    preferredSubject,
    allowedSubjects,
    avatarId,
    role,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    linkedStudentUid: String(data.linkedStudentUid ?? data.linkedStudentAccountId ?? ''),
    linkedStudentUids: Array.isArray(data.linkedStudentUids)
      ? data.linkedStudentUids
          .map((item) => String(item ?? '').trim())
          .filter(Boolean)
      : undefined,
    linkedStudentAccountId: String(data.linkedStudentUid ?? data.linkedStudentAccountId ?? ''),
    linkedStudentCode: String(data.linkedStudentCode ?? ''),
    linkedStudentName: String(data.linkedStudentName ?? ''),
    createdByUid: String(data.createdByUid ?? ''),
    notes: String(data.notes ?? ''),
    lastActiveAt: optionalTsToIso(data.lastActiveAt),
    loginCount:
      typeof data.loginCount === 'number' && Number.isFinite(data.loginCount)
        ? data.loginCount
        : 0,
    canCreateClasses: role === 'superadmin' || role === 'teacher',
    canAutoApproveClasses: role === 'superadmin' || role === 'teacher',
    canManageStudents: role === 'superadmin' || role === 'teacher',
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    virtualWallet: data.virtualWallet ? sanitizeVirtualWallet(data.virtualWallet) : undefined,
    parentReminderPref: data.parentReminderPref
      ? sanitizeParentReminderPref(data.parentReminderPref)
      : undefined,
  };
}

export function userDocToProvisionedStudent(u: UserAccountDoc): ProvisionedStudentAccount {
  return {
    id: u.uid,
    studentCode: u.accountCode || u.studentCode,
    email: u.contactEmail || u.email,
    contactEmail: u.contactEmail || '',
    phone: u.phone || '',
    fullName: u.displayName,
    school: u.school,
    grade: u.grade,
    gradeBaseYear: u.gradeBaseYear,
    targetAward: u.targetAward,
    notes: u.notes || '',
    classId: u.classId || '',
    classCode: u.classCode || '',
    teacherId: u.teacherUid || u.teacherId || '',
    teacherUid: u.teacherUid || u.teacherId || '',
    preferredSubject: u.preferredSubject,
    allowedSubjects: u.allowedSubjects,
    avatarId: u.avatarId,
    status: u.status,
    credentialVersion: 1,
    hasPassword: true,
    claimedUid: u.uid,
    createdByUid: u.teacherUid || '',
    createdAt: '',
    updatedAt: '',
  };
}

export function userDocToTeacherAccount(u: UserAccountDoc): TeacherAccount {
  return {
    id: u.uid,
    teacherCode: u.accountCode || u.studentCode,
    email: u.contactEmail || u.email,
    emailHash: '',
    fullName: u.displayName,
    phone: u.phone || '',
    school: u.school,
    allowedSubjects: u.allowedSubjects ?? [...SUBJECT_ORDER],
    canCreateClasses: true,
    canAutoApproveClasses: true,
    canManageStudents: true,
    status: u.status,
    credentialVersion: 1,
    hasPassword: true,
    notes: u.notes || '',
    claimedUid: u.uid,
    createdByUid: '',
    createdAt: '',
    updatedAt: '',
  };
}

function mapClassGroupDoc(id: string, data: Record<string, unknown>): ClassGroup {
  const subject: CourseSubject =
    data.subject === 'scratch' || data.subject === 'python' || data.subject === 'blockly'
      ? data.subject
      : 'blockly';
  return {
    id,
    classCode: String(data.classCode ?? id),
    className: String(data.className ?? id),
    subject,
    teacherId: String(data.teacherUid ?? data.teacherId ?? ''),
    teacherUid: String(data.teacherUid ?? data.teacherId ?? ''),
    teacherName: String(data.teacherName ?? 'Giáo viên'),
    teacherEmail: String(data.teacherEmail ?? ''),
    schedule: String(data.schedule ?? ''),
    description: String(data.description ?? ''),
    status:
      data.status === 'rejected'
        ? 'rejected'
        : data.status === 'pending_approval'
        ? 'pending_approval'
        : data.status === 'archived'
        ? 'archived'
        : 'active',
    chatEnabled: false,
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: tsToIso(data.createdAt),
    updatedAt: tsToIso(data.updatedAt),
  };
}

// --- 1. Authentication (Unified Account Code + Password) ---

export type LoadAccountResult =
  | { status: 'ok'; userDoc: UserAccountDoc }
  | { status: 'rejected'; reason: 'missing' | 'suspended'; errorVi: string }
  | { status: 'error'; error: unknown };

async function getDocPreferServerWithFallback(
  ref: DocumentReference<DocumentData>
) {
  try {
    return await getDocFromServer(ref);
  } catch {
    return await getDoc(ref);
  }
}

async function resolveCanonicalProfileUid(
  authUid: string
): Promise<{ ok: true; profileUid: string } | { ok: false; error: unknown }> {
  try {
    const linkSnap = await getDocPreferServerWithFallback(
      doc(db, 'auth_links', authUid)
    );
    if (linkSnap.exists()) {
      const profileUid = String(linkSnap.data()?.profileUid ?? '').trim();
      if (profileUid) return { ok: true, profileUid };
    }
    return { ok: true, profileUid: authUid };
  } catch (error) {
    return { ok: false, error };
  }
}

async function fetchOwnProfileFromBackend(
  fbUser: FirebaseAuthUser | null | undefined
): Promise<
  | { status: 'ok'; userDoc: UserAccountDoc }
  | { status: 'rejected'; reason: 'missing' | 'suspended'; errorVi: string }
  | { status: 'unavailable' }
> {
  if (!fbUser) return { status: 'unavailable' };
  try {
    const token = await fbUser.getIdToken();
    if (!token) return { status: 'unavailable' };
    const resp = await fetch('/api/auth/me', {
      method: 'GET',
      headers: { Authorization: `Bearer ${token}` },
    });
    const contentType = resp.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return { status: 'unavailable' };
    }
    const data = (await resp.json()) as {
      ok?: boolean;
      uid?: string;
      profile?: Record<string, unknown>;
      reason?: string;
      errorVi?: string;
    };
    if (resp.ok && data.ok && data.profile) {
      return {
        status: 'ok',
        userDoc: mapUserDoc(data.uid || fbUser.uid, data.profile),
      };
    }
    if (resp.status === 403 && data.reason === 'suspended') {
      return {
        status: 'rejected',
        reason: 'suspended',
        errorVi: data.errorVi || 'Tài khoản này đang bị tạm khóa.',
      };
    }
    if (resp.status === 403 && data.reason === 'missing') {
      return {
        status: 'rejected',
        reason: 'missing',
        errorVi:
          data.errorVi ||
          'Tài khoản chưa có hồ sơ người dùng. Vui lòng liên hệ Admin tạo lại.',
      };
    }
    return { status: 'unavailable' };
  } catch {
    return { status: 'unavailable' };
  }
}

async function readUserDocFromFirestoreSdk(
  authUid: string
): Promise<LoadAccountResult> {
  try {
    const resolved = await resolveCanonicalProfileUid(authUid);
    if (!resolved.ok) {
      return { status: 'error', error: resolved.error };
    }
    const snap = await getDocPreferServerWithFallback(
      doc(db, 'users', resolved.profileUid)
    );
    if (!snap.exists()) {
      return {
        status: 'rejected',
        reason: 'missing',
        errorVi:
          'Tài khoản chưa có hồ sơ người dùng. Vui lòng liên hệ Admin tạo lại.',
      };
    }
    const mapped = mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
    if (mapped.status === 'suspended') {
      return {
        status: 'rejected',
        reason: 'suspended',
        errorVi: 'Tài khoản này đang bị tạm khóa.',
      };
    }
    return { status: 'ok', userDoc: mapped };
  } catch (error) {
    return { status: 'error', error };
  }
}

export async function loadCurrentUserAccountResult(
  authUid: string,
  fbUser?: FirebaseAuthUser | null
): Promise<LoadAccountResult> {
  const targetUser =
    fbUser ?? (auth.currentUser?.uid === authUid ? auth.currentUser : null);
  const backendRes = await fetchOwnProfileFromBackend(targetUser);
  if (backendRes.status === 'ok' || backendRes.status === 'rejected') {
    return backendRes;
  }
  const sdkRes = await readUserDocFromFirestoreSdk(authUid);
  if (sdkRes.status === 'error') {
    reportSoftFirestoreReadError(sdkRes.error, `users/${authUid}`);
  }
  return sdkRes;
}

export async function signInWithAccountCodeAndPassword(
  rawCode: string,
  rawPassword: string
): Promise<{ ok: true; userDoc: UserAccountDoc } | { ok: false; errorVi: string }> {
  const accountCode = normalizeStudentCode(rawCode);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(accountCode)) {
    return {
      ok: false,
      errorVi: 'Mã tài khoản không hợp lệ (ví dụ: HS-001, GV-001, PH-001, ADMIN).',
    };
  }
  const password = rawPassword.trim();
  if (password.length < 4) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu.' };
  }

  let authEmail = accountCodeToAuthEmail(accountCode);
  try {
    const resp = await fetch('/api/auth/resolve-code', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: accountCode }),
    });
    if (resp.ok) {
      const data = (await resp.json()) as {
        ok?: boolean;
        authEmail?: string;
        exists?: boolean;
        suspended?: boolean;
        errorVi?: string;
      };
      if (data.suspended) {
        return { ok: false, errorVi: 'Tài khoản này hiện đang bị tạm khóa.' };
      }
      if (data.exists === false) {
        return {
          ok: false,
          errorVi: `Không tìm thấy tài khoản "${accountCode}". Vui lòng kiểm tra lại với Giáo viên hoặc Admin.`,
        };
      }
      if (data.authEmail) authEmail = data.authEmail;
    }
  } catch {
    // Offline/dev fallback uses deterministic authEmail
  }

  try {
    const cred = await signInWithEmailAndPassword(auth, authEmail, password);
    const result = await loadCurrentUserAccountResult(cred.user.uid, cred.user);
    if (result.status === 'ok') {
      return { ok: true, userDoc: result.userDoc };
    }
    await signOut(auth).catch(() => {});
    if (result.status === 'rejected') {
      return { ok: false, errorVi: result.errorVi };
    }
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(result.error, 'tải hồ sơ tài khoản'),
    };
  } catch (error) {
    const code = String((error as { code?: string })?.code ?? '');
    if (
      code === 'auth/wrong-password' ||
      code === 'auth/invalid-credential' ||
      code === 'auth/user-not-found'
    ) {
      return {
        ok: false,
        errorVi: 'Mã tài khoản hoặc mật khẩu chưa chính xác.',
      };
    }
    if (code === 'auth/user-disabled') {
      return { ok: false, errorVi: 'Tài khoản này hiện đang bị tạm khóa.' };
    }
    if (code === 'auth/too-many-requests') {
      return {
        ok: false,
        errorVi: 'Bạn đã thử sai quá nhiều lần. Vui lòng đợi ít phút rồi thử lại.',
      };
    }
    return {
      ok: false,
      errorVi:
        error instanceof Error
          ? `Không thể đăng nhập: ${error.message}`
          : 'Không thể đăng nhập lúc này.',
    };
  }
}

export async function signOutCurrentUser(): Promise<void> {
  await signOut(auth);
}

export async function loadCurrentUserAccountDoc(
  authUid: string
): Promise<UserAccountDoc | null> {
  const result = await loadCurrentUserAccountResult(authUid);
  return result.status === 'ok' ? result.userDoc : null;
}

export async function updateOwnUserProfile(
  uid: string,
  patch: {
    displayName?: string;
    phone?: string;
    school?: string;
    contactEmail?: string;
    avatarId?: AvatarId;
    preferredSubject?: CourseSubject;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (typeof patch.displayName === 'string' && patch.displayName.trim().length >= 2) {
      payload.fullName = patch.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
    }
    if (typeof patch.phone === 'string') {
      payload.phone = normalizePhone(patch.phone);
    }
    if (typeof patch.school === 'string') {
      payload.school = patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
    }
    if (typeof patch.contactEmail === 'string') {
      payload.contactEmail = normalizeEmail(patch.contactEmail);
    }
    if (patch.avatarId) {
      payload.avatarId = normalizeAvatarId(patch.avatarId);
    }
    if (patch.preferredSubject) {
      payload.preferredSubject = patch.preferredSubject;
    }
    await updateDoc(doc(db, 'users', uid), payload);
    invalidateFirestoreCachePrefix('users:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'cập nhật hồ sơ cá nhân'),
    };
  }
}

export async function saveOwnVirtualWallet(
  uid: string,
  wallet: StudentVirtualWalletState
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const clean = sanitizeVirtualWallet(wallet);
  saveStudentRewardWallet(uid, clean);
  if (!uid) return { ok: true };
  try {
    await updateDoc(doc(db, 'users', uid), {
      virtualWallet: clean,
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu ví Xu & vật phẩm ảo'),
    };
  }
}

export async function saveOwnParentReminderPref(
  uid: string,
  pref: ParentReminderPref
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const clean = sanitizeParentReminderPref(pref);
  if (!uid) return { ok: true };
  try {
    await updateDoc(doc(db, 'users', uid), {
      parentReminderPref: clean,
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu cài đặt nhắc học'),
    };
  }
}

export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const user = auth.currentUser;
  if (!user || !user.email) {
    return { ok: false, errorVi: 'Phiên đăng nhập chưa hợp lệ.' };
  }
  const pwCheck = validateStudentPassword(newPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: pwCheck.errorVi || 'Mật khẩu mới tối thiểu 6 ký tự.' };
  }

  try {
    const credential = EmailAuthProvider.credential(user.email, currentPassword.trim());
    await reauthenticateWithCredential(user, credential);
    await updatePassword(user, pwCheck.password);
    return { ok: true };
  } catch (error) {
    const code = String((error as { code?: string })?.code ?? '');
    if (code === 'auth/wrong-password' || code === 'auth/invalid-credential') {
      return { ok: false, errorVi: 'Mật khẩu hiện tại chưa chính xác.' };
    }
    return {
      ok: false,
      errorVi:
        error instanceof Error
          ? `Không thể đổi mật khẩu: ${error.message}`
          : 'Không thể đổi mật khẩu.',
    };
  }
}

// --- 2. Backend Admin SDK Account Management ---

async function getBearerAuthHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = await auth.currentUser?.getIdToken().catch(() => null);
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  return headers;
}

export interface BackendAccountStatus {
  adminSdkReady: boolean;
  errorVi: string | null;
  projectId: string;
  databaseId: string;
  hasSuperadmin: boolean;
}

export async function fetchAccountBackendStatus(): Promise<BackendAccountStatus> {
  try {
    const resp = await fetch('/api/accounts/status');
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
    return (await resp.json()) as BackendAccountStatus;
  } catch {
    return {
      adminSdkReady: false,
      errorVi: 'Không thể kết nối tới máy chủ quản lý tài khoản.',
      projectId: '',
      databaseId: '',
      hasSuperadmin: true,
    };
  }
}

export async function bootstrapDefaultAdmin(): Promise<{
  ok: boolean;
  created?: boolean;
  accountCode?: string;
  defaultPassword?: string;
  errorVi?: string;
}> {
  try {
    const resp = await fetch('/api/auth/bootstrap-admin', { method: 'POST' });
    return (await resp.json()) as {
      ok: boolean;
      created?: boolean;
      accountCode?: string;
      defaultPassword?: string;
      errorVi?: string;
    };
  } catch {
    return { ok: false, errorVi: 'Không thể kết nối tới máy chủ.' };
  }
}

export interface SelfRegisterClientInput {
  role: 'student' | 'parent';
  fullName: string;
  password: string;
  grade?: string;
  school?: string;
  phone?: string;
  linkedStudentCode?: string;
  acceptedTerms?: boolean;
}

export interface SelfRegisterClientResult {
  ok: boolean;
  uid?: string;
  accountCode?: string;
  role?: 'student' | 'parent';
  hkicoGroup?: 'A' | 'B' | 'C' | null;
  preferredSubject?: CourseSubject;
  linkedStudentCode?: string;
  errorVi?: string;
}

export async function registerSelfAccountClient(
  payload: SelfRegisterClientInput
): Promise<SelfRegisterClientResult> {
  try {
    const resp = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return (await resp.json()) as SelfRegisterClientResult;
  } catch {
    return { ok: false, errorVi: 'Không thể kết nối máy chủ đăng ký. Vui lòng thử lại.' };
  }
}

export interface CreateAccountInput {
  role: UserRole;
  accountCode: string;
  password?: string;
  fullName: string;
  contactEmail?: string;
  phone?: string;
  school?: string;
  grade?: string;
  classId?: string;
  allowedSubjects?: CourseSubject[];
  preferredSubject?: CourseSubject;
  linkedStudentUid?: string;
  linkedStudentUids?: string[];
  linkedStudentCode?: string;
  notes?: string;
}

export async function createUnifiedAccountClient(
  payload: CreateAccountInput
): Promise<
  | { ok: true; uid: string; accountCode: string; password: string; role: UserRole }
  | { ok: false; errorVi: string }
> {
  try {
    const headers = await getBearerAuthHeaders();
    const resp = await fetch('/api/accounts/create', {
      method: 'POST',
      headers,
      body: JSON.stringify(payload),
    });
    const data = (await resp.json()) as {
      ok?: boolean;
      uid?: string;
      accountCode?: string;
      password?: string;
      role?: UserRole;
      errorVi?: string;
    };
    if (!resp.ok || !data.ok || !data.uid) {
      return { ok: false, errorVi: data.errorVi || 'Không thể tạo tài khoản.' };
    }
    invalidateFirestoreCachePrefix('users:');
    invalidateFirestoreCachePrefix('classes:');
    return {
      ok: true,
      uid: data.uid,
      accountCode: data.accountCode || payload.accountCode,
      password: data.password || payload.password || '',
      role: data.role || payload.role,
    };
  } catch {
    return { ok: false, errorVi: 'Lỗi kết nối máy chủ khi tạo tài khoản.' };
  }
}

export async function batchCreateStudentsClient(
  rows: CreateAccountInput[],
  defaultClassId?: string
): Promise<{
  ok: boolean;
  successCount: number;
  failedCount: number;
  results: Array<{
    accountCode: string;
    fullName: string;
    password?: string;
    uid?: string;
    ok: boolean;
    errorVi?: string;
  }>;
  errorVi?: string;
}> {
  try {
    const headers = await getBearerAuthHeaders();
    const resp = await fetch('/api/accounts/batch-students', {
      method: 'POST',
      headers,
      body: JSON.stringify({ rows, defaultClassId }),
    });
    const data = (await resp.json()) as {
      ok: boolean;
      successCount: number;
      failedCount: number;
      results: Array<{
        accountCode: string;
        fullName: string;
        password?: string;
        uid?: string;
        ok: boolean;
        errorVi?: string;
      }>;
      errorVi?: string;
    };
    invalidateFirestoreCachePrefix('users:');
    invalidateFirestoreCachePrefix('classes:');
    return data;
  } catch {
    return {
      ok: false,
      successCount: 0,
      failedCount: rows.length,
      results: [],
      errorVi: 'Lỗi kết nối máy chủ khi nhập danh sách học sinh.',
    };
  }
}

export async function updateUnifiedAccountClient(
  uid: string,
  patch: {
    fullName?: string;
    contactEmail?: string;
    phone?: string;
    school?: string;
    grade?: string;
    classId?: string;
    allowedSubjects?: CourseSubject[];
    preferredSubject?: CourseSubject;
    status?: 'active' | 'suspended';
    linkedStudentUid?: string;
    linkedStudentUids?: string[];
    notes?: string;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    const headers = await getBearerAuthHeaders();
    const resp = await fetch('/api/accounts/update', {
      method: 'POST',
      headers,
      body: JSON.stringify({ uid, patch }),
    });
    const data = (await resp.json()) as { ok?: boolean; errorVi?: string };
    if (!resp.ok || !data.ok) {
      return { ok: false, errorVi: data.errorVi || 'Không thể cập nhật tài khoản.' };
    }
    invalidateFirestoreCachePrefix('users:');
    invalidateFirestoreCachePrefix('classes:');
    return { ok: true };
  } catch {
    return { ok: false, errorVi: 'Lỗi kết nối máy chủ khi cập nhật tài khoản.' };
  }
}

export async function resetUnifiedAccountPasswordClient(
  uid: string,
  newPassword: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    const headers = await getBearerAuthHeaders();
    const resp = await fetch('/api/accounts/reset-password', {
      method: 'POST',
      headers,
      body: JSON.stringify({ uid, newPassword }),
    });
    const data = (await resp.json()) as { ok?: boolean; errorVi?: string };
    if (!resp.ok || !data.ok) {
      return { ok: false, errorVi: data.errorVi || 'Không thể đặt lại mật khẩu.' };
    }
    return { ok: true };
  } catch {
    return { ok: false, errorVi: 'Lỗi kết nối máy chủ khi đặt lại mật khẩu.' };
  }
}

export async function deleteUnifiedAccountClient(
  uid: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    const headers = await getBearerAuthHeaders();
    const resp = await fetch('/api/accounts/delete', {
      method: 'POST',
      headers,
      body: JSON.stringify({ uid }),
    });
    const data = (await resp.json()) as { ok?: boolean; errorVi?: string };
    if (!resp.ok || !data.ok) {
      return { ok: false, errorVi: data.errorVi || 'Không thể xóa tài khoản.' };
    }
    invalidateFirestoreCachePrefix('users:');
    invalidateFirestoreCachePrefix('classes:');
    return { ok: true };
  } catch {
    return { ok: false, errorVi: 'Lỗi kết nối máy chủ khi xóa tài khoản.' };
  }
}

// --- 3. One-Shot Firestore Readers (No idle onSnapshot) ---

export async function fetchUsersForActor(params: {
  role: UserRole;
  actorUid: string;
  forceRefresh?: boolean;
}): Promise<UserAccountDoc[]> {
  const key = `users:${params.role}:${params.actorUid}`;
  return getCachedOrFetch(
    key,
    async () => {
      const colRef = collection(db, 'users');
      if (params.role === 'superadmin') {
        const snap = await getDocs(query(colRef, limit(500)));
        return snap.docs.map((d) => mapUserDoc(d.id, d.data() as Record<string, unknown>));
      }
      if (params.role === 'teacher') {
        const [byTeacher, byCreator] = await Promise.all([
          getDocs(query(colRef, where('teacherUid', '==', params.actorUid), limit(300))),
          getDocs(query(colRef, where('createdByUid', '==', params.actorUid), limit(300))),
        ]);
        const merged = new Map<string, UserAccountDoc>();
        for (const snap of [byTeacher, byCreator]) {
          snap.docs.forEach((d) =>
            merged.set(d.id, mapUserDoc(d.id, d.data() as Record<string, unknown>))
          );
        }
        return Array.from(merged.values());
      }
      return [];
    },
    { ttlMs: 90_000, forceRefresh: params.forceRefresh }
  );
}

export async function fetchLinkedStudentForParent(
  linkedStudentUid: string
): Promise<UserAccountDoc | null> {
  if (!linkedStudentUid) return null;
  try {
    const snap = await getDocPreferServerWithFallback(doc(db, 'users', linkedStudentUid));
    if (!snap.exists()) return null;
    return mapUserDoc(snap.id, snap.data() as Record<string, unknown>);
  } catch (error) {
    reportSoftFirestoreReadError(error, `users/${linkedStudentUid}`);
    return null;
  }
}

export async function fetchLinkedStudentsForParent(
  linkedStudentUids: string[]
): Promise<UserAccountDoc[]> {
  const uniqueUids = Array.from(
    new Set(linkedStudentUids.map((u) => u.trim()).filter(Boolean))
  );
  if (uniqueUids.length === 0) return [];
  const results = await Promise.all(uniqueUids.map((uid) => fetchLinkedStudentForParent(uid)));
  return results.filter((docItem): docItem is UserAccountDoc => docItem !== null);
}

export async function fetchClassesForActor(params: {
  role: UserRole;
  actorUid: string;
  studentClassId?: string;
  forceRefresh?: boolean;
}): Promise<ClassGroup[]> {
  const safeClass = (params.studentClassId ?? '').trim().toUpperCase();
  const key = `classes:${params.role}:${params.actorUid}:${safeClass}`;
  return getCachedOrFetch(
    key,
    async () => {
      if (params.role === 'superadmin') {
        const snap = await getDocs(query(collection(db, 'classes'), limit(200)));
        return snap.docs.map((d) => mapClassGroupDoc(d.id, d.data() as Record<string, unknown>));
      }
      if (params.role === 'teacher') {
        const colRef = collection(db, 'classes');
        const [byTeacherUid, byCreator] = await Promise.all([
          getDocs(query(colRef, where('teacherUid', '==', params.actorUid), limit(100))),
          getDocs(query(colRef, where('createdByUid', '==', params.actorUid), limit(100))),
        ]);
        const merged = new Map<string, ClassGroup>();
        for (const snap of [byTeacherUid, byCreator]) {
          snap.docs.forEach((d) =>
            merged.set(d.id, mapClassGroupDoc(d.id, d.data() as Record<string, unknown>))
          );
        }
        return Array.from(merged.values());
      }
      if (safeClass) {
        const snap = await getDoc(doc(db, 'classes', safeClass));
        if (snap.exists()) {
          return [mapClassGroupDoc(snap.id, snap.data() as Record<string, unknown>)];
        }
      }
      return [];
    },
    { ttlMs: 120_000, forceRefresh: params.forceRefresh }
  );
}

export async function fetchClassMembers(
  classId: string,
  forceRefresh = false
): Promise<ClassMember[]> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return [];
  return getCachedOrFetch(
    `classes:members:${safeClassId}`,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'classes', safeClassId, 'members'), limit(200))
      );
      return snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          accountId: String(data.accountId ?? data.uid ?? d.id),
          studentCode: String(data.studentCode ?? data.accountCode ?? ''),
          fullName: String(data.fullName ?? ''),
          school: String(data.school ?? ''),
          grade: String(data.grade ?? ''),
          gradeBaseYear:
            typeof data.gradeBaseYear === 'number' ? data.gradeBaseYear : undefined,
          avatarId: data.avatarId ? normalizeAvatarId(String(data.avatarId)) : undefined,
          classId: safeClassId,
          classCode: String(data.classCode ?? safeClassId),
          joinedAt: tsToIso(data.joinedAt),
        };
      });
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function saveClassGroup(params: {
  actorUid: string;
  classCode: string;
  className: string;
  subject: CourseSubject;
  teacherUid: string;
  teacherName: string;
  schedule?: string;
  description?: string;
  isEdit?: boolean;
}): Promise<{ ok: true; classId: string } | { ok: false; errorVi: string }> {
  const classCode = normalizeClassCode(params.classCode);
  if (!BLUEPRINT_LIMITS.classCodePattern.test(classCode)) {
    return {
      ok: false,
      errorVi: 'Mã lớp phải gồm 3–32 ký tự chữ/số (ví dụ: HKICO-BL-01).',
    };
  }
  const className = params.className.trim().slice(0, BLUEPRINT_LIMITS.classNameMaxLength);
  if (className.length < 2) {
    return { ok: false, errorVi: 'Tên lớp cần tối thiểu 2 ký tự.' };
  }

  try {
    const classRef = doc(db, 'classes', classCode);
    if (!params.isEdit) {
      const existing = await getDoc(classRef);
      if (existing.exists()) {
        return { ok: false, errorVi: `Mã lớp "${classCode}" đã tồn tại.` };
      }
      await setDoc(classRef, {
        id: classCode,
        classCode,
        className,
        subject: params.subject,
        teacherId: params.teacherUid,
        teacherUid: params.teacherUid,
        teacherName: params.teacherName.trim() || 'Giáo viên',
        teacherEmail: '',
        schedule: (params.schedule ?? '').trim().slice(0, BLUEPRINT_LIMITS.scheduleMaxLength),
        description: (params.description ?? '').trim().slice(0, BLUEPRINT_LIMITS.descriptionMaxLength),
        status: 'active',
        chatEnabled: false,
        createdByUid: params.actorUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(classRef, {
        className,
        subject: params.subject,
        teacherId: params.teacherUid,
        teacherUid: params.teacherUid,
        teacherName: params.teacherName.trim() || 'Giáo viên',
        schedule: (params.schedule ?? '').trim().slice(0, BLUEPRINT_LIMITS.scheduleMaxLength),
        description: (params.description ?? '').trim().slice(0, BLUEPRINT_LIMITS.descriptionMaxLength),
        updatedAt: serverTimestamp(),
      });
    }
    invalidateFirestoreCachePrefix('classes:');
    return { ok: true, classId: classCode };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'lưu thông tin lớp học'),
    };
  }
}

export async function assignStudentsToClassClient(params: {
  classId: string;
  addStudentUids?: string[];
  removeStudentUids?: string[];
}): Promise<{ ok: boolean; updatedCount: number; errorVi?: string }> {
  const safeClassId = normalizeClassCode(params.classId);
  const addIds = Array.from(new Set(params.addStudentUids ?? [])).filter(Boolean);
  const removeIds = Array.from(new Set(params.removeStudentUids ?? [])).filter(Boolean);

  let updatedCount = 0;
  let firstError = '';
  await Promise.all([
    ...addIds.map(async (uid) => {
      const res = await updateUnifiedAccountClient(uid, { classId: safeClassId });
      if (res.ok) updatedCount += 1;
      else if (!firstError) firstError = res.errorVi;
    }),
    ...removeIds.map(async (uid) => {
      const res = await updateUnifiedAccountClient(uid, { classId: '' });
      if (res.ok) updatedCount += 1;
      else if (!firstError) firstError = res.errorVi;
    }),
  ]);
  invalidateFirestoreCachePrefix('users:');
  invalidateFirestoreCachePrefix('classes:');
  if (firstError && updatedCount === 0) {
    return { ok: false, updatedCount, errorVi: firstError };
  }
  return { ok: true, updatedCount, ...(firstError ? { errorVi: firstError } : {}) };
}

export async function assignClassesToTeacherClient(params: {
  teacherUid: string;
  teacherName: string;
  addClassIds: string[];
  removeClassIds: string[];
  fallbackAdminUid: string;
  fallbackAdminName: string;
  studentsInAffectedClasses?: Array<{ uid: string; classId?: string }>;
}): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    const addSet = new Set(params.addClassIds.map((c) => normalizeClassCode(c)).filter(Boolean));
    const removeSet = new Set(params.removeClassIds.map((c) => normalizeClassCode(c)).filter(Boolean));

    await Promise.all([
      ...Array.from(addSet).map((cid) =>
        updateDoc(doc(db, 'classes', cid), {
          teacherId: params.teacherUid,
          teacherUid: params.teacherUid,
          teacherName: params.teacherName.trim() || 'Giáo viên',
          updatedAt: serverTimestamp(),
        })
      ),
      ...Array.from(removeSet).map((cid) =>
        updateDoc(doc(db, 'classes', cid), {
          teacherId: params.fallbackAdminUid,
          teacherUid: params.fallbackAdminUid,
          teacherName: params.fallbackAdminName.trim() || 'Admin',
          updatedAt: serverTimestamp(),
        })
      ),
    ]);

    const affectedStudents = (params.studentsInAffectedClasses ?? []).filter(
      (s) => s.classId && (addSet.has(normalizeClassCode(s.classId)) || removeSet.has(normalizeClassCode(s.classId)))
    );
    await Promise.all(
      affectedStudents.map(async (st) => {
        const cid = normalizeClassCode(st.classId || '');
        const nextTeacherUid = addSet.has(cid) ? params.teacherUid : params.fallbackAdminUid;
        await updateDoc(doc(db, 'users', st.uid), {
          teacherUid: nextTeacherUid,
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      })
    );

    invalidateFirestoreCachePrefix('classes:');
    invalidateFirestoreCachePrefix('users:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'phân công lớp cho giáo viên'),
    };
  }
}

export async function deleteClassGroup(
  classId: string,
  assignedStudentUids: string[] = []
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const safeClassId = normalizeClassCode(classId);
  try {
    if (assignedStudentUids.length > 0) {
      await Promise.all(
        assignedStudentUids.map((uid) =>
          updateUnifiedAccountClient(uid, { classId: '' }).catch(() => null)
        )
      );
    }
    await deleteDoc(doc(db, 'classes', safeClassId));
    invalidateFirestoreCachePrefix('classes:');
    invalidateFirestoreCachePrefix('users:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'xóa lớp học'),
    };
  }
}

export async function recordAppSessionVisit(user: UserAccountDoc): Promise<void> {
  if (!user.uid || typeof window === 'undefined') return;
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const sessionKey = `hkico_visit_v1_${dateKey}_${user.uid}`;
  try {
    if (window.sessionStorage.getItem(sessionKey) === '1') return;
    window.sessionStorage.setItem(sessionKey, '1');
  } catch {
    // Continue if sessionStorage is restricted
  }

  const roleField =
    user.role === 'teacher'
      ? 'teacherVisits'
      : user.role === 'parent'
      ? 'parentVisits'
      : user.role === 'superadmin'
      ? 'adminVisits'
      : 'studentVisits';

  await Promise.allSettled([
    updateDoc(doc(db, 'users', user.uid), {
      lastActiveAt: serverTimestamp(),
      loginCount: increment(1),
    }),
    setDoc(
      doc(db, 'app_daily_stats', dateKey),
      {
        dateKey,
        totalVisits: increment(1),
        [roleField]: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    ),
  ]);
}

export async function fetchAppDailyStats(
  maxDays = 30,
  forceRefresh = false
): Promise<AppDailyVisitStats[]> {
  return getCachedOrFetch(
    `analytics:daily:${maxDays}`,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'app_daily_stats'), orderBy('dateKey', 'desc'), limit(maxDays))
      );
      return snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        return {
          dateKey: String(data.dateKey ?? d.id),
          totalVisits: Number(data.totalVisits ?? 0),
          studentVisits: Number(data.studentVisits ?? 0),
          teacherVisits: Number(data.teacherVisits ?? 0),
          parentVisits: Number(data.parentVisits ?? 0),
          adminVisits: Number(data.adminVisits ?? 0),
          updatedAt: optionalTsToIso(data.updatedAt) ?? '',
        };
      });
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

// --- 4. Exam Attempts & Active Session ---

function mapAttemptDoc(id: string, data: Record<string, unknown>): ExamAttempt {
  const rawScore = (data.score as Record<string, unknown>) ?? {};
  return {
    id,
    examId: data.examId === 'weak_drill' ? 'weak_drill' : Number(data.examId ?? 0),
    examTitle: String(data.examTitle ?? ''),
    mode:
      data.mode === 'practice'
        ? 'practice'
        : data.mode === 'weak_drill'
        ? 'weak_drill'
        : 'mock',
    studentName: String(data.studentName ?? ''),
    studentSchool: String(data.studentSchool ?? ''),
    startedAt: String(data.startedAt ?? data.completedAt ?? new Date().toISOString()),
    completedAt: String(data.completedAt ?? new Date().toISOString()),
    durationSeconds: Number(data.durationSeconds ?? 0),
    timeLimitSeconds:
      typeof data.timeLimitSeconds === 'number' ? data.timeLimitSeconds : null,
    timedOut: Boolean(data.timedOut),
    tabSwitchCount:
      typeof data.tabSwitchCount === 'number' ? data.tabSwitchCount : undefined,
    tabSwitchEvents: Array.isArray(data.tabSwitchEvents)
      ? data.tabSwitchEvents.filter((x): x is string => typeof x === 'string')
      : undefined,
    assignmentId:
      typeof data.assignmentId === 'string' && data.assignmentId
        ? data.assignmentId
        : undefined,
    contestCode:
      typeof data.contestCode === 'string' && data.contestCode
        ? data.contestCode
        : undefined,
    score: {
      correctCount: Number(rawScore.correctCount ?? 0),
      wrongCount: Number(rawScore.wrongCount ?? 0),
      skippedCount: Number(rawScore.skippedCount ?? 0),
      totalQuestions: Number(rawScore.totalQuestions ?? 0),
      basePoints: Number(rawScore.basePoints ?? 0),
      correctPointsTotal: Number(rawScore.correctPointsTotal ?? 0),
      wrongPenaltyTotal: Number(rawScore.wrongPenaltyTotal ?? 0),
      finalScore: Number(rawScore.finalScore ?? 0),
      maxScore: Number(rawScore.maxScore ?? 0),
      accuracyPercent: Number(rawScore.accuracyPercent ?? 0),
      predictedAward: String(rawScore.predictedAward ?? ''),
    },
    answers: Array.isArray(data.answers) ? (data.answers as ExamAttempt['answers']) : [],
  };
}

export async function fetchStudentAttempts(
  studentUid: string,
  forceRefresh = false
): Promise<ExamAttempt[]> {
  if (!studentUid) return [];
  return getCachedOrFetch(
    `attempts:${studentUid}`,
    async () => {
      const snap = await getDocs(
        query(
          collection(db, 'users', studentUid, 'attempts'),
          orderBy('completedAt', 'desc'),
          limit(120)
        )
      );
      return snap.docs.map((d) => mapAttemptDoc(d.id, d.data() as Record<string, unknown>));
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

export const adminLoadStudentAttempts = fetchStudentAttempts;

export async function loadStudentsAttemptsBatch(
  studentRefs: Array<string | { id?: string; uid?: string }>,
  maxStudents = 60
): Promise<Record<string, ExamAttempt[]>> {
  const uniqueIds = Array.from(
    new Set(
      studentRefs
        .map((item) => (typeof item === 'string' ? item : item.id || item.uid || ''))
        .filter(Boolean)
    )
  ).slice(0, maxStudents);
  const result: Record<string, ExamAttempt[]> = {};
  await Promise.all(
    uniqueIds.map(async (uid) => {
      try {
        result[uid] = await fetchStudentAttempts(uid);
      } catch {
        result[uid] = [];
      }
    })
  );
  return result;
}

export async function saveStudentAttempt(
  studentUid: string,
  attempt: ExamAttempt
): Promise<boolean> {
  if (!studentUid) return false;
  try {
    await setDoc(doc(db, 'users', studentUid, 'attempts', attempt.id), {
      ...attempt,
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix(`attempts:${studentUid}`);
    return true;
  } catch (error) {
    reportSoftFirestoreReadError(error, `users/${studentUid}/attempts/${attempt.id}`);
    return false;
  }
}

export async function syncPendingExamSubmissions(
  studentUid: string,
  onContestSubmit?: (assignmentId: string, entry: ContestSubmissionEntry) => Promise<boolean>
): Promise<{ synced: number; remaining: number }> {
  if (!studentUid) return { synced: 0, remaining: 0 };
  const pending = loadPendingSubmissions(studentUid);
  if (pending.length === 0) return { synced: 0, remaining: 0 };

  let synced = 0;
  let remaining = 0;

  for (const item of pending) {
    const attemptOk = await saveStudentAttempt(studentUid, item.attempt);
    let contestOk = true;
    if (attemptOk && item.contestSubmission && onContestSubmit) {
      contestOk = await onContestSubmit(
        item.contestSubmission.assignmentId,
        item.contestSubmission.entry
      );
    }

    if (attemptOk && contestOk) {
      removePendingSubmission(studentUid, item.attempt.id);
      synced += 1;
    } else {
      remaining += 1;
    }
  }

  return { synced, remaining };
}

export async function deleteStudentAttempt(
  studentUid: string,
  attemptId: string
): Promise<void> {
  if (!studentUid || !attemptId) return;
  await deleteDoc(doc(db, 'users', studentUid, 'attempts', attemptId));
  invalidateFirestoreCachePrefix(`attempts:${studentUid}`);
}

export async function loadActiveExamSessionFromCloud(
  studentUid: string
): Promise<ActiveExamSession | null> {
  if (!studentUid) return null;
  try {
    const snap = await getDoc(doc(db, 'users', studentUid, 'active_session', 'current'));
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    if (!data.examId) return null;
    return data as unknown as ActiveExamSession;
  } catch {
    return null;
  }
}

export async function saveActiveExamSessionToCloud(
  studentUid: string,
  session: ActiveExamSession
): Promise<void> {
  if (!studentUid) return;
  try {
    await setDoc(doc(db, 'users', studentUid, 'active_session', 'current'), {
      ...session,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal; localStorage keeps instant backup
  }
}

export async function clearActiveExamSessionFromCloud(studentUid: string): Promise<void> {
  if (!studentUid) return;
  try {
    await deleteDoc(doc(db, 'users', studentUid, 'active_session', 'current'));
  } catch {
    // Ignore
  }
}

export function getOperationTypeLabel(op: OperationType): string {
  return String(op);
}
