import React, { useState } from 'react';
import {
  AlertCircle,
  Compass,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  MessageSquare,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Users,
} from 'lucide-react';
import { BOOTSTRAPPED_ADMIN_EMAIL } from '../utils/accountValidation';
import { APP_VISUALS } from '../utils/visualAssets';
import { GUEST_QUOTAS } from '../utils/monetization';
import { ALL_EXAMS, ALL_QUESTIONS_MAP } from '../data/exams';
import { BusinessLegalProfile, CourseSubject, LegalDocumentId, SUBJECT_INFO, SUBJECT_ORDER } from '../types/exam';
import { submitTeacherRegistrationRequest } from '../services/accountService';
import { DEFAULT_BUSINESS_LEGAL_PROFILE } from '../utils/legalCompliance';
import { SiteLegalFooter } from './SiteLegalFooter';
import {
  SteamSubjectsStage,
  SteamTactileBadgesStrip,
} from './Steam3DShowcase';
import { SteamMascot3DCanvas } from './SteamMascot3DCanvas';
import { SttlMascot } from './SttlMascot';
import { ResilientImage } from './ResilientImage';

export type LoginRoleTab = 'student' | 'teacher' | 'parent';

interface AuthGateViewProps {
  mode: 'signed_out' | 'loading' | 'suspended';
  userEmail?: string | null;
  authError: string | null;
  onGoogleSignIn: (roleTab?: LoginRoleTab) => Promise<void>;
  onCodePasswordSignIn: (
    studentCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string; providerDisabled?: boolean }>;
  onTeacherCodeSignIn?: (
    teacherCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string; providerDisabled?: boolean }>;
  onParentCodeSignIn?: (
    studentCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string; providerDisabled?: boolean }>;
  pendingParentLink?: { email: string; displayName: string } | null;
  onLinkGoogleParent?: (
    studentCode: string,
    password: string
  ) => Promise<{ ok: boolean; errorVi?: string }>;
  onCancelPendingParentLink?: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onOpenChatbot: (initialTab?: 'chat' | 'message') => void;
  onOpenRating?: () => void;
  legalProfile?: BusinessLegalProfile;
  onOpenLegalDoc?: (docId: LegalDocumentId) => void;
  onEnterGuestMode?: () => void;
  guestExamsRemaining?: number;
}

