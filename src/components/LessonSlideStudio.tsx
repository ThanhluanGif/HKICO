import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  EyeOff,
  GraduationCap,
  Lightbulb,
  Maximize2,
  Minimize2,
  Play,
  Presentation,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import type { SubjectCurriculumBundle } from '../data/curriculumLibrary';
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
import { QuestionFigureGallery } from './QuestionFigureGallery';

interface LessonSlideStudioProps {
  bundle: SubjectCurriculumBundle;
  userScope?: string;
  isStaff?: boolean;
  onStartChapterPractice: (chapterId: string, chapterTitle: string) => void;
  onOpenStudyPdf?: (pdfUrl: string, title: string, page?: number) => void;
}

type StudioMode = 'self_study' | 'teaching';

export const LessonSlideStudio: React.FC<LessonSlideStudioProps> = ({
  bundle,
  userScope = 'guest',
  isStaff = false,
  onStartChapterPractice,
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
  const [slideIndex, setSlideIndex] = useState(0);
  const [studioMode, setStudioMode] = useState<StudioMode>(
    isStaff ? 'teaching' : 'self_study'
  );
  const [showTeacherNotes, setShowTeacherNotes] = useState(isStaff);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Interactive quiz states keyed by `${chapterId}:${questionId}`
  const [quizAnswers, setQuizAnswers] = useState<Record<string, OptionLetter>>({});
  const [revealedTeachingQuiz, setRevealedTeachingQuiz] = useState<
    Record<string, boolean>
  >({});

  // Persistent completion state per user
  const [progress, setProgress] = useState<LessonProgressRecord>(() =>
    loadLessonProgress(userScope)
  );

  useEffect(() => {
    setProgress(loadLessonProgress(userScope));
  }, [userScope]);

  // Reset to first lesson when switching subject bundle
  useEffect(() => {
    if (!decks.some((d) => d.chapterId === selectedChapterId)) {
      setSelectedChapterId(decks[0]?.chapterId ?? '');
      setSlideIndex(0);
    }
  }, [decks, selectedChapterId]);

  const activeDeck = useMemo(
    () => decks.find((d) => d.chapterId === selectedChapterId) ?? decks[0],
    [decks, selectedChapterId]
  );

  const activeChapter = useMemo(
    () => bundle.chapters.find((c) => c.id === activeDeck?.chapterId),
    [bundle.chapters, activeDeck]
  );

  const activeSlide: LessonSlide | undefined =
    activeDeck?.slides[Math.min(slideIndex, Math.max(0, (activeDeck?.slides.length ?? 1) - 1))];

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

  const goPrevSlide = () => {
    setSlideIndex((prev) => Math.max(0, prev - 1));
  };

  const goNextSlide = () => {
    if (!activeDeck) return;
    setSlideIndex((prev) => Math.min(activeDeck.slides.length - 1, prev + 1));
  };

  // Keyboard navigation (← / → / Esc) — safely ignored when typing inside input/textarea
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
      if (e.key === 'ArrowRight') {
        setSlideIndex((prev) =>
          activeDeck ? Math.min(activeDeck.slides.length - 1, prev + 1) : prev
        );
      } else if (e.key === 'ArrowLeft') {
        setSlideIndex((prev) => Math.max(0, prev - 1));
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeDeck, isFullscreen]);

  // Lock body scroll in fullscreen presentation mode cleanly
  useEffect(() => {
    if (!isFullscreen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isFullscreen]);

  const selectLesson = (chapterId: string) => {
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

    // Auto-record quiz score for this chapter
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

  if (!activeDeck || !activeSlide) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600">
        Chưa có bài giảng cho môn học này.
      </div>
    );
  }

  const totalSlides = activeDeck.slides.length;
  const progressPercent = Math.round(((slideIndex + 1) / totalSlides) * 100);
  const isTeaching = studioMode === 'teaching';

  const renderSlideBody = (slide: LessonSlide) => {
    const textLg = isFullscreen || isTeaching;

    switch (slide.kind) {
      case 'cover':
        return (
          <div className="flex flex-col justify-between gap-6 py-2">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold ${theme.badgeClass}`}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  {slide.badge}
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  ~{slide.estimatedMinutes} phút · {totalSlides} slide
                </span>
                <span className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600">
                  {slide.pageRange}
                </span>
              </div>

              <h2
                className={`font-extrabold tracking-tight text-[#0B2242] leading-tight ${
                  textLg ? 'text-2xl sm:text-4xl' : 'text-xl sm:text-3xl'
                }`}
              >
                {slide.title}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-slate-500">
                {slide.englishTitle}
              </p>
              <p
                className={`max-w-[65ch] leading-relaxed text-slate-700 ${
                  textLg ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
                }`}
              >
                {slide.summary}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 sm:p-5 space-y-2.5">
              <p className="text-xs font-bold text-[#0B2242]">
                Sau bài giảng này học sinh sẽ làm chủ được:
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
                    <span className="leading-relaxed">{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        );

      case 'concepts':
        return (
          <div className="space-y-4">
            <div>
              <span
                className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-bold ${theme.badgeClass}`}
              >
                {slide.badge}
              </span>
              <h2
                className={`mt-2 font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl'
                }`}
              >
                {slide.title}
              </h2>
              {slide.subtitle && (
                <p className="mt-1 text-xs sm:text-sm text-slate-600">{slide.subtitle}</p>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {slide.takeaways.map((tk) => (
                <div
                  key={tk.step}
                  className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 flex items-start gap-3"
                >
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#0B2242] font-mono text-xs font-extrabold text-white tabular-nums">
                    {tk.step}
                  </span>
                  <p
                    className={`leading-relaxed text-slate-800 font-medium ${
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-bold ${theme.badgeClass}`}
                >
                  {slide.badge}
                </span>
                <h2
                  className={`mt-1.5 font-extrabold text-[#0B2242] ${
                    textLg ? 'text-xl sm:text-3xl' : 'text-lg sm:text-2xl'
                  }`}
                >
                  {slide.title}
                </h2>
              </div>
              {onOpenStudyPdf && activeChapter && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenStudyPdf(
                      activeChapter.pdfUrl,
                      `${activeChapter.title} · Trang ${slide.pdfPage}`,
                      slide.pdfPage
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2242] hover:bg-slate-50 cursor-pointer"
                >
                  <BookOpen className="h-3.5 w-3.5 text-sky-700" />
                  Mở trang {slide.pdfPage} giáo trình
                </button>
              )}
            </div>

            <div className="grid gap-5 lg:grid-cols-12 items-center">
              <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-3 flex items-center justify-center min-h-[220px]">
                <img
                  src={slide.imageUrl}
                  alt={slide.figureTitle}
                  className="max-h-[340px] w-auto max-w-full object-contain rounded-lg"
                />
              </div>

              <div className="lg:col-span-5 space-y-3">
                <div className="rounded-2xl border border-sky-200 bg-sky-50/60 p-4">
                  <p className="text-xs font-bold text-sky-900 mb-1">
                    Giải thích trực quan
                  </p>
                  <p
                    className={`leading-relaxed text-slate-800 ${
                      textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                    }`}
                  >
                    {slide.caption}
                  </p>
                </div>

                <ul className="space-y-2">
                  {slide.stepBullets.slice(1).map((b, i) => (
                    <li
                      key={i}
                      className={`rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-slate-700 leading-relaxed ${
                        textLg ? 'text-sm' : 'text-xs'
                      }`}
                    >
                      {b}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );

      case 'pitfalls':
        return (
          <div className="space-y-4">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                {slide.badge}
              </span>
              <h2
                className={`mt-1.5 font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-lg sm:text-2xl'
                }`}
              >
                {slide.title}
              </h2>
            </div>

            <div className="space-y-3">
              {slide.pitfalls.map((p, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-slate-200 bg-white p-4 grid gap-3 sm:grid-cols-2"
                >
                  <div className="rounded-xl border border-rose-200/80 bg-rose-50/60 p-3">
                    <p className="text-[11px] font-bold text-rose-800 mb-1">
                      Bẫy hay mắc #{idx + 1}
                    </p>
                    <p
                      className={`text-rose-950 leading-relaxed ${
                        textLg ? 'text-sm sm:text-base' : 'text-xs sm:text-sm'
                      }`}
                    >
                      {p.mistake}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/60 p-3">
                    <p className="text-[11px] font-bold text-emerald-800 mb-1">
                      Cách giải đúng chuẩn
                    </p>
                    <p
                      className={`text-emerald-950 leading-relaxed ${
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
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span
                  className={`inline-flex rounded-md border px-2.5 py-0.5 text-xs font-bold ${theme.badgeClass}`}
                >
                  {slide.badge}
                </span>
                <h2
                  className={`mt-1.5 font-extrabold text-[#0B2242] ${
                    textLg ? 'text-xl sm:text-2xl' : 'text-base sm:text-xl'
                  }`}
                >
                  {slide.title}
                </h2>
              </div>

              {isTeaching ? (
                <button
                  type="button"
                  onClick={() =>
                    setRevealedTeachingQuiz((prev) => ({
                      ...prev,
                      [quizKey]: !prev[quizKey],
                    }))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133463] cursor-pointer"
                >
                  {isTeacherRevealed ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      Ẩn đáp án
                    </>
                  ) : (
                    <>
                      <Eye className="h-3.5 w-3.5" />
                      Hiện đáp án &amp; lời giải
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
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Chọn lại
                  </button>
                )
              )}
            </div>

            <p
              className={`font-semibold text-slate-900 leading-relaxed ${
                textLg ? 'text-base sm:text-lg' : 'text-sm sm:text-base'
              }`}
            >
              {q.prompt}
            </p>

            {(q.figureUrls?.length || q.visual) && (
              <div className="max-w-2xl">
                <QuestionFigureGallery
                  questionId={q.id}
                  figureUrls={q.figureUrls}
                  fallbackVisual={q.visual}
                />
              </div>
            )}

            <div className="grid gap-2.5 sm:grid-cols-2">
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
                    className={`flex min-h-[48px] items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      isTeaching ? 'cursor-default' : 'cursor-pointer'
                    } ${cls}`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 font-mono text-xs font-extrabold text-slate-800">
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
                className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 space-y-1.5 text-xs sm:text-sm text-emerald-950"
              >
                <p className="font-extrabold">
                  Đáp án đúng: {q.correctAnswer}
                  {!isTeaching && chosen
                    ? chosen === q.correctAnswer
                      ? ' — Chính xác!'
                      : ` — Bạn vừa chọn ${chosen}`
                    : ''}
                </p>
                <p className="leading-relaxed">{q.explanationVi}</p>
                {q.commonMistakeVi && (
                  <p className="text-xs text-amber-900 pt-1">
                    <strong>Mẹo tránh nhầm:</strong> {q.commonMistakeVi}
                  </p>
                )}
              </div>
            )}
          </div>
        );
      }

      case 'summary':
        return (
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" />
                {slide.badge}
              </span>
              <h2
                className={`font-extrabold text-[#0B2242] ${
                  textLg ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-2xl'
                }`}
              >
                {slide.title}
              </h2>
              <p className="text-sm text-slate-600">{slide.subtitle}</p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/80 p-4 space-y-2">
              <p className="text-xs font-bold text-[#0B2242]">3 điểm chốt cần nhớ:</p>
              <ul className="space-y-2">
                {slide.recapPoints.map((pt, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm text-slate-800">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                    <span className="leading-relaxed">{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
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
                {isCurrentLessonCompleted
                  ? 'Đã hoàn thành bài học ✓'
                  : 'Đánh dấu hoàn thành bài học'}
              </button>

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
                  Làm {slide.practiceQuestionCount} câu thực hành chương này
                </button>
              )}

              {nextDeck && (
                <button
                  type="button"
                  onClick={() => selectLesson(nextDeck.chapterId)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-bold text-[#0B2242] hover:bg-slate-50 cursor-pointer"
                >
                  Bài tiếp: Bài {nextDeck.chapterNumber}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>
        );
    }
  };

  const slideStage = (
    <div
      className={`flex flex-col ${
        isFullscreen
          ? 'fixed inset-0 z-50 bg-[#F8FAFC] p-4 sm:p-6'
          : 'rounded-2xl border border-slate-200 bg-white overflow-hidden'
      }`}
    >
      {/* Top Slide Studio Toolbar */}
      <div
        className={`flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-200 bg-white px-4 py-3 ${
          isFullscreen ? 'rounded-t-2xl border-x border-t' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div
            role="group"
            aria-label="Chế độ xem bài giảng"
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              onClick={() => {
                setStudioMode('self_study');
                setShowTeacherNotes(false);
              }}
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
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
              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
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
            Slide {slideIndex + 1} / {totalSlides}
          </span>
          <button
            type="button"
            onClick={() => setIsFullscreen((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B2242] hover:bg-slate-100 cursor-pointer"
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Thoát chiếu
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Trình chiếu</span>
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

      {/* Slide Canvas Content */}
      <div
        className={`flex-1 overflow-y-auto bg-white p-5 sm:p-8 ${
          isFullscreen ? 'border-x border-slate-200' : 'min-h-[430px]'
        }`}
      >
        <div className={isFullscreen ? 'mx-auto max-w-5xl' : ''}>
          {renderSlideBody(activeSlide)}

          {/* Teacher Pedagogical Note (only in Teaching mode when enabled) */}
          {isTeaching && showTeacherNotes && (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950 flex items-start gap-2.5">
              <Lightbulb className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                <span className="font-bold">Gợi ý dẫn lớp cho Giáo viên: </span>
                <span className="leading-relaxed">{activeSlide.teacherNote}</span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Slide Navigation Footer */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50/90 px-4 py-3 ${
          isFullscreen ? 'rounded-b-2xl border-x border-b' : ''
        }`}
      >
        <button
          type="button"
          onClick={goPrevSlide}
          disabled={slideIndex === 0}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-100 disabled:opacity-40 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Slide trước
        </button>

        {/* Direct Slide Number Pills */}
        <div className="flex flex-wrap items-center justify-center gap-1">
          {activeDeck.slides.map((sl, i) => (
            <button
              key={sl.id}
              type="button"
              onClick={() => setSlideIndex(i)}
              aria-label={`Tới slide ${i + 1}: ${sl.title}`}
              className={`h-7 min-w-[28px] rounded-lg px-1.5 font-mono text-xs font-bold transition-colors cursor-pointer tabular-nums ${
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
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133463] disabled:opacity-40 cursor-pointer"
        >
          Slide tiếp
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex flex-col lg:flex-row items-start gap-5">
      {/* Left Lesson Rail */}
      <aside className="w-full lg:w-72 shrink-0 rounded-2xl border border-slate-200 bg-white p-3.5 space-y-3 lg:sticky lg:top-5">
        <div className="flex items-center justify-between gap-2 px-1">
          <div>
            <h2 className="text-sm font-extrabold text-[#0B2242]">
              Lộ trình bài giảng ({decks.length} bài)
            </h2>
            <p className="text-[11px] text-slate-500 tabular-nums">
              Đã hoàn thành {completedInSubjectCount}/{decks.length} bài học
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

        <div className="space-y-1.5">
          {decks.map((deck) => {
            const active = deck.chapterId === activeDeck.chapterId;
            const done = progress.completedChapterIds.includes(deck.chapterId);
            return (
              <button
                key={deck.chapterId}
                type="button"
                onClick={() => selectLesson(deck.chapterId)}
                className={`w-full rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#0B2242] bg-[#0B2242] text-white'
                    : 'border-slate-200/80 bg-slate-50/60 text-slate-800 hover:border-slate-300 hover:bg-white'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono text-[11px] font-bold ${
                      active ? 'text-sky-300' : 'text-slate-500'
                    }`}
                  >
                    Bài {deck.chapterNumber} · {deck.slides.length} slide
                  </span>
                  {done && (
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        active ? 'text-emerald-300' : 'text-emerald-600'
                      }`}
                      aria-label="Đã hoàn thành"
                    />
                  )}
                </div>
                <p className="mt-1 text-xs font-bold leading-snug line-clamp-2">
                  {deck.title.replace(/^Chương\s+\d+:\s*/i, '')}
                </p>
                <p
                  className={`mt-1 text-[11px] tabular-nums ${
                    active ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  ~{deck.estimatedMinutes} phút · {deck.quizCount} câu thực hành
                </p>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Slide Stage */}
      <div className="w-full lg:flex-1 min-w-0">{slideStage}</div>
    </div>
  );
};
