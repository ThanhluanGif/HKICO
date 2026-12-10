import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Eye,
  EyeOff,
  GraduationCap,
  HelpCircle,
  KeyRound,
  LogIn,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  UserPlus,
  UserRound,
  Users,
} from 'lucide-react';
import type { BlockVisualNode, CourseSubject } from '../types/exam';
import type { HkicoGroup } from '../types/knowledgeGraph';
import {
  BackendAccountStatus,
  bootstrapDefaultAdmin,
  fetchAccountBackendStatus,
  registerSelfAccountClient,
} from '../services/accountService';
import { KNOWLEDGE_GRAPH_SKILLS } from '../data/knowledgeGraphSeed';
import {
  renderBlockStacksToSvgDataUrl,
  renderCodeToExamSheetSvgDataUrl,
} from '../utils/authenticBlockImageRenderer';
import { resolveHkico2026GroupByGrade } from '../utils/knowledgeGraph';
import {
  HKICO_2026_GRADE_OPTIONS,
  type SelfRegisterRole,
  validateSelfRegistrationInput,
} from '../utils/selfRegistration';
import { APP_VISUALS } from '../utils/visualAssets';

interface AuthGateViewProps {
  onAccountSignIn: (code: string, password: string) => Promise<void>;
  authBusy: boolean;
  authError: string | null;
  authNotice?: string | null;
  isLoadingSession?: boolean;
}

type AuthTabMode = 'login' | 'register';

interface SampleChallenge {
  group: HkicoGroup;
  subject: CourseSubject;
  tabLabel: string;
  gradeBand: string;
  languageLabel: string;
  defaultGradeForRegister: string;
  examCount: number;
  questionCount: number;
  accentBorder: string;
  accentBg: string;
  accentText: string;
  accentDot: string;
  skillLabel: string;
  prompt: string;
  options: Array<{ id: 'A' | 'B' | 'C' | 'D'; label: string }>;
  correctId: 'A' | 'B' | 'C' | 'D';
  explanation: string;
  visualType: 'scratch' | 'blockly' | 'python';
  blocks?: BlockVisualNode[][];
  code?: string;
}

const SAMPLE_CHALLENGES: Record<HkicoGroup, SampleChallenge> = {
  A: {
    group: 'A',
    subject: 'scratch',
    tabLabel: 'Nhóm A · Lớp 2–4',
    gradeBand: 'Lớp 2–4',
    languageLabel: 'Scratch 3.0',
    defaultGradeForRegister: 'Lớp 3',
    examCount: 12,
    questionCount: 240,
    accentBorder: 'border-amber-200',
    accentBg: 'bg-amber-50',
    accentText: 'text-amber-800',
    accentDot: 'bg-amber-500',
    skillLabel: 'Vòng lặp đếm & Tọa độ (Scratch)',
    prompt: 'Khi bấm cờ xanh, nhân vật mèo đi được tổng cộng bao nhiêu bước?',
    options: [
      { id: 'A', label: '15 bước' },
      { id: 'B', label: '30 bước' },
      { id: 'C', label: '45 bước' },
      { id: 'D', label: '60 bước' },
    ],
    correctId: 'C',
    explanation: 'Vòng lặp chạy 3 lần, mỗi lần tiến 15 bước nên tổng quãng đường là 3 × 15 = 45 bước.',
    visualType: 'scratch',
    blocks: [
      [
        {
          color: 'scratch_events',
          shape: 'hat',
          parts: [{ type: 'label', text: 'when green flag clicked' }],
        },
        {
          color: 'scratch_control',
          shape: 'stack',
          parts: [
            { type: 'label', text: 'repeat' },
            { type: 'num', text: '3' },
          ],
          children: [
            {
              color: 'scratch_motion',
              shape: 'stack',
              parts: [
                { type: 'label', text: 'move' },
                { type: 'num', text: '15' },
                { type: 'label', text: 'steps' },
              ],
            },
          ],
        },
      ],
    ],
  },
  B: {
    group: 'B',
    subject: 'blockly',
    tabLabel: 'Nhóm B · Lớp 5–7',
    gradeBand: 'Lớp 5–7',
    languageLabel: 'Blockly',
    defaultGradeForRegister: 'Lớp 6',
    examCount: 17,
    questionCount: 326,
    accentBorder: 'border-blue-200',
    accentBg: 'bg-blue-50',
    accentText: 'text-blue-800',
    accentDot: 'bg-blue-600',
    skillLabel: 'Biến & Vòng lặp đếm (Blockly)',
    prompt: 'Sau khi chạy đoạn khối Blockly bên dưới, giá trị cuối cùng của biến tổng là bao nhiêu?',
    options: [
      { id: 'A', label: '6' },
      { id: 'B', label: '8' },
      { id: 'C', label: '10' },
      { id: 'D', label: '12' },
    ],
    correctId: 'C',
    explanation: 'Biến tổng cộng lần lượt 1 + 2 + 3 + 4 = 10 khi i chạy từ 1 đến 4.',
    visualType: 'blockly',
    blocks: [
      [
        {
          color: 'variables',
          shape: 'stack',
          parts: [
            { type: 'label', text: 'set' },
            { type: 'dropdown', text: 'tong' },
            { type: 'label', text: 'to' },
            { type: 'num', text: '0' },
          ],
        },
        {
          color: 'loops',
          shape: 'stack',
          parts: [
            { type: 'label', text: 'count with' },
            { type: 'dropdown', text: 'i' },
            { type: 'label', text: 'from' },
            { type: 'num', text: '1' },
            { type: 'label', text: 'to' },
            { type: 'num', text: '4' },
            { type: 'label', text: 'by' },
            { type: 'num', text: '1' },
          ],
          children: [
            {
              color: 'variables',
              shape: 'stack',
              parts: [
                { type: 'label', text: 'change' },
                { type: 'dropdown', text: 'tong' },
                { type: 'label', text: 'by' },
                { type: 'var', text: 'i' },
              ],
            },
          ],
        },
      ],
    ],
  },
  C: {
    group: 'C',
    subject: 'python',
    tabLabel: 'Nhóm C · Lớp 8–12',
    gradeBand: 'Lớp 8–12',
    languageLabel: 'Python 3',
    defaultGradeForRegister: 'Lớp 9',
    examCount: 9,
    questionCount: 176,
    accentBorder: 'border-emerald-200',
    accentBg: 'bg-emerald-50',
    accentText: 'text-emerald-800',
    accentDot: 'bg-emerald-600',
    skillLabel: 'Vòng lặp & Danh sách (Python 3)',
    prompt: 'Đoạn mã Python 3 sau in ra kết quả nào?',
    options: [
      { id: 'A', label: '6' },
      { id: 'B', label: '9' },
      { id: 'C', label: '12' },
      { id: 'D', label: '15' },
    ],
    correctId: 'C',
    explanation: 'Các số chẵn trong danh sách là 2, 4 và 6 nên tổng trả về là 2 + 4 + 6 = 12.',
    visualType: 'python',
    code: 'nums = [2, 3, 4, 5, 6]\nres = sum(x for x in nums if x % 2 == 0)\nprint(res)',
  },
};

