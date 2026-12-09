import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Check,
  Copy,
  Loader2,
  RefreshCw,
} from 'lucide-react';
import {
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  Question,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import {
  loadStudentsAttemptsBatch,
  userDocToProvisionedStudent,
} from '../services/accountService';
import { aggregateClassWrongQuestions } from '../utils/roleHubLogic';
import {
  buildClassWeeklyZaloDigest,
  buildStudentWeeklyProgressSummary,
} from '../utils/weeklyProgressReport';
import { RetentionAndClanPanel } from './RetentionAndClanPanel';
import { StudentProgressMatrix } from './StudentProgressMatrix';

interface TeacherReportsPanelProps {
  users: UserAccountDoc[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  questionsMap: Map<string, Question>;
  allowedSubjects: CourseSubject[];
  openReportsCount?: number;
  anonymizeNames?: boolean;
  onInspectStudentProfile?: (uid: string) => void;
  onOpenMessages?: () => void;
}

export const TeacherReportsPanel: React.FC<TeacherReportsPanelProps> = ({
  users,
  classes,
  exams,
  questionsMap,
  allowedSubjects,
  openReportsCount = 0,
  anonymizeNames = false,
  onOpenMessages,
}) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(
    () => classes[0]?.id ?? 'ALL'
  );
  const [subjectFilter, setSubjectFilter] = useState<CourseSubject | 'all'>('all');
  const [attemptsMap, setAttemptsMap] = useState<Record<string, ExamAttempt[]>>({});
  const [loading, setLoading] = useState(false);
  const [copiedDigest, setCopiedDigest] = useState(false);

  const allStudents = useMemo(
    () =>
      users.filter(
        (u) =>
          u.role === 'student' &&
          (u.accountCode || u.studentCode).toUpperCase() !== 'ADMIN'
      ),
    [users]
  );

  const scopedStudents = useMemo(
    () =>
      selectedClassId === 'ALL'
        ? allStudents
        : allStudents.filter((s) => (s.classId || '') === selectedClassId),
    [allStudents, selectedClassId]
  );

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  const loadAttempts = async () => {
    const uids = scopedStudents.map((s) => s.uid);
    if (uids.length === 0) {
      setAttemptsMap({});
      return;
    }
    setLoading(true);
    try {
      const map = await loadStudentsAttemptsBatch(uids, 80);
      setAttemptsMap(map);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadAttempts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedClassId, scopedStudents.length]);

  const topWrongQuestions = useMemo(
    () =>
      aggregateClassWrongQuestions({
        attemptsByStudent: scopedStudents.map((s) => ({
          studentName: s.displayName,
          attempts: attemptsMap[s.uid] ?? [],
        })),
        questionsMap,
        subjectFilter,
        limitCount: 15,
      }),
    [scopedStudents, attemptsMap, questionsMap, subjectFilter]
  );

  const summaryKpis = useMemo(() => {
    const allAtt = scopedStudents.flatMap((s) => attemptsMap[s.uid] ?? []);
    const activeStudents = scopedStudents.filter((s) => (attemptsMap[s.uid]?.length ?? 0) > 0)
      .length;
    const avgAccuracy =
      allAtt.length > 0
        ? Math.round(allAtt.reduce((sum, a) => sum + a.score.accuracyPercent, 0) / allAtt.length)
        : 0;
    return {
      totalStudents: scopedStudents.length,
      activeStudents,
      totalAttempts: allAtt.length,
      avgAccuracy,
    };
  }, [scopedStudents, attemptsMap]);

  const handleCopyZaloDigest = async () => {
    if (!selectedClass) return;
    const summaries = scopedStudents.map((student) =>
      buildStudentWeeklyProgressSummary({
        student,
        classGroup: selectedClass,
        attempts: attemptsMap[student.uid] ?? [],
      })
    );
    const text = buildClassWeeklyZaloDigest(summaries, selectedClass);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDigest(true);
      window.setTimeout(() => setCopiedDigest(false), 2200);
    } catch {
      // ignore clipboard errors
    }
  };

  const provisionedAccounts = useMemo(
    () => allStudents.map(userDocToProvisionedStudent),
    [allStudents]
  );

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Header & Class Selector */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 border border-sky-200 px-3 py-0.5 text-xs font-bold text-sky-800">
            <BarChart3 className="h-3.5 w-3.5" aria-hidden="true" />
            Thống kê lớp &amp; Câu nhiều học sinh làm sai
          </div>
          <h1 className="text-xl font-extrabold text-[#0B2242]">
            Báo cáo chất lượng giảng dạy
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Theo dõi tỷ lệ hoàn thành, điểm trung bình lớp, danh sách câu hỏi nhiều em hay nhầm nhất và xuất báo cáo tuần gửi Zalo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            aria-label="Chọn lớp cần báo cáo"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-bold text-[#0B2242]"
          >
            <option value="ALL">Tất cả lớp ({allStudents.length} HS)</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.classCode} — {c.className}
              </option>
            ))}
          </select>

          {selectedClass && (
            <button
              type="button"
              onClick={() => void handleCopyZaloDigest()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-teal-50 hover:bg-teal-100 px-3.5 py-2 text-xs font-bold text-teal-800 cursor-pointer"
            >
              {copiedDigest ? (
                <>
                  <Check className="h-4 w-4" aria-hidden="true" />
                  Đã chép báo cáo Zalo
                </>
              ) : (
                <>
                  <Copy className="h-4 w-4" aria-hidden="true" />
                  Chép báo cáo tuần Zalo
                </>
              )}
            </button>
          )}

          <button
            type="button"
            onClick={() => void loadAttempts()}
            disabled={loading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-3.5 py-2 text-xs font-bold text-white disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
            Làm mới
          </button>
        </div>
      </section>

      {/* 4 Compact Class KPIs */}
      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Học sinh tham gia làm bài</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
            {summaryKpis.activeStudents}/{summaryKpis.totalStudents}
          </dd>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Tổng lượt nộp bài</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-sky-700 tabular-nums">
            {summaryKpis.totalAttempts}
          </dd>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Độ chính xác trung bình</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-emerald-700 tabular-nums">
            {summaryKpis.avgAccuracy}%
          </dd>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <dt className="text-xs font-semibold text-slate-500">Câu hỏi cần chữa trên lớp</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-rose-700 tabular-nums">
            {topWrongQuestions.length}
          </dd>
        </div>
      </dl>

      {/* TOP MOST-MISSED CLASS QUESTIONS */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4.5 w-4.5 text-rose-600" aria-hidden="true" />
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                Các câu nhiều học sinh làm sai nhất
              </h2>
              <p className="text-xs text-slate-500">
                Ưu tiên chữa trực tiếp các câu có tỷ lệ sai cao trong buổi học tới.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {loading && <Loader2 className="h-4 w-4 animate-spin text-sky-600" />}
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as CourseSubject | 'all')}
              aria-label="Lọc câu sai theo môn"
              className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              <option value="all">Tất cả môn</option>
              <option value="scratch">Scratch</option>
              <option value="blockly">Blockly</option>
              <option value="python">Python</option>
            </select>
          </div>
        </div>

        {topWrongQuestions.length === 0 ? (
          <p className="py-6 text-center text-xs sm:text-sm text-slate-500">
            {loading
              ? 'Đang tổng hợp dữ liệu câu sai từ bài làm của lớp...'
              : 'Chưa ghi nhận câu hỏi nào bị sai trong phạm vi lớp / môn đang chọn.'}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                  <th scope="col" className="py-2 pr-3">Câu hỏi &amp; Chuyên đề</th>
                  <th scope="col" className="py-2 px-3 whitespace-nowrap">Môn</th>
                  <th scope="col" className="py-2 px-3 text-right whitespace-nowrap">Số lượt sai</th>
                  <th scope="col" className="py-2 pl-3 whitespace-nowrap">Học sinh hay nhầm</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {topWrongQuestions.map((item) => (
                  <tr key={item.questionId} className="align-top hover:bg-slate-50/70">
                    <td className="py-3 pr-3 max-w-md">
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="font-mono text-[11px] font-bold text-slate-500">
                          {item.questionId}
                        </span>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-700">
                          {item.topicLabel}
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-[#0B2242] line-clamp-2">
                        {item.prompt}
                      </p>
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                        {SUBJECT_INFO[item.subject].label}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right whitespace-nowrap">
                      <div className="font-mono font-extrabold text-rose-700 tabular-nums">
                        {item.wrongCount}/{item.totalAnswers}
                      </div>
                      <div className="text-[11px] font-semibold text-rose-600 tabular-nums">
                        {item.wrongRatePercent}% sai
                      </div>
                    </td>
                    <td className="py-3 pl-3 text-xs text-slate-600 max-w-[220px]">
                      {item.studentNames.slice(0, 3).join(', ')}
                      {item.studentNames.length > 3
                        ? ` +${item.studentNames.length - 3} em khác`
                        : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RETENTION & CLAN STANDINGS (WHEN A SPECIFIC CLASS IS SELECTED) */}
      {selectedClassId !== 'ALL' && (
        <RetentionAndClanPanel
          classes={classes}
          selectedClassId={selectedClassId}
          allStudents={allStudents}
          attemptsMap={attemptsMap}
          openReportsCount={openReportsCount}
          anonymizeNames={anonymizeNames}
        />
      )}

      {/* FULL CLASS PROGRESS MATRIX */}
      <StudentProgressMatrix
        classes={classes}
        accounts={provisionedAccounts}
        exams={exams}
        allowedSubjects={allowedSubjects}
        onInspectStudent={() => {}}
        onMessageStudent={onOpenMessages ? () => onOpenMessages() : undefined}
      />
    </div>
  );
};
