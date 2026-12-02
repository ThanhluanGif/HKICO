import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  Award,
  BarChart3,
  BookOpen,
  CheckCircle2,
  Clock,
  Eye,
  Filter,
  Loader2,
  MessageSquare,
  RefreshCw,
  Search,
  Sparkles,
  Target,
  TrendingUp,
} from 'lucide-react';
import {
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  ProvisionedStudentAccount,
  SUBJECT_INFO,
  TopicCategory,
} from '../types/exam';
import { formatFriendlyFirestoreError } from '../firebase';
import { loadStudentsAttemptsBatch } from '../services/accountService';
import { getSubjectByGrade, resolveCurrentGrade } from '../utils/accountValidation';
import {
  analyzeTopicPerformance,
  calculateStudyStreak,
  filterAttemptsBySubject,
  formatDuration,
} from '../utils/scoring';
import { StudentAvatar } from './StudentAvatar';

interface StudentProgressMatrixProps {
  classes: ClassGroup[];
  accounts: ProvisionedStudentAccount[];
  exams: ExamPaper[];
  allowedSubjects: CourseSubject[];
  onInspectStudent: (acc: ProvisionedStudentAccount) => void;
  onMessageStudent?: (acc: ProvisionedStudentAccount) => void;
  onCreateRoadmapForStudent?: (acc: ProvisionedStudentAccount) => void;
}

