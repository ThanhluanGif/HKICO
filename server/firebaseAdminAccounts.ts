import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  applicationDefault,
  cert,
  getApps,
  initializeApp,
  ServiceAccount,
} from 'firebase-admin/app';
import { Auth, getAuth } from 'firebase-admin/auth';
import { FieldValue, Firestore, getFirestore } from 'firebase-admin/firestore';
import {
  CourseSubject,
  SUBJECT_ORDER,
  UserRole,
} from '../src/types/exam';
import {
  BLUEPRINT_LIMITS,
  DEFAULT_STUDENT_PASSWORD,
  getSchoolYearStartYear,
  getSubjectByGrade,
  normalizeEmail,
  normalizePhone,
  normalizeStudentCode,
  pickDefaultAvatarId,
} from '../src/utils/accountValidation';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseAppletConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function loadFirebaseAppletConfig(): { projectId: string; databaseId: string } {
  try {
    const configPath = path.resolve(__dirname, '..', 'firebase-applet-config.json');
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf8')) as FirebaseAppletConfig;
    return {
      projectId: raw.projectId || 'jittery-torch-jbcxw',
      databaseId: raw.firestoreDatabaseId || '(default)',
    };
  } catch {
    return {
      projectId: 'jittery-torch-jbcxw',
      databaseId: '(default)',
    };
  }
}

export const FIREBASE_CONFIG_META = loadFirebaseAppletConfig();

let cachedAdminAuth: Auth | null = null;
let cachedAdminDb: Firestore | null = null;
let adminInitError: string | null = null;
let adminInitAttempted = false;

function loadServiceAccountFromEnv(): ServiceAccount | null {
  const inlineOrPath = process.env.FIREBASE_SERVICE_ACCOUNT_JSON?.trim();
  if (inlineOrPath) {
    try {
      if (inlineOrPath.startsWith('{')) {
        return JSON.parse(inlineOrPath) as ServiceAccount;
      }
      const resolved = path.resolve(inlineOrPath);
      if (fs.existsSync(resolved)) {
        return JSON.parse(fs.readFileSync(resolved, 'utf8')) as ServiceAccount;
      }
    } catch (error) {
      adminInitError = `FIREBASE_SERVICE_ACCOUNT_JSON không hợp lệ: ${
        error instanceof Error ? error.message : String(error)
      }`;
      return null;
    }
  }

  const credsPath = process.env.GOOGLE_APPLICATION_CREDENTIALS?.trim();
  if (credsPath) {
    try {
      const resolved = path.resolve(credsPath);
      if (fs.existsSync(resolved)) {
        return JSON.parse(fs.readFileSync(resolved, 'utf8')) as ServiceAccount;
      }
      adminInitError = `Không tìm thấy file Service Account tại: ${resolved}`;
      return null;
    } catch (error) {
      adminInitError = `Không đọc được file GOOGLE_APPLICATION_CREDENTIALS: ${
        error instanceof Error ? error.message : String(error)
      }`;
      return null;
    }
  }

  return null;
}

