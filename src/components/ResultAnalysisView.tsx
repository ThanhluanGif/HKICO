import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bot,
  CheckCircle2,
  MinusCircle,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import {
  ExamAttempt,
  getTopicLabelForSubject,
  OptionLetter,
  Question,
  TopicCategory,
} from '../types/exam';
import {
  formatDuration,
  getAttemptSubject,
  getSubjectByExamId,
} from '../utils/scoring';
import { BlockNodeView, QuestionVisualRenderer } from './BlockVisual';

interface ResultAnalysisViewProps {
  attempt: ExamAttempt;
  questionsMap: Map<string, Question>;
  onBackToDashboard: () => void;
  onRetryExam: () => void;
  onDrillMistakes: (questionIds: string[], label: string) => void;
  onOpenLeaderboard: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
  onAskChatbotAboutExamMistakes?: (attempt: ExamAttempt) => void;
}

export const ResultAnalysisView: React.FC<ResultAnalysisViewProps> = ({
  attempt,
  questionsMap,
  onBackToDashboard,
  onRetryExam,
  onDrillMistakes,
  onOpenLeaderboard,
  onAskChatbotAboutQuestion,
  onAskChatbotAboutExamMistakes,
}) => {
  const [filter, setFilter] = useState<'wrong_only' | 'skipped_only' | 'all'>(
    attempt.score.wrongCount > 0 ? 'wrong_only' : 'all'
  );

  const wrongOrSkippedIds = attempt.answers
    .filter((a) => !a.isCorrect)
    .map((a) => a.questionId);

  // Breakdown by topic within this attempt
  const topicBuckets = new Map<
    TopicCategory,
    { correct: number; wrong: number; skipped: number; total: number }
  >();
  for (const ans of attempt.answers) {
    const prev = topicBuckets.get(ans.topic) ?? {
      correct: 0,
      wrong: 0,
      skipped: 0,
      total: 0,
    };
    prev.total += 1;
    if (ans.isCorrect) prev.correct += 1;
    else if (ans.isSkipped) prev.skipped += 1;
    else prev.wrong += 1;
    topicBuckets.set(ans.topic, prev);
  }

  const topicRows = Array.from(topicBuckets.entries()).sort((a, b) => {
    const accA = a[1].correct / a[1].total;
    const accB = b[1].correct / b[1].total;
    return accA - accB;
  });

  const filteredAnswers = attempt.answers.filter((a) => {
    if (filter === 'wrong_only') return !a.isCorrect && !a.isSkipped;
    if (filter === 'skipped_only') return a.isSkipped;
    return true;
  });

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại kho đề
        </button>

        <div className="flex flex-wrap items-center gap-3">
          {wrongOrSkippedIds.length > 0 && onAskChatbotAboutExamMistakes && (
            <button
              type="button"
              onClick={() => onAskChatbotAboutExamMistakes(attempt)}
              className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-4 py-2 text-sm font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              Hỏi Chatbot tổng kết lỗi sai
            </button>
          )}
          {wrongOrSkippedIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onDrillMistakes(
                  wrongOrSkippedIds,
                  `Ôn lại ${wrongOrSkippedIds.length} câu lỗi sai (${attempt.examTitle})`
                )
              }
              className="inline-flex items-center gap-2 rounded-lg bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Luyện lại {wrongOrSkippedIds.length} câu chưa đúng
            </button>
          )}
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Xem Bảng xếp hạng
          </button>
          <button
            type="button"
            onClick={onRetryExam}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Làm lại đề này
          </button>
        </div>
      </div>

      {/* Score Summary Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-500">
              {attempt.mode === 'mock'
                ? 'Thi thử áp lực thời gian thực'
                : attempt.mode === 'weak_drill'
                ? 'Luyện bài tập yếu'
                : 'Ôn tập theo đề'}{' '}
              · Thời gian làm: {formatDuration(attempt.durationSeconds)}
              {attempt.timedOut ? ' · Đã hết giờ tự động nộp' : ''}
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              Kết quả: {attempt.examTitle}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 pt-1">
              <Award className="h-4 w-4" aria-hidden="true" />
              Dự kiến xếp giải: {attempt.score.predictedAward}
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50 px-6 py-4 text-left md:text-right shrink-0">
            <span className="text-xs font-medium text-slate-500 block">Tổng điểm HKICO</span>
            <span className="font-mono text-3xl sm:text-4xl font-extrabold text-slate-900 tabular-nums">
              {attempt.score.finalScore}
              <span className="text-lg font-semibold text-slate-500">
                /{attempt.score.maxScore}
              </span>
            </span>
          </div>
        </div>

        {/* Formula & Counts */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="text-xs text-slate-500 block">Câu đúng</span>
            <span className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
              {attempt.score.correctCount} (+{attempt.score.correctPointsTotal}đ)
            </span>
          </div>
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="text-xs text-slate-500 block">Câu sai (bị trừ điểm)</span>
            <span className="mt-1 font-mono text-xl font-bold text-red-700 tabular-nums">
              {attempt.score.wrongCount} (-{attempt.score.wrongPenaltyTotal}đ)
            </span>
          </div>
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="text-xs text-slate-500 block">Bỏ trống</span>
            <span className="mt-1 font-mono text-xl font-bold text-slate-700 tabular-nums">
              {attempt.score.skippedCount} (0đ)
            </span>
          </div>
          <div className="rounded-lg border border-slate-200 p-3.5">
            <span className="text-xs text-slate-500 block">Điểm nền & Tỷ lệ đúng</span>
            <span className="mt-1 font-mono text-xl font-bold text-slate-900 tabular-nums">
              +{attempt.score.basePoints}đ · {attempt.score.accuracyPercent}%
            </span>
          </div>
        </div>

        {/* Topic Breakdown inside this exam */}
        <div className="space-y-3 pt-2">
          <h2 className="text-sm font-bold text-slate-900">
            Phân tích hiệu suất theo chủ đề trong bài thi
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {topicRows.map(([topic, stat]) => {
              const pct = Math.round((stat.correct / stat.total) * 100);
              const isWeak = pct < 60;
              return (
                <div
                  key={topic}
                  className="rounded-lg border border-slate-200 p-3 space-y-2 bg-slate-50/50"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-800 truncate">
                      {getTopicLabelForSubject(topic, getAttemptSubject(attempt))}
                    </span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        isWeak
                          ? 'text-red-700'
                          : pct < 80
                          ? 'text-amber-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {stat.correct}/{stat.total} ({pct}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
                    <div
                      className={`h-full ${
                        isWeak
                          ? 'bg-red-600'
                          : pct < 80
                          ? 'bg-amber-500'
                          : 'bg-emerald-600'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Detailed Error Analysis List */}
      <section aria-labelledby="error-analysis-heading" className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 id="error-analysis-heading" className="text-xl font-bold text-slate-900">
              Phân tích lỗi sai & Lời giải chi tiết từng câu
            </h2>
            <p className="text-sm text-slate-600">
              Đối chiếu đáp án bạn đã chọn, nguyên nhân hay nhầm lẫn và cách suy luận đúng.
            </p>
          </div>

          <div
            role="group"
            aria-label="Lọc danh sách câu hỏi"
            className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1 self-start"
          >
            <button
              type="button"
              onClick={() => setFilter('wrong_only')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                filter === 'wrong_only'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Câu làm sai ({attempt.score.wrongCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('skipped_only')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                filter === 'skipped_only'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bỏ trống ({attempt.score.skippedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({attempt.answers.length})
            </button>
          </div>
        </div>

        {filteredAnswers.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-8 text-center space-y-2">
            <CheckCircle2 className="h-8 w-8 text-emerald-600 mx-auto" aria-hidden="true" />
            <p className="text-base font-semibold text-slate-900">
              Không có câu nào trong nhóm lọc này!
            </p>
            <p className="text-sm text-slate-600">
              Bạn có thể chuyển sang tab “Tất cả” để xem lại toàn bộ lời giải.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredAnswers.map((ans) => {
              const q = questionsMap.get(ans.questionId);
              if (!q) return null;

              const selectedObj = q.options.find((o) => o.letter === ans.selectedOption);
              const correctObj = q.options.find((o) => o.letter === ans.correctOption);

              return (
                <article
                  key={ans.questionId}
                  className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-bold text-slate-900 text-sm">
                        Câu {ans.questionNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {getTopicLabelForSubject(q.topic, getSubjectByExamId(q.examId))}
                      </span>
                    </div>

                    {ans.isCorrect ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Đúng
                      </span>
                    ) : ans.isSkipped ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
                        <MinusCircle className="h-4 w-4" aria-hidden="true" />
                        Bỏ trống (0 điểm)
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-red-700">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Làm sai (-1 điểm)
                      </span>
                    )}
                  </div>

                  <p className="text-sm sm:text-base font-semibold text-slate-900 whitespace-pre-line">
                    {q.prompt}
                  </p>

                  {q.visual && <QuestionVisualRenderer visual={q.visual} />}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                    <div
                      className={`rounded-lg border p-3 space-y-2 ${
                        ans.isCorrect
                          ? 'border-emerald-200 bg-emerald-50/70'
                          : ans.isSkipped
                          ? 'border-amber-200 bg-amber-50/70'
                          : 'border-red-200 bg-red-50/70'
                      }`}
                    >
                      <span className="text-xs font-semibold text-slate-500 block">
                        Lựa chọn của bạn
                      </span>
                      <span className="font-semibold text-slate-900 mt-0.5 block whitespace-pre-line">
                        {ans.selectedOption
                          ? `${ans.selectedOption}. ${
                              selectedObj?.text ?? (selectedObj?.code ? 'Đoạn mã:' : '(Khối lệnh)')
                            }`
                          : 'Chưa chọn (Bỏ qua)'}
                      </span>
                      {selectedObj?.code && (
                        <pre className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
                          <code>{selectedObj.code}</code>
                        </pre>
                      )}
                      {selectedObj?.blocks && (
                        <div className="flex flex-col items-start gap-1 overflow-x-auto">
                          {selectedObj.blocks.map((b, bIdx) => (
                            <BlockNodeView key={bIdx} node={b} />
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 space-y-2">
                      <span className="text-xs font-semibold text-emerald-700 block">
                        Đáp án chuẩn HKICO
                      </span>
                      <span className="font-semibold text-emerald-950 mt-0.5 block whitespace-pre-line">
                        {ans.correctOption}.{' '}
                        {correctObj?.text ?? (correctObj?.code ? 'Đoạn mã:' : '(Khối lệnh)')}
                      </span>
                      {correctObj?.code && (
                        <pre className="rounded-md border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
                          <code>{correctObj.code}</code>
                        </pre>
                      )}
                      {correctObj?.blocks && (
                        <div className="flex flex-col items-start gap-1 overflow-x-auto">
                          {correctObj.blocks.map((b, bIdx) => (
                            <BlockNodeView key={bIdx} node={b} />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
                    <p className="text-slate-800 leading-relaxed whitespace-pre-line">
                      <strong>Phân tích cách giải:</strong> {q.explanationVi}
                    </p>
                    {!ans.isCorrect && (
                      <p className="flex items-start gap-2 text-xs text-amber-900 pt-1">
                        <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                        <span>
                          <strong>Bẫy lỗi sai thường gặp:</strong> {q.commonMistakeVi}
                        </span>
                      </p>
                    )}
                    {onAskChatbotAboutQuestion && (
                      <div className="pt-2 flex flex-wrap items-center justify-end gap-2">
                        {!ans.isCorrect && !ans.isSkipped ? (
                          <>
                            <button
                              type="button"
                              onClick={() =>
                                onAskChatbotAboutQuestion({
                                  question: q,
                                  selectedOption: ans.selectedOption,
                                  askMode: 'similar_example',
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              Cho ví dụ tương tự
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                onAskChatbotAboutQuestion({
                                  question: q,
                                  selectedOption: ans.selectedOption,
                                  askMode: 'why_wrong',
                                })
                              }
                              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                              Hỏi Chatbot: Vì sao em sai?
                            </button>
                          </>
                        ) : ans.isSkipped ? (
                          <button
                            type="button"
                            onClick={() =>
                              onAskChatbotAboutQuestion({
                                question: q,
                                selectedOption: null,
                                askMode: 'step_by_step',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                            Hỏi Chatbot hướng dẫn câu này
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() =>
                              onAskChatbotAboutQuestion({
                                question: q,
                                selectedOption: ans.selectedOption,
                                askMode: 'explain_more',
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                            Hỏi Chatbot giảng kỹ thêm
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
