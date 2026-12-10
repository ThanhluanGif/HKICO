import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Eye,
  EyeOff,
  GraduationCap,
  LayoutGrid,
  Lightbulb,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Presentation,
  RotateCcw,
  Search,
  Sparkles,
} from 'lucide-react';
import type { SubjectCurriculumBundle } from '../data/curriculumLibrary';
import type { CurriculumFigureNote } from '../data/blocklyCurriculum';
import type { OptionLetter } from '../types/exam';
import {
  buildLessonDeckForChapter,
  loadLessonProgress,
  saveLessonProgress,
  type ChapterLessonDeck,
  type LessonProgressRecord,
  type LessonSlide,
} from '../utils/lessonSlideDeck';
import { getHkicoGroupBySubject } from '../utils/knowledgeGraph';
import { HKICO_GROUP_THEMES } from '../utils/hkicoTheme';
import {
  isLessonChapterUnlockedForPolicy,
  type StudentAccessPolicy,
} from '../utils/accessPolicy';
import { QuestionFigureGallery } from './QuestionFigureGallery';
import { ZoomableImageLightbox } from './ZoomableImageLightbox';

interface LessonSlideStudioProps {
  bundle: SubjectCurriculumBundle;
  userScope?: string;
  isStaff?: boolean;
  accessPolicy?: StudentAccessPolicy;
  onStartChapterPractice: (chapterId: string, chapterTitle: string) => void;
  onOpenCodingLab?: (chapterId: string) => void;
  onOpenStudyPdf?: (pdfUrl: string, title: string, page?: number) => void;
}

type StudioView = 'slides' | 'overview';
type StudioMode = 'self_study' | 'teaching';

