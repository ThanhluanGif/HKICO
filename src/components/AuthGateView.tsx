import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  ShieldAlert,
  UserCheck,
} from 'lucide-react';

interface AuthGateViewProps {
  mode: 'signed_out' | 'loading' | 'needs_activation' | 'suspended';
  userEmail?: string | null;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onCodePasswordSignIn: (
    studentCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string; providerDisabled?: boolean }>;
  onClaimByCode: (code: string) => Promise<{ ok: boolean; errorVi?: string }>;
  onSignOut: () => Promise<void>;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  mode,
  userEmail,
  authError,
  onGoogleSignIn,
  onCodePasswordSignIn,
  onClaimByCode,
  onSignOut,
}) => {
  const [loginCode, setLoginCode] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [loggingInByCode, setLoggingInByCode] = useState(false);

  const [studentCode, setStudentCode] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [claimError, setClaimError] = useState<string | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCodeLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginCode.trim()) {
      setLoginError('Vui lòng nhập Mã học sinh.');
      return;
    }
    if (!loginPassword.trim()) {
      setLoginError('Vui lòng nhập mật khẩu.');
      return;
    }
    setLoginError(null);
    setProviderDisabled(false);
    setLoggingInByCode(true);
    try {
      const res = await onCodePasswordSignIn(loginCode, loginPassword);
      if (!res.ok) {
        setLoginError(res.errorVi ?? 'Đăng nhập không thành công.');
        setProviderDisabled(Boolean(res.providerDisabled));
      }
    } finally {
      setLoggingInByCode(false);
    }
  };

  const handleClaimSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!studentCode.trim()) {
      setClaimError('Vui lòng nhập Mã học sinh do Admin/Giáo viên cung cấp.');
      return;
    }
    setClaimError(null);
    setSubmitting(true);
    try {
      const res = await onClaimByCode(studentCode);
      if (!res.ok) {
        setClaimError(res.errorVi ?? 'Không thể kích hoạt mã học sinh.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyEmail = async () => {
    if (!userEmail) return;
    try {
      await navigator.clipboard.writeText(userEmail);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2000);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-12">
      <div className="mx-auto max-w-4xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        {/* Left: Platform Intro */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700">
              HKICO Blockly Arena
            </span>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance">
              Luyện thi & Thi thử HKICO Blockly cá nhân hóa theo tài khoản
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Đăng nhập bằng Mã học sinh và mật khẩu (hoặc tài khoản Google) do Quản trị viên cấp để lưu riêng bảng điểm chuẩn HKICO,
              lịch sử làm bài, phân tích lỗi sai chi tiết và gợi ý phần yếu thông minh.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>9 đề thi HKICO Blockly (176 câu hỏi) kèm thi thử đếm ngược thời gian thực.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Phân tích năng lực theo 9 chuyên đề và tự động đề xuất bài luyện phần yếu.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Trang Quản trị cấp tài khoản nhanh bằng Excel, đổi/reset mật khẩu và theo dõi tiến độ từng bạn.</span>
            </li>
          </ul>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            {mode === 'loading' && (
              <div className="py-10 text-center space-y-3">
                <div className="h-8 w-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin mx-auto" />
                <p className="text-sm font-medium text-slate-600">
                  Đang xác thực và tải hồ sơ học tập của bạn...
                </p>
              </div>
            )}

            {mode === 'signed_out' && (
              <>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-slate-900">
                    Đăng nhập tài khoản học tập
                  </h2>
                  <p className="text-sm text-slate-600">
                    Nhập Mã học sinh & mật khẩu do giáo viên cấp, hoặc đăng nhập bằng Google.
                  </p>
                </div>

                {(authError || loginError) && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-200 bg-red-50 p-3.5 space-y-1.5 text-xs text-red-800"
                  >
                    <div className="flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                      <span>{loginError ?? authError}</span>
                    </div>
                    {providerDisabled && (
                      <p className="pl-6 text-[11px] text-red-700 leading-relaxed">
                        Hướng dẫn Admin: Mở Firebase Console → Authentication → Sign-in method → Thêm nhà cung cấp{' '}
                        <strong>Anonymous (Ẩn danh)</strong> và nhấn Enable.
                      </p>
                    )}
                  </div>
                )}

                <form onSubmit={handleCodeLoginSubmit} className="space-y-3.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="login-student-code"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Mã học sinh
                    </label>
                    <div className="relative">
                      <KeyRound
                        className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="login-student-code"
                        type="text"
                        autoComplete="username"
                        value={loginCode}
                        onChange={(e) => setLoginCode(e.target.value.toUpperCase())}
                        placeholder="Ví dụ: HS2026-001"
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="login-student-password"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Mật khẩu
                    </label>
                    <div className="relative">
                      <Lock
                        className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="login-student-password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={loginPassword}
                        onChange={(e) => setLoginPassword(e.target.value)}
                        placeholder="Nhập mật khẩu được cấp..."
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-10 py-2.5 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4" aria-hidden="true" />
                        )}
                      </button>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={loggingInByCode}
                    className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 transition-colors cursor-pointer"
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    {loggingInByCode ? 'Đang xác thực...' : 'Đăng nhập bằng Mã học sinh'}
                  </button>
                </form>

                <div className="relative py-1">
                  <div className="absolute inset-0 flex items-center" aria-hidden="true">
                    <div className="w-full border-t border-slate-200" />
                  </div>
                  <div className="relative flex justify-center text-xs">
                    <span className="bg-white px-3 text-slate-500">
                      hoặc Quản trị viên / Học sinh dùng Google
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => void onGoogleSignIn()}
                  className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <LogIn className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Đăng nhập bằng tài khoản Google
                </button>
              </>
            )}

            {mode === 'needs_activation' && (
              <>
                <div className="space-y-1.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                    <UserCheck className="h-4 w-4" aria-hidden="true" />
                    Đã đăng nhập Google
                  </div>
                  <h2 className="text-xl font-bold text-slate-900">
                    Kích hoạt tài khoản học sinh
                  </h2>
                  <p className="text-sm text-slate-600">
                    Email <strong className="text-slate-900">{userEmail}</strong> chưa được gắn sẵn trong danh sách lớp. Hãy nhập <strong>Mã học sinh</strong> do Admin cấp để kích hoạt ngay.
                  </p>
                </div>

                <form onSubmit={handleClaimSubmit} className="space-y-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="activation-student-code"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Mã học sinh do Admin cấp (ví dụ: HS2026-001)
                    </label>
                    <div className="relative">
                      <KeyRound
                        className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                        aria-hidden="true"
                      />
                      <input
                        id="activation-student-code"
                        type="text"
                        value={studentCode}
                        onChange={(e) => setStudentCode(e.target.value.toUpperCase())}
                        placeholder="Nhập mã học sinh..."
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                    </div>
                  </div>

                  {claimError && (
                    <p role="alert" className="text-xs font-semibold text-red-700">
                      {claimError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-xl bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                  >
                    {submitting ? 'Đang kích hoạt...' : 'Kích hoạt & Vào ôn thi'}
                  </button>
                </form>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 space-y-2 text-xs text-slate-600">
                  <p>
                    Nếu giáo viên cấp tài khoản theo email, hãy gửi email Google của bạn cho Quản trị viên:
                  </p>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-semibold text-slate-900 truncate">
                      {userEmail}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleCopyEmail()}
                      className="rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                    >
                      {copiedEmail ? 'Đã sao chép' : 'Sao chép email'}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    Quay lại đăng nhập khác
                  </button>
                </div>
              </>
            )}

            {mode === 'suspended' && (
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <ShieldAlert className="h-6 w-6 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                  <div className="space-y-1">
                    <h2 className="text-lg font-bold text-slate-900">
                      Tài khoản đang bị tạm khóa
                    </h2>
                    <p className="text-sm text-slate-600">
                      Tài khoản{' '}
                      <strong>{userEmail || 'học sinh của bạn'}</strong> hiện đang ở trạng thái tạm khóa bởi Quản trị viên. Vui lòng liên hệ giáo viên phụ trách để được mở lại quyền ôn thi.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void onSignOut()}
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                  Đăng xuất / Đổi tài khoản
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