export function ensureFirebaseAdmin(): {
  ready: boolean;
  auth: Auth | null;
  db: Firestore | null;
  errorVi: string | null;
} {
  if (cachedAdminAuth && cachedAdminDb) {
    return { ready: true, auth: cachedAdminAuth, db: cachedAdminDb, errorVi: null };
  }
  if (adminInitAttempted && adminInitError) {
    return { ready: false, auth: null, db: null, errorVi: adminInitError };
  }
  adminInitAttempted = true;

  try {
    const existingApp = getApps()[0];
    if (existingApp) {
      cachedAdminAuth = getAuth(existingApp);
      cachedAdminDb = getFirestore(existingApp, FIREBASE_CONFIG_META.databaseId);
      return { ready: true, auth: cachedAdminAuth, db: cachedAdminDb, errorVi: null };
    }

    const serviceAccount = loadServiceAccountFromEnv();
    if (serviceAccount) {
      const app = initializeApp({
        credential: cert(serviceAccount),
        projectId: FIREBASE_CONFIG_META.projectId,
      });
      cachedAdminAuth = getAuth(app);
      cachedAdminDb = getFirestore(app, FIREBASE_CONFIG_META.databaseId);
      return { ready: true, auth: cachedAdminAuth, db: cachedAdminDb, errorVi: null };
    }

    if (process.env.K_SERVICE || process.env.GOOGLE_CLOUD_PROJECT) {
      const app = initializeApp({
        credential: applicationDefault(),
        projectId: FIREBASE_CONFIG_META.projectId,
      });
      cachedAdminAuth = getAuth(app);
      cachedAdminDb = getFirestore(app, FIREBASE_CONFIG_META.databaseId);
      return { ready: true, auth: cachedAdminAuth, db: cachedAdminDb, errorVi: null };
    }

    adminInitError =
      adminInitError ||
      'Chưa cấu hình Service Account JSON (FIREBASE_SERVICE_ACCOUNT_JSON hoặc GOOGLE_APPLICATION_CREDENTIALS) cho Backend Firebase Admin SDK.';
    return { ready: false, auth: null, db: null, errorVi: adminInitError };
  } catch (error) {
    adminInitError =
      error instanceof Error
        ? `Không thể khởi tạo Firebase Admin SDK: ${error.message}`
        : 'Không thể khởi tạo Firebase Admin SDK.';
    return { ready: false, auth: null, db: null, errorVi: adminInitError };
  }
}

export function normalizeAccountCode(raw: string): string {
  return normalizeStudentCode(raw);
}

export function accountCodeToAuthEmail(rawCode: string): string {
  const code = normalizeAccountCode(rawCode);
  if (!code) return '';
  return `${code.toLowerCase()}@hkico.local`;
}

export function isValidAccountCode(rawCode: string): boolean {
  const code = normalizeAccountCode(rawCode);
  return /^[A-Z0-9][A-Z0-9_-]{2,31}$/.test(code);
}

export interface ActorIdentity {
  uid: string;
  role: UserRole;
  accountCode: string;
  email: string;
}

export async function resolveActorFromAuthHeader(
  authHeader: string | undefined
): Promise<
  | { ok: true; actor: ActorIdentity; profile: Record<string, unknown> }
  | {
      ok: false;
      status: number;
      reason?: 'missing' | 'suspended' | 'unauthorized' | 'unavailable';
      errorVi: string;
    }
> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      ok: false,
      status: 503,
      reason: 'unavailable',
      errorVi:
        adminState.errorVi ||
        'Backend chưa cấu hình Firebase Admin SDK (Service Account JSON).',
    };
  }

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      reason: 'unauthorized',
      errorVi: 'Phiên đăng nhập không hợp lệ.',
    };
  }
  const token = authHeader.slice('Bearer '.length).trim();

  try {
    const decoded = await adminState.auth.verifyIdToken(token);
    let canonicalUid = decoded.uid;
    const linkSnap = await adminState.db
      .collection('auth_links')
      .doc(decoded.uid)
      .get()
      .catch(() => null);
    if (linkSnap?.exists) {
      const linkedUid = String(linkSnap.data()?.profileUid ?? '').trim();
      if (linkedUid) canonicalUid = linkedUid;
    }
    const userSnap = await adminState.db.collection('users').doc(canonicalUid).get();
    if (!userSnap.exists) {
      return {
        ok: false,
        status: 403,
        reason: 'missing',
        errorVi: 'Tài khoản chưa có hồ sơ trên hệ thống.',
      };
    }
    const data = userSnap.data() as Record<string, unknown>;
    if (data.status === 'suspended') {
      return {
        ok: false,
        status: 403,
        reason: 'suspended',
        errorVi: 'Tài khoản đang bị tạm khóa.',
      };
    }
    const role = (
      data.role === 'superadmin' ||
      data.role === 'teacher' ||
      data.role === 'parent' ||
      data.role === 'student'
        ? data.role
        : 'student'
    ) as UserRole;
    const accountCode = normalizeAccountCode(
      String(data.accountCode ?? data.studentCode ?? decoded.accountCode ?? '')
    );
    return {
      ok: true,
      actor: {
        uid: canonicalUid,
        role,
        accountCode,
        email: String(data.authEmail ?? decoded.email ?? ''),
      },
      profile: data,
    };
  } catch {
    return {
      ok: false,
      status: 401,
      reason: 'unauthorized',
      errorVi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
    };
  }
}

