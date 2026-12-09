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
import { getEquippedFrameRingClass } from '../utils/roleHubLogic';
import { evaluateMascotTier } from '../utils/studentJourney';
import { AVATAR_CATALOG, StudentAvatar } from './StudentAvatar';
import { SttlMascot } from './SttlMascot';

interface ProfileViewProps {
  profile: StudentProfile;
  role: UserRole;
  accountCode: string;
  classNameLabel?: string;
  attempts?: ExamAttempt[];
  equippedFrameId?: string | null;
  equippedTitleName?: string | null;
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

type ProfileSubTab = 'info' | 'security';

export const ProfileView: React.FC<ProfileViewProps> = ({
  profile,
  role,
  accountCode,
  classNameLabel,
  attempts = [],
  equippedFrameId = null,
  equippedTitleName = null,
  onUpdateProfile,
}) => {
  const frameRingClass = getEquippedFrameRingClass(equippedFrameId);
  const [subTab, setSubTab] = useState<ProfileSubTab>('info');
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

  const workspaceTheme = useMemo(
    () =>
      resolveWorkspaceTheme({
        grade: profile.grade,
        subject: profile.preferredSubject,
        role,
      }),
    [profile.grade, profile.preferredSubject, role]
  );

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
      setProfileNotice({ type: 'success', text: 'Đã cập nhật hồ sơ thành công.' });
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
      setPwNotice({ type: 'success', text: 'Đổi mật khẩu thành công.' });
    } else {
      setPwNotice({
        type: 'error',
        text: res.errorVi || 'Không thể đổi mật khẩu.',
      });
    }
  };

  const selectableAvatars = AVATAR_CATALOG.filter((a) => a.roles.includes(role)).slice(0, 6);

  return (
    <div className="mx-auto max-w-5xl px-4 sm:px-6 py-5 space-y-5">
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
          Hồ sơ tài khoản
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
          Quản lý thông tin cá nhân, mã liên kết Phụ huynh và mật khẩu đăng nhập
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left Identity Column */}
        <aside className="lg:col-span-4 space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex items-center gap-3.5">
              <div className={`rounded-full shrink-0 ${frameRingClass}`}>
                <StudentAvatar avatarId={avatarId} role={role} size="lg" />
              </div>
              <div className="min-w-0">
                <h2 className="text-base font-extrabold text-[#0B2242] leading-snug">
                  {profile.name}
                </h2>
                {equippedTitleName && role === 'student' && (
                  <span className="mt-0.5 inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    {equippedTitleName}
                  </span>
                )}
                <p className="text-xs font-medium text-slate-500">
                  {ROLE_LABELS[role]}
                  {profile.grade ? ` · ${profile.grade}` : ''}
                </p>
                {classNameLabel && (
                  <p className="text-xs font-semibold text-sky-700 mt-0.5">
                    Lớp {classNameLabel}
                  </p>
                )}
              </div>
            </div>

            {role === 'student' && (
              <div
                className={`rounded-xl border px-3 py-2 text-xs font-bold ${workspaceTheme.badgeClass}`}
              >
                {workspaceTheme.groupLabel} · {workspaceTheme.languageLabel} ({workspaceTheme.gradeRange})
              </div>
            )}

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-slate-500">
                  {role === 'student' ? 'Mã tài khoản (dùng liên kết Phụ huynh)' : 'Mã tài khoản'}
                </p>
                <p className="font-mono text-sm font-extrabold text-[#0B2242] select-all truncate">
                  {accountCode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyAccountCode()}
                className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                {copiedCode ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    Đã chép
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Chép
                  </>
                )}
              </button>
            </div>
          </div>

          {mascotTier && (
            <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5">
              <div className="flex items-center gap-3">
                <SttlMascot
                  variant={mascotTier.variant}
                  size="sm"
                  showLabel
                  labelText={`Cấp ${mascotTier.tier}`}
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-sky-700">Linh vật đồng hành</div>
                  <div className="text-sm font-extrabold text-[#0B2242] leading-snug">
                    {mascotTier.title}
                  </div>
                </div>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{mascotTier.nextHint}</p>
              <dl className="grid grid-cols-3 gap-2 text-center text-xs">
                <div className="rounded-xl border border-slate-100 bg-slate-50 py-2 px-1">
                  <dt className="text-[10px] text-slate-500">Bài chấm</dt>
                  <dd className="font-mono font-extrabold text-[#0B2242] tabular-nums">
                    {mascotTier.totalGradedAttempts}
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 py-2 px-1">
                  <dt className="text-[10px] text-slate-500">Chính xác</dt>
                  <dd className="font-mono font-extrabold text-sky-700 tabular-nums">
                    {avgAccuracy}%
                  </dd>
                </div>
                <div className="rounded-xl border border-slate-100 bg-slate-50 py-2 px-1">
                  <dt className="text-[10px] text-slate-500">Huy hiệu</dt>
                  <dd className="font-mono font-extrabold text-amber-700 tabular-nums">
                    {mascotTier.earnedBadgeCount}/8
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </aside>

        {/* Right Tabbed Settings Column */}
        <div className="lg:col-span-8 space-y-4">
          <div
            role="tablist"
            aria-label="Cài đặt hồ sơ"
            className="inline-flex items-center gap-1 rounded-2xl border border-slate-200 bg-white p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'info'}
              onClick={() => setSubTab('info')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                subTab === 'info'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <UserRound className="h-4 w-4" aria-hidden="true" />
              Thông tin cá nhân
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'security'}
              onClick={() => setSubTab('security')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                subTab === 'security'
                  ? 'bg-[#0B2242] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
              }`}
            >
              <KeyRound className="h-4 w-4" aria-hidden="true" />
              Đổi mật khẩu
            </button>
          </div>

          {subTab === 'info' ? (
            <form
              onSubmit={handleSaveProfile}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
            >
              {selectableAvatars.length > 0 && (
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-2">
                    Chọn ảnh đại diện
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {selectableAvatars.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setAvatarId(item.id)}
                        className={`rounded-xl p-1.5 border transition-colors cursor-pointer ${
                          avatarId === item.id
                            ? 'border-sky-600 bg-sky-50 ring-1 ring-sky-600'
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
                <label htmlFor="profile-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Họ và tên
                </label>
                <input
                  id="profile-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="profile-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    id="profile-phone"
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0912..."
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div>
                  <label htmlFor="profile-email" className="block text-xs font-semibold text-slate-700 mb-1">
                    Email liên hệ
                  </label>
                  <input
                    id="profile-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    placeholder="name@example.com"
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="profile-school" className="block text-xs font-semibold text-slate-700 mb-1">
                  Trường học / Đơn vị
                </label>
                <input
                  id="profile-school"
                  type="text"
                  value={school}
                  onChange={(e) => setSchool(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                />
              </div>

              {profileNotice && (
                <p
                  className={`text-xs font-semibold ${
                    profileNotice.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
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
                <Save className="h-4 w-4" aria-hidden="true" />
                {savingProfile ? 'Đang lưu...' : 'Lưu thông tin'}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleChangePassword}
              className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-4"
            >
              <div>
                <label htmlFor="pw-current" className="block text-xs font-semibold text-slate-700 mb-1">
                  Mật khẩu hiện tại
                </label>
                <div className="relative">
                  <input
                    id="pw-current"
                    type={showPw ? 'text' : 'password'}
                    value={currentPw}
                    onChange={(e) => setCurrentPw(e.target.value)}
                    required
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 pr-10 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPw((p) => !p)}
                    aria-label={showPw ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="pw-new" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mật khẩu mới (tối thiểu 6 ký tự)
                  </label>
                  <input
                    id="pw-new"
                    type={showPw ? 'text' : 'password'}
                    value={newPw}
                    onChange={(e) => setNewPw(e.target.value)}
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
                <div>
                  <label htmlFor="pw-confirm" className="block text-xs font-semibold text-slate-700 mb-1">
                    Nhập lại mật khẩu mới
                  </label>
                  <input
                    id="pw-confirm"
                    type={showPw ? 'text' : 'password'}
                    value={confirmPw}
                    onChange={(e) => setConfirmPw(e.target.value)}
                    required
                    minLength={6}
                    className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                  />
                </div>
              </div>

              {pwNotice && (
                <div
                  className={`flex items-center gap-1.5 text-xs font-semibold ${
                    pwNotice.type === 'success' ? 'text-emerald-700' : 'text-rose-700'
                  }`}
                >
                  {pwNotice.type === 'success' && <CheckCircle2 className="h-4 w-4" />}
                  <span>{pwNotice.text}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={savingPw}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <KeyRound className="h-4 w-4" aria-hidden="true" />
                {savingPw ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
