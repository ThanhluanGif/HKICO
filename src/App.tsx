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
import { Sparkles } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AdminView
} from './components/AdminView';
import { ParentDashboardView } from './components/ParentDashboardView';
import { ArenaStoreModal, StoreTabId } from './components/ArenaStoreModal';
import { AuthGateView } from './components/AuthGateView';
import { InteractiveSteamMascot } from './components/InteractiveSteamMascot';
import { LegalPolicyModal } from './components/LegalPolicyModal';
import { SiteLegalFooter } from './components/SiteLegalFooter';
import { WebsiteRatingModal } from './components/WebsiteRatingModal';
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
import {
  CreateHonorRollPayload,
  StudentHonorWallView,
} from './components/StudentHonorWallView';
import { FestivalOverlay } from './components/FestivalOverlay';
import { MessagingHub, MessagingLaunchTarget } from './components/MessagingHub';
import { ProfileView } from './components/ProfileView';
import { ReminderView } from './components/ReminderView';
import { ResultAnalysisView } from './components/ResultAnalysisView';
import { RoadmapLaunchTarget } from './components/TeacherKnowledgeRoadmapPanel';
import { AppTab, TopNav } from './components/TopNav';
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
  googleProvider,
  reportSoftFirestoreReadError,
  subscribeFirestoreHealthAlert,
} from './firebase';
import {
  loadLocalAttemptBackups,
  mergeCloudAndBackupAttempts,
  saveLocalAttemptBackup,
} from './utils/attemptBackup';
import {
  cancelStudentPaymentOrder,
  checkOrderWebhookStatus,
  claimCoinMissionOnServer,
  claimOrderWebhookPayment,
  claimPendingReferralBonus,
  clearActiveSessionFromCloud,
  createStudentPaymentOrder,
  DEFAULT_PAYMENT_CONFIG,
  deleteUserAttemptFromCloud,
  fetchAllClassesCached,
  fetchAllStudentAccountsCached,
  fetchAllTeacherAccounts,
  fetchAllUserProfilesCached,
  fetchBusinessLegalProfile,
  fetchEconomyState,
  fetchLeaderboardFromCloud,
  fetchMyClassDetailsCached,
  fetchMyTeacherAccount,
  fetchMyWebsiteRatings,
  fetchParentChildBundle,
  fetchSupportMessagesForScopeCached,
  fetchTeacherClassesCached,
  fetchTeacherStudentAccountsCached,
  fetchTeacherUserProfilesCached,
  fetchUserAttemptsCached,
  isPaymentConfigReady,
  linkGoogleParentToStudent,
  loadLocalBankConfigFallback,
  markOrderStudentReportedPaid,
  persistGamificationProgress,
  recordWebsiteVisit,
  redeemPromoOrReferralCode,
  refreshUserProfileDocFromServer,
  registerPendingOrderWithServer,
  resolveAuthenticatedAccount,
  saveActiveSessionToCloud,
  saveCompletedAttemptToCloud,
  signInAsParentWithStudentCode,
  signInWithStudentCodeAndPassword,
  signInWithTeacherCodeAndPassword,
  subscribeActiveSession,
  subscribeAllPaymentOrders,
  subscribeMyPaymentOrders,
  subscribePaymentConfig,
  subscribePaymentEventsStream,
  subscribeUserProfileDoc,
  superadminConfirmPaymentOrderPaid,
  updateUserPreferencesInCloud,
  updateUserWalletInCloud,
} from './services/accountService';
import { reconcileGamificationStats } from './utils/gamificationXp';
import {
  detectRealtimePaymentTransitions,
  type PaymentOrderRealtimeSnapshot,
} from './utils/sepayReconcile';
import {
  activateAllPassesWithCoins,
  activatePracticePassWithCoins,
  buyAiProPackWithCoins,
  calculateExamCoinReward,
  canGuestOpenLesson,
  CoinMissionId,
  DEFAULT_ECONOMY_PRICING,
  DEFAULT_WELCOME_AI_CREDITS,
  DEFAULT_WELCOME_COINS,
  getActivePassSubjects,
  getGmt7DateKey,
  getGmt7WeekKey,
  getGuestRemainingQuotas,
  getMissionPeriodKey,
  GUEST_QUOTAS,
  loadGuestUsage,
  openKidMysteryGiftBox,
  PracticePassPlanId,
  saveGuestUsage,
  unlockAvatarWithCoins,
} from './utils/monetization';
import {
  DEFAULT_FREE_MASCOT_IDS,
  MascotId,
  WeeklyCheckInState,
  createEmptyWeeklyCheckInState,
  getWeeklyCheckInStatus,
  purchaseMascotWithCoins,
} from './utils/weeklyLoginAndMascots';
import {
  FestivalThemeSelection,
  resolveActiveFestivalTheme,
} from './utils/festivalThemes';
import { DEFAULT_SEED_HONOR_ROLL, HonorRollRecord } from './utils/honorRoll';
import {
  applaudHonorRollRecord,
  claimWeeklyCheckInOnServer,
  createHonorRollRecordOnServer,
  deleteHonorRollRecordOnServer,
  equipMascotOnServer,
  fetchGamificationState,
  fetchHonorRollRecords,
  loadFestivalEffectsEnabled,
  loadLocalFestivalOverride,
  loadLocalGamificationState,
  recordUnlockedMascotOnServer,
  saveFestivalEffectsEnabled,
  saveLocalFestivalOverride,
  updateGlobalFestivalThemeOnServer,
} from './services/gamificationService';
import type {
  BusinessLegalProfile,
  EconomyPricingConfig,
  LegalDocumentId,
  ServerBankConfigFallback,
  StarRatingValue,
  TrafficVisitorRole,
} from './types/exam';
import {
  evaluateSmartRatingPrompt,
  loadSmartRatingState,
  markSmartRatingSnoozed,
  markSmartRatingSubmitted,
  saveSmartRatingState,
  type SmartRatingPromptDecision,
} from './utils/websiteRatings';
import { DEFAULT_BUSINESS_LEGAL_PROFILE } from './utils/legalCompliance';
import {
  checkDeviceSlotBeforeEnter,
  claimDeviceSlot,
  releaseDeviceSlotIfOwned,
  subscribeDeviceSlotWatcher,
} from './services/deviceSessionService';
import {
  buildLocalDeviceInfo,
  getDeviceSlotLabelVi,
  getOrCreateLocalDeviceId,
} from './utils/deviceSession';
import { DeviceConflictModal, DeviceDisplacedModal } from './components/DeviceConflictModal';
import { InteractiveNotificationModal } from './components/InteractiveNotificationModal';
import { StudyDocViewerModal } from './components/StudyDocViewerModal';
import {
  evaluateCommonStudyDocAccess,
  StudyDocPassPlanId,
  unlockDocPassWithCoins,
} from './utils/studyDocAccess';
import {
  fetchKnowledgeResourcesForUser,
  fetchLearningRoadmapsForUser,
} from './services/knowledgeResourceService';
import { fetchAssignedExamsForUser } from './services/assignedExamService';
import {
  isConversationUnread,
  subscribeActorConversations,
} from './services/messagingService';
import {
  ActiveExamSession,
  AiLearningRoadmap,
  AppNotificationItem,
  AssignedExamRecord,
  AvatarId,
  ChatConversation,
  ClassGroup,
  ClassMember,
  CourseSubject,
  DeviceConflictState,
  DeviceSlotType,
  ExamAttempt,
  ExamMode,
  getTopicLabelForSubject,
  LeaderboardEntry,
  OptionLetter,
  PaymentAutoUnlockMode,
  PaymentConfig,
  PaymentOrder,
  PaymentPassPlanChoice,
  ProvisionedStudentAccount,
  Question,
  ReminderSettings,
  SmartRecommendation,
  StudentProfile,
  SUBJECT_INFO,
  SubjectPassMap,
  SupportMessage,
  TeacherAccount,
  TeacherKnowledgeResource,
  UserAccountDoc,
  UserRole,
} from './types/exam';
import {
  getAllowedSubjectsForAccount,
  getSubjectByGrade,
  isStaffRole,
  isSubjectAllowed,
  isSuperadminRole,
  mergeLiveUserProfile,
  normalizePhone,
  normalizeSubject,
  resolveCurrentGrade,
  SUPERADMIN_ACTOR_ID,
} from './utils/accountValidation';
import { evaluateStudentAchievements } from './utils/achievements';
import {
  getPathForAppView,
  normalizePathname,
  resolveAuthorizedViewFromPath,
} from './utils/appRoutes';
import { buildQuestionContextPayload } from './utils/chatGuardrails';
import {
  countUnreadSupportReplies,
  loadSeenSupportReplyKeys,
  mergeSeenSupportReplyKeys,
  saveSeenSupportReplyKeys,
} from './utils/supportReadState';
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

const CUSTOM_SCORING_STORAGE_KEY = 'hkico_custom_session_scoring_v1';

