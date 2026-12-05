import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertCircle,
  BarChart3,
  BookOpen,
  Building2,
  Calendar,
  CheckCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Coins,
  Copy,
  CreditCard,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  Filter,
  GraduationCap,
  Inbox,
  KeyRound,
  LayoutDashboard,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  QrCode,
  RefreshCw,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Unlock,
  Upload,
  UserMinus,
  UserPlus,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import {
  AssignedExamRecord,
  AvatarId,
  BusinessLegalProfile,
  ChatConversation,
  ClassGroup,
  ClassMember,
  CourseSubject,
  EconomyPricingConfig,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  GiftCodeSummary,
  LegalDocumentId,
  PaymentConfig,
  PaymentOrder,
  ProvisionedStudentAccount,
  ServerBankConfigFallback,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  SupportMessage,
  TeacherAccount,
  UserAccountDoc,
} from '../types/exam';
import { formatFriendlyFirestoreError } from '../firebase';
import {
  adminAssignStudentsToClass,
  adminBatchProvisionStudentAccounts,
  adminDeleteClassGroup,
  adminDeleteStudentAccount,
  adminLoadStudentAttempts,
  adminProvisionStudentAccount,
  adminRemoveStudentFromClass,
  adminReplySupportMessage,
  adminSaveClassGroup,
  adminSetOrResetStudentPassword,
  adminUpdateStudentAccount,
  DEFAULT_PAYMENT_CONFIG,
  deleteSuperadminGiftCode,
  fetchSuperadminGiftCodes,
  isPaymentConfigReady,
  saveServerEconomyConfig,
  saveSuperadminGiftCode,
  subscribeClassMembers,
  superadminAdjustUserWallet,
  superadminCancelPaymentOrder,
  superadminConfirmPaymentOrderPaid,
  superadminFetchWebhookMatches,
  superadminSavePaymentConfig,
  superadminSetClassStatus,
  superadminSimulateSePayWebhook,
  superadminSyncSePayTransactions,
  teacherSetClassChatEnabled,
  WebhookMatchesStatusResult,
} from '../services/accountService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_STUDENT_PASSWORD,
  formatSchoolYearLabel,
  generateStudentPassword,
  generateUniqueStudentCode,
  getSubjectByGrade,
  GRADE_OPTIONS,
  matchTeacherByEmail,
  normalizeClassCode,
  normalizeStudentCode,
  resolveCurrentGrade,
} from '../utils/accountValidation';
import {
  buildSampleExcelRows,
  downloadAccountsExcel,
  ExcelImportRow,
  normalizeExcelImportRows,
  parseSpreadsheetFile,
} from '../utils/excelAccounts';
import {
  buildSePayQrImageUrl,
  buildVietQrImageUrl,
  calculateOrderBundleBreakdown,
  computeRevenueReport,
  DEFAULT_ECONOMY_PRICING,
  formatVnd,
  sanitizeEconomyPricing,
  VIETQR_BANKS,
} from '../utils/monetization';
import {
  analyzeTopicPerformance,
  filterAttemptsBySubject,
  formatDuration,
} from '../utils/scoring';
import { ClassApprovalPanel } from './ClassApprovalPanel';
import { MessagingLaunchTarget } from './MessagingHub';
import { StudentAvatar } from './StudentAvatar';
import { StudentProgressMatrix } from './StudentProgressMatrix';
import { TeacherManagementPanel } from './TeacherManagementPanel';
import {
  SuperadminRatingsPanel,
  SuperadminTrafficPanel,
} from './SuperadminAnalyticsAndRatings';
import { SuperadminExecutiveCharts } from './SuperadminExecutiveCharts';
import { SuperadminLegalPanel } from './SuperadminLegalPanel';
import { TeacherExamAssignmentPanel } from './TeacherExamAssignmentPanel';
import { DEFAULT_BUSINESS_LEGAL_PROFILE } from '../utils/legalCompliance';

type ConsoleSection =
  | 'overview'
  | 'teachers'
  | 'classes'
  | 'assignments'
  | 'students'
  | 'tracking'
  | 'payments'
  | 'support'
  | 'traffic'
  | 'ratings'
  | 'legal';

interface AdminViewProps {
  role: 'superadmin' | 'teacher';
  adminUid: string;
  teacherId?: string;
  teacherProfile?: {
    fullName: string;
    email: string;
    teacherCode: string;
    allowedSubjects: CourseSubject[];
    canCreateClasses?: boolean;
    canAutoApproveClasses?: boolean;
    canManageStudents?: boolean;
  };
  teachers?: TeacherAccount[];
  accounts: ProvisionedStudentAccount[];
  users: UserAccountDoc[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  assignedExams?: AssignedExamRecord[];
  supportMessages: SupportMessage[];
  conversations?: ChatConversation[];
  paymentConfig?: PaymentConfig;
  paymentOrders?: PaymentOrder[];
  economyPricing?: EconomyPricingConfig;
  legalProfile?: BusinessLegalProfile;
  initialSection?: ConsoleSection;
  onEconomyPricingSaved?: (next: EconomyPricingConfig) => void;
  onBankConfigSaved?: (bankConfig: ServerBankConfigFallback) => void;
  onLegalProfileSaved?: (next: BusinessLegalProfile) => void;
  onOpenLegalDoc?: (docId: LegalDocumentId) => void;
  onOpenMessaging?: (target?: MessagingLaunchTarget) => void;
  onOpenRoadmapStudio?: (target: {
    targetType: 'class' | 'student';
    classId?: string;
    studentAccountId?: string;
    subject?: CourseSubject;
  }) => void;
  onRefreshData?: () => void;
}

export const AdminView: React.FC<AdminViewProps> = ({
  role,
  adminUid,
  teacherId = '',
  teacherProfile,
  teachers = [],
  accounts,
  users,
  classes,
  exams,
  assignedExams = [],
  supportMessages,
  conversations = [],
  paymentConfig = DEFAULT_PAYMENT_CONFIG,
  paymentOrders = [],
  economyPricing = DEFAULT_ECONOMY_PRICING,
  legalProfile = DEFAULT_BUSINESS_LEGAL_PROFILE,
  initialSection,
  onEconomyPricingSaved,
  onBankConfigSaved,
  onLegalProfileSaved,
  onOpenLegalDoc,
  onOpenMessaging,
  onOpenRoadmapStudio,
  onRefreshData,
}) => {
  const isSuperadmin = role === 'superadmin';
  const isTeacher = role === 'teacher';
  const teacherCanAutoApproveClasses =
    isSuperadmin || Boolean(teacherProfile?.canAutoApproveClasses);
  const teacherCanCreateClasses =
    isSuperadmin ||
    teacherProfile?.canCreateClasses !== false ||
    teacherCanAutoApproveClasses;
  const teacherCanManageStudents =
    isSuperadmin || teacherProfile?.canManageStudents !== false;
  const allowedTeacherSubjects = useMemo<CourseSubject[]>(() => {
    if (isSuperadmin) return [...SUBJECT_ORDER];
    if (teacherProfile?.allowedSubjects && teacherProfile.allowedSubjects.length > 0) {
      return teacherProfile.allowedSubjects;
    }
    return [...SUBJECT_ORDER];
  }, [isSuperadmin, teacherProfile]);

  const [activeSection, setActiveSection] = useState<ConsoleSection>(initialSection ?? 'overview');

  useEffect(() => {
    if (initialSection) {
      setActiveSection(initialSection);
    }
  }, [initialSection]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'suspended' | 'unclaimed'
  >('all');
  const [classFilter, setClassFilter] = useState<string>('all');

  // --- Superadmin Bank / Payment Config & Order Settlement State ---
  const [payBankCode, setPayBankCode] = useState(() => paymentConfig.bankCode || 'MB');
  const [payAccountNumber, setPayAccountNumber] = useState(
    () => paymentConfig.accountNumber || ''
  );
  const [payAccountName, setPayAccountName] = useState(() => paymentConfig.accountName || '');
  const [payTransferPrefix, setPayTransferPrefix] = useState(
    () => paymentConfig.transferPrefix || 'HKICO'
  );
  const [payAutoUnlock, setPayAutoUnlock] = useState(() => paymentConfig.autoUnlockEnabled);
  const [payWebhookNote, setPayWebhookNote] = useState(
    () => paymentConfig.webhookInstructionsNote || ''
  );
  const [paySavingConfig, setPaySavingConfig] = useState(false);
  const [payConfigNotice, setPayConfigNotice] = useState<string | null>(null);
  const [payConfigError, setPayConfigError] = useState<string | null>(null);
  const [orderFilter, setOrderFilter] = useState<'all' | 'pending' | 'paid' | 'cancelled'>('all');
  const [orderBusyId, setOrderBusyId] = useState<string | null>(null);
  const [orderActionNotice, setOrderActionNotice] = useState<string | null>(null);
  const [classStatusBusyId, setClassStatusBusyId] = useState<string | null>(null);

  useEffect(() => {
    setPayBankCode(paymentConfig.bankCode || 'MB');
    setPayAccountNumber(paymentConfig.accountNumber || '');
    setPayAccountName(paymentConfig.accountName || '');
    setPayTransferPrefix(paymentConfig.transferPrefix || 'HKICO');
    setPayAutoUnlock(paymentConfig.autoUnlockEnabled);
    setPayWebhookNote(paymentConfig.webhookInstructionsNote || '');
  }, [
    paymentConfig.bankCode,
    paymentConfig.accountNumber,
    paymentConfig.accountName,
    paymentConfig.transferPrefix,
    paymentConfig.autoUnlockEnabled,
    paymentConfig.webhookInstructionsNote,
  ]);

  const [locallyResolvedOrderStatus, setLocallyResolvedOrderStatus] = useState<
    Record<string, 'paid' | 'cancelled'>
  >({});
  const [confirmOrderAction, setConfirmOrderAction] = useState<{
    orderId: string;
    type: 'paid' | 'cancelled';
  } | null>(null);
  const [sepayStatus, setSepayStatus] = useState<WebhookMatchesStatusResult | null>(null);
  const [sepaySyncBusy, setSepaySyncBusy] = useState(false);
  const [sepayNotice, setSepayNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [previewQrFallback, setPreviewQrFallback] = useState(false);
  const [selectedRevenueMonth, setSelectedRevenueMonth] = useState<string>('');
  const [pricingDraft, setPricingDraft] = useState<EconomyPricingConfig>(() =>
    sanitizeEconomyPricing(economyPricing)
  );
  const [pricingSaving, setPricingSaving] = useState(false);
  const [pricingNotice, setPricingNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [giftCodes, setGiftCodes] = useState<GiftCodeSummary[]>([]);
  const [giftCodeInput, setGiftCodeInput] = useState('');
  const [giftCoinsInput, setGiftCoinsInput] = useState(30);
  const [giftMaxUsesInput, setGiftMaxUsesInput] = useState(100);
  const [giftNoteInput, setGiftNoteInput] = useState('');
  const [giftBusy, setGiftBusy] = useState(false);
  const [giftNotice, setGiftNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [walletSearch, setWalletSearch] = useState('');
  const [walletTargetUid, setWalletTargetUid] = useState('');
  const [walletMode, setWalletMode] = useState<'add' | 'subtract' | 'set'>('add');
  const [walletCoinsInput, setWalletCoinsInput] = useState(100);
  const [walletAiDeltaInput, setWalletAiDeltaInput] = useState(0);
  const [walletBusy, setWalletBusy] = useState(false);
  const [walletNotice, setWalletNotice] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setPricingDraft(sanitizeEconomyPricing(economyPricing));
  }, [economyPricing]);

  const refreshSepayDiagnostics = async () => {
    if (!isSuperadmin) return;
    const [res, codes] = await Promise.all([
      superadminFetchWebhookMatches(),
      fetchSuperadminGiftCodes(),
    ]);
    if (res.ok) {
      setSepayStatus(res);
    }
    setGiftCodes(codes);
  };

  useEffect(() => {
    if (isSuperadmin && activeSection === 'payments') {
      void refreshSepayDiagnostics();
    }
  }, [isSuperadmin, activeSection]);

  useEffect(() => {
    setPreviewQrFallback(false);
  }, [payBankCode, payAccountNumber, payAccountName, payTransferPrefix]);

  const effectivePaymentOrders = useMemo(
    () =>
      paymentOrders.map((o) => {
        const localStatus = locallyResolvedOrderStatus[o.id];
        return localStatus ? { ...o, status: localStatus } : o;
      }),
    [paymentOrders, locallyResolvedOrderStatus]
  );

  const pendingPaymentOrders = useMemo(
    () => effectivePaymentOrders.filter((o) => o.status === 'pending'),
    [effectivePaymentOrders]
  );
  const reportedPaymentOrders = useMemo(
    () => pendingPaymentOrders.filter((o) => Boolean(o.studentReportedPaidAt)),
    [pendingPaymentOrders]
  );
  const revenueReport = useMemo(
    () => computeRevenueReport(effectivePaymentOrders, selectedRevenueMonth),
    [effectivePaymentOrders, selectedRevenueMonth]
  );
  const walletMatchingUsers = useMemo(() => {
    const q = walletSearch.trim().toLowerCase();
    const list = users.filter((u) => {
      if (!q) return true;
      return (
        u.displayName.toLowerCase().includes(q) ||
        u.studentCode.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        u.role.toLowerCase().includes(q)
      );
    });
    return list.slice(0, 60);
  }, [users, walletSearch]);
  const selectedWalletUser = useMemo(
    () => users.find((u) => u.uid === walletTargetUid) ?? walletMatchingUsers[0] ?? null,
    [users, walletTargetUid, walletMatchingUsers]
  );
  const filteredPaymentOrders = useMemo(() => {
    if (orderFilter === 'all') return effectivePaymentOrders;
    return effectivePaymentOrders.filter((o) => o.status === orderFilter);
  }, [effectivePaymentOrders, orderFilter]);

  const previewSePayQrUrl = useMemo(
    () =>
      buildSePayQrImageUrl({
        bankCode: payBankCode,
        accountNumber: payAccountNumber,
        amountVnd: 99000,
        addInfo: `${payTransferPrefix || 'HKICO'}DEMO`,
        template: 'compact',
      }),
    [payBankCode, payAccountNumber, payTransferPrefix]
  );

  const previewVietQrUrl = useMemo(
    () =>
      buildVietQrImageUrl({
        bankCode: payBankCode,
        accountNumber: payAccountNumber,
        accountName: payAccountName,
        amountVnd: 99000,
        addInfo: `${payTransferPrefix || 'HKICO'}DEMO`,
      }),
    [payBankCode, payAccountNumber, payAccountName, payTransferPrefix]
  );

  const handleSavePaymentConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    setPayConfigError(null);
    setPayConfigNotice(null);
    setPaySavingConfig(true);
    try {
      const res = await superadminSavePaymentConfig(adminUid, {
        bankCode: payBankCode,
        accountNumber: payAccountNumber,
        accountName: payAccountName,
        transferPrefix: payTransferPrefix,
        autoUnlockEnabled: payAutoUnlock,
        webhookInstructionsNote: payWebhookNote,
      });
      if (!res.ok) {
        setPayConfigError(res.errorVi);
        return;
      }
      onBankConfigSaved?.(res.bankConfig);
      setPayConfigNotice(
        'Đã lưu cấu hình tài khoản ngân hàng nhận tiền trực tiếp! Học sinh tạo đơn nạp Xu sẽ quét mã SePay / VietQR chuyển thẳng về tài khoản này.'
      );
    } catch (error) {
      setPayConfigError(formatFriendlyFirestoreError(error, 'lưu cấu hình thanh toán'));
    } finally {
      setPaySavingConfig(false);
    }
  };

  const handleConfirmOrderPaid = async (order: PaymentOrder) => {
    setOrderActionNotice(null);
    setOrderBusyId(order.id);
    try {
      const res = await superadminConfirmPaymentOrderPaid(adminUid, order, {
        claimOnServerFirst: true,
        pricing: economyPricing,
      });
      if (!res.ok) {
        setOrderActionNotice(res.errorVi);
        return;
      }
      setLocallyResolvedOrderStatus((prev) => ({ ...prev, [order.id]: 'paid' }));
      setConfirmOrderAction(null);
      setOrderActionNotice(`Đã xác nhận đơn ${order.transferCode}: ${res.messageVi}`);
    } catch (error) {
      setOrderActionNotice(
        formatFriendlyFirestoreError(error, `xác nhận thanh toán ${order.transferCode}`)
      );
    } finally {
      setOrderBusyId(null);
    }
  };

  const handleCancelOrder = async (order: PaymentOrder) => {
    setOrderActionNotice(null);
    setOrderBusyId(order.id);
    try {
      await superadminCancelPaymentOrder(
        adminUid,
        order.id,
        'Superadmin đã hủy đơn thanh toán chưa đối soát.'
      );
      setLocallyResolvedOrderStatus((prev) => ({ ...prev, [order.id]: 'cancelled' }));
      setConfirmOrderAction(null);
      setOrderActionNotice(`Đã hủy đơn ${order.transferCode}.`);
    } catch (error) {
      setOrderActionNotice(
        formatFriendlyFirestoreError(error, `hủy đơn ${order.transferCode}`)
      );
    } finally {
      setOrderBusyId(null);
    }
  };

  const classesById = useMemo(() => {
    const map = new Map<string, ClassGroup>();
    for (const c of classes) {
      map.set(c.id, c);
      map.set(c.classCode, c);
    }
    return map;
  }, [classes]);

  const existingCodesSet = useMemo(
    () => new Set(accounts.map((a) => normalizeStudentCode(a.studentCode))),
    [accounts]
  );
  const existingEmailsSet = useMemo(
    () => new Set(accounts.map((a) => a.email.trim().toLowerCase()).filter(Boolean)),
    [accounts]
  );

  // --- Classroom Management State ---
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);
  const [clsCode, setClsCode] = useState('');
  const [clsName, setClsName] = useState('');
  const [clsSubject, setClsSubject] = useState<CourseSubject>(
    () => allowedTeacherSubjects[0] ?? 'blockly'
  );
  const [clsTeacherId, setClsTeacherId] = useState(() => (isTeacher ? teacherId : ''));
  const [clsTeacherUid, setClsTeacherUid] = useState(() => (isTeacher ? adminUid : ''));
  const [clsTeacherName, setClsTeacherName] = useState(() =>
    isTeacher ? teacherProfile?.fullName ?? '' : ''
  );
  const [clsTeacherEmail, setClsTeacherEmail] = useState(() =>
    isTeacher ? teacherProfile?.email ?? '' : ''
  );

  useEffect(() => {
    if (!isTeacher || editingClass) return;
    if (teacherId && !clsTeacherId) setClsTeacherId(teacherId);
    if (adminUid && !clsTeacherUid) setClsTeacherUid(adminUid);
    if (teacherProfile?.fullName && !clsTeacherName) setClsTeacherName(teacherProfile.fullName);
    if (teacherProfile?.email && !clsTeacherEmail) setClsTeacherEmail(teacherProfile.email);
    if (allowedTeacherSubjects.length > 0 && !allowedTeacherSubjects.includes(clsSubject)) {
      setClsSubject(allowedTeacherSubjects[0]);
    }
  }, [
    isTeacher,
    editingClass,
    teacherId,
    adminUid,
    teacherProfile,
    clsTeacherId,
    clsTeacherUid,
    clsTeacherName,
    clsTeacherEmail,
    clsSubject,
    allowedTeacherSubjects,
  ]);
  const [clsSchedule, setClsSchedule] = useState('');
  const [clsDescription, setClsDescription] = useState('');
  const [clsSaving, setClsSaving] = useState(false);
  const [clsError, setClsError] = useState<string | null>(null);
  const [clsSuccess, setClsSuccess] = useState<string | null>(null);
  const [lastSavedClass, setLastSavedClass] = useState<{
    id: string;
    classCode: string;
    className: string;
    subject: CourseSubject;
    status: ClassGroup['status'];
  } | null>(null);
  const [confirmDeleteClass, setConfirmDeleteClass] = useState<ClassGroup | null>(null);

  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );
  const pendingApprovalClasses = useMemo(
    () => classes.filter((c) => c.status === 'pending_approval'),
    [classes]
  );
  const pendingPermissionRequests = useMemo(
    () =>
      conversations.filter(
        (c) => c.type === 'teacher_superadmin' && c.requestStatus === 'pending'
      ),
    [conversations]
  );

