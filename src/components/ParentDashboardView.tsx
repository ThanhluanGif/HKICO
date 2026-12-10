import React, { useMemo, useState } from 'react';
import {
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Copy,
  FileText,
  MessageSquare,
  RefreshCw,
  TrendingUp,
  UserRound,
  Users,
} from 'lucide-react';
import {
  AssignedExamRecord,
  AttemptReviewDoc,
  ClassGroup,
  ExamAttempt,
  ExamPaper,
  ParentReminderPref,
  StudentKudoDoc,
  SUBJECT_INFO,
  UserAccountDoc,
} from '../types/exam';
import {
  DEFAULT_PARENT_REMINDER_PREF,
  sanitizeParentReminderPref,
} from '../utils/roleHubLogic';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import { analyzeTopicPerformance, formatDuration } from '../utils/scoring';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import {
  buildCompactParentWeeklyText,
  buildStudentWeeklyProgressSummary,
} from '../utils/weeklyProgressReport';
import { ParentCompanionPanel } from './ParentCompanionPanel';
import { SkillMapPanel } from './SkillMapPanel';
import { StreakAndBadgesStrip } from './StreakAndBadgesStrip';
import { StudentProgressChart } from './StudentProgressChart';

export type ParentHubSection = 'overview' | 'results' | 'schedule';

interface ParentDashboardViewProps {
  section?: ParentHubSection;
  parentUid?: string;
  parentName: string;
  linkedStudent: UserAccountDoc | null;
  linkedChildren?: UserAccountDoc[];
  onSelectChild?: (studentUid: string) => void;
  studentClass: ClassGroup | null;
  attempts: ExamAttempt[];
  assignedExams: AssignedExamRecord[];
  exams: ExamPaper[];
  kudos?: StudentKudoDoc[];
  attemptReviews?: AttemptReviewDoc[];
  onKudoSent?: (created: StudentKudoDoc) => void;
  onOpenMessages?: () => void;
  streakAndBadgesEnabled?: boolean;
  weeklyReportZaloEnabled?: boolean;
  reminderPref?: ParentReminderPref;
  onSaveReminderPref?: (next: ParentReminderPref) => Promise<void> | void;
  onRefresh: () => void;
  loading?: boolean;
}

const PARENT_REMINDER_KEY_PREFIX = 'hkico_parent_reminder_v1_';

function loadReminderPref(uid: string): ParentReminderPref {
  try {
    const raw = localStorage.getItem(`${PARENT_REMINDER_KEY_PREFIX}${uid || 'guest'}`);
    if (!raw) return { ...DEFAULT_PARENT_REMINDER_PREF };
    return sanitizeParentReminderPref(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_PARENT_REMINDER_PREF };
  }
}

