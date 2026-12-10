import React, { Suspense, lazy, useEffect, useMemo, useRef, useState } from 'react';
import {
  BookMarked,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  FileText,
  Flame,
  Image as ImageIcon,
  Layers,
  Lock,
  Maximize2,
  Play,
  Presentation,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldCheck,
  Shuffle,
  Sliders,
  Sparkles,
  Target,
  X,
  Zap,
} from 'lucide-react';
import { CurriculumFigureNote } from '../data/blocklyCurriculum';
import { SUBJECT_CURRICULUM_BUNDLES } from '../data/curriculumLibrary';
import {
  AiLearningRoadmap,
  AppNotificationItem,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  getTopicLabelForSubject,
  ProvisionedStudentAccount,
  Question,
  SUBJECT_INFO,
  TeacherKnowledgeResource,
  TopicCategory,
  UserRole,
} from '../types/exam';
import type {
  StudyDocAccessDecision,
  StudyDocPassPlanId,
} from '../utils/studyDocAccess';
import type { StudentAccessPolicy } from '../utils/accessPolicy';
import {
  BlueprintId,
  CustomExamScoringConfig,
  DIFFICULTY_PRESET_LABELS,
  DifficultyDistribution,
  DifficultyPresetId,
  HKICO_BLUEPRINTS,
  mixHkicoExam,
  normalizeDifficultyDistribution,
} from '../utils/examMixerAndGenerator';
import {
  generateSubjectReflexExam,
  ReflexSourceMode,
} from '../utils/subjectReflexGenerators';
import { analyzeTopicPerformance, filterAttemptsBySubject } from '../utils/scoring';
import { buildSpacedReviewSummary } from '../utils/spacedReview';
import { buildChapterJourneyNodes } from '../utils/studentJourney';
import { QuestionVisualRenderer } from './BlockVisual';
const CodingPracticeLab = lazy(() => import('./CodingPracticeLab'));
import { LessonSlideStudio } from './LessonSlideStudio';
import { ResilientImage } from './ResilientImage';
import {
  RoadmapLaunchTarget,
  TeacherKnowledgeRoadmapPanel,
} from './TeacherKnowledgeRoadmapPanel';

export type KnowledgeSubTab =
  | 'slides'
  | 'code_lab'
  | 'mistakes'
  | 'curriculum'
  | 'library'
  | 'mixer'
  | 'generator'
  | 'resources_roadmap';

export interface CustomExamLaunchPayload {
  title: string;
  mode: ExamMode;
  questions: Question[];
  scoringConfig: CustomExamScoringConfig;
  persistGenerated?: boolean;
}