const GROUP_ORDER: HkicoGroup[] = ['A', 'B', 'C'];

export const AuthGateView: React.FC<AuthGateViewProps> = ({
  onAccountSignIn,
  authBusy,
  authError,
  authNotice,
  isLoadingSession = false,
}) => {
  const initialMode: AuthTabMode =
    typeof window !== 'undefined' &&
    window.location.pathname.toLowerCase().replace(/\/+$/, '') === '/register'
      ? 'register'
      : 'login';

  const [authTab, setAuthTab] = useState<AuthTabMode>(initialMode);
  const [activeGroup, setActiveGroup] = useState<HkicoGroup>('B');
  const [selectedSampleAnswers, setSelectedSampleAnswers] = useState<
    Partial<Record<HkicoGroup, 'A' | 'B' | 'C' | 'D'>>
  >({});

  // Login form state
  const [accountCode, setAccountCode] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showForgotHelp, setShowForgotHelp] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  // Register form state
  const [regRole, setRegRole] = useState<SelfRegisterRole>('student');
  const [regFullName, setRegFullName] = useState('');
  const [regGrade, setRegGrade] = useState<string>('Lớp 6');
  const [regSchool, setRegSchool] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regLinkedStudentCode, setRegLinkedStudentCode] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regAcceptedTerms, setRegAcceptedTerms] = useState(false);
  const [showRegPassword, setShowRegPassword] = useState(false);
  const [regBusy, setRegBusy] = useState(false);
  const [regError, setRegError] = useState<string | null>(null);
  const [createdAccount, setCreatedAccount] = useState<{
    accountCode: string;
    password: string;
    role: SelfRegisterRole;
    hkicoGroup: HkicoGroup | null;
    linkedStudentCode?: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Backend status & first-time admin bootstrap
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

  const authPanelRef = useRef<HTMLDivElement | null>(null);
  const loginCodeInputRef = useRef<HTMLInputElement | null>(null);
  const regNameInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAccountBackendStatus().then((status) => {
      if (active) setBackendStatus(status);
    });
    return () => {
      active = false;
    };
  }, []);

  // Pre-render authentic SVG visuals for the 3 interactive HKICO 2026 homepage demos
  const sampleVisualUrls = useMemo<Record<HkicoGroup, string>>(() => {
    return {
      A: renderBlockStacksToSvgDataUrl(SAMPLE_CHALLENGES.A.blocks ?? [], {
        theme: 'scratch',
      }),
      B: renderBlockStacksToSvgDataUrl(SAMPLE_CHALLENGES.B.blocks ?? [], {
        theme: 'blockly',
      }),
      C: renderCodeToExamSheetSvgDataUrl(SAMPLE_CHALLENGES.C.code ?? '', {
        language: 'python',
        showLineNumbers: true,
      }),
    };
  }, []);

  const skillsByGroup = useMemo(() => {
    const map: Record<HkicoGroup, string[]> = { A: [], B: [], C: [] };
    for (const s of KNOWLEDGE_GRAPH_SKILLS) {
      for (const g of s.groups) {
        if (map[g].length < 4) {
          map[g].push(s.name);
        }
      }
    }
    return map;
  }, []);

  const liveGradeResolution = useMemo(
    () => resolveHkico2026GroupByGrade(regGrade),
    [regGrade]
  );

  const switchAuthTab = (mode: AuthTabMode, preselectGrade?: string) => {
    setAuthTab(mode);
    setLocalError(null);
    setRegError(null);
    if (preselectGrade) {
      setRegRole('student');
      setRegGrade(preselectGrade);
    }
    if (typeof window !== 'undefined') {
      const targetPath = mode === 'register' ? '/register' : '/';
      if (window.location.pathname !== targetPath) {
        window.history.replaceState({}, '', targetPath);
      }
    }
    authPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    window.setTimeout(() => {
      if (mode === 'login') loginCodeInputRef.current?.focus();
      else regNameInputRef.current?.focus();
    }, 180);
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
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

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setRegError(null);

    if (regPassword.trim() !== regConfirmPassword.trim()) {
      setRegError('Mật khẩu nhập lại chưa khớp. Vui lòng kiểm tra lại.');
      return;
    }

    const validation = validateSelfRegistrationInput({
      role: regRole,
      fullName: regFullName,
      password: regPassword,
      grade: regRole === 'student' ? regGrade : '',
      school: regSchool,
      phone: regPhone,
      linkedStudentCode: regRole === 'parent' ? regLinkedStudentCode : '',
      acceptedTerms: regAcceptedTerms,
    });

    if (!validation.ok) {
      setRegError(validation.errorVi);
      return;
    }

    setRegBusy(true);
    const res = await registerSelfAccountClient({
      role: validation.data.role,
      fullName: validation.data.fullName,
      password: validation.data.password,
      grade: validation.data.grade,
      school: validation.data.school,
      phone: validation.data.phone,
      linkedStudentCode: validation.data.linkedStudentCode,
      acceptedTerms: true,
    });
    setRegBusy(false);

    if (!res.ok || !res.accountCode) {
      setRegError(res.errorVi || 'Không thể đăng ký tài khoản lúc này. Vui lòng thử lại.');
      return;
    }

    setCreatedAccount({
      accountCode: res.accountCode,
      password: validation.data.password,
      role: validation.data.role,
      hkicoGroup: res.hkicoGroup ?? validation.data.hkicoGroup,
      linkedStudentCode: res.linkedStudentCode,
    });
    setAccountCode(res.accountCode);
    setPassword(validation.data.password);
  };

  const handleCopyCreatedCode = async () => {
    if (!createdAccount) return;
    try {
      await navigator.clipboard.writeText(createdAccount.accountCode);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // Clipboard blocked in some contexts; user can still select text directly
    }
  };

  const handleEnterAfterRegister = async () => {
    if (!createdAccount) return;
    await onAccountSignIn(createdAccount.accountCode, createdAccount.password);
  };

  const handleBootstrapAdmin = async () => {
    setBootstrapping(true);
    setBootstrapMsg(null);
    const res = await bootstrapDefaultAdmin();
    setBootstrapping(false);
    if (res.ok) {
      setAccountCode('ADMIN');
      setAuthTab('login');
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

  const activeSample = SAMPLE_CHALLENGES[activeGroup];
  const chosenAnswer = selectedSampleAnswers[activeGroup];
  const displayLoginError = localError || authError;

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      {/* Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-slate-200/90 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <a
            href="/"
            className="flex items-center gap-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 rounded-lg"
          >
            <img
              src={APP_VISUALS.brandLogo.src}
              alt={APP_VISUALS.brandLogo.alt}
              loading="eager"
              width={44}
              height={36}
              className="h-9 w-auto rounded-lg object-contain bg-white"
            />
            <div className="leading-tight">
              <p className="text-sm sm:text-[15px] font-extrabold tracking-tight text-[#0B2242]">
                SteamLab TL
              </p>
              <p className="text-[11px] font-medium text-slate-500">
                HKICO Arena 2026
              </p>
            </div>
          </a>

          <nav
            aria-label="Điều hướng trang chủ"
            className="hidden md:flex items-center gap-1 text-sm font-medium text-slate-600"
          >
            <a
              href="#thu-suc"
              className="rounded-lg px-3 py-1.5 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Thử sức HKICO
            </a>
            <a
              href="#lo-trinh"
              className="rounded-lg px-3 py-1.5 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Lộ trình 2026
            </a>
            <a
              href="/gioi-thieu"
              className="rounded-lg px-3 py-1.5 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Giới thiệu
            </a>
            <a
              href="/lien-he"
              className="rounded-lg px-3 py-1.5 hover:bg-slate-100 hover:text-slate-900 transition-colors"
            >
              Liên hệ
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => switchAuthTab('login')}
              className={`rounded-xl px-3 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                authTab === 'login'
                  ? 'border border-slate-300 bg-slate-100 text-[#0B2242]'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              onClick={() => switchAuthTab('register')}
              className="rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#133463] active:scale-[0.98] transition-colors cursor-pointer"
            >
              Đăng ký
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {/* Band 1: Bright Editorial Hero + Interactive HKICO Challenge + Unified Auth Card */}
        <section className="relative border-b border-slate-200/80 bg-[#F8FAFC]">
          <div className="mx-auto grid max-w-6xl items-start gap-8 px-4 py-8 sm:px-6 sm:py-12 lg:grid-cols-12 lg:gap-10 lg:py-14">
            {/* Left Column: Headline + Interactive 3-Group HKICO Sample Challenge */}
            <div className="space-y-6 lg:col-span-7">
              <div className="space-y-4">
                <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 shadow-2xs">
                  <span className="h-2 w-2 rounded-full bg-sky-600" aria-hidden="true" />
                  <span>Thể lệ HKICO 2026</span>
                  <span className="text-slate-300" aria-hidden="true">|</span>
                  <span className="tabular-nums text-sky-800">38 đề chuẩn · 742 câu hỏi</span>
                </div>

                <h1
                  className="text-3xl sm:text-4xl lg:text-[42px] font-extrabold leading-[1.15] tracking-[-0.025em] text-[#0B2242]"
                  style={{ textWrap: 'balance' }}
                >
                  Luyện thi Olympic Tin học HKICO theo đúng nhóm lớp
                </h1>

                <p className="max-w-[58ch] text-sm sm:text-[15.5px] leading-[1.65] text-slate-600">
                  Chọn khối lớp để tự động vào đúng lộ trình Scratch, Blockly hoặc Python. Mỗi câu hỏi gắn sẵn kỹ năng, giải thích từng bước và đồng bộ tiến độ trực tiếp tới Phụ huynh và Giáo viên.
                </p>
              </div>

              {/* Interactive Live HKICO Mini-Challenge */}
              <div
                id="thu-suc"
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-[0_6px_24px_-12px_rgba(11,34,66,0.1)]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-4 w-4 text-sky-600" aria-hidden="true" />
                    <span className="text-xs sm:text-sm font-bold text-[#0B2242]">
                      Thử sức 1 câu HKICO ngay tại trang chủ
                    </span>
                  </div>
                  <div
                    role="tablist"
                    aria-label="Chọn nhóm thi HKICO 2026 để xem câu mẫu"
                    className="flex flex-wrap items-center gap-1.5"
                  >
                    {GROUP_ORDER.map((groupKey) => {
                      const item = SAMPLE_CHALLENGES[groupKey];
                      const selected = activeGroup === groupKey;
                      return (
                        <button
                          key={groupKey}
                          type="button"
                          role="tab"
                          aria-selected={selected}
                          onClick={() => setActiveGroup(groupKey)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                            selected
                              ? 'bg-[#0B2242] text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200/80'
                          }`}
                        >
                          <span
                            className={`h-2 w-2 rounded-full ${
                              selected ? 'bg-sky-300' : item.accentDot
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            Nhóm {groupKey} · {item.languageLabel}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mt-4 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 font-semibold ${activeSample.accentBorder} ${activeSample.accentBg} ${activeSample.accentText}`}
                    >
                      {activeSample.tabLabel} · {activeSample.skillLabel}
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-500 tabular-nums">
                      {activeSample.examCount} đề · {activeSample.questionCount} câu
                    </span>
                  </div>

                  <p className="text-sm sm:text-[15px] font-semibold leading-snug text-slate-900">
                    {activeSample.prompt}
                  </p>

                  {/* Authentic Blockly / Scratch / Python SVG preview */}
                  <div className="overflow-hidden rounded-xl border border-slate-200/90 bg-white p-2 flex items-center justify-center min-h-[136px]">
                    <img
                      src={sampleVisualUrls[activeGroup]}
                      alt={`Đoạn lệnh mẫu ${activeSample.languageLabel} cho ${activeSample.tabLabel}`}
                      className="max-h-[190px] w-auto max-w-full object-contain"
                    />
                  </div>

                  {/* Interactive Answer Choices */}
                  <div
                    role="radiogroup"
                    aria-label="Chọn đáp án câu thử sức"
                    className="grid grid-cols-2 gap-2 sm:grid-cols-4"
                  >
                    {activeSample.options.map((opt) => {
                      const isSelected = chosenAnswer === opt.id;
                      const isCorrect = opt.id === activeSample.correctId;
                      let stateClass =
                        'border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:bg-sky-50/40';
                      if (chosenAnswer) {
                        if (isSelected && isCorrect) {
                          stateClass =
                            'border-emerald-500 bg-emerald-50 text-emerald-900 ring-1 ring-emerald-500';
                        } else if (isSelected && !isCorrect) {
                          stateClass =
                            'border-rose-400 bg-rose-50 text-rose-900 ring-1 ring-rose-400';
                        } else if (isCorrect) {
                          stateClass =
                            'border-emerald-300 bg-emerald-50/60 text-emerald-900';
                        } else {
                          stateClass = 'border-slate-200 bg-slate-50/60 text-slate-500';
                        }
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          role="radio"
                          aria-checked={isSelected}
                          onClick={() =>
                            setSelectedSampleAnswers((prev) => ({
                              ...prev,
                              [activeGroup]: opt.id,
                            }))
                          }
                          className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${stateClass}`}
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-xs font-bold text-slate-700">
                            {opt.id}
                          </span>
                          <span className="leading-tight">{opt.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {chosenAnswer && (
                    <div
                      aria-live="polite"
                      className={`flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                        chosenAnswer === activeSample.correctId
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                          : 'border-amber-200 bg-amber-50 text-amber-900'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <p className="font-bold">
                          {chosenAnswer === activeSample.correctId
                            ? `Chính xác! Đáp án đúng là ${activeSample.correctId}.`
                            : `Chưa đúng — đáp án chính xác là ${activeSample.correctId}.`}
                        </p>
                        <p className="leading-relaxed opacity-90">
                          {activeSample.explanation}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setSelectedSampleAnswers((prev) => {
                            const next = { ...prev };
                            delete next[activeGroup];
                            return next;
                          })
                        }
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-current/20 bg-white/70 px-2.5 py-1.5 font-semibold hover:bg-white cursor-pointer self-start sm:self-center"
                      >
                        <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                        Làm lại
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Quiet Architectural Metrics Row */}
              <dl className="grid grid-cols-3 divide-x divide-slate-200 rounded-2xl border border-slate-200 bg-white py-3.5 text-center">
                <div className="px-2">
                  <dt className="text-[11px] font-medium text-slate-500">Bộ đề HKICO</dt>
                  <dd className="mt-0.5 font-mono text-lg sm:text-xl font-extrabold text-[#0B2242] tabular-nums">
                    38
                  </dd>
                </div>
                <div className="px-2">
                  <dt className="text-[11px] font-medium text-slate-500">Câu có giải thích</dt>
                  <dd className="mt-0.5 font-mono text-lg sm:text-xl font-extrabold text-[#0B2242] tabular-nums">
                    742
                  </dd>
                </div>
                <div className="px-2">
                  <dt className="text-[11px] font-medium text-slate-500">Kỹ năng liên kết</dt>
                  <dd className="mt-0.5 font-mono text-lg sm:text-xl font-extrabold text-[#0B2242] tabular-nums">
                    {KNOWLEDGE_GRAPH_SKILLS.length}
                  </dd>
                </div>
              </dl>
            </div>

            {/* Right Column: Brand-New Dual-Mode Login & Registration Portal */}
            <div ref={authPanelRef} className="lg:col-span-5 lg:sticky lg:top-20">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-[0_20px_50px_-24px_rgba(11,34,66,0.18)]">
                {/* Segmented Tab Switcher */}
                <div
                  role="tablist"
                  aria-label="Chuyển đổi Đăng nhập và Đăng ký"
                  className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1 mb-5"
                >
                  <button
                    type="button"
                    role="tab"
                    id="tab-login"
                    aria-selected={authTab === 'login'}
                    aria-controls="panel-login"
                    onClick={() => {
                      setAuthTab('login');
                      setLocalError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-sm font-bold transition-colors cursor-pointer ${
                      authTab === 'login'
                        ? 'bg-white text-[#0B2242] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <LogIn className="h-4 w-4" aria-hidden="true" />
                    Đăng nhập
                  </button>
                  <button
                    type="button"
                    role="tab"
                    id="tab-register"
                    aria-selected={authTab === 'register'}
                    aria-controls="panel-register"
                    onClick={() => {
                      setAuthTab('register');
                      setRegError(null);
                    }}
                    className={`flex items-center justify-center gap-1.5 rounded-lg py-2.5 px-3 text-sm font-bold transition-colors cursor-pointer ${
                      authTab === 'register'
                        ? 'bg-white text-[#0B2242] shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <UserPlus className="h-4 w-4" aria-hidden="true" />
                    Đăng ký mới
                  </button>
                </div>

                {isLoadingSession ? (
                  <div className="py-12 text-center space-y-3">
                    <div className="mx-auto h-8 w-8 animate-spin rounded-full border-3 border-sky-600 border-t-transparent" />
                    <p className="text-sm font-medium text-slate-600">
                      Đang khôi phục phiên làm việc...
                    </p>
                  </div>
                ) : authTab === 'login' ? (
                  /* ================= LOGIN PANEL ================= */
                  <div id="panel-login" role="tabpanel" aria-labelledby="tab-login">
                    <div className="mb-4">
                      <h2 className="text-lg font-extrabold text-[#0B2242]">
                        Chào mừng quay trở lại
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Nhập mã tài khoản Học sinh, Phụ huynh, Giáo viên hoặc Quản trị.
                      </p>
                    </div>

                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      {authNotice && (
                        <div className="flex items-start gap-2 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2.5 text-xs text-sky-900">
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-sky-600" />
                          <span>{authNotice}</span>
                        </div>
                      )}

                      {bootstrapMsg && (
                        <div className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900">
                          <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5 text-emerald-600" />
                          <span>{bootstrapMsg}</span>
                        </div>
                      )}

                      {displayLoginError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{displayLoginError}</span>
                        </div>
                      )}

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="login-account-code"
                            className="text-xs font-semibold text-slate-700"
                          >
                            Mã tài khoản
                          </label>
                          <span className="font-mono text-[11px] text-slate-500">
                            HS- · PH- · GV- · ADMIN
                          </span>
                        </div>
                        <div className="relative">
                          <UserRound
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <input
                            ref={loginCodeInputRef}
                            id="login-account-code"
                            type="text"
                            autoComplete="username"
                            value={accountCode}
                            onChange={(e) => {
                              setAccountCode(e.target.value.toUpperCase());
                              if (localError) setLocalError(null);
                            }}
                            placeholder="Ví dụ: HS-001, PH-001, GV-001"
                            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-3 font-mono text-sm font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                          />
                        </div>
                      </div>

                      <div>
                        <div className="mb-1.5 flex items-center justify-between gap-2">
                          <label
                            htmlFor="login-account-password"
                            className="text-xs font-semibold text-slate-700"
                          >
                            Mật khẩu
                          </label>
                          <button
                            type="button"
                            onClick={() => setShowForgotHelp((prev) => !prev)}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-700 hover:underline cursor-pointer"
                          >
                            <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
                            Quên mật khẩu?
                          </button>
                        </div>
                        <div className="relative">
                          <KeyRound
                            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                          <input
                            id="login-account-password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => {
                              setPassword(e.target.value);
                              if (localError) setLocalError(null);
                            }}
                            placeholder="Nhập mật khẩu của bạn"
                            className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-9 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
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

                      {showForgotHelp && (
                        <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs leading-relaxed text-slate-700">
                          Học sinh và Phụ huynh nhắn Giáo viên phụ trách để đặt lại mật khẩu ngay trong mục Quản trị lớp, hoặc gửi email về{' '}
                          <a
                            href="mailto:nluan5517@gmail.com"
                            className="font-semibold text-sky-700 hover:underline"
                          >
                            nluan5517@gmail.com
                          </a>
                          .
                        </div>
                      )}

                      <button
                        type="submit"
                        disabled={authBusy}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2242] py-2.5 px-4 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <LogIn className="h-4 w-4" aria-hidden="true" />
                        {authBusy ? 'Đang đăng nhập...' : 'Đăng nhập vào phòng học'}
                      </button>

                      <p className="pt-1 text-center text-xs text-slate-600">
                        Chưa có tài khoản?{' '}
                        <button
                          type="button"
                          onClick={() => switchAuthTab('register')}
                          className="font-bold text-sky-700 hover:underline cursor-pointer"
                        >
                          Đăng ký học sinh / phụ huynh ngay
                        </button>
                      </p>
                    </form>
                  </div>
                ) : createdAccount ? (
                  /* ================= REGISTRATION SUCCESS VIEW ================= */
                  <div
                    id="panel-register"
                    role="tabpanel"
                    aria-labelledby="tab-register"
                    className="space-y-4"
                  >
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
                      <div className="flex items-center gap-2 font-bold text-sm text-emerald-800">
                        <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
                        <span>Tạo tài khoản thành công!</span>
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-emerald-900">
                        Hãy lưu lại <strong>Mã tài khoản</strong> dưới đây để dùng cho những lần đăng nhập sau:
                      </p>

                      <div className="mt-3 flex items-center justify-between gap-2 rounded-xl border border-emerald-300 bg-white px-3.5 py-2.5">
                        <div>
                          <p className="text-[11px] font-medium text-slate-500">
                            Mã tài khoản của bạn
                          </p>
                          <p className="font-mono text-lg font-extrabold tracking-wide text-[#0B2242] select-all">
                            {createdAccount.accountCode}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => void handleCopyCreatedCode()}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >
                          {copiedCode ? (
                            <>
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                              Đã chép
                            </>
                          ) : (
                            <>
                              <Copy className="h-3.5 w-3.5" />
                              Sao chép
                            </>
                          )}
                        </button>
                      </div>

                      {createdAccount.role === 'student' && createdAccount.hkicoGroup && (
                        <p className="mt-2.5 text-xs font-medium text-emerald-900">
                          Hệ thống đã tự động xếp bạn vào{' '}
                          <strong>
                            Nhóm {createdAccount.hkicoGroup} (
                            {SAMPLE_CHALLENGES[createdAccount.hkicoGroup].languageLabel})
                          </strong>{' '}
                          theo thể lệ HKICO 2026.
                        </p>
                      )}
                      {createdAccount.role === 'parent' && createdAccount.linkedStudentCode && (
                        <p className="mt-2.5 text-xs font-medium text-emerald-900">
                          Đã liên kết với Học sinh mã{' '}
                          <strong className="font-mono">{createdAccount.linkedStudentCode}</strong>.
                        </p>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={authBusy}
                      onClick={() => void handleEnterAfterRegister()}
                      className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-[#0B2242] py-2.5 px-4 text-sm font-bold text-white hover:bg-[#133463] active:scale-[0.98] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      {authBusy ? 'Đang mở phòng học...' : 'Vào phòng học ngay'}
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setCreatedAccount(null);
                        setRegFullName('');
                        setRegPassword('');
                        setRegConfirmPassword('');
                      }}
                      className="w-full text-center text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
                    >
                      Đăng ký thêm tài khoản khác
                    </button>
                  </div>
                ) : (
                  /* ================= REGISTER FORM PANEL ================= */
                  <div id="panel-register" role="tabpanel" aria-labelledby="tab-register">
                    <div className="mb-4">
                      <h2 className="text-lg font-extrabold text-[#0B2242]">
                        Tạo tài khoản HKICO 2026
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Chọn vai trò và khối lớp — hệ thống cấp mã tài khoản và xếp đúng nhóm thi tự động.
                      </p>
                    </div>

                    <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
                      {regError && (
                        <div
                          role="alert"
                          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
                        >
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" />
                          <span>{regError}</span>
                        </div>
                      )}

                      {/* Role Selection */}
                      <fieldset>
                        <legend className="mb-1.5 text-xs font-semibold text-slate-700">
                          Vai trò đăng ký
                        </legend>
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setRegRole('student');
                              setRegError(null);
                            }}
                            className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                              regRole === 'student'
                                ? 'border-sky-600 bg-sky-50/70 text-[#0B2242] ring-1 ring-sky-600'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <GraduationCap
                              className={`h-4 w-4 shrink-0 ${
                                regRole === 'student' ? 'text-sky-700' : 'text-slate-400'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold leading-tight">Học sinh</p>
                              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                                Cấp mã HS-...
                              </p>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setRegRole('parent');
                              setRegError(null);
                            }}
                            className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-left transition-colors cursor-pointer ${
                              regRole === 'parent'
                                ? 'border-sky-600 bg-sky-50/70 text-[#0B2242] ring-1 ring-sky-600'
                                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                            }`}
                          >
                            <Users
                              className={`h-4 w-4 shrink-0 ${
                                regRole === 'parent' ? 'text-sky-700' : 'text-slate-400'
                              }`}
                              aria-hidden="true"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-bold leading-tight">Phụ huynh</p>
                              <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                                Cấp mã PH-...
                              </p>
                            </div>
                          </button>
                        </div>
                      </fieldset>

                      {/* Full Name */}
                      <div>
                        <label
                          htmlFor="reg-fullname"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Họ và tên
                        </label>
                        <input
                          ref={regNameInputRef}
                          id="reg-fullname"
                          type="text"
                          autoComplete="name"
                          required
                          value={regFullName}
                          onChange={(e) => setRegFullName(e.target.value)}
                          placeholder={
                            regRole === 'student'
                              ? 'Ví dụ: Nguyễn Minh Anh'
                              : 'Ví dụ: Trần Văn Hùng (PH Minh Anh)'
                          }
                          className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                        />
                      </div>

                      {/* Conditional Student Grade -> Auto HKICO 2026 Group OR Parent Linked Child Code */}
                      {regRole === 'student' ? (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="reg-grade"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Khối lớp (HKICO 2026) <span className="text-rose-600">*</span>
                            </label>
                            <select
                              id="reg-grade"
                              required
                              value={regGrade}
                              onChange={(e) => setRegGrade(e.target.value)}
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            >
                              {HKICO_2026_GRADE_OPTIONS.map((g) => (
                                <option key={g} value={g}>
                                  {g}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div>
                            <label
                              htmlFor="reg-student-phone"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              SĐT liên hệ / Phụ huynh <span className="text-rose-600">*</span>
                            </label>
                            <input
                              id="reg-student-phone"
                              type="tel"
                              required
                              value={regPhone}
                              onChange={(e) => setRegPhone(e.target.value)}
                              placeholder="0912345678"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label
                              htmlFor="reg-school"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Trường học đang theo học <span className="text-rose-600">*</span>
                            </label>
                            <input
                              id="reg-school"
                              type="text"
                              required
                              minLength={2}
                              value={regSchool}
                              onChange={(e) => setRegSchool(e.target.value)}
                              placeholder="Ví dụ: Tiểu học Dịch Vọng / THCS Cầu Giấy"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            />
                          </div>

                          {liveGradeResolution.group && (
                            <div
                              className={`sm:col-span-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                                SAMPLE_CHALLENGES[liveGradeResolution.group].accentBorder
                              } ${SAMPLE_CHALLENGES[liveGradeResolution.group].accentBg} ${
                                SAMPLE_CHALLENGES[liveGradeResolution.group].accentText
                              }`}
                            >
                              <span className="font-semibold">
                                Tự động xếp: Nhóm {liveGradeResolution.group} ·{' '}
                                {SAMPLE_CHALLENGES[liveGradeResolution.group].languageLabel}
                              </span>
                              <span className="text-[11px] font-medium">
                                Trải nghiệm 2 đề đầu + Bài 1 + 2 bài Code Lab (xếp lớp mở toàn bộ)
                              </span>
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="reg-linked-student"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Mã học sinh của con <span className="text-rose-600">*</span>
                            </label>
                            <input
                              id="reg-linked-student"
                              type="text"
                              required
                              value={regLinkedStudentCode}
                              onChange={(e) =>
                                setRegLinkedStudentCode(e.target.value.toUpperCase())
                              }
                              placeholder="Ví dụ: HS-7K4M2P"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 font-mono text-sm font-semibold text-slate-900 placeholder:font-sans placeholder:font-normal placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            />
                          </div>

                          <div>
                            <label
                              htmlFor="reg-phone"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Số điện thoại liên hệ <span className="text-rose-600">*</span>
                            </label>
                            <input
                              id="reg-phone"
                              type="tel"
                              required
                              value={regPhone}
                              onChange={(e) => setRegPhone(e.target.value)}
                              placeholder="0912345678"
                              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            />
                          </div>
                        </div>
                      )}

                      {/* Passwords */}
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor="reg-password"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Mật khẩu (≥ 6 ký tự)
                          </label>
                          <div className="relative">
                            <input
                              id="reg-password"
                              type={showRegPassword ? 'text' : 'password'}
                              autoComplete="new-password"
                              required
                              minLength={6}
                              value={regPassword}
                              onChange={(e) => setRegPassword(e.target.value)}
                              placeholder="Tạo mật khẩu"
                              className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pl-3 pr-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                            />
                            <button
                              type="button"
                              onClick={() => setShowRegPassword((prev) => !prev)}
                              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                              aria-label={showRegPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                            >
                              {showRegPassword ? (
                                <EyeOff className="h-4 w-4" />
                              ) : (
                                <Eye className="h-4 w-4" />
                              )}
                            </button>
                          </div>
                        </div>

                        <div>
                          <label
                            htmlFor="reg-password-confirm"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Nhập lại mật khẩu
                          </label>
                          <input
                            id="reg-password-confirm"
                            type={showRegPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            required
                            minLength={6}
                            value={regConfirmPassword}
                            onChange={(e) => setRegConfirmPassword(e.target.value)}
                            placeholder="Xác nhận mật khẩu"
                            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-100"
                          />
                        </div>
                      </div>

                      {/* Terms & Privacy Consent */}
                      <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50/70 px-3 py-2.5 text-xs text-slate-700 cursor-pointer">
                        <input
                          type="checkbox"
                          required
                          checked={regAcceptedTerms}
                          onChange={(e) => setRegAcceptedTerms(e.target.checked)}
                          className="mt-0.5 h-4 w-4 rounded border-slate-300 text-sky-600"
                        />
                        <span className="leading-relaxed">
                          Tôi xác nhận thông tin trên là chính xác và đồng ý với{' '}
                          <a
                            href="/dieu-khoan-su-dung"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-sky-700 underline"
                          >
                            Điều khoản sử dụng
                          </a>{' '}
                          &amp;{' '}
                          <a
                            href="/chinh-sach-bao-mat"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-bold text-sky-700 underline"
                          >
                            Chính sách bảo mật
                          </a>{' '}
                          của SteamLab TL.
                        </span>
                      </label>

                      <button
                        type="submit"
                        disabled={regBusy || !regAcceptedTerms}
                        className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl bg-sky-700 py-2.5 px-4 text-sm font-bold text-white hover:bg-sky-800 active:scale-[0.98] disabled:opacity-60 transition-colors cursor-pointer"
                      >
                        <UserPlus className="h-4 w-4" aria-hidden="true" />
                        {regBusy
                          ? 'Đang khởi tạo tài khoản...'
                          : regRole === 'student'
                          ? 'Tạo tài khoản Học sinh'
                          : 'Tạo tài khoản Phụ huynh'}
                      </button>

                      <p className="text-[11px] leading-relaxed text-slate-500 text-center">
                        Giáo viên vui lòng liên hệ Quản trị viên để được cấp mã{' '}
                        <span className="font-mono font-semibold text-slate-700">GV-</span>.
                      </p>
                    </form>
                  </div>
                )}

                {/* Backend Warning & First-Time Admin Bootstrap */}
                {backendStatus && !backendStatus.adminSdkReady && (
                  <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <p className="font-bold">Dịch vụ tài khoản chưa sẵn sàng</p>
                    <p className="mt-0.5 text-amber-800">
                      {backendStatus.errorVi || 'Vui lòng kiểm tra cấu hình Firebase cho máy chủ.'}
                    </p>
                  </div>
                )}

                {backendStatus?.adminSdkReady &&
                  !backendStatus.hasSuperadmin &&
                  !adminMarkedReady && (
                    <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                      <div className="flex items-center gap-2 min-w-0">
                        <ShieldCheck className="h-4 w-4 text-sky-700 shrink-0" />
                        <span>Lần đầu triển khai? Tạo tài khoản ADMIN</span>
                      </div>
                      <button
                        type="button"
                        disabled={bootstrapping}
                        onClick={() => void handleBootstrapAdmin()}
                        className="shrink-0 rounded-lg bg-slate-900 px-3 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-60 cursor-pointer"
                      >
                        {bootstrapping ? 'Đang tạo...' : 'Tạo ADMIN'}
                      </button>
                    </div>
                  )}
              </div>
            </div>
          </div>
        </section>

        {/* Band 2: Official HKICO 2026 Three Competition Tracks + Knowledge Graph Skills */}
        <section id="lo-trinh" className="border-b border-slate-200/80 bg-white py-12 sm:py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-2xl space-y-2 mb-8">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B2242]">
                3 nhóm thi chuẩn thể lệ HKICO 2026
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-slate-600">
                Mỗi nhóm có bộ đề, ngôn ngữ lập trình và bản đồ kỹ năng riêng biệt — học sinh chọn lớp khi đăng ký để vào đúng lộ trình ngay lập tức.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
              {GROUP_ORDER.map((groupKey) => {
                const track = SAMPLE_CHALLENGES[groupKey];
                const courseVisual = APP_VISUALS.courses[track.subject];
                const topSkills = skillsByGroup[groupKey];
                return (
                  <article
                    key={groupKey}
                    className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 transition-colors hover:border-slate-300"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div
                            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl p-1.5 ${courseVisual.logoBgClass}`}
                          >
                            <img
                              src={courseVisual.src}
                              alt={courseVisual.alt}
                              loading="lazy"
                              className="h-full w-full object-contain"
                            />
                          </div>
                          <div>
                            <h3 className="text-base font-extrabold text-[#0B2242] leading-snug">
                              Nhóm {groupKey} · {track.languageLabel}
                            </h3>
                            <p className="text-xs font-semibold text-slate-600">
                              {track.gradeBand}
                            </p>
                          </div>
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${track.accentBorder} ${track.accentBg} ${track.accentText}`}
                        >
                          {track.examCount} đề
                        </span>
                      </div>

                      <p className="mt-3 text-xs sm:text-sm leading-relaxed text-slate-600">
                        {APP_VISUALS.subjectsShowcase[track.subject].specialty}. Gồm{' '}
                        <span className="font-semibold text-slate-800 tabular-nums">
                          {track.questionCount} câu hỏi
                        </span>{' '}
                        được phân loại theo độ khó từ mức 1 đến mức 5.
                      </p>

                      <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-3.5">
                        {topSkills.map((skillName) => (
                          <li
                            key={skillName}
                            className="flex items-start gap-2 text-xs text-slate-700"
                          >
                            <span
                              className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${track.accentDot}`}
                              aria-hidden="true"
                            />
                            <span className="leading-snug">{skillName}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="mt-5 pt-3 border-t border-slate-100">
                      <button
                        type="button"
                        onClick={() =>
                          switchAuthTab('register', track.defaultGradeForRegister)
                        }
                        className="w-full min-h-[42px] rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs sm:text-sm font-bold text-[#0B2242] hover:border-sky-300 hover:bg-sky-50 hover:text-sky-900 transition-colors cursor-pointer"
                      >
                        Đăng ký lộ trình Nhóm {groupKey}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Band 3: Ecosystem for Students, Parents, and Teachers */}
        <section className="bg-[#F8FAFC] py-12 sm:py-16">
          <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12">
            <div className="lg:col-span-5 space-y-3">
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white p-2">
                <img
                  src={APP_VISUALS.olympiadAwards.src}
                  alt={APP_VISUALS.olympiadAwards.alt}
                  loading="lazy"
                  className="aspect-[16/10] w-full rounded-xl object-cover"
                />
              </div>
              <p className="text-xs text-slate-500">
                Học viện SteamLab TL đồng hành cùng đội tuyển học sinh từ bước làm quen tư duy khối lệnh đến kỳ thi HKICO Quốc gia và Quốc tế.
              </p>
            </div>

            <div className="lg:col-span-7 space-y-5">
              <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#0B2242]">
                Rõ việc cho Học sinh, nhẹ lòng cho Phụ huynh và Giáo viên
              </h2>

              <div className="divide-y divide-slate-200 rounded-2xl border border-slate-200 bg-white">
                <div className="flex items-start gap-3.5 p-4 sm:p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 border border-sky-100">
                    <Compass className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold text-[#0B2242]">
                      Học sinh — Học đúng lỗ hổng, ôn ngắt quãng 1 / 3 / 7 ngày
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600">
                      Câu sai tự động quay lại hàng đợi ôn tập và giải thích 3 bước giúp nắm bản chất thay vì học thuộc đáp án.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 sm:p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-100">
                    <Users className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold text-[#0B2242]">
                      Phụ huynh — Theo dõi tiến bộ của riêng con, không so sánh áp lực
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600">
                      Liên kết bằng mã học sinh của con để xem báo cáo tuần: kỹ năng con vững, kỹ năng cần rèn và lời động viên đồng hành.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5 p-4 sm:p-5">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-100">
                    <BookOpen className="h-4.5 w-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-[15px] font-bold text-[#0B2242]">
                      Giáo viên — Giao bài theo lớp, phòng thi đấu &amp; phát hiện sớm học sinh cần hỗ trợ
                    </h3>
                    <p className="mt-1 text-xs sm:text-sm leading-relaxed text-slate-600">
                      Quản lý đúng danh sách lớp mình phụ trách, giao đề có hạn nộp và xem ma trận điểm yếu của cả lớp sau mỗi buổi học.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-5 text-xs text-slate-600">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 sm:flex-row sm:px-6">
          <p className="text-center sm:text-left">
            © 2026 SteamLab TL · HKICO Arena · Hỗ trợ:{' '}
            <a
              href="mailto:nluan5517@gmail.com"
              className="font-semibold text-sky-700 hover:underline"
            >
              nluan5517@gmail.com
            </a>
          </p>
          <nav
            aria-label="Thông tin & Pháp lý"
            className="flex flex-wrap items-center justify-center gap-4 font-medium"
          >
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
