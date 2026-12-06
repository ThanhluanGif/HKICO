import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Award,
  Bot,
  CheckCircle2,
  MessageSquare,
  MinusCircle,
  RotateCcw,
  Sparkles,
  XCircle,
  Zap,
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
import { getQuestionPdfFigures } from '../data/examFigureManifest';
import { APP_VISUALS } from '../utils/visualAssets';
import { BlockNodeView } from './BlockVisual';
import { QuestionFigureGallery } from './QuestionFigureGallery';
import { ResilientImage } from './ResilientImage';

interface ResultAnalysisViewProps {
  attempt: ExamAttempt;
  questionsMap: Map<string, Question>;
  onBackToDashboard: () => void;
  onRetryExam: () => void;
  onDrillMistakes: (questionIds: string[], label: string) => void;
  onOpenLeaderboard?: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
  onAskChatbotAboutExamMistakes?: (attempt: ExamAttempt) => void;
  onAskTeacherAboutQuestion?: (payload: {
    question: Question;
    examTitle: string;
    selectedOption: OptionLetter | null;
  }) => void;
  onGenerateSimilarReflex?: (attempt: ExamAttempt) => void;
  onReportQuestionError?: (payload: {
    question: Question;
    examTitle: string;
    reason: string;
  }) => Promise<{ ok: boolean; errorVi?: string }>;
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
  onAskTeacherAboutQuestion,
  onGenerateSimilarReflex,
  onReportQuestionError,
}) => {
  const [filter, setFilter] = useState<'wrong_only' | 'skipped_only' | 'all'>(
    attempt.score.wrongCount > 0 ? 'wrong_only' : 'all'
  );
  const [reportedIds, setReportedIds] = useState<Record<string, string>>({});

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

  const scoreRatio = Math.max(
    0,
    Math.min(100, Math.round((attempt.score.finalScore / Math.max(1, attempt.score.maxScore)) * 100))
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackToDashboard}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Quay lại kho đề
        </button>

        <div className="flex flex-wrap items-center gap-2.5">
          {wrongOrSkippedIds.length > 0 && onAskChatbotAboutExamMistakes && (
            <button
              type="button"
              onClick={() => onAskChatbotAboutExamMistakes(attempt)}
              className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2 text-xs sm:text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
            >
              <Bot className="h-4 w-4" aria-hidden="true" />
              Hỏi AI tổng kết lỗi sai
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
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-amber-800 transition-colors cursor-pointer"
            >
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              Luyện lại {wrongOrSkippedIds.length} câu chưa đúng
            </button>
          )}
          {onGenerateSimilarReflex && (
            <button
              type="button"
              onClick={() => onGenerateSimilarReflex(attempt)}
              className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/90 px-4 py-2 text-xs sm:text-sm font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer"
            >
              <Zap className="h-4 w-4" aria-hidden="true" />
              Sinh đề phản xạ tương tự
            </button>
          )}
          {onOpenLeaderboard && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="rounded-xl border border-slate-200/90 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Bảng xếp hạng
            </button>
          )}
          <button
            type="button"
            onClick={onRetryExam}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4 py-2 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            Làm lại đề này
          </button>
        </div>
      </div>

      {/* Unified Executive Score Summary Card with Olympiad Awards Visual Banner */}
      <section className="surface-card rounded-2xl overflow-hidden">
        <div className="relative h-32 sm:h-40 w-full overflow-hidden bg-slate-900">
          <ResilientImage
            src={APP_VISUALS.olympiadAwards.src}
            alt={APP_VISUALS.olympiadAwards.alt}
            referrerPolicy="no-referrer"
            loading="eager"
            decoding="async"
            className="h-full w-full object-cover object-center"
            fallback={<div className="h-full w-full bg-gradient-to-r from-[#0B2242] via-[#123866] to-[#0099D6]" />}
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-r from-slate-950/85 via-slate-950/60 to-slate-950/25"
          />
          <div className="absolute inset-0 px-6 sm:px-8 flex flex-col justify-center text-white">
            <p className="text-xs font-medium text-slate-200/90">
              {attempt.mode === 'mock'
                ? 'Thi thử áp lực thời gian thực'
                : attempt.mode === 'weak_drill'
                ? 'Luyện bài tập yếu'
                : 'Ôn tập theo đề'}{' '}
              · Thời gian làm: {formatDuration(attempt.durationSeconds)}
              {attempt.timedOut ? ' · Đã hết giờ tự động nộp' : ''}
            </p>
            <h1 className="text-xl sm:text-3xl font-extrabold tracking-tight mt-1 text-white">
              Kết quả: {attempt.examTitle}
            </h1>
            <p className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-amber-300 mt-1.5">
              <Award className="h-4 w-4" aria-hidden="true" />
              Dự kiến xếp giải: {attempt.score.predictedAward}
            </p>
          </div>
        </div>

        <div className="p-6 sm:px-8 sm:py-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-semibold text-slate-500 block">
              Tổng điểm chuẩn HKICO (+
              {attempt.score.correctCount > 0
                ? Math.round(
                    attempt.score.correctPointsTotal / attempt.score.correctCount
                  )
                : attempt.score.maxScore <= 50
                  ? 2
                  : 4}{' '}
              đúng · -1 sai · 0 bỏ trống)
            </span>
            <p className="text-sm text-slate-600">
              Độ chính xác đạt{' '}
              <strong className="font-mono text-slate-900">{attempt.score.accuracyPercent}%</strong> trên tổng số{' '}
              <strong className="font-mono text-slate-900">{attempt.score.totalQuestions}</strong> câu hỏi.
            </p>
          </div>

          <div className="text-left sm:text-right shrink-0 space-y-1.5">
            <div className="font-mono text-4xl sm:text-[2.75rem] font-extrabold text-slate-900 tabular-nums leading-none">
              {attempt.score.finalScore}
              <span className="text-xl font-semibold text-slate-400">
                /{attempt.score.maxScore}
              </span>
            </div>
            <div className="w-44 sm:ml-auto h-1.5 rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-blue-700"
                style={{ width: `${scoreRatio}%` }}
              />
            </div>
          </div>
        </div>

        {/* Unified 4-Stat Breakdown Divider Strip */}
        <div className="border-y border-slate-100 bg-slate-50/60 grid grid-cols-2 sm:grid-cols-4 divide-x-0 sm:divide-x divide-slate-200/70">
          <div className="p-4 sm:px-6">
            <span className="text-xs font-medium text-slate-500 block">Câu đúng</span>
            <span className="mt-1 font-mono text-xl font-extrabold text-emerald-700 tabular-nums block">
              {attempt.score.correctCount}{' '}
              <span className="text-xs font-semibold">(+{attempt.score.correctPointsTotal}đ)</span>
            </span>
          </div>
          <div className="p-4 sm:px-6 border-l border-slate-200/70 sm:border-l-0">
            <span className="text-xs font-medium text-slate-500 block">Câu sai (bị trừ)</span>
            <span className="mt-1 font-mono text-xl font-extrabold text-red-700 tabular-nums block">
              {attempt.score.wrongCount}{' '}
              <span className="text-xs font-semibold">(-{attempt.score.wrongPenaltyTotal}đ)</span>
            </span>
          </div>
          <div className="p-4 sm:px-6 border-t border-slate-200/70 sm:border-t-0">
            <span className="text-xs font-medium text-slate-500 block">Bỏ trống</span>
            <span className="mt-1 font-mono text-xl font-extrabold text-slate-700 tabular-nums block">
              {attempt.score.skippedCount}{' '}
              <span className="text-xs font-semibold text-slate-500">(0đ)</span>
            </span>
          </div>
          <div className="p-4 sm:px-6 border-t border-l border-slate-200/70 sm:border-t-0 sm:border-l-0">
            <span className="text-xs font-medium text-slate-500 block">Điểm nền & Tỷ lệ đúng</span>
            <span className="mt-1 font-mono text-xl font-extrabold text-slate-900 tabular-nums block">
              +{attempt.score.basePoints}đ · {attempt.score.accuracyPercent}%
            </span>
          </div>
        </div>

        {/* Topic Breakdown inside this exam */}
        <div className="p-6 sm:px-8 space-y-3.5">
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
                  className="rounded-xl bg-slate-50/85 px-4 py-3 space-y-2"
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
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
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
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h2 id="error-analysis-heading" className="text-xl font-extrabold text-slate-900">
              Phân tích lỗi sai & Lời giải chi tiết từng câu
            </h2>
            <p className="text-sm text-slate-600 mt-0.5">
              Đối chiếu đáp án bạn đã chọn, nguyên nhân hay nhầm lẫn và cách suy luận đúng.
            </p>
          </div>

          <div
            role="group"
            aria-label="Lọc danh sách câu hỏi"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1 self-start"
          >
            <button
              type="button"
              onClick={() => setFilter('wrong_only')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'wrong_only'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Câu làm sai ({attempt.score.wrongCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('skipped_only')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'skipped_only'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Bỏ trống ({attempt.score.skippedCount})
            </button>
            <button
              type="button"
              onClick={() => setFilter('all')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                filter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Tất cả ({attempt.answers.length})
            </button>
          </div>
        </div>

        {filteredAnswers.length === 0 ? (
          <div className="surface-card rounded-2xl p-10 text-center space-y-2.5">
            <CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto" aria-hidden="true" />
            <p className="text-base font-bold text-slate-900">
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
                  className="surface-card rounded-2xl p-6 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono font-extrabold text-slate-900 text-sm">
                        Câu {ans.questionNumber}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="font-medium text-slate-700">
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

                  <p className="text-sm sm:text-base font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
                    {q.prompt}
                  </p>

                  <QuestionFigureGallery
                    questionId={q.id}
                    figureUrls={q.figureUrls}
                    sourceLabel={q.sourceRef}
                    fallbackVisual={q.visual}
                    compact
                  />

                  {(() => {
                    const optImgs = getQuestionPdfFigures(q.id)?.optionImages ?? {};
                    const selectedImg =
                      selectedObj?.imageUrl ||
                      (ans.selectedOption ? optImgs[ans.selectedOption] : undefined);
                    const correctImg =
                      correctObj?.imageUrl || optImgs[ans.correctOption];
                    return (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <div
                          className={`rounded-xl border p-3.5 space-y-2 ${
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
                                  selectedObj?.text ?? (selectedObj?.code ? 'Đoạn mã:' : '(Hình / Khối lệnh)')
                                }`
                              : 'Chưa chọn (Bỏ qua)'}
                          </span>
                          {selectedImg ? (
                            <ResilientImage
                              src={selectedImg}
                              alt={`Đáp án ${ans.selectedOption}`}
                              referrerPolicy="no-referrer"
                              loading="eager"
                              decoding="async"
                              className="max-h-36 w-auto max-w-full rounded-lg border border-slate-200 bg-white p-1.5 object-contain"
                              fallback={
                                <>
                                  {selectedObj?.code && (
                                    <pre className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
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
                                </>
                              }
                            />
                          ) : (
                            <>
                              {selectedObj?.code && (
                                <pre className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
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
                            </>
                          )}
                        </div>

                        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 space-y-2">
                          <span className="text-xs font-semibold text-emerald-700 block">
                            Đáp án chuẩn HKICO
                          </span>
                          <span className="font-semibold text-emerald-950 mt-0.5 block whitespace-pre-line">
                            {ans.correctOption}.{' '}
                            {correctObj?.text ?? (correctObj?.code ? 'Đoạn mã:' : '(Hình / Khối lệnh)')}
                          </span>
                          {correctImg ? (
                            <ResilientImage
                              src={correctImg}
                              alt={`Đáp án chuẩn ${ans.correctOption}`}
                              referrerPolicy="no-referrer"
                              loading="eager"
                              decoding="async"
                              className="max-h-36 w-auto max-w-full rounded-lg border border-emerald-200 bg-white p-1.5 object-contain"
                              fallback={
                                <>
                                  {correctObj?.code && (
                                    <pre className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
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
                                </>
                              }
                            />
                          ) : (
                            <>
                              {correctObj?.code && (
                                <pre className="rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-100 overflow-x-auto">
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
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })()}

                  <div className="rounded-xl bg-slate-50/90 p-4 space-y-2.5 text-sm">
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
                    {(onAskChatbotAboutQuestion || onAskTeacherAboutQuestion || onReportQuestionError) && (
                      <div className="pt-2.5 flex flex-wrap items-center justify-end gap-2 border-t border-slate-200/70">
                        {onReportQuestionError && (
                          reportedIds[q.id] ? (
                            <span className="text-[11px] font-semibold text-emerald-700 mr-auto">
                              ✓ {reportedIds[q.id]}
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={async () => {
                                const reason = window.prompt(
                                  `Mô tả ngắn lỗi của Câu ${q.number} (đề, hình ảnh hoặc đáp án):`
                                );
                                if (!reason || reason.trim().length < 4) return;
                                const res = await onReportQuestionError({
                                  question: q,
                                  examTitle: attempt.examTitle,
                                  reason: reason.trim(),
                                });
                                setReportedIds((prev) => ({
                                  ...prev,
                                  [q.id]: res.ok
                                    ? 'Đã báo lỗi câu hỏi cho Giáo viên'
                                    : res.errorVi || 'Lỗi gửi báo cáo',
                                }));
                              }}
                              className="mr-auto inline-flex items-center gap-1 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
                            >
                              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                              Báo lỗi câu này
                            </button>
                          )
                        )}
                        {onAskTeacherAboutQuestion && (
                          <button
                            type="button"
                            onClick={() =>
                              onAskTeacherAboutQuestion({
                                question: q,
                                examTitle: attempt.examTitle,
                                selectedOption: ans.selectedOption,
                              })
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                            Hỏi Giáo viên câu này
                          </button>
                        )}
                        {onAskChatbotAboutQuestion &&
                          (!ans.isCorrect && !ans.isSkipped ? (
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
                                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                              className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                              Hỏi Chatbot giảng kỹ thêm
                            </button>
                          ))}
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
