import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Bot,
  CheckCircle2,
  Clock,
  Eraser,
  Flag,
  Maximize2,
  Send,
  ShieldAlert,
  WifiOff,
  X,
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
import { getQuestionPdfFigures } from '../data/examFigureManifest';
import { BlockNodeView } from './BlockVisual';
import { QuestionFigureGallery } from './QuestionFigureGallery';
import { ResilientImage } from './ResilientImage';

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
  const [zoomedOptionImg, setZoomedOptionImg] = useState<{
    letter: OptionLetter;
    url: string;
  } | null>(null);
  const [tabLeaveAlert, setTabLeaveAlert] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const sessionRef = useRef(session);
  sessionRef.current = session;
  const onUpdateRef = useRef(onUpdateSession);
  onUpdateRef.current = onUpdateSession;
  const onSubmitRef = useRef(onSubmitExam);
  onSubmitRef.current = onSubmitExam;
  const submittedRef = useRef(false);
  const lastTabLeaveMsRef = useRef(0);

  const currentQuestion = questions[session.currentIndex];
  const total = questions.length;
  const isMock = session.mode === 'mock';
  const hasTimer = isMock && session.remainingSeconds !== null;
  const trackTabSwitches = Boolean(
    session.antiTabSwitch || session.isContest || session.mode === 'mock'
  );

  const computeEffectiveInitialSeconds = (s: ActiveExamSession): number => {
    const baseSec = Math.max(0, s.remainingSeconds ?? 0);
    if (!s.contestEndAt) return baseSec;
    const contestEndMs = Date.parse(s.contestEndAt);
    if (!Number.isFinite(contestEndMs)) return baseSec;
    const untilContestEndSec = Math.max(0, Math.ceil((contestEndMs - Date.now()) / 1000));
    return Math.min(baseSec, untilContestEndSec);
  };

  const [displayRemainingSeconds, setDisplayRemainingSeconds] = useState<number>(() =>
    computeEffectiveInitialSeconds(session)
  );
  const endsAtMsRef = useRef<number>(
    Date.now() + computeEffectiveInitialSeconds(session) * 1000
  );
  const lastCloudSyncMsRef = useRef<number>(Date.now());

  const triggerSubmitOnce = (finalSession: ActiveExamSession, timedOut: boolean) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmitRef.current(finalSession, timedOut);
  };

  // Anchor wall-clock countdown (respecting synchronized contestEndAt)
  useEffect(() => {
    submittedRef.current = false;
    const initialSec = computeEffectiveInitialSeconds(sessionRef.current);
    setDisplayRemainingSeconds(initialSec);
    endsAtMsRef.current = Date.now() + initialSec * 1000;
    lastCloudSyncMsRef.current = Date.now();
  }, [session.examId, session.startedAt, session.contestEndAt]);

  // Network connectivity listener (for offline-resilient exam feedback)
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  // Anti-tab-switch / focus-loss logger for Mock & Live Contest modes
  useEffect(() => {
    if (!trackTabSwitches) return;

    const recordLeave = () => {
      if (submittedRef.current) return;
      const now = Date.now();
      if (now - lastTabLeaveMsRef.current < 1500) return;
      lastTabLeaveMsRef.current = now;

      const latest = sessionRef.current;
      const nextCount = (latest.tabSwitchCount ?? 0) + 1;
      const nextEvents = [
        ...(latest.tabSwitchEvents ?? []).slice(-29),
        new Date(now).toISOString(),
      ];
      onUpdateRef.current({
        ...latest,
        tabSwitchCount: nextCount,
        tabSwitchEvents: nextEvents,
      });
      setTabLeaveAlert(
        `Hệ thống vừa ghi nhận bạn rời khỏi màn hình làm bài (lần ${nextCount}). Vui lòng tập trung trên trang thi.`
      );
    };

    const onVisibilityChange = () => {
      if (document.hidden) recordLeave();
    };
    const onWindowBlur = () => {
      recordLeave();
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', onWindowBlur);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', onWindowBlur);
    };
  }, [trackTabSwitches, session.startedAt]);

  useEffect(() => {
    if (!hasTimer) return;

    const tick = () => {
      const latest = sessionRef.current;
      if (latest.remainingSeconds === null || submittedRef.current) return;
      const now = Date.now();
      const remaining = Math.max(0, Math.ceil((endsAtMsRef.current - now) / 1000));
      setDisplayRemainingSeconds(remaining);

      if (remaining <= 0) {
        triggerSubmitOnce({ ...latest, remainingSeconds: 0 }, true);
        return;
      }

      if (now - lastCloudSyncMsRef.current >= 20_000) {
        lastCloudSyncMsRef.current = now;
        onUpdateRef.current({ ...latest, remainingSeconds: remaining });
      }
    };

    const timer = window.setInterval(tick, 1000);
    const flushBeforeHide = () => {
      const latest = sessionRef.current;
      if (!submittedRef.current && latest.remainingSeconds !== null) {
        const remaining = Math.max(
          0,
          Math.ceil((endsAtMsRef.current - Date.now()) / 1000)
        );
        onUpdateRef.current({ ...latest, remainingSeconds: remaining });
      }
    };
    window.addEventListener('pagehide', flushBeforeHide);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('pagehide', flushBeforeHide);
    };
  }, [hasTimer, session.examId, session.startedAt]);

  // Keyboard shortcuts for crisp button-driven exam flow (A-E / 1-5 to select, Left/Right arrows to navigate)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const latest = sessionRef.current;
      const q = questions[latest.currentIndex];
      if (!q) return;

      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === 'Escape' && zoomedOptionImg) {
        e.preventDefault();
        setZoomedOptionImg(null);
        return;
      }
      if (confirmSubmitOpen || zoomedOptionImg) return;

      const isChecked = latest.mode !== 'mock' && Boolean(latest.checkedInPractice[q.id]);
      const keyUpper = e.key.toUpperCase();
      const idxMap: Record<string, number> = {
        '1': 0,
        '2': 1,
        '3': 2,
        '4': 3,
        '5': 4,
        A: 0,
        B: 1,
        C: 2,
        D: 3,
        E: 4,
      };
      if (keyUpper in idxMap && !isChecked) {
        const opt = q.options[idxMap[keyUpper]];
        if (opt) {
          e.preventDefault();
          const syncedRemaining =
            hasTimer && !submittedRef.current
              ? Math.max(0, Math.ceil((endsAtMsRef.current - Date.now()) / 1000))
              : latest.remainingSeconds;
          lastCloudSyncMsRef.current = Date.now();
          onUpdateRef.current({
            ...latest,
            remainingSeconds: syncedRemaining,
            answers: {
              ...latest.answers,
              [q.id]: opt.letter,
            },
          });
        }
      } else if (e.key === 'ArrowRight' && latest.currentIndex < total - 1) {
        e.preventDefault();
        onUpdateRef.current({ ...latest, currentIndex: latest.currentIndex + 1 });
      } else if (e.key === 'ArrowLeft' && latest.currentIndex > 0) {
        e.preventDefault();
        onUpdateRef.current({ ...latest, currentIndex: latest.currentIndex - 1 });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [questions, total, confirmSubmitOpen, zoomedOptionImg, hasTimer]);

  if (!currentQuestion) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="surface-card rounded-2xl p-8 text-center space-y-4">
          <AlertTriangle className="h-10 w-10 text-amber-600 mx-auto" aria-hidden="true" />
          <h2 className="text-lg font-extrabold text-slate-900">
            Không tìm thấy dữ liệu câu hỏi trong phiên làm bài này
          </h2>
          <p className="text-sm text-slate-600">
            Có thể bộ câu hỏi đã được cập nhật hoặc phiên làm bài trước không còn khớp. Bạn có thể quay về Kho đề để bắt đầu lượt thi mới.
          </p>
          <button
            type="button"
            onClick={onExitToDashboard}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Quay về Kho đề
          </button>
        </div>
      </div>
    );
  }

  const pdfFigureEntry = getQuestionPdfFigures(currentQuestion.id);
  const optionImages = pdfFigureEntry?.optionImages ?? {};
  const hasRichOptionContent = currentQuestion.options.some(
    (opt) =>
      Boolean(opt.code) ||
      Boolean(opt.blocks && opt.blocks.length > 0) ||
      Boolean(opt.imageUrl || optionImages[opt.letter]) ||
      (opt.text ? opt.text.length > 42 || opt.text.includes('\n') : false)
  );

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

  const remaining = hasTimer ? displayRemainingSeconds : 0;
  const totalLimit = session.totalLimitSeconds ?? 1;
  const timePercent = isMock ? Math.max(0, Math.round((remaining / totalLimit) * 100)) : 100;
  const isTimeWarning = isMock && remaining <= 300 && remaining > 60;
  const isTimeCritical = isMock && remaining <= 60;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-[#F6F8FB]">
      {/* Focused Exam Status Header */}
      <div className="border-b border-slate-200/85 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3.5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => {
                if (hasTimer) {
                  onUpdateSession({ ...session, remainingSeconds: remaining });
                }
                onExitToDashboard();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Lưu & Thoát
            </button>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-medium">
                  {session.isContest
                    ? `Đấu trường HKICO · Mã ${session.contestCode || ''}`
                    : isMock
                    ? 'Thi thử áp lực thời gian thực'
                    : session.mode === 'weak_drill'
                    ? 'Luyện tập khắc phục điểm yếu'
                    : 'Ôn tập theo đề'}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono tabular-nums">
                  +{scoringConfig.correctPoints} đúng / -{scoringConfig.wrongPenalty} sai / 0 bỏ
                </span>
                {(session.antiTabSwitch || session.isContest || (session.tabSwitchCount ?? 0) > 0) && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">·</span>
                    <span
                      className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] font-semibold ${
                        (session.tabSwitchCount ?? 0) > 0
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                      Rời tab: {session.tabSwitchCount ?? 0}
                    </span>
                  </>
                )}
              </div>
              <h1 className="text-base sm:text-lg font-extrabold text-slate-900 truncate">
                {session.examTitle}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            {/* Live score or progress readout */}
            {!isMock ? (
              <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-right">
                <span className="block text-[11px] font-medium text-slate-500">
                  Điểm hiện tại ({checkedQuestions.length}/{total} câu)
                </span>
                <span className="font-mono text-sm font-extrabold text-blue-700 tabular-nums">
                  {liveScore.finalScore} / {scoringConfig.maxScore} điểm
                </span>
              </div>
            ) : (
              <div className="rounded-xl bg-slate-50 px-3.5 py-2 text-right">
                <span className="block text-[11px] font-medium text-slate-500">
                  Đã chọn · Bỏ trống
                </span>
                <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                  {answeredCount}/{total} · {skippedCount} trống
                </span>
              </div>
            )}

            {/* Calm Real-time Countdown Timer */}
            {isMock && session.remainingSeconds !== null && (
              <div
                aria-live="polite"
                className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 transition-colors ${
                  isTimeCritical
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : isTimeWarning
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : 'border-slate-800 bg-slate-900 text-white'
                }`}
              >
                <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
                <div>
                  <span className="block text-[10px] font-medium opacity-75 leading-tight">
                    Thời gian còn lại
                  </span>
                  <span className="font-mono text-base font-bold tabular-nums leading-tight">
                    {formatDuration(remaining)}
                  </span>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => setConfirmSubmitOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              Nộp bài
            </button>
          </div>
        </div>

        {/* Time pressure progress hairline in Mock mode */}
        {isMock && (
          <div className="h-1 w-full bg-slate-100">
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

      {/* Offline / Tab-Switch Alert Banners */}
      {!isOnline && (
        <div
          role="status"
          className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-900 flex items-center justify-center gap-2"
        >
          <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>
            Mất kết nối mạng — bài làm vẫn lưu an toàn trên máy và sẽ tự đồng bộ khi có mạng lại lúc nộp bài.
          </span>
        </div>
      )}

      {tabLeaveAlert && (
        <div
          role="alert"
          className="border-b border-rose-200 bg-rose-50 px-4 py-2 text-xs font-semibold text-rose-800 flex items-center justify-center gap-3"
        >
          <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{tabLeaveAlert}</span>
          <button
            type="button"
            onClick={() => setTabLeaveAlert(null)}
            aria-label="Đóng cảnh báo rời tab"
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Main 2-column Assessment Studio */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 py-7 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Distraction-free Question Stage (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          <div className="surface-card rounded-2xl p-6 sm:p-8 space-y-6">
            {/* Question Metadata Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-mono font-extrabold text-slate-900 text-sm">
                  Câu {session.currentIndex + 1} / {total}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-medium text-slate-700">
                  {getTopicLabelForSubject(
                    currentQuestion.topic,
                    getSubjectByExamId(currentQuestion.examId)
                  )}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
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
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isFlagged
                    ? 'border-amber-300 bg-amber-50 text-amber-800'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Flag className="h-3.5 w-3.5" aria-hidden="true" />
                {isFlagged ? 'Đã đánh dấu' : 'Đánh dấu xem lại'}
              </button>
            </div>

            {/* Question Prompt & Authentic PDF Visual Stimulus */}
            <div className="space-y-4">
              <p className="text-base sm:text-[17.5px] font-semibold text-slate-900 leading-[1.65] whitespace-pre-line">
                {currentQuestion.prompt}
              </p>
              <QuestionFigureGallery
                questionId={currentQuestion.id}
                figureUrls={currentQuestion.figureUrls}
                sourceLabel={currentQuestion.sourceRef}
                fallbackVisual={currentQuestion.visual}
              />
            </div>

            {/* Tactile Interactive Answer Buttons */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-semibold text-slate-700">Chọn đáp án của bạn</span>
                <span className="hidden sm:inline font-mono text-[11px] text-slate-400">
                  Phím tắt: A–{currentQuestion.options[currentQuestion.options.length - 1]?.letter ?? 'D'} · ←/→ chuyển câu
                </span>
              </div>

              <div
                role="radiogroup"
                aria-label={`Các lựa chọn câu ${session.currentIndex + 1}`}
                className={
                  hasRichOptionContent
                    ? 'grid grid-cols-1 gap-3'
                    : 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                }
              >
                {currentQuestion.options.map((opt) => {
                  const isSelected = selectedOption === opt.letter;
                  const isCorrectOpt = opt.letter === currentQuestion.correctAnswer;
                  const optionPdfImage = opt.imageUrl || optionImages[opt.letter];

                  let stateClasses =
                    'border-slate-200 bg-white hover:border-blue-400 hover:bg-blue-50/40 text-slate-900 shadow-[0_2px_0_0_rgba(15,23,42,0.06)] active:translate-y-[1px] active:shadow-none';
                  if (isCheckedInPractice) {
                    if (isCorrectOpt) {
                      stateClasses =
                        'border-emerald-500 bg-emerald-50 text-emerald-950 shadow-[0_2px_0_0_rgba(16,185,129,0.2)]';
                    } else if (isSelected && !isCorrectOpt) {
                      stateClasses =
                        'border-red-400 bg-red-50 text-red-950 shadow-[0_2px_0_0_rgba(239,68,68,0.18)]';
                    } else {
                      stateClasses =
                        'border-slate-200/80 bg-slate-50/60 text-slate-500 shadow-none';
                    }
                  } else if (isSelected) {
                    stateClasses =
                      'border-blue-600 bg-blue-50/90 text-blue-950 ring-2 ring-blue-600/20 shadow-[0_2px_0_0_rgba(37,99,235,0.22)]';
                  }

                  return (
                    <div
                      key={opt.letter}
                      className={`group relative w-full min-h-[58px] rounded-xl border-2 transition-all duration-150 flex items-start gap-2 ${stateClasses}`}
                    >
                      <button
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        disabled={isCheckedInPractice}
                        onClick={() => handleSelectOption(opt.letter)}
                        className="flex-1 min-w-0 text-left px-4 py-3.5 flex items-start gap-3.5 cursor-pointer disabled:cursor-default focus:outline-none"
                      >
                        <span
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-mono text-sm font-extrabold border transition-colors ${
                            isCheckedInPractice && isCorrectOpt
                              ? 'border-emerald-600 bg-emerald-600 text-white'
                              : isCheckedInPractice && isSelected && !isCorrectOpt
                              ? 'border-red-600 bg-red-600 text-white'
                              : isSelected
                              ? 'border-blue-700 bg-blue-700 text-white shadow-xs'
                              : 'border-slate-300 bg-slate-100 text-slate-800 group-hover:border-blue-400 group-hover:bg-blue-600 group-hover:text-white'
                          }`}
                        >
                          {opt.letter}
                        </span>

                        <div className="flex-1 min-w-0 space-y-2 pt-0.5">
                          {opt.text && (
                            <span className="block text-sm sm:text-[15px] font-semibold leading-snug whitespace-pre-line">
                              {opt.text}
                            </span>
                          )}
                          {optionPdfImage ? (
                            <ResilientImage
                              src={optionPdfImage}
                              alt={`Hình đáp án ${opt.letter} chuẩn tài liệu`}
                              referrerPolicy="no-referrer"
                              loading="eager"
                              decoding="async"
                              className="max-h-44 w-auto max-w-full object-contain rounded-lg border border-slate-200/90 bg-white p-2"
                              fallback={
                                <>
                                  {opt.code && (
                                    <pre className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 font-mono text-xs text-slate-100 overflow-x-auto leading-relaxed">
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
                                </>
                              }
                            />
                          ) : (
                            <>
                              {opt.code && (
                                <pre className="w-full rounded-xl border border-slate-800 bg-slate-950 px-4 py-3 font-mono text-xs text-slate-100 overflow-x-auto leading-relaxed">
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
                            </>
                          )}
                        </div>

                        {isCheckedInPractice && isCorrectOpt && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 shrink-0 pt-1">
                            <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                            Đúng
                          </span>
                        )}
                        {isCheckedInPractice && isSelected && !isCorrectOpt && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-red-700 shrink-0 pt-1">
                            <XCircle className="h-4 w-4" aria-hidden="true" />
                            Sai
                          </span>
                        )}
                      </button>

                      {optionPdfImage && (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedOptionImg({
                              letter: opt.letter,
                              url: optionPdfImage,
                            })
                          }
                          aria-label={`Phóng to hình đáp án ${opt.letter}`}
                          title="Phóng to hình đáp án"
                          className="mt-3 mr-3 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white/95 text-slate-600 hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer"
                        >
                          <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Practice Mode Instant Feedback & Chatbot Tutor Hook */}
            {isCheckedInPractice && (
              <div
                className={`rounded-2xl border p-5 space-y-2.5 ${
                  selectedOption === currentQuestion.correctAnswer
                    ? 'border-emerald-200 bg-emerald-50/75'
                    : 'border-red-200 bg-red-50/75'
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
                  <div className="pt-3 flex flex-wrap items-center gap-2 border-t border-slate-200/70">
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
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                          className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                        className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        <Bot className="h-3.5 w-3.5" aria-hidden="true" />
                        Hỏi Chatbot giảng thêm / Cho ví dụ tương tự
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Question Navigation Footer */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={session.currentIndex === 0}
                  onClick={() => goToIndex(session.currentIndex - 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Câu trước
                </button>
                <button
                  type="button"
                  disabled={session.currentIndex === total - 1}
                  onClick={() => goToIndex(session.currentIndex + 1)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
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
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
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
                    className="rounded-xl bg-blue-700 px-4.5 py-2 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-40 transition-colors cursor-pointer disabled:cursor-not-allowed"
                  >
                    Kiểm tra đáp án
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Sticky Question Navigator & Scoring Rule Panel (4 cols) */}
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-4">
          <div className="surface-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Bảng câu hỏi</h2>
              <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                {answeredCount}/{total} đã chọn
              </span>
            </div>

            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, idx) => {
                const isCurrent = idx === session.currentIndex;
                const ans = session.answers[q.id];
                const flagged = session.flaggedIds.includes(q.id);
                const checked = !isMock && Boolean(session.checkedInPractice[q.id]);

                let btnStyle =
                  'border-slate-200/90 bg-slate-50/70 text-slate-700 hover:bg-slate-100';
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
                    className={`relative h-10 rounded-xl border font-mono text-xs font-bold tabular-nums transition-all cursor-pointer ${btnStyle}`}
                  >
                    {idx + 1}
                    {flagged && (
                      <span
                        aria-label="Đã đánh dấu"
                        className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-amber-500 border-2 border-white"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <div className="border-t border-slate-100 pt-3.5 grid grid-cols-2 gap-2.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs bg-blue-600 shrink-0" aria-hidden="true" />
                Đã chọn
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs border border-slate-300 bg-slate-50 shrink-0" aria-hidden="true" />
                Bỏ trống (0đ)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                Đánh dấu xem lại
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-xs ring-2 ring-slate-900 bg-white shrink-0" aria-hidden="true" />
                Câu đang xem
              </span>
            </div>

            <div className="border-t border-slate-100 pt-3.5 space-y-1.5 text-xs text-slate-600">
              <h3 className="text-xs font-bold text-slate-900">Chiến thuật tính điểm HKICO</h3>
              <p className="leading-relaxed">
                Đúng <strong className="text-emerald-700">+{scoringConfig.correctPoints}đ</strong> ·
                Sai <strong className="text-red-700">-{scoringConfig.wrongPenalty}đ</strong> · Bỏ trống{' '}
                <strong className="text-slate-900">0đ</strong> (điểm nền{' '}
                <strong className="text-slate-900">+{scoringConfig.basePoints}đ</strong>). Nếu chưa chắc chắn, bấm{' '}
                <strong>Bỏ chọn (0đ)</strong> để tránh bị trừ điểm.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* In-app Submit Confirmation Modal */}
      {confirmSubmitOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="submit-dialog-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-2xl">
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 text-blue-700 shrink-0">
                <AlertCircle className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="space-y-1.5">
                <h2 id="submit-dialog-title" className="text-lg font-extrabold text-slate-900">
                  Xác nhận nộp bài?
                </h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Đề đang làm: <strong className="text-slate-900">{session.examTitle}</strong>. Bạn đã chọn{' '}
                  <strong className="font-mono tabular-nums text-slate-900">
                    {answeredCount}/{total}
                  </strong>{' '}
                  câu
                  {skippedCount > 0 && (
                    <>
                      {' '}
                      (còn{' '}
                      <strong className="font-mono tabular-nums text-slate-900">
                        {skippedCount}
                      </strong>{' '}
                      câu bỏ trống nhận 0 điểm)
                    </>
                  )}
                  .
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setConfirmSubmitOpen(false)}
                className="rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Làm tiếp
              </button>
              <button
                type="button"
                onClick={() => {
                  setConfirmSubmitOpen(false);
                  triggerSubmitOnce(
                    hasTimer ? { ...session, remainingSeconds: remaining } : session,
                    false
                  );
                }}
                className="rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs hover:bg-emerald-800 transition-colors cursor-pointer"
              >
                Nộp bài & Chấm điểm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Option Figure Lightbox Modal */}
      {zoomedOptionImg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình đáp án ${zoomedOptionImg.letter}`}
          onClick={() => setZoomedOptionImg(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
              <div className="text-sm font-bold text-slate-900">
                Hình đáp án {zoomedOptionImg.letter} — Phóng to chuẩn tài liệu
              </div>
              <button
                type="button"
                onClick={() => setZoomedOptionImg(null)}
                aria-label="Đóng phóng to hình đáp án"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 flex items-center justify-center bg-slate-100/70">
              <img
                src={zoomedOptionImg.url}
                alt={`Hình đáp án ${zoomedOptionImg.letter} phóng to`}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[74vh] w-auto object-contain rounded-xl bg-white border border-slate-200 p-3 shadow-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
