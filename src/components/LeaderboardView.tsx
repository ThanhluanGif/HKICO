import React, { useState } from 'react';
import { Award, Medal, Trophy, UserCheck, Users } from 'lucide-react';
import {
  ExamAttempt,
  ExamPaper,
  LeaderboardEntry,
  StudentProfile,
} from '../types/exam';
import { formatDuration, mergeAndRankLeaderboard } from '../utils/scoring';
import { StudentAvatar } from './StudentAvatar';

interface LeaderboardViewProps {
  exams: ExamPaper[];
  seedEntries: LeaderboardEntry[];
  userAttempts: ExamAttempt[];
  profile: StudentProfile;
  onUpdateProfile: (next: StudentProfile) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  exams,
  seedEntries,
  userAttempts,
  profile,
  onUpdateProfile,
}) => {
  const [filterExamId, setFilterExamId] = useState<number | 'all'>('all');
  const [scopeFilter, setScopeFilter] = useState<'app_only' | 'all'>('app_only');
  const [editingProfile, setEditingProfile] = useState(false);
  const [draftName, setDraftName] = useState(profile.name);
  const [draftSchool, setDraftSchool] = useState(profile.school);
  const [draftGrade, setDraftGrade] = useState(profile.grade);
  const [profileError, setProfileError] = useState<string | null>(null);

  const ranked = mergeAndRankLeaderboard(seedEntries, userAttempts, filterExamId, {
    onlyAppParticipants: scopeFilter === 'app_only',
  });
  const userBestRank = ranked.find((r) => r.isCurrentUser);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draftName.trim() || !draftSchool.trim()) {
      setProfileError('Vui lòng nhập đầy đủ họ tên và tên trường.');
      return;
    }
    setProfileError(null);
    onUpdateProfile({
      ...profile,
      name: draftName.trim(),
      school: draftSchool.trim(),
      grade: draftGrade.trim() || 'Lớp 6',
    });
    setEditingProfile(false);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Bảng xếp hạng HKICO Blockly
          </h1>
          <p className="text-sm text-slate-600">
            Theo dõi thứ hạng thí sinh đang thi tại ứng dụng hoặc đối chiếu cùng bảng điểm tham khảo theo tỷ lệ điểm và tốc độ hoàn thành.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraftName(profile.name);
            setDraftSchool(profile.school);
            setDraftGrade(profile.grade);
            setEditingProfile((v) => !v);
          }}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 self-start cursor-pointer"
        >
          <StudentAvatar avatarId={profile.avatarId} size="xs" />
          <UserCheck className="h-4 w-4 text-blue-700" aria-hidden="true" />
          <span>Hồ sơ: {profile.name}</span>
        </button>
      </header>

      {/* Edit Profile Form */}
      {editingProfile && (
        <form
          onSubmit={handleSaveProfile}
          className="rounded-xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <h2 className="text-base font-bold text-slate-900">
            Cập nhật thông tin thí sinh trên Bảng xếp hạng
          </h2>
          {profileError && (
            <p role="alert" className="text-xs font-semibold text-red-700">
              {profileError}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label htmlFor="profile-name" className="text-xs font-medium text-slate-700 block">
                Họ và tên thí sinh
              </label>
              <input
                id="profile-name"
                type="text"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="profile-school" className="text-xs font-medium text-slate-700 block">
                Trường học
              </label>
              <input
                id="profile-school"
                type="text"
                value={draftSchool}
                onChange={(e) => setDraftSchool(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="profile-grade" className="text-xs font-medium text-slate-700 block">
                Khối lớp
              </label>
              <select
                id="profile-grade"
                value={draftGrade}
                onChange={(e) => setDraftGrade(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Lớp 5">Lớp 5 (Blockly)</option>
                <option value="Lớp 6">Lớp 6 (Blockly)</option>
                <option value="Lớp 7">Lớp 7 (Blockly)</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditingProfile(false)}
              className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
            >
              Lưu hồ sơ
            </button>
          </div>
        </form>
      )}

      {/* Current User Highlight Banner */}
      {userBestRank && (
        <section className="rounded-xl border border-blue-200 bg-blue-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-700 text-white font-mono text-lg font-bold tabular-nums shrink-0">
              #{userBestRank.rank}
            </div>
            <StudentAvatar avatarId={userBestRank.avatarId ?? profile.avatarId} size="md" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Thành tích cao nhất của bạn: {userBestRank.studentName}
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                {userBestRank.examTitle} · Thời gian {formatDuration(userBestRank.durationSeconds)} · Độ chính xác{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {userBestRank.accuracyPercent}%
                </span>
              </p>
            </div>
          </div>
          <div className="font-mono text-2xl font-extrabold text-blue-800 tabular-nums shrink-0">
            {userBestRank.score}/{userBestRank.maxScore} điểm
          </div>
        </section>
      )}

      {/* Filters & Ranked Table */}
      <section className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            {/* Scope Filter: App Participants vs All */}
            <div
              role="group"
              aria-label="Lọc nhóm thí sinh trên bảng xếp hạng"
              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1"
            >
              <button
                type="button"
                onClick={() => setScopeFilter('app_only')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  scopeFilter === 'app_only'
                    ? 'bg-white text-blue-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Thí sinh tại ứng dụng
              </button>
              <button
                type="button"
                onClick={() => setScopeFilter('all')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap cursor-pointer ${
                  scopeFilter === 'all'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Tất cả (kèm bảng tham chiếu)
              </button>
            </div>

            <div className="flex items-center gap-2">
              <label htmlFor="leaderboard-exam-select" className="text-xs sm:text-sm font-medium text-slate-700 whitespace-nowrap">
                Đề thi:
              </label>
              <select
                id="leaderboard-exam-select"
                value={String(filterExamId)}
                onChange={(e) =>
                  setFilterExamId(e.target.value === 'all' ? 'all' : Number(e.target.value))
                }
                className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:text-sm font-medium text-slate-900"
              >
                <option value="all">Tất cả các đề (Tổng hợp)</option>
                {exams.map((ex) => (
                  <option key={ex.id} value={ex.id}>
                    {ex.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {ranked.length} lượt xếp hạng
          </span>
        </div>

        {ranked.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-3">
            <Users className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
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
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Xem thêm bảng điểm tham chiếu
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3 w-16">Hạng</th>
                  <th className="px-4 py-3">Thí sinh & Trường</th>
                  <th className="px-4 py-3">Đề thi</th>
                  <th className="px-4 py-3 text-right">Độ chính xác</th>
                  <th className="px-4 py-3 text-right">Thời gian</th>
                  <th className="px-4 py-3 text-right">Điểm số</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ranked.map((row) => (
                  <tr
                    key={row.id}
                    className={row.isCurrentUser ? 'bg-blue-50/60' : 'hover:bg-slate-50/70'}
                  >
                    <td className="px-4 py-3.5 font-mono font-bold tabular-nums">
                      <span className="inline-flex items-center gap-1.5">
                        {row.rank === 1 && (
                          <Trophy className="h-4 w-4 text-amber-500" aria-hidden="true" />
                        )}
                        {row.rank === 2 && (
                          <Medal className="h-4 w-4 text-slate-500" aria-hidden="true" />
                        )}
                        {row.rank === 3 && (
                          <Award className="h-4 w-4 text-amber-700" aria-hidden="true" />
                        )}
                        <span>#{row.rank}</span>
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <StudentAvatar avatarId={row.avatarId} size="sm" />
                        <div>
                          <div className="font-semibold text-slate-900">
                            {row.studentName}
                            {row.isCurrentUser && (
                              <span className="ml-1.5 text-xs font-bold text-blue-700">(Bạn)</span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {row.school}
                            {!row.isAppParticipant && (
                              <span className="text-slate-400"> · Bảng tham chiếu</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-slate-700">
                      <div>{row.examTitle}</div>
                      <div className="text-slate-500">
                        {row.mode === 'mock' ? 'Thi thử' : 'Ôn tập'}
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs font-semibold text-slate-800 tabular-nums">
                      {row.accuracyPercent}%
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {formatDuration(row.durationSeconds)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono font-bold text-slate-900 tabular-nums">
                      {row.score}/{row.maxScore}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
