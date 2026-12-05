import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Coins,
  FileText,
  Filter,
  Flame,
  GraduationCap,
  Lock,
  Play,
  QrCode,
  Search,
  Shuffle,
  Sparkles,
  Target,
  TrendingUp,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import {
  ActiveExamSession,
  AgeGroupId,
  AssignedExamRecord,
  ClassGroup,
  ClassMember,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  ReminderSettings,
  SmartRecommendation,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  UserRole,
  getTopicLabelForSubject,
} from '../types/exam';
import { getAgeGroupByGrade, resolveCurrentGrade } from '../utils/accountValidation';
import {
  ElementaryDashboardHeroAndCards,
  HighSchoolDenseExamPanel,
} from './DashboardAgeModeSections';
import {
  analyzeTopicPerformance,
  calculateStudyStreak,
  countQuestionsDoneToday,
  filterAttemptsBySubject,
  formatDuration,
  generateSmartRecommendations,
} from '../utils/scoring';
import { AchievementSummary } from '../utils/achievements';
import { getLevelProgress } from '../utils/gamificationXp';
import { CoinMissionId } from '../utils/monetization';
import { AchievementDashboardWidget } from './AchievementShowcase';
import { DailyCoinGoalCard } from './DailyCoinGoalCard';
import { StudentAvatar } from './StudentAvatar';
import { StudentProgressChart } from './StudentProgressChart';
import { APP_VISUALS } from '../utils/visualAssets';
import { ResilientImage } from './ResilientImage';
import { WeeklyCheckInBoard } from './WeeklyCheckInBoard';
import { DashboardHonorSpotlight } from './StudentHonorWallView';
import { FestivalGreetingBanner } from './FestivalOverlay';
import { FestivalAnimatedIcon } from './FestivalAnimatedIcons';
import { MascotId, WeeklyCheckInState } from '../utils/weeklyLoginAndMascots';
import { HonorRollRecord } from '../utils/honorRoll';
import { FestivalThemeDefinition } from '../utils/festivalThemes';

interface DashboardViewProps {
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  profile: StudentProfile;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  myClass: ClassGroup | null;
  myClassmates: ClassMember[];
  reminderSettings: ReminderSettings;
  isReminderDue: boolean;
  onDismissReminder: () => void;
  onStartExam: (examId: number, mode: ExamMode) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onStartWeakDrill: (rec: SmartRecommendation) => void;
  onOpenHistory: () => void;
  onOpenKnowledge: (subTab?: 'curriculum' | 'mixer' | 'generator') => void;
  onOpenStudyDoc?: (url: string, title: string, page?: number, subject?: CourseSubject) => void;
  onOpenReminders: () => void;
  onOpenProfile: () => void;
  onOpenLeaderboard: () => void;
  onOpenHonorWall?: () => void;
  onOpenAchievements: () => void;
  onOpenStore?: (tab?: 'topup' | 'courses' | 'rewards' | 'avatars' | 'mascots') => void;
  claimedMissions?: string[];
  onClaimMission?: (missionId: CoinMissionId) => Promise<{ ok: boolean; message: string }>;
  weeklyCheckIn?: WeeklyCheckInState | null;
  ownedMascots?: MascotId[];
  equippedMascot?: MascotId;
  onClaimWeeklyCheckIn?: () => Promise<{
    ok: boolean;
    message: string;
    unlockedMascotId?: MascotId | null;
  }>;
  onEquipMascot?: (mascotId: MascotId) => void;
  honorRollRecords?: HonorRollRecord[];
  activeFestivalTheme?: FestivalThemeDefinition;
  isGuest?: boolean;
  onRequestSignIn?: () => void;
  achievementSummary: AchievementSummary;
  viewerRole?: UserRole;
  assignedExams?: AssignedExamRecord[];
  onLaunchAssignedExam?: (item: AssignedExamRecord) => void;
}

const FEATURED_MOCK_ID: Record<CourseSubject, number> = {
  scratch: 106,
  blockly: 6,
  python: 206,
};

const SUBJECT_ACCENT_BAR: Record<CourseSubject, string> = {
  scratch: 'bg-orange-500',
  blockly: 'bg-blue-600',
  python: 'bg-emerald-600',
};

