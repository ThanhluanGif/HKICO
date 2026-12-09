import React, { useEffect, useMemo, useState } from 'react';
import {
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

  const filteredAttempts = subjectFilteredAttempts.filter((a) => {
    if (modeFilter !== 'all' && a.mode !== modeFilter) return false;
    if (examFilter !== 'all' && String(a.examId) !== examFilter) return false;
    return true;
  });

  // Aggregate unique wrong questions within current subject filter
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
        const existing = mistakeMap.get(q.id);
        if (existing) {
          existing.wrongCount += 1;
        } else {
          mistakeMap.set(q.id, {
            question: q,
            wrongCount: 1,
            lastSeen: att.completedAt,
            lastSelectedOption: ans.selectedOption,
          });
        }
      }
    }
  }
  const mistakeList = Array.from(mistakeMap.values()).sort(
    (a, b) => b.wrongCount - a.wrongCount
  );

  const handleChangeSubject = (nextSubj: 'all' | CourseSubject) => {
    setSubjectFilter(nextSubj);
    setExamFilter('all');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="space-y-1">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2242] tracking-tight">
            Lịch sử làm bài &amp; Ngân hàng lỗi sai
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-2xl">
            {isSingleCourseLocked
              ? `Theo dõi toàn bộ quá trình ôn luyện môn ${SUBJECT_INFO[lockedSubject].label}, mở lại chi tiết từng bài thi và luyện lại câu làm sai.`
              : 'Theo dõi toàn bộ quá trình ôn luyện theo môn Scratch, Blockly, Python, mở lại chi tiết từng bài thi và luyện lại câu làm sai.'}
          </p>
        </div>

        {mistakeList.length > 0 && (
          <button
            type="button"
            onClick={() =>
              onDrillMistakes(
                mistakeList.slice(0, 12).map((m) => m.question.id),
                `Ôn tập ${Math.min(12, mistakeList.length)} câu hay sai nhất`
              )
            }
            className="inline-flex items-center gap-2 rounded-xl bg-[#0B2242] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-4 w-4 fill-current" aria-hidden="true" />
            Luyện lại câu sai ({mistakeList.length})
          </button>
        )}
      </header>

      {/* Subject Filter Bar (Multi-course for Admin only) */}
      {!isSingleCourseLocked && (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label="Lọc lịch sử theo môn học"
            className="inline-flex flex-wrap items-center gap-1 rounded-xl bg-slate-200/70 p-1"
          >
            <button
              type="button"
              onClick={() => handleChangeSubject('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                effectiveSubjectFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả (3 môn)
            </button>
            {SUBJECT_ORDER.filter((subj) => allowedSubjects.includes(subj)).map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => handleChangeSubject(subj)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  effectiveSubjectFilter === subj
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {SUBJECT_INFO[subj].label}
              </button>
            ))}
          </div>

          <span className="font-mono text-xs font-medium text-slate-500 tabular-nums">
            {subjectFilteredAttempts.length} lượt bài trong bộ lọc môn
          </span>
        </div>
      )}

      {/* Topic Mastery Grid (Flat clean cells inside unified card) */}
      <section aria-labelledby="mastery-heading" className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="mastery-heading" className="text-base sm:text-lg font-extrabold text-[#0B2242]">
            Bản đồ năng lực theo 9 chuyên đề{' '}
            {effectiveSubjectFilter === 'all' ? 'HKICO' : SUBJECT_INFO[effectiveSubjectFilter].label}
          </h2>
          <span className="text-xs text-slate-500">
            Cập nhật tự động theo từng lần nộp bài
          </span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {topicPerformance.map((tp) => {
            const barColor =
              tp.status === 'weak'
                ? 'bg-orange-500'
                : tp.status === 'developing'
                ? 'bg-amber-400'
                : tp.status === 'strong'
                ? 'bg-emerald-600'
                : 'bg-slate-300';

            const statusText =
              tp.status === 'weak'
                ? 'Cần tập trung ôn'
                : tp.status === 'developing'
                ? 'Trung bình'
                : tp.status === 'strong'
                ? 'Vững kiến thức'
                : 'Chưa kiểm tra';

            return (
              <div key={tp.topic} className="rounded-xl bg-slate-50/85 p-4 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-slate-900 truncate">
                    {tp.label}
                  </span>
                  <span className="font-mono text-xs font-extrabold text-slate-900 tabular-nums">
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

      {/* Attempt History Table */}
      <section aria-labelledby="attempt-list-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h2 id="attempt-list-heading" className="text-lg font-extrabold text-slate-900">
            Lịch sử các lần làm bài ({filteredAttempts.length})
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="history-exam-filter" className="sr-only">
              Lọc theo đề thi
            </label>
            <select
              id="history-exam-filter"
              value={examFilter}
              onChange={(e) => setExamFilter(e.target.value)}
              className="rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">Tất cả đề thi</option>
              {filteredExamsForSelect.map((ex) => (
                <option key={ex.id} value={String(ex.id)}>
                  {SUBJECT_INFO[ex.subject].label} · {ex.title}
                </option>
              ))}
              <option value="weak_drill">Bài luyện phần yếu</option>
            </select>

            <div className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1">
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
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    modeFilter === key
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="surface-card rounded-2xl p-12 text-center space-y-3">
            <Clock className="h-9 w-9 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-bold text-slate-900">
              Chưa có lịch sử phù hợp bộ lọc
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Hãy chọn một đề thi để bắt đầu luyện tập hoặc thi thử áp lực thời gian thực.
            </p>
            <button
              type="button"
              onClick={onGoToExams}
              className="rounded-xl bg-blue-700 px-4.5 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Chọn đề thi ngay
            </button>
          </div>
        ) : (
          <div className="surface-card overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/75 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3.5">Đề thi & Môn học</th>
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
                      <td className="px-5 py-4">
                        <div className="font-bold text-slate-900">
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
                      <td className="px-5 py-4 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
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
                      <td className="px-5 py-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDuration(att.durationSeconds)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono font-extrabold text-slate-900 tabular-nums whitespace-nowrap">
                        {att.score.finalScore}/{att.score.maxScore}
                      </td>
                      <td className="px-5 py-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectAttempt(att)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 hover:border-blue-200 transition-colors cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Phân tích
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa lịch sử ${att.examTitle}`}
                            onClick={() => onDeleteAttempt(att.id)}
                            className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-400 hover:text-red-700 hover:border-red-200 hover:bg-red-50/50 transition-colors cursor-pointer"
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

      {/* Mistakes Bank */}
      <section aria-labelledby="mistakes-bank-heading" className="space-y-4">
        <h2 id="mistakes-bank-heading" className="text-lg font-extrabold text-slate-900">
          Các câu hay làm sai cần lưu ý ({mistakeList.length})
        </h2>

        {mistakeList.length === 0 ? (
          <div className="surface-card rounded-2xl p-6 flex items-center gap-3 text-sm text-slate-600">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Hiện tại bạn chưa có câu sai tồn đọng nào. Tiếp tục giữ vững phong độ!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mistakeList.slice(0, 8).map(({ question, wrongCount, lastSelectedOption }) => {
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
                  className="surface-card rounded-2xl p-5 space-y-3 flex flex-col justify-between transition-colors hover:border-slate-300"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                      <span className="truncate font-medium">
                        {SUBJECT_INFO[qSubj].label} · {qExamLabel} · Câu {question.number} ·{' '}
                        {getTopicLabelForSubject(question.topic, qSubj)}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold shrink-0 ${
                          wrongCount >= 2
                            ? 'border-amber-200 bg-amber-50 text-amber-800'
                            : 'border-slate-200 bg-slate-100 text-slate-700'
                        }`}
                      >
                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                        Cần xem lại · {wrongCount} lần
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-slate-900 line-clamp-2 leading-relaxed">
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200/90 bg-blue-50/75 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                        Hỏi Chatbot vì sao hay sai
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
