import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  CheckCircle2,
  Clock,
  Eye,
  Play,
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
  onInspectAttempt,
  onDeleteAttempt,
  onDrillMistakes,
  onGoToExams,
  onAskChatbotAboutQuestion,
}) => {
  const isSingleCourseLocked = allowedSubjects.length === 1;
  const lockedSubject = allowedSubjects[0];
  const [subjectFilter, setSubjectFilter] = useState<'all' | CourseSubject>(
    isSingleCourseLocked ? lockedSubject : 'all'
  );
  const [modeFilter, setModeFilter] = useState<'all' | 'mock' | 'practice' | 'weak_drill'>('all');
  const [examFilter, setExamFilter] = useState<string>('all');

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
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-10">
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Lịch sử làm bài & Ngân hàng lỗi sai
          </h1>
          <p className="text-sm text-slate-600">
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
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="h-4 w-4" aria-hidden="true" />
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
          className="inline-flex flex-wrap items-center gap-1 rounded-lg bg-slate-100 p-1"
        >
          <button
            type="button"
            onClick={() => handleChangeSubject('all')}
            className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
              effectiveSubjectFilter === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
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
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                effectiveSubjectFilter === subj
                  ? 'bg-white text-blue-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {SUBJECT_INFO[subj].label}
            </button>
          ))}
        </div>

        <span className="font-mono text-xs text-slate-500 tabular-nums">
          {subjectFilteredAttempts.length} lượt bài trong bộ lọc môn
        </span>
      </div>
      )}

      {/* Topic Mastery Grid */}
      <section aria-labelledby="mastery-heading" className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <h2 id="mastery-heading" className="text-lg font-bold text-slate-900">
          Bản đồ năng lực theo 9 chuyên đề{' '}
          {effectiveSubjectFilter === 'all' ? 'HKICO' : SUBJECT_INFO[effectiveSubjectFilter].label}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {topicPerformance.map((tp) => {
            const barColor =
              tp.status === 'weak'
                ? 'bg-red-600'
                : tp.status === 'developing'
                ? 'bg-amber-500'
                : tp.status === 'strong'
                ? 'bg-emerald-600'
                : 'bg-slate-300';

            const statusText =
              tp.status === 'weak'
                ? 'Yếu — Cần ôn gấp'
                : tp.status === 'developing'
                ? 'Trung bình'
                : tp.status === 'strong'
                ? 'Vững kiến thức'
                : 'Chưa kiểm tra';

            return (
              <div key={tp.topic} className="rounded-lg border border-slate-200 p-4 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-slate-900 truncate">
                    {tp.label}
                  </span>
                  <span className="font-mono text-xs font-bold text-slate-900 tabular-nums">
                    {tp.totalAttempted > 0 ? `${tp.accuracyPercent}%` : '—'}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className={`h-full ${barColor}`}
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
          <h2 id="attempt-list-heading" className="text-lg font-bold text-slate-900">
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
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700"
            >
              <option value="all">Tất cả đề thi</option>
              {filteredExamsForSelect.map((ex) => (
                <option key={ex.id} value={String(ex.id)}>
                  {SUBJECT_INFO[ex.subject].label} · {ex.title}
                </option>
              ))}
              <option value="weak_drill">Bài luyện phần yếu</option>
            </select>

            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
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
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
                    modeFilter === key
                      ? 'bg-white text-slate-900 shadow-sm'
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
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
            <Clock className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
            <h3 className="text-base font-semibold text-slate-900">
              Chưa có lịch sử phù hợp bộ lọc
            </h3>
            <p className="text-sm text-slate-600">
              Hãy chọn một đề thi để bắt đầu luyện tập hoặc thi thử áp lực thời gian thực.
            </p>
            <button
              type="button"
              onClick={onGoToExams}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Chọn đề thi ngay
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Đề thi & Môn học</th>
                  <th className="px-4 py-3">Ngày hoàn thành</th>
                  <th className="px-4 py-3 text-right">Đúng / Sai / Bỏ</th>
                  <th className="px-4 py-3 text-right">Thời gian</th>
                  <th className="px-4 py-3 text-right">Điểm HKICO</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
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
                    <tr key={att.id} className="hover:bg-slate-50/80">
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-slate-900">
                          {SUBJECT_INFO[attSubj].label} · {att.examTitle}
                        </div>
                        <div className="text-xs text-slate-500">
                          {att.mode === 'mock'
                            ? 'Thi thử thời gian thực'
                            : att.mode === 'weak_drill'
                            ? 'Luyện phần yếu'
                            : 'Ôn tập theo đề'}
                          {' · '}
                          {att.score.predictedAward}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-slate-600 tabular-nums whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        <span className="text-emerald-700 font-semibold">
                          {att.score.correctCount}
                        </span>
                        {' / '}
                        <span className="text-red-700 font-semibold">
                          {att.score.wrongCount}
                        </span>
                        {' / '}
                        <span className="text-slate-500">{att.score.skippedCount}</span>
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDuration(att.durationSeconds)}
                      </td>
                      <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                        {att.score.finalScore}/{att.score.maxScore}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onInspectAttempt(att)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Phân tích
                          </button>
                          <button
                            type="button"
                            aria-label={`Xóa lịch sử ${att.examTitle}`}
                            onClick={() => onDeleteAttempt(att.id)}
                            className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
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
        <h2 id="mistakes-bank-heading" className="text-lg font-bold text-slate-900">
          Các câu hay làm sai cần lưu ý ({mistakeList.length})
        </h2>

        {mistakeList.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 flex items-center gap-3 text-sm text-slate-600">
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
            <span>Hiện tại bạn chưa có câu sai tồn đọng nào. Tiếp tục giữ vững phong độ!</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {mistakeList.slice(0, 8).map(({ question, wrongCount, lastSelectedOption }) => {
              const qSubj = getSubjectByExamId(question.examId);
              const qDisplayNum =
                question.examId >= 200
                  ? question.examId - 200
                  : question.examId >= 100
                  ? question.examId - 100
                  : question.examId;
              return (
                <div
                  key={question.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 space-y-2.5 flex flex-col justify-between"
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-slate-500">
                      <span>
                        {SUBJECT_INFO[qSubj].label} · Đề {qDisplayNum} · Câu {question.number} ·{' '}
                        {getTopicLabelForSubject(question.topic, qSubj)}
                      </span>
                      <span className="inline-flex items-center gap-1 font-semibold text-red-700 shrink-0">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Sai {wrongCount} lần
                      </span>
                    </div>
                    <p className="text-sm font-medium text-slate-900 line-clamp-2">
                      {question.prompt}
                    </p>
                    <p className="text-xs text-slate-600 line-clamp-2">
                      <strong>Đáp án đúng ({question.correctAnswer}):</strong>{' '}
                      {question.explanationVi}
                    </p>
                  </div>
                  {onAskChatbotAboutQuestion && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          onAskChatbotAboutQuestion({
                            question,
                            selectedOption: lastSelectedOption,
                            askMode: 'why_wrong',
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 whitespace-nowrap shrink-0 cursor-pointer"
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
