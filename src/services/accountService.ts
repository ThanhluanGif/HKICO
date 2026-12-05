import { signInAnonymously, signInWithPopup, signOut, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  limit,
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
import {
  auth,
  db,
  formatFriendlyFirestoreError,
  googleProvider,
  handleFirestoreError,
  isPermissionDeniedError,
  OperationType,
  reportFirestoreListenerError,
  reportSoftFirestoreReadError,
} from '../firebase';
import { extractSseEventsFromBuffer } from '../utils/sepayReconcile';
import {
  buildUserWalletUpdatePayload,
  COIN_MISSIONS,
  COIN_TOPUP_PACKAGES,
  CoinMissionId,
  DEFAULT_ECONOMY_PRICING,
  DEFAULT_WELCOME_AI_CREDITS,
  DEFAULT_WELCOME_COINS,
  generatePaymentTransferCode,
  getGmt7DateKey,
  getGmt7WeekKey,
  getMissionPeriodKey,
  normalizeBankAccountName,
  normalizeBankAccountNumber,
  normalizeTransferPrefix,
  resolveCoinTopUpPackages,
  sanitizeEconomyPricing,
  sanitizeSubjectPasses,
  settlePaidOrderWallet,
  UserWalletPatchInput,
  VIETQR_BANKS,
} from '../utils/monetization';
import {
  AccountStatus,
  ActiveExamSession,
  AvatarId,
  BusinessLegalProfile,
  ClassApprovalStatus,
  ClassGroup,
  ClassMember,
  CourseSubject,
  EconomyPricingConfig,
  ExamAttempt,
  GiftCodeSummary,
  LeaderboardEntry,
  PaymentAutoUnlockMode,
  PaymentConfig,
  PaymentOrder,
  PaymentOrderStatus,
  PaymentPassPlanChoice,
  ProvisionedStudentAccount,
  RatingAutoReplyTemplates,
  ReminderSettings,
  ServerBankConfigFallback,
  StarRatingValue,
  SubjectPassMap,
  SupportChatTurn,
  SupportMessage,
  TeacherAccount,
  TeacherRegistrationRequest,
  TrafficAnalyticsReport,
  TrafficVisitorRole,
  UserAccountDoc,
  UserRole,
  WebsiteRatingRecord,
  WebsiteRatingSummary,
} from '../types/exam';
import {
  DEFAULT_RATING_AUTO_REPLIES,
  resolveAutoReplyMessage,
  sanitizeRatingAutoReplyTemplates,
} from '../utils/websiteRatings';
import {
  DEFAULT_BUSINESS_LEGAL_PROFILE,
  sanitizeBusinessLegalProfile,
} from '../utils/legalCompliance';
import {
  getCachedOrFetch,
  invalidateFirestoreCache,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';
import {
  AVATAR_IDS,
  BLUEPRINT_LIMITS,
  buildFirestoreAttemptFields,
  buildFirestoreSessionFields,
  buildInitialStudentUserProfilePayloads,
  buildUserPreferencesUpdatePayload,
  classifyTeacherAuthLookupError,
  ClassGroupDraftInput,
  computeEmailSha256Hex,
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  generateStudentPassword,
  getAllowedSubjectsForAccount,
  getSchoolYearStartYear,
  getSubjectByGrade,
  isBootstrappedAdminEmail,
  isSuperadminRole,
  matchTeacherByEmail,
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
  TeacherAccountDraftInput,
  validateClassGroupInput,
  validateStudentAccountInput,
  validateStudentPassword,
  validateTeacherAccountInput,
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
  | { state: 'needs_parent_link'; email: string; displayName: string }
  | { state: 'signed_out'; reasonVi?: string };

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return new Date().toISOString();
}

function normalizeClassApprovalStatus(raw: unknown): ClassApprovalStatus {
  if (raw === 'pending_approval' || raw === 'rejected' || raw === 'archived') {
    return raw;
  }
  return 'active';
}

function mapTeacherAccount(
  id: string,
  data: Record<string, unknown>
): TeacherAccount {
  const rawSubjects = Array.isArray(data.allowedSubjects)
    ? data.allowedSubjects.map((s) => normalizeSubject(s))
    : ['scratch', 'blockly', 'python'];
  const allowedSubjects = Array.from(new Set(rawSubjects)) as CourseSubject[];
  return {
    id,
    teacherCode: String(data.teacherCode ?? ''),
    email: normalizeEmail(String(data.email ?? '')),
    emailHash: String(data.emailHash ?? ''),
    fullName: String(data.fullName ?? ''),
    phone: normalizePhone(typeof data.phone === 'string' ? data.phone : ''),
    school: String(data.school ?? 'Trung tâm HKICO Arena'),
    allowedSubjects:
      allowedSubjects.length > 0 ? allowedSubjects : ['scratch', 'blockly', 'python'],
    canCreateClasses:
      data.canAutoApproveClasses === true || data.canCreateClasses !== false,
    canAutoApproveClasses: data.canAutoApproveClasses === true,
    canManageStudents: data.canManageStudents !== false,
    status: data.status === 'suspended' ? 'suspended' : 'active',
    credentialVersion:
      typeof data.credentialVersion === 'number' ? data.credentialVersion : 1,
    hasPassword: Boolean(data.hasPassword),
    notes: String(data.notes ?? ''),
    claimedUid: typeof data.claimedUid === 'string' ? data.claimedUid : null,
    createdByUid: String(data.createdByUid ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

function mapClassGroup(id: string, data: Record<string, unknown>): ClassGroup {
  const classCode = normalizeClassCode(String(data.classCode ?? id)) || id;
  return {
    id,
    classCode,
    className: String(data.className ?? ''),
    subject: normalizeSubject(data.subject),
    teacherId: typeof data.teacherId === 'string' ? data.teacherId : '',
    teacherUid: typeof data.teacherUid === 'string' ? data.teacherUid : '',
    teacherName: String(data.teacherName ?? ''),
    teacherEmail: normalizeEmail(String(data.teacherEmail ?? '')),
    schedule: String(data.schedule ?? ''),
    description: String(data.description ?? ''),
    status: normalizeClassApprovalStatus(data.status),
    chatEnabled: data.chatEnabled !== false,
    approvedByUid:
      typeof data.approvedByUid === 'string' ? data.approvedByUid : '',
    approvedAt: data.approvedAt ? timestampToIso(data.approvedAt) : null,
    rejectionReason:
      typeof data.rejectionReason === 'string' ? data.rejectionReason : '',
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
    teacherId: typeof data.teacherId === 'string' ? data.teacherId : '',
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

function normalizeUserRole(raw: unknown): UserRole {
  if (raw === 'superadmin' || raw === 'admin') return 'superadmin';
  if (raw === 'teacher') return 'teacher';
  if (raw === 'parent') return 'parent';
  return 'student';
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
  const rawAllowedSubjects = Array.isArray(data.allowedSubjects)
    ? Array.from(new Set(data.allowedSubjects.map((s) => normalizeSubject(s))))
    : undefined;
  const rawUnlockedSubjects = Array.isArray(data.unlockedSubjects)
    ? Array.from(new Set(data.unlockedSubjects.map((s) => normalizeSubject(s)))).slice(0, 3)
    : [];
  const rawUnlockedAvatars = Array.isArray(data.unlockedAvatars)
    ? Array.from(
        new Set(
          data.unlockedAvatars
            .map((a) => String(a ?? '').trim().toLowerCase())
            .filter((a): a is AvatarId => (AVATAR_IDS as readonly string[]).includes(a))
        )
      ).slice(0, 40)
    : [];
  const coinBalance =
    typeof data.coinBalance === 'number' && Number.isFinite(data.coinBalance)
      ? Math.max(0, Math.min(1_000_000, Math.round(data.coinBalance)))
      : DEFAULT_WELCOME_COINS;
  const aiProCredits =
    typeof data.aiProCredits === 'number' && Number.isFinite(data.aiProCredits)
      ? Math.max(0, Math.min(10_000, Math.round(data.aiProCredits)))
      : DEFAULT_WELCOME_AI_CREDITS;
  const subjectPasses = sanitizeSubjectPasses(data.subjectPasses);
  const docPasses = sanitizeSubjectPasses(data.docPasses);
  const lastDailyCoinResetKey =
    typeof data.lastDailyCoinResetKey === 'string'
      ? data.lastDailyCoinResetKey.trim().slice(0, 16)
      : undefined;
  const lastWeeklyCoinResetKey =
    typeof data.lastWeeklyCoinResetKey === 'string'
      ? data.lastWeeklyCoinResetKey.trim().slice(0, 16)
      : undefined;
  const linkedStudentAccountId =
    typeof data.linkedStudentAccountId === 'string' && data.linkedStudentAccountId.trim()
      ? data.linkedStudentAccountId.trim()
      : undefined;
  const linkedStudentCode =
    typeof data.linkedStudentCode === 'string' && data.linkedStudentCode.trim()
      ? normalizeStudentCode(data.linkedStudentCode)
      : undefined;
  const linkedStudentName =
    typeof data.linkedStudentName === 'string' && data.linkedStudentName.trim()
      ? data.linkedStudentName.trim().slice(0, 120)
      : undefined;
  const xp =
    typeof data.xp === 'number' && Number.isFinite(data.xp)
      ? Math.max(0, Math.round(data.xp))
      : undefined;
  const level =
    typeof data.level === 'number' && Number.isFinite(data.level)
      ? Math.max(1, Math.round(data.level))
      : undefined;
  const streakDays =
    typeof data.streakDays === 'number' && Number.isFinite(data.streakDays)
      ? Math.max(0, Math.round(data.streakDays))
      : undefined;
  const longestStreak =
    typeof data.longestStreak === 'number' && Number.isFinite(data.longestStreak)
      ? Math.max(0, Math.round(data.longestStreak))
      : undefined;
  const lastStudyDateKey =
    typeof data.lastStudyDateKey === 'string' && data.lastStudyDateKey.trim()
      ? data.lastStudyDateKey.trim().slice(0, 16)
      : undefined;
  const badgeIds = Array.isArray(data.badgeIds)
    ? data.badgeIds.map((b) => String(b ?? '').trim()).filter(Boolean).slice(0, 60)
    : undefined;
  const weeklyXp =
    typeof data.weeklyXp === 'number' && Number.isFinite(data.weeklyXp)
      ? Math.max(0, Math.round(data.weeklyXp))
      : undefined;
  const weeklyXpWeekKey =
    typeof data.weeklyXpWeekKey === 'string' && data.weeklyXpWeekKey.trim()
      ? data.weeklyXpWeekKey.trim().slice(0, 16)
      : undefined;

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
    teacherId: typeof data.teacherId === 'string' ? data.teacherId : '',
    ...(linkedStudentAccountId ? { linkedStudentAccountId } : {}),
    ...(linkedStudentCode ? { linkedStudentCode } : {}),
    ...(linkedStudentName ? { linkedStudentName } : {}),
    ...(typeof xp === 'number' ? { xp } : {}),
    ...(typeof level === 'number' ? { level } : {}),
    ...(typeof streakDays === 'number' ? { streakDays } : {}),
    ...(typeof longestStreak === 'number' ? { longestStreak } : {}),
    ...(lastStudyDateKey ? { lastStudyDateKey } : {}),
    ...(badgeIds ? { badgeIds } : {}),
    ...(typeof weeklyXp === 'number' ? { weeklyXp } : {}),
    ...(weeklyXpWeekKey ? { weeklyXpWeekKey } : {}),
    preferredSubject: data.preferredSubject
      ? normalizeSubject(data.preferredSubject)
      : getSubjectByGrade(grade),
    ...(rawAllowedSubjects ? { allowedSubjects: rawAllowedSubjects } : {}),
    unlockedSubjects: rawUnlockedSubjects,
    subjectPasses,
    docPasses,
    ...(lastDailyCoinResetKey ? { lastDailyCoinResetKey } : {}),
    ...(lastWeeklyCoinResetKey ? { lastWeeklyCoinResetKey } : {}),
    unlockedAvatars: rawUnlockedAvatars,
    coinBalance,
    aiProCredits,
    avatarId: normalizeAvatarId(
      data.avatarId ?? pickDefaultAvatarId(studentCode || profileId)
    ),
    role: normalizeUserRole(data.role),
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

async function getDocFresh(ref: ReturnType<typeof doc>) {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (isPermissionDeniedError(err)) {
      throw err;
    }
    return await getDoc(ref);
  }
}

class StudentProfileInitError extends Error {
  stage: 'get' | 'create';
  causeErr: unknown;
  constructor(stage: 'get' | 'create', causeErr: unknown, detail?: string) {
    super(
      causeErr instanceof Error
        ? detail
          ? `${causeErr.message} (${detail})`
          : causeErr.message
        : String(causeErr)
    );
    this.stage = stage;
    this.causeErr = causeErr;
  }
}

async function ensureStudentUserProfile(
  profileId: string,
  acc: ProvisionedStudentAccount,
  emailFallback: string,
  sessionStudentCode?: string
): Promise<UserAccountDoc> {
  const userDocRef = doc(db, 'users', profileId);
  let existingSnap;
  try {
    existingSnap = await getDocFresh(userDocRef);
  } catch (err) {
    throw new StudentProfileInitError('get', err, `uid=${auth.currentUser?.uid ?? 'none'}`);
  }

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
      teacherId: acc.teacherId ?? mapped.teacherId ?? '',
      preferredSubject:
        acc.preferredSubject ?? mapped.preferredSubject ?? getSubjectByGrade(acc.grade || mapped.grade),
    };
  }

  const { userDoc: newUserDoc, fullCreateData, minimalCreateData } =
    buildInitialStudentUserProfilePayloads({
      profileId,
      accountId: acc.id,
      studentCode: acc.studentCode,
      sessionStudentCode,
      email: acc.email,
      emailFallback,
      phone: acc.phone,
      fullName: acc.fullName,
      school: acc.school,
      grade: acc.grade,
      gradeBaseYear: acc.gradeBaseYear,
      targetAward: acc.targetAward,
      teacherId: acc.teacherId,
      classId: acc.classId,
      classCode: acc.classCode,
      preferredSubject: acc.preferredSubject,
      avatarId: acc.avatarId,
      reminderSettings: DEFAULT_REMINDER_SETTINGS,
      dailyCoinResetKey: getGmt7DateKey(),
      weeklyCoinResetKey: getGmt7WeekKey(),
      welcomeCoins: DEFAULT_WELCOME_COINS,
      welcomeAiCredits: DEFAULT_WELCOME_AI_CREDITS,
    });

  try {
    await setDoc(userDocRef, {
      ...fullCreateData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (createErr) {
    if (isPermissionDeniedError(createErr)) {
      // 1) Handle concurrent creation race (auth listener + login submit firing together):
      try {
        const retrySnap = await getDocFresh(userDocRef);
        if (retrySnap.exists()) {
          const mapped = mapUserProfile(
            profileId,
            retrySnap.data() as Record<string, unknown>
          );
          return {
            ...mapped,
            phone: mapped.phone || acc.phone || '',
            grade: acc.grade || mapped.grade,
            gradeBaseYear:
              acc.gradeBaseYear ?? mapped.gradeBaseYear ?? fallbackAnchorYear,
            classId: acc.classId ?? mapped.classId ?? '',
            classCode: acc.classCode ?? mapped.classCode ?? '',
            teacherId: acc.teacherId ?? mapped.teacherId ?? '',
            preferredSubject:
              acc.preferredSubject ??
              mapped.preferredSubject ??
              getSubjectByGrade(acc.grade || mapped.grade),
          };
        }
      } catch {
        // Proceed to minimal fallback create
      }

      // 2) Fallback: create with strictly minimal required fields so legacy/unexpected optional
      // metadata on student_accounts can never block first-time student sign-in.
      try {
        await setDoc(userDocRef, {
          ...minimalCreateData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        return {
          ...newUserDoc,
          gradeBaseYear: acc.gradeBaseYear ?? fallbackAnchorYear,
        };
      } catch (minimalErr) {
        const diag = `stage=create,code=${newUserDoc.studentCode},grade=${newUserDoc.grade},cls=${newUserDoc.classId || 'none'}`;
        throw new StudentProfileInitError('create', minimalErr, diag);
      }
    }
    throw new StudentProfileInitError('create', createErr);
  }

  return {
    ...newUserDoc,
    gradeBaseYear: acc.gradeBaseYear ?? fallbackAnchorYear,
  };
}

async function ensureParentUserProfile(params: {
  profileId: string;
  childAcc: ProvisionedStudentAccount;
  email: string;
  displayName?: string;
}): Promise<UserAccountDoc> {
  const { profileId, childAcc, email, displayName } = params;
  const userDocRef = doc(db, 'users', profileId);
  const existingSnap = await getDocFresh(userDocRef);
  const childPreferredSubject =
    childAcc.preferredSubject ?? getSubjectByGrade(childAcc.grade);
  const safeDisplayName =
    (displayName ?? '').trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
    `Phụ huynh em ${childAcc.fullName}`.slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);

  if (existingSnap.exists()) {
    const mapped = mapUserProfile(
      profileId,
      existingSnap.data() as Record<string, unknown>
    );
    const needsLinkUpdate =
      mapped.role !== 'parent' ||
      mapped.linkedStudentAccountId !== childAcc.id ||
      mapped.linkedStudentCode !== childAcc.studentCode ||
      mapped.linkedStudentName !== childAcc.fullName;
    if (needsLinkUpdate) {
      try {
        await updateDoc(userDocRef, {
          role: 'parent',
          linkedStudentAccountId: childAcc.id,
          linkedStudentCode: childAcc.studentCode,
          linkedStudentName: childAcc.fullName,
          classId: childAcc.classId || '',
          classCode: childAcc.classCode || '',
          preferredSubject: childPreferredSubject,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        console.warn('Non-fatal parent profile sync skipped:', err);
      }
    }
    return {
      ...mapped,
      role: 'parent',
      linkedStudentAccountId: childAcc.id,
      linkedStudentCode: childAcc.studentCode,
      linkedStudentName: childAcc.fullName,
      classId: childAcc.classId || mapped.classId,
      classCode: childAcc.classCode || mapped.classCode,
      preferredSubject: childPreferredSubject,
      allowedSubjects: [childPreferredSubject],
    };
  }

  const parentProfile: UserAccountDoc = {
    uid: profileId,
    email: normalizeEmail(email),
    phone: childAcc.phone ?? '',
    displayName: safeDisplayName,
    school: childAcc.school || 'Gia đình HKICO Arena',
    grade: childAcc.grade || 'Phụ huynh',
    targetAward: `Đồng hành cùng ${childAcc.fullName}`.slice(0, 120),
    studentCode: childAcc.studentCode,
    accountId: profileId,
    teacherId: childAcc.teacherId || '',
    classId: childAcc.classId || '',
    classCode: childAcc.classCode || '',
    linkedStudentAccountId: childAcc.id,
    linkedStudentCode: childAcc.studentCode,
    linkedStudentName: childAcc.fullName,
    preferredSubject: childPreferredSubject,
    allowedSubjects: [childPreferredSubject],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    coinBalance: 0,
    aiProCredits: 0,
    avatarId: 'student_grad_3d',
    role: 'parent',
    status: 'active',
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
  };

  await setDoc(userDocRef, {
    uid: parentProfile.uid,
    email: parentProfile.email,
    phone: parentProfile.phone,
    displayName: parentProfile.displayName,
    school: parentProfile.school,
    grade: parentProfile.grade,
    targetAward: parentProfile.targetAward,
    studentCode: parentProfile.studentCode,
    accountId: parentProfile.accountId,
    teacherId: parentProfile.teacherId,
    classId: parentProfile.classId,
    classCode: parentProfile.classCode,
    linkedStudentAccountId: parentProfile.linkedStudentAccountId,
    linkedStudentCode: parentProfile.linkedStudentCode,
    linkedStudentName: parentProfile.linkedStudentName,
    preferredSubject: parentProfile.preferredSubject,
    role: 'parent',
    status: 'active',
    coinBalance: 0,
    aiProCredits: 0,
    avatarId: parentProfile.avatarId,
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  return parentProfile;
}

async function ensureTeacherUserProfile(params: {
  profileId: string;
  teacher: TeacherAccount;
  email: string;
  fallbackDisplayName?: string;
}): Promise<{ state: 'ready'; userDoc: UserAccountDoc } | { state: 'suspended' }> {
  const { profileId, teacher, email, fallbackDisplayName } = params;
  const userDocRef = doc(db, 'users', profileId);
  let teacherUserSnap;
  try {
    teacherUserSnap = await getDocFresh(userDocRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `users/${profileId}`);
  }

  if (teacherUserSnap.exists()) {
    const rawUserData = teacherUserSnap.data() as Record<string, unknown>;
    const mapped = mapUserProfile(profileId, rawUserData);
    if (mapped.status === 'suspended') {
      return { state: 'suspended' };
    }
    const resolvedDisplayName = teacher.fullName || mapped.displayName;
    const resolvedSchool = teacher.school || mapped.school;
    const resolvedPhone = teacher.phone || mapped.phone || '';
    const resolvedPreferredSubject =
      mapped.preferredSubject &&
      teacher.allowedSubjects.includes(mapped.preferredSubject)
        ? mapped.preferredSubject
        : teacher.allowedSubjects[0] ?? 'blockly';

    const currentUnlocked = mapped.unlockedSubjects ?? [];
    const subjectsOutOfSync =
      currentUnlocked.length !== teacher.allowedSubjects.length ||
      teacher.allowedSubjects.some((s) => !currentUnlocked.includes(s));
    const currentAllowed = mapped.allowedSubjects ?? [];
    const allowedOutOfSync =
      currentAllowed.length !== teacher.allowedSubjects.length ||
      teacher.allowedSubjects.some((s) => !currentAllowed.includes(s));
    const identityOutOfSync =
      mapped.role !== 'teacher' ||
      mapped.teacherId !== teacher.id ||
      mapped.accountId !== teacher.id ||
      mapped.studentCode !== teacher.teacherCode ||
      !rawUserData.reminderSettings;

    if (
      resolvedDisplayName !== mapped.displayName ||
      resolvedSchool !== mapped.school ||
      resolvedPhone !== (mapped.phone ?? '') ||
      resolvedPreferredSubject !== mapped.preferredSubject ||
      subjectsOutOfSync ||
      allowedOutOfSync ||
      identityOutOfSync
    ) {
      try {
        await updateDoc(userDocRef, {
          displayName: resolvedDisplayName,
          school: resolvedSchool,
          phone: resolvedPhone,
          preferredSubject: resolvedPreferredSubject,
          role: 'teacher',
          teacherId: teacher.id,
          accountId: teacher.id,
          studentCode: teacher.teacherCode,
          allowedSubjects: teacher.allowedSubjects,
          unlockedSubjects: teacher.allowedSubjects,
          ...(!rawUserData.reminderSettings
            ? { reminderSettings: DEFAULT_REMINDER_SETTINGS }
            : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (syncErr) {
        console.warn('Non-fatal teacher profile sync skipped:', syncErr);
      }
    }

    return {
      state: 'ready',
      userDoc: {
        ...mapped,
        email: email || mapped.email || teacher.email,
        displayName: resolvedDisplayName,
        school: resolvedSchool,
        phone: resolvedPhone,
        studentCode: teacher.teacherCode,
        accountId: teacher.id,
        teacherId: teacher.id,
        allowedSubjects: teacher.allowedSubjects,
        canCreateClasses: teacher.canCreateClasses,
        canAutoApproveClasses: teacher.canAutoApproveClasses === true,
        canManageStudents: teacher.canManageStudents,
        preferredSubject: resolvedPreferredSubject,
        role: 'teacher',
        status: teacher.status,
      },
    };
  }

  const teacherProfile: UserAccountDoc = {
    uid: profileId,
    email: email || teacher.email,
    phone: teacher.phone ?? '',
    displayName:
      teacher.fullName ||
      (fallbackDisplayName ?? 'Giáo viên HKICO')
        .trim()
        .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength),
    school: teacher.school || 'Trung tâm HKICO Arena',
    grade: 'Giáo viên',
    targetAward: 'Giảng dạy & Theo dõi lớp học HKICO',
    studentCode: teacher.teacherCode,
    accountId: teacher.id,
    teacherId: teacher.id,
    classId: '',
    classCode: '',
    preferredSubject: teacher.allowedSubjects[0] ?? 'blockly',
    allowedSubjects: teacher.allowedSubjects,
    unlockedSubjects: teacher.allowedSubjects,
    subjectPasses: {},
    lastDailyCoinResetKey: getGmt7DateKey(),
    lastWeeklyCoinResetKey: getGmt7WeekKey(),
    unlockedAvatars: [],
    coinBalance: 500,
    aiProCredits: 50,
    canCreateClasses: teacher.canCreateClasses,
    canAutoApproveClasses: teacher.canAutoApproveClasses === true,
    canManageStudents: teacher.canManageStudents,
    avatarId: 'teacher_mentor_3d',
    role: 'teacher',
    status: 'active',
    reminderSettings: DEFAULT_REMINDER_SETTINGS,
  };

  try {
    const {
      canCreateClasses: _cc,
      canAutoApproveClasses: _ca,
      canManageStudents: _cm,
      ...persistableProfile
    } = teacherProfile;
    await setDoc(userDocRef, {
      ...persistableProfile,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `users/${profileId}`);
  }
  return { state: 'ready', userDoc: teacherProfile };
}

export async function resolveAuthenticatedAccount(
  firebaseUser: User,
  preferredRole?: 'student' | 'teacher' | 'parent'
): Promise<AccountResolutionResult> {
  const uid = firebaseUser.uid;

  // Anonymous Auth sessions are used for Code + Password logins (Student, Parent, or Teacher Code GV-XXXX)
  if (firebaseUser.isAnonymous) {
    let sessionSnap;
    try {
      sessionSnap = await getDocFresh(doc(db, 'student_sessions', uid));
    } catch (error) {
      if (isPermissionDeniedError(error)) {
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi:
            'Phiên đăng nhập không còn hiệu lực. Vui lòng đăng nhập lại bằng Mã tài khoản và mật khẩu.',
        };
      }
      handleFirestoreError(error, OperationType.GET, `student_sessions/${uid}`);
    }

    if (sessionSnap && sessionSnap.exists()) {
      const sessionData = sessionSnap.data() as Record<string, unknown>;
      const accountId = String(sessionData.accountId ?? '');
      const sessionStudentCode = String(sessionData.studentCode ?? '').trim().toUpperCase();
      const sessionVer = Number(sessionData.credentialVersion ?? 1);
      const sessionRole = sessionData.sessionRole === 'parent' ? 'parent' : 'student';
      if (!accountId) {
        await signOut(auth).catch(() => {});
        return { state: 'signed_out' };
      }

      let accSnap;
      try {
        accSnap = await getDocFresh(doc(db, 'student_accounts', accountId));
      } catch {
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi:
            'Phiên đăng nhập không còn hiệu lực (tài khoản có thể đã bị khóa hoặc đổi mật khẩu). Vui lòng đăng nhập lại.',
        };
      }

      if (!accSnap.exists()) {
        await signOut(auth).catch(() => {});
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
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi:
            'Mật khẩu của tài khoản đã được cập nhật. Vui lòng đăng nhập lại bằng mật khẩu mới.',
        };
      }

      if (sessionRole === 'parent') {
        try {
          const parentDoc = await ensureParentUserProfile({
            profileId: `parent_${acc.id}`,
            childAcc: acc,
            email: acc.email,
          });
          if (parentDoc.status === 'suspended') {
            return { state: 'suspended' };
          }
          return { state: 'ready', userDoc: parentDoc };
        } catch (error) {
          handleFirestoreError(error, OperationType.WRITE, `users/parent_${acc.id}`);
        }
      }

      try {
        const userDoc = await ensureStudentUserProfile(
          acc.id,
          acc,
          acc.email,
          sessionStudentCode
        );
        if (userDoc.status === 'suspended') {
          return { state: 'suspended' };
        }
        return { state: 'ready', userDoc };
      } catch (error) {
        if (
          error instanceof StudentProfileInitError &&
          error.stage === 'get' &&
          isPermissionDeniedError(error.causeErr)
        ) {
          await signOut(auth).catch(() => {});
          return {
            state: 'signed_out',
            reasonVi:
              'Phiên đăng nhập học sinh đã hết hạn hoặc mật khẩu vừa thay đổi. Vui lòng đăng nhập lại bằng Mã học sinh và mật khẩu.',
          };
        }
        const opType =
          error instanceof StudentProfileInitError && error.stage === 'create'
            ? OperationType.CREATE
            : OperationType.WRITE;
        handleFirestoreError(error, opType, `users/${acc.id}`);
      }
    }

    // Check teacher_sessions/{uid} (Teacher Code GV-XXXX + Password login)
    let teacherSessionSnap;
    try {
      teacherSessionSnap = await getDocFresh(doc(db, 'teacher_sessions', uid));
    } catch {
      teacherSessionSnap = null;
    }

    if (teacherSessionSnap && teacherSessionSnap.exists()) {
      const tsData = teacherSessionSnap.data() as Record<string, unknown>;
      const tid = String(tsData.teacherId ?? tsData.accountId ?? '');
      const tsVer = Number(tsData.credentialVersion ?? 1);
      if (!tid) {
        await signOut(auth).catch(() => {});
        return { state: 'signed_out' };
      }
      let tSnap;
      try {
        tSnap = await getDocFresh(doc(db, 'teacher_accounts', tid));
      } catch {
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi:
            'Phiên đăng nhập Giáo viên không còn hiệu lực. Vui lòng đăng nhập lại.',
        };
      }
      if (!tSnap.exists()) {
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi: 'Không tìm thấy hồ sơ Giáo viên. Vui lòng liên hệ Superadmin.',
        };
      }
      const teacher = mapTeacherAccount(
        tSnap.id,
        tSnap.data() as Record<string, unknown>
      );
      if (teacher.status === 'suspended') {
        return { state: 'suspended' };
      }
      if ((teacher.credentialVersion ?? 1) !== tsVer) {
        await signOut(auth).catch(() => {});
        return {
          state: 'signed_out',
          reasonVi:
            'Mật khẩu Giáo viên vừa được Superadmin cập nhật. Vui lòng đăng nhập lại.',
        };
      }
      return ensureTeacherUserProfile({
        profileId: teacher.id,
        teacher,
        email: teacher.email,
      });
    }

    return { state: 'signed_out' };
  }

  // Verified Google Sign-In flow:
  // 1) nluan5517@gmail.com -> Superadmin
  // 2) Provisioned Google email in /teacher_invites or /teacher_accounts -> Teacher
  // 3) Linked Google parent profile in /users/{uid} -> Parent (or prompt link if Parent tab)
  const email = normalizeEmail(firebaseUser.email);
  if (!firebaseUser.emailVerified || !email) {
    return {
      state: 'signed_out',
      reasonVi:
        'Tài khoản Google chưa xác minh email. Học sinh hoặc Phụ huynh có thể đăng nhập trực tiếp bằng Mã học sinh và mật khẩu.',
    };
  }

  if (isBootstrappedAdminEmail(email)) {
    let directUserSnap;
    try {
      directUserSnap = await getDocFresh(doc(db, 'users', uid));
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
        userDoc: {
          ...userDoc,
          role: 'superadmin',
          status: 'active',
          allowedSubjects: ['scratch', 'blockly', 'python'],
          canCreateClasses: true,
          canAutoApproveClasses: true,
          canManageStudents: true,
        },
      };
    }

    const superadminProfile: UserAccountDoc = {
      uid,
      email,
      displayName:
        (firebaseUser.displayName ?? 'Superadmin HKICO')
          .trim()
          .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) || 'Superadmin HKICO',
      school: 'Ban tổ chức HKICO Arena',
      grade: 'Superadmin',
      targetAward: 'Quản trị toàn hệ thống HKICO',
      studentCode: 'SUPERADMIN',
      accountId: 'SUPERADMIN',
      classId: '',
      classCode: '',
      preferredSubject: 'blockly',
      allowedSubjects: ['scratch', 'blockly', 'python'],
      unlockedSubjects: ['scratch', 'blockly', 'python'],
      subjectPasses: {},
      lastDailyCoinResetKey: getGmt7DateKey(),
      lastWeeklyCoinResetKey: getGmt7WeekKey(),
      unlockedAvatars: [
        'mecha_fox_3d',
        'cyber_owl_3d',
        'astro_panda_3d',
        'quantum_bot_3d',
        'dragon_coder_3d',
        'holo_champion_3d',
      ],
      coinBalance: 999999,
      aiProCredits: 9999,
      canCreateClasses: true,
      canAutoApproveClasses: true,
      canManageStudents: true,
      avatarId: 'admin_crown_3d',
      role: 'superadmin',
      status: 'active',
      reminderSettings: DEFAULT_REMINDER_SETTINGS,
    };
    try {
      const {
        canCreateClasses: _cc,
        canAutoApproveClasses: _ca,
        canManageStudents: _cm,
        ...persistableProfile
      } = superadminProfile;
      await setDoc(doc(db, 'users', uid), {
        ...persistableProfile,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `users/${uid}`);
    }
    return { state: 'ready', userDoc: superadminProfile };
  }

  // If signing in explicitly from Parent tab, check parent profile first unless user is also a teacher
  let existingGoogleUserSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
  try {
    existingGoogleUserSnap = await getDocFresh(doc(db, 'users', uid));
  } catch {
    existingGoogleUserSnap = null;
  }

  if (
    preferredRole === 'parent' &&
    existingGoogleUserSnap &&
    existingGoogleUserSnap.exists()
  ) {
    const existingData = existingGoogleUserSnap.data() as Record<string, unknown>;
    if (existingData.role === 'parent' && existingData.linkedStudentAccountId) {
      const mapped = mapUserProfile(uid, existingData);
      if (mapped.status === 'suspended') {
        return { state: 'suspended' };
      }
      return { state: 'ready', userDoc: mapped };
    }
  }

  // Ensure a fresh verified Firebase Auth ID token is attached before teacher Firestore lookups
  try {
    await firebaseUser.getIdToken(true);
  } catch {
    // Proceed with current token if refresh fails transiently
  }

  // Teacher Google Sign-In lookup via SHA-256(email) invite document (fresh from server!), with verified-email fallback
  const emailHash = await computeEmailSha256Hex(email);
  let inviteSnap: Awaited<ReturnType<typeof getDoc>> | null = null;
  let inviteLookupError: unknown = null;

  try {
    inviteSnap = await getDocFresh(doc(db, 'teacher_invites', emailHash));
  } catch (err) {
    const firstClass = classifyTeacherAuthLookupError(err, email);
    console.warn('Teacher invite lookup error (attempt 1):', firstClass.code, err);
    if (firstClass.kind === 'quota' || firstClass.kind === 'network') {
      return { state: 'signed_out', reasonVi: firstClass.reasonVi };
    }
    if (firstClass.kind === 'permission') {
      try {
        await firebaseUser.getIdToken(true);
        inviteSnap = await getDocFresh(doc(db, 'teacher_invites', emailHash));
      } catch (retryErr) {
        inviteLookupError = retryErr;
        console.warn('Teacher invite lookup error (attempt 2):', retryErr);
      }
    } else {
      inviteLookupError = err;
    }
  }

  let teacher: TeacherAccount | null = null;
  let inviteExists = Boolean(inviteSnap && inviteSnap.exists());
  let inviteData: Record<string, unknown> | null =
    inviteSnap && inviteSnap.exists()
      ? (inviteSnap.data() as Record<string, unknown>)
      : null;

  if (inviteData) {
    const teacherId = String(inviteData.teacherId ?? '');
    if (inviteData.status === 'suspended') {
      return { state: 'suspended' };
    }
    if (!teacherId) {
      return {
        state: 'signed_out',
        reasonVi: 'Hồ sơ lời mời Giáo viên chưa hợp lệ. Vui lòng liên hệ Superadmin.',
      };
    }

    let teacherSnap;
    try {
      teacherSnap = await getDocFresh(doc(db, 'teacher_accounts', teacherId));
    } catch (error) {
      const classified = classifyTeacherAuthLookupError(error, email);
      return { state: 'signed_out', reasonVi: classified.reasonVi };
    }

    if (!teacherSnap.exists()) {
      return {
        state: 'signed_out',
        reasonVi: 'Không tìm thấy tài khoản Giáo viên. Vui lòng liên hệ Superadmin.',
      };
    }

    teacher = mapTeacherAccount(
      teacherSnap.id,
      teacherSnap.data() as Record<string, unknown>
    );
  } else {
    // Fallback: query teacher_accounts directly by verified email
    let fallbackError: unknown = null;
    try {
      const byLowerSnap = await getDocs(
        query(collection(db, 'teacher_accounts'), where('email', '==', email), limit(1))
      );
      let matchedDoc = byLowerSnap.docs[0] ?? null;
      const rawTokenEmail = (firebaseUser.email ?? '').trim();
      if (!matchedDoc && rawTokenEmail && rawTokenEmail !== email) {
        const byRawSnap = await getDocs(
          query(
            collection(db, 'teacher_accounts'),
            where('email', '==', rawTokenEmail),
            limit(1)
          )
        );
        matchedDoc = byRawSnap.docs[0] ?? null;
      }
      if (matchedDoc) {
        teacher = mapTeacherAccount(
          matchedDoc.id,
          matchedDoc.data() as Record<string, unknown>
        );
      }
    } catch (err) {
      fallbackError = err;
      console.warn('Teacher accounts fallback lookup error:', err);
    }

    if (!teacher) {
      // Check if already a linked Google Parent account
      if (existingGoogleUserSnap && existingGoogleUserSnap.exists()) {
        const existingData = existingGoogleUserSnap.data() as Record<string, unknown>;
        if (existingData.role === 'parent' && existingData.linkedStudentAccountId) {
          const mapped = mapUserProfile(uid, existingData);
          if (mapped.status === 'suspended') {
            return { state: 'suspended' };
          }
          return { state: 'ready', userDoc: mapped };
        }
      }

      if (preferredRole === 'parent') {
        return {
          state: 'needs_parent_link',
          email,
          displayName: (firebaseUser.displayName ?? '').trim(),
        };
      }

      const rootErr = fallbackError ?? inviteLookupError;
      if (rootErr) {
        const classified = classifyTeacherAuthLookupError(rootErr, email);
        return { state: 'signed_out', reasonVi: classified.reasonVi };
      }
      return {
        state: 'signed_out',
        reasonVi: `Email Google "${email}" chưa được Superadmin cấp quyền Giáo viên. Vui lòng dùng đúng email đã đăng ký, hoặc dùng tab Giáo viên với Mã GV + Mật khẩu nếu được cấp.`,
      };
    }
  }

  if (teacher.status === 'suspended') {
    return { state: 'suspended' };
  }

  // Self-heal missing or stale teacher_invites/{emailHash} or claim UID on first sign-in
  if (!inviteExists) {
    try {
      await setDoc(doc(db, 'teacher_invites', emailHash), {
        emailHash,
        email: teacher.email || email,
        teacherId: teacher.id,
        status: 'active',
        allowedSubjects: teacher.allowedSubjects,
        claimedUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      inviteExists = true;
      inviteData = { claimedUid: uid, teacherId: teacher.id, status: 'active' };
    } catch (healErr) {
      console.warn('Non-fatal teacher_invites self-heal skipped:', healErr);
    }
  } else if (
    inviteData &&
    (String(inviteData.teacherId ?? '') !== teacher.id ||
      String(inviteData.status ?? '') !== 'active')
  ) {
    try {
      await updateDoc(doc(db, 'teacher_invites', emailHash), {
        teacherId: teacher.id,
        status: 'active',
        allowedSubjects: teacher.allowedSubjects,
        claimedUid: uid,
        updatedAt: serverTimestamp(),
      });
      inviteData = {
        ...inviteData,
        teacherId: teacher.id,
        status: 'active',
        claimedUid: uid,
      };
    } catch (repairErr) {
      console.warn('Non-fatal stale teacher_invites repair skipped:', repairErr);
    }
  }

  if (teacher.claimedUid !== uid || (inviteExists && inviteData?.claimedUid !== uid)) {
    try {
      const batch = writeBatch(db);
      if (inviteExists && inviteData?.claimedUid !== uid) {
        batch.update(doc(db, 'teacher_invites', emailHash), {
          claimedUid: uid,
          updatedAt: serverTimestamp(),
        });
      }
      if (teacher.claimedUid !== uid) {
        batch.update(doc(db, 'teacher_accounts', teacher.id), {
          claimedUid: uid,
          updatedAt: serverTimestamp(),
        });
      }
      await batch.commit();
    } catch {
      // Non-fatal if already claimed concurrently
    }
  }

  return ensureTeacherUserProfile({
    profileId: uid,
    teacher,
    email,
    fallbackDisplayName: firebaseUser.displayName ?? undefined,
  });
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
  let createdAnonSession = false;
  if (!currentUser || !currentUser.isAnonymous) {
    try {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
      createdAnonSession = true;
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

  const cleanupOrphanAnon = async () => {
    if (createdAnonSession) {
      await signOut(auth).catch(() => {});
    }
  };

  let codeSnap;
  try {
    codeSnap = await getDoc(doc(db, 'account_codes', code));
  } catch (error) {
    await cleanupOrphanAnon();
    handleFirestoreError(error, OperationType.GET, `account_codes/${code}`);
  }

  if (!codeSnap.exists()) {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: `Không tìm thấy mã học sinh "${code}". Vui lòng kiểm tra lại với giáo viên.`,
    };
  }

  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.role === 'teacher') {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi:
        'Mã này là Mã Giáo viên. Vui lòng chọn tab "Giáo viên" trên thanh đăng nhập.',
    };
  }
  if (codeData.status === 'suspended') {
    await cleanupOrphanAnon();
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
    await cleanupOrphanAnon();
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
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi:
        'Mã học sinh hoặc mật khẩu không đúng (hoặc tài khoản chưa được thiết lập mật khẩu).',
    };
  }

  let accSnap;
  try {
    accSnap = await getDocFresh(doc(db, 'student_accounts', accountId));
  } catch (error) {
    await cleanupOrphanAnon();
    handleFirestoreError(error, OperationType.GET, `student_accounts/${accountId}`);
  }

  if (!accSnap.exists()) {
    await cleanupOrphanAnon();
    return { ok: false, errorVi: 'Không tìm thấy hồ sơ học sinh.' };
  }

  const acc = mapStudentAccount(
    accSnap.id,
    accSnap.data() as Record<string, unknown>
  );
  if (acc.status === 'suspended') {
    await signOut(auth).catch(() => {});
    return {
      ok: false,
      errorVi: 'Tài khoản này hiện đang bị Quản trị viên tạm khóa.',
    };
  }

  try {
    const userDoc = await ensureStudentUserProfile(acc.id, acc, acc.email, code);
    return { ok: true, userDoc };
  } catch (error) {
    const opType =
      error instanceof StudentProfileInitError
        ? error.stage === 'create'
          ? OperationType.CREATE
          : OperationType.GET
        : OperationType.WRITE;
    handleFirestoreError(error, opType, `users/${acc.id}`);
  }
}

export async function signInWithTeacherCodeAndPassword(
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
      errorVi:
        'Mã giáo viên không hợp lệ (ví dụ: GV-0001). Vui lòng kiểm tra lại với Superadmin.',
    };
  }
  const pwCheck = validateStudentPassword(rawPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu (tối thiểu 4 ký tự).' };
  }

  let currentUser = auth.currentUser;
  let createdAnonSession = false;
  if (!currentUser || !currentUser.isAnonymous) {
    try {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
      createdAnonSession = true;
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
            'Đăng nhập ẩn danh (Anonymous Auth) chưa được bật trên Firebase Console. Vui lòng bật Anonymous Auth hoặc dùng nút Đăng nhập Google.',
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

  const cleanupOrphanAnon = async () => {
    if (createdAnonSession) {
      await signOut(auth).catch(() => {});
    }
  };

  let codeSnap;
  try {
    codeSnap = await getDocFresh(doc(db, 'account_codes', code));
  } catch (error) {
    await cleanupOrphanAnon();
    handleFirestoreError(error, OperationType.GET, `account_codes/${code}`);
  }

  if (!codeSnap.exists()) {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: `Không tìm thấy Mã giáo viên "${code}". Nếu tài khoản mới được tạo trước bản cập nhật này, vui lòng liên hệ Superadmin đặt mật khẩu hoặc dùng Đăng nhập Google.`,
    };
  }

  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.role !== 'teacher') {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi:
        'Mã này thuộc tài khoản Học sinh. Vui lòng chuyển sang tab "Học sinh" hoặc "Phụ huynh".',
    };
  }
  if (codeData.status === 'suspended') {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: 'Tài khoản Giáo viên này hiện đang bị Superadmin tạm khóa.',
    };
  }

  const teacherId = String(codeData.accountId ?? '');
  const credentialVersion =
    typeof codeData.credentialVersion === 'number' ? codeData.credentialVersion : 1;
  if (!teacherId) {
    await cleanupOrphanAnon();
    return { ok: false, errorVi: 'Dữ liệu Mã giáo viên chưa hợp lệ.' };
  }

  const proofKey = await computeStudentProofKey(code, pwCheck.password);
  const teacherSessionRef = doc(db, 'teacher_sessions', currentUser.uid);
  try {
    await deleteDoc(teacherSessionRef);
  } catch {
    // Ignore if doc does not exist
  }

  try {
    await setDoc(teacherSessionRef, {
      authUid: currentUser.uid,
      teacherCode: code,
      teacherId,
      accountId: teacherId,
      proofKey,
      credentialVersion,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi:
        'Mã giáo viên hoặc mật khẩu chưa chính xác (hoặc tài khoản chưa được thiết lập mật khẩu đăng nhập nhanh).',
    };
  }

  let teacherSnap;
  try {
    teacherSnap = await getDocFresh(doc(db, 'teacher_accounts', teacherId));
  } catch (error) {
    await cleanupOrphanAnon();
    const classified = classifyTeacherAuthLookupError(error, code);
    return { ok: false, errorVi: classified.reasonVi };
  }

  if (!teacherSnap.exists()) {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: 'Không tìm thấy hồ sơ Giáo viên tương ứng. Vui lòng liên hệ Superadmin.',
    };
  }

  const teacher = mapTeacherAccount(
    teacherSnap.id,
    teacherSnap.data() as Record<string, unknown>
  );
  if (teacher.status === 'suspended') {
    await signOut(auth).catch(() => {});
    return {
      ok: false,
      errorVi: 'Tài khoản Giáo viên này hiện đang bị Superadmin tạm khóa.',
    };
  }

  const resolved = await ensureTeacherUserProfile({
    profileId: teacher.id,
    teacher,
    email: teacher.email,
  });
  if (resolved.state === 'suspended') {
    await signOut(auth).catch(() => {});
    return {
      ok: false,
      errorVi: 'Tài khoản Giáo viên này hiện đang bị Superadmin tạm khóa.',
    };
  }
  return { ok: true, userDoc: resolved.userDoc };
}

export async function signInAsParentWithStudentCode(
  rawStudentCode: string,
  rawPassword: string
): Promise<
  | { ok: true; userDoc: UserAccountDoc }
  | { ok: false; errorVi: string; providerDisabled?: boolean }
> {
  const code = normalizeStudentCode(rawStudentCode);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(code)) {
    return {
      ok: false,
      errorVi:
        'Mã học sinh của con chưa đúng định dạng (ví dụ: TE-210404). Vui lòng kiểm tra lại.',
    };
  }
  const pwCheck = validateStudentPassword(rawPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu học sinh của con (tối thiểu 4 ký tự).' };
  }

  let currentUser = auth.currentUser;
  let createdAnonSession = false;
  if (!currentUser || !currentUser.isAnonymous) {
    try {
      const cred = await signInAnonymously(auth);
      currentUser = cred.user;
      createdAnonSession = true;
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
            'Đăng nhập ẩn danh (Anonymous Auth) chưa được bật trên Firebase Console cho dự án này.',
        };
      }
      return {
        ok: false,
        errorVi:
          error instanceof Error
            ? `Không thể khởi tạo phiên Phụ huynh: ${error.message}`
            : 'Không thể khởi tạo phiên Phụ huynh.',
      };
    }
  }

  const cleanupOrphanAnon = async () => {
    if (createdAnonSession) {
      await signOut(auth).catch(() => {});
    }
  };

  let codeSnap;
  try {
    codeSnap = await getDocFresh(doc(db, 'account_codes', code));
  } catch (error) {
    await cleanupOrphanAnon();
    handleFirestoreError(error, OperationType.GET, `account_codes/${code}`);
  }

  if (!codeSnap.exists()) {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: `Không tìm thấy Mã học sinh "${code}". Vui lòng kiểm tra lại với giáo viên hoặc con em mình.`,
    };
  }

  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.role === 'teacher') {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: 'Mã này là Mã Giáo viên. Vui lòng chuyển sang tab "Giáo viên".',
    };
  }
  if (codeData.status === 'suspended') {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: 'Tài khoản học sinh này hiện đang bị Quản trị viên tạm khóa.',
    };
  }

  const accountId = String(codeData.accountId ?? '');
  const credentialVersion =
    typeof codeData.credentialVersion === 'number' ? codeData.credentialVersion : 1;
  if (!accountId) {
    await cleanupOrphanAnon();
    return { ok: false, errorVi: 'Dữ liệu liên kết học sinh chưa hợp lệ.' };
  }

  const proofKey = await computeStudentProofKey(code, pwCheck.password);
  const sessionRef = doc(db, 'student_sessions', currentUser.uid);
  try {
    await deleteDoc(sessionRef);
  } catch {
    // Ignore
  }

  try {
    await setDoc(sessionRef, {
      authUid: currentUser.uid,
      studentCode: code,
      accountId,
      sessionRole: 'parent',
      proofKey,
      credentialVersion,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    await cleanupOrphanAnon();
    return {
      ok: false,
      errorVi: 'Mã học sinh hoặc mật khẩu không đúng.',
    };
  }

  let accSnap;
  try {
    accSnap = await getDocFresh(doc(db, 'student_accounts', accountId));
  } catch (error) {
    await cleanupOrphanAnon();
    handleFirestoreError(error, OperationType.GET, `student_accounts/${accountId}`);
  }

  if (!accSnap.exists()) {
    await cleanupOrphanAnon();
    return { ok: false, errorVi: 'Không tìm thấy hồ sơ học sinh.' };
  }

  const childAcc = mapStudentAccount(
    accSnap.id,
    accSnap.data() as Record<string, unknown>
  );
  if (childAcc.status === 'suspended') {
    await signOut(auth).catch(() => {});
    return { ok: false, errorVi: 'Tài khoản học sinh này đang bị tạm khóa.' };
  }

  const parentDoc = await ensureParentUserProfile({
    profileId: `parent_${childAcc.id}`,
    childAcc,
    email: childAcc.email,
  });
  return { ok: true, userDoc: parentDoc };
}

export async function linkGoogleParentToStudent(
  rawStudentCode: string,
  rawPassword: string
): Promise<{ ok: true; userDoc: UserAccountDoc } | { ok: false; errorVi: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.isAnonymous || !currentUser.emailVerified) {
    return {
      ok: false,
      errorVi: 'Phiên Google không hợp lệ. Vui lòng đăng nhập lại bằng Google.',
    };
  }
  const code = normalizeStudentCode(rawStudentCode);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(code)) {
    return {
      ok: false,
      errorVi: 'Mã học sinh chưa đúng định dạng (ví dụ: TE-210404).',
    };
  }
  const pwCheck = validateStudentPassword(rawPassword);
  if (!pwCheck.valid) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu học sinh (tối thiểu 4 ký tự).' };
  }

  let codeSnap;
  try {
    codeSnap = await getDocFresh(doc(db, 'account_codes', code));
  } catch (error) {
    return {
      ok: false,
      errorVi: 'Không thể kiểm tra Mã học sinh lúc này. Vui lòng thử lại.',
    };
  }
  if (!codeSnap.exists()) {
    return {
      ok: false,
      errorVi: `Không tìm thấy Mã học sinh "${code}".`,
    };
  }
  const codeData = codeSnap.data() as Record<string, unknown>;
  if (codeData.role === 'teacher') {
    return {
      ok: false,
      errorVi: 'Mã này là Mã Giáo viên, không phải Mã học sinh.',
    };
  }
  const accountId = String(codeData.accountId ?? '');
  const credentialVersion =
    typeof codeData.credentialVersion === 'number' ? codeData.credentialVersion : 1;
  if (!accountId) {
    return { ok: false, errorVi: 'Dữ liệu học sinh chưa hợp lệ.' };
  }

  const proofKey = await computeStudentProofKey(code, pwCheck.password);
  const sessionRef = doc(db, 'student_sessions', currentUser.uid);
  try {
    await deleteDoc(sessionRef);
  } catch {
    // Ignore
  }

  try {
    await setDoc(sessionRef, {
      authUid: currentUser.uid,
      studentCode: code,
      accountId,
      sessionRole: 'parent',
      proofKey,
      credentialVersion,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch {
    return {
      ok: false,
      errorVi: 'Mã học sinh hoặc mật khẩu không đúng.',
    };
  }

  const accSnap = await getDocFresh(doc(db, 'student_accounts', accountId));
  if (!accSnap.exists()) {
    return { ok: false, errorVi: 'Không tìm thấy hồ sơ học sinh.' };
  }
  const childAcc = mapStudentAccount(
    accSnap.id,
    accSnap.data() as Record<string, unknown>
  );
  const parentDoc = await ensureParentUserProfile({
    profileId: currentUser.uid,
    childAcc,
    email: currentUser.email ?? '',
    displayName: currentUser.displayName
      ? `Phụ huynh · ${currentUser.displayName}`
      : undefined,
  });
  return { ok: true, userDoc: parentDoc };
}

export function subscribeUserAttempts(
  profileId: string,
  onData: (attempts: ExamAttempt[]) => void
): () => void {
  const path = `users/${profileId}/attempts`;
  const q = query(collection(db, path), orderBy('completedAt', 'desc'), limit(120));
  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) =>
        mapAttemptDoc(d.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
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
      reportFirestoreListenerError(error, OperationType.GET, path);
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
  avatarId?: AvatarId,
  gamificationMeta?: {
    xp?: number;
    level?: number;
    streakDays?: number;
    weeklyXp?: number;
    classId?: string;
    weekKey?: string;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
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
        ...(typeof gamificationMeta?.xp === 'number'
          ? { xp: Math.max(0, Math.min(10_000_000, Math.round(gamificationMeta.xp))) }
          : {}),
        ...(typeof gamificationMeta?.level === 'number'
          ? { level: Math.max(1, Math.min(999, Math.round(gamificationMeta.level))) }
          : {}),
        ...(typeof gamificationMeta?.streakDays === 'number'
          ? {
              streakDays: Math.max(
                0,
                Math.min(3650, Math.round(gamificationMeta.streakDays))
              ),
            }
          : {}),
        ...(typeof gamificationMeta?.weeklyXp === 'number'
          ? {
              weeklyXp: Math.max(
                0,
                Math.min(1_000_000, Math.round(gamificationMeta.weeklyXp))
              ),
            }
          : {}),
        ...(gamificationMeta?.classId
          ? { classId: normalizeClassCode(gamificationMeta.classId) }
          : {}),
        ...(gamificationMeta?.weekKey
          ? { weekKey: gamificationMeta.weekKey.slice(0, 16) }
          : {}),
        completedAt: attemptFields.completedAt,
        createdAt: serverTimestamp(),
      });
    }

    batch.delete(doc(db, 'users', profileId, 'active_session', 'current'));
    await batch.commit();
    invalidateFirestoreCachePrefix('leaderboard:');
    invalidateFirestoreCachePrefix(`attempts:${profileId}`);
    invalidateFirestoreCachePrefix(`parent_bundle:${profileId}`);
    return { ok: true };
  } catch (error) {
    reportSoftFirestoreReadError(error, path);
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(
        error,
        'lưu bài làm lên Cloud (kết quả vẫn đã được giữ trên máy)'
      ),
    };
  }
}

