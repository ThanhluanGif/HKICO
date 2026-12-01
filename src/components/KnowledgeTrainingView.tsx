import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Check,
  Clock,
  ExternalLink,
  FileText,
  Flame,
  Layers,
  Maximize2,
  Play,
  RefreshCw,
  Shuffle,
  Sliders,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import {
  BLOCKLY_CURRICULUM_CHAPTERS,
  BLOCKLY_CURRICULUM_PDF_URL,
  BLOCKLY_CURRICULUM_QUESTIONS,
  BlocklyChapterId,
  CurriculumFigureNote,
  getQuestionsByBlocklyChapter,
} from '../data/blocklyCurriculum';
import {
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  getTopicLabelForSubject,
  Question,
  SUBJECT_INFO,
  TopicCategory,
} from '../types/exam';
import {
  BlueprintId,
  CustomExamScoringConfig,
  DIFFICULTY_PRESET_LABELS,
  DifficultyDistribution,
  DifficultyPresetId,
  generateBlocklyReflexExam,
  HKICO_BLUEPRINTS,
  inferWeakBlocklyChapters,
  mixHkicoExam,
  normalizeDifficultyDistribution,
} from '../utils/examMixerAndGenerator';
import { QuestionVisualRenderer } from './BlockVisual';

export type KnowledgeSubTab = 'curriculum' | 'mixer' | 'generator';

export interface CustomExamLaunchPayload {
  title: string;
  mode: ExamMode;
  questions: Question[];
  scoringConfig: CustomExamScoringConfig;
  persistGenerated?: boolean;
}

interface KnowledgeTrainingViewProps {
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  onSelectSubject: (subject: CourseSubject) => void;
  onStartCustomExam: (payload: CustomExamLaunchPayload) => void;
  initialSubTab?: KnowledgeSubTab;
}

const ALL_TOPICS: TopicCategory[] = [
  'math',
  'variables',
  'logic',
  'loops',
  'functions',
  'text',
  'lists',
  'colour_turtle',
  'blockly_core',
];

