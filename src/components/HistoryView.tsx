import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  Play,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import {
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  OptionLetter,
  Question,
  SUBJECT_INFO,
  SUBJECT_ORDER,
} from '../types/exam';
import {
  analyzeTopicPerformance,
  filterAttemptsBySubject,
  formatDuration,
  getAttemptSubject,
  getSubjectByExamId,
} from '../utils/scoring';

interface HistoryViewProps {
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  questionsMap: Map<string, Question>;
  allowedSubjects: CourseSubject[];
  initialSubject?: CourseSubject;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onDrillMistakes: (questionIds: string[], label: string) => void;
  onGoToExams: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
}

type HistorySubTab = 'attempts' | 'mistakes' | 'topics';

export const HistoryView: React.FC<HistoryViewProps> = ({
  attempts,
  exams,
  questionsMap,
  allowedSubjects,
  initialSubject,
  onInspectAttempt,
  onDeleteAttempt,
  onDrillMistakes,
  onGoToExams,
  onAskChatbotAboutQuestion,
}) => {
  const isSingleCourseLocked = allowedSubjects.length === 1;
  const lockedSubject = allowedSubjects[0];
  const [subTab, setSubTab] = useState<HistorySubTab>('attempts');
  const [subjectFilter, setSubjectFilter] = useState<'all' | CourseSubject>(
    isSingleCourseLocked ? lockedSubject : initialSubject ?? 'all'
  );
  const [modeFilter, setModeFilter] = useState<'all' | 'mock' | 'practice' | 'weak_drill'>('all');
  const [examFilter, setExamFilter] = useState<string>('all');

  useEffect(() => {
    if (isSingleCourseLocked) {
      setSubjectFilter(lockedSubject);
    } else if (initialSubject) {
      setSubjectFilter(initialSubject);
    }
  }, [isSingleCourseLocked, lockedSubject, initialSubject]);

  const effectiveSubjectFilter: 'all' | CourseSubject = isSingleCourseLocked
    ? lockedSubject
    : subjectFilter;

  const subjectFilteredAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, effectiveSubjectFilter),
    [attempts, effectiveSubjectFilter]
  );

  const avgAccuracy = useMemo(() => {
    if (subjectFilteredAttempts.length === 0) return null;
    return Math.round(
      subjectFilteredAttempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) /
        subjectFilteredAttempts.length
    );
  }, [subjectFilteredAttempts]);

  const topicPerformance = useMemo(() => {
    const perf = analyzeTopicPerformance(subjectFilteredAttempts);
    if (effectiveSubjectFilter === 'all') return perf;
    return perf.map((tp) => ({
      ...tp,
      label: getTopicLabelForSubject(tp.topic, effectiveSubjectFilter),
    }));
  }, [subjectFilteredAttempts, effectiveSubjectFilter]);

  const filteredExamsForSelect = useMemo(
    () =>
      effectiveSubjectFilter === 'all'
        ? exams
        : exams.filter((e) => e.subject === effectiveSubjectFilter),
    [exams, effectiveSubjectFilter]
  );

  const filteredAttempts = useMemo(
    () =>
      subjectFilteredAttempts.filter((a) => {
        if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
        if (examFilter !== 'all' && String(a.examId) !== examFilter) return false;
        return true;
      }),
    [subjectFilteredAttempts, modeFilter, examFilter]
  );

  const mistakeList = useMemo(() => {
    const mistakeMap = new Map<
      string,
      {
        question: Question;
        wrongCount: number;
        lastSeen: string;
        lastSelectedOption: OptionLetter | null;
      }
    >();
    for (const att of subjectFilteredAttempts) {
      for (const ans of att.answers) {
        if (!ans.isCorrect) {
          const q = questionsMap.get(ans.questionId);
          if (!q) continue;
          const prev = mistakeMap.get(ans.questionId);
          mistakeMap.set(ans.questionId, {
            question: q,
            wrongCount: (prev?.wrongCount ?? 0) + 1,
            lastSeen: att.completedAt,
            lastSelectedOption: ans.selectedOption,
          });
        }
      }
    }
    return [...mistakeMap.values()].sort(
      (a, b) => b.wrongCount - a.wrongCount || b.lastSeen.localeCompare(a.lastSeen)
    );
  }, [subjectFilteredAttempts, questionsMap]);

  const handleChangeSubject = (nextSubj: 'all' | CourseSubject) => {
    setSubjectFilter(nextSubj);
    setExamFilter('all');
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-5 space-y-5">
      {/* Compact Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2242] tracking-tight">
            Lịch sử làm bài
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5 tabular-nums">
            {subjectFilteredAttempts.length} lượt làm bài
            {avgAccuracy !== null ? ` · Độ chính xác TB ${avgAccuracy}%` : ''}
            {` · ${mistakeList.length} câu cần xem lại`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isSingleCourseLocked && (
            <div
              role="group"
              aria-label="Lọc theo môn học"
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
            >
              <button
                type="button"
                onClick={() => handleChangeSubject('all')}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  effectiveSubjectFilter === 'all'
                    ? 'bg-[#0B2242] text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                Tất cả
              </button>
              {SUBJECT_ORDER.filter((subj) => allowedSubjects.includes(subj)).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => handleChangeSubject(subj)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                    effectiveSubjectFilter === subj
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {SUBJECT_INFO[subj].label}
                </button>
              ))}
            </div>
          )}

          {mistakeList.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onDrillMistakes(
                  mistakeList.slice(0, 12).map((m) => m.question.id),
                  `Ôn tập ${Math.min(12, mistakeList.length)} câu hay sai nhất`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Luyện lại câu sai ({mistakeList.length})
            </button>
          )}
        </div>
      </div>

      {/* 3 Focused Sub-Tabs */}
      <div
        role="tablist"
        aria-label="Khu vực lịch sử và phân tích"
        className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'attempts'}
          onClick={() => setSubTab('attempts')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'attempts'
              ? 'bg-[#0B2242] text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
          }`}
        >
          <Clock className="h-4 w-4" aria-hidden="true" />
          <span>Bài đã làm</span>
          <span
            className={`rounded-md px-1.5 py-0 font-mono text-[11px] tabular-nums ${
              subTab === 'attempts' ? 'bg-white/15 text-sky-200' : 'bg-slate-100 text-slate-600'
            }`}
          >
            {filteredAttempts.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'mistakes'}
          onClick={() => setSubTab('mistakes')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'mistakes'
              ? 'bg-[#0B2242] text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
          }`}
        >
          <RotateCcw className="h-4 w-4" aria-hidden="true" />
          <span>Ngân hàng câu sai</span>
          <span
            className={`rounded-md px-1.5 py-0 font-mono text-[11px] tabular-nums ${
              subTab === 'mistakes'
                ? 'bg-white/15 text-sky-200'
                : mistakeList.length > 0
                ? 'bg-amber-50 text-amber-800'
                : 'bg-slate-100 text-slate-600'
            }`}
          >
            {mistakeList.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'topics'}
          onClick={() => setSubTab('topics')}
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
            subTab === 'topics'
              ? 'bg-[#0B2242] text-white'
              : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
          }`}
        >
          <BarChart3 className="h-4 w-4" aria-hidden="true" />
          <span>Năng lực 9 chuyên đề</span>
        </button>
      </div>

      {/* TAB 1: ATTEMPT HISTORY TABLE */}
      {subTab === 'attempts' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <select
              id="history-exam-filter"
              aria-label="Lọc theo đề thi"
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 focus:border-sky-600 focus:outline-none"
            >
              <option value="all">Tất cả đề thi</option>
              {filteredExamsForSelect.map((ex) => (
                <option key={ex.id} value={String(ex.id)}>
                  {SUBJECT_INFO[ex.subject].label} · {ex.title}
                </option>
              ))}
              <option value="weak_drill">Bài luyện phần yếu</option>
            </select>

            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
              {(
                [
                  ['all', 'Tất cả'],
                  ['mock', 'Thi thử'],
                  ['practice', 'Ôn tập'],
                  ['weak_drill', 'Luyện yếu'],
                ] as const
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setModeFilter(key)}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    modeFilter === key
                      ? 'bg-[#0B2242] text-white'
                      : 'text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {filteredAttempts.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-12 text-center space-y-3">
              <Clock className="h-9 w-9 text-slate-400 mx-auto" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#0B2242]">
                Chưa có lịch sử phù hợp bộ lọc
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Hãy chọn một đề thi để bắt đầu luyện tập hoặc thi thử áp lực thời gian thực.
              </p>
              <button
                type="button"
                onClick={onGoToExams}
                className="rounded-xl bg-[#0B2242] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133463] transition-colors cursor-pointer"
              >
                Chọn đề thi ngay
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <tr>
                    <th className="px-5 py-3.5">Đề thi &amp; Môn học</th>
                    <th className="px-5 py-3.5">Ngày hoàn thành</th>
                    <th className="px-5 py-3.5 text-right">Đúng / Sai / Bỏ</th>
                    <th className="px-5 py-3.5 text-right">Thời gian</th>
                    <th className="px-5 py-3.5 text-right">Điểm HKICO</th>
                    <th className="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAttempts.map((att) => {
                    const attSubj = getAttemptSubject(att);
                    const dateLabel = new Date(att.completedAt).toLocaleString('vi-VN', {
                      day: '2-digit',
                      month: '2-digit',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });

                    return (
                      <tr key={att.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-5 py-3.5">
                          <div className="font-bold text-[#0B2242]">
                            {SUBJECT_INFO[attSubj].label} · {att.examTitle}
                          </div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {att.mode === 'mock'
                              ? 'Thi thử thời gian thực'
                              : att.mode === 'weak_drill'
                              ? 'Luyện phần yếu'
                              : 'Ôn tập theo đề'}
                            {' · '}
                            {att.score.predictedAward}
                          </div>
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                          {dateLabel}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                          <span className="text-emerald-700 font-bold">
                            {att.score.correctCount}
                          </span>
                          {' / '}
                          <span className="text-amber-700 font-semibold">
                            {att.score.wrongCount}
                          </span>
                          {' / '}
                          <span className="text-slate-500">{att.score.skippedCount}</span>
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {formatDuration(att.durationSeconds)}
                        </td>
                        <td className="px-5 py-3.5 text-right font-mono font-extrabold text-[#0B2242] tabular-nums whitespace-nowrap">
                          {att.score.finalScore}/{att.score.maxScore}
                        </td>
                        <td className="px-5 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onInspectAttempt(att)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-sky-50 hover:border-sky-200 transition-colors cursor-pointer"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Phân tích
                            </button>
                            <button
                              type="button"
                              aria-label={`Xóa lịch sử ${att.examTitle}`}
                              onClick={() => onDeleteAttempt(att.id)}
                              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-rose-700 hover:border-rose-200 hover:bg-rose-50/50 transition-colors cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: MISTAKES BANK */}
      {subTab === 'mistakes' && (
        <section className="space-y-4">
          {mistakeList.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-8 flex items-center gap-3 text-sm text-slate-600">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Hiện tại bạn chưa có câu sai tồn đọng nào. Tiếp tục giữ vững phong độ!</span>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {mistakeList.slice(0, 12).map(({ question, wrongCount, lastSelectedOption }) => {
                const qSubj = getSubjectByExamId(question.examId);
                const qExamLabel =
                  question.examId === 191 || question.examId === 991
                    ? 'Giáo án ảnh thật'
                    : `Đề ${
                        question.examId >= 200
                          ? question.examId - 200
                          : question.examId >= 100
                            ? question.examId - 100
                            : question.examId
                      }`;
                return (
                  <div
                    key={question.id}
                    className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3 flex flex-col justify-between hover:border-slate-300 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate font-medium">
                          {SUBJECT_INFO[qSubj].label} · {qExamLabel} · Câu {question.number} ·{' '}
                          {getTopicLabelForSubject(question.topic, qSubj)}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold shrink-0 ${
                            wrongCount >= 2
                              ? 'border-amber-200 bg-amber-50 text-amber-800'
                              : 'border-slate-200 bg-slate-100 text-slate-700'
                          }`}
                        >
                          <RotateCcw className="h-3 w-3" aria-hidden="true" />
                          Sai {wrongCount} lần
                        </span>
                      </div>
                      <p className="text-sm font-semibold text-[#0B2242] line-clamp-2 leading-relaxed">
                        {question.prompt}
                      </p>
                      <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                        <strong className="text-slate-800">
                          Đáp án đúng ({question.correctAnswer}):
                        </strong>{' '}
                        {question.explanationVi}
                      </p>
                    </div>
                    {onAskChatbotAboutQuestion && (
                      <div className="pt-2 border-t border-slate-100 flex justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            onAskChatbotAboutQuestion({
                              question,
                              selectedOption: lastSelectedOption,
                              askMode: 'why_wrong',
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-800 hover:bg-sky-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                          Hỏi AI vì sao hay sai
                        </button>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: 9-TOPIC MASTERY */}
      {subTab === 'topics' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-extrabold text-[#0B2242]">
              Bản đồ năng lực theo 9 chuyên đề{' '}
              {effectiveSubjectFilter === 'all' ? 'HKICO' : SUBJECT_INFO[effectiveSubjectFilter].label}
            </h2>
            <span className="text-xs text-slate-500">
              Cập nhật tự động sau mỗi bài nộp
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {topicPerformance.map((tp) => {
              const barColor =
                tp.status === 'weak'
                  ? 'bg-rose-500'
                  : tp.status === 'developing'
                  ? 'bg-amber-500'
                  : tp.status === 'strong'
                  ? 'bg-emerald-600'
                  : 'bg-slate-300';

              const statusText =
                tp.status === 'weak'
                  ? 'Cần tập trung ôn'
                  : tp.status === 'developing'
                  ? 'Đang cải thiện'
                  : tp.status === 'strong'
                  ? 'Vững kiến thức'
                  : 'Chưa kiểm tra';

              return (
                <div
                  key={tp.topic}
                  className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-4 space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-bold text-[#0B2242] leading-snug">
                      {tp.label}
                    </span>
                    <span className="font-mono text-xs font-extrabold text-[#0B2242] tabular-nums shrink-0">
                      {tp.totalAttempted > 0 ? `${tp.accuracyPercent}%` : '—'}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${tp.totalAttempted > 0 ? tp.accuracyPercent : 0}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500">
                    <span>{statusText}</span>
                    <span className="font-mono tabular-nums">
                      {tp.correctCount}/{tp.totalAttempted} câu
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
