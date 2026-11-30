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
  Mail,
  MessageSquare,
  ShieldAlert,
} from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';

interface AuthGateViewProps {
  mode: 'signed_out' | 'loading' | 'suspended';
  userEmail?: string | null;
  authError: string | null;
  onGoogleSignIn: () => Promise<void>;
  onCodePasswordSignIn: (
    studentCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string; providerDisabled?: boolean }>;
  onSignOut: () => Promise<void>;
  onOpenChatbot: (initialTab?: 'chat' | 'message') => void;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  mode,
  userEmail,
  authError,
  onGoogleSignIn,
  onCodePasswordSignIn,
  onSignOut,
  onOpenChatbot,
}) => {
  const [loginCode, setLoginCode] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [loggingInByCode, setLoggingInByCode] = useState(false);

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

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Professional HKICO Multi-Subject Platform Overview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="space-y-3">
            <p className="font-mono text-xs font-semibold uppercase tracking-wider text-blue-700">
              HKICO Arena · Scratch · Blockly · Python
            </p>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 text-balance leading-tight">
              Nền tảng Ôn tập & Thi thử Olympic Tin học Quốc tế HKICO
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              Đăng nhập bằng Mã học sinh (ví dụ: TE-013575) và mật khẩu do giáo viên cấp để lưu trọn vẹn kết quả thi thật, lịch sử làm bài, phân tích lỗi sai và lộ trình rèn luyện mỗi ngày.
            </p>
          </div>

          <ul className="space-y-3 text-sm text-slate-700">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>27 đề thi chuẩn HKICO cho Scratch, Blockly và Python (528 câu hỏi) kèm thi thử áp lực thời gian thực.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Phân tích năng lực theo từng chuyên đề trọng tâm và tự động gợi ý bài tập khắc phục điểm yếu.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" aria-hidden="true" />
              <span>Hồ sơ số cá nhân hóa với avatar riêng, kết nối lớp học theo mã lớp cùng giáo viên phụ trách và lộ trình rèn luyện mỗi ngày.</span>
            </li>
          </ul>

          {/* 3-Subject Academic Matrix */}
          <div className="rounded-xl border border-slate-200 bg-white divide-y sm:divide-y-0 sm:divide-x divide-slate-200 grid grid-cols-1 sm:grid-cols-3">
            <div className="p-3.5 space-y-0.5">
              <p className="text-xs font-bold text-orange-700">Scratch · Lớp 2–4</p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                9 đề · 176 câu
              </p>
              <p className="text-[11px] text-slate-500">Sân khấu, Pen & Clone</p>
            </div>
            <div className="p-3.5 space-y-0.5">
              <p className="text-xs font-bold text-blue-700">Blockly · Lớp 5–7</p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                9 đề · 176 câu
              </p>
              <p className="text-[11px] text-slate-500">Khối lệnh, Hàm & XML</p>
            </div>
            <div className="p-3.5 space-y-0.5">
              <p className="text-xs font-bold text-emerald-700">Python · Lớp 8–12</p>
              <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                9 đề · 176 câu
              </p>
              <p className="text-[11px] text-slate-500">Thuật toán & Cấu trúc dữ liệu</p>
            </div>
          </div>

          {/* Support Contact Card (No email copy button) */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <p className="text-xs font-semibold text-slate-900">
                Hỗ trợ học sinh, phụ huynh & Giáo viên phụ trách lớp
              </p>
              <a
                href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-700 hover:underline"
              >
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {BOOTSTRAPPED_ADMIN_EMAIL}
              </a>
            </div>
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
              Nhắn qua Chatbot
            </button>
          </div>
        </div>

        {/* Right: Auth Card */}
        <div className="lg:col-span-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-5">
            {mode === 'loading' && (
              <div className="py-10 text-center space-y-3">
                <div className="h-8 w-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin mx-auto" />
                <p className="text-sm font-medium text-slate-600">
                  Đang xác thực và tải hồ sơ học tập cùng lớp học của bạn...
                </p>
              </div>
            )}

            {mode === 'signed_out' && (
              <>
                <div className="space-y-1">
                  <h2 className="text-xl font-bold text-slate-900">
                    Đăng nhập phòng ôn thi HKICO
                  </h2>
                  <p className="text-sm text-slate-600">
                    Nhập Mã học sinh (ví dụ: TE-013575) và mật khẩu do giáo viên cấp để vào lớp học và bắt đầu làm bài.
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
                        Hướng dẫn: Mở Firebase Console → Authentication → Sign-in method → Bật nhà cung cấp{' '}
                        <strong>Anonymous</strong>.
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
                        placeholder="Ví dụ: TE-013575"
                        className="w-full rounded-xl border border-slate-300 pl-9 pr-3 py-2.5 font-mono text-sm uppercase placeholder:normal-case text-slate-900 focus:border-blue-600 focus:outline-none"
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
                    <span className="bg-white px-3 text-slate-500">hoặc</span>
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
                      <strong>{userEmail || 'học sinh của bạn'}</strong> hiện đang ở trạng thái tạm khóa. Vui lòng liên hệ{' '}
                      <a
                        href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        {BOOTSTRAPPED_ADMIN_EMAIL}
                      </a>{' '}
                      để được hỗ trợ mở lại quyền ôn thi.
                    </p>
                  </div>
                </div>
                <div className="flex flex-col sm:flex-row gap-2">
                  <button
                    type="button"
                    onClick={() => onOpenChatbot('message')}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
                  >
                    <MessageSquare className="h-4 w-4" aria-hidden="true" />
                    Nhắn qua Chatbot / Email
                  </button>
                  <button
                    type="button"
                    onClick={() => void onSignOut()}
                    className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    Đăng xuất / Đổi tài khoản
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
