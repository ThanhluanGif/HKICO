/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AdminView } from './components/AdminView';
import { AuthGateView } from './components/AuthGateView';
import {
  ChatbotInitialTab,
  ContactChatbotModal,
} from './components/ContactChatbotModal';
import { DashboardView } from './components/DashboardView';
import { ExamWorkspace } from './components/ExamWorkspace';
import { HistoryView } from './components/HistoryView';
import { LeaderboardView } from './components/LeaderboardView';
import { ProfileView } from './components/ProfileView';
import { ReminderView } from './components/ReminderView';
import { ResultAnalysisView } from './components/ResultAnalysisView';
import { AppTab, TopNav } from './components/TopNav';
import { MessageSquare } from 'lucide-react';
import { ALL_EXAMS, ALL_QUESTIONS_MAP, getExamById } from './data/exams';
import {
  DEFAULT_PROFILE,
  DEFAULT_REMINDER_SETTINGS,
  SEED_LEADERBOARD,
} from './data/seedData';
import { auth, db, googleProvider } from './firebase';
import {
  clearActiveSessionFromCloud,
  deleteUserAttemptFromCloud,
  resolveAuthenticatedAccount,
  saveActiveSessionToCloud,
  saveCompletedAttemptToCloud,
  signInWithStudentCodeAndPassword,
  subscribeActiveSession,
  subscribeAllStudentAccounts,
  subscribeAllSupportMessages,
  subscribeAllUserProfiles,
  subscribeLeaderboardFromCloud,
  subscribeStudentSupportMessages,
  subscribeUserAttempts,
  updateUserPreferencesInCloud,
} from './services/accountService';
import {
  ActiveExamSession,
  ExamAttempt,
  ExamMode,
  LeaderboardEntry,
  ProvisionedStudentAccount,
  Question,
  ReminderSettings,
  SmartRecommendation,
  StudentProfile,
  SupportMessage,
  UserAccountDoc,
} from './types/exam';
import { BOOTSTRAPPED_ADMIN_EMAIL } from './utils/accountValidation';
import {
  analyzeTopicPerformance,
  buildAnswerRecords,
  calculateHkicoScore,
  generateSmartRecommendations,
  getTodayDateKey,
  isReminderDueNow,
} from './utils/scoring';