export const KnowledgeTrainingView: React.FC<KnowledgeTrainingViewProps> = ({
  selectedSubject,
  allowedSubjects,
  exams,
  attempts,
  onSelectSubject,
  onStartCustomExam,
  initialSubTab = 'curriculum',
}) => {
  const isBlockly = selectedSubject === 'blockly';
  const canSwitchToBlockly = allowedSubjects.includes('blockly');
  const subjectMeta = SUBJECT_INFO[selectedSubject];

  const [subTab, setSubTab] = useState<KnowledgeSubTab>(
    !isBlockly && initialSubTab === 'curriculum' ? 'mixer' : initialSubTab
  );

  // ---------------- Tab 1: Blockly 6-Chapter Curriculum ----------------
  const [activeChapterId, setActiveChapterId] = useState<BlocklyChapterId>('ch1');
  const [zoomedFigure, setZoomedFigure] = useState<CurriculumFigureNote | null>(null);

  useEffect(() => {
    if (!zoomedFigure) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedFigure(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [zoomedFigure]);

  const activeChapter = useMemo(
    () =>
      BLOCKLY_CURRICULUM_CHAPTERS.find((c) => c.id === activeChapterId) ??
      BLOCKLY_CURRICULUM_CHAPTERS[0],
    [activeChapterId]
  );

  const activeChapterQuestions = useMemo(
    () => getQuestionsByBlocklyChapter(activeChapter.id),
    [activeChapter.id]
  );

  // ---------------- Tab 2: Hardcore HKICO Exam Mixer ----------------
  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === selectedSubject),
    [exams, selectedSubject]
  );

  const [mixBlueprintId, setMixBlueprintId] = useState<BlueprintId>('national_final');
  const [mixPreset, setMixPreset] = useState<DifficultyPresetId>('standard');
  const [mixCustomDist, setMixCustomDist] = useState<DifficultyDistribution>(
    HKICO_BLUEPRINTS.national_final.presets.standard
  );
  const [selectedExamIds, setSelectedExamIds] = useState<number[]>(() =>
    exams.filter((e) => e.subject === selectedSubject).map((e) => e.id)
  );
  const [includeCurriculumInMix, setIncludeCurriculumInMix] = useState<boolean>(true);
  const [selectedMixTopics, setSelectedMixTopics] = useState<TopicCategory[]>([]);
  const [prioritizeWeak, setPrioritizeWeak] = useState<boolean>(true);
  const [mixMode, setMixMode] = useState<ExamMode>('mock');
  const [mixSeed, setMixSeed] = useState<number>(() => Math.floor(Date.now() % 1_000_000));

  useEffect(() => {
    setSelectedExamIds(subjectExams.map((e) => e.id));
    setSelectedMixTopics([]);
  }, [selectedSubject, subjectExams]);

  useEffect(() => {
    const bp = HKICO_BLUEPRINTS[mixBlueprintId];
    if (mixPreset !== 'custom') {
      setMixCustomDist({ ...bp.presets[mixPreset] });
    } else {
      setMixCustomDist((prev) => normalizeDifficultyDistribution(prev, bp.questionCount));
    }
  }, [mixBlueprintId, mixPreset]);

  const mixedPreview = useMemo(
    () =>
      mixHkicoExam({
        subject: selectedSubject,
        exams,
        selectedExamIds,
        includeCurriculumBank: isBlockly && includeCurriculumInMix,
        topics: selectedMixTopics,
        blueprintId: mixBlueprintId,
        difficultyPreset: mixPreset,
        customDistribution: mixCustomDist,
        prioritizeWeakOrUnattempted: prioritizeWeak,
        attempts,
        seed: mixSeed,
      }),
    [
      selectedSubject,
      exams,
      selectedExamIds,
      isBlockly,
      includeCurriculumInMix,
      selectedMixTopics,
      mixBlueprintId,
      mixPreset,
      mixCustomDist,
      prioritizeWeak,
      attempts,
      mixSeed,
    ]
  );

  // ---------------- Tab 3: Auto Blueprint Reflex Generator ----------------
  const [genBlueprintId, setGenBlueprintId] = useState<BlueprintId>('preliminary');
  const [genPreset, setGenPreset] = useState<DifficultyPresetId>('standard');
  const [genCustomDist, setGenCustomDist] = useState<DifficultyDistribution>(
    HKICO_BLUEPRINTS.preliminary.presets.standard
  );
  const [genFocusMode, setGenFocusMode] = useState<'all' | 'weak' | 'chapters'>('all');
  const [genSelectedChapters, setGenSelectedChapters] = useState<BlocklyChapterId[]>([
    'ch1',
    'ch2',
    'ch3',
  ]);
  const [genMode, setGenMode] = useState<ExamMode>('practice');
  const [genSeed, setGenSeed] = useState<number>(() => Math.floor((Date.now() + 7919) % 1_000_000));

  useEffect(() => {
    const bp = HKICO_BLUEPRINTS[genBlueprintId];
    if (genPreset !== 'custom') {
      setGenCustomDist({ ...bp.presets[genPreset] });
    } else {
      setGenCustomDist((prev) => normalizeDifficultyDistribution(prev, bp.questionCount));
    }
  }, [genBlueprintId, genPreset]);

  const weakChapters = useMemo(() => inferWeakBlocklyChapters(attempts), [attempts]);

  const activeGenChapters = useMemo<BlocklyChapterId[] | undefined>(() => {
    if (genFocusMode === 'weak') {
      return weakChapters.length > 0 ? weakChapters : undefined;
    }
    if (genFocusMode === 'chapters') {
      return genSelectedChapters.length > 0 ? genSelectedChapters : undefined;
    }
    return undefined;
  }, [genFocusMode, weakChapters, genSelectedChapters]);

  const generatedPreview = useMemo(
    () =>
      generateBlocklyReflexExam({
        blueprintId: genBlueprintId,
        difficultyPreset: genPreset,
        customDistribution: genCustomDist,
        focusChapters: activeGenChapters,
        seed: genSeed,
      }),
    [genBlueprintId, genPreset, genCustomDist, activeGenChapters, genSeed]
  );

  // Helper to adjust custom difficulty sliders cleanly
  const adjustCustomDist = (
    setter: React.Dispatch<React.SetStateAction<DifficultyDistribution>>,
    setPresetFn: React.Dispatch<React.SetStateAction<DifficultyPresetId>>,
    total: number,
    key: keyof DifficultyDistribution,
    delta: number
  ) => {
    setPresetFn('custom');
    setter((prev) => {
      const nextVal = Math.max(0, Math.min(total, prev[key] + delta));
      const diff = nextVal - prev[key];
      if (diff === 0) return prev;
      const next = { ...prev, [key]: nextVal };
      const others = (['basic', 'intermediate', 'advanced'] as const).filter((k) => k !== key);
      let rem = -diff;
      for (const otherKey of others) {
        if (rem === 0) break;
        const candidate = Math.max(0, Math.min(total, next[otherKey] + rem));
        const applied = candidate - next[otherKey];
        next[otherKey] = candidate;
        rem -= applied;
      }
      return normalizeDifficultyDistribution(next, total);
    });
  };

  const handleLaunchChapterPractice = (chapterId: BlocklyChapterId) => {
    const chap = BLOCKLY_CURRICULUM_CHAPTERS.find((c) => c.id === chapterId);
    const qs = getQuestionsByBlocklyChapter(chapterId);
    if (!chap || qs.length === 0) return;
    onStartCustomExam({
      title: `Ôn tập Giáo án ${chap.title}`,
      mode: 'practice',
      questions: qs,
      scoringConfig: {
        correctPoints: 4,
        wrongPenalty: 1,
        basePoints: qs.length,
        roundType: 'national_final',
        maxScore: qs.length * 5,
        durationMinutes: 20,
      },
    });
  };

  const handleLaunchFullCurriculumBank = () => {
    const res = mixHkicoExam({
      subject: 'blockly',
      exams: [],
      selectedExamIds: [],
      includeCurriculumBank: true,
      blueprintId: 'national_final',
      difficultyPreset: 'standard',
      prioritizeWeakOrUnattempted: true,
      attempts,
      seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
    });
    const qs = res.questions.length > 0 ? res.questions : BLOCKLY_CURRICULUM_QUESTIONS.slice(0, 20);
    onStartCustomExam({
      title: 'Tổng ôn Giáo án Blockly 6 Chương (Chuẩn 20 câu PDF)',
      mode: 'practice',
      questions: qs,
      scoringConfig: res.scoringConfig,
    });
  };

  const handleLaunchChapterReflex = (chapterId: BlocklyChapterId) => {
    const chap = BLOCKLY_CURRICULUM_CHAPTERS.find((c) => c.id === chapterId);
    const res = generateBlocklyReflexExam({
      blueprintId: 'quick_reflex',
      difficultyPreset: 'standard',
      focusChapters: [chapterId],
      seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
      titleOverride: `Phản xạ nhanh · ${chap?.title ?? 'Blockly'}`,
    });
    onStartCustomExam({
      title: res.title,
      mode: 'practice',
      questions: res.questions,
      scoringConfig: res.scoringConfig,
      persistGenerated: true,
    });
  };

  const toggleMixExamId = (id: number) => {
    setSelectedExamIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleMixTopic = (topic: TopicCategory) => {
    setSelectedMixTopics((prev) =>
      prev.includes(topic) ? prev.filter((x) => x !== topic) : [...prev, topic]
    );
  };

  const toggleGenChapter = (chapterId: BlocklyChapterId) => {
    setGenSelectedChapters((prev) =>
      prev.includes(chapterId)
        ? prev.length > 1
          ? prev.filter((c) => c !== chapterId)
          : prev
        : [...prev, chapterId]
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Studio Header + Segmented Mode Switcher */}
      <section className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-blue-700">
              <Flame className="h-4 w-4" aria-hidden="true" />
              <span>Trung tâm Ôn luyện Hardcore · {subjectMeta.title}</span>
              <span aria-hidden="true" className="text-slate-300">·</span>
              <span className="text-slate-500">Hình cắt trực tiếp từ Giáo án TEKY 84 trang</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
              Ôn luyện Kiến thức, Trộn đề & Sinh đề phản xạ HKICO
            </h1>
            <p className="text-sm text-slate-600 leading-relaxed">
              Ôn chắc 6 chương kiến thức Blockly với hình khối lệnh cắt chuẩn từ giáo án, trộn đề theo đúng quy chuẩn Dễ – Trung bình – Khó của HKICO, hoặc tự động sinh đề mới liên tục để rèn phản xạ giải bài.
            </p>
          </div>

          <a
            href={BLOCKLY_CURRICULUM_PDF_URL}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 hover:border-slate-300 transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
          >
            <FileText className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Mở Giáo án Chuẩn Blockly (84 tr.)
            <ExternalLink className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          </a>
        </div>

        {/* Clean 3-Tab Segmented Switcher */}
        <div
          role="tablist"
          aria-label="Chế độ ôn luyện kiến thức"
          className="grid grid-cols-1 sm:grid-cols-3 gap-2 rounded-xl bg-slate-100/90 p-1.5 border border-slate-200/80"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'curriculum'}
            onClick={() => setSubTab('curriculum')}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'curriculum'
                ? 'bg-[#0B2545] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-950'
            }`}
          >
            <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
            Giáo trình 6 Chương Blockly
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'mixer'}
            onClick={() => setSubTab('mixer')}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'mixer'
                ? 'bg-[#0B2545] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-950'
            }`}
          >
            <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />
            Trộn đề chuẩn HKICO
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'generator'}
            onClick={() => setSubTab('generator')}
            className={`flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs sm:text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
              subTab === 'generator'
                ? 'bg-[#0B2545] text-white shadow-xs'
                : 'text-slate-700 hover:bg-white hover:text-slate-950'
            }`}
          >
            <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
            Tự động sinh đề phản xạ
          </button>
        </div>

        {!isBlockly && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-xs sm:text-sm text-amber-950">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>
                Tài liệu Giáo án 6 chương và bộ Tự động sinh đề phản xạ hiện được xây dựng ưu tiên cho môn <strong>Blockly</strong>. Với môn <strong>{subjectMeta.label}</strong>, em vẫn có thể dùng đầy đủ tính năng <strong>Trộn đề chuẩn HKICO</strong> ngay bây giờ.
              </span>
            </div>
            {canSwitchToBlockly && (
              <button
                type="button"
                onClick={() => onSelectSubject('blockly')}
                className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 whitespace-nowrap shrink-0 cursor-pointer self-start sm:self-auto"
              >
                Chuyển sang Blockly
              </button>
            )}
          </div>
        )}
      </section>

      {/* =====================================================================
          TAB 1: 6-CHAPTER BLOCKLY CURRICULUM (EXACT PDF SCREENSHOTS)
      ===================================================================== */}
      {subTab === 'curriculum' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: 6 Chapters Navigation (4 cols) */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="surface-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <h2 className="text-sm font-bold text-slate-900">6 Chương Giáo án Blockly</h2>
                <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
                  36 câu chuẩn PDF
                </span>
              </div>

              <div className="space-y-1.5">
                {BLOCKLY_CURRICULUM_CHAPTERS.map((chap) => {
                  const isActive = chap.id === activeChapter.id;
                  const count = getQuestionsByBlocklyChapter(chap.id).length;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => setActiveChapterId(chap.id)}
                      className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/90 text-slate-900'
                          : 'border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`font-mono font-bold tabular-nums ${
                            isActive ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          CHƯƠNG 0{chap.number} · {chap.pageRange}
                        </span>
                        <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                          {count} câu
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                        {chap.title.replace(/^Chương \d+:\s*/, '')}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-3">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-slate-900">Tổng ôn 6 Chương chuẩn 20 câu</h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Trích ngẫu nhiên 20 câu theo đúng khung 6 Dễ · 8 Trung bình · 6 Khó từ kho 36 câu hình cắt chuẩn tài liệu.
                </p>
              </div>
              <button
                type="button"
                disabled={!canSwitchToBlockly}
                onClick={handleLaunchFullCurriculumBank}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Luyện 20 câu Tổng ôn 6 Chương
              </button>
            </div>
          </aside>

          {/* Right: Active Chapter Interactive Stage (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <article className="surface-card rounded-2xl p-6 sm:p-7 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-100 pb-5">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="font-mono font-bold text-blue-700">
                      CHƯƠNG 0{activeChapter.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChapter.pageRange}</span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChapter.englishTitle}</span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 leading-tight">
                    {activeChapter.title}
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {activeChapter.summary}
                  </p>
                </div>

                <a
                  href={`${BLOCKLY_CURRICULUM_PDF_URL}#page=${activeChapter.pdfStartPage}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  Đọc PDF Tr. {activeChapter.pdfStartPage}
                </a>
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={!canSwitchToBlockly}
                  onClick={() => handleLaunchChapterPractice(activeChapter.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4.5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Luyện {activeChapterQuestions.length} câu Chương {activeChapter.number} (Hình chuẩn PDF)
                </button>
                <button
                  type="button"
                  disabled={!canSwitchToBlockly}
                  onClick={() => handleLaunchChapterReflex(activeChapter.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  Sinh 10 câu phản xạ Chương {activeChapter.number}
                </button>
              </div>

              {/* Core Takeaways */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-4.5 space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  Trọng tâm kiến thức & bẫy đề HKICO
                </h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {activeChapter.keyTakeaways.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                      <span className="mt-1 inline-flex h-5 w-5 items-center justify-center rounded-md bg-blue-100 font-mono text-[11px] font-bold text-blue-800 shrink-0">
                        {idx + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Cropped Authentic Block Diagrams from PDF */}
              <div className="space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Hình khối lệnh mẫu trích trực tiếp từ Giáo án ({activeChapter.figures.length} hình)
                  </h3>
                  <span className="text-xs text-slate-500">Bấm vào từng hình để phóng to</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeChapter.figures.map((fig) => (
                    <div
                      key={fig.id}
                      className="rounded-xl border border-slate-200/90 bg-white overflow-hidden flex flex-col justify-between"
                    >
                      <button
                        type="button"
                        onClick={() => setZoomedFigure(fig)}
                        className="group relative w-full bg-slate-50/70 p-4 flex items-center justify-center min-h-[145px] border-b border-slate-100 cursor-zoom-in"
                      >
                        <img
                          src={fig.imageUrl}
                          alt={fig.title}
                          loading="lazy"
                          referrerPolicy="no-referrer"
                          className="max-h-36 w-auto max-w-full object-contain rounded"
                        />
                        <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-blue-300 group-hover:text-blue-700">
                          <Maximize2 className="h-3 w-3" aria-hidden="true" />
                          Phóng to
                        </span>
                      </button>
                      <div className="p-3.5 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug">
                            {fig.title}
                          </h4>
                          <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                            Tr. {fig.pdfPage}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{fig.caption}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 2: HARDCORE HKICO EXAM MIXER
      ===================================================================== */}
      {subTab === 'mixer' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Configuration Column (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            {/* Step 1: Blueprint Standard */}
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  1. Chọn khung đề chuẩn HKICO
                </h2>
                <span className="text-xs font-medium text-slate-500">
                  Môn {subjectMeta.label}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(['preliminary', 'national_final', 'quick_reflex'] as BlueprintId[]).map(
                  (bpId) => {
                    const bp = HKICO_BLUEPRINTS[bpId];
                    const selected = mixBlueprintId === bpId;
                    return (
                      <button
                        key={bpId}
                        type="button"
                        onClick={() => setMixBlueprintId(bpId)}
                        className={`rounded-xl border-2 p-3.5 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50/75 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs sm:text-sm font-bold text-slate-900">
                          {bp.shortLabel}
                        </div>
                        <div className="mt-1 font-mono text-xs text-slate-600 tabular-nums">
                          {bp.durationMinutes} phút · +{bp.correctPoints}/-{bp.wrongPenalty} ({bp.maxScore}đ)
                        </div>
                      </button>
                    );
                  }
                )}
              </div>
            </section>

            {/* Step 2: Difficulty Preset & Custom Distribution */}
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sliders className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  2. Tỷ lệ độ khó Dễ – Trung bình – Khó
                </h2>
                <span className="font-mono text-xs font-semibold text-slate-600 tabular-nums">
                  Tổng: {HKICO_BLUEPRINTS[mixBlueprintId].questionCount} câu
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['standard', 'final_boost', 'hardcore'] as const).map((presetKey) => {
                  const meta = DIFFICULTY_PRESET_LABELS[presetKey];
                  const dist = HKICO_BLUEPRINTS[mixBlueprintId].presets[presetKey];
                  const active = mixPreset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => setMixPreset(presetKey)}
                      className={`rounded-xl border px-3.5 py-3 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50/80 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{meta.label}</div>
                      <div className="mt-1 font-mono text-[11px] font-semibold text-slate-600 tabular-nums">
                        {dist.basic} Dễ · {dist.intermediate} TB · {dist.advanced} Khó
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Fine-tune steppers */}
              <div className="grid grid-cols-3 gap-3 pt-1">
                {(
                  [
                    { key: 'basic', label: 'Mức Dễ', color: 'text-emerald-700' },
                    { key: 'intermediate', label: 'Trung bình', color: 'text-amber-700' },
                    { key: 'advanced', label: 'Mức Khó', color: 'text-rose-700' },
                  ] as const
                ).map((tier) => (
                  <div
                    key={tier.key}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-3 flex flex-col items-center gap-2"
                  >
                    <span className={`text-xs font-bold ${tier.color}`}>{tier.label}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Giảm số câu ${tier.label}`}
                        onClick={() =>
                          adjustCustomDist(
                            setMixCustomDist,
                            setMixPreset,
                            HKICO_BLUEPRINTS[mixBlueprintId].questionCount,
                            tier.key,
                            -1
                          )
                        }
                        className="h-7 w-7 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-7 text-center font-mono text-base font-extrabold text-slate-900 tabular-nums">
                        {mixedPreview.targetDistribution[tier.key]}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng số câu ${tier.label}`}
                        onClick={() =>
                          adjustCustomDist(
                            setMixCustomDist,
                            setMixPreset,
                            HKICO_BLUEPRINTS[mixBlueprintId].questionCount,
                            tier.key,
                            1
                          )
                        }
                        className="h-7 w-7 rounded-lg border border-slate-300 bg-white text-sm font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Step 3: Source Banks & Topics */}
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm sm:text-base font-bold text-slate-900">
                  3. Chọn nguồn đề & chuyên đề cần trộn
                </h2>
                <div className="flex items-center gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => setSelectedExamIds(subjectExams.map((e) => e.id))}
                    className="font-semibold text-blue-700 hover:underline cursor-pointer"
                  >
                    Chọn tất cả ({subjectExams.length})
                  </button>
                  <span aria-hidden="true" className="text-slate-300">·</span>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedExamIds(
                        subjectExams
                          .filter((e) => e.roundType === 'national_final')
                          .map((e) => e.id)
                      )
                    }
                    className="font-semibold text-slate-600 hover:text-slate-900 hover:underline cursor-pointer"
                  >
                    Chỉ Chung kết
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {subjectExams.map((exam) => {
                  const checked = selectedExamIds.includes(exam.id);
                  return (
                    <button
                      key={exam.id}
                      type="button"
                      onClick={() => toggleMixExamId(exam.id)}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                        checked
                          ? 'border-blue-500 bg-blue-50/70 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      <span className="truncate font-semibold">{exam.title}</span>
                      <span className="inline-flex items-center gap-1.5 shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                        {exam.questionCount}c
                        <span
                          className={`inline-flex h-4 w-4 items-center justify-center rounded border ${
                            checked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {isBlockly && (
                <label className="flex items-start gap-3 rounded-xl border border-blue-200/90 bg-blue-50/50 p-3.5 text-xs sm:text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCurriculumInMix}
                    onChange={(e) => setIncludeCurriculumInMix(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-slate-800 leading-snug">
                    <strong>Trộn kèm Kho 36 câu Giáo án Blockly (Hình cắt chuẩn PDF)</strong> — tăng cường câu hỏi bám sát 6 chương tài liệu học.
                  </span>
                </label>
              )}

              <div className="space-y-2 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Lọc chuyên đề (bỏ trống = trộn đều mọi chuyên đề)
                  </span>
                  {selectedMixTopics.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setSelectedMixTopics([])}
                      className="font-semibold text-blue-700 hover:underline cursor-pointer"
                    >
                      Xóa lọc ({selectedMixTopics.length})
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {ALL_TOPICS.map((topic) => {
                    const active = selectedMixTopics.includes(topic);
                    return (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => toggleMixTopic(topic)}
                        className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-blue-600 bg-blue-600 text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {getTopicLabelForSubject(topic, selectedSubject)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs sm:text-sm text-slate-700 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={prioritizeWeak}
                  onChange={(e) => setPrioritizeWeak(e.target.checked)}
                  className="h-4 w-4 rounded border-slate-300 text-blue-700"
                />
                <span>Ưu tiên câu em từng làm sai hoặc chưa từng thử sức</span>
              </label>
            </section>
          </div>

          {/* Right Live Blueprint Summary & Launch (5 cols) */}
          <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <div className="space-y-1">
                <span className="font-mono text-xs font-bold text-blue-700">
                  MÃ TRỘN #{mixSeed}
                </span>
                <h2 className="text-lg font-extrabold text-slate-900">
                  {mixedPreview.title}
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {mixedPreview.blueprint.description}
                </p>
              </div>

              {/* Proportional Difficulty Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Phân bổ thực tế ({mixedPreview.questions.length} câu)</span>
                  <span className="font-mono tabular-nums text-slate-500">
                    Kho lọc: {mixedPreview.poolCounts.total} câu
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden flex">
                  {mixedPreview.questions.length > 0 && (
                    <>
                      <div
                        className="h-full bg-emerald-500"
                        style={{
                          width: `${(mixedPreview.achievedDistribution.basic / mixedPreview.questions.length) * 100}%`,
                        }}
                      />
                      <div
                        className="h-full bg-amber-500"
                        style={{
                          width: `${(mixedPreview.achievedDistribution.intermediate / mixedPreview.questions.length) * 100}%`,
                        }}
                      />
                      <div
                        className="h-full bg-rose-600"
                        style={{
                          width: `${(mixedPreview.achievedDistribution.advanced / mixedPreview.questions.length) * 100}%`,
                        }}
                      />
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-emerald-800">Dễ</div>
                    <div className="text-sm font-extrabold text-emerald-900">
                      {mixedPreview.achievedDistribution.basic} câu
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-amber-800">Trung bình</div>
                    <div className="text-sm font-extrabold text-amber-900">
                      {mixedPreview.achievedDistribution.intermediate} câu
                    </div>
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-rose-800">Khó</div>
                    <div className="text-sm font-extrabold text-rose-900">
                      {mixedPreview.achievedDistribution.advanced} câu
                    </div>
                  </div>
                </div>
              </div>

              {mixedPreview.shortfallNotice && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950 leading-relaxed">
                  {mixedPreview.shortfallNotice}
                </div>
              )}

              {/* Exam Mode Selector */}
              <div className="space-y-2 border-t border-slate-100 pt-4">
                <span className="text-xs font-bold text-slate-700 block">Chế độ làm bài</span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setMixMode('mock')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mixMode === 'mock'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    Thi thử ({mixedPreview.scoringConfig.durationMinutes}p)
                  </button>
                  <button
                    type="button"
                    onClick={() => setMixMode('practice')}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                      mixMode === 'practice'
                        ? 'border-blue-600 bg-blue-600 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    Ôn luyện từng câu
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={mixedPreview.questions.length === 0}
                  onClick={() =>
                    onStartCustomExam({
                      title: mixedPreview.title,
                      mode: mixMode,
                      questions: mixedPreview.questions,
                      scoringConfig: mixedPreview.scoringConfig,
                    })
                  }
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-40 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Bắt đầu làm Đề trộn ({mixedPreview.questions.length} câu)
                </button>
                <button
                  type="button"
                  onClick={() => setMixSeed((s) => (s + 137 + Math.floor(Math.random() * 900)) % 999999)}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Xáo trộn lại tổ hợp câu hỏi khác
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* =====================================================================
          TAB 3: AUTO BLUEPRINT REFLEX EXAM GENERATOR (BLOCKLY)
      ===================================================================== */}
      {subTab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Generator Controls (6 cols) */}
          <div className="lg:col-span-6 space-y-5">
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  1. Khung đề & Cường độ sinh tự động
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Động cơ sinh đề tự tạo số liệu, chuỗi, danh sách, điều kiện và góc vẽ Turtle mới theo 18 dạng toán cốt lõi của 6 chương Blockly HKICO (100% kiểm chứng đáp án tự động).
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {(['quick_reflex', 'preliminary', 'national_final'] as BlueprintId[]).map(
                  (bpId) => {
                    const bp = HKICO_BLUEPRINTS[bpId];
                    const selected = genBlueprintId === bpId;
                    return (
                      <button
                        key={bpId}
                        type="button"
                        onClick={() => setGenBlueprintId(bpId)}
                        className={`rounded-xl border-2 p-3 text-left transition-colors cursor-pointer ${
                          selected
                            ? 'border-blue-600 bg-blue-50/75 text-slate-900'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                        }`}
                      >
                        <div className="text-xs font-bold text-slate-900">{bp.shortLabel}</div>
                        <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
                          {bp.durationMinutes}p · {bp.maxScore}đ
                        </div>
                      </button>
                    );
                  }
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {(['standard', 'final_boost', 'hardcore'] as const).map((presetKey) => {
                  const meta = DIFFICULTY_PRESET_LABELS[presetKey];
                  const dist = HKICO_BLUEPRINTS[genBlueprintId].presets[presetKey];
                  const active = genPreset === presetKey;
                  return (
                    <button
                      key={presetKey}
                      type="button"
                      onClick={() => setGenPreset(presetKey)}
                      className={`rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                        active
                          ? 'border-blue-600 bg-blue-50/80 text-slate-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="text-xs font-bold text-slate-900">{meta.label}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-slate-600 tabular-nums">
                        {dist.basic}D · {dist.intermediate}TB · {dist.advanced}K
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Fine-tune steppers */}
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    { key: 'basic', label: 'Dễ', color: 'text-emerald-700' },
                    { key: 'intermediate', label: 'Trung bình', color: 'text-amber-700' },
                    { key: 'advanced', label: 'Khó', color: 'text-rose-700' },
                  ] as const
                ).map((tier) => (
                  <div
                    key={tier.key}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/70 p-2.5 flex flex-col items-center gap-1.5"
                  >
                    <span className={`text-xs font-bold ${tier.color}`}>{tier.label}</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label={`Giảm câu sinh ${tier.label}`}
                        onClick={() =>
                          adjustCustomDist(
                            setGenCustomDist,
                            setGenPreset,
                            HKICO_BLUEPRINTS[genBlueprintId].questionCount,
                            tier.key,
                            -1
                          )
                        }
                        className="h-6 w-6 rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-6 text-center font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                        {generatedPreview.distribution[tier.key]}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng câu sinh ${tier.label}`}
                        onClick={() =>
                          adjustCustomDist(
                            setGenCustomDist,
                            setGenPreset,
                            HKICO_BLUEPRINTS[genBlueprintId].questionCount,
                            tier.key,
                            1
                          )
                        }
                        className="h-6 w-6 rounded-md border border-slate-300 bg-white text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            {/* Focus Chapter Strategy */}
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-700" aria-hidden="true" />
                2. Trọng tâm kiến thức cần rèn phản xạ
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setGenFocusMode('all')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition-colors cursor-pointer ${
                    genFocusMode === 'all'
                      ? 'border-blue-600 bg-blue-50/80 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Đủ 6 Chương (Chuẩn đề)
                </button>
                <button
                  type="button"
                  onClick={() => setGenFocusMode('weak')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition-colors cursor-pointer ${
                    genFocusMode === 'weak'
                      ? 'border-blue-600 bg-blue-50/80 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Bám sát điểm yếu của em
                </button>
                <button
                  type="button"
                  onClick={() => setGenFocusMode('chapters')}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-semibold text-left transition-colors cursor-pointer ${
                    genFocusMode === 'chapters'
                      ? 'border-blue-600 bg-blue-50/80 text-blue-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Chọn chương cụ thể
                </button>
              </div>

              {genFocusMode === 'weak' && (
                <p className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs text-slate-600 leading-relaxed">
                  {weakChapters.length > 0
                    ? `Hệ thống phát hiện em nên tăng cường va chạm ở: ${weakChapters
                        .map((id) => `Chương ${id.replace('ch', '')}`)
                        .join(', ')} dựa trên lịch sử các bài đã nộp.`
                    : 'Em chưa có lịch sử lỗi sai Blockly — hệ thống sẽ sinh đều trên toàn bộ 6 chương để kiểm tra phản xạ.'}
                </p>
              )}

              {genFocusMode === 'chapters' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {BLOCKLY_CURRICULUM_CHAPTERS.map((chap) => {
                    const checked = genSelectedChapters.includes(chap.id);
                    return (
                      <button
                        key={chap.id}
                        type="button"
                        onClick={() => toggleGenChapter(chap.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors cursor-pointer ${
                          checked
                            ? 'border-blue-600 bg-blue-50/80 text-slate-900 font-semibold'
                            : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                        }`}
                      >
                        <span className="truncate">
                          Ch.{chap.number}: {chap.title.replace(/^Chương \d+:\s*/, '')}
                        </span>
                        <span
                          className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                            checked
                              ? 'border-blue-600 bg-blue-600 text-white'
                              : 'border-slate-300 bg-white'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" aria-hidden="true" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Exam Mode */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setGenMode('practice')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    genMode === 'practice'
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  Luyện phản xạ (Giải thích ngay)
                </button>
                <button
                  type="button"
                  onClick={() => setGenMode('mock')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer ${
                    genMode === 'mock'
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                  Thi thử tính giờ ({generatedPreview.scoringConfig.durationMinutes}p)
                </button>
              </div>
            </section>
          </div>

          {/* Right Live Generated Exam Preview & Launch (6 cols) */}
          <div className="lg:col-span-6 space-y-4">
            <div className="surface-card rounded-2xl p-6 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="font-mono text-xs font-bold text-blue-700">
                    ĐỀ SINH MỚI · SEED #{genSeed}
                  </span>
                  <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {generatedPreview.title}
                  </h2>
                  <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                    {generatedPreview.distribution.basic} Dễ ·{' '}
                    {generatedPreview.distribution.intermediate} Trung bình ·{' '}
                    {generatedPreview.distribution.advanced} Khó · Tối đa{' '}
                    {generatedPreview.scoringConfig.maxScore}đ
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    setGenSeed((s) => (s + 431 + Math.floor(Math.random() * 9000)) % 999999)
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Sinh bộ số liệu mới
                </button>
              </div>

              {/* Sample Preview of first 2 dynamically generated questions */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-slate-700">
                  Xem trước câu hỏi vừa sinh tự động (mỗi lần bấm sẽ ra bộ số liệu mới):
                </div>
                {generatedPreview.questions.slice(0, 2).map((q) => (
                  <div
                    key={q.id}
                    className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        Câu {q.number} · {getTopicLabelForSubject(q.topic, 'blockly')}
                      </span>
                      <span className="font-mono text-[11px] font-semibold text-slate-500">
                        {q.difficulty === 'basic'
                          ? 'Dễ'
                          : q.difficulty === 'intermediate'
                          ? 'Trung bình'
                          : 'Khó'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                      {q.prompt}
                    </p>
                    {q.visual && <QuestionVisualRenderer visual={q.visual} />}
                  </div>
                ))}
              </div>

              <button
                type="button"
                disabled={!canSwitchToBlockly}
                onClick={() =>
                  onStartCustomExam({
                    title: generatedPreview.title,
                    mode: genMode,
                    questions: generatedPreview.questions,
                    scoringConfig: generatedPreview.scoringConfig,
                    persistGenerated: true,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-45 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Bắt đầu làm Đề sinh phản xạ ({generatedPreview.questions.length} câu)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Fullscreen Figure Lightbox for Chapter Reference Screenshots */}
      {zoomedFigure && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Phóng to hình ${zoomedFigure.title}`}
          onClick={() => setZoomedFigure(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 sm:p-8"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-4xl w-full max-h-[90vh] flex flex-col rounded-2xl bg-white shadow-2xl overflow-hidden border border-slate-200"
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 px-5 py-3.5 bg-slate-50">
              <div>
                <h3 className="text-sm font-bold text-slate-900">{zoomedFigure.title}</h3>
                <p className="text-xs text-slate-500">
                  Giáo án Chuẩn Blockly HKICO · Trang {zoomedFigure.pdfPage}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setZoomedFigure(null)}
                aria-label="Đóng cửa sổ phóng to"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-200/70 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-6 flex flex-col items-center justify-center gap-4 bg-slate-100/70">
              <img
                src={zoomedFigure.imageUrl}
                alt={zoomedFigure.title}
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[68vh] w-auto object-contain rounded-xl bg-white border border-slate-200 p-3 shadow-sm"
              />
              <p className="text-xs sm:text-sm text-slate-700 text-center max-w-2xl">
                {zoomedFigure.caption}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
