import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  ShieldCheck,
  Sparkles,
  Trophy,
  UserRound,
} from 'lucide-react';
import {
  BackendAccountStatus,
  bootstrapDefaultAdmin,
  fetchAccountBackendStatus,
} from '../services/accountService';
import { APP_VISUALS } from '../utils/visualAssets';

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
    <div className="min-h-screen bg-[#F6F8FB] text-slate-900 flex flex-col">
      {/* Compact Brand Header */}
      <header className="border-b border-slate-200/80 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              className="h-10 w-auto rounded-lg object-contain bg-white"
            />
            <div>
              <p className="text-sm font-extrabold tracking-tight text-[#0B2242]">
                SteamLab TL · HKICO Arena
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                Học viện Ôn thi Olympic Tin học Quốc tế · steamlabtl.online
              </p>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-3 text-xs font-semibold text-slate-600">
            <a
              href="/gioi-thieu"
              className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Giới thiệu
            </a>
            <a
              href="/lien-he"
              className="rounded-lg px-2.5 py-1.5 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Liên hệ
            </a>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-sky-800">
              <Award className="h-3.5 w-3.5 text-sky-600" />
              35 bộ đề · 692 câu hỏi chuẩn
            </span>
          </div>
        </div>
      </header>

      {/* Main Split Showcase + Login Portal */}
      <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:gap-10 lg:py-12">
        {/* Left: Executive SteamLab TL Presentation */}
        <section className="space-y-6 lg:col-span-7">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0B2242] via-[#0F315E] to-[#13427A] p-6 sm:p-8 text-white shadow-lg">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-sky-400/20 blur-2xl"
            />
            <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
              <div className="flex-1 space-y-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-300/35 bg-sky-400/15 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                  <Sparkles className="h-3.5 w-3.5" />
                  Đào tạo &amp; Luyện thi HKICO
                </span>
                <h1 className="text-2xl sm:text-3xl font-extrabold leading-tight tracking-tight">
                  Làm chủ tư duy thuật toán cùng{' '}
                  <span className="text-sky-300">SteamLab TL</span>
                </h1>
                <p className="text-sm leading-relaxed text-slate-200">
                  Hệ thống ôn luyện chuẩn cấu trúc đề HKICO quốc tế với hình khối trực quan sắc nét, phòng thi đấu trực tiếp đồng bộ giờ và lộ trình kèm riêng theo từng học sinh.
                </p>
              </div>
              <div className="hidden sm:block shrink-0">
                <img
                  src={APP_VISUALS.olympiadAwards.src}
                  alt={APP_VISUALS.olympiadAwards.alt}
                  className="h-36 w-44 rounded-2xl border border-white/20 object-cover shadow-md"
                />
              </div>
            </div>

            <div className="relative mt-6 grid grid-cols-3 gap-2.5 border-t border-white/15 pt-5 text-center sm:text-left">
              <div className="rounded-xl bg-white/8 px-3 py-2.5">
                <p className="text-lg font-extrabold text-white">35 đề</p>
                <p className="text-[11px] text-sky-200">Loại &amp; Chung kết QG</p>
              </div>
              <div className="rounded-xl bg-white/8 px-3 py-2.5">
                <p className="text-lg font-extrabold text-white">692 câu</p>
                <p className="text-[11px] text-sky-200">Giải thích từng bước</p>
              </div>
              <div className="rounded-xl bg-white/8 px-3 py-2.5">
                <p className="text-lg font-extrabold text-white">3 vai trò</p>
                <p className="text-[11px] text-sky-200">Học sinh · GV · Phụ huynh</p>
              </div>
            </div>
          </div>

          {/* 3 Official HKICO Tracks */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(['scratch', 'blockly', 'python'] as const).map((subj) => {
              const info = APP_VISUALS.subjectsShowcase[subj];
              const logo = APP_VISUALS.courses[subj];
              return (
                <article
                  key={subj}
                  className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs transition-colors hover:border-sky-300"
                >
                  <div className="mb-3 flex items-center gap-3">
                    <div
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl p-1.5 ${logo.logoBgClass}`}
                    >
                      <img src={logo.src} alt={logo.alt} className="h-full w-full object-contain" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-sm font-bold text-slate-900">
                        {info.subjectTitle}
                      </h2>
                      <p className="text-[11px] font-semibold text-sky-700 leading-snug">
                        {info.trackLabel}
                      </p>
                    </div>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{info.specialty}</p>
                </article>
              );
            })}
          </div>
        </section>

        {/* Right: Focused Login Card */}
        <section className="lg:col-span-5">
          <div className="rounded-3xl border border-slate-200/90 bg-white p-6 sm:p-8 shadow-[0_10px_30px_-10px_rgba(11,34,66,0.12)]">
            <div className="flex items-center justify-between gap-3 mb-6">
              <div>
                <h2 className="text-xl font-extrabold text-[#0B2242]">Đăng nhập hệ thống</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Dành cho Học viên, Giáo viên &amp; Phụ huynh SteamLab TL
                </p>
              </div>
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
                <Trophy className="h-5 w-5" />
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
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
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
                      className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-100"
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
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2242] py-2.5 px-4 text-sm font-semibold text-white hover:bg-[#133463] disabled:opacity-60 transition-colors cursor-pointer shadow-xs"
                >
                  <LogIn className="h-4 w-4" />
                  {authBusy ? 'Đang đăng nhập...' : 'Đăng nhập'}
                </button>

                <p className="text-center text-xs text-slate-500 pt-1">
                  Học sinh / Phụ huynh liên hệ Giáo viên phụ trách nếu quên mật khẩu.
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
        </section>
      </main>

      <footer className="border-t border-slate-200/80 bg-white/90 py-4 text-xs text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 sm:flex-row sm:px-6">
          <p className="text-center sm:text-left">
            © 2026 SteamLab TL · HKICO Arena · Hỗ trợ:{' '}
            <a
              href="mailto:nluan5517@gmail.com"
              className="font-semibold text-sky-700 hover:underline"
            >
              nluan5517@gmail.com
            </a>
          </p>
          <nav aria-label="Thông tin & Pháp lý" className="flex flex-wrap items-center justify-center gap-4 font-medium">
            <a href="/gioi-thieu" className="hover:text-slate-900 hover:underline">
              Giới thiệu
            </a>
            <a href="/lien-he" className="hover:text-slate-900 hover:underline">
              Liên hệ
            </a>
            <a href="/chinh-sach-bao-mat" className="hover:text-slate-900 hover:underline">
              Chính sách bảo mật
            </a>
            <a href="/dieu-khoan-su-dung" className="hover:text-slate-900 hover:underline">
              Điều khoản sử dụng
            </a>
          </nav>
        </div>
      </footer>
    </div>
  );
};
