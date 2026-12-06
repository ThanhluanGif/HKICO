import React, { useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  ClipboardCheck,
  Download,
  Edit3,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  UserAccountDoc,
} from '../types/exam';
import {
  batchCreateStudentsClient,
  createUnifiedAccountClient,
  deleteClassGroup,
  deleteUnifiedAccountClient,
  fetchStudentAttempts,
  loadStudentsAttemptsBatch,
  resetUnifiedAccountPasswordClient,
  saveClassGroup,
  updateUnifiedAccountClient,
} from '../services/accountService';
import {
  DEFAULT_STUDENT_PASSWORD,
  GRADE_OPTIONS,
  normalizeClassCode,
  normalizeStudentCode,
} from '../utils/accountValidation';
import {
  buildSampleExcelRows,
  downloadAccountsExcel,
  normalizeExcelImportRows,
  parseSpreadsheetFile,
} from '../utils/excelAccounts';
import { formatDuration } from '../utils/scoring';
import { TeacherExamAssignmentPanel } from './TeacherExamAssignmentPanel';

type AdminTabId = 'classes' | 'students' | 'assignments' | 'teachers';

interface AdminViewProps {
  currentUser: UserAccountDoc;
  users: UserAccountDoc[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  assignedExams: AssignedExamRecord[];
  onRefreshAll: () => Promise<void>;
  refreshing?: boolean;
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  users,
  classes,
  exams,
  assignedExams,
  onRefreshAll,
  refreshing = false,
}) => {
  const isSuperadmin = currentUser.role === 'superadmin';
  const [activeTab, setActiveTab] = useState<AdminTabId>('students');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [busy, setBusy] = useState(false);

  const teachers = useMemo(
    () => users.filter((u) => u.role === 'teacher'),
    [users]
  );
  const students = useMemo(
    () =>
      users.filter(
        (u) =>
          u.role === 'student' &&
          (u.accountCode || u.studentCode).toUpperCase() !== 'ADMIN'
      ),
    [users]
  );
  const parents = useMemo(
    () => users.filter((u) => u.role === 'parent'),
    [users]
  );

  const parentByStudentUid = useMemo(() => {
    const map = new Map<string, UserAccountDoc>();
    for (const p of parents) {
      if (p.linkedStudentUid) map.set(p.linkedStudentUid, p);
    }
    return map;
  }, [parents]);

  // --- Student / Parent State ---
  const [studentSearch, setStudentSearch] = useState('');
  const [studentClassFilter, setStudentClassFilter] = useState('all');
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [sCode, setSCode] = useState('');
  const [sName, setSName] = useState('');
  const [sPassword, setSPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [sGrade, setSGrade] = useState('Lớp 5');
  const [sSchool, setSSchool] = useState('');
  const [sPhone, setSPhone] = useState('');
  const [sClassId, setSClassId] = useState(classes[0]?.id ?? '');
  const [sSubjects, setSSubjects] = useState<CourseSubject[]>(
    isSuperadmin ? ['blockly'] : currentUser.allowedSubjects ?? ['blockly']
  );
  const [alsoCreateParent, setAlsoCreateParent] = useState(false);
  const [pCode, setPCode] = useState('');
  const [pName, setPName] = useState('');

  // Excel import
  const excelInputRef = useRef<HTMLInputElement | null>(null);

  // Student Attempts Modal
  const [viewingStudent, setViewingStudent] = useState<UserAccountDoc | null>(null);
  const [viewingAttempts, setViewingAttempts] = useState<ExamAttempt[]>([]);
  const [loadingAttempts, setLoadingAttempts] = useState(false);

  // Reset Password Modal
  const [resetTarget, setResetTarget] = useState<UserAccountDoc | null>(null);
  const [resetPasswordInput, setResetPasswordInput] = useState(DEFAULT_STUDENT_PASSWORD);

  // --- Class State ---
  const [editingClassCode, setEditingClassCode] = useState<string | null>(null);
  const [cCode, setCCode] = useState('');
  const [cName, setCName] = useState('');
  const [cSubject, setCSubject] = useState<CourseSubject>(
    currentUser.allowedSubjects?.[0] ?? 'blockly'
  );
  const [cSchedule, setCSchedule] = useState('');
  const [cTeacherUid, setCTeacherUid] = useState(currentUser.uid);

  // --- Teacher State (Superadmin) ---
  const [tCode, setTCode] = useState('');
  const [tName, setTName] = useState('');
  const [tPassword, setTPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [tPhone, setTPhone] = useState('');
  const [tSchool, setTSchool] = useState('');
  const [tSubjects, setTSubjects] = useState<CourseSubject[]>(['scratch', 'blockly', 'python']);

  // --- Class Scoreboard State ---
  const [scoreClassId, setScoreClassId] = useState(classes[0]?.id ?? '');
  const [classScoresLoading, setClassScoresLoading] = useState(false);
  const [classScoresMap, setClassScoresMap] = useState<Record<string, ExamAttempt[]>>({});

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentClassFilter !== 'all' && (s.classId || '') !== studentClassFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.displayName.toLowerCase().includes(q) ||
        (s.accountCode || s.studentCode).toLowerCase().includes(q) ||
        (s.classCode || '').toLowerCase().includes(q)
      );
    });
  }, [students, studentSearch, studentClassFilter]);

  const suggestStudentCode = () => {
    const existing = new Set(users.map((u) => (u.accountCode || u.studentCode).toUpperCase()));
    let n = students.length + 1;
    while (existing.has(`HS-${String(n).padStart(3, '0')}`)) n += 1;
    const code = `HS-${String(n).padStart(3, '0')}`;
    setSCode(code);
    if (!pCode) setPCode(`PH-${String(n).padStart(3, '0')}`);
  };

  const suggestTeacherCode = () => {
    const existing = new Set(users.map((u) => (u.accountCode || u.studentCode).toUpperCase()));
    let n = teachers.length + 1;
    while (existing.has(`GV-${String(n).padStart(3, '0')}`)) n += 1;
    setTCode(`GV-${String(n).padStart(3, '0')}`);
  };

  const handleCreateStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeStudentCode(sCode);
    if (!code) {
      setNotice({ type: 'error', text: 'Vui lòng nhập Mã học sinh (ví dụ: HS-001).' });
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await createUnifiedAccountClient({
      role: 'student',
      accountCode: code,
      password: sPassword.trim() || DEFAULT_STUDENT_PASSWORD,
      fullName: sName.trim(),
      grade: sGrade,
      school: sSchool.trim(),
      phone: sPhone.trim(),
      classId: sClassId || undefined,
      allowedSubjects: sSubjects,
    });
    if (!res.ok) {
      setBusy(false);
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }

    let parentNote = '';
    if (alsoCreateParent) {
      const parentCode = normalizeStudentCode(pCode || `PH-${code}`);
      const pRes = await createUnifiedAccountClient({
        role: 'parent',
        accountCode: parentCode,
        password: sPassword.trim() || DEFAULT_STUDENT_PASSWORD,
        fullName: pName.trim() || `Phụ huynh ${sName.trim()}`,
        phone: sPhone.trim(),
        linkedStudentUid: res.uid,
        linkedStudentCode: res.accountCode,
      });
      if (pRes.ok) {
        parentNote = ` & Phụ huynh ${pRes.accountCode}`;
      } else {
        parentNote = ` (Lỗi tạo Phụ huynh: ${pRes.errorVi})`;
      }
    }

    setBusy(false);
    setNotice({
      type: 'success',
      text: `Đã tạo tài khoản Học sinh ${res.accountCode} (MK: ${res.password})${parentNote}. Có thể đăng nhập ngay.`,
    });
    setSCode('');
    setSName('');
    setPCode('');
    setPName('');
    setShowStudentForm(false);
    await onRefreshAll();
  };

  const handleQuickCreateParent = async (student: UserAccountDoc) => {
    const baseCode = (student.accountCode || student.studentCode).replace(/^HS-?/i, '');
    const defaultParentCode = `PH-${baseCode || student.accountCode}`;
    const rawCode = window.prompt(
      `Nhập Mã tài khoản Phụ huynh cho em ${student.displayName}:`,
      defaultParentCode
    );
    if (!rawCode) return;
    const rawPw = window.prompt(
      `Nhập Mật khẩu (tối thiểu 6 ký tự):`,
      DEFAULT_STUDENT_PASSWORD
    );
    if (!rawPw) return;

    setBusy(true);
    const res = await createUnifiedAccountClient({
      role: 'parent',
      accountCode: rawCode,
      password: rawPw,
      fullName: `Phụ huynh ${student.displayName}`,
      linkedStudentUid: student.uid,
      linkedStudentCode: student.accountCode || student.studentCode,
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({
      type: 'success',
      text: `Đã tạo tài khoản Phụ huynh ${res.accountCode} (MK: ${res.password}) cho em ${student.displayName}.`,
    });
    await onRefreshAll();
  };

  const handleExcelFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setBusy(true);
    setNotice(null);
    try {
      const matrix = await parseSpreadsheetFile(file);
      const existingCodes = new Set(
        users.map((u) => (u.accountCode || u.studentCode).toUpperCase())
      );
      const parsed = normalizeExcelImportRows(
        matrix,
        existingCodes,
        new Set<string>(),
        'THCS HKICO',
        sClassId || classes[0]?.classCode || ''
      );
      const validRows = parsed.filter((r) => r.valid);
      if (validRows.length === 0) {
        setBusy(false);
        setNotice({
          type: 'error',
          text: 'Không tìm thấy dòng học sinh hợp lệ trong file Excel.',
        });
        return;
      }

      const classIdByCode = new Map(classes.map((c) => [c.classCode.toUpperCase(), c.id]));
      const payloadRows = validRows.map((r) => ({
        role: 'student' as const,
        accountCode: r.studentCode,
        password: r.password || DEFAULT_STUDENT_PASSWORD,
        fullName: r.fullName,
        contactEmail: r.email,
        phone: r.phone,
        school: r.school,
        grade: r.grade,
        classId: classIdByCode.get(r.classCode.toUpperCase()) || sClassId || undefined,
      }));

      const batchRes = await batchCreateStudentsClient(payloadRows, sClassId || undefined);
      const createdRows = batchRes.results.filter((r) => r.ok);
      if (createdRows.length > 0) {
        await downloadAccountsExcel(
          createdRows.map((r) => ({
            studentCode: r.accountCode,
            fullName: r.fullName,
            password: r.password || DEFAULT_STUDENT_PASSWORD,
            school: '',
            grade: '',
          })),
          `HKICO_TaiKhoan_${new Date().toISOString().slice(0, 10)}.xlsx`
        );
      }

      setNotice({
        type: batchRes.successCount > 0 ? 'success' : 'error',
        text: `Đã tạo ${batchRes.successCount}/${batchRes.results.length} học sinh từ Excel${
          batchRes.failedCount > 0 ? ` (${batchRes.failedCount} dòng lỗi)` : ''
        }.`,
      });
      await onRefreshAll();
    } catch (err) {
      setNotice({
        type: 'error',
        text: err instanceof Error ? err.message : 'Không đọc được file Excel.',
      });
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadSampleExcel = async () => {
    const rows = buildSampleExcelRows(
      new Set(users.map((u) => (u.accountCode || u.studentCode).toUpperCase())),
      'THCS FPT Cầu Giấy',
      5,
      classes[0]?.classCode || ''
    );
    await downloadAccountsExcel(rows, 'HKICO_Mau_Nhap_Hoc_Sinh.xlsx');
  };

  const handleSaveClass = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetTeacher =
      isSuperadmin
        ? teachers.find((t) => t.uid === cTeacherUid) ?? currentUser
        : currentUser;

    setBusy(true);
    setNotice(null);
    const res = await saveClassGroup({
      actorUid: currentUser.uid,
      classCode: editingClassCode || cCode,
      className: cName,
      subject: cSubject,
      teacherUid: targetTeacher.uid,
      teacherName: targetTeacher.displayName,
      schedule: cSchedule,
      isEdit: Boolean(editingClassCode),
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({
      type: 'success',
      text: editingClassCode
        ? `Đã cập nhật lớp ${res.classId}.`
        : `Đã tạo lớp ${res.classId}.`,
    });
    setEditingClassCode(null);
    setCCode('');
    setCName('');
    setCSchedule('');
    await onRefreshAll();
  };

  const handleDeleteClass = async (cls: ClassGroup) => {
    if (!window.confirm(`Xóa lớp ${cls.classCode} (${cls.className})?`)) return;
    setBusy(true);
    const res = await deleteClassGroup(cls.id);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({ type: 'success', text: `Đã xóa lớp ${cls.classCode}.` });
    await onRefreshAll();
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = normalizeStudentCode(tCode);
    if (!code) {
      setNotice({ type: 'error', text: 'Vui lòng nhập Mã giáo viên (ví dụ: GV-001).' });
      return;
    }
    if (tSubjects.length === 0) {
      setNotice({ type: 'error', text: 'Chọn ít nhất 1 môn học phụ trách.' });
      return;
    }
    setBusy(true);
    setNotice(null);
    const res = await createUnifiedAccountClient({
      role: 'teacher',
      accountCode: code,
      password: tPassword.trim() || DEFAULT_STUDENT_PASSWORD,
      fullName: tName.trim(),
      phone: tPhone.trim(),
      school: tSchool.trim(),
      allowedSubjects: tSubjects,
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({
      type: 'success',
      text: `Đã tạo Giáo viên ${res.accountCode} (MK: ${res.password}). Giáo viên có thể đăng nhập ngay.`,
    });
    setTCode('');
    setTName('');
    setTPhone('');
    setTSchool('');
    await onRefreshAll();
  };

  const handleToggleSuspend = async (user: UserAccountDoc) => {
    const nextStatus = user.status === 'suspended' ? 'active' : 'suspended';
    setBusy(true);
    const res = await updateUnifiedAccountClient(user.uid, { status: nextStatus });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({
      type: 'success',
      text:
        nextStatus === 'suspended'
          ? `Đã khóa tài khoản ${user.accountCode}.`
          : `Đã mở khóa tài khoản ${user.accountCode}.`,
    });
    await onRefreshAll();
  };

  const handleDeleteUser = async (user: UserAccountDoc) => {
    if (
      !window.confirm(
        `Xóa tài khoản ${user.accountCode} (${user.displayName}) khỏi hệ thống?`
      )
    ) {
      return;
    }
    setBusy(true);
    const res = await deleteUnifiedAccountClient(user.uid);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({ type: 'success', text: `Đã xóa tài khoản ${user.accountCode}.` });
    await onRefreshAll();
  };

  const handleConfirmResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetTarget) return;
    setBusy(true);
    const res = await resetUnifiedAccountPasswordClient(
      resetTarget.uid,
      resetPasswordInput
    );
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      setResetTarget(null);
      return;
    }
    const label = resetTarget.accountCode || resetTarget.displayName;
    setNotice({
      type: 'success',
      text: `Đã đặt lại mật khẩu mới cho ${label}: ${resetPasswordInput}`,
    });
    setResetTarget(null);
    await onRefreshAll();
  };

  const handleViewStudentAttempts = async (student: UserAccountDoc) => {
    setViewingStudent(student);
    setLoadingAttempts(true);
    const list = await fetchStudentAttempts(student.uid, true);
    setViewingAttempts(list);
    setLoadingAttempts(false);
  };

  const handleLoadClassScores = async () => {
    const classStudents = students.filter((s) => (s.classId || '') === scoreClassId);
    if (classStudents.length === 0) {
      setClassScoresMap({});
      return;
    }
    setClassScoresLoading(true);
    const batch = await loadStudentsAttemptsBatch(
      classStudents.map((s) => s.uid),
      60
    );
    setClassScoresMap(batch);
    setClassScoresLoading(false);
  };

  const tabs: Array<{
    id: AdminTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: 'students', label: `Học sinh (${students.length})`, icon: Users },
    { id: 'classes', label: `Lớp học (${classes.length})`, icon: BookOpen },
    { id: 'assignments', label: 'Giao đề & Điểm lớp', icon: ClipboardCheck },
    ...(isSuperadmin
      ? [{ id: 'teachers' as AdminTabId, label: `Giáo viên (${teachers.length})`, icon: ShieldCheck }]
      : []),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
            {isSuperadmin ? 'Quản trị Hệ thống' : 'Quản lý Lớp & Học sinh'}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {currentUser.displayName} ({currentUser.accountCode})
          </p>
        </div>

        <button
          type="button"
          onClick={() => void onRefreshAll()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
        >
          <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {notice && (
        <div
          className={`flex items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-medium ${
            notice.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            className="text-current opacity-60 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* TAB 1: STUDENTS & PARENTS */}
      {activeTab === 'students' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={studentSearch}
                  onChange={(e) => setStudentSearch(e.target.value)}
                  placeholder="Tìm mã HS, họ tên..."
                  className="w-52 rounded-xl border border-slate-200 bg-white py-1.5 pl-8 pr-3 text-xs sm:text-sm focus:border-blue-500 focus:outline-none"
                />
              </div>

              <select
                value={studentClassFilter}
                onChange={(e) => setStudentClassFilter(e.target.value)}
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs sm:text-sm font-medium text-slate-700"
              >
                <option value="all">Tất cả lớp</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.classCode} — {c.className}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  suggestStudentCode();
                  setShowStudentForm((v) => !v);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                <UserPlus className="h-4 w-4" />
                Thêm học sinh
              </button>

              <button
                type="button"
                onClick={() => excelInputRef.current?.click()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Upload className="h-4 w-4 text-emerald-600" />
                Nhập Excel
              </button>
              <input
                ref={excelInputRef}
                type="file"
                accept=".xlsx,.csv"
                onChange={handleExcelFile}
                className="hidden"
              />

              <button
                type="button"
                onClick={() => void handleDownloadSampleExcel()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                <FileSpreadsheet className="h-4 w-4" />
                File mẫu
              </button>
            </div>
          </div>

          {/* Create Student Form */}
          {showStudentForm && (
            <form
              onSubmit={handleCreateStudent}
              className="rounded-2xl border border-blue-200 bg-white p-5 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Tạo tài khoản Học sinh mới</h2>
                <button
                  type="button"
                  onClick={() => setShowStudentForm(false)}
                  className="text-slate-400 hover:text-slate-600 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mã học sinh *
                  </label>
                  <input
                    type="text"
                    required
                    value={sCode}
                    onChange={(e) => setSCode(e.target.value.toUpperCase())}
                    placeholder="HS-001"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={sName}
                    onChange={(e) => setSName(e.target.value)}
                    placeholder="Nguyễn Minh Anh"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Mật khẩu * (≥ 6 ký tự)
                  </label>
                  <input
                    type="text"
                    required
                    minLength={6}
                    value={sPassword}
                    onChange={(e) => setSPassword(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Khối lớp
                  </label>
                  <select
                    value={sGrade}
                    onChange={(e) => setSGrade(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    {GRADE_OPTIONS.map((g) => (
                      <option key={g} value={g}>
                        {g}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lớp học
                  </label>
                  <select
                    value={sClassId}
                    onChange={(e) => setSClassId(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="">-- Chưa xếp lớp --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.classCode} — {c.className}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trường học / SĐT
                  </label>
                  <input
                    type="text"
                    value={sSchool}
                    onChange={(e) => setSSchool(e.target.value)}
                    placeholder="Tên trường..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {!sClassId && (
                <div>
                  <span className="block text-xs font-semibold text-slate-700 mb-1">
                    Môn học được làm đề
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {SUBJECT_ORDER.map((sub) => {
                      const checked = sSubjects.includes(sub);
                      return (
                        <label
                          key={sub}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setSSubjects((prev) =>
                                checked
                                  ? prev.filter((x) => x !== sub)
                                  : [...prev, sub]
                              )
                            }
                          />
                          {SUBJECT_INFO[sub].label}
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 p-3 space-y-2">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={alsoCreateParent}
                    onChange={(e) => setAlsoCreateParent(e.target.checked)}
                  />
                  Tạo kèm tài khoản Phụ huynh (cùng mật khẩu)
                </label>

                {alsoCreateParent && (
                  <div className="grid gap-3 sm:grid-cols-3 pt-1">
                    <input
                      type="text"
                      value={pCode}
                      onChange={(e) => setPCode(e.target.value.toUpperCase())}
                      placeholder={`Mã PH (VD: PH-${sCode || '001'})`}
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-mono"
                    />
                    <input
                      type="text"
                      value={pName}
                      onChange={(e) => setPName(e.target.value)}
                      placeholder="Tên phụ huynh (tùy chọn)"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                    <input
                      type="text"
                      value={sPhone}
                      onChange={(e) => setSPhone(e.target.value)}
                      placeholder="SĐT liên hệ"
                      className="rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs"
                    />
                  </div>
                )}
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStudentForm(false)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={busy}
                  className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
                >
                  {busy ? 'Đang tạo...' : 'Tạo tài khoản'}
                </button>
              </div>
            </form>
          )}

          {/* Student List */}
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mã HS</th>
                  <th className="px-4 py-3">Họ tên</th>
                  <th className="px-4 py-3">Lớp</th>
                  <th className="px-4 py-3">Phụ huynh</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredStudents.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Chưa có học sinh nào.
                    </td>
                  </tr>
                ) : (
                  filteredStudents.map((st) => {
                    const linkedParent = parentByStudentUid.get(st.uid);
                    return (
                      <tr key={st.uid} className="hover:bg-slate-50/60">
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {st.accountCode || st.studentCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{st.displayName}</div>
                          <div className="text-xs text-slate-500">
                            {st.grade}
                            {st.school ? ` · ${st.school}` : ''}
                          </div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {st.classCode ? (
                            <span className="rounded-lg bg-blue-50 px-2 py-0.5 font-semibold text-blue-700">
                              {st.classCode}
                            </span>
                          ) : (
                            <span className="text-slate-400">Chưa xếp</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {linkedParent ? (
                            <div className="flex items-center gap-1.5">
                              <span className="font-mono font-semibold text-teal-700">
                                {linkedParent.accountCode}
                              </span>
                              <button
                                type="button"
                                title="Đặt lại mật khẩu Phụ huynh"
                                onClick={() => {
                                  setResetTarget(linkedParent);
                                  setResetPasswordInput(DEFAULT_STUDENT_PASSWORD);
                                }}
                                className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                              >
                                <KeyRound className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => void handleQuickCreateParent(st)}
                              className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
                            >
                              + Tạo TK Phụ huynh
                            </button>
                          )}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                              st.status === 'suspended'
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {st.status === 'suspended' ? 'Đã khóa' : 'Hoạt động'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <div className="inline-flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void handleViewStudentAttempts(st)}
                              title="Xem điểm & bài làm"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Điểm
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setResetTarget(st);
                                setResetPasswordInput(DEFAULT_STUDENT_PASSWORD);
                              }}
                              title="Đặt lại mật khẩu"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <KeyRound className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleToggleSuspend(st)}
                              title={st.status === 'suspended' ? 'Mở khóa' : 'Khóa'}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              {st.status === 'suspended' ? (
                                <Unlock className="h-3.5 w-3.5" />
                              ) : (
                                <Lock className="h-3.5 w-3.5" />
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDeleteUser(st)}
                              title="Xóa tài khoản"
                              className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: CLASSES */}
      {activeTab === 'classes' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleSaveClass}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 self-start"
          >
            <h2 className="text-sm font-bold text-slate-900">
              {editingClassCode ? `Sửa lớp ${editingClassCode}` : 'Tạo lớp học mới'}
            </h2>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã lớp *
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingClassCode)}
                value={editingClassCode || cCode}
                onChange={(e) => setCCode(normalizeClassCode(e.target.value))}
                placeholder="HKICO-BL-01"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono disabled:bg-slate-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên lớp *
              </label>
              <input
                type="text"
                required
                value={cName}
                onChange={(e) => setCName(e.target.value)}
                placeholder="Đội tuyển Blockly K6"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Môn học *
              </label>
              <select
                value={cSubject}
                onChange={(e) => setCSubject(e.target.value as CourseSubject)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              >
                {SUBJECT_ORDER.map((sub) => (
                  <option key={sub} value={sub}>
                    {SUBJECT_INFO[sub].label} ({SUBJECT_INFO[sub].gradeRange})
                  </option>
                ))}
              </select>
            </div>

            {isSuperadmin && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Giáo viên phụ trách
                </label>
                <select
                  value={cTeacherUid}
                  onChange={(e) => setCTeacherUid(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value={currentUser.uid}>
                    {currentUser.displayName} (Admin)
                  </option>
                  {teachers.map((t) => (
                    <option key={t.uid} value={t.uid}>
                      {t.displayName} ({t.accountCode})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Lịch học
              </label>
              <input
                type="text"
                value={cSchedule}
                onChange={(e) => setCSchedule(e.target.value)}
                placeholder="Thứ 7 · 19:30"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2 pt-1">
              {editingClassCode && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingClassCode(null);
                    setCCode('');
                    setCName('');
                    setCSchedule('');
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
                >
                  Hủy
                </button>
              )}
              <button
                type="submit"
                disabled={busy}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                {editingClassCode ? 'Lưu lớp' : 'Tạo lớp'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-2 space-y-3">
            {classes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-12 text-center text-sm text-slate-500">
                Chưa có lớp học nào.
              </div>
            ) : (
              classes.map((cls) => {
                const count = students.filter((s) => s.classId === cls.id).length;
                return (
                  <div
                    key={cls.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-lg bg-slate-900 px-2 py-0.5 font-mono text-xs font-bold text-white">
                          {cls.classCode}
                        </span>
                        <span className="rounded-lg bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-700">
                          {SUBJECT_INFO[cls.subject].label}
                        </span>
                        <span className="text-xs text-slate-500">{count} học sinh</span>
                      </div>
                      <h3 className="mt-1 text-sm font-bold text-slate-900">
                        {cls.className}
                      </h3>
                      <p className="text-xs text-slate-500">
                        GV: {cls.teacherName}
                        {cls.schedule ? ` · ${cls.schedule}` : ''}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingClassCode(cls.classCode);
                          setCName(cls.className);
                          setCSubject(cls.subject);
                          setCSchedule(cls.schedule);
                          setCTeacherUid(cls.teacherUid || currentUser.uid);
                        }}
                        className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        title="Sửa lớp"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteClass(cls)}
                        className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50 cursor-pointer"
                        title="Xóa lớp"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 3: ASSIGNMENTS & CLASS SCORES */}
      {activeTab === 'assignments' && (
        <div className="space-y-6">
          <TeacherExamAssignmentPanel
            role={isSuperadmin ? 'superadmin' : 'teacher'}
            adminUid={currentUser.uid}
            teacherId={currentUser.uid}
            teacherName={currentUser.displayName}
            allowedSubjects={
              isSuperadmin ? [...SUBJECT_ORDER] : currentUser.allowedSubjects ?? ['blockly']
            }
            classes={classes}
            exams={exams}
            assignedExams={assignedExams}
            onRefreshData={() => void onRefreshAll()}
          />

          {/* Class Scoreboard */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">Bảng điểm theo lớp</h2>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={scoreClassId}
                  onChange={(e) => setScoreClassId(e.target.value)}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <option value="">-- Chọn lớp --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.classCode} — {c.className}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!scoreClassId || classScoresLoading}
                  onClick={() => void handleLoadClassScores()}
                  className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {classScoresLoading ? 'Đang tải...' : 'Tải bảng điểm'}
                </button>
              </div>
            </div>

            {scoreClassId && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Mã HS</th>
                      <th className="px-3 py-2.5">Họ tên</th>
                      <th className="px-3 py-2.5">Số bài</th>
                      <th className="px-3 py-2.5">Bài gần nhất</th>
                      <th className="px-3 py-2.5">Điểm</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {students
                      .filter((s) => (s.classId || '') === scoreClassId)
                      .map((st) => {
                        const list = classScoresMap[st.uid] ?? [];
                        const latest = list[0];
                        return (
                          <tr key={st.uid}>
                            <td className="px-3 py-2.5 font-mono font-bold">
                              {st.accountCode}
                            </td>
                            <td className="px-3 py-2.5 font-medium">{st.displayName}</td>
                            <td className="px-3 py-2.5">{list.length}</td>
                            <td className="px-3 py-2.5 text-xs text-slate-600">
                              {latest ? latest.examTitle : 'Chưa làm'}
                            </td>
                            <td className="px-3 py-2.5 font-bold text-blue-700">
                              {latest
                                ? `${latest.score.finalScore}/${latest.score.maxScore} (${latest.score.accuracyPercent}%)`
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: TEACHERS (SUPERADMIN ONLY) */}
      {activeTab === 'teachers' && isSuperadmin && (
        <div className="grid gap-6 lg:grid-cols-3">
          <form
            onSubmit={handleCreateTeacher}
            className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3.5 self-start"
          >
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-900">Tạo tài khoản Giáo viên</h2>
              <button
                type="button"
                onClick={suggestTeacherCode}
                className="text-xs font-semibold text-blue-600 hover:underline cursor-pointer"
              >
                Gợi ý mã
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mã giáo viên *
              </label>
              <input
                type="text"
                required
                value={tCode}
                onChange={(e) => setTCode(e.target.value.toUpperCase())}
                placeholder="GV-001"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                value={tName}
                onChange={(e) => setTName(e.target.value)}
                placeholder="Thầy Nguyễn Văn A"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu * (≥ 6 ký tự)
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={tPassword}
                onChange={(e) => setTPassword(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Môn phụ trách
              </label>
              <div className="flex flex-wrap gap-2">
                {SUBJECT_ORDER.map((sub) => {
                  const checked = tSubjects.includes(sub);
                  return (
                    <label
                      key={sub}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setTSubjects((prev) =>
                            checked ? prev.filter((x) => x !== sub) : [...prev, sub]
                          )
                        }
                      />
                      {SUBJECT_INFO[sub].label}
                    </label>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <input
                type="text"
                value={tPhone}
                onChange={(e) => setTPhone(e.target.value)}
                placeholder="SĐT"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={tSchool}
                onChange={(e) => setTSchool(e.target.value)}
                placeholder="Đơn vị"
                className="rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
            >
              {busy ? 'Đang tạo...' : 'Tạo Giáo viên'}
            </button>
          </form>

          <div className="lg:col-span-2 overflow-x-auto rounded-2xl border border-slate-200 bg-white self-start">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">Mã GV</th>
                  <th className="px-4 py-3">Họ tên</th>
                  <th className="px-4 py-3">Môn</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-slate-500">
                      Chưa có tài khoản Giáo viên nào.
                    </td>
                  </tr>
                ) : (
                  teachers.map((t) => (
                    <tr key={t.uid}>
                      <td className="px-4 py-3 font-mono font-bold text-slate-900">
                        {t.accountCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">{t.displayName}</div>
                        <div className="text-xs text-slate-500">{t.phone || t.school}</div>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        {(t.allowedSubjects ?? []).map((s) => SUBJECT_INFO[s].label).join(', ')}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                            t.status === 'suspended'
                              ? 'bg-rose-50 text-rose-700'
                              : 'bg-emerald-50 text-emerald-700'
                          }`}
                        >
                          {t.status === 'suspended' ? 'Đã khóa' : 'Hoạt động'}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setResetTarget(t);
                              setResetPasswordInput(DEFAULT_STUDENT_PASSWORD);
                            }}
                            title="Đặt lại mật khẩu"
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleToggleSuspend(t)}
                            title={t.status === 'suspended' ? 'Mở khóa' : 'Khóa'}
                            className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                          >
                            {t.status === 'suspended' ? (
                              <Unlock className="h-3.5 w-3.5" />
                            ) : (
                              <Lock className="h-3.5 w-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteUser(t)}
                            title="Xóa tài khoản"
                            className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Modal: Reset Password */}
      {resetTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleConfirmResetPassword}
            className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Đặt lại mật khẩu: {resetTarget.accountCode}
              </h3>
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Mật khẩu mới (≥ 6 ký tự)
              </label>
              <input
                type="text"
                required
                minLength={6}
                value={resetPasswordInput}
                onChange={(e) => setResetPasswordInput(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetTarget(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 cursor-pointer"
              >
                Cập nhật
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Student Attempts */}
      {viewingStudent && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[80vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Kết quả: {viewingStudent.displayName} ({viewingStudent.accountCode})
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setViewingStudent(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {loadingAttempts ? (
                <p className="text-sm text-slate-500 text-center py-6">Đang tải...</p>
              ) : viewingAttempts.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Học sinh chưa làm bài nào.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {viewingAttempts.map((att) => (
                    <div
                      key={att.id}
                      className="flex items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
                    >
                      <div>
                        <div className="font-semibold text-slate-900">{att.examTitle}</div>
                        <div className="text-xs text-slate-500">
                          {new Date(att.completedAt).toLocaleString('vi-VN')} ·{' '}
                          {formatDuration(att.durationSeconds)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold text-blue-700">
                          {att.score.finalScore}/{att.score.maxScore}
                        </div>
                        <div className="text-xs text-slate-500">
                          {att.score.accuracyPercent}%
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
