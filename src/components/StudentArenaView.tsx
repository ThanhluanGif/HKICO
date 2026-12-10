import React, { useEffect, useMemo, useState } from 'react';
import {
  Flame,
  Loader2,
  RefreshCw,
  Shield,
  Swords,
  Trophy,
  Users,
} from 'lucide-react';
import {
  ActiveExamSession,
  ArenaStandingsPayload,
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamMode,
  ExamPaper,
  SmartRecommendation,
  StudentKudoDoc,
  StudentProfile,
  SUBJECT_INFO,
} from '../types/exam';
import { fetchArenaStandingsClient } from '../services/sprint3Service';
import type { StudentAccessPolicy } from '../utils/accessPolicy';
import type { DocQuizRecord } from '../utils/docQuizUtils';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import { DashboardView } from './DashboardView';

interface StudentArenaViewProps {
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
  equippedTitleName?: string | null;
  accessPolicy?: StudentAccessPolicy;
}

type ArenaTabId = 'exams' | 'season' | 'clan';

export const StudentArenaView: React.FC<StudentArenaViewProps> = (props) => {
  const [arenaTab, setArenaTab] = useState<ArenaTabId>('exams');
  const [standings, setStandings] = useState<ArenaStandingsPayload | null>(null);
  const [standingsLoading, setStandingsLoading] = useState(false);

  const loadStandings = async (force = false) => {
    setStandingsLoading(true);
    try {
      const data = await fetchArenaStandingsClient(force);
      if (data) setStandings(data);
    } finally {
      setStandingsLoading(false);
    }
  };

  useEffect(() => {
    if ((arenaTab === 'season' || arenaTab === 'clan') && !standings && !standingsLoading) {
      void loadStandings(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [arenaTab]);

  const streak = useMemo(
    () => evaluateStudentStreakAndBadges(props.attempts),
    [props.attempts]
  );

  const seasonStats = useMemo(() => {
    const now = Date.now();
    const recent7 = props.attempts.filter(
      (a) => now - Date.parse(a.completedAt) <= 7 * 86_400_000
    );
    const prev7 = props.attempts.filter((a) => {
      const diff = now - Date.parse(a.completedAt);
      return diff > 7 * 86_400_000 && diff <= 14 * 86_400_000;
    });
    const avgRecent =
      recent7.length > 0
        ? Math.round(recent7.reduce((s, a) => s + a.score.accuracyPercent, 0) / recent7.length)
        : 0;
    const avgPrev =
      prev7.length > 0
        ? Math.round(prev7.reduce((s, a) => s + a.score.accuracyPercent, 0) / prev7.length)
        : 0;
    const delta = recent7.length > 0 && prev7.length > 0 ? avgRecent - avgPrev : 0;

    const seasonPoints =
      props.attempts.reduce((sum, a) => sum + Math.round(a.score.finalScore), 0) +
      streak.currentStreakDays * 15;

    const tierLabel =
      seasonPoints >= 600
        ? 'Hạng Kim Cương HKICO'
        : seasonPoints >= 350
        ? 'Hạng Vàng Olympic'
        : seasonPoints >= 150
        ? 'Hạng Bạc Thuật Toán'
        : 'Hạng Đồng Khởi Động';

    return {
      recentCount: recent7.length,
      avgRecent,
      delta,
      seasonPoints,
      tierLabel,
      weeklyGoalTarget: 5,
      weeklyGoalPct: Math.min(100, Math.round((recent7.length / 5) * 100)),
    };
  }, [props.attempts, streak.currentStreakDays]);

  const liveContests = useMemo(
    () =>
      props.assignedExams.filter(
        (a) => a.status === 'active' && Boolean(a.isContest)
      ),
    [props.assignedExams]
  );

  return (
    <div className="space-y-4">
      {/* Compact Arena Sub-Navigation Bar */}
      <div className="mx-auto max-w-6xl px-4 sm:px-6 pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B2242] text-sky-300">
              <Swords className="h-4.5 w-4.5" aria-hidden="true" />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-base sm:text-lg font-extrabold text-[#0B2242]">
                  Đấu trường HKICO
                </h1>
                {props.equippedTitleName && (
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-bold text-amber-800">
                    {props.equippedTitleName}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500">
                Thi thử có giờ, mùa giải tiến bộ và thi đấu theo đội lớp
              </p>
            </div>
          </div>

          <div
            role="tablist"
            aria-label="Khu vực Đấu trường"
            className="flex flex-wrap items-center gap-1.5 rounded-xl bg-slate-100 p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={arenaTab === 'exams'}
              onClick={() => setArenaTab('exams')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                arenaTab === 'exams'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-[#0B2242]'
              }`}
            >
              <Swords className="h-3.5 w-3.5" aria-hidden="true" />
              Thi thử có giờ
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={arenaTab === 'season'}
              onClick={() => setArenaTab('season')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                arenaTab === 'season'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-[#0B2242]'
              }`}
            >
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              Mùa giải &amp; Xếp hạng
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={arenaTab === 'clan'}
              onClick={() => setArenaTab('clan')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                arenaTab === 'clan'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:text-[#0B2242]'
              }`}
            >
              <Users className="h-3.5 w-3.5" aria-hidden="true" />
              Đội nhóm &amp; Live Contest
              {liveContests.length > 0 && (
                <span className="rounded-full bg-rose-500 px-1.5 py-0 font-mono text-[10px] text-white tabular-nums">
                  {liveContests.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: TIMED EXAMS & ASSIGNMENTS (Embedded clean mode — zero duplicate header/streak) */}
      {arenaTab === 'exams' && <DashboardView {...props} embeddedInArena />}

      {/* TAB 2: SEASON PROGRESS & PERSONAL RANKING */}
      {arenaTab === 'season' && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-8 space-y-5">
          <section className="rounded-3xl bg-gradient-to-br from-[#0B2242] via-[#103463] to-[#0284C7] p-6 text-white space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-bold text-amber-200">
                  <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                  Mùa giải HKICO 2026
                </span>
                <h2 className="mt-2 text-2xl font-extrabold">{seasonStats.tierLabel}</h2>
                <p className="mt-1 text-sm text-sky-100">
                  Điểm mùa giải được tính từ độ tiến bộ và chuỗi tự học đều đặn của chính em.
                </p>
              </div>
              <div className="rounded-2xl bg-white/10 border border-white/15 px-5 py-3 text-right">
                <div className="text-xs text-sky-200">Tổng điểm mùa giải</div>
                <div className="font-mono text-3xl font-extrabold tabular-nums">
                  {seasonStats.seasonPoints}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold">
                <span>Mục tiêu tuần này ({seasonStats.recentCount}/{seasonStats.weeklyGoalTarget} bài thi)</span>
                <span className="font-mono tabular-nums">{seasonStats.weeklyGoalPct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-[width] duration-300"
                  style={{ width: `${seasonStats.weeklyGoalPct}%` }}
                />
              </div>
            </div>
          </section>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-semibold text-slate-500">Độ chính xác 7 ngày qua</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
                {seasonStats.avgRecent}%
              </div>
              <div className="mt-1 text-xs font-semibold text-emerald-700">
                {seasonStats.delta > 0
                  ? `Tăng +${seasonStats.delta}% so với tuần trước`
                  : seasonStats.delta < 0
                  ? `Giảm ${Math.abs(seasonStats.delta)}% — thử ôn câu sai nhé`
                  : 'Ổn định phong độ tuần này'}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-semibold text-slate-500">Chuỗi ngày luyện thi</div>
              <div className="mt-1 flex items-center gap-1.5 font-mono text-2xl font-extrabold text-amber-600 tabular-nums">
                <Flame className="h-5 w-5" aria-hidden="true" />
                {streak.currentStreakDays} ngày
              </div>
              <div className="mt-1 text-xs text-slate-500">
                Kỷ lục cá nhân: {streak.longestStreakDays} ngày liên tiếp
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-semibold text-slate-500">Tổng đề đã hoàn thành</div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-sky-700 tabular-nums">
                {props.attempts.length} bài
              </div>
              <button
                type="button"
                onClick={() => setArenaTab('exams')}
                className="mt-1.5 text-xs font-bold text-sky-700 hover:underline cursor-pointer"
              >
                Vào thi thêm đề mới →
              </button>
            </div>
          </div>

          {/* LIVE CLASS PROGRESS LEADERBOARD */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                  Bảng xếp hạng Tiến bộ cùng lớp{' '}
                  {standings?.myClassCode ? `(${standings.myClassCode})` : ''}
                </h3>
                <p className="text-xs text-slate-500">
                  Tính theo độ chăm chỉ 7 ngày và mức tăng điểm cá nhân
                  {standings?.anonymized ? ' · Tên bạn cùng lớp được ẩn danh bảo vệ riêng tư.' : '.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void loadStandings(true)}
                disabled={standingsLoading}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#0B2242] cursor-pointer"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${standingsLoading ? 'animate-spin' : ''}`} />
                Cập nhật
              </button>
            </div>

            {standingsLoading && !standings ? (
              <div className="flex items-center justify-center gap-2 py-8 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                Đang tải bảng xếp hạng tiến bộ lớp...
              </div>
            ) : !standings || standings.classStandings.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-5 text-center text-xs text-slate-500">
                Chưa có dữ liệu bảng xếp hạng lớp (hoặc tài khoản chưa được xếp lớp học).
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                      <th scope="col" className="py-2 pr-3">Hạng</th>
                      <th scope="col" className="py-2 px-3">Học sinh</th>
                      <th scope="col" className="py-2 px-3 text-right">Bài 7 ngày</th>
                      <th scope="col" className="py-2 px-3 text-right">TB chính xác</th>
                      <th scope="col" className="py-2 pl-3 text-right">Điểm tiến bộ</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {standings.classStandings.map((row) => (
                      <tr
                        key={`${row.rank}_${row.studentCode}`}
                        className={row.isMe ? 'bg-sky-50/80 font-bold' : 'hover:bg-slate-50/70'}
                      >
                        <td className="py-2.5 pr-3 font-mono font-extrabold text-[#0B2242] tabular-nums">
                          {row.rank === 1 ? '🥇' : row.rank === 2 ? '🥈' : row.rank === 3 ? '🥉' : `#${row.rank}`}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="text-[#0B2242]">{row.displayName}</span>
                          {row.isMe && (
                            <span className="ml-1.5 rounded bg-sky-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                              Bạn
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                          {row.recent7dAttempts}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700">
                          {row.avgAccuracyPercent}%
                          {row.improvementDelta > 0 && (
                            <span className="ml-1 text-[10px] text-emerald-600">
                              (+{row.improvementDelta}%)
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono font-extrabold text-sky-700 tabular-nums">
                          {row.progressScore}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 3: CLAN / CLASS SQUAD & LIVE CONTESTS */}
      {arenaTab === 'clan' && (
        <div className="mx-auto max-w-6xl px-4 sm:px-6 pb-8 space-y-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-indigo-50 border border-indigo-200 text-indigo-700">
                  <Shield className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-[#0B2242]">
                    {props.myClass
                      ? `Đội lớp ${props.myClass.classCode} — ${props.myClass.className}`
                      : 'Chưa tham gia đội lớp'}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {props.myClass
                      ? `Môn thi: ${SUBJECT_INFO[props.myClass.subject].label} · Thi đua tích điểm tuần cùng bạn bè cùng lớp.`
                      : 'Liên hệ thầy cô để được ghép vào đội lớp và tham gia Live Contest.'}
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-indigo-50 border border-indigo-200 px-3 py-1 text-xs font-bold text-indigo-800">
                Đóng góp của em: {seasonStats.seasonPoints} điểm
              </span>
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-extrabold text-[#0B2242]">
                  Bảng xếp hạng Đội / Clan các lớp tuần này
                </h3>
                <button
                  type="button"
                  onClick={() => void loadStandings(true)}
                  disabled={standingsLoading}
                  className="text-xs font-bold text-sky-700 hover:underline cursor-pointer"
                >
                  {standingsLoading ? 'Đang tải...' : 'Cập nhật BXH'}
                </button>
              </div>
              {standings && standings.clanStandings.length > 0 ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  {standings.clanStandings.map((clan) => (
                    <div
                      key={clan.classId}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 text-xs ${
                        clan.isMyClass
                          ? 'border-indigo-300 bg-indigo-50/70'
                          : 'border-slate-200 bg-slate-50/50'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-extrabold text-indigo-800">
                            #{clan.rank}
                          </span>
                          <span className="font-extrabold text-[#0B2242] truncate">
                            {clan.classCode} — {clan.className}
                          </span>
                          {clan.isMyClass && (
                            <span className="rounded bg-indigo-600 px-1.5 py-0 text-[10px] font-bold text-white">
                              Đội em
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-slate-500">
                          {SUBJECT_INFO[clan.subject].label} · {clan.active7dCount}/{clan.memberCount} thành viên hoạt động tuần này
                        </div>
                      </div>
                      <div className="text-right shrink-0">
                        <div className="font-mono text-base font-extrabold text-indigo-700 tabular-nums">
                          {clan.weeklyPoints}
                        </div>
                        <div className="text-[10px] text-slate-500">điểm đội</div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">
                  {standingsLoading
                    ? 'Đang tổng hợp điểm thi đua các đội lớp...'
                    : 'Chưa có dữ liệu điểm thi đua Đội/Clan tuần này.'}
                </p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-4 space-y-3">
              <h3 className="text-sm font-extrabold text-[#0B2242]">
                Phòng thi Live Contest đang mở
              </h3>
              {liveContests.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center space-y-2">
                  <p className="text-sm font-semibold text-slate-700">
                    Hiện chưa có trận Live Contest nào đang diễn ra cho lớp em.
                  </p>
                  <button
                    type="button"
                    onClick={() => setArenaTab('exams')}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-4 py-2 text-xs font-bold text-white hover:bg-[#13427A] cursor-pointer"
                  >
                    Luyện đề thi thử tính giờ
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2">
                  {liveContests.map((contest) => (
                    <div
                      key={contest.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/40 p-4"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-extrabold text-[#0B2242]">
                          {contest.title}
                        </div>
                        <div className="mt-0.5 text-xs text-slate-600">
                          {SUBJECT_INFO[contest.subject].label}
                          {contest.contestCode ? ` · Mã phòng: ${contest.contestCode}` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => props.onStartAssignedExam(contest, 'mock')}
                        className="shrink-0 rounded-xl bg-indigo-600 hover:bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer"
                      >
                        Vào đấu
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      )}
    </div>
  );
};
