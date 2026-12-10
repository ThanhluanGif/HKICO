import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BookOpen,
  Check,
  ClipboardCheck,
  Copy,
  Download,
  Edit3,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sliders,
  Trash2,
  Unlock,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  AppDailyVisitStats,
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TeacherCustomQuestion,
  UserAccountDoc,
  type AppFeatureSettings,
  type QuestionReportDoc,
} from '../types/exam';
import { recordAuditLog } from '../services/systemSettingsService';
import { DEFAULT_APP_FEATURE_SETTINGS } from '../utils/appSettingsUtils';
import { findBrokenStreakStudents } from '../utils/streakAndBadges';
import { QuestionReportsReviewModal } from './QuestionReportsReviewModal';
import { SystemGovernancePanel } from './SystemGovernancePanel';
import { saveAssignedExam } from '../services/assignedExamService';
import {
  buildClassWeeklyZaloDigest,
  buildCompactParentWeeklyText,
  buildStudentWeeklyProgressSummary,
  detectAtRiskStudents,
  selectWeeklyQuestQuestions,
} from '../utils/weeklyProgressReport';
import { WeeklyQuestPreviewModal } from './WeeklyQuestPreviewModal';
import {
  assignClassesToTeacherClient,
  assignStudentsToClassClient,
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
  exportClassScoresExcel,
  normalizeExcelImportRows,
  parseSpreadsheetFile,
} from '../utils/excelAccounts';
import { formatDuration } from '../utils/scoring';
import { resolveLinkedStudentUids } from '../utils/roleHubLogic';
import { RetentionAndClanPanel } from './RetentionAndClanPanel';
import { TeacherExamAssignmentPanel } from './TeacherExamAssignmentPanel';

type AdminTabId = 'classes' | 'students' | 'assignments' | 'reports' | 'settings';

interface AdminViewProps {
  currentUser: UserAccountDoc;
  users: UserAccountDoc[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  assignedExams: AssignedExamRecord[];
  customQuestions?: TeacherCustomQuestion[];
  dailyVisitStats?: AppDailyVisitStats[];
  featureSettings?: AppFeatureSettings;
  onFeatureSettingsChange?: (next: AppFeatureSettings) => void;
  questionReports?: QuestionReportDoc[];
  onRefreshReports?: () => Promise<void>;
  onCurrentUserUpdated?: (updated: UserAccountDoc) => void;
  onRefreshAll: () => Promise<void>;
  refreshing?: boolean;
  forcedSection?: 'classes_hub' | 'assignments_only';
}

export const AdminView: React.FC<AdminViewProps> = ({
  currentUser,
  users,
  classes,
  exams,
  assignedExams,
  customQuestions = [],
  dailyVisitStats = [],
  featureSettings = DEFAULT_APP_FEATURE_SETTINGS,
  onFeatureSettingsChange,
  questionReports = [],
  onRefreshReports,
  onCurrentUserUpdated,
  onRefreshAll,
  refreshing = false,
  forcedSection,
}) => {
  const isSuperadmin = currentUser.role === 'superadmin';
  const [activeTab, setActiveTab] = useState<AdminTabId>(() =>
    forcedSection === 'assignments_only'
      ? 'assignments'
      : forcedSection === 'classes_hub'
      ? 'classes'
      : 'students'
  );
  const [peopleSubTab, setPeopleSubTab] = useState<'students' | 'teachers'>('students');

  useEffect(() => {
    if (forcedSection === 'assignments_only') {
      setActiveTab('assignments');
    } else if (forcedSection === 'classes_hub') {
      setActiveTab((prev) => (prev === 'students' ? 'students' : 'classes'));
    }
  }, [forcedSection]);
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
      for (const stuUid of resolveLinkedStudentUids(p)) {
        map.set(stuUid, p);
      }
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
  const [cDescription, setCDescription] = useState('');
  const [cTeacherUid, setCTeacherUid] = useState(currentUser.uid);

  // Class Roster (Add/Remove students inside a class)
  const [rosterClass, setRosterClass] = useState<ClassGroup | null>(null);
  const [rosterSearch, setRosterSearch] = useState('');
  const [rosterAddUids, setRosterAddUids] = useState<string[]>([]);

  // --- Teacher State (Superadmin) ---
  const [tCode, setTCode] = useState('');
  const [tName, setTName] = useState('');
  const [tPassword, setTPassword] = useState(DEFAULT_STUDENT_PASSWORD);
  const [tPhone, setTPhone] = useState('');
  const [tSchool, setTSchool] = useState('');
  const [tSubjects, setTSubjects] = useState<CourseSubject[]>(['scratch', 'blockly', 'python']);

  // Edit Account Modal (Student / Teacher / Admin basic settings & teacher classes)
  const [editTarget, setEditTarget] = useState<UserAccountDoc | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editGrade, setEditGrade] = useState('Lớp 5');
  const [editClassId, setEditClassId] = useState('');
  const [editAllowedSubjects, setEditAllowedSubjects] = useState<CourseSubject[]>(['blockly']);
  const [editPreferredSubject, setEditPreferredSubject] = useState<CourseSubject>('blockly');
  const [editStatus, setEditStatus] = useState<'active' | 'suspended'>('active');
  const [editNotes, setEditNotes] = useState('');
  const [editTeacherClassIds, setEditTeacherClassIds] = useState<string[]>([]);
  const [editParentStudentUids, setEditParentStudentUids] = useState<string[]>([]);
  const [editParentStudentSearch, setEditParentStudentSearch] = useState('');

  // App Analytics Modal (Daily & User Visits)
  const [showVisitsModal, setShowVisitsModal] = useState(false);
  const [visitsTab, setVisitsTab] = useState<'daily' | 'users'>('daily');

  // --- Class Scoreboard State ---
  const [scoreClassId, setScoreClassId] = useState(classes[0]?.id ?? '');
  const [scoreExamFilter, setScoreExamFilter] = useState('all');
  const [classScoresLoading, setClassScoresLoading] = useState(false);
  const [classScoresMap, setClassScoresMap] = useState<Record<string, ExamAttempt[]>>({});
  const [weeklyReportModal, setWeeklyReportModal] = useState<{
    classGroup: ClassGroup;
    fullDigest: string;
    rows: ReturnType<typeof buildStudentWeeklyProgressSummary>[];
  } | null>(null);
  const [weeklyTemplateMode, setWeeklyTemplateMode] = useState<'compact' | 'detailed'>(
    'compact'
  );
  const [editedWeeklyTexts, setEditedWeeklyTexts] = useState<Record<string, string>>({});
  const [editedClassDigest, setEditedClassDigest] = useState('');
  const [questPreviewState, setQuestPreviewState] = useState<{
    student: UserAccountDoc;
    classGroup: ClassGroup;
    subject: CourseSubject;
    weakTopicLabel: string;
    questions: ExamPaper['questions'];
  } | null>(null);
  const [copiedWeeklyKey, setCopiedWeeklyKey] = useState<string | null>(null);
  const [assigningRemedialUid, setAssigningRemedialUid] = useState<string | null>(null);
  const [showAtRiskPanel, setShowAtRiskPanel] = useState(true);
  const [showReportsModal, setShowReportsModal] = useState(false);

  const openReportsCount = useMemo(
    () => questionReports.filter((r) => r.status === 'open').length,
    [questionReports]
  );

  const pendingSelfRegisteredCount = useMemo(
    () =>
      students.filter((s) => s.createdByUid === 'self_register' && !(s.classId || '').trim())
        .length,
    [students]
  );

