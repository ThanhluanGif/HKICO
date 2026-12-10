import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { AlertTriangle, X } from 'lucide-react';
import {
  ActiveExamSession,
  AiLearningRoadmap,
  AppDailyVisitStats,
  AppFeatureSettings,
  AssignedExamRecord,
  AttemptReviewDoc,
  AvatarId,
  ClassGroup,
  ContestSubmissionEntry,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  OptionLetter,
  Question,
  QuestionReportDoc,
  SmartRecommendation,
  StudentKudoDoc,
  StudentProfile,
  SUBJECT_ORDER,
  TeacherCustomQuestion,
  TeacherKnowledgeResource,
  UserAccountDoc,
} from './types/exam';
import { ALL_EXAMS as EXAMS } from './data/exams';
import { BLOCKLY_CURRICULUM_QUESTIONS } from './data/blocklyCurriculum';
import { SUBJECT_CURRICULUM_BUNDLES } from './data/curriculumLibrary';
import {
  auth,
  FirestoreHealthAlert,
  reportSoftFirestoreReadError,
  subscribeFirestoreHealthAlert,
} from './firebase';
import {
  clearActiveExamSessionFromCloud,
  deleteStudentAttempt,
  fetchAppDailyStats,
  fetchClassesForActor,
  fetchLinkedStudentsForParent,
  fetchStudentAttempts,
  fetchUsersForActor,
  loadActiveExamSessionFromCloud,
  loadCurrentUserAccountResult,
  recordAppSessionVisit,
  saveActiveExamSessionToCloud,
  saveOwnParentReminderPref,
  saveOwnVirtualWallet,
  signInWithAccountCodeAndPassword,
  signOutCurrentUser,
  syncPendingExamSubmissions,
  updateOwnUserProfile,
  userDocToProvisionedStudent,
} from './services/accountService';
import {
  fetchAssignedExamsForUser,
  saveContestSubmission,
  subscribeAssignedExamsForClass,
} from './services/assignedExamService';
import { fetchTeacherCustomQuestions } from './services/teacherQuestionService';
import {
  fetchQuestionReports,
  submitQuestionReport,
} from './services/questionReportService';
import { fetchAppFeatureSettings } from './services/systemSettingsService';
import { fetchStudentKudos } from './services/kudosService';
import {
  fetchAttemptReviewsForStudent,
  saveCodingLabSubmission,
} from './services/sprint3Service';
import { DEFAULT_APP_FEATURE_SETTINGS } from './utils/appSettingsUtils';
import { buildSpacedReviewSummary } from './utils/spacedReview';
import {
  fetchKnowledgeResourcesForUser,
  fetchLearningRoadmapsForUser,
} from './services/knowledgeResourceService';
import { fetchDocQuizzesForActor } from './services/docQuizService';
import { buildDocQuizLaunchPayload, type DocQuizRecord } from './utils/docQuizUtils';
import {
  enqueuePendingSubmission,
  loadPendingSubmissions,
} from './utils/examSubmissionQueue';
import {
  loadLocalAttemptBackups,
  mergeCloudAndBackupAttempts,
  saveLocalAttemptBackup,
} from './utils/attemptBackup';
import {
  getPathForAppView,
  normalizePathname,
  resolveAuthorizedViewFromPath,
  RoutedAppView,
} from './utils/appRoutes';
import {
  loadPersistedGeneratedQuestions,
  persistGeneratedQuestions,
} from './utils/examMixerAndGenerator';
import {
  buildAnswerRecords,
  calculateHkicoScore,
  getSubjectByExamId,
} from './utils/scoring';
import {
  evaluateCommonStudyDocAccess,
  StudyDocAccessDecision,
} from './utils/studyDocAccess';
import {
  isExamUnlockedForPolicy,
  resolveStudentAccessPolicy,
} from './utils/accessPolicy';
import { AuthGateView } from './components/AuthGateView';
import { resolveWorkspaceTheme } from './utils/hkicoTheme';
import type {
  CustomExamLaunchPayload,
  KnowledgeSubTab,
} from './components/KnowledgeTrainingView';
import type { ParentHubSection } from './components/ParentDashboardView';
import type { QuestionExplainContext } from './components/QuestionAiExplainModal';
import { StudentHomeView } from './components/StudentHomeView';
import { AppTab, getDefaultTabForRole, TopNav } from './components/TopNav';

// Role-scoped lazy views (Code-Splitting: Students don't download Admin/Excel/Teacher; Parents don't download Blockly/ExamWorkspace)
const AdminView = lazy(() =>
  import('./components/AdminView').then((m) => ({ default: m.AdminView }))
);
const V2StyleguideView = lazy(() =>
  import('./components/V2StyleguideView').then((m) => ({ default: m.V2StyleguideView }))
);
const DashboardView = lazy(() =>
  import('./components/DashboardView').then((m) => ({ default: m.DashboardView }))
);
const ExamWorkspace = lazy(() =>
  import('./components/ExamWorkspace').then((m) => ({ default: m.ExamWorkspace }))
);
const KnowledgeTrainingView = lazy(() =>
  import('./components/KnowledgeTrainingView').then((m) => ({
    default: m.KnowledgeTrainingView,
  }))
);
const MessagesCenterView = lazy(() =>
  import('./components/MessagesCenterView').then((m) => ({ default: m.MessagesCenterView }))
);
const ParentDashboardView = lazy(() =>
  import('./components/ParentDashboardView').then((m) => ({ default: m.ParentDashboardView }))
);
const StudentAchievementsView = lazy(() =>
  import('./components/StudentAchievementsView').then((m) => ({
    default: m.StudentAchievementsView,
  }))
);
const StudentArenaView = lazy(() =>
  import('./components/StudentArenaView').then((m) => ({ default: m.StudentArenaView }))
);
const StudentJourneyView = lazy(() =>
  import('./components/StudentJourneyView').then((m) => ({ default: m.StudentJourneyView }))
);
const TeacherGradingPanel = lazy(() =>
  import('./components/TeacherGradingPanel').then((m) => ({ default: m.TeacherGradingPanel }))
);
const TeacherReportsPanel = lazy(() =>
  import('./components/TeacherReportsPanel').then((m) => ({ default: m.TeacherReportsPanel }))
);
const ProfileView = lazy(() =>
  import('./components/ProfileView').then((m) => ({ default: m.ProfileView }))
);
const QuestionAiExplainModal = lazy(() =>
  import('./components/QuestionAiExplainModal').then((m) => ({
    default: m.QuestionAiExplainModal,
  }))
);
const ResultAnalysisView = lazy(() =>
  import('./components/ResultAnalysisView').then((m) => ({ default: m.ResultAnalysisView }))
);
const StudyDocViewerModal = lazy(() =>
  import('./components/StudyDocViewerModal').then((m) => ({ default: m.StudyDocViewerModal }))
);

const LazyViewFallback: React.FC = () => (
  <div className="mx-auto max-w-5xl px-4 sm:px-6 py-10">
    <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2.5">
      <div className="mx-auto h-7 w-7 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
      <p className="text-sm font-bold text-[#0B2242]">Đang tải khu vực làm việc...</p>
    </div>
  </div>
);

import {
  DEFAULT_PARENT_REMINDER_PREF,
  EMPTY_VIRTUAL_WALLET,
  loadStudentRewardWallet,
  mergeStudentWallets,
  ParentReminderPref,
  resolveLinkedStudentUids,
  sanitizeParentReminderPref,
  StudentVirtualWalletState,
  VIRTUAL_REWARD_ITEMS,
} from './utils/roleHubLogic';
import {
  subscribeChatDirectory,
  subscribeMyDirectThreads,
  syncChatProfile,
} from './services/messagingService';
import {
  type ChatParticipantProfile,
  countUnreadThreads,
  type DirectThreadRecord,
} from './utils/messagingLogic';

const LOCAL_SESSION_PREFIX = 'hkico_active_session_v2_';

interface CustomExamConfigMeta {
  title: string;
  correctPoints: number;
  wrongPenalty: number;
  basePoints: number;
  roundType: 'preliminary' | 'national_final';
  maxScore: number;
  durationMinutes: number;
}