const ROLE_TABS: Array<{
  id: LoginRoleTab;
  label: string;
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' | 'false' }>;
  subtitle: string;
  codeLabel: string;
  codePlaceholder: string;
  submitLabel: string;
}> = [
  {
    id: 'student',
    label: 'Học sinh',
    icon: Sparkles,
    subtitle: 'Nhập Mã học sinh và mật khẩu do giáo viên cấp để vào ôn tập & thi thử.',
    codeLabel: 'Mã học sinh',
    codePlaceholder: 'Ví dụ: TE-210404',
    submitLabel: 'Đăng nhập Học sinh',
  },
  {
    id: 'teacher',
    label: 'Giáo viên',
    icon: GraduationCap,
    subtitle: 'Đăng nhập bằng Google được phân quyền hoặc bằng Mã giáo viên (GV-...) & mật khẩu.',
    codeLabel: 'Mã giáo viên',
    codePlaceholder: 'Ví dụ: GV-0001',
    submitLabel: 'Đăng nhập Giáo viên',
  },
  {
    id: 'parent',
    label: 'Phụ huynh',
    icon: Users,
    subtitle: 'Theo dõi kết quả học tập, chuỗi ngày học và huy hiệu của con ở chế độ an toàn.',
    codeLabel: 'Mã học sinh của con',
    codePlaceholder: 'Ví dụ: TE-210404',
    submitLabel: 'Xem tiến độ học của con',
  },
];

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  mode,
  userEmail,
  authError,
  onGoogleSignIn,
  onCodePasswordSignIn,
  onTeacherCodeSignIn,
  onParentCodeSignIn,
  pendingParentLink,
  onLinkGoogleParent,
  onCancelPendingParentLink,
  onSignOut,
  onOpenChatbot,
  onOpenRating,
  legalProfile = DEFAULT_BUSINESS_LEGAL_PROFILE,
  onOpenLegalDoc,
  onEnterGuestMode,
  guestExamsRemaining = GUEST_QUOTAS.MAX_EXAM_TRIALS,
}) => {
  const [roleTab, setRoleTab] = useState<LoginRoleTab>('student');
  const [loginCode, setLoginCode] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);

  const [codeFieldError, setCodeFieldError] = useState<string | null>(null);
  const [passwordFieldError, setPasswordFieldError] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [providerDisabled, setProviderDisabled] = useState(false);
  const [loggingInByCode, setLoggingInByCode] = useState(false);
  const [loggingInByGoogle, setLoggingInByGoogle] = useState(false);

  const [showTeacherRequestForm, setShowTeacherRequestForm] = useState(false);
  const [reqFullName, setReqFullName] = useState('');
  const [reqSchool, setReqSchool] = useState('');
  const [reqPhone, setReqPhone] = useState('');
  const [reqNotes, setReqNotes] = useState('');
  const [reqSubjects, setReqSubjects] = useState<CourseSubject[]>(['scratch', 'blockly', 'python']);
  const [reqBusy, setReqBusy] = useState(false);
  const [reqNotice, setReqNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  const activeRoleMeta = ROLE_TABS.find((t) => t.id === roleTab) ?? ROLE_TABS[0];

  const handleSelectRoleTab = (nextTab: LoginRoleTab) => {
    setRoleTab(nextTab);
    setCodeFieldError(null);
    setPasswordFieldError(null);
    setLoginError(null);
    setProviderDisabled(false);
    setShowForgotHelp(false);
  };

  const handleGoogleLoginClick = async () => {
    if (loggingInByGoogle || loggingInByCode) return;
    setCodeFieldError(null);
    setPasswordFieldError(null);
    setLoginError(null);
    setProviderDisabled(false);
    setLoggingInByGoogle(true);
    try {
      await onGoogleSignIn(roleTab);
    } finally {
      setLoggingInByGoogle(false);
    }
  };

  const handleCodeLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = loginCode.trim().toUpperCase();
    const cleanPassword = loginPassword.trim();
    let hasFieldErr = false;

    if (!cleanCode) {
      setCodeFieldError(`Vui lòng nhập ${activeRoleMeta.codeLabel}.`);
      hasFieldErr = true;
    } else if (cleanCode.length < 4) {
      setCodeFieldError(`${activeRoleMeta.codeLabel} phải có ít nhất 4 ký tự.`);
      hasFieldErr = true;
    } else {
      setCodeFieldError(null);
    }

    if (!cleanPassword) {
      setPasswordFieldError('Vui lòng nhập mật khẩu.');
      hasFieldErr = true;
    } else if (cleanPassword.length < 4) {
      setPasswordFieldError('Mật khẩu cần tối thiểu 4 ký tự.');
      hasFieldErr = true;
    } else {
      setPasswordFieldError(null);
    }

    if (hasFieldErr) return;

    setLoginError(null);
    setProviderDisabled(false);
    setLoggingInByCode(true);
    try {
      let res: { ok: boolean; errorVi?: string; providerDisabled?: boolean };
      if (pendingParentLink && onLinkGoogleParent) {
        res = await onLinkGoogleParent(cleanCode, cleanPassword);
      } else if (roleTab === 'teacher' && onTeacherCodeSignIn) {
        res = await onTeacherCodeSignIn(cleanCode, cleanPassword);
      } else if (roleTab === 'parent' && onParentCodeSignIn) {
        res = await onParentCodeSignIn(cleanCode, cleanPassword);
      } else {
        res = await onCodePasswordSignIn(cleanCode, cleanPassword);
      }

      if (!res.ok) {
        setLoginError(res.errorVi ?? 'Đăng nhập không thành công. Vui lòng thử lại.');
        setProviderDisabled(Boolean(res.providerDisabled));
      }
    } finally {
      setLoggingInByCode(false);
    }
  };

  return (
    <div className="min-h-screen bg-auth-canvas flex flex-col">
      {/* Unified Top Navigation Bar */}
      <header className="sticky top-0 z-20 w-full border-b border-sky-200/80 bg-white/95 backdrop-blur-md shadow-[0_4px_20px_-6px_rgba(11,34,66,0.12)]">
        <div
          aria-hidden="true"
          className="h-[3.5px] w-full bg-gradient-to-r from-[#0B2242] via-[#0099D6] to-[#FF8800]"
        />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-2.5 sm:gap-3 shrink-0">
            <ResilientImage
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="h-9 sm:h-10 w-auto object-contain mix-blend-multiply"
              fallback={
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#0B2242] font-mono text-xs font-extrabold text-amber-300">
                  STTL
                </span>
              }
            />
            <span aria-hidden="true" className="h-6 w-px bg-slate-200/90" />
            <div className="flex flex-col leading-tight">
              <span className="font-display text-sm sm:text-[15px] font-extrabold tracking-tight text-[#0B2242]">
                SteamLab <span className="text-[#0099D6]">TL</span> · HKICO Arena
              </span>
              <span className="hidden sm:block text-[11px] font-bold text-[#FF8800]">
                steamlabtl.online · Luyện thi STEAM &amp; Tin học
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenChatbot('chat')}
              data-mascot-title="Trợ lý Học tập & Hỗ trợ"
              data-mascot-guide="Mở trợ lý học tập AI hoặc gửi tin nhắn trực tiếp cho Thầy/Cô quản trị."
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-sky-300 bg-sky-50 px-3 text-xs font-bold text-[#0B2242] hover:bg-sky-100 transition-colors whitespace-nowrap cursor-pointer"
            >
              <MessageSquare className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
              <span>Hỗ trợ</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Split Stage: Sign-In Form First on Mobile, Balanced Two-Column on Desktop */}
      <main className="flex-1 flex items-center px-4 sm:px-6 py-6 sm:py-10">
        <div className="mx-auto max-w-6xl w-full grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          {/* Login Card (First on mobile, 5 cols right on desktop) */}
          <div className="lg:col-span-5 lg:order-2">
            <div className="rounded-2xl border border-slate-200/90 bg-white overflow-hidden shadow-[0_18px_45px_-15px_rgba(11,34,66,0.18)]">
              <div
                aria-hidden="true"
                className="h-1.5 w-full bg-gradient-to-r from-[#0B2242] via-[#0099D6] to-[#FF8800]"
              />

              {/* Compact Platform Brand + Intro */}
              <div className="px-5 sm:px-6 pt-5 pb-3 border-b border-slate-100 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <ResilientImage
                      src={APP_VISUALS.brandLogo.src}
                      alt={APP_VISUALS.brandLogo.alt}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      className="h-8 w-auto object-contain mix-blend-multiply"
                      fallback={
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B2242] font-mono text-[11px] font-extrabold text-amber-300">
                          STTL
                        </span>
                      }
                    />
                    <span className="font-display text-sm font-extrabold text-[#0B2242]">
                      SteamLab TL Arena
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1 text-[11px] font-bold text-[#0B2242]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
                    Cổng đăng nhập
                  </span>
                </div>
                <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                  Nền tảng ôn luyện &amp; thi thử Tin học chuẩn HKICO cho Scratch, Blockly và Python.
                </p>
              </div>

              <div className="p-5 sm:p-6 space-y-4">
                {mode === 'loading' && (
                  <div className="py-12 text-center space-y-3.5">
                    <div className="h-9 w-9 rounded-full border-3 border-[#0099D6] border-t-transparent animate-spin mx-auto" />
                    <p className="text-sm font-semibold text-slate-700">
                      Đang xác thực tài khoản và đồng bộ dữ liệu...
                    </p>
                  </div>
                )}

                {mode === 'signed_out' && (
                  <>
                    {/* Role Selection Topbar: Học sinh | Giáo viên | Phụ huynh */}
                    {!pendingParentLink && (
                      <div className="space-y-2">
                        <div
                          role="tablist"
                          aria-label="Chọn vai trò đăng nhập"
                          className="grid grid-cols-3 gap-1 rounded-xl bg-slate-100 p-1"
                        >
                          {ROLE_TABS.map((tab) => {
                            const Icon = tab.icon;
                            const isActive = roleTab === tab.id;
                            return (
                              <button
                                key={tab.id}
                                type="button"
                                role="tab"
                                aria-selected={isActive}
                                onClick={() => handleSelectRoleTab(tab.id)}
                                className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-2 text-xs sm:text-[13px] font-bold transition-all cursor-pointer ${
                                  isActive
                                    ? 'bg-[#0B2242] text-white shadow-xs'
                                    : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                                }`}
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                <span>{tab.label}</span>
                              </button>
                            );
                          })}
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed px-0.5">
                          {activeRoleMeta.subtitle}
                        </p>
                      </div>
                    )}

                    {/* Pending Google Parent Child-Link Prompt */}
                    {pendingParentLink && (
                      <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                            <UserCheck className="h-4 w-4 text-amber-600" aria-hidden="true" />
                            Liên kết tài khoản Phụ huynh ({pendingParentLink.email})
                          </span>
                          {onCancelPendingParentLink && (
                            <button
                              type="button"
                              onClick={() => void onCancelPendingParentLink()}
                              className="text-[11px] font-semibold text-slate-600 hover:text-slate-900 underline cursor-pointer"
                            >
                              Đổi tài khoản
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-slate-700 leading-relaxed">
                          Nhập <strong>Mã học sinh</strong> và <strong>mật khẩu</strong> của con một lần để gắn kết với tài khoản Google này.
                        </p>
                      </div>
                    )}

                    {(authError || loginError) && (
                      <div
                        role="alert"
                        className="rounded-xl border border-red-200 bg-red-50/90 p-3.5 space-y-1.5 text-xs text-red-800"
                      >
                        <div className="flex items-start gap-2">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-600" aria-hidden="true" />
                          <span className="leading-relaxed font-medium">
                            {loginError ?? authError}
                          </span>
                        </div>
                        {providerDisabled && (
                          <p className="pl-6 text-[11px] text-red-700 leading-relaxed">
                            Gợi ý quản trị: Bật nhà cung cấp <strong>Anonymous</strong> trong Firebase Console → Authentication → Sign-in method.
                          </p>
                        )}
                      </div>
                    )}

                    {/* Google Sign-In Button for Teacher or Parent */}
                    {!pendingParentLink && (roleTab === 'teacher' || roleTab === 'parent') && (
                      <div className="space-y-3">
                        <button
                          type="button"
                          disabled={loggingInByGoogle || loggingInByCode}
                          onClick={() => void handleGoogleLoginClick()}
                          className="w-full h-12 inline-flex items-center justify-center gap-2.5 rounded-xl border border-slate-300 bg-white px-5 text-sm font-bold text-slate-900 hover:bg-slate-50 hover:border-[#0099D6] disabled:opacity-55 transition-colors cursor-pointer shadow-2xs"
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
                              : roleTab === 'teacher'
                              ? 'Đăng nhập Google (Giáo viên / Superadmin)'
                              : 'Đăng nhập nhanh bằng Google (Phụ huynh)'}
                          </span>
                        </button>

                        <div className="relative py-0.5">
                          <div className="absolute inset-0 flex items-center" aria-hidden="true">
                            <div className="w-full border-t border-slate-200/90" />
                          </div>
                          <div className="relative flex justify-center text-[11px]">
                            <span className="bg-white px-3 text-slate-400 font-semibold">
                              Hoặc dùng Mã tài khoản &amp; Mật khẩu
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Code + Password Form */}
                    <form onSubmit={handleCodeLoginSubmit} noValidate className="space-y-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="login-account-code"
                          className="text-xs font-bold text-slate-700 block"
                        >
                          {pendingParentLink ? 'Mã học sinh của con' : activeRoleMeta.codeLabel}
                        </label>
                        <div className="relative">
                          <KeyRound
                            className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            id="login-account-code"
                            type="text"
                            autoComplete="username"
                            value={loginCode}
                            onChange={(e) => {
                              setLoginCode(e.target.value.toUpperCase());
                              if (codeFieldError) setCodeFieldError(null);
                              if (loginError) setLoginError(null);
                            }}
                            placeholder={
                              pendingParentLink
                                ? 'Ví dụ: TE-210404'
                                : activeRoleMeta.codePlaceholder
                            }
                            aria-invalid={Boolean(codeFieldError)}
                            className={`w-full h-11 rounded-xl border bg-slate-50/50 pl-10 pr-3.5 font-mono text-sm uppercase placeholder:normal-case placeholder:font-sans text-slate-900 transition-colors focus:bg-white focus:outline-none ${
                              codeFieldError
                                ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                                : 'border-slate-300/90 focus:border-[#0099D6] focus:ring-4 focus:ring-sky-500/10'
                            }`}
                          />
                        </div>
                        {codeFieldError && (
                          <p className="text-[11.5px] font-medium text-red-600 pl-0.5">
                            {codeFieldError}
                          </p>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label
                            htmlFor="login-account-password"
                            className="text-xs font-bold text-slate-700 block"
                          >
                            Mật khẩu
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowForgotHelp((v) => !v)}
                            className="text-[11px] font-semibold text-[#0099D6] hover:underline cursor-pointer"
                          >
                            Quên mật khẩu?
                          </button>
                        </div>
                        <div className="relative">
                          <Lock
                            className="h-4 w-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            id="login-account-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={loginPassword}
                            onChange={(e) => {
                              setLoginPassword(e.target.value);
                              if (passwordFieldError) setPasswordFieldError(null);
                              if (loginError) setLoginError(null);
                            }}
                            placeholder="Nhập mật khẩu được cấp..."
                            aria-invalid={Boolean(passwordFieldError)}
                            className={`w-full h-11 rounded-xl border bg-slate-50/50 pl-10 pr-10 text-sm text-slate-900 transition-colors focus:bg-white focus:outline-none ${
                              passwordFieldError
                                ? 'border-red-400 focus:border-red-500 focus:ring-4 focus:ring-red-500/10'
                                : 'border-slate-300/90 focus:border-[#0099D6] focus:ring-4 focus:ring-sky-500/10'
                            }`}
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
                        {passwordFieldError && (
                          <p className="text-[11.5px] font-medium text-red-600 pl-0.5">
                            {passwordFieldError}
                          </p>
                        )}
                      </div>

                      {showForgotHelp && (
                        <div className="rounded-xl border border-sky-200 bg-sky-50/80 p-3 text-xs text-slate-700 space-y-2">
                          <div className="flex items-start gap-2">
                            <HelpCircle className="h-4 w-4 text-[#0099D6] shrink-0 mt-0.5" aria-hidden="true" />
                            <p className="leading-relaxed">
                              {roleTab === 'teacher'
                                ? 'Giáo viên dùng Google hoặc liên hệ Superadmin để đặt lại mật khẩu cho Mã giáo viên (GV-...).'
                                : 'Học sinh / Phụ huynh nhắn Giáo viên lớp hoặc Superadmin để cấp lại mật khẩu mới cho Mã học sinh.'}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenChatbot('message')}
                            className="w-full rounded-lg border border-sky-300 bg-white px-3 py-1.5 text-[11px] font-bold text-[#0B2242] hover:bg-sky-100 cursor-pointer"
                          >
                            Gửi yêu cầu cấp lại mật khẩu ngay
                          </button>
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={loggingInByCode || loggingInByGoogle}
                        className="w-full h-12 inline-flex items-center justify-center gap-2 rounded-xl steam-cta-cyan px-5 text-sm font-extrabold text-white disabled:opacity-55 cursor-pointer"
                      >
                        <LogIn className="h-4 w-4" aria-hidden="true" />
                        <span>
                          {loggingInByCode
                            ? 'Đang kiểm tra tài khoản...'
                            : pendingParentLink
                            ? 'Hoàn tất liên kết & Xem tiến độ con'
                            : activeRoleMeta.submitLabel}
                        </span>
                      </button>
                    </form>

                    {/* Compact Teacher Self-Registration Queue CTA */}
                    {roleTab === 'teacher' && (
                      <div className="pt-2 border-t border-slate-100 space-y-2.5">
                        <button
                          type="button"
                          onClick={() => {
                            setShowTeacherRequestForm((v) => !v);
                            setReqNotice(null);
                          }}
                          className="w-full text-center text-xs font-bold text-[#0099D6] hover:text-[#0B2242] transition-colors cursor-pointer"
                        >
                          {showTeacherRequestForm
                            ? 'Thu gọn biểu mẫu đăng ký Giáo viên'
                            : 'Giáo viên mới? Gửi đăng ký chờ Superadmin duyệt →'}
                        </button>

                        {showTeacherRequestForm && (
                          <div className="rounded-xl border border-sky-200 bg-sky-50/70 p-3.5 space-y-2.5 text-xs">
                            <p className="font-bold text-[#0B2242]">
                              Đăng ký tài khoản Giáo viên (Google + Chờ duyệt)
                            </p>
                            {reqNotice && (
                              <p
                                role={reqNotice.type === 'error' ? 'alert' : 'status'}
                                className={`rounded-lg border px-2.5 py-2 font-semibold ${
                                  reqNotice.type === 'error'
                                    ? 'border-red-200 bg-red-50 text-red-700'
                                    : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                                }`}
                              >
                                {reqNotice.text}
                              </p>
                            )}
                            <input
                              type="text"
                              value={reqFullName}
                              onChange={(e) => setReqFullName(e.target.value)}
                              placeholder="Họ và tên Giáo viên *"
                              className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            />
                            <input
                              type="text"
                              value={reqSchool}
                              onChange={(e) => setReqSchool(e.target.value)}
                              placeholder="Trường / Trung tâm giảng dạy *"
                              className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            />
                            <input
                              type="tel"
                              value={reqPhone}
                              onChange={(e) => setReqPhone(e.target.value)}
                              placeholder="Số điện thoại liên hệ (tuỳ chọn)"
                              className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            />
                            <div className="flex flex-wrap gap-1.5">
                              {SUBJECT_ORDER.map((subj) => {
                                const checked = reqSubjects.includes(subj);
                                return (
                                  <button
                                    key={subj}
                                    type="button"
                                    onClick={() =>
                                      setReqSubjects((prev) =>
                                        prev.includes(subj)
                                          ? prev.length > 1
                                            ? prev.filter((x) => x !== subj)
                                            : prev
                                          : [...prev, subj]
                                      )
                                    }
                                    className={`rounded-lg border px-2 py-1 text-[11px] font-bold cursor-pointer ${
                                      checked
                                        ? 'border-blue-600 bg-blue-600 text-white'
                                        : 'border-slate-300 bg-white text-slate-700'
                                    }`}
                                  >
                                    {SUBJECT_INFO[subj].label}
                                  </button>
                                );
                              })}
                            </div>
                            <input
                              type="text"
                              value={reqNotes}
                              onChange={(e) => setReqNotes(e.target.value)}
                              placeholder="Ghi chú thêm cho Superadmin..."
                              className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs text-slate-900"
                            />
                            <button
                              type="button"
                              disabled={reqBusy}
                              onClick={async () => {
                                setReqNotice(null);
                                setReqBusy(true);
                                const res = await submitTeacherRegistrationRequest({
                                  fullName: reqFullName,
                                  school: reqSchool,
                                  phone: reqPhone,
                                  notes: reqNotes,
                                  allowedSubjects: reqSubjects,
                                });
                                setReqBusy(false);
                                if (!res.ok) {
                                  setReqNotice({ type: 'error', text: res.errorVi });
                                  return;
                                }
                                setReqFullName('');
                                setReqSchool('');
                                setReqPhone('');
                                setReqNotes('');
                                setReqNotice({
                                  type: 'success',
                                  text: `Đã gửi đăng ký cho ${res.request.email}! Khi Superadmin duyệt, Thầy/Cô đăng nhập bằng Google hoặc Mã GV được cấp.`,
                                });
                              }}
                              className="w-full h-9 rounded-lg bg-[#0B2242] text-white font-bold hover:bg-blue-900 disabled:opacity-50 cursor-pointer"
                            >
                              {reqBusy
                                ? 'Đang xác thực Google & Gửi...'
                                : 'Xác thực Google & Gửi đăng ký'}
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Compact Guest Trial Option */}
                    {onEnterGuestMode && !pendingParentLink && roleTab === 'student' && (
                      <div className="pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={onEnterGuestMode}
                          className="w-full h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-amber-300 bg-amber-50/80 px-4 text-xs sm:text-sm font-bold text-amber-950 hover:bg-amber-100 transition-colors cursor-pointer"
                        >
                          <Compass className="h-4 w-4 text-[#FF8800]" aria-hidden="true" />
                          <span>
                            Học thử miễn phí ngay (Còn {guestExamsRemaining}/{GUEST_QUOTAS.MAX_EXAM_TRIALS} đề mẫu)
                          </span>
                        </button>
                      </div>
                    )}
                  </>
                )}

                {mode === 'suspended' && (
                  <div className="space-y-4">
                    <div className="flex items-start gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 text-red-600 shrink-0">
                        <ShieldAlert className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="space-y-1">
                        <h2 className="text-base font-bold text-slate-900">
                          Tài khoản đang bị tạm khóa
                        </h2>
                        <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                          Tài khoản{' '}
                          <strong className="text-slate-900">
                            {userEmail || 'của bạn'}
                          </strong>{' '}
                          hiện tạm ngưng hoạt động. Vui lòng liên hệ Quản trị viên ({BOOTSTRAPPED_ADMIN_EMAIL}) để mở lại.
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <button
                        type="button"
                        onClick={() => onOpenChatbot('message')}
                        className="flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2242] px-4 text-xs font-bold text-white hover:bg-slate-800 cursor-pointer"
                      >
                        <MessageSquare className="h-4 w-4" aria-hidden="true" />
                        Nhắn hỗ trợ
                      </button>
                      <button
                        type="button"
                        onClick={() => void onSignOut()}
                        className="flex-1 h-11 inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                      >
                        <LogOut className="h-4 w-4" aria-hidden="true" />
                        Đổi tài khoản
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Left Visual Showcase (7 cols left on desktop, compact summary) */}
          <div className="lg:col-span-7 lg:order-1 space-y-5">
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2 rounded-full border border-sky-200 bg-white px-3.5 py-1 text-xs font-bold text-[#0B2242] shadow-2xs">
                <Sparkles className="h-3.5 w-3.5 text-[#FF8800] shrink-0" aria-hidden="true" />
                <span>Olympic Tin học Quốc tế HKICO · steamlabtl.online</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-[#0B2242] text-balance leading-[1.15]">
                Ôn luyện thông minh{' '}
                <span className="text-[#0099D6]">HKICO</span>{' '}
                <span className="text-[#FF8800]">SteamLab TL</span>
              </h1>
              <p className="text-sm text-slate-600 leading-relaxed max-w-xl">
                Kho {ALL_EXAMS.length} đề thi chuẩn ({ALL_QUESTIONS_MAP.size} câu hỏi Scratch, Blockly, Python), gia sư AI từng bước và bảng theo dõi cho cả học sinh, giáo viên &amp; phụ huynh.
              </p>
            </div>

            <div className="relative overflow-hidden rounded-3xl steam-hero-mesh border border-sky-400/30 p-4 sm:p-5 text-white">
              <ResilientImage
                src={APP_VISUALS.heroArena.src}
                alt={APP_VISUALS.heroArena.alt}
                loading="eager"
                decoding="async"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-20 mix-blend-luminosity select-none"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#071730]/85 via-[#0B2242]/65 to-transparent"
              />
              <div className="relative z-10 flex flex-col sm:flex-row items-center gap-4">
                <div className="shrink-0">
                  <SteamMascot3DCanvas size={180} />
                </div>
                <div className="space-y-2.5 text-center sm:text-left">
                  <p className="text-sm font-extrabold text-white">
                    Một tài khoản đồng hành trọn lộ trình HKICO
                  </p>
                  <p className="text-xs text-sky-100/90 leading-relaxed">
                    Học sinh luyện tập &amp; tích lũy XP, Giáo viên giao bài và xem thống kê lớp, Phụ huynh nắm bắt tiến độ học tập minh bạch từng ngày.
                  </p>
                  <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/25 bg-white/95 px-3 py-1.5 text-left shadow-sm">
                    <SttlMascot variant="buddy" size="xs" animate={false} />
                    <div className="leading-tight">
                      <p className="font-mono text-[10px] font-extrabold uppercase tracking-wide text-[#0B2242]">
                        STTL Mascot 3D
                      </p>
                      <p className="text-[11px] font-bold text-[#0099D6]">
                        Đồng hành &amp; Dẫn lối
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="hidden sm:block space-y-3">
              <SteamSubjectsStage />
              <SteamTactileBadgesStrip />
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