type AppView = AppTab | 'exam' | 'result';
type AuthPhase = 'loading' | 'signed_out' | 'suspended' | 'ready';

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

  // Authenticated Cloud state
  const [cloudAttempts, setCloudAttempts] = useState<ExamAttempt[]>([]);
  const [cloudActiveSession, setCloudActiveSession] =
    useState<ActiveExamSession | null>(null);
  const [cloudLeaderboard, setCloudLeaderboard] = useState<LeaderboardEntry[]>([]);

  // Admin state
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

  // Contact Chatbot modal state
  const [chatbotOpen, setChatbotOpen] = useState(false);
  const [chatbotTab, setChatbotTab] = useState<ChatbotInitialTab>('chat');

  const [view, setView] = useState<AppView>('dashboard');
  const [selectedAttemptId, setSelectedAttemptId] = useState<string | null>(null);
  const [nowTick, setNowTick] = useState<Date>(() => new Date());

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setAccountDoc(null);
        setCloudAttempts([]);
        setCloudActiveSession(null);
        setCloudLeaderboard([]);
        setAdminStudentAccounts([]);
        setAdminUserProfiles([]);
        setStudentSupportMessages([]);
        setAdminSupportMessages([]);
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
          setAccountDoc(res.userDoc);
          setAuthPhase('ready');
        } else if (res.state === 'suspended') {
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
      }
    });
    return () => unsubscribe();
  }, []);

  // Attach Firestore realtime listeners ONLY when auth is ready and account is active
  useEffect(() => {
    if (authPhase !== 'ready' || !accountDoc) return;

    const unsubAttempts = subscribeUserAttempts(accountDoc.uid, setCloudAttempts);
    const unsubSession = subscribeActiveSession(accountDoc.uid, setCloudActiveSession);
    const unsubLeaderboard = subscribeLeaderboardFromCloud(
      accountDoc.uid,
      setCloudLeaderboard
    );

    const unsubStudentMsgs = subscribeStudentSupportMessages(
      accountDoc.uid,
      setStudentSupportMessages
    );

    let unsubAdminAccounts: (() => void) | undefined;
    let unsubAdminUsers: (() => void) | undefined;
    let unsubAdminMsgs: (() => void) | undefined;
    if (accountDoc.role === 'admin') {
      unsubAdminAccounts = subscribeAllStudentAccounts(setAdminStudentAccounts);
      unsubAdminUsers = subscribeAllUserProfiles(setAdminUserProfiles);
      unsubAdminMsgs = subscribeAllSupportMessages(setAdminSupportMessages);
    }

    return () => {
      unsubAttempts();
      unsubSession();
      unsubLeaderboard();
      unsubStudentMsgs();
      unsubAdminAccounts?.();
      unsubAdminUsers?.();
      unsubAdminMsgs?.();
    };
  }, [authPhase, accountDoc]);

  // Periodically refresh current clock for reminder evaluation
  useEffect(() => {
    const interval = window.setInterval(() => {
      setNowTick(new Date());
    }, 30000);
    return () => window.clearInterval(interval);
  }, []);

  const isAdmin = authPhase === 'ready' && accountDoc?.role === 'admin';
  const attempts = cloudAttempts;
  const activeSession = cloudActiveSession;

  const profile: StudentProfile = useMemo(() => {
    if (!accountDoc) return DEFAULT_PROFILE;
    return {
      name: accountDoc.displayName,
      school: accountDoc.school,
      grade: accountDoc.grade,
      targetAward: accountDoc.targetAward,
      avatarId: accountDoc.avatarId,
      email: accountDoc.email,
      studentCode: accountDoc.studentCode,
      role: accountDoc.role,
      status: accountDoc.status,
    };
  }, [accountDoc]);

  const reminderSettings: ReminderSettings = useMemo(() => {
    if (!accountDoc) return DEFAULT_REMINDER_SETTINGS;
    return accountDoc.reminderSettings;
  }, [accountDoc]);

  const leaderboardSeedEntries = useMemo(
    () => [...cloudLeaderboard, ...SEED_LEADERBOARD],
    [cloudLeaderboard]
  );

  const topicPerformance = useMemo(
    () => analyzeTopicPerformance(attempts),
    [attempts]
  );

  const recommendations = useMemo(
    () => generateSmartRecommendations(attempts, ALL_EXAMS, 3),
    [attempts]
  );

  const isReminderDue = useMemo(
    () => isReminderDueNow(reminderSettings, attempts, nowTick),
    [reminderSettings, attempts, nowTick]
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

    const weakest = topicPerformance.find((t) => t.totalAttempted > 0);
    const body = weakest
      ? `Đã đến giờ ôn HKICO Blockly (${reminderSettings.timeOfDay}). Gợi ý ưu tiên: ${weakest.label}.`
      : `Đã đến giờ ôn luyện HKICO Blockly (${reminderSettings.timeOfDay})!`;

    try {
      new Notification('Nhắc nhở ôn thi HKICO Blockly', { body });
      writeNotifStorage(notifKey, todayKey);
    } catch {
      // Ignore restricted notification environments
    }
  }, [authPhase, isReminderDue, reminderSettings, nowTick, topicPerformance, accountDoc]);

  const handleGoogleSignIn = useCallback(async () => {
    setAuthError(null);
    skipNextAuthResolveRef.current = false;
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error) {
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
    if (current) {
      if (current.isAnonymous) {
        try {
          await deleteDoc(doc(db, 'student_sessions', current.uid));
        } catch {
          // Best-effort cleanup
        }
      }
      await signOut(auth);
    }
    setAccountDoc(null);
    setAuthPhase('signed_out');
    setView('dashboard');
  }, []);

  const updateActiveSession = useCallback(
    (next: ActiveExamSession | null) => {
      if (!accountDoc) return;
      setCloudActiveSession(next);
      if (next) {
        void saveActiveSessionToCloud(accountDoc.uid, next);
      } else {
        void clearActiveSessionFromCloud(accountDoc.uid);
      }
    },
    [accountDoc]
  );

  const handleUpdateProfile = useCallback(
    (nextProfile: StudentProfile) => {
      if (!accountDoc) return;
      const updatedDoc: UserAccountDoc = {
        ...accountDoc,
        displayName: nextProfile.name,
        school: nextProfile.school,
        grade: nextProfile.grade,
        targetAward: nextProfile.targetAward,
        avatarId: nextProfile.avatarId ?? accountDoc.avatarId,
      };
      setAccountDoc(updatedDoc);
      void updateUserPreferencesInCloud(accountDoc.uid, {
        displayName: nextProfile.name,
        school: nextProfile.school,
        grade: nextProfile.grade,
        targetAward: nextProfile.targetAward,
        avatarId: nextProfile.avatarId ?? accountDoc.avatarId,
        reminderSettings: accountDoc.reminderSettings,
      });
    },
    [accountDoc]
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
        school: accountDoc.school,
        grade: accountDoc.grade,
        targetAward: accountDoc.targetAward,
        avatarId: accountDoc.avatarId,
        reminderSettings: nextSettings,
      });
    },
    [accountDoc]
  );

  const handleSelectTab = useCallback((tab: AppTab) => {
    setView(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleStartExam = useCallback(
    (examId: number, mode: ExamMode) => {
      if (activeSession && activeSession.examId === examId && activeSession.mode === mode) {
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
    [activeSession, updateActiveSession]
  );

  const handleStartDrillByIds = useCallback(
    (questionIds: string[], label: string) => {
      const validIds = questionIds.filter((id) => ALL_QUESTIONS_MAP.has(id));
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
      updateActiveSession(nextSession);
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [updateActiveSession]
  );

  const handleStartWeakDrill = useCallback(
    (rec: SmartRecommendation) => {
      handleStartDrillByIds(
        rec.suggestedQuestionIds,
        `Luyện điểm yếu: ${rec.label}`
      );
    },
    [handleStartDrillByIds]
  );

  const handleTopNavPrimaryAction = useCallback(() => {
    if (activeSession) {
      setView('exam');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      handleStartExam(6, 'mock');
    }
  }, [activeSession, handleStartExam]);

  const getScoringConfigForSession = useCallback((session: ActiveExamSession) => {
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
    const qCount = session.questionIds.length;
    return {
      correctPoints: 4,
      wrongPenalty: 1,
      basePoints: qCount,
      roundType: 'national_final' as const,
      maxScore: qCount * 5,
    };
  }, []);

  const handleSubmitExam = useCallback(
    (finalSession: ActiveExamSession, timedOut: boolean) => {
      if (!accountDoc) return;
      const questions: Question[] = finalSession.questionIds
        .map((id) => ALL_QUESTIONS_MAP.get(id))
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

      setCloudAttempts((prev) => [newAttempt, ...prev]);
      setCloudActiveSession(null);
      void saveCompletedAttemptToCloud(accountDoc.uid, newAttempt, profile.avatarId);

      setSelectedAttemptId(newAttempt.id);
      setView('result');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [getScoringConfigForSession, profile.name, profile.school, profile.avatarId, accountDoc]
  );

  const handleDismissReminder = useCallback(() => {
    const todayKey = getTodayDateKey(new Date());
    handleSaveReminderSettings({ ...reminderSettings, lastDismissedDate: todayKey });
  }, [handleSaveReminderSettings, reminderSettings]);

  const handleDeleteAttempt = useCallback(
    (attemptId: string) => {
      if (!accountDoc) return;
      setCloudAttempts((prev) => prev.filter((a) => a.id !== attemptId));
      void deleteUserAttemptFromCloud(accountDoc.uid, attemptId);
      setSelectedAttemptId((curr) => (curr === attemptId ? null : curr));
    },
    [accountDoc]
  );

  const activeQuestions: Question[] = useMemo(() => {
    if (!activeSession) return [];
    return activeSession.questionIds
      .map((id) => ALL_QUESTIONS_MAP.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [activeSession]);

  const activeScoringConfig = useMemo(
    () => (activeSession ? getScoringConfigForSession(activeSession) : null),
    [activeSession, getScoringConfigForSession]
  );

  const inspectedAttempt = useMemo(() => {
    if (!selectedAttemptId) return attempts[0] ?? null;
    return attempts.find((a) => a.id === selectedAttemptId) ?? attempts[0] ?? null;
  }, [attempts, selectedAttemptId]);

  const handleOpenChatbot = useCallback((initialTab: ChatbotInitialTab = 'chat') => {
    setChatbotTab(initialTab);
    setChatbotOpen(true);
  }, []);

  if (
    authPhase === 'loading' ||
    authPhase === 'signed_out' ||
    authPhase === 'suspended'
  ) {
    return (
      <>
        <AuthGateView
          mode={authPhase}
          userEmail={firebaseUser?.email}
          authError={authError}
          onGoogleSignIn={handleGoogleSignIn}
          onCodePasswordSignIn={handleCodePasswordSignIn}
          onSignOut={handleSignOut}
          onOpenChatbot={handleOpenChatbot}
        />
        <ContactChatbotModal
          isOpen={chatbotOpen}
          initialTab={chatbotTab}
          onClose={() => setChatbotOpen(false)}
          isSignedIn={false}
          studentEmail={firebaseUser?.email ?? ''}
        />
      </>
    );
  }

  const topNavTab: AppTab =
    view === 'history' || view === 'result'
      ? 'history'
      : view === 'leaderboard'
      ? 'leaderboard'
      : view === 'reminders'
      ? 'reminders'
      : view === 'profile'
      ? 'profile'
      : view === 'admin' && isAdmin
      ? 'admin'
      : 'dashboard';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopNav
        activeTab={topNavTab}
        onSelectTab={handleSelectTab}
        hasActiveSession={Boolean(activeSession)}
        isInExam={view === 'exam'}
        isAdmin={isAdmin}
        userLabel={profile.name}
        avatarId={profile.avatarId}
        onPrimaryAction={handleTopNavPrimaryAction}
        onSignOut={() => void handleSignOut()}
      />

      <main className="flex-1">
        {view === 'exam' && activeSession && activeScoringConfig && (
          <ExamWorkspace
            session={activeSession}
            questions={activeQuestions}
            scoringConfig={activeScoringConfig}
            onUpdateSession={updateActiveSession}
            onSubmitExam={handleSubmitExam}
            onExitToDashboard={() => setView('dashboard')}
          />
        )}

        {view === 'result' && inspectedAttempt && (
          <ResultAnalysisView
            attempt={inspectedAttempt}
            questionsMap={ALL_QUESTIONS_MAP}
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
          />
        )}

        {view === 'history' && (
          <HistoryView
            attempts={attempts}
            exams={ALL_EXAMS}
            questionsMap={ALL_QUESTIONS_MAP}
            topicPerformance={topicPerformance}
            onInspectAttempt={(att) => {
              setSelectedAttemptId(att.id);
              setView('result');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            onDeleteAttempt={handleDeleteAttempt}
            onDrillMistakes={handleStartDrillByIds}
            onGoToExams={() => setView('dashboard')}
          />
        )}

        {view === 'leaderboard' && (
          <LeaderboardView
            exams={ALL_EXAMS}
            seedEntries={leaderboardSeedEntries}
            userAttempts={[]}
            profile={profile}
            onUpdateProfile={handleUpdateProfile}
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
            attempts={attempts}
            exams={ALL_EXAMS}
            topicPerformance={topicPerformance}
            onUpdateProfile={handleUpdateProfile}
            onGoToExams={() => handleSelectTab('dashboard')}
            onOpenHistory={() => handleSelectTab('history')}
            onOpenChatbot={handleOpenChatbot}
          />
        )}

        {view === 'admin' && isAdmin && accountDoc && (
          <AdminView
            adminUid={accountDoc.uid}
            accounts={adminStudentAccounts}
            users={adminUserProfiles}
            supportMessages={adminSupportMessages}
          />
        )}

        {(view === 'dashboard' ||
          (view === 'exam' && !activeSession) ||
          (view === 'result' && !inspectedAttempt) ||
          (view === 'admin' && !isAdmin)) && (
          <DashboardView
            exams={ALL_EXAMS}
            attempts={attempts}
            activeSession={activeSession}
            profile={profile}
            topicPerformance={topicPerformance}
            recommendations={recommendations}
            reminderSettings={reminderSettings}
            isReminderDue={isReminderDue}
            onDismissReminder={handleDismissReminder}
            onStartExam={handleStartExam}
            onResumeSession={() => setView('exam')}
            onDiscardSession={() => updateActiveSession(null)}
            onStartWeakDrill={handleStartWeakDrill}
            onOpenHistory={() => setView('history')}
            onOpenReminders={() => setView('reminders')}
            onOpenProfile={() => handleSelectTab('profile')}
          />
        )}
      </main>

      {view !== 'exam' && (
        <footer className="border-t border-slate-200 bg-white py-5 mt-12">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <span>HKICO Arena · Luyện thi Blockly (Scratch & Python sắp ra mắt)</span>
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
                className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
              >
                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                Nhắn qua Chatbot
              </button>
            </div>
          </div>
        </footer>
      )}

      <ContactChatbotModal
        isOpen={chatbotOpen}
        initialTab={chatbotTab}
        onClose={() => setChatbotOpen(false)}
        isSignedIn={authPhase === 'ready' && Boolean(accountDoc)}
        profileId={accountDoc?.uid}
        studentName={profile.name}
        studentCode={profile.studentCode}
        studentSchool={profile.school}
        studentGrade={profile.grade}
        studentEmail={profile.email}
        studentMessages={studentSupportMessages}
      />
    </div>
  );
}