export async function bootstrapDefaultAdminIfEmpty(): Promise<{
  created: boolean;
  accountCode: string;
  defaultPassword?: string;
  errorVi?: string;
}> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      created: false,
      accountCode: 'ADMIN',
      errorVi: adminState.errorVi ?? 'Admin SDK chưa sẵn sàng.',
    };
  }

  try {
    const existingAdmins = await adminState.db
      .collection('users')
      .where('role', '==', 'superadmin')
      .limit(1)
      .get();

    if (!existingAdmins.empty) {
      return { created: false, accountCode: 'ADMIN' };
    }

    const accountCode = 'ADMIN';
    const authEmail = accountCodeToAuthEmail(accountCode);
    const defaultPassword =
      process.env.ADMIN_DEFAULT_PASSWORD?.trim() || 'Teky@2026';

    let uid = '';
    try {
      const existingAuth = await adminState.auth.getUserByEmail(authEmail);
      uid = existingAuth.uid;
      await adminState.auth.updateUser(uid, {
        password: defaultPassword,
        displayName: 'Quản trị viên Hệ thống',
        disabled: false,
      });
    } catch {
      const created = await adminState.auth.createUser({
        email: authEmail,
        password: defaultPassword,
        displayName: 'Quản trị viên Hệ thống',
        emailVerified: true,
      });
      uid = created.uid;
    }

    await adminState.auth.setCustomUserClaims(uid, {
      role: 'superadmin',
      accountCode,
    });

    await adminState.db
      .collection('users')
      .doc(uid)
      .set({
        uid,
        role: 'superadmin',
        accountCode,
        studentCode: accountCode,
        authEmail,
        email: authEmail,
        contactEmail: 'nluan5517@gmail.com',
        fullName: 'Quản trị viên Hệ thống',
        phone: '',
        school: 'HKICO Arena',
        grade: '',
        classId: '',
        classCode: '',
        teacherUid: '',
        allowedSubjects: [...SUBJECT_ORDER],
        preferredSubject: 'blockly',
        avatarId: 'cat',
        status: 'active',
        createdByUid: 'system_bootstrap',
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      });

    console.log(
      `[HKICO] Đã khởi tạo tài khoản ADMIN mặc định (Mã: ADMIN | Mật khẩu: ${defaultPassword})`
    );
    return { created: true, accountCode, defaultPassword };
  } catch (error) {
    return {
      created: false,
      accountCode: 'ADMIN',
      errorVi:
        error instanceof Error ? error.message : 'Lỗi khởi tạo tài khoản ADMIN.',
    };
  }
}

export interface CreateAccountPayload {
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
  linkedStudentCode?: string;
  notes?: string;
}

function sanitizeSubjects(
  raw: unknown,
  fallbackGrade?: string
): CourseSubject[] {
  if (Array.isArray(raw)) {
    const valid = raw.filter(
      (s): s is CourseSubject =>
        typeof s === 'string' && (SUBJECT_ORDER as readonly string[]).includes(s)
    );
    if (valid.length > 0) return Array.from(new Set(valid));
  }
  if (fallbackGrade) {
    return [getSubjectByGrade(fallbackGrade)];
  }
  return ['scratch', 'blockly', 'python'];
}

export async function createUnifiedAccount(
  actor: ActorIdentity,
  raw: CreateAccountPayload
): Promise<
  | {
      ok: true;
      uid: string;
      accountCode: string;
      password: string;
      role: UserRole;
    }
  | { ok: false; status: number; errorVi: string }
> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      ok: false,
      status: 503,
      errorVi: adminState.errorVi || 'Backend Firebase Admin SDK chưa sẵn sàng.',
    };
  }
  const { auth: adminAuth, db: adminDb } = adminState;

  const targetRole: UserRole =
    raw.role === 'superadmin' ||
    raw.role === 'teacher' ||
    raw.role === 'parent' ||
    raw.role === 'student'
      ? raw.role
      : 'student';

  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không có quyền tạo tài khoản.' };
  }
  if (
    actor.role === 'teacher' &&
    targetRole !== 'student' &&
    targetRole !== 'parent'
  ) {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ được phép tạo tài khoản Học sinh hoặc Phụ huynh.',
    };
  }

  const accountCode = normalizeAccountCode(raw.accountCode || '');
  if (!isValidAccountCode(accountCode)) {
    return {
      ok: false,
      status: 400,
      errorVi:
        'Mã tài khoản phải từ 3–32 ký tự chữ/số (ví dụ: HS-001, GV-001, PH-001).',
    };
  }

  const fullName = String(raw.fullName ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  if (fullName.length < 2) {
    return {
      ok: false,
      status: 400,
      errorVi: 'Họ và tên cần tối thiểu 2 ký tự.',
    };
  }

  const password = String(raw.password ?? '').trim() || DEFAULT_STUDENT_PASSWORD;
  if (password.length < 6 || password.length > 64) {
    return {
      ok: false,
      status: 400,
      errorVi: 'Mật khẩu phải từ 6 đến 64 ký tự.',
    };
  }

  const authEmail = accountCodeToAuthEmail(accountCode);
  const contactEmail = normalizeEmail(raw.contactEmail);
  const phone = normalizePhone(raw.phone);
  const school = String(raw.school ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  const notes = String(raw.notes ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  const grade =
    targetRole === 'student'
      ? String(raw.grade ?? 'Lớp 5').trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength)
      : '';

  // Check duplicates in Firestore users & Firebase Auth
  const dupSnap = await adminDb
    .collection('users')
    .where('accountCode', '==', accountCode)
    .limit(1)
    .get();
  if (!dupSnap.empty) {
    return {
      ok: false,
      status: 409,
      errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trên hệ thống.`,
    };
  }

  try {
    await adminAuth.getUserByEmail(authEmail);
    return {
      ok: false,
      status: 409,
      errorVi: `Mã tài khoản "${accountCode}" đã tồn tại trong Firebase Auth.`,
    };
  } catch {
    // Not found -> expected
  }

  // Resolve class ownership & metadata
  let classId = String(raw.classId ?? '').trim();
  let classCode = '';
  let teacherUid = actor.role === 'teacher' ? actor.uid : '';
  let classSubject: CourseSubject | null = null;

  if (classId) {
    const classSnap = await adminDb.collection('classes').doc(classId).get();
    if (!classSnap.exists) {
      return {
        ok: false,
        status: 404,
        errorVi: 'Không tìm thấy lớp học được chọn.',
      };
    }
    const classData = classSnap.data() as Record<string, unknown>;
    const classTeacherUid = String(
      classData.teacherUid ?? classData.teacherId ?? classData.createdByUid ?? ''
    );
    if (actor.role === 'teacher' && classTeacherUid !== actor.uid) {
      return {
        ok: false,
        status: 403,
        errorVi: 'Bạn không phải giáo viên phụ trách lớp này.',
      };
    }
    classCode = String(classData.classCode ?? '');
    teacherUid = classTeacherUid || teacherUid;
    if (
      classData.subject === 'scratch' ||
      classData.subject === 'blockly' ||
      classData.subject === 'python'
    ) {
      classSubject = classData.subject;
    }
  } else if (targetRole !== 'student') {
    classId = '';
  }

  // Resolve linked student if creating a parent
  let linkedStudentUid = String(raw.linkedStudentUid ?? '').trim();
  let linkedStudentCode = normalizeAccountCode(raw.linkedStudentCode ?? '');
  let parentGrade = '';
  let parentAllowedSubjects: CourseSubject[] = ['scratch', 'blockly', 'python'];
  let parentClassId = '';
  let parentClassCode = '';
  let parentTeacherUid = teacherUid;

  if (targetRole === 'parent') {
    let studentDocData: Record<string, unknown> | null = null;
    if (linkedStudentUid) {
      const sSnap = await adminDb.collection('users').doc(linkedStudentUid).get();
      if (sSnap.exists) {
        studentDocData = sSnap.data() as Record<string, unknown>;
      }
    } else if (linkedStudentCode) {
      const sQuery = await adminDb
        .collection('users')
        .where('accountCode', '==', linkedStudentCode)
        .where('role', '==', 'student')
        .limit(1)
        .get();
      if (!sQuery.empty) {
        linkedStudentUid = sQuery.docs[0].id;
        studentDocData = sQuery.docs[0].data() as Record<string, unknown>;
      }
    }

    if (!studentDocData || studentDocData.role !== 'student') {
      return {
        ok: false,
        status: 400,
        errorVi: 'Cần chọn hoặc nhập đúng Mã học sinh để gắn cho tài khoản Phụ huynh.',
      };
    }
    const studentTeacherUid = String(studentDocData.teacherUid ?? '');
    if (
      actor.role === 'teacher' &&
      studentTeacherUid !== actor.uid &&
      studentDocData.createdByUid !== actor.uid
    ) {
      return {
        ok: false,
        status: 403,
        errorVi: 'Bạn chỉ có thể tạo tài khoản Phụ huynh cho học sinh thuộc lớp mình.',
      };
    }
    linkedStudentCode = normalizeAccountCode(
      String(studentDocData.accountCode ?? studentDocData.studentCode ?? '')
    );
    parentGrade = String(studentDocData.grade ?? '');
    parentClassId = String(studentDocData.classId ?? '');
    parentClassCode = String(studentDocData.classCode ?? '');
    parentTeacherUid = studentTeacherUid || parentTeacherUid;
    if (Array.isArray(studentDocData.allowedSubjects)) {
      parentAllowedSubjects = sanitizeSubjects(studentDocData.allowedSubjects);
    }
  }

  const allowedSubjects =
    targetRole === 'superadmin'
      ? [...SUBJECT_ORDER]
      : targetRole === 'parent'
      ? parentAllowedSubjects
      : classSubject
      ? [classSubject]
      : sanitizeSubjects(raw.allowedSubjects, grade);

  const preferredSubject: CourseSubject =
    raw.preferredSubject && allowedSubjects.includes(raw.preferredSubject)
      ? raw.preferredSubject
      : allowedSubjects[0] ?? 'blockly';

  const avatarId = pickDefaultAvatarId(accountCode);
  const gradeBaseYear = getSchoolYearStartYear();

  let createdUid = '';
  try {
    const authUser = await adminAuth.createUser({
      email: authEmail,
      password,
      displayName: fullName,
      emailVerified: true,
      disabled: false,
    });
    createdUid = authUser.uid;

    await adminAuth.setCustomUserClaims(createdUid, {
      role: targetRole,
      accountCode,
      classId: targetRole === 'parent' ? parentClassId : classId,
      linkedStudentUid: targetRole === 'parent' ? linkedStudentUid : '',
    });

    const userPayload: Record<string, unknown> = {
      uid: createdUid,
      role: targetRole,
      accountCode,
      studentCode: accountCode,
      authEmail,
      email: authEmail,
      contactEmail,
      fullName,
      phone,
      school,
      grade: targetRole === 'parent' ? parentGrade : grade,
      gradeBaseYear,
      classId: targetRole === 'parent' ? parentClassId : classId,
      classCode: targetRole === 'parent' ? parentClassCode : classCode,
      teacherUid: targetRole === 'parent' ? parentTeacherUid : teacherUid,
      allowedSubjects,
      preferredSubject,
      linkedStudentUid: targetRole === 'parent' ? linkedStudentUid : '',
      linkedStudentCode: targetRole === 'parent' ? linkedStudentCode : '',
      notes,
      avatarId,
      status: 'active',
      createdByUid: actor.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    };

    const batch = adminDb.batch();
    batch.set(adminDb.collection('users').doc(createdUid), userPayload);

    if (targetRole === 'student' && classId) {
      batch.set(
        adminDb
          .collection('classes')
          .doc(classId)
          .collection('members')
          .doc(createdUid),
        {
          uid: createdUid,
          accountId: createdUid,
          accountCode,
          studentCode: accountCode,
          fullName,
          school,
          grade,
          gradeBaseYear,
          avatarId,
          classId,
          classCode,
          joinedAt: FieldValue.serverTimestamp(),
        }
      );
    }

    await batch.commit();
    return {
      ok: true,
      uid: createdUid,
      accountCode,
      password,
      role: targetRole,
    };
  } catch (error) {
    if (createdUid) {
      await adminAuth.deleteUser(createdUid).catch(() => {});
    }
    return {
      ok: false,
      status: 500,
      errorVi:
        error instanceof Error
          ? `Không thể tạo tài khoản "${accountCode}": ${error.message}`
          : `Không thể tạo tài khoản "${accountCode}".`,
    };
  }
}

export async function updateUnifiedAccount(
  actor: ActorIdentity,
  targetUid: string,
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
    notes?: string;
  }
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      ok: false,
      status: 503,
      errorVi: adminState.errorVi || 'Backend Firebase Admin SDK chưa sẵn sàng.',
    };
  }
  const { auth: adminAuth, db: adminDb } = adminState;

  const targetRef = adminDb.collection('users').doc(targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    return { ok: false, status: 404, errorVi: 'Không tìm thấy tài khoản.' };
  }
  const existing = targetSnap.data() as Record<string, unknown>;
  const targetRole = String(existing.role ?? 'student') as UserRole;
  const targetOwner = String(existing.teacherUid ?? existing.createdByUid ?? '');

  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không đủ quyền cập nhật tài khoản.' };
  }
  if (
    actor.role === 'teacher' &&
    (targetRole === 'teacher' ||
      targetRole === 'superadmin' ||
      targetOwner !== actor.uid)
  ) {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ được cập nhật học sinh hoặc phụ huynh thuộc lớp mình.',
    };
  }

  const updates: Record<string, unknown> = {
    updatedAt: FieldValue.serverTimestamp(),
  };

  const nextFullName =
    typeof patch.fullName === 'string' && patch.fullName.trim().length >= 2
      ? patch.fullName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength)
      : String(existing.fullName ?? '');
  if (typeof patch.fullName === 'string') {
    updates.fullName = nextFullName;
  }
  if (typeof patch.contactEmail === 'string') {
    updates.contactEmail = normalizeEmail(patch.contactEmail);
  }
  if (typeof patch.phone === 'string') {
    updates.phone = normalizePhone(patch.phone);
  }
  if (typeof patch.school === 'string') {
    updates.school = patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength);
  }
  if (typeof patch.grade === 'string') {
    updates.grade = patch.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength);
  }
  if (typeof patch.notes === 'string') {
    updates.notes = patch.notes.trim().slice(0, BLUEPRINT_LIMITS.notesMaxLength);
  }

  const nextStatus =
    patch.status === 'suspended' || patch.status === 'active'
      ? patch.status
      : (existing.status as 'active' | 'suspended') ?? 'active';
  if (patch.status) {
    if (targetUid === actor.uid && nextStatus === 'suspended') {
      return {
        ok: false,
        status: 400,
        errorVi: 'Không thể tự khóa tài khoản đang đăng nhập.',
      };
    }
    updates.status = nextStatus;
  }

  if (Array.isArray(patch.allowedSubjects) && targetRole !== 'superadmin') {
    const cleanSubs = sanitizeSubjects(patch.allowedSubjects);
    updates.allowedSubjects = cleanSubs;
    if (!cleanSubs.includes((patch.preferredSubject ?? existing.preferredSubject) as CourseSubject)) {
      updates.preferredSubject = cleanSubs[0];
    }
  }
  if (patch.preferredSubject) {
    updates.preferredSubject = patch.preferredSubject;
  }

  const prevClassId = String(existing.classId ?? '');
  let nextClassId = prevClassId;
  let nextClassCode = String(existing.classCode ?? '');

  if (typeof patch.classId === 'string' && targetRole === 'student') {
    nextClassId = patch.classId.trim();
    if (nextClassId) {
      const clsSnap = await adminDb.collection('classes').doc(nextClassId).get();
      if (!clsSnap.exists) {
        return { ok: false, status: 404, errorVi: 'Lớp học đích không tồn tại.' };
      }
      const clsData = clsSnap.data() as Record<string, unknown>;
      const clsTeacherUid = String(clsData.teacherUid ?? clsData.teacherId ?? '');
      if (actor.role === 'teacher' && clsTeacherUid !== actor.uid) {
        return { ok: false, status: 403, errorVi: 'Bạn không phụ trách lớp học đích.' };
      }
      nextClassCode = String(clsData.classCode ?? '');
      if (clsTeacherUid) updates.teacherUid = clsTeacherUid;
      if (
        clsData.subject === 'scratch' ||
        clsData.subject === 'blockly' ||
        clsData.subject === 'python'
      ) {
        updates.allowedSubjects = [clsData.subject];
        updates.preferredSubject = clsData.subject;
      }
    } else {
      nextClassCode = '';
    }
    updates.classId = nextClassId;
    updates.classCode = nextClassCode;
  }

  const batch = adminDb.batch();
  batch.update(targetRef, updates);

  if (targetRole === 'student' && prevClassId !== nextClassId) {
    if (prevClassId) {
      batch.delete(
        adminDb.collection('classes').doc(prevClassId).collection('members').doc(targetUid)
      );
    }
    if (nextClassId) {
      batch.set(
        adminDb.collection('classes').doc(nextClassId).collection('members').doc(targetUid),
        {
          uid: targetUid,
          accountId: targetUid,
          accountCode: String(existing.accountCode ?? ''),
          studentCode: String(existing.accountCode ?? ''),
          fullName: nextFullName,
          school: String(updates.school ?? existing.school ?? ''),
          grade: String(updates.grade ?? existing.grade ?? ''),
          gradeBaseYear: Number(existing.gradeBaseYear ?? getSchoolYearStartYear()),
          avatarId: String(existing.avatarId ?? 'cat'),
          classId: nextClassId,
          classCode: nextClassCode,
          joinedAt: FieldValue.serverTimestamp(),
        }
      );
    }
  } else if (targetRole === 'student' && nextClassId) {
    batch.set(
      adminDb.collection('classes').doc(nextClassId).collection('members').doc(targetUid),
      {
        fullName: nextFullName,
        school: String(updates.school ?? existing.school ?? ''),
        grade: String(updates.grade ?? existing.grade ?? ''),
      },
      { merge: true }
    );
  }

  await batch.commit();

  await adminAuth.updateUser(targetUid, {
    displayName: nextFullName,
    disabled: nextStatus === 'suspended',
  });

  if (prevClassId !== nextClassId) {
    await adminAuth.setCustomUserClaims(targetUid, {
      role: targetRole,
      accountCode: String(existing.accountCode ?? ''),
      classId: nextClassId,
      linkedStudentUid: String(existing.linkedStudentUid ?? ''),
    });
  }

  return { ok: true };
}

export async function resetUnifiedAccountPassword(
  actor: ActorIdentity,
  targetUid: string,
  rawPassword: string
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      ok: false,
      status: 503,
      errorVi: adminState.errorVi || 'Backend Firebase Admin SDK chưa sẵn sàng.',
    };
  }
  const { auth: adminAuth, db: adminDb } = adminState;

  const password = String(rawPassword ?? '').trim();
  if (password.length < 6 || password.length > 64) {
    return {
      ok: false,
      status: 400,
      errorVi: 'Mật khẩu mới phải từ 6 đến 64 ký tự.',
    };
  }

  if (actor.uid !== targetUid) {
    if (actor.role === 'student' || actor.role === 'parent') {
      return {
        ok: false,
        status: 403,
        errorVi: 'Bạn chỉ có thể đổi mật khẩu của chính mình.',
      };
    }
    const targetSnap = await adminDb.collection('users').doc(targetUid).get();
    if (!targetSnap.exists) {
      return { ok: false, status: 404, errorVi: 'Không tìm thấy tài khoản.' };
    }
    const data = targetSnap.data() as Record<string, unknown>;
    const targetRole = String(data.role ?? 'student');
    const ownerUid = String(data.teacherUid ?? data.createdByUid ?? '');
    if (
      actor.role === 'teacher' &&
      (targetRole === 'teacher' ||
        targetRole === 'superadmin' ||
        ownerUid !== actor.uid)
    ) {
      return {
        ok: false,
        status: 403,
        errorVi: 'Giáo viên chỉ được đặt lại mật khẩu cho học sinh hoặc phụ huynh của lớp mình.',
      };
    }
  }

  try {
    await adminAuth.updateUser(targetUid, { password });
    await adminDb.collection('users').doc(targetUid).update({
      updatedAt: FieldValue.serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      status: 500,
      errorVi:
        error instanceof Error
          ? `Không thể đặt lại mật khẩu: ${error.message}`
          : 'Không thể đặt lại mật khẩu.',
    };
  }
}

export async function deleteUnifiedAccount(
  actor: ActorIdentity,
  targetUid: string
): Promise<{ ok: true } | { ok: false; status: number; errorVi: string }> {
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.auth || !adminState.db) {
    return {
      ok: false,
      status: 503,
      errorVi: adminState.errorVi || 'Backend Firebase Admin SDK chưa sẵn sàng.',
    };
  }
  const { auth: adminAuth, db: adminDb } = adminState;

  if (targetUid === actor.uid) {
    return {
      ok: false,
      status: 400,
      errorVi: 'Không thể tự xóa tài khoản đang đăng nhập.',
    };
  }

  const targetRef = adminDb.collection('users').doc(targetUid);
  const targetSnap = await targetRef.get();
  if (!targetSnap.exists) {
    return { ok: false, status: 404, errorVi: 'Tài khoản không tồn tại.' };
  }
  const data = targetSnap.data() as Record<string, unknown>;
  const targetRole = String(data.role ?? 'student');
  const ownerUid = String(data.teacherUid ?? data.createdByUid ?? '');

  if (actor.role === 'student' || actor.role === 'parent') {
    return { ok: false, status: 403, errorVi: 'Không có quyền xóa tài khoản.' };
  }
  if (
    actor.role === 'teacher' &&
    (targetRole === 'teacher' ||
      targetRole === 'superadmin' ||
      ownerUid !== actor.uid)
  ) {
    return {
      ok: false,
      status: 403,
      errorVi: 'Giáo viên chỉ có thể xóa học sinh hoặc phụ huynh thuộc lớp mình.',
    };
  }

  const classId = String(data.classId ?? '');
  const batch = adminDb.batch();
  batch.delete(targetRef);
  if (classId && targetRole === 'student') {
    batch.delete(
      adminDb.collection('classes').doc(classId).collection('members').doc(targetUid)
    );
  }
  await batch.commit();

  try {
    await adminAuth.deleteUser(targetUid);
  } catch (error) {
    const code = (error as { code?: string })?.code ?? '';
    if (code !== 'auth/user-not-found') {
      return {
        ok: false,
        status: 500,
        errorVi: 'Đã xóa hồ sơ nhưng chưa xóa được phiên Auth.',
      };
    }
  }

  return { ok: true };
}

export async function resolveLoginCodeStatus(rawCode: string): Promise<{
  ok: true;
  accountCode: string;
  authEmail: string;
  exists: boolean;
  suspended: boolean;
} | { ok: false; errorVi: string }> {
  const accountCode = normalizeAccountCode(rawCode);
  if (!isValidAccountCode(accountCode)) {
    return {
      ok: false,
      errorVi: 'Mã tài khoản không hợp lệ (ví dụ: HS-001, GV-001, PH-001, ADMIN).',
    };
  }
  const authEmail = accountCodeToAuthEmail(accountCode);
  const adminState = ensureFirebaseAdmin();
  if (!adminState.ready || !adminState.db) {
    return {
      ok: true,
      accountCode,
      authEmail,
      exists: true,
      suspended: false,
    };
  }

  try {
    const snap = await adminState.db
      .collection('users')
      .where('accountCode', '==', accountCode)
      .limit(1)
      .get();
    if (snap.empty) {
      return {
        ok: true,
        accountCode,
        authEmail,
        exists: false,
        suspended: false,
      };
    }
    const data = snap.docs[0].data() as Record<string, unknown>;
    return {
      ok: true,
      accountCode,
      authEmail: String(data.authEmail ?? authEmail),
      exists: true,
      suspended: data.status === 'suspended',
    };
  } catch {
    return {
      ok: true,
      accountCode,
      authEmail,
      exists: true,
      suspended: false,
    };
  }
}
