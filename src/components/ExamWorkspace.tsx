import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  Send,
  XCircle,
} from 'lucide-react';
import {
  ActiveExamSession,
  getTopicLabelForSubject,
  OptionLetter,
  Question,
} from '../types/exam';
import {
  calculateHkicoScore,
  formatDuration,
  getSubjectByExamId,
} from '../utils/scoring';
import { BlockNodeView, QuestionVisualRenderer } from './BlockVisual';

interface ExamWorkspaceProps {
  session: ActiveExamSession;
  questions: Question[];
  scoringConfig: {
    correctPoints: number;
    wrongPenalty: number;
    basePoints: number;
    roundType: 'preliminary' | 'national_final';
    maxScore: number;
  };
  onUpdateSession: (updated: ActiveExamSession) => void;
  onSubmitExam: (finalSession: ActiveExamSession, timedOut: boolean) => void;
  onExitToDashboard: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
}

export const ExamWorkspace: React.FC<ExamWorkspaceProps> = ({
  session,
  questions,
  scoringConfig,
  onUpdateSession,
  onSubmitExam,
  onExitToDashboard,
  onAskChatbotAboutQuestion,
}) => {
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const onUpdateRef = useRef(onUpdateSession);
  onUpdateRef.current = onUpdateSession;
  const onSubmitRef = useRef(onSubmitExam);
  onSubmitRef.current = onSubmitExam;

  const currentQuestion = questions[session.currentIndex];
  const total = questions.length;
  const isMock = session.mode === 'mock';
  const hasTimer = isMock && session.remainingSeconds !== null;

  // Live countdown timer for Mock Exam mode without resetting interval on answer clicks
  useEffect(() => {
    if (!hasTimer) return;

    const timer = window.setInterval(() => {
      const latest = sessionRef.current;
      if (latest.remainingSeconds === null) return;
      if (latest.remainingSeconds <= 1) {
        window.clearInterval(timer);
        onSubmitRef.current({ ...latest, remainingSeconds: 0 }, true);
      } else {
        onUpdateRef.current({
          ...latest,
          remainingSeconds: latest.remainingSeconds - 1,
        });
      }
    }, 1000);

    return () => window.clearInterval(timer);
  }, [hasTimer, session.examId, session.startedAt]);

  if (!currentQuestion) {
    return null;
  }

  const selectedOption = session.answers[currentQuestion.id] ?? null;
  const isCheckedInPractice =
    !isMock && Boolean(session.checkedInPractice[currentQuestion.id]);
  const isFlagged = session.flaggedIds.includes(currentQuestion.id);

  const answeredCount = Object.values(session.answers).filter((v) => v !== null).length;
  const skippedCount = total - answeredCount;

  // In practice/weak_drill, calculate live checked score
  const checkedQuestions = questions.filter((q) => session.checkedInPractice[q.id]);
  const liveScore = calculateHkicoScore(checkedQuestions, session.answers, {
    correctPoints: scoringConfig.correctPoints,
    wrongPenalty: scoringConfig.wrongPenalty,
    basePoints: scoringConfig.basePoints,
    roundType: scoringConfig.roundType,
  });

  const handleSelectOption = (letter: OptionLetter) => {
    if (isCheckedInPractice) return;
    onUpdateSession({
      ...session,
      answers: {
        ...session.answers,
        [currentQuestion.id]: letter,
      },
    });
  };

  const handleClearOption = () => {
    if (isCheckedInPractice) return;
    onUpdateSession({
      ...session,
      answers: {
        ...session.answers,
        [currentQuestion.id]: null,
      },
    });
  };

  const handleCheckPracticeAnswer = () => {
    if (!selectedOption) return;
    onUpdateSession({
      ...session,
      checkedInPractice: {
        ...session.checkedInPractice,
        [currentQuestion.id]: true,
      },
    });
  };

  const handleToggleFlag = () => {
    const exists = session.flaggedIds.includes(currentQuestion.id);
    const nextFlags = exists
      ? session.flaggedIds.filter((id) => id !== currentQuestion.id)
      : [...session.flaggedIds, currentQuestion.id];
    onUpdateSession({
      ...session,
      flaggedIds: nextFlags,
    });
  };

  const goToIndex = (idx: number) => {
    if (idx < 0 || idx >= total) return;
    onUpdateSession({ ...session, currentIndex: idx });
  };

  const remaining = session.remainingSeconds ?? 0;
  const totalLimit = session.totalLimitSeconds ?? 1;
  const timePercent = isMock ? Math.max(0, Math.round((remaining / totalLimit) * 100)) : 100;
  const isTimeWarning = isMock && remaining <= 300 && remaining > 60;
  const isTimeCritical = isMock && remaining <= 60;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50">
      {/* Focused Exam Status Header */}
      <div className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={onExitToDashboard}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Lưu & Thoát
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>
                  {isMock
                    ? 'Thi thử áp lực thời gian thực'
                    : session.mode === 'weak_drill'
                    ? 'Bài luyện tập khắc phục điểm yếu'
                    : 'Chế độ ôn tập theo đề'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  +{scoringConfig.correctPoints} đúng / -{scoringConfig.wrongPenalty} sai / 0 bỏ
                </span>
              </div>
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
                Đang làm: {session.examTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            {/* Live score or progress indicator */}
            {!isMock ? (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-right">
                <span className="block text-[11px] font-medium text-slate-500">
                  Điểm hiện tại (đã kiểm tra {checkedQuestions.length}/{total})
                </span>
                <span className="font-mono text-base font-bold text-blue-700 tabular-nums">
                  {liveScore.finalScore} / {scoringConfig.maxScore} điểm
                </span>
              </div>
            ) : (
              <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-1.5 text-right">
                <span className="block text-[11px] font-medium text-slate-500">
                  Đã chọn · Bỏ trống
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {answeredCount}/{total} câu · {skippedCount} bỏ trống
                </span>
              </div>
            )}

            {/* Real-time Countdown Timer */}
            {isMock && session.remainingSeconds !== null && (
              <div
                aria-live="polite"
                className={`flex items-center gap-2 rounded-lg border px-3.5 py-2 ${
                  isTimeCritical
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : isTimeWarning
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-slate-900 text-white'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-[10px] uppercase tracking-wider opacity-80">
                    Thời gian còn lại
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums leading-none">
                    {formatDuration(session.remainingSeconds)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Nộp bài
            </button>
          </div>
        </div>

        {/* Time pressure bar in Mock mode */}
        {isMock && (
          <div className="h-1 w-full bg-slate-200">
            <div
              className={`h-full transition-all duration-500 ${
                isTimeCritical
                  ? 'bg-red-600'
                  : isTimeWarning
                  ? 'bg-amber-500'
                  : 'bg-blue-600'
              }`}
              style={{ width: `${timePercent}%` }}
            />
          </div>
        )}
      </div>

      {/* Warning banner when < 5 minutes in Mock Mode */}
      {isMock && (isTimeWarning || isTimeCritical) && (
        <div
          role="alert"
          className={`border-b px-4 py-2 text-center text-xs font-semibold ${
            isTimeCritical
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-amber-200 bg-amber-50 text-amber-800'
          }`}
        >
          {isTimeCritical
            ? 'Cảnh báo: Chỉ còn dưới 1 phút! Hệ thống sẽ tự động nộp bài khi hết giờ.'
            : 'Lưu ý: Còn dưới 5 phút. Hãy kiểm tra lại các câu đánh dấu và cân nhắc bỏ trống câu chưa chắc chắn để tránh bị trừ -1 điểm.'}
        </div>
      )}

      {/* Main 2-column Exam Workspace */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Question Stage (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            {/* Question Metadata Line (no pills!) */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-bold text-slate-900 text-sm">
                  Câu {session.currentIndex + 1} / {total}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {getTopicLabelForSubject(
                    currentQuestion.topic,
                    getSubjectByExamId(currentQuestion.examId)
                  )}
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  {currentQuestion.difficulty === 'basic'
                    ? 'Cơ bản'
                    : currentQuestion.difficulty === 'intermediate'
                    ? 'Trung bình'
                    : 'Nâng cao'}
                </span>
              </div>

              <button
                type="button"
                onClick={handleToggleFlag}
                aria-pressed={isFlagged}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                  isFlagged
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {isFlagged ? 'Đã đánh dấu xem lại' : 'Đánh dấu xem lại'}
              </button>
            </div>

            {/* Question Prompt */}
            <div className="space-y-2">
              <p className="text-base sm:text-lg font-semibold text-slate-900 leading-relaxed whitespace-pre-line">
                {currentQuestion.prompt}
              </p>
              {currentQuestion.visual && (
                <QuestionVisualRenderer visual={currentQuestion.visual} />
              )}
            </div>

            {/* Answer Options */}
            <div role="radiogroup" aria-label={`Các lựa chọn câu ${session.currentIndex + 1}`} className="space-y-2.5">
              {currentQuestion.options.map((opt) => {
                const isSelected = selectedOption === opt.letter;
                const isCorrectOpt = opt.letter === currentQuestion.correctAnswer;

                let stateClasses =
                  'border-slate-200 bg-white hover:border-blue-300 hover:bg-slate-50/80 text-slate-800';
                if (isCheckedInPractice) {
                  if (isCorrectOpt) {
                    stateClasses = 'border-emerald-500 bg-emerald-50 text-emerald-950';
                  } else if (isSelected && !isCorrectOpt) {
                    stateClasses = 'border-red-400 bg-red-50 text-red-950';
                  } else {
                    stateClasses = 'border-slate-200 bg-slate-50/50 text-slate-500';
                  }
                } else if (isSelected) {
                  stateClasses = 'border-blue-600 bg-blue-50/80 text-blue-950 ring-1 ring-blue-600';
                }

                return (
                  <button
                    key={opt.letter}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    disabled={isCheckedInPractice}
                    onClick={() => handleSelectOption(opt.letter)}
                    className={`w-full text-left rounded-xl border p-3.5 sm:p-4 transition-colors flex items-start gap-3.5 cursor-pointer disabled:cursor-default ${stateClasses}`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-bold border ${
                        isSelected
                          ? 'border-blue-700 bg-blue-700 text-white'
                          : 'border-slate-300 bg-slate-50 text-slate-700'
                      }`}
                    >
                      {opt.letter}
                    </span>

                    <div className="flex-1 min-w-0 space-y-2">
                      {opt.text && (
                        <span className="block text-sm sm:text-base leading-snug pt-0.5 whitespace-pre-line">
                          {opt.text}
                        </span>
                      )}
                      {opt.code && (
                        <pre className="w-full rounded-lg border border-slate-800 bg-slate-950 px-3.5 py-2.5 font-mono text-xs text-slate-100 overflow-x-auto leading-relaxed">
                          <code>{opt.code}</code>
                        </pre>
                      )}
                      {opt.blocks && (
                        <div className="flex flex-col items-start gap-1.5 overflow-x-auto">
                          {opt.blocks.map((b, bIdx) => (
                            <BlockNodeView key={bIdx} node={b} />
                          ))}
                        </div>
                      )}
                    </div>

                    {isCheckedInPractice && isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 shrink-0 pt-1">
                        <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                        Đúng
                      </span>
                    )}
                    {isCheckedInPractice && isSelected && !isCorrectOpt && (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 shrink-0 pt-1">
                        <XCircle className="h-4 w-4" aria-hidden="true" />
                        Sai
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Practice Mode Instant Feedback & Error Analysis */}
            {isCheckedInPractice && (
              <div
                className={`rounded-xl border p-4 space-y-2 ${
                  selectedOption === currentQuestion.correctAnswer
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-red-200 bg-red-50/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-sm font-bold ${
                      selectedOption === currentQuestion.correctAnswer
                        ? 'text-emerald-800'
                        : 'text-red-800'
                    }`}
                  >
                    {selectedOption === currentQuestion.correctAnswer
                      ? `Chính xác! (+${scoringConfig.correctPoints} điểm)`
                      : `Chưa chính xác! Đáp án đúng là ${currentQuestion.correctAnswer} (-${scoringConfig.wrongPenalty} điểm)`}
                  </span>
                </div>
                <p className="text-sm text-slate-800 leading-relaxed">
                  <strong>Giải thích:</strong> {currentQuestion.explanationVi}
                </p>
                <p className="text-xs text-slate-600 leading-relaxed">
                  <strong>Lỗi thường gặp:</strong> {currentQuestion.commonMistakeVi}
                </p>
                {onAskChatbotAboutQuestion && (
                  <div className="pt-2 flex flex-wrap items-center gap-2 border-t border-slate-200/70">
                    {selectedOption !== currentQuestion.correctAnswer ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onAskChatbotAboutQuestion({
                              question: currentQuestion,
                              selectedOption,
                              askMode: 'why_wrong',
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                          Hỏi Chatbot: Vì sao em sai?
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onAskChatbotAboutQuestion({
                              question: currentQuestion,
                              selectedOption,
                              askMode: 'step_by_step',
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Giảng từng bước
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          onAskChatbotAboutQuestion({
                            question: currentQuestion,
                            selectedOption,
                            askMode: 'explain_more',
                          })
                        }
                        className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-white px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                        Hỏi Chatbot giảng thêm / Cho ví dụ tương tự
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Action Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={session.currentIndex === 0}
                  onClick={() => goToIndex(session.currentIndex - 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Câu trước
                </button>
                <button
                  type="button"
                  disabled={session.currentIndex === total - 1}
                  onClick={() => goToIndex(session.currentIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                >
                  Câu tiếp
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <div className="flex items-center gap-2">
                {selectedOption && !isCheckedInPractice && (
                  <button
                    type="button"
                    onClick={handleClearOption}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    <Eraser className="h-3.5 w-3.5" aria-hidden="true" />
                    Bỏ chọn (0đ)
                  </button>
                )}

                {!isMock && !isCheckedInPractice && (
                  <button
                    type="button"
                    disabled={!selectedOption}
                    onClick={handleCheckPracticeAnswer}
                    className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
                  >
                    Kiểm tra đáp án
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Question Navigator & Scoring Rule Panel (4 cols) */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Bảng câu hỏi</h2>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {answeredCount}/{total} đã chọn
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === session.currentIndex;
                const ans = session.answers[q.id];
                const flagged = session.flaggedIds.includes(q.id);
                const checked = !isMock && Boolean(session.checkedInPractice[q.id]);

                let btnStyle = 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100';
                if (checked) {
                  btnStyle =
                    ans === q.correctAnswer
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                      : 'border-red-400 bg-red-50 text-red-800';
                } else if (ans) {
                  btnStyle = 'border-blue-600 bg-blue-600 text-white';
                }

                if (isCurrent) {
                  btnStyle += ' ring-2 ring-slate-900 ring-offset-1';
                }

                return (
                  <button
                    key={q.id}
                    type="button"
                    onClick={() => goToIndex(idx)}
                    aria-label={`Đến câu ${idx + 1}`}
                    className={`relative h-10 rounded-lg border font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${btnStyle}`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span
                        aria-label="Đã đánh dấu"
                        className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 border border-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-100 pt-3 grid grid-cols-2 gap-2 text-xs text-slate-600">
              <span>Xanh dương: Đã chọn</span>
              <span>Trắng: Bỏ trống (0đ)</span>
              <span>Chấm cam: Xem lại</span>
              <span>Đen viền: Đang xem</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-2 text-xs text-slate-600">
            <h3 className="text-sm font-bold text-slate-900">Chiến thuật tính điểm HKICO</h3>
            <p className="leading-relaxed">
              Mỗi câu đúng được <strong className="text-emerald-700">+{scoringConfig.correctPoints} điểm</strong>,
              làm sai bị <strong className="text-red-700">-{scoringConfig.wrongPenalty} điểm</strong>, bỏ trống
              được <strong className="text-slate-900">0 điểm</strong> (cộng sẵn{' '}
              <strong className="text-slate-900">+{scoringConfig.basePoints} điểm nền</strong>).
            </p>
            <p className="leading-relaxed">
              Nếu hoàn toàn không chắc chắn ở một câu, bấm <strong>Bỏ chọn (0đ)</strong> tốt hơn chọn bừa để tránh mất 1 điểm.
            </p>
          </div>
        </aside>
      </div>

      {/* In-app Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start gap-3">
              <AlertCircle className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="space-y-1">
                <h2 id="submit-dialog-title" className="text-lg font-bold text-slate-900">
                  Xác nhận nộp bài?
                </h2>
                <p className="text-sm text-slate-600">
                  Đề đang làm: <strong>{session.examTitle}</strong>. Bạn đã chọn{' '}
                  <strong className="font-mono tabular-nums">{answeredCount}/{total}</strong> câu
                  {skippedCount > 0 && (
                    <>
                      {' '}(còn <strong className="font-mono tabular-nums">{skippedCount}</strong> câu bỏ trống nhận 0 điểm)
                    </>
                  )}
                  .
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  onSubmitExam(session, false);
                }}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-800 cursor-pointer"
              >
                Nộp bài & Chấm điểm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
