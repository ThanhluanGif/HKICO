import React, { useMemo, useState } from 'react';
import {
  Award,
  Crown,
  HeartHandshake,
  Medal,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  AvatarId,
  CourseSubject,
  ExamAttempt,
  LeaderboardEntry,
  ProvisionedStudentAccount,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  UserRole,
} from '../types/exam';
import {
  HONOR_CATEGORY_META,
  HonorAwardCategory,
  HonorRollRecord,
  buildHonorPodium,
} from '../utils/honorRoll';
import { StudentAvatar } from './StudentAvatar';

export interface CreateHonorRollPayload {
  studentName: string;
  studentCode?: string;
  school: string;
  grade: string;
  subject: CourseSubject;
  avatarId?: string;
  category: HonorAwardCategory;
  awardTitle: string;
  achievementDetail: string;
  commendationNote: string;
  scoreLabel?: string;
  featured?: boolean;
}

interface StudentHonorWallViewProps {
  records: HonorRollRecord[];
  leaderboardEntries: LeaderboardEntry[];
  userAttempts: ExamAttempt[];
  role: UserRole;
  currentUserName: string;
  studentAccounts?: ProvisionedStudentAccount[];
  onCreateHonor: (payload: CreateHonorRollPayload) => Promise<{ ok: boolean; message?: string }>;
  onDeleteHonor: (recordId: string) => Promise<{ ok: boolean; message?: string }>;
  onApplaudHonor: (recordId: string) => Promise<void>;
  onOpenLeaderboard?: () => void;
}

const HONOR_CATEGORIES: HonorAwardCategory[] = [
  'olympiad_gold',
  'weekly_star',
  'accuracy_master',
  'rising_star',
  'diligent_streak',
];

