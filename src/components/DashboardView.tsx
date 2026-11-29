import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BookOpen,
  Clock,
  FileText,
  Flame,
  Play,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  ActiveExamSession,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  ReminderSettings,
  SmartRecommendation,
  StudentProfile,
  TopicPerformance,
} from '../types/exam';
import {
  calculateStudyStreak,
  countQuestionsDoneToday,
  formatDuration,
} from '../utils/scoring';
import { StudentAvatar } from './StudentAvatar';

interface DashboardViewProps {
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  profile: StudentProfile;
  topicPerformance: TopicPerformance[];
  recommendations: SmartRecommendation[];
  reminderSettings: ReminderSettings;
  isReminderDue: boolean;
  onDismissReminder: () => void;
  onStartExam: (examId: number, mode: ExamMode) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onStartWeakDrill: (rec: SmartRecommendation) => void;
  onOpenHistory: () => void;
  onOpenReminders: () => void;
  onOpenProfile: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  exams,
  attempts,
  activeSession,
  profile,
  topicPerformance,
  recommendations,
  reminderSettings,
  isReminderDue,
  onDismissReminder,
  onStartExam,
  onResumeSession,
  onDiscardSession,
  onStartWeakDrill,
  onOpenHistory,
  onOpenReminders,
  onOpenProfile,
}) => {
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');

  const doneToday = countQuestionsDoneToday(attempts);
  const streak = calculateStudyStreak(attempts);
  const latestAttempt = attempts[0] ?? null;

  const avgAccuracy =
    attempts.length > 0
      ? Math.round(
          attempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) / attempts.length
        )
      : 0;

  const bestScoreForExam = (examId: number): ExamAttempt | undefined => {
    const matching = attempts.filter((a) => a.examId === examId);
    if (matching.length === 0) return undefined;
    return [...matching].sort((a, b) => b.score.finalScore - a.score.finalScore)[0];
  };

  const filteredExams = exams.filter((e) =>
    roundFilter === 'all' ? true : e.roundType === roundFilter
  );

  const weakestTopic = topicPerformance.find((t) => t.totalAttempted > 0 && t.status === 'weak') ??
    topicPerformance.find((t) => t.totalAttempted > 0);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-10">
      {/* Study Reminder Due Alert */}
      {isReminderDue && (
        <section
          aria-label="Nhắc nhở học tập hôm nay"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-amber-300 bg-amber-50 p-4 sm:px-5"
        >
          <div className="flex items-start gap-3">
            <Bell className="h-5 w-5 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="text-sm font-semibold text-amber-950">
                Đã đến giờ ôn tập HKICO Blockly ({reminderSettings.timeOfDay})
              </h2>
              <p className="text-sm text-amber-900 mt-0.5">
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
            {recommendations[0] && (
              <button
                type="button"
                onClick={() => onStartWeakDrill(recommendations[0])}
                className="rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap cursor-pointer"
              >
                Ôn phần yếu ngay
              </button>
            )}
            <button
              type="button"
              onClick={onDismissReminder}
              className="rounded-lg border border-amber-300 bg-white px-3 py-2 text-xs font-medium text-amber-900 hover:bg-amber-100 whitespace-nowrap cursor-pointer"
            >
              Để sau
            </button>
          </div>
        </section>
      )}

      {/* Active In-Progress Exam Banner */}
      {activeSession && (
        <section
          aria-label="Bài thi đang làm dở"
          className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/70 p-5"
        >
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-blue-800">
              <span>Đang làm dở</span>
              <span aria-hidden="true">·</span>
              <span>
                {activeSession.mode === 'mock'
                  ? 'Thi thử thời gian thực'
                  : activeSession.mode === 'weak_drill'
                  ? 'Luyện bài tập yếu'
                  : 'Ôn tập theo đề'}
              </span>
              {activeSession.remainingSeconds !== null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums font-semibold">
                    Còn {formatDuration(activeSession.remainingSeconds)}
                  </span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {activeSession.examTitle} — Câu {activeSession.currentIndex + 1}/
              {activeSession.questionIds.length}
            </h2>
            <p className="text-sm text-slate-600">
              Đã trả lời{' '}
              <span className="font-mono font-semibold tabular-nums text-slate-900">
                {Object.values(activeSession.answers).filter((v) => v !== null).length}/
                {activeSession.questionIds.length}
              </span>{' '}
              câu hỏi. Bạn có thể tiếp tục làm tiếp hoặc hủy để chọn đề khác.
            </p>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onDiscardSession}
              className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              Hủy bài này
            </button>
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
            >
              <Play className="h-4 w-4" aria-hidden="true" />
              Tiếp tục làm bài
            </button>
          </div>
        </section>
      )}

      {/* Hero Summary + 4 KPI Strip */}
      <section className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-3">
              <StudentAvatar avatarId={profile.avatarId} size="md" />
              <div className="text-xs text-slate-600 space-y-0.5">
                <div className="font-semibold text-slate-900">
                  {profile.name} · {profile.grade} · {profile.school}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <span>Khóa học: Blockly (Đang học) · Scratch & Python (Sắp tới)</span>
                  <span aria-hidden="true">·</span>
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

            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
              Luyện thi Olympic Tin học Quốc tế HKICO — Ngôn ngữ Blockly
            </h1>
            <p className="text-base text-slate-600 leading-relaxed">
              Thực hành trọn bộ 9 đề thi chuẩn FERMAT Education với công thức chấm điểm chính thức
              (+4 / 0 / -1), chế độ thi thử áp lực thời gian thực, phân tích lỗi sai và lộ trình
              khắc phục điểm yếu thông minh.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href="/assets/aistudio/Tai-lieu-on-tap-Blockly_5_027fa98a.pdf"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
            >
              <FileText className="h-4 w-4 text-slate-500" aria-hidden="true" />
              Xem tài liệu PDF gốc
            </a>
            <button
              type="button"
              onClick={() => onStartExam(6, 'mock')}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              Thi thử Đề Chung kết QG
            </button>
          </div>
        </div>

        {/* 4-Column KPI Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Bài đã hoàn thành</span>
              <BookOpen className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {attempts.length} bài
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              {latestAttempt
                ? `Gần nhất: ${latestAttempt.examTitle} (${latestAttempt.score.finalScore}/${latestAttempt.score.maxScore})`
                : 'Chưa có bài làm'}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Độ chính xác trung bình</span>
              <TrendingUp className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {avgAccuracy}%
            </p>
            <p className="mt-1 text-xs text-slate-500 truncate">
              Mục tiêu: {profile.targetAward}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Mục tiêu hôm nay</span>
              <Target className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {doneToday}/{reminderSettings.dailyQuestionGoal} câu
            </p>
            <button
              type="button"
              onClick={onOpenReminders}
              className="mt-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Cài đặt nhắc giờ {reminderSettings.timeOfDay}
            </button>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-4">
            <div className="flex items-center justify-between text-xs font-medium text-slate-500">
              <span>Chuỗi ngày ôn tập</span>
              <Flame className="h-4 w-4 text-amber-600" aria-hidden="true" />
            </div>
            <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {streak} ngày
            </p>
            <button
              type="button"
              onClick={onOpenHistory}
              className="mt-1 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
            >
              Xem lịch sử & lỗi sai
            </button>
          </div>
        </div>
      </section>

      {/* Smart Weak-Topic Recommendations */}
      <section aria-labelledby="smart-rec-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <h2 id="smart-rec-heading" className="text-xl font-bold text-slate-900">
              Gợi ý bài tập khắc phục điểm yếu thông minh
            </h2>
            <p className="text-sm text-slate-600">
              Hệ thống phân tích tỷ lệ đúng từ lịch sử làm bài để tự động chọn ra các chủ đề cần củng cố nhất.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenHistory}
            className="text-sm font-medium text-blue-700 hover:underline whitespace-nowrap cursor-pointer self-start sm:self-auto"
          >
            Xem toàn bộ phân tích lỗi sai →
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {recommendations.map((rec) => (
            <article
              key={rec.topic}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className={`inline-flex items-center gap-1 font-semibold ${
                      rec.priority === 'high' ? 'text-red-700' : 'text-amber-700'
                    }`}
                  >
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    {rec.priority === 'high' ? 'Ưu tiên cao' : 'Cần củng cố'}
                  </span>
                  <span className="font-mono tabular-nums text-slate-500">
                    {rec.totalAttempted > 0
                      ? `${rec.accuracyPercent}% đúng · ${rec.wrongCount} sai`
                      : 'Chưa kiểm tra'}
                  </span>
                </div>
                <h3 className="text-base font-bold text-slate-900">{rec.label}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{rec.reasonVi}</p>
              </div>

              <button
                type="button"
                onClick={() => onStartWeakDrill(rec)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
              >
                Luyện {rec.suggestedQuestionIds.length} câu chủ đề này
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </article>
          ))}
        </div>
      </section>

      {/* Exam Library Grid */}
      <section aria-labelledby="exam-list-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 id="exam-list-heading" className="text-xl font-bold text-slate-900">
              Bộ 9 Đề thi HKICO Blockly (176 câu hỏi chuẩn)
            </h2>
            <p className="text-sm text-slate-600">
              Chọn <strong>Thi thử</strong> để làm bài áp lực thời gian thực, hoặc <strong>Ôn tập</strong> để xem đáp án và giải thích từng câu.
            </p>
          </div>

          <div
            role="group"
            aria-label="Lọc theo vòng thi"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
          >
            <button
              type="button"
              onClick={() => setRoundFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                roundFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả (9 đề)
            </button>
            <button
              type="button"
              onClick={() => setRoundFilter('preliminary')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                roundFilter === 'preliminary'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Vòng loại QG
            </button>
            <button
              type="button"
              onClick={() => setRoundFilter('national_final')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                roundFilter === 'national_final'
                  ? 'bg-white text-slate-900 shadow-sm'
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

            return (
              <article
                key={exam.id}
                className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>
                      {exam.roundType === 'preliminary'
                        ? 'Vòng loại quốc gia'
                        : 'Vòng Chung kết quốc gia'}{' '}
                      · {exam.yearLabel}
                    </span>
                    <span className="font-mono tabular-nums">Trang {exam.pdfStartPage}</span>
                  </div>

                  <div>
                    <h3 className="text-lg font-bold text-slate-900">{exam.title}</h3>
                    <p className="text-sm text-slate-600 mt-0.5">{exam.subtitle}</p>
                  </div>

                  <div className="grid grid-cols-3 gap-2 border-t border-b border-slate-100 py-3 text-xs">
                    <div>
                      <span className="text-slate-500 block">Số câu</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {exam.questionCount} câu
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Thời gian</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        {exam.durationMinutes} phút
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Thang điểm</span>
                      <span className="font-mono font-semibold text-slate-900 tabular-nums">
                        +{exam.correctPoints}/-{exam.wrongPenalty} ({exam.maxScore}đ)
                      </span>
                    </div>
                  </div>

                  <div className="text-xs">
                    {best ? (
                      <p className="text-emerald-700 font-medium">
                        Kỷ lục của bạn:{' '}
                        <span className="font-mono font-bold tabular-nums">
                          {best.score.finalScore}/{exam.maxScore} điểm
                        </span>{' '}
                        ({best.score.accuracyPercent}% đúng)
                      </p>
                    ) : (
                      <p className="text-slate-500">Chưa có kết quả — sẵn sàng thử sức</p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onStartExam(exam.id, 'mock')}
                    className="flex-1 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap cursor-pointer"
                  >
                    {isActiveThis && activeSession?.mode === 'mock'
                      ? 'Đang thi thử...'
                      : 'Thi thử áp lực'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onStartExam(exam.id, 'practice')}
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                  >
                    Ôn tập từng câu
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
