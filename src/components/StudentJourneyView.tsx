import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Code2,
  Compass,
  Lock,
  Play,
  Presentation,
  Sparkles,
} from 'lucide-react';
import { SUBJECT_CURRICULUM_BUNDLES } from '../data/curriculumLibrary';
import {
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  Question,
  SUBJECT_INFO,
} from '../types/exam';
import {
  isLessonChapterUnlockedForPolicy,
  StudentAccessPolicy,
} from '../utils/accessPolicy';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import { filterAttemptsBySubject } from '../utils/scoring';
import { buildChapterJourneyNodes } from '../utils/studentJourney';
import { ChapterJourneyStrip } from './ChapterJourneyStrip';
import { SkillMapPanel } from './SkillMapPanel';

interface StudentJourneyViewProps {
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  grade?: string;
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  onOpenSlidesForChapter: () => void;
  onOpenCodeLabForChapter: () => void;
  onStartChapterDrill: (questions: Question[], title: string) => void;
  onStartExam: (examId: number) => void;
  accessPolicy?: StudentAccessPolicy;
}

const TRACK_LABELS: Record<CourseSubject, { group: string; grades: string; desc: string }> = {
  scratch: {
    group: 'Nhóm A · Scratch',
    grades: 'Lớp 2–4',
    desc: 'Sân khấu tọa độ, sự kiện, vòng lặp, bản sao và vẽ bút Pen 2D.',
  },
  blockly: {
    group: 'Nhóm B · Blockly',
    grades: 'Lớp 5–7',
    desc: 'Biến số, điều kiện logic, vòng lặp lồng, hàm, chuỗi, danh sách và Turtle.',
  },
  python: {
    group: 'Nhóm C · Python',
    grades: 'Lớp 8–12',
    desc: 'Truy vết Python 3, danh sách, chuỗi, hàm đệ quy và thuật toán thi Olympic.',
  },
};

