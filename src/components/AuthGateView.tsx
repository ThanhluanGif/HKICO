import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Coins,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import { APP_VISUALS } from '../utils/visualAssets';
import { GUEST_QUOTAS } from '../utils/monetization';
import { ALL_EXAMS, ALL_QUESTIONS_MAP } from '../data/exams';
import { SUBJECT_INFO } from '../types/exam';
import { SttlMascot } from './SttlMascot';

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
  onEnterGuestMode?: () => void;
  guestExamsRemaining?: number;
}

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  mode,
  userEmail,
  authError,
  onGoogleSignIn,
  onCodePasswordSignIn,
  onSignOut,
  onOpenChatbot,
  onEnterGuestMode,
  guestExamsRemaining = GUEST_QUOTAS.MAX_EXAM_TRIALS,
}) => {
  const [loginCode, setLoginCode] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [loggingInByCode, setLoggingInByCode] = useState(false);
  const [loggingInByGoogle, setLoggingInByGoogle] = useState(false);

  const handleGoogleLoginClick = async () => {
    if (loggingInByGoogle || loggingInByCode) return;
    setLoginError(null);
    setProviderDisabled(false);
    setLoggingInByGoogle(true);
    try {
      await onGoogleSignIn();
    } finally {
      setLoggingInByGoogle(false);
    }
  };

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
    <div className="min-h-screen bg-auth-canvas flex flex-col pb-16">
      {/* Unified Top Brand Menubar */}
      <header className="sticky top-0 z-20 w-full border-b border-slate-200/85 bg-white/95 backdrop-blur-md shadow-[0_2px_10px_rgba(11,37,69,0.05)]">
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-gradient-to-r from-[#0B2545] via-[#0284C7] to-[#F59E0B]"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-[64px] flex items-center justify-between gap-4">
          <div className="inline-flex items-center gap-2.5 sm:gap-3 shrink-0">
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              referrerPolicy="no-referrer"
              className="h-10 sm:h-11 w-auto object-contain mix-blend-multiply"
            />
            <span aria-hidden="true" className="h-7 w-px bg-slate-200/90" />
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight text-[#0B2545]">
                HKICO Arena
              </span>
              <span className="hidden sm:block text-[11px] font-semibold text-sky-700">
                Ôn luyện Olympic Tin học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 text-xs font-semibold">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-orange-800">
                <span className="h-2 w-2 rounded-full bg-orange-500" aria-hidden="true" />
                Scratch
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-1 text-blue-800">
                <span className="h-2 w-2 rounded-full bg-blue-600" aria-hidden="true" />
                Blockly
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-emerald-800">
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                Python
              </span>
            </div>
            <span aria-hidden="true" className="hidden md:inline-block h-5 w-px bg-slate-200/90" />
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3 text-xs font-semibold text-sky-800 hover:bg-sky-100 hover:border-sky-300 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
              <span>Hỗ trợ học tập</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Stage */}
      <main className="flex-1 flex items-center px-4 sm:px-6 pt-4 pb-20 sm:pb-16">
        <div className="mx-auto max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start lg:items-center">
          {/* Left: Editorial Academic Overview + Visual Showcase (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-gradient-to-r from-blue-50 to-amber-50 px-3 py-1 text-xs font-bold text-[#0B2545]">
                <Trophy className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                <span>Olympic Tin học Quốc tế HKICO · Phòng ôn luyện chính thức</span>
              </div>
              <h1 className="text-2xl sm:text-[2.1rem] font-extrabold tracking-tight text-[#0B2545] text-balance leading-[1.15]">
                Nền tảng Ôn tập & Thi thử Olympic Tin học Quốc tế HKICO
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Đăng nhập bằng Mã học sinh và mật khẩu do giáo viên cấp để lưu trọn vẹn kết quả thi thật, lịch sử làm bài, phân tích lỗi sai và lộ trình rèn luyện mỗi ngày.
              </p>
            </div>

            {/* Editorial Visual Showcase Banner */}
            <div className="relative overflow-hidden rounded-2xl border border-slate-200/90 bg-[#0B2545] shadow-md">
              <img
                src={APP_VISUALS.heroArena.src}
                alt={APP_VISUALS.heroArena.alt}
                width={1024}
                height={683}
                className="h-40 sm:h-42 w-full object-cover object-center"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-gradient-to-t from-[#0B2545]/95 via-[#0B2545]/45 to-transparent"
              />
              <div className="absolute bottom-3 left-4 right-4 flex flex-wrap items-end justify-between gap-3 text-white">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 rounded-md bg-amber-400 px-2.5 py-0.5 text-[11px] font-bold text-slate-950">
                    Kho đề chuẩn HKICO · Hệ sinh thái STTL
                  </span>
                  <p className="text-sm font-semibold text-white">
                    {ALL_EXAMS.length} đề thi thực chiến · {ALL_QUESTIONS_MAP.size} câu hỏi · Thi thử áp lực thời gian thực
                  </p>
                </div>
                <div className="hidden sm:flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/95 px-2.5 py-1.5 text-slate-900 shadow-md">
                  <SttlMascot variant="buddy" size="xs" animate={false} />
                  <div className="leading-tight pr-1">
                    <p className="font-mono text-[10px] font-extrabold text-[#0B2545]">
                      STTL MASCOT
                    </p>
                    <p className="text-[11px] font-semibold text-slate-600">
                      Đồng hành ôn thi &amp; AI kiểm định
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <ul className="grid grid-cols-1 gap-2 text-[13.5px] text-slate-700 max-w-2xl">
              <li className="flex items-start gap-3 rounded-xl border border-blue-100/90 bg-white/80 px-3.5 py-2.5 shadow-2xs">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-100 text-blue-700 shrink-0 mt-0.5">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  <strong className="text-slate-900">{ALL_EXAMS.length} đề thi chuẩn HKICO</strong> cho Scratch, Blockly và Python ({ALL_QUESTIONS_MAP.size} câu hỏi) kèm thi thử áp lực thời gian thực.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-amber-100/90 bg-white/80 px-3.5 py-2.5 shadow-2xs">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-amber-100 text-amber-700 shrink-0 mt-0.5">
                  <Target className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  <strong className="text-slate-900">Phân tích năng lực theo chuyên đề</strong> và tự động gợi ý bài tập khắc phục điểm yếu.
                </span>
              </li>
              <li className="flex items-start gap-3 rounded-xl border border-emerald-100/90 bg-white/80 px-3.5 py-2.5 shadow-2xs">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 shrink-0 mt-0.5">
                  <GraduationCap className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="leading-snug">
                  <strong className="text-slate-900">Hồ sơ 3D & kết nối lớp học trực tuyến</strong> cùng giáo viên phụ trách và lộ trình rèn luyện mỗi ngày.
                </span>
              </li>
            </ul>

            {/* Ví Xu HKICO & SePay QR Storefront Highlight */}
            <div className="surface-card-premium rounded-2xl p-4 text-white border border-blue-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-400/20 border border-amber-300/40 text-amber-300 shrink-0 mt-0.5">
                  <Coins className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-white">
                      Ví Xu HKICO · Mở khóa Môn học, AI Pro &amp; Avatar 3D
                    </p>
                    <span className="rounded-full bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                      Nạp SePay QR 24/7
                    </span>
                  </div>
                  <p className="text-[11.5px] text-slate-300 leading-relaxed">
                    Nạp Xu qua mã VietQR tự động cộng ví sau vài giây, nhập mã giới thiệu nhận Xu và hoàn thành nhiệm vụ điểm danh mỗi ngày.
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 border border-white/15 px-3 py-1.5 text-[11px] font-bold text-amber-200 shrink-0">
                <QrCode className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>Tự mở Cửa hàng khi vào lớp</span>
              </div>
            </div>

            {/* Visual 3-Subject Academic Matrix */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="surface-card rounded-2xl overflow-hidden flex flex-col border-orange-200/80 hover:border-orange-300 transition-colors">
                <div className={`h-20 w-full flex items-center justify-center p-3 border-b border-orange-100 ${APP_VISUALS.courses.scratch.logoBgClass}`}>
                  <img
                    src={APP_VISUALS.courses.scratch.src}
                    alt={APP_VISUALS.courses.scratch.alt}
                    width={132}
                    height={50}
                    className="h-full max-h-12 w-auto object-contain"
                  />
                </div>
                <div className="p-3 space-y-0.5 bg-gradient-to-b from-orange-50/40 to-white">
                  <p className="text-xs font-bold text-orange-700">Scratch · Lớp 2–4</p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {SUBJECT_INFO.scratch.examCount} đề · {SUBJECT_INFO.scratch.questionCount} câu
                  </p>
                  <p className="text-[11.5px] text-slate-500">Sân khấu, Pen & Clone</p>
                </div>
              </div>

              <div className="surface-card rounded-2xl overflow-hidden flex flex-col border-blue-200/80 hover:border-blue-300 transition-colors">
                <div className={`h-20 w-full flex items-center justify-center p-2.5 border-b border-blue-100 ${APP_VISUALS.courses.blockly.logoBgClass}`}>
                  <img
                    src={APP_VISUALS.courses.blockly.src}
                    alt={APP_VISUALS.courses.blockly.alt}
                    width={104}
                    height={87}
                    className="h-full max-h-14 w-auto object-contain"
                  />
                </div>
                <div className="p-3 space-y-0.5 bg-gradient-to-b from-blue-50/40 to-white">
                  <p className="text-xs font-bold text-blue-700">Blockly · Lớp 5–7</p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {SUBJECT_INFO.blockly.examCount} đề · {SUBJECT_INFO.blockly.questionCount} câu
                  </p>
                  <p className="text-[11.5px] text-slate-500">Khối lệnh, Hàm & XML</p>
                </div>
              </div>

              <div className="surface-card rounded-2xl overflow-hidden flex flex-col border-emerald-200/80 hover:border-emerald-300 transition-colors">
                <div className={`h-20 w-full flex items-center justify-center p-3 border-b border-emerald-900/10 ${APP_VISUALS.courses.python.logoBgClass}`}>
                  <img
                    src={APP_VISUALS.courses.python.src}
                    alt={APP_VISUALS.courses.python.alt}
                    width={56}
                    height={56}
                    className="h-full max-h-13 w-auto object-contain"
                  />
                </div>
                <div className="p-3 space-y-0.5 bg-gradient-to-b from-emerald-50/40 to-white">
                  <p className="text-xs font-bold text-emerald-700">Python · Lớp 8–12</p>
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {SUBJECT_INFO.python.examCount} đề · {SUBJECT_INFO.python.questionCount} câu
                  </p>
                  <p className="text-[11.5px] text-slate-500">Thuật toán & Cấu trúc dữ liệu</p>
                </div>
              </div>
            </div>

            {/* Quiet Support Bar (No email copy button) */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-800">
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
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:border-blue-300 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
              >
                <MessageSquare className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                Nhắn qua Chatbot
              </button>
            </div>
          </div>

          {/* Right: Elevated Sign-In Card (5 cols) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_16px_40px_-14px_rgba(11,37,69,0.16)]">
              <div
                aria-hidden="true"
                className="h-1.5 w-full bg-gradient-to-r from-[#0B2545] via-[#0284C7] to-[#F59E0B]"
              />
              <div className="p-5 sm:p-6 space-y-4">
              {mode === 'loading' && (
                <div className="py-12 text-center space-y-3.5">
                  <div className="h-8 w-8 rounded-full border-2 border-blue-700 border-t-transparent animate-spin mx-auto" />
                  <p className="text-sm font-medium text-slate-600">
                    Đang xác thực và tải hồ sơ học tập cùng lớp học của bạn...
                  </p>
                </div>
              )}

              {mode === 'signed_out' && (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-3 border-b border-slate-100 pb-3.5">
                      <img
                        src={APP_VISUALS.brandLogo.src}
                        alt={APP_VISUALS.brandLogo.alt}
                        referrerPolicy="no-referrer"
                        className="h-12 w-auto object-contain mix-blend-multiply"
                      />
                      <div className="flex items-center gap-2">
                        <SttlMascot variant="buddy" size="xs" animate />
                        <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#0B2545]">
                          <ShieldCheck className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                          STTL Portal
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-xl sm:text-[22px] font-extrabold text-slate-900 tracking-tight">
                        Đăng nhập phòng ôn thi HKICO
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Nhập Mã học sinh và mật khẩu do giáo viên cấp để vào lớp học và bắt đầu làm bài.
                      </p>
                    </div>
                  </div>

                  {(authError || loginError) && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50/90 p-3.5 space-y-1.5 text-xs text-red-800"
                    >
                      <div className="flex items-start gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                        <span className="leading-relaxed">{loginError ?? authError}</span>
                      </div>
                      {providerDisabled && (
                        <p className="pl-6 text-[11px] text-red-700 leading-relaxed">
                          Hướng dẫn: Mở Firebase Console → Authentication → Sign-in method → Bật nhà cung cấp{' '}
                          <strong>Anonymous</strong>.
                        </p>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleCodeLoginSubmit} className="space-y-4">
                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-student-code"
                        className="text-xs font-semibold text-slate-700 block"
                      >
                        Mã học sinh
                      </label>
                      <div className="relative">
                        <KeyRound
                          className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          id="login-student-code"
                          type="text"
                          autoComplete="username"
                          value={loginCode}
                          onChange={(e) => {
                            setLoginCode(e.target.value.toUpperCase());
                            if (loginError) setLoginError(null);
                          }}
                          placeholder="Nhập Mã học sinh..."
                          className="w-full h-11 rounded-xl border border-slate-300/90 bg-slate-50/40 pl-10 pr-3.5 font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans text-slate-900 transition-colors focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-student-password"
                        className="text-xs font-semibold text-slate-700 block"
                      >
                        Mật khẩu
                      </label>
                      <div className="relative">
                        <Lock
                          className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                          aria-hidden="true"
                        />
                        <input
                          id="login-student-password"
                          type={showPassword ? 'text' : 'password'}
                          autoComplete="current-password"
                          value={loginPassword}
                          onChange={(e) => {
                            setLoginPassword(e.target.value);
                            if (loginError) setLoginError(null);
                          }}
                          placeholder="Nhập mật khẩu được cấp..."
                          className="w-full h-11 rounded-xl border border-slate-300/90 bg-slate-50/40 pl-10 pr-10 text-sm text-slate-900 transition-colors focus:bg-white focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword((v) => !v)}
                          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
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
                      className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-700 to-sky-600 px-5 text-sm font-semibold text-white shadow-sm hover:from-blue-800 hover:to-sky-700 disabled:opacity-50 transition-colors cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      {loggingInByCode ? 'Đang xác thực...' : 'Đăng nhập bằng Mã học sinh'}
                    </button>
                  </form>

                  <div className="relative py-0.5">
                    <div className="absolute inset-0 flex items-center" aria-hidden="true">
                      <div className="w-full border-t border-slate-200/90" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-white px-3 text-slate-400 font-medium">
                        Dành cho Giáo viên & Superadmin
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <button
                      type="button"
                      disabled={loggingInByGoogle || loggingInByCode}
                      onClick={() => void handleGoogleLoginClick()}
                      className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 hover:border-slate-300 disabled:opacity-55 transition-colors cursor-pointer"
                    >
                      <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path
                          fill="#4285F4"
                          d="M23.49 12.27c0-.79-.07-1.54-.2-2.27H12v4.51h6.44a5.5 5.5 0 0 1-2.39 3.61v3h3.86c2.26-2.08 3.58-5.15 3.58-8.85z"
                        />
                        <path
                          fill="#34A853"
                          d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.86-3c-1.07.72-2.44 1.15-4.08 1.15-3.14 0-5.8-2.12-6.75-4.97H1.26v3.09A12 12 0 0 0 12 24z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M5.25 14.27a7.2 7.2 0 0 1 0-4.54V6.64H1.26a12 12 0 0 0 0 10.72l3.99-3.09z"
                        />
                        <path
                          fill="#EA4335"
                          d="M12 4.76c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.26 6.64l3.99 3.09C6.2 6.88 8.86 4.76 12 4.76z"
                        />
                      </svg>
                      <span>
                        {loggingInByGoogle
                          ? 'Đang xác thực Google...'
                          : 'Google (Superadmin & Giáo viên được cấp quyền)'}
                      </span>
                    </button>
                    <p className="text-[11px] text-slate-500 text-center leading-relaxed">
                      Đăng nhập Google chỉ mở cho tài khoản được Superadmin phân quyền. Học sinh vui lòng dùng Mã học sinh hoặc Trải nghiệm Khách.
                    </p>
                  </div>

                  {onEnterGuestMode && (
                    <div className="rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/85 via-white to-sky-50/60 p-4 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                          <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                          Khám phá HKICO miễn phí (Chế độ Khách)
                        </span>
                        <span className="rounded-full bg-amber-200/70 px-2 py-0.5 text-[10px] font-bold text-amber-950">
                          Còn {guestExamsRemaining}/{GUEST_QUOTAS.MAX_EXAM_TRIALS} bài thử
                        </span>
                      </div>
                      <p className="text-[11.5px] text-slate-600 leading-relaxed">
                        Trải nghiệm giao diện ôn luyện ảnh thật, <strong>{GUEST_QUOTAS.MAX_CURRICULUM_LESSONS} chuyên đề</strong> mẫu, <strong>{GUEST_QUOTAS.MAX_AI_MESSAGES} lượt hỏi AI Bot 3D</strong> và xem trước Cửa hàng Xu & Avatar 3D mà chưa cần đăng nhập.
                      </p>
                      <button
                        type="button"
                        onClick={onEnterGuestMode}
                        className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-400/90 px-4 text-xs sm:text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                      >
                        <Compass className="h-4 w-4" aria-hidden="true" />
                        Vào học thử với Vai trò Khách
                      </button>
                    </div>
                  )}
                </>
              )}

              {mode === 'suspended' && (
                <div className="space-y-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
                      <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <div className="space-y-1">
                      <h2 className="text-lg font-bold text-slate-900">
                        Tài khoản đang bị tạm khóa
                      </h2>
                      <p className="text-sm text-slate-600 leading-relaxed">
                        Tài khoản{' '}
                        <strong className="text-slate-900">
                          {userEmail ? `${userEmail} (Giáo viên / Quản trị)` : 'của bạn'}
                        </strong>{' '}
                        hiện đang ở trạng thái tạm khóa. Vui lòng liên hệ{' '}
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
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <button
                      type="button"
                      onClick={() => onOpenChatbot('message')}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
                    >
                      <MessageSquare className="h-4 w-4" aria-hidden="true" />
                      Nhắn qua Chatbot / Email
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSignOut()}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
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
      </main>
    </div>
  );
};