export const StudentHonorWallView: React.FC<StudentHonorWallViewProps> = ({
  records,
  leaderboardEntries,
  userAttempts,
  role,
  currentUserName,
  studentAccounts = [],
  onCreateHonor,
  onDeleteHonor,
  onApplaudHonor,
  onOpenLeaderboard,
}) => {
  const canManageHonor = role === 'superadmin' || role === 'teacher';
  const [filterSubject, setFilterSubject] = useState<'all' | CourseSubject>('all');
  const [filterCategory, setFilterCategory] = useState<'all' | HonorAwardCategory>('all');
  const [applaudedIds, setApplaudedIds] = useState<string[]>([]);
  const [certificateRecord, setCertificateRecord] = useState<HonorRollRecord | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Nomination form state
  const [selectedAccountUid, setSelectedAccountUid] = useState('');
  const [studentName, setStudentName] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState('Lớp 6');
  const [subject, setSubject] = useState<CourseSubject>('blockly');
  const [avatarId, setAvatarId] = useState<string>('holo_champion_3d');
  const [category, setCategory] = useState<HonorAwardCategory>('weekly_star');
  const [awardTitle, setAwardTitle] = useState('Học sinh Tiêu biểu Tuần SteamLab TL');
  const [scoreLabel, setScoreLabel] = useState('96/100đ · 95%');
  const [achievementDetail, setAchievementDetail] = useState('');
  const [commendationNote, setCommendationNote] = useState('');
  const [featured, setFeatured] = useState(true);

  const podium = useMemo(
    () => buildHonorPodium(leaderboardEntries, userAttempts, filterSubject),
    [leaderboardEntries, userAttempts, filterSubject]
  );

  const filteredRecords = useMemo(
    () =>
      records.filter((r) => {
        if (filterSubject !== 'all' && r.subject !== filterSubject) return false;
        if (filterCategory !== 'all' && r.category !== filterCategory) return false;
        return true;
      }),
    [records, filterSubject, filterCategory]
  );

  const totalApplause = useMemo(
    () => records.reduce((sum, r) => sum + (r.applauseCount || 0), 0),
    [records]
  );

  const handlePickStudentAccount = (id: string) => {
    setSelectedAccountUid(id);
    const acc = studentAccounts.find((a) => a.id === id);
    if (!acc) return;
    setStudentName(acc.fullName || acc.studentCode || '');
    setStudentCode(acc.studentCode || '');
    setSchool(acc.school || 'SteamLab TL Academy');
    setGrade(acc.grade || 'Khối HKICO');
    setAvatarId(acc.avatarId || 'holo_champion_3d');
    if (acc.preferredSubject) {
      setSubject(acc.preferredSubject);
    }
  };

  const handleSubmitNomination = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentName.trim()) {
      setFormError('Vui lòng nhập họ tên học sinh được vinh danh.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const res = await onCreateHonor({
        studentName: studentName.trim(),
        studentCode: studentCode.trim() || undefined,
        school: school.trim() || 'SteamLab TL Academy',
        grade: grade.trim() || 'Khối HKICO',
        subject,
        avatarId,
        category,
        awardTitle: awardTitle.trim() || HONOR_CATEGORY_META[category].label,
        achievementDetail:
          achievementDetail.trim() || 'Hoàn thành xuất sắc mục tiêu học tập & thi thử HKICO',
        commendationNote:
          commendationNote.trim() ||
          `Được ${currentUserName} tuyên dương tinh thần học tập chăm chỉ và sáng tạo!`,
        scoreLabel: scoreLabel.trim() || undefined,
        featured,
      });
      if (!res.ok) {
        setFormError(res.message || 'Không thể lưu mục vinh danh.');
        return;
      }
      setCreateOpen(false);
      setSelectedAccountUid('');
      setStudentName('');
      setStudentCode('');
      setAchievementDetail('');
      setCommendationNote('');
    } finally {
      setSubmitting(false);
    }
  };

  const handleApplaud = async (id: string) => {
    if (applaudedIds.includes(id)) return;
    setApplaudedIds((prev) => [...prev, id]);
    await onApplaudHonor(id);
  };

  // Visual podium ordering: 2nd (left), 1st (center tall), 3rd (right)
  const orderedPodium = [podium[1], podium[0], podium[2]].filter(Boolean);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 sm:py-10 space-y-8">
      {/* Hero Banner */}
      <header className="relative overflow-hidden rounded-3xl border border-amber-300/60 bg-gradient-to-br from-[#0B2242] via-[#133566] to-[#0E4A7B] p-6 sm:p-8 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-amber-400/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -left-10 -bottom-14 h-48 w-48 rounded-full bg-sky-400/20 blur-3xl"
        />

        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-400/20 border border-amber-300/40 px-3 py-1 text-[11px] font-extrabold text-amber-200 uppercase tracking-wider">
              <Crown className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              Bảng Vàng Vinh Danh Học Sinh SteamLab TL · HKICO
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-balance">
              Tôn vinh Gương mặt Xuất sắc &amp; Huy chương Vàng Tin học
            </h1>
            <p className="text-sm text-sky-100/90 leading-relaxed">
              Ghi nhận nỗ lực bền bỉ, thành tích thi thử HKICO ấn tượng và tinh thần học tập chăm chỉ mỗi ngày của các chiến binh nhí Scratch · Blockly · Python.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <div className="font-mono text-lg font-extrabold text-amber-300 tabular-nums">
                {records.length}
              </div>
              <div className="text-[10.5px] font-semibold text-sky-100">Gương mặt</div>
            </div>
            <div className="rounded-2xl bg-white/10 border border-white/15 px-3.5 py-2 text-center">
              <div className="font-mono text-lg font-extrabold text-emerald-300 tabular-nums">
                {totalApplause.toLocaleString('vi-VN')}
              </div>
              <div className="text-[10.5px] font-semibold text-sky-100">Tràng pháo tay</div>
            </div>

            {onOpenLeaderboard && (
              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="inline-flex items-center gap-1.5 rounded-xl border border-white/25 bg-white/10 px-3.5 py-2.5 text-xs font-bold text-white hover:bg-white/20 transition-colors cursor-pointer"
              >
                <Trophy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                Bảng xếp hạng
              </button>
            )}

            {canManageHonor && (
              <button
                type="button"
                onClick={() => {
                  setFormError(null);
                  setCreateOpen(true);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF8800] to-amber-400 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm hover:from-amber-400 hover:to-yellow-300 cursor-pointer"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Vinh danh Học sinh mới
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Subject Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['all', ...SUBJECT_ORDER] as const).map((subj) => {
            const active = filterSubject === subj;
            return (
              <button
                key={subj}
                type="button"
                onClick={() => setFilterSubject(subj)}
                className={`rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B2242] text-amber-300 shadow-xs'
                    : 'border border-slate-200 bg-white text-slate-700 hover:bg-sky-50'
                }`}
              >
                {subj === 'all' ? 'Tất cả 3 môn' : SUBJECT_INFO[subj].label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setFilterCategory('all')}
            className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
              filterCategory === 'all'
                ? 'bg-sky-100 text-[#0B2242]'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Mọi danh hiệu
          </button>
          {HONOR_CATEGORIES.map((cat) => {
            const meta = HONOR_CATEGORY_META[cat];
            const active = filterCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCategory(cat)}
                className={`rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition-colors cursor-pointer ${
                  active ? meta.accentClass : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {meta.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Top 3 Olympiad Podium */}
      {orderedPodium.length > 0 && (
        <section
          aria-label="Bục Vinh danh Top 3 Điểm cao nhất"
          className="rounded-3xl border border-amber-200/80 bg-gradient-to-b from-amber-50/60 via-white to-sky-50/40 p-5 sm:p-7 shadow-xs"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-6">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-[#0B2242] flex items-center gap-2">
                <Trophy className="h-5 w-5 text-amber-500" aria-hidden="true" />
                Bục Vinh Danh Top 3 Huy Chương HKICO
              </h2>
              <p className="text-xs text-slate-600">
                Tổng hợp tự động từ thành tích thi thử cao nhất trên hệ thống theo tỷ lệ điểm &amp; độ chính xác.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            {orderedPodium.map((entry) => {
              const isFirst = entry.rank === 1;
              const isSecond = entry.rank === 2;
              return (
                <div
                  key={`${entry.rank}_${entry.studentName}`}
                  className={`relative rounded-2xl border p-5 flex flex-col items-center text-center transition-transform ${
                    isFirst
                      ? 'md:-mt-4 border-amber-400 bg-gradient-to-b from-amber-50 via-white to-yellow-50/70 shadow-md ring-2 ring-amber-300/60 order-1 md:order-2'
                      : isSecond
                        ? 'border-slate-300 bg-gradient-to-b from-slate-50 to-white shadow-xs order-2 md:order-1'
                        : 'border-orange-300 bg-gradient-to-b from-orange-50/60 to-white shadow-xs order-3'
                  }`}
                >
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold mb-3 ${
                      isFirst
                        ? 'bg-amber-400 text-slate-950'
                        : isSecond
                          ? 'bg-slate-200 text-slate-800'
                          : 'bg-orange-200 text-orange-950'
                    }`}
                  >
                    {isFirst ? (
                      <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Medal className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    Hạng #{entry.rank} {isFirst ? '· Quán Quân' : isSecond ? '· Á Quân' : '· Quý Quân'}
                  </span>

                  <StudentAvatar
                    avatarId={entry.avatarId as AvatarId | undefined}
                    size={isFirst ? 'lg' : 'md'}
                    interactive3D={isFirst}
                  />

                  <h3 className="mt-3 text-base font-extrabold text-[#0B2242]">
                    {entry.studentName}
                    {entry.isCurrentUser && (
                      <span className="ml-1.5 rounded-md bg-blue-100 px-1.5 py-0.5 text-[10px] font-bold text-blue-800">
                        Bạn
                      </span>
                    )}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">{entry.school}</p>

                  <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-xs">
                    <span className="rounded-lg bg-sky-100 px-2 py-0.5 font-bold text-sky-900">
                      {SUBJECT_INFO[entry.subject].label}
                    </span>
                    <span className="rounded-lg bg-amber-100 px-2 py-0.5 font-mono font-extrabold text-amber-900 tabular-nums">
                      {entry.score}/{entry.maxScore}đ ({entry.scorePercent}%)
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-500">
                    Độ chính xác <strong className="text-emerald-700">{entry.accuracyPercent}%</strong>
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Honor Wall Cards */}
      <section aria-label="Danh sách Học sinh được Vinh danh" className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base sm:text-lg font-extrabold text-[#0B2242] flex items-center gap-2">
            <Award className="h-5 w-5 text-[#0099D6]" aria-hidden="true" />
            Bảng Tuyên Dương Chính Thức ({filteredRecords.length})
          </h2>
        </div>

        {filteredRecords.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
            <Sparkles className="h-8 w-8 text-amber-500 mx-auto" aria-hidden="true" />
            <p className="text-sm font-bold text-slate-800">
              Chưa có mục vinh danh nào thuộc bộ lọc này.
            </p>
            <p className="text-xs text-slate-500">
              Hãy thử chọn "Tất cả 3 môn" hoặc "Mọi danh hiệu" để xem toàn bộ Bảng Vàng nhé!
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredRecords.map((rec) => {
              const catMeta = HONOR_CATEGORY_META[rec.category];
              const alreadyApplauded = applaudedIds.includes(rec.id);

              return (
                <article
                  key={rec.id}
                  className={`rounded-2xl border bg-white p-5 shadow-xs hover:shadow-md transition-shadow flex flex-col justify-between gap-4 ${
                    rec.featured ? 'border-amber-300 ring-1 ring-amber-200/70' : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <StudentAvatar
                          avatarId={rec.avatarId as AvatarId | undefined}
                          size="md"
                          interactive3D
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <h3 className="text-base font-extrabold text-[#0B2242] truncate">
                              {rec.studentName}
                            </h3>
                            <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10.5px] font-bold text-slate-600">
                              {rec.grade}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 truncate">{rec.school}</p>
                        </div>
                      </div>

                      {canManageHonor && (
                        <button
                          type="button"
                          onClick={() => void onDeleteHonor(rec.id)}
                          aria-label={`Xóa vinh danh của ${rec.studentName}`}
                          title="Xóa mục vinh danh"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${catMeta.accentClass}`}
                      >
                        <Award className="h-3 w-3" aria-hidden="true" />
                        {catMeta.label}
                      </span>
                      <span className="rounded-lg bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-900">
                        {SUBJECT_INFO[rec.subject].label}
                      </span>
                      {rec.scoreLabel && (
                        <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2 py-0.5 font-mono text-[11px] font-extrabold text-emerald-800">
                          {rec.scoreLabel}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="text-sm font-extrabold text-slate-900">{rec.awardTitle}</div>
                      {rec.achievementDetail && (
                        <p className="text-xs font-medium text-slate-700 leading-relaxed">
                          {rec.achievementDetail}
                        </p>
                      )}
                      {rec.commendationNote && (
                        <blockquote className="mt-2 rounded-xl border-l-3 border-amber-400 bg-amber-50/55 px-3 py-2 text-xs italic text-slate-700 leading-relaxed">
                          “{rec.commendationNote}”
                          <footer className="mt-1 not-italic text-[10.5px] font-bold text-slate-500">
                            — {rec.nominatedByName}
                          </footer>
                        </blockquote>
                      )}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => void handleApplaud(rec.id)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                        alreadyApplauded
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : 'bg-amber-50 border border-amber-200 text-amber-900 hover:bg-amber-100'
                      }`}
                    >
                      <HeartHandshake className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{alreadyApplauded ? 'Đã gửi chúc mừng!' : 'Vỗ tay chúc mừng'}</span>
                      <span className="font-mono tabular-nums rounded-md bg-white/80 px-1.5 py-0.5 text-[11px]">
                        {rec.applauseCount}
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setCertificateRecord(rec)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-extrabold text-[#0B2242] hover:bg-sky-100 transition-colors cursor-pointer"
                    >
                      <Award className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
                      Xem Bằng Khen
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Digital Honor Certificate Modal */}
      {certificateRecord && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Giấy khen điện tử SteamLab TL"
        >
          <div className="relative w-full max-w-xl rounded-3xl border-4 border-amber-400 bg-gradient-to-br from-[#FFFDF7] via-white to-amber-50 p-6 sm:p-8 shadow-2xl text-center space-y-5">
            <button
              type="button"
              onClick={() => setCertificateRecord(null)}
              aria-label="Đóng giấy khen"
              className="absolute top-4 right-4 rounded-xl bg-slate-100 p-1.5 text-slate-600 hover:bg-slate-200 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>

            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#0B2242] px-4 py-1 text-[11px] font-extrabold text-amber-300 uppercase tracking-widest">
              <Crown className="h-3.5 w-3.5" aria-hidden="true" />
              Giấy Khen Vinh Danh · SteamLab TL
            </div>

            <div className="space-y-1">
              <p className="text-xs font-bold uppercase tracking-widest text-amber-700">
                Trân trọng tuyên dương em
              </p>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-[#0B2242] tracking-tight">
                {certificateRecord.studentName}
              </h3>
              <p className="text-xs font-semibold text-slate-600">
                {certificateRecord.grade} · {certificateRecord.school}
              </p>
            </div>

            <div className="flex justify-center">
              <StudentAvatar
                avatarId={certificateRecord.avatarId as AvatarId | undefined}
                size="lg"
                interactive3D
              />
            </div>

            <div className="rounded-2xl border border-amber-200 bg-white/90 p-4 space-y-1.5">
              <div className="text-sm sm:text-base font-extrabold text-amber-900">
                {certificateRecord.awardTitle}
              </div>
              <p className="text-xs text-slate-700 leading-relaxed">
                {certificateRecord.achievementDetail}
              </p>
              {certificateRecord.scoreLabel && (
                <div className="pt-1">
                  <span className="inline-block rounded-lg bg-emerald-100 px-3 py-1 font-mono text-xs font-extrabold text-emerald-900">
                    Thành tích: {certificateRecord.scoreLabel}
                  </span>
                </div>
              )}
            </div>

            {certificateRecord.commendationNote && (
              <p className="text-xs italic text-slate-600 max-w-md mx-auto">
                “{certificateRecord.commendationNote}”
              </p>
            )}

            <div className="pt-2 border-t border-amber-200/80 flex items-center justify-between text-[11px] text-slate-500">
              <span>Môn: {SUBJECT_INFO[certificateRecord.subject].label}</span>
              <span className="font-bold text-[#0B2242]">
                Ký duyệt: {certificateRecord.nominatedByName}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Teacher / Superadmin Create Nomination Modal */}
      {createOpen && canManageHonor && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Tạo Vinh danh Học sinh mới"
        >
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-3xl border border-sky-200 bg-white shadow-2xl">
            <div className="steam-hero-mesh px-5 py-4 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Crown className="h-5 w-5 text-amber-300" aria-hidden="true" />
                <h3 className="text-base font-extrabold">Tạo Mục Vinh Danh Học Sinh</h3>
              </div>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Đóng biểu mẫu vinh danh"
                className="rounded-xl bg-white/10 p-1.5 hover:bg-white/20 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleSubmitNomination} className="p-5 space-y-3.5 text-xs">
              {formError && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 font-bold text-rose-800">
                  {formError}
                </div>
              )}

              {studentAccounts.length > 0 && (
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">
                    Chọn nhanh từ danh sách học sinh (tùy chọn)
                  </span>
                  <select
                    value={selectedAccountUid}
                    onChange={(e) => handlePickStudentAccount(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900"
                  >
                    <option value="">-- Nhập thủ công hoặc chọn học sinh --</option>
                    {studentAccounts.map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.fullName} ({acc.studentCode || acc.email}) · {acc.grade || 'HKICO'}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Họ tên Học sinh *</span>
                  <input
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="VD: Nguyễn Minh Khang"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Khối / Lớp</span>
                  <input
                    type="text"
                    value={grade}
                    onChange={(e) => setGrade(e.target.value)}
                    placeholder="VD: Lớp 6"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Trường học</span>
                  <input
                    type="text"
                    value={school}
                    onChange={(e) => setSchool(e.target.value)}
                    placeholder="VD: THCS Đoàn Thị Điểm"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Môn học</span>
                  <select
                    value={subject}
                    onChange={(e) => setSubject(e.target.value as CourseSubject)}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {SUBJECT_ORDER.map((s) => (
                      <option key={s} value={s}>
                        {SUBJECT_INFO[s].label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Danh hiệu Vinh danh</span>
                  <select
                    value={category}
                    onChange={(e) => {
                      const nextCat = e.target.value as HonorAwardCategory;
                      setCategory(nextCat);
                      setAwardTitle(HONOR_CATEGORY_META[nextCat].label);
                    }}
                    className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900"
                  >
                    {HONOR_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {HONOR_CATEGORY_META[cat].label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="font-bold text-slate-700">Điểm / Thành tích nổi bật</span>
                  <input
                    type="text"
                    value={scoreLabel}
                    onChange={(e) => setScoreLabel(e.target.value)}
                    placeholder="VD: 98/100đ · 96%"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                  />
                </label>
              </div>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Tiêu đề Giải thưởng</span>
                <input
                  type="text"
                  value={awardTitle}
                  onChange={(e) => setAwardTitle(e.target.value)}
                  placeholder="VD: Quán quân Huy chương Vàng HKICO Blockly"
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Chi tiết thành tích</span>
                <input
                  type="text"
                  value={achievementDetail}
                  onChange={(e) => setAchievementDetail(e.target.value)}
                  placeholder="VD: Hoàn thành xuất sắc 5 đề Chung kết tuần này..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>

              <label className="block space-y-1">
                <span className="font-bold text-slate-700">Lời nhận xét tuyên dương</span>
                <textarea
                  rows={2}
                  value={commendationNote}
                  onChange={(e) => setCommendationNote(e.target.value)}
                  placeholder="Lời khen khích lệ gửi đến học sinh và gia đình..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs text-slate-900"
                />
              </label>

              <label className="inline-flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={featured}
                  onChange={(e) => setFeatured(e.target.checked)}
                  className="rounded border-slate-300"
                />
                Ghim nổi bật trên Bảng Vàng &amp; Trang chủ Dashboard
              </label>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-slate-300 px-4 py-2 font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-[#0B2242] px-5 py-2 font-extrabold text-amber-300 hover:bg-[#164E8C] disabled:opacity-60 cursor-pointer"
                >
                  {submitting ? 'Đang lưu...' : 'Đăng lên Bảng Vàng'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

interface DashboardHonorSpotlightProps {
  records: HonorRollRecord[];
  onOpenHonorWall: () => void;
}

/**
 * Compact Student Hall of Fame spotlight strip displayed on the Dashboard.
 */
export const DashboardHonorSpotlight: React.FC<DashboardHonorSpotlightProps> = ({
  records,
  onOpenHonorWall,
}) => {
  const featuredList = useMemo(() => {
    const featured = records.filter((r) => r.featured);
    return (featured.length > 0 ? featured : records).slice(0, 3);
  }, [records]);

  if (featuredList.length === 0) return null;

  return (
    <section
      aria-label="Vinh danh Học sinh tiêu biểu"
      className="rounded-2xl border border-amber-200/90 bg-gradient-to-r from-[#0B2242] via-[#123363] to-[#0E4A7B] p-4 sm:p-5 text-white shadow-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-400 text-slate-950 shrink-0">
            <Crown className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-extrabold tracking-tight">
              Bảng Vàng Vinh Danh Học Sinh Tiêu Biểu
            </h2>
            <p className="text-[11px] text-sky-200">
              Những gương mặt xuất sắc nhất tuần này trên hệ thống HKICO SteamLab TL
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenHonorWall}
          className="inline-flex items-center gap-1 rounded-xl bg-amber-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
        >
          Xem toàn bộ Bảng Vàng →
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {featuredList.map((rec, idx) => {
          const catMeta = HONOR_CATEGORY_META[rec.category];
          return (
            <div
              key={rec.id}
              onClick={onOpenHonorWall}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenHonorWall();
                }
              }}
              className="rounded-xl border border-white/15 bg-white/10 hover:bg-white/15 p-3 flex items-center gap-3 transition-colors cursor-pointer"
            >
              <StudentAvatar avatarId={rec.avatarId as AvatarId | undefined} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] font-extrabold text-amber-300">
                    #{idx + 1}
                  </span>
                  <span className="text-xs font-extrabold text-white truncate">
                    {rec.studentName}
                  </span>
                </div>
                <div className="text-[11px] text-amber-200 font-semibold truncate">
                  {rec.awardTitle}
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-sky-200">
                  <span className="truncate">{rec.grade}</span>
                  <span>·</span>
                  <span className="truncate">{catMeta.shortLabel}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};
