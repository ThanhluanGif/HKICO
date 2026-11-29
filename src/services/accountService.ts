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
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  isBootstrappedAdminEmail,
  normalizeAvatarId,
  normalizeEmail,
  normalizeStudentCode,
  pickDefaultAvatarId,
  sanitizeId,
  sanitizeReminderSettings,
  StudentAccountDraftInput,
  validateStudentAccountInput,
  validateStudentPassword,
} from '../utils/accountValidation';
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

function mapStudentAccount(
  id: string,
  data: Record<string, unknown>
): ProvisionedStudentAccount {
  const studentCode = String(data.studentCode ?? '');
  return {
    id,
    studentCode,
    email: String(data.email ?? ''),
    fullName: String(data.fullName ?? ''),
    school: String(data.school ?? ''),
    grade: String(data.grade ?? ''),
    targetAward: String(data.targetAward ?? ''),
    notes: String(data.notes ?? ''),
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

  return {
    uid: profileId,
    email: String(data.email ?? ''),
    displayName: String(data.displayName ?? 'Thí sinh HKICO'),
    school: String(data.school ?? 'Chưa cập nhật trường'),
    grade: String(data.grade ?? 'Lớp 6'),
    targetAward: String(data.targetAward ?? 'Huy chương Vàng HKICO'),
    studentCode,
    accountId: String(data.accountId ?? ''),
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
  if (existingSnap.exists()) {
    return mapUserProfile(
      profileId,
      existingSnap.data() as Record<string, unknown>
    );
  }

  const newUserDoc: UserAccountDoc = {
    uid: profileId,
    email: normalizeEmail(emailFallback || acc.email),
    displayName: acc.fullName,
    school: acc.school,
    grade: acc.grade,
    targetAward: acc.targetAward || 'Huy chương Vàng HKICO',
    studentCode: acc.studentCode,
    accountId: acc.id,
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

  return newUserDoc;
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
        ? `Tài khoản Google "${email}" không có quyền truy cập. Đăng nhập Google chỉ dành riêng cho Quản trị viên duy nhất (nluan5517@gmail.com); học sinh vui lòng đăng nhập bằng Mã học sinh (ví dụ: TE-013575) và mật khẩu.`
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
    school: 'Ban tổ chức HKICO Blockly',
    grade: 'Quản trị viên',
    targetAward: 'Quản lý thí sinh & Đề thi',
    studentCode: 'ADMIN',
    accountId: 'ADMIN',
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
      errorVi: 'Mã học sinh không hợp lệ (ví dụ: TE-013575).',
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

  try {
    await setDoc(doc(db, 'student_sessions', currentUser.uid), {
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
    school: string;
    grade: string;
    targetAward: string;
    avatarId?: AvatarId;
    reminderSettings: ReminderSettings;
  }
): Promise<void> {
  const path = `users/${profileId}`;
  try {
    await updateDoc(doc(db, 'users', profileId), {
      displayName:
        patch.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
        'Thí sinh HKICO',
      school:
        patch.school.trim().slice(0, BLUEPRINT_LIMITS.schoolMaxLength) ||
        'Trường học',
      grade:
        patch.grade.trim().slice(0, BLUEPRINT_LIMITS.gradeMaxLength) || 'Lớp 6',
      targetAward:
        patch.targetAward.trim().slice(0, BLUEPRINT_LIMITS.targetAwardMaxLength) ||
        'Huy chương Vàng HKICO',
      ...(patch.avatarId !== undefined
        ? { avatarId: normalizeAvatarId(patch.avatarId) }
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
        return {
          id: String(data.id ?? d.id),
          studentName,
          school: String(data.school ?? ''),
          avatarId: normalizeAvatarId(
            data.avatarId ?? pickDefaultAvatarId(studentName || d.id)
          ),
          examId: Number(data.examId ?? 1),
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

// --- Admin Services ---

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

  const accountId = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const path = `student_accounts/${accountId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'student_accounts', accountId), {
      id: accountId,
      studentCode: clean.studentCode,
      email: clean.email,
      fullName: clean.fullName,
      school: clean.school,
      grade: clean.grade,
      targetAward: clean.targetAward,
      notes: clean.notes,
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
    school: string;
    grade: string;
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
    email: string;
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
    email: string;
    targetAward: string;
    notes: string;
  }> = [];
  const skipped: Array<{ studentCode: string; fullName: string; reasonVi: string }> = [];

  // Process in chunks of 100 students (300 writes per Firestore batch, well under 500 limit)
  const CHUNK_SIZE = 100;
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
      const password = clean.password!;
      const proofKey = await computeStudentProofKey(clean.studentCode, password);
      const verifierHash = await computeVerifierHashBase64(proofKey);
      const defaultAvatarId = pickDefaultAvatarId(clean.studentCode);

      const accountId = `acc_${Date.now()}_${start + idx}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;

      batch.set(doc(db, 'student_accounts', accountId), {
        id: accountId,
        studentCode: clean.studentCode,
        email: clean.email,
        fullName: clean.fullName,
        school: clean.school,
        grade: clean.grade,
        targetAward: clean.targetAward,
        notes: clean.notes,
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

      created.push({
        accountId,
        studentCode: clean.studentCode,
        fullName: clean.fullName,
        password,
        school: clean.school,
        grade: clean.grade,
        email: clean.email,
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
    school: string;
    grade: string;
    targetAward: string;
    notes: string;
    status: AccountStatus;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const validation = validateStudentAccountInput({
    studentCode: account.studentCode,
    ...updates,
  });
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu không hợp lệ.' };
  }

  const clean = validation.sanitized;
  const path = `student_accounts/${account.id}`;
  try {
    const batch = writeBatch(db);
    batch.update(doc(db, 'student_accounts', account.id), {
      email: clean.email,
      fullName: clean.fullName,
      school: clean.school,
      grade: clean.grade,
      targetAward: clean.targetAward,
      notes: clean.notes,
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

    const profileIdsToCheck = Array.from(
      new Set([account.id, account.claimedUid].filter((v): v is string => Boolean(v)))
    );
    for (const pid of profileIdsToCheck) {
      const snap = await getDoc(doc(db, 'users', pid));
      if (snap.exists()) {
        batch.update(doc(db, 'users', pid), {
          displayName: clean.fullName,
          school: clean.school,
          grade: clean.grade,
          targetAward: clean.targetAward,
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

export async function askSupportChatbot(params: {
  messages: Array<Pick<SupportChatTurn, 'role' | 'text'>>;
  studentContext?: {
    name?: string;
    studentCode?: string;
    school?: string;
    grade?: string;
    isSignedIn?: boolean;
  };
}): Promise<{ ok: true; reply: string } | { ok: false; errorVi: string }> {
  try {
    const res = await fetch('/api/support-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = (await res.json()) as { reply?: string; error?: string };
    if (!res.ok || !data.reply) {
      return {
        ok: false,
        errorVi:
          data.error ??
          'Không thể nhận phản hồi từ Trợ lý AI. Bạn hãy nhắn trực tiếp cho Admin hoặc gửi email về nluan5517@gmail.com.',
      };
    }
    return { ok: true, reply: data.reply };
  } catch {
    return {
      ok: false,
      errorVi:
        'Kết nối tới Trợ lý AI tạm gián đoạn. Bạn vui lòng nhắn trực tiếp cho Admin hoặc gửi email về nluan5517@gmail.com.',
    };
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


