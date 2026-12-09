import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudUpload,
  GraduationCap,
  Heart,
  Play,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  Trophy,
  WifiOff,
  X,
} from 'lucide-react';
import {
  ActiveExamSession,
  AssignedExamRecord,
  ClassGroup,
  ContestSubmissionEntry,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  SmartRecommendation,
  StudentKudoDoc,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
} from '../types/exam';
import { fetchContestLeaderboard } from '../services/assignedExamService';
import { maskStudentDisplayName } from '../utils/appSettingsUtils';
import { getContestPhase, sortContestLeaderboard } from '../utils/examSubmissionQueue';
import {
  filterAttemptsBySubject,
  generateSmartRecommendations,
} from '../utils/scoring';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import { SkillMapPanel } from './SkillMapPanel';
import { StreakAndBadgesStrip } from './StreakAndBadgesStrip';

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
  studentUid?: string;
  pendingSyncCount?: number;
  onSyncPending?: () => Promise<void> | void;
  spacedReviewDueCount?: number;
  spacedReviewTotalPending?: number;
  spacedReviewMasteredCount?: number;
  onStartSpacedReview?: () => void;
  streakAndBadgesEnabled?: boolean;
  anonymizeContestNames?: boolean;
  kudos?: StudentKudoDoc[];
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
  studentUid,
  pendingSyncCount = 0,
  onSyncPending,
  spacedReviewDueCount = 0,
  spacedReviewTotalPending = 0,
  spacedReviewMasteredCount = 0,
  onStartSpacedReview,
  streakAndBadgesEnabled = true,
  anonymizeContestNames = false,
  kudos = [],
}) => {
  const streakSummary = useMemo(
    () => (streakAndBadgesEnabled ? evaluateStudentStreakAndBadges(attempts) : null),
    [attempts, streakAndBadgesEnabled]
  );
  const workspaceTheme = useMemo(
    () =>
      resolveWorkspaceTheme({
        grade: profile.grade,
        subject: selectedSubject,
        role: profile.role,
      }),
    [profile.grade, selectedSubject, profile.role]
  );
  const completedUniqueExamsCount = useMemo(() => {
    const ids = new Set<number>();
    for (const att of attempts) {
      if (typeof att.examId === 'number') ids.add(att.examId);
    }
    return ids.size;
  }, [attempts]);
  const avgSubjectAccuracy = useMemo(() => {
    const subjAtts = filterAttemptsBySubject(attempts, selectedSubject);
    if (subjAtts.length === 0) return null;
    return Math.round(
      subjAtts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) / subjAtts.length
    );
  }, [attempts, selectedSubject]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roundFilter, setRoundFilter] = useState<'all' | 'preliminary' | 'national_final'>('all');
  const [contestCodeInput, setContestCodeInput] = useState('');
  const [contestJoinMessage, setContestJoinMessage] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [syncingPending, setSyncingPending] = useState(false);
  const [leaderboardModal, setLeaderboardModal] = useState<{
    assignment: AssignedExamRecord;
    entries: ContestSubmissionEntry[];
    loading: boolean;
  } | null>(null);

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
    () =>
      assignedExams.filter((a) => {
        if (a.status !== 'active') return false;
        if (a.targetStudentUids && a.targetStudentUids.length > 0) {
          return Boolean(studentUid && a.targetStudentUids.includes(studentUid));
        }
        return true;
      }),
    [assignedExams, studentUid]
  );

  const hasContestAssignment = useMemo(
    () => activeAssignedExams.some((a) => a.isContest),
    [activeAssignedExams]
  );

  useEffect(() => {
    if (!hasContestAssignment) return;
    setNowMs(Date.now());
    const id = window.setInterval(() => setNowMs(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, [hasContestAssignment]);

  const openContestLeaderboard = async (assignment: AssignedExamRecord) => {
    setLeaderboardModal({ assignment, entries: [], loading: true });
    try {
      const entries = await fetchContestLeaderboard(assignment.id, true);
      setLeaderboardModal({
        assignment,
        entries: sortContestLeaderboard(entries),
        loading: false,
      });
    } catch {
      setLeaderboardModal({ assignment, entries: [], loading: false });
    }
  };

  const handleJoinContestByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const code = contestCodeInput.trim().toUpperCase();
    if (!code) return;
    setContestJoinMessage(null);
    const match = activeAssignedExams.find(
      (a) => (a.contestCode || '').trim().toUpperCase() === code
    );
    if (!match) {
      setContestJoinMessage(`Không tìm thấy phòng thi mã "${code}" trong lớp của bạn.`);
      return;
    }
    const phase = getContestPhase(match.contestStartAt, match.contestEndAt, nowMs);
    if (phase === 'upcoming') {
      setContestJoinMessage(
        `Phòng thi "${match.title}" chưa mở (mở lúc ${new Date(
          match.contestStartAt || ''
        ).toLocaleString('vi-VN')}).`
      );
      return;
    }
    if (phase === 'ended') {
      setContestJoinMessage(`Phòng thi "${match.title}" đã kết thúc và chốt bảng xếp hạng.`);
      void openContestLeaderboard(match);
      return;
    }
    setContestCodeInput('');
    onStartAssignedExam(match, 'mock');
  };

  const handleManualSync = async () => {
    if (!onSyncPending || syncingPending) return;
    setSyncingPending(true);
    try {
      await onSyncPending();
    } finally {
      setSyncingPending(false);
    }
  };

  const formatCountdownText = (ms: number): string => {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const h = Math.floor(totalSec / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    if (h > 0) return `${h}g ${String(m).padStart(2, '0')}p`;
    return `${m}p ${String(s).padStart(2, '0')}s`;
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Bright Studio Workspace Header */}
      <section className={`${workspaceTheme.cardRadiusClass} border border-slate-200 bg-white p-5 sm:p-6`}>
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold ${workspaceTheme.badgeClass}`}
              >
                <span className={`h-2 w-2 rounded-full ${workspaceTheme.accentDotClass}`} aria-hidden="true" />
                {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel} ({workspaceTheme.gradeRange})
              </span>
              {myClass && (
                <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 font-mono text-[11px] font-semibold text-slate-700">
                  Lớp {myClass.classCode}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
              Chào {profile.name}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600">
              {profile.grade ? `${profile.grade} · ` : ''}
              {workspaceTheme.styleNote}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenKnowledge}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs sm:text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors cursor-pointer"
            >
              <GraduationCap className="h-4 w-4" aria-hidden="true" />
              Ôn tập kiến thức
            </button>
            {onRefreshData && (
              <button
                type="button"
                onClick={onRefreshData}
                title="Làm mới dữ liệu"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
          </div>
        </div>

        {/* Crisp KPI Strip */}
        <dl className="mt-5 grid grid-cols-3 divide-x divide-slate-200 rounded-xl border border-slate-200/90 bg-slate-50/70 py-3 text-center">
          <div className="px-2">
            <dt className="text-[11px] font-medium text-slate-500">Đề đã luyện</dt>
            <dd className="mt-0.5 font-mono text-base sm:text-lg font-extrabold text-[#0B2242] tabular-nums">
              {completedUniqueExamsCount}/{exams.length}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-[11px] font-medium text-slate-500">Độ chính xác TB</dt>
            <dd className="mt-0.5 font-mono text-base sm:text-lg font-extrabold text-[#0B2242] tabular-nums">
              {avgSubjectAccuracy !== null ? `${avgSubjectAccuracy}%` : '—'}
            </dd>
          </div>
          <div className="px-2">
            <dt className="text-[11px] font-medium text-slate-500">Ôn đến hạn hôm nay</dt>
            <dd className="mt-0.5 font-mono text-base sm:text-lg font-extrabold text-emerald-700 tabular-nums">
              {spacedReviewDueCount} câu
            </dd>
          </div>
        </dl>
      </section>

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

      {/* Offline Pending Sync Queue Banner */}
      {pendingSyncCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs sm:text-sm text-amber-900">
          <div className="flex items-center gap-2.5">
            <WifiOff className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Có <strong>{pendingSyncCount}</strong> bài thi đã lưu an toàn trên máy và đang chờ đồng bộ lên hệ thống.
            </span>
          </div>
          {onSyncPending && (
            <button
              type="button"
              onClick={() => void handleManualSync()}
              disabled={syncingPending}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
            >
              <CloudUpload className="h-3.5 w-3.5" />
              {syncingPending ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
            </button>
          )}
        </div>
      )}

      {/* Spaced Review Due Today (1-3-7 days, max 10/day) */}
      {spacedReviewDueCount > 0 && onStartSpacedReview && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-4 py-3.5">
          <div className="space-y-0.5">
            <div className="flex flex-wrap items-center gap-2 text-sm font-bold text-emerald-950">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>Ôn câu sai đến hạn hôm nay: {spacedReviewDueCount} câu</span>
              <span className="rounded-lg bg-white px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                Lịch 1–3–7 ngày · Tối đa 10 câu/ngày
              </span>
            </div>
            <p className="text-xs text-emerald-800">
              Đang theo dõi {spacedReviewTotalPending} câu chưa nắm vững · Đã làm chủ {spacedReviewMasteredCount} câu cũ.
            </p>
          </div>
          <button
            type="button"
            onClick={onStartSpacedReview}
            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 cursor-pointer"
          >
            <Play className="h-3.5 w-3.5" />
            Ôn ngay {spacedReviewDueCount} câu
          </button>
        </div>
      )}

      {/* Streak & 8 Virtual Badges (computed deterministically from graded attempts) */}
      {streakSummary && <StreakAndBadgesStrip summary={streakSummary} />}

      {/* Knowledge Graph Skill Map (HKICO 2026) */}
      <SkillMapPanel
        group={workspaceTheme.group}
        density={workspaceTheme.density}
        attempts={subjectAttempts}
        exams={exams}
        onPracticeKnowledge={onOpenKnowledge}
      />

      {/* Recent Recognition Moments from Parents / Teachers */}
      {kudos.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/40 px-4 py-3 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
            <Heart className="h-3.5 w-3.5 text-rose-600" />
            <span>Khoảnh khắc được ghi nhận</span>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {kudos.slice(0, 2).map((k) => (
              <div
                key={k.id}
                className="rounded-xl border border-rose-100 bg-white px-3 py-2 text-xs text-slate-700"
              >
                <span className="mr-1.5">{k.emoji}</span>
                <span className="font-medium">{k.message}</span>
                <span className="block mt-0.5 text-[10px] text-slate-400">
                  Từ {k.senderName}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Teacher Assigned Exams & Live Contest Room */}
      {(activeAssignedExams.length > 0 || myClass) && (
        <section className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-blue-600" />
              <h2 className="text-sm font-bold uppercase tracking-wide text-slate-700">
                Đề giáo viên giao ({activeAssignedExams.length})
              </h2>
            </div>

            <form
              onSubmit={handleJoinContestByCode}
              className="flex items-center gap-1.5"
            >
              <input
                type="text"
                value={contestCodeInput}
                onChange={(e) => {
                  setContestCodeInput(e.target.value.toUpperCase());
                  if (contestJoinMessage) setContestJoinMessage(null);
                }}
                placeholder="Nhập mã phòng thi..."
                className="w-40 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-slate-800 placeholder:normal-case placeholder:tracking-normal focus:border-blue-500 focus:outline-none"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 cursor-pointer"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-400" />
                Vào phòng
              </button>
            </form>
          </div>

          {contestJoinMessage && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              {contestJoinMessage}
            </div>
          )}

          {activeAssignedExams.length > 0 && (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeAssignedExams.map((item) => {
                const subj = SUBJECT_INFO[item.subject];
                const phase = item.isContest
                  ? getContestPhase(item.contestStartAt, item.contestEndAt, nowMs)
                  : null;
                const remainingMs =
                  phase === 'upcoming' && item.contestStartAt
                    ? Math.max(0, Date.parse(item.contestStartAt) - nowMs)
                    : phase === 'live' && item.contestEndAt
                    ? Math.max(0, Date.parse(item.contestEndAt) - nowMs)
                    : 0;
                const isLocked = phase === 'upcoming' || phase === 'ended';
                return (
                  <div
                    key={item.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 shadow-2xs ${
                      item.isContest
                        ? 'border-indigo-200 bg-indigo-50/40'
                        : 'border-blue-200 bg-blue-50/40'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="rounded-lg bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-700">
                            {subj.label}
                          </span>
                          {item.isContest && (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-100 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                              <Trophy className="h-3 w-3" />
                              {item.contestCode || 'Đấu trường'}
                            </span>
                          )}
                          {item.antiTabSwitch && (
                            <span
                              title="Chế độ chống chuyển tab"
                              className="inline-flex items-center gap-0.5 rounded-lg bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800"
                            >
                              <ShieldAlert className="h-3 w-3" />
                              Giám sát tab
                            </span>
                          )}
                          {item.targetStudentUids && item.targetStudentUids.length > 0 && (
                            <span className="rounded-lg bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              Ôn kèm riêng
                            </span>
                          )}
                        </div>
                        {item.dueDate && !item.isContest && (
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
                      {phase && (
                        <div className="pt-1">
                          {phase === 'upcoming' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700">
                              <Clock className="h-3 w-3" />
                              Mở sau {formatCountdownText(remainingMs)}
                            </span>
                          )}
                          {phase === 'live' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                              <Clock className="h-3 w-3" />
                              {remainingMs > 0
                                ? `Đang mở · còn ${formatCountdownText(remainingMs)}`
                                : 'Đang mở phòng thi'}
                            </span>
                          )}
                          {phase === 'ended' && (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                              <Clock className="h-3 w-3" />
                              Đã đóng phòng & chốt bảng xếp hạng
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="mt-4 flex items-center gap-2">
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => onStartAssignedExam(item, 'mock')}
                          className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-white cursor-pointer ${
                            item.isContest
                              ? 'bg-indigo-600 hover:bg-indigo-700'
                              : 'bg-blue-600 hover:bg-blue-700'
                          }`}
                        >
                          <Play className="h-3.5 w-3.5" />
                          {item.isContest ? 'Vào thi ngay' : 'Làm bài ngay'}
                        </button>
                      )}
                      {item.isContest ? (
                        <button
                          type="button"
                          onClick={() => void openContestLeaderboard(item)}
                          className={`inline-flex items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-white px-3 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-50 cursor-pointer ${
                            isLocked ? 'flex-1' : ''
                          }`}
                        >
                          <Trophy className="h-3.5 w-3.5" />
                          Xếp hạng
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onStartAssignedExam(item, 'practice')}
                          className="rounded-xl border border-blue-200 bg-white px-3 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-50 cursor-pointer"
                        >
                          Ôn tập
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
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
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B2242] px-3 py-2 text-xs font-bold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" aria-hidden="true" />
                      Thi thử
                    </button>
                    <button
                      type="button"
                      onClick={() => onStartExam(exam.id, 'practice')}
                      className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B2242] hover:border-sky-300 hover:bg-sky-50 transition-colors cursor-pointer"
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

      {leaderboardModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setLeaderboardModal(null)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white p-5 shadow-xl space-y-4 max-h-[85vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Bảng xếp hạng · {leaderboardModal.assignment.title}
                </h3>
                {leaderboardModal.assignment.contestCode && (
                  <p className="text-xs text-slate-500">
                    Mã phòng: {leaderboardModal.assignment.contestCode}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="overflow-y-auto flex-1">
              {leaderboardModal.loading ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Đang tải bảng xếp hạng...
                </p>
              ) : leaderboardModal.entries.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Chưa có học sinh nào nộp bài trong phòng thi này.
                </p>
              ) : (
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="py-2 px-2.5">#</th>
                      <th className="py-2 px-2.5">Học sinh</th>
                      <th className="py-2 px-2.5 text-right">Điểm</th>
                      <th className="py-2 px-2.5 text-right">Đúng</th>
                      <th className="py-2 px-2.5 text-right">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboardModal.entries.map((row, idx) => (
                      <tr
                        key={row.studentUid}
                        className={
                          row.studentUid === studentUid
                            ? 'bg-indigo-50/60 font-semibold'
                            : 'hover:bg-slate-50'
                        }
                      >
                        <td className="py-2 px-2.5 font-bold text-slate-700">{idx + 1}</td>
                        <td className="py-2 px-2.5 text-slate-900">
                          {row.studentUid === studentUid
                            ? `${row.studentName} (Bạn)`
                            : maskStudentDisplayName(
                                row.studentName,
                                row.studentCode,
                                anonymizeContestNames
                              )}
                          {!anonymizeContestNames && (
                            <span className="ml-1.5 text-[11px] text-slate-400">
                              {row.studentCode}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right font-bold text-indigo-700">
                          {row.finalScore}/{row.maxScore}
                        </td>
                        <td className="py-2 px-2.5 text-right text-slate-700">
                          {row.accuracyPercent}%
                        </td>
                        <td className="py-2 px-2.5 text-right text-slate-500">
                          {Math.floor(row.durationSeconds / 60)}p {row.durationSeconds % 60}s
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
