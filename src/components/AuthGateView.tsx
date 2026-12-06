import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import {
  BackendAccountStatus,
  bootstrapDefaultAdmin,
  fetchAccountBackendStatus,
} from '../services/accountService';

interface AuthGateViewProps {
  onAccountSignIn: (code: string, password: string) => Promise<void>;
  authBusy: boolean;
  authError: string | null;
  authNotice?: string | null;
  isLoadingSession?: boolean;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  onAccountSignIn,
  authBusy,
  authError,
  authNotice,
  isLoadingSession = false,
}) => {
  const [accountCode, setAccountCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendAccountStatus | null>(null);
  const [bootstrapMsg, setBootstrapMsg] = useState<string | null>(null);
  const [bootstrapping, setBootstrapping] = useState(false);
  const [adminMarkedReady, setAdminMarkedReady] = useState<boolean>(() => {
    try {
      return localStorage.getItem('hkico_admin_bootstrapped') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    void fetchAccountBackendStatus().then(setBackendStatus);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = accountCode.trim().toUpperCase();
    const cleanPassword = password.trim();
    if (!cleanCode) {
      setLocalError('Vui lòng nhập Mã tài khoản.');
      return;
    }
    if (cleanPassword.length < 4) {
      setLocalError('Vui lòng nhập mật khẩu.');
      return;
    }
    setLocalError(null);
    await onAccountSignIn(cleanCode, cleanPassword);
  };

  const handleBootstrapAdmin = async () => {
    setBootstrapping(true);
    setBootstrapMsg(null);
    const res = await bootstrapDefaultAdmin();
    setBootstrapping(false);
    if (res.ok) {
      setAccountCode('ADMIN');
      try {
        localStorage.setItem('hkico_admin_bootstrapped', '1');
        setAdminMarkedReady(true);
      } catch {
        // Ignore storage errors
      }
      if (res.defaultPassword) {
        setPassword(res.defaultPassword);
        setBootstrapMsg(
          `Đã tạo ADMIN mặc định (Mã: ADMIN | Mật khẩu: ${res.defaultPassword}). Bấm Đăng nhập để vào hệ thống.`
        );
      } else {
        setBootstrapMsg('Tài khoản ADMIN đã sẵn sàng. Vui lòng nhập mật khẩu để đăng nhập.');
      }
      void fetchAccountBackendStatus().then(setBackendStatus);
    } else {
      setLocalError(res.errorVi || 'Không thể khởi tạo tài khoản ADMIN.');
    }
  };

  const displayError = localError || authError;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white shadow-xs">
            <BookOpen className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">HKICO Arena</h1>
            <p className="text-xs text-slate-500">
              Hệ thống Làm đề &amp; Ôn tập Tin học HKICO
            </p>
          </div>
        </div>

        {isLoadingSession ? (
          <div className="py-10 text-center space-y-3">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-blue-600 border-t-transparent" />
            <p className="text-sm text-slate-500">Đang kiểm tra phiên đăng nhập...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {authNotice && (
              <div className="flex items-start gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2.5 text-xs text-blue-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-blue-600" />
                <span>{authNotice}</span>
              </div>
            )}

            {bootstrapMsg && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>{bootstrapMsg}</span>
              </div>
            )}

            {displayError && (
              <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                <span>{displayError}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="login-account-code"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Mã tài khoản
              </label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-account-code"
                  type="text"
                  autoComplete="username"
                  value={accountCode}
                  onChange={(e) => {
                    setAccountCode(e.target.value.toUpperCase());
                    if (localError) setLocalError(null);
                  }}
                  placeholder="HS-001, GV-001, PH-001 hoặc ADMIN"
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="login-account-password"
                className="mb-1.5 block text-xs font-semibold text-slate-700"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="login-account-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (localError) setLocalError(null);
                  }}
                  placeholder="Nhập mật khẩu..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600 cursor-pointer"
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={authBusy}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-blue-600 py-2.5 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60 transition-colors cursor-pointer"
            >
              <LogIn className="h-4 w-4" />
              {authBusy ? 'Đang đăng nhập...' : 'Đăng nhập'}
            </button>

            <p className="text-center text-xs text-slate-500 pt-1">
              Học sinh / Phụ huynh liên hệ Giáo viên nếu quên mật khẩu.
            </p>
          </form>
        )}

        {backendStatus && !backendStatus.adminSdkReady && (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
            <p className="font-semibold">Backend chưa sẵn sàng</p>
            <p className="mt-1 text-amber-700">
              {backendStatus.errorVi || 'Vui lòng kiểm tra cấu hình Firebase cho máy chủ.'}
            </p>
          </div>
        )}

        {backendStatus?.adminSdkReady && !backendStatus.hasSuperadmin && !adminMarkedReady && (
          <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-blue-600 shrink-0" />
              <span>Lần đầu dùng web? Khởi tạo tài khoản ADMIN</span>
            </div>
            <button
              type="button"
              disabled={bootstrapping}
              onClick={handleBootstrapAdmin}
              className="rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer shrink-0"
            >
              {bootstrapping ? 'Đang tạo...' : 'Tạo ADMIN'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