function loadStoredCustomScoring(): {
  startedAt: string;
  config: CustomExamScoringConfig;
} | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(CUSTOM_SCORING_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as {
      startedAt?: string;
      config?: CustomExamScoringConfig;
    };
    if (
      parsed &&
      typeof parsed.startedAt === 'string' &&
      parsed.config &&
      typeof parsed.config.correctPoints === 'number'
    ) {
      return { startedAt: parsed.startedAt, config: parsed.config };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredCustomScoring(
  value: { startedAt: string; config: CustomExamScoringConfig } | null
): void {
  if (typeof window === 'undefined') return;
  try {
    if (!value) {
      window.localStorage.removeItem(CUSTOM_SCORING_STORAGE_KEY);
    } else {
      window.localStorage.setItem(CUSTOM_SCORING_STORAGE_KEY, JSON.stringify(value));
    }
  } catch {
    // Ignore storage errors
  }
}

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
  const preferredLoginRoleRef = useRef<'student' | 'teacher' | 'parent'>('student');
  const [pendingParentLink, setPendingParentLink] = useState<{
    email: string;
    displayName: string;
  } | null>(null);
  const [parentChildProfile, setParentChildProfile] = useState<UserAccountDoc | null>(null);
  const [parentChildAttempts, setParentChildAttempts] = useState<ExamAttempt[]>([]);
  const [parentChildClass, setParentChildClass] = useState<ClassGroup | null>(null);
  const [loadingParentChild, setLoadingParentChild] = useState(false);

  // Guest Try-Free & Arena Coin Store state
  const [guestMode, setGuestMode] = useState(false);
  const [guestUsage, setGuestUsage] = useState(() => loadGuestUsage());
  const [guestAttempts, setGuestAttempts] = useState<ExamAttempt[]>([]);
  const [guestActiveSession, setGuestActiveSession] =
    useState<ActiveExamSession | null>(null);
  const [storeOpen, setStoreOpen] = useState(false);
  const [storeTab, setStoreTab] = useState<StoreTabId>('topup');
  const [notificationQueue, setNotificationQueue] = useState<AppNotificationItem[]>([]);
  const lastReminderModalDateRef = useRef<string>('');
  const pushNotification = useCallback((notif: Omit<AppNotificationItem, 'id'>) => {
    setNotificationQueue((prev) => {
      const duplicate = prev.some(
        (item) => item.title === notif.title && item.message === notif.message
      );
      if (duplicate) return prev;
      return [
        ...prev,
        {
          ...notif,
          id: `sttl_notif_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        },
      ];
    });
  }, []);
  const dismissNotification = useCallback((id: string) => {
    setNotificationQueue((prev) => prev.filter((item) => item.id !== id));
  }, []);
  const [economyPricing, setEconomyPricing] = useState<EconomyPricingConfig>(
    DEFAULT_ECONOMY_PRICING
  );
  const [serverBankFallback, setServerBankFallback] =
    useState<ServerBankConfigFallback | null>(() => loadLocalBankConfigFallback());
  const [adminInitialSection, setAdminInitialSection] = useState<
    'overview' | 'classes' | 'students' | 'tracking' | 'payments' | 'support' | undefined
  >(undefined);
  const [myReferralCode, setMyReferralCode] = useState('');
  const [redeemedReferralCode, setRedeemedReferralCode] = useState<string | null>(null);
  const [claimedMissions, setClaimedMissions] = useState<string[]>([]);
  const [studyDocModal, setStudyDocModal] = useState<{
    url: string;
    title: string;
    page?: number;
    subject: CourseSubject;
  } | null>(null);

  // Single-Device Login Enforcement (Zalo-style: max 1 mobile_tablet + 1 desktop)
  const [deviceConflict, setDeviceConflict] = useState<DeviceConflictState | null>(null);
  const [deviceConflictBusy, setDeviceConflictBusy] = useState(false);
  const [deviceDisplacedMessage, setDeviceDisplacedMessage] = useState<string | null>(null);
  const [claimedDeviceSession, setClaimedDeviceSession] = useState<{
    profileId: string;
    slotType: DeviceSlotType;
    deviceId: string;
    sessionNonce: string;
  } | null>(null);
  const pendingDeviceLoginRef = useRef<{
    userDoc: UserAccountDoc;
    slotType: DeviceSlotType;
    deviceId: string;
    isCodeLogin: boolean;
  } | null>(null);
  const autoOpenedStoreUidRef = useRef<string | null>(null);

  // Weekly 7-Day Check-In, 3D Mascots, Student Hall of Fame & Vietnamese Festival Themes
  const [weeklyCheckIn, setWeeklyCheckIn] = useState<WeeklyCheckInState>(() =>
    createEmptyWeeklyCheckInState()
  );
  const [ownedMascots, setOwnedMascots] = useState<MascotId[]>(DEFAULT_FREE_MASCOT_IDS);
  const [equippedMascot, setEquippedMascot] = useState<MascotId>('owl');
  const [honorRollRecords, setHonorRollRecords] = useState<HonorRollRecord[]>(
    DEFAULT_SEED_HONOR_ROLL
  );
  const [globalFestivalTheme, setGlobalFestivalTheme] =
    useState<FestivalThemeSelection>('auto');
  const [localFestivalOverride, setLocalFestivalOverride] =
    useState<FestivalThemeSelection | null>(() => loadLocalFestivalOverride());
  const [festivalEffectsEnabled, setFestivalEffectsEnabled] = useState<boolean>(() =>
    loadFestivalEffectsEnabled()
  );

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
  const [assignedExams, setAssignedExams] = useState<AssignedExamRecord[]>([]);
  const [roadmapLaunchTarget, setRoadmapLaunchTarget] =
    useState<RoadmapLaunchTarget | null>(null);

  // Real VietQR Payment Config & Orders state
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig>(DEFAULT_PAYMENT_CONFIG);
  const [myPaymentOrders, setMyPaymentOrders] = useState<PaymentOrder[]>([]);
  const [adminPaymentOrders, setAdminPaymentOrders] = useState<PaymentOrder[]>([]);
  const prevOrderStatusMapRef = useRef<Map<string, PaymentOrderRealtimeSnapshot> | null>(null);
  const reconcilingWebhookIdsRef = useRef<Set<string>>(new Set());
  const claimingWebhookIdsRef = useRef<Set<string>>(new Set());
  const myPaymentOrdersRef = useRef<PaymentOrder[]>(myPaymentOrders);
  myPaymentOrdersRef.current = myPaymentOrders;
  const adminPaymentOrdersRef = useRef<PaymentOrder[]>(adminPaymentOrders);
  adminPaymentOrdersRef.current = adminPaymentOrders;

  // Contact Chatbot & Website Star Rating modal state
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatbotTab, setChatbotTab] = useState<ChatbotInitialTab>('chat');
  const [seenSupportReplyKeys, setSeenSupportReplyKeys] = useState<string[]>([]);
  const [pendingQuestionSeed, setPendingQuestionSeed] =
    useState<PendingChatbotQuestionSeed | null>(null);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [autoRatingPrompt, setAutoRatingPrompt] =
    useState<SmartRatingPromptDecision | null>(null);
  const sessionDwellSecRef = useRef(0);
  const autoRatingTriggeredThisSessionRef = useRef(false);
  const [legalProfile, setLegalProfile] = useState<BusinessLegalProfile>(
    DEFAULT_BUSINESS_LEGAL_PROFILE
  );
  const [legalModalDoc, setLegalModalDoc] = useState<LegalDocumentId | null>(null);

  const requestedAdminPathRef = useRef<boolean>(
    typeof window !== 'undefined' &&
      (normalizePathname(window.location.pathname) === '/admin' ||
        normalizePathname(window.location.pathname) === '/teacher')
  );
  const [view, setView] = useState<AppView>(() =>
    typeof window !== 'undefined'
      ? resolveAuthorizedViewFromPath(window.location.pathname, false).tab
      : 'dashboard'
  );
  const [knowledgeSubTab, setKnowledgeSubTab] = useState<KnowledgeSubTab>('curriculum');
  const [generatedQuestionsCache, setGeneratedQuestionsCache] = useState<Question[]>(() =>
    loadPersistedGeneratedQuestions()
  );
  const [customSessionScoring, setCustomSessionScoringState] = useState<{
    startedAt: string;
    config: CustomExamScoringConfig;
  } | null>(() => loadStoredCustomScoring());
  const setCustomSessionScoring = useCallback(
    (
      next: { startedAt: string; config: CustomExamScoringConfig } | null
    ) => {
      setCustomSessionScoringState(next);
      saveStoredCustomScoring(next);
    },
    []
  );
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  // Subscribe to global non-throwing Firestore health / quota alerts -> interactive STTL modal
  useEffect(() => {
    return subscribeFirestoreHealthAlert((alert) => {
      pushNotification({
        kind: 'warning',
        title: 'Cảnh báo kết nối dữ liệu Cloud',
        message: alert.messageVi,
        mascotVariant: 'guardian',
        acknowledgeLabel: 'Tôi đã đọc',
      });
    });
  }, [pushNotification]);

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

  const finalizeAuthenticatedSession = useCallback(
    async (
      userDoc: UserAccountDoc,
      slotType: DeviceSlotType,
      deviceId: string,
      options?: { resetViewToDashboard?: boolean }
    ) => {
      const claimed = await claimDeviceSlot({
        profileId: userDoc.uid,
        accountId: userDoc.accountId || userDoc.uid,
        slotType,
        deviceId,
      });
      setClaimedDeviceSession({
        profileId: userDoc.uid,
        slotType: claimed.slotType,
        deviceId: claimed.deviceId,
        sessionNonce: claimed.sessionNonce,
      });
      setDeviceConflict(null);
      pendingDeviceLoginRef.current = null;
      setGuestMode(false);
      setAccountDoc(userDoc);
      setPendingParentLink(null);
      setSelectedSubject(
        userDoc.preferredSubject
          ? normalizeSubject(userDoc.preferredSubject)
          : getSubjectByGrade(userDoc.grade)
      );
      setAuthPhase('ready');
      const isStaff = isStaffRole(userDoc.role);
      if (isStaff) {
        setView((curr) =>
          options?.resetViewToDashboard || curr === 'dashboard' ? 'admin' : curr
        );
      } else if (options?.resetViewToDashboard) {
        setView('dashboard');
      }
    },
    []
  );

  const enterSessionWithDeviceCheck = useCallback(
    async (
      userDoc: UserAccountDoc,
      options: { isCodeLogin: boolean; resetViewToDashboard?: boolean }
    ) => {
      const localInfo = buildLocalDeviceInfo();
      const localDeviceId = getOrCreateLocalDeviceId();
      const slotCheck = await checkDeviceSlotBeforeEnter({
        profileId: userDoc.uid,
        slotType: localInfo.slotType,
        localDeviceId,
      });

      if (slotCheck.status === 'conflict') {
        pendingDeviceLoginRef.current = {
          userDoc,
          slotType: localInfo.slotType,
          deviceId: localDeviceId,
          isCodeLogin: options.isCodeLogin,
        };
        setDeviceConflict({
          accountUid: userDoc.uid,
          accountId: userDoc.accountId || userDoc.uid,
          accountLabel: `${userDoc.displayName}${userDoc.studentCode ? ` (${userDoc.studentCode})` : ''}`,
          slotType: localInfo.slotType,
          activeDeviceLabel: slotCheck.activeDeviceLabel,
          activeSignedInAt: slotCheck.activeSignedInAt,
        });
        setAuthPhase('signed_out');
        return;
      }

      await finalizeAuthenticatedSession(userDoc, localInfo.slotType, localDeviceId, {
        resetViewToDashboard: options.resetViewToDashboard,
      });
    },
    [finalizeAuthenticatedSession]
  );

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
        setPaymentConfig(DEFAULT_PAYMENT_CONFIG);
        setMyPaymentOrders([]);
        setAdminPaymentOrders([]);
        prevOrderStatusMapRef.current = null;
        reconcilingWebhookIdsRef.current.clear();
        claimingWebhookIdsRef.current.clear();
        setClaimedDeviceSession(null);
        pendingDeviceLoginRef.current = null;
        setDeviceConflict(null);
        setPendingParentLink(null);
        setParentChildProfile(null);
        setParentChildAttempts([]);
        setParentChildClass(null);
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
        const res = await resolveAuthenticatedAccount(
          user,
          preferredLoginRoleRef.current
        );
        if (res.state === 'ready') {
          setPendingParentLink(null);
          await enterSessionWithDeviceCheck(res.userDoc, {
            isCodeLogin: false,
            resetViewToDashboard: false,
          });
        } else if (res.state === 'needs_parent_link') {
          setGuestMode(false);
          setAccountDoc(null);
          setPendingParentLink({ email: res.email, displayName: res.displayName });
          setAuthPhase('signed_out');
        } else if (res.state === 'suspended') {
          setGuestMode(false);
          setAccountDoc(null);
          setPendingParentLink(null);
          setAuthPhase('suspended');
        } else {
          setAccountDoc(null);
          setPendingParentLink(null);
          if (res.reasonVi) setAuthError(res.reasonVi);
          setAuthPhase('signed_out');
          if (!user.isAnonymous || Boolean(res.reasonVi)) {
            void signOut(auth);
          }
        }
      } catch (error) {
        setAuthError(
          error instanceof Error
            ? error.message
            : 'Không thể kết nối hồ sơ tài khoản.'
        );
        setPendingParentLink(null);
        setAuthPhase('signed_out');
        void signOut(auth);
      }
    });
    return () => unsubscribe();
  }, [enterSessionWithDeviceCheck]);

  // Primitive identity fields so editing profile/preferences NEVER tears down Firestore listeners!
  const accountUid = accountDoc?.uid ?? '';
  const accountRole = accountDoc?.role ?? '';
  const accountClassId = accountDoc?.classId ?? '';
  const accountTeacherId = accountDoc?.teacherId ?? '';
  const accountEntityId = accountDoc?.accountId ?? '';
  const accountEmail = accountDoc?.email ?? '';
  const linkedStudentAccountId = accountDoc?.linkedStudentAccountId ?? '';

  const refreshParentChildData = useCallback(
    async (forceRefresh = true) => {
      if (accountRole !== 'parent' || !linkedStudentAccountId) return;
      setLoadingParentChild(true);
      try {
        const bundle = await fetchParentChildBundle(
          linkedStudentAccountId,
          accountClassId,
          forceRefresh
        );
        setParentChildProfile(bundle.childProfile);
        setParentChildAttempts(bundle.childAttempts);
        setParentChildClass(bundle.childClass);
      } finally {
        setLoadingParentChild(false);
      }
    },
    [accountRole, linkedStudentAccountId, accountClassId]
  );

  const hydrateScopedData = useCallback(
    async (forceRefresh = false, isActive: () => boolean = () => true) => {
      if (authPhase !== 'ready' || !accountUid || !accountRole) return;
      const isSup = isSuperadminRole(accountRole);
      const tid = accountTeacherId || accountEntityId;
      const isParent = accountRole === 'parent';

      const softRead =
        <T,>(path: string) =>
        (err: unknown): T | null => {
          reportSoftFirestoreReadError(err, path);
          return null;
        };

      try {
        if (isParent && linkedStudentAccountId) {
          setLoadingParentChild(true);
          try {
            const bundle = await fetchParentChildBundle(
              linkedStudentAccountId,
              accountClassId,
              forceRefresh
            );
            if (isActive()) {
              setParentChildProfile(bundle.childProfile);
              setParentChildAttempts(bundle.childAttempts);
              setParentChildClass(bundle.childClass);
              setCloudAttempts(bundle.childAttempts);
              setMyClass(bundle.childClass);
            }
          } catch (err) {
            reportSoftFirestoreReadError(err, `users/${linkedStudentAccountId}/attempts`);
          } finally {
            if (isActive()) setLoadingParentChild(false);
          }
        } else {
          setParentChildProfile(null);
          setParentChildAttempts([]);
          setParentChildClass(null);
          const localBackups = loadLocalAttemptBackups(accountUid);
          if (localBackups.length > 0 && isActive()) {
            setCloudAttempts((prev) => mergeCloudAndBackupAttempts(prev, localBackups));
          }
          const [attemptsData, classBundle] = await Promise.all([
            fetchUserAttemptsCached(accountUid, 60, forceRefresh).catch(
              softRead<ExamAttempt[]>(`users/${accountUid}/attempts`)
            ),
            accountClassId
              ? fetchMyClassDetailsCached(accountClassId, forceRefresh).catch(
                  softRead<{ cls: ClassGroup | null; members: ClassMember[] }>(
                    `classes/${accountClassId}`
                  )
                )
              : Promise.resolve({ cls: null, members: [] }),
          ]);
          if (isActive()) {
            if (attemptsData !== null) {
              setCloudAttempts(mergeCloudAndBackupAttempts(attemptsData, localBackups));
            }
            if (classBundle !== null) {
              setMyClass(classBundle.cls);
              setMyClassmates(classBundle.members);
            }
          }
        }

        const [lbData, supportData] = await Promise.all([
          fetchLeaderboardFromCloud(accountUid, 60, forceRefresh).catch(
            softRead<LeaderboardEntry[]>('leaderboard')
          ),
          fetchSupportMessagesForScopeCached(
            accountRole as UserRole,
            accountUid,
            forceRefresh
          ).catch(softRead<SupportMessage[]>('support_messages')),
        ]);
        if (isActive()) {
          if (lbData !== null) setCloudLeaderboard(lbData);
          if (supportData !== null) {
            if (isSup) {
              setAdminSupportMessages(supportData);
              setStudentSupportMessages([]);
            } else {
              setStudentSupportMessages(supportData);
            }
          }
        }

        if (isSup) {
          const [accs, usersList, clsList, teachersList] = await Promise.all([
            fetchAllStudentAccountsCached(forceRefresh).catch(
              softRead<ProvisionedStudentAccount[]>('student_accounts')
            ),
            fetchAllUserProfilesCached(forceRefresh).catch(
              softRead<UserAccountDoc[]>('users')
            ),
            fetchAllClassesCached(forceRefresh).catch(
              softRead<ClassGroup[]>('classes')
            ),
            fetchAllTeacherAccounts(forceRefresh).catch(
              softRead<TeacherAccount[]>('teacher_accounts')
            ),
          ]);
          if (isActive()) {
            if (accs !== null) setAdminStudentAccounts(accs);
            if (usersList !== null) setAdminUserProfiles(usersList);
            if (clsList !== null) setAdminClasses(clsList);
            if (teachersList !== null) setAdminTeachers(teachersList);
          }
        } else if (accountRole === 'teacher') {
          const [clsList, accs, usersList, myTeacherAcc] = await Promise.all([
            fetchTeacherClassesCached(tid, accountEmail, accountUid, forceRefresh).catch(
              softRead<ClassGroup[]>('classes')
            ),
            fetchTeacherStudentAccountsCached(tid, accountUid, forceRefresh).catch(
              softRead<ProvisionedStudentAccount[]>('student_accounts')
            ),
            fetchTeacherUserProfilesCached(tid, forceRefresh).catch(
              softRead<UserAccountDoc[]>('users')
            ),
            tid
              ? fetchMyTeacherAccount(tid, forceRefresh).catch(
                  softRead<TeacherAccount | undefined>(`teacher_accounts/${tid}`)
                )
              : Promise.resolve(undefined),
          ]);
          if (isActive()) {
            if (clsList !== null) setAdminClasses(clsList);
            if (accs !== null) setAdminStudentAccounts(accs);
            if (usersList !== null) setAdminUserProfiles(usersList);
            if (myTeacherAcc && myTeacherAcc.status === 'suspended') {
              setAuthPhase('suspended');
              setAccountDoc(null);
              return;
            }
            if (myTeacherAcc) {
              setAccountDoc((prev) =>
                prev
                  ? {
                      ...prev,
                      displayName: myTeacherAcc.fullName || prev.displayName,
                      phone: myTeacherAcc.phone ?? prev.phone,
                      school: myTeacherAcc.school || prev.school,
                      studentCode: myTeacherAcc.teacherCode || prev.studentCode,
                      accountId: myTeacherAcc.id || prev.accountId,
                      teacherId: myTeacherAcc.id || prev.teacherId,
                      allowedSubjects: myTeacherAcc.allowedSubjects,
                      canCreateClasses: myTeacherAcc.canCreateClasses,
                      canAutoApproveClasses: Boolean(myTeacherAcc.canAutoApproveClasses),
                      canManageStudents: myTeacherAcc.canManageStudents,
                    }
                  : prev
              );
            }
          }
        }

        const scopedRole: 'superadmin' | 'teacher' | 'student' | 'parent' = isSup
          ? 'superadmin'
          : accountRole === 'teacher'
          ? 'teacher'
          : isParent
          ? 'parent'
          : 'student';

        const [krList, rmList, assignedList] = await Promise.all([
          fetchKnowledgeResourcesForUser({
            role: scopedRole,
            teacherId: tid,
            studentClassId: accountClassId,
            studentAccountId: isParent ? linkedStudentAccountId : accountEntityId,
            forceRefresh,
          }).catch(softRead<TeacherKnowledgeResource[]>('knowledge_resources')),
          fetchLearningRoadmapsForUser({
            role: scopedRole,
            teacherId: tid,
            studentClassId: accountClassId,
            studentAccountId: isParent ? linkedStudentAccountId : accountEntityId,
            forceRefresh,
          }).catch(softRead<AiLearningRoadmap[]>('learning_roadmaps')),
          fetchAssignedExamsForUser({
            role: scopedRole,
            teacherId: tid,
            authUid: auth.currentUser?.uid || accountUid,
            studentClassId: accountClassId,
            forceRefresh,
          }).catch(softRead<AssignedExamRecord[]>('assigned_exams')),
        ]);
        if (isActive()) {
          if (krList !== null) setKnowledgeResources(krList);
          if (rmList !== null) setLearningRoadmaps(rmList);
          if (assignedList !== null) setAssignedExams(assignedList);
        }
      } catch (err) {
        reportSoftFirestoreReadError(err, 'hydrateScopedData');
        console.warn('Cached data hydration warning:', err);
      }
    },
    [
      authPhase,
      accountUid,
      accountRole,
      accountClassId,
      accountTeacherId,
      accountEntityId,
      accountEmail,
      linkedStudentAccountId,
    ]
  );

  // Quota-friendly Firestore hydration + selective realtime listeners (Nhiệm vụ 1)
  useEffect(() => {
    if (authPhase !== 'ready' || !accountUid || !accountRole) return;
    let active = true;

    const isSup = isSuperadminRole(accountRole);

    // Realtime listeners ONLY where live updates matter during a session
    const unsubSession =
      accountRole === 'student'
        ? subscribeActiveSession(accountUid, setCloudActiveSession)
        : () => {};
    const unsubPaymentConfig = subscribePaymentConfig(setPaymentConfig);
    const unsubMyPaymentOrders = subscribeMyPaymentOrders(
      accountUid,
      setMyPaymentOrders
    );
    const unsubAdminPaymentOrders = isSup
      ? subscribeAllPaymentOrders(setAdminPaymentOrders)
      : undefined;

    void hydrateScopedData(false, () => active);

    return () => {
      active = false;
      unsubSession();
      unsubPaymentConfig();
      unsubMyPaymentOrders();
      unsubAdminPaymentOrders?.();
    };
  }, [
    authPhase,
    accountUid,
    accountRole,
    hydrateScopedData,
  ]);

  // Website traffic telemetry (hourly, monthly & yearly analytics for Superadmin)
  useEffect(() => {
    if (authPhase === 'loading') return;
    const resolvedRole: TrafficVisitorRole =
      authPhase === 'ready' && accountDoc
        ? accountDoc.role === 'superadmin'
          ? 'superadmin'
          : accountDoc.role === 'teacher'
          ? 'teacher'
          : 'student'
        : 'guest';
    const currentViewName =
      authPhase === 'ready' || guestMode ? view : 'auth_gate';
    const actorLabel =
      authPhase === 'ready' && accountDoc
        ? accountDoc.studentCode
          ? `${accountDoc.displayName} (${accountDoc.studentCode})`
          : accountDoc.displayName
        : guestMode
        ? 'Khách dùng thử'
        : 'Khách trang chủ';

    const dedupKey = `hkico_visit_ping_v1_${resolvedRole}_${currentViewName}`;
    try {
      const prevTs = Number(window.sessionStorage.getItem(dedupKey) ?? '0');
      if (Number.isFinite(prevTs) && Date.now() - prevTs < 15 * 60 * 1000) {
        return;
      }
      window.sessionStorage.setItem(dedupKey, String(Date.now()));
    } catch {
      // Ignore sessionStorage errors
    }

    void recordWebsiteVisit({
      role: resolvedRole,
      actorLabel,
      view: currentViewName,
    });
  }, [authPhase, accountDoc?.uid, accountDoc?.role, guestMode, view]);

  useEffect(() => {
    let active = true;
    void fetchBusinessLegalProfile().then((prof) => {
      if (active) setLegalProfile(prof);
    });
    return () => {
      active = false;
    };
  }, []);

  // Live profile sync for revocation, profile details & wallet updates
  useEffect(() => {
    if (authPhase !== 'ready' || !accountUid) return;
    return subscribeUserProfileDoc(accountUid, (latest) => {
      if (!latest) return;
      if (latest.status === 'suspended') {
        setAuthPhase('suspended');
        setAccountDoc(null);
        return;
      }
      setAccountDoc((prev) => (prev ? mergeLiveUserProfile(prev, latest) : prev));
    });
  }, [authPhase, accountUid]);

  const isSuperadmin = authPhase === 'ready' && isSuperadminRole(accountDoc?.role);
  const isTeacher = authPhase === 'ready' && accountDoc?.role === 'teacher';
  const isAdmin = isSuperadmin || isTeacher;

  // Protected URL route sync & role guard (/admin, /teacher, /practice, /progress, ...)
  const isGuestSession = authPhase === 'signed_out' && guestMode;
  useEffect(() => {
    if (typeof window === 'undefined' || authPhase === 'loading') return;

    if (requestedAdminPathRef.current) {
      requestedAdminPathRef.current = false;
      if (isAdmin) {
        setView('admin');
        const targetPath = getPathForAppView('admin', accountDoc?.role);
        if (normalizePathname(window.location.pathname) !== targetPath) {
          window.history.replaceState(null, '', targetPath);
        }
        return;
      }
      window.history.replaceState(null, '', '/');
      setView('dashboard');
      pushNotification({
        kind: 'warning',
        title: 'Không có quyền truy cập',
        message:
          'Trang Giáo viên / Quản trị chỉ dành cho tài khoản Giáo viên hoặc Superadmin. Hệ thống đã đưa bạn về Trang chủ.',
      });
      return;
    }

    if (view === 'admin' && !isAdmin) {
      window.history.replaceState(null, '', '/');
      setView('dashboard');
      pushNotification({
        kind: 'warning',
        title: 'Không có quyền truy cập',
        message:
          'Bạn không có quyền truy cập khu vực Giáo viên / Quản trị. Hệ thống đã chuyển về Trang chủ.',
      });
      return;
    }

    if (authPhase === 'ready' || isGuestSession) {
      const targetPath = getPathForAppView(view, accountDoc?.role);
      if (normalizePathname(window.location.pathname) !== targetPath) {
        window.history.replaceState(null, '', targetPath);
      }
    }
  }, [authPhase, isAdmin, isGuestSession, view, accountDoc?.role, pushNotification]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handlePopState = () => {
      const resolved = resolveAuthorizedViewFromPath(
        window.location.pathname,
        isAdmin
      );
      if (resolved.blockedAdminAccess) {
        window.history.replaceState(null, '', '/');
        setView('dashboard');
        pushNotification({
          kind: 'warning',
          title: 'Không có quyền truy cập',
          message:
            'Bạn không có quyền truy cập khu vực Giáo viên / Quản trị. Hệ thống đã chuyển về Trang chủ.',
        });
        return;
      }
      setView(resolved.tab);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAdmin, pushNotification]);

  // Realtime Firestore `onSnapshot` watcher on PaymentOrder status transitions:
  // immediately refreshes wallet balance from server and notifies the user as soon as
  // any order flips to `'paid'` or receives a SePay `webhookTxRef` (zero polling lag).
  useEffect(() => {
    if (authPhase !== 'ready') return;
    const transition = detectRealtimePaymentTransitions(
      prevOrderStatusMapRef.current,
      myPaymentOrders
    );
    prevOrderStatusMapRef.current = transition.nextSnapshotMap;

    if (transition.shouldRefreshWallet && accountUid) {
      void refreshUserProfileDocFromServer(accountUid).then((fresh) => {
        if (!fresh) return;
        setAccountDoc((prev) => (prev ? mergeLiveUserProfile(prev, fresh) : prev));
      });
    }

    for (const o of transition.newlyCreditedOrders) {
      pushNotification({
        kind: 'payment',
        title: 'Thanh toán & nạp Xu thành công!',
        message:
          o.note ||
          `Thanh toán ${o.packageTitle} (${o.transferCode}) đã được xác nhận! Xu & gói học đã được mở khóa ngay lập tức.`,
        detail: `Mã giao dịch: ${o.transferCode} · Số dư và quyền học đã đồng bộ realtime lên tài khoản STTL.`,
        mascotVariant: 'buddy',
        acknowledgeLabel: 'Tuyệt vời, tiếp tục học!',
      });
    }
  }, [authPhase, accountUid, myPaymentOrders, pushNotification]);

  // Superadmin realtime event-driven reconciliation via authenticated SSE stream:
  // immediately settles matching pending Firestore orders when SePay confirms a transfer
  // (replaces legacy 20s polling interval).
  const economyPricingRef = useRef(economyPricing);
  economyPricingRef.current = economyPricing;

  useEffect(() => {
    if (authPhase !== 'ready' || !isSuperadmin || !accountUid) return;
    let cancelled = false;

    const unsubscribe = subscribePaymentEventsStream({
      scope: 'admin',
      onPaymentMatched: (match) => {
        if (cancelled) return;
        const target = adminPaymentOrdersRef.current.find(
          (o) => o.id === match.orderId && o.status === 'pending' && !o.fulfilled
        );
        if (!target || reconcilingWebhookIdsRef.current.has(target.id)) return;
        reconcilingWebhookIdsRef.current.add(target.id);
        void superadminConfirmPaymentOrderPaid(accountUid, target, {
          webhookTxRef: match.webhookTxRef,
          claimOnServerFirst: !match.claimedByStudent,
          pricing: economyPricingRef.current,
        }).catch(() => {
          reconcilingWebhookIdsRef.current.delete(target.id);
        });
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authPhase, isSuperadmin, accountUid]);

  // Fetch server economy pricing, bank config fallback, referral code & missions state
  useEffect(() => {
    let cancelled = false;
    const refSeed =
      accountDoc?.studentCode || accountDoc?.accountId || accountDoc?.uid || '';
    const syncEconomy = async () => {
      const snap = await fetchEconomyState(refSeed || undefined);
      if (cancelled) return;
      setEconomyPricing(snap.pricing);
      if (snap.bankConfig) setServerBankFallback(snap.bankConfig);
      if (snap.myReferralCode) setMyReferralCode(snap.myReferralCode);
      setRedeemedReferralCode(snap.redeemedReferral?.referralCode ?? null);
      setClaimedMissions(snap.claimedMissions);
      if (snap.ok && snap.pendingReferralCoins > 0 && accountDoc) {
        const bonusRes = await claimPendingReferralBonus();
        if (!cancelled && bonusRes.ok && bonusRes.coinsGranted > 0) {
          const nextBal = Math.min(
            1_000_000,
            (accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS) + bonusRes.coinsGranted
          );
          setAccountDoc((prev) =>
            prev ? { ...prev, coinBalance: nextBal } : prev
          );
          try {
            await updateUserWalletInCloud(accountDoc.uid, { coinBalance: nextBal });
          } catch {
            // Best effort sync when Firestore is temporarily busy
          }
          if (bonusRes.message) {
            pushNotification({
              kind: 'coin',
              title: 'Nhận thưởng giới thiệu bạn bè!',
              message: bonusRes.message,
              mascotVariant: 'buddy',
              acknowledgeLabel: 'Nhận Xu & tiếp tục',
            });
          }
        }
      }
    };
    void syncEconomy();
    return () => {
      cancelled = true;
    };
  }, [authPhase, accountUid, accountDoc?.studentCode, storeOpen, pushNotification]);

  // Auto-open Xu Store & Top-Up Modal once on every fresh authenticated sign-in
  useEffect(() => {
    if (authPhase !== 'ready' || !accountDoc) {
      autoOpenedStoreUidRef.current = null;
      return;
    }
    if (guestMode || deviceConflict || view === 'exam') return;
    if (autoOpenedStoreUidRef.current === accountDoc.uid) return;
    autoOpenedStoreUidRef.current = accountDoc.uid;
    setStoreTab('topup');
    setStoreOpen(true);
  }, [authPhase, accountDoc, guestMode, deviceConflict, view]);

  const effectivePaymentConfig = useMemo(() => {
    if (isPaymentConfigReady(paymentConfig)) return paymentConfig;
    if (serverBankFallback && serverBankFallback.accountNumber.trim().length >= 4 && serverBankFallback.bankCode.trim().length >= 2) {
      return {
        ...paymentConfig,
        bankCode: serverBankFallback.bankCode,
        bankName: serverBankFallback.bankName || serverBankFallback.bankCode,
        accountNumber: serverBankFallback.accountNumber,
        accountName: serverBankFallback.accountName,
        transferPrefix: serverBankFallback.transferPrefix || paymentConfig.transferPrefix || 'HKICO',
        autoUnlockEnabled: serverBankFallback.autoUnlockEnabled,
        webhookInstructionsNote: serverBankFallback.webhookInstructionsNote || paymentConfig.webhookInstructionsNote,
      };
    }
    return paymentConfig;
  }, [paymentConfig, serverBankFallback]);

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
    if (
      authPhase !== 'ready' ||
      !accountUid ||
      !actorId ||
      (view !== 'messages' && view !== 'admin')
    ) {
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
    view,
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

  const activePassSubjects = useMemo<CourseSubject[]>(
    () => getActivePassSubjects(accountDoc?.subjectPasses, nowTick.getTime()),
    [accountDoc?.subjectPasses, nowTick]
  );

  // Load Weekly 7-Day Check-In, 3D Mascots, Honor Roll & Vietnam Festival Theme
  // (Replaces legacy automatic daily/weekly coin reset)
  useEffect(() => {
    let cancelled = false;
    const localSnapshot = loadLocalGamificationState(accountUid);
    setWeeklyCheckIn(localSnapshot.weeklyCheckIn);
    setOwnedMascots(localSnapshot.ownedMascots);
    setEquippedMascot(localSnapshot.equippedMascot);

    void fetchGamificationState(accountUid).then((res) => {
      if (cancelled) return;
      setWeeklyCheckIn(res.weeklyCheckIn);
      setOwnedMascots(res.ownedMascots);
      setEquippedMascot(res.equippedMascot);
      setGlobalFestivalTheme(res.festivalConfig.globalTheme);
    });

    void fetchHonorRollRecords().then((records) => {
      if (cancelled) return;
      setHonorRollRecords(records);
    });

    return () => {
      cancelled = true;
    };
  }, [accountUid]);

  const selectedFestivalTheme: FestivalThemeSelection =
    localFestivalOverride ?? globalFestivalTheme;

  const activeFestivalTheme = useMemo(
    () => resolveActiveFestivalTheme(selectedFestivalTheme, nowTick),
    [selectedFestivalTheme, nowTick]
  );

  // Sync full-site festival color palette (CSS custom properties on <html>),
  // reverting cleanly to default neutral palette while actively taking an exam.
  useEffect(() => {
    const appliedFestivalId = view === 'exam' ? 'default' : activeFestivalTheme.id;
    document.documentElement.dataset.festival = appliedFestivalId;
    return () => {
      document.documentElement.dataset.festival = 'default';
    };
  }, [activeFestivalTheme.id, view]);

  const weeklyCheckInStatus = useMemo(
    () => getWeeklyCheckInStatus(weeklyCheckIn, nowTick),
    [weeklyCheckIn, nowTick]
  );

  const handleSelectFestivalTheme = useCallback((selection: FestivalThemeSelection) => {
    setLocalFestivalOverride(selection);
    saveLocalFestivalOverride(selection);
  }, []);

  const handleToggleFestivalEffects = useCallback(() => {
    setFestivalEffectsEnabled((prev) => {
      const next = !prev;
      saveFestivalEffectsEnabled(next);
      return next;
    });
  }, []);

  const handleApplyGlobalFestivalTheme = useCallback(
    async (selection: FestivalThemeSelection) => {
      const res = await updateGlobalFestivalThemeOnServer(selection);
      if (res.ok) {
        setGlobalFestivalTheme(selection);
        setLocalFestivalOverride(null);
        saveLocalFestivalOverride(null);
      }
    },
    []
  );

  const handleEquipMascot = useCallback(
    async (mascotId: MascotId) => {
      setEquippedMascot(mascotId);
      await equipMascotOnServer(accountDoc?.uid ?? null, mascotId);
    },
    [accountDoc?.uid]
  );

  const handleClaimWeeklyCheckIn = useCallback(async (): Promise<{
    ok: boolean;
    message: string;
    unlockedMascotId?: MascotId | null;
  }> => {
    if (!accountDoc) {
      return { ok: false, message: 'Vui lòng đăng nhập để điểm danh 7 ngày nhận Xu.' };
    }
    const res = await claimWeeklyCheckInOnServer(accountDoc.uid);
    if (!res.ok) {
      return { ok: false, message: res.message };
    }
    if (res.weeklyCheckIn) setWeeklyCheckIn(res.weeklyCheckIn);
    if (res.ownedMascots) setOwnedMascots(res.ownedMascots);

    const coinsDelta = res.coinsGranted ?? 0;
    const aiDelta = res.aiCreditsGranted ?? 0;
    const nextCoins = (accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS) + coinsDelta;
    const nextAiCredits = (accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS) + aiDelta;

    setAccountDoc((prev) =>
      prev
        ? {
            ...prev,
            coinBalance: nextCoins,
            aiProCredits: nextAiCredits,
          }
        : prev
    );

    if (coinsDelta > 0 || aiDelta > 0) {
      void updateUserWalletInCloud(accountDoc.uid, {
        coinBalance: nextCoins,
        aiProCredits: nextAiCredits,
      }).catch((err) => {
        console.warn('Weekly check-in wallet sync warning:', err);
      });
    }

    if (res.unlockedMascotId) {
      pushNotification({
        kind: 'coin',
        title: 'Chúc mừng nhận Linh vật Mascot 3D Ngày 7!',
        message: res.message,
        mascotVariant: 'buddy',
        primaryAction: {
          label: 'Trang bị Mascot góc phải ngay',
          onClick: () => void handleEquipMascot(res.unlockedMascotId!),
        },
        acknowledgeLabel: 'Để sau',
      });
    }

    return {
      ok: true,
      message: res.message,
      unlockedMascotId: res.unlockedMascotId ?? null,
    };
  }, [accountDoc, handleEquipMascot, pushNotification]);

  const handleUnlockMascot = useCallback(
    async (mascotId: MascotId): Promise<{ ok: boolean; message: string }> => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để mua Linh vật Mascot 3D.' };
      }
      const purchaseRes = purchaseMascotWithCoins({
        mascotId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        ownedMascots,
      });
      if (!purchaseRes.ok) {
        return { ok: false, message: purchaseRes.errorVi };
      }

      setAccountDoc((prev) =>
        prev ? { ...prev, coinBalance: purchaseRes.nextCoinBalance } : prev
      );
      setOwnedMascots(purchaseRes.nextOwnedMascots);

      try {
        await updateUserWalletInCloud(accountDoc.uid, {
          coinBalance: purchaseRes.nextCoinBalance,
        });
      } catch (err) {
        console.warn('Mascot coin deduction cloud sync warning:', err);
      }

      const syncedOwned = await recordUnlockedMascotOnServer(accountDoc.uid, mascotId);
      setOwnedMascots(syncedOwned);
      return { ok: true, message: purchaseRes.messageVi };
    },
    [accountDoc, ownedMascots]
  );

  const handleCreateHonorRecord = useCallback(
    async (payload: CreateHonorRollPayload): Promise<{ ok: boolean; message?: string }> => {
      const res = await createHonorRollRecordOnServer({
        ...payload,
        nominatedByName: accountDoc?.displayName || 'Ban Chuyên môn SteamLab TL',
      });
      if (res.ok && res.records) {
        setHonorRollRecords(res.records);
      }
      return { ok: res.ok, message: res.message };
    },
    [accountDoc?.displayName]
  );

  const handleDeleteHonorRecord = useCallback(
    async (recordId: string): Promise<{ ok: boolean; message?: string }> => {
      const res = await deleteHonorRollRecordOnServer(recordId);
      if (res.ok && res.records) {
        setHonorRollRecords(res.records);
      }
      return { ok: res.ok, message: res.message };
    },
    []
  );

  const handleApplaudHonorRecord = useCallback(async (recordId: string) => {
    setHonorRollRecords((prev) =>
      prev.map((r) => (r.id === recordId ? { ...r, applauseCount: r.applauseCount + 1 } : r))
    );
    const res = await applaudHonorRollRecord(recordId);
    if (res.ok && typeof res.applauseCount === 'number') {
      setHonorRollRecords((prev) =>
        prev.map((r) =>
          r.id === recordId ? { ...r, applauseCount: res.applauseCount! } : r
        )
      );
    }
  }, []);

  const allowedSubjects = useMemo<CourseSubject[]>(() => {
    if (isGuest) return ['scratch', 'blockly', 'python'];
    if (!accountDoc) return ['blockly'];
    return getAllowedSubjectsForAccount({
      role: accountDoc.role,
      teacherAllowedSubjects: accountDoc.allowedSubjects ?? null,
      unlockedSubjects: accountDoc.unlockedSubjects ?? null,
      activePassSubjects,
      classSubject: myClass?.subject ?? null,
      preferredSubject: accountDoc.preferredSubject ?? null,
      grade: accountDoc.grade,
    });
  }, [accountDoc, activePassSubjects, myClass, isGuest]);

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

  // --- Smart Usage-Based & Periodic Re-Rating Prompt Controller ---
  const smartRatingAccountKey = useMemo(() => {
    if (isGuest || !accountDoc) return 'guest';
    return accountDoc.uid || accountDoc.accountId || 'guest';
  }, [isGuest, accountDoc]);

  const currentRatingVisitorRole: TrafficVisitorRole = useMemo(() => {
    if (isGuest || !accountDoc) return 'guest';
    if (accountDoc.role === 'superadmin') return 'superadmin';
    if (accountDoc.role === 'teacher') return 'teacher';
    return 'student';
  }, [isGuest, accountDoc]);

  const isUserActiveInApp = (authPhase === 'ready' && Boolean(accountDoc)) || isGuest;

  // Hydrate last rating metadata from server/Firestore so switching devices respects periodic cadence
  useEffect(() => {
    if (!isUserActiveInApp || currentRatingVisitorRole === 'superadmin') return;
    let active = true;
    autoRatingTriggeredThisSessionRef.current = false;
    void fetchMyWebsiteRatings().then((mine) => {
      if (!active || mine.length === 0) return;
      const sorted = [...mine].sort(
        (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
      );
      const latest = sorted[0];
      const latestMs = Date.parse(latest.createdAt);
      if (!Number.isFinite(latestMs)) return;
      const cur = loadSmartRatingState(smartRatingAccountKey);
      const needsSync =
        cur.ratingCount < mine.length ||
        cur.lastRatedAtMs === null ||
        latestMs > cur.lastRatedAtMs;
      if (needsSync) {
        saveSmartRatingState(smartRatingAccountKey, {
          ...cur,
          lastRatedAtMs: latestMs,
          lastRatedStars: latest.stars,
          ratingCount: Math.max(cur.ratingCount, mine.length),
          examsCompletedAtLastRating: Math.max(cur.examsCompletedAtLastRating, attempts.length),
        });
      }
    });
    return () => {
      active = false;
    };
  }, [isUserActiveInApp, currentRatingVisitorRole, smartRatingAccountKey]);

  const ratingUiBusy =
    view === 'exam' ||
    ratingModalOpen ||
    storeOpen ||
    chatbotOpen ||
    studyDocModal !== null ||
    legalModalDoc !== null ||
    deviceConflict !== null ||
    deviceDisplacedMessage !== null ||
    notificationQueue.length > 0;

  useEffect(() => {
    if (!isUserActiveInApp || currentRatingVisitorRole === 'superadmin') return;
    const TICK_SEC = 15;
    const timer = window.setInterval(() => {
      if (document.visibilityState !== 'visible') return;
      sessionDwellSecRef.current += TICK_SEC;
      const cur = loadSmartRatingState(smartRatingAccountKey);
      const updated = {
        ...cur,
        activeSecondsTotal: cur.activeSecondsTotal + TICK_SEC,
        activeSecondsSinceLastRating: cur.activeSecondsSinceLastRating + TICK_SEC,
      };
      saveSmartRatingState(smartRatingAccountKey, updated);

      if (autoRatingTriggeredThisSessionRef.current || ratingUiBusy) return;
      const decision = evaluateSmartRatingPrompt({
        state: updated,
        nowMs: Date.now(),
        sessionDwellSec: sessionDwellSecRef.current,
        completedExamsCount: attempts.length,
        userRole: currentRatingVisitorRole,
        isBusyOrInExam: ratingUiBusy,
      });
      if (decision.shouldPrompt) {
        autoRatingTriggeredThisSessionRef.current = true;
        setAutoRatingPrompt(decision);
        setRatingModalOpen(true);
      }
    }, TICK_SEC * 1000);
    return () => window.clearInterval(timer);
  }, [
    isUserActiveInApp,
    currentRatingVisitorRole,
    smartRatingAccountKey,
    attempts.length,
    ratingUiBusy,
  ]);

  const handleOpenManualRating = useCallback(() => {
    setAutoRatingPrompt(null);
    setRatingModalOpen(true);
  }, []);

  const handleCloseRatingModal = useCallback(() => {
    if (autoRatingPrompt?.shouldPrompt) {
      const cur = loadSmartRatingState(smartRatingAccountKey);
      saveSmartRatingState(smartRatingAccountKey, markSmartRatingSnoozed(cur));
    }
    setRatingModalOpen(false);
    setAutoRatingPrompt(null);
  }, [autoRatingPrompt, smartRatingAccountKey]);

  const handleSnoozeAutoRatingPrompt = useCallback(() => {
    const cur = loadSmartRatingState(smartRatingAccountKey);
    saveSmartRatingState(smartRatingAccountKey, markSmartRatingSnoozed(cur));
    setRatingModalOpen(false);
    setAutoRatingPrompt(null);
  }, [smartRatingAccountKey]);

  const handleSmartRatingSubmitted = useCallback(
    (stars: StarRatingValue) => {
      const cur = loadSmartRatingState(smartRatingAccountKey);
      saveSmartRatingState(
        smartRatingAccountKey,
        markSmartRatingSubmitted(cur, stars, attempts.length)
      );
      setAutoRatingPrompt(null);
    },
    [smartRatingAccountKey, attempts.length]
  );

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
      xp: accountDoc.xp,
      level: accountDoc.level,
      streakDays: accountDoc.streakDays,
      longestStreak: accountDoc.longestStreak,
      badgeIds: accountDoc.badgeIds,
      weeklyXp: accountDoc.weeklyXp,
      weeklyXpWeekKey: accountDoc.weeklyXpWeekKey,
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
      if (!code) return;
      if (code === 'auth/unauthorized-domain') {
        setAuthError(
          formatUnauthorizedDomainError(
            window.location.hostname,
            auth.app.options.projectId
          )
        );
        return;
      }
      if (code === 'auth/network-request-failed') {
        setAuthError(
          'Mất kết nối mạng khi hoàn tất đăng nhập Google. Vui lòng kiểm tra Wi-Fi/4G và thử lại.'
        );
        return;
      }
      const message = err instanceof Error ? err.message : String(err ?? '');
      setAuthError(
        message
          ? `Đăng nhập Google qua chuyển hướng gặp lỗi (${code}): ${message}`
          : 'Không thể hoàn tất đăng nhập Google qua chuyển hướng. Vui lòng thử lại.'
      );
    });
  }, []);

  const handleGoogleSignIn = useCallback(
    async (roleTab: 'student' | 'teacher' | 'parent' = 'teacher') => {
      preferredLoginRoleRef.current = roleTab;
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
        if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
          setAuthError('Bạn đã đóng cửa sổ đăng nhập Google trước khi hoàn tất.');
          return;
        }
        setAuthError(
          error instanceof Error
            ? `Đăng nhập Google không thành công: ${error.message}`
            : 'Không thể mở cửa sổ đăng nhập Google.'
        );
      }
    },
    []
  );

  const handleCodePasswordSignIn = useCallback(
    async (studentCode: string, password: string) => {
      preferredLoginRoleRef.current = 'student';
      setAuthError(null);
      skipNextAuthResolveRef.current = true;
      try {
        const res = await signInWithStudentCodeAndPassword(studentCode, password);
        if (res.ok) {
          await enterSessionWithDeviceCheck(res.userDoc, {
            isCodeLogin: true,
            resetViewToDashboard: true,
          });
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
    [enterSessionWithDeviceCheck]
  );

  const handleTeacherCodeSignIn = useCallback(
    async (teacherCode: string, password: string) => {
      preferredLoginRoleRef.current = 'teacher';
      setAuthError(null);
      skipNextAuthResolveRef.current = true;
      try {
        const res = await signInWithTeacherCodeAndPassword(teacherCode, password);
        if (res.ok) {
          await enterSessionWithDeviceCheck(res.userDoc, {
            isCodeLogin: true,
            resetViewToDashboard: true,
          });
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
              : 'Đăng nhập bằng Mã giáo viên không thành công.',
        };
      }
    },
    [enterSessionWithDeviceCheck]
  );

  const handleParentCodeSignIn = useCallback(
    async (studentCode: string, password: string) => {
      preferredLoginRoleRef.current = 'parent';
      setAuthError(null);
      skipNextAuthResolveRef.current = true;
      try {
        const res = await signInAsParentWithStudentCode(studentCode, password);
        if (res.ok) {
          await enterSessionWithDeviceCheck(res.userDoc, {
            isCodeLogin: true,
            resetViewToDashboard: true,
          });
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
              : 'Đăng nhập Phụ huynh không thành công.',
        };
      }
    },
    [enterSessionWithDeviceCheck]
  );

  const handleLinkGoogleParent = useCallback(
    async (studentCode: string, password: string) => {
      preferredLoginRoleRef.current = 'parent';
      setAuthError(null);
      try {
        const res = await linkGoogleParentToStudent(studentCode, password);
        if (res.ok) {
          setPendingParentLink(null);
          await enterSessionWithDeviceCheck(res.userDoc, {
            isCodeLogin: false,
            resetViewToDashboard: true,
          });
          return { ok: true };
        }
        return res;
      } catch (error) {
        return {
          ok: false,
          errorVi:
            error instanceof Error
              ? error.message
              : 'Không thể liên kết tài khoản Phụ huynh với học sinh.',
        };
      }
    },
    [enterSessionWithDeviceCheck]
  );

  const handleCancelPendingParentLink = useCallback(async () => {
    setPendingParentLink(null);
    await signOut(auth).catch(() => {});
  }, []);

  const handleSignOut = useCallback(async () => {
    skipNextAuthResolveRef.current = false;
    const current = auth.currentUser;
    const activeSlot = claimedDeviceSession;
    setClaimedDeviceSession(null);
    pendingDeviceLoginRef.current = null;
    setDeviceConflict(null);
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
      if (activeSlot) {
        await releaseDeviceSlotIfOwned({
          profileId: activeSlot.profileId,
          slotType: activeSlot.slotType,
          deviceId: activeSlot.deviceId,
        });
      }
      if (current.isAnonymous) {
        try {
          await Promise.all([
            deleteDoc(doc(db, 'student_sessions', current.uid)).catch(() => {}),
            deleteDoc(doc(db, 'teacher_sessions', current.uid)).catch(() => {}),
          ]);
        } catch {
          // Best-effort cleanup
        }
      }
      setPendingParentLink(null);
      setParentChildProfile(null);
      setParentChildAttempts([]);
      setParentChildClass(null);
      await signOut(auth);
    }
  }, [claimedDeviceSession]);

  // Realtime single-device slot displacement watcher (Zalo-style)
  useEffect(() => {
    if (authPhase !== 'ready' || isGuest || !claimedDeviceSession) return;
    return subscribeDeviceSlotWatcher({
      profileId: claimedDeviceSession.profileId,
      slotType: claimedDeviceSession.slotType,
      localDeviceId: claimedDeviceSession.deviceId,
      localSessionNonce: claimedDeviceSession.sessionNonce,
      onDisplaced: (remoteDeviceLabel) => {
        const slotTierVi = getDeviceSlotLabelVi(claimedDeviceSession.slotType);
        setDeviceDisplacedMessage(
          `Tài khoản của bạn vừa được đăng nhập trên thiết bị ${slotTierVi} khác (${remoteDeviceLabel}). Thiết bị này sẽ tự động đăng xuất để bảo vệ tài khoản và tiến độ thi.`
        );
        setClaimedDeviceSession(null);
        skipNextAuthResolveRef.current = false;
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
        const current = auth.currentUser;
        if (current) {
          if (current.isAnonymous) {
            void deleteDoc(doc(db, 'student_sessions', current.uid)).catch(() => {});
          }
          void signOut(auth);
        }
      },
    });
  }, [authPhase, isGuest, claimedDeviceSession]);

  const handleCancelDeviceConflict = useCallback(async () => {
    setDeviceConflictBusy(true);
    try {
      setDeviceConflict(null);
      pendingDeviceLoginRef.current = null;
      skipNextAuthResolveRef.current = false;
      const current = auth.currentUser;
      if (current) {
        if (current.isAnonymous) {
          await deleteDoc(doc(db, 'student_sessions', current.uid)).catch(() => {});
        }
        await signOut(auth);
      }
    } finally {
      setDeviceConflictBusy(false);
    }
  }, []);

  const handleConfirmDeviceTakeover = useCallback(async () => {
    const pending = pendingDeviceLoginRef.current;
    if (!pending) {
      setDeviceConflict(null);
      return;
    }
    setDeviceConflictBusy(true);
    try {
      await finalizeAuthenticatedSession(
        pending.userDoc,
        pending.slotType,
        pending.deviceId,
        { resetViewToDashboard: pending.isCodeLogin }
      );
    } catch (error) {
      setAuthError(
        error instanceof Error
          ? error.message
          : 'Không thể chuyển phiên đăng nhập sang thiết bị này.'
      );
      setDeviceConflict(null);
      pendingDeviceLoginRef.current = null;
    } finally {
      setDeviceConflictBusy(false);
    }
  }, [finalizeAuthenticatedSession]);

  const handleOpenStore = useCallback((tab: StoreTabId = 'courses') => {
    setStoreTab(tab);
    setStoreOpen(true);
  }, []);

  const handleRequestSignInFromGuest = useCallback((reason?: string) => {
    setGuestMode(false);
    setStoreOpen(false);
    setChatbotOpen(false);
    setStudyDocModal(null);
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

  const handleOpenCurriculumLesson = useCallback(
    (lessonKey: string): boolean => {
      if (!canGuestOpenLesson(guestUsage, lessonKey)) {
        return false;
      }
      if (!guestUsage.curriculumLessonsOpened.includes(lessonKey)) {
        const next = saveGuestUsage({
          ...guestUsage,
          curriculumLessonsOpened: [...guestUsage.curriculumLessonsOpened, lessonKey],
        });
        setGuestUsage(next);
      }
      return true;
    },
    [guestUsage]
  );

  const handleOpenStudyDoc = useCallback(
    (url: string, title: string, page?: number, subject?: CourseSubject) => {
      setStudyDocModal({
        url,
        title,
        page,
        subject: subject ?? effectiveSubject,
      });
    },
    [effectiveSubject]
  );

  const getCommonDocAccess = useCallback(
    (subject: CourseSubject) =>
      evaluateCommonStudyDocAccess({
        role: accountDoc?.role ?? 'student',
        isGuest,
        subject,
        unlockedSubjects: accountDoc?.unlockedSubjects,
        subjectPasses: accountDoc?.subjectPasses,
        classSubject: myClass?.subject ?? null,
        docPasses: accountDoc?.docPasses,
        nowMs: nowTick.getTime(),
      }),
    [
      accountDoc?.role,
      accountDoc?.unlockedSubjects,
      accountDoc?.subjectPasses,
      accountDoc?.docPasses,
      isGuest,
      myClass?.subject,
      nowTick,
    ]
  );

  const handleUnlockDocPassWithCoins = useCallback(
    async (
      subject: CourseSubject,
      planId: StudyDocPassPlanId
    ): Promise<{ ok: boolean; message: string }> => {
      if (!accountDoc || isGuest) {
        return {
          ok: false,
          message: 'Vui lòng đăng nhập tài khoản STTL để mở khóa tài liệu bằng Xu.',
        };
      }
      const prevCoins = accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS;
      const prevDocPasses = accountDoc.docPasses;
      const res = unlockDocPassWithCoins({
        coinBalance: prevCoins,
        docPasses: prevDocPasses,
        subject,
        planId,
        nowMs: Date.now(),
      });
      if (!res.ok) {
        return { ok: false, message: res.errorVi };
      }

      setAccountDoc((prev) =>
        prev
          ? {
              ...prev,
              coinBalance: res.nextCoinBalance,
              docPasses: res.nextDocPasses,
            }
          : prev
      );
      setNowTick(new Date());

      try {
        await updateUserWalletInCloud(accountDoc.uid, {
          coinBalance: res.nextCoinBalance,
          docPasses: res.nextDocPasses,
        });
      } catch (err) {
        setAccountDoc((prev) =>
          prev
            ? {
                ...prev,
                coinBalance: prevCoins,
                docPasses: prevDocPasses,
              }
            : prev
        );
        return {
          ok: false,
          message:
            err instanceof Error
              ? `Chưa lưu được vé đọc tài liệu lên Cloud: ${err.message}`
              : 'Chưa lưu được vé đọc tài liệu lên Cloud.',
        };
      }

      pushNotification({
        kind: 'document',
        title: `Đã mở khóa tài liệu ${SUBJECT_INFO[subject].label}!`,
        message: res.messageVi,
        detail:
          'Tài liệu đang bật lá chắn chống chụp màn hình & thủy vân định danh cá nhân. Hệ thống sẽ tự động khóa khi hết thời hạn.',
        mascotVariant: 'guardian',
        acknowledgeLabel: 'Bắt đầu đọc tài liệu',
      });
      return { ok: true, message: res.messageVi };
    },
    [accountDoc, isGuest, pushNotification]
  );

  const handleConsumeAiProCredit = useCallback(() => {
    if (!accountDoc || isAdmin) return;
    const nextCredits = Math.max(0, (accountDoc.aiProCredits ?? 0) - 1);
    setAccountDoc((prev) =>
      prev ? { ...prev, aiProCredits: nextCredits } : prev
    );
    void updateUserWalletInCloud(accountDoc.uid, { aiProCredits: nextCredits }).catch(
      (err) => {
        console.warn(
          'AI credit sync skipped:',
          err instanceof Error ? err.message : err
        );
      }
    );
  }, [accountDoc, isAdmin]);

  const applyWalletMutation = useCallback(
    async (
      result:
        | {
            ok: true;
            coinBalance: number;
            unlockedSubjects: CourseSubject[];
            subjectPasses: SubjectPassMap;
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
      const prevSnapshot = {
        coinBalance: accountDoc.coinBalance,
        unlockedSubjects: accountDoc.unlockedSubjects,
        subjectPasses: accountDoc.subjectPasses,
        unlockedAvatars: accountDoc.unlockedAvatars,
        aiProCredits: accountDoc.aiProCredits,
      };
      setAccountDoc((prev) =>
        prev
          ? {
              ...prev,
              coinBalance: result.coinBalance,
              unlockedSubjects: result.unlockedSubjects,
              subjectPasses: result.subjectPasses,
              unlockedAvatars: result.unlockedAvatars,
              aiProCredits: result.aiProCredits,
            }
          : prev
      );
      try {
        await updateUserWalletInCloud(accountDoc.uid, {
          coinBalance: result.coinBalance,
          unlockedSubjects: result.unlockedSubjects,
          subjectPasses: result.subjectPasses,
          unlockedAvatars: result.unlockedAvatars,
          aiProCredits: result.aiProCredits,
        });
      } catch (err) {
        setAccountDoc((prev) => (prev ? { ...prev, ...prevSnapshot } : prev));
        return {
          ok: false,
          message:
            err instanceof Error
              ? err.message
              : 'Chưa thể lưu giao dịch lên ví Cloud. Vui lòng thử lại.',
        };
      }
      return { ok: true, message: result.messageVi };
    },
    [accountDoc]
  );

  const handleActivatePracticePass = useCallback(
    async (subject: CourseSubject, planId: PracticePassPlanId) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để kích hoạt Thẻ Luyện Tập.' };
      }
      const permanentSubjects = getAllowedSubjectsForAccount({
        role: accountDoc.role,
        teacherAllowedSubjects: accountDoc.allowedSubjects ?? null,
        unlockedSubjects: accountDoc.unlockedSubjects ?? null,
        classSubject: myClass?.subject ?? null,
        preferredSubject: accountDoc.preferredSubject ?? null,
        grade: accountDoc.grade,
      });
      const res = activatePracticePassWithCoins({
        subject,
        planId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        currentPermanentSubjects: permanentSubjects,
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        subjectPasses: accountDoc.subjectPasses ?? {},
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
        pricing: economyPricing,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, myClass?.subject, applyWalletMutation, economyPricing]
  );

  const handleActivateAllPasses = useCallback(
    async (planId: PracticePassPlanId) => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để kích hoạt Combo Thẻ Luyện Tập.' };
      }
      const permSubjects = getAllowedSubjectsForAccount({
        role: accountDoc.role,
        teacherAllowedSubjects: accountDoc.allowedSubjects ?? null,
        unlockedSubjects: accountDoc.unlockedSubjects ?? null,
        classSubject: myClass?.subject ?? null,
        preferredSubject: accountDoc.preferredSubject ?? null,
        grade: accountDoc.grade,
      });
      const res = activateAllPassesWithCoins({
        planId,
        coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
        currentPermanentSubjects: permSubjects,
        unlockedSubjects: accountDoc.unlockedSubjects ?? [],
        subjectPasses: accountDoc.subjectPasses ?? {},
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
        pricing: economyPricing,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, myClass?.subject, applyWalletMutation, economyPricing]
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
        subjectPasses: accountDoc.subjectPasses ?? {},
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, applyWalletMutation]
  );

  const handleOpenMysteryGift = useCallback(async () => {
    if (!accountDoc) {
      return { ok: false, message: 'Vui lòng đăng nhập để mở Hộp Quà 3D Bí Ẩn.' };
    }
    const res = openKidMysteryGiftBox({
      coinBalance: accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS,
      unlockedAvatars: accountDoc.unlockedAvatars ?? [],
      unlockedSubjects: accountDoc.unlockedSubjects ?? [],
      subjectPasses: accountDoc.subjectPasses ?? {},
      aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
    });
    const applied = await applyWalletMutation(res);
    return {
      ...applied,
      rewardAvatarId: res.ok ? res.rewardAvatarId : undefined,
    };
  }, [accountDoc, applyWalletMutation]);

  const handleEquipAvatar = useCallback(
    async (avatarId: AvatarId) => {
      if (!accountDoc) return;
      const prevAvatarId = accountDoc.avatarId;
      setAccountDoc((prev) => (prev ? { ...prev, avatarId } : prev));
      try {
        await updateUserWalletInCloud(accountDoc.uid, { avatarId });
      } catch (err) {
        setAccountDoc((prev) =>
          prev ? { ...prev, avatarId: prevAvatarId } : prev
        );
        console.warn(
          'Avatar equip sync failed:',
          err instanceof Error ? err.message : err
        );
      }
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
        subjectPasses: accountDoc.subjectPasses ?? {},
        unlockedAvatars: accountDoc.unlockedAvatars ?? [],
        aiProCredits: accountDoc.aiProCredits ?? DEFAULT_WELCOME_AI_CREDITS,
        pricing: economyPricing,
      });
      return applyWalletMutation(res);
    },
    [accountDoc, applyWalletMutation, economyPricing]
  );

  const handleRedeemCode = useCallback(
    async (rawCode: string): Promise<{ ok: boolean; message: string }> => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để nhập mã tặng Xu.' };
      }
      const mySeed = accountDoc.studentCode || accountDoc.accountId || accountDoc.uid;
      const res = await redeemPromoOrReferralCode({ code: rawCode, myRefSeed: mySeed });
      if (!res.ok || !res.coinsGranted) {
        return { ok: false, message: res.message };
      }
      const prevCoins = accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS;
      const nextCoins = Math.min(1_000_000, prevCoins + res.coinsGranted);
      setAccountDoc((prev) => (prev ? { ...prev, coinBalance: nextCoins } : prev));
      try {
        await updateUserWalletInCloud(accountDoc.uid, { coinBalance: nextCoins });
      } catch (err) {
        setAccountDoc((prev) => (prev ? { ...prev, coinBalance: prevCoins } : prev));
        return {
          ok: false,
          message:
            err instanceof Error
              ? `Chưa lưu được +${res.coinsGranted} Xu lên ví Cloud: ${err.message}`
              : `Chưa lưu được +${res.coinsGranted} Xu lên ví Cloud.`,
        };
      }
      if (res.kind === 'referral') {
        setRedeemedReferralCode(rawCode.trim().toUpperCase());
      }
      pushNotification({
        kind: 'coin',
        title: 'Nhập mã nhận thưởng thành công!',
        message: res.message,
        mascotVariant: 'buddy',
        acknowledgeLabel: 'Đã nhận thưởng',
      });
      return { ok: true, message: res.message };
    },
    [accountDoc, pushNotification]
  );

  const { dailyExamDoneToday, weeklyHighAccuracyDone } = useMemo(() => {
    const now = new Date();
    const todayKey = getGmt7DateKey(now);
    const weekKey = getGmt7WeekKey(now);
    let examToday = false;
    let highAccWeek = false;
    for (const att of attempts) {
      const ts = att.completedAt || att.startedAt;
      if (!ts) continue;
      const d = new Date(ts);
      if (!Number.isFinite(d.getTime())) continue;
      if (getGmt7DateKey(d) === todayKey) examToday = true;
      if (
        getGmt7WeekKey(d) === weekKey &&
        att.score.accuracyPercent >= 80 &&
        att.score.totalQuestions >= 5
      ) {
        highAccWeek = true;
      }
    }
    return { dailyExamDoneToday: examToday, weeklyHighAccuracyDone: highAccWeek };
  }, [attempts]);

  const handleClaimMission = useCallback(
    async (missionId: CoinMissionId): Promise<{ ok: boolean; message: string }> => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để nhận thưởng nhiệm vụ.' };
      }
      const eligible =
        missionId === 'daily_checkin'
          ? true
          : missionId === 'daily_exam'
          ? dailyExamDoneToday
          : weeklyHighAccuracyDone;
      const res = await claimCoinMissionOnServer({ missionId, eligible });
      if (!res.ok || !res.coinsGranted) {
        return { ok: false, message: res.message };
      }
      const periodKey = getMissionPeriodKey(missionId, new Date());
      const prevClaimed = claimedMissions;
      const nextClaimed =
        res.claimedMissions && res.claimedMissions.length > 0
          ? res.claimedMissions
          : Array.from(new Set([...prevClaimed, periodKey]));
      setClaimedMissions(nextClaimed);

      const prevCoins = accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS;
      const nextCoins = Math.min(1_000_000, prevCoins + res.coinsGranted);
      const actualAdded = Math.max(0, nextCoins - prevCoins);

      setAccountDoc((prev) => (prev ? { ...prev, coinBalance: nextCoins } : prev));
      try {
        await updateUserWalletInCloud(accountDoc.uid, { coinBalance: nextCoins });
      } catch (err) {
        setAccountDoc((prev) => (prev ? { ...prev, coinBalance: prevCoins } : prev));
        return {
          ok: false,
          message:
            err instanceof Error
              ? `Chưa lưu được +${res.coinsGranted} Xu lên ví Cloud: ${err.message}`
              : `Chưa lưu được +${res.coinsGranted} Xu lên ví Cloud.`,
        };
      }

      const finalMsg =
        actualAdded > 0
          ? `${res.message} (Số dư ví: ${nextCoins.toLocaleString('vi-VN')} Xu)`
          : `${res.message} (Ví đã đạt hạn mức tối đa 1.000.000 Xu)`;
      pushNotification({
        kind: 'coin',
        title: 'Hoàn thành nhiệm vụ nhận Xu!',
        message: finalMsg,
        mascotVariant: 'buddy',
        acknowledgeLabel: 'Nhận Xu ngay',
      });
      return { ok: true, message: finalMsg };
    },
    [accountDoc, claimedMissions, dailyExamDoneToday, weeklyHighAccuracyDone, pushNotification]
  );

  const permanentSubjects = useMemo<CourseSubject[]>(() => {
    if (!accountDoc) return [];
    return getAllowedSubjectsForAccount({
      role: accountDoc.role,
      teacherAllowedSubjects: accountDoc.allowedSubjects ?? null,
      unlockedSubjects: accountDoc.unlockedSubjects ?? null,
      classSubject: myClass?.subject ?? null,
      preferredSubject: accountDoc.preferredSubject ?? null,
      grade: accountDoc.grade,
    });
  }, [accountDoc, myClass?.subject]);

  const handleCreatePaymentOrder = useCallback(
    async (params: {
      packageId: string;
      autoUnlockMode: PaymentAutoUnlockMode;
      targetSubject?: '' | CourseSubject;
      targetPassPlan?: PaymentPassPlanChoice;
    }): Promise<
      | { ok: true; order: PaymentOrder; messageVi?: string }
      | { ok: false; message: string }
    > => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để nạp Xu HKICO.' };
      }
      try {
        const res = await createStudentPaymentOrder({
          userDoc: accountDoc,
          packageId: params.packageId,
          autoUnlockMode: params.autoUnlockMode,
          targetSubject: params.targetSubject,
          targetPassPlan: params.targetPassPlan,
          paymentConfig: effectivePaymentConfig,
          pricing: economyPricing,
        });
        if (!res.ok) {
          return { ok: false, message: res.errorVi };
        }
        if (res.immediateWebhookPaid) {
          const claimRes = await claimOrderWebhookPayment({
            userDoc: accountDoc,
            order: res.order,
            permanentSubjects,
            pricing: economyPricing,
          });
          if (claimRes.ok) {
            pushNotification({
              kind: 'payment',
              title: 'Thanh toán đã khớp tự động!',
              message: claimRes.messageVi,
              mascotVariant: 'buddy',
              acknowledgeLabel: 'Xác nhận',
            });
            return { ok: true, order: res.order, messageVi: claimRes.messageVi };
          }
        }
        return { ok: true, order: res.order };
      } catch (err) {
        return {
          ok: false,
          message:
            err instanceof Error ? err.message : 'Không thể tạo đơn nạp Xu lúc này.',
        };
      }
    },
    [accountDoc, effectivePaymentConfig, permanentSubjects, economyPricing, pushNotification]
  );

  const handleReportPaymentPaid = useCallback(async (orderId: string) => {
    await markOrderStudentReportedPaid(orderId);
  }, []);

  const handleCancelPaymentOrder = useCallback(async (orderId: string) => {
    await cancelStudentPaymentOrder(orderId);
  }, []);

  const handleCheckWebhookPaymentOrder = useCallback(
    async (order: PaymentOrder): Promise<{ ok: boolean; message: string; paid?: boolean }> => {
      if (!accountDoc) {
        return { ok: false, message: 'Vui lòng đăng nhập để kiểm tra thanh toán.' };
      }
      if (order.fulfilled || order.status === 'paid') {
        return {
          ok: true,
          paid: true,
          message: order.note || 'Đơn hàng đã được xác nhận và mở gói thành công.',
        };
      }
      if (order.webhookTxRef) {
        return {
          ok: true,
          paid: true,
          message: order.note || 'Đã nhận thanh toán tự động và cộng vào tài khoản của bạn.',
        };
      }
      const statusRes = await checkOrderWebhookStatus(order);
      if (!statusRes.ok || !statusRes.webhookPaid) {
        if (statusRes.ok && statusRes.autoSyncConfigured === false) {
          return {
            ok: false,
            paid: false,
            message:
              'Máy chủ chưa bật khóa đồng bộ tự động SePay (SEPAY_API_TOKEN / PAYMENT_WEBHOOK_SECRET). Vui lòng cấu hình trong AI Studio Secrets hoặc bấm "Tôi đã chuyển khoản".',
          };
        }
        if (statusRes.ok && statusRes.lastSepaySyncError) {
          return {
            ok: false,
            paid: false,
            message: `Chưa nhận được tín hiệu SePay (${statusRes.lastSepaySyncError}). Vui lòng kiểm tra cấu hình SePay hoặc đợi vài giây rồi thử lại.`,
          };
        }
        return {
          ok: false,
          paid: false,
          message:
            'SePay chưa ghi nhận giao dịch khớp mã chuyển khoản này. Hệ thống đang lắng nghe tín hiệu theo thời gian thực và sẽ tự động cộng Xu ngay khi tiền về tài khoản.',
        };
      }
      const claimRes = await claimOrderWebhookPayment({
        userDoc: accountDoc,
        order,
        permanentSubjects,
        pricing: economyPricing,
      });
      if (!claimRes.ok) {
        return { ok: false, paid: false, message: claimRes.errorVi };
      }
      pushNotification({
        kind: 'payment',
        title: 'Đã nhận thanh toán & cộng Xu!',
        message: claimRes.messageVi,
        mascotVariant: 'buddy',
        acknowledgeLabel: 'Tuyệt vời!',
      });
      return { ok: true, paid: true, message: claimRes.messageVi };
    },
    [accountDoc, permanentSubjects, economyPricing, pushNotification]
  );

  // Realtime event-driven auto-claim for students & teachers:
  // 1) Firestore `onSnapshot` (`subscribeMyPaymentOrders` + `subscribeUserProfileDoc`) updates
  //    wallet balance & order status immediately whenever a PaymentOrder flips to `'paid'`.
  // 2) Authenticated SSE push stream (`/api/payments/events`) delivers instant `payment_matched`
  //    events the moment SePay confirms a transfer — completely eliminating the legacy 8s `setInterval` loop.
  const pendingUnclaimedOrdersKey = useMemo(
    () =>
      myPaymentOrders
        .filter((o) => o.status === 'pending' && !o.fulfilled && !o.webhookTxRef.trim())
        .map((o) => o.id)
        .join(','),
    [myPaymentOrders]
  );

  const accountDocRef = useRef(accountDoc);
  accountDocRef.current = accountDoc;
  const permanentSubjectsRef = useRef(permanentSubjects);
  permanentSubjectsRef.current = permanentSubjects;

  useEffect(() => {
    if (authPhase !== 'ready' || isGuest || !accountUid || !pendingUnclaimedOrdersKey) return;
    let cancelled = false;

    const claimMatchedOrder = async (orderId: string) => {
      const currentDoc = accountDocRef.current;
      if (cancelled || !currentDoc || claimingWebhookIdsRef.current.has(orderId)) return;
      const targetOrder = myPaymentOrdersRef.current.find(
        (o) =>
          o.id === orderId &&
          o.status === 'pending' &&
          !o.fulfilled &&
          !o.webhookTxRef.trim()
      );
      if (!targetOrder) return;

      claimingWebhookIdsRef.current.add(orderId);
      try {
        const claimRes = await claimOrderWebhookPayment({
          userDoc: currentDoc,
          order: targetOrder,
          permanentSubjects: permanentSubjectsRef.current,
          pricing: economyPricingRef.current,
        });
        if (!cancelled && claimRes.ok) {
          pushNotification({
            kind: 'payment',
            title: 'SePay đã tự động xác nhận nạp Xu!',
            message: claimRes.messageVi,
            mascotVariant: 'buddy',
            acknowledgeLabel: 'Đã nhận Xu',
          });
        } else if (!claimRes.ok) {
          claimingWebhookIdsRef.current.delete(orderId);
        }
      } catch {
        claimingWebhookIdsRef.current.delete(orderId);
      }
    };

    // One-shot self-heal registration for pending Firestore orders (no polling interval)
    const pendingOrders = myPaymentOrdersRef.current
      .filter((o) => o.status === 'pending' && !o.fulfilled && !o.webhookTxRef.trim())
      .slice(0, 5);
    void (async () => {
      for (const order of pendingOrders) {
        if (cancelled) break;
        const reg = await registerPendingOrderWithServer(order);
        if (!cancelled && reg.ok && reg.webhookPaid) {
          void claimMatchedOrder(order.id);
        }
      }
    })();

    const unsubscribe = subscribePaymentEventsStream({
      scope: 'user',
      onPaymentMatched: (event) => {
        if (cancelled) return;
        void claimMatchedOrder(event.orderId);
      },
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [authPhase, isGuest, accountUid, pendingUnclaimedOrdersKey]);

  const handleSelectSubject = useCallback(
    (subject: CourseSubject) => {
      if (!isSubjectAllowed(subject, allowedSubjects)) return;
      setSelectedSubject(subject);
      if (!accountDoc || isGuest) return;
      if (!isAdmin && allowedSubjects.length <= 1) return;
      // For students not enrolled in a class, keep their base preferredSubject intact
      // so temporary Arena passes never overwrite their assigned base course.
      const shouldPersistPreferredSubject = isAdmin || Boolean(myClass);
      if (!shouldPersistPreferredSubject) return;
      setAccountDoc((prev) =>
        prev ? { ...prev, preferredSubject: subject } : prev
      );
      void updateUserPreferencesInCloud(accountDoc.uid, {
        displayName: accountDoc.displayName,
        school: accountDoc.school,
        ...(isAdmin ? { grade: accountDoc.grade } : {}),
        targetAward: accountDoc.targetAward,
        avatarId: accountDoc.avatarId,
        preferredSubject: subject,
        reminderSettings: accountDoc.reminderSettings,
      }).catch((err) => {
        console.warn('Subject preference sync skipped:', err);
      });
    },
    [accountDoc, allowedSubjects, isAdmin, isGuest, myClass]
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
      }).catch((err) => {
        console.warn('Profile preference sync failed:', err);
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
      }).catch((err) => {
        console.warn('Reminder settings sync failed:', err);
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
      if (tab === 'admin' && !isAdmin) {
        pushNotification({
          kind: 'warning',
          title: 'Không có quyền truy cập',
          message:
            'Khu vực Giáo viên và Quản trị chỉ dành cho tài khoản Giáo viên hoặc Superadmin.',
        });
        setView('dashboard');
        if (typeof window !== 'undefined') {
          window.history.replaceState(null, '', '/');
        }
        return;
      }
      if (isGuest && (tab === 'messages' || tab === 'reminders' || tab === 'profile' || tab === 'admin')) {
        handleRequestSignInFromGuest(
          'Tính năng Tin nhắn, Nhắc nhở và Hồ sơ cá nhân yêu cầu đăng nhập tài khoản Học sinh hoặc Giáo viên.'
        );
        return;
      }
      setView(tab);
      if (typeof window !== 'undefined') {
        const nextPath = getPathForAppView(tab, accountDoc?.role);
        if (normalizePathname(window.location.pathname) !== nextPath) {
          window.history.pushState(null, '', nextPath);
        }
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [view, activeSession?.mode, isAdmin, isGuest, accountDoc?.role, handleRequestSignInFromGuest, pushNotification]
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
        const nextAttempts = [newAttempt, ...cloudAttempts];
        const reconciled = reconcileGamificationStats({
          existingXp: accountDoc.xp,
          existingStreakDays: accountDoc.streakDays,
          existingLongestStreak: accountDoc.longestStreak,
          existingLastStudyDateKey: accountDoc.lastStudyDateKey,
          existingWeeklyXp: accountDoc.weeklyXp,
          existingWeeklyXpWeekKey: accountDoc.weeklyXpWeekKey,
          existingBadgeIds: accountDoc.badgeIds,
          allAttempts: nextAttempts,
          allExams: ALL_EXAMS,
          allowedSubjects,
          selectedSubject: effectiveSubject,
          newAttempt,
        });

        saveLocalAttemptBackup(accountDoc.uid, newAttempt);
        setCloudAttempts((prev) => mergeCloudAndBackupAttempts(prev, [newAttempt]));
        setCloudActiveSession(null);
        void saveCompletedAttemptToCloud(
          accountDoc.uid,
          newAttempt,
          profile.avatarId,
          {
            xp: reconciled.xp,
            level: reconciled.level,
            streakDays: reconciled.streakDays,
            weeklyXp: reconciled.weeklyXp,
            classId: accountDoc.classId,
            weekKey: reconciled.weeklyXpWeekKey,
          }
        ).then((saveRes) => {
          if (!saveRes.ok) {
            pushNotification({
              kind: 'warning',
              title: 'Đã lưu tạm bài thi trên thiết bị',
              message: saveRes.errorVi,
            });
          }
        });

        const answeredCount = answers.filter((a) => !a.isSkipped).length;
        const earnedCoins = calculateExamCoinReward({
          accuracyPercent: score.accuracyPercent,
          answeredCount,
          mode: finalSession.mode,
        });
        const currentCoins = accountDoc.coinBalance ?? DEFAULT_WELCOME_COINS;
        const nextCoins = Math.min(1_000_000, currentCoins + earnedCoins);

        setAccountDoc((prev) =>
          prev
            ? {
                ...prev,
                coinBalance: nextCoins,
                xp: reconciled.xp,
                level: reconciled.level,
                streakDays: reconciled.streakDays,
                longestStreak: reconciled.longestStreak,
                lastStudyDateKey: reconciled.lastStudyDateKey,
                badgeIds: reconciled.badgeIds,
                weeklyXp: reconciled.weeklyXp,
                weeklyXpWeekKey: reconciled.weeklyXpWeekKey,
              }
            : prev
        );

        void persistGamificationProgress(accountDoc.uid, {
          xp: reconciled.xp,
          level: reconciled.level,
          streakDays: reconciled.streakDays,
          longestStreak: reconciled.longestStreak,
          lastStudyDateKey: reconciled.lastStudyDateKey,
          badgeIds: reconciled.badgeIds,
          weeklyXp: reconciled.weeklyXp,
          weeklyXpWeekKey: reconciled.weeklyXpWeekKey,
        }).catch((err) => {
          console.warn('Gamification sync skipped:', err instanceof Error ? err.message : err);
        });

        if (earnedCoins > 0) {
          void updateUserWalletInCloud(accountDoc.uid, { coinBalance: nextCoins }).catch(
            (err) => {
              console.warn(
                'Exam reward coin sync skipped:',
                err instanceof Error ? err.message : err
              );
            }
          );
        }

        const badgeSuffix =
          reconciled.newlyUnlockedBadgeTitles.length > 0
            ? ` · Mở khóa huy hiệu: ${reconciled.newlyUnlockedBadgeTitles.join(', ')}!`
            : '';
        pushNotification({
          kind: 'coin',
          title:
            earnedCoins > 0
              ? `Hoàn thành! +${reconciled.xpGained} XP & +${earnedCoins} Xu`
              : `Hoàn thành! +${reconciled.xpGained} XP`,
          message: `Chúc mừng ${profile.name}! ${reconciled.xpBreakdownVi} (Cấp ${reconciled.level} · Chuỗi ${reconciled.streakDays} ngày)${badgeSuffix}`,
          mascotVariant: 'buddy',
          acknowledgeLabel: 'Xem phân tích kết quả',
        });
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
      pushNotification,
    ]
  );

  const handleDismissReminder = useCallback(() => {
    const todayKey = getTodayDateKey(new Date());
    handleSaveReminderSettings({ ...reminderSettings, lastDismissedDate: todayKey });
  }, [handleSaveReminderSettings, reminderSettings]);

  // Interactive STTL Study Reminder Modal (fires at most once per day for authenticated users when due)
  useEffect(() => {
    if (
      authPhase !== 'ready' ||
      !accountDoc ||
      isGuest ||
      !isReminderDue ||
      view === 'exam' ||
      storeOpen
    ) {
      return;
    }
    const todayKey = getTodayDateKey(nowTick);
    const storageKey = `sttl_reminder_modal_date_${accountDoc.uid}`;
    if (
      lastReminderModalDateRef.current === `${accountDoc.uid}_${todayKey}` ||
      readNotifStorage(storageKey) === todayKey
    ) {
      return;
    }
    lastReminderModalDateRef.current = `${accountDoc.uid}_${todayKey}`;
    writeNotifStorage(storageKey, todayKey);

    const subjTitle = SUBJECT_INFO[effectiveSubject].title;
    const weakest = topicPerformance.find((t) => t.totalAttempted > 0);
    const primaryRec = recommendations[0];
    pushNotification({
      kind: 'reminder',
      title: `Đến giờ ôn luyện ${subjTitle} rồi!`,
      message: weakest
        ? `Lịch học ${reminderSettings.timeOfDay} đã đến. STTL Buddy gợi ý bạn luyện ngay chủ đề cần cải thiện: ${weakest.label} (${weakest.accuracyPercent}%).`
        : `Lịch học ${reminderSettings.timeOfDay} đã đến! Hãy hoàn thành 1 bài luyện ngắn để giữ vững phong độ và nhận Xu thưởng hôm nay.`,
      detail: 'Cửa sổ thông báo STTL sẽ giữ nguyên cho đến khi bạn chọn hành động bên dưới.',
      mascotVariant: 'buddy',
      primaryAction: {
        label: primaryRec ? 'Ôn phần yếu ngay' : 'Mở lịch ôn luyện',
        onClick: () => {
          handleDismissReminder();
          if (primaryRec) {
            handleStartWeakDrill(primaryRec);
          } else {
            setView('reminders');
          }
        },
      },
      secondaryAction: {
        label: 'Để sau hôm nay',
        onClick: () => {
          handleDismissReminder();
        },
      },
    });
  }, [
    authPhase,
    accountDoc,
    isGuest,
    isReminderDue,
    view,
    storeOpen,
    nowTick,
    effectiveSubject,
    topicPerformance,
    recommendations,
    reminderSettings.timeOfDay,
    pushNotification,
    handleDismissReminder,
    handleStartWeakDrill,
  ]);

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

  useEffect(() => {
    if (!accountUid) {
      setSeenSupportReplyKeys([]);
      return;
    }
    setSeenSupportReplyKeys(loadSeenSupportReplyKeys(accountUid));
  }, [accountUid]);

  const repliedSupportCount = useMemo(
    () => countUnreadSupportReplies(studentSupportMessages, seenSupportReplyKeys),
    [studentSupportMessages, seenSupportReplyKeys]
  );

  const handleMarkSupportRepliesSeen = useCallback(() => {
    if (!accountUid) return;
    setSeenSupportReplyKeys((prev) => {
      const next = mergeSeenSupportReplyKeys(prev, studentSupportMessages);
      if (
        next.length === prev.length &&
        next.every((val, idx) => val === prev[idx])
      ) {
        return prev;
      }
      saveSeenSupportReplyKeys(accountUid, next);
      return next;
    });
  }, [accountUid, studentSupportMessages]);

  const adminOpenSupportCount = useMemo(
    () => (isSuperadmin ? adminSupportMessages.filter((m) => m.status === 'open').length : 0),
    [isSuperadmin, adminSupportMessages]
  );

  const completedQuestionLookup = useMemo(
    () => buildCompletedQuestionLookup(attempts, activeSession),
    [attempts, activeSession]
  );

  const handleRefreshSupportMessages = useCallback(() => {
    if (authPhase !== 'ready' || !accountUid || !accountRole) return;
    void fetchSupportMessagesForScopeCached(
      accountRole as UserRole,
      accountUid,
      true
    )
      .then((list) => {
        if (isSuperadminRole(accountRole)) {
          setAdminSupportMessages(list);
        } else {
          setStudentSupportMessages(list);
        }
      })
      .catch(() => {});
  }, [authPhase, accountUid, accountRole]);

  const handleOpenChatbot = useCallback(
    (initialTab: ChatbotInitialTab = 'chat') => {
      setChatbotTab(initialTab);
      setChatbotOpen(true);
      handleRefreshSupportMessages();
    },
    [handleRefreshSupportMessages]
  );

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
        <FestivalOverlay
          theme={activeFestivalTheme}
          enabled={festivalEffectsEnabled}
        />
        <AuthGateView
          mode={authPhase}
          userEmail={firebaseUser?.email}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onCodePasswordSignIn={handleCodePasswordSignIn}
          onTeacherCodeSignIn={handleTeacherCodeSignIn}
          onParentCodeSignIn={handleParentCodeSignIn}
          pendingParentLink={pendingParentLink}
          onLinkGoogleParent={handleLinkGoogleParent}
          onCancelPendingParentLink={handleCancelPendingParentLink}
          onSignOut={handleSignOut}
          onOpenChatbot={handleOpenChatbot}
          onOpenRating={() => setRatingModalOpen(true)}
          legalProfile={legalProfile}
          onOpenLegalDoc={(docId) => setLegalModalDoc(docId)}
          onEnterGuestMode={() => {
            setAuthError(null);
            setGuestMode(true);
            setView('dashboard');
          }}
          guestExamsRemaining={guestRemainingQuotas.examsRemaining}
        />
        {!chatbotOpen && (
          <InteractiveSteamMascot
            isGuest
            isSignedIn={false}
            equippedMascot={equippedMascot}
            ownedMascots={ownedMascots}
            onEquipMascot={(id) => void handleEquipMascot(id)}
            onOpenFullChatbot={(tab) => handleOpenChatbot(tab ?? 'chat')}
            onOpenRating={handleOpenManualRating}
          />
        )}
        <WebsiteRatingModal
          isOpen={ratingModalOpen}
          onClose={handleCloseRatingModal}
          userRole="guest"
          autoPromptDecision={autoRatingPrompt}
          onRatingSubmitted={handleSmartRatingSubmitted}
          onSnoozeAutoPrompt={handleSnoozeAutoRatingPrompt}
        />
        <LegalPolicyModal
          isOpen={legalModalDoc !== null}
          activeDocId={legalModalDoc ?? 'owner_info'}
          onSelectDoc={(docId) => setLegalModalDoc(docId)}
          onClose={() => setLegalModalDoc(null)}
          legalProfile={legalProfile}
        />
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
        <DeviceConflictModal
          conflict={deviceConflict}
          busy={deviceConflictBusy}
          onCancelKeepExisting={() => void handleCancelDeviceConflict()}
          onConfirmTakeOver={() => void handleConfirmDeviceTakeover()}
        />
        <DeviceDisplacedModal
          displacedMessage={deviceDisplacedMessage}
          onDismiss={() => setDeviceDisplacedMessage(null)}
        />
        <InteractiveNotificationModal
          queue={notificationQueue}
          onDismissCurrent={dismissNotification}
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
      : view === 'honor'
      ? 'honor'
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
      : view === 'honor'
      ? 'honor'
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
    <div className="min-h-screen flex flex-col bg-auth-canvas text-slate-900">
      <FestivalOverlay
        theme={activeFestivalTheme}
        enabled={festivalEffectsEnabled}
        disabled={view === 'exam'}
      />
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
        onOpenStore={() => handleOpenStore('rewards')}
        onOpenChatbot={(tab) => handleOpenChatbot(tab)}
        onSelectAdminSection={(section) => {
          setAdminInitialSection(section);
          setView('admin');
        }}
        onRequestSignIn={() => handleRequestSignInFromGuest()}
        onSignOut={() => void handleSignOut()}
        activeFestivalTheme={activeFestivalTheme}
        selectedFestivalTheme={selectedFestivalTheme}
        festivalEffectsEnabled={festivalEffectsEnabled}
        onSelectFestivalTheme={handleSelectFestivalTheme}
        onToggleFestivalEffects={handleToggleFestivalEffects}
        onApplyGlobalFestivalTheme={
          isSuperadmin ? handleApplyGlobalFestivalTheme : undefined
        }
      />

      <main id="main-content" className="flex-1 pb-14">
        {isGuest && (
          <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-4">
            <div className="rounded-2xl border border-sky-200/90 bg-gradient-to-r from-sky-50 via-white to-amber-50/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm text-[#0B2242] shadow-xs">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 text-[#FF8800] shrink-0">
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <strong>Chế độ Khách dùng thử:</strong> Còn{' '}
                  <strong>{guestRemainingQuotas.examsRemaining}/{GUEST_QUOTAS.MAX_EXAM_TRIALS}</strong> lượt đề (tối đa {GUEST_QUOTAS.MAX_QUESTIONS_PER_EXAM} câu/lượt) và{' '}
                  <strong>{guestRemainingQuotas.aiMessagesRemaining}/{GUEST_QUOTAS.MAX_AI_MESSAGES}</strong> lượt AI 3D.
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:shrink-0">
                <button
                  type="button"
                  onClick={() => handleOpenStore('avatars')}
                  className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-sky-50 whitespace-nowrap cursor-pointer"
                >
                  Xem Cửa hàng Xu &amp; Avatar 3D
                </button>
                <button
                  type="button"
                  onClick={() => handleRequestSignInFromGuest()}
                  className="rounded-xl steam-cta-orange px-3 py-1.5 text-xs font-extrabold text-slate-950 whitespace-nowrap cursor-pointer"
                >
                  Đăng nhập mở khóa
                </button>
              </div>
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
            isGuest={isGuest}
            guestLessonsRemaining={guestRemainingQuotas.lessonsRemaining}
            openedCurriculumLessons={guestUsage.curriculumLessonsOpened}
            onOpenCurriculumLesson={handleOpenCurriculumLesson}
            onOpenStudyDoc={handleOpenStudyDoc}
            onRequestSignIn={() => handleRequestSignInFromGuest()}
            coinBalance={profile.coinBalance ?? 0}
            getCommonDocAccess={getCommonDocAccess}
            onUnlockDocPassWithCoins={handleUnlockDocPassWithCoins}
            onOpenStore={(tab = 'topup') => handleOpenStore(tab)}
            onNotify={pushNotification}
            onRefreshData={() => void hydrateScopedData(true)}
            viewerIdentity={{
              displayName: profile.name,
              studentCode: profile.studentCode || (isGuest ? 'KHACH-HOC-THU' : 'HKICO'),
              email: profile.email,
            }}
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
            onOpenHonorWall={() => handleSelectTab('honor')}
          />
        )}

        {view === 'honor' && (
          <StudentHonorWallView
            records={honorRollRecords}
            leaderboardEntries={leaderboardSeedEntries}
            userAttempts={attempts}
            role={accountDoc?.role ?? 'student'}
            currentUserName={profile.name}
            studentAccounts={adminStudentAccounts}
            onCreateHonor={handleCreateHonorRecord}
            onDeleteHonor={handleDeleteHonorRecord}
            onApplaudHonor={handleApplaudHonorRecord}
            onOpenLeaderboard={() => handleSelectTab('leaderboard')}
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
            superadminUid={isSuperadmin ? accountDoc.uid : undefined}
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
                    allowedSubjects:
                      accountDoc.allowedSubjects && accountDoc.allowedSubjects.length > 0
                        ? accountDoc.allowedSubjects
                        : allowedSubjects,
                    canCreateClasses: accountDoc.canCreateClasses !== false,
                    canAutoApproveClasses: Boolean(accountDoc.canAutoApproveClasses),
                    canManageStudents: accountDoc.canManageStudents !== false,
                  }
                : undefined
            }
            teachers={adminTeachers}
            accounts={adminStudentAccounts}
            users={adminUserProfiles}
            classes={adminClasses}
            exams={allowedExams}
            assignedExams={assignedExams}
            supportMessages={adminSupportMessages}
            conversations={conversations}
            paymentConfig={effectivePaymentConfig}
            paymentOrders={adminPaymentOrders}
            economyPricing={economyPricing}
            legalProfile={legalProfile}
            initialSection={adminInitialSection}
            onEconomyPricingSaved={(nextPricing) => setEconomyPricing(nextPricing)}
            onBankConfigSaved={(cfg) => setServerBankFallback(cfg)}
            onLegalProfileSaved={(next) => setLegalProfile(next)}
            onOpenLegalDoc={(docId) => setLegalModalDoc(docId)}
            onOpenMessaging={handleOpenMessaging}
            onOpenRoadmapStudio={handleOpenRoadmapStudio}
            onRefreshData={() => void hydrateScopedData(true)}
          />
        )}

        {(view === 'dashboard' ||
          (view === 'exam' && !activeSession) ||
          (view === 'result' && !inspectedAttempt) ||
          (view === 'admin' && !isAdmin)) &&
          accountDoc?.role === 'parent' && (
            <ParentDashboardView
              parentProfile={accountDoc}
              childProfile={parentChildProfile}
              childAttempts={parentChildAttempts}
              childClass={parentChildClass ?? myClass}
              exams={ALL_EXAMS}
              loadingChildData={loadingParentChild}
              onRefreshChildData={() => void refreshParentChildData(true)}
              onOpenMessages={() => handleSelectTab('messages')}
              onOpenChatbot={handleOpenChatbot}
              onOpenStore={() => handleOpenStore('courses')}
            />
          )}

        {(view === 'dashboard' ||
          (view === 'exam' && !activeSession) ||
          (view === 'result' && !inspectedAttempt) ||
          (view === 'admin' && !isAdmin)) &&
          accountDoc?.role !== 'parent' && (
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
            onOpenStudyDoc={handleOpenStudyDoc}
            onOpenReminders={() => setView('reminders')}
            onOpenProfile={() => handleSelectTab('profile')}
            onOpenLeaderboard={() => handleSelectTab('leaderboard')}
            onOpenHonorWall={() => handleSelectTab('honor')}
            onOpenAchievements={handleOpenAchievements}
            onOpenStore={(tab = 'rewards') => handleOpenStore(tab)}
            claimedMissions={claimedMissions}
            onClaimMission={accountDoc ? handleClaimMission : undefined}
            weeklyCheckIn={weeklyCheckIn}
            ownedMascots={ownedMascots}
            equippedMascot={equippedMascot}
            onClaimWeeklyCheckIn={handleClaimWeeklyCheckIn}
            onEquipMascot={(id) => void handleEquipMascot(id)}
            honorRollRecords={honorRollRecords}
            activeFestivalTheme={activeFestivalTheme}
            isGuest={isGuest}
            onRequestSignIn={() => handleRequestSignInFromGuest()}
            achievementSummary={achievementSummary}
            viewerRole={accountDoc?.role ?? 'student'}
            assignedExams={assignedExams}
            onLaunchAssignedExam={(item) => {
              if (item.examMode === 'official_exam' && typeof item.examId === 'number') {
                handleStartExam(item.examId, 'practice');
              } else {
                handleStartDrillByIds(item.questionIds, item.title);
              }
            }}
          />
        )}
        </div>
      </main>

      {view !== 'exam' && (
        <SiteLegalFooter
          legalProfile={legalProfile}
          onOpenLegalDoc={(docId) => setLegalModalDoc(docId)}
          onOpenChatbot={() => handleOpenChatbot('chat')}
          onOpenRating={() => setRatingModalOpen(true)}
          activeFestivalTheme={activeFestivalTheme}
          contextLine={
            allowedSubjects.length === 1
              ? `Khóa ${SUBJECT_INFO[effectiveSubject].label} (${SUBJECT_INFO[effectiveSubject].gradeRange})`
              : 'Scratch (Lớp 1–4) · Blockly (Lớp 5–7) · Python (Lớp 8–12)'
          }
        />
      )}

      {!chatbotOpen && !(view === 'exam' && activeSession?.mode === 'mock') && (
        <InteractiveSteamMascot
          role={accountDoc?.role ?? 'student'}
          isGuest={isGuest}
          isSignedIn={!isGuest && Boolean(accountDoc)}
          userName={profile.name}
          grade={profile.grade}
          activeSubject={effectiveSubject}
          allowedSubjects={allowedSubjects}
          badgeCount={isSuperadmin ? adminOpenSupportCount : repliedSupportCount}
          badgeTitle={
            isSuperadmin && adminOpenSupportCount > 0
              ? `${adminOpenSupportCount} tin nhắn Chatbot đang chờ Superadmin trả lời`
              : !isSuperadmin && repliedSupportCount > 0
              ? `Kỹ thuật / Admin đã phản hồi ${repliedSupportCount} tin nhắn — Bấm để xem!`
              : undefined
          }
          equippedMascot={equippedMascot}
          ownedMascots={ownedMascots}
          onEquipMascot={(id) => void handleEquipMascot(id)}
          onOpenMascotStore={() => handleOpenStore('mascots')}
          weeklyCanClaimToday={!isGuest && weeklyCheckInStatus.canClaimToday}
          onOpenWeeklyCheckIn={() => handleOpenStore('rewards')}
          onOpenFullChatbot={(tab) => handleOpenChatbot(tab ?? 'chat')}
          onOpenRating={handleOpenManualRating}
        />
      )}

      <WebsiteRatingModal
        isOpen={ratingModalOpen}
        onClose={handleCloseRatingModal}
        userRole={currentRatingVisitorRole}
        userName={profile.name}
        userCode={profile.studentCode}
        userEmail={profile.email}
        autoPromptDecision={autoRatingPrompt}
        onRatingSubmitted={handleSmartRatingSubmitted}
        onSnoozeAutoPrompt={handleSnoozeAutoRatingPrompt}
      />

      <LegalPolicyModal
        isOpen={legalModalDoc !== null}
        activeDocId={legalModalDoc ?? 'owner_info'}
        onSelectDoc={(docId) => setLegalModalDoc(docId)}
        onClose={() => setLegalModalDoc(null)}
        legalProfile={legalProfile}
      />

      <ContactChatbotModal
        isOpen={chatbotOpen}
        initialTab={chatbotTab}
        onClose={() => setChatbotOpen(false)}
        isSignedIn={authPhase === 'ready' && Boolean(accountDoc)}
        isAdmin={isAdmin}
        isSuperadmin={isSuperadmin}
        adminOpenSupportCount={adminOpenSupportCount}
        onOpenAdminSupport={
          isSuperadmin
            ? () => {
                setChatbotOpen(false);
                setAdminInitialSection('support');
                setView('admin');
              }
            : undefined
        }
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
        unreadReplyCount={isSuperadmin ? 0 : repliedSupportCount}
        onMarkSupportRepliesSeen={handleMarkSupportRepliesSeen}
        onRefreshSupportMessages={handleRefreshSupportMessages}
        isGuest={isGuest}
        guestRemainingMessages={guestRemainingQuotas.aiMessagesRemaining}
        onConsumeGuestMessage={handleConsumeGuestMessage}
        aiProCredits={profile.aiProCredits}
        onConsumeAiProCredit={handleConsumeAiProCredit}
        onOpenStore={(tab = 'topup') => handleOpenStore(tab)}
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
        permanentSubjects={permanentSubjects}
        unlockedSubjects={accountDoc?.unlockedSubjects ?? []}
        subjectPasses={accountDoc?.subjectPasses}
        unlockedAvatars={accountDoc?.unlockedAvatars ?? []}
        onActivatePracticePass={handleActivatePracticePass}
        onActivateAllPracticePasses={handleActivateAllPasses}
        onUnlockAvatar={handleUnlockAvatar}
        onOpenMysteryGift={handleOpenMysteryGift}
        onEquipAvatar={handleEquipAvatar}
        onBuyAiProPack={handleBuyAiProPack}
        studentCode={accountDoc?.studentCode ?? ''}
        paymentConfig={effectivePaymentConfig}
        paymentOrders={myPaymentOrders}
        pricingConfig={economyPricing}
        myReferralCode={myReferralCode}
        redeemedReferralCode={redeemedReferralCode}
        claimedMissions={claimedMissions}
        dailyExamDoneToday={dailyExamDoneToday}
        weeklyHighAccuracyDone={weeklyHighAccuracyDone}
        weeklyCheckIn={weeklyCheckIn}
        ownedMascots={ownedMascots}
        equippedMascot={equippedMascot}
        onClaimWeeklyCheckIn={handleClaimWeeklyCheckIn}
        onUnlockMascot={handleUnlockMascot}
        onEquipMascot={handleEquipMascot}
        onRedeemCode={handleRedeemCode}
        onClaimMission={handleClaimMission}
        onOpenAdminPayments={() => {
          setStoreOpen(false);
          setAdminInitialSection('payments');
          setView('admin');
        }}
        onCreatePaymentOrder={handleCreatePaymentOrder}
        onReportOrderPaid={handleReportPaymentPaid}
        onCancelPaymentOrder={handleCancelPaymentOrder}
        onCheckWebhookOrder={handleCheckWebhookPaymentOrder}
        onRequestSignIn={() => handleRequestSignInFromGuest()}
      />

      <StudyDocViewerModal
        isOpen={Boolean(studyDocModal)}
        pdfUrl={studyDocModal?.url ?? ''}
        title={studyDocModal?.title ?? 'Tài liệu ôn thi HKICO Arena'}
        subject={studyDocModal?.subject ?? effectiveSubject}
        page={studyDocModal?.page}
        role={accountDoc?.role ?? 'student'}
        isGuest={isGuest}
        coinBalance={profile.coinBalance ?? 0}
        access={getCommonDocAccess(studyDocModal?.subject ?? effectiveSubject)}
        viewerIdentity={{
          displayName: profile.name,
          studentCode: profile.studentCode || (isGuest ? 'KHACH-HOC-THU' : 'HKICO'),
          email: profile.email,
        }}
        onUnlockWithCoins={handleUnlockDocPassWithCoins}
        onOpenStore={(tab = 'topup') => {
          setStudyDocModal(null);
          handleOpenStore(tab);
        }}
        onRequestSignIn={() => {
          setStudyDocModal(null);
          handleRequestSignInFromGuest(
            'Đăng nhập tài khoản STTL để xem tài liệu khóa học hoặc mở khóa tài liệu chung bằng Xu.'
          );
        }}
        onSecurityIncident={({ reason }) => {
          console.warn('[STTL Security Policy Violation]', reason);
        }}
        onPassExpired={(expiredSubject) => {
          setStudyDocModal(null);
          pushNotification({
            kind: 'document',
            title: `Hết thời hạn xem tài liệu ${SUBJECT_INFO[expiredSubject].label}`,
            message:
              'Vé mở khóa tài liệu chung bằng Xu của bạn đã hết thời gian. Bạn có thể gia hạn nhanh bằng Xu hoặc nâng cấp khóa học để xem không giới hạn.',
            mascotVariant: 'guardian',
            primaryAction: {
              label: 'Mở Cửa hàng Xu & Khóa học',
              onClick: () => handleOpenStore('courses'),
            },
            acknowledgeLabel: 'Để sau',
          });
        }}
        onClose={() => setStudyDocModal(null)}
      />

      <DeviceConflictModal
        conflict={deviceConflict}
        busy={deviceConflictBusy}
        onCancelKeepExisting={() => void handleCancelDeviceConflict()}
        onConfirmTakeOver={() => void handleConfirmDeviceTakeover()}
      />

      <DeviceDisplacedModal
        displacedMessage={deviceDisplacedMessage}
        onDismiss={() => setDeviceDisplacedMessage(null)}
      />

      <InteractiveNotificationModal
        queue={notificationQueue}
        onDismissCurrent={dismissNotification}
      />
    </div>
    </MotionConfig>
  );
}