export const LessonSlideStudio: React.FC<LessonSlideStudioProps> = ({
  bundle,
  userScope = 'guest',
  isStaff = false,
  accessPolicy,
  onStartChapterPractice,
  onOpenCodingLab,
  onOpenStudyPdf,
}) => {
  const decks = useMemo<ChapterLessonDeck[]>(
    () =>
      bundle.chapters.map((ch) =>
        buildLessonDeckForChapter(ch, bundle.chapterQuestionsMap[ch.id] ?? [])
      ),
    [bundle]
  );

  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    decks[0]?.chapterId ?? ''
  );
  const [lessonSearch, setLessonSearch] = useState('');
  const [studioView, setStudioView] = useState<StudioView>('slides');
  const [slideIndex, setSlideIndex] = useState(0);
  const [studioMode, setStudioMode] = useState<StudioMode>(
    isStaff ? 'teaching' : 'self_study'
  );
  const [showTeacherNotes, setShowTeacherNotes] = useState(isStaff);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [zoomedFigure, setZoomedFigure] = useState<CurriculumFigureNote | null>(null);

  const [quizAnswers, setQuizAnswers] = useState<Record<string, OptionLetter>>({});
  const [revealedTeachingQuiz, setRevealedTeachingQuiz] = useState<
    Record<string, boolean>
  >({});

  const [progress, setProgress] = useState<LessonProgressRecord>(() =>
    loadLessonProgress(userScope)
  );

  useEffect(() => {
    setProgress(loadLessonProgress(userScope));
  }, [userScope]);

  useEffect(() => {
    if (!decks.some((d) => d.chapterId === selectedChapterId)) {
      setSelectedChapterId(decks[0]?.chapterId ?? '');
      setSlideIndex(0);
      setLessonSearch('');
    }
  }, [decks, selectedChapterId]);

  const filteredDecks = useMemo(() => {
    const q = lessonSearch.trim().toLowerCase();
    if (!q) return decks;
    return decks.filter(
      (d) =>
        d.title.toLowerCase().includes(q) ||
        d.englishTitle.toLowerCase().includes(q)
    );
  }, [decks, lessonSearch]);

  const activeDeck = useMemo(
    () => decks.find((d) => d.chapterId === selectedChapterId) ?? decks[0],
    [decks, selectedChapterId]
  );

  const activeChapter = useMemo(
    () => bundle.chapters.find((c) => c.id === activeDeck?.chapterId),
    [bundle.chapters, activeDeck]
  );

  const activeChapterQuestionsCount = activeDeck
    ? (bundle.chapterQuestionsMap[activeDeck.chapterId] ?? []).length
    : 0;

  const activeSlide: LessonSlide | undefined =
    activeDeck?.slides[
      Math.min(slideIndex, Math.max(0, (activeDeck?.slides.length ?? 1) - 1))
    ];

  const group = getHkicoGroupBySubject(bundle.subject);
  const theme = HKICO_GROUP_THEMES[group];

  const completedInSubjectCount = useMemo(
    () =>
      decks.filter((d) => progress.completedChapterIds.includes(d.chapterId))
        .length,
    [decks, progress.completedChapterIds]
  );

  const isCurrentLessonCompleted = Boolean(
    activeDeck && progress.completedChapterIds.includes(activeDeck.chapterId)
  );

  const goPrevSlide = () => setSlideIndex((prev) => Math.max(0, prev - 1));
  const goNextSlide = () => {
    if (!activeDeck) return;
    setSlideIndex((prev) => Math.min(activeDeck.slides.length - 1, prev + 1));
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT')
      ) {
        return;
      }
      if (e.key === 'Escape') {
        if (zoomedFigure) setZoomedFigure(null);
        else if (isFullscreen) setIsFullscreen(false);
        return;
      }
      if (studioView !== 'slides') return;
      if (e.key === 'ArrowRight') {
        setSlideIndex((prev) =>
          activeDeck ? Math.min(activeDeck.slides.length - 1, prev + 1) : prev
        );
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDeck, isFullscreen, zoomedFigure, studioView]);

  useEffect(() => {
    if (!isFullscreen && !zoomedFigure) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen, zoomedFigure]);

  const [trialLockNotice, setTrialLockNotice] = useState<string | null>(null);

  const selectLesson = (chapterId: string) => {
    const idx = decks.findIndex((d) => d.chapterId === chapterId);
    if (accessPolicy && !isLessonChapterUnlockedForPolicy(idx, accessPolicy)) {
      setTrialLockNotice(
        `Chế độ trải nghiệm mở sẵn Bài 1. Nhắn Thầy/Cô hoặc Ban Quản trị SteamLab TL xếp lớp để mở khóa toàn bộ ${decks.length} bài giảng!`
      );
      return;
    }
    setTrialLockNotice(null);
    setSelectedChapterId(chapterId);
    setSlideIndex(0);
  };

  const toggleMarkCompleted = (chapterId: string) => {
    setProgress((prev) => {
      const exists = prev.completedChapterIds.includes(chapterId);
      const nextIds = exists
        ? prev.completedChapterIds.filter((id) => id !== chapterId)
        : [...prev.completedChapterIds, chapterId];
      const next: LessonProgressRecord = { ...prev, completedChapterIds: nextIds };
      saveLessonProgress(userScope, next);
      return next;
    });
  };

  const handleSelectQuizAnswer = (
    chapterId: string,
    questionId: string,
    letter: OptionLetter
  ) => {
    const key = `${chapterId}:${questionId}`;
    setQuizAnswers((prev) => ({ ...prev, [key]: letter }));

    if (activeDeck) {
      const quizSlides = activeDeck.slides.filter(
        (s): s is Extract<LessonSlide, { kind: 'interactive_quiz' }> =>
          s.kind === 'interactive_quiz'
      );
      const nextMap = { ...quizAnswers, [key]: letter };
      let correct = 0;
      for (const qs of quizSlides) {
        const chosen = nextMap[`${chapterId}:${qs.question.id}`];
        if (chosen && chosen === qs.question.correctAnswer) {
          correct += 1;
        }
      }
      setProgress((prev) => {
        const next: LessonProgressRecord = {
          ...prev,
          quizScores: {
            ...prev.quizScores,
            [chapterId]: {
              correct,
              total: quizSlides.length,
              updatedAt: new Date().toISOString(),
            },
          },
        };
        saveLessonProgress(userScope, next);
        return next;
      });
    }
  };

  const activeDeckIdx = decks.findIndex((d) => d.chapterId === activeDeck?.chapterId);
  const nextDeck = activeDeckIdx >= 0 ? decks[activeDeckIdx + 1] : undefined;

  if (!activeDeck || !activeSlide || !activeChapter) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Chưa có bài giảng cho môn học này.
      </div>
    );
  }

  const totalSlides = activeDeck.slides.length;
  const progressPercent = Math.round(((slideIndex + 1) / totalSlides) * 100);
  const isTeaching = studioMode === 'teaching';
  const shortTitle = activeDeck.title.replace(/^Chương\s+\d+:\s*/i, '');

  const renderSlideBody = (slide: LessonSlide) => {
    const textLg = isFullscreen || isTeaching;

    switch (slide.kind) {
      case 'cover':
        return (
          <div className="flex flex-col justify-between gap-5 py-1">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-0.5 text-xs font-bold ${theme.badgeClass}`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Bài {activeDeck.chapterNumber} · {theme.languageLabel}
                </span>
                <span className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  <Clock className="h-3 w-3" aria-hidden="true" />
                  ~{slide.estimatedMinutes} phút · {totalSlides} slide
                </span>
                <span className="text-xs font-medium text-slate-500">
                  {slide.pageRange}
                </span>
              </div>

              <h2
                className={`font-extrabold tracking-tight text-[#0B2242] leading-tight ${
                  textLg ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl'
                }`}
              >
                {shortTitle}
              </h2>

              <div className="flex flex-wrap gap-1.5">
                {slide.topicLabels.map((t) => (
                  <span
                    key={t}
                    className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
                  >
                    {t}
                  </span>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2.5">
              <p className="text-xs font-extrabold text-[#0B2242]">
                Mục tiêu chính của bài:
              </p>
              <ul className="space-y-2">
                {slide.outcomes.map((item, idx) => (
                  <li
                    key={idx}
                    className={`flex items-start gap-2.5 text-slate-800 ${
                      textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="leading-snug">{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <button
                type="button"
                onClick={goNextSlide}
                className="inline-flex items-center gap-2 rounded-xl bg-[#0B2242] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors cursor-pointer"
              >
                Bắt đầu xem bài
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        );

      case 'concepts':
        return (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2
                className={`font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl'
                }`}
              >
                Quy tắc vàng cần nhớ
              </h2>
              <span
                className={`rounded-md border px-2 py-0.5 font-mono text-xs font-bold ${theme.badgeClass}`}
              >
                {slide.takeaways.length} điểm chốt
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {slide.takeaways.map((tk) => (
                <div
                  key={tk.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B2242] font-mono text-xs font-extrabold text-white tabular-nums">
                    {String(tk.step).padStart(2, '0')}
                  </span>
                  <p
                    className={`leading-snug text-slate-800 font-medium ${
                      textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {tk.text}
                  </p>
                </div>
              ))}
            </div>
          </div>
        );

      case 'visual_example':
        return (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
                >
                  {slide.badge}
                </span>
                <h2
                  className={`font-extrabold text-[#0B2242] ${
                    textLg ? 'text-xl sm:text-2xl' : 'text-base sm:text-xl'
                  }`}
                >
                  {slide.title}
                </h2>
              </div>
            </div>

            <div className="grid gap-4 lg:grid-cols-12 items-center">
              <button
                type="button"
                onClick={() =>
                  setZoomedFigure({
                    id: slide.id,
                    title: slide.figureTitle,
                    caption: slide.caption,
                    imageUrl: slide.imageUrl,
                    pdfPage: slide.pdfPage,
                  })
                }
                title="Bấm để phóng to hình"
                className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-center min-h-[240px] hover:border-sky-300 transition-colors cursor-zoom-in"
              >
                <img
                  src={slide.imageUrl}
                  alt={slide.figureTitle}
                  className="max-h-[360px] w-auto max-w-full object-contain rounded-lg"
                />
              </button>

              <div className="lg:col-span-4 space-y-3">
                <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4">
                  <p className="text-[11px] font-extrabold text-sky-900 mb-1">
                    Điểm mấu chốt
                  </p>
                  <p
                    className={`leading-snug text-slate-800 font-medium ${
                      textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {slide.caption}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-700 leading-snug">
                  <strong>Mẹo đọc nhanh:</strong> Lần vết từng bước từ trên xuống dưới, bấm vào hình để phóng to nếu cần.
                </div>
              </div>
            </div>
          </div>
        );

      case 'pitfalls':
        return (
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" aria-hidden="true" />
              <h2
                className={`font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl'
                }`}
              >
                Né nhanh lỗi hay nhầm
              </h2>
            </div>

            <div className="space-y-2.5">
              {slide.pitfalls.map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-3.5 grid gap-2.5 sm:grid-cols-2"
                >
                  <div className="rounded-xl bg-rose-50/80 border border-rose-200/70 px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold text-rose-800 mb-0.5">
                      Hay nhầm #{idx + 1}
                    </span>
                    <p
                      className={`text-rose-950 leading-snug ${
                        textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                      }`}
                    >
                      {p.mistake}
                    </p>
                  </div>
                  <div className="rounded-xl bg-emerald-50/80 border border-emerald-200/70 px-3.5 py-2.5">
                    <span className="block text-[11px] font-bold text-emerald-800 mb-0.5">
                      Cách làm đúng
                    </span>
                    <p
                      className={`text-emerald-950 leading-snug ${
                        textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                      }`}
                    >
                      {p.fixTip}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'interactive_quiz': {
        const q = slide.question;
        const quizKey = `${activeDeck.chapterId}:${q.id}`;
        const chosen = quizAnswers[quizKey];
        const isTeacherRevealed = Boolean(revealedTeachingQuiz[quizKey]);
        const showAnswerNow = isTeaching ? isTeacherRevealed : Boolean(chosen);

        return (
          <div className="space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className={`rounded-md border px-2.5 py-0.5 text-xs font-bold ${theme.badgeClass}`}
              >
                {slide.badge}
              </span>

              {isTeaching ? (
                <button
                  type="button"
                  onClick={() =>
                    setRevealedTeachingQuiz((prev) => ({
                      ...prev,
                      [quizKey]: !prev[quizKey],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#133463] cursor-pointer"
                >
                  {isTeacherRevealed ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Ẩn đáp án
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Hiện đáp án
                    </>
                  )}
                </button>
              ) : (
                chosen && (
                  <button
                    type="button"
                    onClick={() =>
                      setQuizAnswers((prev) => {
                        const next = { ...prev };
                        delete next[quizKey];
                        return next;
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Chọn lại
                  </button>
                )
              )}
            </div>

            <p
              className={`font-bold text-[#0B2242] leading-snug ${
                textLg ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
              }`}
            >
              {q.prompt}
            </p>

            {(q.figureUrls?.length || q.visual) && (
              <div className="max-w-xl">
                <QuestionFigureGallery
                  questionId={q.id}
                  figureUrls={q.figureUrls}
                  fallbackVisual={q.visual}
                />
              </div>
            )}

            <div className="grid gap-2 sm:grid-cols-2">
              {q.options.map((opt) => {
                const isSelected = chosen === opt.letter;
                const isCorrect = opt.letter === q.correctAnswer;
                let cls =
                  'border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50/40';
                if (showAnswerNow) {
                  if (isCorrect) {
                    cls =
                      'border-emerald-500 bg-emerald-50 text-emerald-950 ring-1 ring-emerald-500';
                  } else if (isSelected && !isCorrect) {
                    cls =
                      'border-rose-400 bg-rose-50 text-rose-950 ring-1 ring-rose-400';
                  } else {
                    cls = 'border-slate-200 bg-slate-50 text-slate-500';
                  }
                } else if (isSelected) {
                  cls = 'border-sky-600 bg-sky-50 text-[#0B2242] ring-1 ring-sky-600';
                }

                return (
                  <button
                    key={opt.letter}
                    type="button"
                    onClick={() =>
                      !isTeaching &&
                      handleSelectQuizAnswer(activeDeck.chapterId, q.id, opt.letter)
                    }
                    className={`flex min-h-[44px] items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-colors ${
                      isTeaching ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-extrabold text-slate-800">
                      {opt.letter}
                    </span>
                    <span className={textLg ? 'text-sm sm:text-base font-medium' : 'text-xs sm:text-sm font-medium'}>
                      {opt.text || opt.code || `Đáp án ${opt.letter}`}
                    </span>
                  </button>
                );
              })}
            </div>

            {showAnswerNow && (
              <div
                aria-live="polite"
                className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-4 py-3 text-xs sm:text-sm text-emerald-950 space-y-1"
              >
                <p className="font-extrabold">
                  Đáp án {q.correctAnswer}
                  {!isTeaching && chosen
                    ? chosen === q.correctAnswer
                      ? ' · Chính xác!'
                      : ` · Bạn chọn ${chosen}`
                    : ''}
                </p>
                <p className="leading-snug">{q.explanationVi}</p>
              </div>
            )}
          </div>
        );
      }

      case 'summary':
        return (
          <div className="space-y-4 py-1">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
              <h2
                className={`font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl'
                }`}
              >
                Chốt bài {activeDeck.chapterNumber}: {shortTitle}
              </h2>
            </div>

            <ul className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
              {slide.recapPoints.map((pt, idx) => (
                <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span className="leading-snug">{pt}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => toggleMarkCompleted(activeDeck.chapterId)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  isCurrentLessonCompleted
                    ? 'border border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'bg-emerald-700 text-white hover:bg-emerald-800'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" />
                {isCurrentLessonCompleted ? 'Đã học xong ✓' : 'Đánh dấu đã học xong'}
              </button>

              {onOpenCodingLab && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onOpenCodingLab(activeDeck.chapterId);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-sky-700 px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-sky-800 cursor-pointer"
                >
                  <Code2 className="h-4 w-4" />
                  Thực hành Code Step-by-Step
                </button>
              )}

              {slide.practiceQuestionCount > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setIsFullscreen(false);
                    onStartChapterPractice(activeDeck.chapterId, activeDeck.title);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-4 py-2.5 text-xs sm:text-sm font-bold text-white hover:bg-[#133463] cursor-pointer"
                >
                  <Play className="h-4 w-4" />
                  Luyện {slide.practiceQuestionCount} câu ngay
                </button>
              )}

              {nextDeck && (
                <button
                  type="button"
                  onClick={() => selectLesson(nextDeck.chapterId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B2242] hover:bg-slate-50 cursor-pointer"
                >
                  Sang Bài {nextDeck.chapterNumber}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        );
    }
  };

  /* ================= QUICK SUMMARY VIEW (MERGED CURRICULUM) ================= */
  const overviewView = (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div>
          <span
            className={`inline-flex rounded-md border px-2 py-0.5 text-[11px] font-bold ${theme.badgeClass}`}
          >
            Bài {activeDeck.chapterNumber} · {activeChapter.pageRange}
          </span>
          <h2 className="mt-1 text-lg font-extrabold text-[#0B2242]">{shortTitle}</h2>
        </div>
        <span className="text-xs font-semibold text-slate-500 tabular-nums">
          {activeChapter.keyTakeaways.length} quy tắc · {activeChapter.figures.length} hình minh họa
        </span>
      </div>

      {/* Compact Key Rules */}
      <div className="grid gap-2.5 sm:grid-cols-2">
        {activeChapter.keyTakeaways.map((rule, idx) => (
          <div
            key={idx}
            className="rounded-xl border border-slate-200/80 bg-slate-50/70 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-slate-800"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-[#0B2242] font-mono text-[10px] font-bold text-white tabular-nums">
              {idx + 1}
            </span>
            <span className="leading-snug">{rule}</span>
          </div>
        ))}
      </div>

      {/* Visual Gallery of All Figures */}
      {activeChapter.figures.length > 0 && (
        <div className="space-y-2.5">
          <p className="text-xs font-extrabold text-[#0B2242]">
            Hình minh họa chuẩn ({activeChapter.figures.length} hình · bấm để phóng to)
          </p>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeChapter.figures.map((fig) => (
              <button
                key={fig.id}
                type="button"
                onClick={() => setZoomedFigure(fig)}
                className="group rounded-xl border border-slate-200 bg-white p-3 text-left hover:border-sky-300 transition-colors cursor-zoom-in flex flex-col justify-between gap-2"
              >
                <div className="h-36 w-full flex items-center justify-center bg-slate-50/60 rounded-lg p-2 overflow-hidden">
                  <img
                    src={fig.imageUrl}
                    alt={fig.title}
                    loading="lazy"
                    className="max-h-full max-w-full object-contain"
                  />
                </div>
                <div>
                  <p className="text-xs font-bold text-[#0B2242] leading-snug">
                    {fig.title}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500 line-clamp-2 leading-snug">
                    {fig.caption}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  const slideStage = (
    <div
      className={`flex flex-col ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F8FAFC] p-4 sm:p-6'
          : 'rounded-2xl border border-slate-200 bg-white overflow-hidden'
      }`}
    >
      {/* Unified Compact Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-2.5 ${
          isFullscreen ? 'rounded-t-2xl border-x border-t' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-2">
          {/* Mode: Tự học / Giảng dạy */}
          <div
            role="group"
            aria-label="Chế độ học hay giảng dạy"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => {
                setStudioMode('self_study');
                setShowTeacherNotes(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                studioMode === 'self_study'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="h-3.5 w-3.5" aria-hidden="true" />
              Tự học
            </button>
            <button
              type="button"
              onClick={() => {
                setStudioMode('teaching');
                setShowTeacherNotes(true);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                studioMode === 'teaching'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              Giảng dạy
            </button>
          </div>

          {isTeaching && (
            <button
              type="button"
              onClick={() => setShowTeacherNotes((v) => !v)}
              className={`hidden sm:inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                showTeacherNotes
                  ? 'border-amber-200 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <Lightbulb className="h-3.5 w-3.5" />
              Ghi chú GV
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-bold text-slate-600 tabular-nums">
            {slideIndex + 1}/{totalSlides}
          </span>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-slate-100 cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Thoát
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Chiếu</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Progress Line */}
      <div className="h-1 w-full bg-slate-100">
        <div
          className="h-full bg-[#0B2242] transition-all duration-200"
          style={{ width: `${progressPercent}%` }}
        />
      </div>

      {/* Slide Body */}
      <div
        className={`flex-1 overflow-y-auto bg-white p-5 sm:p-7 ${
          isFullscreen ? 'border-x border-slate-200' : 'min-h-[410px]'
        }`}
      >
        <div className={isFullscreen ? 'mx-auto max-w-5xl' : ''}>
          {renderSlideBody(activeSlide)}

          {isTeaching && showTeacherNotes && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 px-3.5 py-2.5 text-xs text-amber-950 flex items-start gap-2">
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <span className="leading-snug">
                <strong>Gợi ý GV:</strong> {activeSlide.teacherNote}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Slide Navigation */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50/90 px-4 py-2.5 ${
          isFullscreen ? 'rounded-b-2xl border-x border-b' : ''
        }`}
      >
        <button
          type="button"
          onClick={goPrevSlide}
          disabled={slideIndex === 0}
          className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Trước
        </button>

        <div className="flex flex-wrap items-center justify-center gap-1">
          {activeDeck.slides.map((sl, i) => (
            <button
              key={sl.id}
              type="button"
              onClick={() => setSlideIndex(i)}
              aria-label={`Tới slide ${i + 1}`}
              className={`h-7 min-w-[26px] rounded-lg px-1.5 font-mono text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                i === slideIndex
                  ? 'bg-[#0B2242] text-white'
                  : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-100'
              }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={goNextSlide}
          disabled={slideIndex >= totalSlides - 1}
          className="inline-flex items-center gap-1 rounded-xl bg-[#0B2242] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#133463] disabled:opacity-40 cursor-pointer"
        >
          Tiếp
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row items-start gap-5">
      {/* Left Lesson Rail */}
      <aside className="w-full lg:w-68 shrink-0 rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3 lg:sticky lg:top-5">
        <div className="flex items-center justify-between gap-2 px-0.5">
          <div className="min-w-0">
            <h2 className="text-sm font-extrabold text-[#0B2242]">
              Bài học ({decks.length})
            </h2>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Đã xong {completedInSubjectCount}/{decks.length} bài
            </p>
          </div>
          <span className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${theme.badgeClass}`}>
            {theme.groupLabel}
          </span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all"
            style={{
              width: `${
                decks.length > 0
                  ? Math.round((completedInSubjectCount / decks.length) * 100)
                  : 0
              }%`,
            }}
          />
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={lessonSearch}
            onChange={(e) => setLessonSearch(e.target.value)}
            placeholder="Tìm bài học..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-2.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </div>

        {trialLockNotice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-900 leading-relaxed">
            {trialLockNotice}
          </div>
        )}

        <div className="space-y-1.5">
          {filteredDecks.map((deck) => {
            const active = deck.chapterId === activeDeck.chapterId;
            const done = progress.completedChapterIds.includes(deck.chapterId);
            const idx = decks.findIndex((d) => d.chapterId === deck.chapterId);
            const unlocked = accessPolicy
              ? isLessonChapterUnlockedForPolicy(idx, accessPolicy)
              : true;
            return (
              <button
                key={deck.chapterId}
                type="button"
                onClick={() => selectLesson(deck.chapterId)}
                className={`w-full rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0B2242] bg-[#0B2242] text-white'
                    : unlocked
                    ? 'border-slate-200/80 bg-white text-slate-800 hover:border-slate-300 hover:bg-slate-50'
                    : 'border-slate-200/70 bg-slate-50/70 text-slate-500 hover:border-amber-200'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      active ? 'text-sky-300' : unlocked ? 'text-slate-500' : 'text-amber-700'
                    }`}
                  >
                    Bài {deck.chapterNumber} · {deck.slides.length} slide
                  </span>
                  {!unlocked ? (
                    <Lock className="h-3.5 w-3.5 shrink-0 text-amber-600" aria-hidden="true" />
                  ) : done ? (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 shrink-0 ${
                        active ? 'text-emerald-300' : 'text-emerald-600'
                      }`}
                    />
                  ) : null}
                </div>
                <p className="mt-0.5 text-xs font-bold leading-snug line-clamp-2">
                  {deck.title.replace(/^Chương\s+\d+:\s*/i, '')}
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Right Unified Main Stage: Switch between Interactive Slides & Quick Visual Summary */}
      <div className="w-full lg:flex-1 min-w-0 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div
            role="tablist"
            aria-label="Kiểu xem bài giảng"
            className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={studioView === 'slides'}
              onClick={() => setStudioView('slides')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                studioView === 'slides'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Presentation className="h-3.5 w-3.5" aria-hidden="true" />
              Slide tương tác
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={studioView === 'overview'}
              onClick={() => setStudioView('overview')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold cursor-pointer ${
                studioView === 'overview'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              Tóm tắt &amp; Hình ({activeChapter.figures.length})
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenStudyPdf && (
              <button
                type="button"
                onClick={() =>
                  onOpenStudyPdf(
                    activeChapter.pdfUrl,
                    activeChapter.title,
                    activeChapter.pdfStartPage
                  )
                }
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <BookOpen className="h-3.5 w-3.5 text-sky-700" />
                Mở PDF gốc
              </button>
            )}
            {onOpenCodingLab && (
              <button
                type="button"
                onClick={() => onOpenCodingLab(activeDeck.chapterId)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-bold text-sky-900 hover:bg-sky-100 transition-colors cursor-pointer"
              >
                <Code2 className="h-3.5 w-3.5" />
                Thực hành Code
              </button>
            )}
            {activeChapterQuestionsCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  onStartChapterPractice(activeDeck.chapterId, activeDeck.title)
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#133463] transition-colors cursor-pointer"
              >
                <Play className="h-3.5 w-3.5" />
                Luyện {activeChapterQuestionsCount} câu
              </button>
            )}
          </div>
        </div>

        {studioView === 'slides' ? slideStage : overviewView}
      </div>

      {/* Wheel-Zoom & Drag-Pan Figure Lightbox */}
      {zoomedFigure && (
        <ZoomableImageLightbox
          src={zoomedFigure.imageUrl}
          alt={zoomedFigure.title}
          title={zoomedFigure.title}
          caption={zoomedFigure.caption}
          onClose={() => setZoomedFigure(null)}
        />
      )}
    </div>
  );
};