export function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  const [currentUser, setCurrentUser] = useState<UserAccountDoc | null>(null);
  const [activeTab, setActiveTab] = useState<AppTab>('dashboard');
  const [selectedSubject, setSelectedSubject] = useState<CourseSubject>('blockly');

  // Role-scoped data (one-shot fetch + refresh, minimal realtime)
  const [usersList, setUsersList] = useState<UserAccountDoc[]>([]);
  const [classesList, setClassesList] = useState<ClassGroup[]>([]);
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [assignedExams, setAssignedExams] = useState<AssignedExamRecord[]>([]);
  const [knowledgeResources, setKnowledgeResources] = useState<TeacherKnowledgeResource[]>([]);
  const [docQuizzes, setDocQuizzes] = useState<DocQuizRecord[]>([]);
  const [learningRoadmaps, setLearningRoadmaps] = useState<AiLearningRoadmap[]>([]);
  const [dailyVisitStats, setDailyVisitStats] = useState<AppDailyVisitStats[]>([]);
  const [teacherCustomQuestions, setTeacherCustomQuestions] = useState<TeacherCustomQuestion[]>(
    []
  );
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [featureSettings, setFeatureSettings] = useState<AppFeatureSettings>(
    DEFAULT_APP_FEATURE_SETTINGS
  );
  const [questionReports, setQuestionReports] = useState<QuestionReportDoc[]>([]);
  const [studentKudos, setStudentKudos] = useState<StudentKudoDoc[]>([]);
  const [attemptReviews, setAttemptReviews] = useState<AttemptReviewDoc[]>([]);
  const [linkedChild, setLinkedChild] = useState<UserAccountDoc | null>(null);
  const [linkedChildren, setLinkedChildren] = useState<UserAccountDoc[]>([]);
  const [knowledgeSubTabHint, setKnowledgeSubTabHint] = useState<KnowledgeSubTab>('slides');
  const [studentWallet, setStudentWallet] =
    useState<StudentVirtualWalletState>(EMPTY_VIRTUAL_WALLET);
  const [parentReminderPref, setParentReminderPref] = useState<ParentReminderPref>(
    DEFAULT_PARENT_REMINDER_PREF
  );
  const [chatDirectory, setChatDirectory] = useState<ChatParticipantProfile[]>([]);
  const [directThreads, setDirectThreads] = useState<DirectThreadRecord[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  // Exam & Result workspace state
  const [activeSession, setActiveSession] = useState<ActiveExamSession | null>(null);
  const [isInExam, setIsInExam] = useState(false);
  const [inspectedAttempt, setInspectedAttempt] = useState<ExamAttempt | null>(null);
  const [customExamMeta, setCustomExamMeta] = useState<CustomExamConfigMeta | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[]>(() =>
    loadPersistedGeneratedQuestions()
  );

  // AI Explanation Modal (only triggered from answered/wrong questions)
  const [aiExplainOpen, setAiExplainOpen] = useState(false);
  const [aiExplainContext, setAiExplainContext] = useState<QuestionExplainContext | null>(
    null
  );

  // Protected Study Document PDF Viewer Modal
  const [studyDocModal, setStudyDocModal] = useState<{
    url: string;
    title: string;
    page?: number;
    subject: CourseSubject;
  } | null>(null);

  // Firestore health alert
  const [healthAlert, setHealthAlert] = useState<FirestoreHealthAlert | null>(null);

  useEffect(() => {
    return subscribeFirestoreHealthAlert((alert) => setHealthAlert(alert));
  }, []);

  // Sync non-PII chat profile & subscribe to real-time role-based direct threads
  useEffect(() => {
    if (!currentUser?.uid) {
      setChatDirectory([]);
      setDirectThreads([]);
      return;
    }

    void syncChatProfile({
      uid: currentUser.uid,
      fullName: currentUser.displayName,
      role: currentUser.role,
      accountCode: currentUser.accountCode || currentUser.studentCode || currentUser.role.toUpperCase(),
      avatarId: currentUser.avatarId,
      teacherUid: currentUser.teacherUid,
      classId: currentUser.classId,
      linkedStudentUid: currentUser.linkedStudentUid,
      linkedStudentCode: currentUser.linkedStudentCode,
    });

    const unsubDir = subscribeChatDirectory((profiles) => setChatDirectory(profiles));
    const unsubThreads = subscribeMyDirectThreads(currentUser.uid, (threads) =>
      setDirectThreads(threads)
    );
    return () => {
      unsubDir();
      unsubThreads();
    };
  }, [
    currentUser?.uid,
    currentUser?.displayName,
    currentUser?.role,
    currentUser?.accountCode,
    currentUser?.studentCode,
    currentUser?.avatarId,
    currentUser?.teacherUid,
    currentUser?.classId,
    currentUser?.linkedStudentUid,
    currentUser?.linkedStudentCode,
  ]);

  const mergedChatDirectory = useMemo<ChatParticipantProfile[]>(() => {
    const map = new Map<string, ChatParticipantProfile>();
    for (const p of chatDirectory) {
      map.set(p.uid, p);
    }
    for (const u of usersList) {
      if (!u.uid) continue;
      map.set(u.uid, {
        uid: u.uid,
        fullName: u.displayName,
        role: u.role,
        accountCode: u.accountCode || u.studentCode || '',
        avatarId: u.avatarId,
        teacherUid: u.teacherUid,
        classId: u.classId,
        linkedStudentUid: u.linkedStudentUid,
        linkedStudentCode: u.linkedStudentCode,
      });
    }
    for (const cls of classesList) {
      const tUid = cls.teacherUid || cls.teacherId;
      if (tUid && !map.has(tUid)) {
        map.set(tUid, {
          uid: tUid,
          fullName: cls.teacherName || 'Giáo viên phụ trách',
          role: 'teacher',
          accountCode: cls.classCode || 'GV',
        });
      }
    }
    if (linkedChild?.uid) {
      map.set(linkedChild.uid, {
        uid: linkedChild.uid,
        fullName: linkedChild.displayName,
        role: linkedChild.role,
        accountCode: linkedChild.accountCode || linkedChild.studentCode || '',
        avatarId: linkedChild.avatarId,
        teacherUid: linkedChild.teacherUid,
        classId: linkedChild.classId,
      });
    }
    if (currentUser?.uid) {
      map.set(currentUser.uid, {
        uid: currentUser.uid,
        fullName: currentUser.displayName,
        role: currentUser.role,
        accountCode: currentUser.accountCode || currentUser.studentCode || '',
        avatarId: currentUser.avatarId,
        teacherUid: currentUser.teacherUid,
        classId: currentUser.classId,
        linkedStudentUid: currentUser.linkedStudentUid,
        linkedStudentCode: currentUser.linkedStudentCode,
      });
    }
    return Array.from(map.values());
  }, [chatDirectory, usersList, linkedChild, currentUser]);

  const unreadMessagesCount = useMemo(
    () => (currentUser?.uid ? countUnreadThreads(directThreads, currentUser.uid) : 0),
    [directThreads, currentUser?.uid]
  );

  const allQuestionsMap = useMemo(() => {
    const map = new Map<string, Question>();
    for (const exam of EXAMS) {
      for (const q of exam.questions) map.set(q.id, q);
    }
    for (const q of BLOCKLY_CURRICULUM_QUESTIONS) map.set(q.id, q);
    for (const bundle of Object.values(SUBJECT_CURRICULUM_BUNDLES)) {
      for (const qList of Object.values(bundle.chapterQuestionsMap)) {
        for (const q of qList) map.set(q.id, q);
      }
    }
    for (const q of generatedQuestions) map.set(q.id, q);
    for (const q of teacherCustomQuestions) map.set(q.id, q);
    for (const asgn of assignedExams) {
      for (const q of asgn.customQuestions ?? []) map.set(q.id, q);
    }
    for (const q of activeSession?.customQuestions ?? []) map.set(q.id, q);
    return map;
  }, [generatedQuestions, teacherCustomQuestions, assignedExams, activeSession]);

  const isStaff =
    currentUser?.role === 'superadmin' || currentUser?.role === 'teacher';

  const allowedSubjects = useMemo<CourseSubject[]>(() => {
    if (!currentUser) return ['blockly'];
    if (currentUser.role === 'superadmin') return [...SUBJECT_ORDER];
    return currentUser.allowedSubjects && currentUser.allowedSubjects.length > 0
      ? currentUser.allowedSubjects
      : ['blockly'];
  }, [currentUser]);

  const syncRoute = useCallback(
    (view: RoutedAppView, role?: UserAccountDoc['role']) => {
      const targetPath = getPathForAppView(view, role ?? null);
      if (window.location.pathname !== targetPath) {
        window.history.pushState({}, '', targetPath);
      }
    },
    []
  );

  const loadRoleData = useCallback(
    async (user: UserAccountDoc, forceRefresh = false) => {
      setRefreshing(true);
      try {
        void fetchAppFeatureSettings(forceRefresh).then(setFeatureSettings);
        if (user.role === 'parent') {
          const childUids = resolveLinkedStudentUids(user);
          const children = await fetchLinkedStudentsForParent(childUids);
          setLinkedChildren(children);
          const activeChild = children[0] ?? null;
          setLinkedChild(activeChild);
          const targetClassId = activeChild?.classId || user.classId;
          const [cls, childAttempts, childKudos, childReviews] = await Promise.all([
            fetchClassesForActor({
              role: 'parent',
              actorUid: user.uid,
              studentClassId: targetClassId,
              forceRefresh,
            }),
            activeChild
              ? fetchStudentAttempts(activeChild.uid, forceRefresh)
              : Promise.resolve([]),
            activeChild
              ? fetchStudentKudos(activeChild.uid, forceRefresh)
              : Promise.resolve([]),
            activeChild
              ? fetchAttemptReviewsForStudent(activeChild.uid, forceRefresh)
              : Promise.resolve([]),
          ]);
          setClassesList(cls);
          setAttempts(childAttempts);
          setStudentKudos(childKudos);
          setAttemptReviews(childReviews);
          setUsersList([]);
          setKnowledgeResources([]);
          setLearningRoadmaps([]);
          setTeacherCustomQuestions([]);
          setQuestionReports([]);
          return;
        }

        if (user.role === 'superadmin' || user.role === 'teacher') {
          const [uRes, cRes, aRes, kRes, rRes, vRes, tqRes, qrRes, dqRes] = await Promise.allSettled([
            fetchUsersForActor({
              role: user.role,
              actorUid: user.uid,
              forceRefresh,
            }),
            fetchClassesForActor({
              role: user.role,
              actorUid: user.uid,
              forceRefresh,
            }),
            fetchAssignedExamsForUser({
              role: user.role,
              teacherId: user.uid,
              authUid: user.uid,
              forceRefresh,
            }),
            fetchKnowledgeResourcesForUser({
              role: user.role,
              teacherId: user.uid,
              forceRefresh,
            }),
            fetchLearningRoadmapsForUser({
              role: user.role,
              teacherId: user.uid,
              forceRefresh,
            }),
            user.role === 'superadmin'
              ? fetchAppDailyStats(30, forceRefresh)
              : Promise.resolve([]),
            fetchTeacherCustomQuestions({
              role: user.role,
              actorUid: user.uid,
              forceRefresh,
            }),
            fetchQuestionReports({
              role: user.role,
              actorUid: user.uid,
              forceRefresh,
            }),
            fetchDocQuizzesForActor({
              role: user.role,
              actorUid: user.uid,
              forceRefresh,
            }),
          ]);
          if (uRes.status === 'fulfilled') setUsersList(uRes.value);
          if (cRes.status === 'fulfilled') setClassesList(cRes.value);
          if (aRes.status === 'fulfilled') setAssignedExams(aRes.value);
          if (kRes.status === 'fulfilled') setKnowledgeResources(kRes.value);
          if (rRes.status === 'fulfilled') setLearningRoadmaps(rRes.value);
          if (vRes.status === 'fulfilled') setDailyVisitStats(vRes.value);
          if (tqRes.status === 'fulfilled') setTeacherCustomQuestions(tqRes.value);
          if (qrRes.status === 'fulfilled') setQuestionReports(qrRes.value);
          if (dqRes.status === 'fulfilled') setDocQuizzes(dqRes.value);
          setAttempts([]);
          return;
        }

        // Student
        const [cls, cloudAttempts, cloudSession, kRes, roadmaps, stuReports, myKudos, myReviews, stuDocQuizzes] = await Promise.all([
          fetchClassesForActor({
            role: 'student',
            actorUid: user.uid,
            studentClassId: user.classId,
            forceRefresh,
          }),
          fetchStudentAttempts(user.uid, forceRefresh),
          loadActiveExamSessionFromCloud(user.uid),
          fetchKnowledgeResourcesForUser({
            role: 'student',
            studentClassId: user.classId,
            studentAccountId: user.uid,
            forceRefresh,
          }),
          fetchLearningRoadmapsForUser({
            role: 'student',
            studentClassId: user.classId,
            studentAccountId: user.uid,
            forceRefresh,
          }),
          fetchQuestionReports({
            role: 'student',
            actorUid: user.uid,
            forceRefresh,
          }),
          fetchStudentKudos(user.uid, forceRefresh),
          fetchAttemptReviewsForStudent(user.uid, forceRefresh),
          fetchDocQuizzesForActor({
            role: 'student',
            actorUid: user.uid,
            studentClassId: user.classId,
            forceRefresh,
          }),
        ]);
        setClassesList(cls);
        setStudentKudos(myKudos);
        setAttemptReviews(myReviews);
        setDocQuizzes(stuDocQuizzes);
        const merged = mergeCloudAndBackupAttempts(
          cloudAttempts,
          loadLocalAttemptBackups(user.uid)
        );
        setAttempts(merged);
        setKnowledgeResources(kRes);
        setLearningRoadmaps(roadmaps);
        setQuestionReports(stuReports);
        setTeacherCustomQuestions([]);
        setUsersList([]);

        const localRaw = localStorage.getItem(`${LOCAL_SESSION_PREFIX}${user.uid}`);
        if (localRaw) {
          try {
            setActiveSession(JSON.parse(localRaw) as ActiveExamSession);
          } catch {
            setActiveSession(cloudSession);
          }
        } else if (cloudSession) {
          setActiveSession(cloudSession);
        }
      } catch (err) {
        reportSoftFirestoreReadError(err, `users/${user.uid}`);
      } finally {
        setRefreshing(false);
      }
    },
    []
  );

  const handleOpenStudyDoc = useCallback(
    (url: string, title: string, page?: number, subject?: CourseSubject) => {
      setStudyDocModal({
        url,
        title,
        page,
        subject: subject ?? selectedSubject,
      });
    },
    [selectedSubject]
  );

  const studentAccessPolicy = useMemo(
    () => resolveStudentAccessPolicy(currentUser),
    [currentUser]
  );

  const getCommonDocAccess = useCallback(
    (subject: CourseSubject): StudyDocAccessDecision => {
      if (!currentUser) {
        return evaluateCommonStudyDocAccess({
          role: 'student',
          isGuest: true,
          subject,
        });
      }
      if (studentAccessPolicy.isTrial) {
        return {
          allowed: false,
          reason: 'requires_course_or_coins',
          expiresAt: null,
          remainingMs: null,
          isTimedAccess: false,
          labelVi: 'Khóa PDF gốc ở chế độ trải nghiệm — Xếp lớp để mở khóa toàn bộ tài liệu',
        };
      }
      if (currentUser.role === 'parent' && allowedSubjects.includes(subject)) {
        return {
          allowed: true,
          reason: 'course_purchased',
          expiresAt: null,
          remainingMs: null,
          isTimedAccess: false,
          labelVi: 'Tài liệu theo môn học của con',
        };
      }
      const userClass = classesList.find((c) => c.id === currentUser.classId);
      return evaluateCommonStudyDocAccess({
        role: currentUser.role,
        isGuest: false,
        subject,
        unlockedSubjects: allowedSubjects,
        classSubject: userClass?.subject,
      });
    },
    [allowedSubjects, classesList, currentUser, studentAccessPolicy.isTrial]
  );

  // Auth & Role Data Loading
  const isSigningInRef = useRef(false);

  const activateAuthenticatedProfile = useCallback(
    async (profile: UserAccountDoc) => {
      setCurrentUser(profile);
      setAuthError(null);
      setSelectedSubject(profile.preferredSubject ?? profile.allowedSubjects?.[0] ?? 'blockly');
      if (profile.role === 'student') {
        const mergedWallet = mergeStudentWallets(
          profile.virtualWallet,
          loadStudentRewardWallet(profile.uid)
        );
        setStudentWallet(mergedWallet);
        // Backfill local-only purchases to Firestore seamlessly if cloud was empty
        if (
          (!profile.virtualWallet || profile.virtualWallet.ownedIds.length === 0) &&
          mergedWallet.ownedIds.length > 0
        ) {
          void saveOwnVirtualWallet(profile.uid, mergedWallet);
        }
      } else {
        setStudentWallet(EMPTY_VIRTUAL_WALLET);
      }
      if (profile.role === 'parent') {
        setParentReminderPref(
          profile.parentReminderPref
            ? sanitizeParentReminderPref(profile.parentReminderPref)
            : DEFAULT_PARENT_REMINDER_PREF
        );
      }

      const canAdmin = profile.role === 'superadmin' || profile.role === 'teacher';
      const normalizedPath = normalizePathname(window.location.pathname);
      const resolved = resolveAuthorizedViewFromPath(normalizedPath, canAdmin);
      const isRootOrAuthPath =
        normalizedPath === '/' || normalizedPath === '/login' || normalizedPath === '/register';
      let initialTab: AppTab = isRootOrAuthPath
        ? getDefaultTabForRole(profile.role)
        : resolved.tab;
      if (profile.role === 'teacher' && initialTab === 'admin') {
        initialTab = 'teacher_classes';
      }
      if (profile.role === 'parent' && initialTab === 'dashboard') {
        initialTab = 'parent_overview';
      }
      if (profile.role === 'student' && initialTab === 'dashboard') {
        initialTab = 'home';
      }
      setActiveTab(initialTab);
      syncRoute(initialTab, profile.role);

      await loadRoleData(profile, false);
      void recordAppSessionVisit(profile);
      setAuthLoading(false);
    },
    [loadRoleData, syncRoute]
  );

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        if (isSigningInRef.current) return;
        setCurrentUser(null);
        setUsersList([]);
        setClassesList([]);
        setAttempts([]);
        setAssignedExams([]);
        setActiveSession(null);
        setIsInExam(false);
        setInspectedAttempt(null);
        setAuthLoading(false);
        return;
      }

      if (isSigningInRef.current) {
        return;
      }

      const result = await loadCurrentUserAccountResult(fbUser.uid, fbUser);
      if (result.status !== 'ok') {
        await signOutCurrentUser().catch(() => {});
        setCurrentUser(null);
        setAuthError(
          result.status === 'rejected'
            ? result.errorVi
            : 'Không thể kết nối máy chủ để tải hồ sơ tài khoản. Vui lòng thử lại.'
        );
        setAuthLoading(false);
        return;
      }

      await activateAuthenticatedProfile(result.userDoc);
    });

    return () => unsub();
  }, [activateAuthenticatedProfile]);

  // ONLY realtime listener: assigned exams for student's / parent child's class
  useEffect(() => {
    if (!currentUser) return;
    if (currentUser.role !== 'student' && currentUser.role !== 'parent') return;
    const targetClassId =
      currentUser.role === 'parent'
        ? linkedChild?.classId || currentUser.classId
        : currentUser.classId;
    return subscribeAssignedExamsForClass(targetClassId, setAssignedExams);
  }, [currentUser, linkedChild?.classId]);

  // Browser back/forward sync
  useEffect(() => {
    const onPopState = () => {
      if (!currentUser || isInExam) return;
      const canAdmin = currentUser.role === 'superadmin' || currentUser.role === 'teacher';
      const resolved = resolveAuthorizedViewFromPath(window.location.pathname, canAdmin);
      setActiveTab(resolved.tab);
      setInspectedAttempt(null);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [currentUser, isInExam]);

  const handleAccountSignIn = async (code: string, password: string) => {
    isSigningInRef.current = true;
    setAuthBusy(true);
    setAuthError(null);
    setAuthNotice(null);
    try {
      const res = await signInWithAccountCodeAndPassword(code, password);
      if (!res.ok) {
        setAuthError(res.errorVi);
        return;
      }
      await activateAuthenticatedProfile(res.userDoc);
    } finally {
      isSigningInRef.current = false;
      setAuthBusy(false);
    }
  };

  const handleSelectChildForParent = async (childUid: string) => {
    if (!currentUser || currentUser.role !== 'parent') return;
    const nextChild = linkedChildren.find((c) => c.uid === childUid) ?? null;
    if (!nextChild) return;
    setLinkedChild(nextChild);
    setRefreshing(true);
    try {
      const [cls, childAttempts, childKudos, childReviews] = await Promise.all([
        fetchClassesForActor({
          role: 'parent',
          actorUid: currentUser.uid,
          studentClassId: nextChild.classId || currentUser.classId,
          forceRefresh: false,
        }),
        fetchStudentAttempts(nextChild.uid, false),
        fetchStudentKudos(nextChild.uid, false),
        fetchAttemptReviewsForStudent(nextChild.uid, false),
      ]);
      setClassesList(cls);
      setAttempts(childAttempts);
      setStudentKudos(childKudos);
      setAttemptReviews(childReviews);
    } finally {
      setRefreshing(false);
    }
  };

  const handleSignOut = async () => {
    await signOutCurrentUser();
    setAuthNotice('Đã đăng xuất.');
    syncRoute('dashboard');
  };

  const handleSelectTab = (tab: AppTab) => {
    if (isInExam) return;
    setInspectedAttempt(null);
    setActiveTab(tab);
    syncRoute(tab, currentUser?.role);
  };

  // Exam launchers
  const persistSession = (session: ActiveExamSession | null) => {
    if (!currentUser) return;
    const key = `${LOCAL_SESSION_PREFIX}${currentUser.uid}`;
    if (session) {
      localStorage.setItem(key, JSON.stringify(session));
      void saveActiveExamSessionToCloud(currentUser.uid, session);
    } else {
      localStorage.removeItem(key);
      void clearActiveExamSessionFromCloud(currentUser.uid);
    }
  };

  const handleStartExam = (examId: number, mode: ExamMode) => {
    const paper = EXAMS.find((e) => e.id === examId);
    if (!paper) return;
    if (studentAccessPolicy.isTrial) {
      const sameSubjectExams = EXAMS.filter((e) => e.subject === paper.subject);
      const idx = sameSubjectExams.findIndex((e) => e.id === paper.id);
      if (!isExamUnlockedForPolicy(idx, studentAccessPolicy)) {
        return;
      }
    }
    const totalSeconds = mode === 'mock' ? paper.durationMinutes * 60 : null;
    const session: ActiveExamSession = {
      examId: paper.id,
      examTitle: paper.title,
      mode,
      questionIds: paper.questions.map((q) => q.id),
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: new Date().toISOString(),
      remainingSeconds: totalSeconds,
      totalLimitSeconds: totalSeconds,
    };
    setCustomExamMeta(null);
    setActiveSession(session);
    persistSession(session);
    setInspectedAttempt(null);
    setIsInExam(true);
    syncRoute('exam', currentUser?.role);
  };

  const syncOfflineQueueForUser = useCallback(async (uid: string) => {
    const queue = loadPendingSubmissions(uid);
    setPendingSyncCount(queue.length);
    if (queue.length === 0) return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const res = await syncPendingExamSubmissions(uid, saveContestSubmission);
    setPendingSyncCount(res.remaining);
  }, []);

  useEffect(() => {
    const uid = currentUser?.uid;
    if (!uid) {
      setPendingSyncCount(0);
      return;
    }
    void syncOfflineQueueForUser(uid);
    const onOnline = () => {
      void syncOfflineQueueForUser(uid);
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [currentUser?.uid, syncOfflineQueueForUser]);

  const handleStartAssignedExam = (assignment: AssignedExamRecord, mode: ExamMode) => {
    if (assignment.examMode === 'official_exam' && assignment.examId) {
      const paper = EXAMS.find((e) => e.id === assignment.examId);
      if (!paper) return;
      const durationMin =
        assignment.isContest && assignment.contestDurationMinutes
          ? assignment.contestDurationMinutes
          : paper.durationMinutes;
      const totalSeconds = mode === 'mock' ? durationMin * 60 : null;
      const session: ActiveExamSession = {
        examId: paper.id,
        examTitle: assignment.isContest ? `[Đấu trường] ${assignment.title}` : assignment.title,
        mode,
        questionIds: paper.questions.map((q) => q.id),
        currentIndex: 0,
        answers: {},
        checkedInPractice: {},
        flaggedIds: [],
        startedAt: new Date().toISOString(),
        remainingSeconds: totalSeconds,
        totalLimitSeconds: totalSeconds,
        assignmentId: assignment.id,
        isContest: assignment.isContest,
        contestCode: assignment.contestCode ?? undefined,
        contestEndAt: assignment.contestEndAt ?? undefined,
        antiTabSwitch: assignment.antiTabSwitch || assignment.isContest,
        tabSwitchCount: 0,
        tabSwitchEvents: [],
      };
      setCustomExamMeta(null);
      setActiveSession(session);
      persistSession(session);
      setInspectedAttempt(null);
      setIsInExam(true);
      syncRoute('exam', currentUser?.role);
      return;
    }

    const customById = new Map((assignment.customQuestions ?? []).map((q) => [q.id, q]));
    const qIds = assignment.questionIds.filter(
      (id) => allQuestionsMap.has(id) || customById.has(id)
    );
    if (qIds.length === 0) return;
    const durationMin =
      assignment.isContest && assignment.contestDurationMinutes
        ? assignment.contestDurationMinutes
        : Math.max(15, qIds.length * 2);
    const totalSeconds = mode === 'mock' ? durationMin * 60 : null;
    const session: ActiveExamSession = {
      examId: 'weak_drill',
      examTitle: assignment.isContest ? `[Đấu trường] ${assignment.title}` : assignment.title,
      mode,
      questionIds: qIds,
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: new Date().toISOString(),
      remainingSeconds: totalSeconds,
      totalLimitSeconds: totalSeconds,
      assignmentId: assignment.id,
      isContest: assignment.isContest,
      contestCode: assignment.contestCode ?? undefined,
      contestEndAt: assignment.contestEndAt ?? undefined,
      antiTabSwitch: assignment.antiTabSwitch || assignment.isContest,
      tabSwitchCount: 0,
      tabSwitchEvents: [],
      customQuestions: assignment.customQuestions,
    };
    setCustomExamMeta({
      title: session.examTitle,
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: qIds.length,
      roundType: 'preliminary',
      maxScore: qIds.length * 3,
      durationMinutes: durationMin,
    });
    setActiveSession(session);
    persistSession(session);
    setInspectedAttempt(null);
    setIsInExam(true);
    syncRoute('exam', currentUser?.role);
  };

  const handleStartWeakDrill = (rec: SmartRecommendation) => {
    const qIds = rec.suggestedQuestionIds.filter((id) => allQuestionsMap.has(id));
    if (qIds.length === 0) return;
    const session: ActiveExamSession = {
      examId: 'weak_drill',
      examTitle: `Luyện chuyên đề: ${rec.label}`,
      mode: 'practice',
      questionIds: qIds,
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: new Date().toISOString(),
      remainingSeconds: null,
      totalLimitSeconds: null,
    };
    setCustomExamMeta({
      title: session.examTitle,
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: qIds.length,
      roundType: 'preliminary',
      maxScore: qIds.length * 3,
      durationMinutes: 30,
    });
    setActiveSession(session);
    persistSession(session);
    setInspectedAttempt(null);
    setIsInExam(true);
    syncRoute('exam', currentUser?.role);
  };

  const handleStartCustomExam = (payload: CustomExamLaunchPayload) => {
    if (payload.persistGenerated && payload.questions.length > 0) {
      const updated = persistGeneratedQuestions(payload.questions);
      setGeneratedQuestions(updated);
    }
    const qIds = payload.questions.map((q) => q.id);
    const totalSeconds =
      payload.mode === 'mock' ? payload.scoringConfig.durationMinutes * 60 : null;
    const session: ActiveExamSession = {
      examId: 'weak_drill',
      examTitle: payload.title,
      mode: payload.mode,
      questionIds: qIds,
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: new Date().toISOString(),
      remainingSeconds: totalSeconds,
      totalLimitSeconds: totalSeconds,
    };
    setCustomExamMeta({
      title: payload.title,
      correctPoints: payload.scoringConfig.correctPoints,
      wrongPenalty: payload.scoringConfig.wrongPenalty,
      basePoints: payload.scoringConfig.basePoints,
      roundType: payload.scoringConfig.roundType,
      maxScore: payload.scoringConfig.maxScore,
      durationMinutes: payload.scoringConfig.durationMinutes,
    });
    setActiveSession(session);
    persistSession(session);
    setInspectedAttempt(null);
    setIsInExam(true);
    syncRoute('exam', currentUser?.role);
  };

  const handleDrillMistakes = (questionIds: string[], label: string) => {
    const valid = questionIds.filter((id) => allQuestionsMap.has(id));
    if (valid.length === 0) return;
    const session: ActiveExamSession = {
      examId: 'weak_drill',
      examTitle: label,
      mode: 'practice',
      questionIds: valid,
      currentIndex: 0,
      answers: {},
      checkedInPractice: {},
      flaggedIds: [],
      startedAt: new Date().toISOString(),
      remainingSeconds: null,
      totalLimitSeconds: null,
    };
    setCustomExamMeta({
      title: label,
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: valid.length,
      roundType: 'preliminary',
      maxScore: valid.length * 3,
      durationMinutes: 30,
    });
    setActiveSession(session);
    persistSession(session);
    setInspectedAttempt(null);
    setIsInExam(true);
    syncRoute('exam', currentUser?.role);
  };

  const activeExamQuestions = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.questionIds
      .map((id) => allQuestionsMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeSession, allQuestionsMap]);

  const activeScoringConfig = useMemo(() => {
    if (activeSession && typeof activeSession.examId === 'number') {
      const paper = EXAMS.find((e) => e.id === activeSession.examId);
      if (paper) {
        return {
          correctPoints: paper.correctPoints,
          wrongPenalty: paper.wrongPenalty,
          basePoints: paper.basePoints,
          roundType: paper.roundType,
          maxScore: paper.maxScore,
        };
      }
    }
    if (customExamMeta) {
      return {
        correctPoints: customExamMeta.correctPoints,
        wrongPenalty: customExamMeta.wrongPenalty,
        basePoints: customExamMeta.basePoints,
        roundType: customExamMeta.roundType,
        maxScore: customExamMeta.maxScore,
      };
    }
    const len = activeExamQuestions.length || 16;
    return {
      correctPoints: 2,
      wrongPenalty: 1,
      basePoints: len,
      roundType: 'preliminary' as const,
      maxScore: len * 3,
    };
  }, [activeSession, customExamMeta, activeExamQuestions.length]);

  const handleSubmitExam = (finalSession: ActiveExamSession, timedOut: boolean) => {
    if (!currentUser) return;
    const qs = finalSession.questionIds
      .map((id) => allQuestionsMap.get(id))
      .filter((q): q is Question => Boolean(q));
    const score = calculateHkicoScore(qs, finalSession.answers, activeScoringConfig);
    const answers = buildAnswerRecords(qs, finalSession.answers);
    const completedAt = new Date().toISOString();
    const durationSeconds = Math.max(
      1,
      Math.round((Date.now() - new Date(finalSession.startedAt).getTime()) / 1000)
    );

    const attempt: ExamAttempt = {
      id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      examId: finalSession.examId,
      examTitle: finalSession.examTitle,
      mode: finalSession.mode,
      studentName: currentUser.displayName,
      studentSchool: currentUser.school,
      startedAt: finalSession.startedAt,
      completedAt,
      durationSeconds,
      timeLimitSeconds: finalSession.totalLimitSeconds,
      timedOut,
      tabSwitchCount: finalSession.tabSwitchCount ?? 0,
      tabSwitchEvents: finalSession.tabSwitchEvents,
      assignmentId: finalSession.assignmentId,
      contestCode: finalSession.contestCode,
      score,
      answers,
    };

    const contestSubmission:
      | { assignmentId: string; entry: ContestSubmissionEntry }
      | undefined =
      finalSession.isContest && finalSession.assignmentId
        ? {
            assignmentId: finalSession.assignmentId,
            entry: {
              studentUid: currentUser.uid,
              studentCode: currentUser.accountCode || currentUser.studentCode,
              studentName: currentUser.displayName,
              finalScore: score.finalScore,
              maxScore: score.maxScore,
              accuracyPercent: score.accuracyPercent,
              durationSeconds,
              tabSwitchCount: finalSession.tabSwitchCount ?? 0,
              submittedAt: completedAt,
            },
          }
        : undefined;

    setAttempts((prev) => [attempt, ...prev]);
    saveLocalAttemptBackup(currentUser.uid, attempt);
    enqueuePendingSubmission(currentUser.uid, {
      attempt,
      contestSubmission,
      queuedAt: completedAt,
    });
    setPendingSyncCount(loadPendingSubmissions(currentUser.uid).length);
    void syncOfflineQueueForUser(currentUser.uid);

    setActiveSession(null);
    persistSession(null);
    setIsInExam(false);
    setInspectedAttempt(attempt);
    syncRoute('result', currentUser.role);
  };

  const openAiExplainForQuestion = (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => {
    const modePromptMap = {
      why_wrong: `Vì sao đáp án ${payload.selectedOption ?? 'bỏ trống'} chưa đúng và cách làm câu này?`,
      step_by_step: 'Giải thích từng bước chi tiết cách giải câu này.',
      similar_example: 'Cho 1 ví dụ ngắn tương tự câu này để ôn tập.',
      explain_more: 'Giải thích dễ hiểu thêm về câu hỏi này.',
    };
    const qSubject =
      typeof payload.question.examId === 'number'
        ? getSubjectByExamId(payload.question.examId)
        : selectedSubject;

    setAiExplainContext({
      question: payload.question,
      examTitle: inspectedAttempt?.examTitle || activeSession?.examTitle || 'Đề HKICO',
      selectedOption: payload.selectedOption,
      subject: qSubject,
      initialPrompt: modePromptMap[payload.askMode ?? 'why_wrong'],
    });
    setAiExplainOpen(true);
  };

  const completedQuestionIds = useMemo(() => {
    const ids = new Set<string>();
    for (const att of attempts) {
      for (const ans of att.answers) ids.add(ans.questionId);
    }
    if (inspectedAttempt) {
      for (const ans of inspectedAttempt.answers) ids.add(ans.questionId);
    }
    return Array.from(ids);
  }, [attempts, inspectedAttempt]);

  const completedAnswersMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const att of attempts) {
      for (const ans of att.answers) {
        if (ans.selectedOption) map[ans.questionId] = ans.selectedOption;
      }
    }
    return map;
  }, [attempts]);

  const flaggedQuestionIds = useMemo(() => {
    const set = new Set<string>();
    for (const r of questionReports) {
      if (r.status === 'open' && r.kind === 'question_error') {
        set.add(r.questionId);
      }
    }
    for (const q of teacherCustomQuestions) {
      if (q.isFlaggedError) set.add(q.id);
    }
    return set;
  }, [questionReports, teacherCustomQuestions]);

  const spacedReviewSummary = useMemo(
    () =>
      buildSpacedReviewSummary({
        attempts,
        availableQuestionIds: new Set(allQuestionsMap.keys()),
        flaggedQuestionIds: flaggedQuestionIds,
        maxDaily: 10,
      }),
    [attempts, allQuestionsMap, flaggedQuestionIds]
  );

  const handleStartSpacedReview = () => {
    const ids = spacedReviewSummary.dueItems.map((i) => i.questionId);
    if (ids.length === 0) return;
    handleDrillMistakes(ids, 'Ôn câu sai đến hạn (1–3–7 ngày)');
  };

  if (
    typeof window !== 'undefined' &&
    normalizePathname(window.location.pathname) === '/v2/styleguide'
  ) {
    return (
      <Suspense fallback={<LazyViewFallback />}>
        <V2StyleguideView
          onBack={() => {
            window.history.replaceState({}, '', '/');
            window.location.reload();
          }}
        />
      </Suspense>
    );
  }

  if (authLoading || !currentUser) {
    return (
      <AuthGateView
        onAccountSignIn={handleAccountSignIn}
        authBusy={authBusy}
        authError={authError}
        authNotice={authNotice}
        isLoadingSession={authLoading}
      />
    );
  }

  const profileObj: StudentProfile = {
    name: currentUser.displayName,
    phone: currentUser.phone,
    school: currentUser.school,
    grade: currentUser.grade,
    gradeBaseYear: currentUser.gradeBaseYear,
    targetAward: currentUser.targetAward,
    avatarId: currentUser.avatarId,
    email: currentUser.email,
    contactEmail: currentUser.contactEmail,
    accountCode: currentUser.accountCode,
    studentCode: currentUser.studentCode,
    classId: currentUser.classId,
    classCode: currentUser.classCode,
    teacherUid: currentUser.teacherUid,
    preferredSubject: currentUser.preferredSubject,
    allowedSubjects,
    role: currentUser.role,
    status: currentUser.status,
  };

  const myClass = classesList.find((c) => c.id === currentUser.classId) ?? classesList[0] ?? null;

  const workspaceTheme = resolveWorkspaceTheme({
    grade: currentUser.grade,
    subject: selectedSubject,
    role: currentUser.role,
  });

  const equippedTitleItem =
    currentUser.role === 'student' && studentWallet.equippedTitleId
      ? VIRTUAL_REWARD_ITEMS.find((i) => i.id === studentWallet.equippedTitleId) ?? null
      : null;
  const equippedTitleLabel = equippedTitleItem ? equippedTitleItem.name : null;
  const hasMobileBottomBar =
    !isInExam && (currentUser.role === 'student' || currentUser.role === 'parent');

  return (
    <div
      data-hkico-group={workspaceTheme.group}
      data-hkico-density={workspaceTheme.density}
      className={`min-h-screen bg-[#F8FAFC] text-slate-900 ${
        isInExam ? 'flex flex-col' : 'flex flex-col lg:flex-row'
      }`}
    >
      <TopNav
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isInExam={isInExam}
        isAdmin={isStaff}
        role={currentUser.role}
        userLabel={currentUser.displayName}
        accountCode={currentUser.accountCode}
        avatarId={currentUser.avatarId}
        workspaceTheme={workspaceTheme}
        spacedReviewDueCount={
          featureSettings.spacedReviewEnabled ? spacedReviewSummary.dueItems.length : 0
        }
        assignedCount={assignedExams.filter((a) => a.status === 'active').length}
        unreadMessagesCount={unreadMessagesCount}
        equippedFrameId={currentUser.role === 'student' ? studentWallet.equippedFrameId : null}
        equippedTitleName={equippedTitleLabel}
        onSignOut={() => void handleSignOut()}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {healthAlert && (
          <div className="mx-auto w-full max-w-6xl px-4 pt-3">
            <div className="flex items-center justify-between gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-xs text-amber-900">
              <span className="inline-flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                {healthAlert.messageVi}
              </span>
              <button
                type="button"
                onClick={() => setHealthAlert(null)}
                className="cursor-pointer opacity-70 hover:opacity-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}

        <main
          className={`flex-1 ${
            activeTab === 'messages'
              ? hasMobileBottomBar
                ? 'pb-20 md:pb-2'
                : 'pb-2'
              : hasMobileBottomBar
              ? 'pb-24 md:pb-12'
              : 'pb-12'
          }`}
        >
        <Suspense fallback={<LazyViewFallback />}>
        {isInExam && activeSession && activeExamQuestions.length > 0 ? (
          <ExamWorkspace
            session={activeSession}
            questions={activeExamQuestions}
            scoringConfig={activeScoringConfig}
            onUpdateSession={(updated) => {
              setActiveSession(updated);
              persistSession(updated);
            }}
            onSubmitExam={handleSubmitExam}
            onExitToDashboard={() => {
              setIsInExam(false);
              const fallbackTab = getDefaultTabForRole(currentUser.role);
              setActiveTab(fallbackTab);
              syncRoute(fallbackTab, currentUser.role);
            }}
            onAskChatbotAboutQuestion={openAiExplainForQuestion}
          />
        ) : inspectedAttempt ? (
          <ResultAnalysisView
            attempt={inspectedAttempt}
            questionsMap={allQuestionsMap}
            onBackToDashboard={() => {
              setInspectedAttempt(null);
              syncRoute(activeTab, currentUser.role);
            }}
            onRetryExam={() => {
              if (typeof inspectedAttempt.examId === 'number') {
                handleStartExam(inspectedAttempt.examId, inspectedAttempt.mode);
              } else {
                const qIds = inspectedAttempt.answers.map((a) => a.questionId);
                handleDrillMistakes(qIds, inspectedAttempt.examTitle);
              }
            }}
            onDrillMistakes={handleDrillMistakes}
            onReportQuestionError={
              featureSettings.questionReportEnabled
                ? async ({ question, examTitle, reason }) => {
                    const res = await submitQuestionReport({
                      kind: 'question_error',
                      questionId: question.id,
                      examTitle,
                      subject:
                        typeof question.examId === 'number'
                          ? getSubjectByExamId(question.examId)
                          : selectedSubject,
                      reason,
                      reporterUid: currentUser.uid,
                      reporterName: currentUser.displayName,
                      reporterRole: currentUser.role,
                      classId: currentUser.classId,
                    });
                    if (res.ok) {
                      const updated = await fetchQuestionReports({
                        role: currentUser.role,
                        actorUid: currentUser.uid,
                        forceRefresh: true,
                      });
                      setQuestionReports(updated);
                    }
                    return res;
                  }
                : undefined
            }
            onAskChatbotAboutQuestion={openAiExplainForQuestion}
            onAskChatbotAboutExamMistakes={(att) => {
              const firstWrong = att.answers.find((a) => !a.isCorrect);
              const q = firstWrong ? allQuestionsMap.get(firstWrong.questionId) : undefined;
              if (q && firstWrong) {
                openAiExplainForQuestion({
                  question: q,
                  selectedOption: firstWrong.selectedOption,
                  askMode: 'why_wrong',
                });
              }
            }}
          />
        ) : (activeTab === 'admin' ||
            activeTab === 'teacher_classes' ||
            activeTab === 'teacher_assignments') &&
          isStaff ? (
          <AdminView
            currentUser={currentUser}
            users={usersList}
            classes={classesList}
            exams={EXAMS}
            assignedExams={assignedExams}
            customQuestions={teacherCustomQuestions}
            dailyVisitStats={dailyVisitStats}
            featureSettings={featureSettings}
            onFeatureSettingsChange={setFeatureSettings}
            questionReports={questionReports}
            forcedSection={
              currentUser.role === 'teacher'
                ? activeTab === 'teacher_assignments'
                  ? 'assignments_only'
                  : 'classes_hub'
                : undefined
            }
            onRefreshReports={async () => {
              const rows = await fetchQuestionReports({
                role: currentUser.role,
                actorUid: currentUser.uid,
                forceRefresh: true,
              });
              setQuestionReports(rows);
            }}
            onCurrentUserUpdated={(updated) => setCurrentUser(updated)}
            onRefreshAll={async () => {
              await loadRoleData(currentUser, true);
              if (auth.currentUser) {
                const fresh = await loadCurrentUserAccountResult(
                  auth.currentUser.uid,
                  auth.currentUser
                );
                if (fresh.status === 'ok') {
                  setCurrentUser(fresh.userDoc);
                }
              }
            }}
            refreshing={refreshing}
          />
        ) : activeTab === 'teacher_grading' && isStaff ? (
          <TeacherGradingPanel
            currentUser={currentUser}
            users={usersList}
            classes={classesList}
            chatDirectory={mergedChatDirectory}
            questionsMap={allQuestionsMap}
            onInspectAttempt={(att) => {
              setInspectedAttempt(att);
              syncRoute('result', currentUser.role);
            }}
            onOpenMessages={() => handleSelectTab('messages')}
          />
        ) : activeTab === 'teacher_reports' && isStaff ? (
          <TeacherReportsPanel
            users={usersList}
            classes={classesList}
            exams={EXAMS}
            questionsMap={allQuestionsMap}
            allowedSubjects={allowedSubjects}
            openReportsCount={questionReports.filter((r) => r.status === 'open').length}
            anonymizeNames={featureSettings.anonymizeContestNames}
            onOpenMessages={() => handleSelectTab('messages')}
          />
        ) : activeTab === 'knowledge' ? (
          <KnowledgeTrainingView
            role={currentUser.role}
            currentUid={currentUser.uid}
            actorId={currentUser.uid}
            actorName={currentUser.displayName}
            selectedSubject={selectedSubject}
            allowedSubjects={allowedSubjects}
            exams={EXAMS}
            attempts={attempts}
            classes={classesList}
            studentAccounts={usersList
              .filter((u) => u.role === 'student')
              .map(userDocToProvisionedStudent)}
            knowledgeResources={knowledgeResources}
            docQuizzes={docQuizzes}
            onDocQuizzesChanged={setDocQuizzes}
            learningRoadmaps={learningRoadmaps}
            onSelectSubject={setSelectedSubject}
            onStartCustomExam={handleStartCustomExam}
            onDrillMistakes={handleDrillMistakes}
            onSubmitCodeToCloud={
              currentUser.role === 'student'
                ? async (payload) => {
                    const res = await saveCodingLabSubmission({
                      studentUid: currentUser.uid,
                      studentName: currentUser.displayName,
                      studentCode: currentUser.accountCode || currentUser.studentCode || '',
                      classId: currentUser.classId || '',
                      teacherUid: currentUser.teacherUid || myClass?.teacherUid || '',
                      ...payload,
                    });
                    return res.ok;
                  }
                : undefined
            }
            questionsMap={allQuestionsMap}
            initialSubTab={knowledgeSubTabHint}
            onOpenStudyDoc={handleOpenStudyDoc}
            getCommonDocAccess={getCommonDocAccess}
            onRefreshData={() => void loadRoleData(currentUser, true)}
            accessPolicy={studentAccessPolicy}
            viewerIdentity={{
              displayName: currentUser.displayName,
              studentCode: currentUser.accountCode,
              email: currentUser.contactEmail || currentUser.email,
            }}
          />
        ) : activeTab === 'messages' ? (
          <div className="px-3 py-3 sm:px-5 sm:py-3.5">
            <MessagesCenterView
              actor={{
                uid: currentUser.uid,
                fullName: currentUser.displayName,
                role: currentUser.role,
                accountCode:
                  currentUser.accountCode || currentUser.studentCode || currentUser.role.toUpperCase(),
                avatarId: currentUser.avatarId,
                teacherUid: currentUser.teacherUid,
                classId: currentUser.classId,
                linkedStudentUid: currentUser.linkedStudentUid,
                linkedStudentCode: currentUser.linkedStudentCode,
              }}
              directoryProfiles={mergedChatDirectory}
              classes={classesList}
              threads={directThreads}
              allowedSubjects={allowedSubjects}
              studentAttempts={attempts}
            />
          </div>
        ) : (activeTab === 'achievements' || activeTab === 'history') &&
          currentUser.role === 'student' ? (
          <StudentAchievementsView
            currentUser={currentUser}
            attempts={attempts}
            exams={EXAMS}
            questionsMap={allQuestionsMap}
            allowedSubjects={allowedSubjects}
            selectedSubject={selectedSubject}
            wallet={studentWallet}
            attemptReviews={attemptReviews}
            onWalletChange={async (next) => {
              setStudentWallet(next);
              await saveOwnVirtualWallet(currentUser.uid, next);
            }}
            onInspectAttempt={(att) => {
              setInspectedAttempt(att);
              syncRoute('result', currentUser.role);
            }}
            onDeleteAttempt={(attId) => {
              setAttempts((prev) => prev.filter((a) => a.id !== attId));
              void deleteStudentAttempt(currentUser.uid, attId);
            }}
            onDrillMistakes={handleDrillMistakes}
            onGoToArena={() => handleSelectTab('arena')}
            onAskChatbotAboutQuestion={openAiExplainForQuestion}
          />
        ) : activeTab === 'journey' && currentUser.role === 'student' ? (
          <StudentJourneyView
            selectedSubject={selectedSubject}
            allowedSubjects={allowedSubjects}
            onSelectSubject={setSelectedSubject}
            grade={currentUser.grade}
            exams={EXAMS}
            attempts={attempts}
            accessPolicy={studentAccessPolicy}
            onOpenSlidesForChapter={() => {
              setKnowledgeSubTabHint('slides');
              handleSelectTab('knowledge');
            }}
            onOpenCodeLabForChapter={() => {
              setKnowledgeSubTabHint('code_lab');
              handleSelectTab('knowledge');
            }}
            onStartChapterDrill={(questions, title) => {
              handleStartCustomExam({
                title,
                mode: 'practice',
                questions,
                scoringConfig: {
                  basePoints: 0,
                  correctPoints: 2,
                  wrongPenalty: 0,
                  roundType: 'preliminary',
                  maxScore: questions.length * 2,
                  durationMinutes: Math.max(15, questions.length * 2),
                },
              });
            }}
            onStartExam={(examId) => handleStartExam(examId, 'practice')}
          />
        ) : activeTab === 'home' && currentUser.role === 'student' ? (
          <StudentHomeView
            currentUser={currentUser}
            selectedSubject={selectedSubject}
            allowedSubjects={allowedSubjects}
            onSelectSubject={setSelectedSubject}
            exams={EXAMS}
            attempts={attempts}
            activeSession={activeSession}
            myClass={myClass}
            assignedExams={assignedExams}
            spacedReview={spacedReviewSummary}
            kudos={studentKudos}
            wallet={studentWallet}
            accessPolicy={studentAccessPolicy}
            onWalletChange={async (next) => {
              setStudentWallet(next);
              await saveOwnVirtualWallet(currentUser.uid, next);
            }}
            onResumeSession={() => {
              if (activeSession) {
                setIsInExam(true);
                syncRoute('exam', currentUser.role);
              }
            }}
            onDiscardSession={() => {
              setActiveSession(null);
              persistSession(null);
            }}
            onStartExam={handleStartExam}
            onStartAssignedExam={handleStartAssignedExam}
            onStartSpacedReview={handleStartSpacedReview}
            onNavigateTab={(tab, subHint) => {
              if (subHint) setKnowledgeSubTabHint(subHint);
              handleSelectTab(tab);
            }}
          />
        ) : activeTab === 'profile' ? (
          <ProfileView
            profile={profileObj}
            role={currentUser.role}
            accountCode={currentUser.accountCode || currentUser.studentCode}
            classNameLabel={
              myClass ? `${myClass.classCode} — ${myClass.className}` : currentUser.classCode
            }
            attempts={attempts}
            equippedFrameId={currentUser.role === 'student' ? studentWallet.equippedFrameId : null}
            equippedTitleName={equippedTitleLabel}
            onUpdateProfile={async (patch) => {
              const res = await updateOwnUserProfile(currentUser.uid, {
                displayName: patch.name,
                phone: patch.phone,
                school: patch.school,
                contactEmail: patch.contactEmail,
                avatarId: patch.avatarId,
              });
              if (res.ok) {
                setCurrentUser((prev) =>
                  prev
                    ? {
                        ...prev,
                        displayName: patch.name,
                        phone: patch.phone,
                        school: patch.school,
                        contactEmail: patch.contactEmail,
                        avatarId: patch.avatarId ?? prev.avatarId,
                      }
                    : prev
                );
              }
              return res;
            }}
          />
        ) : currentUser.role === 'parent' ? (
          <ParentDashboardView
            section={
              (activeTab === 'parent_results'
                ? 'results'
                : activeTab === 'parent_schedule'
                ? 'schedule'
                : 'overview') as ParentHubSection
            }
            parentUid={currentUser.uid}
            parentName={currentUser.displayName}
            linkedStudent={linkedChild}
            linkedChildren={linkedChildren}
            onSelectChild={(uid) => void handleSelectChildForParent(uid)}
            studentClass={myClass}
            attempts={attempts}
            assignedExams={assignedExams}
            exams={EXAMS}
            kudos={studentKudos}
            attemptReviews={attemptReviews}
            onKudoSent={(created) =>
              setStudentKudos((prev) => [created, ...prev])
            }
            onOpenMessages={() => handleSelectTab('messages')}
            streakAndBadgesEnabled={featureSettings.streakAndBadgesEnabled}
            weeklyReportZaloEnabled={featureSettings.weeklyReportZaloEnabled}
            reminderPref={parentReminderPref}
            onSaveReminderPref={async (next) => {
              setParentReminderPref(next);
              await saveOwnParentReminderPref(currentUser.uid, next);
            }}
            onRefresh={() => void loadRoleData(currentUser, true)}
            loading={refreshing}
          />
        ) : currentUser.role === 'student' ? (
          <StudentArenaView
            exams={EXAMS}
            attempts={attempts}
            activeSession={activeSession}
            profile={profileObj}
            selectedSubject={selectedSubject}
            allowedSubjects={allowedSubjects}
            onSelectSubject={setSelectedSubject}
            myClass={myClass}
            assignedExams={assignedExams}
            studentUid={currentUser.uid}
            pendingSyncCount={pendingSyncCount}
            onSyncPending={() => syncOfflineQueueForUser(currentUser.uid)}
            spacedReviewDueCount={
              featureSettings.spacedReviewEnabled ? spacedReviewSummary.dueItems.length : 0
            }
            spacedReviewTotalPending={spacedReviewSummary.totalPendingCount}
            spacedReviewMasteredCount={spacedReviewSummary.masteredCount}
            onStartSpacedReview={
              featureSettings.spacedReviewEnabled ? handleStartSpacedReview : undefined
            }
            streakAndBadgesEnabled={featureSettings.streakAndBadgesEnabled}
            anonymizeContestNames={featureSettings.anonymizeContestNames}
            kudos={studentKudos}
            docQuizzes={docQuizzes}
            onStartDocQuiz={(quiz, mode) =>
              handleStartCustomExam(buildDocQuizLaunchPayload(quiz, mode))
            }
            equippedTitleName={equippedTitleLabel}
            accessPolicy={studentAccessPolicy}
            onStartExam={handleStartExam}
            onStartAssignedExam={handleStartAssignedExam}
            onResumeSession={() => {
              if (activeSession) {
                setIsInExam(true);
                syncRoute('exam', currentUser.role);
              }
            }}
            onDiscardSession={() => {
              setActiveSession(null);
              persistSession(null);
            }}
            onStartWeakDrill={handleStartWeakDrill}
            onOpenKnowledge={() => handleSelectTab('knowledge')}
            onRefreshData={() => void loadRoleData(currentUser, true)}
          />
        ) : (
          <DashboardView
            exams={EXAMS}
            attempts={attempts}
            activeSession={activeSession}
            profile={profileObj}
            selectedSubject={selectedSubject}
            allowedSubjects={allowedSubjects}
            onSelectSubject={setSelectedSubject}
            myClass={myClass}
            assignedExams={assignedExams}
            studentUid={currentUser.uid}
            pendingSyncCount={pendingSyncCount}
            onSyncPending={() => syncOfflineQueueForUser(currentUser.uid)}
            spacedReviewDueCount={
              featureSettings.spacedReviewEnabled ? spacedReviewSummary.dueItems.length : 0
            }
            spacedReviewTotalPending={spacedReviewSummary.totalPendingCount}
            spacedReviewMasteredCount={spacedReviewSummary.masteredCount}
            onStartSpacedReview={
              featureSettings.spacedReviewEnabled ? handleStartSpacedReview : undefined
            }
            streakAndBadgesEnabled={featureSettings.streakAndBadgesEnabled}
            anonymizeContestNames={featureSettings.anonymizeContestNames}
            kudos={studentKudos}
            docQuizzes={docQuizzes}
            onStartDocQuiz={(quiz, mode) =>
              handleStartCustomExam(buildDocQuizLaunchPayload(quiz, mode))
            }
            onStartExam={handleStartExam}
            onStartAssignedExam={handleStartAssignedExam}
            onResumeSession={() => {
              if (activeSession) {
                setIsInExam(true);
                syncRoute('exam', currentUser.role);
              }
            }}
            onDiscardSession={() => {
              setActiveSession(null);
              persistSession(null);
            }}
            onStartWeakDrill={handleStartWeakDrill}
            onOpenKnowledge={() => handleSelectTab('knowledge')}
            onRefreshData={() => void loadRoleData(currentUser, true)}
          />
        )}
        </Suspense>
        </main>
      </div>

      {aiExplainOpen && (
        <Suspense fallback={null}>
          <QuestionAiExplainModal
        isOpen={aiExplainOpen}
        onClose={() => setAiExplainOpen(false)}
        context={aiExplainContext}
        studentName={currentUser.displayName}
        studentCode={currentUser.accountCode}
        studentGrade={currentUser.grade}
        allowedSubjects={allowedSubjects}
        isAdmin={isStaff}
        completedQuestionIds={completedQuestionIds}
        completedAnswersMap={completedAnswersMap}
        onReportAiExplanation={
          featureSettings.questionReportEnabled
            ? async ({ question, examTitle, subject, reason }) => {
                const res = await submitQuestionReport({
                  kind: 'ai_explanation',
                  questionId: question.id,
                  examTitle,
                  subject,
                  reason,
                  reporterUid: currentUser.uid,
                  reporterName: currentUser.displayName,
                  reporterRole: currentUser.role,
                  classId: currentUser.classId,
                });
                if (res.ok) {
                  const updated = await fetchQuestionReports({
                    role: currentUser.role,
                    actorUid: currentUser.uid,
                    forceRefresh: true,
                  });
                  setQuestionReports(updated);
                }
                return res;
              }
            : undefined
        }
      />
        </Suspense>
      )}

      {studyDocModal && (
        <Suspense fallback={null}>
          <StudyDocViewerModal
        isOpen={Boolean(studyDocModal)}
        pdfUrl={studyDocModal?.url ?? ''}
        title={studyDocModal?.title ?? 'Tài liệu ôn thi HKICO Arena'}
        subject={studyDocModal?.subject ?? selectedSubject}
        page={studyDocModal?.page}
        role={currentUser.role}
        isGuest={false}
        coinBalance={0}
        access={getCommonDocAccess(studyDocModal?.subject ?? selectedSubject)}
        viewerIdentity={{
          displayName: currentUser.displayName,
          studentCode: currentUser.accountCode || currentUser.studentCode,
          email: currentUser.contactEmail || currentUser.email,
        }}
        onSecurityIncident={({ reason }) => {
          console.warn('[HKICO StudyDoc Security Notice]', reason);
        }}
        onClose={() => setStudyDocModal(null)}
      />
        </Suspense>
      )}
    </div>
  );
}

export default App;
