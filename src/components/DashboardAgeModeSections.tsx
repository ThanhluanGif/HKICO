import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Filter,
  Flame,
  Play,
  RotateCcw,
  Search,
  Sparkles,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import {
  ActiveExamSession,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  SmartRecommendation,
  StudentProfile,
  SUBJECT_INFO,
} from '../types/exam';
import { AchievementSummary } from '../utils/achievements';
import { APP_VISUALS } from '../utils/visualAssets';
import { ResilientImage } from './ResilientImage';
import { StudentAvatar } from './StudentAvatar';

interface ElementaryDashboardProps {
  profile: StudentProfile;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  subjectExams: ExamPaper[];
  subjectAttempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  continueExamTarget: ExamPaper | null;
  streak: number;
  doneToday: number;
  achievementSummary: AchievementSummary;
  showMoreSections: boolean;
  onToggleMoreSections: () => void;
  onResumeSession: () => void;
  onStartExam: (examId: number, mode: ExamMode) => void;
  onOpenKnowledge: (subTab?: 'curriculum' | 'mixer' | 'generator') => void;
  onOpenAchievements: () => void;
  onOpenStore?: (tab?: 'topup' | 'courses' | 'rewards' | 'avatars' | 'mascots') => void;
}

export const ElementaryDashboardHeroAndCards: React.FC<ElementaryDashboardProps> = ({
  profile,
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  subjectExams,
  subjectAttempts,
  activeSession,
  continueExamTarget,
  streak,
  doneToday,
  achievementSummary,
  showMoreSections,
  onToggleMoreSections,
  onResumeSession,
  onStartExam,
  onOpenKnowledge,
  onOpenAchievements,
  onOpenStore,
}) => {
  const subjectMeta = SUBJECT_INFO[selectedSubject];

  // Prioritize unattempted exams first, capped strictly to 4 cards (+1 hero +1 star card = <= 6 cards on screen)
  const featuredCards = useMemo(() => {
    const doneIds = new Set(
      subjectAttempts
        .map((a) => a.examId)
        .filter((id): id is number => typeof id === 'number')
    );
    const todo = subjectExams.filter((e) => !doneIds.has(e.id));
    const done = subjectExams.filter((e) => doneIds.has(e.id));
    return [...todo, ...done].slice(0, 4);
  }, [subjectExams, subjectAttempts]);

  const cardPalettes = [
    'from-sky-50 to-cyan-50 border-sky-200 hover:border-sky-400',
    'from-amber-50 to-orange-50 border-amber-200 hover:border-amber-400',
    'from-emerald-50 to-teal-50 border-emerald-200 hover:border-emerald-400',
    'from-violet-50 to-fuchsia-50 border-violet-200 hover:border-violet-400',
  ];

  const firstName = profile.name.trim().split(/\s+/).slice(-1)[0] || 'bạn nhỏ';

  return (
    <div className="space-y-6">
      {/* Playful Kid Hero with Mascot & Single Huge Primary CTA */}
      <section
        aria-label="Góc học tập Tiểu học vui nhộn"
        className="rounded-3xl border-2 border-sky-200 bg-gradient-to-br from-[#0B2242] via-[#0F3D6E] to-[#0099D6] p-6 sm:p-8 text-white shadow-md overflow-hidden relative"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="rounded-3xl bg-white/15 border border-white/25 p-2 shrink-0 shadow-sm">
              <StudentAvatar
                avatarId={profile.avatarId}
                size="lg"
              />
            </div>
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950">
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  Khối Tiểu học · Lớp 1–5
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-200">
                  <Flame className="h-3.5 w-3.5 text-orange-300" aria-hidden="true" />
                  {streak} ngày chăm chỉ
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
                Chào {firstName}! Cùng học {subjectMeta.label} nhé!
              </h2>
              <p className="text-sm sm:text-base text-sky-100 max-w-xl">
                Hôm nay em đã làm {doneToday} câu hỏi. Chỉ cần bấm nút màu cam bên cạnh để bắt đầu ngay!
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row md:flex-col gap-3 shrink-0">
            {activeSession ? (
              <button
                type="button"
                onClick={onResumeSession}
                className="min-h-14 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FF8800] to-amber-400 px-7 py-4 text-base font-extrabold text-slate-950 shadow-lg hover:brightness-105 transition-all cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                Tiếp tục học bài này!
              </button>
            ) : continueExamTarget ? (
              <button
                type="button"
                onClick={() => onStartExam(continueExamTarget.id, 'practice')}
                className="min-h-14 inline-flex items-center justify-center gap-2.5 rounded-2xl bg-gradient-to-r from-[#FF8800] to-amber-400 px-7 py-4 text-base font-extrabold text-slate-950 shadow-lg hover:brightness-105 transition-all cursor-pointer"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                Tiếp tục học!
              </button>
            ) : null}

            <button
              type="button"
              onClick={() => onOpenKnowledge('curriculum')}
              className="min-h-11 inline-flex items-center justify-center gap-2 rounded-2xl border border-white/30 bg-white/15 px-5 py-2.5 text-sm font-bold text-white hover:bg-white/25 transition-colors cursor-pointer"
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              Xem bài học hình ảnh
            </button>
          </div>
        </div>

        {allowedSubjects.length > 1 && (
          <div className="mt-5 pt-4 border-t border-white/15 flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-sky-100 mr-1">Chọn môn học:</span>
            {allowedSubjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => onSelectSubject(subj)}
                className={`min-h-10 rounded-xl px-4 py-2 text-xs sm:text-sm font-extrabold transition-colors cursor-pointer ${
                  selectedSubject === subj
                    ? 'bg-white text-[#0B2242] shadow-sm'
                    : 'bg-white/15 text-white hover:bg-white/25'
                }`}
              >
                {SUBJECT_INFO[subj].label}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Max 4 Big Kid Cards */}
      <section aria-label="Bài luyện tập dành cho Tiểu học" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 flex items-center gap-2">
            <Star className="h-6 w-6 text-amber-500 fill-amber-400" aria-hidden="true" />
            Chọn 1 thẻ để luyện ngay ({featuredCards.length} bài gợi ý)
          </h3>

          <button
            type="button"
            onClick={onOpenAchievements}
            className="inline-flex items-center gap-2 rounded-2xl border-2 border-amber-200 bg-amber-50 px-4 py-2 text-xs sm:text-sm font-extrabold text-amber-950 hover:bg-amber-100 cursor-pointer"
          >
            <Trophy className="h-4 w-4 text-amber-600" aria-hidden="true" />
            {achievementSummary.unlockedCount} Huy hiệu · {(profile.coinBalance ?? 0).toLocaleString('vi-VN')} Xu
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {featuredCards.map((exam, idx) => {
            const best = subjectAttempts
              .filter((a) => a.examId === exam.id)
              .sort((a, b) => b.score.finalScore - a.score.finalScore)[0];
            const palette = cardPalettes[idx % cardPalettes.length];
            const bestPct = best
              ? Math.round((best.score.finalScore / exam.maxScore) * 100)
              : 0;
            const starCount = best ? (bestPct >= 80 ? 3 : bestPct >= 50 ? 2 : 1) : 0;

            return (
              <article
                key={exam.id}
                className={`rounded-3xl border-2 bg-gradient-to-br p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-xs transition-all ${palette}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <ResilientImage
                      src={APP_VISUALS.courses[selectedSubject].src}
                      alt={SUBJECT_INFO[selectedSubject].label}
                      loading="eager"
                      decoding="async"
                      className="h-12 w-12 rounded-2xl bg-white p-1.5 object-contain border border-white shadow-xs shrink-0"
                      fallback={
                        <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-xs font-extrabold text-[#0B2242] border border-white shadow-xs shrink-0">
                          {SUBJECT_INFO[selectedSubject].label.slice(0, 2).toUpperCase()}
                        </span>
                      }
                    />
                    <div>
                      <span className="inline-block rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-extrabold text-slate-700">
                        {exam.questionCount} câu vui · {exam.durationMinutes} phút
                      </span>
                      <h4 className="mt-1 text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
                        {exam.title}
                      </h4>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 pt-2">
                  <div className="flex items-center gap-1">
                    {best ? (
                      <>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`h-5 w-5 ${
                              s <= starCount
                                ? 'text-amber-500 fill-amber-400'
                                : 'text-slate-300'
                            }`}
                            aria-hidden="true"
                          />
                        ))}
                        <span className="ml-1.5 text-xs font-extrabold text-emerald-700">
                          {bestPct}%
                        </span>
                      </>
                    ) : (
                      <span className="text-xs font-bold text-slate-600">
                        Bài mới chờ con khám phá!
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onStartExam(exam.id, 'practice')}
                    className="min-h-12 inline-flex items-center gap-2 rounded-2xl bg-[#0099D6] px-5 py-3 text-sm font-extrabold text-white shadow-sm hover:bg-sky-700 cursor-pointer shrink-0"
                  >
                    <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                    {best ? 'Làm lại' : 'Bắt đầu'}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {/* Gentle Celebration + Optional Expand */}
        <div className="rounded-3xl border-2 border-emerald-200 bg-gradient-to-r from-emerald-50 via-white to-amber-50 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-emerald-600 text-white shrink-0">
              <Award className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm sm:text-base font-extrabold text-slate-900">
                Tuyệt vời lắm {firstName}!
              </p>
              <p className="text-xs sm:text-sm text-slate-600">
                Con đã đạt {achievementSummary.unlockedCount}/{achievementSummary.totalCount} huy hiệu thưởng.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenStore && (
              <button
                type="button"
                onClick={() => onOpenStore('rewards')}
                className="min-h-11 rounded-2xl bg-amber-400 px-4 py-2 text-xs sm:text-sm font-extrabold text-slate-950 hover:bg-amber-300 cursor-pointer"
              >
                Đổi quà &amp; Linh vật 3D
              </button>
            )}
            <button
              type="button"
              onClick={onToggleMoreSections}
              className="min-h-11 rounded-2xl border border-slate-300 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              {showMoreSections ? 'Thu gọn cho bé' : `Xem toàn bộ ${subjectExams.length} đề & bảng điểm`}
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};

interface HighSchoolDensePanelProps {
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  subjectExams: ExamPaper[];
  subjectAttempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  continueExamTarget: ExamPaper | null;
  subjectRecommendations: Array<SmartRecommendation & { label: string }>;
  onResumeSession: () => void;
  onStartExam: (examId: number, mode: ExamMode) => void;
  onStartWeakDrill: (rec: SmartRecommendation) => void;
  onOpenKnowledge: (subTab?: 'curriculum' | 'mixer' | 'generator') => void;
}

export const HighSchoolDenseExamPanel: React.FC<HighSchoolDensePanelProps> = ({
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  subjectExams,
  subjectAttempts,
  activeSession,
  continueExamTarget,
  subjectRecommendations,
  onResumeSession,
  onStartExam,
  onStartWeakDrill,
  onOpenKnowledge,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');
  const [topicFilter, setTopicFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'done'>('all');
  const [sortBy, setSortBy] = useState<'default' | 'score_desc' | 'score_asc' | 'duration_asc'>('default');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const availableTopics = useMemo(() => {
    const map = new Map<string, string>();
    for (const exam of subjectExams) {
      for (const q of exam.questions) {
        if (!map.has(q.topic)) {
          map.set(q.topic, q.topic);
        }
      }
    }
    return Array.from(map.keys());
  }, [subjectExams]);

  const bestByExamId = useMemo(() => {
    const map = new Map<number, ExamAttempt>();
    for (const att of subjectAttempts) {
      if (typeof att.examId !== 'number') continue;
      const prev = map.get(att.examId);
      if (!prev || att.score.finalScore > prev.score.finalScore) {
        map.set(att.examId, att);
      }
    }
    return map;
  }, [subjectAttempts]);

  const filteredAndSorted = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = subjectExams.filter((exam) => {
      if (roundFilter !== 'all' && exam.roundType !== roundFilter) return false;
      if (
        topicFilter !== 'all' &&
        !exam.questions.some((ques) => ques.topic === topicFilter)
      ) {
        return false;
      }
      const best = bestByExamId.get(exam.id);
      if (statusFilter === 'done' && !best) return false;
      if (statusFilter === 'todo' && best) return false;
      if (!q) return true;
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.subtitle.toLowerCase().includes(q) ||
        exam.yearLabel.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'score_desc') {
      return [...list].sort(
        (a, b) =>
          (bestByExamId.get(b.id)?.score.accuracyPercent ?? -1) -
          (bestByExamId.get(a.id)?.score.accuracyPercent ?? -1)
      );
    }
    if (sortBy === 'score_asc') {
      return [...list].sort(
        (a, b) =>
          (bestByExamId.get(a.id)?.score.accuracyPercent ?? 999) -
          (bestByExamId.get(b.id)?.score.accuracyPercent ?? 999)
      );
    }
    if (sortBy === 'duration_asc') {
      return [...list].sort((a, b) => a.durationMinutes - b.durationMinutes);
    }
    return list;
  }, [subjectExams, searchQuery, roundFilter, topicFilter, statusFilter, sortBy, bestByExamId]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageItems = filteredAndSorted.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const suggestedMockExam = useMemo(() => {
    return (
      subjectExams.find(
        (e) => e.roundType !== 'preliminary' && !bestByExamId.has(e.id)
      ) ??
      continueExamTarget ??
      subjectExams[0] ??
      null
    );
  }, [subjectExams, bestByExamId, continueExamTarget]);

  return (
    <section aria-label="Không gian luyện thi THPT" className="space-y-4">
      {/* 3 Focused Action Cards: Tiếp tục học | Ôn lại câu sai | Đề gợi ý */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="rounded-xl border border-blue-200 bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-blue-700">
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Tiếp tục học
            </span>
            <p className="text-sm font-bold text-slate-900 line-clamp-1">
              {activeSession
                ? activeSession.examTitle
                : continueExamTarget?.title || 'Đã hoàn thành bộ đề môn này'}
            </p>
          </div>
          {activeSession ? (
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
            >
              Mở lại bài đang làm
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : continueExamTarget ? (
            <button
              type="button"
              onClick={() => onStartExam(continueExamTarget.id, 'practice')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-bold text-white hover:bg-blue-800 cursor-pointer"
            >
              Làm tiếp ngay
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="rounded-xl border border-amber-200 bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-700">
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Ôn lại câu sai
            </span>
            <p className="text-sm font-bold text-slate-900 line-clamp-1">
              {subjectRecommendations[0]
                ? `Trọng tâm: ${subjectRecommendations[0].label}`
                : 'Chưa ghi nhận chuyên đề yếu'}
            </p>
          </div>
          {subjectRecommendations[0] ? (
            <button
              type="button"
              onClick={() => onStartWeakDrill(subjectRecommendations[0])}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
            >
              Rèn {subjectRecommendations[0].suggestedQuestionIds.length} câu yếu
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenKnowledge('mixer')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Mở Bộ trộn đề THPT
            </button>
          )}
        </div>

        <div className="rounded-xl border border-emerald-200 bg-white p-4 flex flex-col justify-between gap-2.5 shadow-2xs">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold uppercase tracking-wider text-emerald-700">
              <Target className="h-3.5 w-3.5" aria-hidden="true" />
              Đề gợi ý THPT
            </span>
            <p className="text-sm font-bold text-slate-900 line-clamp-1">
              {suggestedMockExam?.title ?? `Đề ${SUBJECT_INFO[selectedSubject].label}`}
            </p>
          </div>
          {suggestedMockExam && (
            <button
              type="button"
              onClick={() => onStartExam(suggestedMockExam.id, 'mock')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
            >
              Thi thử tính giờ ({suggestedMockExam.durationMinutes}p)
            </button>
          )}
        </div>
      </div>

      {/* Filter & Sort Toolbar (Subject -> Topic -> Difficulty) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-3 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Filter className="h-4 w-4 text-slate-500" aria-hidden="true" />
            <span className="text-xs font-extrabold text-slate-800 uppercase tracking-wider">
              Bảng luyện đề THPT · {filteredAndSorted.length}/{subjectExams.length} đề
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {allowedSubjects.map((subj) => (
              <button
                key={subj}
                type="button"
                onClick={() => {
                  onSelectSubject(subj);
                  setTopicFilter('all');
                  setPage(1);
                }}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold cursor-pointer ${
                  selectedSubject === subj
                    ? 'bg-[#0B2242] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {SUBJECT_INFO[subj].label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
          <div className="relative lg:col-span-2">
            <Search
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(1);
              }}
              placeholder="Tìm mã đề, tên đề, năm thi..."
              className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-2.5 text-xs text-slate-900"
            />
          </div>

          <select
            aria-label="Lọc theo chuyên đề"
            value={topicFilter}
            onChange={(e) => {
              setTopicFilter(e.target.value);
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
          >
            <option value="all">Mọi chuyên đề</option>
            {availableTopics.map((t) => (
              <option key={t} value={t}>
                Chuyên đề: {t}
              </option>
            ))}
          </select>

          <select
            aria-label="Lọc theo độ khó"
            value={roundFilter}
            onChange={(e) => {
              setRoundFilter(e.target.value as 'all' | 'preliminary' | 'national_final');
              setPage(1);
            }}
            className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800"
          >
            <option value="all">Mọi độ khó</option>
            <option value="preliminary">Cơ bản (Vòng loại)</option>
            <option value="national_final">Nâng cao (Chung kết)</option>
          </select>

          <div className="grid grid-cols-2 gap-1.5">
            <select
              aria-label="Trạng thái"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as 'all' | 'todo' | 'done');
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-800"
            >
              <option value="all">Tất cả</option>
              <option value="todo">Chưa làm</option>
              <option value="done">Đã làm</option>
            </select>

            <select
              aria-label="Sắp xếp"
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as typeof sortBy);
                setPage(1);
              }}
              className="h-9 rounded-lg border border-slate-200 bg-slate-50 px-2 text-xs font-semibold text-slate-800"
            >
              <option value="default">Mặc định</option>
              <option value="score_desc">Điểm giảm</option>
              <option value="score_asc">Cần ôn</option>
              <option value="duration_asc">Nhanh nhất</option>
            </select>
          </div>
        </div>

        {/* Dense Structured Table */}
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
              <tr>
                <th className="py-2.5 px-3 font-bold">Tên đề / Chuyên đề</th>
                <th className="py-2.5 px-2.5 font-bold">Độ khó</th>
                <th className="py-2.5 px-2.5 font-bold">Thời gian</th>
                <th className="py-2.5 px-2.5 font-bold">Điểm / Tiến độ</th>
                <th className="py-2.5 px-3 font-bold text-right">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-6 text-center text-slate-500">
                    Không có đề nào khớp bộ lọc.
                  </td>
                </tr>
              ) : (
                pageItems.map((exam) => {
                  const best = bestByExamId.get(exam.id);
                  const pct = best
                    ? Math.round((best.score.finalScore / exam.maxScore) * 100)
                    : null;
                  const isFinal = exam.roundType !== 'preliminary';
                  return (
                    <tr key={exam.id} className="hover:bg-slate-50/80">
                      <td className="py-2.5 px-3">
                        <div className="font-bold text-slate-900">{exam.title}</div>
                        <div className="text-[11px] text-slate-500">
                          {exam.questionCount} câu · {exam.yearLabel}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        <span
                          className={`rounded px-2 py-0.5 text-[10.5px] font-bold ${
                            isFinal
                              ? 'bg-amber-50 text-amber-800 border border-amber-200'
                              : 'bg-sky-50 text-sky-800 border border-sky-200'
                          }`}
                        >
                          {isFinal ? 'Nâng cao' : 'Cơ bản'}
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 whitespace-nowrap font-mono text-slate-700">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                          {exam.durationMinutes}p
                        </span>
                      </td>
                      <td className="py-2.5 px-2.5 whitespace-nowrap">
                        {best ? (
                          <span className="inline-flex items-center gap-1 font-mono font-bold text-emerald-700">
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            {best.score.finalScore}/{exam.maxScore} ({pct}%)
                          </span>
                        ) : (
                          <span className="text-slate-400 font-medium">Chưa làm</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => onStartExam(exam.id, 'practice')}
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          Ôn tập
                        </button>
                        <button
                          type="button"
                          onClick={() => onStartExam(exam.id, 'mock')}
                          className="rounded-lg bg-[#0B2242] px-2.5 py-1.5 font-semibold text-white hover:bg-blue-900 cursor-pointer"
                        >
                          Thi thử
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
            <span>
              Trang {safePage}/{totalPages} ({filteredAndSorted.length} đề)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Trước
              </button>
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 font-semibold hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
              >
                Sau
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
