import React, { useMemo } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Flame,
  GraduationCap,
  HelpCircle,
  MessageSquare,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Trophy,
  UserCheck,
} from 'lucide-react';
import {
  ClassGroup,
  ExamAttempt,
  ExamPaper,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import { evaluateStudentAchievements } from '../utils/achievements';
import { getLevelProgress } from '../utils/gamificationXp';
import {
  analyzeTopicPerformance,
  calculateStudyStreak,
  formatDuration,
} from '../utils/scoring';
import { StudentAvatar } from './StudentAvatar';

interface ParentDashboardViewProps {
  parentProfile: UserAccountDoc;
  childProfile: UserAccountDoc | null;
  childAttempts: ExamAttempt[];
  childClass: ClassGroup | null;
  exams: ExamPaper[];
  loadingChildData?: boolean;
  onRefreshChildData?: () => void;
  onOpenMessages: () => void;
  onOpenChatbot: (tab?: 'chat' | 'message') => void;
  onOpenStore?: () => void;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  parentProfile,
  childProfile,
  childAttempts,
  childClass,
  exams,
  loadingChildData = false,
  onRefreshChildData,
  onOpenMessages,
  onOpenChatbot,
  onOpenStore,
}) => {
  const childName =
    childProfile?.displayName ||
    parentProfile.linkedStudentName ||
    'Học sinh liên kết';
  const childCode =
    childProfile?.studentCode || parentProfile.linkedStudentCode || '---';
  const subject =
    childClass?.subject ??
    childProfile?.preferredSubject ??
    parentProfile.preferredSubject ??
    'blockly';
  const subjectMeta = SUBJECT_INFO[subject];

  const stats = useMemo(() => {
    const totalAttempts = childAttempts.length;
    const avgAccuracy =
      totalAttempts > 0
        ? Math.round(
            childAttempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) /
              totalAttempts
          )
        : 0;
    const streak =
      typeof childProfile?.streakDays === 'number'
        ? Math.max(childProfile.streakDays, calculateStudyStreak(childAttempts))
        : calculateStudyStreak(childAttempts);
    const totalXp = childProfile?.xp ?? totalAttempts * 45;
    const levelInfo = getLevelProgress(totalXp);
    const topicPerf = analyzeTopicPerformance(childAttempts);
    const weakTopics = topicPerf
      .filter((t) => t.totalAttempted > 0 && t.accuracyPercent < 75)
      .slice(0, 3);
    const achievementSummary = evaluateStudentAchievements({
      attempts: childAttempts,
      exams,
      leaderboardEntries: [],
      allowedSubjects: [subject],
      selectedSubject: subject,
    });
    return {
      totalAttempts,
      avgAccuracy,
      streak,
      levelInfo,
      weakTopics,
      achievementSummary,
    };
  }, [childAttempts, childProfile, exams, subject]);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-[#0B2242] via-[#0E315E] to-[#005B8F] p-5 sm:p-7 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <StudentAvatar
              avatarId={childProfile?.avatarId ?? parentProfile.avatarId}
              role="student"
              size="lg"
              interactive3D
            />
            <div className="space-y-1.5 min-w-0">
              <div className="inline-flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-300/40 px-2.5 py-0.5 text-[11px] font-bold text-amber-200">
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                  Cổng Phụ huynh (Chỉ xem &amp; Đồng hành)
                </span>
                <span className="font-mono text-xs font-bold rounded-full bg-white/15 px-2.5 py-0.5 text-sky-100">
                  Mã HS: {childCode}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate">
                Theo dõi học tập: {childName}
              </h1>
              <p className="text-xs sm:text-sm text-sky-100/90 flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>{childProfile?.school || parentProfile.school}</span>
                <span>·</span>
                <span>{childProfile?.grade || parentProfile.grade}</span>
                <span>·</span>
                <span className="font-semibold text-amber-200">
                  Môn {subjectMeta.title}
                </span>
                {childClass && (
                  <>
                    <span>·</span>
                    <span>
                      Lớp {childClass.classCode} (GV {childClass.teacherName})
                    </span>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {onRefreshChildData && (
              <button
                type="button"
                disabled={loadingChildData}
                onClick={onRefreshChildData}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2 text-xs font-bold text-white hover:bg-white/20 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${loadingChildData ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                Làm mới tiến độ
              </button>
            )}
            <button
              type="button"
              onClick={onOpenMessages}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Nhắn Giáo viên
            </button>
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#0B2242] hover:bg-sky-50 cursor-pointer"
            >
              <HelpCircle className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
              Hỏi Trợ lý
            </button>
          </div>
        </div>
      </section>

      {/* Read-only notice + Quick KPI Grid */}
      <div className="rounded-xl border border-sky-200 bg-sky-50/80 px-4 py-3 text-xs text-[#0B2242] flex items-start gap-2.5">
        <ShieldCheck className="h-4 w-4 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          Phụ huynh đang ở chế độ <strong>theo dõi an toàn (Read-only)</strong>: có thể xem lịch sử bài làm, độ chính xác, chuỗi ngày học, huy hiệu và trao đổi với Giáo viên phụ trách mà không làm thay đổi bài thi đang dở của con.
        </p>
      </div>

      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Cấp độ &amp; Kinh nghiệm</span>
            <Sparkles className="h-4 w-4 text-sky-600" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between">
            <span className="text-xl font-extrabold text-slate-900">
              Cấp {stats.levelInfo.level}
            </span>
            <span className="font-mono text-xs font-bold text-sky-700">
              {stats.levelInfo.totalXp} XP
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#0099D6] to-sky-400"
              style={{ width: `${stats.levelInfo.progressPercent}%` }}
            />
          </div>
          <p className="text-[11px] text-slate-500">
            Danh hiệu: <strong>{stats.levelInfo.rankTitleVi}</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Số đề con đã hoàn thành</span>
            <BookOpen className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
            {stats.totalAttempts}
            <span className="text-xs font-sans font-medium text-slate-500 ml-1">
              lượt bài
            </span>
          </p>
          <p className="text-[11px] text-slate-500">
            Tỷ lệ đúng trung bình:{' '}
            <strong className="text-emerald-700">{stats.avgAccuracy}%</strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Chuỗi ngày học liên tiếp</span>
            <Flame className="h-4 w-4 text-[#FF8800]" aria-hidden="true" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
            {stats.streak}
            <span className="text-xs font-sans font-medium text-slate-500 ml-1">
              ngày
            </span>
          </p>
          <p className="text-[11px] text-slate-500">
            Kỷ lục dài nhất:{' '}
            <strong>
              {Math.max(stats.streak, childProfile?.longestStreak ?? 0)} ngày
            </strong>
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Huy hiệu thành tích</span>
            <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-extrabold font-mono text-slate-900 tabular-nums">
            {stats.achievementSummary.unlockedCount}/
            {stats.achievementSummary.totalCount}
          </p>
          <p className="text-[11px] text-slate-500">
            Hoàn thành {stats.achievementSummary.completionPercent}% bộ huy hiệu
          </p>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Attempts List (2 cols) */}
        <section className="lg:col-span-2 rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-slate-50/70">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <TrendingUp className="h-4 w-4 text-[#0099D6]" aria-hidden="true" />
              Nhật ký làm bài gần đây của con
            </div>
            <span className="text-xs text-slate-500">
              Hiển thị tối đa 15 bài mới nhất
            </span>
          </div>

          {childAttempts.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-700">
                Con chưa hoàn thành bài luyện tập hay đề thi nào trên hệ thống.
              </p>
              <p className="text-xs text-slate-500">
                Phụ huynh có thể nhắc con đăng nhập ở tab Học sinh bằng mã{' '}
                <strong className="font-mono">{childCode}</strong> để bắt đầu làm Đề số 1.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {childAttempts.slice(0, 15).map((att) => (
                <div
                  key={att.id}
                  className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 hover:bg-slate-50/70"
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-900 truncate">
                        {att.examTitle}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        {att.mode === 'mock'
                          ? 'Thi thử'
                          : att.mode === 'weak_drill'
                          ? 'Luyện điểm yếu'
                          : 'Ôn tập'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3" aria-hidden="true" />
                        {new Date(att.completedAt).toLocaleDateString('vi-VN')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3" aria-hidden="true" />
                        {formatDuration(att.durationSeconds)}
                      </span>
                      <span>
                        Đúng {att.score.correctCount}/{att.score.totalQuestions} câu
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-3 shrink-0">
                    <span
                      className={`rounded-lg px-2.5 py-1 font-mono text-xs font-bold ${
                        att.score.accuracyPercent >= 75
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-800 border border-amber-200'
                      }`}
                    >
                      {att.score.accuracyPercent}% đúng
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[#0B2242] tabular-nums">
                      {att.score.finalScore}/{att.score.maxScore}đ
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right Column: Weak Topics & Badges & Teacher Contact */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-emerald-600" aria-hidden="true" />
              Lớp &amp; Giáo viên phụ trách
            </h2>
            {childClass ? (
              <div className="text-xs text-slate-600 space-y-1.5">
                <p>
                  Lớp: <strong className="text-slate-900">{childClass.className}</strong> (
                  <span className="font-mono">{childClass.classCode}</span>)
                </p>
                <p>
                  Giáo viên:{' '}
                  <strong className="text-slate-900">{childClass.teacherName}</strong>
                </p>
                {childClass.schedule && (
                  <p>Lịch học: {childClass.schedule}</p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500">
                Học sinh hiện đang ôn luyện tự do trên hệ thống (chưa ghép vào lớp cố định).
              </p>
            )}
            <div className="pt-1 flex flex-col gap-2">
              <button
                type="button"
                onClick={onOpenMessages}
                className="w-full rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-[#0B2242] hover:bg-sky-100 cursor-pointer"
              >
                Gửi tin nhắn trao đổi với Thầy/Cô
              </button>
              {onOpenStore && (
                <button
                  type="button"
                  onClick={onOpenStore}
                  className="w-full rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-900 hover:bg-amber-100 cursor-pointer"
                >
                  Xem Cửa hàng / Khóa học nâng cao
                </button>
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Award className="h-4 w-4 text-[#FF8800]" aria-hidden="true" />
              Chuyên đề con cần củng cố
            </h2>
            {stats.weakTopics.length === 0 ? (
              <div className="flex items-start gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl p-3">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Chưa ghi nhận chuyên đề yếu nổi bật. Con đang giữ phong độ ổn định!
                </span>
              </div>
            ) : (
              <ul className="space-y-2">
                {stats.weakTopics.map((topic) => (
                  <li
                    key={topic.topic}
                    className="rounded-xl border border-amber-200 bg-amber-50/60 px-3 py-2 text-xs"
                  >
                    <div className="flex items-center justify-between font-bold text-slate-900">
                      <span>{topic.label}</span>
                      <span className="font-mono text-amber-800">
                        {topic.accuracyPercent}% đúng
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 mt-0.5">
                      Đã sai {topic.wrongCount}/{topic.totalAttempted} câu — nên gợi ý con ôn lại phần lý thuyết chuyên đề này.
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-3">
            <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <UserCheck className="h-4 w-4 text-blue-600" aria-hidden="true" />
              Huy hiệu đạt được gần đây
            </h2>
            {stats.achievementSummary.unlockedBadges.length === 0 ? (
              <p className="text-xs text-slate-500">
                Con sẽ mở khóa huy hiệu đầu tiên ngay sau khi hoàn thành 1 bài luyện tập!
              </p>
            ) : (
              <div className="flex flex-wrap gap-1.5">
                {stats.achievementSummary.unlockedBadges.slice(0, 6).map((b) => (
                  <span
                    key={b.id}
                    className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-900"
                  >
                    <Award className="h-3 w-3 text-amber-600" aria-hidden="true" />
                    {b.title}
                  </span>
                ))}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