  const [selectedClassId, setSelectedClassId] = useState<string>('');
  const [selectedClassMembers, setSelectedClassMembers] = useState<ClassMember[]>([]);
  const [assignSearch, setAssignSearch] = useState('');
  const [selectedAssignIds, setSelectedAssignIds] = useState<string[]>([]);
  const [pasteCodesText, setPasteCodesText] = useState('');
  const [assignBusy, setAssignBusy] = useState(false);
  const [assignNotice, setAssignNotice] = useState<string | null>(null);
  const [quickStuFullName, setQuickStuFullName] = useState('');
  const [quickStuSchool, setQuickStuSchool] = useState('THCS FPT Cầu Giấy');
  const [quickStuGrade, setQuickStuGrade] = useState('Lớp 6');
  const [quickStuPassword, setQuickStuPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [quickStuBusy, setQuickStuBusy] = useState(false);
  const [quickStuError, setQuickStuError] = useState<string | null>(null);
  const [quickStuCreated, setQuickStuCreated] = useState<{
    studentCode: string;
    password: string;
    fullName: string;
    classCode: string;
  } | null>(null);

  // Auto-select first class when classes list loads
  useEffect(() => {
    if (classes.length === 0) {
      setSelectedClassId('');
      setSelectedClassMembers([]);
      return;
    }
    if (!selectedClassId || !classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const selectedClass = useMemo(
    () => classes.find((c) => c.id === selectedClassId) ?? null,
    [classes, selectedClassId]
  );

  useEffect(() => {
    if (!selectedClassId) {
      setSelectedClassMembers([]);
      return;
    }
    const unsub = subscribeClassMembers(selectedClassId, setSelectedClassMembers);
    return () => unsub();
  }, [selectedClassId]);

  const accountsById = useMemo(() => {
    const map = new Map<string, ProvisionedStudentAccount>();
    for (const a of accounts) map.set(a.id, a);
    return map;
  }, [accounts]);

  const accountsByCode = useMemo(() => {
    const map = new Map<string, ProvisionedStudentAccount>();
    for (const a of accounts) map.set(normalizeStudentCode(a.studentCode), a);
    return map;
  }, [accounts]);

  const memberCountByClassId = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of accounts) {
      if (a.classId) {
        map.set(a.classId, (map.get(a.classId) ?? 0) + 1);
      }
    }
    return map;
  }, [accounts]);

  // Candidates available to add to selectedClass (not already in selectedClass)
  const assignCandidates = useMemo(() => {
    if (!selectedClass) return [];
    const q = assignSearch.trim().toLowerCase();
    return accounts
      .filter((a) => a.classId !== selectedClass.id)
      .filter((a) => {
        if (!q) return true;
        return (
          a.fullName.toLowerCase().includes(q) ||
          a.studentCode.toLowerCase().includes(q) ||
          a.school.toLowerCase().includes(q) ||
          (a.classCode ?? '').toLowerCase().includes(q)
        );
      });
  }, [accounts, selectedClass, assignSearch]);

  const handleResetClassForm = () => {
    setEditingClass(null);
    setClsCode('');
    setClsName('');
    setClsSubject(allowedTeacherSubjects[0] ?? 'blockly');
    setClsTeacherId(isTeacher ? teacherId : '');
    setClsTeacherUid(isTeacher ? adminUid : '');
    setClsTeacherName(isTeacher ? teacherProfile?.fullName ?? '' : '');
    setClsTeacherEmail(isTeacher ? teacherProfile?.email ?? '' : '');
    setClsSchedule('');
    setClsDescription('');
    setClsError(null);
  };

  const openNewClassCreationFlow = () => {
    handleResetClassForm();
    setClsSuccess(null);
    setLastSavedClass(null);
    setActiveSection('classes');
    window.requestAnimationFrame(() => {
      const el = document.getElementById('cls-code') as HTMLInputElement | null;
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const openStudentProvisionForClass = (
    cls?: Pick<ClassGroup, 'id' | 'classCode' | 'subject'> | null
  ) => {
    if (cls) {
      setSelectedClassId(cls.id);
      setSingleClassCode(cls.classCode);
      setSingleSubject(cls.subject);
      setDefaultBatchClassCode(cls.classCode);
      setClassFilter(cls.id);
    }
    setActiveSection('students');
    window.requestAnimationFrame(() => {
      const el = document.getElementById('admin-fullname') as HTMLInputElement | null;
      el?.focus();
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const handleActivateClassGroup = async (cls: ClassGroup) => {
    setClsError(null);
    setAssignNotice(null);
    setClassStatusBusyId(cls.id);
    try {
      if (isSuperadmin) {
        await superadminSetClassStatus(adminUid, cls.id, 'active');
        setSelectedClassId(cls.id);
        setLastSavedClass({
          id: cls.id,
          classCode: cls.classCode,
          className: cls.className,
          subject: cls.subject,
          status: 'active',
        });
        setClsSuccess(`Đã mở lớp ${cls.classCode} (${cls.className}) sang trạng thái Hoạt động.`);
        onRefreshData?.();
        return;
      }
      if (!teacherCanAutoApproveClasses) return;
      const res = await adminSaveClassGroup(
        adminUid,
        {
          classCode: cls.classCode,
          className: cls.className,
          subject: cls.subject,
          teacherId: cls.teacherId || teacherId,
          teacherUid: adminUid,
          teacherName: cls.teacherName || teacherProfile?.fullName || '',
          teacherEmail: cls.teacherEmail || teacherProfile?.email || '',
          schedule: cls.schedule,
          description: cls.description,
          chatEnabled: cls.chatEnabled ?? true,
        },
        {
          isEdit: true,
          status: 'active',
          isTeacherActor: true,
          teacherAutoApprove: true,
        }
      );
      if (!res.ok) {
        setAssignNotice(res.errorVi);
        return;
      }
      setSelectedClassId(cls.id);
      setLastSavedClass({
        id: cls.id,
        classCode: cls.classCode,
        className: cls.className,
        subject: cls.subject,
        status: 'active',
      });
      setClsSuccess(
        `Đã mở lớp ${cls.classCode} (${cls.className}) hoạt động ngay! Bạn có thể cấp tài khoản học sinh cho lớp này.`
      );
      onRefreshData?.();
    } catch (error) {
      setAssignNotice(formatFriendlyFirestoreError(error, `mở lớp ${cls.classCode}`));
    } finally {
      setClassStatusBusyId(null);
    }
  };

  const handleArchiveClassGroup = async (cls: ClassGroup) => {
    setAssignNotice(null);
    setClassStatusBusyId(cls.id);
    try {
      if (isSuperadmin) {
        await superadminSetClassStatus(adminUid, cls.id, 'archived');
      } else if (teacherCanAutoApproveClasses) {
        const res = await adminSaveClassGroup(
          adminUid,
          {
            classCode: cls.classCode,
            className: cls.className,
            subject: cls.subject,
            teacherId: cls.teacherId || teacherId,
            teacherUid: adminUid,
            teacherName: cls.teacherName || teacherProfile?.fullName || '',
            teacherEmail: cls.teacherEmail || teacherProfile?.email || '',
            schedule: cls.schedule,
            description: cls.description,
            chatEnabled: cls.chatEnabled ?? true,
          },
          {
            isEdit: true,
            status: 'archived',
            isTeacherActor: true,
            teacherAutoApprove: true,
          }
        );
        if (!res.ok) {
          setAssignNotice(res.errorVi);
          return;
        }
      }
      setClsSuccess(`Đã chuyển lớp ${cls.classCode} sang Lưu trữ.`);
      onRefreshData?.();
    } catch (error) {
      setAssignNotice(formatFriendlyFirestoreError(error, `lưu trữ lớp ${cls.classCode}`));
    } finally {
      setClassStatusBusyId(null);
    }
  };

  const handleStartEditClass = (cls: ClassGroup) => {
    setEditingClass(cls);
    setClsCode(cls.classCode);
    setClsName(cls.className);
    setClsSubject(cls.subject);
    setClsTeacherId(cls.teacherId ?? (isTeacher ? teacherId : ''));
    setClsTeacherUid(cls.teacherUid ?? (isTeacher ? adminUid : ''));
    setClsTeacherName(cls.teacherName);
    setClsTeacherEmail(cls.teacherEmail);
    setClsSchedule(cls.schedule);
    setClsDescription(cls.description);
    setClsError(null);
    setClsSuccess(null);
    setLastSavedClass(null);
  };

  const handleSaveClassGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    setClsError(null);
    setClsSuccess(null);
    setLastSavedClass(null);
    if (isTeacher && !editingClass && !teacherCanCreateClasses) {
      setClsError(
        'Tài khoản Giáo viên của bạn hiện chưa được Superadmin bật quyền "Tạo lớp học mới". Hãy bấm "Nhắn xin cấp quyền Superadmin" để yêu cầu mở quyền.'
      );
      return;
    }
    setClsSaving(true);
    try {
      const resolvedTeacherEmail = isTeacher
        ? (editingClass?.teacherEmail || teacherProfile?.email || clsTeacherEmail)
            .trim()
            .toLowerCase()
        : clsTeacherEmail.trim().toLowerCase();
      const matchedTeacher = isSuperadmin
        ? matchTeacherByEmail(teachers, resolvedTeacherEmail)
        : null;
      const effectiveTeacherId = isTeacher
        ? teacherId
        : clsTeacherId || matchedTeacher?.id || '';
      const effectiveTeacherUid = isTeacher
        ? adminUid
        : clsTeacherUid || matchedTeacher?.claimedUid || '';
      const effectiveTeacherName = isTeacher
        ? teacherProfile?.fullName || clsTeacherName
        : clsTeacherName || matchedTeacher?.fullName || '';

      const res = await adminSaveClassGroup(
        adminUid,
        {
          classCode: clsCode,
          className: clsName,
          subject: clsSubject,
          teacherId: effectiveTeacherId,
          teacherUid: effectiveTeacherUid,
          teacherName: effectiveTeacherName,
          teacherEmail: resolvedTeacherEmail,
          schedule: clsSchedule,
          description: clsDescription,
        },
        {
          isEdit: Boolean(editingClass),
          status: isTeacher
            ? teacherCanAutoApproveClasses && !editingClass
              ? 'active'
              : editingClass?.status ?? 'pending_approval'
            : editingClass?.status ?? 'active',
          isTeacherActor: isTeacher,
          teacherAutoApprove: isTeacher && teacherCanAutoApproveClasses,
          resubmitIfRejected: Boolean(editingClass && editingClass.status === 'rejected'),
          knownTeachers: teachers,
        }
      );
      if (!res.ok) {
        setClsError(res.errorVi);
        return;
      }
      setSelectedClassId(res.classId);
      setLastSavedClass({
        id: res.classId,
        classCode: res.classCode,
        className: clsName.trim() || res.classCode,
        subject: clsSubject,
        status: res.status,
      });
      setClsSuccess(
        editingClass
          ? isTeacher && editingClass.status === 'rejected'
            ? res.status === 'active'
              ? `Đã cập nhật và mở lớp ${res.classCode} hoạt động ngay.`
              : `Đã cập nhật và gửi lại lớp ${res.classCode} cho Superadmin duyệt.`
            : `Đã cập nhật thông tin lớp ${res.classCode}.`
          : isTeacher
          ? res.status === 'active'
            ? `Đã tạo & mở lớp ${res.classCode} (${SUBJECT_INFO[clsSubject].label}) hoạt động ngay! Bạn có thể cấp tài khoản học sinh cho lớp này.`
            : `Đã tạo đề xuất lớp ${res.classCode} (${SUBJECT_INFO[clsSubject].label}). Lớp đã được gửi lên hàng chờ duyệt của Superadmin.`
          : `Đã tạo & mở lớp ${res.classCode} (${SUBJECT_INFO[clsSubject].label}) hoạt động ngay.`
      );
      handleResetClassForm();
      onRefreshData?.();
    } catch (error) {
      setClsError(
        formatFriendlyFirestoreError(
          error,
          editingClass ? 'cập nhật lớp học' : 'tạo lớp học mới'
        )
      );
    } finally {
      setClsSaving(false);
    }
  };

  const handleAssignCheckedToClass = async () => {
    if (!selectedClass || selectedAssignIds.length === 0) return;
    setAssignBusy(true);
    setAssignNotice(null);
    try {
      const targets = selectedAssignIds
        .map((id) => accountsById.get(id))
        .filter((a): a is ProvisionedStudentAccount => Boolean(a));
      const res = await adminAssignStudentsToClass(selectedClass, targets, {
        isTeacherActor: isTeacher,
        teacherId,
      });
      setSelectedAssignIds([]);
      setAssignNotice(
        `Đã thêm ${res.assignedCount} học sinh vào lớp ${selectedClass.classCode} (${selectedClass.className}).`
      );
      onRefreshData?.();
    } catch (error) {
      setAssignNotice(formatFriendlyFirestoreError(error, 'xếp học sinh vào lớp'));
    } finally {
      setAssignBusy(false);
    }
  };

  const handleAssignByPastedCodes = async () => {
    if (!selectedClass) return;
    const rawTokens = pasteCodesText
      .split(/[\s,;]+/)
      .map((t) => normalizeStudentCode(t))
      .filter(Boolean);
    const uniqueTokens = Array.from(new Set(rawTokens));
    if (uniqueTokens.length === 0) {
      setAssignNotice('Vui lòng nhập hoặc dán ít nhất 1 mã học sinh.');
      return;
    }

    const matched: ProvisionedStudentAccount[] = [];
    const notFound: string[] = [];
    for (const code of uniqueTokens) {
      const acc = accountsByCode.get(code);
      if (acc) matched.push(acc);
      else notFound.push(code);
    }

    if (matched.length === 0) {
      setAssignNotice(`Không tìm thấy tài khoản nào khớp mã: ${notFound.join(', ')}.`);
      return;
    }

    setAssignBusy(true);
    setAssignNotice(null);
    try {
      const res = await adminAssignStudentsToClass(selectedClass, matched, {
        isTeacherActor: isTeacher,
        teacherId,
      });
      setPasteCodesText('');
      setAssignNotice(
        notFound.length > 0
          ? `Đã xếp ${res.assignedCount} học sinh vào lớp ${selectedClass.classCode}. Mã chưa tồn tại: ${notFound.join(', ')}.`
          : `Đã xếp ${res.assignedCount} học sinh vào lớp ${selectedClass.classCode} thành công.`
      );
      onRefreshData?.();
    } catch (error) {
      setAssignNotice(formatFriendlyFirestoreError(error, 'xếp học sinh theo mã'));
    } finally {
      setAssignBusy(false);
    }
  };

  // Single create form state
  const [studentCode, setStudentCode] = useState(() =>
    generateUniqueStudentCode(new Set(accounts.map((a) => a.studentCode)))
  );
  const [initialPassword, setInitialPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [showInitialPassword, setShowInitialPassword] = useState(true);
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState('Lớp 6');
  const [singleClassCode, setSingleClassCode] = useState('');
  const [singleSubject, setSingleSubject] = useState<CourseSubject>('blockly');
  const [targetAward, setTargetAward] = useState('Huy chương Vàng Vòng Chung kết QG');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<{
    studentCode: string;
    password: string;
    fullName: string;
    email: string;
    classCode: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Excel batch import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [defaultBatchSchool, setDefaultBatchSchool] = useState('THCS FPT Cầu Giấy');
  const [defaultBatchClassCode, setDefaultBatchClassCode] = useState('');
  const [excelRows, setExcelRows] = useState<ExcelImportRow[]>([]);
  const [excelError, setExcelError] = useState<string | null>(null);
  const [excelImporting, setExcelImporting] = useState(false);
  const [batchCreatedResult, setBatchCreatedResult] = useState<{
    created: Array<{
      accountId: string;
      studentCode: string;
      fullName: string;
      password: string;
      school: string;
      grade: string;
      classCode: string;
      email: string;
      phone?: string;
      targetAward: string;
      notes: string;
    }>;
    skippedCount: number;
  } | null>(null);

  // Password edit / reset modal state
  const [passwordModalAccount, setPasswordModalAccount] =
    useState<ProvisionedStudentAccount | null>(null);
  const [nextPasswordInput, setNextPasswordInput] = useState('');
  const [showModalPassword, setShowModalPassword] = useState(true);
  const [passwordModalError, setPasswordModalError] = useState<string | null>(null);
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordSavedValue, setPasswordSavedValue] = useState<string | null>(null);

  // Edit info modal state
  const [editingAccount, setEditingAccount] =
    useState<ProvisionedStudentAccount | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editGrade, setEditGrade] = useState('Lớp 6');
  const [editClassCode, setEditClassCode] = useState('');
  const [editSubject, setEditSubject] = useState<CourseSubject>('blockly');
  const [editTarget, setEditTarget] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Confirm delete student state
  const [confirmDeleteAccount, setConfirmDeleteAccount] =
    useState<ProvisionedStudentAccount | null>(null);

  // Student progress inspection drawer
  const [inspectedStudent, setInspectedStudent] = useState<{
    account: ProvisionedStudentAccount;
    attempts: ExamAttempt[];
    loading: boolean;
  } | null>(null);
  const [studentListError, setStudentListError] = useState<string | null>(null);

  // Support chatbot inbox reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);
  const [replyErrorById, setReplyErrorById] = useState<Record<string, string>>({});
  const [replySuccessById, setReplySuccessById] = useState<Record<string, boolean>>({});
  const [supportSearchQuery, setSupportSearchQuery] = useState('');
  const [supportStatusFilter, setSupportStatusFilter] = useState<'all' | 'open' | 'replied'>('all');
  const [selectedSupportId, setSelectedSupportId] = useState<string>('');
  const [supportVisibleLimit, setSupportVisibleLimit] = useState<number>(20);

  const usersByProfileId = useMemo(() => {
    const map = new Map<string, UserAccountDoc>();
    for (const u of users) map.set(u.uid, u);
    return map;
  }, [users]);

  const stats = useMemo(() => {
    const total = accounts.length;
    const active = accounts.filter((a) => a.status === 'active').length;
    const activated = accounts.filter(
      (a) => Boolean(a.claimedUid) || usersByProfileId.has(a.id)
    ).length;
    const suspended = accounts.filter((a) => a.status === 'suspended').length;
    return { total, active, activated, suspended };
  }, [accounts, usersByProfileId]);

  const filteredAccounts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return accounts.filter((acc) => {
      const hasLoggedIn = Boolean(acc.claimedUid) || usersByProfileId.has(acc.id);
      if (statusFilter === 'active' && acc.status !== 'active') return false;
      if (statusFilter === 'suspended' && acc.status !== 'suspended') return false;
      if (statusFilter === 'unclaimed' && hasLoggedIn) return false;

      if (classFilter === 'unassigned' && acc.classId) return false;
      if (
        classFilter !== 'all' &&
        classFilter !== 'unassigned' &&
        acc.classId !== classFilter
      ) {
        return false;
      }

      if (!q) return true;
      return (
        acc.fullName.toLowerCase().includes(q) ||
        acc.studentCode.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.school.toLowerCase().includes(q) ||
        (acc.classCode ?? '').toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, statusFilter, classFilter, usersByProfileId]);

  const handleCopyCredentials = async (payload: {
    studentCode: string;
    fullName: string;
    password?: string;
    classCode?: string;
  }) => {
    const appUrl = window.location.origin;
    const lines = [
      `Tài khoản luyện thi HKICO Arena`,
      `Học sinh: ${payload.fullName}`,
      `Mã học sinh: ${payload.studentCode}`,
    ];
    if (payload.classCode) {
      lines.push(`Mã lớp: ${payload.classCode}`);
    }
    if (payload.password) {
      lines.push(`Mật khẩu đăng nhập: ${payload.password}`);
    }
    lines.push(`Link vào thi: ${appUrl}`);

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedKey(payload.studentCode);
      window.setTimeout(() => setCopiedKey(null), 2200);
    } catch {
      // Ignore clipboard failures
    }
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreatedNotice(null);
    setCreating(true);
    try {
      const selectedSingleClass = classes.find(
        (c) => c.classCode === singleClassCode
      );
      const res = await adminProvisionStudentAccount(
        adminUid,
        {
          studentCode,
          password: initialPassword,
          email,
          phone,
          fullName,
          school,
          grade,
          classCode: singleClassCode,
          preferredSubject: selectedSingleClass ? selectedSingleClass.subject : singleSubject,
          targetAward,
          notes,
        },
        {
          isTeacherActor: isTeacher,
          teacherId,
        }
      );
      if (!res.ok) {
        setFormError(res.errorVi);
        return;
      }
      setCreatedNotice({
        studentCode: res.studentCode,
        password: res.password,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
        classCode: singleClassCode,
      });
      setFullName('');
      setPhone('');
      setEmail('');
      setNotes('');
      const nextUsed = new Set(existingCodesSet);
      nextUsed.add(res.studentCode);
      setStudentCode(generateUniqueStudentCode(nextUsed));
      setInitialPassword(DEFAULT_STUDENT_PASSWORD);
      onRefreshData?.();
    } catch (error) {
      setFormError(
        formatFriendlyFirestoreError(error, 'cấp tài khoản học sinh')
      );
    } finally {
      setCreating(false);
    }
  };

  // --- Excel Import Handlers ---
  const handleDownloadSampleExcel = async () => {
    const sampleRows = buildSampleExcelRows(
      existingCodesSet,
      defaultBatchSchool,
      5,
      defaultBatchClassCode
    );
    await downloadAccountsExcel(
      sampleRows,
      `mau-danh-sach-hoc-sinh-hkico-${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const handleSelectExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setExcelError(null);
    setBatchCreatedResult(null);
    try {
      const rawRows = await parseSpreadsheetFile(file);
      if (rawRows.length === 0) {
        setExcelError('Tệp Excel trống hoặc không đọc được dữ liệu.');
        return;
      }
      const normalized = normalizeExcelImportRows(
        rawRows,
        existingCodesSet,
        existingEmailsSet,
        defaultBatchSchool,
        defaultBatchClassCode
      );
      if (normalized.length === 0) {
        setExcelError('Không tìm thấy dòng học sinh nào trong tệp.');
        return;
      }
      setExcelRows(normalized);
    } catch (error) {
      setExcelError(
        error instanceof Error
          ? `Không đọc được tệp Excel: ${error.message}`
          : 'Không thể đọc tệp Excel. Hãy thử dùng tệp .xlsx mẫu.'
      );
    }
  };

  const handleGenerateSamplePreviewRows = () => {
    setExcelError(null);
    setBatchCreatedResult(null);
    const sample = buildSampleExcelRows(
      existingCodesSet,
      defaultBatchSchool,
      5,
      defaultBatchClassCode
    );
    setExcelRows(sample);
  };

  const handleRegenerateCodesAndPasswords = () => {
    const used = new Set(existingCodesSet);
    setExcelRows((prev) =>
      prev.map((row) => {
        const nextCode = generateUniqueStudentCode(used);
        const nextPw =
          row.password && row.password.trim().length >= 4
            ? row.password
            : DEFAULT_STUDENT_PASSWORD;
        return {
          ...row,
          studentCode: nextCode,
          password: nextPw,
          codeAutoGenerated: true,
        };
      })
    );
  };

  const handleConfirmBatchImport = async () => {
    const validRows = excelRows.filter((r) => r.valid);
    if (validRows.length === 0) {
      setExcelError('Không có dòng hợp lệ nào để cấp tài khoản.');
      return;
    }
    setExcelError(null);
    setExcelImporting(true);
    try {
      const res = await adminBatchProvisionStudentAccounts(adminUid, validRows, {
        isTeacherActor: isTeacher,
        teacherId,
      });
      setBatchCreatedResult({
        created: res.created,
        skippedCount: res.skipped.length,
      });
      setExcelRows([]);
      onRefreshData?.();
      if (res.skipped.length > 0) {
        setExcelError(
          res.skipped
            .slice(0, 3)
            .map((s) => `${s.fullName || s.studentCode}: ${s.reasonVi}`)
            .join(' · ')
        );
      }
    } catch (error) {
      setExcelError(
        error instanceof Error
          ? `Lỗi khi cấp tài khoản hàng loạt: ${error.message}`
          : 'Không thể cấp tài khoản hàng loạt.'
      );
    } finally {
      setExcelImporting(false);
    }
  };

  // --- Password Edit / Reset Handlers ---
  const openPasswordModal = (acc: ProvisionedStudentAccount) => {
    setPasswordModalAccount(acc);
    setNextPasswordInput(DEFAULT_STUDENT_PASSWORD);
    setShowModalPassword(true);
    setPasswordModalError(null);
    setPasswordSavedValue(null);
  };

  const handleSavePassword = async (passwordToSave: string) => {
    if (!passwordModalAccount) return;
    setPasswordModalError(null);
    setPasswordSaving(true);
    try {
      const res = await adminSetOrResetStudentPassword(
        adminUid,
        passwordModalAccount,
        passwordToSave
      );
      if (!res.ok) {
        setPasswordModalError(res.errorVi);
        return;
      }
      setNextPasswordInput(res.newPassword);
      setPasswordSavedValue(res.newPassword);
    } catch (error) {
      setPasswordModalError(
        formatFriendlyFirestoreError(error, 'cập nhật mật khẩu học sinh')
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  // --- Edit Info Modal Handlers ---
  const openEditModal = (acc: ProvisionedStudentAccount) => {
    const linkedUser =
      usersByProfileId.get(acc.id) ??
      (acc.claimedUid ? usersByProfileId.get(acc.claimedUid) : undefined);
    const currentGrade = resolveCurrentGrade(
      acc.grade,
      acc.gradeBaseYear,
      acc.createdAt
    );
    setEditingAccount(acc);
    setEditFullName(linkedUser?.displayName || acc.fullName);
    setEditPhone(linkedUser?.phone || acc.phone || '');
    setEditEmail(acc.email);
    setEditSchool(linkedUser?.school || acc.school);
    setEditGrade(currentGrade);
    setEditClassCode(acc.classCode ?? '');
    const assignedCls = classes.find((c) => c.classCode === (acc.classCode ?? ''));
    setEditSubject(
      assignedCls?.subject ?? acc.preferredSubject ?? getSubjectByGrade(currentGrade)
    );
    setEditTarget(acc.targetAward);
    setEditNotes(acc.notes);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAccount) return;
    setSavingEdit(true);
    setEditError(null);
    try {
      const selectedEditClass = classes.find((c) => c.classCode === editClassCode);
      const res = await adminUpdateStudentAccount(
        editingAccount,
        {
          fullName: editFullName,
          phone: editPhone,
          email: editEmail,
          school: editSchool,
          grade: editGrade,
          classCode: editClassCode,
          preferredSubject: selectedEditClass ? selectedEditClass.subject : editSubject,
          targetAward: editTarget,
          notes: editNotes,
          status: editingAccount.status,
        },
        { isTeacherActor: isTeacher }
      );
      if (!res.ok) {
        setEditError(res.errorVi);
        return;
      }
      setEditingAccount(null);
      onRefreshData?.();
    } catch (error) {
      setEditError(
        formatFriendlyFirestoreError(error, 'cập nhật thông tin học sinh')
      );
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleSuspend = async (acc: ProvisionedStudentAccount) => {
    setStudentListError(null);
    const nextStatus = acc.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await adminUpdateStudentAccount(
        acc,
        {
          fullName: acc.fullName,
          phone: acc.phone ?? '',
          email: acc.email,
          school: acc.school,
          grade: resolveCurrentGrade(acc.grade, acc.gradeBaseYear, acc.createdAt),
          classCode: acc.classCode ?? '',
          targetAward: acc.targetAward,
          notes: acc.notes,
          status: nextStatus,
        },
        { isTeacherActor: isTeacher }
      );
      if (!res.ok) {
        setStudentListError(res.errorVi);
      } else {
        onRefreshData?.();
      }
    } catch (error) {
      setStudentListError(
        formatFriendlyFirestoreError(error, 'cập nhật trạng thái học sinh')
      );
    }
  };

  const handleInspectStudent = async (acc: ProvisionedStudentAccount) => {
    setStudentListError(null);
    setInspectedStudent({ account: acc, attempts: [], loading: true });
    try {
      const list = await adminLoadStudentAttempts(acc.id, acc.claimedUid);
      setInspectedStudent({ account: acc, attempts: list, loading: false });
    } catch (error) {
      setInspectedStudent(null);
      setStudentListError(
        formatFriendlyFirestoreError(error, `tải lịch sử làm bài của ${acc.fullName}`)
      );
    }
  };

  const inspectedSubject = useMemo<CourseSubject>(() => {
    if (!inspectedStudent) return 'blockly';
    const cls = inspectedStudent.account.classId
      ? classesById.get(inspectedStudent.account.classId)
      : undefined;
    if (cls) return cls.subject;
    return (
      inspectedStudent.account.preferredSubject ??
      getSubjectByGrade(inspectedStudent.account.grade)
    );
  }, [inspectedStudent, classesById]);

  const inspectedWeakTopics = useMemo(() => {
    if (!inspectedStudent || inspectedStudent.attempts.length === 0) return [];
    return analyzeTopicPerformance(inspectedStudent.attempts).filter(
      (t) => t.totalAttempted > 0
    );
  }, [inspectedStudent]);

  const validExcelCount = useMemo(
    () => excelRows.filter((r) => r.valid).length,
    [excelRows]
  );

  const openSupportCount = useMemo(
    () => supportMessages.filter((m) => m.status === 'open').length,
    [supportMessages]
  );

  const repliedSupportCount = useMemo(
    () => supportMessages.filter((m) => m.status === 'replied').length,
    [supportMessages]
  );

  const filteredSupportMessages = useMemo(() => {
    const q = supportSearchQuery.trim().toLowerCase();
    return supportMessages.filter((m) => {
      if (supportStatusFilter === 'open' && m.status !== 'open') return false;
      if (supportStatusFilter === 'replied' && m.status !== 'replied') return false;
      if (!q) return true;
      return (
        m.studentCode.toLowerCase().includes(q) ||
        m.studentName.toLowerCase().includes(q) ||
        m.contactEmail.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.message.toLowerCase().includes(q) ||
        m.adminReply.toLowerCase().includes(q)
      );
    });
  }, [supportMessages, supportSearchQuery, supportStatusFilter]);

  const visibleSupportMessages = useMemo(
    () => filteredSupportMessages.slice(0, supportVisibleLimit),
    [filteredSupportMessages, supportVisibleLimit]
  );

  const activeSupportMessage = useMemo(() => {
    if (filteredSupportMessages.length === 0) return null;
    return (
      filteredSupportMessages.find((m) => m.id === selectedSupportId) ??
      filteredSupportMessages.find((m) => m.status === 'open') ??
      filteredSupportMessages[0]
    );
  }, [filteredSupportMessages, selectedSupportId]);

  const SUPPORT_QUICK_REPLIES = [
    {
      label: 'Nạp Xu & SePay QR',
      text: 'Chào em/phụ huynh! Hệ thống đã kiểm tra ví Xu & giao dịch SePay QR. Vui lòng giữ nguyên nội dung chuyển khoản khi quét mã VietQR để hệ thống đối soát và cộng Xu tự động sau vài giây. Nếu cần hỗ trợ thêm, hãy nhắn mã giao dịch tại đây nhé!',
    },
    {
      label: 'Cấp lại mật khẩu',
      text: 'Chào em! Quản trị viên đã tiếp nhận yêu cầu kiểm tra tài khoản & đặt lại mật khẩu học sinh. Em hãy thử đăng nhập lại bằng Mã học sinh được cấp (hoặc liên hệ giáo viên chủ nhiệm để nhận mật khẩu mới nhé).',
    },
    {
      label: 'Hướng dẫn Gia sư AI',
      text: 'Chào em! Em có thể bấm trực tiếp nút "Hỏi Chatbot: Vì sao em sai?" ngay sau khi nộp bài thi để Gia sư AI 3D giải thích chi tiết từng bước và gợi ý bài tập cùng chuyên đề nhé!',
    },
    {
      label: 'Đã xử lý xong',
      text: 'Chào em/phụ huynh! Yêu cầu hỗ trợ của em đã được Superadmin kiểm tra và xử lý hoàn tất trên hệ thống HKICO Arena. Chúc em ôn tập thật tốt!',
    },
  ] as const;

  const handleSendAdminSupportReply = async (msg: SupportMessage) => {
    const draft = (replyDrafts[msg.id] ?? '').trim();
    if (!draft) {
      setReplyErrorById((prev) => ({
        ...prev,
        [msg.id]: 'Vui lòng nhập nội dung phản hồi.',
      }));
      return;
    }
    setReplySendingId(msg.id);
    setReplyErrorById((prev) => ({ ...prev, [msg.id]: '' }));
    setReplySuccessById((prev) => ({ ...prev, [msg.id]: false }));
    try {
      const res = await adminReplySupportMessage(msg.id, draft);
      if (!res.ok) {
        setReplyErrorById((prev) => ({ ...prev, [msg.id]: res.errorVi }));
        return;
      }
      setReplyDrafts((prev) => ({ ...prev, [msg.id]: '' }));
      setReplySuccessById((prev) => ({ ...prev, [msg.id]: true }));
      onRefreshData?.();
    } catch (error) {
      setReplyErrorById((prev) => ({
        ...prev,
        [msg.id]: formatFriendlyFirestoreError(error, 'gửi phản hồi hỗ trợ'),
      }));
    } finally {
      setReplySendingId(null);
    }
  };

  const classApprovalBadge = (status: ClassGroup['status']) => {
    if (status === 'pending_approval') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
          <Clock className="h-3 w-3" aria-hidden="true" /> Chờ duyệt
        </span>
      );
    }
    if (status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-800">
          <AlertCircle className="h-3 w-3" aria-hidden="true" /> Từ chối
        </span>
      );
    }
    if (status === 'archived') {
      return (
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-bold text-slate-700">
          Lưu trữ
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
        <CheckCircle2 className="h-3 w-3" aria-hidden="true" /> Hoạt động
      </span>
    );
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6">
      {/* Top Header Banner matching SteamLab TL Design System */}
      <header className="surface-card rounded-3xl p-5 sm:p-6 border border-sky-200/80 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B2242] to-[#0099D6] px-3 py-1 text-[11px] font-bold text-white shadow-2xs">
            <ShieldCheck className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
            {isSuperadmin
              ? 'Superadmin Control Center · SteamLab TL'
              : `Không gian Giáo viên · ${teacherProfile?.teacherCode || 'GV'}`}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0B2242]">
            {isSuperadmin
              ? 'Quản trị Hệ sinh thái SteamLab TL'
              : `Không gian Giảng dạy · ${teacherProfile?.fullName || 'Giáo viên'}`}
          </h1>
          <p className="text-sm text-slate-600">
            {isSuperadmin
              ? 'Theo dõi báo cáo tăng trưởng, quản lý giáo viên/học sinh, thanh toán VietQR, đánh giá & hồ sơ pháp lý.'
              : teacherCanAutoApproveClasses
              ? 'Tự mở lớp học hoạt động ngay, cấp tài khoản học sinh lớp mình dạy và theo dõi chi tiết kết quả làm bài.'
              : 'Đề xuất tạo lớp học (chờ Superadmin duyệt), quản lý tài khoản học sinh lớp mình dạy và theo dõi chi tiết kết quả làm bài.'}
          </p>
        </div>

        {onOpenMessaging && (
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {isTeacher && (
              <button
                type="button"
                onClick={() =>
                  onOpenMessaging({
                    nonce: Date.now(),
                    kind: 'teacher_superadmin',
                    requestCategory: 'general',
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl steam-cta-orange px-3.5 py-2 text-xs font-extrabold text-slate-950 cursor-pointer"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                Nhắn xin cấp quyền Superadmin
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenMessaging()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-sky-50 px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-sky-100 cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-[#0099D6]" aria-hidden="true" />
              Mở Trung tâm Tin nhắn
            </button>
          </div>
        )}
      </header>

      {/* Scalable Grouped Sub-navigation */}
      {isSuperadmin ? (() => {
        const superadminGroups: Array<{
          groupId: string;
          groupLabel: string;
          items: Array<{ id: ConsoleSection; label: string; icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> }>;
        }> = [
          {
            groupId: 'analytics',
            groupLabel: 'Điều hành & Tăng trưởng',
            items: [
              { id: 'overview', label: 'Tổng quan Biểu đồ', icon: LayoutDashboard },
              { id: 'traffic', label: 'Lượng truy cập', icon: Activity },
            ],
          },
          {
            groupId: 'academic',
            groupLabel: 'Giảng dạy & Học viên',
            items: [
              { id: 'teachers', label: `Giáo viên (${teachers.length})`, icon: GraduationCap },
              {
                id: 'classes',
                label:
                  pendingApprovalClasses.length > 0
                    ? `Lớp học (${classes.length}) · ${pendingApprovalClasses.length} chờ`
                    : `Lớp học (${classes.length})`,
                icon: BookOpen,
              },
              { id: 'students', label: `Học sinh (${accounts.length})`, icon: Users },
              { id: 'assignments', label: `Giao đề (${assignedExams.length})`, icon: ClipboardCheck },
              { id: 'tracking', label: 'Theo dõi bài làm', icon: BarChart3 },
            ],
          },
          {
            groupId: 'finance',
            groupLabel: 'Tài chính & Nạp Xu',
            items: [
              {
                id: 'payments',
                label:
                  pendingPaymentOrders.length > 0
                    ? `Thanh toán VietQR (${pendingPaymentOrders.length})`
                    : 'Thanh toán & Nạp Xu',
                icon: Wallet,
              },
            ],
          },
          {
            groupId: 'care_legal',
            groupLabel: 'Chăm sóc & Pháp lý',
            items: [
              {
                id: 'support',
                label: openSupportCount > 0 ? `Hộp thư Chatbot (${openSupportCount})` : 'Hộp thư Chatbot',
                icon: Mail,
              },
              { id: 'ratings', label: 'Đánh giá 1–5★', icon: Star },
              { id: 'legal', label: 'Pháp lý & ĐKKD', icon: Scale },
            ],
          },
        ];

        const activeGroup =
          superadminGroups.find((g) => g.items.some((i) => i.id === activeSection)) ??
          superadminGroups[0];

        return (
          <nav
            aria-label="Phân nhóm quản trị hệ thống"
            className="rounded-2xl border border-sky-200/85 bg-white p-2.5 shadow-2xs space-y-2"
          >
            {/* Row 1: Group Category Switcher */}
            <div className="flex flex-wrap items-center gap-1.5 border-b border-slate-100 pb-2">
              {superadminGroups.map((group) => {
                const isGroupSelected = group.groupId === activeGroup.groupId;
                const alertCount =
                  group.groupId === 'academic'
                    ? pendingApprovalClasses.length
                    : group.groupId === 'finance'
                    ? pendingPaymentOrders.length
                    : group.groupId === 'care_legal'
                    ? openSupportCount
                    : 0;
                return (
                  <button
                    key={group.groupId}
                    type="button"
                    onClick={() => setActiveSection(group.items[0].id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition-colors cursor-pointer ${
                      isGroupSelected
                        ? 'bg-[#0B2242] text-amber-300 shadow-xs'
                        : 'bg-slate-50 text-slate-600 hover:bg-sky-50 hover:text-[#0B2242]'
                    }`}
                  >
                    <span>{group.groupLabel}</span>
                    {alertCount > 0 && (
                      <span className="rounded-full bg-[#FF8800] px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950 leading-none tabular-nums">
                        {alertCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Row 2: Child Sections within Selected Group */}
            <div className="flex flex-wrap items-center gap-1.5">
              {activeGroup.items.map((tab) => {
                const Icon = tab.icon;
                const active = activeSection === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSection(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-[#0099D6] to-blue-700 text-white shadow-xs'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                    }`}
                  >
                    <Icon className="h-4 w-4" aria-hidden={true} />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          </nav>
        );
      })() : (
        <nav
          aria-label="Phân khu giảng dạy"
          className="flex flex-wrap items-center gap-1.5 rounded-2xl border border-sky-200/85 bg-white p-1.5 shadow-2xs"
        >
          {(
            [
              { id: 'overview' as const, label: 'Tổng quan', icon: LayoutDashboard },
              { id: 'classes' as const, label: `Lớp học (${classes.length})`, icon: BookOpen },
              { id: 'assignments' as const, label: `Giao đề (${assignedExams.length})`, icon: ClipboardCheck },
              { id: 'students' as const, label: `Học sinh (${accounts.length})`, icon: Users },
              { id: 'tracking' as const, label: 'Theo dõi bài làm', icon: BarChart3 },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeSection === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveSection(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-gradient-to-r from-[#0B2242] to-[#0099D6] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-sky-50 hover:text-[#0B2242]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      )}

      {/* Global Pending Class Approval Alert for Superadmin (visible from every tab including overview) */}
      {isSuperadmin && pendingApprovalClasses.length > 0 && activeSection !== 'classes' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950"
        >
          <div className="flex items-center gap-2 font-semibold">
            <AlertCircle className="h-4 w-4 text-amber-700 shrink-0" aria-hidden="true" />
            <span>
              Đang có <strong>{pendingApprovalClasses.length}</strong> lớp học mới do Giáo viên đề xuất đang chờ Superadmin phê duyệt.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('classes')}
            className="rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-800 cursor-pointer"
          >
            Xem &amp; Duyệt ngay
          </button>
        </div>
      )}

      {/* Global Pending Coin Top-Up Orders Alert for Superadmin */}
      {isSuperadmin && pendingPaymentOrders.length > 0 && activeSection !== 'payments' && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-300 bg-emerald-50 px-4 py-3 text-xs text-emerald-950"
        >
          <div className="flex items-center gap-2 font-semibold">
            <Wallet className="h-4 w-4 text-emerald-700 shrink-0" aria-hidden="true" />
            <span>
              Có <strong>{pendingPaymentOrders.length}</strong> đơn nạp Xu đang chờ đối soát
              {reportedPaymentOrders.length > 0
                ? ` (${reportedPaymentOrders.length} đơn học sinh đã báo chuyển khoản)`
                : ''}
              .
            </span>
          </div>
          <button
            type="button"
            onClick={() => setActiveSection('payments')}
            className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 cursor-pointer"
          >
            Kiểm tra &amp; Duyệt nạp Xu
          </button>
        </div>
      )}

      {/* OVERVIEW TAB */}
      {activeSection === 'overview' && (
        <div className="space-y-6">
          {isSuperadmin ? (
            <SuperadminExecutiveCharts
              teachers={teachers}
              classes={classes}
              accounts={accounts}
              paymentOrders={effectivePaymentOrders}
              pendingApprovalsCount={pendingApprovalClasses.length}
              pendingPermissionCount={pendingPermissionRequests.length}
              onNavigateTab={(tab) => setActiveSection(tab)}
            />
          ) : (
            <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              <>
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Lớp đang giảng dạy</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                    {activeClasses.length}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Lớp chờ duyệt / Từ chối</span>
                    <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                    {classes.filter((c) => c.status === 'pending_approval' || c.status === 'rejected').length}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Học sinh lớp phụ trách</span>
                    <Users className="h-4 w-4 text-blue-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
                    {stats.total}
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                    <span>Đã kích hoạt làm bài</span>
                    <BarChart3 className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                  </div>
                  <p className="mt-2 font-mono text-2xl font-bold text-indigo-700 tabular-nums">
                    {stats.activated}
                  </p>
                </div>
              </>
            </section>
          )}

          {/* Quick Actions: Open Class & Provision Student Account */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="space-y-0.5">
              <h2 className="text-sm font-bold text-slate-900">
                Thao tác nhanh Lớp học &amp; Học sinh
              </h2>
              <p className="text-xs text-slate-500">
                {isSuperadmin
                  ? 'Mở lớp học mới, phân quyền mở lớp cho giáo viên hoặc cấp nhanh mã & mật khẩu cho học sinh.'
                  : teacherCanAutoApproveClasses
                  ? 'Bạn đã được cấp quyền Mở lớp trực tiếp — lớp tạo mới sẽ hoạt động ngay để cấp tài khoản học sinh.'
                  : 'Tạo đề xuất lớp mới hoặc cấp tài khoản học sinh cho các lớp đang hoạt động.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {teacherCanCreateClasses && (
                <button
                  type="button"
                  onClick={openNewClassCreationFlow}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Mở lớp
                </button>
              )}
              {teacherCanManageStudents && (
                <button
                  type="button"
                  onClick={() => openStudentProvisionForClass(activeClasses[0] ?? null)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Cấp tài khoản học sinh
                </button>
              )}
              {isSuperadmin && (
                <button
                  type="button"
                  onClick={() => setActiveSection('teachers')}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                >
                  <GraduationCap className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Phân quyền Giáo viên
                </button>
              )}
            </div>
          </div>

          {isTeacher && teacherProfile && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1.5">
                <div className="text-xs font-bold text-blue-900 uppercase tracking-wider">
                  Phạm vi quyền hạn được Superadmin cấp
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                  <span>Email: <strong>{teacherProfile.email}</strong></span>
                  <span>·</span>
                  <span>
                    Môn giảng dạy:{' '}
                    <strong>
                      {allowedTeacherSubjects.map((s) => SUBJECT_INFO[s].label).join(', ')}
                    </strong>
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      teacherCanAutoApproveClasses
                        ? 'bg-teal-100 text-teal-900'
                        : teacherCanCreateClasses
                        ? 'bg-indigo-100 text-indigo-800'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {teacherCanAutoApproveClasses
                      ? '✓ Mở lớp trực tiếp (hoạt động ngay)'
                      : teacherCanCreateClasses
                      ? '✓ Đề xuất tạo lớp (chờ duyệt)'
                      : '✕ Chưa bật quyền tạo lớp'}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      teacherCanManageStudents
                        ? 'bg-emerald-100 text-emerald-900'
                        : 'bg-slate-200 text-slate-700'
                    }`}
                  >
                    {teacherCanManageStudents
                      ? '✓ Cấp TK & Quản lý học sinh'
                      : '✕ Chưa bật quyền cấp TK học sinh'}
                  </span>
                </div>
              </div>
              {onOpenMessaging && (
                <button
                  type="button"
                  onClick={() =>
                    onOpenMessaging({
                      nonce: Date.now(),
                      kind: 'teacher_superadmin',
                      requestCategory: 'subject_access',
                    })
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-blue-300 px-3.5 py-2 text-xs font-semibold text-blue-800 hover:bg-blue-100 shrink-0 cursor-pointer"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Xin mở thêm môn / Quyền hạn
                </button>
              )}
            </div>
          )}

          {isSuperadmin && (
          <ClassApprovalPanel
            superadminUid={adminUid}
            classes={classes}
            onRefreshData={onRefreshData}
          />
          )}

          {isSuperadmin && pendingPermissionRequests.length > 0 && (
            <div className="rounded-2xl border border-purple-200 bg-purple-50/60 p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-purple-950 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-purple-700" aria-hidden="true" />
                  Yêu cầu cấp quyền từ Giáo viên ({pendingPermissionRequests.length})
                </h3>
                {onOpenMessaging && (
                  <button
                    type="button"
                    onClick={() => onOpenMessaging()}
                    className="text-xs font-semibold text-purple-800 hover:underline cursor-pointer"
                  >
                    Xử lý trong Tin nhắn →
                  </button>
                )}
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {pendingPermissionRequests.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl border border-purple-200 bg-white p-3.5 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-slate-900 truncate">{req.title}</div>
                      <div className="text-slate-600 truncate mt-0.5">
                        {req.lastMessageText || 'Đang chờ xử lý'}
                      </div>
                    </div>
                    {onOpenMessaging && (
                      <button
                        type="button"
                        onClick={() => {
                          const teacherPeerId = req.participantIds.find((p) => p !== 'SUPERADMIN');
                          const teacherPeerLabel =
                            (teacherPeerId && req.participantLabels[teacherPeerId]) ||
                            req.title;
                          onOpenMessaging({
                            nonce: Date.now(),
                            kind: 'teacher_superadmin',
                            peerId: teacherPeerId,
                            peerLabel: teacherPeerLabel,
                          });
                        }}
                        className="rounded-lg bg-purple-700 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-purple-800 shrink-0 cursor-pointer"
                      >
                        Xem & Duyệt
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick Subject Distribution & Shortcuts */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {SUBJECT_ORDER.map((subj) => {
              const subjClasses = classes.filter((c) => c.subject === subj);
              const subjStudents = accounts.filter(
                (a) => (a.preferredSubject ?? getSubjectByGrade(a.grade)) === subj
              );
              return (
                <div
                  key={subj}
                  className="rounded-2xl border border-slate-200 bg-white p-5 space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">
                      {SUBJECT_INFO[subj].title}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {SUBJECT_INFO[subj].gradeRange}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-600 pt-1">
                    <span>Số lớp: <strong className="text-slate-900">{subjClasses.length}</strong></span>
                    <span>Học sinh: <strong className="text-slate-900">{subjStudents.length}</strong></span>
                  </div>
                </div>
              );
            })}
          </div>

          {isSuperadmin && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-2xl border border-indigo-200/80 bg-gradient-to-br from-indigo-50/70 to-white p-5 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-indigo-900">
                    <Activity className="h-4 w-4 text-indigo-600" aria-hidden="true" />
                    <span>Theo dõi Lượng truy cập &amp; Tăng trưởng</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Xem biểu đồ truy cập mỗi ngày theo 24 khung giờ, theo tháng và theo năm.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('traffic')}
                  className="rounded-xl bg-indigo-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-800 shrink-0 cursor-pointer"
                >
                  Xem thống kê →
                </button>
              </div>

              <div className="rounded-2xl border border-amber-200/80 bg-gradient-to-br from-amber-50/70 to-white p-5 flex items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-950">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" aria-hidden="true" />
                    <span>Đánh giá 1–5 Sao &amp; Chăm sóc tự động</span>
                  </div>
                  <p className="text-xs text-slate-600">
                    Cấu hình câu nhắn tự động 1★–5★, hỏi thăm lý do dưới 3★ và cảm ơn học sinh, giáo viên.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSection('ratings')}
                  className="rounded-xl bg-amber-500 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-400 shrink-0 cursor-pointer"
                >
                  Quản lý đánh giá →
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TEACHERS TAB (Superadmin only) */}
      {activeSection === 'teachers' && isSuperadmin && (
        <TeacherManagementPanel
          superadminUid={adminUid}
          teachers={teachers}
          classes={classes}
          users={users}
          onRefreshData={onRefreshData}
          onMessageTeacher={
            onOpenMessaging
              ? (t) =>
                  onOpenMessaging({
                    nonce: Date.now(),
                    kind: 'teacher_superadmin',
                    peerId: t.id,
                    peerLabel: t.fullName,
                  })
              : undefined
          }
        />
      )}

      {/* ASSIGNMENTS TAB (Teacher & Superadmin assigned_exams CRUD) */}
      {activeSection === 'assignments' && (
        <TeacherExamAssignmentPanel
          role={isSuperadmin ? 'superadmin' : 'teacher'}
          adminUid={adminUid}
          teacherId={teacherId}
          teacherName={
            teacherProfile?.fullName ||
            (isSuperadmin ? 'Superadmin HKICO' : 'Giáo viên HKICO')
          }
          allowedSubjects={allowedTeacherSubjects}
          classes={classes}
          exams={exams}
          assignedExams={assignedExams}
          onRefreshData={onRefreshData}
        />
      )}

      {/* TRACKING TAB */}
      {activeSection === 'tracking' && (
        <StudentProgressMatrix
          classes={classes}
          accounts={accounts}
          exams={exams}
          allowedSubjects={allowedTeacherSubjects}
          onInspectStudent={(acc) => void handleInspectStudent(acc)}
          onCreateRoadmapForStudent={
            onOpenRoadmapStudio
              ? (acc) =>
                  onOpenRoadmapStudio({
                    targetType: 'student',
                    studentAccountId: acc.id,
                    classId: acc.classId || undefined,
                    subject: acc.preferredSubject,
                  })
              : undefined
          }
          onMessageStudent={
            onOpenMessaging
              ? (acc) =>
                  onOpenMessaging({
                    nonce: Date.now(),
                    kind: 'student_teacher',
                    peerId: acc.id,
                    peerLabel: `${acc.fullName} (${acc.studentCode})`,
                    classId: acc.classId ?? '',
                  })
              : undefined
          }
        />
      )}

      {/* CLASSES TAB */}
      {activeSection === 'classes' && (
      <div className="space-y-6">
      {isSuperadmin && (
        <ClassApprovalPanel
          superadminUid={adminUid}
          classes={classes}
          onRefreshData={onRefreshData}
        />
      )}
      <section
        aria-labelledby="classroom-mgmt-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <BookOpen className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 id="classroom-mgmt-heading" className="text-base font-bold text-slate-900">
                Quản lý Lớp học theo Mã lớp &amp; Giáo viên phụ trách ({classes.length})
              </h2>
              <p className="text-xs text-slate-500">
                {isTeacher
                  ? teacherCanAutoApproveClasses
                    ? 'Tài khoản của bạn có quyền Mở lớp trực tiếp: lớp tạo mới sẽ Hoạt động ngay để cấp tài khoản học sinh.'
                    : 'Lớp mới do Giáo viên tạo sẽ gửi Superadmin duyệt trước khi hoạt động và nhận học sinh.'
                  : 'Mỗi Mã lớp gắn liền với 1 nhóm môn (Scratch / Blockly / Python), giáo viên giảng dạy và danh sách bạn cùng lớp hiển thị trong hồ sơ học sinh.'}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {teacherCanCreateClasses && !editingClass && (
              <button
                type="button"
                onClick={openNewClassCreationFlow}
                className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-teal-800 whitespace-nowrap cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Mở lớp mới
              </button>
            )}
            {editingClass && (
              <button
                type="button"
                onClick={handleResetClassForm}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                + Chuyển sang mở lớp mới
              </button>
            )}
          </div>
        </div>

        {/* Teacher Capability Notice if Class Creation is Disabled */}
        {isTeacher && !teacherCanCreateClasses && !editingClass && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>
              Superadmin hiện chưa bật quyền <strong>Tạo / Mở lớp học mới</strong> cho tài khoản Giáo viên của bạn. Bạn vẫn có thể quản lý các lớp đã được phân công.
            </span>
            {onOpenMessaging && (
              <button
                type="button"
                onClick={() =>
                  onOpenMessaging({
                    nonce: Date.now(),
                    kind: 'teacher_superadmin',
                    requestCategory: 'class_approval',
                  })
                }
                className="rounded-lg bg-amber-700 px-3 py-1.5 font-bold text-white hover:bg-amber-800 cursor-pointer shrink-0"
              >
                Nhắn xin mở quyền tạo lớp
              </button>
            )}
          </div>
        )}

        {/* Create / Edit Class Form */}
        <form onSubmit={handleSaveClassGroup} className="space-y-4">
          {clsError && (
            <p
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
            >
              {clsError}
            </p>
          )}
          {clsSuccess && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-900 flex flex-wrap items-center justify-between gap-2">
              <span>{clsSuccess}</span>
              {lastSavedClass &&
                lastSavedClass.status === 'active' &&
                teacherCanManageStudents && (
                  <button
                    type="button"
                    onClick={() => openStudentProvisionForClass(lastSavedClass)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 cursor-pointer shrink-0"
                  >
                    <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Cấp tài khoản HS cho lớp {lastSavedClass.classCode} →
                  </button>
                )}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label htmlFor="cls-code" className="text-xs font-semibold text-slate-700 block">
                Mã lớp *
              </label>
              <input
                id="cls-code"
                type="text"
                required
                disabled={Boolean(editingClass)}
                value={clsCode}
                onChange={(e) => setClsCode(normalizeClassCode(e.target.value))}
                placeholder="Ví dụ: BLOCKLY-6A"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 disabled:bg-slate-100 disabled:text-slate-500 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-name" className="text-xs font-semibold text-slate-700 block">
                Tên lớp học *
              </label>
              <input
                id="cls-name"
                type="text"
                required
                value={clsName}
                onChange={(e) => setClsName(e.target.value)}
                placeholder="Ví dụ: Đội tuyển Blockly Khối 6A"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-subject" className="text-xs font-semibold text-slate-700 block">
                Nhóm môn học *
              </label>
              <select
                id="cls-subject"
                value={clsSubject}
                disabled={Boolean(editingClass && isTeacher)}
                onChange={(e) => setClsSubject(e.target.value as CourseSubject)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 focus:border-blue-600 focus:outline-none"
              >
                {allowedTeacherSubjects.map((subj) => (
                  <option key={subj} value={subj}>
                    {SUBJECT_INFO[subj].shortTitle}
                  </option>
                ))}
              </select>
            </div>

            {isSuperadmin && teachers.length > 0 ? (
              <div className="space-y-1">
                <label htmlFor="cls-teacher-select" className="text-xs font-semibold text-slate-700 block">
                  Chọn nhanh Giáo viên (hoặc nhập tay)
                </label>
                <select
                  id="cls-teacher-select"
                  value={clsTeacherId}
                  onChange={(e) => {
                    const tid = e.target.value;
                    setClsTeacherId(tid);
                    const found = teachers.find((t) => t.id === tid);
                    if (found) {
                      setClsTeacherName(found.fullName);
                      setClsTeacherEmail(found.email);
                      setClsTeacherUid(found.claimedUid ?? '');
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                >
                  <option value="">— Tự nhập thông tin giáo viên —</option>
                  {teachers
                    .filter((t) => t.status === 'active')
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName} ({t.teacherCode})
                      </option>
                    ))}
                </select>
              </div>
            ) : (
              <div className="space-y-1">
                <label htmlFor="cls-teacher" className="text-xs font-semibold text-slate-700 block">
                  Giáo viên phụ trách *
                </label>
                <input
                  id="cls-teacher"
                  type="text"
                  required
                  readOnly={isTeacher}
                  value={clsTeacherName}
                  onChange={(e) => setClsTeacherName(e.target.value)}
                  placeholder="Ví dụ: Thầy Nguyễn Thành Luân"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 read-only:bg-slate-100 focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {isSuperadmin && teachers.length > 0 && (
              <div className="space-y-1">
                <label htmlFor="cls-teacher" className="text-xs font-semibold text-slate-700 block">
                  Tên giáo viên hiển thị *
                </label>
                <input
                  id="cls-teacher"
                  type="text"
                  required
                  value={clsTeacherName}
                  onChange={(e) => setClsTeacherName(e.target.value)}
                  placeholder="Ví dụ: Thầy Nguyễn Thành Luân"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                />
              </div>
            )}
            <div className="space-y-1">
              <label htmlFor="cls-teacher-email" className="text-xs font-semibold text-slate-700 block">
                Email giáo viên
              </label>
              <input
                id="cls-teacher-email"
                type="email"
                readOnly={isTeacher}
                value={clsTeacherEmail}
                onChange={(e) => {
                  const nextEmail = e.target.value;
                  setClsTeacherEmail(nextEmail);
                  if (isSuperadmin) {
                    const matched = matchTeacherByEmail(teachers, nextEmail);
                    setClsTeacherId(matched?.id ?? '');
                    setClsTeacherUid(matched?.claimedUid ?? '');
                    if (matched && !clsTeacherName.trim()) {
                      setClsTeacherName(matched.fullName);
                    }
                  }
                }}
                placeholder="giaovien@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 read-only:bg-slate-100 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-schedule" className="text-xs font-semibold text-slate-700 block">
                Lịch học
              </label>
              <input
                id="cls-schedule"
                type="text"
                value={clsSchedule}
                onChange={(e) => setClsSchedule(e.target.value)}
                placeholder="Ví dụ: Thứ 4 & Thứ 6 · 19:00–20:30"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="cls-desc" className="text-xs font-semibold text-slate-700 block">
                Mô tả lớp học
              </label>
              <input
                id="cls-desc"
                type="text"
                value={clsDescription}
                onChange={(e) => setClsDescription(e.target.value)}
                placeholder="Mục tiêu giải thưởng, ghi chú..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            {editingClass && (
              <button
                type="button"
                onClick={handleResetClassForm}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hủy chỉnh sửa
              </button>
            )}
            <button
              type="submit"
              disabled={clsSaving || (isTeacher && !editingClass && !teacherCanCreateClasses)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              {clsSaving
                ? 'Đang lưu...'
                : editingClass
                ? isTeacher && editingClass.status === 'rejected'
                  ? teacherCanAutoApproveClasses
                    ? `Cập nhật & Mở lớp ${editingClass.classCode}`
                    : `Cập nhật & Gửi duyệt lại ${editingClass.classCode}`
                  : `Lưu cập nhật lớp ${editingClass.classCode}`
                : isTeacher
                ? teacherCanAutoApproveClasses
                  ? 'Tạo & Mở lớp hoạt động ngay'
                  : 'Gửi đề xuất lớp (Chờ Superadmin duyệt)'
                : 'Tạo & Mở lớp học mới'}
            </button>
          </div>
        </form>

        {/* Class Directory + Selected Roster Split View */}
        {classes.length === 0 ? (
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
            Chưa có lớp học nào. Hãy tạo lớp học đầu tiên ở biểu mẫu phía trên (ví dụ <span className="font-mono font-semibold text-slate-800">SCRATCH-L3</span>, <span className="font-mono font-semibold text-slate-800">BLOCKLY-6A</span>, <span className="font-mono font-semibold text-slate-800">PYTHON-9A</span>).
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2 border-t border-slate-100">
            {/* Left: Class List */}
            <div className="lg:col-span-5 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Danh sách lớp học ({classes.length})
              </h3>
              <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 overflow-hidden bg-white">
                {classes.map((cls) => {
                  const isSelected = cls.id === selectedClassId;
                  const count = memberCountByClassId.get(cls.id) ?? 0;
                  const subjMeta = SUBJECT_INFO[cls.subject];
                  return (
                    <div
                      key={cls.id}
                      className={`p-3.5 transition-colors ${
                        isSelected ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedClassId(cls.id);
                            setAssignNotice(null);
                            setSelectedAssignIds([]);
                          }}
                          className="text-left flex-1 min-w-0 cursor-pointer"
                        >
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono font-bold text-blue-700">
                              {cls.classCode}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="font-semibold text-slate-700">
                              {subjMeta.label}
                            </span>
                            {classApprovalBadge(cls.status)}
                          </div>
                          <p className="font-bold text-sm text-slate-900 truncate mt-0.5">
                            {cls.className}
                          </p>
                          <p className="text-xs text-slate-600 mt-0.5">
                            GV: <span className="font-medium text-slate-800">{cls.teacherName}</span>
                            {cls.schedule ? ` · ${cls.schedule}` : ''}
                          </p>
                          <p className="text-xs font-mono text-slate-500 mt-1 tabular-nums">
                            {count} học sinh
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {teacherCanAutoApproveClasses && cls.status !== 'active' && (
                            <button
                              type="button"
                              disabled={classStatusBusyId === cls.id}
                              onClick={() => void handleActivateClassGroup(cls)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              <Unlock className="h-3 w-3" aria-hidden="true" />
                              {classStatusBusyId === cls.id ? 'Đang mở...' : 'Mở lớp'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleStartEditClass(cls)}
                            aria-label={`Sửa lớp ${cls.classCode}`}
                            className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          {(isSuperadmin || cls.status === 'pending_approval' || cls.status === 'rejected') && (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteClass(cls)}
                              aria-label={`Xóa lớp ${cls.classCode}`}
                              className="rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Right: Selected Class Roster + Assign Students */}
            <div className="lg:col-span-7 space-y-4">
              {selectedClass && (
                <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200 pb-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-blue-700">
                          {selectedClass.classCode}
                        </span>
                        <span className="text-slate-400">·</span>
                        <span className="font-semibold text-slate-700">
                          {SUBJECT_INFO[selectedClass.subject].shortTitle}
                        </span>
                      </div>
                      <h3 className="text-base font-bold text-slate-900 mt-0.5">
                        {selectedClass.className}
                      </h3>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 mt-1">
                        <span>
                          Giáo viên: <strong className="text-slate-900">{selectedClass.teacherName}</strong>
                        </span>
                        {selectedClass.teacherEmail && (
                          <span>{selectedClass.teacherEmail}</span>
                        )}
                        {selectedClass.schedule && (
                          <span className="inline-flex items-center gap-1">
                            <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                            {selectedClass.schedule}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-1.5">
                      <div className="font-mono text-xs font-bold text-slate-700 tabular-nums">
                        {selectedClassMembers.length} thành viên
                      </div>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        {classApprovalBadge(selectedClass.status)}
                        {teacherCanAutoApproveClasses &&
                          selectedClass.status !== 'active' && (
                            <button
                              type="button"
                              disabled={classStatusBusyId === selectedClass.id}
                              onClick={() => void handleActivateClassGroup(selectedClass)}
                              className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              {classStatusBusyId === selectedClass.id
                                ? 'Đang mở...'
                                : selectedClass.status === 'archived'
                                ? 'Mở lại lớp'
                                : isSuperadmin
                                ? 'Duyệt mở lớp'
                                : 'Mở lớp ngay'}
                            </button>
                          )}
                        {teacherCanAutoApproveClasses && selectedClass.status === 'active' && (
                          <button
                            type="button"
                            disabled={classStatusBusyId === selectedClass.id}
                            onClick={() => void handleArchiveClassGroup(selectedClass)}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                          >
                            Lưu trữ
                          </button>
                        )}
                        {selectedClass.status === 'active' && teacherCanManageStudents && (
                          <button
                            type="button"
                            onClick={() => openStudentProvisionForClass(selectedClass)}
                            className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-0.5 text-[11px] font-bold text-white hover:bg-blue-800 cursor-pointer"
                          >
                            <UserPlus className="h-3 w-3" aria-hidden="true" />
                            Cấp TK học sinh
                          </button>
                        )}
                        {isTeacher &&
                          !teacherCanAutoApproveClasses &&
                          selectedClass.status === 'pending_approval' &&
                          onOpenMessaging && (
                            <button
                              type="button"
                              onClick={() =>
                                onOpenMessaging({
                                  nonce: Date.now(),
                                  kind: 'teacher_superadmin',
                                  requestCategory: 'class_approval',
                                  prefillText: `Em gửi đề xuất nhờ Superadmin duyệt mở lớp ${selectedClass.classCode} (${selectedClass.className} — ${SUBJECT_INFO[selectedClass.subject].label}).`,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-purple-200 bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-800 hover:bg-purple-100 cursor-pointer"
                            >
                              <MessageSquare className="h-3 w-3" aria-hidden="true" />
                              Nhắn xin Superadmin duyệt lớp
                            </button>
                          )}
                        {selectedClass.status === 'active' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await teacherSetClassChatEnabled(
                                  selectedClass.id,
                                  selectedClass.chatEnabled === false
                                );
                              } catch (error) {
                                setAssignNotice(
                                  formatFriendlyFirestoreError(error, 'cập nhật cài đặt chat nhóm')
                                );
                              }
                            }}
                            className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-semibold cursor-pointer ${
                              selectedClass.chatEnabled === false
                                ? 'border-amber-200 bg-amber-50 text-amber-800'
                                : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            }`}
                          >
                            {selectedClass.chatEnabled === false
                              ? 'Chat nhóm: Đang khóa'
                              : 'Chat nhóm: Đang mở'}
                          </button>
                        )}
                        {selectedClass.status === 'active' && onOpenRoadmapStudio && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenRoadmapStudio({
                                targetType: 'class',
                                classId: selectedClass.id,
                                subject: selectedClass.subject,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800 hover:bg-indigo-100 cursor-pointer"
                          >
                            <Sparkles className="h-3 w-3" aria-hidden="true" />
                            Lộ trình AI
                          </button>
                        )}
                        {selectedClass.status === 'active' && onOpenMessaging && (
                          <button
                            type="button"
                            onClick={() =>
                              onOpenMessaging({
                                nonce: Date.now(),
                                kind: 'class_group',
                                classId: selectedClass.id,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-blue-200 bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
                          >
                            <MessageSquare className="h-3 w-3" aria-hidden="true" />
                            Vào nhóm chat
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  {assignNotice && (
                    <p
                      role="status"
                      className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-medium text-blue-900"
                    >
                      {assignNotice}
                    </p>
                  )}

                  {selectedClass.status !== 'active' && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      {selectedClass.status === 'pending_approval'
                        ? 'Lớp học đang chờ Superadmin phê duyệt. Sau khi được duyệt, bạn mới có thể thêm học sinh và mở nhóm chat lớp.'
                        : selectedClass.status === 'rejected'
                        ? `Lớp học đã bị từ chối: "${selectedClass.rejectionReason || 'Chưa đạt yêu cầu'}". Hãy bấm Sửa để cập nhật và gửi duyệt lại.`
                        : 'Lớp học hiện đang ở trạng thái lưu trữ.'}
                    </div>
                  )}

                  {/* Current Class Roster */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Học sinh đang học trong lớp {selectedClass.classCode}
                    </h4>
                    {selectedClassMembers.length === 0 ? (
                      <p className="text-xs text-slate-500 bg-white rounded-lg border border-slate-200 p-3">
                        Chưa có học sinh nào trong lớp này. Hãy chọn học sinh ở khung bên dưới để xếp vào lớp.
                      </p>
                    ) : (
                      <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 bg-white">
                        {selectedClassMembers.map((member) => {
                          const acc = accountsById.get(member.accountId);
                          return (
                            <div
                              key={member.accountId}
                              className="px-3 py-2 flex items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <StudentAvatar avatarId={member.avatarId} size="sm" />
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-mono font-bold text-blue-700">
                                      {member.studentCode}
                                    </span>
                                    <span className="font-semibold text-slate-900 truncate">
                                      {member.fullName}
                                    </span>
                                  </div>
                                  <div className="text-slate-500 truncate">
                                    {resolveCurrentGrade(member.grade, member.gradeBaseYear, member.joinedAt)} · {member.school}
                                  </div>
                                </div>
                              </div>

                              <button
                                type="button"
                                onClick={async () => {
                                  try {
                                    await adminRemoveStudentFromClass(selectedClass.id, {
                                      id: member.accountId,
                                      claimedUid: acc?.claimedUid ?? null,
                                      classId: selectedClass.id,
                                    });
                                    onRefreshData?.();
                                  } catch (error) {
                                    setAssignNotice(
                                      formatFriendlyFirestoreError(error, 'xóa học sinh khỏi lớp')
                                    );
                                  }
                                }}
                                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:text-red-700 hover:border-red-200 whitespace-nowrap shrink-0 cursor-pointer"
                              >
                                <UserMinus className="h-3.5 w-3.5" aria-hidden="true" />
                                Rời lớp
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {/* Assign Students to Selected Class (Only when active) */}
                  {selectedClass.status === 'active' && teacherCanManageStudents && (
                  <div className="space-y-3 pt-2 border-t border-slate-200">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Tạo tài khoản mới &amp; Thêm học sinh vào lớp {selectedClass.classCode}
                    </h4>

                    {/* Quick Inline Student Provisioning directly into this class */}
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        setQuickStuError(null);
                        setQuickStuCreated(null);
                        setQuickStuBusy(true);
                        try {
                          const nextCode = generateUniqueStudentCode(new Set(existingCodesSet));
                          const res = await adminProvisionStudentAccount(
                            adminUid,
                            {
                              studentCode: nextCode,
                              password: quickStuPassword || DEFAULT_STUDENT_PASSWORD,
                              email: '',
                              phone: '',
                              fullName: quickStuFullName,
                              school: quickStuSchool,
                              grade: quickStuGrade,
                              classCode: selectedClass.classCode,
                              preferredSubject: selectedClass.subject,
                              targetAward: 'Huy chương Vàng HKICO',
                              notes: `Cấp nhanh trong lớp ${selectedClass.classCode}`,
                            },
                            {
                              isTeacherActor: isTeacher,
                              teacherId,
                            }
                          );
                          if (!res.ok) {
                            setQuickStuError(res.errorVi);
                            return;
                          }
                          setQuickStuCreated({
                            studentCode: res.studentCode,
                            password: res.password,
                            fullName: quickStuFullName.trim(),
                            classCode: selectedClass.classCode,
                          });
                          setQuickStuFullName('');
                          setQuickStuPassword(DEFAULT_STUDENT_PASSWORD);
                        } catch (error) {
                          setQuickStuError(
                            formatFriendlyFirestoreError(error, 'cấp nhanh tài khoản học sinh')
                          );
                        } finally {
                          setQuickStuBusy(false);
                        }
                      }}
                      className="rounded-lg border border-blue-200 bg-blue-50/50 p-3 space-y-2.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs font-bold text-blue-950 inline-flex items-center gap-1.5">
                          <UserPlus className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
                          Cấp nhanh tài khoản học sinh mới trực tiếp vào lớp {selectedClass.classCode}
                        </span>
                        <span className="text-[11px] text-blue-800">
                          Tự sinh mã TE-XXXXXX · Mở khóa {SUBJECT_INFO[selectedClass.subject].label}
                        </span>
                      </div>

                      {quickStuError && (
                        <p role="alert" className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-[11px] font-semibold text-red-800">
                          {quickStuError}
                        </p>
                      )}

                      {quickStuCreated && (
                        <div className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-emerald-950">
                          <span>
                            Đã cấp TK cho <strong>{quickStuCreated.fullName}</strong>: Mã{' '}
                            <strong className="font-mono">{quickStuCreated.studentCode}</strong> · MK{' '}
                            <strong className="font-mono">{quickStuCreated.password}</strong>
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyCredentials(quickStuCreated)}
                            className="inline-flex items-center gap-1 rounded bg-emerald-700 px-2 py-1 font-semibold text-white hover:bg-emerald-800 cursor-pointer"
                          >
                            <Copy className="h-3 w-3" aria-hidden="true" />
                            {copiedKey === quickStuCreated.studentCode ? 'Đã sao chép' : 'Sao chép'}
                          </button>
                        </div>
                      )}

                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                        <input
                          type="text"
                          required
                          value={quickStuFullName}
                          onChange={(e) => setQuickStuFullName(e.target.value)}
                          placeholder="Họ và tên học sinh *"
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <input
                          type="text"
                          required
                          value={quickStuSchool}
                          onChange={(e) => setQuickStuSchool(e.target.value)}
                          placeholder="Trường học *"
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        />
                        <select
                          value={quickStuGrade}
                          onChange={(e) => setQuickStuGrade(e.target.value)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                        >
                          {GRADE_OPTIONS.map((g) => (
                            <option key={g} value={g}>
                              {g}
                            </option>
                          ))}
                        </select>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            required
                            value={quickStuPassword}
                            onChange={(e) => setQuickStuPassword(e.target.value)}
                            placeholder="Mật khẩu *"
                            className="min-w-0 flex-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                          <button
                            type="submit"
                            disabled={quickStuBusy}
                            className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                            {quickStuBusy ? 'Đang tạo...' : 'Tạo & Thêm'}
                          </button>
                        </div>
                      </div>
                    </form>

                    {/* Option A: Multi-select existing accounts */}
                    <div className="space-y-2 rounded-lg border border-slate-200 bg-white p-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="relative flex-1">
                          <Search
                            className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2"
                            aria-hidden="true"
                          />
                          <input
                            type="search"
                            value={assignSearch}
                            onChange={(e) => setAssignSearch(e.target.value)}
                            placeholder="Tìm học sinh để xếp lớp (tên, mã HS, trường)..."
                            className="w-full rounded-md border border-slate-200 pl-8 pr-2.5 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const unassignedIds = assignCandidates
                              .filter((c) => !c.classId)
                              .map((c) => c.id);
                            setSelectedAssignIds(unassignedIds);
                          }}
                          className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          Chọn nhanh HS chưa xếp lớp
                        </button>
                      </div>

                      {assignCandidates.length === 0 ? (
                        <p className="text-xs text-slate-500 py-2">
                          Tất cả học sinh phù hợp đều đã ở trong lớp này.
                        </p>
                      ) : (
                        <div className="max-h-44 overflow-y-auto divide-y divide-slate-100">
                          {assignCandidates.map((cand) => {
                            const checked = selectedAssignIds.includes(cand.id);
                            return (
                              <label
                                key={cand.id}
                                className="flex items-center justify-between gap-2 py-2 px-1 text-xs cursor-pointer hover:bg-slate-50"
                              >
                                <span className="flex items-center gap-2 min-w-0">
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) => {
                                      setSelectedAssignIds((prev) =>
                                        e.target.checked
                                          ? [...prev, cand.id]
                                          : prev.filter((id) => id !== cand.id)
                                      );
                                    }}
                                    className="rounded border-slate-300 text-blue-700"
                                  />
                                  <span className="font-mono font-bold text-blue-700">
                                    {cand.studentCode}
                                  </span>
                                  <span className="font-semibold text-slate-900 truncate">
                                    {cand.fullName}
                                  </span>
                                  <span className="text-slate-500 truncate">
                                    ({resolveCurrentGrade(cand.grade, cand.gradeBaseYear, cand.createdAt)})
                                  </span>
                                </span>
                                <span className="text-[11px] font-mono text-slate-500 shrink-0">
                                  {cand.classCode ? `Đang ở ${cand.classCode}` : 'Chưa xếp lớp'}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      )}

                      <div className="flex justify-end pt-1">
                        <button
                          type="button"
                          disabled={assignBusy || selectedAssignIds.length === 0}
                          onClick={() => void handleAssignCheckedToClass()}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          Thêm {selectedAssignIds.length} học sinh đã chọn vào lớp
                        </button>
                      </div>
                    </div>

                    {/* Option B: Paste student codes */}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        value={pasteCodesText}
                        onChange={(e) => setPasteCodesText(e.target.value)}
                        placeholder="Hoặc dán nhanh nhiều Mã học sinh cách nhau bằng dấu phẩy..."
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 font-mono text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={assignBusy || !pasteCodesText.trim()}
                        onClick={() => void handleAssignByPastedCodes()}
                        className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        Xếp theo mã HS
                      </button>
                    </div>
                  </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </section>
      </div>
      )}

      {/* STUDENTS TAB */}
      {activeSection === 'students' && (
      <div className="space-y-6">
      {isTeacher && !teacherCanManageStudents ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5 text-xs text-amber-950">
          <div className="space-y-1">
            <p className="text-sm font-bold text-amber-950">
              Quyền Cấp tài khoản &amp; Quản lý học sinh đang tạm khóa
            </p>
            <p>
              Superadmin hiện chưa bật quyền <strong>Tạo &amp; quản lý học sinh</strong> cho tài khoản Giáo viên của bạn. Bạn vẫn có thể xem danh sách và tiến độ học tập bên dưới.
            </p>
          </div>
          {onOpenMessaging && (
            <button
              type="button"
              onClick={() =>
                onOpenMessaging({
                  nonce: Date.now(),
                  kind: 'teacher_superadmin',
                  requestCategory: 'student_quota',
                  prefillText: 'Em xin Superadmin bật quyền Cấp tài khoản và Quản lý học sinh cho tài khoản Giáo viên của em.',
                })
              }
              className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-bold text-white hover:bg-amber-800 cursor-pointer shrink-0"
            >
              Nhắn xin cấp quyền Superadmin
            </button>
          )}
        </div>
      ) : (
      <>
      {/* Single Account Provisioning Form */}
      <section
        aria-labelledby="provision-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <UserPlus className="h-5 w-5 text-blue-700" aria-hidden="true" />
            <div>
              <h2 id="provision-heading" className="text-base font-bold text-slate-900">
                Cấp tài khoản học sinh mới
              </h2>
              <p className="text-xs text-slate-500">
                Hệ thống tự động sinh Mã học sinh &amp; Mật khẩu, đồng thời xếp đúng vào Mã lớp đã chọn.
              </p>
            </div>
          </div>
          {singleClassCode && (
            <button
              type="button"
              onClick={() => setActiveSection('classes')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-800 hover:bg-blue-100 cursor-pointer"
            >
              Đang cấp cho lớp <span className="font-mono font-bold">{singleClassCode}</span> · Xem lớp →
            </button>
          )}
        </div>

        {formError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            {formError}
          </p>
        )}

        {createdNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950 space-y-0.5">
              <p className="font-bold">
                Đã cấp tài khoản thành công cho {createdNotice.fullName}!
              </p>
              <p>
                Mã học sinh: <strong className="font-mono">{createdNotice.studentCode}</strong> · Mật khẩu:{' '}
                <strong className="font-mono">{createdNotice.password}</strong>
                {createdNotice.classCode ? ` · Lớp: ${createdNotice.classCode}` : ''}
                {createdNotice.email ? ` · Email: ${createdNotice.email}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCredentials(createdNotice)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5" aria-hidden="true" />
              {copiedKey === createdNotice.studentCode
                ? 'Đã sao chép thông tin'
                : 'Sao chép Mã & Mật khẩu'}
            </button>
          </div>
        )}

        <form onSubmit={handleCreateAccount} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="admin-fullname"
                className="text-xs font-semibold text-slate-700 block"
              >
                Họ và tên học sinh *
              </label>
              <input
                id="admin-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ví dụ: Trần Minh Anh"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-student-code"
                className="text-xs font-semibold text-slate-700 block"
              >
                Mã học sinh (tự sinh / chỉnh sửa) *
              </label>
              <div className="flex gap-2">
                <input
                  id="admin-student-code"
                  type="text"
                  required
                  value={studentCode}
                  onChange={(e) => setStudentCode(normalizeStudentCode(e.target.value))}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() =>
                    setStudentCode(generateUniqueStudentCode(new Set(existingCodesSet)))
                  }
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Tạo mã
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-initial-password"
                className="text-xs font-semibold text-slate-700 block"
              >
                Mật khẩu đăng nhập *
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="admin-initial-password"
                    type={showInitialPassword ? 'text' : 'password'}
                    required
                    value={initialPassword}
                    onChange={(e) => setInitialPassword(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 pr-8 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowInitialPassword((v) => !v)}
                    aria-label={showInitialPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showInitialPassword ? (
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setInitialPassword(DEFAULT_STUDENT_PASSWORD)}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Teky@123
                </button>
                <button
                  type="button"
                  onClick={() => setInitialPassword(generateStudentPassword(8))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Ngẫu nhiên
                </button>
              </div>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-school"
                className="text-xs font-semibold text-slate-700 block"
              >
                Trường học *
              </label>
              <input
                id="admin-school"
                type="text"
                required
                value={school}
                onChange={(e) => setSchool(e.target.value)}
                placeholder="Ví dụ: THCS FPT Cầu Giấy"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-grade"
                className="text-xs font-semibold text-slate-700 block"
              >
                Khối lớp *
              </label>
              <select
                id="admin-grade"
                value={grade}
                onChange={(e) => {
                  const nextGrade = e.target.value;
                  setGrade(nextGrade);
                  if (!singleClassCode) {
                    setSingleSubject(getSubjectByGrade(nextGrade));
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                {GRADE_OPTIONS.map((g) => {
                  const subj = SUBJECT_INFO[getSubjectByGrade(g)].label;
                  return (
                    <option key={g} value={g}>
                      {g} ({subj})
                    </option>
                  );
                })}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-class-code"
                className="text-xs font-semibold text-slate-700 block"
              >
                Xếp vào Lớp học (Mã lớp)
              </label>
              <select
                id="admin-class-code"
                value={singleClassCode}
                onChange={(e) => {
                  const nextCode = e.target.value;
                  setSingleClassCode(nextCode);
                  const cls = activeClasses.find((c) => c.classCode === nextCode);
                  if (cls) {
                    setSingleSubject(cls.subject);
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="">
                  {isTeacher
                    ? '— Chưa xếp lớp (lưu vào danh sách HS của tôi) —'
                    : 'Chưa xếp lớp (chọn khóa học riêng)'}
                </option>
                {activeClasses.map((cls) => (
                  <option key={cls.id} value={cls.classCode}>
                    {cls.classCode} — {cls.className} ({SUBJECT_INFO[cls.subject].label} · GV {cls.teacherName})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-course-subject"
                className="text-xs font-semibold text-slate-700 block"
              >
                Khóa học được mở *
              </label>
              <select
                id="admin-course-subject"
                value={
                  classes.find((c) => c.classCode === singleClassCode)?.subject ??
                  singleSubject
                }
                disabled={Boolean(singleClassCode)}
                onChange={(e) => setSingleSubject(e.target.value as CourseSubject)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-600 focus:border-blue-600 focus:outline-none"
              >
                {SUBJECT_ORDER.map((subj) => (
                  <option key={subj} value={subj}>
                    {SUBJECT_INFO[subj].label} ({SUBJECT_INFO[subj].gradeRange})
                  </option>
                ))}
              </select>
              <p className="text-[11px] text-slate-500">
                Học sinh chỉ mở được đúng khóa này, các khóa khác sẽ bị khóa.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1">
              <label
                htmlFor="admin-phone"
                className="text-xs font-semibold text-slate-700 block"
              >
                Số điện thoại (không bắt buộc)
              </label>
              <input
                id="admin-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Ví dụ: 0912 345 678"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-email"
                className="text-xs font-semibold text-slate-700 block"
              >
                Email liên hệ (không bắt buộc)
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lienhe@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-target"
                className="text-xs font-semibold text-slate-700 block"
              >
                Mục tiêu giải thưởng
              </label>
              <input
                id="admin-target"
                type="text"
                value={targetAward}
                onChange={(e) => setTargetAward(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-notes"
                className="text-xs font-semibold text-slate-700 block"
              >
                Ghi chú riêng
              </label>
              <input
                id="admin-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ví dụ: Đội tuyển HKICO 2026"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              {creating ? 'Đang cấp tài khoản...' : 'Cấp tài khoản ngay'}
            </button>
          </div>
        </form>
      </section>

      {/* Excel Batch Import Section */}
      <section
        aria-labelledby="excel-import-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <FileSpreadsheet
              className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5"
              aria-hidden="true"
            />
            <div>
              <h2 id="excel-import-heading" className="text-base font-bold text-slate-900">
                Thêm danh sách nhanh bằng Excel (.xlsx / .csv)
              </h2>
              <p className="text-xs text-slate-500">
                Hỗ trợ đầy đủ cột <span className="font-mono text-slate-700">Mã lớp</span> để tự động thêm học sinh vào đúng lớp học và nhóm môn ngay khi nhập file.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadSampleExcel()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              Tải file Excel mẫu (.xlsx)
            </button>

            <button
              type="button"
              onClick={handleGenerateSamplePreviewRows}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Tạo 5 dòng mẫu nhanh
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.csv"
              onChange={(e) => void handleSelectExcelFile(e)}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5" aria-hidden="true" />
              Tải file Excel lên
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
          <div className="space-y-1">
            <label
              htmlFor="batch-default-school"
              className="text-xs font-semibold text-slate-700 block"
            >
              Trường mặc định (nếu cột Trường trống)
            </label>
            <input
              id="batch-default-school"
              type="text"
              value={defaultBatchSchool}
              onChange={(e) => setDefaultBatchSchool(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="space-y-1">
            <label
              htmlFor="batch-default-class"
              className="text-xs font-semibold text-slate-700 block"
            >
              Mã lớp mặc định (nếu cột Mã lớp trong Excel trống)
            </label>
            <select
              id="batch-default-class"
              value={defaultBatchClassCode}
              onChange={(e) => setDefaultBatchClassCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="">
                {isTeacher ? 'Chọn lớp mặc định đã duyệt' : 'Không gắn lớp mặc định'}
              </option>
              {activeClasses.map((cls) => (
                <option key={cls.id} value={cls.classCode}>
                  {cls.classCode} — {cls.className} ({SUBJECT_INFO[cls.subject].label})
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className="text-xs text-slate-500 leading-relaxed">
          Các cột hỗ trợ: <span className="font-mono text-slate-700">Mã học sinh</span> (tự sinh nếu trống),{' '}
          <span className="font-mono text-slate-700">Họ và tên</span>,{' '}
          <span className="font-mono text-slate-700">Mật khẩu</span> (mặc định {DEFAULT_STUDENT_PASSWORD}),{' '}
          <span className="font-mono text-slate-700">Trường học</span>,{' '}
          <span className="font-mono text-slate-700">Khối lớp</span>,{' '}
          <span className="font-mono text-slate-700">Email liên hệ</span>,{' '}
          <span className="font-mono text-slate-700">Ghi chú</span>,{' '}
          <span className="font-mono text-slate-700">Mã lớp</span>.
        </p>

        {excelError && (
          <p
            role="alert"
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            {excelError}
          </p>
        )}

        {batchCreatedResult && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-emerald-950 space-y-0.5">
              <p className="font-bold">
                Đã cấp thành công {batchCreatedResult.created.length} tài khoản học sinh từ danh sách!
              </p>
              {batchCreatedResult.skippedCount > 0 && (
                <p>Đã bỏ qua {batchCreatedResult.skippedCount} dòng không hợp lệ hoặc sai mã lớp.</p>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                void downloadAccountsExcel(
                  batchCreatedResult.created,
                  `tai-khoan-hkico-da-cap-${new Date().toISOString().slice(0, 10)}.xlsx`
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              Xuất Excel mã & mật khẩu vừa cấp
            </button>
          </div>
        )}

        {excelRows.length > 0 && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs font-semibold text-slate-700">
                Xem trước danh sách nhập ({validExcelCount}/{excelRows.length} dòng hợp lệ)
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleRegenerateCodesAndPasswords}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Tự sinh lại mã không trùng
                </button>
                <button
                  type="button"
                  onClick={() => setExcelRows([])}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Hủy danh sách
                </button>
                <button
                  type="button"
                  disabled={excelImporting || validExcelCount === 0}
                  onClick={() => void handleConfirmBatchImport()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  {excelImporting
                    ? 'Đang cấp tài khoản...'
                    : `Cấp ${validExcelCount} tài khoản ngay`}
                </button>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Mã HS</th>
                    <th className="px-3 py-2.5">Họ và tên</th>
                    <th className="px-3 py-2.5">Mật khẩu</th>
                    <th className="px-3 py-2.5">Mã lớp</th>
                    <th className="px-3 py-2.5">Trường & Khối</th>
                    <th className="px-3 py-2.5">Trạng thái</th>
                    <th className="px-3 py-2.5 text-right">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {excelRows.map((row, idx) => (
                    <tr
                      key={`${row.rowNumber}_${idx}`}
                      className={row.valid ? 'bg-white' : 'bg-red-50/60'}
                    >
                      <td className="px-3 py-2.5 font-mono font-bold text-blue-700 whitespace-nowrap">
                        {row.studentCode}
                        {row.codeAutoGenerated && (
                          <span className="ml-1.5 text-[10px] font-sans font-semibold text-emerald-700">
                            (Tự sinh)
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-medium text-slate-900">
                        {row.fullName || <span className="text-red-700 italic">Thiếu tên</span>}
                        {row.email && (
                          <div className="text-[11px] text-slate-500">{row.email}</div>
                        )}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-800 whitespace-nowrap">
                        {row.password}
                      </td>
                      <td className="px-3 py-2.5 font-mono text-slate-800 whitespace-nowrap">
                        {row.classCode || <span className="text-slate-400">—</span>}
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">
                        {row.grade} · {row.school}
                      </td>
                      <td className="px-3 py-2.5">
                        {row.valid ? (
                          <span className="font-semibold text-emerald-700">Sẵn sàng</span>
                        ) : (
                          <span className="font-semibold text-red-700">
                            {row.errorVi}
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right">
                        <button
                          type="button"
                          aria-label={`Bỏ dòng ${row.fullName || row.studentCode}`}
                          onClick={() =>
                            setExcelRows((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="text-slate-400 hover:text-red-700 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
      </>
      )}

      {/* Provisioned Student Accounts Table */}
      <section aria-labelledby="accounts-table-heading" className="space-y-4">
        {studentListError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
          >
            {studentListError}
          </div>
        )}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <h2 id="accounts-table-heading" className="text-lg font-bold text-slate-900">
            Danh sách tài khoản học sinh ({filteredAccounts.length})
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Lọc theo mã lớp"
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">Tất cả lớp học</option>
              <option value="unassigned">Chưa xếp lớp</option>
              {classes.map((cls) => (
                <option key={cls.id} value={cls.id}>
                  {cls.classCode} · {cls.className}
                </option>
              ))}
            </select>

            <div className="relative">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm học sinh theo tên, mã HS hoặc mã lớp"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên, mã HS, mã lớp..."
                className="rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-1.5 text-xs text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="inline-flex items-center gap-1 rounded-lg bg-slate-100 p-1">
              {(
                [
                  ['all', 'Tất cả'],
                  ['active', 'Hoạt động'],
                  ['unclaimed', 'Chờ đăng nhập'],
                  ['suspended', 'Tạm khóa'],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => setStatusFilter(k)}
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                    statusFilter === k
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredAccounts.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center space-y-2">
            <Users className="h-8 w-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-900">
              Chưa có tài khoản học sinh nào phù hợp
            </p>
            <p className="text-xs text-slate-500">
              Hãy cấp tài khoản từng em hoặc nhập nhanh bằng Excel phía trên.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mã HS</th>
                  <th className="px-4 py-3">Học sinh & Lớp học</th>
                  <th className="px-4 py-3">Mật khẩu & Trạng thái</th>
                  <th className="px-4 py-3">Quyền làm bài</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAccounts.map((acc) => {
                  const linkedUser =
                    usersByProfileId.get(acc.id) ??
                    (acc.claimedUid ? usersByProfileId.get(acc.claimedUid) : undefined);
                  const hasLoggedIn = Boolean(linkedUser) || Boolean(acc.claimedUid);
                  const assignedClass = acc.classId
                    ? classesById.get(acc.classId)
                    : undefined;
                  const currentGrade = resolveCurrentGrade(
                    acc.grade,
                    acc.gradeBaseYear,
                    acc.createdAt
                  );
                  const displayName = linkedUser?.displayName || acc.fullName;
                  const displaySchool = linkedUser?.school || acc.school;
                  const displayPhone = linkedUser?.phone || acc.phone || '';
                  const unlockedSubject =
                    assignedClass?.subject ??
                    acc.preferredSubject ??
                    getSubjectByGrade(currentGrade);
                  return (
                    <tr key={acc.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                        {acc.studentCode}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2.5">
                          <StudentAvatar
                            avatarId={linkedUser?.avatarId ?? acc.avatarId}
                            size="sm"
                          />
                          <div>
                            <div className="font-semibold text-slate-900">
                              {displayName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {currentGrade} · {displaySchool}
                              {displayPhone && (
                                <span className="font-mono text-slate-600"> · {displayPhone}</span>
                              )}
                            </div>
                            {assignedClass ? (
                              <div className="text-xs text-blue-700 font-medium mt-0.5">
                                Lớp <span className="font-mono font-bold">{assignedClass.classCode}</span> · {SUBJECT_INFO[assignedClass.subject].label} · GV {assignedClass.teacherName}
                              </div>
                            ) : acc.classCode ? (
                              <div className="text-xs text-slate-600 mt-0.5 font-mono">
                                Lớp {acc.classCode}
                              </div>
                            ) : null}
                            {acc.notes && (
                              <div className="text-[11px] text-slate-400 mt-0.5">{acc.notes}</div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs">
                        <div className="text-slate-800">
                          {acc.hasPassword ? (
                            <span className="font-medium text-emerald-700">
                              Đã cấp mật khẩu (v{acc.credentialVersion})
                            </span>
                          ) : (
                            <span className="text-amber-700 font-medium">
                              Chưa đặt mật khẩu
                            </span>
                          )}
                          {acc.email && (
                            <span className="text-slate-500"> · {acc.email}</span>
                          )}
                        </div>
                        <div className="mt-0.5">
                          {hasLoggedIn ? (
                            <span className="text-emerald-700 font-semibold">
                              Đã đăng nhập học tập
                            </span>
                          ) : (
                            <span className="text-slate-500">Chờ học sinh đăng nhập</span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs whitespace-nowrap">
                        <div className="space-y-0.5">
                          <div>
                            {acc.status === 'active' ? (
                              <span className="font-semibold text-emerald-700">Đang mở</span>
                            ) : (
                              <span className="font-semibold text-red-700">Đã khóa</span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600">
                            Chỉ mở: <span className="font-semibold text-slate-800">{SUBJECT_INFO[unlockedSubject].label}</span>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {teacherCanManageStudents && (
                            <button
                              type="button"
                              onClick={() => openPasswordModal(acc)}
                              aria-label={`Đổi hoặc reset mật khẩu ${acc.fullName}`}
                              className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                              Mật khẩu
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleInspectStudent(acc)}
                            aria-label={`Xem kết quả của ${acc.fullName}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Tiến độ
                          </button>

                          {teacherCanManageStudents && (
                            <>
                              <button
                                type="button"
                                onClick={() => openEditModal(acc)}
                                aria-label={`Chỉnh sửa ${acc.fullName}`}
                                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>

                              <button
                                type="button"
                                onClick={() => void handleToggleSuspend(acc)}
                                aria-label={
                                  acc.status === 'active'
                                    ? `Khóa tài khoản ${acc.fullName}`
                                    : `Mở khóa tài khoản ${acc.fullName}`
                                }
                                className={`inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 cursor-pointer ${
                                  acc.status === 'active'
                                    ? 'text-amber-700 hover:bg-amber-50'
                                    : 'text-emerald-700 hover:bg-emerald-50'
                                }`}
                              >
                                {acc.status === 'active' ? (
                                  <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Unlock className="h-3.5 w-3.5" aria-hidden="true" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => setConfirmDeleteAccount(acc)}
                                aria-label={`Xóa tài khoản ${acc.fullName}`}
                                className="inline-flex items-center justify-center rounded-md border border-slate-200 bg-white p-1.5 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer"
                              >
                                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
      </div>
      )}

      {/* PAYMENTS & AUTO-UNLOCK TAB (Superadmin only) */}
      {activeSection === 'payments' && isSuperadmin && (
        <div className="space-y-6">
          {/* Revenue Analytics & Month/Year KPI Strip */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-emerald-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-slate-500">
                <span>Doanh thu tháng</span>
                <select
                  aria-label="Chọn tháng xem doanh thu"
                  value={revenueReport.selectedMonthKey}
                  onChange={(e) => setSelectedRevenueMonth(e.target.value)}
                  className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-800"
                >
                  {revenueReport.availableMonths.map((ym) => (
                    <option key={ym} value={ym}>
                      {ym.slice(5, 7)}/{ym.slice(0, 4)}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
                {formatVnd(revenueReport.selectedMonthVnd)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {revenueReport.selectedMonthCount} đơn thành công trong tháng
              </p>
            </div>

            <div className="rounded-xl border border-blue-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Tổng doanh thu năm {revenueReport.selectedYear}</span>
                <Wallet className="h-4 w-4 text-blue-600" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-blue-700 tabular-nums">
                {formatVnd(revenueReport.yearVnd)}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {revenueReport.yearCount} đơn năm {revenueReport.selectedYear} · Hôm nay: {formatVnd(revenueReport.todayVnd)} ({revenueReport.todayCount} đơn)
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Đơn chờ &amp; Tự động SePay</span>
                <Clock className="h-4 w-4 text-amber-600" aria-hidden="true" />
              </div>
              <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
                {pendingPaymentOrders.length}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {reportedPaymentOrders.length} đã báo CK · {revenueReport.autoMatchedCount} đơn khớp tự động
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                <span>Trạng thái SePay QR nhận tiền</span>
                <Building2 className="h-4 w-4 text-blue-600" aria-hidden="true" />
              </div>
              <p className="mt-2 text-sm font-bold text-slate-900">
                {isPaymentConfigReady(paymentConfig)
                  ? `${paymentConfig.bankCode} · ${paymentConfig.accountNumber}`
                  : 'Chưa cấu hình tài khoản ngân hàng'}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                {paymentConfig.autoUnlockEnabled
                  ? 'Tự động cộng Xu & mở gói: BẬT'
                  : 'Chỉ cộng Xu tự động'}
              </p>
            </div>
          </section>

          {/* Monthly Breakdown & Who Paid + Auto Coin Credit Audit */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <h2 className="text-sm font-bold text-slate-900">
                Thống kê doanh thu năm {revenueReport.selectedYear} theo tháng
              </h2>
              {revenueReport.monthlyBuckets.length === 0 ? (
                <p className="text-xs text-slate-500">Chưa có giao dịch hoàn tất trong năm {revenueReport.selectedYear}.</p>
              ) : (
                <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden text-xs">
                  {revenueReport.monthlyBuckets.map((b) => (
                    <div
                      key={b.yearMonth}
                      className="px-3.5 py-2.5 flex items-center justify-between gap-2 bg-white hover:bg-slate-50"
                    >
                      <div>
                        <span className="font-bold text-slate-900">{b.label}</span>
                        <span className="ml-2 text-[11px] text-slate-500">
                          {b.orderCount} đơn · +{b.coinsGranted.toLocaleString('vi-VN')} Xu
                        </span>
                      </div>
                      <span className="font-mono font-bold text-emerald-700 tabular-nums">
                        {formatVnd(b.revenueVnd)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-sm font-bold text-slate-900">
                  Ai vừa thanh toán &amp; Trạng thái tự động tăng Xu
                </h2>
                <span className="text-[11px] font-semibold text-emerald-700">
                  {revenueReport.recentSettledOrders.length} giao dịch gần nhất
                </span>
              </div>
              {revenueReport.recentSettledOrders.length === 0 ? (
                <p className="text-xs text-slate-500">
                  Khi học sinh hoặc giáo viên thanh toán qua SePay QR hoặc bạn duyệt đơn, biến động tăng Xu sẽ hiện tại đây.
                </p>
              ) : (
                <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 rounded-xl border border-slate-200 text-xs">
                  {revenueReport.recentSettledOrders.map((ord) => {
                    const grossXu = ord.coins + ord.bonusCoins;
                    const settledTime = ord.paidAt || ord.updatedAt || ord.createdAt;
                    const viaWebhook = Boolean(ord.webhookTxRef.trim());
                    return (
                      <div
                        key={`settled-${ord.id}`}
                        className="px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 bg-white"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-slate-900">{ord.userName}</span>
                            <span className="font-mono text-[11px] text-slate-500">
                              ({ord.studentCode || ord.userId.slice(0, 8)})
                            </span>
                            <span className="font-mono font-bold text-emerald-700">
                              +{formatVnd(ord.amountVnd)}
                            </span>
                          </div>
                          <div className="text-[11px] text-slate-600">
                            {viaWebhook ? '✓ Tự động qua SePay' : '✓ Superadmin duyệt'} ·{' '}
                            <strong className="text-amber-700">+{grossXu.toLocaleString('vi-VN')} Xu</strong>{' '}
                            {ord.autoUnlockMode !== 'coins_only' ? '(đã tự động trừ Xu mở thẻ gói)' : 'vào ví'}
                            {ord.webhookTxRef ? ` · Ref: ${ord.webhookTxRef}` : ''}
                          </div>
                        </div>
                        <span className="text-[10.5px] font-mono text-slate-500 shrink-0">
                          {settledTime ? new Date(settledTime).toLocaleString('vi-VN') : ''}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Superadmin Bank Account Config Form + Live VietQR Preview */}
          <section
            aria-labelledby="payment-bank-config-heading"
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
          >
            <div className="flex items-start gap-2.5 border-b border-slate-100 pb-4">
              <CreditCard className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 id="payment-bank-config-heading" className="text-base font-bold text-slate-900">
                  Tài khoản ngân hàng nhận tiền của Superadmin (VietQR &amp; Webhook tự động)
                </h2>
                <p className="text-xs text-slate-500">
                  Tiền học sinh chuyển khoản nạp Xu sẽ đi trực tiếp vào số tài khoản bạn thiết lập bên dưới. Khi webhook ngân hàng báo có (hoặc bạn bấm xác nhận), hệ thống tự động cộng Xu và mở gói khóa học tương ứng cho học sinh.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form onSubmit={handleSavePaymentConfig} className="lg:col-span-8 space-y-4">
                {payConfigError && (
                  <p
                    role="alert"
                    className="rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-800"
                  >
                    {payConfigError}
                  </p>
                )}
                {payConfigNotice && (
                  <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-800">
                    {payConfigNotice}
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label
                      htmlFor="pay-bank-code"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Ngân hàng thụ hưởng *
                    </label>
                    <select
                      id="pay-bank-code"
                      value={payBankCode}
                      onChange={(e) => setPayBankCode(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    >
                      {VIETQR_BANKS.map((bank) => (
                        <option key={bank.code} value={bank.code}>
                          {bank.code} — {bank.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="pay-account-number"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Số tài khoản nhận tiền *
                    </label>
                    <input
                      id="pay-account-number"
                      type="text"
                      required
                      value={payAccountNumber}
                      onChange={(e) => setPayAccountNumber(e.target.value)}
                      placeholder="Ví dụ: 0123456789"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                    {payBankCode === 'BIDV' && (
                      <p className="text-[11px] text-amber-800">
                        Lưu ý SePay + BIDV: Cần điền đúng <strong>Số tài khoản ảo (VA)</strong> trên SePay để tự động bắn webhook khi có tiền vào.
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="pay-account-name"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Tên chủ tài khoản (không dấu) *
                    </label>
                    <input
                      id="pay-account-name"
                      type="text"
                      required
                      value={payAccountName}
                      onChange={(e) => setPayAccountName(e.target.value)}
                      placeholder="NGUYEN THANH LUAN"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="pay-prefix"
                      className="text-xs font-semibold text-slate-700 block"
                    >
                      Tiền tố nội dung chuyển khoản *
                    </label>
                    <input
                      id="pay-prefix"
                      type="text"
                      required
                      value={payTransferPrefix}
                      onChange={(e) => setPayTransferPrefix(e.target.value)}
                      placeholder="HKICO"
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm uppercase text-slate-900 focus:border-blue-600 focus:outline-none"
                    />
                  </div>
                </div>

                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 p-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={payAutoUnlock}
                    onChange={(e) => setPayAutoUnlock(e.target.checked)}
                    className="mt-0.5 h-4 w-4 rounded border-slate-300 text-blue-700"
                  />
                  <span className="text-xs text-slate-700">
                    <strong className="text-slate-900 block">
                      Cho phép học sinh chọn tự động mở gói khóa học khi nạp Xu
                    </strong>
                    Khi thanh toán thành công, hệ thống tự động trừ Xu tương ứng để kích hoạt Gói 7 ngày / 30 ngày cho 1 môn hoặc tất cả 3 môn và cộng phần Xu dư vào ví học sinh.
                  </span>
                </label>

                <div className="space-y-1">
                  <label
                    htmlFor="pay-note"
                    className="text-xs font-semibold text-slate-700 block"
                  >
                    Ghi chú hướng dẫn hiển thị cho học sinh (tuỳ chọn)
                  </label>
                  <input
                    id="pay-note"
                    type="text"
                    value={payWebhookNote}
                    onChange={(e) => setPayWebhookNote(e.target.value)}
                    placeholder="Ví dụ: Vui lòng giữ nguyên nội dung chuyển khoản để hệ thống tự động mở gói trong vài giây."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                  />
                </div>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={paySavingConfig}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {paySavingConfig ? 'Đang lưu...' : 'Lưu tài khoản ngân hàng nhận tiền'}
                  </button>
                </div>
              </form>

              {/* Live SePay QR preview + Webhook & API setup card */}
              <div className="lg:col-span-4 space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center space-y-2.5">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <QrCode className="h-4 w-4 text-blue-700" aria-hidden="true" />
                    Xem trước mã SePay QR nhận tiền
                  </div>
                  {(previewQrFallback ? previewVietQrUrl : previewSePayQrUrl) ? (
                    <img
                      src={previewQrFallback ? previewVietQrUrl : previewSePayQrUrl}
                      alt="Xem trước mã SePay VietQR tài khoản Superadmin"
                      onError={() => setPreviewQrFallback(true)}
                      className="mx-auto h-44 w-44 rounded-lg border border-slate-200 bg-white object-contain p-1"
                    />
                  ) : (
                    <div className="mx-auto flex h-44 w-44 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white p-3 text-xs text-slate-500">
                      Nhập Số tài khoản để xem trước mã QR
                    </div>
                  )}
                  <p className="text-[11px] text-slate-600">
                    Mẫu minh họa: {formatVnd(99000)} · Nội dung{' '}
                    <span className="font-mono font-bold text-slate-900">
                      {(payTransferPrefix || 'HKICO').toUpperCase()}DEMO
                    </span>
                  </p>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 space-y-2.5 text-[11px] text-blue-950">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs">Tích hợp SePay tự động</span>
                    <button
                      type="button"
                      disabled={sepaySyncBusy}
                      onClick={async () => {
                        setSepaySyncBusy(true);
                        setSepayNotice(null);
                        try {
                          const syncRes = await superadminSyncSePayTransactions(payAccountNumber);
                          await refreshSepayDiagnostics();
                          if (!syncRes.configured) {
                            setSepayNotice({
                              ok: false,
                              text: 'SEPAY_API_TOKEN chưa cấu hình (tuỳ chọn). Webhook vẫn hoạt động bình thường khi bạn đặt PAYMENT_WEBHOOK_SECRET.',
                            });
                          } else if (syncRes.ok) {
                            setSepayNotice({
                              ok: true,
                              text: `Đã quét ${syncRes.fetchedCount} giao dịch từ SePay · Khớp ${syncRes.matchedCount} đơn mới.`,
                            });
                          } else {
                            setSepayNotice({
                              ok: false,
                              text: syncRes.error || 'Không thể đồng bộ từ SePay API.',
                            });
                          }
                        } finally {
                          setSepaySyncBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1 rounded-md bg-blue-700 px-2.5 py-1 text-[10.5px] font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                    >
                      <RefreshCw className={`h-3 w-3 ${sepaySyncBusy ? 'animate-spin' : ''}`} aria-hidden="true" />
                      {sepaySyncBusy ? 'Đang đồng bộ...' : 'Đồng bộ SePay'}
                    </button>
                  </div>

                  {sepayStatus && (
                    <div className="flex flex-wrap gap-1.5">
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          sepayStatus.webhookSecretConfigured
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                            : 'bg-amber-100 text-amber-900 border-amber-200'
                        }`}
                      >
                        {sepayStatus.webhookSecretConfigured
                          ? '✓ Webhook Key: Đã bật'
                          : '! Webhook Key: Chưa đặt'}
                      </span>
                      <span
                        className={`rounded-md px-2 py-0.5 text-[10px] font-bold border ${
                          sepayStatus.sepayApiConfigured
                            ? 'bg-emerald-100 text-emerald-900 border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {sepayStatus.sepayApiConfigured
                          ? '✓ SePay API Sync 24/7: Đã bật'
                          : '! SePay API Token: Chưa bật (Khuyên dùng)'}
                      </span>
                    </div>
                  )}

                  {sepayStatus?.lastSepaySyncError && (
                    <p
                      role="alert"
                      className="rounded-md px-2.5 py-1.5 text-[11px] font-semibold border bg-rose-50 text-rose-900 border-rose-200"
                    >
                      Lỗi đồng bộ SePay gần nhất: {sepayStatus.lastSepaySyncError}
                    </p>
                  )}

                  {sepayNotice && (
                    <p
                      role="status"
                      className={`rounded-md px-2.5 py-1.5 text-[11px] font-semibold border ${
                        sepayNotice.ok
                          ? 'bg-emerald-50 text-emerald-900 border-emerald-200'
                          : 'bg-amber-50 text-amber-900 border-amber-200'
                      }`}
                    >
                      {sepayNotice.text}
                    </p>
                  )}

                  <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 px-2.5 py-2 text-emerald-950 space-y-1">
                    <p className="font-bold">
                      Cách 1 (Khuyên dùng — tự cộng Xu 24/7 không cần Superadmin mở máy):
                    </p>
                    <p>
                      Vào <strong>my.sepay.vn → Cài đặt → API Access</strong> tạo API Token rồi dán vào mục{' '}
                      <strong>Settings → Secrets</strong> tên <code className="font-mono font-bold">SEPAY_API_TOKEN</code>. Máy chủ tự kéo giao dịch SePay mỗi vài giây (hoạt động cả bản Preview lẫn Production) và tự cộng Xu ngay cho học sinh.
                    </p>
                  </div>

                  <p className="text-blue-900">
                    <strong>Cách 2 (Webhook đẩy tức thì khi chạy trên domain công khai):</strong> Trỏ Webhook trên <strong>my.sepay.vn</strong> (loại tiền vào) về Endpoint POST:
                  </p>
                  <div className="rounded-md border border-blue-200 bg-white px-2.5 py-1.5 font-mono text-[11px] break-all text-slate-900">
                    {typeof window !== 'undefined'
                      ? `${window.location.origin}/api/payments/sepay/webhook`
                      : '/api/payments/sepay/webhook'}
                  </div>
                  <p className="text-blue-900">
                    Kiểu chứng thực: <strong>API Key</strong> trùng với Secret <code className="font-mono font-semibold">PAYMENT_WEBHOOK_SECRET</code>. Lưu ý: nếu tiền đã vào ngân hàng nhưng chưa thấy trong lịch sử trên <strong>my.sepay.vn</strong>, hãy kiểm tra lại bạn đã dùng đúng <strong>Số tài khoản ảo (VA)</strong> do SePay cấp (nhất là BIDV/VietinBank/OCB) thay vì số tài khoản gốc.
                  </p>

                  {sepayStatus && sepayStatus.recentOrphans.length > 0 && (
                    <div className="pt-1.5 border-t border-blue-200 space-y-1">
                      <div className="font-bold text-[10.5px] text-amber-900">
                        Giao dịch SePay gần đây chưa khớp đơn ({sepayStatus.recentOrphans.length}):
                      </div>
                      <div className="max-h-24 overflow-y-auto space-y-1">
                        {sepayStatus.recentOrphans.slice(0, 4).map((orph, idx) => (
                          <div
                            key={`${orph.txRef}-${idx}`}
                            className="rounded bg-white px-2 py-1 border border-blue-100 font-mono text-[10px] text-slate-700 truncate"
                          >
                            +{formatVnd(orph.amountVnd)} · {orph.normalizedContent}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          {/* Editable Pricing Config + Direct User Wallet Fix + Gift Codes */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Pricing Editor */}
            <div className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-6 space-y-4">
              <div className="border-b border-slate-100 pb-3">
                <h2 className="text-base font-bold text-slate-900">
                  Bảng giá Nạp Xu (VNĐ) &amp; Giá mở gói theo mốc thời gian
                </h2>
                <p className="text-xs text-slate-500">
                  Chỉnh giá tiền VNĐ, số Xu nhận được và giá các gói theo mốc thời gian (24h / 7 ngày / 30 ngày). Mã SePay QR sẽ tự động tạo đúng theo giá tiền mới ngay lập tức.
                </p>
              </div>

              {pricingNotice && (
                <p
                  role="status"
                  className={`rounded-lg border px-3.5 py-2 text-xs font-semibold ${
                    pricingNotice.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-red-200 bg-red-50 text-red-800'
                  }`}
                >
                  {pricingNotice.text}
                </p>
              )}

              <div className="space-y-3">
                <div className="text-xs font-bold text-slate-800">
                  1. Các gói Nạp Xu chuyển khoản QR (VNĐ)
                </div>
                <div className="space-y-2.5">
                  {pricingDraft.packages.map((pkg, idx) => (
                    <div
                      key={pkg.id}
                      className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center rounded-xl border border-slate-200 bg-slate-50/70 p-3 text-xs"
                    >
                      <div className="sm:col-span-4 space-y-1">
                        <label className="text-[10.5px] font-semibold text-slate-500 block">
                          Tên gói ({pkg.id})
                        </label>
                        <input
                          type="text"
                          value={pkg.title}
                          onChange={(e) => {
                            const val = e.target.value;
                            setPricingDraft((prev) => ({
                              ...prev,
                              packages: prev.packages.map((p, i) =>
                                i === idx ? { ...p, title: val } : p
                              ),
                            }));
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-900"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10.5px] font-semibold text-slate-500 block">
                          Giá tiền (VNĐ)
                        </label>
                        <input
                          type="number"
                          min={1000}
                          step={1000}
                          value={pkg.priceVnd}
                          onChange={(e) => {
                            const val = Math.max(1000, Number(e.target.value) || 0);
                            setPricingDraft((prev) => ({
                              ...prev,
                              packages: prev.packages.map((p, i) =>
                                i === idx ? { ...p, priceVnd: val } : p
                              ),
                            }));
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-rose-700"
                        />
                      </div>
                      <div className="sm:col-span-3 space-y-1">
                        <label className="text-[10.5px] font-semibold text-slate-500 block">
                          Xu gốc
                        </label>
                        <input
                          type="number"
                          min={10}
                          value={pkg.coins}
                          onChange={(e) => {
                            const val = Math.max(10, Number(e.target.value) || 0);
                            setPricingDraft((prev) => ({
                              ...prev,
                              packages: prev.packages.map((p, i) =>
                                i === idx ? { ...p, coins: val } : p
                              ),
                            }));
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-amber-700"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <label className="text-[10.5px] font-semibold text-slate-500 block">
                          +Thưởng
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={pkg.bonusCoins}
                          onChange={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            setPricingDraft((prev) => ({
                              ...prev,
                              packages: prev.packages.map((p, i) =>
                                i === idx ? { ...p, bonusCoins: val } : p
                              ),
                            }));
                          }}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs font-bold text-emerald-700"
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Thẻ 24 Giờ (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.passPricesCoins.pass_24h}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          passPricesCoins: {
                            ...prev.passPricesCoins,
                            pass_24h: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Thẻ 7 Ngày (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.passPricesCoins.pass_7d}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          passPricesCoins: {
                            ...prev.passPricesCoins,
                            pass_7d: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Thẻ 30 Ngày (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.passPricesCoins.pass_30d}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          passPricesCoins: {
                            ...prev.passPricesCoins,
                            pass_30d: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Học Kỳ 90 Ngày (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.passPricesCoins.pass_90d ?? 990}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          passPricesCoins: {
                            ...prev.passPricesCoins,
                            pass_90d: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Trọn Năm 365 Ngày (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.passPricesCoins.pass_365d ?? 1990}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          passPricesCoins: {
                            ...prev.passPricesCoins,
                            pass_365d: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-xs">
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      AI Pro 5 lượt (Xu)
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={pricingDraft.aiPackPricesCoins.ai_pack_5}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          aiPackPricesCoins: {
                            ...prev.aiPackPricesCoins,
                            ai_pack_5: Math.max(5, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      AI Pro 20 lượt (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.aiPackPricesCoins.ai_pack_20}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          aiPackPricesCoins: {
                            ...prev.aiPackPricesCoins,
                            ai_pack_20: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      AI Pro 50 lượt (Xu)
                    </label>
                    <input
                      type="number"
                      min={10}
                      value={pricingDraft.aiPackPricesCoins.ai_pack_50}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          aiPackPricesCoins: {
                            ...prev.aiPackPricesCoins,
                            ai_pack_50: Math.max(10, Number(e.target.value) || 0),
                          },
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-semibold text-slate-700 block">
                      Thưởng giới thiệu (Xu)
                    </label>
                    <input
                      type="number"
                      min={5}
                      value={pricingDraft.referralBonusCoins}
                      onChange={(e) =>
                        setPricingDraft((prev) => ({
                          ...prev,
                          referralBonusCoins: Math.max(5, Number(e.target.value) || 0),
                        }))
                      }
                      className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold text-emerald-700"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap justify-between items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setPricingDraft(DEFAULT_ECONOMY_PRICING)}
                    className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                  >
                    Khôi phục mặc định
                  </button>
                  <button
                    type="button"
                    disabled={pricingSaving}
                    onClick={async () => {
                      setPricingSaving(true);
                      setPricingNotice(null);
                      try {
                        const clean = sanitizeEconomyPricing(pricingDraft);
                        const saveRes = await saveServerEconomyConfig({ pricing: clean });
                        if (!saveRes.ok) {
                          setPricingNotice({
                            ok: false,
                            text: saveRes.error || 'Không thể lưu bảng giá.',
                          });
                          return;
                        }
                        const applied = saveRes.pricing ?? clean;
                        setPricingDraft(applied);
                        onEconomyPricingSaved?.(applied);
                        setPricingNotice({
                          ok: true,
                          text: 'Đã cập nhật bảng giá kinh doanh mới! Đơn hàng và mã SePay QR mới sẽ dùng đúng mức giá này.',
                        });
                      } finally {
                        setPricingSaving(false);
                      }
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                  >
                    <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                    {pricingSaving ? 'Đang lưu bảng giá...' : 'Lưu bảng giá & Áp dụng ngay'}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Direct Wallet Adjustment + Gift Code Manager */}
            <div className="lg:col-span-5 space-y-5">
              {/* Superadmin Adjust/Fix User Wallet */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Fix / Điều chỉnh Xu trực tiếp (Học sinh &amp; Giáo viên)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Cộng bù, trừ nhầm lẫn hoặc đặt chính xác số dư Xu &amp; AI Tutor Pro cho bất kỳ tài khoản nào.
                  </p>
                </div>

                {walletNotice && (
                  <p
                    role="status"
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold ${
                      walletNotice.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {walletNotice.text}
                  </p>
                )}

                <input
                  type="text"
                  value={walletSearch}
                  onChange={(e) => setWalletSearch(e.target.value)}
                  placeholder="Tìm theo tên, mã HS (TE-...), email..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-900"
                />

                <select
                  aria-label="Chọn tài khoản cần điều chỉnh Xu"
                  value={selectedWalletUser?.uid ?? ''}
                  onChange={(e) => setWalletTargetUid(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 bg-white"
                >
                  {walletMatchingUsers.length === 0 ? (
                    <option value="">Không tìm thấy tài khoản nào</option>
                  ) : (
                    walletMatchingUsers.map((u) => (
                      <option key={u.uid} value={u.uid}>
                        [{u.role.toUpperCase()}] {u.displayName} ({u.studentCode || u.email}) · {(u.coinBalance ?? 0).toLocaleString('vi-VN')} Xu · {u.aiProCredits ?? 0} AI
                      </option>
                    ))
                  )}
                </select>

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <select
                    value={walletMode}
                    onChange={(e) =>
                      setWalletMode(e.target.value as 'add' | 'subtract' | 'set')
                    }
                    className="rounded-lg border border-slate-300 px-2 py-1.5 font-semibold bg-white"
                  >
                    <option value="add">+ Cộng Xu</option>
                    <option value="subtract">- Trừ Xu</option>
                    <option value="set">= Đặt số dư</option>
                  </select>
                  <input
                    type="number"
                    min={0}
                    value={walletCoinsInput}
                    onChange={(e) => setWalletCoinsInput(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="Số Xu"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                  <input
                    type="number"
                    value={walletAiDeltaInput}
                    onChange={(e) => setWalletAiDeltaInput(Number(e.target.value) || 0)}
                    placeholder="+/- AI"
                    title="Điều chỉnh thêm/bớt lượt AI Tutor Pro"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                </div>

                <button
                  type="button"
                  disabled={!selectedWalletUser || walletBusy}
                  onClick={async () => {
                    if (!selectedWalletUser) return;
                    setWalletBusy(true);
                    setWalletNotice(null);
                    try {
                      const res = await superadminAdjustUserWallet({
                        targetUid: selectedWalletUser.uid,
                        mode: walletMode,
                        amountCoins: walletCoinsInput,
                        aiDelta: walletAiDeltaInput,
                      });
                      if (!res.ok) {
                        setWalletNotice({ ok: false, text: res.errorVi });
                        return;
                      }
                      setWalletNotice({
                        ok: true,
                        text: `Đã cập nhật ví ${selectedWalletUser.displayName}: ${res.nextCoins.toLocaleString('vi-VN')} Xu · ${res.nextAiCredits} lượt AI Pro.`,
                      });
                    } catch (err) {
                      setWalletNotice({
                        ok: false,
                        text: formatFriendlyFirestoreError(err, 'điều chỉnh Xu người dùng'),
                      });
                    } finally {
                      setWalletBusy(false);
                    }
                  }}
                  className="w-full rounded-lg bg-blue-700 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
                >
                  {walletBusy ? 'Đang cập nhật ví...' : 'Cập nhật Xu & AI Pro ngay'}
                </button>
              </div>

              {/* Gift Code Manager (1x per account) */}
              <div className="rounded-xl border border-slate-200 bg-white p-5 space-y-3">
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Mã Tặng Xu (Gift Code · 1 lần / tài khoản)
                  </h2>
                  <p className="text-[11px] text-slate-500">
                    Tạo mã quà tặng khuyến khích cho sự kiện hoặc lớp học. Mỗi tài khoản chỉ nhập được 1 lần/mã.
                  </p>
                </div>

                {giftNotice && (
                  <p
                    role="status"
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                      giftNotice.ok
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-red-200 bg-red-50 text-red-800'
                    }`}
                  >
                    {giftNotice.text}
                  </p>
                )}

                <div className="grid grid-cols-3 gap-2 text-xs">
                  <input
                    type="text"
                    value={giftCodeInput}
                    onChange={(e) => setGiftCodeInput(e.target.value.toUpperCase())}
                    placeholder="Mã (VD: TET2026)"
                    className="col-span-1 rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold uppercase"
                  />
                  <input
                    type="number"
                    min={5}
                    value={giftCoinsInput}
                    onChange={(e) => setGiftCoinsInput(Math.max(5, Number(e.target.value) || 0))}
                    placeholder="Số Xu"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                  <input
                    type="number"
                    min={1}
                    value={giftMaxUsesInput}
                    onChange={(e) => setGiftMaxUsesInput(Math.max(1, Number(e.target.value) || 1))}
                    placeholder="Số lượt"
                    className="rounded-lg border border-slate-300 px-2.5 py-1.5 font-mono font-bold"
                  />
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={giftNoteInput}
                    onChange={(e) => setGiftNoteInput(e.target.value)}
                    placeholder="Ghi chú sự kiện (tuỳ chọn)"
                    className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={giftBusy || giftCodeInput.trim().length < 4}
                    onClick={async () => {
                      setGiftBusy(true);
                      setGiftNotice(null);
                      try {
                        const res = await saveSuperadminGiftCode({
                          code: giftCodeInput,
                          coins: giftCoinsInput,
                          maxUses: giftMaxUsesInput,
                          active: true,
                          note: giftNoteInput,
                        });
                        if (!res.ok) {
                          setGiftNotice({ ok: false, text: res.error || 'Không thể tạo mã.' });
                          return;
                        }
                        if (res.giftCodes) setGiftCodes(res.giftCodes);
                        setGiftCodeInput('');
                        setGiftNoteInput('');
                        setGiftNotice({ ok: true, text: 'Đã tạo/cập nhật mã tặng Xu thành công!' });
                      } finally {
                        setGiftBusy(false);
                      }
                    }}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    + Lưu mã
                  </button>
                </div>

                {giftCodes.length > 0 && (
                  <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 rounded-lg border border-slate-200 text-xs">
                    {giftCodes.map((g) => (
                      <div
                        key={g.code}
                        className="px-2.5 py-2 flex items-center justify-between gap-2 bg-slate-50/40"
                      >
                        <div className="min-w-0">
                          <span className="font-mono font-bold text-blue-700">{g.code}</span>
                          <span className="ml-2 font-bold text-amber-700">+{g.coins} Xu</span>
                          <span className="ml-2 text-[10.5px] text-slate-500">
                            ({g.usedCount}/{g.maxUses} lượt)
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSuperadminGiftCode(g.code);
                            setGiftCodes((prev) => prev.filter((item) => item.code !== g.code));
                          }}
                          className="text-[11px] font-semibold text-rose-600 hover:text-rose-800 cursor-pointer shrink-0"
                        >
                          Xóa
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>

          {/* Payment Orders List */}
          <section
            aria-labelledby="payment-orders-heading"
            className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div className="flex items-start gap-2.5">
                <Coins className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 id="payment-orders-heading" className="text-base font-bold text-slate-900">
                    Đơn nạp Xu &amp; Tự động mở gói học sinh ({paymentOrders.length})
                  </h2>
                  <p className="text-xs text-slate-500">
                    Các đơn có tiền vào từ Webhook sẽ tự động hoàn tất; bạn cũng có thể đối soát và bấm 1 chạm để cộng Xu + mở khóa học cho học sinh ngay lập tức.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all' as const, label: `Tất cả (${effectivePaymentOrders.length})` },
                    { id: 'pending' as const, label: `Chờ duyệt (${pendingPaymentOrders.length})` },
                    {
                      id: 'paid' as const,
                      label: `Đã nhận (${effectivePaymentOrders.filter((o) => o.status === 'paid').length})`,
                    },
                    {
                      id: 'cancelled' as const,
                      label: `Đã hủy (${effectivePaymentOrders.filter((o) => o.status === 'cancelled').length})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setOrderFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                      orderFilter === f.id
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            {orderActionNotice && (
              <div
                role="status"
                className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-2.5 text-xs font-semibold text-blue-900"
              >
                {orderActionNotice}
              </div>
            )}

            {filteredPaymentOrders.length === 0 ? (
              <p className="text-sm text-slate-500 py-3">
                Chưa có đơn nạp Xu nào trong mục này.
              </p>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 text-[11px] uppercase tracking-wider text-slate-500 border-b border-slate-200">
                    <tr>
                      <th className="px-3.5 py-2.5">Mã CK</th>
                      <th className="px-3.5 py-2.5">Học sinh</th>
                      <th className="px-3.5 py-2.5">Gói nạp &amp; Tự mở khóa</th>
                      <th className="px-3.5 py-2.5 text-right">Số tiền</th>
                      <th className="px-3.5 py-2.5">Trạng thái</th>
                      <th className="px-3.5 py-2.5 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {filteredPaymentOrders.map((order) => {
                      const breakdown = calculateOrderBundleBreakdown({
                        packageId: order.packageId,
                        autoUnlockMode: order.autoUnlockMode,
                        targetSubject: order.targetSubject,
                        targetPassPlan: order.targetPassPlan,
                        pricing: economyPricing,
                        orderGrossCoins: order.coins + order.bonusCoins,
                      });
                      const isBusy = orderBusyId === order.id;
                      return (
                        <tr key={order.id} className="hover:bg-slate-50/70">
                          <td className="px-3.5 py-3 align-top">
                            <div className="font-mono font-bold text-blue-700">
                              {order.transferCode}
                            </div>
                            <div className="text-[11px] text-slate-500 mt-0.5">
                              {order.createdAt
                                ? new Date(order.createdAt).toLocaleString('vi-VN')
                                : ''}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 align-top">
                            <div className="font-semibold text-slate-900">
                              {order.userName}
                            </div>
                            <div className="font-mono text-[11px] text-slate-500">
                              {order.studentCode || order.userId.slice(0, 8)}
                            </div>
                          </td>
                          <td className="px-3.5 py-3 align-top space-y-1">
                            <div className="font-semibold text-slate-900">
                              {order.packageTitle} (+{(order.coins + order.bonusCoins).toLocaleString('vi-VN')} Xu)
                            </div>
                            <div className="text-[11px] text-slate-600">
                              {breakdown.valid ? breakdown.summaryVi : order.note}
                            </div>
                            {order.webhookTxRef && (
                              <div className="font-mono text-[11px] text-emerald-700">
                                Webhook Ref: {order.webhookTxRef}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3 align-top text-right font-mono font-bold text-slate-900 tabular-nums whitespace-nowrap">
                            {formatVnd(order.amountVnd)}
                          </td>
                          <td className="px-3.5 py-3 align-top">
                            {order.status === 'paid' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                Đã nhận &amp; Mở gói
                              </span>
                            ) : order.status === 'cancelled' ? (
                              <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                                <XCircle className="h-3 w-3" aria-hidden="true" />
                                Đã hủy
                              </span>
                            ) : order.webhookTxRef.trim() ? (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                  SePay đã nhận · Chờ chốt sổ
                                </span>
                                <div className="text-[10px] font-semibold text-emerald-700">
                                  Xu &amp; gói học đã tự động cộng
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
                                  <Clock className="h-3 w-3" aria-hidden="true" />
                                  Chờ thanh toán
                                </span>
                                {order.studentReportedPaidAt && (
                                  <div className="text-[10px] font-semibold text-blue-700">
                                    HS đã bấm báo đã chuyển khoản
                                  </div>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-3.5 py-3 align-top text-right">
                            {order.status === 'pending' ? (
                              confirmOrderAction?.orderId === order.id ? (
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1 text-[11px]">
                                  <span className="font-semibold text-amber-950">
                                    {confirmOrderAction.type === 'paid'
                                      ? 'Xác nhận đã nhận tiền?'
                                      : 'Xác nhận hủy đơn?'}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      void (confirmOrderAction.type === 'paid'
                                        ? handleConfirmOrderPaid(order)
                                        : handleCancelOrder(order))
                                    }
                                    className={`rounded-md px-2 py-0.5 font-bold text-white disabled:opacity-50 cursor-pointer ${
                                      confirmOrderAction.type === 'paid'
                                        ? 'bg-emerald-700 hover:bg-emerald-800'
                                        : 'bg-red-600 hover:bg-red-700'
                                    }`}
                                  >
                                    {isBusy ? 'Đang lưu...' : 'Xác nhận'}
                                  </button>
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() => setConfirmOrderAction(null)}
                                    className="rounded-md border border-slate-300 bg-white px-2 py-0.5 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                  >
                                    Hủy
                                  </button>
                                </div>
                              ) : (
                                <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmOrderAction({ orderId: order.id, type: 'paid' })
                                    }
                                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                  >
                                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                                    {order.webhookTxRef.trim()
                                      ? 'Chốt hoàn tất đơn'
                                      : 'Xác nhận đã nhận tiền & Mở gói'}
                                  </button>
                                  {!order.webhookTxRef.trim() && (
                                    <button
                                      type="button"
                                      disabled={isBusy}
                                      onClick={async () => {
                                        setOrderActionNotice(null);
                                        setOrderBusyId(order.id);
                                        try {
                                          const simRes = await superadminSimulateSePayWebhook({
                                            transferCode: order.transferCode,
                                            amountVnd: order.amountVnd,
                                          });
                                          if (!simRes.ok) {
                                            setOrderActionNotice(
                                              simRes.error || 'Không thể test SePay giả lập.'
                                            );
                                            return;
                                          }
                                          await refreshSepayDiagnostics();
                                          setOrderActionNotice(
                                            `Đã gửi webhook SePay giả lập cho mã ${order.transferCode} (${formatVnd(order.amountVnd)}) — khớp ${simRes.matchedCount} đơn trên máy chủ.`
                                          );
                                        } finally {
                                          setOrderBusyId(null);
                                        }
                                      }}
                                      className="rounded-lg border border-blue-200 bg-blue-50 px-2 py-1 text-[11px] font-semibold text-blue-800 hover:bg-blue-100 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                    >
                                      Test SePay
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    disabled={isBusy}
                                    onClick={() =>
                                      setConfirmOrderAction({
                                        orderId: order.id,
                                        type: 'cancelled',
                                      })
                                    }
                                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:text-red-700 hover:border-red-200 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                                  >
                                    Hủy đơn
                                  </button>
                                </div>
                              )
                            ) : (
                              <span className="text-[11px] text-slate-400">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* SUPPORT INBOX TAB (Superadmin only) */}
      {activeSection === 'support' && isSuperadmin && (
      <section
        aria-labelledby="support-inbox-heading"
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5 shadow-xs"
      >
        {/* Header + KPI Strip */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 border border-blue-200/80 text-blue-700 shrink-0">
              <Inbox className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 id="support-inbox-heading" className="text-base sm:text-lg font-extrabold text-slate-900">
                Hộp thư Chatbot Superadmin ({supportMessages.length})
              </h2>
              <p className="text-xs text-slate-500">
                Liên kết trực tiếp email {BOOTSTRAPPED_ADMIN_EMAIL} · Hỗ trợ lọc nhanh, tìm kiếm và trả lời theo mẫu khi lượng hội thoại tăng cao.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 shrink-0">
            <div className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-center">
              <div className="text-[10.5px] font-semibold text-slate-500">Tổng tin nhắn</div>
              <div className="font-mono text-sm font-extrabold text-slate-900 tabular-nums">
                {supportMessages.length}
              </div>
            </div>
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 px-3 py-2 text-center">
              <div className="text-[10.5px] font-semibold text-amber-800">Chờ phản hồi</div>
              <div className="font-mono text-sm font-extrabold text-amber-900 tabular-nums">
                {openSupportCount}
              </div>
            </div>
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-center">
              <div className="text-[10.5px] font-semibold text-emerald-800">Đã trả lời</div>
              <div className="font-mono text-sm font-extrabold text-emerald-900 tabular-nums">
                {repliedSupportCount}
              </div>
            </div>
            <div className="rounded-xl border border-blue-200 bg-blue-50/80 px-3 py-2 text-center">
              <div className="text-[10.5px] font-semibold text-blue-800">Tỷ lệ xử lý</div>
              <div className="font-mono text-sm font-extrabold text-blue-900 tabular-nums">
                {supportMessages.length > 0
                  ? `${Math.round((repliedSupportCount / supportMessages.length) * 100)}%`
                  : '100%'}
              </div>
            </div>
          </div>
        </div>

        {/* Search & Filter Toolbar */}
        {supportMessages.length > 0 && (
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={supportSearchQuery}
                onChange={(e) => {
                  setSupportSearchQuery(e.target.value);
                  setSupportVisibleLimit(20);
                }}
                placeholder="Tìm theo Mã HS, Tên học sinh, Email, Chủ đề hoặc Nội dung..."
                className="w-full rounded-xl border border-slate-300 bg-slate-50/70 pl-9 pr-3 py-2 text-xs sm:text-sm text-slate-900 focus:bg-white focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500 mr-1">
                <Filter className="h-3.5 w-3.5" aria-hidden="true" />
                Lọc:
              </span>
              {(
                [
                  { id: 'all', label: `Tất cả (${supportMessages.length})` },
                  { id: 'open', label: `Chờ trả lời (${openSupportCount})` },
                  { id: 'replied', label: `Đã phản hồi (${repliedSupportCount})` },
                ] as const
              ).map((pill) => {
                const active = supportStatusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => {
                      setSupportStatusFilter(pill.id);
                      setSupportVisibleLimit(20);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? 'border-blue-700 bg-blue-700 text-white shadow-2xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {supportMessages.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center space-y-2">
            <MessageSquare className="h-7 w-7 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-700">
              Chưa có tin nhắn hỗ trợ nào được gửi từ Chatbot.
            </p>
            <p className="text-xs text-slate-500">
              Khi học sinh hoặc phụ huynh gửi yêu cầu hỗ trợ, hộp thư Superadmin sẽ tự động đồng bộ theo thời gian thực.
            </p>
          </div>
        ) : filteredSupportMessages.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-slate-700">
              Không tìm thấy hội thoại nào khớp bộ lọc hiện tại.
            </p>
            <button
              type="button"
              onClick={() => {
                setSupportSearchQuery('');
                setSupportStatusFilter('all');
              }}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              Xóa bộ lọc
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            {/* Left Master Queue (scrollable, paginated) */}
            <div className="lg:col-span-5 space-y-2.5">
              <div className="max-h-[580px] overflow-y-auto space-y-2 pr-1">
                {visibleSupportMessages.map((msg) => {
                  const isSelected = activeSupportMessage?.id === msg.id;
                  const createdLabel = msg.createdAt
                    ? new Date(msg.createdAt).toLocaleString('vi-VN', {
                        day: '2-digit',
                        month: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => setSelectedSupportId(msg.id)}
                      className={`w-full text-left rounded-xl border p-3.5 transition-all cursor-pointer space-y-1.5 ${
                        isSelected
                          ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/15 shadow-xs'
                          : msg.status === 'open'
                          ? 'border-amber-200/90 bg-amber-50/30 hover:border-amber-300 hover:bg-amber-50/60'
                          : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px]">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-extrabold text-blue-700 shrink-0">
                            {msg.studentCode}
                          </span>
                          <span className="font-semibold text-slate-900 truncate">
                            {msg.studentName}
                          </span>
                        </div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold shrink-0 ${
                            msg.status === 'replied'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {msg.status === 'replied' ? 'Đã trả lời' : 'Chờ trả lời'}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-900 truncate">
                        {msg.subject}
                      </p>
                      <p className="text-[11.5px] text-slate-600 line-clamp-2 leading-snug">
                        {msg.message}
                      </p>
                      {createdLabel && (
                        <div className="flex items-center justify-between text-[10.5px] text-slate-400 pt-0.5">
                          <span>{msg.contactEmail || 'Gửi qua Chatbot'}</span>
                          <span className="font-mono tabular-nums">{createdLabel}</span>
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>

              {filteredSupportMessages.length > visibleSupportMessages.length && (
                <button
                  type="button"
                  onClick={() => setSupportVisibleLimit((prev) => prev + 20)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 text-xs font-bold text-blue-700 hover:bg-blue-50 transition-colors cursor-pointer"
                >
                  Xem thêm ({filteredSupportMessages.length - visibleSupportMessages.length} hội thoại còn lại)
                </button>
              )}
            </div>

            {/* Right Detail Workspace */}
            <div className="lg:col-span-7">
              {activeSupportMessage && (() => {
                const msg = activeSupportMessage;
                const draft = replyDrafts[msg.id] ?? '';
                const replyErr = replyErrorById[msg.id];
                const replyOk = replySuccessById[msg.id];
                const emailReplyHref = msg.contactEmail
                  ? `mailto:${encodeURIComponent(msg.contactEmail)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(`Chào ${msg.studentName},\n\nPhản hồi từ Quản trị viên HKICO Arena (${BOOTSTRAPPED_ADMIN_EMAIL}):\n\n`)}`
                  : null;
                const fullTimeLabel = msg.createdAt
                  ? new Date(msg.createdAt).toLocaleString('vi-VN')
                  : '';

                return (
                  <article
                    key={msg.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-200/80 pb-3.5">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="rounded-md bg-blue-100 px-2 py-0.5 font-mono font-extrabold text-blue-800">
                            {msg.studentCode}
                          </span>
                          <span className="font-bold text-slate-900 text-sm">
                            {msg.studentName}
                          </span>
                          {msg.contactEmail && (
                            <span className="text-slate-500">· {msg.contactEmail}</span>
                          )}
                        </div>
                        <h3 className="text-sm sm:text-base font-extrabold text-slate-900">
                          {msg.subject}
                        </h3>
                        {fullTimeLabel && (
                          <p className="text-[11px] text-slate-500 font-mono">
                            Gửi lúc: {fullTimeLabel}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 text-xs shrink-0">
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-bold ${
                            msg.status === 'replied'
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {msg.status === 'replied' ? (
                            <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                          {msg.status === 'replied' ? 'Đã phản hồi' : 'Chờ phản hồi'}
                        </span>
                        {emailReplyHref && (
                          <a
                            href={emailReplyHref}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-50 whitespace-nowrap shrink-0"
                          >
                            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                            Email
                          </a>
                        )}
                      </div>
                    </div>

                    {/* Student Message */}
                    <div className="space-y-1.5">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                        Nội dung học sinh / phụ huynh gửi
                      </span>
                      <p className="text-sm text-slate-800 whitespace-pre-wrap bg-white rounded-xl border border-slate-200 p-3.5 leading-relaxed shadow-2xs">
                        {msg.message}
                      </p>
                    </div>

                    {/* Attached Chatbot Transcript */}
                    {msg.chatTranscript && (
                      <details className="rounded-xl border border-slate-200 bg-white p-3 text-xs text-slate-600">
                        <summary className="cursor-pointer font-bold text-slate-700 hover:text-blue-700 flex items-center gap-1.5">
                          <MessageSquare className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                          Xem ngữ cảnh trao đổi Chatbot đính kèm
                        </summary>
                        <pre className="mt-2.5 max-h-56 overflow-y-auto whitespace-pre-wrap rounded-lg border border-slate-100 bg-slate-50 p-3 font-sans text-xs text-slate-700 leading-relaxed">
                          {msg.chatTranscript}
                        </pre>
                      </details>
                    )}

                    {/* Previous Admin Reply */}
                    {msg.adminReply && (
                      <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-3.5 text-xs text-emerald-950 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2 font-bold">
                          <span>
                            Phản hồi hiện tại trên Chatbot ({msg.repliedByEmail || BOOTSTRAPPED_ADMIN_EMAIL}):
                          </span>
                          {msg.repliedAt && (
                            <span className="font-mono text-[10.5px] text-emerald-700 font-medium">
                              {new Date(msg.repliedAt).toLocaleString('vi-VN')}
                            </span>
                          )}
                        </div>
                        <p className="whitespace-pre-wrap text-xs sm:text-sm leading-relaxed">
                          {msg.adminReply}
                        </p>
                      </div>
                    )}

                    {/* Quick-Reply Templates */}
                    <div className="space-y-2 border-t border-slate-200/80 pt-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-slate-600">
                          Mẫu trả lời nhanh (1 chạm điền vào ô soạn thảo):
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {SUPPORT_QUICK_REPLIES.map((tpl) => (
                          <button
                            key={tpl.label}
                            type="button"
                            onClick={() =>
                              setReplyDrafts((prev) => ({
                                ...prev,
                                [msg.id]: tpl.text,
                              }))
                            }
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-800 transition-colors cursor-pointer"
                          >
                            + {tpl.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Reply Composer */}
                    <div className="space-y-2">
                      {replyErr && (
                        <p role="alert" className="text-xs font-semibold text-rose-700">
                          {replyErr}
                        </p>
                      )}
                      {replyOk && (
                        <p
                          role="status"
                          className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                        >
                          ✓ Đã gửi phản hồi thẳng về Chatbot của {msg.studentName}!
                        </p>
                      )}
                      <textarea
                        rows={3}
                        aria-label={`Phản hồi tin nhắn của ${msg.studentName}`}
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [msg.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                            e.preventDefault();
                            void handleSendAdminSupportReply(msg);
                          }
                        }}
                        placeholder={
                          msg.adminReply
                            ? 'Cập nhật nội dung phản hồi tới Chatbot học sinh (Ctrl+Enter gửi nhanh)...'
                            : 'Nhập phản hồi gửi thẳng về Chatbot của học sinh (Ctrl+Enter gửi nhanh)...'
                        }
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:ring-4 focus:ring-blue-600/10 focus:outline-none leading-relaxed"
                      />
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] text-slate-500">
                          Mẹo: Bấm <kbd className="rounded bg-slate-200 px-1 py-0.5 font-mono text-[10px]">Ctrl+Enter</kbd> để gửi ngay
                        </span>
                        <button
                          type="button"
                          disabled={replySendingId === msg.id}
                          onClick={() => void handleSendAdminSupportReply(msg)}
                          className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
                        >
                          <Send className="h-3.5 w-3.5" aria-hidden="true" />
                          {replySendingId === msg.id
                            ? 'Đang gửi...'
                            : msg.adminReply
                            ? 'Cập nhật phản hồi Chatbot'
                            : 'Gửi phản hồi Chatbot'}
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })()}
            </div>
          </div>
        )}
      </section>
      )}

      {activeSection === 'traffic' && isSuperadmin && <SuperadminTrafficPanel />}

      {activeSection === 'ratings' && isSuperadmin && <SuperadminRatingsPanel />}

      {activeSection === 'legal' && isSuperadmin && (
        <SuperadminLegalPanel
          legalProfile={legalProfile}
          onProfileSaved={(next) => onLegalProfileSaved?.(next)}
          onOpenLegalDoc={(docId) => onOpenLegalDoc?.(docId)}
        />
      )}

      {/* Edit / Reset Student Password Modal */}
      {passwordModalAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="password-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="font-mono text-xs font-bold text-blue-700">
                  {passwordModalAccount.studentCode}
                </p>
                <h2 id="password-modal-title" className="text-base font-bold text-slate-900">
                  Đổi / Reset mật khẩu: {passwordModalAccount.fullName}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Đóng đổi mật khẩu"
                onClick={() => setPasswordModalAccount(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {passwordModalError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {passwordModalError}
              </p>
            )}

            {passwordSavedValue && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 space-y-2 text-xs text-emerald-950">
                <p className="font-bold">
                  Đã cập nhật mật khẩu mới thành công! Các phiên đăng nhập cũ đã tự động đăng xuất.
                </p>
                <div className="flex items-center justify-between gap-2">
                  <span>
                    Mật khẩu mới: <strong className="font-mono">{passwordSavedValue}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      void handleCopyCredentials({
                        studentCode: passwordModalAccount.studentCode,
                        fullName: passwordModalAccount.fullName,
                        password: passwordSavedValue,
                        classCode: passwordModalAccount.classCode,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    {copiedKey === passwordModalAccount.studentCode
                      ? 'Đã sao chép'
                      : 'Sao chép gửi HS'}
                  </button>
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="modal-new-password"
                className="text-xs font-semibold text-slate-700 block"
              >
                Nhập mật khẩu mới (tối thiểu 4 ký tự)
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    id="modal-new-password"
                    type={showModalPassword ? 'text' : 'password'}
                    value={nextPasswordInput}
                    onChange={(e) => setNextPasswordInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 pr-8 py-2 font-mono text-sm text-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowModalPassword((v) => !v)}
                    aria-label={showModalPassword ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    {showModalPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => setNextPasswordInput(generateStudentPassword(8))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Sinh mã mới
                </button>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={passwordSaving}
                onClick={() => {
                  void handleSavePassword(DEFAULT_STUDENT_PASSWORD);
                }}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset về {DEFAULT_STUDENT_PASSWORD}
              </button>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalAccount(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={passwordSaving}
                  onClick={() => void handleSavePassword(nextPasswordInput)}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {passwordSaving ? 'Đang lưu...' : 'Lưu mật khẩu mới'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Inspected Student Progress Panel */}
      {inspectedStudent && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="inspect-student-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-2xl max-h-[85vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 space-y-5 shadow-xl">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3.5">
                <StudentAvatar
                  avatarId={
                    usersByProfileId.get(inspectedStudent.account.id)?.avatarId ??
                    inspectedStudent.account.avatarId
                  }
                  size="lg"
                />
                <div>
                  <p className="font-mono text-xs font-semibold text-blue-700">
                    {inspectedStudent.account.studentCode}
                    {inspectedStudent.account.classCode
                      ? ` · Lớp ${inspectedStudent.account.classCode}`
                      : ''}
                  </p>
                  <h2 id="inspect-student-title" className="text-lg font-bold text-slate-900">
                    Hồ sơ số & Tiến độ: {inspectedStudent.account.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {resolveCurrentGrade(
                      inspectedStudent.account.grade,
                      inspectedStudent.account.gradeBaseYear,
                      inspectedStudent.account.createdAt
                    )}{' '}
                    · {inspectedStudent.account.school}
                    {inspectedStudent.account.phone
                      ? ` · ${inspectedStudent.account.phone}`
                      : ''}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Đóng bảng tiến độ"
                onClick={() => setInspectedStudent(null)}
                className="rounded-lg border border-slate-200 p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2.5 text-xs">
              {SUBJECT_ORDER.map((subj) => {
                const count = filterAttemptsBySubject(
                  inspectedStudent.attempts,
                  subj
                ).length;
                const isMain = subj === inspectedSubject;
                return (
                  <div
                    key={subj}
                    className={`rounded-lg border p-3 ${
                      isMain
                        ? 'border-blue-300 bg-blue-50/70'
                        : 'border-slate-200 bg-slate-50'
                    }`}
                  >
                    <div className="font-bold text-slate-900">
                      {SUBJECT_INFO[subj].label}
                    </div>
                    <div className="text-slate-600 mt-0.5 font-mono tabular-nums">
                      {count} lượt làm · {SUBJECT_INFO[subj].gradeRange}
                    </div>
                  </div>
                );
              })}
            </div>

            {inspectedStudent.loading ? (
              <p className="text-sm text-slate-600 py-4">Đang tải lịch sử bài thi...</p>
            ) : (
              <div className="space-y-5">
                {inspectedWeakTopics.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Chủ đề cần lưu ý
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {inspectedWeakTopics.slice(0, 4).map((t) => (
                        <div
                          key={t.topic}
                          className="rounded-lg border border-slate-200 p-3 flex items-center justify-between text-xs"
                        >
                          <span className="font-medium text-slate-800">
                            {getTopicLabelForSubject(t.topic, inspectedSubject)}
                          </span>
                          <span
                            className={`font-mono font-bold tabular-nums ${
                              t.accuracyPercent < 60
                                ? 'text-red-700'
                                : t.accuracyPercent < 80
                                ? 'text-amber-700'
                                : 'text-emerald-700'
                            }`}
                          >
                            {t.accuracyPercent}% ({t.correctCount}/{t.totalAttempted})
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                    Các bài thi đã nộp ({inspectedStudent.attempts.length})
                  </h3>
                  {inspectedStudent.attempts.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Học sinh chưa nộp bài thi nào.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                      {inspectedStudent.attempts.map((att) => (
                        <div
                          key={att.id}
                          className="p-3.5 flex items-center justify-between gap-3 text-xs"
                        >
                          <div>
                            <p className="font-semibold text-slate-900">{att.examTitle}</p>
                            <p className="text-slate-500">
                              {att.mode === 'mock'
                                ? 'Thi thử'
                                : att.mode === 'weak_drill'
                                ? 'Luyện yếu'
                                : 'Ôn tập'}{' '}
                              · {formatDuration(att.durationSeconds)} · Đúng{' '}
                              {att.score.correctCount}/{att.score.totalQuestions}
                            </p>
                          </div>
                          <span className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                            {att.score.finalScore}/{att.score.maxScore}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Edit Student Info Modal */}
      {editingAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="edit-student-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 id="edit-student-title" className="text-base font-bold text-slate-900">
                Chỉnh sửa tài khoản {editingAccount.studentCode}
              </h2>
              <button
                type="button"
                aria-label="Đóng chỉnh sửa"
                onClick={() => setEditingAccount(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {editError && (
              <p role="alert" className="text-xs font-semibold text-red-700">
                {editError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="edit-fullname" className="text-xs font-semibold text-slate-700 block">
                  Họ và tên
                </label>
                <input
                  id="edit-fullname"
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-phone" className="text-xs font-semibold text-slate-700 block">
                  Số điện thoại
                </label>
                <input
                  id="edit-phone"
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="Ví dụ: 0912 345 678"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-school" className="text-xs font-semibold text-slate-700 block">
                  Trường học
                </label>
                <input
                  id="edit-school"
                  type="text"
                  required
                  value={editSchool}
                  onChange={(e) => setEditSchool(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-grade" className="text-xs font-semibold text-slate-700 block">
                  Khối lớp (Năm học {formatSchoolYearLabel()})
                </label>
                <select
                  id="edit-grade"
                  value={editGrade}
                  onChange={(e) => setEditGrade(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  {GRADE_OPTIONS.map((g) => {
                    const subj = SUBJECT_INFO[getSubjectByGrade(g)].label;
                    return (
                      <option key={g} value={g}>
                        {g} ({subj})
                      </option>
                    );
                  })}
                </select>
                <p className="text-[11px] text-slate-500">
                  Khối lớp tự động tăng +1 mỗi năm học mới (tháng 8). Học sinh không tự sửa.
                </p>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-email" className="text-xs font-semibold text-slate-700 block">
                Email liên hệ
              </label>
              <input
                id="edit-email"
                type="email"
                value={editEmail}
                onChange={(e) => setEditEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label htmlFor="edit-class-code" className="text-xs font-semibold text-slate-700 block">
                  Lớp học (Mã lớp)
                </label>
                <select
                  id="edit-class-code"
                  value={editClassCode}
                  onChange={(e) => {
                    const nextCode = e.target.value;
                    setEditClassCode(nextCode);
                    const cls = classes.find((c) => c.classCode === nextCode);
                    if (cls) {
                      setEditSubject(cls.subject);
                    }
                  }}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="">Chưa xếp lớp</option>
                  {classes.map((cls) => {
                    const disabledForTeacher = isTeacher && cls.status !== 'active';
                    const statusHint =
                      cls.status === 'pending_approval'
                        ? ' [Chờ duyệt]'
                        : cls.status === 'rejected'
                        ? ' [Từ chối]'
                        : cls.status === 'archived'
                        ? ' [Lưu trữ]'
                        : '';
                    return (
                      <option
                        key={cls.id}
                        value={cls.classCode}
                        disabled={disabledForTeacher}
                      >
                        {cls.classCode} — {cls.className} ({SUBJECT_INFO[cls.subject].label} · GV {cls.teacherName}){statusHint}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="edit-course-subject" className="text-xs font-semibold text-slate-700 block">
                  Khóa học được mở *
                </label>
                <select
                  id="edit-course-subject"
                  value={
                    classes.find((c) => c.classCode === editClassCode)?.subject ??
                    editSubject
                  }
                  disabled={Boolean(editClassCode)}
                  onChange={(e) => setEditSubject(e.target.value as CourseSubject)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 disabled:bg-slate-100 disabled:text-slate-600"
                >
                  {SUBJECT_ORDER.map((subj) => (
                    <option key={subj} value={subj}>
                      {SUBJECT_INFO[subj].label} ({SUBJECT_INFO[subj].gradeRange})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-target" className="text-xs font-semibold text-slate-700 block">
                Mục tiêu giải thưởng
              </label>
              <input
                id="edit-target"
                type="text"
                value={editTarget}
                onChange={(e) => setEditTarget(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="edit-notes" className="text-xs font-semibold text-slate-700 block">
                Ghi chú
              </label>
              <input
                id="edit-notes"
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingAccount(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Student Confirmation Modal */}
      {confirmDeleteAccount && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-student-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h2 id="delete-student-title" className="text-lg font-bold text-slate-900">
              Xóa tài khoản học sinh?
            </h2>
            <p className="text-sm text-slate-600">
              Bạn có chắc chắn muốn xóa tài khoản <strong>{confirmDeleteAccount.fullName}</strong> (mã{' '}
              <span className="font-mono font-semibold">{confirmDeleteAccount.studentCode}</span>)? Học sinh này sẽ không thể tiếp tục làm bài bằng tài khoản đã cấp.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteAccount(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeleteAccount;
                  setStudentListError(null);
                  setConfirmDeleteAccount(null);
                  try {
                    await adminDeleteStudentAccount(target);
                    onRefreshData?.();
                  } catch (error) {
                    setStudentListError(
                      formatFriendlyFirestoreError(error, `xóa tài khoản ${target.studentCode}`)
                    );
                  }
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Xóa tài khoản
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Class Confirmation Modal */}
      {confirmDeleteClass && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-class-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h2 id="delete-class-title" className="text-lg font-bold text-slate-900">
              Xóa lớp {confirmDeleteClass.classCode}?
            </h2>
            <p className="text-sm text-slate-600">
              Lớp <strong>{confirmDeleteClass.className}</strong> (GV {confirmDeleteClass.teacherName}) sẽ bị xóa. Tài khoản các học sinh vẫn được giữ nguyên ở trạng thái chưa xếp lớp.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteClass(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                onClick={async () => {
                  const target = confirmDeleteClass;
                  setConfirmDeleteClass(null);
                  if (editingClass?.id === target.id) handleResetClassForm();
                  try {
                    await adminDeleteClassGroup(target.id, {
                      isTeacherActor: isTeacher,
                      teacherId,
                      actorUid: adminUid,
                    });
                    setClsSuccess(`Đã xóa lớp ${target.classCode}.`);
                    onRefreshData?.();
                  } catch (error) {
                    setClsError(formatFriendlyFirestoreError(error, `xóa lớp ${target.classCode}`));
                  }
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Xóa lớp học
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
