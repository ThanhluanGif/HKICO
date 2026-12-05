import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  FileText,
  Flame,
  GraduationCap,
  Lock,
  Play,
  QrCode,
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
  getTopicLabelForSubject,
} from '../types/exam';
import { resolveCurrentGrade } from '../utils/accountValidation';
import {
  analyzeTopicPerformance,
  calculateStudyStreak,
  countQuestionsDoneToday,
  filterAttemptsBySubject,
  formatDuration,
  generateSmartRecommendations,
} from '../utils/scoring';
import { AchievementSummary } from '../utils/achievements';
import { CoinMissionId } from '../utils/monetization';
import { AchievementDashboardWidget } from './AchievementShowcase';
import { DailyCoinGoalCard } from './DailyCoinGoalCard';
import { StudentAvatar } from './StudentAvatar';
import { StudentProgressChart } from './StudentProgressChart';
import { APP_VISUALS } from '../utils/visualAssets';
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
}) => {
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');
  const [festivalBannerDismissed, setFestivalBannerDismissed] = useState(false);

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
  const streak = calculateStudyStreak(attempts);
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

  const filteredExams = subjectExams.filter((e) =>
    roundFilter === 'all' ? true : e.roundType === roundFilter
  );

  const weakestTopic =
    subjectTopicPerformance.find((t) => t.totalAttempted > 0 && t.status === 'weak') ??
    subjectTopicPerformance.find((t) => t.totalAttempted > 0);

  const featuredMockId =
    subjectExams.find((e) => e.id === FEATURED_MOCK_ID[selectedSubject])?.id ??
    subjectExams.find((e) => e.roundType === 'national_final')?.id ??
    subjectExams[0]?.id ??
    6;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-10">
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
                  className={`relative flex items-center justify-between gap-3 rounded-xl px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? activeTabStyle
                      : 'bg-transparent text-slate-700 hover:bg-slate-100/90'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-11 w-16 rounded-lg flex items-center justify-center p-1.5 shrink-0 border ${
                        APP_VISUALS.courses[subj].logoBgClass
                      } ${isSelected ? 'border-white/25' : 'border-slate-200/80'}`}
                    >
                      <img
                        src={APP_VISUALS.courses[subj].src}
                        alt=""
                        width={52}
                        height={32}
                        aria-hidden="true"
                        className="h-full w-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-sm font-bold whitespace-nowrap">
                        <span>{info.label}</span>
                        <span
                          className={`font-mono text-xs font-medium ${
                            isSelected ? 'text-slate-300' : 'text-slate-500'
                          }`}
                        >
                          · {info.gradeRange}
                        </span>
                      </div>
                      <p
                        className={`text-xs truncate mt-0.5 ${
                          isSelected ? 'text-slate-300' : 'text-slate-500'
                        }`}
                      >
                        {info.examCount} đề · {info.questionCount} câu chuẩn
                      </p>
                    </div>
                  </div>
                  <span
                    className={`font-mono text-xs font-semibold tabular-nums whitespace-nowrap shrink-0 ${
                      isSelected ? 'text-blue-300' : 'text-slate-500'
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
                  data-mascot-guide="Bắt đầu bài thi thử tính giờ thực tế với công thức điểm HKICO (+4 / 0 / -1)."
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
                  <img
                    src={APP_VISUALS.courses[selectedSubject].src}
                    alt={APP_VISUALS.courses[selectedSubject].alt}
                    className="h-full w-full object-contain"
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
              <img
                src={APP_VISUALS.classroomHub.src}
                alt={APP_VISUALS.classroomHub.alt}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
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

      {/* Exam Library Grid */}
      <section aria-labelledby="exam-list-heading" className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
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
                Bộ {subjectExams.length} Đề thi {subjectMeta.title} ({subjectMeta.questionCount} câu chuẩn)
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                Chọn <strong className="text-slate-800">Thi thử áp lực</strong> để tính giờ thực, hoặc{' '}
                <strong className="text-slate-800">Ôn tập từng câu</strong> để xem đáp án và giải thích chi tiết.
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Lọc theo vòng thi"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start"
          >
            <button
              type="button"
              onClick={() => setRoundFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                roundFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({subjectExams.length})
            </button>
            <button
              type="button"
              onClick={() => setRoundFilter('preliminary')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                roundFilter === 'preliminary'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vòng loại QG
            </button>
            <button
              type="button"
              onClick={() => setRoundFilter('national_final')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                roundFilter === 'national_final'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Chung kết QG
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExams.map((exam) => {
            const best = bestScoreForExam(exam.id);
            const isActiveThis = activeSession?.examId === exam.id;
            const bestPct = best
              ? Math.max(0, Math.min(100, Math.round((best.score.finalScore / exam.maxScore) * 100)))
              : 0;

            const isFinalRound = exam.roundType !== 'preliminary';
            const topRibbonClass = isFinalRound
              ? 'from-amber-500 to-orange-500'
              : selectedSubject === 'scratch'
              ? 'from-orange-500 to-amber-400'
              : selectedSubject === 'python'
              ? 'from-emerald-600 to-teal-500'
              : 'from-blue-600 to-sky-500';
            const primaryBtnClass =
              selectedSubject === 'scratch'
                ? 'bg-orange-600 hover:bg-orange-700'
                : selectedSubject === 'python'
                ? 'bg-emerald-700 hover:bg-emerald-800'
                : 'bg-blue-700 hover:bg-blue-800';

            return (
              <article
                key={exam.id}
                className="surface-card rounded-2xl overflow-hidden flex flex-col justify-between transition-colors hover:border-slate-300"
              >
                <div
                  aria-hidden="true"
                  className={`h-1 w-full bg-gradient-to-r ${topRibbonClass}`}
                />
                <div className="p-5 flex-1 flex flex-col justify-between">
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        isFinalRound
                          ? 'border-amber-200 bg-amber-50 text-amber-800'
                          : 'border-sky-200 bg-sky-50 text-sky-800'
                      }`}
                    >
                      {isFinalRound ? (
                        <Trophy className="h-3 w-3 shrink-0" aria-hidden="true" />
                      ) : (
                        <Award className="h-3 w-3 shrink-0" aria-hidden="true" />
                      )}
                      {isFinalRound ? 'Chung kết QG' : 'Vòng loại QG'} · {exam.yearLabel}
                    </span>
                    <span className="font-mono tabular-nums text-slate-400">
                      Tr. {exam.pdfStartPage}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-[17px] font-bold text-slate-900 leading-snug">
                      {exam.title}
                    </h3>
                    <p className="text-xs sm:text-[13px] text-slate-600 mt-1 line-clamp-2">
                      {exam.subtitle}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-y border-slate-100 py-3 text-xs">
                    <div>
                      <span className="text-slate-400 block text-[11px]">Số câu</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {exam.questionCount} câu
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Thời gian</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {exam.durationMinutes} phút
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[11px]">Thang điểm</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        +{exam.correctPoints}/-{exam.wrongPenalty} ({exam.maxScore}đ)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5 text-xs">
                    {best ? (
                      <>
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Kỷ lục: {best.score.finalScore}/{exam.maxScore}đ
                          </span>
                          <span className="font-mono text-slate-500 tabular-nums">
                            {best.score.accuracyPercent}% đúng
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-emerald-600"
                            style={{ width: `${bestPct}%` }}
                          />
                        </div>
                      </>
                    ) : (
                      <p className="text-slate-400">Chưa có kết quả — sẵn sàng thử sức</p>
                    )}
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartExam(exam.id, 'mock')}
                    className={`flex-1 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition-colors whitespace-nowrap cursor-pointer shadow-xs ${primaryBtnClass}`}
                  >
                    {isActiveThis && activeSession?.mode === 'mock'
                      ? 'Đang thi thử...'
                      : 'Thi thử áp lực'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartExam(exam.id, 'practice')}
                    className="flex-1 rounded-xl border border-slate-200/90 bg-white px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap cursor-pointer"
                  >
                    Ôn tập từng câu
                  </button>
                </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