export const ParentDashboardView: React.FC<ParentDashboardViewProps> = ({
  section = 'overview',
  parentUid = '',
  parentName,
  linkedStudent,
  linkedChildren = [],
  onSelectChild,
  studentClass,
  attempts,
  assignedExams,
  exams,
  kudos = [],
  attemptReviews = [],
  onKudoSent,
  onOpenMessages,
  streakAndBadgesEnabled = true,
  weeklyReportZaloEnabled = true,
  reminderPref: reminderPrefProp,
  onSaveReminderPref,
  onRefresh,
  loading = false,
}) => {
  const [copiedReport, setCopiedReport] = useState(false);
  const [localReminderPref, setLocalReminderPref] = useState<ParentReminderPref>(() =>
    reminderPrefProp ?? loadReminderPref(parentUid)
  );
  const reminderPref = reminderPrefProp ?? localReminderPref;
  const [reminderSaved, setReminderSaved] = useState(false);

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

  const topicStats = useMemo(
    () => analyzeTopicPerformance(attempts).filter((t) => t.totalAttempted > 0),
    [attempts]
  );

  const strongTopics = useMemo(
    () =>
      [...topicStats]
        .filter((t) => t.accuracyPercent >= 75)
        .sort((a, b) => b.accuracyPercent - a.accuracyPercent)
        .slice(0, 3),
    [topicStats]
  );

  const weakTopics = useMemo(
    () =>
      [...topicStats]
        .filter((t) => t.accuracyPercent < 75)
        .sort((a, b) => a.accuracyPercent - b.accuracyPercent)
        .slice(0, 4),
    [topicStats]
  );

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

  const completedTitleSet = useMemo(
    () => new Set(attempts.map((a) => a.examTitle.trim().toLowerCase())),
    [attempts]
  );

  const reviewByAttemptId = useMemo(() => {
    const map = new Map<string, AttemptReviewDoc>();
    for (const r of attemptReviews) {
      if (r.targetType === 'exam') map.set(r.attemptId, r);
    }
    return map;
  }, [attemptReviews]);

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

  const handleSaveReminder = (next: ParentReminderPref) => {
    const clean = sanitizeParentReminderPref(next);
    setLocalReminderPref(clean);
    try {
      localStorage.setItem(
        `${PARENT_REMINDER_KEY_PREFIX}${parentUid || 'guest'}`,
        JSON.stringify(clean)
      );
    } catch {
      // ignore storage errors
    }
    void onSaveReminderPref?.(clean);
    setReminderSaved(true);
    window.setTimeout(() => setReminderSaved(false), 1800);
  };

  const sectionTitle =
    section === 'results'
      ? `Kết quả & So sánh điểm của ${linkedStudent?.displayName ?? 'con'}`
      : section === 'schedule'
      ? `Lịch thi, Bài giao & Nhắc học`
      : linkedStudent
      ? `Tổng quan học tập của ${linkedStudent.displayName}`
      : 'Chưa liên kết học sinh';

  const childSubject =
    studentClass?.subject ?? linkedStudent?.preferredSubject ?? 'blockly';

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-6 space-y-6">
      {/* Shared Parent Header + Multi-Child Switcher */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-teal-200 bg-teal-50 text-teal-800">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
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
                {sectionTitle}
              </h1>
              {linkedStudent && (
                <p className="mt-0.5 text-xs text-slate-600">
                  Mã HS:{' '}
                  <span className="font-mono font-semibold text-[#0B2242]">
                    {linkedStudent.accountCode}
                  </span>
                  {linkedStudent.grade ? ` · ${linkedStudent.grade}` : ''}
                  {studentClass ? ` · Lớp ${studentClass.classCode} (${studentClass.className})` : ''}
                </p>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {onOpenMessages && (
              <button
                type="button"
                onClick={onOpenMessages}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 hover:bg-sky-100 px-3.5 py-2 text-xs font-bold text-sky-800 cursor-pointer"
              >
                <MessageSquare className="h-4 w-4" aria-hidden="true" />
                Nhắn giáo viên
              </button>
            )}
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
        </div>

        {/* Multi-child selector pills when parent has 2+ linked children */}
        {linkedChildren.length > 1 && onSelectChild && (
          <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
            <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500">
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Chọn con:
            </span>
            {linkedChildren.map((child) => {
              const isSelected = child.uid === linkedStudent?.uid;
              return (
                <button
                  key={child.uid}
                  type="button"
                  onClick={() => onSelectChild(child.uid)}
                  className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    isSelected
                      ? 'border-[#0B2242] bg-[#0B2242] text-white'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {child.displayName} ({child.accountCode})
                </button>
              );
            })}
          </div>
        )}
      </section>

      {/* =====================================================================
          SECTION 1: TỔNG QUAN CON (OVERVIEW)
          ===================================================================== */}
      {section === 'overview' && (
        <>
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
              <dt className="text-xs font-medium text-slate-500">Chuỗi ngày học</dt>
              <dd className="mt-1 font-mono text-2xl font-extrabold text-amber-600 tabular-nums">
                {streakSummary?.currentStreakDays ?? 0} ngày
              </dd>
            </div>
          </dl>

          {/* Strengths & Weaknesses */}
          {(strongTopics.length > 0 || weakTopics.length > 0) && (
            <div className="grid gap-4 sm:grid-cols-2">
              <section className="rounded-2xl border border-emerald-200 bg-emerald-50/40 p-5 space-y-2.5">
                <h2 className="text-sm font-extrabold text-emerald-900">
                  Điểm mạnh nổi bật của con
                </h2>
                {strongTopics.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Cần thêm dữ liệu bài làm để xác định nhóm kỹ năng mạnh nhất.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {strongTopics.map((topic) => (
                      <div
                        key={topic.topic}
                        className="flex items-center justify-between rounded-xl border border-emerald-200 bg-white px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-[#0B2242]">{topic.label}</span>
                        <span className="font-mono font-extrabold text-emerald-700 tabular-nums">
                          {topic.accuracyPercent}% đúng
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-amber-200 bg-amber-50/40 p-5 space-y-2.5">
                <div className="flex items-center gap-1.5">
                  <TrendingUp className="h-4 w-4 text-amber-700" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-amber-900">
                    Chuyên đề con cần ôn thêm
                  </h2>
                </div>
                {weakTopics.length === 0 ? (
                  <p className="text-xs text-slate-600">
                    Tuyệt vời! Các chuyên đề con đã làm đều đạt từ 75% trở lên.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {weakTopics.map((topic) => (
                      <div
                        key={topic.topic}
                        className="flex items-center justify-between rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs"
                      >
                        <span className="font-bold text-[#0B2242]">{topic.label}</span>
                        <span className="font-mono font-extrabold text-amber-800 tabular-nums">
                          {topic.accuracyPercent}% ({topic.wrongCount} sai)
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}

          {linkedStudent && (
            <SkillMapPanel
              group={childTheme.group}
              attempts={attempts}
              exams={exams}
              readOnlyForParent
              studentName={linkedStudent.displayName}
            />
          )}

          {streakSummary && linkedStudent && (
            <StreakAndBadgesStrip
              summary={streakSummary}
              compactTitle={`Chuỗi học tập & Huy hiệu của ${linkedStudent.displayName}`}
            />
          )}

          {linkedStudent && parentUid && onKudoSent && (
            <ParentCompanionPanel
              linkedStudent={linkedStudent}
              parentUid={parentUid}
              parentName={parentName}
              weakTopic={weakTopics[0]?.topic ?? null}
              subject={childSubject}
              kudos={kudos}
              onKudoSent={onKudoSent}
            />
          )}
        </>
      )}

      {/* =====================================================================
          SECTION 2: KẾT QUẢ & SO SÁNH THEO THỜI GIAN (RESULTS)
          ===================================================================== */}
      {section === 'results' && (
        <div className="space-y-6">
          <StudentProgressChart
            attempts={attempts}
            selectedSubject={childSubject}
            canSwitchAllSubjects={(linkedStudent?.allowedSubjects?.length ?? 1) > 1}
            onStartPractice={() => onOpenMessages?.()}
          />

          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-sky-600" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                  Chi tiết điểm các lần thi ({attempts.length} bài)
                </h2>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Trung bình: <strong className="text-sky-700">{avgAccuracy}%</strong>
              </span>
            </div>

            {attempts.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center">
                Con chưa hoàn thành bài thi nào trên hệ thống.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {attempts.slice(0, 30).map((att, index) => {
                  const prevAttempt = attempts[index + 1];
                  const delta = prevAttempt
                    ? att.score.accuracyPercent - prevAttempt.score.accuracyPercent
                    : null;
                  const teacherReview = reviewByAttemptId.get(att.id);
                  return (
                    <div key={att.id} className="py-3 space-y-2 text-sm">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <div className="font-bold text-[#0B2242]">{att.examTitle}</div>
                          <div className="text-xs text-slate-500">
                            {new Date(att.completedAt).toLocaleString('vi-VN')} ·{' '}
                            {formatDuration(att.durationSeconds)}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className="flex items-center justify-end gap-2">
                            <span className="font-mono font-extrabold text-[#0B2242] tabular-nums">
                              {att.score.finalScore}/{att.score.maxScore} điểm
                            </span>
                            {delta !== null && delta !== 0 && (
                              <span
                                className={`rounded-md px-1.5 py-0.5 font-mono text-[10px] font-bold tabular-nums ${
                                  delta > 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-rose-50 text-rose-700'
                                }`}
                              >
                                {delta > 0 ? `+${delta}%` : `${delta}%`}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 tabular-nums">
                            Đúng {att.score.correctCount}/{att.score.totalQuestions} (
                            {att.score.accuracyPercent}%)
                          </div>
                        </div>
                      </div>
                      {teacherReview && (
                        <div className="rounded-xl border border-sky-200 bg-sky-50/60 px-3.5 py-2 text-xs text-slate-700">
                          <span className="font-extrabold text-[#0B2242]">
                            Nhận xét từ {teacherReview.teacherName}:
                          </span>{' '}
                          {teacherReview.comment}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      )}

      {/* =====================================================================
          SECTION 3: LỊCH & THÔNG BÁO (SCHEDULE & REMINDERS)
          ===================================================================== */}
      {section === 'schedule' && (
        <div className="space-y-6">
          {/* Assigned Exams & Live Contest Calendar */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ClipboardCheck className="h-4.5 w-4.5 text-sky-600" aria-hidden="true" />
                <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                  Lịch thi &amp; Bài giáo viên giao ({activeAssignments.length})
                </h2>
              </div>
            </div>

            {activeAssignments.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-6 text-center text-xs sm:text-sm text-slate-500">
                Hiện chưa có lịch thi hay bài giao mới nào cho con.
              </p>
            ) : (
              <div className="divide-y divide-slate-100">
                {activeAssignments.map((item) => {
                  const done = completedTitleSet.has(item.title.trim().toLowerCase());
                  return (
                    <div
                      key={item.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 text-sm"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-[#0B2242]">{item.title}</span>
                          {item.isContest && (
                            <span className="rounded-md bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[10px] font-bold text-indigo-800">
                              Live Contest
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500 mt-0.5">
                          {SUBJECT_INFO[item.subject].label}
                          {item.dueDate ? ` · Hạn nộp: ${item.dueDate}` : ''}
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                          done
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-amber-50 text-amber-800 border border-amber-200'
                        }`}
                      >
                        {done ? (
                          <>
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Con đã hoàn thành
                          </>
                        ) : (
                          <>
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            Chưa làm
                          </>
                        )}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Study Reminder Preferences */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4.5 w-4.5 text-amber-600" aria-hidden="true" />
                <div>
                  <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                    Cài đặt nhắc học cùng con
                  </h2>
                  <p className="text-xs text-slate-500">
                    Lưu khung giờ học cố định giúp con duy trì chuỗi ngày đều đặn không áp lực.
                  </p>
                </div>
              </div>
              {reminderSaved && (
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-bold text-emerald-700">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  Đã lưu
                </span>
              )}
            </div>

            <div className="grid gap-3 sm:grid-cols-3 text-xs">
              <label className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 space-y-1.5">
                <span className="block font-bold text-[#0B2242]">Giờ học gợi ý mỗi ngày</span>
                <input
                  type="time"
                  value={reminderPref.dailyStudyTime}
                  onChange={(e) =>
                    handleSaveReminder({ ...reminderPref, dailyStudyTime: e.target.value })
                  }
                  className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-sm font-bold text-[#0B2242]"
                />
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderPref.notifyOnMissedDay}
                  onChange={(e) =>
                    handleSaveReminder({ ...reminderPref, notifyOnMissedDay: e.target.checked })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                <div>
                  <div className="font-bold text-[#0B2242]">Nhắc giữ chuỗi ngày</div>
                  <div className="text-slate-500 mt-0.5">
                    Cảnh báo nhẹ khi con chưa làm bài nào trong ngày.
                  </div>
                </div>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={reminderPref.notifyBeforeDueExam}
                  onChange={(e) =>
                    handleSaveReminder({
                      ...reminderPref,
                      notifyBeforeDueExam: e.target.checked,
                    })
                  }
                  className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
                />
                <div>
                  <div className="font-bold text-[#0B2242]">Nhắc trước hạn bài giao</div>
                  <div className="text-slate-500 mt-0.5">
                    Hiển thị nổi bật các bài thầy cô giao sắp đến hạn.
                  </div>
                </div>
              </label>
            </div>
          </section>

          {/* Weekly Progress Report for Zalo */}
          {weeklyReportZaloEnabled && weeklySummary && (
            <section className="rounded-2xl border border-teal-200 bg-teal-50/40 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-teal-700" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-[#0B2242]">
                    Phiếu nhận xét tuần của con
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => void handleCopyWeeklyReport()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-1.5 text-xs font-bold text-teal-700 hover:bg-teal-50 cursor-pointer"
                >
                  {copiedReport ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Sao chép báo cáo
                    </>
                  )}
                </button>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-white/90 rounded-xl border border-teal-100 px-3.5 py-2.5 whitespace-pre-line">
                {buildCompactParentWeeklyText(weeklySummary)}
              </p>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