  const filteredStudents = useMemo(() => {
    const q = studentSearch.trim().toLowerCase();
    return students.filter((s) => {
      if (studentClassFilter === '__self_pending__') {
        if (s.createdByUid !== 'self_register' || (s.classId || '').trim()) return false;
      } else if (studentClassFilter !== 'all' && (s.classId || '') !== studentClassFilter) {
        return false;
      }
      if (!q) return true;
      return (
        s.displayName.toLowerCase().includes(q) ||
        (s.accountCode || s.studentCode).toLowerCase().includes(q) ||
        (s.classCode || '').toLowerCase().includes(q) ||
        (s.phone || '').toLowerCase().includes(q) ||
        (s.school || '').toLowerCase().includes(q)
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
      description: cDescription,
      isEdit: Boolean(editingClassCode),
    });
    if (!res.ok) {
      setBusy(false);
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }

    if (editingClassCode) {
      const affectedStudents = students.filter((s) => (s.classId || '') === res.classId);
      if (affectedStudents.length > 0) {
        await Promise.all(
          affectedStudents.map((st) =>
            updateUnifiedAccountClient(st.uid, { classId: res.classId }).catch(() => null)
          )
        );
      }
    }

    setBusy(false);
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
    setCDescription('');
    await onRefreshAll();
  };

  const handleDeleteClass = async (cls: ClassGroup) => {
    const classStudentUids = students
      .filter((s) => (s.classId || '') === cls.id)
      .map((s) => s.uid);
    const extraWarn =
      classStudentUids.length > 0
        ? ` (${classStudentUids.length} học sinh sẽ được chuyển về trạng thái Chưa xếp lớp)`
        : '';
    if (!window.confirm(`Xóa lớp ${cls.classCode} (${cls.className})?${extraWarn}`)) return;
    setBusy(true);
    const res = await deleteClassGroup(cls.id, classStudentUids);
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({ type: 'success', text: `Đã xóa lớp ${cls.classCode}.` });
    void recordAuditLog({
      action: 'class_delete',
      actorUid: currentUser.uid,
      actorName: currentUser.displayName,
      actorRole: currentUser.role,
      targetId: cls.id,
      targetLabel: `${cls.classCode} — ${cls.className}`,
      detail: `Xóa lớp học (${classStudentUids.length} học sinh chuyển trạng thái chưa xếp lớp).`,
    });
    await onRefreshAll();
  };

  const openEditAccountModal = (user: UserAccountDoc) => {
    setEditTarget(user);
    setEditFullName(user.displayName);
    setEditPhone(user.phone || '');
    setEditSchool(user.school || '');
    setEditContactEmail(user.contactEmail || '');
    setEditGrade(user.grade || 'Lớp 5');
    setEditClassId(user.classId || '');
    const subs =
      user.allowedSubjects && user.allowedSubjects.length > 0
        ? user.allowedSubjects
        : (['blockly'] as CourseSubject[]);
    setEditAllowedSubjects(subs);
    setEditPreferredSubject(user.preferredSubject || subs[0] || 'blockly');
    setEditStatus(user.status === 'suspended' ? 'suspended' : 'active');
    setEditNotes(user.notes || '');
    if (user.role === 'teacher') {
      setEditTeacherClassIds(
        classes.filter((c) => (c.teacherUid || c.teacherId) === user.uid).map((c) => c.id)
      );
      setEditParentStudentUids([]);
    } else if (user.role === 'parent') {
      setEditTeacherClassIds([]);
      setEditParentStudentUids(resolveLinkedStudentUids(user));
      setEditParentStudentSearch('');
    } else {
      setEditTeacherClassIds([]);
      setEditParentStudentUids([]);
    }
  };

  const handleSaveAccountEdits = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    const trimmedName = editFullName.trim();
    if (trimmedName.length < 2) {
      setNotice({ type: 'error', text: 'Họ và tên cần tối thiểu 2 ký tự.' });
      return;
    }
    if (editTarget.role !== 'superadmin' && editAllowedSubjects.length === 0) {
      setNotice({ type: 'error', text: 'Chọn ít nhất 1 môn học.' });
      return;
    }

    setBusy(true);
    setNotice(null);
    const patch: Parameters<typeof updateUnifiedAccountClient>[1] = {
      fullName: trimmedName,
      phone: editPhone.trim(),
      school: editSchool.trim(),
      contactEmail: editContactEmail.trim(),
      preferredSubject: editPreferredSubject,
      notes: editNotes.trim(),
    };
    if (editTarget.role !== 'superadmin') {
      patch.allowedSubjects = editAllowedSubjects;
      patch.status = editStatus;
    }
    if (editTarget.role === 'student') {
      patch.grade = editGrade;
      patch.classId = editClassId;
    }
    if (editTarget.role === 'parent') {
      if (editParentStudentUids.length === 0) {
        setBusy(false);
        setNotice({ type: 'error', text: 'Chọn ít nhất 1 học sinh để gắn cho tài khoản Phụ huynh.' });
        return;
      }
      patch.linkedStudentUids = editParentStudentUids;
      patch.linkedStudentUid = editParentStudentUids[0];
    }

    const res = await updateUnifiedAccountClient(editTarget.uid, patch);
    if (!res.ok) {
      setBusy(false);
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }

    if (editTarget.role === 'teacher' && isSuperadmin) {
      const prevIds = new Set(
        classes.filter((c) => (c.teacherUid || c.teacherId) === editTarget.uid).map((c) => c.id)
      );
      const nextIds = new Set(editTeacherClassIds);
      const addClassIds = Array.from(nextIds).filter((id) => !prevIds.has(id));
      const removeClassIds = Array.from(prevIds).filter((id) => !nextIds.has(id));
      if (addClassIds.length > 0 || removeClassIds.length > 0) {
        const assignRes = await assignClassesToTeacherClient({
          teacherUid: editTarget.uid,
          teacherName: trimmedName,
          addClassIds,
          removeClassIds,
          fallbackAdminUid: currentUser.uid,
          fallbackAdminName: currentUser.displayName,
          studentsInAffectedClasses: students,
        });
        if (!assignRes.ok) {
          setBusy(false);
          setNotice({ type: 'error', text: assignRes.errorVi });
          return;
        }
      }
    }

    if (editTarget.uid === currentUser.uid && onCurrentUserUpdated) {
      onCurrentUserUpdated({
        ...currentUser,
        displayName: trimmedName,
        phone: editPhone.trim(),
        school: editSchool.trim(),
        contactEmail: editContactEmail.trim(),
        preferredSubject: editPreferredSubject,
        notes: editNotes.trim(),
      });
    }

    setBusy(false);
    const label = editTarget.accountCode || editTarget.displayName;
    setEditTarget(null);
    setNotice({ type: 'success', text: `Đã cập nhật thông tin cho ${label}.` });
    await onRefreshAll();
  };

  const handleOpenClassRoster = (cls: ClassGroup) => {
    setRosterClass(cls);
    setRosterSearch('');
    setRosterAddUids([]);
  };

  const handleAddSelectedStudentsToClass = async () => {
    if (!rosterClass || rosterAddUids.length === 0) return;
    setBusy(true);
    const res = await assignStudentsToClassClient({
      classId: rosterClass.id,
      addStudentUids: rosterAddUids,
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi || 'Không thể thêm học sinh vào lớp.' });
      return;
    }
    setRosterAddUids([]);
    setNotice({
      type: 'success',
      text: `Đã thêm ${res.updatedCount} học sinh vào lớp ${rosterClass.classCode}.`,
    });
    await onRefreshAll();
  };

