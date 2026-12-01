/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  getRedirectResult,
  onAuthStateChanged,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  User,
} from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { MotionConfig } from 'motion/react';
import { AlertTriangle, Coins, MessageSquare, Sparkles, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminView } from './components/AdminView';
import { ArenaStoreModal, StoreTabId } from './components/ArenaStoreModal';
import { AuthGateView } from './components/AuthGateView';
import { BotMascot3D } from './components/BotMascot3D';
import {
  ChatbotInitialTab,
  ContactChatbotModal,
  PendingChatbotQuestionSeed,
} from './components/ContactChatbotModal';
import { DashboardView } from './components/DashboardView';
import { ExamWorkspace } from './components/ExamWorkspace';
import { HistoryView } from './components/HistoryView';
import {
  CustomExamLaunchPayload,
  KnowledgeSubTab,
  KnowledgeTrainingView,
} from './components/KnowledgeTrainingView';
import { LeaderboardView } from './components/LeaderboardView';
import { MessagingHub, MessagingLaunchTarget } from './components/MessagingHub';
import { ProfileView } from './components/ProfileView';
import { ReminderView } from './components/ReminderView';
import { ResultAnalysisView } from './components/ResultAnalysisView';
import { RoadmapLaunchTarget } from './components/TeacherKnowledgeRoadmapPanel';
import { AppTab, TopNav } from './components/TopNav';
import { APP_VISUALS } from './utils/visualAssets';
import { buildCompletedQuestionLookup } from './utils/chatbotKnowledge';
import { ALL_EXTRA_CURRICULUM_QUESTIONS } from './data/curriculumLibrary';
import { ALL_EXAMS, ALL_QUESTIONS_MAP, getExamById } from './data/exams';
import {
  CustomExamScoringConfig,
  loadPersistedGeneratedQuestions,
  persistGeneratedQuestions,
} from './utils/examMixerAndGenerator';
import { generateSubjectReflexExam } from './utils/subjectReflexGenerators';
import {
  DEFAULT_PROFILE,
  DEFAULT_REMINDER_SETTINGS,
  SEED_LEADERBOARD,
} from './data/seedData';
import {
  auth,
  db,
  FirestoreHealthAlert,
  googleProvider,
  subscribeFirestoreHealthAlert,
} from './firebase';
import {
  clearActiveSessionFromCloud,
  deleteUserAttemptFromCloud,
  resolveAuthenticatedAccount,
  saveActiveSessionToCloud,
  saveCompletedAttemptToCloud,
  signInWithStudentCodeAndPassword,
  subscribeActiveSession,
  subscribeAllClasses,
  subscribeAllStudentAccounts,
  subscribeAllSupportMessages,
  subscribeAllTeacherAccounts,
  subscribeAllUserProfiles,
  subscribeLeaderboardFromCloud,
  subscribeMyClassDetails,
  subscribeStudentSupportMessages,
  subscribeTeacherClasses,
  subscribeTeacherStudentAccounts,
  subscribeTeacherUserProfiles,
  subscribeUserAttempts,
  subscribeUserProfileDoc,
  updateUserPreferencesInCloud,
  updateUserWalletInCloud,
} from './services/accountService';
import {
  applyCoinTopUpPackage,
  buyAiProPackWithCoins,
  calculateExamCoinReward,
  DEFAULT_WELCOME_AI_CREDITS,
  DEFAULT_WELCOME_COINS,
  getGuestRemainingQuotas,
  GUEST_QUOTAS,
  loadGuestUsage,
  saveGuestUsage,
  unlockAvatarWithCoins,
  unlockSubjectWithCoins,
} from './utils/monetization';
import {
  subscribeKnowledgeResourcesForUser,
  subscribeLearningRoadmapsForUser,
} from './services/knowledgeResourceService';
import {
  isConversationUnread,
  subscribeActorConversations,
} from './services/messagingService';
import {
  ActiveExamSession,
  AiLearningRoadmap,
  AvatarId,
  ChatConversation,
  ClassGroup,
  ClassMember,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  getTopicLabelForSubject,
  LeaderboardEntry,
  OptionLetter,
  ProvisionedStudentAccount,
  Question,
  ReminderSettings,
  SmartRecommendation,
  StudentProfile,
  SUBJECT_INFO,
  SupportMessage,
  TeacherAccount,
  TeacherKnowledgeResource,
  UserAccountDoc,
} from './types/exam';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  getAllowedSubjectsForAccount,
  getSubjectByGrade,
  isStaffRole,
  isSubjectAllowed,
  isSuperadminRole,
  normalizePhone,
  normalizeSubject,
  resolveCurrentGrade,
  SUPERADMIN_ACTOR_ID,
} from './utils/accountValidation';
import { evaluateStudentAchievements } from './utils/achievements';
import { buildQuestionContextPayload } from './utils/chatGuardrails';
import {
  analyzeTopicPerformance,
  buildAnswerRecords,
  calculateHkicoScore,
  filterAttemptsBySubject,
  generateSmartRecommendations,
  getSubjectByExamId,
  getTodayDateKey,
  isReminderDueNow,
} from './utils/scoring';

type AppView = AppTab | 'exam' | 'result';
type AuthPhase = 'loading' | 'signed_out' | 'suspended' | 'ready';

const FEATURED_MOCK_EXAM_ID: Record<CourseSubject, number> = {
  scratch: 106,
  blockly: 6,
  python: 206,
};

function readNotifStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeNotifStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors
  }
}

