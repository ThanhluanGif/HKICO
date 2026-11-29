import React, { useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  ExamAttempt,
  ProvisionedStudentAccount,
  SupportMessage,
  TOPIC_LABELS,
  UserAccountDoc,
} from '../types/exam';
import {
  adminBatchProvisionStudentAccounts,
  adminDeleteStudentAccount,
  adminLoadStudentAttempts,
  adminProvisionStudentAccount,
  adminReplySupportMessage,
  adminSetOrResetStudentPassword,
  adminUpdateStudentAccount,
} from '../services/accountService';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  DEFAULT_STUDENT_PASSWORD,
  generateStudentPassword,
  generateUniqueStudentCode,
  normalizeStudentCode,
} from '../utils/accountValidation';
import {
  buildSampleExcelRows,
  downloadAccountsExcel,
  ExcelImportRow,
  normalizeExcelImportRows,
  parseSpreadsheetFile,
} from '../utils/excelAccounts';
import { analyzeTopicPerformance, formatDuration } from '../utils/scoring';
import { StudentAvatar } from './StudentAvatar';

interface AdminViewProps {
  adminUid: string;
  accounts: ProvisionedStudentAccount[];
  users: UserAccountDoc[];
  supportMessages: SupportMessage[];
}

export const AdminView: React.FC<AdminViewProps> = ({
  adminUid,
  accounts,
  users,
  supportMessages,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<
    'all' | 'active' | 'suspended' | 'unclaimed'
  >('all');

  const existingCodesSet = useMemo(
    () => new Set(accounts.map((a) => normalizeStudentCode(a.studentCode))),
    [accounts]
  );
  const existingEmailsSet = useMemo(
    () => new Set(accounts.map((a) => a.email.trim().toLowerCase()).filter(Boolean)),
    [accounts]
  );

  // Single create form state
  const [studentCode, setStudentCode] = useState(() =>
    generateUniqueStudentCode(new Set(accounts.map((a) => a.studentCode)))
  );
  const [initialPassword, setInitialPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [showInitialPassword, setShowInitialPassword] = useState(true);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [school, setSchool] = useState('');
  const [grade, setGrade] = useState('Lớp 6');
  const [targetAward, setTargetAward] = useState('Huy chương Vàng Vòng Chung kết QG');
  const [notes, setNotes] = useState('');
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<{
    studentCode: string;
    password: string;
    fullName: string;
    email: string;
  } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Excel batch import state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [defaultBatchSchool, setDefaultBatchSchool] = useState('THCS FPT Cầu Giấy');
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
      email: string;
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
  const [editEmail, setEditEmail] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editGrade, setEditGrade] = useState('Lớp 6');
  const [editTarget, setEditTarget] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editError, setEditError] = useState<string | null>(null);
  const [savingEdit, setSavingEdit] = useState(false);

  // Confirm delete state
  const [confirmDeleteAccount, setConfirmDeleteAccount] =
    useState<ProvisionedStudentAccount | null>(null);

  // Student progress inspection drawer
  const [inspectedStudent, setInspectedStudent] = useState<{
    account: ProvisionedStudentAccount;
    attempts: ExamAttempt[];
    loading: boolean;
  } | null>(null);

  // Support chatbot inbox reply state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replySendingId, setReplySendingId] = useState<string | null>(null);
  const [replyErrorById, setReplyErrorById] = useState<Record<string, string>>({});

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
      if (!q) return true;
      return (
        acc.fullName.toLowerCase().includes(q) ||
        acc.studentCode.toLowerCase().includes(q) ||
        acc.email.toLowerCase().includes(q) ||
        acc.school.toLowerCase().includes(q)
      );
    });
  }, [accounts, searchQuery, statusFilter, usersByProfileId]);

  const handleCopyCredentials = async (payload: {
    studentCode: string;
    fullName: string;
    password?: string;
    email?: string;
  }) => {
    const appUrl = window.location.origin;
    const lines = [
      `Tài khoản luyện thi HKICO Blockly Arena`,
      `Học sinh: ${payload.fullName}`,
      `Mã học sinh: ${payload.studentCode}`,
    ];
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
      const res = await adminProvisionStudentAccount(adminUid, {
        studentCode,
        password: initialPassword,
        email,
        fullName,
        school,
        grade,
        targetAward,
        notes,
      });
      if (!res.ok) {
        setFormError(res.errorVi);
        return;
      }
      setCreatedNotice({
        studentCode: res.studentCode,
        password: res.password,
        fullName: fullName.trim(),
        email: email.trim().toLowerCase(),
      });
      setFullName('');
      setEmail('');
      setNotes('');
      const nextUsed = new Set(existingCodesSet);
      nextUsed.add(res.studentCode);
      setStudentCode(generateUniqueStudentCode(nextUsed));
      setInitialPassword(DEFAULT_STUDENT_PASSWORD);
    } finally {
      setCreating(false);
    }
  };

  // --- Excel Import Handlers ---
  const handleDownloadSampleExcel = async () => {
    const sampleRows = buildSampleExcelRows(existingCodesSet, defaultBatchSchool, 5);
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
        defaultBatchSchool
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
    const sample = buildSampleExcelRows(existingCodesSet, defaultBatchSchool, 5);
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
      const res = await adminBatchProvisionStudentAccounts(adminUid, validRows);
      setBatchCreatedResult({
        created: res.created,
        skippedCount: res.skipped.length,
      });
      setExcelRows([]);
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
    } finally {
      setPasswordSaving(false);
    }
  };

  // --- Edit Info Modal Handlers ---
  const openEditModal = (acc: ProvisionedStudentAccount) => {
    setEditingAccount(acc);
    setEditFullName(acc.fullName);
    setEditEmail(acc.email);
    setEditSchool(acc.school);
    setEditGrade(acc.grade);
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
      const res = await adminUpdateStudentAccount(editingAccount, {
        fullName: editFullName,
        email: editEmail,
        school: editSchool,
        grade: editGrade,
        targetAward: editTarget,
        notes: editNotes,
        status: editingAccount.status,
      });
      if (!res.ok) {
        setEditError(res.errorVi);
        return;
      }
      setEditingAccount(null);
    } finally {
      setSavingEdit(false);
    }
  };

  const handleToggleSuspend = async (acc: ProvisionedStudentAccount) => {
    const nextStatus = acc.status === 'active' ? 'suspended' : 'active';
    await adminUpdateStudentAccount(acc, {
      fullName: acc.fullName,
      email: acc.email,
      school: acc.school,
      grade: acc.grade,
      targetAward: acc.targetAward,
      notes: acc.notes,
      status: nextStatus,
    });
  };

  const handleInspectStudent = async (acc: ProvisionedStudentAccount) => {
    setInspectedStudent({ account: acc, attempts: [], loading: true });
    const list = await adminLoadStudentAttempts(acc.id, acc.claimedUid);
    setInspectedStudent({ account: acc, attempts: list, loading: false });
  };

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
    try {
      const res = await adminReplySupportMessage(msg.id, draft);
      if (!res.ok) {
        setReplyErrorById((prev) => ({ ...prev, [msg.id]: res.errorVi }));
        return;
      }
      setReplyDrafts((prev) => ({ ...prev, [msg.id]: '' }));
    } finally {
      setReplySendingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-8">
      <header className="space-y-1">
        <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700">
          <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          Trang Quản trị viên (Admin)
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
          Cấp tài khoản, mật khẩu & Quản lý học sinh HKICO Blockly
        </h1>
        <p className="text-sm text-slate-600">
          Tạo từng tài khoản hoặc nhập nhanh danh sách bằng Excel với mã tự động sinh, đổi/reset mật khẩu và theo dõi tiến độ từng bạn.
        </p>
      </header>

      {/* Admin KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Tổng tài khoản đã cấp</span>
            <Users className="h-4 w-4 text-slate-400" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {stats.total}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Đã đăng nhập làm bài</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.activated}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Đang hoạt động</span>
            <Unlock className="h-4 w-4 text-blue-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {stats.active}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Đang tạm khóa</span>
            <Lock className="h-4 w-4 text-red-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-red-700 tabular-nums">
            {stats.suspended}
          </p>
        </div>
      </section>

      {/* Single Account Provisioning Form */}
      <section
        aria-labelledby="provision-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-5"
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 pb-4">
          <UserPlus className="h-5 w-5 text-blue-700" aria-hidden="true" />
          <div>
            <h2 id="provision-heading" className="text-base font-bold text-slate-900">
              Cấp tài khoản học sinh mới
            </h2>
            <p className="text-xs text-slate-500">
              Hệ thống tự động sinh Mã học sinh (dạng TE-013575) & Mật khẩu để học sinh đăng nhập ngay.
            </p>
          </div>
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
                {createdNotice.email ? ` · Email: ${createdNotice.email}` : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleCopyCredentials(createdNotice)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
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
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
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
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
                >
                  Teky@123
                </button>
                <button
                  type="button"
                  onClick={() => setInitialPassword(generateStudentPassword(8))}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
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
                onChange={(e) => setGrade(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              >
                <option value="Lớp 5">Lớp 5 (Blockly)</option>
                <option value="Lớp 6">Lớp 6 (Blockly)</option>
                <option value="Lớp 7">Lớp 7 (Blockly)</option>
              </select>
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
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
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
                Ghi chú lớp học
              </label>
              <input
                id="admin-notes"
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ví dụ: Đội tuyển Blockly HKICO 2026 - Ca tối T4"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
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
                Tải file Excel mẫu có sẵn các trường & mã tự động, hoặc tải lên danh sách chỉ cần có cột Họ và tên — hệ thống tự sinh Mã HS, Mật khẩu và Trường mặc định để nhập không bị lỗi.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleDownloadSampleExcel()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-blue-700" aria-hidden="true" />
              Tải file Excel mẫu (.xlsx)
            </button>

            <button
              type="button"
              onClick={handleGenerateSamplePreviewRows}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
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
              Trường mặc định (tự điền nếu cột Trường trong Excel bị trống)
            </label>
            <input
              id="batch-default-school"
              type="text"
              value={defaultBatchSchool}
              onChange={(e) => setDefaultBatchSchool(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>
          <p className="text-xs text-slate-500 leading-relaxed">
            Các cột hỗ trợ: <span className="font-mono text-slate-700">Mã học sinh</span> (tự sinh dạng TE-013575 nếu trống/trùng),{' '}
            <span className="font-mono text-slate-700">Họ và tên</span>,{' '}
            <span className="font-mono text-slate-700">Mật khẩu</span> (tự sinh nếu trống),{' '}
            <span className="font-mono text-slate-700">Trường học</span>,{' '}
            <span className="font-mono text-slate-700">Khối lớp</span>,{' '}
            <span className="font-mono text-slate-700">Email liên hệ</span>,{' '}
            <span className="font-mono text-slate-700">Ghi chú</span>.
          </p>
        </div>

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
                <p>Đã bỏ qua {batchCreatedResult.skippedCount} dòng không hợp lệ.</p>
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap cursor-pointer"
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
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Tự sinh lại mã không trùng
                </button>
                <button
                  type="button"
                  onClick={() => setExcelRows([])}
                  className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy danh sách
                </button>
                <button
                  type="button"
                  disabled={excelImporting || validExcelCount === 0}
                  onClick={() => void handleConfirmBatchImport()}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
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
                    <th className="px-3 py-2.5">Trường & Lớp</th>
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

      {/* Provisioned Student Accounts Table */}
      <section aria-labelledby="accounts-table-heading" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <h2 id="accounts-table-heading" className="text-lg font-bold text-slate-900">
            Danh sách tài khoản học sinh ({filteredAccounts.length})
          </h2>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search
                className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Tìm học sinh theo tên, mã hoặc email"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên, mã HS, email..."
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
                  className={`rounded-md px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer ${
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
                  <th className="px-4 py-3">Học sinh & Trường</th>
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
                              {acc.fullName}
                            </div>
                            <div className="text-xs text-slate-500">
                              {acc.grade} · {acc.school}
                            </div>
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
                        {acc.status === 'active' ? (
                          <span className="font-semibold text-emerald-700">Đang mở</span>
                        ) : (
                          <span className="font-semibold text-red-700">Đã khóa</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openPasswordModal(acc)}
                            aria-label={`Đổi hoặc reset mật khẩu ${acc.fullName}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                            Mật khẩu
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleInspectStudent(acc)}
                            aria-label={`Xem kết quả của ${acc.fullName}`}
                            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-blue-700 hover:bg-blue-50 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Tiến độ
                          </button>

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

      {/* Support Chatbot Inbox linked with nluan5517@gmail.com */}
      <section
        aria-labelledby="support-inbox-heading"
        className="rounded-xl border border-slate-200 bg-white p-6 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-start gap-2.5">
            <MessageSquare className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 id="support-inbox-heading" className="text-base font-bold text-slate-900">
                Tin nhắn liên hệ từ Chatbot ({supportMessages.length})
              </h2>
              <p className="text-xs text-slate-500">
                Liên kết trực tiếp với email {BOOTSTRAPPED_ADMIN_EMAIL}. Học sinh và phụ huynh nhắn qua Chatbot sẽ hiển thị tại đây để bạn phản hồi ngay.
              </p>
            </div>
          </div>
          <span className="font-mono text-xs font-semibold text-amber-700 whitespace-nowrap">
            {openSupportCount} tin chưa trả lời
          </span>
        </div>

        {supportMessages.length === 0 ? (
          <p className="text-sm text-slate-500 py-2">
            Chưa có tin nhắn hỗ trợ nào được gửi từ Chatbot.
          </p>
        ) : (
          <div className="space-y-3">
            {supportMessages.map((msg) => {
              const draft = replyDrafts[msg.id] ?? '';
              const replyErr = replyErrorById[msg.id];
              const emailReplyHref = msg.contactEmail
                ? `mailto:${encodeURIComponent(msg.contactEmail)}?subject=${encodeURIComponent(`Re: ${msg.subject}`)}&body=${encodeURIComponent(`Chào ${msg.studentName},\n\nPhản hồi từ Quản trị viên HKICO Blockly Arena (${BOOTSTRAPPED_ADMIN_EMAIL}):\n\n`)}`
                : null;
              return (
                <article
                  key={msg.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-mono font-bold text-blue-700">
                          {msg.studentCode}
                        </span>
                        <span className="font-semibold text-slate-900">
                          {msg.studentName}
                        </span>
                        {msg.contactEmail && (
                          <span className="text-slate-500">· {msg.contactEmail}</span>
                        )}
                      </div>
                      <h3 className="text-sm font-bold text-slate-900">{msg.subject}</h3>
                    </div>

                    <div className="flex items-center gap-2 text-xs">
                      <span
                        className={`font-semibold ${
                          msg.status === 'replied'
                            ? 'text-emerald-700'
                            : 'text-amber-700'
                        }`}
                      >
                        {msg.status === 'replied' ? 'Đã phản hồi' : 'Chờ phản hồi'}
                      </span>
                      {emailReplyHref && (
                        <a
                          href={emailReplyHref}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-blue-700 hover:bg-blue-50"
                        >
                          <Mail className="h-3 w-3" aria-hidden="true" />
                          Trả lời Email
                        </a>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-slate-800 whitespace-pre-wrap bg-white rounded-lg border border-slate-200 p-3">
                    {msg.message}
                  </p>

                  {msg.chatTranscript && (
                    <details className="text-xs text-slate-600">
                      <summary className="cursor-pointer font-medium text-slate-700 hover:text-slate-900">
                        Xem ngữ cảnh trao đổi Chatbot đính kèm
                      </summary>
                      <pre className="mt-2 whitespace-pre-wrap rounded-lg border border-slate-200 bg-white p-2.5 font-sans text-xs text-slate-600">
                        {msg.chatTranscript}
                      </pre>
                    </details>
                  )}

                  {msg.adminReply && (
                    <div className="rounded-lg border border-emerald-200 bg-emerald-50/70 p-3 text-xs text-emerald-950 space-y-1">
                      <p className="font-semibold">
                        Đã phản hồi trên Chatbot ({msg.repliedByEmail || BOOTSTRAPPED_ADMIN_EMAIL}):
                      </p>
                      <p className="whitespace-pre-wrap">{msg.adminReply}</p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    {replyErr && (
                      <p className="text-xs font-semibold text-red-700">{replyErr}</p>
                    )}
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        aria-label={`Phản hồi tin nhắn của ${msg.studentName}`}
                        value={draft}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [msg.id]: e.target.value,
                          }))
                        }
                        placeholder={
                          msg.adminReply
                            ? 'Cập nhật nội dung phản hồi tới Chatbot học sinh...'
                            : 'Nhập phản hồi gửi thẳng về Chatbot của học sinh...'
                        }
                        className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs sm:text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={replySendingId === msg.id}
                        onClick={() => void handleSendAdminSupportReply(msg)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 whitespace-nowrap cursor-pointer"
                      >
                        <Send className="h-3.5 w-3.5" aria-hidden="true" />
                        {replySendingId === msg.id ? 'Đang gửi...' : 'Gửi phản hồi Chatbot'}
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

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
                        email: passwordModalAccount.email,
                      })
                    }
                    className="inline-flex items-center gap-1 rounded-md bg-emerald-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-emerald-800 cursor-pointer"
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
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap cursor-pointer"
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
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Reset về {DEFAULT_STUDENT_PASSWORD}
              </button>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPasswordModalAccount(null)}
                  className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={passwordSaving}
                  onClick={() => void handleSavePassword(nextPasswordInput)}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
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
                  </p>
                  <h2 id="inspect-student-title" className="text-lg font-bold text-slate-900">
                    Hồ sơ số & Tiến độ: {inspectedStudent.account.fullName}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {inspectedStudent.account.grade} · {inspectedStudent.account.school}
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
              <div className="rounded-lg border border-blue-200 bg-blue-50/60 p-3">
                <div className="font-bold text-blue-900">Blockly</div>
                <div className="text-slate-600 mt-0.5">
                  Đang học · {inspectedStudent.attempts.length} lượt làm
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-bold text-slate-800">Scratch</div>
                <div className="text-slate-500 mt-0.5">Sắp ra mắt</div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                <div className="font-bold text-slate-800">Python</div>
                <div className="text-slate-500 mt-0.5">Sắp ra mắt</div>
              </div>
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
                            {TOPIC_LABELS[t.topic]}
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
                  Khối lớp
                </label>
                <select
                  id="edit-grade"
                  value={editGrade}
                  onChange={(e) => setEditGrade(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
                >
                  <option value="Lớp 5">Lớp 5</option>
                  <option value="Lớp 6">Lớp 6</option>
                  <option value="Lớp 7">Lớp 7</option>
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
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {savingEdit ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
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
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = confirmDeleteAccount;
                  setConfirmDeleteAccount(null);
                  void adminDeleteStudentAccount(target);
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Xóa tài khoản
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
