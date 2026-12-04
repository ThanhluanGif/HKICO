import React, { useState } from 'react';
import {
  AlertCircle,
  Coins,
  Compass,
  Eye,
  EyeOff,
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
  Star,
  Trophy,
} from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import { APP_VISUALS } from '../utils/visualAssets';
import { GUEST_QUOTAS } from '../utils/monetization';
import { ALL_EXAMS, ALL_QUESTIONS_MAP } from '../data/exams';
import { BusinessLegalProfile, LegalDocumentId } from '../types/exam';
import { DEFAULT_BUSINESS_LEGAL_PROFILE } from '../utils/legalCompliance';
import { SiteLegalFooter } from './SiteLegalFooter';
import {
  SteamSubjectsStage,
  SteamTactileBadgesStrip,
} from './Steam3DShowcase';
import { SteamMascot3DCanvas } from './SteamMascot3DCanvas';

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
  onOpenRating?: () => void;
  legalProfile?: BusinessLegalProfile;
  onOpenLegalDoc?: (docId: LegalDocumentId) => void;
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
  onOpenRating,
  legalProfile = DEFAULT_BUSINESS_LEGAL_PROFILE,
  onOpenLegalDoc,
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
    <div className="min-h-screen bg-auth-canvas flex flex-col">
      {/* Unified Top Brand Menubar */}
      <header className="sticky top-0 z-20 w-full border-b border-sky-200/80 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_-6px_rgba(11,34,66,0.12)]">
        <div
          aria-hidden="true"
          className="h-[3.5px] w-full bg-gradient-to-r from-[#0B2242] via-[#0099D6] to-[#FF8800]"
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
              <span className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight text-[#0B2242]">
                SteamLab <span className="text-[#0099D6]">TL</span> · HKICO Arena
              </span>
              <span className="hidden sm:block text-[11px] font-bold text-[#FF8800]">
                steamlabtl.online · Học viện STEAM &amp; Tin học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            <div className="hidden md:flex items-center gap-1.5 text-xs font-bold">
              <span
                data-mascot-title="Khối Sáng tạo Scratch"
                data-mascot-guide="Dành cho học sinh Lớp 2–4 làm quen tư duy lập trình kéo thả & thi HKICO Scratch."
                className="steam-badge-3d inline-flex items-center gap-1.5 rounded-full border border-orange-300 bg-orange-50 px-2.5 py-1 text-orange-800 cursor-default"
              >
                <span className="h-2 w-2 rounded-full bg-[#FF8800]" aria-hidden="true" />
                Scratch
              </span>
              <span
                data-mascot-title="Khối Tư duy Blockly"
                data-mascot-guide="Dành cho học sinh Lớp 5–7 chinh phục thuật toán khối & cấu trúc XML chuẩn HKICO."
                className="steam-badge-3d inline-flex items-center gap-1.5 rounded-full border border-sky-300 bg-sky-50 px-2.5 py-1 text-[#0B2242] cursor-default"
              >
                <span className="h-2 w-2 rounded-full bg-[#0099D6]" aria-hidden="true" />
                Blockly
              </span>
              <span
                data-mascot-title="Khối Thuật toán Python"
                data-mascot-guide="Dành cho học sinh Lớp 8–12 luyện thuật toán chuyên sâu và thi Chung kết Python."
                className="steam-badge-3d inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-emerald-800 cursor-default"
              >
                <span className="h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                Python
              </span>
            </div>
            <span aria-hidden="true" className="hidden md:inline-block h-5 w-px bg-slate-200/90" />
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              data-mascot-title="Hỗ trợ học tập & Chatbot 3D"
              data-mascot-guide="Mở trợ lý học tập AI hoặc gửi tin nhắn trực tiếp cho Thầy/Cô quản trị."
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 text-xs font-bold text-[#0B2242] hover:bg-sky-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
              <span>Hỗ trợ học tập</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Stage */}
      <main className="flex-1 flex items-center px-4 sm:px-6 pt-5 pb-24">
        <div className="mx-auto max-w-7xl w-full grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-9 items-start">
          {/* Left: SteamLab TL Academy Overview + 3D Experts Stage (7 cols) */}
          <div className="lg:col-span-7 space-y-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-amber-300 bg-gradient-to-r from-sky-50 via-white to-amber-50 px-3.5 py-1 text-xs font-extrabold text-[#0B2242] shadow-2xs">
                <Trophy className="h-3.5 w-3.5 text-[#FF8800] shrink-0" aria-hidden="true" />
                <span>Olympic Tin học Quốc tế HKICO · Hệ sinh thái STEAM steamlabtl.online</span>
              </div>
              <h1 className="text-2xl sm:text-[2.25rem] font-extrabold tracking-tight text-[#0B2242] text-balance leading-[1.14]">
                Phần mềm Giáo dục &amp; Ôn luyện{' '}
                <span className="text-[#0099D6]">HKICO</span>{' '}
                <span className="text-[#FF8800]">SteamLab TL</span>
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-2xl">
                Kết hợp phương pháp giáo dục STEAM trực quan, huy hiệu 3D truyền cảm hứng và kho đề chuẩn quốc tế giúp học sinh bứt phá tư duy từ Scratch, Blockly đến Python.
              </p>
            </div>

            {/* STEAM Hero Mesh Banner with Live Interactive WebGL 3D Mascot */}
            <div className="relative overflow-hidden rounded-3xl steam-hero-mesh border border-sky-400/30 text-white">
              <img
                src={APP_VISUALS.heroArena.src}
                alt={APP_VISUALS.heroArena.alt}
                width={1024}
                height={683}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 mix-blend-luminosity"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071730]/95 via-[#0B2242]/85 to-[#0099D6]/45"
              />
              <div className="relative z-10 p-5 sm:p-6 flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FF8800] px-3 py-1 text-[11px] font-extrabold text-slate-950 shadow-sm">
                    <Sparkles className="h-3 w-3" aria-hidden="true" />
                    Kho đề chuẩn HKICO · Hệ sinh thái STTL
                  </span>
                  <span className="rounded-full border border-sky-300/40 bg-white/10 backdrop-blur-xs px-3 py-1 font-mono text-[11px] font-bold text-sky-100">
                    {ALL_EXAMS.length} đề thi · {ALL_QUESTIONS_MAP.size} câu chuẩn
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1.5 flex-1">
                    <p className="font-display text-base sm:text-lg font-extrabold text-white leading-snug">
                      Thi thử áp lực thời gian thực · Lời giải AI từng bước · Huy hiệu 3D Olympiad
                    </p>
                    <p className="text-xs text-sky-100/90 leading-relaxed">
                      Công thức chấm điểm chính thức (+4 / 0 / -1) và phân tích lỗ hổng kiến thức theo 9 chuyên đề cho Scratch, Blockly &amp; Python.
                    </p>
                  </div>
                  <div
                    data-mascot-title="Linh vật 3D Tương tác WebGL"
                    data-mascot-guide="Hãy dùng chuột kéo trực tiếp lên chú Cú Tri Thức 3D này để xoay 360° hoặc bấm vào để vẫy chào!"
                    className="flex flex-col items-center rounded-2xl border border-sky-300/35 bg-[#071730]/70 backdrop-blur-xs px-3 py-2 shadow-lg shrink-0"
                  >
                    <SteamMascot3DCanvas
                      modelType="owl"
                      mood="happy"
                      size={116}
                      interactive={true}
                    />
                    <span className="mt-0.5 rounded-full bg-[#0099D6]/25 border border-sky-300/35 px-2.5 py-0.5 text-[10px] font-extrabold text-sky-100">
                      Kéo xoay 360° · Chạm 3D
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Tactile Teky-inspired STEAM Badges Strip */}
            <SteamTactileBadgesStrip />

            {/* Interactive 3D HKICO Subjects Showcase */}
            <SteamSubjectsStage />

            {/* Ví Xu HKICO & SePay QR Storefront Highlight */}
            <div
              data-mascot-title="Ví Xu HKICO & SePay QR"
              data-mascot-guide="Nạp Xu qua mã VietQR tự động 24/7 hoặc điểm danh làm nhiệm vụ mỗi ngày để đổi Avatar 3D và Vé ôn tập!"
              className="surface-card-premium rounded-2xl p-4 text-white border border-sky-400/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-[#FF8800] to-amber-400 text-slate-950 shrink-0 mt-0.5 shadow-sm">
                  <Coins className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-xs sm:text-sm font-extrabold text-white">
                      Ví Xu HKICO · Mở khóa Môn học, AI Pro &amp; Avatar 3D
                    </p>
                    <span className="rounded-full bg-[#FF8800] px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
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

            {/* Quiet Support Bar */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 text-xs text-slate-600">
              <div className="space-y-0.5">
                <p className="font-semibold text-slate-800">
                  Hỗ trợ học sinh, phụ huynh & Giáo viên phụ trách lớp
                </p>
                <a
                  href={`mailto:${BOOTSTRAPPED_ADMIN_EMAIL}`}
                  className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0099D6] hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  {BOOTSTRAPPED_ADMIN_EMAIL}
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {onOpenRating && (
                  <button
                    type="button"
                    onClick={onOpenRating}
                    data-mascot-title="Đánh giá Website 1–5★"
                    data-mascot-guide="Mọi đánh giá 1–5 sao đều được Superadmin ghi nhận và phản hồi tự động ngay lập tức."
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
                  >
                    <Star className="h-3.5 w-3.5 fill-[#FF8800] text-[#FF8800]" aria-hidden="true" />
                    Đánh giá 1–5★
                  </button>
                )}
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
                      <span className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-[11px] font-bold text-[#0B2545]">
                        <ShieldCheck className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                        STTL Portal
                      </span>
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
                      data-mascot-title="Đăng nhập Học sinh"
                      data-mascot-guide="Nhập Mã học sinh (ví dụ TE-210404) và mật khẩu do giáo viên cấp để lưu trọn vẹn kết quả và huy hiệu!"
                      className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl steam-cta-cyan px-5 text-sm font-extrabold text-white disabled:opacity-50 cursor-pointer"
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
                      data-mascot-title="Đăng nhập Giáo viên & Superadmin"
                      data-mascot-guide="Dành riêng cho Giáo viên được phân quyền và Superadmin đăng nhập qua Google để quản lý lớp học."
                      className="w-full h-11 inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-200/90 bg-white px-5 text-sm font-semibold text-slate-800 hover:bg-slate-50 hover:border-[#0099D6] disabled:opacity-55 transition-colors cursor-pointer"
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
                        data-mascot-title="Vào học thử với Vai trò Khách"
                        data-mascot-guide="Trải nghiệm miễn phí 2 đề thi thử, 3 chuyên đề mẫu, xem trước Cửa hàng Xu & 3D Avatar ngay lập tức!"
                        className="w-full h-10 inline-flex items-center justify-center gap-2 rounded-xl steam-cta-orange px-4 text-xs sm:text-sm font-extrabold text-slate-950 cursor-pointer"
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
      <SiteLegalFooter
        legalProfile={legalProfile}
        onOpenLegalDoc={(docId) => onOpenLegalDoc?.(docId)}
        onOpenChatbot={() => onOpenChatbot('chat')}
        onOpenRating={onOpenRating}
        contextLine="Cổng Ôn luyện & Thi thử Olympic Tin học Quốc tế HKICO"
      />
    </div>
  );
};