/** Formats a clear domain-specific error when Firebase rejects an unauthorized OAuth origin. */
function formatUnauthorizedDomainError(hostname: string, projectId?: string): string {
  const host = hostname || 'hiện tại';
  const projectHint = projectId ? ` (dự án ${projectId})` : '';
  if (host === '127.0.0.1' || host === '::1') {
    return `Tên miền "${host}" chưa nằm trong Authorized domains của Firebase Auth${projectHint}. Bạn có thể mở http://localhost:3000 khi test local hoặc thêm "${host}" vào Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  return `Tên miền "${host}" chưa được cấp phép trong Firebase Auth${projectHint}. Vui lòng mở Firebase Console → Authentication → Settings → Authorized domains và thêm "${host}" để sử dụng Đăng nhập Google.`;
}

function createExamSession(examId: number, mode: ExamMode): ActiveExamSession | null {
  const exam = getExamById(examId);
  if (!exam) return null;
  const limitSeconds = mode === 'mock' ? exam.durationMinutes * 60 : null;
  return {
    examId: exam.id,
    examTitle: exam.title,
    mode,
    questionIds: exam.questions.map((q) => q.id),
    currentIndex: 0,
    answers: {},
    checkedInPractice: {},
    flaggedIds: [],
    startedAt: new Date().toISOString(),
    remainingSeconds: limitSeconds,
    totalLimitSeconds: limitSeconds,
  };
}

export default function App() {
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authPhase, setAuthPhase] = useState<AuthPhase>('loading');
  const [authError, setAuthError] = useState<string | null>(null);
  const [accountDoc, setAccountDoc] = useState<UserAccountDoc | null>(null);
  const skipNextAuthResolveRef = useRef(false);

  // Guest Try-Free & Arena Coin Store state
  const [guestMode, setGuestMode] = useState(false);
  const [guestUsage, setGuestUsage] = useState(() => loadGuestUsage());
  const [guestAttempts, setGuestAttempts] = useState<ExamAttempt[]>([]);
  const [guestActiveSession, setGuestActiveSession] =
    useState<ActiveExamSession | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [storeTab, setStoreTab] = useState<StoreTabId>('courses');
  const [coinRewardBanner, setCoinRewardBanner] = useState<string | null>(null);

  // Active course subject ('scratch' | 'blockly' | 'python')
  const [selectedSubject, setSelectedSubject] = useState<CourseSubject>('blockly');

  // Authenticated Cloud state
  const [cloudAttempts, setCloudAttempts] = useState<ExamAttempt[]>([]);
  const [cloudActiveSession, setCloudActiveSession] =
    useState<ActiveExamSession | null>(null);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Classroom state
  const [adminClasses, setAdminClasses] = useState<ClassGroup[]>([]);
  const [myClass, setMyClass] = useState<ClassGroup | null>(null);
  const [myClassmates, setMyClassmates] = useState<ClassMember[]>([]);

  // Admin & Teacher state
  const [adminTeachers, setAdminTeachers] = useState<TeacherAccount[]>([]);
  const [adminStudentAccounts, setAdminStudentAccounts] = useState<
    ProvisionedStudentAccount[]
  >([]);
  const [adminUserProfiles, setAdminUserProfiles] = useState<UserAccountDoc[]>([]);
  const [studentSupportMessages, setStudentSupportMessages] = useState<
    SupportMessage[]
  >([]);
  const [adminSupportMessages, setAdminSupportMessages] = useState<SupportMessage[]>(
    []
  );
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [messagingLaunchTarget, setMessagingLaunchTarget] =
    useState<MessagingLaunchTarget | null>(null);
  const [knowledgeResources, setKnowledgeResources] = useState<
    TeacherKnowledgeResource[]
  >([]);
  const [learningRoadmaps, setLearningRoadmaps] = useState<AiLearningRoadmap[]>([]);
  const [roadmapLaunchTarget, setRoadmapLaunchTarget] =
    useState<RoadmapLaunchTarget | null>(null);
  const [firestoreAlert, setFirestoreAlert] = useState<FirestoreHealthAlert | null>(
    null
  );

  // Contact Chatbot modal state
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatbotTab, setChatbotTab] = useState<ChatbotInitialTab>('chat');
  const [pendingQuestionSeed, setPendingQuestionSeed] =
    useState<PendingChatbotQuestionSeed | null>(null);

  const [view, setView] = useState<AppView>('dashboard');
  const [knowledgeSubTab, setKnowledgeSubTab] = useState<KnowledgeSubTab>('curriculum');
  const [generatedQuestionsCache, setGeneratedQuestionsCache] = useState<Question[]>(() =>
    loadPersistedGeneratedQuestions()
  );
  const [customSessionScoring, setCustomSessionScoring] = useState<{
    startedAt: string;
    config: CustomExamScoringConfig;
  } | null>(null);
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  // Subscribe to global non-throwing Firestore health / quota alerts
  useEffect(() => {
    return subscribeFirestoreHealthAlert((alert) => {
      setFirestoreAlert(alert);
    });
  }, []);

  const combinedQuestionsMap = useMemo(() => {
    const map = new Map<string, Question>(ALL_QUESTIONS_MAP);
    for (const q of ALL_EXTRA_CURRICULUM_QUESTIONS) {
      map.set(q.id, q);
    }
    for (const q of generatedQuestionsCache) {
      map.set(q.id, q);
    }
    return map;
  }, [generatedQuestionsCache]);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccountDoc(null);
        setCloudAttempts([]);
        setCloudActiveSession(null);
        setCloudLeaderboard([]);
        setAdminClasses([]);
        setMyClass(null);
        setMyClassmates([]);
        setAdminTeachers([]);
        setAdminStudentAccounts([]);
        setAdminUserProfiles([]);
        setStudentSupportMessages([]);
        setAdminSupportMessages([]);
        setConversations([]);
        setKnowledgeResources([]);
        setLearningRoadmaps([]);
        setAuthPhase('signed_out');
        return;
      }

      if (skipNextAuthResolveRef.current) {
        skipNextAuthResolveRef.current = false;
        return;
      }

      setAuthPhase('loading');
      setAuthError(null);
      try {
        const res = await resolveAuthenticatedAccount(user);
        if (res.state === 'ready') {
          setGuestMode(false);
          setAccountDoc(res.userDoc);
          setSelectedSubject(
            res.userDoc.preferredSubject
              ? normalizeSubject(res.userDoc.preferredSubject)
              : getSubjectByGrade(res.userDoc.grade)
          );
          setAuthPhase('ready');
        } else if (res.state === 'suspended') {
          setGuestMode(false);
          setAccountDoc(null);
          setAuthPhase('suspended');
        } else {
          setAccountDoc(null);
          if (res.reasonVi) setAuthError(res.reasonVi);
          setAuthPhase('signed_out');
          if (!user.isAnonymous) {
            void signOut(auth);
          }
        }
      } catch (error) {
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Không thể kết nối hồ sơ tài khoản.'
        );
        setAuthPhase('signed_out');
        if (!user.isAnonymous) {
          void signOut(auth);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Primitive identity fields so editing profile/preferences NEVER tears down Firestore listeners!
  const accountUid = accountDoc?.uid ?? '';
  const accountRole = accountDoc?.role ?? '';
  const accountClassId = accountDoc?.classId ?? '';
  const accountTeacherId = accountDoc?.teacherId ?? '';
  const accountEntityId = accountDoc?.accountId ?? '';
  const accountEmail = accountDoc?.email ?? '';

  // Attach Firestore realtime listeners ONLY when auth is ready and identity primitives change
  useEffect(() => {
    if (authPhase !== 'ready' || !accountUid || !accountRole) return;

    const unsubAttempts = subscribeUserAttempts(accountUid, setCloudAttempts);
    const unsubSession = subscribeActiveSession(accountUid, setCloudActiveSession);
    const unsubLeaderboard = subscribeLeaderboardFromCloud(
      accountUid,
      setCloudLeaderboard
    );

    const unsubStudentMsgs = subscribeStudentSupportMessages(
      accountUid,
      setStudentSupportMessages
    );

    let unsubMyClass: (() => void) | undefined;
    if (accountClassId) {
      unsubMyClass = subscribeMyClassDetails(
        accountClassId,
        setMyClass,
        setMyClassmates
      );
    } else {
      setMyClass(null);
      setMyClassmates([]);
    }

    let unsubAdminAccounts: (() => void) | undefined;
    let unsubAdminUsers: (() => void) | undefined;
    let unsubAdminClasses: (() => void) | undefined;
    let unsubAdminMsgs: (() => void) | undefined;
    let unsubTeachers: (() => void) | undefined;
    const isSup = isSuperadminRole(accountRole);
    const tid = accountTeacherId || accountEntityId;

    if (isSup) {
      unsubAdminAccounts = subscribeAllStudentAccounts(setAdminStudentAccounts);
      unsubAdminUsers = subscribeAllUserProfiles(setAdminUserProfiles);
      unsubAdminClasses = subscribeAllClasses(setAdminClasses);
      unsubAdminMsgs = subscribeAllSupportMessages(setAdminSupportMessages);
      unsubTeachers = subscribeAllTeacherAccounts(setAdminTeachers);
    } else if (accountRole === 'teacher') {
      unsubAdminClasses = subscribeTeacherClasses(tid, accountEmail, setAdminClasses, accountUid);
      unsubAdminAccounts = subscribeTeacherStudentAccounts(tid, setAdminStudentAccounts);
      unsubAdminUsers = subscribeTeacherUserProfiles(tid, setAdminUserProfiles);
      unsubTeachers = subscribeAllTeacherAccounts(setAdminTeachers);
    }

    const scopedRole: 'superadmin' | 'teacher' | 'student' = isSup
      ? 'superadmin'
      : accountRole === 'teacher'
      ? 'teacher'
      : 'student';

    const unsubResources = subscribeKnowledgeResourcesForUser({
      role: scopedRole,
      teacherId: tid,
      studentClassId: accountClassId,
      studentAccountId: accountEntityId,
      onData: setKnowledgeResources,
    });

    const unsubRoadmaps = subscribeLearningRoadmapsForUser({
      role: scopedRole,
      teacherId: tid,
      studentClassId: accountClassId,
      studentAccountId: accountEntityId,
      onData: setLearningRoadmaps,
    });

    return () => {
      unsubAttempts();
      unsubSession();
      unsubLeaderboard();
      unsubStudentMsgs();
      unsubMyClass?.();
      unsubAdminAccounts?.();
      unsubAdminUsers?.();
      unsubAdminClasses?.();
      unsubAdminMsgs?.();
      unsubTeachers?.();
      unsubResources();
      unsubRoadmaps();
    };
  }, [
    authPhase,
    accountUid,
    accountRole,
    accountClassId,
    accountTeacherId,
    accountEntityId,
    accountEmail,
  ]);

  // Live profile sync for revocation & wallet updates
  useEffect(() => {
    if (authPhase !== 'ready' || !accountUid) return;
    return subscribeUserProfileDoc(accountUid, (latest) => {
      if (!latest) return;
      if (latest.status === 'suspended') {
        setAuthPhase('suspended');
        setAccountDoc(null);
        return;
      }
      setAccountDoc((prev) =>
        prev
          ? {
              ...prev,
              status: latest.status,
              coinBalance: latest.coinBalance,
              unlockedSubjects: latest.unlockedSubjects,
              unlockedAvatars: latest.unlockedAvatars,
              aiProCredits: latest.aiProCredits,
              avatarId: latest.avatarId,
            }
          : prev
      );
    });
  }, [authPhase, accountUid]);

  const isSuperadmin = authPhase === 'ready' && isSuperadminRole(accountDoc?.role);
  const isTeacher = authPhase === 'ready' && accountDoc?.role === 'teacher';
  const isAdmin = isSuperadmin || isTeacher;

  const actorId = useMemo(() => {
    if (!accountUid || !accountRole) return '';
    if (isSuperadminRole(accountRole)) return SUPERADMIN_ACTOR_ID;
    if (accountRole === 'teacher') {
      return accountTeacherId || accountEntityId || accountUid;
    }
    return accountEntityId || accountUid;
  }, [accountUid, accountRole, accountTeacherId, accountEntityId]);

  const teacherActiveClassIdsKey = useMemo(
    () =>
      adminClasses
        .filter((c) => c.status === 'active')
        .map((c) => c.id)
        .sort()
        .join(','),
    [adminClasses]
  );

  const messagingRole = useMemo<'superadmin' | 'teacher' | 'student'>(() => {
    if (!accountRole) return 'student';
    if (isSuperadminRole(accountRole)) return 'superadmin';
    if (accountRole === 'teacher') return 'teacher';
    return 'student';
  }, [accountRole]);

  useEffect(() => {
    if (authPhase !== 'ready' || !accountUid || !actorId) {
      setConversations([]);
      return;
    }
    const teacherClassIds = teacherActiveClassIdsKey
      ? teacherActiveClassIdsKey.split(',').filter(Boolean)
      : [];
    return subscribeActorConversations({
      actorId,
      role: messagingRole,
      studentClassId: accountClassId,
      teacherClassIds,
      onData: setConversations,
    });
  }, [
    authPhase,
    accountUid,
    accountClassId,
    actorId,
    messagingRole,
    teacherActiveClassIdsKey,
  ]);

  const unreadMessagesCount = useMemo(
    () => conversations.filter((c) => isConversationUnread(c, actorId)).length,
    [conversations, actorId]
  );

  const pendingApprovalsCount = useMemo(
    () => adminClasses.filter((c) => c.status === 'pending_approval').length,
    [adminClasses]
  );

  // Periodically refresh current clock for reminder evaluation
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const handleOpenMessaging = useCallback((target?: MessagingLaunchTarget) => {
    if (target) {
      setMessagingLaunchTarget(target);
    }
    setView('messages');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const isGuest = authPhase === 'signed_out' && guestMode;
  const guestRemainingQuotas = useMemo(
    () => getGuestRemainingQuotas(guestUsage),
    [guestUsage]
  );

  const allowedSubjects = useMemo<CourseSubject[]>(() => {
    if (isGuest) return ['scratch', 'blockly', 'python'];
    if (!accountDoc) return ['blockly'];
    return getAllowedSubjectsForAccount({
      role: accountDoc.role,
      teacherAllowedSubjects: accountDoc.allowedSubjects ?? null,
      unlockedSubjects: accountDoc.unlockedSubjects ?? null,
      classSubject: myClass?.subject ?? null,
      preferredSubject: accountDoc.preferredSubject ?? null,
      grade: accountDoc.grade,
    });
  }, [accountDoc, myClass, isGuest]);

  const effectiveSubject: CourseSubject = isSubjectAllowed(
    selectedSubject,
    allowedSubjects
  )
    ? selectedSubject
    : allowedSubjects[0];

  useEffect(() => {
    if (!isSubjectAllowed(selectedSubject, allowedSubjects)) {
      setSelectedSubject(allowedSubjects[0]);
    }
  }, [selectedSubject, allowedSubjects]);

  const allowedExams = useMemo(
    () => ALL_EXAMS.filter((e) => isSubjectAllowed(e.subject, allowedSubjects)),
    [allowedSubjects]
  );

  const attempts = useMemo(() => {
    const source = isGuest ? guestAttempts : cloudAttempts;
    if (isAdmin || isGuest) return source;
    return source.filter((att) => {
      if (typeof att.examId === 'number') {
        return isSubjectAllowed(getSubjectByExamId(att.examId), allowedSubjects);
      }
      if (att.answers.length > 0) {
        const firstQ = combinedQuestionsMap.get(att.answers[0].questionId);
        if (firstQ) {
          return isSubjectAllowed(getSubjectByExamId(firstQ.examId), allowedSubjects);
        }
      }
      return true;
    });
  }, [isGuest, guestAttempts, cloudAttempts, isAdmin, allowedSubjects, combinedQuestionsMap]);

  const activeSession = useMemo(() => {
    const source = isGuest ? guestActiveSession : cloudActiveSession;
    if (!source) return null;
    if (isAdmin || isGuest) return source;
    if (typeof source.examId === 'number') {
      const subj = getSubjectByExamId(source.examId);
      if (!isSubjectAllowed(subj, allowedSubjects)) return null;
    } else if (source.questionIds.length > 0) {
      const firstQ = combinedQuestionsMap.get(source.questionIds[0]);
      if (firstQ && !isSubjectAllowed(getSubjectByExamId(firstQ.examId), allowedSubjects)) {
        return null;
      }
    }
    return source;
  }, [isGuest, guestActiveSession, cloudActiveSession, isAdmin, allowedSubjects, combinedQuestionsMap]);

  const profile: StudentProfile = useMemo(() => {
    if (isGuest) {
      return {
        ...DEFAULT_PROFILE,
        name: 'Khách dùng thử',
        school: 'Trải nghiệm miễn phí HKICO',
        grade: 'Chế độ Khách',
        targetAward: 'Dùng thử 5 câu · 2 lượt đề · 5 lượt AI 3D',
        avatarId: 'robot',
        coinBalance: 0,
        aiProCredits: guestRemainingQuotas.aiMessagesRemaining,
        role: 'student',
        isGuest: true,
        status: 'active',
      };
    }
    if (!accountDoc) return DEFAULT_PROFILE;
    const effectiveGrade = resolveCurrentGrade(
      accountDoc.grade,
      accountDoc.gradeBaseYear
    );
    return {
      name: accountDoc.displayName,
      phone: accountDoc.phone ?? '',
      school: accountDoc.school,
      grade: effectiveGrade,
      gradeBaseYear: accountDoc.gradeBaseYear,
      targetAward: accountDoc.targetAward,
      avatarId: accountDoc.avatarId,
      email: accountDoc.email,
      studentCode: accountDoc.studentCode,
      classId: accountDoc.classId,
      classCode: accountDoc.classCode,
      preferredSubject: effectiveSubject,
      allowedSubjects,
      unlockedSubjects: accountDoc.unlockedSubjects ?? [],
      unlockedAvatars: accountDoc.unlockedAvatars ?? [],
      coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
      aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      role: accountDoc.role,
      status: accountDoc.status,
    };
  }, [isGuest, guestRemainingQuotas.aiMessagesRemaining, accountDoc, effectiveSubject, allowedSubjects]);

  const reminderSettings: ReminderSettings = useMemo(() => {
    if (!accountDoc) return DEFAULT_REMINDER_SETTINGS;
    return accountDoc.reminderSettings;
  }, [accountDoc]);

  const leaderboardSeedEntries = useMemo(
    () => [...cloudLeaderboard, ...SEED_LEADERBOARD],
    [cloudLeaderboard]
  );

  const subjectExams = useMemo(
    () => allowedExams.filter((e) => e.subject === effectiveSubject),
    [allowedExams, effectiveSubject]
  );

  const subjectAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, effectiveSubject),
    [attempts, effectiveSubject]
  );

  const topicPerformance = useMemo(
    () =>
      analyzeTopicPerformance(subjectAttempts).map((tp) => ({
        ...tp,
        label: getTopicLabelForSubject(tp.topic, effectiveSubject),
      })),
    [subjectAttempts, effectiveSubject]
  );

  const recommendations = useMemo(
    () =>
      generateSmartRecommendations(subjectAttempts, subjectExams, 3).map((rec) => ({
        ...rec,
        label: getTopicLabelForSubject(rec.topic, effectiveSubject),
      })),
    [subjectAttempts, subjectExams, effectiveSubject]
  );

  const isReminderDue = useMemo(
    () => isReminderDueNow(reminderSettings, attempts, nowTick),
    [reminderSettings, attempts, nowTick]
  );

  const achievementSummary = useMemo(
    () =>
      evaluateStudentAchievements({
        attempts,
        exams: allowedExams,
        leaderboardEntries: leaderboardSeedEntries,
        allowedSubjects,
        selectedSubject: effectiveSubject,
      }),
    [attempts, allowedExams, leaderboardSeedEntries, allowedSubjects, effectiveSubject]
  );

  // Trigger native browser notification at most once per day when due
  useEffect(() => {
    if (
      authPhase !== 'ready' ||
      !accountDoc ||
      !isReminderDue ||
      !reminderSettings.browserNotifications ||
      typeof window === 'undefined' ||
      !('Notification' in window) ||
      Notification.permission !== 'granted'
    ) {
      return;
    }

    const todayKey = getTodayDateKey(nowTick);
    const notifKey = `hkico_last_notif_date_${accountDoc.uid}`;
    const lastSent = readNotifStorage(notifKey);
    if (lastSent === todayKey) return;

    const subjTitle = SUBJECT_INFO[effectiveSubject].title;
    const weakest = topicPerformance.find((t) => t.totalAttempted > 0);
    const body = weakest
      ? `Đã đến giờ ôn ${subjTitle} (${reminderSettings.timeOfDay}). Gợi ý ưu tiên: ${weakest.label}.`
      : `Đã đến giờ ôn luyện ${subjTitle} (${reminderSettings.timeOfDay})!`;

    try {
      new Notification(`Nhắc nhở ôn thi ${subjTitle}`, { body });
      writeNotifStorage(notifKey, todayKey);
    } catch {
      // Ignore restricted notification environments
    }
  }, [
    authPhase,
    isReminderDue,
    reminderSettings,
    nowTick,
    topicPerformance,
    accountDoc,
    effectiveSubject,
  ]);

  useEffect(() => {
    void getRedirectResult(auth).catch((err: unknown) => {
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          formatUnauthorizedDomainError(
            window.location.hostname,
            auth.app.options.projectId
          )
        );
      }
    });
  }, []);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    skipNextAuthResolveRef.current = false;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
      const code = (error as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/operation-not-supported-in-this-environment'
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectError) {
          setAuthError(
            redirectError instanceof Error
              ? `Không thể chuyển hướng đăng nhập Google: ${redirectError.message}`
              : 'Không thể đăng nhập Google trên trình duyệt này.'
          );
          return;
        }
      }
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          formatUnauthorizedDomainError(
            window.location.hostname,
            auth.app.options.projectId
          )
        );
        return;
      }
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.');
        return;
      }
      setAuthError(
        error instanceof Error
          ? `Đăng nhập Google không thành công: ${error.message}`
          : 'Không thể mở cửa sổ đăng nhập Google.'
      );
    }
  }, []);

  const handleCodePasswordSignIn = useCallback(
    async (studentCode: string, password: string) => {
      setAuthError(null);
      skipNextAuthResolveRef.current = true;
      try {
        const res = await signInWithStudentCodeAndPassword(studentCode, password);
        if (res.ok) {
          setAccountDoc(res.userDoc);
          setSelectedSubject(
            res.userDoc.preferredSubject
              ? normalizeSubject(res.userDoc.preferredSubject)
              : getSubjectByGrade(res.userDoc.grade)
          );
          setAuthPhase('ready');
          setView('dashboard');
          return { ok: true };
        }
        skipNextAuthResolveRef.current = false;
        return res;
      } catch (error) {
        skipNextAuthResolveRef.current = false;
        return {
          ok: false,
          errorVi:
            error instanceof Error
              ? error.message
              : 'Đăng nhập bằng mã học sinh không thành công.',
        };
      }
    },
    []
  );

  const handleSignOut = useCallback(async () => {
    skipNextAuthResolveRef.current = false;
    const current = auth.currentUser;
    // Unmount all active Firestore realtime listeners before revoking auth
    setView('dashboard');
    setAuthPhase('signed_out');
    setAccountDoc(null);
    setConversations([]);
    setAdminClasses([]);
    setMyClass(null);
    setMyClassmates([]);
    setStudentSupportMessages([]);
    setAdminSupportMessages([]);
    setKnowledgeResources([]);
    setLearningRoadmaps([]);
    if (current) {
      await new Promise((resolve) => window.setTimeout(resolve, 60));
      if (current.isAnonymous) {
        try {
          await deleteDoc(doc(db, 'student_sessions', current.uid));
        } catch {
          // Best-effort cleanup
        }
      }
      await signOut(auth);
    }
  }, []);

  const handleOpenStore = useCallback((tab: StoreTabId = 'courses') => {
    setStoreTab(tab);
    setStoreOpen(true);
  }, []);

  const handleRequestSignInFromGuest = useCallback((reason?: string) => {
    setGuestMode(false);
    setStoreOpen(false);
    setChatbotOpen(false);
    if (reason) setAuthError(reason);
  }, []);

  const handleConsumeGuestMessage = useCallback(() => {
    const remaining = getGuestRemainingQuotas(guestUsage).aiMessagesRemaining;
    if (remaining <= 0) return false;
    const next = saveGuestUsage({
      ...guestUsage,
      aiMessagesUsed: guestUsage.aiMessagesUsed + 1,
    });
    setGuestUsage(next);
    return true;
  }, [guestUsage]);

  const applyWalletMutation = useCallback(
    async (
      result:
        | {
            ok: true;
            coinBalance: number;
            unlockedSubjects: CourseSubject[];
            unlockedAvatars: AvatarId[];
            aiProCredits: number;
            messageVi: string;
          }
        | { ok: false; errorVi: string }
    ): Promise<{ ok: boolean; message: string }> => {
      if (!result.ok) {
        return { ok: false, message: result.errorVi };
      }
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để lưu giao dịch.' };
      }
      setAccountDoc((prev) =>
        prev
          ? {
              ...prev,
              coinBalance: result.coinBalance,
              unlockedSubjects: result.unlockedSubjects,
              unlockedAvatars: result.unlockedAvatars,
              aiProCredits: result.aiProCredits,
            }
          : prev
      );
      await updateUserWalletInCloud(accountDoc.uid, {
        coinBalance: result.coinBalance,
        unlockedSubjects: result.unlockedSubjects,
        unlockedAvatars: result.unlockedAvatars,
        aiProCredits: result.aiProCredits,
      });
      return { ok: true, message: result.messageVi };
    },
    [accountDoc]
  );

  const handleUnlockSubject = useCallback(
    async (subject: CourseSubject) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để mở khóa môn học.' };
      }
      const res = unlockSubjectWithCoins({
        subject,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        currentAllowedSubjects: allowedSubjects,
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, allowedSubjects, applyWalletMutation]
  );

  const handleUnlockAvatar = useCallback(
    async (avatarId: AvatarId) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để mở khóa Avatar 3D.' };
      }
      const res = unlockAvatarWithCoins({
        avatarId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, applyWalletMutation]
  );

  const handleEquipAvatar = useCallback(
    async (avatarId: AvatarId) => {
      if (!accountDoc) return;
      setAccountDoc((prev) => (prev ? { ...prev, avatarId } : prev));
      await updateUserWalletInCloud(accountDoc.uid, { avatarId });
    },
    [accountDoc]
  );

  const handleBuyAiProPack = useCallback(
    async (packId: string) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để đổi AI Tutor Pro.' };
      }
      const res = buyAiProPackWithCoins({
        packId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, applyWalletMutation]
  );

  const handleTopUpPackage = useCallback(
    async (packageId: string) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để nạp Xu HKICO.' };
      }
      const res = applyCoinTopUpPackage({
        packageId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, applyWalletMutation]
  );

  const handleSelectSubject = useCallback(
    (subject: CourseSubject) => {
      if (!isSubjectAllowed(subject, allowedSubjects)) return;
      setSelectedSubject(subject);
      if (!accountDoc || isGuest) return;
      if (!isAdmin && allowedSubjects.length <= 1) return;
      setAccountDoc((prev) =>
        prev ? { ...prev, preferredSubject: subject } : prev
      );
      void updateUserPreferencesInCloud(accountDoc.uid, {
        displayName: accountDoc.displayName,
        school: accountDoc.school,
        grade: accountDoc.grade,
        targetAward: accountDoc.targetAward,
        avatarId: accountDoc.avatarId,
        preferredSubject: subject,
        reminderSettings: accountDoc.reminderSettings,
      });
    },
    [accountDoc, allowedSubjects, isAdmin, isGuest]
  );

  const updateActiveSession = useCallback(
    (next: ActiveExamSession | null) => {
      if (isGuest) {
        setGuestActiveSession(next);
        return;
      }
      if (!accountDoc) return;
      setCloudActiveSession(next);
      if (next) {
        void saveActiveSessionToCloud(accountDoc.uid, next);
      } else {
        void clearActiveSessionFromCloud(accountDoc.uid);
      }
    },
    [accountDoc, isGuest]
  );

  const handleUpdateProfile = useCallback(
    (nextProfile: StudentProfile) => {
      if (!accountDoc) return;
      const cleanPhone = normalizePhone(nextProfile.phone ?? accountDoc.phone ?? '');
      const updatedDoc: UserAccountDoc = {
        ...accountDoc,
        displayName: nextProfile.name,
        phone: cleanPhone,
        school: nextProfile.school,
        // Students cannot modify their grade (auto-advances each academic year & tied to course)
        grade: isAdmin ? nextProfile.grade : accountDoc.grade,
        targetAward: nextProfile.targetAward,
        avatarId: nextProfile.avatarId ?? accountDoc.avatarId,
        ...(isAdmin
          ? { preferredSubject: nextProfile.preferredSubject ?? effectiveSubject }
          : {}),
      };
      setAccountDoc(updatedDoc);
      void updateUserPreferencesInCloud(accountDoc.uid, {
        displayName: nextProfile.name,
        phone: cleanPhone,
        school: nextProfile.school,
        ...(isAdmin ? { grade: nextProfile.grade } : {}),
        targetAward: nextProfile.targetAward,
        avatarId: nextProfile.avatarId ?? accountDoc.avatarId,
        ...(isAdmin ? { preferredSubject: updatedDoc.preferredSubject } : {}),
        reminderSettings: accountDoc.reminderSettings,
      });
    },
    [accountDoc, effectiveSubject, isAdmin]
  );

  const handleSaveReminderSettings = useCallback(
    (nextSettings: ReminderSettings) => {
      if (!accountDoc) return;
      const updatedDoc: UserAccountDoc = {
        ...accountDoc,
        reminderSettings: nextSettings,
      };
      setAccountDoc(updatedDoc);
      void updateUserPreferencesInCloud(accountDoc.uid, {
        displayName: accountDoc.displayName,
        phone: accountDoc.phone ?? '',
        school: accountDoc.school,
        ...(isAdmin ? { grade: accountDoc.grade } : {}),
        targetAward: accountDoc.targetAward,
        avatarId: accountDoc.avatarId,
        ...(isAdmin ? { preferredSubject: effectiveSubject } : {}),
        reminderSettings: nextSettings,
      });
    },
    [accountDoc, effectiveSubject, isAdmin]
  );

  const handleSelectTab = useCallback(
    (tab: AppTab) => {
      if (
        view === 'exam' &&
        activeSession?.mode === 'mock' &&
        typeof window !== 'undefined' &&
        !window.confirm(
          'Bạn đang trong phiên Thi thử tính giờ. Thoát ra ngoài bây giờ vẫn giữ tiến độ tạm thời. Bạn có chắc muốn rời màn hình thi?'
        )
      ) {
        return;
      }
      if (isGuest && (tab === 'messages' || tab === 'reminders' || tab === 'profile' || tab === 'admin')) {
        handleRequestSignInFromGuest(
          'Tính năng Tin nhắn, Nhắc nhở và Hồ sơ cá nhân yêu cầu đăng nhập tài khoản Học sinh hoặc Giáo viên.'
        );
        return;
      }
      setView(tab);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view, activeSession?.mode, isGuest, handleRequestSignInFromGuest]
  );

  const handleOpenAchievements = useCallback(() => {
    setView('profile');
    window.setTimeout(() => {
      const target = document.getElementById('profile-achievements-section');
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    }, 80);
  }, []);

  const handleStartExam = useCallback(
    (examId: number, mode: ExamMode) => {
      const targetExam = getExamById(examId);
      if (!targetExam || !isSubjectAllowed(targetExam.subject, allowedSubjects)) {
        return;
      }
      if (activeSession && activeSession.examId === examId && activeSession.mode === mode) {
        setView('exam');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (isGuest) {
        if (guestRemainingQuotas.examsRemaining <= 0) {
          handleRequestSignInFromGuest(
            'Bạn đã dùng hết 2 lượt làm đề thử miễn phí của vai trò Khách. Hãy đăng nhập bằng Mã học sinh hoặc mở khóa tài khoản để luyện toàn bộ 27+ đề!'
          );
          return;
        }
        const rawSession = createExamSession(examId, mode);
        if (!rawSession) return;
        const guestQuestionIds = rawSession.questionIds.slice(
          0,
          GUEST_QUOTAS.MAX_QUESTIONS_PER_EXAM
        );
        const guestSeconds = mode === 'mock' ? 8 * 60 : null;
        const nextGuestSession: ActiveExamSession = {
          ...rawSession,
          examTitle: `${rawSession.examTitle} (Khách dùng thử ${guestQuestionIds.length} câu)`,
          questionIds: guestQuestionIds,
          remainingSeconds: guestSeconds,
          totalLimitSeconds: guestSeconds,
        };
        setGuestUsage(
          saveGuestUsage({ ...guestUsage, examsUsed: guestUsage.examsUsed + 1 })
        );
        updateActiveSession(nextGuestSession);
        setView('exam');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      const nextSession = createExamSession(examId, mode);
      if (!nextSession) return;
      updateActiveSession(nextSession);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      activeSession,
      allowedSubjects,
      updateActiveSession,
      isGuest,
      guestRemainingQuotas.examsRemaining,
      guestUsage,
      handleRequestSignInFromGuest,
    ]
  );

  const handleStartDrillByIds = useCallback(
    (questionIds: string[], label: string) => {
      const validIds = questionIds
        .filter((id) => {
          const q = combinedQuestionsMap.get(id);
          if (!q) return false;
          return isSubjectAllowed(getSubjectByExamId(q.examId), allowedSubjects);
        })
        .slice(0, 30);
      if (validIds.length === 0) return;
      const nextSession: ActiveExamSession = {
        examId: 'weak_drill',
        examTitle: label,
        mode: 'weak_drill',
        questionIds: validIds,
        currentIndex: 0,
        answers: {},
        checkedInPractice: {},
        flaggedIds: [],
        startedAt: new Date().toISOString(),
        remainingSeconds: null,
        totalLimitSeconds: null,
      };
      setCustomSessionScoring(null);
      updateActiveSession(nextSession);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allowedSubjects, combinedQuestionsMap, updateActiveSession]
  );

  const handleStartCustomExam = useCallback(
    (payload: CustomExamLaunchPayload) => {
      if (isGuest && guestRemainingQuotas.examsRemaining <= 0) {
        handleRequestSignInFromGuest(
          'Bạn đã dùng hết 2 lượt làm đề thử miễn phí của vai trò Khách. Hãy đăng nhập bằng Mã học sinh để luyện thêm!'
        );
        return;
      }
      const maxLen = isGuest ? GUEST_QUOTAS.MAX_QUESTIONS_PER_EXAM : 30;
      const cappedQuestions = payload.questions.slice(0, maxLen);
      if (cappedQuestions.length === 0) return;
      if (payload.persistGenerated) {
        const merged = persistGeneratedQuestions(cappedQuestions);
        setGeneratedQuestionsCache(merged);
      }
      if (isGuest) {
        setGuestUsage(
          saveGuestUsage({ ...guestUsage, examsUsed: guestUsage.examsUsed + 1 })
        );
      }
      const startedAt = new Date().toISOString();
      const limitSeconds =
        payload.mode === 'mock'
          ? isGuest
            ? 8 * 60
            : payload.scoringConfig.durationMinutes * 60
          : null;
      const nextSession: ActiveExamSession = {
        examId: 'weak_drill',
        examTitle: isGuest
          ? `${payload.title.slice(0, 110)} (Khách · ${cappedQuestions.length} câu)`
          : payload.title.slice(0, 140),
        mode: payload.mode,
        questionIds: cappedQuestions.map((q) => q.id),
        currentIndex: 0,
        answers: {},
        checkedInPractice: {},
        flaggedIds: [],
        startedAt,
        remainingSeconds: limitSeconds,
        totalLimitSeconds: limitSeconds,
      };
      setCustomSessionScoring({
        startedAt,
        config: payload.scoringConfig,
      });
      updateActiveSession(nextSession);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      updateActiveSession,
      isGuest,
      guestRemainingQuotas.examsRemaining,
      guestUsage,
      handleRequestSignInFromGuest,
    ]
  );

  const handleOpenKnowledge = useCallback(
    (subTab: KnowledgeSubTab = 'curriculum') => {
      setKnowledgeSubTab(subTab);
      setView('knowledge');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    []
  );

  const handleOpenRoadmapStudio = useCallback(
    (target: {
      targetType: 'class' | 'student';
      classId?: string;
      studentAccountId?: string;
      subject?: CourseSubject;
    }) => {
      if (target.subject && isSubjectAllowed(target.subject, allowedSubjects)) {
        setSelectedSubject(target.subject);
      }
      setRoadmapLaunchTarget({
        nonce: Date.now(),
        targetType: target.targetType,
        classId: target.classId,
        studentAccountId: target.studentAccountId,
        subject: target.subject,
      });
      setKnowledgeSubTab('resources_roadmap');
      setView('knowledge');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [allowedSubjects]
  );

  const handleGenerateSimilarReflex = useCallback(
    (attempt: ExamAttempt) => {
      const attemptSubject: CourseSubject =
        typeof attempt.examId === 'number'
          ? getSubjectByExamId(attempt.examId)
          : effectiveSubject;
      const targetSubject = isSubjectAllowed(attemptSubject, allowedSubjects)
        ? attemptSubject
        : effectiveSubject;

      const weakTopics = analyzeTopicPerformance([attempt])
        .filter((tp) => tp.wrongCount > 0)
        .sort((a, b) => b.wrongCount - a.wrongCount)
        .slice(0, 3)
        .map((tp) => tp.topic);

      const generated = generateSubjectReflexExam({
        subject: targetSubject,
        blueprintId: 'quick_reflex',
        difficultyPreset: 'standard',
        focusTopics: weakTopics.length > 0 ? weakTopics : undefined,
        sourceMode: 'hybrid_real_images',
        officialExams: allowedExams,
        attempts,
        seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
        titleOverride: `Phản xạ tương tự (${attempt.examTitle.slice(0, 48)})`,
      });
      handleStartCustomExam({
        title: generated.title,
        mode: 'practice',
        questions: generated.questions,
        scoringConfig: generated.scoringConfig,
        persistGenerated: true,
      });
    },
    [allowedSubjects, effectiveSubject, allowedExams, attempts, handleStartCustomExam]
  );

  const handleStartWeakDrill = useCallback(
    (rec: SmartRecommendation) => {
      handleStartDrillByIds(
        rec.suggestedQuestionIds,
        `Luyện điểm yếu (${SUBJECT_INFO[effectiveSubject].label}): ${rec.label}`
      );
    },
    [handleStartDrillByIds, effectiveSubject]
  );

  const handleTopNavPrimaryAction = useCallback(() => {
    if (activeSession) {
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      handleStartExam(FEATURED_MOCK_EXAM_ID[effectiveSubject], 'mock');
    }
  }, [activeSession, handleStartExam, effectiveSubject]);

  const getScoringConfigForSession = useCallback(
    (session: ActiveExamSession) => {
      if (typeof session.examId === 'number') {
        const exam = getExamById(session.examId);
        if (exam) {
          return {
            correctPoints: exam.correctPoints,
            wrongPenalty: exam.wrongPenalty,
            basePoints: exam.basePoints,
            roundType: exam.roundType,
            maxScore: exam.maxScore,
          };
        }
      }
      if (customSessionScoring && customSessionScoring.startedAt === session.startedAt) {
        const cfg = customSessionScoring.config;
        return {
          correctPoints: cfg.correctPoints,
          wrongPenalty: cfg.wrongPenalty,
          basePoints: cfg.basePoints,
          roundType: cfg.roundType,
          maxScore: cfg.maxScore,
        };
      }
      const qCount = session.questionIds.length;
      if (qCount === 16 && session.examTitle.includes('Vòng loại')) {
        return {
          correctPoints: 2,
          wrongPenalty: 1,
          basePoints: 16,
          roundType: 'preliminary' as const,
          maxScore: 48,
        };
      }
      return {
        correctPoints: 4,
        wrongPenalty: 1,
        basePoints: qCount,
        roundType: 'national_final' as const,
        maxScore: qCount * 5,
      };
    },
    [customSessionScoring]
  );

  const handleSubmitExam = useCallback(
    (finalSession: ActiveExamSession, timedOut: boolean) => {
      if (!accountDoc && !isGuest) return;
      const questions: Question[] = finalSession.questionIds
        .map((id) => combinedQuestionsMap.get(id))
        .filter((q): q is Question => Boolean(q));

      const cfg = getScoringConfigForSession(finalSession);
      const score = calculateHkicoScore(questions, finalSession.answers, {
        correctPoints: cfg.correctPoints,
        wrongPenalty: cfg.wrongPenalty,
        basePoints: cfg.basePoints,
        roundType: cfg.roundType,
      });

      const answers = buildAnswerRecords(questions, finalSession.answers);
      const durationSeconds =
        finalSession.mode === 'mock' &&
        finalSession.totalLimitSeconds !== null &&
        finalSession.remainingSeconds !== null
          ? Math.max(1, finalSession.totalLimitSeconds - finalSession.remainingSeconds)
          : Math.max(
              1,
              Math.round((Date.now() - new Date(finalSession.startedAt).getTime()) / 1000)
            );

      const newAttempt: ExamAttempt = {
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        examId: finalSession.examId,
        examTitle: finalSession.examTitle,
        mode: finalSession.mode,
        studentName: profile.name,
        studentSchool: profile.school,
        startedAt: finalSession.startedAt,
        completedAt: new Date().toISOString(),
        durationSeconds,
        timeLimitSeconds: finalSession.totalLimitSeconds,
        timedOut,
        score,
        answers,
      };

      if (isGuest) {
        setGuestAttempts((prev) => [newAttempt, ...prev]);
        setGuestActiveSession(null);
      } else if (accountDoc) {
        setCloudAttempts((prev) => [newAttempt, ...prev]);
        setCloudActiveSession(null);
        void saveCompletedAttemptToCloud(
          accountDoc.uid,
          newAttempt,
          profile.avatarId
        );

        const answeredCount = answers.filter((a) => !a.isSkipped).length;
        const earnedCoins = calculateExamCoinReward({
          accuracyPercent: score.accuracyPercent,
          answeredCount,
          mode: finalSession.mode,
        });
        if (earnedCoins > 0) {
          const currentCoins = accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS;
          const nextCoins = Math.min(1_000_000, currentCoins + earnedCoins);
          setAccountDoc((prev) =>
            prev ? { ...prev, coinBalance: nextCoins } : prev
          );
          void updateUserWalletInCloud(accountDoc.uid, { coinBalance: nextCoins });
          setCoinRewardBanner(
            `Chúc mừng ${profile.name}! Bạn vừa nhận +${earnedCoins} Xu HKICO từ bài làm này (${nextCoins.toLocaleString('vi-VN')} Xu).`
          );
        }
      }

      setSelectedAttemptId(newAttempt.id);
      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [
      getScoringConfigForSession,
      combinedQuestionsMap,
      profile.name,
      profile.school,
      profile.avatarId,
      accountDoc,
      isGuest,
    ]
  );

  const handleDismissReminder = useCallback(() => {
    const todayKey = getTodayDateKey(new Date());
    handleSaveReminderSettings({ ...reminderSettings, lastDismissedDate: todayKey });
  }, [handleSaveReminderSettings, reminderSettings]);

  const handleDeleteAttempt = useCallback(
    (attemptId: string) => {
      if (isGuest) {
        setGuestAttempts((prev) => prev.filter((a) => a.id !== attemptId));
        setSelectedAttemptId((curr) => (curr === attemptId ? null : curr));
        return;
      }
      if (!accountDoc) return;
      setCloudAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      void deleteUserAttemptFromCloud(accountDoc.uid, attemptId);
      setSelectedAttemptId((curr) => (curr === attemptId ? null : curr));
    },
    [accountDoc, isGuest]
  );

  const activeQuestions: Question[] = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.questionIds
      .map((id) => combinedQuestionsMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeSession, combinedQuestionsMap]);

  const activeScoringConfig = useMemo(
    () => (activeSession ? getScoringConfigForSession(activeSession) : null),
    [activeSession, getScoringConfigForSession]
  );

  const inspectedAttempt = useMemo(() => {
    if (!selectedAttemptId) return attempts[0] ?? null;
    return attempts.find((a) => a.id === selectedAttemptId) ?? attempts[0] ?? null;
  }, [attempts, selectedAttemptId]);

  const chatbotStudyStats = useMemo(() => {
    const weakTopics = topicPerformance
      .filter((t) => t.totalAttempted > 0 && t.accuracyPercent < 80)
      .slice(0, 3)
      .map((t) => `${t.label} (${t.accuracyPercent}%)`);
    const latest = subjectAttempts[0];
    const recentExamSummary = latest
      ? `${latest.examTitle}: ${latest.score.finalScore}/${latest.score.maxScore} điểm (${latest.score.accuracyPercent}%)`
      : undefined;
    return {
      totalAttempts: attempts.length,
      weakTopics,
      recentExamSummary,
    };
  }, [topicPerformance, subjectAttempts, attempts.length]);

  const repliedSupportCount = useMemo(
    () => studentSupportMessages.filter((m) => m.status === 'replied').length,
    [studentSupportMessages]
  );

  const completedQuestionLookup = useMemo(
    () => buildCompletedQuestionLookup(attempts, activeSession),
    [attempts, activeSession]
  );

  const handleOpenChatbot = useCallback((initialTab: ChatbotInitialTab = 'chat') => {
    setChatbotTab(initialTab);
    setChatbotOpen(true);
  }, []);

  const handleAskChatbotAboutQuestion = useCallback(
    ({
      question,
      selectedOption,
      askMode = 'why_wrong',
    }: {
      question: Question;
      selectedOption: OptionLetter | null;
      askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
    }) => {
      const exam = getExamById(question.examId);
      const qSubject = exam?.subject ?? effectiveSubject;
      const examTitle = exam?.title ?? inspectedAttempt?.examTitle ?? 'Đề luyện HKICO';
      const topicLabel = getTopicLabelForSubject(question.topic, qSubject);

      const isCompletedQuestion =
        isAdmin || completedQuestionLookup.completedQuestionIds.includes(question.id);

      if (!isCompletedQuestion) {
        setPendingQuestionSeed({
          id: `q_locked_${question.id}_${Date.now()}`,
          userPrompt: `Thầy/trợ lý giải thích giúp em Câu ${question.number} (${examTitle}) ạ.`,
          questionContext: {
            questionId: question.id,
            examTitle,
            subject: qSubject,
            questionNumber: question.number,
          },
        });
        setChatbotTab('chat');
        setChatbotOpen(true);
        return;
      }

      let userPrompt: string;
      if (askMode === 'similar_example') {
        userPrompt = `Thầy/trợ lý giải thích ngắn gọn Câu ${question.number} (${examTitle}) và tạo giúp em 1 ví dụ tương tự để em tự thử suy luận lại ạ!`;
      } else if (askMode === 'step_by_step') {
        userPrompt = `Thầy/trợ lý hướng dẫn từng bước thật chi tiết cách giải Câu ${question.number} (${examTitle}) giúp em nhé.`;
      } else if (askMode === 'explain_more') {
        userPrompt = `Em làm đúng Câu ${question.number} (${examTitle}) rồi nhưng muốn hiểu bản chất sâu hơn và thử 1 câu tương tự ạ.`;
      } else if (selectedOption && selectedOption !== question.correctAnswer) {
        userPrompt = `Thầy/trợ lý giải thích giúp em vì sao ở Câu ${question.number} (${examTitle}), em chọn ${selectedOption} lại sai còn đáp án ${question.correctAnswer} mới đúng ạ?`;
      } else {
        userPrompt = `Thầy/trợ lý giảng kỹ giúp em cách suy luận Câu ${question.number} (${examTitle}) và những bẫy dễ nhầm ạ.`;
      }

      setPendingQuestionSeed({
        id: `q_${question.id}_${askMode}_${Date.now()}`,
        userPrompt,
        questionContext: buildQuestionContextPayload({
          question,
          examTitle,
          topicLabel,
          subject: qSubject,
          selectedOption,
        }),
      });
      setChatbotTab('chat');
      setChatbotOpen(true);
    },
    [inspectedAttempt, effectiveSubject, isAdmin, completedQuestionLookup.completedQuestionIds]
  );

  const handleAskTeacherAboutQuestion = useCallback(
    ({
      question,
      examTitle,
      selectedOption,
    }: {
      question: Question;
      examTitle: string;
      selectedOption: OptionLetter | null;
    }) => {
      const peerId = myClass?.teacherId || SUPERADMIN_ACTOR_ID;
      const peerLabel = myClass?.teacherName || 'Giáo viên / Quản trị viên HKICO';
      const label = `${examTitle} · Câu ${question.number}`;
      const prefillText = selectedOption
        ? `Thầy/Cô ơi, em đang thắc mắc Câu ${question.number} (${examTitle}), em đã chọn phương án ${selectedOption}. Thầy/Cô giải thích giúp em câu này với ạ!`
        : `Thầy/Cô ơi, thầy/cô hướng dẫn giúp em Câu ${question.number} (${examTitle}) với ạ!`;

      handleOpenMessaging({
        nonce: Date.now(),
        kind: 'student_teacher',
        peerId,
        peerLabel,
        classId: myClass?.id ?? '',
        prefillText,
        attachedQuestion: {
          id: question.id,
          label,
        },
      });
    },
    [myClass, handleOpenMessaging]
  );

  const handleAskChatbotAboutExamMistakes = useCallback(
    (attempt: ExamAttempt) => {
      const wrongItems = attempt.answers.filter((a) => !a.isCorrect);
      if (wrongItems.length === 0) return;

      const summaryLines = wrongItems.slice(0, 6).map((ans) => {
        const q = combinedQuestionsMap.get(ans.questionId);
        const topicLabel = getTopicLabelForSubject(
          ans.topic,
          q ? getSubjectByExamId(q.examId) : effectiveSubject
        );
        const choiceInfo = ans.isSkipped
          ? 'Bỏ trống'
          : `chọn ${ans.selectedOption} (đúng: ${ans.correctOption})`;
        return `Câu ${ans.questionNumber} [${topicLabel}]: ${choiceInfo}`;
      });

      setPendingQuestionSeed({
        id: `exam_summary_${attempt.id}_${Date.now()}`,
        userPrompt: `Em vừa hoàn thành "${attempt.examTitle}" đạt ${attempt.score.finalScore}/${attempt.score.maxScore} điểm (${attempt.score.correctCount} đúng, ${attempt.score.wrongCount} sai, ${attempt.score.skippedCount} bỏ trống). Các câu chưa đúng gồm:\n${summaryLines.join('\n')}\nNhờ trợ lý tổng kết xem em đang yếu ở mảng nào và nên ôn theo thứ tự nào để tránh lặp lại lỗi sai ạ?`,
        questionContext: null,
      });
      setChatbotTab('chat');
      setChatbotOpen(true);
    },
    [effectiveSubject, combinedQuestionsMap]
  );

  if (
    authPhase === 'loading' ||
    (authPhase === 'signed_out' && !guestMode) ||
    authPhase === 'suspended'
  ) {
    return (
      <MotionConfig reducedMotion="user">
        <AuthGateView
          mode={authPhase}
          userEmail={firebaseUser?.email}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onCodePasswordSignIn={handleCodePasswordSignIn}
          onSignOut={handleSignOut}
          onOpenChatbot={handleOpenChatbot}
          onEnterGuestMode={() => {
            setAuthError(null);
            setGuestMode(true);
            setView('dashboard');
          }}
          guestExamsRemaining={guestRemainingQuotas.examsRemaining}
        />
        {!chatbotOpen && (
          <button
            type="button"
            onClick={() => handleOpenChatbot('chat')}
            aria-label="Mở Trợ lý Chatbot HKICO 3D"
            className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-2xl bg-slate-900 pl-2 pr-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-[0_10px_28px_-6px_rgba(15,23,42,0.35)] hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BotMascot3D size="xs" />
            <span>Hỏi Chatbot 3D</span>
          </button>
        )}
        <ContactChatbotModal
          isOpen={chatbotOpen}
          initialTab={chatbotTab}
          onClose={() => setChatbotOpen(false)}
          isSignedIn={false}
          studentEmail={firebaseUser?.email ?? ''}
          isGuest
          guestRemainingMessages={guestRemainingQuotas.aiMessagesRemaining}
          onConsumeGuestMessage={handleConsumeGuestMessage}
        />
      </MotionConfig>
    );
  }

  const topNavTab: AppTab =
    view === 'knowledge'
      ? 'knowledge'
      : view === 'history' || view === 'result'
      ? 'history'
      : view === 'leaderboard'
      ? 'leaderboard'
      : view === 'messages'
      ? 'messages'
      : view === 'reminders'
      ? 'reminders'
      : view === 'profile'
      ? 'profile'
      : view === 'admin' && isAdmin
      ? 'admin'
      : 'dashboard';

  const resolvedViewKey =
    view === 'exam' && activeSession && activeScoringConfig
      ? `exam-${activeSession.examId}-${activeSession.startedAt}`
      : view === 'result' && inspectedAttempt
      ? `result-${inspectedAttempt.id}`
      : view === 'knowledge'
      ? `knowledge-${knowledgeSubTab}`
      : view === 'history'
      ? 'history'
      : view === 'leaderboard'
      ? 'leaderboard'
      : view === 'messages'
      ? 'messages'
      : view === 'reminders'
      ? 'reminders'
      : view === 'profile'
      ? 'profile'
      : view === 'admin' && isAdmin && accountDoc
      ? 'admin'
      : 'dashboard';

  return (
    <MotionConfig reducedMotion="user">
    <div className="min-h-screen flex flex-col bg-[#F4F7FB] text-slate-900">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-blue-700 focus:px-3 focus:py-2 focus:text-xs focus:font-semibold focus:text-white"
      >
        Chuyển tới nội dung chính
      </a>
      <TopNav
        activeTab={topNavTab}
        onSelectTab={handleSelectTab}
        hasActiveSession={Boolean(activeSession)}
        isInExam={view === 'exam'}
        isAdmin={isAdmin}
        isGuest={isGuest}
        guestExamsRemaining={guestRemainingQuotas.examsRemaining}
        coinBalance={profile.coinBalance ?? 0}
        role={accountDoc?.role}
        unreadMessagesCount={unreadMessagesCount}
        pendingApprovalsCount={pendingApprovalsCount}
        userLabel={profile.name}
        avatarId={profile.avatarId}
        onPrimaryAction={handleTopNavPrimaryAction}
        onOpenStore={() => handleOpenStore('courses')}
        onRequestSignIn={() => handleRequestSignInFromGuest()}
        onSignOut={() => void handleSignOut()}
      />

      <main id="main-content" className="flex-1 pb-14">
        {isGuest && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
            <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 via-white to-sky-50 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-slate-800 shadow-xs">
              <div className="flex items-center gap-2.5">
                <Sparkles className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                <span>
                  <strong>Chế độ Khách dùng thử:</strong> Còn{' '}
                  <strong>{guestRemainingQuotas.examsRemaining}/{GUEST_QUOTAS.MAX_EXAM_TRIALS}</strong> lượt đề (tối đa {GUEST_QUOTAS.MAX_QUESTIONS_PER_EXAM} câu/lượt) và{' '}
                  <strong>{guestRemainingQuotas.aiMessagesRemaining}/{GUEST_QUOTAS.MAX_AI_MESSAGES}</strong> lượt AI 3D.
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenStore('avatars')}
                  className="rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-bold text-amber-900 hover:bg-amber-50 cursor-pointer"
                >
                  Xem Cửa hàng Xu & 3D
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestSignInFromGuest()}
                  className="rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                >
                  Đăng nhập mở khóa
                </button>
              </div>
            </div>
          </div>
        )}
        {coinRewardBanner && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
            <div
              role="status"
              className="flex items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs sm:text-sm font-semibold text-emerald-950 shadow-xs"
            >
              <span className="inline-flex items-center gap-2">
                <Coins className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
                {coinRewardBanner}
              </span>
              <button
                type="button"
                onClick={() => setCoinRewardBanner(null)}
                aria-label="Đóng thông báo thưởng Xu"
                className="rounded-lg p-1 text-emerald-800 hover:bg-emerald-100 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        {firestoreAlert && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
            <div
              role="alert"
              className="flex items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-950 shadow-xs"
            >
              <div className="flex items-start gap-2.5">
                <AlertTriangle
                  className="h-4 w-4 text-amber-700 shrink-0 mt-0.5"
                  aria-hidden="true"
                />
                <span>{firestoreAlert.messageVi}</span>
              </div>
              <button
                type="button"
                onClick={() => setFirestoreAlert(null)}
                aria-label="Đóng thông báo"
                className="rounded-lg p-1 text-amber-800 hover:bg-amber-100 cursor-pointer shrink-0"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
        <div key={resolvedViewKey} className="animate-view-fade-in">
        {view === 'exam' && activeSession && activeScoringConfig && (
          <ExamWorkspace
            session={activeSession}
            questions={activeQuestions}
            scoringConfig={activeScoringConfig}
            onUpdateSession={updateActiveSession}
            onSubmitExam={handleSubmitExam}
            onExitToDashboard={() => setView('dashboard')}
            onAskChatbotAboutQuestion={
              activeSession.mode !== 'mock' ? handleAskChatbotAboutQuestion : undefined
            }
          />
        )}

        {view === 'knowledge' && (accountDoc || isGuest) && (
          <KnowledgeTrainingView
            role={accountDoc?.role ?? 'student'}
            currentUid={accountDoc?.uid ?? 'guest'}
            actorId={actorId || 'guest'}
            actorName={profile.name}
            selectedSubject={effectiveSubject}
            allowedSubjects={allowedSubjects}
            exams={allowedExams}
            attempts={attempts}
            classes={adminClasses}
            studentAccounts={adminStudentAccounts}
            knowledgeResources={knowledgeResources}
            learningRoadmaps={learningRoadmaps}
            roadmapLaunchTarget={roadmapLaunchTarget}
            onClearRoadmapLaunchTarget={() => setRoadmapLaunchTarget(null)}
            onSelectSubject={handleSelectSubject}
            onStartCustomExam={handleStartCustomExam}
            initialSubTab={knowledgeSubTab}
          />
        )}

        {view === 'result' && inspectedAttempt && (
          <ResultAnalysisView
            attempt={inspectedAttempt}
            questionsMap={combinedQuestionsMap}
            onBackToDashboard={() => setView('dashboard')}
            onRetryExam={() => {
              if (typeof inspectedAttempt.examId === 'number') {
                handleStartExam(
                  inspectedAttempt.examId,
                  inspectedAttempt.mode === 'mock' ? 'mock' : 'practice'
                );
              } else {
                handleStartDrillByIds(
                  inspectedAttempt.answers.map((a) => a.questionId),
                  inspectedAttempt.examTitle
                );
              }
            }}
            onDrillMistakes={handleStartDrillByIds}
            onOpenLeaderboard={() => setView('leaderboard')}
            onAskChatbotAboutQuestion={handleAskChatbotAboutQuestion}
            onAskChatbotAboutExamMistakes={handleAskChatbotAboutExamMistakes}
            onAskTeacherAboutQuestion={
              accountDoc?.role === 'student' ? handleAskTeacherAboutQuestion : undefined
            }
            onGenerateSimilarReflex={handleGenerateSimilarReflex}
          />
        )}

        {view === 'history' && (
          <HistoryView
            attempts={attempts}
            exams={allowedExams}
            questionsMap={combinedQuestionsMap}
            allowedSubjects={allowedSubjects}
            initialSubject={effectiveSubject}
            onInspectAttempt={(att) => {
              setSelectedAttemptId(att.id);
              setView('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDeleteAttempt={handleDeleteAttempt}
            onDrillMistakes={handleStartDrillByIds}
            onGoToExams={() => setView('dashboard')}
            onAskChatbotAboutQuestion={handleAskChatbotAboutQuestion}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            exams={allowedExams}
            seedEntries={leaderboardSeedEntries}
            userAttempts={[]}
            profile={profile}
            allowedSubjects={allowedSubjects}
            onOpenProfile={() => handleSelectTab('profile')}
          />
        )}

        {view === 'reminders' && (
          <ReminderView
            settings={reminderSettings}
            attempts={attempts}
            recommendations={recommendations}
            onSaveSettings={handleSaveReminderSettings}
            onStartWeakDrill={handleStartWeakDrill}
          />
        )}

        {view === 'profile' && (
          <ProfileView
            profile={profile}
            accountDoc={accountDoc}
            attempts={attempts}
            exams={allowedExams}
            topicPerformance={topicPerformance}
            selectedSubject={effectiveSubject}
            allowedSubjects={allowedSubjects}
            myClass={myClass}
            myClassmates={myClassmates}
            teachers={adminTeachers}
            classes={adminClasses}
            studentAccounts={adminStudentAccounts}
            conversations={conversations}
            achievementSummary={achievementSummary}
            onUpdateProfile={handleUpdateProfile}
            onSelectSubjectAndGo={(subj) => {
              if (!isSubjectAllowed(subj, allowedSubjects)) return;
              handleSelectSubject(subj);
              handleSelectTab('dashboard');
            }}
            onGoToExams={() => handleSelectTab('dashboard')}
            onOpenHistory={() => handleSelectTab('history')}
            onOpenLeaderboard={() => handleSelectTab('leaderboard')}
            onOpenChatbot={handleOpenChatbot}
            onOpenAdminPanel={isAdmin ? () => handleSelectTab('admin') : undefined}
            onOpenMessaging={handleOpenMessaging}
            onOpenStore={(tab = 'avatars') => handleOpenStore(tab)}
          />
        )}

        {view === 'messages' && accountDoc && (
          <MessagingHub
            actorId={actorId}
            actorName={profile.name}
            role={messagingRole}
            conversations={conversations}
            classes={adminClasses}
            myClass={myClass}
            teachers={adminTeachers}
            students={adminStudentAccounts}
            studentAttempts={attempts}
            allowedSubjects={allowedSubjects}
            completedQuestionIds={completedQuestionLookup.completedQuestionIds}
            launchTarget={messagingLaunchTarget}
            onClearLaunchTarget={() => setMessagingLaunchTarget(null)}
          />
        )}

        {view === 'admin' && isAdmin && accountDoc && (
          <AdminView
            role={isSuperadmin ? 'superadmin' : 'teacher'}
            adminUid={accountDoc.uid}
            teacherId={accountDoc.teacherId || accountDoc.accountId}
            teacherProfile={
              isTeacher
                ? {
                    fullName: accountDoc.displayName,
                    email: accountDoc.email,
                    teacherCode: accountDoc.studentCode,
                    allowedSubjects,
                    canCreateClasses: accountDoc.canCreateClasses !== false,
                    canManageStudents: accountDoc.canManageStudents !== false,
                  }
                : undefined
            }
            teachers={adminTeachers}
            accounts={adminStudentAccounts}
            users={adminUserProfiles}
            classes={adminClasses}
            exams={allowedExams}
            supportMessages={adminSupportMessages}
            conversations={conversations}
            onOpenMessaging={handleOpenMessaging}
            onOpenRoadmapStudio={handleOpenRoadmapStudio}
          />
        )}

        {(view === 'dashboard' ||
          (view === 'exam' && !activeSession) ||
          (view === 'result' && !inspectedAttempt) ||
          (view === 'admin' && !isAdmin)) && (
          <DashboardView
            exams={allowedExams}
            attempts={attempts}
            activeSession={activeSession}
            profile={profile}
            selectedSubject={effectiveSubject}
            allowedSubjects={allowedSubjects}
            onSelectSubject={handleSelectSubject}
            myClass={myClass}
            myClassmates={myClassmates}
            reminderSettings={reminderSettings}
            isReminderDue={isReminderDue}
            onDismissReminder={handleDismissReminder}
            onStartExam={handleStartExam}
            onResumeSession={() => setView('exam')}
            onDiscardSession={() => updateActiveSession(null)}
            onStartWeakDrill={handleStartWeakDrill}
            onOpenHistory={() => setView('history')}
            onOpenKnowledge={handleOpenKnowledge}
            onOpenReminders={() => setView('reminders')}
            onOpenProfile={() => handleSelectTab('profile')}
            onOpenLeaderboard={() => handleSelectTab('leaderboard')}
            onOpenAchievements={handleOpenAchievements}
            achievementSummary={achievementSummary}
          />
        )}
        </div>
      </main>

      {view !== 'exam' && (
        <footer className="border-t border-slate-200/80 bg-white py-5 mt-14">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <div className="flex items-center gap-3">
              <img
                src={APP_VISUALS.brandLogo.src}
                alt={APP_VISUALS.brandLogo.alt}
                referrerPolicy="no-referrer"
                className="h-9 w-auto object-contain mix-blend-multiply shrink-0"
              />
              <span aria-hidden="true" className="hidden sm:inline-block h-5 w-px bg-slate-200" />
              <span className="font-medium">
                {allowedSubjects.length === 1
                  ? `HKICO Arena · Khóa ${SUBJECT_INFO[effectiveSubject].label} (${SUBJECT_INFO[effectiveSubject].gradeRange})`
                  : 'HKICO Arena · Scratch (Lớp 2–4) · Blockly (Lớp 5–7) · Python (Lớp 8–12)'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <span>
                Liên hệ Quản trị viên:{' '}
                <a
                  href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                  className="font-semibold text-blue-700 hover:underline"
                >
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </a>
              </span>
              <button
                type="button"
                onClick={() => handleOpenChatbot('chat')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/90 bg-blue-50/75 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Nhắn qua Chatbot
              </button>
            </div>
          </div>
        </footer>
      )}

      {!chatbotOpen && !(view === 'exam' && activeSession?.mode === 'mock') && (
        <button
          type="button"
          onClick={() => handleOpenChatbot('chat')}
          aria-label="Mở Trợ lý Chatbot HKICO 3D"
          className="fixed bottom-5 right-5 z-40 inline-flex items-center gap-2 rounded-2xl bg-slate-900 pl-2 pr-4 py-1.5 text-xs sm:text-sm font-semibold text-white shadow-[0_12px_30px_-6px_rgba(15,23,42,0.4)] hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <BotMascot3D
            size="xs"
            mood={isGuest && guestRemainingQuotas.aiMessagesRemaining <= 0 ? 'locked' : 'idle'}
          />
          <span>Gia sư AI 3D</span>
          {repliedSupportCount > 0 && (
            <span className="ml-0.5 rounded-md bg-emerald-600 px-1.5 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
              {repliedSupportCount}
            </span>
          )}
        </button>
      )}

      <ContactChatbotModal
        isOpen={chatbotOpen}
        initialTab={chatbotTab}
        onClose={() => setChatbotOpen(false)}
        isSignedIn={authPhase === 'ready' && Boolean(accountDoc)}
        isAdmin={isAdmin}
        profileId={accountDoc?.uid}
        studentName={profile.name}
        studentCode={profile.studentCode}
        studentSchool={profile.school}
        studentGrade={profile.grade}
        studentClassCode={profile.classCode}
        studentEmail={profile.email}
        activeSubject={effectiveSubject}
        allowedSubjects={allowedSubjects}
        myClass={myClass}
        studyStats={chatbotStudyStats}
        completedQuestionIds={completedQuestionLookup.completedQuestionIds}
        completedAnswersMap={completedQuestionLookup.completedAnswersMap}
        pendingQuestionSeed={pendingQuestionSeed}
        onClearPendingQuestionSeed={() => setPendingQuestionSeed(null)}
        studentMessages={studentSupportMessages}
        isGuest={isGuest}
        guestRemainingMessages={guestRemainingQuotas.aiMessagesRemaining}
        onConsumeGuestMessage={handleConsumeGuestMessage}
        onRequestSignIn={() => handleRequestSignInFromGuest()}
      />

      <ArenaStoreModal
        isOpen={storeOpen}
        initialTab={storeTab}
        onClose={() => setStoreOpen(false)}
        isGuest={isGuest}
        role={accountDoc?.role ?? 'student'}
        coinBalance={profile.coinBalance ?? 0}
        aiProCredits={profile.aiProCredits ?? 0}
        currentAvatarId={profile.avatarId}
        allowedSubjects={allowedSubjects}
        unlockedSubjects={accountDoc?.unlockedSubjects ?? []}
        unlockedAvatars={accountDoc?.unlockedAvatars ?? []}
        onUnlockSubject={handleUnlockSubject}
        onUnlockAvatar={handleUnlockAvatar}
        onEquipAvatar={handleEquipAvatar}
        onBuyAiProPack={handleBuyAiProPack}
        onTopUpPackage={handleTopUpPackage}
        onRequestSignIn={() => handleRequestSignInFromGuest()}
      />
    </div>
    </MotionConfig>
  );
}