export const StudentJourneyView: React.FC<StudentJourneyViewProps> = ({
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  grade,
  exams,
  attempts,
  onOpenSlidesForChapter,
  onOpenCodeLabForChapter,
  onStartChapterDrill,
  onStartExam,
  accessPolicy,
}) => {
  const bundle = SUBJECT_CURRICULUM_BUNDLES[selectedSubject];
  const [selectedChapterId, setSelectedChapterId] = useState<string>(
    () => bundle.chapters[0]?.id ?? ''
  );

  const subjectAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, selectedSubject),
    [attempts, selectedSubject]
  );

  const journeyNodes = useMemo(
    () =>
      buildChapterJourneyNodes({
        chapters: bundle.chapters,
        chapterQuestionsMap: bundle.chapterQuestionsMap,
        attempts: subjectAttempts,
      }),
    [bundle, subjectAttempts]
  );

  const activeChapterIndex = useMemo(() => {
    const idx = bundle.chapters.findIndex((c) => c.id === selectedChapterId);
    return idx >= 0 ? idx : 0;
  }, [bundle.chapters, selectedChapterId]);

  const activeChapter = bundle.chapters[activeChapterIndex] ?? null;

  const isActiveChapterLocked = accessPolicy
    ? !isLessonChapterUnlockedForPolicy(activeChapterIndex, accessPolicy)
    : false;

  const activeNode = useMemo(
    () => journeyNodes.find((n) => n.chapterId === activeChapter?.id) ?? journeyNodes[0] ?? null,
    [journeyNodes, activeChapter]
  );

  const theme = useMemo(
    () => resolveWorkspaceTheme({ grade, subject: selectedSubject, role: 'student' }),
    [grade, selectedSubject]
  );
  const isYoungLearner = theme.group === 'A';

  const masteredCount = journeyNodes.filter((n) => n.status === 'mastered').length;
  const progressPct =
    journeyNodes.length > 0 ? Math.round((masteredCount / journeyNodes.length) * 100) : 0;

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Track Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-1 text-xs font-bold text-sky-800">
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              Lộ trình chinh phục HKICO theo chặng
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
              Hành trình {TRACK_LABELS[selectedSubject].group} ({TRACK_LABELS[selectedSubject].grades})
            </h1>
            <p className="text-sm text-slate-600 max-w-2xl">
              {TRACK_LABELS[selectedSubject].desc}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-right">
            <div className="text-xs font-semibold text-slate-500">Tiến độ hoàn thành</div>
            <div className="mt-0.5 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
              {progressPct}%
            </div>
            <div className="text-[11px] font-semibold text-emerald-700">
              {masteredCount}/{journeyNodes.length} chặng đạt mốc ≥75%
            </div>
          </div>
        </div>

        {/* Track Switcher (if student has >1 subject) */}
        <div className="grid gap-2.5 sm:grid-cols-3">
          {(['scratch', 'blockly', 'python'] as CourseSubject[]).map((subj) => {
            const isAllowed = allowedSubjects.includes(subj);
            const isActive = selectedSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                disabled={!isAllowed}
                onClick={() => {
                  onSelectSubject(subj);
                  setSelectedChapterId(SUBJECT_CURRICULUM_BUNDLES[subj].chapters[0]?.id ?? '');
                }}
                className={`rounded-xl border p-3 text-left transition-colors ${
                  isActive
                    ? 'border-[#0B2242] bg-[#0B2242] text-white cursor-pointer'
                    : isAllowed
                    ? 'border-slate-200 bg-white text-slate-700 hover:border-sky-300 cursor-pointer'
                    : 'border-slate-100 bg-slate-50 text-slate-400 opacity-65 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold">{TRACK_LABELS[subj].group}</span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                      isActive
                        ? 'bg-sky-400/20 text-sky-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}
                  >
                    {TRACK_LABELS[subj].grades}
                  </span>
                </div>
                <p
                  className={`mt-1 text-[11px] leading-snug ${
                    isActive ? 'text-slate-200' : 'text-slate-500'
                  }`}
                >
                  {isAllowed
                    ? `${SUBJECT_CURRICULUM_BUNDLES[subj].chapters.length} chặng kiến thức`
                    : 'Khóa học chưa kích hoạt'}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Interactive Chapter Milestones Strip */}
      <ChapterJourneyStrip
        nodes={journeyNodes}
        selectedChapterId={activeChapter?.id}
        onSelectChapter={(id) => setSelectedChapterId(id)}
      />

      {/* Active Milestone Action Card */}
      {activeChapter && activeNode && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1.5 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-0.5 text-xs font-bold text-sky-800">
                  Chặng {activeChapter.number} · {SUBJECT_INFO[selectedSubject].label}
                </span>
                {isActiveChapterLocked && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-800">
                    <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                    Chờ xếp lớp mở khóa
                  </span>
                )}
                {!isActiveChapterLocked && activeNode.status === 'mastered' && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã chinh phục
                  </span>
                )}
              </div>
              <h2 className="text-lg font-extrabold text-[#0B2242]">{activeChapter.title}</h2>
              <p className="text-sm text-slate-600 leading-relaxed max-w-3xl">
                {activeChapter.summary}
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-right shrink-0">
              <div className="text-[11px] font-semibold text-slate-500">Kết quả chặng này</div>
              <div className="font-mono text-lg font-extrabold text-[#0B2242] tabular-nums">
                {activeNode.attemptedCount}/{activeNode.totalQuestions} câu
              </div>
              {activeNode.attemptedCount > 0 && (
                <div className="text-[11px] font-bold text-sky-700 tabular-nums">
                  Chính xác {activeNode.accuracyPercent}%
                </div>
              )}
            </div>
          </div>

          {/* 3-Step Flow Inside Milestone: Học Slide -> Thực hành Code -> Luyện câu hỏi mốc */}
          {isActiveChapterLocked ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-900 flex items-center gap-2.5">
              <Lock className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                Tài khoản tự đăng ký đang ở gói <strong>Trải nghiệm</strong> (mở <strong>Chặng 1</strong>).
                Liên hệ Giáo viên hoặc Ban Quản trị xếp lớp để mở toàn bộ lộ trình chặng này.
              </span>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-3 pt-1">
              <button
                type="button"
                onClick={onOpenSlidesForChapter}
                className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-sky-300 hover:bg-sky-50/50 text-left transition-colors cursor-pointer ${
                  isYoungLearner ? 'min-h-[64px] p-4' : 'p-3.5'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-sky-700">Bước 1 · Lý thuyết</div>
                  <div className="text-sm font-extrabold text-[#0B2242]">Xem Slide bài giảng</div>
                </div>
                <Presentation className="h-5 w-5 text-sky-600 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={onOpenCodeLabForChapter}
                className={`flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/70 hover:border-emerald-300 hover:bg-emerald-50/50 text-left transition-colors cursor-pointer ${
                  isYoungLearner ? 'min-h-[64px] p-4' : 'p-3.5'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-emerald-700">Bước 2 · Thực hành</div>
                  <div className="text-sm font-extrabold text-[#0B2242]">Mở Code Lab</div>
                </div>
                <Code2 className="h-5 w-5 text-emerald-600 shrink-0" aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => {
                  const qs = bundle.chapterQuestionsMap[activeChapter.id] ?? [];
                  if (qs.length > 0) {
                    onStartChapterDrill(
                      qs,
                      `Chặng ${activeChapter.number}: ${activeChapter.title}`
                    );
                  }
                }}
                disabled={(bundle.chapterQuestionsMap[activeChapter.id] ?? []).length === 0}
                className={`flex items-center justify-between gap-3 rounded-xl bg-[#0B2242] hover:bg-[#13427A] disabled:opacity-50 text-left text-white transition-colors cursor-pointer ${
                  isYoungLearner ? 'min-h-[64px] p-4' : 'p-3.5'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold text-sky-300">Bước 3 · Vượt mốc</div>
                  <div className="text-sm font-extrabold">
                    Luyện {(bundle.chapterQuestionsMap[activeChapter.id] ?? []).length} câu chặng này
                  </div>
                </div>
                <Play className="h-5 w-5 text-sky-300 shrink-0" aria-hidden="true" />
              </button>
            </div>
          )}
        </section>
      )}

      {/* Skill Map Graph */}
      <SkillMapPanel
        group={theme.group}
        attempts={attempts}
        exams={exams}
        onPracticeKnowledge={onOpenSlidesForChapter}
      />

      <div className="rounded-2xl border border-sky-200 bg-sky-50/60 px-4 py-3 flex items-center gap-2.5 text-xs text-sky-900">
        <Sparkles className="h-4 w-4 text-sky-600 shrink-0" aria-hidden="true" />
        <span>
          Mẹo học nhanh: Chinh phục từng chặng đạt <strong>≥75%</strong> để mở khóa huy hiệu và nhận thêm Xu đổi danh hiệu tại mục <strong>Thành tích</strong>.
        </span>
      </div>
    </div>
  );
};
