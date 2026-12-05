import React, { useMemo, useState } from 'react';
import { Award, Medal, Trophy, UserCheck, Users } from 'lucide-react';
import {
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  LeaderboardEntry,
  StudentProfile,
  SUBJECT_INFO,
  SUBJECT_ORDER,
} from '../types/exam';
import {
  formatDuration,
  getSubjectByExamId,
  mergeAndRankLeaderboard,
} from '../utils/scoring';
import { sanitizePublicDisplayName } from '../utils/gamificationXp';
import { getGmt7WeekKey } from '../utils/monetization';
import { StudentAvatar } from './StudentAvatar';
import { ResilientImage } from './ResilientImage';
import { APP_VISUALS } from '../utils/visualAssets';

interface LeaderboardViewProps {
  exams: ExamPaper[];
  seedEntries: LeaderboardEntry[];
  userAttempts: ExamAttempt[];
  profile: StudentProfile;
  allowedSubjects: CourseSubject[];
  onOpenProfile: () => void;
  onOpenHonorWall?: () => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  exams,
  seedEntries,
  userAttempts,
  profile,
  allowedSubjects,
  onOpenProfile,
  onOpenHonorWall,
}) => {
  const isSingleCourseLocked = allowedSubjects.length === 1;
  const lockedSubject = allowedSubjects[0];
  const [filterSubject, setFilterSubject] = useState<'all' | CourseSubject>(
    isSingleCourseLocked ? lockedSubject : 'all'
  );
  const [filterExamId, setFilterExamId] = useState<number | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<'app_only' | 'all'>('app_only');
  const [periodFilter, setPeriodFilter] = useState<'all' | 'week'>('all');

  const currentWeekKey = getGmt7WeekKey();

  const effectiveFilterSubject: 'all' | CourseSubject = isSingleCourseLocked
    ? lockedSubject
    : filterSubject;

  const filteredExamsForSelect = useMemo(
    () =>
      effectiveFilterSubject === 'all'
        ? exams
        : exams.filter((ex) => ex.subject === effectiveFilterSubject),
    [exams, effectiveFilterSubject]
  );

  const periodScopedSeed = useMemo(() => {
    if (periodFilter === 'all') return seedEntries;
    return seedEntries.filter((e) => {
      if (e.weekKey) return e.weekKey === currentWeekKey;
      if (!e.completedAt) return false;
      return getGmt7WeekKey(new Date(e.completedAt)) === currentWeekKey;
    });
  }, [seedEntries, periodFilter, currentWeekKey]);

  const periodScopedUserAttempts = useMemo(() => {
    if (periodFilter === 'all') return userAttempts;
    return userAttempts.filter(
      (a) => getGmt7WeekKey(new Date(a.completedAt)) === currentWeekKey
    );
  }, [userAttempts, periodFilter, currentWeekKey]);

  const ranked = mergeAndRankLeaderboard(periodScopedSeed, periodScopedUserAttempts, filterExamId, {
    onlyAppParticipants: scopeFilter === 'app_only',
    filterSubject: effectiveFilterSubject,
  });
  const userBestRank = ranked.find((r) => r.isCurrentUser);

  const handleChangeSubject = (nextSubj: 'all' | CourseSubject) => {
    if (isSingleCourseLocked) return;
    setFilterSubject(nextSubj);
    setFilterExamId('all');
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      <header className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-slate-900 shadow-sm">
        <ResilientImage
          src={APP_VISUALS.olympiadAwards.src}
          alt={APP_VISUALS.olympiadAwards.alt}
          loading="eager"
          decoding="async"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-50"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-900/82 to-slate-900/40"
        />
        <div className="relative p-6 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-amber-300">
              Vinh danh thành tích Olympic Tin học Quốc tế
            </p>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
              {isSingleCourseLocked
                ? `Bảng xếp hạng HKICO — ${SUBJECT_INFO[lockedSubject].label}`
                : 'Bảng xếp hạng HKICO (Scratch · Blockly · Python)'}
            </h1>
            <p className="text-sm text-slate-200 leading-relaxed">
              {isSingleCourseLocked
                ? `Theo dõi thứ hạng thí sinh đang thi môn ${SUBJECT_INFO[lockedSubject].label} tại ứng dụng theo tỷ lệ điểm và tốc độ hoàn thành.`
                : 'Theo dõi thứ hạng thí sinh đang thi tại ứng dụng theo từng môn học hoặc đối chiếu cùng bảng điểm tham khảo theo tỷ lệ điểm và tốc độ hoàn thành.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
            {onOpenHonorWall && (
              <button
                type="button"
                onClick={onOpenHonorWall}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer shadow-xs"
              >
                <Award className="h-4 w-4" aria-hidden="true" />
                <span>Bảng Vàng Vinh Danh</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenProfile}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/95 px-3.5 py-2 text-sm font-semibold text-slate-800 hover:bg-white transition-colors cursor-pointer shadow-xs"
            >
              <StudentAvatar avatarId={profile.avatarId} role={profile.role} size="xs" />
              <UserCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
              <span>
                {profile.name} · {profile.grade}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Current User Highlight Banner */}
      {userBestRank && (
        <section className="rounded-2xl border border-blue-200/90 bg-blue-50/75 p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-700 text-white font-mono text-lg font-extrabold tabular-nums shrink-0 shadow-xs">
              #{userBestRank.rank}
            </div>
            <StudentAvatar avatarId={userBestRank.avatarId ?? profile.avatarId} size="md" />
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Thành tích cao nhất của bạn: {userBestRank.studentName}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {SUBJECT_INFO[userBestRank.subject ?? getSubjectByExamId(userBestRank.examId)].label}
                {' · '}
                {userBestRank.examTitle} · Thời gian {formatDuration(userBestRank.durationSeconds)} · Độ chính xác{' '}
                <span className="font-mono font-bold tabular-nums text-slate-800">
                  {userBestRank.accuracyPercent}%
                </span>
              </p>
            </div>
          </div>
          <div className="font-mono text-2xl sm:text-3xl font-extrabold text-blue-800 tabular-nums shrink-0">
            {userBestRank.score}
            <span className="text-base font-semibold text-blue-600/80">
              /{userBestRank.maxScore}đ
            </span>
          </div>
        </section>
      )}

      {/* Filters & Ranked Table */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Subject Filter (Admin multi-course only) */}
            {!isSingleCourseLocked && (
              <div
                role="group"
                aria-label="Lọc bảng xếp hạng theo môn học"
                className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1"
              >
                <button
                  type="button"
                  onClick={() => handleChangeSubject('all')}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                    effectiveFilterSubject === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả môn
                </button>
                {SUBJECT_ORDER.filter((subj) => allowedSubjects.includes(subj)).map((subj) => (
                  <button
                    key={subj}
                    type="button"
                    onClick={() => handleChangeSubject(subj)}
                    className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                      effectiveFilterSubject === subj
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {SUBJECT_INFO[subj].label}
                  </button>
                ))}
              </div>
            )}

            {/* Scope Filter: App Participants vs All */}
            <div
              role="group"
              aria-label="Lọc nhóm thí sinh trên bảng xếp hạng"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1"
            >
              <button
                type="button"
                onClick={() => setScopeFilter('app_only')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  scopeFilter === 'app_only'
                    ? 'bg-white text-blue-700 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Thí sinh tại ứng dụng
              </button>
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  scopeFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả (kèm tham chiếu)
              </button>
            </div>

            {/* Period Filter: All Time vs This Week */}
            <div
              role="group"
              aria-label="Lọc theo tuần"
              className="inline-flex items-center gap-1 rounded-xl bg-slate-200/70 p-1"
            >
              <button
                type="button"
                onClick={() => setPeriodFilter('all')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  periodFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả
              </button>
              <button
                type="button"
                onClick={() => setPeriodFilter('week')}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                  periodFilter === 'week'
                    ? 'bg-white text-[#0099D6] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tuần này
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label
                htmlFor="leaderboard-exam-select"
                className="text-xs font-semibold text-slate-600 whitespace-nowrap"
              >
                Đề thi:
              </label>
              <select
                id="leaderboard-exam-select"
                value={String(filterExamId)}
                onChange={(e) =>
                  setFilterExamId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="rounded-xl border border-slate-200/90 bg-white px-3 py-2 text-xs font-semibold text-slate-800"
              >
                <option value="all">Tất cả các đề (Tổng hợp)</option>
                {filteredExamsForSelect.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {SUBJECT_INFO[ex.subject].label} · {ex.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <span className="text-xs text-slate-500 font-mono font-medium tabular-nums">
            {ranked.length} lượt xếp hạng
          </span>
        </div>

        {ranked.length === 0 ? (
          <div className="surface-card rounded-2xl p-12 text-center space-y-3">
            <Users className="h-9 w-9 text-slate-400 mx-auto" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-bold text-slate-900">
                Chưa có thí sinh nào tại ứng dụng nộp bài cho lựa chọn này
              </p>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Hãy hoàn thành bài thi thử hoặc ôn tập đầu tiên để ghi danh lên bảng xếp hạng trực tiếp của lớp.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setScopeFilter('all')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Xem thêm bảng điểm tham chiếu
            </button>
          </div>
        ) : (
          <div className="surface-card overflow-x-auto rounded-2xl">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200/80 bg-slate-50/75 text-xs font-semibold text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 w-20">Hạng</th>
                  <th className="px-5 py-3.5">Tên hiển thị (Bảo mật)</th>
                  <th className="px-5 py-3.5">Môn & Đề thi</th>
                  <th className="px-5 py-3.5 text-right">Độ chính xác</th>
                  <th className="px-5 py-3.5 text-right">Thời gian</th>
                  <th className="px-5 py-3.5 text-right">Điểm số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ranked.map((row) => {
                  const rowSubject = row.subject ?? getSubjectByExamId(row.examId);
                  return (
                    <tr
                      key={row.id}
                      className={
                        row.isCurrentUser
                          ? 'bg-blue-50/65'
                          : 'hover:bg-slate-50/80 transition-colors'
                      }
                    >
                      <td className="px-5 py-4 font-mono font-bold tabular-nums">
                        <span
                          className={`inline-flex items-center gap-1.5 ${
                            row.rank === 1
                              ? 'text-amber-600'
                              : row.rank === 2
                              ? 'text-slate-600'
                              : row.rank === 3
                              ? 'text-amber-800'
                              : 'text-slate-500'
                          }`}
                        >
                          {row.rank === 1 && (
                            <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                          )}
                          {row.rank === 2 && (
                            <Medal className="h-4 w-4 text-slate-400" aria-hidden="true" />
                          )}
                          {row.rank === 3 && (
                            <Award className="h-4 w-4 text-amber-700" aria-hidden="true" />
                          )}
                          <span>#{row.rank}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <StudentAvatar avatarId={row.avatarId} size="sm" />
                          <div>
                            <div className="font-bold text-slate-900">
                              {sanitizePublicDisplayName(row.studentName)}
                              {row.isCurrentUser && (
                                <span className="ml-1.5 text-xs font-bold text-blue-700">
                                  (Bạn)
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-500 mt-0.5 flex flex-wrap items-center gap-1.5">
                              {typeof row.level === 'number' && (
                                <span className="rounded bg-sky-50 px-1.5 py-0.5 font-mono text-[10px] font-bold text-sky-800">
                                  Lv.{row.level}
                                </span>
                              )}
                              {!row.isAppParticipant && (
                                <span className="text-slate-400">Tham chiếu</span>
                              )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-700">
                        <div className="font-semibold text-slate-900">
                          {SUBJECT_INFO[rowSubject].label} · {row.examTitle}
                        </div>
                        <div className="text-slate-500 mt-0.5">
                          {row.mode === 'mock' ? 'Thi thử' : 'Ôn tập'}
                        </div>
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs font-bold text-slate-800 tabular-nums">
                        {row.accuracyPercent}%
                      </td>
                      <td className="px-5 py-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                        {formatDuration(row.durationSeconds)}
                      </td>
                      <td className="px-5 py-4 text-right font-mono font-extrabold text-slate-900 tabular-nums">
                        {row.score}/{row.maxScore}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
