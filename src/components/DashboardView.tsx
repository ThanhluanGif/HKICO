import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  GraduationCap,
  Play,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ActiveExamSession,
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  SmartRecommendation,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
} from '../types/exam';
import {
  filterAttemptsBySubject,
  generateSmartRecommendations,
} from '../utils/scoring';

interface DashboardViewProps {
  exams: ExamPaper[];
  attempts: ExamAttempt[];
  activeSession: ActiveExamSession | null;
  profile: StudentProfile;
  selectedSubject: CourseSubject;
  allowedSubjects: CourseSubject[];
  onSelectSubject: (subject: CourseSubject) => void;
  myClass: ClassGroup | null;
  assignedExams: AssignedExamRecord[];
  onStartExam: (examId: number, mode: ExamMode) => void;
  onStartAssignedExam: (assignment: AssignedExamRecord, mode: ExamMode) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onStartWeakDrill: (rec: SmartRecommendation) => void;
  onOpenKnowledge: () => void;
  onRefreshData?: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  exams,
  attempts,
  activeSession,
  profile,
  selectedSubject,
  allowedSubjects,
  onSelectSubject,
  myClass,
  assignedExams,
  onStartExam,
  onStartAssignedExam,
  onResumeSession,
  onDiscardSession,
  onStartWeakDrill,
  onOpenKnowledge,
  onRefreshData,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');

  const visibleSubjects = useMemo(
    () => SUBJECT_ORDER.filter((s) => allowedSubjects.includes(s)),
    [allowedSubjects]
  );

  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === selectedSubject),
    [exams, selectedSubject]
  );

  const filteredExams = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return subjectExams.filter((exam) => {
      if (roundFilter !== 'all' && exam.roundType !== roundFilter) return false;
      if (!q) return true;
      return (
        exam.title.toLowerCase().includes(q) ||
        exam.yearLabel.toLowerCase().includes(q)
      );
    });
  }, [subjectExams, roundFilter, searchTerm]);

  const subjectAttempts = useMemo(
    () => filterAttemptsBySubject(attempts, selectedSubject),
    [attempts, selectedSubject]
  );

  const bestScoreByExamId = useMemo(() => {
    const map = new Map<number, { finalScore: number; maxScore: number }>();
    for (const att of subjectAttempts) {
      if (typeof att.examId !== 'number') continue;
      const prev = map.get(att.examId);
      if (!prev || att.score.finalScore > prev.finalScore) {
        map.set(att.examId, {
          finalScore: att.score.finalScore,
          maxScore: att.score.maxScore,
        });
      }
    }
    return map;
  }, [subjectAttempts]);

  const weakRecs = useMemo(() => {
    return generateSmartRecommendations(subjectAttempts, subjectExams).slice(0, 3);
  }, [subjectExams, subjectAttempts]);

  const activeAssignedExams = useMemo(
    () => assignedExams.filter((a) => a.status === 'active'),
    [assignedExams]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-6">
      {/* Compact Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            Làm đề HKICO
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {profile.name}
            {profile.grade ? ` · ${profile.grade}` : ''}
            {myClass ? ` · Lớp ${myClass.classCode}` : ''}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenKnowledge}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <GraduationCap className="h-4 w-4 text-blue-600" />
            Ôn tập kiến thức
          </button>
          {onRefreshData && (
            <button
              type="button"
              onClick={onRefreshData}
              title="Làm mới dữ liệu"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              <span className="hidden sm:inline">Làm mới</span>
            </button>
          )}
        </div>
      </div>

      {/* Resume Unfinished Exam Banner */}
      {activeSession && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3">
          <div className="flex items-center gap-2.5 text-sm text-amber-900">
            <Clock className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              Đang làm dở: <strong>{activeSession.examTitle}</strong>
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onResumeSession}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5" />
              Làm tiếp
            </button>
            <button
              type="button"
              onClick={onDiscardSession}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Hủy
            </button>
          </div>
        </div>
      )}

      {/* Teacher Assigned Exams (Realtime) */}
      {activeAssignedExams.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
              Đề giáo viên giao ({activeAssignedExams.length})
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {activeAssignedExams.map((item) => {
              const subj = SUBJECT_INFO[item.subject];
              return (
                <div
                  key={item.id}
                  className="flex flex-col justify-between rounded-2xl border border-blue-200 bg-blue-50/40 p-4 shadow-2xs"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                        {subj.label}
                      </span>
                      {item.dueDate && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <Calendar className="h-3 w-3" />
                          Hạn: {item.dueDate}
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                      {item.title}
                    </h3>
                    {item.instructions && (
                      <p className="text-xs text-slate-600 line-clamp-2">
                        {item.instructions}
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartAssignedExam(item, 'mock')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Làm bài ngay
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartAssignedExam(item, 'practice')}
                      className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                    >
                      Ôn tập
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Weak Topics Quick Drill */}
      {weakRecs.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <h2 className="text-sm font-bold text-slate-800">
                Chuyên đề cần ôn thêm
              </h2>
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {weakRecs.map((rec) => (
              <button
                key={rec.topic}
                type="button"
                onClick={() => onStartWeakDrill(rec)}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:border-blue-300 hover:bg-blue-50/50 transition-colors cursor-pointer"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-bold text-slate-900 truncate">
                    {rec.label}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Đúng {rec.accuracyPercent}% · {rec.wrongCount} câu sai
                  </div>
                </div>
                <span className="shrink-0 rounded-lg bg-blue-600 px-2.5 py-1 text-[11px] font-semibold text-white">
                  Luyện
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* Subject Tabs + Filters */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {visibleSubjects.map((subId) => {
              const info = SUBJECT_INFO[subId];
              const active = selectedSubject === subId;
              return (
                <button
                  key={subId}
                  type="button"
                  onClick={() => onSelectSubject(subId)}
                  className={`rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 text-white'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {info.label} ({info.gradeRange})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm tên đề..."
                className="w-44 sm:w-56 rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs sm:text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>

            <select
              value={roundFilter}
              onChange={(e) =>
                setRoundFilter(e.target.value as 'all' | 'preliminary' | 'national_final')
              }
              aria-label="Lọc vòng thi"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700 focus:border-blue-500 focus:outline-none"
            >
              <option value="all">Tất cả vòng thi</option>
              <option value="preliminary">Vòng loại</option>
              <option value="national_final">Chung kết</option>
            </select>
          </div>
        </div>

        {/* Clean Exam Grid */}
        {filteredExams.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
            Không có đề nào khớp bộ lọc.
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredExams.map((exam) => {
              const best = bestScoreByExamId.get(exam.id);
              return (
                <div
                  key={exam.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 hover:border-blue-300 transition-colors"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                        {exam.yearLabel}
                      </span>
                      {best ? (
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                          <CheckCircle2 className="h-3 w-3" />
                          Cao nhất: {best.finalScore}/{best.maxScore}
                        </span>
                      ) : (
                        <span className="text-[11px] text-slate-400">Chưa làm</span>
                      )}
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2">
                      {exam.title}
                    </h3>

                    <div className="mt-2 flex items-center gap-3 text-xs text-slate-500">
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {exam.questions.length} câu
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {exam.durationMinutes} phút
                      </span>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onStartExam(exam.id, 'mock')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" />
                      Thi thử
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartExam(exam.id, 'practice')}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                    >
                      Ôn từng câu
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
