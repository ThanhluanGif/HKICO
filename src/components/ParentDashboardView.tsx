import React, { useMemo, useState } from 'react';
import {
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  RefreshCw,
  TrendingUp,
  UserRound,
} from 'lucide-react';
import {
  AssignedExamRecord,
  ClassGroup,
  ExamAttempt,
  ExamPaper,
  StudentKudoDoc,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import { analyzeTopicPerformance, formatDuration } from '../utils/scoring';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import {
  buildCompactParentWeeklyText,
  buildStudentWeeklyProgressSummary,
} from '../utils/weeklyProgressReport';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import { ParentCompanionPanel } from './ParentCompanionPanel';
import { SkillMapPanel } from './SkillMapPanel';
import { StreakAndBadgesStrip } from './StreakAndBadgesStrip';

interface ParentDashboardViewProps {
  parentUid?: string;
  parentName: string;
  linkedStudent: UserAccountDoc | null;
  studentClass: ClassGroup | null;
  attempts: ExamAttempt[];
  assignedExams: AssignedExamRecord[];
  exams: ExamPaper[];
  kudos?: StudentKudoDoc[];
  onKudoSent?: (created: StudentKudoDoc) => void;
  streakAndBadgesEnabled?: boolean;
  weeklyReportZaloEnabled?: boolean;
  onRefresh: () => void;
  loading?: boolean;
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  parentUid = '',
  parentName,
  linkedStudent,
  studentClass,
  attempts,
  assignedExams,
  exams,
  kudos = [],
  onKudoSent,
  streakAndBadgesEnabled = true,
  weeklyReportZaloEnabled = true,
  onRefresh,
  loading = false,
}) => {
  const [copiedReport, setCopiedReport] = useState(false);

  const streakSummary = useMemo(
    () => (streakAndBadgesEnabled ? evaluateStudentStreakAndBadges(attempts) : null),
    [attempts, streakAndBadgesEnabled]
  );

  const childTheme = useMemo(
    () =>
      resolveWorkspaceTheme({
        grade: linkedStudent?.grade,
        subject: linkedStudent?.preferredSubject,
        role: 'student',
      }),
    [linkedStudent?.grade, linkedStudent?.preferredSubject]
  );

  const avgAccuracy = useMemo(() => {
    if (attempts.length === 0) return 0;
    const sum = attempts.reduce((acc, a) => acc + a.score.accuracyPercent, 0);
    return Math.round(sum / attempts.length);
  }, [attempts]);

  const weakTopics = useMemo(() => {
    return analyzeTopicPerformance(attempts)
      .filter((t) => t.totalAttempted > 0 && t.accuracyPercent < 70)
      .slice(0, 4);
  }, [attempts]);

  const weeklySummary = useMemo(() => {
    if (!linkedStudent) return null;
    return buildStudentWeeklyProgressSummary({
      student: linkedStudent,
      classGroup: studentClass,
      attempts,
    });
  }, [linkedStudent, studentClass, attempts]);

  const activeAssignments = useMemo(
    () =>
      assignedExams.filter((a) => {
        if (a.status !== 'active') return false;
        if (a.targetStudentUids && a.targetStudentUids.length > 0) {
          return Boolean(linkedStudent && a.targetStudentUids.includes(linkedStudent.uid));
        }
        return true;
      }),
    [assignedExams, linkedStudent]
  );

  const handleCopyWeeklyReport = async () => {
    if (!weeklySummary) return;
    try {
      await navigator.clipboard.writeText(buildCompactParentWeeklyText(weeklySummary));
      setCopiedReport(true);
      window.setTimeout(() => setCopiedReport(false), 2000);
    } catch {
      // ignore clipboard errors
    }
  };

  const completedTitleSet = useMemo(
    () => new Set(attempts.map((a) => a.examTitle.trim().toLowerCase())),
    [attempts]
  );

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-800">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-slate-500">Phụ huynh: {parentName}</p>
              {linkedStudent && (
                <span
                  className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${childTheme.badgeClass}`}
                >
                  {childTheme.groupLabel} · {childTheme.languageLabel}
                </span>
              )}
            </div>
            <h1 className="mt-0.5 text-lg sm:text-xl font-extrabold tracking-tight text-[#0B2242]">
              {linkedStudent
                ? `Hành trình học tập của ${linkedStudent.displayName}`
                : 'Chưa liên kết học sinh'}
            </h1>
            {linkedStudent && (
              <p className="mt-0.5 text-xs text-slate-600">
                Mã HS: <span className="font-mono font-semibold text-[#0B2242]">{linkedStudent.accountCode}</span>
                {linkedStudent.grade ? ` · ${linkedStudent.grade}` : ''}
                {studentClass ? ` · Lớp ${studentClass.classCode} (${studentClass.className})` : ''}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          Làm mới
        </button>
      </div>

      {/* 3 Compact KPIs — So sánh với chính con, không xếp hạng áp lực */}
      <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white py-4 text-center">
        <div className="px-3">
          <dt className="text-xs font-medium text-slate-500">Số bài con đã làm</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
            {attempts.length}
          </dd>
        </div>
        <div className="px-3">
          <dt className="text-xs font-medium text-slate-500">Độ chính xác trung bình</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-sky-700 tabular-nums">
            {avgAccuracy}%
          </dd>
        </div>
        <div className="px-3">
          <dt className="text-xs font-medium text-slate-500">Bài thầy cô giao</dt>
          <dd className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
            {activeAssignments.length}
          </dd>
        </div>
      </dl>

      {/* Parent-Friendly Knowledge Graph Skill Map */}
      {linkedStudent && (
        <SkillMapPanel
          group={childTheme.group}
          attempts={attempts}
          exams={exams}
          readOnlyForParent
          studentName={linkedStudent.displayName}
        />
      )}

      {/* Streak & Earned Badges */}
      {streakSummary && linkedStudent && (
        <StreakAndBadgesStrip
          summary={streakSummary}
          compactTitle={`Chuỗi học tập & Huy hiệu của ${linkedStudent.displayName}`}
        />
      )}

      {/* Weekly Progress Report */}
      {weeklyReportZaloEnabled && weeklySummary && (
        <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-teal-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Phiếu nhận xét tuần của con
              </h2>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyWeeklyReport()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 cursor-pointer"
            >
              {copiedReport ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Đã sao chép
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Sao chép báo cáo
                </>
              )}
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-4 text-xs">
            <div className="rounded-xl border border-teal-100 bg-white px-3 py-2">
              <span className="text-slate-500">Số buổi vào app</span>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {weeklySummary.loginCount} lượt
              </p>
            </div>
            <div className="rounded-xl border border-teal-100 bg-white px-3 py-2">
              <span className="text-slate-500">Đề làm trong 7 ngày</span>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {weeklySummary.weeklyAttemptCount} bài
              </p>
            </div>
            <div className="rounded-xl border border-teal-100 bg-white px-3 py-2">
              <span className="text-slate-500">Độ chính xác tuần</span>
              <p className="mt-0.5 text-sm font-bold text-teal-700">
                {weeklySummary.weeklyAvgAccuracyPercent}%
              </p>
            </div>
            <div className="rounded-xl border border-teal-100 bg-white px-3 py-2">
              <span className="text-slate-500">Chuyên đề cần củng cố</span>
              <p className="mt-0.5 text-sm font-bold text-amber-700 truncate">
                {weeklySummary.weakestTopics[0]?.label || 'Ổn định'}
              </p>
            </div>
          </div>
          <p className="text-xs text-slate-700 leading-relaxed bg-white/80 rounded-xl border border-teal-100 px-3.5 py-2.5 whitespace-pre-line">
            {buildCompactParentWeeklyText(weeklySummary)}
          </p>
        </section>
      )}

      {/* Assigned Exams */}
      {activeAssignments.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Bài giáo viên giao</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {activeAssignments.map((item) => {
              const done = completedTitleSet.has(item.title.trim().toLowerCase());
              return (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"
                >
                  <div>
                    <div className="font-semibold text-slate-900">{item.title}</div>
                    <div className="text-xs text-slate-500">
                      {SUBJECT_INFO[item.subject].label}
                      {item.dueDate ? ` · Hạn: ${item.dueDate}` : ''}
                    </div>
                  </div>
                  <span
                    className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold ${
                      done
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-800'
                    }`}
                  >
                    {done ? (
                      <>
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        Đã làm
                      </>
                    ) : (
                      <>
                        <Clock className="h-3.5 w-3.5" />
                        Chưa làm
                      </>
                    )}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Parent Companion: Code-free Home Prompts + Kudos */}
      {linkedStudent && parentUid && onKudoSent && (
        <ParentCompanionPanel
          linkedStudent={linkedStudent}
          parentUid={parentUid}
          parentName={parentName}
          weakTopic={weakTopics[0]?.topic ?? null}
          subject={studentClass?.subject ?? linkedStudent.preferredSubject ?? 'blockly'}
          kudos={kudos}
          onKudoSent={onKudoSent}
        />
      )}

      {/* Weak Topics */}
      {weakTopics.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-amber-600" />
            <h2 className="text-sm font-bold text-slate-900">Chuyên đề con cần ôn thêm</h2>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {weakTopics.map((topic) => (
              <div
                key={topic.topic}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs"
              >
                <span className="font-semibold text-slate-800">{topic.label}</span>
                <span className="font-bold text-amber-700">
                  {topic.accuracyPercent}% đúng ({topic.wrongCount} sai)
                </span>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Recent Attempts */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-slate-600" />
          <h2 className="text-sm font-bold text-slate-900">Lịch sử làm bài gần đây</h2>
        </div>

        {attempts.length === 0 ? (
          <p className="text-sm text-slate-500 py-4 text-center">
            Học sinh chưa có bài làm nào trên hệ thống.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {attempts.slice(0, 20).map((att) => (
              <div
                key={att.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
              >
                <div>
                  <div className="font-semibold text-slate-900">{att.examTitle}</div>
                  <div className="text-xs text-slate-500">
                    {new Date(att.completedAt).toLocaleString('vi-VN')} ·{' '}
                    {formatDuration(att.durationSeconds)}
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold text-blue-700">
                    {att.score.finalScore}/{att.score.maxScore} điểm
                  </div>
                  <div className="text-xs text-slate-500">
                    Đúng {att.score.correctCount}/{att.score.totalQuestions} (
                    {att.score.accuracyPercent}%)
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
