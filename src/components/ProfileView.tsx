import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Save,
  UserRound,
} from 'lucide-react';
import { AvatarId, ExamAttempt, StudentProfile, UserRole } from '../types/exam';
import { changeOwnPassword } from '../services/accountService';
import { resolveWorkspaceTheme } from '../utils/hkicoTheme';
import { evaluateMascotTier } from '../utils/studentJourney';
import { AVATAR_CATALOG, StudentAvatar } from './StudentAvatar';
import { SttlMascot } from './SttlMascot';

interface ProfileViewProps {
  profile: StudentProfile;
  role: UserRole;
  accountCode: string;
  classNameLabel?: string;
  attempts?: ExamAttempt[];
  onUpdateProfile: (patch: {
    name: string;
    phone: string;
    school: string;
    contactEmail: string;
    avatarId?: AvatarId;
  }) => Promise<{ ok: boolean; errorVi?: string }>;
}

const ROLE_LABELS: Record<UserRole, string> = {
  student: 'Học sinh',
  parent: 'Phụ huynh',
  teacher: 'Giáo viên',
  superadmin: 'Quản trị viên',
};

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  role,
  accountCode,
  classNameLabel,
  attempts = [],
  onUpdateProfile,
}) => {
  const mascotTier = useMemo(
    () => (role === 'student' ? evaluateMascotTier(attempts) : null),
    [role, attempts]
  );
  const avgAccuracy = useMemo(() => {
    if (attempts.length === 0) return 0;
    return Math.round(
      attempts.reduce((sum, a) => sum + a.score.accuracyPercent, 0) / attempts.length
    );
  }, [attempts]);
  const [name, setName] = useState(profile.name);
  const [phone, setPhone] = useState(profile.phone ?? '');
  const [school, setSchool] = useState(profile.school ?? '');
  const [contactEmail, setContactEmail] = useState(profile.contactEmail ?? '');
  const [avatarId, setAvatarId] = useState<AvatarId | undefined>(profile.avatarId);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [savingPw, setSavingPw] = useState(false);
  const [pwNotice, setPwNotice] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const workspaceTheme = useMemo(
    () =>
      resolveWorkspaceTheme({
        grade: profile.grade,
        subject: profile.preferredSubject,
        role,
      }),
    [profile.grade, profile.preferredSubject, role]
  );

  const handleCopyAccountCode = async () => {
    try {
      await navigator.clipboard.writeText(accountCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setProfileNotice({ type: 'error', text: 'Họ và tên cần tối thiểu 2 ký tự.' });
      return;
    }
    setSavingProfile(true);
    setProfileNotice(null);
    const res = await onUpdateProfile({
      name: name.trim(),
      phone: phone.trim(),
      school: school.trim(),
      contactEmail: contactEmail.trim(),
      avatarId,
    });
    setSavingProfile(false);
    if (res.ok) {
      setProfileNotice({ type: 'success', text: 'Đã cập nhật hồ sơ.' });
    } else {
      setProfileNotice({
        type: 'error',
        text: res.errorVi || 'Không thể lưu hồ sơ.',
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPw.trim().length < 6) {
      setPwNotice({ type: 'error', text: 'Mật khẩu mới phải có ít nhất 6 ký tự.' });
      return;
    }
    if (newPw.trim() !== confirmPw.trim()) {
      setPwNotice({ type: 'error', text: 'Mật khẩu xác nhận không khớp.' });
      return;
    }
    setSavingPw(true);
    setPwNotice(null);
    const res = await changeOwnPassword(currentPw, newPw);
    setSavingPw(false);
    if (res.ok) {
      setCurrentPw('');
      setNewPw('');
      setConfirmPw('');
      setPwNotice({ type: 'success', text: 'Đã đổi mật khẩu thành công.' });
    } else {
      setPwNotice({ type: 'error', text: res.errorVi });
    }
  };

  const selectableAvatars = AVATAR_CATALOG.filter((a) => a.roles.includes(role)).slice(0, 6);

  return (
    <div className="mx-auto max-w-4xl px-4 sm:px-6 py-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
            Hồ sơ tài khoản
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Quản lý thông tin cá nhân, mã liên kết Phụ huynh và mật khẩu đăng nhập
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {role === 'student' && (
            <span
              className={`rounded-lg border px-2.5 py-1 text-xs font-bold ${workspaceTheme.badgeClass}`}
            >
              {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel}
            </span>
          )}
          <button
            type="button"
            onClick={() => void handleCopyAccountCode()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 font-mono text-xs font-bold text-[#0B2242] hover:bg-slate-100 cursor-pointer"
            title="Sao chép mã tài khoản"
          >
            <span>{accountCode}</span>
            {copiedCode ? (
              <Check className="h-3.5 w-3.5 text-emerald-600" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            )}
          </button>
        </div>
      </div>

      {mascotTier && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <SttlMascot
              variant={mascotTier.variant}
              size="md"
              showLabel
              labelText={`Cấp ${mascotTier.tier}`}
            />
            <div>
              <div className="text-xs font-bold text-sky-700">
                Hồ sơ năng lực &amp; Linh vật đồng hành
              </div>
              <div className="text-base font-extrabold text-[#0B2242]">
                {mascotTier.title}
              </div>
              <p className="text-xs text-slate-600 mt-0.5">{mascotTier.nextHint}</p>
            </div>
          </div>
          <div className="flex items-center gap-2.5 text-center text-xs">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="font-mono text-base font-extrabold text-[#0B2242] tabular-nums">
                {mascotTier.totalGradedAttempts}
              </div>
              <div className="text-[11px] text-slate-500">Bài đã chấm</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="font-mono text-base font-extrabold text-sky-700 tabular-nums">
                {avgAccuracy}%
              </div>
              <div className="text-[11px] text-slate-500">Chính xác TB</div>
            </div>
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2">
              <div className="font-mono text-base font-extrabold text-amber-700 tabular-nums">
                {mascotTier.earnedBadgeCount}/8
              </div>
              <div className="text-[11px] text-slate-500">Huy hiệu</div>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {/* Profile Card */}
        <form
          onSubmit={handleSaveProfile}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4"
        >
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
            <StudentAvatar avatarId={avatarId} role={role} size="lg" />
            <div>
              <div className="text-sm font-bold text-slate-900">{profile.name}</div>
              <div className="text-xs text-slate-500">
                Mã: <span className="font-mono font-semibold">{accountCode}</span> ·{' '}
                {ROLE_LABELS[role]}
              </div>
              {classNameLabel && (
                <div className="text-xs text-blue-700 font-medium mt-0.5">
                  Lớp: {classNameLabel}
                  {profile.grade ? ` · ${profile.grade}` : ''}
                </div>
              )}
            </div>
          </div>

          {selectableAvatars.length > 0 && (
            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">
                Ảnh đại diện
              </span>
              <div className="flex flex-wrap gap-2">
                {selectableAvatars.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAvatarId(item.id)}
                    className={`rounded-xl p-1 border transition-colors cursor-pointer ${
                      avatarId === item.id
                        ? 'border-blue-600 bg-blue-50'
                        : 'border-slate-200 hover:bg-slate-50'
                    }`}
                    title={item.label}
                  >
                    <StudentAvatar avatarId={item.id} role={role} size="xs" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Họ và tên
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số điện thoại
              </label>
              <input
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912..."
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Email liên hệ
              </label>
              <input
                type="email"
                value={contactEmail}
                onChange={(e) => setContactEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Trường học / Đơn vị
            </label>
            <input
              type="text"
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {profileNotice && (
            <p
              className={`text-xs font-medium ${
                profileNotice.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {profileNotice.text}
            </p>
          )}

          <button
            type="submit"
            disabled={savingProfile}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] disabled:opacity-60 transition-colors cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
          </button>
        </form>

        {/* Change Password Card */}
        <form
          onSubmit={handleChangePassword}
          className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 self-start"
        >
          <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
            <KeyRound className="h-5 w-5 text-blue-600" />
            <h2 className="text-sm font-bold text-slate-900">Đổi mật khẩu</h2>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu hiện tại
            </label>
            <div className="relative">
              <input
                type={showPw ? 'text' : 'password'}
                value={currentPw}
                onChange={(e) => setCurrentPw(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-300 px-3 py-2 pr-10 text-sm focus:border-blue-500 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPw((p) => !p)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Mật khẩu mới (tối thiểu 6 ký tự)
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nhập lại mật khẩu mới
            </label>
            <input
              type={showPw ? 'text' : 'password'}
              value={confirmPw}
              onChange={(e) => setConfirmPw(e.target.value)}
              required
              minLength={6}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm focus:border-blue-500 focus:outline-none"
            />
          </div>

          {pwNotice && (
            <div
              className={`flex items-center gap-1.5 text-xs font-medium ${
                pwNotice.type === 'success' ? 'text-emerald-700' : 'text-rose-600'
              }`}
            >
              {pwNotice.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
              <span>{pwNotice.text}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={savingPw}
            className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
          >
            <UserRound className="h-4 w-4" />
            {savingPw ? 'Đang cập nhật...' : 'Đổi mật khẩu'}
          </button>
        </form>
      </div>
    </div>
  );
};