export const StudentProgressMatrix: React.FC<StudentProgressMatrixProps> = ({
  classes,
  accounts,
  exams,
  allowedSubjects,
  onInspectStudent,
  onMessageStudent,
  onCreateRoadmapForStudent,
}) => {
  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => activeClasses[0]?.id ?? 'ALL'
  );
  const [selectedSubject, setSelectedSubject] = useState<CourseSubject>(
    () => activeClasses[0]?.subject ?? allowedSubjects[0] ?? 'blockly'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activityFilter, setActivityFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [attemptsByStudent, setAttemptsByStudent] = useState<Record<string, ExamAttempt[]>>({});
  const [loading, setLoading] = useState(false);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const loadedIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (selectedClassId !== 'ALL' && !activeClasses.some((c) => c.id === selectedClassId)) {
      if (activeClasses.length > 0) {
        setSelectedClassId(activeClasses[0].id);
        setSelectedSubject(activeClasses[0].subject);
      } else {
        setSelectedClassId('ALL');
      }
    }
  }, [activeClasses, selectedClassId]);

  const selectedClass = useMemo(
    () => activeClasses.find((c) => c.id === selectedClassId) ?? null,
    [activeClasses, selectedClassId]
  );

  useEffect(() => {
    if (selectedClass) {
      setSelectedSubject(selectedClass.subject);
    }
  }, [selectedClass]);

  const scopedStudents = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts
      .filter((a) => {
        if (selectedClassId !== 'ALL') {
          return a.classId === selectedClassId;
        }
        const subj = a.preferredSubject ?? getSubjectByGrade(a.grade);
        return allowedSubjects.includes(subj);
      })
      .filter((a) => {
        if (!q) return true;
        return (
          a.fullName.toLowerCase().includes(q) ||
          a.studentCode.toLowerCase().includes(q) ||
          a.school.toLowerCase().includes(q)
        );
      });
  }, [accounts, selectedClassId, allowedSubjects, searchQuery]);

  const handleLoadProgress = async (
    targetStudents = scopedStudents,
    forceRefresh = true
  ) => {
    const toFetch = forceRefresh
      ? targetStudents
      : targetStudents.filter((s) => !loadedIdsRef.current.has(s.id));
    if (toFetch.length === 0) {
      setLoadedOnce(true);
      return;
    }
    setLoading(true);
    setLoadError(null);
    try {
      const map = await loadStudentsAttemptsBatch(toFetch);
      for (const s of toFetch) loadedIdsRef.current.add(s.id);
      setAttemptsByStudent((prev) => ({ ...prev, ...map }));
      setLoadedOnce(true);
    } catch (error) {
      setLoadError(formatFriendlyFirestoreError(error, 'tải dữ liệu bài làm học sinh'));
    } finally {
      setLoading(false);
    }
  };

  const scopedStudentIdsKey = useMemo(
    () => scopedStudents.map((s) => s.id).join(','),
    [scopedStudents]
  );

  useEffect(() => {
    const uncached = scopedStudents.filter((s) => !loadedIdsRef.current.has(s.id));
    if (uncached.length > 0 && uncached.length <= 15) {
      void handleLoadProgress(uncached, false);
    } else if (scopedStudents.length === 0 || uncached.length === 0) {
      setLoadedOnce(true);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, scopedStudentIdsKey]);

  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === selectedSubject).sort((a, b) => a.id - b.id),
    [exams, selectedSubject]
  );

  const studentRows = useMemo(() => {
    return scopedStudents
      .map((acc) => {
        const allAttempts = attemptsByStudent[acc.id] ?? [];
        const subjAttempts = filterAttemptsBySubject(allAttempts, selectedSubject);
        const bestByExamId = new Map<number, ExamAttempt>();
        for (const att of subjAttempts) {
          if (typeof att.examId !== 'number') continue;
          const prev = bestByExamId.get(att.examId);
          if (
            !prev ||
            att.score.finalScore / Math.max(1, att.score.maxScore) >
              prev.score.finalScore / Math.max(1, prev.score.maxScore)
          ) {
            bestByExamId.set(att.examId, att);
          }
        }
        const avgAccuracy =
          subjAttempts.length > 0
            ? Math.round(
                subjAttempts.reduce((s, a) => s + a.score.accuracyPercent, 0) /
                  subjAttempts.length
              )
            : 0;
        const totalDuration = subjAttempts.reduce((s, a) => s + a.durationSeconds, 0);
        const streak = calculateStudyStreak(allAttempts);
        const latestAt = allAttempts[0]?.completedAt ?? null;
        return {
          account: acc,
          allAttempts,
          subjAttempts,
          bestByExamId,
          completedExamCount: bestByExamId.size,
          avgAccuracy,
          totalDuration,
          streak,
          latestAt,
        };
      })
      .filter((row) => {
        if (activityFilter === 'active') return row.allAttempts.length > 0;
        if (activityFilter === 'inactive') return row.allAttempts.length === 0;
        return true;
      });
  }, [scopedStudents, attemptsByStudent, selectedSubject, activityFilter]);

  const classAnalytics = useMemo(() => {
    const activeCount = studentRows.filter((r) => r.subjAttempts.length > 0).length;
    const totalAttempts = studentRows.reduce((s, r) => s + r.subjAttempts.length, 0);
    const avgClassAccuracy =
      activeCount > 0
        ? Math.round(
            studentRows
              .filter((r) => r.subjAttempts.length > 0)
              .reduce((s, r) => s + r.avgAccuracy, 0) / activeCount
          )
        : 0;

    const combinedAttempts = studentRows.flatMap((r) => r.subjAttempts);
    const topicPerf = analyzeTopicPerformance(combinedAttempts).filter(
      (t) => t.totalAttempted > 0
    );
    const weakestTopic = topicPerf[0] ?? null;

    return {
      totalStudents: studentRows.length,
      activeCount,
      totalAttempts,
      avgClassAccuracy,
      weakestTopic,
    };
  }, [studentRows]);

  return (
    <div className="space-y-5">
      {/* Filter & Class Selector Bar */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-blue-700" aria-hidden="true" />
              Theo dõi tiến độ học tập & Bài làm học sinh
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Xem học sinh trong lớp đã hoàn thành những đề nào, độ chính xác từng bài và chuyên đề còn yếu.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void handleLoadProgress(scopedStudents)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            {loading ? 'Đang đồng bộ bài làm...' : 'Làm mới dữ liệu bài làm'}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label htmlFor="track-class" className="text-xs font-semibold text-slate-700 block">
              Lọc theo lớp học
            </label>
            <select
              id="track-class"
              value={selectedClassId}
              onChange={(e) => setSelectedClassId(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white"
            >
              <option value="ALL">Tất cả học sinh thuộc quyền quản lý</option>
              {activeClasses.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.classCode} — {cls.className} ({SUBJECT_INFO[cls.subject].label})
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="track-subject" className="text-xs font-semibold text-slate-700 block">
              Bộ đề theo môn
            </label>
            <select
              id="track-subject"
              value={selectedSubject}
              disabled={Boolean(selectedClass)}
              onChange={(e) => setSelectedSubject(e.target.value as CourseSubject)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 bg-white disabled:bg-slate-100"
            >
              {allowedSubjects.map((s) => (
                <option key={s} value={s}>
                  {SUBJECT_INFO[s].title} ({SUBJECT_INFO[s].examCount} đề)
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="track-activity" className="text-xs font-semibold text-slate-700 block">
              Trạng thái luyện tập
            </label>
            <div className="relative">
              <Filter className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <select
                id="track-activity"
                value={activityFilter}
                onChange={(e) => setActivityFilter(e.target.value as 'all' | 'active' | 'inactive')}
                className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-sm text-slate-900 bg-white"
              >
                <option value="all">Tất cả học sinh</option>
                <option value="active">Đã có bài nộp</option>
                <option value="inactive">Chưa làm bài nào</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="track-search" className="text-xs font-semibold text-slate-700 block">
              Tìm học sinh
            </label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                id="track-search"
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tên, mã TE-, trường..."
                className="w-full rounded-lg border border-slate-300 pl-8 pr-3 py-2 text-sm text-slate-900"
              />
            </div>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Tỉ lệ tham gia làm bài</span>
            <Activity className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            {classAnalytics.activeCount}/{classAnalytics.totalStudents}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {classAnalytics.totalStudents > 0
              ? `${Math.round((classAnalytics.activeCount / classAnalytics.totalStudents) * 100)}% học sinh đã nộp bài ${SUBJECT_INFO[selectedSubject].label}`
              : 'Chưa có học sinh trong phạm vi lọc'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Tổng lượt hoàn thành</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            {classAnalytics.totalAttempts}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Lượt nộp bài môn {SUBJECT_INFO[selectedSubject].label}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Độ chính xác TB</span>
            <TrendingUp className="h-4 w-4 text-indigo-600" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-2xl font-extrabold text-slate-900 font-mono tabular-nums">
            {classAnalytics.avgClassAccuracy}%
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">
            Trung bình trên các học sinh đã làm bài
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span>Chuyên đề cần củng cố</span>
            <Target className="h-4 w-4 text-amber-600" aria-hidden="true" />
          </div>
          <div className="mt-1.5 text-sm font-bold text-slate-900 truncate">
            {classAnalytics.weakestTopic
              ? getTopicLabelForSubject(
                  classAnalytics.weakestTopic.topic as TopicCategory,
                  selectedSubject
                )
              : 'Chưa đủ dữ liệu'}
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5 font-mono tabular-nums">
            {classAnalytics.weakestTopic
              ? `Độ chính xác lớp: ${classAnalytics.weakestTopic.accuracyPercent}%`
              : 'Đợi học sinh nộp bài để phân tích'}
          </p>
        </div>
      </div>

      {/* Exam Completion Matrix Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
            <BookOpen className="h-4 w-4 text-blue-700" aria-hidden="true" />
            <span>
              Ma trận hoàn thành {subjectExams.length} đề {SUBJECT_INFO[selectedSubject].label} ({studentRows.length} học sinh)
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-emerald-500" /> ≥80%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> 50–79%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-rose-400" /> &lt;50%
            </span>
            <span className="inline-flex items-center gap-1">
              <span className="h-2.5 w-2.5 rounded-xs bg-slate-200" /> Chưa làm
            </span>
          </div>
        </div>

        {!loadedOnce && loading ? (
          <div className="p-10 text-center text-sm text-slate-600 flex items-center justify-center gap-2">
            <Loader2 className="h-4 w-4 animate-spin text-blue-700" aria-hidden="true" />
            Đang tải lịch sử làm bài của học sinh...
          </div>
        ) : studentRows.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Không có học sinh nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/50 text-slate-600">
                  <th className="py-3 px-4 font-bold sticky left-0 bg-slate-50 z-10 min-w-[210px]">
                    Học sinh
                  </th>
                  <th className="py-3 px-3 font-bold text-center whitespace-nowrap">
                    Đã làm
                  </th>
                  <th className="py-3 px-3 font-bold text-center whitespace-nowrap">
                    Chính xác TB
                  </th>
                  {subjectExams.map((ex, idx) => (
                    <th
                      key={ex.id}
                      title={ex.title}
                      className="py-3 px-2 font-bold text-center whitespace-nowrap min-w-[64px]"
                    >
                      Đề {idx + 1}
                    </th>
                  ))}
                  <th className="py-3 px-3 font-bold text-center whitespace-nowrap">
                    Hoạt động
                  </th>
                  <th className="py-3 px-4 font-bold text-right whitespace-nowrap">
                    Thao tác
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {studentRows.map((row) => {
                  const acc = row.account;
                  const currentGrade = resolveCurrentGrade(
                    acc.grade,
                    acc.gradeBaseYear,
                    acc.createdAt
                  );
                  return (
                    <tr key={acc.id} className="hover:bg-blue-50/30 transition-colors">
                      <td className="py-3 px-4 sticky left-0 bg-white z-10 border-r border-slate-100">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar avatarId={acc.avatarId} size="sm" />
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate max-w-[160px]">
                              {acc.fullName}
                            </div>
                            <div className="text-[11px] text-slate-500 font-mono truncate">
                              {acc.studentCode} · {currentGrade}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-bold text-slate-900 tabular-nums">
                        {row.completedExamCount}/{subjectExams.length}
                        <div className="text-[10px] font-normal text-slate-500">
                          {row.subjAttempts.length} lượt
                        </div>
                      </td>

                      <td className="py-3 px-3 text-center font-mono font-bold tabular-nums">
                        {row.subjAttempts.length > 0 ? (
                          <span
                            className={`inline-flex items-center rounded-md px-2 py-0.5 ${
                              row.avgAccuracy >= 80
                                ? 'bg-emerald-50 text-emerald-700'
                                : row.avgAccuracy >= 50
                                ? 'bg-amber-50 text-amber-700'
                                : 'bg-rose-50 text-rose-700'
                            }`}
                          >
                            {row.avgAccuracy}%
                          </span>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>

                      {subjectExams.map((ex) => {
                        const best = row.bestByExamId.get(ex.id);
                        if (!best) {
                          return (
                            <td key={ex.id} className="py-3 px-1.5 text-center">
                              <span className="inline-block w-12 rounded-md bg-slate-100 py-1 text-[11px] text-slate-400 font-mono">
                                —
                              </span>
                            </td>
                          );
                        }
                        const pct = best.score.accuracyPercent;
                        const badgeClass =
                          pct >= 80
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                            : pct >= 50
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-rose-50 text-rose-800 border-rose-200';
                        return (
                          <td key={ex.id} className="py-3 px-1.5 text-center">
                            <span
                              title={`${ex.title}: ${best.score.finalScore}/${best.score.maxScore} (${pct}%)`}
                              className={`inline-block w-12 rounded-md border py-1 text-[11px] font-bold font-mono tabular-nums ${badgeClass}`}
                            >
                              {best.score.finalScore}đ
                            </span>
                          </td>
                        );
                      })}

                      <td className="py-3 px-3 text-center whitespace-nowrap text-[11px] text-slate-600">
                        {row.latestAt ? (
                          <div className="space-y-0.5">
                            <div className="inline-flex items-center gap-1 font-medium text-slate-800">
                              <Clock className="h-3 w-3 text-slate-400" aria-hidden="true" />
                              {new Date(row.latestAt).toLocaleDateString('vi-VN')}
                            </div>
                            <div className="text-[10px] text-slate-500">
                              {formatDuration(row.totalDuration)} · {row.streak} ngày streak
                            </div>
                          </div>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-slate-400">
                            <Award className="h-3 w-3" aria-hidden="true" /> Chưa thi
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onInspectStudent(acc)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-blue-50 hover:border-blue-200 hover:text-blue-700 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            Chi tiết
                          </button>
                          {onCreateRoadmapForStudent && (
                            <button
                              type="button"
                              onClick={() => onCreateRoadmapForStudent(acc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 hover:bg-indigo-100 cursor-pointer"
                            >
                              <Sparkles className="h-3 w-3" aria-hidden="true" />
                              Lộ trình AI
                            </button>
                          )}
                          {onMessageStudent && (
                            <button
                              type="button"
                              onClick={() => onMessageStudent(acc)}
                              className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                            >
                              <MessageSquare className="h-3 w-3" aria-hidden="true" />
                              Nhắn
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {loadError && (
              <p
                role="alert"
                className="m-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
              >
                {loadError}
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
