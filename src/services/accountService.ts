import { signInAnonymously, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { DEFAULT_REMINDER_SETTINGS } from '../data/seedData';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import {
  AccountStatus,
  ActiveExamSession,
  AvatarId,
  ClassGroup,
  ClassMember,
  CourseSubject,
  ExamAttempt,
  LeaderboardEntry,
  ProvisionedStudentAccount,
  ReminderSettings,
  SupportChatTurn,
  SupportMessage,
  UserAccountDoc,
} from '../types/exam';
import {
  BLUEPRINT_LIMITS,
  buildFirestoreAttemptFields,
  buildFirestoreSessionFields,
  ClassGroupDraftInput,
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  getSchoolYearStartYear,
  getSubjectByGrade,
  isBootstrappedAdminEmail,
  normalizeAvatarId,
  normalizeClassCode,
  normalizeEmail,
  normalizePhone,
  normalizeStudentCode,
  normalizeSubject,
  pickDefaultAvatarId,
  sanitizeId,
  sanitizeReminderSettings,
  StudentAccountDraftInput,
  validateClassGroupInput,
  validateStudentAccountInput,
  validateStudentPassword,
} from '../utils/accountValidation';
import { generateLocalTutorReply } from '../utils/localTutorEngine';
import { getSubjectByExamId } from '../utils/scoring';
import {
  SUPPORT_LIMITS,
  validateSupportMessageInput,
} from '../utils/supportChat';

export type AccountResolutionResult =
  | { state: 'ready'; userDoc: UserAccountDoc }
  | { state: 'suspended' }
  | { state: 'signed_out'; reasonVi?: string };

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function mapClassGroup(id: string, data: Record<string, unknown>): ClassGroup {
  const classCode = normalizeClassCode(String(data.classCode ?? id)) || id;
  return {
    id,
    classCode,
    className: String(data.className ?? ''),
    subject: normalizeSubject(data.subject),
    teacherName: String(data.teacherName ?? ''),
    teacherEmail: String(data.teacherEmail ?? ''),
    schedule: String(data.schedule ?? ''),
    description: String(data.description ?? ''),
    status: data.status === 'archived' ? 'archived' : 'active',
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapClassMember(id: string, data: Record<string, unknown>): ClassMember {
  const studentCode = String(data.studentCode ?? '');
  return {
    accountId: String(data.accountId ?? id),
    studentCode,
    fullName: String(data.fullName ?? ''),
    school: String(data.school ?? ''),
    grade: String(data.grade ?? ''),
    ...(typeof data.gradeBaseYear === 'number'
      ? { gradeBaseYear: data.gradeBaseYear }
      : {}),
    avatarId: normalizeAvatarId(
      data.avatarId ?? pickDefaultAvatarId(studentCode || id)
    ),
    classId: String(data.classId ?? ''),
    classCode: String(data.classCode ?? ''),
    joinedAt: timestampToIso(data.joinedAt),
  };
}

function mapStudentAccount(
  id: string,
  data: Record<string, unknown>
): ProvisionedStudentAccount {
  const studentCode = String(data.studentCode ?? '');
  const grade = String(data.grade ?? '');
  const rawClassId = typeof data.classId === 'string' ? normalizeClassCode(data.classId) : '';
  const rawClassCode =
    typeof data.classCode === 'string' ? normalizeClassCode(data.classCode) : rawClassId;

  return {
    id,
    studentCode,
    email: String(data.email ?? ''),
    phone: normalizePhone(typeof data.phone === 'string' ? data.phone : ''),
    fullName: String(data.fullName ?? ''),
    school: String(data.school ?? ''),
    grade,
    ...(typeof data.gradeBaseYear === 'number'
      ? { gradeBaseYear: data.gradeBaseYear }
      : {}),
    targetAward: String(data.targetAward ?? ''),
    notes: String(data.notes ?? ''),
    classId: rawClassId,
    classCode: rawClassCode,
    preferredSubject: data.preferredSubject
      ? normalizeSubject(data.preferredSubject)
      : getSubjectByGrade(grade),
    avatarId: normalizeAvatarId(
      data.avatarId ?? pickDefaultAvatarId(studentCode || id)
    ),
    status: data.status === 'suspended' ? 'suspended' : 'active',
    credentialVersion:
      typeof data.credentialVersion === 'number' ? data.credentialVersion : 1,
    hasPassword: Boolean(data.hasPassword),
    claimedUid: typeof data.claimedUid === 'string' ? data.claimedUid : null,
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapUserProfile(profileId: string, data: Record<string, unknown>): UserAccountDoc {
  const rawRs = (data.reminderSettings ?? {}) as Partial<ReminderSettings>;
  const reminderSettings = sanitizeReminderSettings({
    ...DEFAULT_REMINDER_SETTINGS,
    ...rawRs,
  });
  const studentCode = String(data.studentCode ?? '');
  const grade = String(data.grade ?? 'Lớp 6');
  const rawClassId = typeof data.classId === 'string' ? normalizeClassCode(data.classId) : '';
  const rawClassCode =
    typeof data.classCode === 'string' ? normalizeClassCode(data.classCode) : rawClassId;

  return {
    uid: profileId,
    email: String(data.email ?? ''),
    phone: normalizePhone(typeof data.phone === 'string' ? data.phone : ''),
    displayName: String(data.displayName ?? 'Thí sinh HKICO'),
    school: String(data.school ?? 'Chưa cập nhật trường'),
    grade,
    ...(typeof data.gradeBaseYear === 'number'
      ? { gradeBaseYear: data.gradeBaseYear }
      : {}),
    targetAward: String(data.targetAward ?? 'Huy chương Vàng HKICO'),
    studentCode,
    accountId: String(data.accountId ?? ''),
    classId: rawClassId,
    classCode: rawClassCode,
    preferredSubject: data.preferredSubject
      ? normalizeSubject(data.preferredSubject)
      : getSubjectByGrade(grade),
    avatarId: normalizeAvatarId(
      data.avatarId ?? pickDefaultAvatarId(studentCode || profileId)
    ),
    role: data.role === 'admin' ? 'admin' : 'student',
    status: data.status === 'suspended' ? 'suspended' : 'active',
    reminderSettings,
  };
}

function mapAttemptDoc(data: Record<string, unknown>): ExamAttempt {
  const examIdRaw = String(data.examIdKey ?? 'weak_drill');
  const parsedExamId =
    examIdRaw === 'weak_drill' ? 'weak_drill' : Number(examIdRaw) || 1;
  return {
    id: String(data.id ?? ''),
    examId: parsedExamId,
    examTitle: String(data.examTitle ?? ''),
    mode:
      data.mode === 'mock' || data.mode === 'weak_drill'
        ? data.mode
        : 'practice',
    studentName: String(data.studentName ?? ''),
    studentSchool: String(data.studentSchool ?? ''),
    startedAt: String(data.startedAt ?? ''),
    completedAt: String(data.completedAt ?? ''),
    durationSeconds: Number(data.durationSeconds ?? 0),
    timeLimitSeconds:
      typeof data.timeLimitSeconds === 'number' ? data.timeLimitSeconds : null,
    timedOut: Boolean(data.timedOut),
    score: data.score as ExamAttempt['score'],
    answers: Array.isArray(data.answers)
      ? (data.answers as ExamAttempt['answers'])
      : [],
  };
}

async function ensureStudentUserProfile(
  profileId: string,
  acc: ProvisionedStudentAccount,
  emailFallback: string
): Promise<UserAccountDoc> {
  const existingSnap = await getDoc(doc(db, 'users', profileId));
  const fallbackAnchorYear =
    typeof acc.gradeBaseYear === 'number'
      ? acc.gradeBaseYear
      : getSchoolYearStartYear(new Date(acc.createdAt || Date.now()));

  if (existingSnap.exists()) {
    const mapped = mapUserProfile(
      profileId,
      existingSnap.data() as Record<string, unknown>
    );
    return {
      ...mapped,
      phone: mapped.phone || acc.phone || '',
      grade: acc.grade || mapped.grade,
      gradeBaseYear: acc.gradeBaseYear ?? mapped.gradeBaseYear ?? fallbackAnchorYear,
      classId: acc.classId ?? mapped.classId ?? '',
      classCode: acc.classCode ?? mapped.classCode ?? '',
      preferredSubject:
        acc.preferredSubject ?? mapped.preferredSubject ?? getSubjectByGrade(acc.grade || mapped.grade),
    };
  }

  const newUserDoc: UserAccountDoc = {
    uid: profileId,
    email: normalizeEmail(emailFallback || acc.email),
    phone: normalizePhone(acc.phone),
    displayName: acc.fullName,
    school: acc.school,
    grade: acc.grade,
    ...(typeof acc.gradeBaseYear === 'number'
      ? { gradeBaseYear: acc.gradeBaseYear }
      : {}),
    targetAward: acc.targetAward || 'Huy chương Vàng HKICO',
    studentCode: acc.studentCode,
    accountId: acc.id,
    classId: acc.classId ?? '',
    classCode: acc.classCode ?? '',
    preferredSubject: acc.preferredSubject ?? getSubjectByGrade(acc.grade),
    avatarId: normalizeAvatarId(acc.avatarId ?? pickDefaultAvatarId(acc.studentCode)),
    role: 'student',
    status: 'active',
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
  };

  await setDoc(doc(db, 'users', profileId), {
    ...newUserDoc,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return {
    ...newUserDoc,
    gradeBaseYear: acc.gradeBaseYear ?? fallbackAnchorYear,
  };
}

export async function resolveAuthenticatedAccount(
  firebaseUser: User
): Promise<AccountResolutionResult> {
  const uid = firebaseUser.uid;

  // Anonymous Auth sessions are used strictly for Student Code + Password login
  if (firebaseUser.isAnonymous) {
    let sessionSnap;
    try {
      sessionSnap = await getDoc(doc(db, 'student_sessions', uid));
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `student_sessions/${uid}`);
    }

    if (!sessionSnap.exists()) {
      return { state: 'signed_out' };
    }

    const sessionData = sessionSnap.data() as Record<string, unknown>;
    const accountId = String(sessionData.accountId ?? '');
    const sessionVer = Number(sessionData.credentialVersion ?? 1);
    if (!accountId) {
      return { state: 'signed_out' };
    }

    let accSnap;
    try {
      accSnap = await getDoc(doc(db, 'student_accounts', accountId));
    } catch {
      return {
        state: 'signed_out',
        reasonVi:
          'Phiên đăng nhập không còn hiệu lực (tài khoản có thể đã bị khóa hoặc đổi mật khẩu). Vui lòng đăng nhập lại.',
      };
    }

    if (!accSnap.exists()) {
      return { state: 'signed_out' };
    }

    const acc = mapStudentAccount(
      accSnap.id,
      accSnap.data() as Record<string, unknown>
    );
    if (acc.status === 'suspended') {
      return { state: 'suspended' };
    }
    if (acc.credentialVersion !== sessionVer) {
      return {
        state: 'signed_out',
        reasonVi:
          'Mật khẩu của bạn đã được Quản trị viên cập nhật. Vui lòng đăng nhập lại bằng mật khẩu mới.',
      };
    }

    try {
      const userDoc = await ensureStudentUserProfile(acc.id, acc, acc.email);
      if (userDoc.status === 'suspended') {
        return { state: 'suspended' };
      }
      return { state: 'ready', userDoc };
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${acc.id}`);
    }
  }

  // Verified Google Sign-In flow: strictly restricted to the single Admin email (nluan5517@gmail.com)
  const email = normalizeEmail(firebaseUser.email);
  if (!firebaseUser.emailVerified || !isBootstrappedAdminEmail(email)) {
    return {
      state: 'signed_out',
      reasonVi: email
        ? `Tài khoản Google "${email}" không có quyền truy cập. Đăng nhập Google chỉ dành riêng cho Quản trị viên duy nhất (nluan5517@gmail.com); học sinh vui lòng đăng nhập bằng Mã học sinh và mật khẩu.`
        : 'Đăng nhập Google chỉ dành riêng cho Quản trị viên duy nhất (nluan5517@gmail.com).',
    };
  }

  // Admin profile lookup / creation under Google UID
  let directUserSnap;
  try {
    directUserSnap = await getDoc(doc(db, 'users', uid));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${uid}`);
  }

  if (directUserSnap.exists()) {
    const userDoc = mapUserProfile(
      uid,
      directUserSnap.data() as Record<string, unknown>
    );
    return {
      state: 'ready',
      userDoc: { ...userDoc, role: 'admin', status: 'active' },
    };
  }

  const adminProfile: UserAccountDoc = {
    uid,
    email,
    displayName:
      (firebaseUser.displayName ?? 'Quản trị viên HKICO')
        .trim()
        .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Quản trị viên HKICO',
    school: 'Ban tổ chức HKICO Arena',
    grade: 'Quản trị viên',
    targetAward: 'Quản lý lớp học, thí sinh & Đề thi',
    studentCode: 'ADMIN',
    accountId: 'ADMIN',
    classId: '',
    classCode: '',
    preferredSubject: 'blockly',
    avatarId: 'trophy',
    role: 'admin',
    status: 'active',
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
  };
  try {
    await setDoc(doc(db, 'users', uid), {
      ...adminProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
  }
  return { state: 'ready', userDoc: adminProfile };
}

export async function signInWithStudentCodeAndPassword(
  rawCode: string,
  rawPassword: string
): Promise<
  | { ok: true; userDoc: UserAccountDoc }
  | { ok: false; errorVi: string; providerDisabled?: boolean }
> {
  const code = normalizeStudentCode(rawCode);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(code)) {
    return {
      ok: false,
      errorVi: 'Mã học sinh không hợp lệ. Vui lòng kiểm tra lại mã do giáo viên cấp.',
    };
  }
  const pwCheck = validateStudentPassword(rawPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu (tối thiểu 4 ký tự).' };
  }

  let currentUser = auth.currentUser;
  if (!currentUser || !currentUser.isAnonymous) {
    try {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
    } catch (error) {
      const errCode = (error as { code?: string })?.code ?? '';
      if (
        errCode === 'auth/admin-restricted-operation' ||
        errCode === 'auth/operation-not-allowed'
      ) {
        return {
          ok: false,
          providerDisabled: true,
          errorVi:
            'Đăng nhập ẩn danh (Anonymous Auth) chưa được bật trên Firebase Console cho dự án này. Quản trị viên cần bật Anonymous trong Firebase Authentication -> Sign-in method.',
        };
      }
      return {
        ok: false,
        errorVi:
          error instanceof Error
            ? `Không thể khởi tạo phiên đăng nhập: ${error.message}`
            : 'Không thể khởi tạo phiên đăng nhập.',
      };
    }
  }

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'account_codes', code));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `account_codes/${code}`);
  }

  if (!codeSnap.exists()) {
    return {
      ok: false,
      errorVi: `Không tìm thấy mã học sinh "${code}". Vui lòng kiểm tra lại với giáo viên.`,
    };
  }

  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.status === 'suspended') {
    return {
      ok: false,
      errorVi: 'Tài khoản này hiện đang bị Quản trị viên tạm khóa.',
    };
  }

  const accountId = String(codeData.accountId ?? '');
  const credentialVersion =
    typeof codeData.credentialVersion === 'number'
      ? codeData.credentialVersion
      : 1;
  if (!accountId) {
    return { ok: false, errorVi: 'Dữ liệu tài khoản không hợp lệ.' };
  }

  const proofKey = await computeStudentProofKey(code, pwCheck.password);

  const sessionRef = doc(db, 'student_sessions', currentUser.uid);
  // Clear any stale session doc (e.g. after Admin password reset or switching student code)
  // so setDoc always executes as a clean create with fresh serverTimestamp().
  try {
    await deleteDoc(sessionRef);
  } catch {
    // Ignore if document does not exist
  }

  try {
    await setDoc(sessionRef, {
      authUid: currentUser.uid,
      studentCode: code,
      accountId,
      proofKey,
      credentialVersion,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    return {
      ok: false,
      errorVi:
        'Mã học sinh hoặc mật khẩu không đúng (hoặc tài khoản chưa được thiết lập mật khẩu).',
    };
  }

  let accSnap;
  try {
    accSnap = await getDoc(doc(db, 'student_accounts', accountId));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `student_accounts/${accountId}`);
  }

  if (!accSnap.exists()) {
    return { ok: false, errorVi: 'Không tìm thấy hồ sơ học sinh.' };
  }

  const acc = mapStudentAccount(
    accSnap.id,
    accSnap.data() as Record<string, unknown>
  );

  try {
    const userDoc = await ensureStudentUserProfile(acc.id, acc, acc.email);
    return { ok: true, userDoc };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${acc.id}`);
  }
}

export function subscribeUserAttempts(
  profileId: string,
  onData: (attempts: ExamAttempt[]) => void
): () => void {
  const path = `users/${profileId}/attempts`;
  const q = query(collection(db, path), orderBy('completedAt', 'desc'));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapAttemptDoc(d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeActiveSession(
  profileId: string,
  onData: (session: ActiveExamSession | null) => void
): () => void {
  const path = `users/${profileId}/active_session/current`;
  return onSnapshot(
    doc(db, 'users', profileId, 'active_session', 'current'),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data() as Record<string, unknown>;
      const examIdRaw = String(d.examIdKey ?? 'weak_drill');
      const examId =
        examIdRaw === 'weak_drill' ? 'weak_drill' : Number(examIdRaw) || 1;
      onData({
        examId,
        examTitle: String(d.examTitle ?? ''),
        mode:
          d.mode === 'mock' || d.mode === 'weak_drill' ? d.mode : 'practice',
        questionIds: Array.isArray(d.questionIds)
          ? (d.questionIds as string[])
          : [],
        currentIndex: Number(d.currentIndex ?? 0),
        answers: (d.answers ?? {}) as ActiveExamSession['answers'],
        checkedInPractice: (d.checkedInPractice ??
          {}) as ActiveExamSession['checkedInPractice'],
        flaggedIds: Array.isArray(d.flaggedIds)
          ? (d.flaggedIds as string[])
          : [],
        startedAt: String(d.startedAt ?? ''),
        remainingSeconds:
          typeof d.remainingSeconds === 'number' ? d.remainingSeconds : null,
        totalLimitSeconds:
          typeof d.totalLimitSeconds === 'number' ? d.totalLimitSeconds : null,
      });
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function saveActiveSessionToCloud(
  profileId: string,
  session: ActiveExamSession
): Promise<void> {
  const path = `users/${profileId}/active_session/current`;
  const payload = {
    ...buildFirestoreSessionFields(profileId, session),
    updatedAt: serverTimestamp(),
  };
  try {
    await setDoc(doc(db, 'users', profileId, 'active_session', 'current'), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function clearActiveSessionFromCloud(profileId: string): Promise<void> {
  const path = `users/${profileId}/active_session/current`;
  try {
    await deleteDoc(doc(db, 'users', profileId, 'active_session', 'current'));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveCompletedAttemptToCloud(
  profileId: string,
  attempt: ExamAttempt,
  avatarId?: AvatarId
): Promise<void> {
  const attemptFields = buildFirestoreAttemptFields(profileId, attempt);
  const attemptRef = doc(db, 'users', profileId, 'attempts', attemptFields.id);
  const path = `users/${profileId}/attempts/${attemptFields.id}`;

  try {
    const batch = writeBatch(db);
    batch.set(attemptRef, {
      ...attemptFields,
      createdAt: serverTimestamp(),
    });

    if (typeof attempt.examId === 'number') {
      const lbRef = doc(db, 'leaderboard', attemptFields.id);
      batch.set(lbRef, {
        id: attemptFields.id,
        userId: profileId,
        studentName: attemptFields.studentName,
        school: attemptFields.studentSchool,
        avatarId: normalizeAvatarId(
          avatarId ?? pickDefaultAvatarId(attemptFields.studentName)
        ),
        subject: getSubjectByExamId(attempt.examId),
        examId: attempt.examId,
        examTitle: attemptFields.examTitle,
        mode: attempt.mode,
        score: Math.max(0, Math.min(500, Math.round(attempt.score.finalScore))),
        maxScore: Math.max(1, Math.min(500, Math.round(attempt.score.maxScore))),
        accuracyPercent: Math.max(
          0,
          Math.min(100, Math.round(attempt.score.accuracyPercent))
        ),
        durationSeconds: attemptFields.durationSeconds,
        completedAt: attemptFields.completedAt,
        createdAt: serverTimestamp(),
      });
    }

    batch.delete(doc(db, 'users', profileId, 'active_session', 'current'));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteUserAttemptFromCloud(
  profileId: string,
  attemptId: string
): Promise<void> {
  const safeId = sanitizeId(attemptId);
  const path = `users/${profileId}/attempts/${safeId}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'users', profileId, 'attempts', safeId));
    batch.delete(doc(db, 'leaderboard', safeId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function updateUserPreferencesInCloud(
  profileId: string,
  patch: {
    displayName: string;
    phone?: string;
    school: string;
    grade?: string;
    targetAward: string;
    avatarId?: AvatarId;
    preferredSubject?: CourseSubject;
    reminderSettings: ReminderSettings;
  }
): Promise<void> {
  const path = `users/${profileId}`;
  try {
    await updateDoc(doc(db, 'users', profileId), {
      displayName:
        patch.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
        'Thí sinh HKICO',
      ...(patch.phone !== undefined ? { phone: normalizePhone(patch.phone) } : {}),
      school:
        patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength) ||
        'Trường học',
      ...(patch.grade !== undefined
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
      ...(patch.preferredSubject !== undefined
        ? { preferredSubject: normalizeSubject(patch.preferredSubject) }
        : {}),
      reminderSettings: sanitizeReminderSettings(patch.reminderSettings),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeLeaderboardFromCloud(
  currentProfileId: string,
  onData: (entries: LeaderboardEntry[]) => void
): () => void {
  const path = 'leaderboard';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const items: LeaderboardEntry[] = snap.docs.map((d) => {
        const data = d.data() as Record<string, unknown>;
        const studentName = String(data.studentName ?? '');
        const examId = Number(data.examId ?? 1);
        return {
          id: String(data.id ?? d.id),
          studentName,
          school: String(data.school ?? ''),
          avatarId: normalizeAvatarId(
            data.avatarId ?? pickDefaultAvatarId(studentName || d.id)
          ),
          subject: data.subject
            ? normalizeSubject(data.subject)
            : getSubjectByExamId(examId),
          examId,
          examTitle: String(data.examTitle ?? ''),
          mode:
            data.mode === 'mock' || data.mode === 'weak_drill'
              ? data.mode
              : 'practice',
          score: Number(data.score ?? 0),
          maxScore: Number(data.maxScore ?? 100),
          accuracyPercent: Number(data.accuracyPercent ?? 0),
          durationSeconds: Number(data.durationSeconds ?? 0),
          completedAt: String(data.completedAt ?? ''),
          isCurrentUser: data.userId === currentProfileId,
          isAppParticipant: true,
        };
      });
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

// --- Classroom Subscription & Admin Classroom Services ---

export function subscribeAllClasses(
  onData: (classes: ClassGroup[]) => void
): () => void {
  const path = 'classes';
  const q = query(collection(db, path), orderBy('classCode', 'asc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapClassGroup(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeClassMembers(
  classId: string,
  onData: (members: ClassMember[]) => void
): () => void {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) {
    onData([]);
    return () => {};
  }
  const path = `classes/${safeClassId}/members`;
  const q = query(
    collection(db, path),
    where('classId', '==', safeClassId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapClassMember(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeMyClassDetails(
  classId: string | undefined,
  onClass: (cls: ClassGroup | null) => void,
  onMembers: (members: ClassMember[]) => void
): () => void {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) {
    onClass(null);
    onMembers([]);
    return () => {};
  }

  const classPath = `classes/${safeClassId}`;
  const unsubClass = onSnapshot(
    doc(db, 'classes', safeClassId),
    (snap) => {
      if (!snap.exists()) {
        onClass(null);
        return;
      }
      onClass(mapClassGroup(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, classPath);
    }
  );

  const membersPath = `classes/${safeClassId}/members`;
  const membersQ = query(
    collection(db, membersPath),
    where('classId', '==', safeClassId)
  );
  const unsubMembers = onSnapshot(
    membersQ,
    (snap) => {
      const items = snap.docs
        .map((d) => mapClassMember(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'));
      onMembers(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, membersPath);
    }
  );

  return () => {
    unsubClass();
    unsubMembers();
  };
}

export async function adminSaveClassGroup(
  adminUid: string,
  draft: ClassGroupDraftInput,
  options?: { isEdit?: boolean; status?: 'active' | 'archived' }
): Promise<{ ok: true; classId: string; classCode: string } | { ok: false; errorVi: string }> {
  const validation = validateClassGroupInput(draft);
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu lớp học không hợp lệ.' };
  }

  const clean = validation.sanitized;
  const classRef = doc(db, 'classes', clean.classId);
  const path = `classes/${clean.classId}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(classRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    if (!options?.isEdit) {
      return {
        ok: false,
        errorVi: `Mã lớp "${clean.classCode}" đã tồn tại. Vui lòng chọn mã lớp khác hoặc bấm Chỉnh sửa lớp này.`,
      };
    }

    try {
      await updateDoc(classRef, {
        className: clean.className,
        subject: clean.subject,
        teacherName: clean.teacherName,
        teacherEmail: clean.teacherEmail,
        schedule: clean.schedule,
        description: clean.description,
        status: options.status ?? 'active',
        updatedAt: serverTimestamp(),
      });
      return { ok: true, classId: clean.classId, classCode: clean.classCode };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  try {
    await setDoc(classRef, {
      id: clean.classId,
      classCode: clean.classCode,
      className: clean.className,
      subject: clean.subject,
      teacherName: clean.teacherName,
      teacherEmail: clean.teacherEmail,
      schedule: clean.schedule,
      description: clean.description,
      status: options?.status ?? 'active',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, classId: clean.classId, classCode: clean.classCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function adminDeleteClassGroup(classId: string): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;

  const path = `classes/${safeClassId}`;
  try {
    const membersSnap = await getDocs(
      query(
        collection(db, 'classes', safeClassId, 'members'),
        where('classId', '==', safeClassId)
      )
    );
    const accSnap = await getDocs(
      query(collection(db, 'student_accounts'), where('classId', '==', safeClassId))
    );

    const accById = new Map<string, ProvisionedStudentAccount>();
    for (const d of accSnap.docs) {
      accById.set(d.id, mapStudentAccount(d.id, d.data() as Record<string, unknown>));
    }

    const existingUserProfileIds = new Set<string>();
    for (const acc of accById.values()) {
      const candidateIds = Array.from(
        new Set([acc.id, acc.claimedUid].filter((v): v is string => Boolean(v)))
      );
      for (const pid of candidateIds) {
        const uSnap = await getDoc(doc(db, 'users', pid));
        if (uSnap.exists()) {
          existingUserProfileIds.add(pid);
        }
      }
    }

    const batch = writeBatch(db);
    for (const mDoc of membersSnap.docs) {
      batch.delete(mDoc.ref);
    }
    for (const acc of accById.values()) {
      batch.update(doc(db, 'student_accounts', acc.id), {
        classId: '',
        classCode: '',
        updatedAt: serverTimestamp(),
      });
    }
    for (const pid of existingUserProfileIds) {
      batch.update(doc(db, 'users', pid), {
        classId: '',
        classCode: '',
        updatedAt: serverTimestamp(),
      });
    }
    batch.delete(doc(db, 'classes', safeClassId));
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminAssignStudentsToClass(
  classGroup: ClassGroup,
  accountsToAssign: ProvisionedStudentAccount[]
): Promise<{ assignedCount: number }> {
  if (accountsToAssign.length === 0) {
    return { assignedCount: 0 };
  }

  const safeClassId = normalizeClassCode(classGroup.classCode || classGroup.id);
  const path = `classes/${safeClassId}/members`;
  const CHUNK_SIZE = 80;
  let assignedCount = 0;

  try {
    for (let start = 0; start < accountsToAssign.length; start += CHUNK_SIZE) {
      const chunk = accountsToAssign.slice(start, start + CHUNK_SIZE);
      const existingProfileIdsMap = new Map<string, string[]>();

      for (const acc of chunk) {
        const pids = Array.from(
          new Set([acc.id, acc.claimedUid].filter((v): v is string => Boolean(v)))
        );
        const found: string[] = [];
        for (const pid of pids) {
          const snap = await getDoc(doc(db, 'users', pid));
          if (snap.exists()) found.push(pid);
        }
        existingProfileIdsMap.set(acc.id, found);
      }

      const batch = writeBatch(db);
      for (const acc of chunk) {
        if (acc.classId && acc.classId !== safeClassId) {
          batch.delete(doc(db, 'classes', acc.classId, 'members', acc.id));
        }

        batch.update(doc(db, 'student_accounts', acc.id), {
          classId: safeClassId,
          classCode: classGroup.classCode,
          preferredSubject: classGroup.subject,
          updatedAt: serverTimestamp(),
        });

        for (const pid of existingProfileIdsMap.get(acc.id) ?? []) {
          batch.update(doc(db, 'users', pid), {
            classId: safeClassId,
            classCode: classGroup.classCode,
            preferredSubject: classGroup.subject,
            updatedAt: serverTimestamp(),
          });
        }

        batch.set(doc(db, 'classes', safeClassId, 'members', acc.id), {
          accountId: acc.id,
          studentCode: acc.studentCode,
          fullName: acc.fullName,
          school: acc.school,
          grade: acc.grade,
          gradeBaseYear:
            acc.gradeBaseYear ??
            getSchoolYearStartYear(new Date(acc.createdAt || Date.now())),
          avatarId: normalizeAvatarId(
            acc.avatarId ?? pickDefaultAvatarId(acc.studentCode)
          ),
          classId: safeClassId,
          classCode: classGroup.classCode,
          joinedAt: serverTimestamp(),
        });
        assignedCount += 1;
      }

      await batch.commit();
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return { assignedCount };
}

export async function adminRemoveStudentFromClass(
  classId: string,
  account: Pick<
    ProvisionedStudentAccount,
    'id' | 'claimedUid' | 'classId'
  >
): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;
  const path = `classes/${safeClassId}/members/${account.id}`;

  try {
    const pids = Array.from(
      new Set([account.id, account.claimedUid].filter((v): v is string => Boolean(v)))
    );
    const existingPids: string[] = [];
    for (const pid of pids) {
      const snap = await getDoc(doc(db, 'users', pid));
      if (snap.exists()) existingPids.push(pid);
    }

    const batch = writeBatch(db);
    batch.delete(doc(db, 'classes', safeClassId, 'members', account.id));
    batch.update(doc(db, 'student_accounts', account.id), {
      classId: '',
      classCode: '',
      updatedAt: serverTimestamp(),
    });
    for (const pid of existingPids) {
      batch.update(doc(db, 'users', pid), {
        classId: '',
        classCode: '',
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Student Account Services ---

export function subscribeAllStudentAccounts(
  onData: (accounts: ProvisionedStudentAccount[]) => void
): () => void {
  const path = 'student_accounts';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapStudentAccount(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllUserProfiles(
  onData: (users: UserAccountDoc[]) => void
): () => void {
  const path = 'users';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapUserProfile(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function adminProvisionStudentAccount(
  adminUid: string,
  draft: StudentAccountDraftInput
): Promise<
  | { ok: true; accountId: string; studentCode: string; password: string }
  | { ok: false; errorVi: string }
> {
  const passwordInput =
    draft.password && draft.password.trim().length > 0
      ? draft.password
      : DEFAULT_STUDENT_PASSWORD;

  const validation = validateStudentAccountInput(
    { ...draft, password: passwordInput },
    { requirePassword: true }
  );
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu không hợp lệ.' };
  }

  const clean = validation.sanitized;
  const finalPassword = clean.password ?? passwordInput;

  // Verify studentCode doesn't already exist
  let existingCodeSnap;
  try {
    existingCodeSnap = await getDoc(doc(db, 'account_codes', clean.studentCode));
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `account_codes/${clean.studentCode}`);
  }
  if (existingCodeSnap.exists()) {
    return {
      ok: false,
      errorVi: `Mã học sinh "${clean.studentCode}" đã tồn tại. Vui lòng chọn mã khác.`,
    };
  }

  // Verify target class exists if classId is specified
  let targetClass: ClassGroup | null = null;
  if (clean.classId) {
    try {
      const classSnap = await getDoc(doc(db, 'classes', clean.classId));
      if (!classSnap.exists()) {
        return {
          ok: false,
          errorVi: `Không tìm thấy lớp học có mã "${clean.classCode}". Vui lòng tạo lớp trước khi gán học sinh.`,
        };
      }
      targetClass = mapClassGroup(
        classSnap.id,
        classSnap.data() as Record<string, unknown>
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `classes/${clean.classId}`);
    }
  }

  // Verify email isn't duplicated if provided
  if (clean.email) {
    try {
      const dupEmail = await getDocs(
        query(collection(db, 'student_accounts'), where('email', '==', clean.email))
      );
      if (!dupEmail.empty) {
        return {
          ok: false,
          errorVi: `Email "${clean.email}" đã được cấp tài khoản trước đó.`,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'student_accounts');
    }
  }

  const proofKey = await computeStudentProofKey(clean.studentCode, finalPassword);
  const verifierHash = await computeVerifierHashBase64(proofKey);
  const defaultAvatarId = pickDefaultAvatarId(clean.studentCode);
  const preferredSubject = targetClass
    ? targetClass.subject
    : clean.preferredSubject ?? getSubjectByGrade(clean.grade);

  const accountId = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const gradeBaseYear = getSchoolYearStartYear();
  const path = `student_accounts/${accountId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'student_accounts', accountId), {
      id: accountId,
      studentCode: clean.studentCode,
      email: clean.email,
      phone: clean.phone,
      fullName: clean.fullName,
      school: clean.school,
      grade: clean.grade,
      gradeBaseYear,
      targetAward: clean.targetAward,
      notes: clean.notes,
      classId: clean.classId,
      classCode: clean.classCode,
      preferredSubject,
      avatarId: defaultAvatarId,
      status: 'active',
      credentialVersion: 1,
      hasPassword: true,
      claimedUid: null,
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'account_codes', clean.studentCode), {
      code: clean.studentCode,
      accountId,
      status: 'active',
      credentialVersion: 1,
      claimedUid: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'student_credentials', clean.studentCode), {
      code: clean.studentCode,
      accountId,
      verifierHash,
      credentialVersion: 1,
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
    if (clean.classId && targetClass) {
      batch.set(doc(db, 'classes', clean.classId, 'members', accountId), {
        accountId,
        studentCode: clean.studentCode,
        fullName: clean.fullName,
        school: clean.school,
        grade: clean.grade,
        gradeBaseYear,
        avatarId: defaultAvatarId,
        classId: clean.classId,
        classCode: targetClass.classCode,
        joinedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    ok: true,
    accountId,
    studentCode: clean.studentCode,
    password: finalPassword,
  };
}

export async function adminBatchProvisionStudentAccounts(
  adminUid: string,
  items: Array<{
    studentCode: string;
    fullName: string;
    password: string;
    email: string;
    phone?: string;
    school: string;
    grade: string;
    classCode?: string;
    targetAward: string;
    notes: string;
  }>
): Promise<{
  created: Array<{
    accountId: string;
    studentCode: string;
    fullName: string;
    password: string;
    school: string;
    grade: string;
    classCode: string;
    email: string;
    phone?: string;
    targetAward: string;
    notes: string;
  }>;
  skipped: Array<{ studentCode: string; fullName: string; reasonVi: string }>;
}> {
  const created: Array<{
    accountId: string;
    studentCode: string;
    fullName: string;
    password: string;
    school: string;
    grade: string;
    classCode: string;
    email: string;
    phone?: string;
    targetAward: string;
    notes: string;
  }> = [];
  const skipped: Array<{ studentCode: string; fullName: string; reasonVi: string }> = [];

  // Preload existing classrooms so Excel classCode assignment stays consistent with /classes/{classId}
  const classMap = new Map<string, ClassGroup>();
  try {
    const classSnap = await getDocs(collection(db, 'classes'));
    for (const d of classSnap.docs) {
      const mapped = mapClassGroup(d.id, d.data() as Record<string, unknown>);
      classMap.set(mapped.id, mapped);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classes');
  }

  // Process in chunks of 80 students (up to 320 writes per batch, under Firestore's 500 write limit)
  const CHUNK_SIZE = 80;
  for (let start = 0; start < items.length; start += CHUNK_SIZE) {
    const chunk = items.slice(start, start + CHUNK_SIZE);
    const batch = writeBatch(db);
    let batchCount = 0;

    for (let idx = 0; idx < chunk.length; idx += 1) {
      const item = chunk[idx];
      const itemWithDefaultPassword = {
        ...item,
        password:
          item.password && item.password.trim().length >= BLUEPRINT_LIMITS.passwordMinLength
            ? item.password
            : DEFAULT_STUDENT_PASSWORD,
      };
      const validation = validateStudentAccountInput(itemWithDefaultPassword, {
        requirePassword: true,
      });
      if (!validation.valid || !validation.sanitized || !validation.sanitized.password) {
        skipped.push({
          studentCode: item.studentCode,
          fullName: item.fullName,
          reasonVi: validation.errorVi ?? 'Dữ liệu không hợp lệ.',
        });
        continue;
      }

      const clean = validation.sanitized;
      const targetClass = clean.classId ? classMap.get(clean.classId) : undefined;
      if (clean.classId && !targetClass) {
        skipped.push({
          studentCode: clean.studentCode,
          fullName: clean.fullName,
          reasonVi: `Mã lớp "${clean.classCode}" chưa được tạo. Vui lòng tạo lớp trước khi nhập.`,
        });
        continue;
      }

      const password = clean.password!;
      const proofKey = await computeStudentProofKey(clean.studentCode, password);
      const verifierHash = await computeVerifierHashBase64(proofKey);
      const defaultAvatarId = pickDefaultAvatarId(clean.studentCode);
      const preferredSubject = targetClass
        ? targetClass.subject
        : getSubjectByGrade(clean.grade);

      const accountId = `acc_${Date.now()}_${start + idx}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const gradeBaseYear = getSchoolYearStartYear();

      batch.set(doc(db, 'student_accounts', accountId), {
        id: accountId,
        studentCode: clean.studentCode,
        email: clean.email,
        phone: clean.phone,
        fullName: clean.fullName,
        school: clean.school,
        grade: clean.grade,
        gradeBaseYear,
        targetAward: clean.targetAward,
        notes: clean.notes,
        classId: clean.classId,
        classCode: clean.classCode,
        preferredSubject,
        avatarId: defaultAvatarId,
        status: 'active',
        credentialVersion: 1,
        hasPassword: true,
        claimedUid: null,
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'account_codes', clean.studentCode), {
        code: clean.studentCode,
        accountId,
        status: 'active',
        credentialVersion: 1,
        claimedUid: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch.set(doc(db, 'student_credentials', clean.studentCode), {
        code: clean.studentCode,
        accountId,
        verifierHash,
        credentialVersion: 1,
        updatedByUid: adminUid,
        updatedAt: serverTimestamp(),
      });

      if (clean.classId && targetClass) {
        batch.set(doc(db, 'classes', clean.classId, 'members', accountId), {
          accountId,
          studentCode: clean.studentCode,
          fullName: clean.fullName,
          school: clean.school,
          grade: clean.grade,
          gradeBaseYear,
          avatarId: defaultAvatarId,
          classId: clean.classId,
          classCode: targetClass.classCode,
          joinedAt: serverTimestamp(),
        });
      }

      created.push({
        accountId,
        studentCode: clean.studentCode,
        fullName: clean.fullName,
        password,
        school: clean.school,
        grade: clean.grade,
        classCode: clean.classCode,
        email: clean.email,
        phone: clean.phone,
        targetAward: clean.targetAward,
        notes: clean.notes,
      });
      batchCount += 1;
    }

    if (batchCount > 0) {
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'student_accounts/batch');
      }
    }
  }

  return { created, skipped };
}

export async function adminSetOrResetStudentPassword(
  adminUid: string,
  account: ProvisionedStudentAccount,
  rawNewPassword: string
): Promise<{ ok: true; newPassword: string; credentialVersion: number } | { ok: false; errorVi: string }> {
  const pwCheck = validateStudentPassword(rawNewPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: pwCheck.errorVi ?? 'Mật khẩu không hợp lệ.' };
  }

  const nextVersion = (account.credentialVersion || 1) + 1;
  const proofKey = await computeStudentProofKey(account.studentCode, pwCheck.password);
  const verifierHash = await computeVerifierHashBase64(proofKey);

  const path = `student_credentials/${account.studentCode}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'student_credentials', account.studentCode), {
      code: account.studentCode,
      accountId: account.id,
      verifierHash,
      credentialVersion: nextVersion,
      updatedByUid: adminUid,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'account_codes', account.studentCode), {
      credentialVersion: nextVersion,
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'student_accounts', account.id), {
      credentialVersion: nextVersion,
      hasPassword: true,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return { ok: true, newPassword: pwCheck.password, credentialVersion: nextVersion };
}

export async function adminUpdateStudentAccount(
  account: ProvisionedStudentAccount,
  updates: {
    fullName: string;
    email: string;
    phone?: string;
    school: string;
    grade: string;
    targetAward: string;
    notes: string;
    classCode?: string;
    preferredSubject?: CourseSubject;
    status: AccountStatus;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const effectiveClassCode =
    updates.classCode !== undefined ? updates.classCode : (account.classCode ?? '');

  const validation = validateStudentAccountInput({
    studentCode: account.studentCode,
    ...updates,
    classCode: effectiveClassCode,
  });
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu không hợp lệ.' };
  }

  const clean = validation.sanitized;
  const oldClassId = normalizeClassCode(account.classId ?? '');
  const newClassId = clean.classId;
  let targetClass: ClassGroup | null = null;

  if (newClassId) {
    try {
      const classSnap = await getDoc(doc(db, 'classes', newClassId));
      if (!classSnap.exists()) {
        return {
          ok: false,
          errorVi: `Không tìm thấy lớp học có mã "${clean.classCode}". Vui lòng kiểm tra lại.`,
        };
      }
      targetClass = mapClassGroup(
        classSnap.id,
        classSnap.data() as Record<string, unknown>
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `classes/${newClassId}`);
    }
  }

  const preferredSubject = targetClass
    ? targetClass.subject
    : clean.preferredSubject ?? account.preferredSubject ?? getSubjectByGrade(clean.grade);
  const gradeBaseYear = getSchoolYearStartYear();

  const path = `student_accounts/${account.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'student_accounts', account.id), {
      email: clean.email,
      phone: clean.phone,
      fullName: clean.fullName,
      school: clean.school,
      grade: clean.grade,
      gradeBaseYear,
      targetAward: clean.targetAward,
      notes: clean.notes,
      classId: newClassId,
      classCode: targetClass ? targetClass.classCode : clean.classCode,
      preferredSubject,
      status: updates.status,
      credentialVersion: account.credentialVersion || 1,
      hasPassword: Boolean(account.hasPassword),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'account_codes', account.studentCode), {
      status: updates.status,
      credentialVersion: account.credentialVersion || 1,
      updatedAt: serverTimestamp(),
    });

    if (oldClassId && oldClassId !== newClassId) {
      batch.delete(doc(db, 'classes', oldClassId, 'members', account.id));
    }

    if (newClassId && targetClass) {
      batch.set(doc(db, 'classes', newClassId, 'members', account.id), {
        accountId: account.id,
        studentCode: account.studentCode,
        fullName: clean.fullName,
        school: clean.school,
        grade: clean.grade,
        gradeBaseYear,
        avatarId: normalizeAvatarId(
          account.avatarId ?? pickDefaultAvatarId(account.studentCode)
        ),
        classId: newClassId,
        classCode: targetClass.classCode,
        joinedAt: serverTimestamp(),
      });
    }

    const profileIdsToCheck = Array.from(
      new Set([account.id, account.claimedUid].filter((v): v is string => Boolean(v)))
    );
    for (const pid of profileIdsToCheck) {
      const snap = await getDoc(doc(db, 'users', pid));
      if (snap.exists()) {
        batch.update(doc(db, 'users', pid), {
          displayName: clean.fullName,
          phone: clean.phone,
          school: clean.school,
          grade: clean.grade,
          gradeBaseYear,
          targetAward: clean.targetAward,
          classId: newClassId,
          classCode: targetClass ? targetClass.classCode : clean.classCode,
          preferredSubject,
          status: updates.status,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return { ok: true };
}

export async function adminDeleteStudentAccount(
  account: ProvisionedStudentAccount
): Promise<void> {
  const path = `student_accounts/${account.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'student_accounts', account.id));
    batch.delete(doc(db, 'account_codes', account.studentCode));
    batch.delete(doc(db, 'student_credentials', account.studentCode));

    const oldClassId = normalizeClassCode(account.classId ?? '');
    if (oldClassId) {
      batch.delete(doc(db, 'classes', oldClassId, 'members', account.id));
    }

    const profileIds = Array.from(
      new Set([account.id, account.claimedUid].filter((v): v is string => Boolean(v)))
    );
    for (const pid of profileIds) {
      const snap = await getDoc(doc(db, 'users', pid));
      if (snap.exists()) {
        batch.update(doc(db, 'users', pid), {
          status: 'suspended',
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminLoadStudentAttempts(
  accountId: string,
  claimedUid?: string | null
): Promise<ExamAttempt[]> {
  const targetIds = Array.from(
    new Set([accountId, claimedUid].filter((v): v is string => Boolean(v)))
  );
  const allAttempts: ExamAttempt[] = [];
  const seenIds = new Set<string>();

  for (const pid of targetIds) {
    const path = `users/${pid}/attempts`;
    try {
      const snap = await getDocs(
        query(collection(db, path), orderBy('completedAt', 'desc'))
      );
      for (const d of snap.docs) {
        const mapped = mapAttemptDoc(d.data() as Record<string, unknown>);
        if (!seenIds.has(mapped.id)) {
          seenIds.add(mapped.id);
          allAttempts.push(mapped);
        }
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  }

  return allAttempts.sort((a, b) =>
    b.completedAt.localeCompare(a.completedAt)
  );
}

// --- Support Chatbot & Direct Admin Messaging Services ---

function mapSupportMessageDoc(
  id: string,
  data: Record<string, unknown>
): SupportMessage {
  return {
    id,
    profileId: String(data.profileId ?? ''),
    studentCode: String(data.studentCode ?? ''),
    studentName: String(data.studentName ?? 'Thí sinh'),
    contactEmail: String(data.contactEmail ?? ''),
    subject: String(data.subject ?? 'Hỗ trợ học tập'),
    message: String(data.message ?? ''),
    chatTranscript: String(data.chatTranscript ?? ''),
    status: data.status === 'replied' ? 'replied' : 'open',
    adminReply: String(data.adminReply ?? ''),
    repliedByEmail: String(data.repliedByEmail ?? ''),
    repliedAt: data.repliedAt ? timestampToIso(data.repliedAt) : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export interface ChatbotQuestionContext {
  questionId?: string;
  examTitle?: string;
  subject?: CourseSubject;
  questionNumber?: number;
  topicLabel?: string;
  prompt?: string;
  visualSummary?: string;
  optionsSummary?: string[];
  selectedOption?: string | null;
  correctOption?: string;
  explanationVi?: string;
  commonMistakeVi?: string;
}

export interface ChatbotStudentContext {
  name?: string;
  studentCode?: string;
  school?: string;
  grade?: string;
  classCode?: string;
  className?: string;
  teacherName?: string;
  classSchedule?: string;
  activeSubject?: CourseSubject;
  allowedSubjects?: CourseSubject[];
  isAdmin?: boolean;
  totalAttempts?: number;
  weakTopics?: string[];
  recentExamSummary?: string;
  questionContext?: ChatbotQuestionContext | null;
  completedQuestionIds?: string[];
  completedAnswersMap?: Record<string, string>;
  isSignedIn?: boolean;
}

export type ChatbotRuntimeMode = 'ai' | 'builtin_tutor';

function runBuiltInLocalTutor(
  messages: Array<Pick<SupportChatTurn, 'role' | 'text'>>,
  studentContext?: ChatbotStudentContext
): { ok: true; reply: string; mode: ChatbotRuntimeMode } {
  const latestUserText =
    [...messages].reverse().find((m) => m.role === 'user')?.text ?? '';
  const local = generateLocalTutorReply({
    userMessage: latestUserText,
    studentContext,
  });
  return { ok: true, reply: local.reply, mode: 'builtin_tutor' };
}

export async function askSupportChatbot(params: {
  messages: Array<Pick<SupportChatTurn, 'role' | 'text'>>;
  studentContext?: ChatbotStudentContext;
  signal?: AbortSignal;
}): Promise<
  { ok: true; reply: string; mode?: ChatbotRuntimeMode } | { ok: false; errorVi: string }
> {
  try {
    const res = await fetch('/api/support-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: params.signal,
      body: JSON.stringify({
        messages: params.messages,
        studentContext: params.studentContext,
      }),
    });

    // Static deployments (e.g., Firebase Hosting / GitHub Pages) have no Express /api route
    const contentType = res.headers.get('content-type') ?? '';
    if (res.status === 404 || res.status === 405 || !contentType.includes('application/json')) {
      return runBuiltInLocalTutor(params.messages, params.studentContext);
    }

    const data = (await res.json()) as {
      reply?: string;
      error?: string;
      mode?: ChatbotRuntimeMode;
    };
    if (!res.ok || !data.reply) {
      return {
        ok: false,
        errorVi:
          data.error ??
          'Không thể nhận phản hồi từ Trợ lý Học tập. Bạn hãy nhắn trực tiếp cho Admin hoặc gửi email về nluan5517@gmail.com.',
      };
    }
    return { ok: true, reply: data.reply, mode: data.mode ?? 'ai' };
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return { ok: false, errorVi: 'Đã dừng câu trả lời.' };
    }
    // Network unreachable to backend endpoint -> fall back seamlessly to built-in HKICO tutor
    return runBuiltInLocalTutor(params.messages, params.studentContext);
  }
}

export async function streamSupportChatbot(params: {
  messages: Array<Pick<SupportChatTurn, 'role' | 'text'>>;
  studentContext?: ChatbotStudentContext;
  onChunk: (accumulatedText: string) => void;
  onModeDetected?: (mode: ChatbotRuntimeMode) => void;
  signal?: AbortSignal;
}): Promise<
  { ok: true; reply: string; mode?: ChatbotRuntimeMode } | { ok: false; errorVi: string }
> {
  try {
    const res = await fetch('/api/support-chat/stream', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: params.signal,
      body: JSON.stringify({
        messages: params.messages,
        studentContext: params.studentContext,
      }),
    });

    if (!res.ok) {
      const fallback = await askSupportChatbot({
        messages: params.messages,
        studentContext: params.studentContext,
        signal: params.signal,
      });
      if (fallback.ok) {
        if (fallback.mode) params.onModeDetected?.(fallback.mode);
        params.onChunk(fallback.reply);
      }
      return fallback;
    }

    const contentType = res.headers.get('content-type') ?? '';
    if (!contentType.includes('text/event-stream') || !res.body) {
      if (!contentType.includes('application/json')) {
        const local = runBuiltInLocalTutor(params.messages, params.studentContext);
        params.onModeDetected?.('builtin_tutor');
        params.onChunk(local.reply);
        return local;
      }
      const data = (await res.json()) as {
        reply?: string;
        error?: string;
        mode?: ChatbotRuntimeMode;
      };
      if (data.reply) {
        if (data.mode) params.onModeDetected?.(data.mode);
        params.onChunk(data.reply);
        return { ok: true, reply: data.reply, mode: data.mode ?? 'ai' };
      }
      return {
        ok: false,
        errorVi:
          data.error ??
          'Không thể nhận phản hồi từ Trợ lý Học tập. Bạn hãy nhắn trực tiếp cho Admin hoặc gửi email về nluan5517@gmail.com.',
      };
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let accumulated = '';
    let detectedMode: ChatbotRuntimeMode = 'ai';

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';

      for (const rawEvent of events) {
        const lines = rawEvent.split('\n');
        for (const line of lines) {
          if (!line.startsWith('data:')) continue;
          const payloadStr = line.slice(5).trim();
          if (!payloadStr) continue;
          try {
            const parsed = JSON.parse(payloadStr) as {
              chunk?: string;
              replace?: string;
              done?: boolean;
              error?: string;
              mode?: ChatbotRuntimeMode;
            };
            if (parsed.mode) {
              detectedMode = parsed.mode;
              params.onModeDetected?.(parsed.mode);
            }
            if (parsed.error) {
              return { ok: false, errorVi: parsed.error };
            }
            if (typeof parsed.replace === 'string') {
              accumulated = parsed.replace;
              params.onChunk(accumulated);
            } else if (parsed.chunk) {
              accumulated += parsed.chunk;
              params.onChunk(accumulated);
            }
          } catch {
            // Ignore malformed chunk framing
          }
        }
      }
    }

    const finalText = accumulated.trim();
    if (!finalText) {
      return {
        ok: false,
        errorVi:
          'Trợ lý chưa tạo được phản hồi. Bạn hãy thử hỏi lại hoặc chuyển sang nhắn trực tiếp Admin.',
      };
    }
    return { ok: true, reply: finalText, mode: detectedMode };
  } catch (err) {
    if ((err as { name?: string })?.name === 'AbortError') {
      return { ok: false, errorVi: 'Đã dừng câu trả lời.' };
    }
    const local = runBuiltInLocalTutor(params.messages, params.studentContext);
    params.onModeDetected?.('builtin_tutor');
    params.onChunk(local.reply);
    return local;
  }
}

export async function sendSupportMessageToCloud(params: {
  profileId: string;
  studentCode: string;
  studentName: string;
  contactEmail: string;
  subject: string;
  message: string;
  chatTranscript?: string;
}): Promise<{ ok: true; messageId: string } | { ok: false; errorVi: string }> {
  const check = validateSupportMessageInput({
    subject: params.subject,
    message: params.message,
    contactEmail: params.contactEmail,
    chatTranscript: params.chatTranscript,
  });
  if (!check.valid || !check.sanitized) {
    return { ok: false, errorVi: check.errorVi ?? 'Nội dung chưa hợp lệ.' };
  }

  const messageId = `msg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `support_messages/${messageId}`;
  try {
    await setDoc(doc(db, 'support_messages', messageId), {
      id: messageId,
      profileId: sanitizeId(params.profileId),
      studentCode: (params.studentCode || 'STUDENT').trim().slice(0, 32),
      studentName:
        params.studentName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
        'Thí sinh HKICO',
      contactEmail: check.sanitized.contactEmail,
      subject: check.sanitized.subject,
      message: check.sanitized.message,
      chatTranscript: check.sanitized.chatTranscript,
      status: 'open',
      adminReply: '',
      repliedByEmail: '',
      repliedAt: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true, messageId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStudentSupportMessages(
  profileId: string,
  onData: (messages: SupportMessage[]) => void
): () => void {
  const path = 'support_messages';
  const q = query(collection(db, path), where('profileId', '==', profileId));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapSupportMessageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllSupportMessages(
  onData: (messages: SupportMessage[]) => void
): () => void {
  const path = 'support_messages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapSupportMessageDoc(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function adminReplySupportMessage(
  messageId: string,
  rawReply: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const cleanReply = rawReply.trim().slice(0, SUPPORT_LIMITS.replyMaxLength);
  if (!cleanReply) {
    return { ok: false, errorVi: 'Vui lòng nhập nội dung phản hồi.' };
  }
  const safeId = sanitizeId(messageId);
  const path = `support_messages/${safeId}`;
  try {
    await updateDoc(doc(db, 'support_messages', safeId), {
      status: 'replied',
      adminReply: cleanReply,
      repliedByEmail: 'nluan5517@gmail.com',
      repliedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
