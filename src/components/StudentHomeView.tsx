import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Coins,
  Compass,
  Flame,
  Gift,
  Heart,
  Lock,
  MessageSquare,
  Play,
  RotateCcw,
  Swords,
  Trash2,
} from 'lucide-react';
import {
  ActiveExamSession,
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  StudentKudoDoc,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import { loadCompletedLabIds } from '../utils/codingLabEngine';
import {
  isExamUnlockedForPolicy,
  type StudentAccessPolicy,
} from '../utils/accessPolicy';
import {
  claimDailyQuestChest,
  evaluateDailyQuests,
  hasCompletedCodeLabToday,
} from '../utils/dailyQuests';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import {
  computeEarnedStudentXu,
  getEquippedFrameRingClass,
  loadStudentRewardWallet,
  resolveStudentNextAction,
  StudentVirtualWalletState,
  VIRTUAL_REWARD_ITEMS,
} from '../utils/roleHubLogic';
import { filterAttemptsBySubject } from '../utils/scoring';
import type { SpacedReviewSummary } from '../utils/spacedReview';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import { evaluateMascotTier } from '../utils/studentJourney';
import { StudentAvatar } from './StudentAvatar';
import { SttlMascot } from './SttlMascot';

interface StudentHomeViewProps {
  currentUser: UserAccountDoc;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  myClass: ClassGroup | null;
  assignedExams: AssignedExamRecord[];
  spacedReview: SpacedReviewSummary;
  kudos: StudentKudoDoc[];
  wallet?: StudentVirtualWalletState;
  accessPolicy?: StudentAccessPolicy;
  onWalletChange?: (next: StudentVirtualWalletState) => Promise<void> | void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onStartExam: (examId: number, mode: ExamMode) => void;
  onStartAssignedExam: (assignment: AssignedExamRecord, mode: ExamMode) => void;
  onStartSpacedReview: () => void;
  onNavigateTab: (
    tab: 'journey' | 'knowledge' | 'arena' | 'achievements' | 'messages',
    subHint?: 'slides' | 'code_lab' | 'mistakes'
  ) => void;
}

export const StudentHomeView: React.FC<StudentHomeViewProps> = ({
  currentUser,
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  exams,
  attempts,
  activeSession,
  myClass,
  assignedExams,
  spacedReview,
  kudos,
  wallet: walletProp,
  accessPolicy,
  onWalletChange,
  onResumeSession,
  onDiscardSession,
  onStartExam,
  onStartAssignedExam,
  onStartSpacedReview,
  onNavigateTab,
}) => {
  const workspaceTheme = useMemo(
    () =>
      resolveWorkspaceTheme({
        grade: currentUser.grade,
        subject: selectedSubject,
        role: 'student',
      }),
    [currentUser.grade, selectedSubject]
  );

  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === selectedSubject),
    [exams, selectedSubject]
  );

  const unlockedSubjectExams = useMemo(
    () =>
      accessPolicy
        ? subjectExams.filter((_, idx) => isExamUnlockedForPolicy(idx, accessPolicy))
        : subjectExams,
    [subjectExams, accessPolicy]
  );

  const subjectAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, selectedSubject),
    [attempts, selectedSubject]
  );

  const streakSummary = useMemo(
    () => evaluateStudentStreakAndBadges(attempts),
    [attempts]
  );

  const mascotTier = useMemo(() => evaluateMascotTier(attempts), [attempts]);

  const completedLabCount = useMemo(
    () => loadCompletedLabIds(currentUser.uid).length,
    [currentUser.uid]
  );

  const wallet = useMemo(
    () => walletProp ?? loadStudentRewardWallet(currentUser.uid),
    [walletProp, currentUser.uid]
  );

  const totalEarnedXu = useMemo(
    () =>
      computeEarnedStudentXu({
        attempts,
        streakDays: streakSummary.currentStreakDays,
        completedLabCount,
        claimedQuestCount: wallet.claimedQuestDates?.length ?? 0,
      }),
    [attempts, streakSummary.currentStreakDays, completedLabCount, wallet.claimedQuestDates]
  );

  const dailyQuests = useMemo(
    () =>
      evaluateDailyQuests({
        attempts,
        completedCodeLabToday: hasCompletedCodeLabToday(currentUser.uid),
        spacedReviewDueCount: spacedReview.dueItems.length,
        claimedQuestDates: wallet.claimedQuestDates,
      }),
    [attempts, currentUser.uid, spacedReview.dueItems.length, wallet.claimedQuestDates]
  );

  const handleClaimDailyChest = () => {
    const res = claimDailyQuestChest({ wallet, summary: dailyQuests });
    if (res.ok) {
      void onWalletChange?.(res.wallet);
    }
  };

  const availableXu = Math.max(0, totalEarnedXu - wallet.spentXu);

  const equippedTitle = useMemo(
    () => VIRTUAL_REWARD_ITEMS.find((i) => i.id === wallet.equippedTitleId) ?? null,
    [wallet.equippedTitleId]
  );

  const activeAssignments = useMemo(() => {
    const completedTitles = new Set(
      attempts.map((a) => a.examTitle.trim().toLowerCase())
    );
    return assignedExams.filter((a) => {
      if (a.status !== 'active') return false;
      if (a.targetStudentUids && a.targetStudentUids.length > 0) {
        if (!a.targetStudentUids.includes(currentUser.uid)) return false;
      }
      return !completedTitles.has(a.title.trim().toLowerCase());
    });
  }, [assignedExams, attempts, currentUser.uid]);

  const nextAction = useMemo(
    () =>
      resolveStudentNextAction({
        hasActiveSession: Boolean(activeSession),
        activeSessionTitle: activeSession?.examTitle,
        activeAssignments,
        spacedReview,
        attempts: subjectAttempts,
        subjectExams: unlockedSubjectExams,
        subject: selectedSubject,
      }),
    [activeSession, activeAssignments, spacedReview, subjectAttempts, unlockedSubjectExams, selectedSubject]
  );

  const handleTriggerPrimaryCta = () => {
    if (nextAction.kind === 'resume_exam') {
      onResumeSession();
      return;
    }
    if (nextAction.kind === 'assigned_exam' && activeAssignments[0]) {
      onStartAssignedExam(activeAssignments[0], 'mock');
      return;
    }
    if (nextAction.kind === 'spaced_review') {
      onStartSpacedReview();
      return;
    }
    if (nextAction.kind === 'start_exam' && typeof nextAction.examId === 'number') {
      onStartExam(nextAction.examId, 'practice');
      return;
    }
    onNavigateTab('knowledge', 'code_lab');
  };

  const frameRingClass = getEquippedFrameRingClass(wallet.equippedFrameId);
  const isYoungLearner = workspaceTheme.group === 'A';
  const isAdvancedLearner = workspaceTheme.group === 'C';

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* TRIAL STUDENT UPGRADE BANNER (Self-registered, waiting for class placement) */}
      {accessPolicy?.isTrial && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 px-4 py-3.5 text-xs sm:text-sm text-amber-950">
          <div className="flex items-start gap-2.5 min-w-0 flex-1">
            <Lock className="mt-0.5 h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-extrabold text-[#0B2242]">
                {accessPolicy.labelVi} — Mở sẵn 2 đề đầu · Bài giảng 1 · 2 bài Code Lab
              </p>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                {accessPolicy.upgradeHintVi}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('messages')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-3.5 py-2 text-xs font-bold text-white shrink-0 cursor-pointer"
          >
            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
            Nhắn Ban Quản trị xếp lớp
          </button>
        </section>
      )}

      {/* HERO: "HÔM NAY HỌC GÌ?" + 1-CLICK CONTINUE CTA */}
      <section className="relative overflow-hidden rounded-3xl border border-sky-200/80 bg-gradient-to-br from-white via-[#F5FAFF] to-[#E9F3FF] p-5 sm:p-7 text-[#0B2242] shadow-[0_10px_32px_-16px_rgba(11,34,66,0.14)]">
        {/* Top Brand Accent Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-[#0B2242] via-[#0284C7] to-[#38BDF8]"
          aria-hidden="true"
        />
        {/* Crisp Architectural Dot Grid Backdrop */}
        <div
          className="pointer-events-none absolute inset-y-0 right-0 w-1/2 opacity-45"
          style={{
            backgroundImage:
              'radial-gradient(circle, rgba(2, 132, 199, 0.22) 1.2px, transparent 1.2px)',
            backgroundSize: '18px 18px',
          }}
          aria-hidden="true"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <div className={`rounded-full ${frameRingClass}`}>
                <StudentAvatar avatarId={currentUser.avatarId} role="student" size="sm" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-extrabold text-[#0B2242]">
                    Chào {currentUser.displayName}!
                  </span>
                  {equippedTitle && (
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#0B2242] px-2.5 py-0.5 text-[11px] font-bold text-amber-300">
                      <span className="h-1.5 w-1.5 rounded-full bg-amber-300" aria-hidden="true" />
                      {equippedTitle.name}
                    </span>
                  )}
                </div>
                <p className="text-xs font-medium text-slate-600 mt-0.5">
                  {workspaceTheme.groupLabel} · {SUBJECT_INFO[selectedSubject].label}
                  {myClass ? ` · Lớp ${myClass.classCode}` : ''}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-100/90 border border-sky-200 px-3 py-1 text-xs font-extrabold text-sky-900">
                <Compass className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                {nextAction.badge}
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242] text-balance">
                {nextAction.title}
              </h1>
              <p className="text-sm text-slate-600 max-w-2xl leading-relaxed">
                {nextAction.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={handleTriggerPrimaryCta}
                className={`inline-flex items-center gap-2 rounded-xl bg-[#0B2242] hover:bg-[#13427A] active:scale-[0.98] font-extrabold text-white shadow-[0_6px_16px_-6px_rgba(11,34,66,0.45)] transition-colors cursor-pointer ${
                  isYoungLearner
                    ? 'min-h-[52px] px-6 py-3.5 text-base'
                    : isAdvancedLearner
                    ? 'px-4.5 py-2.5 text-sm'
                    : 'px-5 py-3 text-sm'
                }`}
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                {nextAction.ctaLabel}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>

              {activeSession && (
                <button
                  type="button"
                  onClick={onDiscardSession}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:border-rose-300 hover:bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700 transition-colors cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Hủy bài đang dở
                </button>
              )}

              {allowedSubjects.length > 1 && (
                <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white/90 p-1">
                  {allowedSubjects.map((subj) => (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => onSelectSubject(subj)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                        selectedSubject === subj
                          ? 'bg-[#0B2242] text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {SUBJECT_INFO[subj].label}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Mascot & 3 Compact Motivation Counters */}
          <div className="flex sm:flex-row lg:flex-col items-center gap-4 rounded-2xl border border-slate-200/90 bg-white/95 p-4 shadow-[0_6px_20px_-10px_rgba(11,34,66,0.12)] shrink-0">
            <div className="flex items-center gap-3.5 w-full">
              <SttlMascot variant={mascotTier.variant} size="md" animate={false} />
              <div className="text-left min-w-0">
                <span className="inline-block rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 font-mono text-[10px] font-extrabold text-sky-800">
                  Cấp {mascotTier.tier}/5
                </span>
                <div className="mt-1 text-sm font-extrabold text-[#0B2242] leading-snug">
                  {mascotTier.title}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateTab('achievements')}
                  className="mt-1 inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 hover:text-amber-800 hover:underline cursor-pointer"
                >
                  Đổi quà ảo ({availableXu} Xu)
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 w-full">
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/70 px-2.5 py-2 text-center">
                <div className="flex items-center justify-center gap-1 text-amber-700 font-mono text-base font-extrabold tabular-nums">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {streakSummary.currentStreakDays}
                </div>
                <div className="text-[10px] font-semibold text-amber-900/80">Ngày liên tiếp</div>
              </div>
              <div className="rounded-xl border border-sky-200/80 bg-sky-50/70 px-2.5 py-2 text-center">
                <div className="flex items-center justify-center gap-1 text-sky-700 font-mono text-base font-extrabold tabular-nums">
                  <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                  {availableXu}
                </div>
                <div className="text-[10px] font-semibold text-sky-900/80">Xu hiện có</div>
              </div>
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/70 px-2.5 py-2 text-center">
                <div className="flex items-center justify-center gap-1 text-indigo-700 font-mono text-base font-extrabold tabular-nums">
                  <Award className="h-3.5 w-3.5" aria-hidden="true" />
                  {streakSummary.earnedCount}/8
                </div>
                <div className="text-[10px] font-semibold text-indigo-900/80">Huy hiệu</div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DAILY MICRO-QUESTS (+25 XU BONUS CHEST) */}
      <section className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-amber-50/70 via-white to-sky-50/60 p-4 sm:p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 border border-amber-200">
              <Gift className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                  Nhiệm vụ ngày hôm nay
                </h2>
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-mono text-[11px] font-bold text-amber-900 tabular-nums">
                  {dailyQuests.completedCount}/{dailyQuests.totalCount} xong
                </span>
              </div>
              <p className="text-xs text-slate-600">
                Hoàn thành đủ 3 nhiệm vụ nhỏ mỗi ngày để mở Rương thưởng +{dailyQuests.chestRewardXu} Xu.
              </p>
            </div>
          </div>

          {dailyQuests.chestClaimedToday ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              Đã nhận Rương +{dailyQuests.chestRewardXu} Xu hôm nay
            </span>
          ) : (
            <button
              type="button"
              disabled={!dailyQuests.allCompleted}
              onClick={handleClaimDailyChest}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors ${
                dailyQuests.allCompleted
                  ? 'bg-amber-500 hover:bg-amber-600 text-white cursor-pointer shadow-xs'
                  : 'border border-amber-200 bg-white text-amber-800/70 cursor-not-allowed'
              }`}
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              {dailyQuests.allCompleted
                ? `Nhận Rương +${dailyQuests.chestRewardXu} Xu`
                : `Hoàn thành 3/3 để mở +${dailyQuests.chestRewardXu} Xu`}
            </button>
          )}
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          {dailyQuests.items.map((quest) => (
            <div
              key={quest.id}
              className={`flex flex-col justify-between gap-2 rounded-xl border p-3 text-xs ${
                quest.completed
                  ? 'border-emerald-200 bg-emerald-50/50'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-bold text-[#0B2242] leading-snug">{quest.title}</span>
                  <span
                    className={`shrink-0 rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                      quest.completed
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-50 text-amber-800 border border-amber-200'
                    }`}
                  >
                    {quest.completed ? '✓ Xong' : `+${quest.rewardXu} Xu`}
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-snug">{quest.subtitle}</p>
              </div>
              {!quest.completed && (
                <button
                  type="button"
                  onClick={() =>
                    quest.actionTarget === 'arena'
                      ? onNavigateTab('arena')
                      : quest.actionTarget === 'code_lab'
                      ? onNavigateTab('knowledge', 'code_lab')
                      : onNavigateTab('knowledge', 'mistakes')
                  }
                  className="self-start text-[11px] font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  {quest.actionLabel} →
                </button>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* 4 QUICK PATHWAYS MATCHING ROLE MENU */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <button
          type="button"
          onClick={() => onNavigateTab('journey')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-sky-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-200">
              <Compass className="h-5 w-5" aria-hidden="true" />
            </span>
            <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-sky-600 transition-colors" />
          </div>
          <div className="mt-3">
            <h2 className="text-sm font-extrabold text-[#0B2242]">Hành trình học tập</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Đi từng chặng {SUBJECT_INFO[selectedSubject].label}, mở khóa mốc kiến thức chuẩn HKICO.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('knowledge', 'code_lab')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-emerald-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200">
              <Code2 className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 tabular-nums">
              {completedLabCount} bài xong
            </span>
          </div>
          <div className="mt-3">
            <h2 className="text-sm font-extrabold text-[#0B2242]">Bài giảng &amp; Code Lab</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Học slide ngắn gọn rồi kéo khối / chạy Python thực hành step-by-step.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('knowledge', 'mistakes')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-amber-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
            </span>
            {spacedReview.dueItems.length > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900 tabular-nums">
                {spacedReview.dueItems.length} câu đến hạn
              </span>
            )}
          </div>
          <div className="mt-3">
            <h2 className="text-sm font-extrabold text-[#0B2242]">Ôn lại câu sai</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Lịch ôn ngắt quãng 1–3–7 ngày · Đã làm chủ {spacedReview.masteredCount} câu.
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigateTab('arena')}
          className="group flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 text-left hover:border-indigo-300 transition-colors cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-200">
              <Swords className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-800 tabular-nums">
              {subjectExams.length} đề
            </span>
          </div>
          <div className="mt-3">
            <h2 className="text-sm font-extrabold text-[#0B2242]">Đấu trường HKICO</h2>
            <p className="mt-1 text-xs text-slate-600 leading-relaxed">
              Thi thử tính giờ, đua tiến bộ mùa giải và thi đấu theo đội lớp.
            </p>
          </div>
        </button>
      </section>

      {/* ACTIVE ASSIGNMENTS + PARENT/TEACHER KUDOS */}
      <div className="grid gap-6 lg:grid-cols-3">
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4.5 w-4.5 text-sky-600" aria-hidden="true" />
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                Bài thầy cô giao cần làm
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('arena')}
              className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
            >
              Xem tất cả đề →
            </button>
          </div>

          {activeAssignments.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-6 text-center space-y-2">
              <BookOpen className="mx-auto h-6 w-6 text-slate-400" aria-hidden="true" />
              <p className="text-sm font-semibold text-slate-700">
                Hiện không còn bài giao nào chưa làm.
              </p>
              <p className="text-xs text-slate-500">
                Em có thể vào Hành trình hoặc Đấu trường để tích thêm Xu và giữ chuỗi ngày học!
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {activeAssignments.slice(0, 4).map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-bold text-[#0B2242]">{item.title}</div>
                    <div className="mt-0.5 text-xs text-slate-500">
                      {SUBJECT_INFO[item.subject].label}
                      {item.dueDate ? ` · Hạn: ${item.dueDate}` : ''}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onStartAssignedExam(item, 'mock')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-3.5 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                    Làm ngay
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recent Kudos / Encouragement */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Heart className="h-4.5 w-4.5 text-rose-500" aria-hidden="true" />
            <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
              Lời khen mới nhất
            </h2>
          </div>

          {kudos.length === 0 ? (
            <p className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 leading-relaxed">
              Hoàn thành bài tập đều đặn mỗi ngày để nhận lời khen động viên từ Ba Mẹ và Thầy Cô ngay tại đây nhé!
            </p>
          ) : (
            <div className="space-y-2.5">
              {kudos.slice(0, 3).map((k) => (
                <div
                  key={k.id}
                  className="rounded-xl border border-rose-100 bg-rose-50/50 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2 font-bold text-rose-900">
                    <span>
                      {k.emoji || '🌟'} {k.senderName}
                    </span>
                    <span className="text-[10px] font-medium text-rose-700">
                      {k.senderRole === 'teacher' ? 'Giáo viên' : 'Phụ huynh'}
                    </span>
                  </div>
                  <p className="text-slate-700 leading-relaxed">{k.message}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