export async function persistGamificationProgress(
  profileId: string,
  updates: {
    xp: number;
    level: number;
    streakDays: number;
    longestStreak: number;
    lastStudyDateKey: string;
    badgeIds: string[];
    weeklyXp: number;
    weeklyXpWeekKey: string;
  }
): Promise<void> {
  const safeProfileId = sanitizeId(profileId);
  if (!safeProfileId) return;
  try {
    await updateDoc(doc(db, 'users', safeProfileId), {
      xp: Math.max(0, Math.min(10_000_000, Math.round(updates.xp))),
      level: Math.max(1, Math.min(999, Math.round(updates.level))),
      streakDays: Math.max(0, Math.min(3650, Math.round(updates.streakDays))),
      longestStreak: Math.max(0, Math.min(3650, Math.round(updates.longestStreak))),
      lastStudyDateKey: updates.lastStudyDateKey.slice(0, 16),
      badgeIds: updates.badgeIds.slice(0, 60),
      weeklyXp: Math.max(0, Math.min(1_000_000, Math.round(updates.weeklyXp))),
      weeklyXpWeekKey: updates.weeklyXpWeekKey.slice(0, 16),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Non-fatal gamification sync skipped:', err);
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
    invalidateFirestoreCachePrefix('leaderboard:');
    invalidateFirestoreCachePrefix(`attempts:${profileId}`);
    invalidateFirestoreCachePrefix(`parent_bundle:${profileId}`);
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
  if (!auth.currentUser) return;
  const path = `users/${profileId}`;
  const isAnonymousStudent = Boolean(auth.currentUser.isAnonymous);
  const updateBody = {
    ...buildUserPreferencesUpdatePayload(patch, {
      allowGradeEdit: !isAnonymousStudent && patch.grade !== undefined,
      allowPreferredSubjectEdit: patch.preferredSubject !== undefined,
    }),
    updatedAt: serverTimestamp(),
  };
  try {
    await updateDoc(doc(db, 'users', profileId), updateBody);
  } catch (error) {
    if (isPermissionDeniedError(error) && auth.currentUser) {
      try {
        await auth.currentUser.getIdToken(true);
        await updateDoc(doc(db, 'users', profileId), {
          ...updateBody,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (retryError) {
        console.warn('Preferences update denied keys:', Object.keys(updateBody));
        handleFirestoreError(retryError, OperationType.UPDATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateUserWalletInCloud(
  profileId: string,
  patch: UserWalletPatchInput
): Promise<void> {
  if (!auth.currentUser) return;
  const safeProfileId = sanitizeId(profileId);
  const { payload, hasFields } = buildUserWalletUpdatePayload(
    patch,
    normalizeAvatarId
  );
  if (!hasFields) return;

  const path = `users/${safeProfileId}`;
  try {
    await updateDoc(doc(db, 'users', safeProfileId), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    if (isPermissionDeniedError(error) && auth.currentUser) {
      try {
        await auth.currentUser.getIdToken(true);
        await updateDoc(doc(db, 'users', safeProfileId), {
          ...payload,
          updatedAt: serverTimestamp(),
        });
        return;
      } catch (retryError) {
        console.warn('Wallet update denied keys:', Object.keys(payload));
        handleFirestoreError(retryError, OperationType.UPDATE, path);
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeUserProfileDoc(
  profileId: string,
  onData: (userDoc: UserAccountDoc | null) => void
): () => void {
  const path = `users/${profileId}`;
  return onSnapshot(
    doc(db, 'users', profileId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapUserProfile(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.GET, path);
    }
  );
}

export async function refreshUserProfileDocFromServer(
  profileId: string
): Promise<UserAccountDoc | null> {
  const safeId = sanitizeId(profileId);
  if (!safeId) return null;
  const userRef = doc(db, 'users', safeId);
  try {
    const snap = await getDocFromServer(userRef);
    if (!snap.exists()) return null;
    return mapUserProfile(snap.id, snap.data() as Record<string, unknown>);
  } catch {
    try {
      const snap = await getDoc(userRef);
      if (!snap.exists()) return null;
      return mapUserProfile(snap.id, snap.data() as Record<string, unknown>);
    } catch {
      return null;
    }
  }
}

function mapLeaderboardEntryDoc(
  docId: string,
  data: Record<string, unknown>,
  currentProfileId: string
): LeaderboardEntry {
  const studentName = String(data.studentName ?? '');
  const examId = Number(data.examId ?? 1);
  return {
    id: String(data.id ?? docId),
    studentName,
    school: String(data.school ?? ''),
    avatarId: normalizeAvatarId(
      data.avatarId ?? pickDefaultAvatarId(studentName || docId)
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
    ...(typeof data.xp === 'number' ? { xp: data.xp } : {}),
    ...(typeof data.level === 'number' ? { level: data.level } : {}),
    ...(typeof data.streakDays === 'number' ? { streakDays: data.streakDays } : {}),
    ...(typeof data.weeklyXp === 'number' ? { weeklyXp: data.weeklyXp } : {}),
    ...(typeof data.classId === 'string' && data.classId
      ? { classId: data.classId }
      : {}),
    ...(typeof data.weekKey === 'string' && data.weekKey
      ? { weekKey: data.weekKey }
      : {}),
    completedAt: String(data.completedAt ?? ''),
    isCurrentUser: data.userId === currentProfileId,
    isAppParticipant: true,
  };
}

export async function fetchLeaderboardFromCloud(
  currentProfileId: string,
  maxEntries = 60,
  forceRefresh = false
): Promise<LeaderboardEntry[]> {
  return getCachedOrFetch(
    `leaderboard:${currentProfileId}:${maxEntries}`,
    async () => {
      const q = query(
        collection(db, 'leaderboard'),
        orderBy('createdAt', 'desc'),
        limit(maxEntries)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) =>
        mapLeaderboardEntryDoc(d.id, d.data() as Record<string, unknown>, currentProfileId)
      );
    },
    { ttlMs: 90_000, forceRefresh }
  );
}

export function subscribeLeaderboardFromCloud(
  currentProfileId: string,
  onData: (entries: LeaderboardEntry[]) => void
): () => void {
  const path = 'leaderboard';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const items: LeaderboardEntry[] = snap.docs.map((d) =>
        mapLeaderboardEntryDoc(d.id, d.data() as Record<string, unknown>, currentProfileId)
      );
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

// --- Superadmin Teacher Provisioning Services ---

export async function fetchAllTeacherAccounts(
  forceRefresh = false
): Promise<TeacherAccount[]> {
  return getCachedOrFetch(
    'teachers:all',
    async () => {
      const snap = await getDocs(query(collection(db, 'teacher_accounts'), limit(150)));
      return snap.docs
        .map((d) => mapTeacherAccount(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchMyTeacherAccount(
  teacherId: string,
  forceRefresh = false
): Promise<TeacherAccount | null> {
  const safeId = sanitizeId(teacherId);
  if (!safeId) return null;
  return getCachedOrFetch(
    `teachers:one:${safeId}`,
    async () => {
      const snap = await getDocFresh(doc(db, 'teacher_accounts', safeId));
      if (!snap.exists()) return null;
      return mapTeacherAccount(snap.id, snap.data() as Record<string, unknown>);
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export function subscribeAllTeacherAccounts(
  onData: (teachers: TeacherAccount[]) => void
): () => void {
  const path = 'teacher_accounts';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const items = snap.docs
        .map((d) => mapTeacherAccount(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export async function superadminProvisionTeacherAccount(
  superadminUid: string,
  draft: TeacherAccountDraftInput
): Promise<
  | {
      ok: true;
      teacherId: string;
      teacherCode: string;
      email: string;
      initialPassword: string;
    }
  | { ok: false; errorVi: string }
> {
  const validation = validateTeacherAccountInput(draft);
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu giáo viên chưa hợp lệ.' };
  }
  const clean = validation.sanitized;
  const emailHash = await computeEmailSha256Hex(clean.email);
  const initialPassword = clean.password || generateStudentPassword(8);

  try {
    const existingInvite = await getDocFresh(doc(db, 'teacher_invites', emailHash));
    if (existingInvite.exists()) {
      return {
        ok: false,
        errorVi: `Email Google "${clean.email}" đã được cấp tài khoản giáo viên trước đó.`,
      };
    }
    const existingCodeDoc = await getDocFresh(doc(db, 'account_codes', clean.teacherCode));
    if (existingCodeDoc.exists()) {
      return {
        ok: false,
        errorVi: `Mã tài khoản "${clean.teacherCode}" đã tồn tại trên hệ thống. Vui lòng chọn mã khác.`,
      };
    }
    const dupCodeSnap = await getDocs(
      query(
        collection(db, 'teacher_accounts'),
        where('teacherCode', '==', clean.teacherCode),
        limit(1)
      )
    );
    if (!dupCodeSnap.empty) {
      return {
        ok: false,
        errorVi: `Mã giáo viên "${clean.teacherCode}" đã được sử dụng. Vui lòng chọn mã khác.`,
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `teacher_invites/${emailHash}`);
  }

  const teacherId = `tch_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const proofKey = await computeStudentProofKey(clean.teacherCode, initialPassword);
  const verifierHash = await computeVerifierHashBase64(proofKey);
  const path = `teacher_accounts/${teacherId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'teacher_accounts', teacherId), {
      id: teacherId,
      teacherCode: clean.teacherCode,
      email: clean.email,
      emailHash,
      fullName: clean.fullName,
      phone: clean.phone,
      school: clean.school,
      allowedSubjects: clean.allowedSubjects,
      canCreateClasses: clean.canCreateClasses,
      canAutoApproveClasses: clean.canAutoApproveClasses,
      canManageStudents: clean.canManageStudents,
      status: 'active',
      credentialVersion: 1,
      hasPassword: true,
      notes: clean.notes,
      claimedUid: null,
      createdByUid: superadminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teacher_invites', emailHash), {
      emailHash,
      email: clean.email,
      teacherId,
      status: 'active',
      allowedSubjects: clean.allowedSubjects,
      claimedUid: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'account_codes', clean.teacherCode), {
      code: clean.teacherCode,
      accountId: teacherId,
      role: 'teacher',
      status: 'active',
      credentialVersion: 1,
      claimedUid: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.set(doc(db, 'teacher_credentials', clean.teacherCode), {
      code: clean.teacherCode,
      teacherId,
      accountId: teacherId,
      verifierHash,
      credentialVersion: 1,
      updatedByUid: superadminUid,
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    invalidateFirestoreCachePrefix('teachers:');
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }

  return {
    ok: true,
    teacherId,
    teacherCode: clean.teacherCode,
    email: clean.email,
    initialPassword,
  };
}

export async function superadminSetOrResetTeacherPassword(
  superadminUid: string,
  teacher: TeacherAccount,
  rawPassword: string
): Promise<
  | { ok: true; nextCredentialVersion: number; password: string }
  | { ok: false; errorVi: string }
> {
  const pwCheck = validateStudentPassword(rawPassword);
  if (!pwCheck.valid) {
    return {
      ok: false,
      errorVi: pwCheck.errorVi ?? 'Mật khẩu mới chưa hợp lệ.',
    };
  }
  const code = normalizeStudentCode(teacher.teacherCode);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(code)) {
    return { ok: false, errorVi: 'Mã giáo viên không hợp lệ.' };
  }
  const nextVersion = Math.max(1, Number(teacher.credentialVersion ?? 1)) + 1;
  const proofKey = await computeStudentProofKey(code, pwCheck.password);
  const verifierHash = await computeVerifierHashBase64(proofKey);

  try {
    const codeRef = doc(db, 'account_codes', code);
    const credRef = doc(db, 'teacher_credentials', code);
    const [codeSnap, credSnap] = await Promise.all([
      getDocFresh(codeRef),
      getDocFresh(credRef),
    ]);
    const batch = writeBatch(db);
    batch.update(doc(db, 'teacher_accounts', teacher.id), {
      credentialVersion: nextVersion,
      hasPassword: true,
      updatedAt: serverTimestamp(),
    });
    if (codeSnap.exists()) {
      batch.update(codeRef, {
        role: 'teacher',
        status: teacher.status,
        credentialVersion: nextVersion,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(codeRef, {
        code,
        accountId: teacher.id,
        role: 'teacher',
        status: teacher.status,
        credentialVersion: nextVersion,
        claimedUid: teacher.claimedUid ?? null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    if (credSnap.exists()) {
      batch.update(credRef, {
        verifierHash,
        credentialVersion: nextVersion,
        updatedByUid: superadminUid,
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(credRef, {
        code,
        teacherId: teacher.id,
        accountId: teacher.id,
        verifierHash,
        credentialVersion: nextVersion,
        updatedByUid: superadminUid,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
    invalidateFirestoreCachePrefix('teachers:');
    return { ok: true, nextCredentialVersion: nextVersion, password: pwCheck.password };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `teacher_credentials/${code}`);
  }
}

export async function superadminUpdateTeacherAccount(
  teacher: TeacherAccount,
  updates: {
    fullName: string;
    phone?: string;
    school: string;
    allowedSubjects: CourseSubject[];
    canCreateClasses: boolean;
    canAutoApproveClasses?: boolean;
    canManageStudents: boolean;
    status: AccountStatus;
    notes: string;
  }
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  const validation = validateTeacherAccountInput({
    teacherCode: teacher.teacherCode,
    email: teacher.email,
    fullName: updates.fullName,
    phone: updates.phone,
    school: updates.school,
    allowedSubjects: updates.allowedSubjects,
    canCreateClasses: updates.canCreateClasses,
    canAutoApproveClasses:
      updates.canAutoApproveClasses ?? Boolean(teacher.canAutoApproveClasses),
    canManageStudents: updates.canManageStudents,
    notes: updates.notes,
  });
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu cập nhật chưa hợp lệ.' };
  }
  const clean = validation.sanitized;
  const emailHash = teacher.emailHash || (await computeEmailSha256Hex(teacher.email));

  const path = `teacher_accounts/${teacher.id}`;
  try {
    // Resolve linked users/{uid} doc even if claimedUid was previously null
    const linkedUserUids = new Set<string>();
    if (teacher.claimedUid) {
      const userSnap = await getDoc(doc(db, 'users', teacher.claimedUid));
      if (userSnap.exists()) {
        linkedUserUids.add(teacher.claimedUid);
      }
    }
    if (linkedUserUids.size === 0) {
      const byTeacherSnap = await getDocs(
        query(collection(db, 'users'), where('teacherId', '==', teacher.id), limit(3))
      );
      for (const uDoc of byTeacherSnap.docs) {
        linkedUserUids.add(uDoc.id);
      }
    }
    const repairedClaimedUid =
      teacher.claimedUid || Array.from(linkedUserUids)[0] || null;

    const inviteRef = doc(db, 'teacher_invites', emailHash);
    const inviteSnap = await getDoc(inviteRef);

    const batch = writeBatch(db);
    batch.update(doc(db, 'teacher_accounts', teacher.id), {
      fullName: clean.fullName,
      phone: clean.phone,
      school: clean.school,
      allowedSubjects: clean.allowedSubjects,
      canCreateClasses: clean.canCreateClasses,
      canAutoApproveClasses: clean.canAutoApproveClasses,
      canManageStudents: clean.canManageStudents,
      status: updates.status,
      notes: clean.notes,
      ...(repairedClaimedUid && repairedClaimedUid !== teacher.claimedUid
        ? { claimedUid: repairedClaimedUid }
        : {}),
      updatedAt: serverTimestamp(),
    });
    if (inviteSnap.exists()) {
      batch.update(inviteRef, {
        status: updates.status,
        allowedSubjects: clean.allowedSubjects,
        ...(repairedClaimedUid && repairedClaimedUid !== teacher.claimedUid
          ? { claimedUid: repairedClaimedUid }
          : {}),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.set(inviteRef, {
        emailHash,
        email: teacher.email,
        teacherId: teacher.id,
        status: updates.status,
        allowedSubjects: clean.allowedSubjects,
        claimedUid: repairedClaimedUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    for (const linkedUid of linkedUserUids) {
      batch.update(doc(db, 'users', linkedUid), {
        displayName: clean.fullName,
        phone: clean.phone,
        school: clean.school,
        studentCode: teacher.teacherCode,
        accountId: teacher.id,
        teacherId: teacher.id,
        allowedSubjects: clean.allowedSubjects,
        unlockedSubjects: clean.allowedSubjects,
        status: updates.status,
        updatedAt: serverTimestamp(),
      });
    }

    // Keep teacherName & teacherUid synced on existing classes owned by this teacher
    if (clean.fullName !== teacher.fullName || repairedClaimedUid) {
      const teacherClassesSnap = await getDocs(
        query(collection(db, 'classes'), where('teacherId', '==', teacher.id), limit(100))
      );
      for (const clsDoc of teacherClassesSnap.docs) {
        const clsData = clsDoc.data() as Record<string, unknown>;
        const needsName = String(clsData.teacherName ?? '') !== clean.fullName;
        const needsUid =
          Boolean(repairedClaimedUid) &&
          String(clsData.teacherUid ?? '') !== repairedClaimedUid;
        if (needsName || needsUid) {
          batch.update(clsDoc.ref, {
            ...(needsName ? { teacherName: clean.fullName } : {}),
            ...(needsUid && repairedClaimedUid ? { teacherUid: repairedClaimedUid } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }
    }

    await batch.commit();
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
  return { ok: true };
}

export function subscribeMyTeacherAccount(
  teacherId: string,
  onData: (teacher: TeacherAccount | null) => void
): () => void {
  const safeId = sanitizeId(teacherId);
  if (!safeId) {
    onData(null);
    return () => {};
  }
  const path = `teacher_accounts/${safeId}`;
  return onSnapshot(
    doc(db, 'teacher_accounts', safeId),
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      onData(mapTeacherAccount(snap.id, snap.data() as Record<string, unknown>));
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.GET, path);
    }
  );
}

export async function superadminGrantTeacherClassCapability(
  teacherId: string,
  updates: {
    canCreateClasses?: boolean;
    canAutoApproveClasses?: boolean;
    canManageStudents?: boolean;
    allowedSubjects?: CourseSubject[];
  }
): Promise<void> {
  const safeId = sanitizeId(teacherId);
  if (!safeId) return;
  const path = `teacher_accounts/${safeId}`;
  const effectiveCanCreateClasses =
    updates.canAutoApproveClasses === true ? true : updates.canCreateClasses;
  const cleanSubjects = Array.isArray(updates.allowedSubjects)
    ? Array.from(new Set(updates.allowedSubjects.map((s) => normalizeSubject(s))))
    : undefined;
  if (cleanSubjects && cleanSubjects.length === 0) {
    throw new Error('Giáo viên phải được cấp quyền ít nhất 1 môn học.');
  }

  try {
    const teacherRef = doc(db, 'teacher_accounts', safeId);
    const teacherSnap = await getDoc(teacherRef);
    if (!teacherSnap.exists()) {
      throw new Error('Không tìm thấy hồ sơ giáo viên để cập nhật quyền.');
    }
    const existingData = teacherSnap.data() as Record<string, unknown>;
    const existingTeacher = mapTeacherAccount(teacherSnap.id, existingData);

    const batch = writeBatch(db);
    batch.update(teacherRef, {
      // Ensure required blueprint fields exist even on legacy docs
      canCreateClasses:
        typeof effectiveCanCreateClasses === 'boolean'
          ? effectiveCanCreateClasses
          : existingTeacher.canCreateClasses,
      canManageStudents:
        typeof updates.canManageStudents === 'boolean'
          ? updates.canManageStudents
          : existingTeacher.canManageStudents,
      ...(typeof updates.canAutoApproveClasses === 'boolean'
        ? { canAutoApproveClasses: updates.canAutoApproveClasses }
        : {}),
      ...(cleanSubjects ? { allowedSubjects: cleanSubjects } : {}),
      notes: typeof existingData.notes === 'string' ? existingData.notes : '',
      updatedAt: serverTimestamp(),
    });

    if (cleanSubjects && existingTeacher.email) {
      const emailHash =
        existingTeacher.emailHash || (await computeEmailSha256Hex(existingTeacher.email));
      const inviteRef = doc(db, 'teacher_invites', emailHash);
      const inviteSnap = await getDoc(inviteRef);
      if (inviteSnap.exists()) {
        batch.update(inviteRef, {
          allowedSubjects: cleanSubjects,
          updatedAt: serverTimestamp(),
        });
      } else {
        batch.set(inviteRef, {
          emailHash,
          email: existingTeacher.email,
          teacherId: existingTeacher.id,
          status: existingTeacher.status,
          allowedSubjects: cleanSubjects,
          claimedUid: existingTeacher.claimedUid,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      const linkedUserUids = new Set<string>();
      if (existingTeacher.claimedUid) {
        const userSnap = await getDoc(doc(db, 'users', existingTeacher.claimedUid));
        if (userSnap.exists()) {
          linkedUserUids.add(existingTeacher.claimedUid);
        }
      }
      if (linkedUserUids.size === 0) {
        const byTeacherSnap = await getDocs(
          query(collection(db, 'users'), where('teacherId', '==', safeId), limit(3))
        );
        for (const uDoc of byTeacherSnap.docs) {
          linkedUserUids.add(uDoc.id);
        }
      }
      for (const linkedUid of linkedUserUids) {
        batch.update(doc(db, 'users', linkedUid), {
          allowedSubjects: cleanSubjects,
          unlockedSubjects: cleanSubjects,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function superadminDeleteTeacherAccount(
  teacher: TeacherAccount
): Promise<void> {
  const emailHash = teacher.emailHash || (await computeEmailSha256Hex(teacher.email));
  const path = `teacher_accounts/${teacher.id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'teacher_accounts', teacher.id));
    batch.delete(doc(db, 'teacher_invites', emailHash));
    if (teacher.claimedUid) {
      const userSnap = await getDoc(doc(db, 'users', teacher.claimedUid));
      if (userSnap.exists()) {
        batch.update(doc(db, 'users', teacher.claimedUid), {
          status: 'suspended',
          updatedAt: serverTimestamp(),
        });
      }
    }
    await batch.commit();
    invalidateFirestoreCachePrefix('teachers:');
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Classroom Subscription & Admin/Teacher Classroom Services ---

export function subscribeAllClasses(
  onData: (classes: ClassGroup[]) => void
): () => void {
  const path = 'classes';
  const q = query(collection(db, path), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      const statusWeight: Record<ClassApprovalStatus, number> = {
        pending_approval: 0,
        active: 1,
        rejected: 2,
        archived: 3,
      };
      const items = snap.docs
        .map((d) => mapClassGroup(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => {
          const wa = statusWeight[a.status ?? 'active'] ?? 1;
          const wb = statusWeight[b.status ?? 'active'] ?? 1;
          if (wa !== wb) return wa - wb;
          return a.classCode.localeCompare(b.classCode);
        });
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeTeacherClasses(
  teacherId: string,
  teacherEmail: string,
  onData: (classes: ClassGroup[]) => void,
  teacherUid?: string
): () => void {
  const cleanEmail = normalizeEmail(teacherEmail);
  const byIdMap = new Map<string, ClassGroup>();
  const byEmailMap = new Map<string, ClassGroup>();
  const byCreatorMap = new Map<string, ClassGroup>();

  const emitMerged = () => {
    const merged = new Map<string, ClassGroup>();
    for (const [k, v] of byCreatorMap.entries()) merged.set(k, v);
    for (const [k, v] of byEmailMap.entries()) merged.set(k, v);
    for (const [k, v] of byIdMap.entries()) merged.set(k, v);
    onData(
      Array.from(merged.values()).sort((a, b) =>
        a.classCode.localeCompare(b.classCode)
      )
    );
  };

  const unsubById = teacherId
    ? onSnapshot(
        query(collection(db, 'classes'), where('teacherId', '==', teacherId)),
        (snap) => {
          byIdMap.clear();
          for (const d of snap.docs) {
            byIdMap.set(d.id, mapClassGroup(d.id, d.data() as Record<string, unknown>));
          }
          emitMerged();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, 'classes(teacherId)');
        }
      )
    : () => {};

  const unsubByEmail = cleanEmail
    ? onSnapshot(
        query(collection(db, 'classes'), where('teacherEmail', '==', cleanEmail)),
        (snap) => {
          byEmailMap.clear();
          for (const d of snap.docs) {
            byEmailMap.set(d.id, mapClassGroup(d.id, d.data() as Record<string, unknown>));
          }
          emitMerged();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, 'classes(teacherEmail)');
        }
      )
    : () => {};

  const unsubByCreator = teacherUid
    ? onSnapshot(
        query(collection(db, 'classes'), where('createdByUid', '==', teacherUid)),
        (snap) => {
          byCreatorMap.clear();
          for (const d of snap.docs) {
            byCreatorMap.set(d.id, mapClassGroup(d.id, d.data() as Record<string, unknown>));
          }
          emitMerged();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, 'classes(createdByUid)');
        }
      )
    : () => {};

  return () => {
    unsubById();
    unsubByEmail();
    unsubByCreator();
  };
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
      reportFirestoreListenerError(error, OperationType.LIST, path);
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
      reportFirestoreListenerError(error, OperationType.GET, classPath);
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
      reportFirestoreListenerError(error, OperationType.LIST, membersPath);
    }
  );

  return () => {
    unsubClass();
    unsubMembers();
  };
}

function resolveEffectiveAuthUid(fallbackActorUid: string): string {
  return auth.currentUser?.uid || fallbackActorUid;
}

function invalidateClassroomAndUserCaches(): void {
  invalidateFirestoreCachePrefix('classes:');
  invalidateFirestoreCachePrefix('myclass:');
  invalidateFirestoreCachePrefix('students:');
  invalidateFirestoreCachePrefix('profiles:');
  invalidateFirestoreCachePrefix('parent_bundle:');
}

export async function adminSaveClassGroup(
  actorUid: string,
  draft: ClassGroupDraftInput,
  options?: {
    isEdit?: boolean;
    status?: ClassApprovalStatus;
    isTeacherActor?: boolean;
    teacherAutoApprove?: boolean;
    resubmitIfRejected?: boolean;
    knownTeachers?: TeacherAccount[];
  }
): Promise<{ ok: true; classId: string; classCode: string; status: ClassApprovalStatus } | { ok: false; errorVi: string }> {
  const effectiveAuthUid = resolveEffectiveAuthUid(actorUid);
  const validation = validateClassGroupInput(draft);
  if (!validation.valid || !validation.sanitized) {
    return { ok: false, errorVi: validation.errorVi ?? 'Dữ liệu lớp học không hợp lệ.' };
  }

  const clean = validation.sanitized;

  // Auto-resolve teacherId & teacherUid for Superadmin when teacherEmail matches a provisioned teacher
  let resolvedTeacherId = clean.teacherId;
  let resolvedTeacherUid = clean.teacherUid;
  let resolvedTeacherName = clean.teacherName;
  if (!options?.isTeacherActor && !resolvedTeacherId && clean.teacherEmail) {
    const localMatch = options?.knownTeachers
      ? matchTeacherByEmail(options.knownTeachers, clean.teacherEmail)
      : null;
    if (localMatch) {
      resolvedTeacherId = localMatch.id;
      resolvedTeacherUid = resolvedTeacherUid || localMatch.claimedUid || '';
      resolvedTeacherName = resolvedTeacherName || localMatch.fullName;
    } else {
      try {
        const invHash = await computeEmailSha256Hex(clean.teacherEmail);
        const invSnap = await getDoc(doc(db, 'teacher_invites', invHash));
        if (invSnap.exists()) {
          const invData = invSnap.data() as Record<string, unknown>;
          const tid = String(invData.teacherId ?? '');
          if (tid) {
            resolvedTeacherId = tid;
            resolvedTeacherUid =
              resolvedTeacherUid ||
              (typeof invData.claimedUid === 'string' ? invData.claimedUid : '');
          }
        }
      } catch {
        // Non-fatal fallback
      }
    }
  }

  const classRef = doc(db, 'classes', clean.classId);
  const path = `classes/${clean.classId}`;

  let existingSnap;
  try {
    existingSnap = await getDoc(classRef);
  } catch (error) {
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    if (options?.isTeacherActor && !options?.isEdit && code.includes('permission-denied')) {
      return {
        ok: false,
        errorVi: `Mã lớp "${clean.classCode}" đã được giáo viên khác sử dụng. Vui lòng chọn mã lớp khác.`,
      };
    }
    handleFirestoreError(error, OperationType.GET, path);
  }

  if (existingSnap.exists()) {
    if (!options?.isEdit) {
      return {
        ok: false,
        errorVi: `Mã lớp "${clean.classCode}" đã tồn tại. Vui lòng chọn mã lớp khác hoặc bấm Chỉnh sửa lớp này.`,
      };
    }

    const existingClass = mapClassGroup(
      existingSnap.id,
      existingSnap.data() as Record<string, unknown>
    );

    if (options.isTeacherActor) {
      const canAutoOpen = Boolean(options.teacherAutoApprove);
      let nextStatus: ClassApprovalStatus = existingClass.status;
      if (canAutoOpen && options.status === 'active') {
        nextStatus = 'active';
      } else if (canAutoOpen && options.status === 'archived' && existingClass.status === 'active') {
        nextStatus = 'archived';
      } else if (options.resubmitIfRejected && existingClass.status === 'rejected') {
        nextStatus = canAutoOpen ? 'active' : 'pending_approval';
      }

      try {
        if (nextStatus === 'archived' && existingClass.status === 'active') {
          await updateDoc(classRef, {
            status: 'archived',
            updatedAt: serverTimestamp(),
          });
        } else if (nextStatus === 'active' && nextStatus !== existingClass.status) {
          await updateDoc(classRef, {
            className: clean.className,
            schedule: clean.schedule,
            description: clean.description,
            chatEnabled: clean.chatEnabled,
            ...(clean.teacherUid ? { teacherUid: clean.teacherUid } : {}),
            status: 'active',
            approvedByUid: effectiveAuthUid,
            approvedAt: serverTimestamp(),
            rejectionReason: '',
            updatedAt: serverTimestamp(),
          });
        } else {
          await updateDoc(classRef, {
            className: clean.className,
            schedule: clean.schedule,
            description: clean.description,
            chatEnabled: clean.chatEnabled,
            ...(clean.teacherUid ? { teacherUid: clean.teacherUid } : {}),
            ...(nextStatus !== existingClass.status
              ? { status: nextStatus, rejectionReason: '' }
              : {}),
            updatedAt: serverTimestamp(),
          });
        }
        invalidateClassroomAndUserCaches();
        return {
          ok: true,
          classId: clean.classId,
          classCode: clean.classCode,
          status: nextStatus,
        };
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }

    const targetStatus: ClassApprovalStatus =
      options.status ?? existingClass.status ?? 'active';
    try {
      const batch = writeBatch(db);
      batch.update(classRef, {
        className: clean.className,
        subject: clean.subject,
        teacherId: resolvedTeacherId,
        teacherUid: resolvedTeacherUid,
        teacherName: resolvedTeacherName,
        teacherEmail: clean.teacherEmail,
        schedule: clean.schedule,
        description: clean.description,
        chatEnabled: clean.chatEnabled,
        status: targetStatus,
        ...(targetStatus === 'active'
          ? {
              approvedByUid: effectiveAuthUid,
              approvedAt: serverTimestamp(),
              rejectionReason: '',
            }
          : {}),
        updatedAt: serverTimestamp(),
      });

      // Keep student_accounts & users synced if class teacherId or subject changed
      if (
        (existingClass.teacherId ?? '') !== resolvedTeacherId ||
        existingClass.subject !== clean.subject
      ) {
        const accSnap = await getDocs(
          query(collection(db, 'student_accounts'), where('classId', '==', clean.classId), limit(150))
        );
        for (const accDoc of accSnap.docs) {
          const acc = mapStudentAccount(
            accDoc.id,
            accDoc.data() as Record<string, unknown>
          );
          batch.update(accDoc.ref, {
            teacherId: resolvedTeacherId,
            preferredSubject: clean.subject,
            updatedAt: serverTimestamp(),
          });
          const pids = Array.from(
            new Set([acc.id, acc.claimedUid].filter((v): v is string => Boolean(v)))
          );
          for (const pid of pids) {
            const uSnap = await getDoc(doc(db, 'users', pid));
            if (uSnap.exists()) {
              batch.update(doc(db, 'users', pid), {
                teacherId: resolvedTeacherId,
                preferredSubject: clean.subject,
                updatedAt: serverTimestamp(),
              });
            }
          }
        }
      }

      await batch.commit();
      invalidateClassroomAndUserCaches();
      return {
        ok: true,
        classId: clean.classId,
        classCode: clean.classCode,
        status: targetStatus,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }

  let teacherEmailToSave = clean.teacherEmail;
  let teacherDiagnostic = '';
  if (options?.isTeacherActor) {
    const authEmail = auth.currentUser?.email
      ? normalizeEmail(auth.currentUser.email)
      : '';
    try {
      let targetTid = clean.teacherId || '';
      if (authEmail) {
        teacherEmailToSave = authEmail;
        const emailHash = await computeEmailSha256Hex(authEmail);
        const inviteSnap = await getDoc(doc(db, 'teacher_invites', emailHash));
        if (!inviteSnap.exists()) {
          return {
            ok: false,
            errorVi: `Không tìm thấy lời mời giáo viên (teacher_invites) cho email ${authEmail} trên Firestore.`,
          };
        }
        const inviteData = inviteSnap.data() as Record<string, unknown>;
        const inviteTid = String(inviteData.teacherId ?? '');
        if (inviteData.status !== 'active' || !inviteTid) {
          return {
            ok: false,
            errorVi: `Lời mời giáo viên (${authEmail}) đang bị tạm khóa hoặc thiếu teacherId trên Firestore.`,
          };
        }
        targetTid = inviteTid;
      }

      if (!targetTid) {
        return {
          ok: false,
          errorVi: 'Không xác định được mã hồ sơ Giáo viên để kiểm tra quyền tạo lớp.',
        };
      }
      resolvedTeacherId = targetTid;

      const accSnap = await getDoc(doc(db, 'teacher_accounts', targetTid));
      if (!accSnap.exists()) {
        return {
          ok: false,
          errorVi: `Không tìm thấy hồ sơ teacher_accounts/${targetTid} trên Firestore.`,
        };
      }
      const serverTeacher = mapTeacherAccount(
        accSnap.id,
        accSnap.data() as Record<string, unknown>
      );
      if (!teacherEmailToSave && serverTeacher.email) {
        teacherEmailToSave = normalizeEmail(serverTeacher.email);
      }
      if (serverTeacher.status !== 'active') {
        return {
          ok: false,
          errorVi: `Tài khoản giáo viên (${targetTid}) hiện ở trạng thái "${serverTeacher.status}" trên Firestore.`,
        };
      }
      if (!serverTeacher.canCreateClasses) {
        return {
          ok: false,
          errorVi: `Hồ sơ teacher_accounts/${targetTid} trên Firestore chưa bật quyền Tạo lớp học (canCreateClasses=false).`,
        };
      }
      if (!serverTeacher.allowedSubjects.includes(clean.subject)) {
        return {
          ok: false,
          errorVi: `Giáo viên (${targetTid}) chưa được cấp quyền môn "${clean.subject}" trên Firestore (hiện có: ${serverTeacher.allowedSubjects.join(', ')}).`,
        };
      }
      if (options.teacherAutoApprove && !serverTeacher.canAutoApproveClasses) {
        return {
          ok: false,
          errorVi: `Hồ sơ teacher_accounts/${targetTid} trên Firestore hiện chưa có cờ Mở lớp trực tiếp (canAutoApproveClasses=false). Vui lòng bấm Cập nhật lại quyền ở tài khoản Superadmin.`,
        };
      }
      teacherDiagnostic = `tid=${targetTid}, email=${authEmail || '(code)'}, authUid=${effectiveAuthUid}, subject=${clean.subject}, canAutoApprove=${String(serverTeacher.canAutoApproveClasses)}, allowed=[${serverTeacher.allowedSubjects.join(',')}]`;
    } catch (diagErr) {
      console.warn('Pre-create teacher capability check failed:', diagErr);
    }
  }

  const createStatus: ClassApprovalStatus = options?.isTeacherActor
    ? options.teacherAutoApprove
      ? 'active'
      : 'pending_approval'
    : options?.status ?? 'active';

  try {
    await setDoc(classRef, {
      id: clean.classId,
      classCode: clean.classCode,
      className: clean.className,
      subject: clean.subject,
      teacherId: resolvedTeacherId,
      teacherUid: resolvedTeacherUid,
      teacherName: resolvedTeacherName,
      teacherEmail: teacherEmailToSave,
      schedule: clean.schedule,
      description: clean.description,
      status: createStatus,
      chatEnabled: clean.chatEnabled,
      approvedByUid: createStatus === 'active' ? effectiveAuthUid : '',
      approvedAt: createStatus === 'active' ? serverTimestamp() : null,
      rejectionReason: '',
      createdByUid: effectiveAuthUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
    return {
      ok: true,
      classId: clean.classId,
      classCode: clean.classCode,
      status: createStatus,
    };
  } catch (error) {
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    const rawMsg = error instanceof Error ? error.message.toLowerCase() : '';
    if (
      options?.isTeacherActor &&
      (code.includes('permission-denied') || rawMsg.includes('insufficient permissions'))
    ) {
      console.error('adminSaveClassGroup(create) permission-denied:', {
        classId: clean.classId,
        subject: clean.subject,
        status: createStatus,
        teacherId: resolvedTeacherId,
        teacherEmail: teacherEmailToSave,
        actorUid,
        teacherDiagnostic,
        error,
      });
      const detailSuffix = teacherDiagnostic ? ` [${teacherDiagnostic}]` : '';
      return {
        ok: false,
        errorVi:
          createStatus === 'active'
            ? `Không đủ quyền mở lớp trực tiếp trên máy chủ Firestore (trạng thái Hoạt động ngay). Vui lòng kiểm tra lại quyền Mở lớp trực tiếp do Superadmin cấp và đảm bảo bản firestore.rules mới nhất đã được deploy lên Firebase.${detailSuffix}`
            : `Không đủ quyền tạo lớp học cho môn này trên Firestore. Vui lòng kiểm tra lại quyền Tạo lớp & Môn được cấp do Superadmin phân quyền hoặc đảm bảo bản firestore.rules mới nhất đã được deploy lên Firebase.${detailSuffix}`,
      };
    }
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function superadminApproveClassGroup(
  superadminUid: string,
  classId: string
): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;
  const path = `classes/${safeClassId}`;
  try {
    await updateDoc(doc(db, 'classes', safeClassId), {
      status: 'active',
      approvedByUid: resolveEffectiveAuthUid(superadminUid),
      approvedAt: serverTimestamp(),
      rejectionReason: '',
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function superadminRejectClassGroup(
  superadminUid: string,
  classId: string,
  rawReason: string
): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;
  const path = `classes/${safeClassId}`;
  try {
    await updateDoc(doc(db, 'classes', safeClassId), {
      status: 'rejected',
      approvedByUid: resolveEffectiveAuthUid(superadminUid),
      approvedAt: serverTimestamp(),
      rejectionReason:
        rawReason.trim().slice(0, 300) ||
        'Lớp học chưa đạt yêu cầu phê duyệt. Vui lòng chỉnh sửa lại thông tin.',
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function superadminSetClassStatus(
  superadminUid: string,
  classId: string,
  status: ClassApprovalStatus,
  rejectionReason = ''
): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;
  const effectiveSuperadminUid = resolveEffectiveAuthUid(superadminUid);
  const path = `classes/${safeClassId}`;
  try {
    await updateDoc(doc(db, 'classes', safeClassId), {
      status,
      ...(status === 'active'
        ? {
            approvedByUid: effectiveSuperadminUid,
            approvedAt: serverTimestamp(),
            rejectionReason: '',
          }
        : status === 'rejected'
        ? {
            approvedByUid: effectiveSuperadminUid,
            approvedAt: serverTimestamp(),
            rejectionReason:
              rejectionReason.trim().slice(0, 300) ||
              'Lớp học chưa đạt yêu cầu phê duyệt. Vui lòng chỉnh sửa lại thông tin.',
          }
        : {}),
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function teacherSetClassChatEnabled(
  classId: string,
  enabled: boolean
): Promise<void> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return;
  const path = `classes/${safeClassId}`;
  try {
    await updateDoc(doc(db, 'classes', safeClassId), {
      chatEnabled: enabled,
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteClassGroup(
  classId: string,
  options?: { isTeacherActor?: boolean; teacherId?: string; actorUid?: string }
): Promise<void> {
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

    const accById = new Map<string, ProvisionedStudentAccount>();
    if (options?.isTeacherActor) {
      if (options.teacherId) {
        const byTeacherSnap = await getDocs(
          query(
            collection(db, 'student_accounts'),
            where('teacherId', '==', options.teacherId)
          )
        );
        for (const d of byTeacherSnap.docs) {
          const acc = mapStudentAccount(d.id, d.data() as Record<string, unknown>);
          if (acc.classId === safeClassId) accById.set(d.id, acc);
        }
      }
      const creatorUidToQuery = resolveEffectiveAuthUid(options.actorUid ?? '');
      if (creatorUidToQuery) {
        const byCreatorSnap = await getDocs(
          query(
            collection(db, 'student_accounts'),
            where('createdByUid', '==', creatorUidToQuery)
          )
        );
        for (const d of byCreatorSnap.docs) {
          const acc = mapStudentAccount(d.id, d.data() as Record<string, unknown>);
          if (acc.classId === safeClassId) accById.set(d.id, acc);
        }
      }
    } else {
      const accSnap = await getDocs(
        query(collection(db, 'student_accounts'), where('classId', '==', safeClassId))
      );
      for (const d of accSnap.docs) {
        accById.set(d.id, mapStudentAccount(d.id, d.data() as Record<string, unknown>));
      }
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
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function adminAssignStudentsToClass(
  classGroup: ClassGroup,
  accountsToAssign: ProvisionedStudentAccount[],
  options?: { isTeacherActor?: boolean; teacherId?: string }
): Promise<{ assignedCount: number }> {
  if (accountsToAssign.length === 0) {
    return { assignedCount: 0 };
  }

  let authoritativeTeacherId = options?.teacherId ?? '';
  if (options?.isTeacherActor) {
    const teacherCheck = await resolveAuthoritativeTeacherForStudentManage(options.teacherId);
    if (!teacherCheck.ok) {
      throw new Error(teacherCheck.errorVi);
    }
    authoritativeTeacherId = teacherCheck.teacherId;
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

        const resolvedTeacherId =
          classGroup.teacherId || authoritativeTeacherId || acc.teacherId || '';

        batch.update(doc(db, 'student_accounts', acc.id), {
          classId: safeClassId,
          classCode: classGroup.classCode,
          teacherId: resolvedTeacherId,
          preferredSubject: classGroup.subject,
          updatedAt: serverTimestamp(),
        });

        for (const pid of existingProfileIdsMap.get(acc.id) ?? []) {
          batch.update(doc(db, 'users', pid), {
            classId: safeClassId,
            classCode: classGroup.classCode,
            teacherId: resolvedTeacherId,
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

  invalidateClassroomAndUserCaches();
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
    invalidateClassroomAndUserCaches();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Student Account Services ---

export function subscribeAllStudentAccounts(
  onData: (accounts: ProvisionedStudentAccount[]) => void
): () => void {
  const path = 'student_accounts';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(400));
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
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllUserProfiles(
  onData: (users: UserAccountDoc[]) => void
): () => void {
  const path = 'users';
  const q = query(collection(db, path), limit(400));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapUserProfile(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeTeacherStudentAccounts(
  teacherId: string,
  onData: (accounts: ProvisionedStudentAccount[]) => void,
  teacherUid?: string
): () => void {
  if (!teacherId && !teacherUid) {
    onData([]);
    return () => {};
  }
  const path = 'student_accounts';
  const byTeacherIdMap = new Map<string, ProvisionedStudentAccount>();
  const byCreatorMap = new Map<string, ProvisionedStudentAccount>();

  const emitMerged = () => {
    const merged = new Map<string, ProvisionedStudentAccount>();
    for (const [k, v] of byCreatorMap.entries()) merged.set(k, v);
    for (const [k, v] of byTeacherIdMap.entries()) merged.set(k, v);
    onData(
      Array.from(merged.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
    );
  };

  const unsubByTeacherId = teacherId
    ? onSnapshot(
        query(collection(db, path), where('teacherId', '==', teacherId), limit(300)),
        (snap) => {
          byTeacherIdMap.clear();
          for (const d of snap.docs) {
            byTeacherIdMap.set(
              d.id,
              mapStudentAccount(d.id, d.data() as Record<string, unknown>)
            );
          }
          emitMerged();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, `${path}(teacherId)`);
        }
      )
    : () => {};

  const unsubByCreator = teacherUid
    ? onSnapshot(
        query(collection(db, path), where('createdByUid', '==', teacherUid), limit(300)),
        (snap) => {
          byCreatorMap.clear();
          for (const d of snap.docs) {
            byCreatorMap.set(
              d.id,
              mapStudentAccount(d.id, d.data() as Record<string, unknown>)
            );
          }
          emitMerged();
        },
        (error) => {
          reportFirestoreListenerError(error, OperationType.LIST, `${path}(createdByUid)`);
        }
      )
    : () => {};

  return () => {
    unsubByTeacherId();
    unsubByCreator();
  };
}

export function subscribeTeacherUserProfiles(
  teacherId: string,
  onData: (users: UserAccountDoc[]) => void
): () => void {
  if (!teacherId) {
    onData([]);
    return () => {};
  }
  const path = 'users';
  const q = query(collection(db, path), where('teacherId', '==', teacherId), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) =>
          mapUserProfile(d.id, d.data() as Record<string, unknown>)
        )
      );
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

async function resolveAuthoritativeTeacherForStudentManage(
  fallbackTeacherId?: string
): Promise<
  | { ok: true; teacherId: string; authEmail: string; diagnostic: string }
  | { ok: false; errorVi: string }
> {
  const rawEmail = auth.currentUser?.email;
  const authEmail = rawEmail ? normalizeEmail(rawEmail) : '';
  if (!authEmail) {
    if (!fallbackTeacherId) {
      return {
        ok: false,
        errorVi:
          'Không xác định được hồ sơ Giáo viên đang đăng nhập. Vui lòng tải lại trang rồi thử lại.',
      };
    }
    try {
      const accSnap = await getDoc(doc(db, 'teacher_accounts', fallbackTeacherId));
      if (!accSnap.exists()) {
        return {
          ok: false,
          errorVi: `Không tìm thấy hồ sơ teacher_accounts/${fallbackTeacherId} trên Firestore.`,
        };
      }
      const serverTeacher = mapTeacherAccount(
        accSnap.id,
        accSnap.data() as Record<string, unknown>
      );
      if (serverTeacher.status !== 'active') {
        return {
          ok: false,
          errorVi: `Tài khoản giáo viên (${fallbackTeacherId}) hiện ở trạng thái "${serverTeacher.status}" trên Firestore.`,
        };
      }
      if (!serverTeacher.canManageStudents) {
        return {
          ok: false,
          errorVi: `Hồ sơ teacher_accounts/${fallbackTeacherId} trên Firestore chưa bật quyền Cấp tài khoản & Quản lý học sinh (canManageStudents=false).`,
        };
      }
      return {
        ok: true,
        teacherId: fallbackTeacherId,
        authEmail: serverTeacher.email ? normalizeEmail(serverTeacher.email) : '',
        diagnostic: `tid=${fallbackTeacherId}, mode=code, authUid=${auth.currentUser?.uid ?? ''}, canManageStudents=true`,
      };
    } catch (err) {
      return {
        ok: false,
        errorVi: formatFriendlyFirestoreError(err, 'xác minh quyền Giáo viên'),
      };
    }
  }

  try {
    const emailHash = await computeEmailSha256Hex(authEmail);
    const inviteSnap = await getDoc(doc(db, 'teacher_invites', emailHash));
    if (!inviteSnap.exists()) {
      return {
        ok: false,
        errorVi: `Không tìm thấy lời mời giáo viên (teacher_invites) cho email ${authEmail} trên Firestore.`,
      };
    }
    const inviteData = inviteSnap.data() as Record<string, unknown>;
    const inviteTid = String(inviteData.teacherId ?? '');
    if (inviteData.status !== 'active' || !inviteTid) {
      return {
        ok: false,
        errorVi: `Lời mời giáo viên (${authEmail}) đang bị tạm khóa hoặc thiếu teacherId trên Firestore.`,
      };
    }

    const accSnap = await getDoc(doc(db, 'teacher_accounts', inviteTid));
    if (!accSnap.exists()) {
      return {
        ok: false,
        errorVi: `Không tìm thấy hồ sơ teacher_accounts/${inviteTid} trên Firestore.`,
      };
    }
    const serverTeacher = mapTeacherAccount(
      accSnap.id,
      accSnap.data() as Record<string, unknown>
    );
    if (serverTeacher.status !== 'active') {
      return {
        ok: false,
        errorVi: `Tài khoản giáo viên (${inviteTid}) hiện ở trạng thái "${serverTeacher.status}" trên Firestore.`,
      };
    }
    if (!serverTeacher.canManageStudents) {
      return {
        ok: false,
        errorVi: `Hồ sơ teacher_accounts/${inviteTid} trên Firestore hiện chưa bật quyền Cấp tài khoản & Quản lý học sinh (canManageStudents=false). Vui lòng nhờ Superadmin kiểm tra và Lưu lại phân quyền.`,
      };
    }

    return {
      ok: true,
      teacherId: inviteTid,
      authEmail,
      diagnostic: `tid=${inviteTid}, email=${authEmail}, canManageStudents=true`,
    };
  } catch (err) {
    console.warn('Pre-provision teacher capability check failed:', err);
    if (fallbackTeacherId) {
      return {
        ok: true,
        teacherId: fallbackTeacherId,
        authEmail,
        diagnostic: `tid=${fallbackTeacherId}, email=${authEmail}, fallback=true`,
      };
    }
    return {
      ok: false,
      errorVi: 'Không thể xác minh quyền Giáo viên trên Firestore. Vui lòng tải lại trang rồi thử lại.',
    };
  }
}

export async function adminProvisionStudentAccount(
  actorUid: string,
  draft: StudentAccountDraftInput,
  options?: { isTeacherActor?: boolean; teacherId?: string }
): Promise<
  | { ok: true; accountId: string; studentCode: string; password: string }
  | { ok: false; errorVi: string }
> {
  const effectiveAuthUid = resolveEffectiveAuthUid(actorUid);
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

  let authoritativeTeacherId = options?.teacherId ?? '';
  let teacherAuthEmail = '';
  let teacherDiagnostic = '';
  if (options?.isTeacherActor) {
    const teacherCheck = await resolveAuthoritativeTeacherForStudentManage(options.teacherId);
    if (!teacherCheck.ok) {
      return teacherCheck;
    }
    authoritativeTeacherId = teacherCheck.teacherId;
    teacherAuthEmail = teacherCheck.authEmail;
    teacherDiagnostic = teacherCheck.diagnostic;
  }

  // Verify studentCode doesn't already exist
  let existingCodeSnap;
  try {
    existingCodeSnap = await getDoc(doc(db, 'account_codes', clean.studentCode));
  } catch (error) {
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    if (options?.isTeacherActor && code.includes('permission-denied')) {
      return {
        ok: false,
        errorVi: `Không đủ quyền kiểm tra mã học sinh account_codes/${clean.studentCode} trên Firestore [${teacherDiagnostic || 'teacher'}].`,
      };
    }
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
      if (options?.isTeacherActor && targetClass.status !== 'active') {
        return {
          ok: false,
          errorVi: `Lớp "${targetClass.classCode}" chưa được Superadmin duyệt hoạt động nên chưa thể thêm học sinh.`,
        };
      }
      if (options?.isTeacherActor) {
        const ownsClass =
          (targetClass.teacherId && targetClass.teacherId === authoritativeTeacherId) ||
          (teacherAuthEmail &&
            normalizeEmail(targetClass.teacherEmail) === teacherAuthEmail) ||
          targetClass.createdByUid === actorUid ||
          targetClass.createdByUid === effectiveAuthUid;
        if (!ownsClass) {
          return {
            ok: false,
            errorVi: `Lớp "${targetClass.classCode}" trên Firestore hiện không khớp giáo viên phụ trách (${authoritativeTeacherId} / ${teacherAuthEmail}). Vui lòng nhờ Superadmin kiểm tra lại email/giáo viên của lớp.`,
          };
        }
      }
    } catch (error) {
      const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
      if (options?.isTeacherActor && code.includes('permission-denied')) {
        return {
          ok: false,
          errorVi: `Không đủ quyền truy cập lớp "${clean.classCode}" trên Firestore [${teacherDiagnostic || 'teacher'}]. Vui lòng kiểm tra lại giáo viên phụ trách lớp.`,
        };
      }
      handleFirestoreError(error, OperationType.GET, `classes/${clean.classId}`);
    }
  }

  // Verify email isn't duplicated (for Superadmin full list, or Teacher-scoped list)
  if (clean.email && !options?.isTeacherActor) {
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
  const resolvedTeacherId = options?.isTeacherActor
    ? authoritativeTeacherId
    : options?.teacherId || targetClass?.teacherId || '';

  const accountId = `acc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const gradeBaseYear = getSchoolYearStartYear();
  const studentAccountPayload = {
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
    teacherId: resolvedTeacherId,
    preferredSubject,
    avatarId: defaultAvatarId,
    status: 'active',
    credentialVersion: 1,
    hasPassword: true,
    claimedUid: null,
    createdByUid: effectiveAuthUid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const accountCodePayload = {
    code: clean.studentCode,
    accountId,
    status: 'active',
    credentialVersion: 1,
    claimedUid: null,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const credentialPayload = {
    code: clean.studentCode,
    accountId,
    verifierHash,
    credentialVersion: 1,
    updatedByUid: effectiveAuthUid,
    updatedAt: serverTimestamp(),
  };
  const memberPayload =
    clean.classId && targetClass
      ? {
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
        }
      : null;

  const createdRefs: Array<ReturnType<typeof doc>> = [];
  let activeStep = `student_accounts/${accountId}`;
  try {
    // Write each document individually so Firestore Rules never exceed the 20-call
    // get/exists/getAfter/existsAfter limit per multi-document writeBatch.
    const accountRef = doc(db, 'student_accounts', accountId);
    activeStep = `student_accounts/${accountId}`;
    await setDoc(accountRef, studentAccountPayload);
    createdRefs.push(accountRef);

    const codeRef = doc(db, 'account_codes', clean.studentCode);
    activeStep = `account_codes/${clean.studentCode}`;
    await setDoc(codeRef, accountCodePayload);
    createdRefs.push(codeRef);

    const credRef = doc(db, 'student_credentials', clean.studentCode);
    activeStep = `student_credentials/${clean.studentCode}`;
    await setDoc(credRef, credentialPayload);
    createdRefs.push(credRef);

    if (clean.classId && targetClass && memberPayload) {
      const memberRef = doc(db, 'classes', clean.classId, 'members', accountId);
      activeStep = `classes/${clean.classId}/members/${accountId}`;
      await setDoc(memberRef, memberPayload);
      createdRefs.push(memberRef);
    }
  } catch (error) {
    // Best-effort rollback of any partial documents from earlier steps
    for (const ref of [...createdRefs].reverse()) {
      try {
        await deleteDoc(ref);
      } catch {
        // Ignore rollback failure
      }
    }
    const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
    if (options?.isTeacherActor && code.includes('permission-denied')) {
      console.error('adminProvisionStudentAccount permission-denied:', {
        activeStep,
        studentCode: clean.studentCode,
        classId: clean.classId,
        resolvedTeacherId,
        targetClassTeacherId: targetClass?.teacherId,
        targetClassTeacherEmail: targetClass?.teacherEmail,
        actorUid,
        teacherDiagnostic,
        error,
      });
      const detailSuffix = teacherDiagnostic
        ? ` [step=${activeStep}, ${teacherDiagnostic}${clean.classId ? `, class=${clean.classId}` : ''}]`
        : ` [step=${activeStep}]`;
      return {
        ok: false,
        errorVi: `Không đủ quyền cấp tài khoản học sinh trên máy chủ Firestore. Vui lòng kiểm tra lại quyền Giáo viên (canManageStudents) hoặc đảm bảo bản firestore.rules mới nhất đã được deploy lên Firebase.${detailSuffix}`,
      };
    }
    handleFirestoreError(error, OperationType.WRITE, activeStep);
  }

  invalidateClassroomAndUserCaches();
  return {
    ok: true,
    accountId,
    studentCode: clean.studentCode,
    password: finalPassword,
  };
}

export async function adminBatchProvisionStudentAccounts(
  actorUid: string,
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
  }>,
  options?: { isTeacherActor?: boolean; teacherId?: string }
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
  const effectiveAuthUid = resolveEffectiveAuthUid(actorUid);

  let authoritativeTeacherId = options?.teacherId ?? '';
  let teacherAuthEmail = '';
  let teacherDiagnostic = '';
  if (options?.isTeacherActor) {
    const teacherCheck = await resolveAuthoritativeTeacherForStudentManage(options.teacherId);
    if (!teacherCheck.ok) {
      throw new Error(teacherCheck.errorVi);
    }
    authoritativeTeacherId = teacherCheck.teacherId;
    teacherAuthEmail = teacherCheck.authEmail;
    teacherDiagnostic = teacherCheck.diagnostic;
  }

  // Preload existing classrooms scoped to caller role
  const classMap = new Map<string, ClassGroup>();
  try {
    if (options?.isTeacherActor) {
      const snaps = await Promise.all([
        authoritativeTeacherId
          ? getDocs(query(collection(db, 'classes'), where('teacherId', '==', authoritativeTeacherId)))
          : Promise.resolve(null),
        teacherAuthEmail
          ? getDocs(query(collection(db, 'classes'), where('teacherEmail', '==', teacherAuthEmail)))
          : Promise.resolve(null),
        getDocs(query(collection(db, 'classes'), where('createdByUid', '==', effectiveAuthUid))),
      ]);
      for (const snap of snaps) {
        if (!snap) continue;
        for (const d of snap.docs) {
          const mapped = mapClassGroup(d.id, d.data() as Record<string, unknown>);
          classMap.set(mapped.id, mapped);
        }
      }
    } else {
      const classSnap = await getDocs(collection(db, 'classes'));
      for (const d of classSnap.docs) {
        const mapped = mapClassGroup(d.id, d.data() as Record<string, unknown>);
        classMap.set(mapped.id, mapped);
      }
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'classes');
  }

  // Process in chunks of 8 students for Superadmin (up to 16 existsAfter calls <= 20 limit)
  // and sequentially per-doc for Teachers so rules never exceed per-batch get/exists limits.
  const CHUNK_SIZE = options?.isTeacherActor ? 1 : 8;
  for (let start = 0; start < items.length; start += CHUNK_SIZE) {
    const chunk = items.slice(start, start + CHUNK_SIZE);
    const batch = options?.isTeacherActor ? null : writeBatch(db);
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
          reasonVi: `Mã lớp "${clean.classCode}" chưa tồn tại hoặc không thuộc quyền quản lý của bạn.`,
        });
        continue;
      }
      if (options?.isTeacherActor && clean.classId && (!targetClass || targetClass.status !== 'active')) {
        skipped.push({
          studentCode: clean.studentCode,
          fullName: clean.fullName,
          reasonVi: targetClass
            ? `Lớp "${clean.classCode}" chưa được Superadmin duyệt.`
            : `Không tìm thấy lớp "${clean.classCode}" thuộc quyền quản lý của bạn.`,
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
      const resolvedTeacherId = options?.isTeacherActor
        ? authoritativeTeacherId
        : options?.teacherId || targetClass?.teacherId || '';

      const accountId = `acc_${Date.now()}_${start + idx}_${Math.random()
        .toString(36)
        .slice(2, 5)}`;
      const gradeBaseYear = getSchoolYearStartYear();

      const studentAccData = {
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
        teacherId: resolvedTeacherId,
        preferredSubject,
        avatarId: defaultAvatarId,
        status: 'active',
        credentialVersion: 1,
        hasPassword: true,
        claimedUid: null,
        createdByUid: effectiveAuthUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const codeData = {
        code: clean.studentCode,
        accountId,
        status: 'active',
        credentialVersion: 1,
        claimedUid: null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const credData = {
        code: clean.studentCode,
        accountId,
        verifierHash,
        credentialVersion: 1,
        updatedByUid: effectiveAuthUid,
        updatedAt: serverTimestamp(),
      };
      const memberData =
        clean.classId && targetClass
          ? {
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
            }
          : null;

      if (options?.isTeacherActor) {
        const createdRefs: Array<ReturnType<typeof doc>> = [];
        try {
          const accRef = doc(db, 'student_accounts', accountId);
          await setDoc(accRef, studentAccData);
          createdRefs.push(accRef);

          const codeRef = doc(db, 'account_codes', clean.studentCode);
          await setDoc(codeRef, codeData);
          createdRefs.push(codeRef);

          const credRef = doc(db, 'student_credentials', clean.studentCode);
          await setDoc(credRef, credData);
          createdRefs.push(credRef);

          if (clean.classId && memberData) {
            const memRef = doc(db, 'classes', clean.classId, 'members', accountId);
            await setDoc(memRef, memberData);
            createdRefs.push(memRef);
          }
        } catch (error) {
          for (const ref of [...createdRefs].reverse()) {
            try {
              await deleteDoc(ref);
            } catch {
              // Ignore rollback failure
            }
          }
          const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
          if (code.includes('permission-denied')) {
            const suffix = teacherDiagnostic ? ` [${teacherDiagnostic}]` : '';
            throw new Error(
              `Không đủ quyền nhập danh sách học sinh trên máy chủ Firestore. Vui lòng kiểm tra quyền canManageStudents hoặc mã lớp phụ trách.${suffix}`
            );
          }
          handleFirestoreError(error, OperationType.WRITE, `student_accounts/${accountId}`);
        }
      } else if (batch) {
        batch.set(doc(db, 'student_accounts', accountId), studentAccData);
        batch.set(doc(db, 'account_codes', clean.studentCode), codeData);
        batch.set(doc(db, 'student_credentials', clean.studentCode), credData);
        if (clean.classId && memberData) {
          batch.set(doc(db, 'classes', clean.classId, 'members', accountId), memberData);
        }
        batchCount += 1;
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
    }

    if (batch && batchCount > 0) {
      try {
        await batch.commit();
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, 'student_accounts/batch');
      }
    }
  }

  invalidateClassroomAndUserCaches();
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
      updatedByUid: resolveEffectiveAuthUid(adminUid),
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
  },
  options?: { isTeacherActor?: boolean }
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
      if (options?.isTeacherActor && targetClass.status !== 'active') {
        return {
          ok: false,
          errorVi: `Lớp "${targetClass.classCode}" chưa được Superadmin duyệt hoạt động nên chưa thể xếp học sinh vào lớp này.`,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, `classes/${newClassId}`);
    }
  }

  let authoritativeTeacherId = '';
  if (options?.isTeacherActor) {
    const teacherCheck = await resolveAuthoritativeTeacherForStudentManage(account.teacherId);
    if (!teacherCheck.ok) {
      return teacherCheck;
    }
    authoritativeTeacherId = teacherCheck.teacherId;
  }

  const preferredSubject = targetClass
    ? targetClass.subject
    : clean.preferredSubject ?? account.preferredSubject ?? getSubjectByGrade(clean.grade);
  const nextTeacherId = targetClass
    ? targetClass.teacherId || authoritativeTeacherId || account.teacherId || ''
    : authoritativeTeacherId || account.teacherId || '';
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
      teacherId: nextTeacherId,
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
          teacherId: nextTeacherId,
          preferredSubject,
          status: updates.status,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    invalidateClassroomAndUserCaches();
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
    invalidateClassroomAndUserCaches();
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
  figureUrls?: string[];
  optionImageUrls?: Partial<Record<string, string>>;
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
  isGuestTrial?: boolean;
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
  const historyTurns = messages.slice(-6).map((m) => ({
    role: m.role,
    text: m.text,
  }));
  const local = generateLocalTutorReply({
    userMessage: latestUserText,
    historyTurns,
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

    const parsed = await parseJsonSafe<{
      reply?: string;
      error?: string;
      mode?: ChatbotRuntimeMode;
    }>(res);
    if (!parsed.okJson || !parsed.data) {
      return runBuiltInLocalTutor(params.messages, params.studentContext);
    }
    const data = parsed.data;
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
      const parsed = await parseJsonSafe<{
        reply?: string;
        error?: string;
        mode?: ChatbotRuntimeMode;
      }>(res);
      if (!parsed.okJson || !parsed.data) {
        const local = runBuiltInLocalTutor(params.messages, params.studentContext);
        params.onModeDetected?.('builtin_tutor');
        params.onChunk(local.reply);
        return local;
      }
      const data = parsed.data;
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
    invalidateFirestoreCachePrefix('support:');
    return { ok: true, messageId };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeStudentSupportMessages(
  profileId: string,
  onData: (messages: SupportMessage[]) => void
): () => void {
  if (!profileId) {
    onData([]);
    return () => {};
  }
  const path = 'support_messages';
  const q = query(collection(db, path), where('profileId', '==', profileId), limit(60));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapSupportMessageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllSupportMessages(
  onData: (messages: SupportMessage[]) => void
): () => void {
  const path = 'support_messages';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(100));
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
      reportFirestoreListenerError(error, OperationType.LIST, path);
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
    invalidateFirestoreCachePrefix('support:');
    return { ok: true };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function loadStudentsAttemptsBatch(
  accounts: Array<Pick<ProvisionedStudentAccount, 'id' | 'claimedUid'>>
): Promise<Record<string, ExamAttempt[]>> {
  const result: Record<string, ExamAttempt[]> = {};
  const CONCURRENCY = 8;
  for (let i = 0; i < accounts.length; i += CONCURRENCY) {
    const slice = accounts.slice(i, i + CONCURRENCY);
    await Promise.all(
      slice.map(async (acc) => {
        try {
          result[acc.id] = await adminLoadStudentAttempts(acc.id, acc.claimedUid);
        } catch {
          result[acc.id] = [];
        }
      })
    );
  }
  return result;
}

// --- VietQR Bank Config, Payment Orders & Auto-Unlock Services ---

const LOCAL_BANK_CONFIG_KEY = 'hkico_local_bank_config_v1';
const LOCAL_PRICING_CONFIG_KEY = 'hkico_local_pricing_v1';
const LOCAL_MISSIONS_PREFIX = 'hkico_claimed_missions_v1_';
const LOCAL_GIFT_CODES_PREFIX = 'hkico_redeemed_gifts_v1_';

async function parseJsonSafe<T>(
  resp: Response
): Promise<{ okJson: boolean; data: T | null }> {
  try {
    const text = await resp.text();
    if (!text || !text.trim()) {
      return { okJson: false, data: null };
    }
    const trimmed = text.trim();
    if (!trimmed.startsWith('{') && !trimmed.startsWith('[')) {
      return { okJson: false, data: null };
    }
    return { okJson: true, data: JSON.parse(trimmed) as T };
  } catch {
    return { okJson: false, data: null };
  }
}

export function loadLocalBankConfigFallback(): ServerBankConfigFallback | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_BANK_CONFIG_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ServerBankConfigFallback>;
    if (!parsed.bankCode || !parsed.accountNumber || !parsed.accountName) return null;
    return {
      bankCode: String(parsed.bankCode),
      bankName: String(parsed.bankName ?? parsed.bankCode),
      accountNumber: String(parsed.accountNumber),
      accountName: String(parsed.accountName),
      transferPrefix: String(parsed.transferPrefix || 'HKICO'),
      autoUnlockEnabled: parsed.autoUnlockEnabled !== false,
      webhookInstructionsNote: String(parsed.webhookInstructionsNote ?? ''),
    };
  } catch {
    return null;
  }
}

function saveLocalBankConfigFallback(cfg: ServerBankConfigFallback): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_BANK_CONFIG_KEY, JSON.stringify(cfg));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalPricingFallback(): EconomyPricingConfig | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(LOCAL_PRICING_CONFIG_KEY);
    if (!raw) return null;
    return sanitizeEconomyPricing(JSON.parse(raw));
  } catch {
    return null;
  }
}

function saveLocalPricingFallback(pricing: EconomyPricingConfig): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(LOCAL_PRICING_CONFIG_KEY, JSON.stringify(pricing));
  } catch {
    // Ignore storage quota errors
  }
}

function loadLocalStringArray(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function saveLocalStringArray(key: string, items: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(Array.from(new Set(items)).slice(-40)));
  } catch {
    // Ignore storage quota errors
  }
}

export const DEFAULT_PAYMENT_CONFIG: PaymentConfig = {
  id: 'payment_config',
  bankCode: '',
  bankName: '',
  accountNumber: '',
  accountName: '',
  transferPrefix: 'HKICO',
  autoUnlockEnabled: true,
  webhookInstructionsNote: '',
  updatedByUid: '',
  updatedAt: '',
};

function mapPaymentConfig(data: Record<string, unknown>): PaymentConfig {
  const bankCode = String(data.bankCode ?? '').trim().toUpperCase();
  const matchedBank = VIETQR_BANKS.find((b) => b.code === bankCode);
  return {
    id: 'payment_config',
    bankCode,
    bankName: String(data.bankName ?? matchedBank?.name ?? bankCode),
    accountNumber: normalizeBankAccountNumber(String(data.accountNumber ?? '')),
    accountName: normalizeBankAccountName(String(data.accountName ?? '')),
    transferPrefix: normalizeTransferPrefix(String(data.transferPrefix ?? 'HKICO')),
    autoUnlockEnabled: data.autoUnlockEnabled !== false,
    webhookInstructionsNote: String(data.webhookInstructionsNote ?? ''),
    updatedByUid: String(data.updatedByUid ?? ''),
    updatedAt: data.updatedAt ? timestampToIso(data.updatedAt) : '',
  };
}

function normalizePaymentOrderStatus(raw: unknown): PaymentOrderStatus {
  if (raw === 'paid' || raw === 'cancelled') return raw;
  return 'pending';
}

function normalizeAutoUnlockMode(raw: unknown): PaymentAutoUnlockMode {
  if (raw === 'single_subject' || raw === 'all_subjects') return raw;
  return 'coins_only';
}

function normalizePassPlanChoice(raw: unknown): PaymentPassPlanChoice {
  if (
    raw === 'pass_7d' ||
    raw === 'pass_30d' ||
    raw === 'pass_90d' ||
    raw === 'pass_365d'
  ) {
    return raw;
  }
  return '';
}

function mapPaymentOrder(id: string, data: Record<string, unknown>): PaymentOrder {
  const rawSubject = String(data.targetSubject ?? '').trim().toLowerCase();
  const targetSubject: '' | CourseSubject =
    rawSubject === 'scratch' || rawSubject === 'blockly' || rawSubject === 'python'
      ? rawSubject
      : '';
  return {
    id,
    userId: String(data.userId ?? ''),
    ownerAuthUid: String(data.ownerAuthUid ?? ''),
    studentCode: String(data.studentCode ?? ''),
    userName: String(data.userName ?? ''),
    userEmail: String(data.userEmail ?? ''),
    packageId: String(data.packageId ?? ''),
    packageTitle: String(data.packageTitle ?? ''),
    coins: Number(data.coins ?? 0),
    bonusCoins: Number(data.bonusCoins ?? 0),
    amountVnd: Number(data.amountVnd ?? 0),
    transferCode: String(data.transferCode ?? ''),
    bankCode: String(data.bankCode ?? ''),
    bankAccountNumber: String(data.bankAccountNumber ?? ''),
    bankAccountName: String(data.bankAccountName ?? ''),
    autoUnlockMode: normalizeAutoUnlockMode(data.autoUnlockMode),
    targetSubject,
    targetPassPlan: normalizePassPlanChoice(data.targetPassPlan),
    status: normalizePaymentOrderStatus(data.status),
    fulfilled: Boolean(data.fulfilled),
    studentReportedPaidAt: data.studentReportedPaidAt
      ? timestampToIso(data.studentReportedPaidAt)
      : null,
    paidAt: data.paidAt ? timestampToIso(data.paidAt) : null,
    confirmedByUid: String(data.confirmedByUid ?? ''),
    webhookTxRef: String(data.webhookTxRef ?? ''),
    note: String(data.note ?? ''),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export function isPaymentConfigReady(config: PaymentConfig | null | undefined): boolean {
  if (!config) return false;
  return (
    config.bankCode.trim().length >= 2 &&
    config.accountNumber.trim().length >= 4 &&
    config.accountName.trim().length >= 2
  );
}

export function subscribePaymentConfig(
  onData: (config: PaymentConfig) => void
): () => void {
  const path = 'app_settings/payment_config';
  return onSnapshot(
    doc(db, 'app_settings', 'payment_config'),
    (snap) => {
      if (!snap.exists()) {
        onData(DEFAULT_PAYMENT_CONFIG);
        return;
      }
      onData(mapPaymentConfig(snap.data() as Record<string, unknown>));
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.GET, path);
    }
  );
}

export async function superadminSavePaymentConfig(
  superadminUid: string,
  input: {
    bankCode: string;
    bankName?: string;
    accountNumber: string;
    accountName: string;
    transferPrefix: string;
    autoUnlockEnabled: boolean;
    webhookInstructionsNote?: string;
  }
): Promise<{ ok: true; bankConfig: ServerBankConfigFallback } | { ok: false; errorVi: string }> {
  const bankCode = input.bankCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 24);
  const accountNumber = normalizeBankAccountNumber(input.accountNumber);
  const accountName = normalizeBankAccountName(input.accountName);
  const transferPrefix = normalizeTransferPrefix(input.transferPrefix);
  const matchedBank = VIETQR_BANKS.find((b) => b.code === bankCode);
  const bankName = (input.bankName?.trim() || matchedBank?.name || bankCode).slice(0, 120);
  const webhookInstructionsNote = (input.webhookInstructionsNote ?? '').trim().slice(0, 300);

  if (bankCode.length < 2) {
    return { ok: false, errorVi: 'Vui lòng chọn ngân hàng nhận thanh toán hợp lệ.' };
  }
  if (accountNumber.length < 4) {
    return { ok: false, errorVi: 'Số tài khoản ngân hàng cần tối thiểu 4 ký tự (chữ/số).' };
  }
  if (accountName.length < 2) {
    return { ok: false, errorVi: 'Vui lòng nhập Tên chủ tài khoản nhận tiền.' };
  }

  const bankConfigPayload: ServerBankConfigFallback = {
    bankCode,
    bankName,
    accountNumber,
    accountName,
    transferPrefix,
    autoUnlockEnabled: Boolean(input.autoUnlockEnabled),
    webhookInstructionsNote,
  };

  // Always cache locally on this browser immediately
  saveLocalBankConfigFallback(bankConfigPayload);

  let firestoreSaved = false;
  let firestoreError: unknown = null;
  try {
    await setDoc(doc(db, 'app_settings', 'payment_config'), {
      id: 'payment_config',
      ...bankConfigPayload,
      updatedByUid: superadminUid,
      updatedAt: serverTimestamp(),
    });
    firestoreSaved = true;
  } catch (error) {
    firestoreError = error;
  }

  // Always mirror onto server economy-config so clients can read config even if Firestore rules lag
  let serverSaved = false;
  if (auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      const resp = await fetch('/api/payments/economy-config', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          bankConfig: bankConfigPayload,
        }),
      });
      const parsed = await parseJsonSafe<{ ok?: boolean }>(resp);
      serverSaved = Boolean(resp.ok && parsed.okJson && parsed.data?.ok);
    } catch {
      // Non-fatal server mirror
    }
  }

  if (!firestoreSaved && !serverSaved && firestoreError) {
    // Still persisted locally in browser, but warn if Firestore denied and server not reachable
    return { ok: true, bankConfig: bankConfigPayload };
  }
  return { ok: true, bankConfig: bankConfigPayload };
}

export function subscribeMyPaymentOrders(
  userId: string,
  onData: (orders: PaymentOrder[]) => void
): () => void {
  const safeUserId = sanitizeId(userId);
  if (!safeUserId) {
    onData([]);
    return () => {};
  }
  const path = 'payment_orders';
  const q = query(
    collection(db, path),
    where('userId', '==', safeUserId),
    limit(40)
  );
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => mapPaymentOrder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onData(items);
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export function subscribeAllPaymentOrders(
  onData: (orders: PaymentOrder[]) => void
): () => void {
  const path = 'payment_orders';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(300));
  return onSnapshot(
    q,
    (snap) => {
      onData(
        snap.docs.map((d) => mapPaymentOrder(d.id, d.data() as Record<string, unknown>))
      );
    },
    (error) => {
      reportFirestoreListenerError(error, OperationType.LIST, path);
    }
  );
}

export async function createStudentPaymentOrder(params: {
  userDoc: UserAccountDoc;
  packageId: string;
  autoUnlockMode: PaymentAutoUnlockMode;
  targetSubject?: '' | CourseSubject;
  targetPassPlan?: PaymentPassPlanChoice;
  paymentConfig: PaymentConfig;
  pricing?: EconomyPricingConfig | null;
}): Promise<
  | { ok: true; order: PaymentOrder; immediateWebhookPaid: boolean }
  | { ok: false; errorVi: string }
> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập trước khi tạo đơn nạp Xu.' };
  }
  if (!isPaymentConfigReady(params.paymentConfig)) {
    return {
      ok: false,
      errorVi:
        'Superadmin chưa cấu hình tài khoản ngân hàng nhận thanh toán. Vui lòng liên hệ Quản trị viên.',
    };
  }
  const activePackages = resolveCoinTopUpPackages(params.pricing);
  const pkg =
    activePackages.find((p) => p.id === params.packageId) ??
    COIN_TOPUP_PACKAGES.find((p) => p.id === params.packageId);
  if (!pkg) {
    return { ok: false, errorVi: 'Gói nạp Xu không tồn tại.' };
  }

  const orderId = `ord_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const transferCode = generatePaymentTransferCode(
    params.paymentConfig.transferPrefix,
    params.userDoc.studentCode || params.userDoc.accountId
  );
  const ownerAuthUid = auth.currentUser.uid;
  const cleanTargetSubject: '' | CourseSubject =
    params.autoUnlockMode === 'single_subject' &&
    (params.targetSubject === 'scratch' ||
      params.targetSubject === 'blockly' ||
      params.targetSubject === 'python')
      ? params.targetSubject
      : '';
  const cleanPassPlan: PaymentPassPlanChoice =
    params.autoUnlockMode === 'coins_only'
      ? ''
      : params.targetPassPlan === 'pass_365d'
      ? 'pass_365d'
      : params.targetPassPlan === 'pass_90d'
      ? 'pass_90d'
      : params.targetPassPlan === 'pass_30d'
      ? 'pass_30d'
      : 'pass_7d';

  const payload = {
    id: orderId,
    userId: sanitizeId(params.userDoc.uid),
    ownerAuthUid,
    studentCode: (params.userDoc.studentCode || 'MEMBER').trim().slice(0, 32),
    userName:
      params.userDoc.displayName.trim().slice(0, BLUEPRINT_LIMITS.fullNameMaxLength) ||
      'Thí sinh HKICO',
    userEmail: normalizeEmail(params.userDoc.email).slice(0, 200),
    packageId: pkg.id,
    packageTitle: pkg.title.slice(0, 120),
    coins: pkg.coins,
    bonusCoins: pkg.bonusCoins,
    amountVnd: pkg.priceVnd,
    transferCode,
    bankCode: params.paymentConfig.bankCode,
    bankAccountNumber: params.paymentConfig.accountNumber,
    bankAccountName: params.paymentConfig.accountName,
    autoUnlockMode: params.autoUnlockMode,
    targetSubject: cleanTargetSubject,
    targetPassPlan: cleanPassPlan,
    status: 'pending' as const,
    fulfilled: false,
    studentReportedPaidAt: null,
    paidAt: null,
    confirmedByUid: '',
    webhookTxRef: '',
    note: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const path = `payment_orders/${orderId}`;
  try {
    await setDoc(doc(db, 'payment_orders', orderId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  let immediateWebhookPaid = false;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orderId,
        userId: payload.userId,
        packageId: payload.packageId,
        transferCode,
        autoUnlockMode: payload.autoUnlockMode,
        targetSubject: payload.targetSubject,
        targetPassPlan: payload.targetPassPlan,
      }),
    });
    if (resp.ok) {
      const parsed = await parseJsonSafe<{ webhookPaid?: boolean }>(resp);
      immediateWebhookPaid = Boolean(parsed.okJson && parsed.data?.webhookPaid);
    }
  } catch {
    // Non-fatal if server ledger register encounters network blip; Superadmin manual confirmation remains available.
  }

  const nowIso = new Date().toISOString();
  const createdOrder: PaymentOrder = {
    id: orderId,
    userId: payload.userId,
    ownerAuthUid,
    studentCode: payload.studentCode,
    userName: payload.userName,
    userEmail: payload.userEmail,
    packageId: payload.packageId,
    packageTitle: payload.packageTitle,
    coins: payload.coins,
    bonusCoins: payload.bonusCoins,
    amountVnd: payload.amountVnd,
    transferCode,
    bankCode: payload.bankCode,
    bankAccountNumber: payload.bankAccountNumber,
    bankAccountName: payload.bankAccountName,
    autoUnlockMode: payload.autoUnlockMode,
    targetSubject: payload.targetSubject,
    targetPassPlan: payload.targetPassPlan,
    status: 'pending',
    fulfilled: false,
    studentReportedPaidAt: null,
    paidAt: null,
    confirmedByUid: '',
    webhookTxRef: '',
    note: '',
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  return { ok: true, order: createdOrder, immediateWebhookPaid };
}

export async function markOrderStudentReportedPaid(
  orderId: string,
  note = ''
): Promise<void> {
  const safeId = sanitizeId(orderId);
  if (!safeId) return;
  const path = `payment_orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'payment_orders', safeId), {
      studentReportedPaidAt: serverTimestamp(),
      note:
        note.trim().slice(0, 300) ||
        'Học viên đã bấm báo hoàn tất chuyển khoản. Đang chờ đối soát tự động hoặc Superadmin xác nhận.',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function cancelStudentPaymentOrder(orderId: string): Promise<void> {
  const safeId = sanitizeId(orderId);
  if (!safeId) return;
  const path = `payment_orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'payment_orders', safeId), {
      status: 'cancelled',
      note: 'Học viên đã hủy đơn thanh toán này.',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkOrderWebhookStatus(
  orderOrId: string | PaymentOrder
): Promise<{
  ok: boolean;
  webhookPaid: boolean;
  webhookTxRef: string;
  claimedByStudent: boolean;
  autoSyncConfigured?: boolean;
  sepayApiConfigured?: boolean;
  lastSepaySyncError?: string | null;
}> {
  if (!auth.currentUser) {
    return { ok: false, webhookPaid: false, webhookTxRef: '', claimedByStudent: false };
  }
  const orderObj = typeof orderOrId === 'string' ? null : orderOrId;
  const safeId = sanitizeId(typeof orderOrId === 'string' ? orderOrId : orderOrId.id);
  if (!safeId) {
    return { ok: false, webhookPaid: false, webhookTxRef: '', claimedByStudent: false };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const fetchStatus = async () => {
      const resp = await fetch(`/api/payments/orders/${encodeURIComponent(safeId)}/status`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (!resp.ok) return null;
      const parsed = await parseJsonSafe<{
        registered?: boolean;
        webhookPaid?: boolean;
        webhookTxRef?: string;
        claimedByStudent?: boolean;
        autoSyncConfigured?: boolean;
        sepayApiConfigured?: boolean;
        lastSepaySyncError?: string | null;
      }>(resp);
      return parsed.okJson ? parsed.data : null;
    };

    let data = await fetchStatus();
    if (!data) {
      return { ok: false, webhookPaid: false, webhookTxRef: '', claimedByStudent: false };
    }

    // Self-heal server ledger registration if server restarted or initial register failed
    if (data.registered === false && orderObj) {
      try {
        await fetch('/api/payments/orders', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${idToken}`,
          },
          body: JSON.stringify({
            orderId: safeId,
            userId: orderObj.userId,
            packageId: orderObj.packageId,
            amountVnd: orderObj.amountVnd,
            transferCode: orderObj.transferCode,
            autoUnlockMode: orderObj.autoUnlockMode,
            targetSubject: orderObj.targetSubject,
            targetPassPlan: orderObj.targetPassPlan,
          }),
        });
        const refreshed = await fetchStatus();
        if (refreshed) {
          data = refreshed;
        }
      } catch {
        // Keep original status response on transient registration failure
      }
    }

    return {
      ok: true,
      webhookPaid: Boolean(data.webhookPaid),
      webhookTxRef: String(data.webhookTxRef ?? ''),
      claimedByStudent: Boolean(data.claimedByStudent),
      autoSyncConfigured: Boolean(data.autoSyncConfigured),
      sepayApiConfigured: Boolean(data.sepayApiConfigured),
      lastSepaySyncError:
        typeof data.lastSepaySyncError === 'string' ? data.lastSepaySyncError : null,
    };
  } catch {
    return { ok: false, webhookPaid: false, webhookTxRef: '', claimedByStudent: false };
  }
}

export interface PaymentMatchedStreamEvent {
  orderId: string;
  userId: string;
  transferCode: string;
  amountVnd: number;
  webhookTxRef: string;
  webhookPaidAt: string | null;
  claimedByStudent: boolean;
}

/**
 * One-shot self-heal registration so pending Firestore orders created before a server
 * restart are tracked in the server ledger and immediately matched against orphan transfers.
 */
export async function registerPendingOrderWithServer(
  order: PaymentOrder
): Promise<{ ok: boolean; webhookPaid: boolean; webhookTxRef: string }> {
  if (!auth.currentUser) {
    return { ok: false, webhookPaid: false, webhookTxRef: '' };
  }
  const safeId = sanitizeId(order.id);
  if (!safeId) {
    return { ok: false, webhookPaid: false, webhookTxRef: '' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/orders', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({
        orderId: safeId,
        userId: order.userId,
        packageId: order.packageId,
        amountVnd: order.amountVnd,
        transferCode: order.transferCode,
        autoUnlockMode: order.autoUnlockMode,
        targetSubject: order.targetSubject,
        targetPassPlan: order.targetPassPlan,
      }),
    });
    if (!resp.ok) {
      return { ok: false, webhookPaid: false, webhookTxRef: '' };
    }
    const parsed = await parseJsonSafe<{
      webhookPaid?: boolean;
      webhookTxRef?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { ok: false, webhookPaid: false, webhookTxRef: '' };
    }
    return {
      ok: true,
      webhookPaid: Boolean(parsed.data.webhookPaid),
      webhookTxRef: String(parsed.data.webhookTxRef ?? ''),
    };
  } catch {
    return { ok: false, webhookPaid: false, webhookTxRef: '' };
  }
}

/**
 * Authenticated Server-Sent Events (SSE) subscriber using `fetch` + `Authorization: Bearer`
 * (never exposing Firebase ID tokens in URL query strings).
 * Delivers real-time `payment_matched` pushes from SePay webhooks / background API sync
 * with automatic exponential-backoff reconnect and clean AbortController teardown.
 */
export function subscribePaymentEventsStream(params: {
  scope?: 'user' | 'admin';
  onPaymentMatched: (event: PaymentMatchedStreamEvent) => void;
}): () => void {
  let closed = false;
  let activeController: AbortController | null = null;
  let reconnectTimer: number | null = null;
  let backoffMs = 2000;

  const scheduleReconnect = () => {
    if (closed) return;
    const delay = backoffMs;
    backoffMs = Math.min(30_000, backoffMs * 2);
    reconnectTimer = window.setTimeout(() => {
      reconnectTimer = null;
      void connect();
    }, delay);
  };

  const connect = async () => {
    if (closed || !auth.currentUser) return;
    const controller = new AbortController();
    activeController = controller;
    try {
      const idToken = await auth.currentUser.getIdToken();
      if (closed) return;
      const endpoint =
        params.scope === 'admin'
          ? '/api/payments/events?scope=admin'
          : '/api/payments/events';
      const resp = await fetch(endpoint, {
        method: 'GET',
        headers: {
          Authorization: `Bearer ${idToken}`,
          Accept: 'text/event-stream',
        },
        signal: controller.signal,
      });

      if (resp.status === 401 || resp.status === 403) {
        return;
      }
      if (!resp.ok || !resp.body) {
        scheduleReconnect();
        return;
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder('utf-8');
      let buffer = '';

      while (!closed) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        buffer += decoder.decode(value, { stream: true });
        const parsed = extractSseEventsFromBuffer(buffer);
        buffer = parsed.remainder;
        for (const evt of parsed.events) {
          if (evt.event === 'connected') {
            backoffMs = 2000;
            continue;
          }
          if (evt.event === 'payment_matched') {
            try {
              const payload = JSON.parse(evt.data) as Partial<PaymentMatchedStreamEvent>;
              if (typeof payload.orderId === 'string' && payload.orderId.trim()) {
                params.onPaymentMatched({
                  orderId: payload.orderId.trim(),
                  userId: String(payload.userId ?? ''),
                  transferCode: String(payload.transferCode ?? ''),
                  amountVnd: Math.round(Number(payload.amountVnd) || 0),
                  webhookTxRef: String(payload.webhookTxRef ?? ''),
                  webhookPaidAt:
                    typeof payload.webhookPaidAt === 'string' ? payload.webhookPaidAt : null,
                  claimedByStudent: Boolean(payload.claimedByStudent),
                });
              }
            } catch {
              // Ignore malformed SSE JSON payload
            }
          }
        }
      }

      if (!closed) {
        scheduleReconnect();
      }
    } catch {
      if (!closed && !controller.signal.aborted) {
        scheduleReconnect();
      }
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
    }
  };

  void connect();

  return () => {
    closed = true;
    if (reconnectTimer !== null) {
      window.clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  };
}

export async function claimOrderWebhookPayment(params: {
  userDoc: UserAccountDoc;
  order: PaymentOrder;
  permanentSubjects: readonly CourseSubject[];
  pricing?: EconomyPricingConfig | null;
}): Promise<{ ok: true; messageVi: string } | { ok: false; errorVi: string }> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Phiên đăng nhập không hợp lệ.' };
  }
  if (params.order.fulfilled || params.order.status !== 'pending' || params.order.webhookTxRef) {
    return { ok: false, errorVi: 'Đơn hàng này đã được xử lý trước đó.' };
  }

  let claimData: { ok?: boolean; alreadyClaimed?: boolean; txRef?: string; error?: string };
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch(
      `/api/payments/orders/${encodeURIComponent(params.order.id)}/claim`,
      {
        method: 'POST',
        headers: { Authorization: `Bearer ${idToken}` },
      }
    );
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      alreadyClaimed?: boolean;
      txRef?: string;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return {
        ok: false,
        errorVi: 'Máy chủ đối soát SePay chưa phản hồi JSON hợp lệ (hãy kiểm tra lại server).',
      };
    }
    claimData = parsed.data;
    if (!resp.ok) {
      return {
        ok: false,
        errorVi: claimData.error || 'Chưa nhận được tín hiệu thanh toán từ ngân hàng.',
      };
    }
  } catch {
    return { ok: false, errorVi: 'Không thể kết nối máy chủ đối soát thanh toán.' };
  }

  if (claimData.alreadyClaimed) {
    return {
      ok: true,
      messageVi: 'Giao dịch đã được ghi nhận và mở gói cho tài khoản của bạn.',
    };
  }

  const userRef = doc(db, 'users', params.userDoc.uid);
  const orderRef = doc(db, 'payment_orders', params.order.id);
  const freshSnap = await getDoc(userRef);
  const latestUser = freshSnap.exists()
    ? mapUserProfile(freshSnap.id, freshSnap.data() as Record<string, unknown>)
    : params.userDoc;

  const settled = settlePaidOrderWallet({
    coinBalance: latestUser.coinBalance ?? DEFAULT_WELCOME_COINS,
    currentPermanentSubjects: params.permanentSubjects,
    unlockedSubjects: latestUser.unlockedSubjects ?? [],
    subjectPasses: latestUser.subjectPasses ?? {},
    unlockedAvatars: latestUser.unlockedAvatars ?? [],
    aiProCredits: latestUser.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
    order: {
      packageId: params.order.packageId,
      coins: params.order.coins,
      bonusCoins: params.order.bonusCoins,
      autoUnlockMode: params.order.autoUnlockMode,
      targetSubject: params.order.targetSubject,
      targetPassPlan: params.order.targetPassPlan,
    },
    pricing: params.pricing,
  });

  if (!settled.ok) {
    return { ok: false, errorVi: settled.errorVi };
  }

  const cleanTxRef = String(claimData.txRef || `AUTO_${Date.now()}`).slice(0, 128);
  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      coinBalance: settled.coinBalance,
      unlockedSubjects: settled.unlockedSubjects,
      subjectPasses: settled.subjectPasses,
      unlockedAvatars: settled.unlockedAvatars,
      aiProCredits: settled.aiProCredits,
      updatedAt: serverTimestamp(),
    });
    batch.update(orderRef, {
      webhookTxRef: cleanTxRef,
      studentReportedPaidAt: serverTimestamp(),
      note: settled.messageVi.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, messageVi: settled.messageVi };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payment_orders/${params.order.id}`);
  }
}

export async function superadminConfirmPaymentOrderPaid(
  superadminUid: string,
  order: PaymentOrder,
  options?: {
    webhookTxRef?: string;
    claimOnServerFirst?: boolean;
    pricing?: EconomyPricingConfig | null;
  }
): Promise<{ ok: true; messageVi: string } | { ok: false; errorVi: string }> {
  if (order.fulfilled || order.status !== 'pending') {
    return { ok: false, errorVi: 'Đơn thanh toán này đã được xử lý trước đó.' };
  }

  const orderRef = doc(db, 'payment_orders', order.id);

  // If student already claimed via webhook on Firestore, just finalize paid + fulfilled without double-crediting
  if (order.webhookTxRef.trim()) {
    try {
      await updateDoc(orderRef, {
        status: 'paid',
        fulfilled: true,
        paidAt: serverTimestamp(),
        confirmedByUid: superadminUid,
        updatedAt: serverTimestamp(),
      });
      return {
        ok: true,
        messageVi: `Đã hoàn tất đối soát đơn ${order.transferCode} (Xu & gói học đã được mở tự động trước đó).`,
      };
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `payment_orders/${order.id}`);
    }
  }

  // If triggered by server webhook reconciliation, claim server ledger lock atomically first
  if (options?.claimOnServerFirst && auth.currentUser) {
    try {
      const idToken = await auth.currentUser.getIdToken();
      const resp = await fetch(
        `/api/payments/orders/${encodeURIComponent(order.id)}/claim`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${idToken}` },
        }
      );
      if (resp.ok) {
        const parsed = await parseJsonSafe<{ alreadyClaimed?: boolean }>(resp);
        if (parsed.okJson && parsed.data?.alreadyClaimed) {
          await updateDoc(orderRef, {
            status: 'paid',
            fulfilled: true,
            paidAt: serverTimestamp(),
            confirmedByUid: superadminUid,
            ...(options.webhookTxRef ? { webhookTxRef: options.webhookTxRef.slice(0, 128) } : {}),
            updatedAt: serverTimestamp(),
          });
          return {
            ok: true,
            messageVi: `Đã đồng bộ hoàn tất đơn ${order.transferCode}.`,
          };
        }
      }
    } catch {
      // Proceed with Firestore check if server claim fails transiently
    }
  }

  const userRef = doc(db, 'users', order.userId);
  const freshSnap = await getDoc(userRef);
  if (!freshSnap.exists()) {
    return {
      ok: false,
      errorVi: 'Không tìm thấy hồ sơ tài khoản học viên để cộng Xu và mở gói.',
    };
  }

  const latestUser = mapUserProfile(
    freshSnap.id,
    freshSnap.data() as Record<string, unknown>
  );
  let classSubject: CourseSubject | null = null;
  if (latestUser.classId) {
    try {
      const clsSnap = await getDoc(doc(db, 'classes', latestUser.classId));
      if (clsSnap.exists()) {
        classSubject = normalizeSubject((clsSnap.data() as Record<string, unknown>).subject);
      }
    } catch {
      // Fallback gracefully
    }
  }

  const permanentSubjects = getAllowedSubjectsForAccount({
    role: latestUser.role,
    teacherAllowedSubjects: latestUser.allowedSubjects ?? null,
    unlockedSubjects: latestUser.unlockedSubjects ?? null,
    classSubject,
    preferredSubject: latestUser.preferredSubject ?? null,
    grade: latestUser.grade,
  });

  const settled = settlePaidOrderWallet({
    coinBalance: latestUser.coinBalance ?? DEFAULT_WELCOME_COINS,
    currentPermanentSubjects: permanentSubjects,
    unlockedSubjects: latestUser.unlockedSubjects ?? [],
    subjectPasses: latestUser.subjectPasses ?? {},
    unlockedAvatars: latestUser.unlockedAvatars ?? [],
    aiProCredits: latestUser.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
    order: {
      packageId: order.packageId,
      coins: order.coins,
      bonusCoins: order.bonusCoins,
      autoUnlockMode: order.autoUnlockMode,
      targetSubject: order.targetSubject,
      targetPassPlan: order.targetPassPlan,
    },
    pricing: options?.pricing,
  });

  if (!settled.ok) {
    return { ok: false, errorVi: settled.errorVi };
  }

  try {
    const batch = writeBatch(db);
    batch.update(userRef, {
      coinBalance: settled.coinBalance,
      unlockedSubjects: settled.unlockedSubjects,
      subjectPasses: settled.subjectPasses,
      unlockedAvatars: settled.unlockedAvatars,
      aiProCredits: settled.aiProCredits,
      updatedAt: serverTimestamp(),
    });
    batch.update(orderRef, {
      status: 'paid',
      fulfilled: true,
      paidAt: serverTimestamp(),
      confirmedByUid: superadminUid,
      ...(options?.webhookTxRef ? { webhookTxRef: options.webhookTxRef.slice(0, 128) } : {}),
      note: settled.messageVi.slice(0, 300),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    return { ok: true, messageVi: settled.messageVi };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `payment_orders/${order.id}`);
  }
}

export async function superadminCancelPaymentOrder(
  superadminUid: string,
  orderId: string,
  note = ''
): Promise<void> {
  const safeId = sanitizeId(orderId);
  if (!safeId) return;
  const path = `payment_orders/${safeId}`;
  try {
    await updateDoc(doc(db, 'payment_orders', safeId), {
      status: 'cancelled',
      confirmedByUid: superadminUid,
      note: note.trim().slice(0, 300) || 'Superadmin đã hủy đơn thanh toán.',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export interface WebhookMatchesStatusResult {
  ok: boolean;
  webhookSecretConfigured: boolean;
  sepayApiConfigured: boolean;
  lastSepaySyncAt: string | null;
  lastSepaySyncError: string | null;
  recentOrphans: Array<{
    txRef: string;
    normalizedContent: string;
    amountVnd: number;
    receivedAt: string;
  }>;
  paidOrders: Array<{
    orderId: string;
    userId: string;
    transferCode: string;
    amountVnd: number;
    webhookTxRef: string;
    webhookPaidAt: string | null;
    claimedByStudent: boolean;
  }>;
}

export async function superadminFetchWebhookMatches(): Promise<WebhookMatchesStatusResult> {
  const empty: WebhookMatchesStatusResult = {
    ok: false,
    webhookSecretConfigured: false,
    sepayApiConfigured: false,
    lastSepaySyncAt: null,
    lastSepaySyncError: null,
    recentOrphans: [],
    paidOrders: [],
  };
  if (!auth.currentUser) {
    return empty;
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/webhook-matches', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) {
      return empty;
    }
    const parsed = await parseJsonSafe<Partial<WebhookMatchesStatusResult>>(resp);
    if (!parsed.okJson || !parsed.data) {
      return empty;
    }
    const data = parsed.data;
    return {
      ok: Boolean(data.ok),
      webhookSecretConfigured: Boolean(data.webhookSecretConfigured),
      sepayApiConfigured: Boolean(data.sepayApiConfigured),
      lastSepaySyncAt: typeof data.lastSepaySyncAt === 'string' ? data.lastSepaySyncAt : null,
      lastSepaySyncError:
        typeof data.lastSepaySyncError === 'string' ? data.lastSepaySyncError : null,
      recentOrphans: Array.isArray(data.recentOrphans) ? data.recentOrphans : [],
      paidOrders: Array.isArray(data.paidOrders) ? data.paidOrders : [],
    };
  } catch {
    return empty;
  }
}

export async function superadminSyncSePayTransactions(accountNumber?: string): Promise<{
  ok: boolean;
  configured: boolean;
  fetchedCount: number;
  matchedCount: number;
  matchedOrderIds: string[];
  error?: string;
}> {
  if (!auth.currentUser) {
    return {
      ok: false,
      configured: false,
      fetchedCount: 0,
      matchedCount: 0,
      matchedOrderIds: [],
      error: 'Chưa đăng nhập phiên Superadmin.',
    };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/sepay/sync', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ accountNumber: accountNumber ?? '' }),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      configured?: boolean;
      fetchedCount?: number;
      matchedCount?: number;
      matchedOrderIds?: string[];
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return {
        ok: false,
        configured: false,
        fetchedCount: 0,
        matchedCount: 0,
        matchedOrderIds: [],
        error: `Máy chủ trả về phản hồi rỗng (HTTP ${resp.status}). Hãy đảm bảo server.ts bản mới đang chạy.`,
      };
    }
    const data = parsed.data;
    return {
      ok: Boolean(data.ok),
      configured: Boolean(data.configured),
      fetchedCount: Number(data.fetchedCount ?? 0),
      matchedCount: Number(data.matchedCount ?? 0),
      matchedOrderIds: Array.isArray(data.matchedOrderIds) ? data.matchedOrderIds : [],
      error: data.error,
    };
  } catch (err) {
    return {
      ok: false,
      configured: false,
      fetchedCount: 0,
      matchedCount: 0,
      matchedOrderIds: [],
      error: err instanceof Error ? err.message : 'Không thể kết nối máy chủ SePay Sync.',
    };
  }
}

export async function superadminSimulateSePayWebhook(params: {
  transferCode: string;
  amountVnd: number;
}): Promise<{ ok: boolean; matchedCount: number; matchedOrderIds: string[]; error?: string }> {
  if (!auth.currentUser) {
    return { ok: false, matchedCount: 0, matchedOrderIds: [], error: 'Chưa đăng nhập Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/sepay/test', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      success?: boolean;
      matchedCount?: number;
      matchedOrderIds?: string[];
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return {
        ok: false,
        matchedCount: 0,
        matchedOrderIds: [],
        error: `Máy chủ test SePay chưa phản hồi JSON (HTTP ${resp.status}). Hãy pull & restart server.`,
      };
    }
    const data = parsed.data;
    if (!resp.ok) {
      return {
        ok: false,
        matchedCount: 0,
        matchedOrderIds: [],
        error: data.error || `HTTP ${resp.status}`,
      };
    }
    return {
      ok: Boolean(data.success),
      matchedCount: Number(data.matchedCount ?? 0),
      matchedOrderIds: Array.isArray(data.matchedOrderIds) ? data.matchedOrderIds : [],
    };
  } catch (err) {
    return {
      ok: false,
      matchedCount: 0,
      matchedOrderIds: [],
      error: err instanceof Error ? err.message : 'Lỗi test SePay giả lập.',
    };
  }
}

// --- Economy Pricing, Gift Codes, Referrals, Micro-Missions & Admin Wallet Fix ---

export interface ServerEconomySnapshot {
  ok: boolean;
  bankConfig: ServerBankConfigFallback | null;
  pricing: EconomyPricingConfig;
  myReferralCode: string;
  redeemedReferral: { referralCode: string; coins: number; claimedAt: string } | null;
  pendingReferralCoins: number;
  claimedMissions: string[];
}

export async function fetchEconomyState(refSeed?: string): Promise<ServerEconomySnapshot> {
  const localBank = loadLocalBankConfigFallback();
  const localPricing = loadLocalPricingFallback();
  const uid = auth.currentUser?.uid ?? '';
  const localMissions = uid ? loadLocalStringArray(`${LOCAL_MISSIONS_PREFIX}${uid}`) : [];

  const empty: ServerEconomySnapshot = {
    ok: false,
    bankConfig: localBank,
    pricing: localPricing ?? DEFAULT_ECONOMY_PRICING,
    myReferralCode: '',
    redeemedReferral: null,
    pendingReferralCoins: 0,
    claimedMissions: localMissions,
  };
  try {
    const headers: Record<string, string> = {};
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const qs = refSeed ? `?refSeed=${encodeURIComponent(refSeed)}` : '';
    const resp = await fetch(`/api/payments/economy-config${qs}`, { headers });
    if (!resp.ok) return empty;
    const parsed = await parseJsonSafe<Partial<ServerEconomySnapshot>>(resp);
    if (!parsed.okJson || !parsed.data) return empty;
    const data = parsed.data;
    const serverBank =
      data.bankConfig &&
      data.bankConfig.accountNumber &&
      data.bankConfig.accountNumber.trim().length >= 4
        ? data.bankConfig
        : localBank;
    const serverPricing = data.pricing
      ? sanitizeEconomyPricing(data.pricing)
      : localPricing ?? DEFAULT_ECONOMY_PRICING;
    if (serverBank) saveLocalBankConfigFallback(serverBank);
    if (data.pricing) saveLocalPricingFallback(serverPricing);
    const mergedMissions = Array.from(
      new Set([
        ...localMissions,
        ...(Array.isArray(data.claimedMissions) ? data.claimedMissions : []),
      ])
    );
    return {
      ok: Boolean(data.ok),
      bankConfig: serverBank,
      pricing: serverPricing,
      myReferralCode: typeof data.myReferralCode === 'string' ? data.myReferralCode : '',
      redeemedReferral: data.redeemedReferral ?? null,
      pendingReferralCoins: Number(data.pendingReferralCoins ?? 0),
      claimedMissions: mergedMissions,
    };
  } catch {
    return empty;
  }
}

export async function saveServerEconomyConfig(params: {
  bankConfig?: ServerBankConfigFallback;
  pricing?: EconomyPricingConfig;
}): Promise<{ ok: boolean; pricing?: EconomyPricingConfig; error?: string }> {
  if (params.bankConfig) saveLocalBankConfigFallback(params.bankConfig);
  const cleanPricing = params.pricing ? sanitizeEconomyPricing(params.pricing) : undefined;
  if (cleanPricing) saveLocalPricingFallback(cleanPricing);

  if (!auth.currentUser) {
    return { ok: false, error: 'Chưa đăng nhập Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/economy-config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      pricing?: EconomyPricingConfig;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      // Server route unavailable (e.g., older server / static mode) -> still keep local pricing working cleanly
      return {
        ok: true,
        pricing: cleanPricing,
      };
    }
    const data = parsed.data;
    if (!resp.ok) {
      return { ok: false, error: data.error || `HTTP ${resp.status}` };
    }
    return {
      ok: Boolean(data.ok),
      pricing: data.pricing ? sanitizeEconomyPricing(data.pricing) : cleanPricing,
    };
  } catch {
    return {
      ok: true,
      pricing: cleanPricing,
    };
  }
}

export async function fetchSuperadminGiftCodes(): Promise<GiftCodeSummary[]> {
  if (!auth.currentUser) return [];
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/gift-codes', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return [];
    const parsed = await parseJsonSafe<{ giftCodes?: GiftCodeSummary[] }>(resp);
    if (!parsed.okJson || !parsed.data) return [];
    return Array.isArray(parsed.data.giftCodes) ? parsed.data.giftCodes : [];
  } catch {
    return [];
  }
}

export async function saveSuperadminGiftCode(params: {
  code: string;
  coins: number;
  maxUses: number;
  active?: boolean;
  note?: string;
}): Promise<{ ok: boolean; giftCodes?: GiftCodeSummary[]; error?: string }> {
  if (!auth.currentUser) return { ok: false, error: 'Chưa đăng nhập Superadmin.' };
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/gift-codes', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      giftCodes?: GiftCodeSummary[];
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return {
        ok: false,
        error: `Máy chủ chưa cập nhật API mã tặng Xu (HTTP ${resp.status}). Hãy pull & restart server steamlabtl.online.`,
      };
    }
    const data = parsed.data;
    if (!resp.ok) {
      return { ok: false, error: data.error || `HTTP ${resp.status}` };
    }
    return { ok: Boolean(data.ok), giftCodes: data.giftCodes ?? [] };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Lỗi lưu mã tặng Xu.' };
  }
}

export async function deleteSuperadminGiftCode(code: string): Promise<boolean> {
  if (!auth.currentUser) return false;
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch(`/api/payments/gift-codes/${encodeURIComponent(code)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    return resp.ok;
  } catch {
    return false;
  }
}

export async function redeemPromoOrReferralCode(params: {
  code: string;
  myRefSeed?: string;
}): Promise<{ ok: boolean; coinsGranted?: number; message: string; kind?: 'gift' | 'referral' }> {
  if (!auth.currentUser) {
    return { ok: false, message: 'Vui lòng đăng nhập để nhập mã tặng Xu.' };
  }
  const uid = auth.currentUser.uid;
  const cleanCode = params.code.trim().toUpperCase();

  const tryLocalGiftFallback = (): {
    ok: boolean;
    coinsGranted?: number;
    message: string;
    kind?: 'gift' | 'referral';
  } => {
    if (cleanCode === 'HKICO2026') {
      const storageKey = `${LOCAL_GIFT_CODES_PREFIX}${uid}`;
      const used = loadLocalStringArray(storageKey);
      if (used.includes('HKICO2026')) {
        return {
          ok: false,
          message: 'Mỗi tài khoản chỉ dùng mã HKICO2026 được 1 lần duy nhất.',
        };
      }
      saveLocalStringArray(storageKey, [...used, 'HKICO2026']);
      return {
        ok: true,
        kind: 'gift',
        coinsGranted: 30,
        message: 'Áp dụng mã HKICO2026 thành công! Bạn vừa nhận +30 Xu HKICO.',
      };
    }
    return {
      ok: false,
      message:
        'Máy chủ đối soát mã chưa bật API mới (chỉ dùng được mã mặc định HKICO2026 khi chưa restart server).',
    };
  };

  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/redeem-code', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      coinsGranted?: number;
      message?: string;
      error?: string;
      kind?: 'gift' | 'referral';
    }>(resp);
    if (!parsed.okJson || !parsed.data || resp.status === 404 || resp.status >= 500) {
      return tryLocalGiftFallback();
    }
    const data = parsed.data;
    if (!resp.ok || !data.ok) {
      return {
        ok: false,
        message: data.error || 'Không thể áp dụng mã này.',
      };
    }
    return {
      ok: true,
      coinsGranted: Number(data.coinsGranted ?? 0),
      message: data.message || `Đã cộng +${data.coinsGranted ?? 0} Xu vào ví!`,
      kind: data.kind,
    };
  } catch {
    return tryLocalGiftFallback();
  }
}

export async function claimCoinMissionOnServer(params: {
  missionId: CoinMissionId;
  eligible: boolean;
}): Promise<{
  ok: boolean;
  coinsGranted?: number;
  claimedMissions?: string[];
  message: string;
}> {
  if (!auth.currentUser) {
    return { ok: false, message: 'Vui lòng đăng nhập để nhận thưởng nhiệm vụ.' };
  }
  const uid = auth.currentUser.uid;
  const mission = COIN_MISSIONS.find((m) => m.id === params.missionId);

  const tryLocalMissionFallback = () => {
    if (!mission) {
      return { ok: false, message: 'Nhiệm vụ không hợp lệ.' };
    }
    if (params.missionId !== 'daily_checkin' && !params.eligible) {
      return { ok: false, message: 'Bạn chưa đạt điều kiện hoàn thành nhiệm vụ này.' };
    }
    const periodKey = getMissionPeriodKey(params.missionId, new Date());
    const storageKey = `${LOCAL_MISSIONS_PREFIX}${uid}`;
    const existing = loadLocalStringArray(storageKey);
    if (existing.includes(periodKey)) {
      return {
        ok: false,
        message: 'Bạn đã nhận thưởng nhiệm vụ này trong kỳ hiện tại rồi.',
      };
    }
    const nextClaimed = [...existing, periodKey];
    saveLocalStringArray(storageKey, nextClaimed);
    return {
      ok: true,
      coinsGranted: mission.rewardCoins,
      claimedMissions: nextClaimed,
      message: `Hoàn thành "${mission.title}" · Nhận +${mission.rewardCoins} Xu động lực!`,
    };
  };

  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/missions/claim', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      coinsGranted?: number;
      claimedMissions?: string[];
      message?: string;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data || resp.status === 404 || resp.status >= 500) {
      // Server route missing/empty body -> smoothly complete & persist per-period claim locally + Firestore wallet
      return tryLocalMissionFallback();
    }
    const data = parsed.data;
    if (resp.status === 409) {
      const periodKey = getMissionPeriodKey(params.missionId, new Date());
      const storageKey = `${LOCAL_MISSIONS_PREFIX}${uid}`;
      const existing = loadLocalStringArray(storageKey);
      const synced = existing.includes(periodKey) ? existing : [...existing, periodKey];
      saveLocalStringArray(storageKey, synced);
      return {
        ok: false,
        claimedMissions: synced,
        message: data.error || 'Bạn đã nhận thưởng nhiệm vụ này trong kỳ hiện tại rồi.',
      };
    }
    if (!resp.ok || !data.ok) {
      return { ok: false, message: data.error || 'Không thể nhận thưởng nhiệm vụ lúc này.' };
    }
    const periodKey = getMissionPeriodKey(params.missionId, new Date());
    const storageKey = `${LOCAL_MISSIONS_PREFIX}${uid}`;
    const existingLocal = loadLocalStringArray(storageKey);
    const mergedClaimed = Array.isArray(data.claimedMissions)
      ? Array.from(new Set([...existingLocal, ...data.claimedMissions]))
      : Array.from(new Set([...existingLocal, periodKey]));
    saveLocalStringArray(storageKey, mergedClaimed);
    return {
      ok: true,
      coinsGranted: Number(data.coinsGranted ?? mission?.rewardCoins ?? 0),
      claimedMissions: mergedClaimed,
      message: data.message || `Nhận +${data.coinsGranted ?? mission?.rewardCoins ?? 0} Xu thành công!`,
    };
  } catch {
    return tryLocalMissionFallback();
  }
}

export async function claimPendingReferralBonus(): Promise<{
  ok: boolean;
  coinsGranted: number;
  message?: string;
}> {
  if (!auth.currentUser) return { ok: false, coinsGranted: 0 };
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/payments/referrals/claim-bonus', {
      method: 'POST',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (!resp.ok) return { ok: false, coinsGranted: 0 };
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      coinsGranted?: number;
      message?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) return { ok: false, coinsGranted: 0 };
    const data = parsed.data;
    return {
      ok: Boolean(data.ok),
      coinsGranted: Number(data.coinsGranted ?? 0),
      message: data.message,
    };
  } catch {
    return { ok: false, coinsGranted: 0 };
  }
}

export async function superadminAdjustUserWallet(params: {
  targetUid: string;
  mode: 'add' | 'subtract' | 'set';
  amountCoins: number;
  aiDelta?: number;
}): Promise<{ ok: true; nextCoins: number; nextAiCredits: number } | { ok: false; errorVi: string }> {
  const safeUid = sanitizeId(params.targetUid);
  if (!safeUid) {
    return { ok: false, errorVi: 'Tài khoản mục tiêu không hợp lệ.' };
  }
  const cleanAmount = Math.max(0, Math.min(1_000_000, Math.round(params.amountCoins)));
  const cleanAiDelta = Math.round(params.aiDelta ?? 0);

  const userRef = doc(db, 'users', safeUid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    return {
      ok: false,
      errorVi: 'Tài khoản này chưa đăng nhập lần đầu nên chưa có hồ sơ ví trên Firestore.',
    };
  }
  const current = mapUserProfile(snap.id, snap.data() as Record<string, unknown>);
  const prevCoins = current.coinBalance ?? DEFAULT_WELCOME_COINS;
  const nextCoins =
    params.mode === 'set'
      ? cleanAmount
      : params.mode === 'subtract'
      ? Math.max(0, prevCoins - cleanAmount)
      : Math.min(1_000_000, prevCoins + cleanAmount);
  const prevAi = current.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS;
  const nextAiCredits = Math.max(0, Math.min(10_000, prevAi + cleanAiDelta));

  try {
    await updateDoc(userRef, {
      coinBalance: nextCoins,
      aiProCredits: nextAiCredits,
      updatedAt: serverTimestamp(),
    });
    return { ok: true, nextCoins, nextAiCredits };
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `users/${safeUid}`);
  }
}

const VISITOR_ID_STORAGE_KEY = 'hkico_visitor_id_v1';
const LOCAL_RATINGS_FALLBACK_KEY = 'hkico_website_ratings_fallback_v1';

export function getOrCreateWebsiteVisitorId(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_ID_STORAGE_KEY);
    if (existing && existing.trim().length >= 6) return existing.trim();
    const generated = `v_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    window.localStorage.setItem(VISITOR_ID_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `v_${Date.now().toString(36)}`;
  }
}

function loadLocalRatingsFallback(): WebsiteRatingRecord[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_RATINGS_FALLBACK_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as WebsiteRatingRecord[]) : [];
  } catch {
    return [];
  }
}

function saveLocalRatingsFallback(items: WebsiteRatingRecord[]): void {
  try {
    window.localStorage.setItem(LOCAL_RATINGS_FALLBACK_KEY, JSON.stringify(items.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export async function recordWebsiteVisit(params: {
  role: TrafficVisitorRole;
  actorLabel?: string;
  view?: string;
}): Promise<void> {
  const visitorId = getOrCreateWebsiteVisitorId();
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    await fetch('/api/analytics/visit', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        visitorId,
        role: params.role,
        actorLabel: params.actorLabel ?? '',
        view: params.view ?? 'dashboard',
      }),
    });
  } catch {
    // Non-blocking telemetry
  }
}

export async function fetchSuperadminTrafficReport(params?: {
  date?: string;
  month?: string;
  year?: string;
}): Promise<{ ok: true; report: TrafficAnalyticsReport } | { ok: false; errorVi: string }> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập tài khoản Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const qs = new URLSearchParams();
    if (params?.date) qs.set('date', params.date);
    if (params?.month) qs.set('month', params.month);
    if (params?.year) qs.set('year', params.year);
    const queryStr = qs.toString();
    const resp = await fetch(`/api/analytics/traffic${queryStr ? `?${queryStr}` : ''}`, {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      report?: TrafficAnalyticsReport;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return {
        ok: false,
        errorVi: 'Máy chủ thống kê truy cập chưa phản hồi JSON hợp lệ.',
      };
    }
    if (!resp.ok || !parsed.data.report) {
      return {
        ok: false,
        errorVi: parsed.data.error || `Không thể tải thống kê truy cập (HTTP ${resp.status}).`,
      };
    }
    return { ok: true, report: parsed.data.report };
  } catch (error) {
    return {
      ok: false,
      errorVi: error instanceof Error ? error.message : 'Không thể kết nối máy chủ thống kê.',
    };
  }
}

export async function fetchWebsiteRatingConfig(): Promise<{
  templates: RatingAutoReplyTemplates;
  summary: WebsiteRatingSummary | null;
}> {
  try {
    const resp = await fetch('/api/ratings/config');
    if (!resp.ok) {
      return { templates: { ...DEFAULT_RATING_AUTO_REPLIES }, summary: null };
    }
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      templates?: RatingAutoReplyTemplates;
      summary?: WebsiteRatingSummary;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { templates: { ...DEFAULT_RATING_AUTO_REPLIES }, summary: null };
    }
    return {
      templates: sanitizeRatingAutoReplyTemplates(parsed.data.templates),
      summary: parsed.data.summary ?? null,
    };
  } catch {
    return { templates: { ...DEFAULT_RATING_AUTO_REPLIES }, summary: null };
  }
}

export async function fetchMyWebsiteRatings(): Promise<WebsiteRatingRecord[]> {
  const visitorId = getOrCreateWebsiteVisitorId();
  const localItems = loadLocalRatingsFallback();
  try {
    const headers: Record<string, string> = {};
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const resp = await fetch(`/api/ratings/mine?visitorId=${encodeURIComponent(visitorId)}`, {
      headers,
    });
    if (!resp.ok) return localItems;
    const parsed = await parseJsonSafe<{ ratings?: WebsiteRatingRecord[] }>(resp);
    if (!parsed.okJson || !parsed.data || !Array.isArray(parsed.data.ratings)) {
      return localItems;
    }
    const serverItems = parsed.data.ratings;
    if (serverItems.length > 0) {
      saveLocalRatingsFallback(serverItems);
      return serverItems;
    }
    return localItems;
  } catch {
    return localItems;
  }
}

export async function submitWebsiteRating(params: {
  stars: StarRatingValue;
  comment: string;
  userRole: TrafficVisitorRole;
  userName?: string;
  userCode?: string;
  userEmail?: string;
}): Promise<{ ok: true; rating: WebsiteRatingRecord; summary?: WebsiteRatingSummary } | { ok: false; errorVi: string }> {
  const visitorId = getOrCreateWebsiteVisitorId();
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const resp = await fetch('/api/ratings', {
      method: 'POST',
      headers,
      body: JSON.stringify({
        visitorId,
        stars: params.stars,
        comment: params.comment,
        userRole: params.userRole,
        userName: params.userName ?? '',
        userCode: params.userCode ?? '',
        userEmail: params.userEmail ?? '',
      }),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      rating?: WebsiteRatingRecord;
      summary?: WebsiteRatingSummary;
      error?: string;
    }>(resp);

    if (parsed.okJson && parsed.data?.rating) {
      const existing = loadLocalRatingsFallback().filter((r) => r.id !== parsed.data!.rating!.id);
      saveLocalRatingsFallback([parsed.data.rating, ...existing]);
      return {
        ok: true,
        rating: parsed.data.rating,
        summary: parsed.data.summary,
      };
    }

    if (resp.status >= 400 && parsed.okJson && parsed.data?.error) {
      return { ok: false, errorVi: parsed.data.error };
    }
  } catch {
    // Fall through to local fallback below if API unavailable
  }

  // Graceful local fallback when server route is unreachable
  const auto = resolveAutoReplyMessage({
    stars: params.stars,
    templates: DEFAULT_RATING_AUTO_REPLIES,
    userName: params.userName,
    userRole: params.userRole,
  });
  const nowIso = new Date().toISOString();
  const fallbackRecord: WebsiteRatingRecord = {
    id: `rate_local_${Date.now()}`,
    visitorId,
    userId: auth.currentUser?.uid ?? '',
    userRole: params.userRole,
    userName: params.userName?.trim() || 'Người dùng HKICO',
    userCode: params.userCode ?? '',
    userEmail: params.userEmail ?? '',
    stars: params.stars,
    comment: params.comment.trim(),
    autoReplyMessage: auto.message,
    requiresFollowUp: auto.requiresFollowUp,
    followUpQuestion: auto.followUpQuestion,
    followUpAnswer: '',
    followUpAnsweredAt: null,
    superadminReply: '',
    superadminRepliedBy: '',
    superadminRepliedAt: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };
  saveLocalRatingsFallback([fallbackRecord, ...loadLocalRatingsFallback()]);
  return { ok: true, rating: fallbackRecord };
}

export async function submitWebsiteRatingFollowUp(params: {
  ratingId: string;
  answer: string;
}): Promise<{ ok: true; rating: WebsiteRatingRecord } | { ok: false; errorVi: string }> {
  const visitorId = getOrCreateWebsiteVisitorId();
  const cleanAnswer = params.answer.trim();
  if (cleanAnswer.length < 2) {
    return { ok: false, errorVi: 'Vui lòng nhập lý do góp ý của bạn (tối thiểu 2 ký tự).' };
  }

  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (auth.currentUser) {
      const idToken = await auth.currentUser.getIdToken();
      headers.Authorization = `Bearer ${idToken}`;
    }
    const resp = await fetch(`/api/ratings/${encodeURIComponent(params.ratingId)}/follow-up`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ visitorId, answer: cleanAnswer }),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      rating?: WebsiteRatingRecord;
      error?: string;
    }>(resp);
    if (parsed.okJson && parsed.data?.rating) {
      const next = loadLocalRatingsFallback().map((r) =>
        r.id === parsed.data!.rating!.id ? parsed.data!.rating! : r
      );
      saveLocalRatingsFallback(next);
      return { ok: true, rating: parsed.data.rating };
    }
    if (!resp.ok && parsed.okJson && parsed.data?.error) {
      return { ok: false, errorVi: parsed.data.error };
    }
  } catch {
    // Fallback below
  }

  const localList = loadLocalRatingsFallback();
  const target = localList.find((r) => r.id === params.ratingId);
  if (target) {
    const updated: WebsiteRatingRecord = {
      ...target,
      followUpAnswer: cleanAnswer,
      followUpAnsweredAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    saveLocalRatingsFallback(localList.map((r) => (r.id === params.ratingId ? updated : r)));
    return { ok: true, rating: updated };
  }

  return { ok: false, errorVi: 'Không thể gửi phản hồi bổ sung lúc này.' };
}

export async function fetchSuperadminWebsiteRatings(): Promise<
  | {
      ok: true;
      ratings: WebsiteRatingRecord[];
      templates: RatingAutoReplyTemplates;
      summary: WebsiteRatingSummary;
    }
  | { ok: false; errorVi: string }
> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập tài khoản Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/ratings', {
      headers: { Authorization: `Bearer ${idToken}` },
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      ratings?: WebsiteRatingRecord[];
      templates?: RatingAutoReplyTemplates;
      summary?: WebsiteRatingSummary;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { ok: false, errorVi: 'Không nhận được dữ liệu đánh giá từ máy chủ.' };
    }
    if (!resp.ok || !parsed.data.ratings || !parsed.data.summary) {
      return { ok: false, errorVi: parsed.data.error || `Lỗi tải đánh giá (HTTP ${resp.status}).` };
    }
    return {
      ok: true,
      ratings: parsed.data.ratings,
      templates: sanitizeRatingAutoReplyTemplates(parsed.data.templates),
      summary: parsed.data.summary,
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: error instanceof Error ? error.message : 'Không thể kết nối máy chủ đánh giá.',
    };
  }
}

export async function saveSuperadminRatingTemplates(params: {
  templates?: RatingAutoReplyTemplates;
  resetDefaults?: boolean;
}): Promise<{ ok: true; templates: RatingAutoReplyTemplates } | { ok: false; errorVi: string }> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập tài khoản Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/ratings/config', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify(params),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      templates?: RatingAutoReplyTemplates;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { ok: false, errorVi: 'Không lưu được cấu hình mẫu câu phản hồi.' };
    }
    if (!resp.ok || !parsed.data.templates) {
      return { ok: false, errorVi: parsed.data.error || `HTTP ${resp.status}` };
    }
    return { ok: true, templates: sanitizeRatingAutoReplyTemplates(parsed.data.templates) };
  } catch (error) {
    return {
      ok: false,
      errorVi: error instanceof Error ? error.message : 'Không thể kết nối máy chủ.',
    };
  }
}

export async function sendSuperadminReplyToRating(params: {
  ratingId: string;
  replyText: string;
}): Promise<{ ok: true; rating: WebsiteRatingRecord; summary?: WebsiteRatingSummary } | { ok: false; errorVi: string }> {
  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập tài khoản Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch(`/api/ratings/${encodeURIComponent(params.ratingId)}/reply`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ replyText: params.replyText }),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      rating?: WebsiteRatingRecord;
      summary?: WebsiteRatingSummary;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { ok: false, errorVi: 'Không gửi được phản hồi tới người đánh giá.' };
    }
    if (!resp.ok || !parsed.data.rating) {
      return { ok: false, errorVi: parsed.data.error || `HTTP ${resp.status}` };
    }
    return {
      ok: true,
      rating: parsed.data.rating,
      summary: parsed.data.summary,
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: error instanceof Error ? error.message : 'Không thể kết nối máy chủ.',
    };
  }
}

const LOCAL_LEGAL_PROFILE_KEY = 'hkico_legal_profile_v1';

export function loadLocalBusinessLegalProfile(): BusinessLegalProfile {
  try {
    const raw = window.localStorage.getItem(LOCAL_LEGAL_PROFILE_KEY);
    if (!raw) return { ...DEFAULT_BUSINESS_LEGAL_PROFILE };
    return sanitizeBusinessLegalProfile(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_BUSINESS_LEGAL_PROFILE };
  }
}

function saveLocalBusinessLegalProfile(profile: BusinessLegalProfile): void {
  try {
    window.localStorage.setItem(LOCAL_LEGAL_PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}

export async function fetchBusinessLegalProfile(): Promise<BusinessLegalProfile> {
  const localProfile = loadLocalBusinessLegalProfile();
  try {
    const resp = await fetch('/api/legal/profile');
    if (!resp.ok) return localProfile;
    const parsed = await parseJsonSafe<{ ok?: boolean; profile?: BusinessLegalProfile }>(resp);
    if (!parsed.okJson || !parsed.data?.profile) return localProfile;
    const sanitized = sanitizeBusinessLegalProfile(parsed.data.profile);
    saveLocalBusinessLegalProfile(sanitized);
    return sanitized;
  } catch {
    return localProfile;
  }
}

export async function saveBusinessLegalProfile(
  profile: BusinessLegalProfile
): Promise<{ ok: true; profile: BusinessLegalProfile } | { ok: false; errorVi: string }> {
  const clean = sanitizeBusinessLegalProfile(profile);
  saveLocalBusinessLegalProfile(clean);

  if (!auth.currentUser) {
    return { ok: false, errorVi: 'Vui lòng đăng nhập tài khoản Superadmin.' };
  }
  try {
    const idToken = await auth.currentUser.getIdToken();
    const resp = await fetch('/api/legal/profile', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ profile: clean }),
    });
    const parsed = await parseJsonSafe<{
      ok?: boolean;
      profile?: BusinessLegalProfile;
      error?: string;
    }>(resp);
    if (!parsed.okJson || !parsed.data) {
      return { ok: true, profile: clean };
    }
    if (!resp.ok) {
      return { ok: false, errorVi: parsed.data.error || `HTTP ${resp.status}` };
    }
    const saved = sanitizeBusinessLegalProfile(parsed.data.profile ?? clean);
    saveLocalBusinessLegalProfile(saved);
    return { ok: true, profile: saved };
  } catch {
    return { ok: true, profile: clean };
  }
}

// --- Quota-Friendly Cached One-Shot Readers (Nhiệm vụ 1 & 4) ---

export async function fetchUserAttemptsCached(
  profileId: string,
  maxAttempts = 60,
  forceRefresh = false
): Promise<ExamAttempt[]> {
  const safeId = sanitizeId(profileId);
  if (!safeId) return [];
  return getCachedOrFetch(
    `attempts:${safeId}:${maxAttempts}`,
    async () => {
      const q = query(
        collection(db, 'users', safeId, 'attempts'),
        orderBy('completedAt', 'desc'),
        limit(maxAttempts)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => mapAttemptDoc(d.data() as Record<string, unknown>));
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

export async function fetchMyClassDetailsCached(
  classId: string | undefined,
  forceRefresh = false
): Promise<{ cls: ClassGroup | null; members: ClassMember[] }> {
  const safeClassId = normalizeClassCode(classId);
  if (!safeClassId) return { cls: null, members: [] };
  return getCachedOrFetch(
    `myclass:${safeClassId}`,
    async () => {
      const clsSnap = await getDoc(doc(db, 'classes', safeClassId));
      const cls = clsSnap.exists()
        ? mapClassGroup(clsSnap.id, clsSnap.data() as Record<string, unknown>)
        : null;
      let members: ClassMember[] = [];
      if (cls) {
        try {
          const membersSnap = await getDocs(
            query(
              collection(db, 'classes', safeClassId, 'members'),
              where('classId', '==', safeClassId),
              limit(80)
            )
          );
          members = membersSnap.docs
            .map((d) => mapClassMember(d.id, d.data() as Record<string, unknown>))
            .sort((a, b) => a.fullName.localeCompare(b.fullName, 'vi'));
        } catch {
          members = [];
        }
      }
      return { cls, members };
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchParentChildBundle(
  linkedStudentAccountId: string,
  fallbackClassId?: string,
  forceRefresh = false
): Promise<{
  childProfile: UserAccountDoc | null;
  childAttempts: ExamAttempt[];
  childClass: ClassGroup | null;
}> {
  const childId = sanitizeId(linkedStudentAccountId);
  if (!childId) {
    return { childProfile: null, childAttempts: [], childClass: null };
  }
  return getCachedOrFetch(
    `parent_bundle:${childId}`,
    async () => {
      const [userSnap, attemptsSnap] = await Promise.all([
        getDoc(doc(db, 'users', childId)).catch(() => null),
        getDocs(
          query(
            collection(db, 'users', childId, 'attempts'),
            orderBy('completedAt', 'desc'),
            limit(60)
          )
        ).catch(() => null),
      ]);
      const childProfile =
        userSnap && userSnap.exists()
          ? mapUserProfile(userSnap.id, userSnap.data() as Record<string, unknown>)
          : null;
      const childAttempts = attemptsSnap
        ? attemptsSnap.docs.map((d) => mapAttemptDoc(d.data() as Record<string, unknown>))
        : [];
      const resolvedClassId = normalizeClassCode(
        childProfile?.classId || childProfile?.classCode || fallbackClassId || ''
      );
      let childClass: ClassGroup | null = null;
      if (resolvedClassId) {
        try {
          const clsSnap = await getDoc(doc(db, 'classes', resolvedClassId));
          if (clsSnap.exists()) {
            childClass = mapClassGroup(
              clsSnap.id,
              clsSnap.data() as Record<string, unknown>
            );
          }
        } catch {
          childClass = null;
        }
      }
      return { childProfile, childAttempts, childClass };
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

export async function fetchAllClassesCached(
  forceRefresh = false
): Promise<ClassGroup[]> {
  return getCachedOrFetch(
    'classes:all',
    async () => {
      const snap = await getDocs(query(collection(db, 'classes'), limit(150)));
      return snap.docs
        .map((d) => mapClassGroup(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.classCode.localeCompare(b.classCode, 'vi'));
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

async function runMergedQueriesSafely<T>(
  queries: Array<ReturnType<typeof query>>,
  mapper: (id: string, data: Record<string, unknown>) => T,
  collectionPath: string
): Promise<T[]> {
  if (queries.length === 0) return [];
  const merged = new Map<string, T>();
  let successCount = 0;
  let firstError: unknown = null;
  await Promise.all(
    queries.map((q) =>
      getDocs(q)
        .then((snap) => {
          successCount += 1;
          snap.docs.forEach((d) =>
            merged.set(d.id, mapper(d.id, d.data() as Record<string, unknown>))
          );
        })
        .catch((err) => {
          if (!firstError) firstError = err;
        })
    )
  );
  if (successCount === 0 && firstError) {
    reportSoftFirestoreReadError(firstError, collectionPath);
    throw firstError;
  }
  return Array.from(merged.values());
}

export async function fetchTeacherClassesCached(
  teacherId: string,
  teacherEmail: string,
  teacherUid?: string,
  forceRefresh = false
): Promise<ClassGroup[]> {
  const safeId = sanitizeId(teacherId);
  const cleanEmail = normalizeEmail(teacherEmail);
  const safeUid = sanitizeId(teacherUid ?? '');
  return getCachedOrFetch(
    `classes:teacher:${safeId || safeUid}:${cleanEmail}`,
    async () => {
      const queries: Array<ReturnType<typeof query>> = [];
      if (safeId) {
        queries.push(
          query(collection(db, 'classes'), where('teacherId', '==', safeId), limit(100))
        );
      }
      if (cleanEmail) {
        queries.push(
          query(
            collection(db, 'classes'),
            where('teacherEmail', '==', cleanEmail),
            limit(100)
          )
        );
      }
      if (safeUid) {
        queries.push(
          query(collection(db, 'classes'), where('teacherUid', '==', safeUid), limit(100))
        );
      }
      const items = await runMergedQueriesSafely(queries, mapClassGroup, 'classes');
      return items.sort((a, b) => a.classCode.localeCompare(b.classCode, 'vi'));
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchAllStudentAccountsCached(
  forceRefresh = false
): Promise<ProvisionedStudentAccount[]> {
  return getCachedOrFetch(
    'students:all',
    async () => {
      const snap = await getDocs(query(collection(db, 'student_accounts'), limit(250)));
      return snap.docs
        .map((d) => mapStudentAccount(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchTeacherStudentAccountsCached(
  teacherId: string,
  teacherUid?: string,
  forceRefresh = false
): Promise<ProvisionedStudentAccount[]> {
  const safeId = sanitizeId(teacherId);
  const safeUid = sanitizeId(teacherUid ?? '');
  return getCachedOrFetch(
    `students:teacher:${safeId || safeUid}`,
    async () => {
      const queries: Array<ReturnType<typeof query>> = [];
      if (safeId) {
        queries.push(
          query(
            collection(db, 'student_accounts'),
            where('teacherId', '==', safeId),
            limit(200)
          )
        );
      }
      if (safeUid) {
        queries.push(
          query(
            collection(db, 'student_accounts'),
            where('teacherId', '==', safeUid),
            limit(200)
          )
        );
      }
      const items = await runMergedQueriesSafely(
        queries,
        mapStudentAccount,
        'student_accounts'
      );
      return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchAllUserProfilesCached(
  forceRefresh = false
): Promise<UserAccountDoc[]> {
  return getCachedOrFetch(
    'profiles:all',
    async () => {
      const snap = await getDocs(query(collection(db, 'users'), limit(250)));
      return snap.docs.map((d) =>
        mapUserProfile(d.id, d.data() as Record<string, unknown>)
      );
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchTeacherUserProfilesCached(
  teacherId: string,
  forceRefresh = false
): Promise<UserAccountDoc[]> {
  const safeId = sanitizeId(teacherId);
  if (!safeId) return [];
  return getCachedOrFetch(
    `profiles:teacher:${safeId}`,
    async () => {
      const snap = await getDocs(
        query(collection(db, 'users'), where('teacherId', '==', safeId), limit(200))
      );
      return snap.docs.map((d) =>
        mapUserProfile(d.id, d.data() as Record<string, unknown>)
      );
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function fetchSupportMessagesForScopeCached(
  role: UserRole,
  profileId: string,
  forceRefresh = false
): Promise<SupportMessage[]> {
  const safeId = sanitizeId(profileId);
  return getCachedOrFetch(
    `support:${role}:${safeId}`,
    async () => {
      if (role === 'superadmin') {
        const snap = await getDocs(
          query(collection(db, 'support_messages'), limit(120))
        );
        return snap.docs
          .map((d) => mapSupportMessageDoc(d.id, d.data() as Record<string, unknown>))
          .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      }
      if (!safeId) return [];
      const snap = await getDocs(
        query(
          collection(db, 'support_messages'),
          where('profileId', '==', safeId),
          limit(40)
        )
      );
      return snap.docs
        .map((d) => mapSupportMessageDoc(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

// --- Student Self-Change Password (BUG-06) ---

export async function changeStudentOwnPassword(params: {
  accountId: string;
  studentCode: string;
  oldPassword: string;
  newPassword: string;
}): Promise<{ ok: true; newPassword: string } | { ok: false; errorVi: string }> {
  const user = auth.currentUser;
  if (!user) {
    return {
      ok: false,
      errorVi: 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại rồi thử lại.',
    };
  }
  const cleanCode = normalizeStudentCode(params.studentCode);
  const safeAccountId = sanitizeId(params.accountId);
  if (!BLUEPRINT_LIMITS.studentCodePattern.test(cleanCode) || !safeAccountId) {
    return { ok: false, errorVi: 'Mã học sinh hoặc mã hồ sơ không hợp lệ.' };
  }

  const oldCheck = validateStudentPassword(params.oldPassword);
  if (!oldCheck.valid) {
    return { ok: false, errorVi: 'Vui lòng nhập mật khẩu hiện tại (tối thiểu 4 ký tự).' };
  }
  const newCheck = validateStudentPassword(params.newPassword);
  if (!newCheck.valid) {
    return {
      ok: false,
      errorVi: newCheck.errorVi ?? 'Mật khẩu mới phải từ 4 đến 64 ký tự.',
    };
  }
  if (oldCheck.password === newCheck.password) {
    return {
      ok: false,
      errorVi: 'Mật khẩu mới nên khác mật khẩu hiện tại để bảo mật hơn.',
    };
  }

  const sessionRef = doc(db, 'student_sessions', user.uid);
  let sessionData: Record<string, unknown> | null = null;
  try {
    const sessSnap = await getDocFresh(sessionRef);
    if (!sessSnap.exists()) {
      return {
        ok: false,
        errorVi:
          'Chức năng tự đổi mật khẩu chỉ áp dụng khi bạn đăng nhập trực tiếp bằng Mã học sinh.',
      };
    }
    sessionData = sessSnap.data() as Record<string, unknown>;
  } catch (err) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(err, 'kiểm tra phiên học sinh'),
    };
  }

  if (
    String(sessionData.accountId ?? '') !== safeAccountId ||
    String(sessionData.sessionRole ?? 'student') !== 'student'
  ) {
    return {
      ok: false,
      errorVi: 'Tài khoản hiện tại không phải phiên Học sinh hợp lệ.',
    };
  }

  const oldProofKey = await computeStudentProofKey(cleanCode, oldCheck.password);
  if (oldProofKey !== String(sessionData.proofKey ?? '')) {
    return {
      ok: false,
      errorVi: 'Mật khẩu hiện tại chưa chính xác. Vui lòng kiểm tra lại.',
    };
  }

  let accSnap;
  try {
    accSnap = await getDocFresh(doc(db, 'student_accounts', safeAccountId));
  } catch (err) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(err, 'tải hồ sơ tài khoản học sinh'),
    };
  }
  if (!accSnap.exists()) {
    return { ok: false, errorVi: 'Không tìm thấy hồ sơ tài khoản học sinh.' };
  }

  const accData = accSnap.data() as Record<string, unknown>;
  const currentVersion =
    typeof accData.credentialVersion === 'number' ? accData.credentialVersion : 1;
  const nextVersion = currentVersion + 1;
  const nextProofKey = await computeStudentProofKey(cleanCode, newCheck.password);
  const nextVerifierHash = await computeVerifierHashBase64(nextProofKey);

  try {
    // Update sequentially in strict rule order so activeStudentContext() remains valid until student_accounts advances
    await updateDoc(doc(db, 'student_credentials', cleanCode), {
      verifierHash: nextVerifierHash,
      credentialVersion: nextVersion,
      updatedByUid: user.uid,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'account_codes', cleanCode), {
      credentialVersion: nextVersion,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'student_accounts', safeAccountId), {
      credentialVersion: nextVersion,
      hasPassword: true,
      updatedAt: serverTimestamp(),
    });

    // Rotate student_sessions to match nextVersion & nextProofKey without signing student out
    await deleteDoc(sessionRef).catch(() => {});
    await setDoc(sessionRef, {
      authUid: user.uid,
      studentCode: cleanCode,
      accountId: safeAccountId,
      sessionRole: 'student',
      proofKey: nextProofKey,
      credentialVersion: nextVersion,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    invalidateClassroomAndUserCaches();
    return { ok: true, newPassword: newCheck.password };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'đổi mật khẩu học sinh'),
    };
  }
}

// --- Superadmin User Role Update (BUG-06) ---

export async function superadminUpdateUserRole(
  targetUser: UserAccountDoc,
  nextRole: 'student' | 'teacher' | 'parent'
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  if (
    isBootstrappedAdminEmail(targetUser.email) ||
    isSuperadminRole(targetUser.role)
  ) {
    return {
      ok: false,
      errorVi: 'Không thể hạ quyền tài khoản Superadmin hệ thống.',
    };
  }
  try {
    await updateDoc(doc(db, 'users', targetUser.uid), {
      role: nextRole,
      updatedAt: serverTimestamp(),
    });
    invalidateClassroomAndUserCaches();
    invalidateFirestoreCachePrefix('teachers:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'cập nhật vai trò người dùng'),
    };
  }
}

// --- Teacher Self-Registration Approval Queue (`teacher_requests`) ---

function mapTeacherRegistrationRequest(
  id: string,
  data: Record<string, unknown>
): TeacherRegistrationRequest {
  const allowedSubjectsRaw = Array.isArray(data.allowedSubjects)
    ? data.allowedSubjects
    : [];
  const allowedSubjects = allowedSubjectsRaw.filter(
    (s): s is CourseSubject =>
      s === 'scratch' || s === 'blockly' || s === 'python'
  );
  return {
    id,
    email: String(data.email ?? ''),
    fullName: String(data.fullName ?? ''),
    school: String(data.school ?? ''),
    phone: typeof data.phone === 'string' && data.phone ? data.phone : undefined,
    notes: typeof data.notes === 'string' && data.notes ? data.notes : undefined,
    allowedSubjects:
      allowedSubjects.length > 0 ? allowedSubjects : ['scratch', 'blockly', 'python'],
    status:
      data.status === 'approved'
        ? 'approved'
        : data.status === 'rejected'
        ? 'rejected'
        : 'pending',
    requestedByUid: String(data.requestedByUid ?? ''),
    reviewedByUid:
      typeof data.reviewedByUid === 'string' && data.reviewedByUid
        ? data.reviewedByUid
        : undefined,
    rejectionReason:
      typeof data.rejectionReason === 'string' && data.rejectionReason
        ? data.rejectionReason
        : undefined,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
}

export async function submitTeacherRegistrationRequest(params: {
  fullName: string;
  school: string;
  phone?: string;
  notes?: string;
  allowedSubjects: CourseSubject[];
}): Promise<
  | { ok: true; request: TeacherRegistrationRequest }
  | { ok: false; errorVi: string }
> {
  const cleanName = params.fullName.trim().slice(0, 120);
  const cleanSchool = params.school.trim().slice(0, 160);
  if (!cleanName) {
    return { ok: false, errorVi: 'Vui lòng nhập Họ và tên Giáo viên.' };
  }
  if (!cleanSchool) {
    return { ok: false, errorVi: 'Vui lòng nhập Trường hoặc Trung tâm giảng dạy.' };
  }
  const cleanSubjects: CourseSubject[] =
    params.allowedSubjects.length > 0
      ? params.allowedSubjects
      : ['scratch', 'blockly', 'python'];

  let currentUser = auth.currentUser;
  if (!currentUser || currentUser.isAnonymous || !currentUser.email) {
    try {
      const res = await signInWithPopup(auth, googleProvider);
      currentUser = res.user;
    } catch (error) {
      return {
        ok: false,
        errorVi:
          error instanceof Error
            ? `Cần xác thực tài khoản Google để gửi đăng ký Giáo viên: ${error.message}`
            : 'Vui lòng đăng nhập Google để xác thực email đăng ký Giáo viên.',
      };
    }
  }

  const email = normalizeEmail(currentUser.email ?? '');
  if (!email) {
    return {
      ok: false,
      errorVi: 'Tài khoản Google chưa cung cấp địa chỉ email hợp lệ.',
    };
  }

  const reqId = `treq_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const cleanPhone = params.phone ? normalizePhone(params.phone).slice(0, 20) : null;
  const cleanNotes = params.notes?.trim() ? params.notes.trim().slice(0, 300) : null;

  try {
    await setDoc(doc(db, 'teacher_requests', reqId), {
      id: reqId,
      email,
      fullName: cleanName,
      school: cleanSchool,
      phone: cleanPhone,
      notes: cleanNotes,
      allowedSubjects: cleanSubjects.slice(0, 3),
      status: 'pending',
      requestedByUid: currentUser.uid,
      reviewedByUid: null,
      rejectionReason: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('teacher_requests:');
    return {
      ok: true,
      request: {
        id: reqId,
        email,
        fullName: cleanName,
        school: cleanSchool,
        phone: cleanPhone ?? undefined,
        notes: cleanNotes ?? undefined,
        allowedSubjects: cleanSubjects.slice(0, 3),
        status: 'pending',
        requestedByUid: currentUser.uid,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(
        error,
        'gửi yêu cầu đăng ký tài khoản Giáo viên'
      ),
    };
  }
}

export async function fetchAllTeacherRequestsCached(
  forceRefresh = false
): Promise<TeacherRegistrationRequest[]> {
  return getCachedOrFetch(
    'teacher_requests:all',
    async () => {
      const snap = await getDocs(
        query(collection(db, 'teacher_requests'), limit(100))
      );
      return snap.docs
        .map((d) =>
          mapTeacherRegistrationRequest(d.id, d.data() as Record<string, unknown>)
        )
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    { ttlMs: 60_000, forceRefresh }
  );
}

export async function superadminApproveTeacherRequest(
  superadminUid: string,
  req: TeacherRegistrationRequest,
  options: {
    teacherCode: string;
    initialPassword?: string;
    canAutoApproveClasses?: boolean;
  }
): Promise<
  | { ok: true; teacherCode: string; initialPassword: string }
  | { ok: false; errorVi: string }
> {
  const provisionRes = await superadminProvisionTeacherAccount(superadminUid, {
    teacherCode: options.teacherCode,
    email: req.email,
    fullName: req.fullName,
    phone: req.phone ?? '',
    school: req.school,
    allowedSubjects: req.allowedSubjects,
    canCreateClasses: true,
    canAutoApproveClasses: Boolean(options.canAutoApproveClasses),
    canManageStudents: true,
    password: options.initialPassword,
    notes: req.notes ?? 'Duyệt từ yêu cầu tự đăng ký Giáo viên',
  });
  if (!provisionRes.ok) {
    return provisionRes;
  }

  try {
    await updateDoc(doc(db, 'teacher_requests', req.id), {
      status: 'approved',
      reviewedByUid: resolveEffectiveAuthUid(superadminUid),
      rejectionReason: null,
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('teacher_requests:');
    invalidateFirestoreCachePrefix('teachers:');
    return {
      ok: true,
      teacherCode: provisionRes.teacherCode,
      initialPassword: provisionRes.initialPassword,
    };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'cập nhật trạng thái phê duyệt'),
    };
  }
}

export async function superadminRejectTeacherRequest(
  superadminUid: string,
  requestId: string,
  rejectionReason: string
): Promise<{ ok: true } | { ok: false; errorVi: string }> {
  try {
    await updateDoc(doc(db, 'teacher_requests', requestId), {
      status: 'rejected',
      reviewedByUid: resolveEffectiveAuthUid(superadminUid),
      rejectionReason:
        rejectionReason.trim().slice(0, 300) ||
        'Hồ sơ đăng ký Giáo viên chưa đáp ứng điều kiện.',
      updatedAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('teacher_requests:');
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      errorVi: formatFriendlyFirestoreError(error, 'từ chối yêu cầu Giáo viên'),
    };
  }
}