export const DashboardView: React.FC<DashboardViewProps> = ({
  exams,
  attempts,
  activeSession,
  profile,
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  myClass,
  myClassmates,
  reminderSettings,
  isReminderDue,
  onDismissReminder,
  onStartExam,
  onResumeSession,
  onDiscardSession,
  onStartWeakDrill,
  onOpenHistory,
  onOpenKnowledge,
  onOpenStudyDoc,
  onOpenReminders,
  onOpenProfile,
  onOpenLeaderboard,
  onOpenHonorWall,
  onOpenAchievements,
  onOpenStore,
  claimedMissions = [],
  onClaimMission,
  weeklyCheckIn,
  ownedMascots = ['owl', 'bot'],
  equippedMascot = 'owl',
  onClaimWeeklyCheckIn,
  onEquipMascot,
  honorRollRecords = [],
  activeFestivalTheme,
  isGuest = false,
  onRequestSignIn,
  achievementSummary,
  viewerRole = 'student',
  assignedExams = [],
  onLaunchAssignedExam,
}) => {
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [practiceSearch, setPracticeSearch] = useState('');
  const [openGroups, setOpenGroups] = useState<{
    preliminary: boolean;
    national_final: boolean;
  }>({ preliminary: true, national_final: true });
  const [visiblePerGroup, setVisiblePerGroup] = useState<{
    preliminary: number;
    national_final: number;
  }>({ preliminary: 6, national_final: 6 });
  const [festivalBannerDismissed, setFestivalBannerDismissed] = useState(false);
  const [ageModeOverride, setAgeModeOverride] = useState<AgeGroupId | null>(null);
  const [showElementaryExtra, setShowElementaryExtra] = useState(false);

  const currentResolvedGrade = resolveCurrentGrade(profile.grade, profile.gradeBaseYear);
  const autoAgeGroup = getAgeGroupByGrade(currentResolvedGrade);
  const canSwitchAgeMode =
    isGuest || viewerRole === 'teacher' || viewerRole === 'superadmin';
  const activeAgeGroup: AgeGroupId = canSwitchAgeMode
    ? ageModeOverride ?? autoAgeGroup
    : autoAgeGroup;
  const ageGroupLabels: Record<AgeGroupId, string> = {
    elementary_1_5: 'Tiểu học (Lớp 1–5)',
    middle_6_9: 'THCS (Lớp 6–9)',
    high_10_12: 'THPT (Lớp 10–12)',
  };

  const subjectMeta = SUBJECT_INFO[selectedSubject];
  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === selectedSubject),
    [exams, selectedSubject]
  );
  const subjectAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, selectedSubject),
    [attempts, selectedSubject]
  );

  const subjectTopicPerformance = useMemo(
    () =>
      analyzeTopicPerformance(subjectAttempts).map((tp) => ({
        ...tp,
        label: getTopicLabelForSubject(tp.topic, selectedSubject),
      })),
    [subjectAttempts, selectedSubject]
  );

  const subjectRecommendations = useMemo(
    () =>
      generateSmartRecommendations(subjectAttempts, subjectExams, 3).map((rec) => ({
        ...rec,
        label: getTopicLabelForSubject(rec.topic, selectedSubject),
      })),
    [subjectAttempts, subjectExams, selectedSubject]
  );

  const doneToday = countQuestionsDoneToday(attempts);
  const streak = Math.max(profile.streakDays ?? 0, calculateStudyStreak(attempts));
  const totalXp = profile.xp ?? attempts.length * 40;
  const levelInfo = useMemo(() => getLevelProgress(totalXp), [totalXp]);
  const latestSubjectAttempt = subjectAttempts[0] ?? null;

  const avgAccuracy =
    subjectAttempts.length > 0
      ? Math.round(
          subjectAttempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) /
            subjectAttempts.length
        )
      : 0;

  const uniqueSubjectExamsDone = useMemo(
    () =>
      new Set(
        subjectAttempts
          .map((a) => a.examId)
          .filter((id): id is number => typeof id === 'number')
      ).size,
    [subjectAttempts]
  );

  const bestScoreForExam = (examId: number): ExamAttempt | undefined => {
    const matching = subjectAttempts.filter((a) => a.examId === examId);
    if (matching.length === 0) return undefined;
    return [...matching].sort((a, b) => b.score.finalScore - a.score.finalScore)[0];
  };

  const filteredExams = useMemo(() => {
    const q = practiceSearch.trim().toLowerCase();
    return subjectExams.filter((e) => {
      if (roundFilter !== 'all' && e.roundType !== roundFilter) return false;
      const done = subjectAttempts.some((a) => a.examId === e.id);
      if (statusFilter === 'done' && !done) return false;
      if (statusFilter === 'todo' && done) return false;
      if (!q) return true;
      return (
        e.title.toLowerCase().includes(q) ||
        e.subtitle.toLowerCase().includes(q) ||
        e.yearLabel.toLowerCase().includes(q)
      );
    });
  }, [subjectExams, subjectAttempts, roundFilter, statusFilter, practiceSearch]);

  const groupedPracticeExams = useMemo(() => {
    const preliminary = filteredExams.filter((e) => e.roundType === 'preliminary');
    const national_final = filteredExams.filter((e) => e.roundType !== 'preliminary');
    return [
      {
        key: 'preliminary' as const,
        title: 'Nhóm Cơ bản · Vòng loại Quốc gia (Preliminary)',
        badge: 'Cơ bản',
        items: preliminary,
      },
      {
        key: 'national_final' as const,
        title: 'Nhóm Nâng cao · Chung kết Quốc gia (National Final)',
        badge: 'Nâng cao',
        items: national_final,
      },
    ].filter((g) => g.items.length > 0);
  }, [filteredExams]);

  const continueExamTarget = useMemo(() => {
    if (activeSession && typeof activeSession.examId === 'number') {
      return subjectExams.find((e) => e.id === activeSession.examId) ?? null;
    }
    const nextTodo = subjectExams.find(
      (e) => !subjectAttempts.some((a) => a.examId === e.id)
    );
    return nextTodo ?? subjectExams[0] ?? null;
  }, [activeSession, subjectExams, subjectAttempts]);

  const weakestTopic =
    subjectTopicPerformance.find((t) => t.totalAttempted > 0 && t.status === 'weak') ??
    subjectTopicPerformance.find((t) => t.totalAttempted > 0);

  const featuredMockId =
    subjectExams.find((e) => e.id === FEATURED_MOCK_ID[selectedSubject])?.id ??
    subjectExams.find((e) => e.roundType === 'national_final')?.id ??
    subjectExams[0]?.id ??
    6;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Adaptive Age-Group Indicator / Preview Switcher (Stage D) */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-sky-200/80 bg-white/90 px-4 py-2.5 text-xs shadow-2xs">
        <div className="flex items-center gap-2 text-slate-700">
          <span className="inline-flex h-2 w-2 rounded-full bg-[#0099D6]" aria-hidden="true" />
          <span>
            Giao diện tối ưu theo độ tuổi:{' '}
            <strong className="text-[#0B2242]">{ageGroupLabels[activeAgeGroup]}</strong>
            {!canSwitchAgeMode && ` (${currentResolvedGrade})`}
          </span>
        </div>
        {canSwitchAgeMode && (
          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Xem thử giao diện theo 3 nhóm tuổi">
            {(['elementary_1_5', 'middle_6_9', 'high_10_12'] as AgeGroupId[]).map((mode) => (
              <button
                key={mode}
                type="button"
                aria-pressed={activeAgeGroup === mode}
                onClick={() => setAgeModeOverride(mode)}
                className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition-colors cursor-pointer ${
                  activeAgeGroup === mode
                    ? 'bg-[#0B2242] text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-sky-50 hover:text-[#0B2242]'
                }`}
              >
                {ageGroupLabels[mode]}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Vietnamese Festival Greeting Banner */}
      {activeFestivalTheme && (
        <FestivalGreetingBanner
          theme={activeFestivalTheme}
          dismissed={festivalBannerDismissed}
          onDismiss={() => setFestivalBannerDismissed(true)}
          onOpenMascotStore={onOpenStore ? () => onOpenStore('mascots') : undefined}
        />
      )}

      {/* Study Reminder Due Alert */}
      {isReminderDue && (
        <section
          aria-label="Nhắc nhở học tập hôm nay"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-amber-200/90 bg-amber-50/90 px-5 py-4 shadow-2xs"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-800 shrink-0 mt-0.5">
              <Bell className="h-4.5 w-4.5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-amber-950">
                Đã đến giờ ôn tập {subjectMeta.title} ({reminderSettings.timeOfDay})
              </h2>
              <p className="text-sm text-amber-900/90 mt-0.5 leading-relaxed">
                Hôm nay bạn đã hoàn thành{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {doneToday}/{reminderSettings.dailyQuestionGoal}
                </span>{' '}
                câu mục tiêu.
                {weakestTopic && reminderSettings.focusWeakTopicReminder
                  ? ` Gợi ý ưu tiên ôn: ${weakestTopic.label} (${weakestTopic.accuracyPercent}% đúng).`
                  : ''}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {subjectRecommendations[0] && (
              <button
                type="button"
                onClick={() => onStartWeakDrill(subjectRecommendations[0])}
                className="rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                Ôn phần yếu ngay
              </button>
            )}
            <button
              type="button"
              onClick={onDismissReminder}
              className="rounded-xl border border-amber-300/80 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100/70 transition-colors whitespace-nowrap cursor-pointer"
            >
              Để sau
            </button>
          </div>
        </section>
      )}

      {/* Active In-Progress Exam Banner (Highest Priority Next Action) */}
      {activeSession && (
        <section
          aria-label="Bài thi đang làm dở"
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-blue-200 bg-blue-50/80 px-5 sm:px-6 py-5 shadow-2xs"
        >
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-800">
              <span>Đang làm dở</span>
              <span aria-hidden="true" className="text-blue-300">·</span>
              <span>
                {activeSession.mode === 'mock'
                  ? 'Thi thử thời gian thực'
                  : activeSession.mode === 'weak_drill'
                  ? 'Luyện bài tập yếu'
                  : 'Ôn tập theo đề'}
              </span>
              {activeSession.remainingSeconds !== null && (
                <>
                  <span aria-hidden="true" className="text-blue-300">·</span>
                  <span className="font-mono tabular-nums font-bold text-blue-900">
                    Còn {formatDuration(activeSession.remainingSeconds)}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-extrabold text-slate-900">
              {activeSession.examTitle} — Câu {activeSession.currentIndex + 1}/
              {activeSession.questionIds.length}
            </h2>
            <p className="text-sm text-slate-600">
              Đã trả lời{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {Object.values(activeSession.answers).filter((v) => v !== null).length}/
                {activeSession.questionIds.length}
              </span>{' '}
              câu hỏi. Bạn có thể tiếp tục làm ngay hoặc hủy để chọn đề khác.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onDiscardSession}
              className="rounded-xl border border-slate-300/90 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
            >
              Hủy bài này
            </button>
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              Tiếp tục làm bài
            </button>
          </div>
        </section>
      )}

      {/* Teacher-Assigned Class Homework / Exams (`assigned_exams`) */}
      {!isGuest && assignedExams.length > 0 && onLaunchAssignedExam && (
        <section
          aria-label="Bài tập và Đề Thầy Cô giao"
          className="surface-card rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50/80 via-white to-sky-50/70 p-4 sm:p-5 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shrink-0">
                <GraduationCap className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-slate-900">
                  Bài tập &amp; Đề Thầy Cô giao cho lớp ({assignedExams.filter((a) => a.status === 'active').length})
                </h2>
                <p className="text-xs text-slate-600">
                  Làm đúng các bài thầy cô giao để theo sát lộ trình ôn thi của lớp mình.
                </p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {assignedExams
              .filter((a) => a.status === 'active')
              .slice(0, 6)
              .map((item) => (
                <div
                  key={item.id}
                  className="rounded-xl border border-indigo-200/80 bg-white p-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-bold text-indigo-800">
                        {item.classCode}
                      </span>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                        {item.questionIds.length} câu
                      </span>
                      {item.dueDate && (
                        <span className="font-semibold text-amber-700">
                          Hạn: {item.dueDate}
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500 truncate">
                      Giao bởi: {item.teacherName}
                      {item.instructions ? ` · ${item.instructions}` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onLaunchAssignedExam(item)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    Làm bài
                  </button>
                </div>
              ))}
          </div>
        </section>
      )}

      {/* Age-Group Adaptive Primary Surface: Elementary (Lớp 1–5) */}
      {activeAgeGroup === 'elementary_1_5' && (
        <ElementaryDashboardHeroAndCards
          profile={profile}
          selectedSubject={selectedSubject}
          allowedSubjects={allowedSubjects}
          onSelectSubject={onSelectSubject}
          subjectExams={subjectExams}
          subjectAttempts={subjectAttempts}
          activeSession={activeSession}
          continueExamTarget={continueExamTarget}
          streak={streak}
          doneToday={doneToday}
          achievementSummary={achievementSummary}
          showMoreSections={showElementaryExtra}
          onToggleMoreSections={() => setShowElementaryExtra((v) => !v)}
          onResumeSession={onResumeSession}
          onStartExam={onStartExam}
          onOpenKnowledge={onOpenKnowledge}
          onOpenAchievements={onOpenAchievements}
          onOpenStore={onOpenStore}
        />
      )}

      {/* Age-Group Adaptive Primary Surface: High School (Lớp 10–12) */}
      {activeAgeGroup === 'high_10_12' && (
        <HighSchoolDenseExamPanel
          selectedSubject={selectedSubject}
          allowedSubjects={allowedSubjects}
          onSelectSubject={onSelectSubject}
          subjectExams={subjectExams}
          subjectAttempts={subjectAttempts}
          activeSession={activeSession}
          continueExamTarget={continueExamTarget}
          subjectRecommendations={subjectRecommendations}
          onResumeSession={onResumeSession}
          onStartExam={onStartExam}
          onStartWeakDrill={onStartWeakDrill}
          onOpenKnowledge={onOpenKnowledge}
        />
      )}

      {(activeAgeGroup !== 'elementary_1_5' || showElementaryExtra) && (
      <>
      {/* Primary Hero + Subject Switcher + Unified 4-KPI Bar */}
      <section aria-label="Tổng quan khóa học HKICO" className="space-y-5">
        {/* Commercial Xu Storefront Banner */}
        {onOpenStore && (
          <div className="surface-card-premium rounded-2xl p-4 sm:p-5 text-white border flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="relative h-11 w-11 rounded-2xl bg-gradient-to-br from-amber-300 via-amber-400 to-orange-500 text-slate-950 flex items-center justify-center shadow-md shrink-0">
                <Coins className="h-6 w-6" aria-hidden="true" />
                {activeFestivalTheme && activeFestivalTheme.id !== 'default' && (
                  <span className="absolute -top-2.5 -right-2.5">
                    <FestivalAnimatedIcon
                      eventId={activeFestivalTheme.id}
                      variant="secondary"
                      size="xs"
                    />
                  </span>
                )}
              </div>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-2.5 py-0.5 text-[10.5px] font-extrabold text-slate-950">
                    Nạp Xu SePay QR 24/7
                  </span>
                  <span className="rounded-full bg-white/10 border border-white/15 px-2.5 py-0.5 text-[11px] font-bold text-amber-200 tabular-nums">
                    Ví hiện có: {(profile.coinBalance ?? 0).toLocaleString('vi-VN')} Xu ·{' '}
                    {(profile.aiProCredits ?? 0).toLocaleString('vi-VN')} AI Pro
                  </span>
                </div>
                <h2 className="text-sm sm:text-base font-extrabold text-white tracking-tight">
                  Cửa hàng Xu HKICO · Mở khóa môn thi, AI Giải thích Pro &amp; Avatar 3D
                </h2>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Nạp Xu nhận cộng ví tự động sau vài giây hoặc điểm danh làm nhiệm vụ nhận thưởng miễn phí mỗi ngày.
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onOpenStore('topup')}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 shadow-sm hover:from-amber-300 hover:to-amber-400 transition-all whitespace-nowrap cursor-pointer"
              >
                <QrCode className="h-3.5 w-3.5 text-slate-950" aria-hidden="true" />
                Nạp Xu QR ngay
              </button>
              <button
                type="button"
                onClick={() => onOpenStore('topup')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-bold text-white hover:bg-white/20 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Nhiệm vụ nhận Xu
              </button>
              <button
                type="button"
                onClick={() => onOpenStore('courses')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-400/35 bg-sky-500/20 px-3 py-2 text-xs font-bold text-sky-100 hover:bg-sky-500/30 transition-colors whitespace-nowrap cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
                Mở môn &amp; Avatar
              </button>
            </div>
          </div>
        )}

        {/* Multi-Course Switcher (Admin) OR Quiet Course Status Header (Student) */}
        {allowedSubjects.length > 1 ? (
          <div className="surface-card rounded-2xl p-1.5 grid grid-cols-1 sm:grid-cols-3 gap-1.5">
            {SUBJECT_ORDER.filter((subj) => allowedSubjects.includes(subj)).map((subj) => {
              const info = SUBJECT_INFO[subj];
              const isSelected = selectedSubject === subj;
              const subjDoneCount = new Set(
                filterAttemptsBySubject(attempts, subj)
                  .map((a) => a.examId)
                  .filter((id): id is number => typeof id === 'number')
              ).size;
              const activeTabStyle =
                subj === 'scratch'
                  ? 'bg-gradient-to-r from-orange-600 to-amber-500 text-white shadow-sm'
                  : subj === 'python'
                  ? 'bg-gradient-to-r from-emerald-700 to-teal-600 text-white shadow-sm'
                  : 'bg-gradient-to-r from-blue-700 to-sky-600 text-white shadow-sm';
              return (
                <button
                  key={subj}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelectSubject(subj)}
                  className={`relative flex flex-col lg:flex-row lg:items-center justify-between gap-2 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? activeTabStyle
                      : 'bg-transparent text-slate-700 hover:bg-slate-100/90'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`h-10 w-12 lg:h-11 lg:w-16 rounded-lg flex items-center justify-center p-1.5 shrink-0 border ${
                        APP_VISUALS.courses[subj].logoBgClass
                      } ${isSelected ? 'border-white/25' : 'border-slate-200/80'}`}
                    >
                      <ResilientImage
                        src={APP_VISUALS.courses[subj].src}
                        alt=""
                        width={52}
                        height={32}
                        aria-hidden="true"
                        loading="eager"
                        decoding="async"
                        className="h-full w-full object-contain"
                        fallback={<span className="font-mono text-xs font-extrabold">{info.label.slice(0, 2).toUpperCase()}</span>}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-sm font-bold">
                        <span>{info.label}</span>
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            isSelected ? 'text-slate-200' : 'text-slate-500'
                          }`}
                        >
                          · {info.gradeRange}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isSelected ? 'text-slate-200' : 'text-slate-500'
                        }`}
                      >
                        {info.examCount} đề · {info.questionCount} câu chuẩn
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                      isSelected ? 'text-amber-200' : 'text-slate-500'
                    }`}
                  >
                    {subjDoneCount}/{info.examCount} đề
                  </span>
                </button>
              );
            })}
          </div>
        ) : (
          <div className="flex flex-wrap items-center justify-between gap-3 px-1 text-xs text-slate-600">
            <div className="flex flex-wrap items-center gap-2">
              <span
                aria-hidden="true"
                className={`inline-block h-2.5 w-2.5 rounded-full ${SUBJECT_ACCENT_BAR[selectedSubject]}`}
              />
              <span className="font-bold text-slate-900">
                Khóa học đang mở: {subjectMeta.label} ({subjectMeta.gradeRange})
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span>
                {subjectMeta.examCount} đề · {subjectMeta.questionCount} câu chuẩn
              </span>
            </div>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5 text-slate-500">
                <Lock className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                Chỉ mở khóa {subjectMeta.label} theo lớp học
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="font-mono font-bold tabular-nums text-blue-700">
                {uniqueSubjectExamsDone}/{subjectMeta.examCount} đề đã thử
              </span>
            </div>
          </div>
        )}

        {/* Unified Hero Surface + Dynamic Course Artwork + Integrated 4-KPI Strip */}
        <div className="surface-card rounded-2xl overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <StudentAvatar avatarId={profile.avatarId} role={profile.role} size="md" />
                  <div className="text-xs text-slate-600 space-y-0.5">
                    <div className="font-semibold text-slate-900">
                      {profile.name} · {profile.grade} · {profile.school}
                      {myClass && (
                        <span className="font-mono font-bold text-blue-700">
                          {' '}
                          · Lớp {myClass.classCode}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span>
                        Chuyên ngành:{' '}
                        <strong className="text-slate-800">{subjectMeta.shortTitle}</strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <button
                        type="button"
                        onClick={onOpenProfile}
                        className="font-semibold text-blue-700 hover:underline cursor-pointer"
                      >
                        Mở Hồ sơ số →
                      </button>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <h1 className="text-2xl sm:text-[1.95rem] font-extrabold tracking-tight fest-heading-ink text-balance leading-tight">
                    Luyện thi Olympic Tin học Quốc tế — {subjectMeta.title}
                  </h1>
                  <p className="text-sm sm:text-[15px] text-slate-600 leading-relaxed">
                    {subjectMeta.description} Công thức chấm điểm chính thức (+4 / 0 / -1), hình đề chuẩn tài liệu và gợi ý ôn phần yếu theo 9 chuyên đề.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onStartExam(featuredMockId, 'mock')}
                  data-mascot-title={`Thi thử Chung kết ${subjectMeta.label}`}
                  data-mascot-guide="Bắt đầu bài thi thử tính giờ thực tế với công thức điểm HKICO (Vòng loại +2đ, Chung kết +4đ, sai -1đ, bỏ trống 0đ)."
                  className="inline-flex items-center gap-2 rounded-xl steam-cta-cyan px-4.5 py-2.5 text-sm font-extrabold text-white whitespace-nowrap cursor-pointer"
                >
                  <Clock className="h-4 w-4" aria-hidden="true" />
                  Thi thử Đề Chung kết {subjectMeta.label}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onOpenStudyDoc
                      ? onOpenStudyDoc(
                          subjectMeta.pdfUrl,
                          subjectMeta.pdfLabel,
                          undefined,
                          selectedSubject
                        )
                      : onOpenKnowledge('curriculum')
                  }
                  data-mascot-title="Tài liệu ôn thi chính thức"
                  data-mascot-guide="Mở tài liệu PDF ôn luyện chuẩn HKICO được bảo vệ bản quyền bởi STTL Guardian."
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 bg-white px-4 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer shadow-2xs"
                >
                  <FileText className="h-4 w-4 fest-accent-strong" aria-hidden="true" />
                  {subjectMeta.pdfLabel}
                  <Lock className="h-3 w-3 fest-accent-warm" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Right Course 3D Subject Emblem & Modules Showcase */}
            <div
              data-mascot-title={APP_VISUALS.subjectsShowcase[selectedSubject].subjectTitle}
              data-mascot-guide={`Lộ trình ${subjectMeta.label} (${subjectMeta.gradeRange}): ${APP_VISUALS.subjectsShowcase[selectedSubject].specialty}.`}
              className={`lg:col-span-5 relative min-h-[240px] lg:min-h-[280px] flex items-center justify-center p-6 pb-16 border-t lg:border-t-0 lg:border-l border-slate-200/80 overflow-hidden ${APP_VISUALS.courses[selectedSubject].logoBgClass}`}
            >
              {activeFestivalTheme && activeFestivalTheme.id !== 'default' && (
                <div
                  aria-hidden="true"
                  className="absolute top-3 right-3 z-20 flex items-center gap-1 rounded-2xl bg-white/85 backdrop-blur-xs border border-white px-2 py-1 shadow-sm"
                >
                  <FestivalAnimatedIcon eventId={activeFestivalTheme.id} variant="primary" size="sm" />
                  <FestivalAnimatedIcon eventId={activeFestivalTheme.id} variant="secondary" size="xs" />
                </div>
              )}
              <div className="relative z-10 flex flex-col items-center gap-3 text-center">
                <div className="h-28 w-36 rounded-3xl bg-white/95 backdrop-blur-xs p-4 shadow-[0_18px_36px_-10px_rgba(11,34,66,0.45)] border-2 border-white/90 flex items-center justify-center animate-sttl-float">
                  <ResilientImage
                    src={APP_VISUALS.courses[selectedSubject].src}
                    alt={APP_VISUALS.courses[selectedSubject].alt}
                    loading="eager"
                    decoding="async"
                    className="h-full w-full object-contain"
                    fallback={
                      <span className="font-display text-lg font-extrabold text-[#0B2242]">
                        {subjectMeta.label}
                      </span>
                    }
                  />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {APP_VISUALS.subjectsShowcase[selectedSubject].modules.map((mod) => (
                    <span
                      key={mod}
                      className="rounded-full bg-white/90 px-2.5 py-0.5 text-[10.5px] font-extrabold text-[#0B2242] shadow-xs"
                    >
                      {mod}
                    </span>
                  ))}
                </div>
              </div>
              <div
                aria-hidden="true"
                className="absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-[#071730]/90 via-[#0B2242]/45 to-transparent"
              />
              <div className="absolute bottom-3.5 left-5 right-5 flex items-end justify-between gap-3 text-white z-20">
                <div>
                  <p className="font-mono text-[11px] font-bold tracking-wide text-amber-300">
                    {APP_VISUALS.subjectsShowcase[selectedSubject].subjectTitle} · {subjectMeta.gradeRange}
                  </p>
                  <p className="text-sm font-extrabold text-white mt-0.5">
                    {subjectMeta.examCount} đề chính thức · {subjectMeta.questionCount} câu hỏi
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Unified 4-Column KPI Divider Strip with Color-Coded Icon Badges */}
          <div className="border-t border-slate-100 bg-slate-50/70 grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x-0 sm:divide-x divide-slate-200/75">
            <div className="p-4 sm:px-6 sm:py-4.5">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Bài đã hoàn thành</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-slate-900 tabular-nums">
                {subjectAttempts.length}{' '}
                <span className="text-xs font-sans font-semibold text-slate-500">bài</span>
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                {latestSubjectAttempt
                  ? `Gần nhất: ${latestSubjectAttempt.score.finalScore}/${latestSubjectAttempt.score.maxScore}đ`
                  : `Chưa có bài làm ${subjectMeta.label}`}
              </p>
            </div>

            <div className="p-4 sm:px-6 sm:py-4.5 border-l border-slate-200/70 sm:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Độ chính xác</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0">
                  <TrendingUp className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-emerald-800 tabular-nums">
                {avgAccuracy}%
              </p>
              <p className="mt-1 text-xs text-slate-500 truncate">
                Mục tiêu: {profile.targetAward}
              </p>
            </div>

            <div className="p-4 sm:px-6 sm:py-4.5 border-t border-slate-200/70 lg:border-t-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Mục tiêu hôm nay</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700 shrink-0">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-indigo-900 tabular-nums">
                {doneToday}/{reminderSettings.dailyQuestionGoal}{' '}
                <span className="text-xs font-sans font-semibold text-slate-500">câu</span>
              </p>
              <button
                type="button"
                onClick={onOpenReminders}
                className="mt-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Nhắc giờ {reminderSettings.timeOfDay}
              </button>
            </div>

            <div className="p-4 sm:px-6 sm:py-4.5 border-t border-l border-slate-200/70 lg:border-t-0 lg:border-l-0">
              <div className="flex items-center justify-between text-xs font-semibold text-slate-600">
                <span>Chuỗi ngày ôn tập</span>
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-amber-100 text-amber-700 shrink-0">
                  <Flame className="h-4 w-4" aria-hidden="true" />
                </span>
              </div>
              <p className="mt-1.5 font-mono text-2xl font-extrabold text-amber-800 tabular-nums">
                {streak}{' '}
                <span className="text-xs font-sans font-semibold text-slate-500">ngày</span>
              </p>
              <button
                type="button"
                onClick={onOpenHistory}
                className="mt-1 text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                Lịch sử & lỗi sai
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* XP Level Progress + Prominent "Tiếp tục học" & "Gợi ý cho bạn" Focus Hub (Missions 4 & 5) */}
      <section aria-label="Tiến độ cấp độ và tiếp tục học" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-5 rounded-2xl border border-sky-200/90 bg-white p-4.5 sm:p-5 shadow-2xs flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0B2242] text-amber-300 font-mono text-sm font-extrabold shrink-0">
                Lv.{levelInfo.level}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-bold uppercase tracking-wider text-[#0099D6]">
                  {levelInfo.rankTitleVi}
                </p>
                <p className="text-sm font-extrabold text-slate-900 truncate">
                  {levelInfo.totalXp.toLocaleString('vi-VN')} XP · Chuỗi {streak} ngày
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenAchievements}
              className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
            >
              {achievementSummary.unlockedCount}/{achievementSummary.totalCount} huy hiệu
            </button>
          </div>
          <div className="space-y-1">
            <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#0099D6] via-sky-500 to-[#FF8800] transition-all"
                style={{ width: `${levelInfo.progressPercent}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono text-slate-500">
              <span>Cấp {levelInfo.level}</span>
              <span>
                {levelInfo.currentLevelXp}/{levelInfo.nextLevelRequiredXp} XP lên cấp {levelInfo.level + 1}
              </span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 rounded-2xl border border-amber-200/90 bg-gradient-to-r from-sky-50/75 via-white to-amber-50/75 p-4.5 sm:p-5 shadow-2xs grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
          <div className="space-y-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B2242] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
              <Play className="h-3 w-3 fill-current text-amber-300" aria-hidden="true" />
              Tiếp tục học
            </span>
            {activeSession ? (
              <>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  {activeSession.examTitle}
                </h3>
                <button
                  type="button"
                  onClick={onResumeSession}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0099D6] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-sky-700 cursor-pointer"
                >
                  Tiếp tục bài đang làm
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : continueExamTarget ? (
              <>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug line-clamp-2">
                  {continueExamTarget.title}
                </h3>
                <button
                  type="button"
                  onClick={() => onStartExam(continueExamTarget.id, 'practice')}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0099D6] px-3.5 py-2 text-xs font-extrabold text-white hover:bg-sky-700 cursor-pointer"
                >
                  Ôn tiếp đề kế tiếp
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>

          <div className="space-y-2 sm:border-l sm:border-slate-200/80 sm:pl-4">
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 border border-amber-300 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-900">
              <Sparkles className="h-3 w-3 text-[#FF8800]" aria-hidden="true" />
              Gợi ý cho bạn
            </span>
            {subjectRecommendations[0] ? (
              <>
                <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                  Chủ đề {subjectRecommendations[0].label}
                </h3>
                <button
                  type="button"
                  onClick={() => onStartWeakDrill(subjectRecommendations[0])}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-white px-3.5 py-2 text-xs font-bold text-amber-950 hover:bg-amber-50 cursor-pointer"
                >
                  Luyện {subjectRecommendations[0].suggestedQuestionIds.length} câu gợi ý
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
        </div>
      </section>

      {/* Daily Coin Earning Goal & Progress Visualizer */}
      <DailyCoinGoalCard
        attempts={attempts}
        claimedMissions={claimedMissions}
        weeklyCheckIn={weeklyCheckIn}
        coinBalance={profile.coinBalance ?? 0}
        studentId={profile.studentCode || profile.name}
        onClaimWeeklyCheckIn={onClaimWeeklyCheckIn}
        onClaimMission={onClaimMission}
        onOpenStore={onOpenStore}
        onStartQuickPractice={() => onStartExam(featuredMockId, 'practice')}
      />

      {/* 7-Day Weekly Login Reward Board (Replaces old auto coin reset) */}
      {onClaimWeeklyCheckIn && (
        <WeeklyCheckInBoard
          weeklyCheckIn={weeklyCheckIn}
          ownedMascots={ownedMascots}
          equippedMascot={equippedMascot}
          isGuest={isGuest}
          compact
          onClaimToday={onClaimWeeklyCheckIn}
          onEquipMascot={onEquipMascot}
          onOpenMascotStore={onOpenStore ? () => onOpenStore('mascots') : undefined}
          onRequestSignIn={onRequestSignIn}
        />
      )}

      {/* Student Hall of Fame Spotlight */}
      {onOpenHonorWall && honorRollRecords.length > 0 && (
        <DashboardHonorSpotlight
          records={honorRollRecords}
          onOpenHonorWall={onOpenHonorWall}
        />
      )}

      {/* Student Progress Over Time (Total Exams Taken vs Average Scores) */}
      <StudentProgressChart
        attempts={attempts}
        selectedSubject={selectedSubject}
        canSwitchAllSubjects={allowedSubjects.length > 1}
        onStartPractice={() => onStartExam(featuredMockId, 'practice')}
      />

      {/* Achievement & Digital Badges Showcase */}
      <AchievementDashboardWidget
        summary={achievementSummary}
        onOpenAchievements={onOpenAchievements}
        onOpenLeaderboard={onOpenLeaderboard}
      />

      {/* My Classroom Summary Card (With Editorial Classroom Thumbnail) */}
      <section aria-labelledby="my-class-dashboard-heading" className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-4">
            <div className="relative h-14 w-22 sm:h-16 sm:w-28 rounded-xl overflow-hidden border border-slate-200/80 shrink-0 bg-slate-100">
              <ResilientImage
                src={APP_VISUALS.classroomHub.src}
                alt={APP_VISUALS.classroomHub.alt}
                referrerPolicy="no-referrer"
                loading="eager"
                decoding="async"
                className="h-full w-full object-cover"
                fallback={
                  <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-blue-600 to-sky-500 text-white">
                    <GraduationCap className="h-6 w-6" aria-hidden="true" />
                  </div>
                }
              />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700">
                <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
                Không gian lớp học
              </div>
              <h2 id="my-class-dashboard-heading" className="text-base sm:text-lg font-bold text-slate-900 mt-0.5">
                {myClass ? `Lớp học của tôi: ${myClass.className}` : 'Lớp học của tôi'}
              </h2>
              {myClass ? (
                <p className="text-xs sm:text-sm text-slate-600 mt-0.5 leading-relaxed">
                  Mã lớp{' '}
                  <span className="font-mono font-bold text-blue-700">{myClass.classCode}</span>
                  {' · '}Môn {SUBJECT_INFO[myClass.subject].label}
                  {' · '}Giáo viên:{' '}
                  <strong className="text-slate-900">{myClass.teacherName}</strong>
                  {myClass.schedule && (
                    <>
                      {' · '}
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400 inline" aria-hidden="true" />
                        {myClass.schedule}
                      </span>
                    </>
                  )}
                </p>
              ) : (
                <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                  {allowedSubjects.length === 1
                    ? `Tài khoản của bạn hiện chưa được xếp vào mã lớp cố định. Bạn vẫn có thể luyện toàn bộ đề thi môn ${subjectMeta.label} bình thường.`
                    : 'Tài khoản của bạn hiện chưa được xếp vào mã lớp cố định. Bạn vẫn có thể luyện toàn bộ đề thi của cả 3 môn bình thường.'}
                </p>
              )}
            </div>
          </div>

          {myClass && (
            <div className="flex items-center gap-2.5 shrink-0 text-xs">
              <span className="font-mono font-semibold text-slate-600 tabular-nums">
                {myClassmates.length} học sinh
              </span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <button
                type="button"
                onClick={onOpenProfile}
                className="font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
              >
                Chi tiết lớp học →
              </button>
            </div>
          )}
        </div>

        {myClass &&
          (myClassmates.length === 0 ? (
            <p className="text-xs text-slate-500">
              Danh sách thành viên lớp {myClass.classCode} đang được giáo viên cập nhật.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {myClassmates.slice(0, 6).map((member) => {
                const isSelf =
                  Boolean(profile.studentCode) &&
                  member.studentCode === profile.studentCode;
                return (
                  <div
                    key={member.accountId}
                    className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs transition-colors ${
                      isSelf
                        ? 'bg-blue-50/80 ring-1 ring-blue-200/90'
                        : 'bg-slate-50/85 hover:bg-slate-100/75'
                    }`}
                  >
                    <StudentAvatar avatarId={member.avatarId} size="sm" />
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-slate-900 truncate">
                        {member.fullName}
                        {isSelf && (
                          <span className="ml-1.5 text-blue-700 font-bold">(Bạn)</span>
                        )}
                      </div>
                      <div className="text-slate-500 truncate mt-0.5">
                        <span className="font-mono font-medium text-slate-700">
                          {member.studentCode}
                        </span>
                        {' · '}
                        {resolveCurrentGrade(member.grade, member.gradeBaseYear, member.joinedAt)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ))}

        {myClass && myClassmates.length > 6 && (
          <div className="flex items-center justify-between text-xs text-slate-500 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Đang hiển thị 6/{myClassmates.length} học sinh cùng lớp {myClass.classCode}
            </span>
            <button
              type="button"
              onClick={onOpenProfile}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Xem toàn bộ danh sách lớp
            </button>
          </div>
        )}
      </section>

      {/* Smart Weak-Topic Recommendations */}
      <section aria-labelledby="smart-rec-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div className="flex items-start gap-3">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-100 text-indigo-700 shrink-0 mt-0.5">
              <Target className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="smart-rec-heading" className="text-xl font-extrabold text-slate-900">
                Gợi ý bài tập khắc phục điểm yếu — {subjectMeta.label}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Phân tích tỷ lệ đúng từ lịch sử làm bài môn {subjectMeta.label} để ưu tiên các chuyên đề cần củng cố nhất.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-sm font-semibold text-blue-700 hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            Xem toàn bộ phân tích lỗi sai
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {subjectRecommendations.map((rec) => (
            <article
              key={rec.topic}
              className="surface-card rounded-2xl p-5 flex flex-col justify-between space-y-4 transition-colors hover:border-slate-300"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                      rec.priority === 'high'
                        ? 'border-indigo-200/90 bg-indigo-50 text-indigo-800'
                        : 'border-amber-200/90 bg-amber-50 text-amber-800'
                    }`}
                  >
                    <Target className="h-3.5 w-3.5" aria-hidden="true" />
                    {rec.priority === 'high' ? 'Trọng tâm ôn luyện' : 'Cần củng cố'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {rec.totalAttempted > 0
                      ? `${rec.accuracyPercent}% đúng · ${rec.wrongCount} sai`
                      : 'Chưa kiểm tra'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{rec.label}</h3>
                <p className="text-[13.5px] text-slate-600 leading-relaxed">{rec.reasonVi}</p>
              </div>

              <button
                type="button"
                onClick={() => onStartWeakDrill(rec)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-blue-200/90 bg-blue-50/75 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-800 hover:bg-blue-100/80 transition-colors cursor-pointer"
              >
                Luyện {rec.suggestedQuestionIds.length} câu chủ đề này
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Hardcore Knowledge Studio, HKICO Exam Mixer & Auto Reflex Generator */}
      <section aria-labelledby="hardcore-studio-heading" className="surface-card rounded-2xl p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-700">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              Mở rộng Ôn luyện Hardcore · {subjectMeta.label}
            </div>
            <h2 id="hardcore-studio-heading" className="text-lg sm:text-xl font-extrabold text-slate-900">
              Ôn luyện Kiến thức, Trộn đề chuẩn HKICO & Tự động sinh đề phản xạ
            </h2>
            <p className="text-xs sm:text-sm text-slate-600">
              Học theo 6 chương Giáo án chuẩn với hình cắt trực tiếp từ tài liệu, trộn đề giữ nguyên khung Dễ – Trung bình – Khó hoặc sinh đề mới liên tục để tăng phản xạ giải đề.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenKnowledge(selectedSubject === 'blockly' ? 'curriculum' : 'mixer')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2545] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
          >
            Mở Trung tâm Ôn luyện
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <button
            type="button"
            onClick={() => onOpenKnowledge('curriculum')}
            className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-blue-50/40 transition-colors space-y-2 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-bold text-blue-700">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-4 w-4" aria-hidden="true" />
                {selectedSubject === 'scratch'
                  ? 'Giáo trình & Tài liệu Scratch'
                  : selectedSubject === 'python'
                  ? 'Chuyên đề Thực chiến Python'
                  : 'Giáo trình 6 Chương Blockly'}
              </span>
              <span className="font-mono text-[11px] text-slate-500">Ảnh đề thật</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {selectedSubject === 'scratch'
                ? 'Ôn luyện từng dạng bài Scratch Sân khấu, Clone, Pen, Vòng lặp kèm ảnh đề gốc từ tài liệu HKICO Quốc tế.'
                : selectedSubject === 'python'
                ? 'Chinh phục 5 chuyên đề trọng tâm Python: Chuỗi, List, Rẽ nhánh, Vòng lặp & Đệ quy với đề thi ảnh thật.'
                : 'Ôn bài bản từ Biến, Logic, Vòng lặp, Hàm, Chuỗi, Danh sách đến Maze & Turtle với hình cắt chuẩn giáo án TEKY.'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenKnowledge('mixer')}
            className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-blue-50/40 transition-colors space-y-2 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-bold text-orange-700">
              <span className="inline-flex items-center gap-1.5">
                <Shuffle className="h-4 w-4" aria-hidden="true" />
                Trộn đề chuẩn HKICO {subjectMeta.shortTitle}
              </span>
              <span className="font-mono text-[11px] text-slate-500">16 / 20 câu</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Trộn câu hỏi từ nhiều đề thi thật và kho giáo án nhưng vẫn khóa chặt tỷ lệ Dễ – Trung bình – Khó chuẩn kỳ thi.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenKnowledge('generator')}
            className="rounded-xl border border-slate-200/90 bg-slate-50/60 p-4 text-left hover:border-blue-300 hover:bg-blue-50/40 transition-colors space-y-2 cursor-pointer"
          >
            <div className="flex items-center justify-between text-xs font-bold text-emerald-700">
              <span className="inline-flex items-center gap-1.5">
                <Zap className="h-4 w-4" aria-hidden="true" />
                Phản xạ ảnh thật {subjectMeta.shortTitle}
              </span>
              <span className="font-mono text-[11px] text-slate-500">Theo điểm yếu</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Sinh đề phản xạ {subjectMeta.shortTitle} ưu tiên câu hỏi có ảnh chụp thật và các chuyên đề bạn hay làm sai.
            </p>
          </button>
        </div>
      </section>

      {/* Compact Grouped Practice & Exam Library (THCS 6–9 or expanded Elementary view) */}
      {(activeAgeGroup === 'middle_6_9' || (activeAgeGroup === 'elementary_1_5' && showElementaryExtra)) && (
      <section aria-labelledby="exam-list-heading" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="flex items-start gap-3">
            <span
              className={`inline-flex h-10 w-10 items-center justify-center rounded-xl shrink-0 mt-0.5 ${
                selectedSubject === 'scratch'
                  ? 'bg-orange-100 text-orange-700'
                  : selectedSubject === 'python'
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-blue-100 text-blue-700'
              }`}
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 id="exam-list-heading" className="text-xl font-extrabold text-slate-900">
                Danh sách Luyện tập &amp; Đề thi {subjectMeta.title} ({filteredExams.length}/{subjectExams.length} mục)
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Gom nhóm theo độ khó &amp; vòng thi. Chọn <strong className="text-slate-800">Ôn tập</strong> để xem giải thích hoặc <strong className="text-slate-800">Thi thử</strong> tính giờ.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => onOpenKnowledge('curriculum')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-sky-100 self-start lg:self-auto cursor-pointer"
          >
            Chuyển sang Bài học chuyên đề →
          </button>
        </div>

        {/* Search + Difficulty + Completion Status Filter Bar */}
        <div className="rounded-2xl border border-slate-200 bg-white p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-2xs">
          <div className="relative flex-1 min-w-0">
            <Search
              className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={practiceSearch}
              onChange={(e) => setPracticeSearch(e.target.value)}
              placeholder="Tìm tên đề, chuyên đề hoặc năm..."
              className="w-full h-9 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-[#0099D6] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
              <Filter className="h-3.5 w-3.5" aria-hidden="true" />
              Lọc:
            </span>
            <select
              aria-label="Lọc theo mức độ"
              value={roundFilter}
              onChange={(e) =>
                setRoundFilter(e.target.value as 'all' | 'preliminary' | 'national_final')
              }
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="all">Mọi độ khó</option>
              <option value="preliminary">Cơ bản (Vòng loại QG)</option>
              <option value="national_final">Nâng cao (Chung kết QG)</option>
            </select>

            <select
              aria-label="Lọc theo trạng thái hoàn thành"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'all' | 'todo' | 'done')
              }
              className="h-9 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 cursor-pointer"
            >
              <option value="all">Tất cả trạng thái</option>
              <option value="todo">Chưa làm</option>
              <option value="done">Đã hoàn thành</option>
            </select>
          </div>
        </div>

        {/* Grouped Accordion Practice Lists */}
        {groupedPracticeExams.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              Không tìm thấy bài luyện tập hoặc đề thi nào khớp với bộ lọc.
            </p>
            <button
              type="button"
              onClick={() => {
                setPracticeSearch('');
                setRoundFilter('all');
                setStatusFilter('all');
              }}
              className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {groupedPracticeExams.map((group) => {
              const isExpanded = openGroups[group.key];
              const visibleCount = visiblePerGroup[group.key];
              const visibleItems = group.items.slice(0, visibleCount);
              const doneInGroup = group.items.filter((e) =>
                subjectAttempts.some((a) => a.examId === e.id)
              ).length;

              return (
                <div
                  key={group.key}
                  className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs"
                >
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    onClick={() =>
                      setOpenGroups((prev) => ({
                        ...prev,
                        [group.key]: !prev[group.key],
                      }))
                    }
                    className="w-full px-4 sm:px-5 py-3.5 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
                  >
                    <div className="flex flex-wrap items-center gap-2 min-w-0">
                      {isExpanded ? (
                        <ChevronDown className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronRight className="h-4 w-4 text-slate-500 shrink-0" aria-hidden="true" />
                      )}
                      <span className="text-sm sm:text-base font-extrabold text-slate-900">
                        {group.title}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          group.key === 'national_final'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-sky-100 text-[#0B2242]'
                        }`}
                      >
                        {group.badge}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-600 tabular-nums shrink-0">
                      {doneInGroup}/{group.items.length} đã làm
                    </span>
                  </button>

                  {isExpanded && (
                    <div className="divide-y divide-slate-100">
                      {visibleItems.map((exam) => {
                        const best = bestScoreForExam(exam.id);
                        const isActiveThis = activeSession?.examId === exam.id;
                        const bestPct = best
                          ? Math.max(
                              0,
                              Math.min(
                                100,
                                Math.round((best.score.finalScore / exam.maxScore) * 100)
                              )
                            )
                          : 0;
                        const isFinalRound = exam.roundType !== 'preliminary';
                        const primaryBtnClass =
                          selectedSubject === 'scratch'
                            ? 'bg-orange-600 hover:bg-orange-700'
                            : selectedSubject === 'python'
                            ? 'bg-emerald-700 hover:bg-emerald-800'
                            : 'bg-blue-700 hover:bg-blue-800';

                        return (
                          <div
                            key={exam.id}
                            className="px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                          >
                            <div className="min-w-0 space-y-1 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="text-sm sm:text-[15px] font-bold text-slate-900">
                                  {exam.title}
                                </h3>
                                <span
                                  className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                                    isFinalRound
                                      ? 'bg-amber-50 text-amber-800 border border-amber-200'
                                      : 'bg-sky-50 text-sky-800 border border-sky-200'
                                  }`}
                                >
                                  {isFinalRound ? 'Nâng cao' : 'Cơ bản'} · {exam.yearLabel}
                                </span>
                                {best && (
                                  <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    {best.score.finalScore}/{exam.maxScore}đ ({bestPct}%)
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-500">
                                {exam.questionCount} câu · {exam.durationMinutes} phút
                                {!best && ' · Chưa làm'}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => onStartExam(exam.id, 'practice')}
                                className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                              >
                                Ôn tập
                              </button>
                              <button
                                type="button"
                                onClick={() => onStartExam(exam.id, 'mock')}
                                className={`rounded-xl px-3.5 py-2 text-xs font-semibold text-white whitespace-nowrap cursor-pointer shadow-xs ${primaryBtnClass}`}
                              >
                                {isActiveThis && activeSession?.mode === 'mock'
                                  ? 'Đang thi...'
                                  : 'Thi thử'}
                              </button>
                            </div>
                          </div>
                        );
                      })}

                      {group.items.length > visibleCount && (
                        <div className="px-4 py-3 bg-slate-50/40 text-center">
                          <button
                            type="button"
                            onClick={() =>
                              setVisiblePerGroup((prev) => ({
                                ...prev,
                                [group.key]: prev[group.key] + 6,
                              }))
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-1.5 text-xs font-bold text-[#0099D6] hover:bg-sky-50 cursor-pointer"
                          >
                            Xem thêm {Math.min(6, group.items.length - visibleCount)} mục nữa (còn {group.items.length - visibleCount})
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
      )}
      </>
      )}
    </div>
  );
};