interface KnowledgeTrainingViewProps {
  role: UserRole;
  currentUid: string;
  actorId: string;
  actorName: string;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  classes: ClassGroup[];
  studentAccounts: ProvisionedStudentAccount[];
  knowledgeResources: TeacherKnowledgeResource[];
  learningRoadmaps: AiLearningRoadmap[];
  roadmapLaunchTarget?: RoadmapLaunchTarget | null;
  onClearRoadmapLaunchTarget?: () => void;
  onSelectSubject: (subject: CourseSubject) => void;
  onStartCustomExam: (payload: CustomExamLaunchPayload) => void;
  onDrillMistakes?: (questionIds: string[], label: string) => void;
  onSubmitCodeToCloud?: (payload: {
    exerciseId: string;
    exerciseTitle: string;
    subject: CourseSubject;
    codeSnapshot: string;
    passed: boolean;
    passedChecks: number;
    totalChecks: number;
  }) => Promise<boolean> | boolean;
  questionsMap?: Map<string, Question>;
  initialSubTab?: KnowledgeSubTab;
  isGuest?: boolean;
  guestLessonsRemaining?: number;
  openedCurriculumLessons?: string[];
  onOpenCurriculumLesson?: (lessonKey: string) => boolean;
  onOpenStudyDoc?: (url: string, title: string, page?: number, subject?: CourseSubject) => void;
  getCommonDocAccess?: (subject: CourseSubject) => StudyDocAccessDecision;
  onNotify?: (notif: Omit<AppNotificationItem, 'id'>) => void;
  onRefreshData?: () => void;
  accessPolicy?: StudentAccessPolicy;
  viewerIdentity?: {
    displayName?: string;
    studentCode?: string;
    email?: string;
  };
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
  role,
  currentUid,
  actorId,
  actorName,
  selectedSubject,
  allowedSubjects,
  exams,
  attempts,
  classes,
  studentAccounts,
  knowledgeResources,
  learningRoadmaps,
  roadmapLaunchTarget,
  onClearRoadmapLaunchTarget,
  onSelectSubject,
  onStartCustomExam,
  onDrillMistakes,
  onSubmitCodeToCloud,
  questionsMap,
  initialSubTab = 'slides',
  isGuest = false,
  onOpenCurriculumLesson,
  onOpenStudyDoc,
  getCommonDocAccess,
  onNotify,
  onRefreshData,
  accessPolicy,
  viewerIdentity,
}) => {
  const subjectMeta = SUBJECT_INFO[selectedSubject];
  const bundle = SUBJECT_CURRICULUM_BUNDLES[selectedSubject];
  const isStaff = role === 'superadmin' || role === 'teacher';

  const [subTab, setSubTab] = useState<KnowledgeSubTab>(initialSubTab);
  const [labChapterId, setLabChapterId] = useState<string | null>(null);

  // Sync subTab when launched externally (e.g. "Lộ trình AI" button in AdminView or Home quick link)
  useEffect(() => {
    if (roadmapLaunchTarget) {
      setSubTab('resources_roadmap');
    }
  }, [roadmapLaunchTarget]);

  useEffect(() => {
    if (initialSubTab) {
      setSubTab(initialSubTab);
    }
  }, [initialSubTab]);

  const spacedReview = useMemo(
    () =>
      buildSpacedReviewSummary({
        attempts: filterAttemptsBySubject(attempts, selectedSubject),
      }),
    [attempts, selectedSubject]
  );

  const wrongQuestionEntries = useMemo(() => {
    const subjectAttempts = filterAttemptsBySubject(attempts, selectedSubject);
    const map = new Map<
      string,
      { questionId: string; wrongCount: number; lastAnsweredAt: string }
    >();
    for (const att of subjectAttempts) {
      for (const ans of att.answers ?? []) {
        if (ans.isCorrect || ans.isSkipped || !ans.questionId) continue;
        const prev = map.get(ans.questionId);
        map.set(ans.questionId, {
          questionId: ans.questionId,
          wrongCount: (prev?.wrongCount ?? 0) + 1,
          lastAnsweredAt:
            !prev || att.completedAt > prev.lastAnsweredAt ? att.completedAt : prev.lastAnsweredAt,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => b.wrongCount - a.wrongCount);
  }, [attempts, selectedSubject]);

  // ---------------- Tab 1: Unified Multi-Subject Curriculum ----------------
  const [activeChapterId, setActiveChapterId] = useState<string>(
    bundle.chapters[0]?.id ?? 'ch1'
  );
  const [zoomedFigure, setZoomedFigure] = useState<CurriculumFigureNote | null>(null);
  const [guestLessonNotice, setGuestLessonNotice] = useState<string | null>(null);
  const [curriculumSearch, setCurriculumSearch] = useState('');
  const [showChapterNotes, setShowChapterNotes] = useState(false);
  const [expandedFigureCaptions, setExpandedFigureCaptions] = useState<Record<string, boolean>>({});

  useEffect(() => {
    setActiveChapterId(bundle.chapters[0]?.id ?? 'ch1');
    setGuestLessonNotice(null);
    setCurriculumSearch('');
    setShowChapterNotes(false);
    setExpandedFigureCaptions({});
  }, [selectedSubject, bundle.chapters]);

  useEffect(() => {
    setShowChapterNotes(false);
    setExpandedFigureCaptions({});
  }, [activeChapterId]);

  const filteredCurriculumChapters = useMemo(() => {
    const q = curriculumSearch.trim().toLowerCase();
    if (!q) return bundle.chapters;
    return bundle.chapters.filter((chap) => {
      const hay = `${chap.title} ${chap.summary ?? ''} ${chap.pageRange ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [bundle.chapters, curriculumSearch]);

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
      bundle.chapters.find((c) => c.id === activeChapterId) ?? bundle.chapters[0],
    [bundle.chapters, activeChapterId]
  );

  const chapterJourneyNodes = useMemo(
    () =>
      buildChapterJourneyNodes({
        chapters: bundle.chapters,
        chapterQuestionsMap: bundle.chapterQuestionsMap,
        attempts,
      }),
    [bundle.chapters, bundle.chapterQuestionsMap, attempts]
  );
  const chapterJourneyMap = useMemo(
    () => new Map(chapterJourneyNodes.map((n) => [n.chapterId, n])),
    [chapterJourneyNodes]
  );
  const masteredChapterCount = useMemo(
    () => chapterJourneyNodes.filter((n) => n.status === 'mastered').length,
    [chapterJourneyNodes]
  );

  const activeChapterQuestions = useMemo(
    () => (activeChapter ? bundle.chapterQuestionsMap[activeChapter.id] ?? [] : []),
    [bundle.chapterQuestionsMap, activeChapter]
  );

  const totalCurriculumQuestions = useMemo(() => {
    const ids = new Set<string>();
    for (const qs of Object.values(bundle.chapterQuestionsMap)) {
      for (const q of qs) ids.add(q.id);
    }
    return ids.size;
  }, [bundle.chapterQuestionsMap]);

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

  const hasExtraCurriculumBank = bundle.extraQuestions.length > 0;

  const mixedPreview = useMemo(
    () =>
      mixHkicoExam({
        subject: selectedSubject,
        exams,
        selectedExamIds,
        includeCurriculumBank: hasExtraCurriculumBank && includeCurriculumInMix,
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
      hasExtraCurriculumBank,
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

  // ---------------- Tab 3: Multi-Subject Authentic Reflex Generator ----------------
  const [genBlueprintId, setGenBlueprintId] = useState<BlueprintId>('preliminary');
  const [genPreset, setGenPreset] = useState<DifficultyPresetId>('standard');
  const [genCustomDist, setGenCustomDist] = useState<DifficultyDistribution>(
    HKICO_BLUEPRINTS.preliminary.presets.standard
  );
  const [genSourceMode, setGenSourceMode] =
    useState<ReflexSourceMode>('real_images_only');
  const [genFocusMode, setGenFocusMode] = useState<'all' | 'weak' | 'chapters'>('all');
  const [genSelectedChapterIds, setGenSelectedChapterIds] = useState<string[]>(() =>
    bundle.chapters.slice(0, 3).map((c) => c.id)
  );
  const [genMode, setGenMode] = useState<ExamMode>('practice');
  const [genSeed, setGenSeed] = useState<number>(() =>
    Math.floor((Date.now() + 7919) % 1_000_000)
  );

  useEffect(() => {
    setGenSelectedChapterIds(bundle.chapters.slice(0, 3).map((c) => c.id));
  }, [selectedSubject, bundle.chapters]);

  useEffect(() => {
    const bp = HKICO_BLUEPRINTS[genBlueprintId];
    if (genPreset !== 'custom') {
      setGenCustomDist({ ...bp.presets[genPreset] });
    } else {
      setGenCustomDist((prev) => normalizeDifficultyDistribution(prev, bp.questionCount));
    }
  }, [genBlueprintId, genPreset]);

  const weakSubjectTopics = useMemo<TopicCategory[]>(() => {
    const subAttempts = filterAttemptsBySubject(attempts, selectedSubject);
    return analyzeTopicPerformance(subAttempts)
      .filter((tp) => tp.totalAttempted > 0 && (tp.accuracyPercent < 80 || tp.wrongCount > 0))
      .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.wrongCount - a.wrongCount)
      .slice(0, 3)
      .map((tp) => tp.topic);
  }, [attempts, selectedSubject]);

  const activeGenTopics = useMemo<TopicCategory[] | undefined>(() => {
    if (genFocusMode === 'weak') {
      return weakSubjectTopics.length > 0 ? weakSubjectTopics : undefined;
    }
    if (genFocusMode === 'chapters') {
      const topics = new Set<TopicCategory>();
      for (const chap of bundle.chapters) {
        if (genSelectedChapterIds.includes(chap.id)) {
          for (const t of chap.topics) topics.add(t);
        }
      }
      return topics.size > 0 ? Array.from(topics) : undefined;
    }
    return undefined;
  }, [genFocusMode, weakSubjectTopics, bundle.chapters, genSelectedChapterIds]);

  const generatedPreview = useMemo(
    () =>
      generateSubjectReflexExam({
        subject: selectedSubject,
        blueprintId: genBlueprintId,
        difficultyPreset: genPreset,
        customDistribution: genCustomDist,
        focusTopics: activeGenTopics,
        sourceMode: genSourceMode,
        officialExams: exams,
        curriculumQuestions: bundle.extraQuestions,
        attempts,
        seed: genSeed,
      }),
    [
      selectedSubject,
      genBlueprintId,
      genPreset,
      genCustomDist,
      activeGenTopics,
      genSourceMode,
      exams,
      attempts,
      genSeed,
    ]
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
      const others = (['basic', 'intermediate', 'advanced'] as const).filter(
        (k) => k !== key
      );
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

  const tryConsumeGuestChapter = (chapterId: string): boolean => {
    if (!isGuest || !onOpenCurriculumLesson) return true;
    const key = `${selectedSubject}_${chapterId}`;
    const ok = onOpenCurriculumLesson(key);
    if (!ok) {
      setGuestLessonNotice(
        'Vui lòng đăng nhập tài khoản học sinh để mở toàn bộ các chương!'
      );
      return false;
    }
    setGuestLessonNotice(null);
    return true;
  };

  const handleSelectChapter = (chapterId: string) => {
    if (!tryConsumeGuestChapter(chapterId)) return;
    setActiveChapterId(chapterId);
  };

  const handleLaunchChapterPractice = (chapterId: string) => {
    if (!tryConsumeGuestChapter(chapterId)) return;
    const chap = bundle.chapters.find((c) => c.id === chapterId);
    const qs = bundle.chapterQuestionsMap[chapterId] ?? [];
    if (!chap || qs.length === 0) return;
    onStartCustomExam({
      title: `Ôn tập ${subjectMeta.label} · ${chap.title}`,
      mode: 'practice',
      questions: qs,
      scoringConfig: {
        correctPoints: 4,
        wrongPenalty: 1,
        basePoints: qs.length,
        roundType: 'national_final',
        maxScore: qs.length * 5,
        durationMinutes: Math.max(15, qs.length * 2),
      },
    });
  };

  const handleLaunchFullCurriculumBank = () => {
    const res = mixHkicoExam({
      subject: selectedSubject,
      exams,
      selectedExamIds: subjectExams.map((e) => e.id),
      includeCurriculumBank: hasExtraCurriculumBank,
      blueprintId: 'national_final',
      difficultyPreset: 'standard',
      prioritizeWeakOrUnattempted: true,
      attempts,
      seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
    });
    if (res.questions.length === 0) return;
    onStartCustomExam({
      title: `Tổng ôn ${subjectMeta.label} · ${bundle.chapters.length} Chuyên đề (20 câu hình thật)`,
      mode: 'practice',
      questions: res.questions,
      scoringConfig: res.scoringConfig,
    });
  };

  const handleLaunchChapterReflex = (chapterId: string) => {
    if (!tryConsumeGuestChapter(chapterId)) return;
    const chap = bundle.chapters.find((c) => c.id === chapterId);
    const res = generateSubjectReflexExam({
      subject: selectedSubject,
      blueprintId: 'quick_reflex',
      difficultyPreset: 'standard',
      focusTopics: chap?.topics,
      sourceMode: 'real_images_only',
      officialExams: exams,
      curriculumQuestions: bundle.extraQuestions,
      attempts,
      seed: Math.floor((Date.now() ^ (Math.random() * 1e9)) >>> 0),
      titleOverride: `Phản xạ nhanh · ${chap?.title ?? subjectMeta.label}`,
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

  const toggleGenChapter = (chapterId: string) => {
    setGenSelectedChapterIds((prev) =>
      prev.includes(chapterId)
        ? prev.length > 1
          ? prev.filter((c) => c !== chapterId)
          : prev
        : [...prev, chapterId]
    );
  };

  const roadmapBadgeCount = learningRoadmaps.length;
  const trainingTabsRef = useRef<HTMLDivElement | null>(null);
  const scrollTrainingTabs = (dir: -1 | 1) => {
    trainingTabsRef.current?.scrollBy({ left: dir * 200, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 py-5 space-y-5">
      {/* Compact Header + Subject Switcher + Scrollable 5-Tab Bar */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
              Ôn tập {subjectMeta.label}
            </h1>
            <span className="inline-flex items-center gap-1 rounded-md border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-xs font-bold text-sky-800">
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              {subjectMeta.gradeRange}
            </span>
          </div>

          {/* Multi-Subject Switcher (if user has access to > 1 subject) */}
          {allowedSubjects.length > 1 && (
            <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shrink-0">
              {allowedSubjects.map((subj) => {
                const active = subj === selectedSubject;
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => onSelectSubject(subj)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-[#0B2242] text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                    }`}
                  >
                    {SUBJECT_INFO[subj].label}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Clean 5-Tab Switcher with Left/Right Scroll Arrows */}
        <div className="flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
          <button
            type="button"
            onClick={() => scrollTrainingTabs(-1)}
            aria-label="Cuộn tab ôn tập sang trái"
            className="flex lg:hidden h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div
            ref={trainingTabsRef}
            role="tablist"
            aria-label="Chế độ ôn luyện kiến thức"
            className="flex flex-1 items-center gap-1.5 overflow-x-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'slides' || subTab === 'curriculum'}
              onClick={() => setSubTab('slides')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'slides' || subTab === 'curriculum'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <Presentation className="h-4 w-4 shrink-0" aria-hidden="true" />
              Bài giảng &amp; Giáo trình ({bundle.chapters.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'code_lab'}
              onClick={() => setSubTab('code_lab')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'code_lab'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <Code2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Thực hành Code
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'mistakes'}
              onClick={() => setSubTab('mistakes')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'mistakes'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
              Ôn câu sai
              {(spacedReview.dueItems.length > 0 || wrongQuestionEntries.length > 0) && (
                <span
                  className={`rounded-md px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${
                    subTab === 'mistakes'
                      ? 'bg-amber-400/25 text-amber-200'
                      : 'bg-amber-50 text-amber-800'
                  }`}
                >
                  {spacedReview.dueItems.length > 0
                    ? spacedReview.dueItems.length
                    : wrongQuestionEntries.length}
                </span>
              )}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'library'}
              onClick={() => setSubTab('library')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'library'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
              Tài liệu ({bundle.studyPdfs.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'mixer'}
              onClick={() => setSubTab('mixer')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'mixer'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <Shuffle className="h-4 w-4 shrink-0" aria-hidden="true" />
              Trộn đề
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'generator'}
              onClick={() => setSubTab('generator')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'generator'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <Zap className="h-4 w-4 shrink-0" aria-hidden="true" />
              Phản xạ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'resources_roadmap'}
              onClick={() => setSubTab('resources_roadmap')}
              className={`flex shrink-0 lg:flex-1 items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap cursor-pointer ${
                subTab === 'resources_roadmap'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <BookMarked className="h-4 w-4 shrink-0" aria-hidden="true" />
              {isStaff ? 'Kho & Lộ trình' : 'Lộ trình AI'}
              {roadmapBadgeCount > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0 font-mono text-[10px] font-bold tabular-nums ${
                    subTab === 'resources_roadmap'
                      ? 'bg-white/15 text-sky-200'
                      : 'bg-sky-50 text-sky-800'
                  }`}
                >
                  {roadmapBadgeCount}
                </span>
              )}
            </button>
          </div>

          <button
            type="button"
            onClick={() => scrollTrainingTabs(1)}
            aria-label="Cuộn tab ôn tập sang phải"
            className="flex lg:hidden h-9 w-8 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </section>

      {/* =====================================================================
          TAB 0 (DEFAULT): MERGED LESSON SLIDES + QUICK CURRICULUM OVERVIEW
          ===================================================================== */}
      {(subTab === 'slides' || subTab === 'curriculum') && (
        <LessonSlideStudio
          bundle={bundle}
          userScope={currentUid || actorId || 'guest'}
          isStaff={isStaff}
          accessPolicy={accessPolicy}
          onStartChapterPractice={(chapterId) => handleLaunchChapterPractice(chapterId)}
          onOpenCodingLab={(chapterId) => {
            setLabChapterId(chapterId);
            setSubTab('code_lab');
          }}
          onOpenStudyPdf={(url, title, page) =>
            onOpenStudyDoc?.(url, title, page, selectedSubject)
          }
        />
      )}

      {/* =====================================================================
          TAB 1: INTERACTIVE STEP-BY-STEP CODING LAB (SCRATCH / BLOCKLY / PYTHON)
          ===================================================================== */}
      {subTab === 'code_lab' && (
        <Suspense
          fallback={
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="mx-auto h-8 w-8 rounded-full border-2 border-sky-600 border-t-transparent animate-spin" />
              <p className="text-sm font-bold text-[#0B2242]">
                Đang tải không gian khối Blockly & trình thực hành...
              </p>
              <p className="text-xs text-slate-500">Chỉ mất một giây ở lần mở đầu tiên.</p>
            </div>
          }
        >
          <CodingPracticeLab
            subject={selectedSubject}
            userScope={currentUid || actorId || 'guest'}
            initialChapterId={labChapterId}
            accessPolicy={accessPolicy}
            onSubmitCodeToCloud={onSubmitCodeToCloud}
          />
        </Suspense>
      )}

      {/* =====================================================================
          TAB 2: MISTAKES REVIEW & SPACED REPETITION (1-3-7 DAYS)
          ===================================================================== */}
      {subTab === 'mistakes' && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-xs font-bold text-amber-800">
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                Lịch ôn lặp ngắt quãng 1 – 3 – 7 ngày
              </div>
              <h2 className="text-lg font-extrabold text-[#0B2242]">
                Ôn lại câu sai môn {subjectMeta.label}
              </h2>
              <p className="text-xs sm:text-sm text-slate-600">
                Hệ thống tự lọc những câu em từng nhầm để luyện lại ngay — làm đúng đủ 3 mốc sẽ đánh dấu đã làm chủ.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {spacedReview.dueItems.length > 0 && onDrillMistakes && (
                <button
                  type="button"
                  onClick={() =>
                    onDrillMistakes(
                      spacedReview.dueItems.slice(0, 12).map((i) => i.questionId),
                      `Ôn câu sai đến hạn (${subjectMeta.label})`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-4 py-2.5 text-xs sm:text-sm font-bold text-white transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4" aria-hidden="true" />
                  Ôn ngay {Math.min(12, spacedReview.dueItems.length)} câu đến hạn
                </button>
              )}
              {wrongQuestionEntries.length > 0 && onDrillMistakes && (
                <button
                  type="button"
                  onClick={() =>
                    onDrillMistakes(
                      wrongQuestionEntries.slice(0, 15).map((e) => e.questionId),
                      `Luyện lại toàn bộ câu từng sai (${subjectMeta.label})`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-[#0B2242] transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Luyện top {Math.min(15, wrongQuestionEntries.length)} câu sai nhiều nhất
                </button>
              )}
            </div>
          </div>

          {/* 3 Compact Counters */}
          <div className="grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-3">
              <div className="font-mono text-2xl font-extrabold text-amber-800 tabular-nums">
                {spacedReview.dueItems.length}
              </div>
              <div className="text-[11px] font-semibold text-amber-900">Đến hạn hôm nay</div>
            </div>
            <div className="rounded-xl border border-sky-200 bg-sky-50/60 p-3">
              <div className="font-mono text-2xl font-extrabold text-sky-800 tabular-nums">
                {spacedReview.upcomingItems.length}
              </div>
              <div className="text-[11px] font-semibold text-sky-900">Sắp tới lịch ôn</div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
              <div className="font-mono text-2xl font-extrabold text-emerald-800 tabular-nums">
                {spacedReview.masteredCount}
              </div>
              <div className="text-[11px] font-semibold text-emerald-900">Đã làm chủ</div>
            </div>
          </div>

          {wrongQuestionEntries.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 p-8 text-center space-y-2">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" aria-hidden="true" />
              <p className="text-sm font-bold text-[#0B2242]">
                Tuyệt vời! Chưa có câu sai nào cần ôn ở môn {subjectMeta.label}.
              </p>
              <p className="text-xs text-slate-500">
                Khi em làm đề thi thử hoặc luyện chuyên đề, những câu làm nhầm sẽ tự động xuất hiện ở đây theo lịch 1–3–7 ngày.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {wrongQuestionEntries.slice(0, 20).map((entry) => {
                const q = questionsMap?.get(entry.questionId);
                return (
                  <div
                    key={entry.questionId}
                    className="flex flex-wrap items-center justify-between gap-3 py-3 text-sm"
                  >
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-md bg-rose-50 border border-rose-200 px-2 py-0.5 font-mono text-[11px] font-bold text-rose-800 tabular-nums">
                          Sai {entry.wrongCount} lần
                        </span>
                        {q && (
                          <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                            {getTopicLabelForSubject(q.topic, selectedSubject)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm font-semibold text-[#0B2242] line-clamp-2">
                        {q?.prompt ?? `Câu hỏi ${entry.questionId}`}
                      </p>
                    </div>
                    {onDrillMistakes && (
                      <button
                        type="button"
                        onClick={() =>
                          onDrillMistakes([entry.questionId], `Ôn lại câu ${entry.questionId}`)
                        }
                        className="shrink-0 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3 py-1.5 text-xs font-bold text-sky-800 transition-colors cursor-pointer"
                      >
                        Làm lại câu này
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          DEDICATED TAB: PROTECTED STUDY PDF LIBRARY
      ===================================================================== */}
      {subTab === 'library' && (
        <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3.5">
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
              Thư viện Tài liệu Bảo vệ {subjectMeta.label} ({bundle.studyPdfs.length} tài liệu)
            </h2>
            <span className="text-xs text-slate-500">
              Ấn vào tài liệu để mở đọc trực tiếp
            </span>
          </div>

          {bundle.studyPdfs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-xs text-slate-500">
              Chưa có tài liệu bảo vệ cho môn {subjectMeta.label}.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {bundle.studyPdfs.map((pdf) => (
                <button
                  key={pdf.url}
                  type="button"
                  onClick={() => onOpenStudyDoc?.(pdf.url, pdf.label, undefined, selectedSubject)}
                  className="inline-flex items-center justify-between gap-2.5 rounded-xl border border-slate-200 bg-white px-4 py-3 text-xs sm:text-sm font-semibold text-slate-800 hover:border-blue-400 hover:bg-blue-50/50 transition-colors cursor-pointer text-left shadow-2xs"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <FileText className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
                    <span className="truncate">{pdf.label}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 shrink-0">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                        pdf.badge === 'Mới thêm'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-blue-50 text-blue-700'
                      }`}
                    >
                      {pdf.badge}
                    </span>
                    <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>
      )}

      {/* =====================================================================
          TAB 1: UNIFIED MULTI-SUBJECT CURRICULUM (REAL PDF SCREENSHOTS)
      ===================================================================== */}
      {false && activeChapter && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left: Chapters Navigation (4 cols) */}
          <aside className="lg:col-span-4 space-y-3">
            <div className="surface-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between px-1 pb-1">
                <h2 className="text-sm font-bold text-slate-900">
                  {bundle.chapters.length} Chuyên đề {subjectMeta.label}
                </h2>
                <span className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-bold text-blue-700 tabular-nums">
                  {masteredChapterCount > 0
                    ? `Xong ${masteredChapterCount}/${bundle.chapters.length}`
                    : `${totalCurriculumQuestions} ảnh đề`}
                </span>
              </div>

              {guestLessonNotice && (
                <div
                  role="alert"
                  className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-950 space-y-2"
                >
                  <p className="font-semibold leading-relaxed">{guestLessonNotice}</p>
                </div>
              )}

              <div className="relative pb-1">
                <Search
                  className="pointer-events-none absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={curriculumSearch}
                  onChange={(e) => setCurriculumSearch(e.target.value)}
                  placeholder="Tìm chương học, chủ đề..."
                  aria-label="Tìm chương học trong giáo trình"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                {filteredCurriculumChapters.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
                    Không tìm thấy chương nào khớp &ldquo;{curriculumSearch}&rdquo;.
                  </p>
                ) : (
                filteredCurriculumChapters.map((chap) => {
                  const isActive = chap.id === activeChapter.id;
                  const count = (bundle.chapterQuestionsMap[chap.id] ?? []).length;
                  const jNode = chapterJourneyMap.get(chap.id);
                  const isLockedForGuest = false;
                  return (
                    <button
                      key={chap.id}
                      type="button"
                      onClick={() => handleSelectChapter(chap.id)}
                      className={`w-full text-left rounded-xl border px-3.5 py-3 transition-colors cursor-pointer ${
                        isActive
                          ? 'border-blue-600 bg-blue-50/90 text-slate-900'
                          : isLockedForGuest
                          ? 'border-amber-200/80 bg-amber-50/35 text-slate-500 hover:bg-amber-50/60'
                          : 'border-slate-200/80 bg-white text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span
                          className={`inline-flex items-center gap-1.5 font-mono font-bold tabular-nums ${
                            isActive ? 'text-blue-700' : 'text-slate-500'
                          }`}
                        >
                          {jNode?.status === 'mastered' ? (
                            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                          ) : jNode?.status === 'in_progress' ? (
                            <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" aria-hidden="true" />
                          ) : null}
                          CHƯƠNG 0{chap.number} · {chap.pageRange}
                        </span>
                        <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                          {isLockedForGuest && (
                            <Lock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                          )}
                          {jNode && jNode.attemptedCount > 0
                            ? `${jNode.attemptedCount}/${count} · ${jNode.accuracyPercent}%`
                            : `${count} câu`}
                        </span>
                      </div>
                      <p className="mt-1 text-sm font-bold text-slate-900 leading-snug">
                        {chap.title.replace(/^Chương \d+:\s*/, '')}
                      </p>
                    </button>
                  );
                }))}
              </div>
            </div>

            <div className="surface-card rounded-2xl p-4 space-y-2.5">
              <h3 className="text-sm font-bold text-slate-900">
                Tổng ôn {subjectMeta.label} (20 câu)
              </h3>
              <button
                type="button"
                onClick={handleLaunchFullCurriculumBank}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Luyện 20 câu Tổng ôn {subjectMeta.label}
              </button>
            </div>
          </aside>

          {/* Right: Active Chapter Interactive Stage (8 cols) */}
          <div className="lg:col-span-8 space-y-6">
            <article className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 font-medium">
                    <span className="font-mono font-bold text-blue-700">
                      CHƯƠNG 0{activeChapter.number}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{activeChapter.pageRange}</span>
                  </div>
                  <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-tight">
                    {activeChapter.title}
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    onOpenStudyDoc?.(
                      activeChapter.pdfUrl,
                      `${subjectMeta.label} · ${activeChapter.title}`,
                      activeChapter.pdfStartPage,
                      selectedSubject
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <FileText className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                  Đọc bảo vệ Tr. {activeChapter.pdfStartPage}
                  <Lock className="h-3 w-3 text-amber-600" aria-hidden="true" />
                </button>
              </div>

              {/* Action Row */}
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  disabled={activeChapterQuestions.length === 0}
                  onClick={() => handleLaunchChapterPractice(activeChapter.id)}
                  className="inline-flex items-center gap-2 rounded-xl bg-blue-700 px-4.5 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-xs hover:bg-blue-800 disabled:opacity-45 transition-colors cursor-pointer"
                >
                  <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                  Luyện {activeChapterQuestions.length} câu (Ảnh PDF)
                </button>
                <button
                  type="button"
                  onClick={() => handleLaunchChapterReflex(activeChapter.id)}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50/80 px-4 py-2.5 text-xs sm:text-sm font-semibold text-blue-800 hover:bg-blue-100 transition-colors cursor-pointer"
                >
                  <Zap className="h-4 w-4" aria-hidden="true" />
                  Sinh 10 câu (Code → Ảnh)
                </button>
              </div>

              {/* Collapsible Summary & Core Takeaways (Click to reveal) */}
              <div className="rounded-xl border border-slate-200/90 bg-slate-50/75 overflow-hidden">
                <button
                  type="button"
                  aria-expanded={showChapterNotes}
                  onClick={() => setShowChapterNotes((prev) => !prev)}
                  className="w-full flex items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-100/70 transition-colors cursor-pointer"
                >
                  <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                    {showChapterNotes ? (
                      <ChevronDown className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-blue-700 shrink-0" aria-hidden="true" />
                    )}
                    Tóm tắt &amp; Trọng tâm kiến thức ({activeChapter.keyTakeaways.length} ý)
                  </span>
                  <span className="text-[11px] font-semibold text-blue-700 shrink-0">
                    {showChapterNotes ? 'Thu gọn' : 'Ấn để xem'}
                  </span>
                </button>

                {showChapterNotes && (
                  <div className="border-t border-slate-200/80 px-4 py-3.5 space-y-3">
                    {activeChapter.summary && (
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {activeChapter.summary}
                      </p>
                    )}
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
                )}
              </div>

              {/* Cropped Authentic Figures from PDF */}
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Hình minh họa ({activeChapter.figures.length} hình)
                  </h3>
                  <span className="text-xs text-slate-500">Ấn vào hình để phóng to</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {activeChapter.figures.map((fig) => {
                    const isCaptionOpen = Boolean(expandedFigureCaptions[fig.id]);
                    return (
                      <div
                        key={fig.id}
                        className="rounded-xl border border-slate-200/90 bg-white overflow-hidden flex flex-col justify-between"
                      >
                        <button
                          type="button"
                          onClick={() => setZoomedFigure(fig)}
                          className="group relative w-full bg-slate-50/70 p-4 flex items-center justify-center min-h-[155px] border-b border-slate-100 cursor-zoom-in"
                        >
                          <ResilientImage
                            src={fig.imageUrl}
                            alt={fig.title}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="max-h-40 w-auto max-w-full object-contain rounded"
                            fallback={
                              <div className="flex flex-col items-center justify-center gap-1.5 text-center text-slate-500 px-3 py-4">
                                <ImageIcon className="h-6 w-6 text-blue-600" aria-hidden="true" />
                                <span className="text-xs font-semibold text-slate-700">{fig.title}</span>
                                <span className="text-[11px] text-slate-500">Trang {fig.pdfPage} · Không tải được ảnh</span>
                              </div>
                            }
                          />
                          <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white/95 px-2 py-1 text-[11px] font-semibold text-slate-600 group-hover:border-blue-300 group-hover:text-blue-700">
                            <Maximize2 className="h-3 w-3" aria-hidden="true" />
                            Phóng to
                          </span>
                        </button>
                        <div className="p-3 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            <h4 className="text-xs sm:text-sm font-bold text-slate-900 leading-snug truncate">
                              {fig.title}
                            </h4>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                                Tr. {fig.pdfPage}
                              </span>
                              {fig.caption && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedFigureCaptions((prev) => ({
                                      ...prev,
                                      [fig.id]: !prev[fig.id],
                                    }))
                                  }
                                  className="inline-flex items-center gap-0.5 rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
                                >
                                  {isCaptionOpen ? 'Ẩn chú thích' : 'Chú thích'}
                                </button>
                              )}
                            </div>
                          </div>
                          {isCaptionOpen && fig.caption && (
                            <p className="text-xs text-slate-600 leading-relaxed">{fig.caption}</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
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

              {hasExtraCurriculumBank && (
                <label className="flex items-start gap-3 rounded-xl border border-blue-200/90 bg-blue-50/50 p-3.5 text-xs sm:text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeCurriculumInMix}
                    onChange={(e) => setIncludeCurriculumInMix(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-slate-800 leading-snug">
                    <strong>
                      Trộn kèm Kho {bundle.extraQuestions.length} câu Giáo trình {subjectMeta.label} (Ảnh cắt chuẩn PDF)
                    </strong>{' '}
                    — tăng cường câu hỏi hình khối thật bám sát tài liệu học.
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
                          width: `${
                            (mixedPreview.achievedDistribution.basic /
                              mixedPreview.questions.length) *
                            100
                          }%`,
                        }}
                      />
                      <div
                        className="h-full bg-amber-500"
                        style={{
                          width: `${
                            (mixedPreview.achievedDistribution.intermediate /
                              mixedPreview.questions.length) *
                            100
                          }%`,
                        }}
                      />
                      <div
                        className="h-full bg-rose-600"
                        style={{
                          width: `${
                            (mixedPreview.achievedDistribution.advanced /
                              mixedPreview.questions.length) *
                            100
                          }%`,
                        }}
                      />
                    </>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs font-mono tabular-nums">
                  <div className="rounded-lg bg-emerald-50 border border-emerald-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-emerald-800">
                      Dễ
                    </div>
                    <div className="text-sm font-extrabold text-emerald-900">
                      {mixedPreview.achievedDistribution.basic} câu
                    </div>
                  </div>
                  <div className="rounded-lg bg-amber-50 border border-amber-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-amber-800">
                      Trung bình
                    </div>
                    <div className="text-sm font-extrabold text-amber-900">
                      {mixedPreview.achievedDistribution.intermediate} câu
                    </div>
                  </div>
                  <div className="rounded-lg bg-rose-50 border border-rose-200/80 px-2.5 py-2">
                    <div className="text-[11px] font-sans font-semibold text-rose-800">
                      Khó
                    </div>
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
                <span className="text-xs font-bold text-slate-700 block">
                  Chế độ làm bài
                </span>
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
                  onClick={() =>
                    setMixSeed((s) => (s + 137 + Math.floor(Math.random() * 900)) % 999999)
                  }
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
          TAB 3: MULTI-SUBJECT AUTHENTIC REFLEX EXAM GENERATOR
      ===================================================================== */}
      {subTab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Generator Controls (6 cols) */}
          <div className="lg:col-span-6 space-y-5">
            <section className="surface-card rounded-2xl p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  1. Khung đề & Chế độ ảnh đề chuẩn ({subjectMeta.label})
                </h2>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Ưu tiên sử dụng 100% ảnh cắt PDF đề thi &amp; giáo trình HKICO thật để em rèn mắt nhìn và tốc độ làm bài chuẩn phòng thi {subjectMeta.label}.
                </p>
              </div>

              {/* Authentic Image Source Mode Toggle */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => setGenSourceMode('real_images_only')}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    genSourceMode === 'real_images_only'
                      ? 'border-blue-600 bg-blue-50/85 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <ImageIcon className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                    100% Ảnh đề thật
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Ảnh cắt PDF đề thi &amp; tài liệu thật (Khuyên dùng)
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setGenSourceMode('hybrid_real_images')}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    genSourceMode === 'hybrid_real_images'
                      ? 'border-blue-600 bg-blue-50/85 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Layers className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                    Ảnh thật + Biến thể
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    50% ảnh PDF thật + 50% đổi số liệu chống học vẹt
                  </p>
                </button>
                <button
                  type="button"
                  onClick={() => setGenSourceMode('pure_variants')}
                  className={`rounded-xl border-2 px-3 py-2.5 text-left transition-colors cursor-pointer ${
                    genSourceMode === 'pure_variants'
                      ? 'border-blue-600 bg-blue-50/85 text-slate-900'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                    <Zap className="h-3.5 w-3.5 text-blue-700 shrink-0" />
                    Biến thể số liệu
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-600">
                    Đổi số liệu hoàn toàn mới mỗi lần luyện
                  </p>
                </button>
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
                  Đủ {bundle.chapters.length} Chương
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
                  {weakSubjectTopics.length > 0
                    ? `Hệ thống phát hiện em nên tăng cường phản xạ ở: ${weakSubjectTopics
                        .map((t) => getTopicLabelForSubject(t, selectedSubject))
                        .join(', ')} dựa trên lịch sử bài đã nộp.`
                    : `Em chưa có lịch sử lỗi sai môn ${subjectMeta.label} — hệ thống sẽ sinh đều trên toàn bộ ${bundle.chapters.length} chuyên đề.`}
                </p>
              )}

              {genFocusMode === 'chapters' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {bundle.chapters.map((chap) => {
                    const checked = genSelectedChapterIds.includes(chap.id);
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
                  Sinh bộ đề mới
                </button>
              </div>

              {/* Sample Preview of first 2 questions rendered as crisp authentic exam images */}
              <div className="space-y-3 border-t border-slate-100 pt-4">
                <div className="text-xs font-bold text-slate-700">
                  Xem trước câu hỏi dạng ảnh đề thi thật:
                </div>
                {generatedPreview.questions.slice(0, 2).map((q) => {
                  const previewImg = q.figureUrls?.[0];
                  const isRealPdfCrop = Boolean(previewImg && previewImg.startsWith('/assets/'));
                  return (
                    <div
                      key={q.id}
                      className="rounded-xl border border-slate-200/90 bg-slate-50/75 p-4 space-y-3"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-slate-900">
                          Câu {q.number} · {getTopicLabelForSubject(q.topic, selectedSubject)}
                        </span>
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                              isRealPdfCrop
                                ? 'bg-emerald-100 text-emerald-900'
                                : 'bg-slate-200/80 text-slate-700'
                            }`}
                          >
                            {isRealPdfCrop ? 'Ảnh cắt đề thật' : 'Ảnh biến thể'}
                          </span>
                          <span className="font-mono text-[11px] font-semibold text-slate-500">
                            {q.difficulty === 'basic'
                              ? 'Dễ'
                              : q.difficulty === 'intermediate'
                              ? 'Trung bình'
                              : 'Khó'}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs sm:text-[13px] text-slate-700 leading-relaxed">
                        {q.prompt}
                      </p>
                      {previewImg ? (
                        <button
                          type="button"
                          onClick={() =>
                            setZoomedFigure({
                              id: q.id,
                              imageUrl: previewImg,
                              title: `Câu ${q.number} · ${getTopicLabelForSubject(q.topic, selectedSubject)}`,
                              caption: q.prompt,
                              pdfPage: 1,
                            })
                          }
                          className="w-full rounded-xl border border-slate-200 bg-white p-3 flex items-center justify-center hover:border-blue-400 transition-colors cursor-zoom-in"
                        >
                          <ResilientImage
                            src={previewImg}
                            alt={`Hình minh họa Câu ${q.number}`}
                            loading="eager"
                            decoding="async"
                            referrerPolicy="no-referrer"
                            className="max-h-56 w-auto max-w-full object-contain rounded"
                            fallback={
                              q.visual ? (
                                <QuestionVisualRenderer visual={q.visual} />
                              ) : (
                                <span className="text-xs font-medium text-slate-500 py-3">
                                  Không tải được hình minh họa Câu {q.number}
                                </span>
                              )
                            }
                          />
                        </button>
                      ) : (
                        q.visual && <QuestionVisualRenderer visual={q.visual} />
                      )}
                    </div>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() =>
                  onStartCustomExam({
                    title: generatedPreview.title,
                    mode: genMode,
                    questions: generatedPreview.questions,
                    scoringConfig: generatedPreview.scoringConfig,
                    persistGenerated: true,
                  })
                }
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white shadow-xs hover:bg-blue-800 transition-colors cursor-pointer"
              >
                <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                Bắt đầu làm Đề phản xạ ({generatedPreview.questions.length} câu)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =====================================================================
          TAB 4: TEACHER KNOWLEDGE RESOURCE LIBRARY & AI LEARNING ROADMAP
      ===================================================================== */}
      {subTab === 'resources_roadmap' && (
        <TeacherKnowledgeRoadmapPanel
          role={role}
          currentUid={currentUid}
          actorId={actorId}
          actorName={actorName}
          selectedSubject={selectedSubject}
          allowedSubjects={allowedSubjects}
          exams={exams}
          studentOwnAttempts={attempts}
          classes={classes}
          studentAccounts={studentAccounts}
          knowledgeResources={knowledgeResources}
          learningRoadmaps={learningRoadmaps}
          roadmapLaunchTarget={roadmapLaunchTarget}
          onClearRoadmapLaunchTarget={onClearRoadmapLaunchTarget}
          onSelectSubject={onSelectSubject}
          onStartCustomExam={onStartCustomExam}
          isGuest={isGuest}
          getCommonDocAccess={getCommonDocAccess}
          onNotify={onNotify}
          onRefreshData={onRefreshData}
          viewerIdentity={viewerIdentity}
        />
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
                  Giáo trình {subjectMeta.label} HKICO · Trang {zoomedFigure.pdfPage}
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