  const handleRemoveStudentFromClass = async (student: UserAccountDoc) => {
    if (!rosterClass) return;
    setBusy(true);
    const res = await assignStudentsToClassClient({
      classId: rosterClass.id,
      removeStudentUids: [student.uid],
    });
    setBusy(false);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi || 'Không thể gỡ học sinh khỏi lớp.' });
      return;
    }
    setNotice({
      type: 'success',
      text: `Đã gỡ ${student.accountCode} khỏi lớp ${rosterClass.classCode}.`,
    });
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
    void recordAuditLog({
      action: 'password_reset',
      actorUid: currentUser.uid,
      actorName: currentUser.displayName,
      actorRole: currentUser.role,
      targetId: resetTarget.uid,
      targetLabel: label,
      detail: `Đặt lại mật khẩu cho tài khoản ${resetTarget.role} (${label}).`,
    });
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

  const handleLoadClassScores = async (targetClassId = scoreClassId) => {
    const classStudents = students.filter((s) => (s.classId || '') === targetClassId);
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

  useEffect(() => {
    if ((activeTab === 'assignments' || activeTab === 'reports') && scoreClassId) {
      void handleLoadClassScores(scoreClassId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, scoreClassId]);

  const visitMetrics = useMemo(() => {
    const now = new Date();
    const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
      now.getDate()
    ).padStart(2, '0')}`;
    const sevenDaysAgoMs = Date.now() - 7 * 86_400_000;
    const oneDayAgoMs = Date.now() - 86_400_000;

    const todayRow = dailyVisitStats.find((d) => d.dateKey === todayKey);
    const weekVisits = dailyVisitStats
      .filter((d) => Date.parse(d.dateKey) >= sevenDaysAgoMs)
      .reduce((acc, d) => acc + d.totalVisits, 0);
    const totalVisits = dailyVisitStats.reduce((acc, d) => acc + d.totalVisits, 0);
    const activeUsers24h = users.filter(
      (u) => u.lastActiveAt && Date.parse(u.lastActiveAt) >= oneDayAgoMs
    ).length;
    const totalTrackedUsers = users.filter((u) => (u.loginCount ?? 0) > 0 || u.lastActiveAt).length;

    return {
      todayKey,
      todayVisits: todayRow?.totalVisits ?? 0,
      todayBreakdown: todayRow
        ? `HS ${todayRow.studentVisits} · GV ${todayRow.teacherVisits} · PH ${todayRow.parentVisits}`
        : 'Chưa có lượt hôm nay',
      weekVisits,
      totalVisits,
      activeUsers24h,
      totalTrackedUsers,
    };
  }, [dailyVisitStats, users]);

  const classScoreSummary = useMemo(() => {
    const classStudents = students.filter((s) => (s.classId || '') === scoreClassId);
    const examTitlesSet = new Set<string>();
    let totalAttempts = 0;
    let activeTestTakers = 0;
    let sumScoreRatio = 0;
    let sumAccuracy = 0;
    let ratioCount = 0;

    const rows = classStudents.map((st) => {
      const allList = classScoresMap[st.uid] ?? [];
      for (const a of allList) {
        if (a.examTitle) examTitlesSet.add(a.examTitle);
      }
      const list =
        scoreExamFilter === 'all'
          ? allList
          : allList.filter((a) => a.examTitle === scoreExamFilter);
      if (list.length > 0) activeTestTakers += 1;
      totalAttempts += list.length;

      let studentScoreSum = 0;
      let studentAccSum = 0;
      let bestFinal = -Infinity;
      let bestMax = 0;

      for (const a of list) {
        studentScoreSum += a.score.finalScore;
        studentAccSum += a.score.accuracyPercent;
        if (a.score.finalScore > bestFinal) {
          bestFinal = a.score.finalScore;
          bestMax = a.score.maxScore;
        }
        if (a.score.maxScore > 0) {
          sumScoreRatio += (a.score.finalScore / a.score.maxScore) * 100;
          sumAccuracy += a.score.accuracyPercent;
          ratioCount += 1;
        }
      }

      const avgScore =
        list.length > 0 ? (studentScoreSum / list.length).toFixed(1) : '—';
      const avgAccuracy =
        list.length > 0 ? `${Math.round(studentAccSum / list.length)}%` : '—';
      const bestScore =
        list.length > 0 && Number.isFinite(bestFinal) ? `${bestFinal}/${bestMax}` : '—';
      const latest = list[0];

      return {
        student: st,
        list,
        latest,
        avgScore,
        avgAccuracy,
        bestScore,
      };
    });

    return {
      classStudentsCount: classStudents.length,
      activeTestTakers,
      totalAttempts,
      avgScorePercent: ratioCount > 0 ? Math.round(sumScoreRatio / ratioCount) : 0,
      avgAccuracyPercent: ratioCount > 0 ? Math.round(sumAccuracy / ratioCount) : 0,
      examTitles: Array.from(examTitlesSet),
      rows,
    };
  }, [classScoresMap, scoreClassId, scoreExamFilter, students]);

  const handleExportClassScores = async () => {
    const cls = classes.find((c) => c.id === scoreClassId);
    if (!cls || classScoreSummary.rows.length === 0) return;
    await exportClassScoresExcel(
      classScoreSummary.rows.map((r) => ({
        studentCode: r.student.accountCode || r.student.studentCode,
        fullName: r.student.displayName,
        grade: r.student.grade,
        attemptCount: r.list.length,
        avgScore: r.avgScore,
        bestScore: r.bestScore,
        avgAccuracy: r.avgAccuracy,
        latestExam: r.latest?.examTitle ?? 'Chưa làm',
        latestScore: r.latest
          ? `${r.latest.score.finalScore}/${r.latest.score.maxScore} (${r.latest.score.accuracyPercent}%)`
          : '—',
      })),
      `HKICO_Diem_${cls.classCode}_${new Date().toISOString().slice(0, 10)}.xlsx`
    );
  };

  const atRiskAlerts = useMemo(() => {
    if (!scoreClassId) return [];
    const cls = classes.find((c) => c.id === scoreClassId);
    const classStudents = students.filter((s) => (s.classId || '') === scoreClassId);
    return detectAtRiskStudents({
      students: classStudents,
      attemptsMap: classScoresMap,
      classSubject: cls?.subject,
      inactiveDaysThreshold: 5,
      weakScoreThreshold: 60,
    });
  }, [classes, students, scoreClassId, classScoresMap]);

  const brokenStreakUids = useMemo(() => {
    if (!scoreClassId || !featureSettings.streakAndBadgesEnabled) return new Set<string>();
    const classStudents = students.filter((s) => (s.classId || '') === scoreClassId);
    const list = findBrokenStreakStudents({
      students: classStudents,
      attemptsMap: classScoresMap,
    });
    return new Set(list.map((i) => i.student.uid));
  }, [students, scoreClassId, classScoresMap, featureSettings.streakAndBadgesEnabled]);

  const handleOpenWeeklyReportModal = () => {
    const cls = classes.find((c) => c.id === scoreClassId);
    if (!cls) return;
    const classStudents = students.filter((s) => (s.classId || '') === scoreClassId);
    const rows = classStudents.map((st) =>
      buildStudentWeeklyProgressSummary({
        student: st,
        classGroup: cls,
        attempts: classScoresMap[st.uid] ?? [],
      })
    );
    const fullDigest = buildClassWeeklyZaloDigest(rows, cls);
    const initialEdits: Record<string, string> = {};
    for (const r of rows) {
      initialEdits[r.studentUid] =
        weeklyTemplateMode === 'compact'
          ? buildCompactParentWeeklyText(r)
          : r.formattedZaloText;
    }
    setEditedWeeklyTexts(initialEdits);
    setEditedClassDigest(fullDigest);
    setWeeklyReportModal({ classGroup: cls, fullDigest, rows });
  };

  const handleSwitchWeeklyTemplate = (mode: 'compact' | 'detailed') => {
    setWeeklyTemplateMode(mode);
    if (!weeklyReportModal) return;
    const nextEdits: Record<string, string> = {};
    for (const r of weeklyReportModal.rows) {
      nextEdits[r.studentUid] =
        mode === 'compact' ? buildCompactParentWeeklyText(r) : r.formattedZaloText;
    }
    setEditedWeeklyTexts(nextEdits);
  };

  const handleCopyWeeklyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedWeeklyKey(key);
      window.setTimeout(() => setCopiedWeeklyKey(null), 2000);
    } catch {
      setNotice({ type: 'error', text: 'Trình duyệt không cho phép sao chép tự động.' });
    }
  };

  const openQuestPreviewForAlert = (alertItem: (typeof atRiskAlerts)[number]) => {
    const cls = classes.find((c) => c.id === scoreClassId);
    if (!cls) return;
    const subject: CourseSubject =
      alertItem.student.allowedSubjects?.[0] ??
      (isSuperadmin ? 'blockly' : currentUser.allowedSubjects?.[0] ?? 'blockly');

    const excluded = new Set(
      questionReports
        .filter((r) => r.status === 'open' && r.kind === 'question_error')
        .map((r) => r.questionId)
    );

    const chosen = selectWeeklyQuestQuestions({
      exams,
      extraQuestions: customQuestions.filter((q) => q.approvalStatus !== 'rejected'),
      subject,
      weakTopic: alertItem.weakTopic,
      targetCount: featureSettings.defaultWeeklyQuestCount,
      excludedQuestionIds: excluded,
    });

    if (chosen.length === 0) {
      setNotice({
        type: 'error',
        text: `Không tìm thấy câu hỏi phù hợp cho môn ${SUBJECT_INFO[subject].label}.`,
      });
      return;
    }

    setQuestPreviewState({
      student: alertItem.student,
      classGroup: cls,
      subject,
      weakTopicLabel: alertItem.weakTopicLabel || 'Kiến thức nền',
      questions: chosen,
    });
  };

  const handleConfirmWeeklyQuest = async (params: {
    title: string;
    instructions: string;
    questionIds: string[];
    customQuestionsIncluded: ExamPaper['questions'];
  }) => {
    if (!questPreviewState) return;
    setAssigningRemedialUid(questPreviewState.student.uid);
    const res = await saveAssignedExam({
      title: params.title,
      subject: questPreviewState.subject,
      teacherId: currentUser.uid,
      teacherName: currentUser.displayName,
      classId: questPreviewState.classGroup.id,
      classCode: questPreviewState.classGroup.classCode,
      examMode: 'custom_questions',
      questionIds: params.questionIds,
      instructions: params.instructions,
      isWeeklyQuest: true,
      targetStudentUids: [questPreviewState.student.uid],
      customQuestions: params.customQuestionsIncluded,
      createdByUid: currentUser.uid,
    });
    setAssigningRemedialUid(null);

    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    const targetName = questPreviewState.student.displayName;
    setQuestPreviewState(null);
    setNotice({
      type: 'success',
      text: `Đã duyệt & giao Nhiệm vụ tuần (${params.questionIds.length} câu) cho ${targetName}.`,
    });
    await onRefreshAll();
  };

  const tabs: Array<{
    id: AdminTabId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = isSuperadmin
    ? [
        { id: 'students', label: `Học viên (${students.length + teachers.length})`, icon: Users },
        { id: 'classes', label: `Lớp (${classes.length})`, icon: BookOpen },
        { id: 'assignments', label: 'Đề & Nội dung', icon: ClipboardCheck },
        { id: 'reports', label: 'Báo cáo hệ thống', icon: BarChart3 },
        { id: 'settings', label: 'Cấu hình', icon: Sliders },
      ]
    : forcedSection === 'assignments_only'
    ? [{ id: 'assignments', label: 'Giao bài & Theo dõi nộp', icon: ClipboardCheck }]
    : forcedSection === 'classes_hub'
    ? [
        { id: 'classes', label: `Danh sách lớp (${classes.length})`, icon: BookOpen },
        { id: 'students', label: `Học sinh & Phụ huynh (${students.length})`, icon: Users },
      ]
    : [
        { id: 'students', label: `Học sinh (${students.length})`, icon: Users },
        { id: 'classes', label: `Lớp học (${classes.length})`, icon: BookOpen },
        { id: 'assignments', label: 'Giao đề & Điểm lớp', icon: ClipboardCheck },
      ];

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-5">
      {/* Executive Studio Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-5">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-md border px-2 py-0.5 text-[11px] font-bold ${
                isSuperadmin
                  ? 'border-indigo-200 bg-indigo-50 text-indigo-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              {isSuperadmin
                ? 'SuperAdmin · Toàn hệ thống'
                : forcedSection === 'assignments_only'
                ? 'Giáo viên · Giao bài & Hạn nộp'
                : 'Giáo viên · Quản lý lớp phụ trách'}
            </span>
            <span className="font-mono text-xs font-semibold text-slate-500">
              {currentUser.accountCode}
            </span>
          </div>
          <h1 className="mt-1 text-xl sm:text-2xl font-extrabold tracking-tight text-[#0B2242]">
            {isSuperadmin
              ? 'Trung tâm Quản trị HKICO Arena'
              : forcedSection === 'assignments_only'
              ? 'Giao bài & Theo dõi nộp bài'
              : 'Lớp học & Danh sách học sinh'}
          </h1>
          <p className="text-xs text-slate-600 mt-0.5">
            {currentUser.displayName} · SteamLab TL
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowReportsModal(true)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold cursor-pointer ${
              openReportsCount > 0
                ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            <AlertTriangle className="h-4 w-4" />
            Báo lỗi ({openReportsCount})
          </button>
          <button
            type="button"
            onClick={() => void onRefreshAll()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#133463] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? 'animate-spin' : ''}`} />
            Làm mới
          </button>
        </div>
      </div>

      {/* Segmented Admin/Teacher Tabs (hide bar when single focused teacher section) */}
      {tabs.length > 1 && (
        <div className="flex flex-wrap gap-1.5 rounded-2xl border border-slate-200 bg-white p-1.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B2242] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-[#0B2242]'
                }`}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      )}

      {/* Superadmin sub-switch inside "Học viên" tab: Học sinh & Phụ huynh vs Giáo viên */}
      {isSuperadmin && activeTab === 'students' && (
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setPeopleSubTab('students')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              peopleSubTab === 'students'
                ? 'border-[#0B2242] bg-[#0B2242] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            Học sinh &amp; Phụ huynh ({students.length})
          </button>
          <button
            type="button"
            onClick={() => setPeopleSubTab('teachers')}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
              peopleSubTab === 'teachers'
                ? 'border-[#0B2242] bg-[#0B2242] text-white'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Giáo viên ({teachers.length})
          </button>
        </div>
      )}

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
      {activeTab === 'students' && (!isSuperadmin || peopleSubTab === 'students') && (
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
                <option value="__self_pending__">
                  Chờ xếp lớp · Tự đăng ký ({pendingSelfRegisteredCount})
                </option>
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
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{st.displayName}</span>
                            {st.createdByUid === 'self_register' && !(st.classId || '').trim() && (
                              <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0 text-[10px] font-bold text-amber-800">
                                Tự ĐK · Chờ xếp lớp
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {st.grade}
                            {st.school ? ` · ${st.school}` : ''}
                            {st.phone ? ` · SĐT: ${st.phone}` : ''}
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
                              {resolveLinkedStudentUids(linkedParent).length > 1 && (
                                <span className="rounded bg-teal-50 border border-teal-200 px-1.5 py-0 text-[10px] font-bold text-teal-800">
                                  {resolveLinkedStudentUids(linkedParent).length} con
                                </span>
                              )}
                              <button
                                type="button"
                                title="Sửa Phụ huynh / Gắn thêm con"
                                onClick={() => openEditAccountModal(linkedParent)}
                                className="rounded p-1 text-slate-400 hover:bg-teal-50 hover:text-teal-700 cursor-pointer"
                              >
                                <Edit3 className="h-3.5 w-3.5" />
                              </button>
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
                              onClick={() => openEditAccountModal(st)}
                              title="Chỉnh sửa thông tin & lớp học"
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-100 cursor-pointer"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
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

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ghi chú / Mô tả lớp
              </label>
              <input
                type="text"
                value={cDescription}
                onChange={(e) => setCDescription(e.target.value)}
                placeholder="Lớp ôn thi HKICO..."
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
                    setCDescription('');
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

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenClassRoster(cls)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50/70 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                        title="Thêm hoặc gỡ học sinh trong lớp"
                      >
                        <UserPlus className="h-3.5 w-3.5" />
                        Học sinh ({count})
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setScoreClassId(cls.id);
                          setScoreExamFilter('all');
                          setActiveTab('assignments');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                        title="Xem kết quả thi của lớp"
                      >
                        <BarChart3 className="h-3.5 w-3.5 text-emerald-600" />
                        Điểm lớp
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingClassCode(cls.classCode);
                          setCName(cls.className);
                          setCSubject(cls.subject);
                          setCSchedule(cls.schedule);
                          setCDescription(cls.description || '');
                          setCTeacherUid(cls.teacherUid || currentUser.uid);
                        }}
                        className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 cursor-pointer"
                        title="Sửa lớp"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteClass(cls)}
                        className="rounded-lg border border-rose-200 p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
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
            customQuestions={customQuestions}
            onRefreshData={() => void onRefreshAll()}
          />

          {/* Class Scoreboard */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <GraduationCap className="h-5 w-5 text-blue-600" />
                <h2 className="text-sm font-bold text-slate-900">Kết quả thi theo lớp &amp; học sinh</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={scoreClassId}
                  onChange={(e) => {
                    setScoreClassId(e.target.value);
                    setScoreExamFilter('all');
                  }}
                  className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs sm:text-sm"
                >
                  <option value="">-- Chọn lớp --</option>
                  {classes.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.classCode} — {c.className}
                    </option>
                  ))}
                </select>
                {classScoreSummary.examTitles.length > 0 && (
                  <select
                    value={scoreExamFilter}
                    onChange={(e) => setScoreExamFilter(e.target.value)}
                    className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs sm:text-sm max-w-52"
                  >
                    <option value="all">Tất cả bài thi</option>
                    {classScoreSummary.examTitles.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  type="button"
                  disabled={!scoreClassId || classScoresLoading}
                  onClick={() => void handleLoadClassScores()}
                  className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 cursor-pointer"
                >
                  {classScoresLoading ? 'Đang tải...' : 'Làm mới điểm'}
                </button>
                {featureSettings.weeklyReportZaloEnabled && (
                  <button
                    type="button"
                    disabled={!scoreClassId || classScoreSummary.rows.length === 0}
                    onClick={handleOpenWeeklyReportModal}
                    className="inline-flex items-center gap-1 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50 cursor-pointer"
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Tạo phiếu nhận xét tuần
                  </button>
                )}
                <button
                  type="button"
                  disabled={!scoreClassId || classScoreSummary.rows.length === 0}
                  onClick={() => void handleExportClassScores()}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  <Download className="h-3.5 w-3.5 text-emerald-600" />
                  Xuất Excel
                </button>
              </div>
            </div>

            {scoreClassId && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                    <div className="text-[11px] text-slate-500">Sĩ số</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {classScoreSummary.classStudentsCount}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                    <div className="text-[11px] text-slate-500">HS đã làm bài</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {classScoreSummary.activeTestTakers}
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2">
                    <div className="text-[11px] text-slate-500">Tổng lượt thi</div>
                    <div className="font-mono text-base font-bold text-slate-900">
                      {classScoreSummary.totalAttempts}
                    </div>
                  </div>
                  <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 px-3 py-2">
                    <div className="text-[11px] text-blue-700">Điểm TB lớp</div>
                    <div className="font-mono text-base font-bold text-blue-900">
                      {classScoreSummary.avgScorePercent}%
                    </div>
                  </div>
                  <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2">
                    <div className="text-[11px] text-emerald-700">Chính xác TB</div>
                    <div className="font-mono text-base font-bold text-emerald-900">
                      {classScoreSummary.avgAccuracyPercent}%
                    </div>
                  </div>
                </div>

                {atRiskAlerts.length > 0 && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50/50 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setShowAtRiskPanel((p) => !p)}
                        className="flex items-center gap-2 text-xs font-bold text-amber-900 cursor-pointer"
                      >
                        <AlertTriangle className="h-4 w-4 text-amber-600" />
                        <span>
                          Cảnh báo học sinh bỏ buổi / tụt phong độ ({atRiskAlerts.length})
                        </span>
                      </button>
                      <span className="text-[11px] text-amber-700">
                        Vắng ≥ 5 ngày hoặc chuyên đề &lt; 60%
                      </span>
                    </div>

                    {showAtRiskPanel && (
                      <div className="space-y-2">
                        {atRiskAlerts.map((alertItem) => (
                          <div
                            key={alertItem.student.uid}
                            className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-white px-3 py-2 text-xs"
                          >
                            <div className="min-w-0 space-y-0.5">
                              <div className="font-semibold text-slate-900">
                                {alertItem.student.displayName}{' '}
                                <span className="font-mono text-[11px] text-slate-400">
                                  ({alertItem.student.accountCode || alertItem.student.studentCode})
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                                {brokenStreakUids.has(alertItem.student.uid) && (
                                  <span className="rounded-md bg-orange-100 px-2 py-0.5 font-semibold text-orange-800">
                                    Đứt chuỗi ngày học
                                  </span>
                                )}
                                {alertItem.isInactive && (
                                  <span className="rounded-md bg-rose-100 px-2 py-0.5 font-semibold text-rose-700">
                                    {alertItem.daysSinceLastActive === null
                                      ? 'Chưa vào app'
                                      : `Vắng ${alertItem.daysSinceLastActive} ngày`}
                                  </span>
                                )}
                                {alertItem.weakTopicAccuracy !== null && alertItem.weakTopicAccuracy < 60 && (
                                  <span className="rounded-md bg-amber-100 px-2 py-0.5 font-semibold text-amber-800">
                                    Yếu {alertItem.weakTopicLabel}: {alertItem.weakTopicAccuracy}%
                                  </span>
                                )}
                              </div>
                            </div>
                            {featureSettings.weeklyQuestEnabled && (
                              <button
                                type="button"
                                disabled={assigningRemedialUid === alertItem.student.uid}
                                onClick={() => openQuestPreviewForAlert(alertItem)}
                                className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                              >
                                <Send className="h-3 w-3" />
                                {assigningRemedialUid === alertItem.student.uid
                                  ? 'Đang giao...'
                                  : `Duyệt ${featureSettings.defaultWeeklyQuestCount} câu ${alertItem.weakTopicLabel || 'ôn tập'}`}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <tr>
                        <th className="px-3 py-2.5">Mã HS</th>
                        <th className="px-3 py-2.5">Họ tên</th>
                        <th className="px-3 py-2.5">Số bài</th>
                        <th className="px-3 py-2.5">Điểm TB</th>
                        <th className="px-3 py-2.5">Cao nhất</th>
                        <th className="px-3 py-2.5">Bài gần nhất</th>
                        <th className="px-3 py-2.5">Điểm gần nhất</th>
                        <th className="px-3 py-2.5 text-right">Chi tiết</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {classScoreSummary.rows.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="py-8 text-center text-slate-500">
                            Lớp chưa có học sinh nào.
                          </td>
                        </tr>
                      ) : (
                        classScoreSummary.rows.map(
                          ({ student: st, list, latest, avgScore, avgAccuracy, bestScore }) => (
                            <tr key={st.uid} className="hover:bg-slate-50/60">
                              <td className="px-3 py-2.5 font-mono font-bold">
                                {st.accountCode || st.studentCode}
                              </td>
                              <td className="px-3 py-2.5 font-medium">{st.displayName}</td>
                              <td className="px-3 py-2.5 font-mono">{list.length}</td>
                              <td className="px-3 py-2.5 font-mono font-semibold text-slate-800">
                                {avgScore}{' '}
                                {list.length > 0 && (
                                  <span className="text-[11px] font-normal text-slate-500">
                                    ({avgAccuracy})
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 font-mono font-semibold text-emerald-700">
                                {bestScore}
                              </td>
                              <td className="px-3 py-2.5 text-xs text-slate-600 max-w-48 truncate">
                                {latest ? latest.examTitle : 'Chưa làm'}
                              </td>
                              <td className="px-3 py-2.5 font-bold text-blue-700">
                                {latest
                                  ? `${latest.score.finalScore}/${latest.score.maxScore} (${latest.score.accuracyPercent}%)`
                                  : '—'}
                              </td>
                              <td className="px-3 py-2.5 text-right">
                                <button
                                  type="button"
                                  onClick={() => void handleViewStudentAttempts(st)}
                                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                                >
                                  Xem bài
                                </button>
                              </td>
                            </tr>
                          )
                        )
                      )}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </div>

          <RetentionAndClanPanel
            classes={classes}
            selectedClassId={scoreClassId}
            allStudents={students}
            attemptsMap={classScoresMap}
            openReportsCount={openReportsCount}
            anonymizeNames={featureSettings.anonymizeContestNames}
          />
        </div>
      )}

      {/* TAB 1B: TEACHERS (SUPERADMIN ONLY, inside Học viên tab) */}
      {activeTab === 'students' && isSuperadmin && peopleSubTab === 'teachers' && (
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
                  <th className="px-4 py-3">Lớp phụ trách</th>
                  <th className="px-4 py-3">Môn</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teachers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-10 text-center text-slate-500">
                      Chưa có tài khoản Giáo viên nào.
                    </td>
                  </tr>
                ) : (
                  teachers.map((t) => {
                    const assignedClasses = classes.filter(
                      (c) => (c.teacherUid || c.teacherId) === t.uid
                    );
                    return (
                      <tr key={t.uid}>
                        <td className="px-4 py-3 font-mono font-bold text-slate-900">
                          {t.accountCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-slate-900">{t.displayName}</div>
                          <div className="text-xs text-slate-500">{t.phone || t.school}</div>
                        </td>
                        <td className="px-4 py-3 text-xs">
                          {assignedClasses.length === 0 ? (
                            <button
                              type="button"
                              onClick={() => openEditAccountModal(t)}
                              className="text-blue-600 font-semibold hover:underline cursor-pointer"
                            >
                              + Gán lớp
                            </button>
                          ) : (
                            <div className="flex flex-wrap gap-1">
                              {assignedClasses.map((cls) => (
                                <span
                                  key={cls.id}
                                  className="rounded-md bg-blue-50 px-2 py-0.5 font-mono text-[11px] font-semibold text-blue-700"
                                >
                                  {cls.classCode}
                                </span>
                              ))}
                            </div>
                          )}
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
                              onClick={() => openEditAccountModal(t)}
                              title="Sửa thông tin & gán lớp phụ trách"
                              className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                            >
                              Sửa / Lớp
                            </button>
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
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 4: SYSTEM REPORTS (SUPERADMIN ONLY) */}
      {activeTab === 'reports' && isSuperadmin && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Truy cập hôm nay</span>
                <Activity className="h-4 w-4 text-blue-600" />
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
                {visitMetrics.todayVisits}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 truncate">
                {visitMetrics.todayBreakdown}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Lượt truy cập 7 ngày</span>
                <BarChart3 className="h-4 w-4 text-emerald-600" />
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
                {visitMetrics.weekVisits}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Tổng cộng: {visitMetrics.totalVisits} lượt
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>Hoạt động 24h qua</span>
                <Users className="h-4 w-4 text-indigo-600" />
              </div>
              <div className="mt-1 font-mono text-2xl font-extrabold text-[#0B2242] tabular-nums">
                {visitMetrics.activeUsers24h}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500">
                Đã từng đăng nhập: {visitMetrics.totalTrackedUsers} TK
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowVisitsModal(true)}
              className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 text-left hover:bg-sky-50 transition-colors cursor-pointer flex flex-col justify-between"
            >
              <div className="flex items-center justify-between text-xs font-bold text-sky-800">
                <span>Nhật ký truy cập chi tiết</span>
                <BarChart3 className="h-4 w-4" />
              </div>
              <div className="mt-1 text-xs font-bold text-sky-700">
                Mở bảng theo ngày &amp; tài khoản →
              </div>
            </button>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                  Tổng quan tài khoản &amp; Đề thi toàn hệ thống
                </h2>
                <p className="text-xs text-slate-500">
                  Chọn lớp bên dưới để xem BXH tiến bộ, Đội/Clan và chỉ số giữ chân 7 ngày.
                </p>
              </div>
              <select
                value={scoreClassId}
                onChange={(e) => setScoreClassId(e.target.value)}
                aria-label="Chọn lớp xem chỉ số giữ chân"
                className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#0B2242]"
              >
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.classCode} — {c.className}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center text-xs">
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-mono text-xl font-extrabold text-[#0B2242] tabular-nums">
                  {students.length}
                </div>
                <div className="text-slate-600 font-semibold">Học sinh</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-mono text-xl font-extrabold text-teal-700 tabular-nums">
                  {parents.length}
                </div>
                <div className="text-slate-600 font-semibold">Phụ huynh</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-mono text-xl font-extrabold text-amber-700 tabular-nums">
                  {teachers.length}
                </div>
                <div className="text-slate-600 font-semibold">Giáo viên</div>
              </div>
              <div className="rounded-xl bg-slate-50 border border-slate-200 p-3">
                <div className="font-mono text-xl font-extrabold text-sky-700 tabular-nums">
                  {exams.length} đề
                </div>
                <div className="text-slate-600 font-semibold">Ngân hàng HKICO</div>
              </div>
            </div>
          </div>

          {scoreClassId && (
            <RetentionAndClanPanel
              classes={classes}
              selectedClassId={scoreClassId}
              allStudents={students}
              attemptsMap={classScoresMap}
              openReportsCount={openReportsCount}
              anonymizeNames={featureSettings.anonymizeContestNames}
            />
          )}
        </div>
      )}

      {/* TAB 5: SYSTEM SETTINGS & GOVERNANCE (SUPERADMIN ONLY) */}
      {activeTab === 'settings' && isSuperadmin && (
        <div className="space-y-5">
          {onFeatureSettingsChange && (
            <SystemGovernancePanel
              currentUser={currentUser}
              featureSettings={featureSettings}
              onFeatureSettingsChange={onFeatureSettingsChange}
            />
          )}

          <div className="rounded-2xl border border-slate-200 bg-white p-5 flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-sm sm:text-base font-extrabold text-[#0B2242]">
                Cài đặt tài khoản Quản trị &amp; Giao diện
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Cập nhật thông tin tài khoản Admin chính hoặc xem bảng màu thiết kế Styleguide A/B/C.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openEditAccountModal(currentUser)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-50 cursor-pointer"
              >
                <Sliders className="h-4 w-4 text-sky-700" />
                Cài đặt tài khoản Admin
              </button>
              <a
                href="/v2/styleguide"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-bold text-[#0B2242] hover:bg-slate-100"
              >
                Styleguide A/B/C
              </a>
            </div>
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
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {loadingAttempts ? (
                <p className="text-sm text-slate-500 text-center py-6">Đang tải...</p>
              ) : viewingAttempts.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-6">
                  Học sinh chưa làm bài nào.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 text-center">
                      <div className="text-[11px] text-slate-500">Số bài thi</div>
                      <div className="font-mono text-sm font-bold text-slate-900">
                        {viewingAttempts.length}
                      </div>
                    </div>
                    <div className="rounded-xl bg-blue-50/70 border border-blue-200/80 px-3 py-2 text-center">
                      <div className="text-[11px] text-blue-700">Điểm TB</div>
                      <div className="font-mono text-sm font-bold text-blue-900">
                        {(
                          viewingAttempts.reduce((s, a) => s + a.score.finalScore, 0) /
                          viewingAttempts.length
                        ).toFixed(1)}
                      </div>
                    </div>
                    <div className="rounded-xl bg-emerald-50/70 border border-emerald-200/80 px-3 py-2 text-center">
                      <div className="text-[11px] text-emerald-700">Chính xác TB</div>
                      <div className="font-mono text-sm font-bold text-emerald-900">
                        {Math.round(
                          viewingAttempts.reduce((s, a) => s + a.score.accuracyPercent, 0) /
                            viewingAttempts.length
                        )}
                        %
                      </div>
                    </div>
                  </div>
                  <div className="divide-y divide-slate-100">
                    {viewingAttempts.map((att) => (
                      <div
                        key={att.id}
                        className="flex items-center justify-between gap-2 py-2.5 text-xs sm:text-sm"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-slate-900">{att.examTitle}</span>
                            {att.contestCode && (
                              <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                                {att.contestCode}
                              </span>
                            )}
                            {(att.tabSwitchCount ?? 0) > 0 && (
                              <span className="inline-flex items-center gap-0.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
                                <ShieldAlert className="h-3 w-3" />
                                Rời tab: {att.tabSwitchCount}
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500">
                            {new Date(att.completedAt).toLocaleString('vi-VN')} ·{' '}
                            {formatDuration(att.durationSeconds)} · Đúng{' '}
                            {att.score.correctCount}/{att.score.totalQuestions}
                          </div>
                        </div>
                        <div className="text-right shrink-0">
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
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Modal: Edit Account (Admin / Teacher / Student) */}
      {editTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveAccountEdits}
            className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-2xl border border-slate-200 bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <h3 className="text-sm font-bold text-slate-900">
                Chỉnh sửa{' '}
                {editTarget.role === 'superadmin'
                  ? 'thông số Admin'
                  : editTarget.role === 'teacher'
                  ? 'Giáo viên'
                  : editTarget.role === 'parent'
                  ? 'Phụ huynh'
                  : 'Học sinh'}
                : {editTarget.accountCode}
              </h3>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3.5 text-xs sm:text-sm">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={editFullName}
                    onChange={(e) => setEditFullName(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="09xx..."
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trường học / Đơn vị
                  </label>
                  <input
                    type="text"
                    value={editSchool}
                    onChange={(e) => setEditSchool(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Email liên hệ
                  </label>
                  <input
                    type="email"
                    value={editContactEmail}
                    onChange={(e) => setEditContactEmail(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {editTarget.role === 'student' && (
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      Khối lớp
                    </label>
                    <select
                      value={editGrade}
                      onChange={(e) => setEditGrade(e.target.value)}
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
                      Xếp lớp
                    </label>
                    <select
                      value={editClassId}
                      onChange={(e) => setEditClassId(e.target.value)}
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
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Môn mặc định
                </label>
                <select
                  value={editPreferredSubject}
                  onChange={(e) => setEditPreferredSubject(e.target.value as CourseSubject)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                >
                  {SUBJECT_ORDER.map((sub) => (
                    <option key={sub} value={sub}>
                      {SUBJECT_INFO[sub].label}
                    </option>
                  ))}
                </select>
              </div>

              {editTarget.role !== 'superadmin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Môn học được phép
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {SUBJECT_ORDER.map((sub) => {
                      const checked = editAllowedSubjects.includes(sub);
                      return (
                        <label
                          key={sub}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() =>
                              setEditAllowedSubjects((prev) =>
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
              )}

              {editTarget.role === 'parent' && (
                <div className="space-y-2">
                  <label className="block text-xs font-semibold text-slate-700">
                    Học sinh liên kết ({editParentStudentUids.length} con — hỗ trợ gắn nhiều con)
                  </label>
                  <input
                    type="text"
                    value={editParentStudentSearch}
                    onChange={(e) => setEditParentStudentSearch(e.target.value)}
                    placeholder="Tìm tên hoặc mã học sinh..."
                    className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs"
                  />
                  {students.length === 0 ? (
                    <p className="text-xs text-slate-500">Chưa có học sinh nào để liên kết.</p>
                  ) : (
                    <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                      {students
                        .filter((st) => {
                          const q = editParentStudentSearch.trim().toLowerCase();
                          if (!q) return true;
                          return (
                            st.displayName.toLowerCase().includes(q) ||
                            (st.accountCode || st.studentCode).toLowerCase().includes(q)
                          );
                        })
                        .map((st) => {
                          const checked = editParentStudentUids.includes(st.uid);
                          return (
                            <label
                              key={st.uid}
                              className="flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50"
                            >
                              <span className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    setEditParentStudentUids((prev) =>
                                      checked
                                        ? prev.filter((id) => id !== st.uid)
                                        : [...prev, st.uid]
                                    )
                                  }
                                />
                                <span className="font-mono font-bold text-[#0B2242]">
                                  {st.accountCode || st.studentCode}
                                </span>
                                <span className="truncate text-slate-700">{st.displayName}</span>
                              </span>
                              <span className="text-[11px] text-slate-500 shrink-0">
                                {st.classCode || st.grade}
                              </span>
                            </label>
                          );
                        })}
                    </div>
                  )}
                </div>
              )}

              {editTarget.role === 'teacher' && isSuperadmin && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Lớp học phụ trách ({editTeacherClassIds.length} lớp)
                  </label>
                  {classes.length === 0 ? (
                    <p className="text-xs text-slate-500">Chưa có lớp học nào.</p>
                  ) : (
                    <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                      {classes.map((cls) => {
                        const checked = editTeacherClassIds.includes(cls.id);
                        return (
                          <label
                            key={cls.id}
                            className="flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50"
                          >
                            <span className="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  setEditTeacherClassIds((prev) =>
                                    checked
                                      ? prev.filter((id) => id !== cls.id)
                                      : [...prev, cls.id]
                                  )
                                }
                              />
                              <span className="font-mono font-bold text-slate-900">
                                {cls.classCode}
                              </span>
                              <span className="text-slate-600">{cls.className}</span>
                            </span>
                            <span className="text-[11px] text-slate-400">
                              {cls.teacherName}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}

              {editTarget.role !== 'superadmin' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Trạng thái
                  </label>
                  <select
                    value={editStatus}
                    onChange={(e) =>
                      setEditStatus(e.target.value === 'suspended' ? 'suspended' : 'active')
                    }
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  >
                    <option value="active">Hoạt động</option>
                    <option value="suspended">Tạm khóa</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Ghi chú
                </label>
                <textarea
                  rows={2}
                  value={editNotes}
                  onChange={(e) => setEditNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-200 px-5 py-3.5">
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busy}
                className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Đang lưu...' : 'Lưu thay đổi'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Class Roster (Add / Remove Students in Class) */}
      {rosterClass && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">
                  Thành viên lớp {rosterClass.classCode} — {rosterClass.className}
                </h3>
                <p className="text-xs text-slate-500">
                  Môn {SUBJECT_INFO[rosterClass.subject].label} · GV: {rosterClass.teacherName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRosterClass(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 grid gap-5 sm:grid-cols-2">
              {/* Current members */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Đang trong lớp (
                  {students.filter((s) => (s.classId || '') === rosterClass.id).length})
                </h4>
                <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {students.filter((s) => (s.classId || '') === rosterClass.id).length === 0 ? (
                    <p className="p-4 text-center text-xs text-slate-500">
                      Lớp chưa có học sinh.
                    </p>
                  ) : (
                    students
                      .filter((s) => (s.classId || '') === rosterClass.id)
                      .map((st) => (
                        <div
                          key={st.uid}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-mono font-bold text-slate-900">
                              {st.accountCode}
                            </div>
                            <div className="truncate text-slate-600">{st.displayName}</div>
                          </div>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleRemoveStudentFromClass(st)}
                            className="rounded-lg border border-rose-200 px-2 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-50 shrink-0 cursor-pointer"
                          >
                            Gỡ
                          </button>
                        </div>
                      ))
                  )}
                </div>
              </div>

              {/* Add available students */}
              <div className="space-y-2.5">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Thêm học sinh vào lớp ({rosterAddUids.length} đã chọn)
                </h4>
                <input
                  type="search"
                  value={rosterSearch}
                  onChange={(e) => setRosterSearch(e.target.value)}
                  placeholder="Tìm mã hoặc tên học sinh..."
                  className="w-full rounded-xl border border-slate-300 px-3 py-1.5 text-xs"
                />
                <div className="max-h-60 overflow-y-auto rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {students
                    .filter((s) => (s.classId || '') !== rosterClass.id)
                    .filter((s) => {
                      const q = rosterSearch.trim().toLowerCase();
                      if (!q) return true;
                      return (
                        s.displayName.toLowerCase().includes(q) ||
                        (s.accountCode || s.studentCode).toLowerCase().includes(q)
                      );
                    })
                    .map((st) => {
                      const checked = rosterAddUids.includes(st.uid);
                      return (
                        <label
                          key={st.uid}
                          className="flex items-center justify-between gap-2 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50"
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() =>
                                setRosterAddUids((prev) =>
                                  checked
                                    ? prev.filter((id) => id !== st.uid)
                                    : [...prev, st.uid]
                                )
                              }
                            />
                            <span className="font-mono font-bold text-slate-900">
                              {st.accountCode}
                            </span>
                            <span className="truncate text-slate-700">{st.displayName}</span>
                          </span>
                          <span className="text-[11px] text-slate-400 shrink-0">
                            {st.classCode || 'Chưa xếp'}
                          </span>
                        </label>
                      );
                    })}
                </div>
                <button
                  type="button"
                  disabled={busy || rosterAddUids.length === 0}
                  onClick={() => void handleAddSelectedStudentsToClass()}
                  className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50 cursor-pointer"
                >
                  {busy ? 'Đang cập nhật...' : `Thêm ${rosterAddUids.length} học sinh vào lớp`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: App Access Analytics (Superadmin) */}
      {showVisitsModal && isSuperadmin && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[86vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-blue-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Lượt truy cập ứng dụng
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowVisitsModal(false)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-slate-100 px-5 py-2.5">
              <button
                type="button"
                onClick={() => setVisitsTab('daily')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  visitsTab === 'daily'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Theo ngày ({dailyVisitStats.length})
              </button>
              <button
                type="button"
                onClick={() => setVisitsTab('users')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                  visitsTab === 'users'
                    ? 'bg-blue-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Theo tài khoản ({users.length})
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {visitsTab === 'daily' ? (
                dailyVisitStats.length === 0 ? (
                  <p className="py-8 text-center text-xs text-slate-500">
                    Chưa có dữ liệu truy cập theo ngày.
                  </p>
                ) : (
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                      <tr>
                        <th className="px-3 py-2">Ngày</th>
                        <th className="px-3 py-2">Tổng lượt</th>
                        <th className="px-3 py-2">Học sinh</th>
                        <th className="px-3 py-2">Giáo viên</th>
                        <th className="px-3 py-2">Phụ huynh</th>
                        <th className="px-3 py-2">Admin</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {dailyVisitStats.map((row) => (
                        <tr key={row.dateKey}>
                          <td className="px-3 py-2 font-mono font-semibold">{row.dateKey}</td>
                          <td className="px-3 py-2 font-mono font-bold text-blue-700">
                            {row.totalVisits}
                          </td>
                          <td className="px-3 py-2 font-mono">{row.studentVisits}</td>
                          <td className="px-3 py-2 font-mono">{row.teacherVisits}</td>
                          <td className="px-3 py-2 font-mono">{row.parentVisits}</td>
                          <td className="px-3 py-2 font-mono">{row.adminVisits}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">Mã TK</th>
                      <th className="px-3 py-2">Họ tên</th>
                      <th className="px-3 py-2">Vai trò</th>
                      <th className="px-3 py-2">Số lần vào</th>
                      <th className="px-3 py-2">Truy cập gần nhất</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {[...users]
                      .sort((a, b) =>
                        (b.lastActiveAt ?? '').localeCompare(a.lastActiveAt ?? '')
                      )
                      .map((u) => (
                        <tr key={u.uid}>
                          <td className="px-3 py-2 font-mono font-bold">{u.accountCode}</td>
                          <td className="px-3 py-2">{u.displayName}</td>
                          <td className="px-3 py-2">{u.role}</td>
                          <td className="px-3 py-2 font-mono font-semibold text-blue-700">
                            {u.loginCount ?? 0}
                          </td>
                          <td className="px-3 py-2 text-slate-500">
                            {u.lastActiveAt
                              ? new Date(u.lastActiveAt).toLocaleString('vi-VN')
                              : 'Chưa ghi nhận'}
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}
      {/* Modal: Weekly Progress Report for Parents / Zalo */}
      {weeklyReportModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={() => setWeeklyReportModal(null)}
        >
          <div
            className="w-full max-w-3xl rounded-2xl bg-white shadow-xl flex flex-col max-h-[88vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
                  <FileText className="h-4 w-4 text-indigo-600" />
                  Phiếu nhận xét tuần · Lớp {weeklyReportModal.classGroup.classCode}
                </h3>
                <p className="text-xs text-slate-500">
                  Tổng hợp lượt vào app, số đề đã làm 7 ngày qua và chuyên đề yếu nhất để gửi Zalo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setWeeklyReportModal(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleSwitchWeeklyTemplate('compact')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    weeklyTemplateMode === 'compact'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Mẫu rút gọn 3 dòng
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchWeeklyTemplate('detailed')}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    weeklyTemplateMode === 'detailed'
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-600'
                  }`}
                >
                  Mẫu chi tiết
                </button>
              </div>
              <button
                type="button"
                onClick={() => void handleCopyWeeklyText('full-digest', editedClassDigest)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 cursor-pointer"
              >
                {copiedWeeklyKey === 'full-digest' ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Đã sao chép cả lớp!
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    Sao chép gửi nhóm Zalo lớp
                  </>
                )}
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {weeklyReportModal.rows.map((row) => {
                const draftText =
                  editedWeeklyTexts[row.studentUid] ?? row.formattedZaloText;
                return (
                  <div
                    key={row.studentUid}
                    className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs sm:text-sm font-bold text-slate-900">
                        {row.studentName}{' '}
                        <span className="font-mono text-xs text-slate-400">({row.studentCode})</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleCopyWeeklyText(row.studentUid, draftText)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        {copiedWeeklyKey === row.studentUid ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-600" />
                            Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Chép gửi riêng PH
                          </>
                        )}
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-2 text-[11px] text-slate-600">
                      <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                        Vào app: <strong>{row.loginCount}</strong> lượt
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                        Đề 7 ngày: <strong>{row.weeklyAttemptCount}</strong> bài ({row.weeklyAvgAccuracyPercent}%)
                      </span>
                      <span className="rounded bg-white px-2 py-0.5 border border-slate-200">
                        Cần ôn:{' '}
                        <strong className="text-amber-700">
                          {row.weakestTopics[0]?.label || 'Ổn định'}
                        </strong>
                      </span>
                    </div>
                    <textarea
                      rows={4}
                      value={draftText}
                      onChange={(e) =>
                        setEditedWeeklyTexts((prev) => ({
                          ...prev,
                          [row.studentUid]: e.target.value,
                        }))
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white p-2.5 text-xs text-slate-700 focus:border-indigo-400 focus:outline-none"
                    />
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      <QuestionReportsReviewModal
        isOpen={showReportsModal}
        onClose={() => setShowReportsModal(false)}
        reports={questionReports}
        currentUser={currentUser}
        onRefreshReports={onRefreshReports ?? onRefreshAll}
      />

      <WeeklyQuestPreviewModal
        isOpen={Boolean(questPreviewState)}
        onClose={() => setQuestPreviewState(null)}
        student={questPreviewState?.student ?? null}
        classGroup={questPreviewState?.classGroup ?? null}
        subject={questPreviewState?.subject ?? 'blockly'}
        weakTopicLabel={questPreviewState?.weakTopicLabel ?? 'Kiến thức nền'}
        initialQuestions={questPreviewState?.questions ?? []}
        exams={exams}
        customQuestions={customQuestions}
        excludedQuestionIds={
          new Set(
            questionReports
              .filter((r) => r.status === 'open' && r.kind === 'question_error')
              .map((r) => r.questionId)
          )
        }
        onConfirmAssign={handleConfirmWeeklyQuest}
        busy={Boolean(assigningRemedialUid)}
      />
    </div>
  );
};
