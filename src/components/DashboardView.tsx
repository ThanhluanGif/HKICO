import React, { useEffect, useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudUpload,
  Compass,
  Flame,
  GraduationCap,
  Heart,
  Lock,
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
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import {
  filterAttemptsBySubject,
  generateSmartRecommendations,
} from '../utils/scoring';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import {
  isExamUnlockedForPolicy,
  type StudentAccessPolicy,
} from '../utils/accessPolicy';
import type { DocQuizRecord } from '../utils/docQuizUtils';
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
  docQuizzes?: DocQuizRecord[];
  onStartDocQuiz?: (quiz: DocQuizRecord, mode: ExamMode) => void;
  accessPolicy?: StudentAccessPolicy;
  /** Gọn hơn khi nhúng bên trong Đấu trường Học sinh (tránh lặp header/streak/kỹ năng) */
  embeddedInArena?: boolean;
}

type DashboardSubTab = 'exams' | 'assigned' | 'skills';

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
  docQuizzes = [],
  onStartDocQuiz,
  accessPolicy,
  embeddedInArena = false,
}) => {
  const [subTab, setSubTab] = useState<DashboardSubTab>('exams');
  const [showAllBadges, setShowAllBadges] = useState(false);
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

  const completedUniqueExamsCount = useMemo(() => {
    const ids = new Set<number>();
    for (const att of subjectAttempts) {
      if (typeof att.examId === 'number') ids.add(att.examId);
    }
    return ids.size;
  }, [subjectAttempts]);

  const avgSubjectAccuracy = useMemo(() => {
    if (subjectAttempts.length === 0) return null;
    return Math.round(
      subjectAttempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) /
        subjectAttempts.length
    );
  }, [subjectAttempts]);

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
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasContestAssignment]);

  const openContestLeaderboard = async (assignment: AssignedExamRecord) => {
    setLeaderboardModal({ assignment, entries: [], loading: true });
    const rows = await fetchContestLeaderboard(assignment.id);
    setLeaderboardModal({
      assignment,
      entries: sortContestLeaderboard(rows),
      loading: false,
    });
  };

  const handleJoinContestByCode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = contestCodeInput.trim().toUpperCase();
    if (!clean) {
      setContestJoinMessage('Vui lòng nhập mã phòng thi do giáo viên cung cấp.');
      return;
    }
    const match = activeAssignedExams.find(
      (a) => (a.contestCode || '').trim().toUpperCase() === clean
    );
    if (!match) {
      setContestJoinMessage(
        `Không tìm thấy phòng thi mã "${clean}" trong lớp của bạn. Hãy bấm Làm mới hoặc kiểm tra lại mã.`
      );
      return;
    }
    const phase = getContestPhase(match.contestStartAt, match.contestEndAt, nowMs);
    if (phase === 'upcoming') {
      setContestJoinMessage('Phòng thi này chưa tới giờ mở. Vui lòng đợi đồng hồ đếm ngược.');
      return;
    }
    if (phase === 'ended') {
      setContestJoinMessage('Phòng thi này đã đóng. Bạn có thể xem bảng xếp hạng bên dưới.');
      return;
    }
    setContestJoinMessage(null);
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
    <div
      className={`mx-auto ${
        embeddedInArena ? 'max-w-6xl px-4 sm:px-6 pb-8 pt-1' : 'max-w-[1280px] px-4 sm:px-6 py-5'
      } space-y-5`}
    >
      {/* Compact 1-Line Top Workspace Bar */}
      {!embeddedInArena ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 min-w-0">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
              Làm đề HKICO
            </h1>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-bold ${workspaceTheme.badgeClass}`}
            >
              <span className={`h-2 w-2 rounded-full ${workspaceTheme.accentDotClass}`} aria-hidden="true" />
              {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel}
            </span>
            {myClass && (
              <span className="rounded-md border border-slate-200 bg-white px-2 py-0.5 font-mono text-[11px] font-semibold text-slate-600">
                Lớp {myClass.classCode}
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {visibleSubjects.length > 1 && (
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                {visibleSubjects.map((subId) => {
                  const info = SUBJECT_INFO[subId];
                  const active = selectedSubject === subId;
                  return (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => onSelectSubject(subId)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B2242] text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                      }`}
                    >
                      {info.label}
                    </button>
                  );
                })}
              </div>
            )}

            {onRefreshData && (
              <button
                type="button"
                onClick={onRefreshData}
                title="Làm mới dữ liệu"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        (visibleSubjects.length > 1 || activeSession || pendingSyncCount > 0) && (
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {visibleSubjects.length > 1 ? (
              <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                {visibleSubjects.map((subId) => {
                  const info = SUBJECT_INFO[subId];
                  const active = selectedSubject === subId;
                  return (
                    <button
                      key={subId}
                      type="button"
                      onClick={() => onSelectSubject(subId)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#0B2242] text-white'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                      }`}
                    >
                      {info.label}
                    </button>
                  );
                })}
              </div>
            ) : (
              <div />
            )}

            {activeSession && (
              <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs">
                <Clock className="h-3.5 w-3.5 text-amber-700 shrink-0" />
                <span className="font-bold text-amber-900 truncate max-w-[200px]">
                  Đang dở: {activeSession.examTitle}
                </span>
                <button
                  type="button"
                  onClick={onResumeSession}
                  className="rounded-lg bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                >
                  Làm tiếp
                </button>
              </div>
            )}
          </div>
        )
      )}

      {/* Main 2-Column Layout: Left/Center Focused Work + Right Quick Action Rail */}
      <div className="flex flex-col xl:flex-row items-start gap-6">
        {/* ================= CENTER MAIN PANEL ================= */}
        <div className="w-full xl:flex-1 min-w-0 space-y-4">
          {/* 3 Clean Focus Sub-Tabs */}
          <div
            role="tablist"
            aria-label="Khu vực làm đề"
            className="flex items-center gap-1.5 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'exams'}
              onClick={() => setSubTab('exams')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                subTab === 'exams'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <BookOpen className="h-4 w-4" aria-hidden="true" />
              <span>Kho đề thi</span>
              <span
                className={`rounded-md px-1.5 py-0 font-mono text-[11px] tabular-nums ${
                  subTab === 'exams' ? 'bg-white/15 text-sky-200' : 'bg-slate-100 text-slate-600'
                }`}
              >
                {subjectExams.length}
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'assigned'}
              onClick={() => setSubTab('assigned')}
              className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                subTab === 'assigned'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
              <span>Đề lớp &amp; Phòng thi</span>
              {activeAssignedExams.length > 0 && (
                <span
                  className={`rounded-md px-1.5 py-0 font-mono text-[11px] tabular-nums ${
                    subTab === 'assigned' ? 'bg-white/15 text-sky-200' : 'bg-sky-50 text-sky-700'
                  }`}
                >
                  {activeAssignedExams.length}
                </span>
              )}
            </button>

            {!embeddedInArena && (
              <button
                type="button"
                role="tab"
                aria-selected={subTab === 'skills'}
                onClick={() => setSubTab('skills')}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  subTab === 'skills'
                    ? 'bg-[#0B2242] text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                }`}
              >
                <Compass className="h-4 w-4" aria-hidden="true" />
                <span>Bản đồ kỹ năng</span>
              </button>
            )}
          </div>

          {/* SUB-TAB 1: KHO ĐỀ THI (Visible immediately above the fold!) */}
          {subTab === 'exams' && (
            <section className="space-y-4">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <div className="relative flex-1 min-w-[200px] max-w-sm">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder={`Tìm trong ${subjectExams.length} đề ${SUBJECT_INFO[selectedSubject].label}...`}
                    className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs sm:text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>

                <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1">
                  {(
                    [
                      ['all', 'Tất cả'],
                      ['preliminary', 'Vòng loại'],
                      ['national_final', 'Chung kết'],
                    ] as const
                  ).map(([val, label]) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => setRoundFilter(val)}
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                        roundFilter === val
                          ? 'bg-[#0B2242] text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Trial Tier Banner */}
              {accessPolicy?.isTrial && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs text-amber-950">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <Lock className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
                    <span>
                      <strong>Chế độ trải nghiệm:</strong> Đang mở sẵn{' '}
                      <strong>{accessPolicy.maxExamsPerSubject} đề đầu</strong> môn{' '}
                      {SUBJECT_INFO[selectedSubject].label}. Xếp lớp tại SteamLab TL để mở khóa toàn bộ{' '}
                      {subjectExams.length} đề!
                    </span>
                  </span>
                </div>
              )}

              {/* Exam Cards Grid */}
              {filteredExams.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
                  Không có đề nào khớp bộ lọc.
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-2 2xl:grid-cols-3">
                  {filteredExams.map((exam) => {
                    const best = bestScoreByExamId.get(exam.id);
                    const indexInSubject = subjectExams.findIndex((e) => e.id === exam.id);
                    const isUnlocked = accessPolicy
                      ? isExamUnlockedForPolicy(indexInSubject, accessPolicy)
                      : true;
                    return (
                      <div
                        key={exam.id}
                        className={`flex flex-col justify-between rounded-2xl border p-4 transition-colors ${
                          isUnlocked
                            ? 'border-slate-200 bg-white hover:border-sky-300'
                            : 'border-slate-200/80 bg-slate-50/80 opacity-85'
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                              {exam.yearLabel}
                            </span>
                            {!isUnlocked ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                <Lock className="h-3 w-3" aria-hidden="true" />
                                Chờ xếp lớp
                              </span>
                            ) : best ? (
                              <span className="inline-flex items-center gap-1 rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 font-mono text-[11px] font-bold text-emerald-800 tabular-nums">
                                <CheckCircle2 className="h-3 w-3" />
                                {best.finalScore}/{best.maxScore}
                              </span>
                            ) : (
                              <span className="text-[11px] text-slate-400">Chưa làm</span>
                            )}
                          </div>

                          <h3 className="text-sm font-bold text-[#0B2242] leading-snug">
                            {exam.title}
                          </h3>

                          <div className="mt-2 flex items-center gap-3 text-xs text-slate-500 tabular-nums">
                            <span className="inline-flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                              {exam.questions.length} câu
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                              {exam.durationMinutes} phút
                            </span>
                          </div>
                        </div>

                        <div className="mt-4 flex items-center gap-2">
                          {isUnlocked ? (
                            <>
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
                            </>
                          ) : (
                            <div className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3 py-2 text-xs font-bold text-amber-800">
                              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                              Xếp lớp để mở khóa đề này
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Published AI Quizzes Generated from Study Documents */}
              {(() => {
                const subjectDocQuizzes = docQuizzes.filter((q) => q.subject === selectedSubject);
                if (subjectDocQuizzes.length === 0 || !onStartDocQuiz) return null;
                return (
                  <div className="pt-4 space-y-3 border-t border-slate-200/80">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                        Đề Quiz tạo từ Tài liệu {SUBJECT_INFO[selectedSubject].label} (
                        {subjectDocQuizzes.length})
                      </h2>
                      <span className="text-xs text-slate-500">
                        Tự động đồng bộ khi Admin / Giáo viên xuất bản từ mục Tài liệu
                      </span>
                    </div>
                    <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
                      {subjectDocQuizzes.map((quiz) => (
                        <div
                          key={quiz.id}
                          className="flex flex-col justify-between rounded-2xl border border-sky-200 bg-white p-4 shadow-[0_2px_8px_rgba(2,132,199,0.06)]"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[10.5px] font-extrabold text-sky-900">
                                Quiz Tài liệu
                              </span>
                              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-700">
                                {quiz.scope === 'subject'
                                  ? 'Toàn môn'
                                  : `Lớp ${quiz.classCode || 'phụ trách'}`}
                              </span>
                            </div>
                            <h3 className="text-sm font-extrabold text-[#0B2242] leading-snug">
                              {quiz.title}
                            </h3>
                            {quiz.sourceResourceTitle && (
                              <p className="text-[11px] text-slate-500 truncate">
                                Tài liệu: {quiz.sourceResourceTitle}
                              </p>
                            )}
                            <div className="flex items-center gap-3 text-xs text-slate-600 font-mono tabular-nums">
                              <span>{quiz.questions.length} câu</span>
                              <span>·</span>
                              <span>{quiz.durationMinutes} phút</span>
                            </div>
                          </div>

                          <div className="mt-4 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => onStartDocQuiz(quiz, 'mock')}
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B2242] px-3 py-2 text-xs font-bold text-white hover:bg-[#133463] transition-colors cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5" aria-hidden="true" />
                              Thi thử
                            </button>
                            <button
                              type="button"
                              onClick={() => onStartDocQuiz(quiz, 'practice')}
                              className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B2242] hover:border-sky-300 hover:bg-sky-50 transition-colors cursor-pointer"
                            >
                              Ôn từng câu
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* SUB-TAB 2: ĐỀ LỚP & PHÒNG THI LIVE CONTEST */}
          {subTab === 'assigned' && (
            <section className="space-y-4">
              {/* Join Live Contest by Code */}
              <div className="rounded-2xl border border-slate-200 bg-white p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-extrabold text-[#0B2242]">
                    Vào phòng thi đấu bằng mã phòng
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Nhập mã phòng thi do Giáo viên đọc trên lớp để tham gia bảng xếp hạng trực tiếp.
                  </p>
                </div>
                <form onSubmit={handleJoinContestByCode} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={contestCodeInput}
                    onChange={(e) => {
                      setContestCodeInput(e.target.value.toUpperCase());
                      if (contestJoinMessage) setContestJoinMessage(null);
                    }}
                    placeholder="Mã phòng thi..."
                    className="w-40 rounded-xl border border-slate-300 bg-white px-3 py-2 font-mono text-xs font-bold uppercase text-slate-900 placeholder:font-sans placeholder:normal-case placeholder:font-normal focus:border-sky-600 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133463] cursor-pointer"
                  >
                    <Trophy className="h-3.5 w-3.5 text-amber-300" />
                    Vào phòng
                  </button>
                </form>
              </div>

              {contestJoinMessage && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs font-medium text-amber-900">
                  {contestJoinMessage}
                </div>
              )}

              {activeAssignedExams.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 px-4 text-center space-y-2">
                  <ClipboardCheck className="h-8 w-8 text-slate-400 mx-auto" />
                  <p className="text-sm font-bold text-[#0B2242]">
                    Hiện chưa có bài tập hoặc phòng thi nào được giao
                  </p>
                  <p className="text-xs text-slate-500">
                    Bạn có thể quay lại tab Kho đề thi để tự luyện 35 bộ đề HKICO chuẩn.
                  </p>
                </div>
              ) : (
                <div className="grid gap-3.5 sm:grid-cols-2">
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
                        className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4"
                      >
                        <div className="space-y-1.5">
                          <div className="flex flex-wrap items-center justify-between gap-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                                {subj.label}
                              </span>
                              {item.isContest && (
                                <span className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-bold text-indigo-800">
                                  <Trophy className="h-3 w-3" />
                                  {item.contestCode || 'Đấu trường'}
                                </span>
                              )}
                              {item.antiTabSwitch && (
                                <span className="inline-flex items-center gap-0.5 rounded-md border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                                  <ShieldAlert className="h-3 w-3" />
                                  Giám sát tab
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
                          <h3 className="text-sm font-bold text-[#0B2242]">{item.title}</h3>
                          {item.instructions && (
                            <p className="text-xs text-slate-600 line-clamp-2">{item.instructions}</p>
                          )}
                          {phase && (
                            <div className="pt-1">
                              {phase === 'upcoming' && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700 tabular-nums">
                                  <Clock className="h-3 w-3" />
                                  Mở sau {formatCountdownText(remainingMs)}
                                </span>
                              )}
                              {phase === 'live' && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 tabular-nums">
                                  <Clock className="h-3 w-3" />
                                  {remainingMs > 0
                                    ? `Đang mở · còn ${formatCountdownText(remainingMs)}`
                                    : 'Đang mở phòng thi'}
                                </span>
                              )}
                              {phase === 'ended' && (
                                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-700">
                                  <Clock className="h-3 w-3" />
                                  Đã đóng phòng &amp; chốt bảng xếp hạng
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
                              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B2242] px-3 py-2 text-xs font-bold text-white hover:bg-[#133463] cursor-pointer"
                            >
                              <Play className="h-3.5 w-3.5" />
                              {item.isContest ? 'Vào thi ngay' : 'Làm bài ngay'}
                            </button>
                          )}
                          {item.isContest ? (
                            <button
                              type="button"
                              onClick={() => void openContestLeaderboard(item)}
                              className={`inline-flex items-center justify-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-100 cursor-pointer ${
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
                              className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-100 cursor-pointer"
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

          {/* SUB-TAB 3: BẢN ĐỒ KỸ NĂNG & CHUYÊN ĐỀ YẾU */}
          {subTab === 'skills' && (
            <div className="space-y-4">
              {weakRecs.length > 0 && (
                <section className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-amber-600" />
                    <h2 className="text-sm font-extrabold text-[#0B2242]">
                      Chuyên đề nên luyện thêm ngay
                    </h2>
                  </div>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {weakRecs.map((rec) => (
                      <button
                        key={rec.topic}
                        type="button"
                        onClick={() => onStartWeakDrill(rec)}
                        className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-left hover:border-sky-300 hover:bg-sky-50/50 transition-colors cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <div className="text-xs font-bold text-[#0B2242] truncate">
                            {rec.label}
                          </div>
                          <div className="text-[11px] text-slate-500 tabular-nums">
                            Đúng {rec.accuracyPercent}% · {rec.wrongCount} câu sai
                          </div>
                        </div>
                        <span className="shrink-0 rounded-lg bg-[#0B2242] px-2.5 py-1 text-[11px] font-bold text-white">
                          Luyện
                        </span>
                      </button>
                    ))}
                  </div>
                </section>
              )}

              <SkillMapPanel
                group={workspaceTheme.group}
                density={workspaceTheme.density}
                attempts={subjectAttempts}
                exams={exams}
                onPracticeKnowledge={onOpenKnowledge}
              />
            </div>
          )}
        </div>

        {/* ================= RIGHT QUICK ACTION RAIL ================= */}
        {!embeddedInArena && (
          <aside
            aria-label="Hành động nhanh và tiến độ cá nhân"
            className="w-full xl:w-72 2xl:w-80 shrink-0 space-y-4 xl:sticky xl:top-5"
          >
          {/* Active Session Resume */}
          {activeSession && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                <Clock className="h-4 w-4 text-amber-700 shrink-0" />
                <span>Bài đang làm dở</span>
              </div>
              <p className="text-xs font-semibold text-amber-950 leading-snug">
                {activeSession.examTitle}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onResumeSession}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Làm tiếp
                </button>
                <button
                  type="button"
                  onClick={onDiscardSession}
                  aria-label="Hủy bài đang làm dở"
                  className="rounded-xl border border-amber-300 bg-white p-2 text-amber-800 hover:bg-amber-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Offline Pending Queue */}
          {pendingSyncCount > 0 && (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-2.5 text-xs text-amber-900">
              <div className="flex items-center gap-2 font-bold">
                <WifiOff className="h-4 w-4 text-amber-700 shrink-0" />
                <span>{pendingSyncCount} bài chờ đồng bộ</span>
              </div>
              {onSyncPending && (
                <button
                  type="button"
                  onClick={() => void handleManualSync()}
                  disabled={syncingPending}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                >
                  <CloudUpload className="h-3.5 w-3.5" />
                  {syncingPending ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}
                </button>
              )}
            </div>
          )}

          {/* Spaced Review 1-3-7 Days Quick Card */}
          {onStartSpacedReview && (
            <div
              className={`rounded-2xl border p-4 space-y-2.5 ${
                spacedReviewDueCount > 0
                  ? 'border-emerald-200 bg-emerald-50/70'
                  : 'border-slate-200 bg-white'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-[#0B2242]">
                  Ôn câu sai 1–3–7 ngày
                </span>
                <span className="font-mono text-xs font-bold text-emerald-700 tabular-nums">
                  {spacedReviewDueCount} đến hạn
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">
                {spacedReviewDueCount > 0
                  ? `Có ${spacedReviewDueCount} câu cần ôn lại hôm nay (đã làm chủ ${spacedReviewMasteredCount} câu).`
                  : `Bạn chưa có câu sai đến hạn. Đang theo dõi ${spacedReviewTotalPending} câu · đã vững ${spacedReviewMasteredCount} câu.`}
              </p>
              {spacedReviewDueCount > 0 && (
                <button
                  type="button"
                  onClick={onStartSpacedReview}
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
                >
                  <Play className="h-3.5 w-3.5" />
                  Ôn ngay {spacedReviewDueCount} câu
                </button>
              )}
            </div>
          )}

          {/* Compact Stats + Streak & Badges Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-extrabold text-[#0B2242]">Tiến độ của bạn</h2>
              {streakSummary && (
                <span className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-800 tabular-nums">
                  <Flame className="h-3 w-3" />
                  {streakSummary.currentStreakDays} ngày
                </span>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-2 text-center">
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-2">
                <dt className="text-[11px] text-slate-500">Đề đã làm</dt>
                <dd className="font-mono text-base font-extrabold text-[#0B2242] tabular-nums">
                  {completedUniqueExamsCount}/{subjectExams.length}
                </dd>
              </div>
              <div className="rounded-xl border border-slate-100 bg-slate-50 px-2.5 py-2">
                <dt className="text-[11px] text-slate-500">Chính xác TB</dt>
                <dd className="font-mono text-base font-extrabold text-sky-700 tabular-nums">
                  {avgSubjectAccuracy !== null ? `${avgSubjectAccuracy}%` : '—'}
                </dd>
              </div>
            </dl>

            {streakSummary && (
              <button
                type="button"
                onClick={() => setShowAllBadges((prev) => !prev)}
                className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50/80 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Award className="h-3.5 w-3.5 text-amber-600" />
                  Huy hiệu đạt được
                </span>
                <span className="font-mono font-bold text-[#0B2242] tabular-nums">
                  {streakSummary.badges.filter((b) => b.earned).length}/{streakSummary.badges.length}
                </span>
              </button>
            )}

            {showAllBadges && streakSummary && (
              <div className="pt-1">
                <StreakAndBadgesStrip summary={streakSummary} />
              </div>
            )}

            <button
              type="button"
              onClick={onOpenKnowledge}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-[#0B2242] hover:border-sky-300 hover:bg-sky-50 transition-colors cursor-pointer"
            >
              <GraduationCap className="h-4 w-4 text-sky-700" />
              Mở giáo trình &amp; ôn tập
            </button>
          </div>

          {/* Kudos Moments */}
          {kudos.length > 0 && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-rose-800">
                <Heart className="h-3.5 w-3.5 text-rose-600" />
                <span>Lời động viên mới</span>
              </div>
              {kudos.slice(0, 2).map((k) => (
                <div
                  key={k.id}
                  className="rounded-xl border border-rose-100 bg-white px-3 py-2 text-xs text-slate-700"
                >
                  <span className="mr-1">{k.emoji}</span>
                  <span className="font-medium">{k.message}</span>
                  <span className="block mt-0.5 text-[10px] text-slate-400">
                    Từ {k.senderName}
                  </span>
                </div>
              ))}
            </div>
          )}
        </aside>
        )}
      </div>

      {/* Contest Leaderboard Modal */}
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
                <h3 className="text-base font-bold text-[#0B2242] flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-500" />
                  Bảng xếp hạng · {leaderboardModal.assignment.title}
                </h3>
                {leaderboardModal.assignment.contestCode && (
                  <p className="text-xs text-slate-500 font-mono">
                    Mã phòng: {leaderboardModal.assignment.contestCode}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardModal(null)}
                aria-label="Đóng bảng xếp hạng"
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
                            ? 'bg-sky-50/70 font-semibold'
                            : 'hover:bg-slate-50'
                        }
                      >
                        <td className="py-2 px-2.5 font-mono font-bold text-slate-700 tabular-nums">
                          {idx + 1}
                        </td>
                        <td className="py-2 px-2.5 text-slate-900">
                          {row.studentUid === studentUid
                            ? `${row.studentName} (Bạn)`
                            : maskStudentDisplayName(
                                row.studentName,
                                row.studentCode,
                                anonymizeContestNames
                              )}
                          {!anonymizeContestNames && (
                            <span className="ml-1.5 font-mono text-[11px] text-slate-400">
                              {row.studentCode}
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono font-bold text-[#0B2242] tabular-nums">
                          {row.finalScore}/{row.maxScore}
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono text-slate-700 tabular-nums">
                          {row.accuracyPercent}%
                        </td>
                        <td className="py-2 px-2.5 text-right font-mono text-slate-500 tabular-nums">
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
