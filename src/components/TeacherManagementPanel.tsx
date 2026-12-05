import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  GraduationCap,
  KeyRound,
  Lock,
  Mail,
  MessageSquare,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Unlock,
  UserPlus,
  X,
} from 'lucide-react';
import {
  ClassGroup,
  CourseSubject,
  SUBJECT_INFO,
  SUBJECT_ORDER,
  TeacherAccount,
  TeacherRegistrationRequest,
  UserAccountDoc,
} from '../types/exam';
import {
  fetchAllTeacherRequestsCached,
  superadminApproveTeacherRequest,
  superadminDeleteTeacherAccount,
  superadminProvisionTeacherAccount,
  superadminRejectTeacherRequest,
  superadminSetOrResetTeacherPassword,
  superadminUpdateTeacherAccount,
  superadminUpdateUserRole,
} from '../services/accountService';
import {
  generateStudentPassword,
  generateUniqueTeacherCode,
  normalizeStudentCode,
} from '../utils/accountValidation';

interface TeacherManagementPanelProps {
  superadminUid: string;
  teachers: TeacherAccount[];
  classes: ClassGroup[];
  users?: UserAccountDoc[];
  onMessageTeacher?: (teacher: TeacherAccount) => void;
  onRefreshData?: () => void;
}

export const TeacherManagementPanel: React.FC<TeacherManagementPanelProps> = ({
  superadminUid,
  teachers,
  classes,
  users = [],
  onMessageTeacher,
  onRefreshData,
}) => {
  const usedCodes = useMemo(
    () => new Set(teachers.map((t) => normalizeStudentCode(t.teacherCode))),
    [teachers]
  );

  const teacherCodeTouchedRef = useRef(false);
  const [teacherCode, setTeacherCode] = useState(() =>
    generateUniqueTeacherCode(new Set(teachers.map((t) => t.teacherCode)))
  );

  useEffect(() => {
    if (!teacherCodeTouchedRef.current) {
      setTeacherCode(generateUniqueTeacherCode(new Set(usedCodes)));
    }
  }, [usedCodes]);
  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [school, setSchool] = useState('Trung tâm HKICO Arena');
  const [allowedSubjects, setAllowedSubjects] = useState<CourseSubject[]>([
    'scratch',
    'blockly',
    'python',
  ]);
  const [canCreateClasses, setCanCreateClasses] = useState(true);
  const [canAutoApproveClasses, setCanAutoApproveClasses] = useState(false);
  const [canManageStudents, setCanManageStudents] = useState(true);
  const [notes, setNotes] = useState('');
  const [initialPassword, setInitialPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [createdNotice, setCreatedNotice] = useState<string | null>(null);
  const [pwTeacher, setPwTeacher] = useState<TeacherAccount | null>(null);
  const [newTeacherPw, setNewTeacherPw] = useState('');
  const [pwSaving, setPwSaving] = useState(false);
  const [pwNotice, setPwNotice] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingTeacher, setEditingTeacher] = useState<TeacherAccount | null>(null);
  const [editFullName, setEditFullName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editSchool, setEditSchool] = useState('');
  const [editSubjects, setEditSubjects] = useState<CourseSubject[]>([]);
  const [editCanCreateClasses, setEditCanCreateClasses] = useState(true);
  const [editCanAutoApproveClasses, setEditCanAutoApproveClasses] = useState(false);
  const [editCanManageStudents, setEditCanManageStudents] = useState(true);
  const [editNotes, setEditNotes] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteTeacher, setConfirmDeleteTeacher] =
    useState<TeacherAccount | null>(null);
  const [teacherRequests, setTeacherRequests] = useState<TeacherRegistrationRequest[]>([]);
  const [requestNotice, setRequestNotice] = useState<string | null>(null);
  const [reqBusyId, setReqBusyId] = useState<string | null>(null);
  const [roleSearch, setRoleSearch] = useState('');
  const [roleNotice, setRoleNotice] = useState<string | null>(null);
  const [roleBusyUid, setRoleBusyUid] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetchAllTeacherRequestsCached(false)
      .then((list) => {
        if (active) setTeacherRequests(list);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const pendingTeacherRequests = useMemo(
    () => teacherRequests.filter((r) => r.status === 'pending'),
    [teacherRequests]
  );

  const filteredRoleUsers = useMemo(() => {
    const q = roleSearch.trim().toLowerCase();
    return users
      .filter((u) => {
        if (!q) return true;
        return (
          u.displayName.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.studentCode.toLowerCase().includes(q) ||
          u.uid.toLowerCase().includes(q)
        );
      })
      .slice(0, 20);
  }, [users, roleSearch]);

  const classCountByTeacherId = useMemo(() => {
    const map = new Map<string, number>();
    for (const cls of classes) {
      if (cls.teacherId) {
        map.set(cls.teacherId, (map.get(cls.teacherId) ?? 0) + 1);
      }
    }
    return map;
  }, [classes]);

  const filteredTeachers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.fullName.toLowerCase().includes(q) ||
        t.email.toLowerCase().includes(q) ||
        t.teacherCode.toLowerCase().includes(q) ||
        t.school.toLowerCase().includes(q)
    );
  }, [teachers, searchQuery]);

  const toggleSubject = (
    list: CourseSubject[],
    setter: React.Dispatch<React.SetStateAction<CourseSubject[]>>,
    subj: CourseSubject
  ) => {
    if (list.includes(subj)) {
      if (list.length === 1) return; // Require at least 1 subject
      setter(list.filter((s) => s !== subj));
    } else {
      setter([...list, subj]);
    }
  };

  const handleCreateTeacher = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setCreatedNotice(null);
    setSaving(true);
    try {
      const res = await superadminProvisionTeacherAccount(superadminUid, {
        teacherCode,
        email,
        fullName,
        phone,
        school,
        allowedSubjects,
        canCreateClasses,
        canAutoApproveClasses,
        canManageStudents,
        notes,
        password: initialPassword.trim() || undefined,
      });
      if (!res.ok) {
        setFormError(res.errorVi);
        return;
      }
      setCreatedNotice(
        `Đã cấp tài khoản Giáo viên ${res.teacherCode} (${res.email}) · Mật khẩu đăng nhập nhanh: ${res.initialPassword}. Giáo viên có thể đăng nhập bằng Google hoặc bằng Mã GV + Mật khẩu trên tab Giáo viên.`
      );
      setEmail('');
      setFullName('');
      setPhone('');
      setNotes('');
      setInitialPassword('');
      const nextSet = new Set(usedCodes);
      nextSet.add(res.teacherCode);
      teacherCodeTouchedRef.current = false;
      setTeacherCode(generateUniqueTeacherCode(nextSet));
      onRefreshData?.();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Không thể cấp tài khoản giáo viên.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleOpenEdit = (t: TeacherAccount) => {
    setEditingTeacher(t);
    setEditFullName(t.fullName);
    setEditPhone(t.phone ?? '');
    setEditSchool(t.school);
    setEditSubjects(t.allowedSubjects);
    setEditCanCreateClasses(t.canCreateClasses);
    setEditCanAutoApproveClasses(Boolean(t.canAutoApproveClasses));
    setEditCanManageStudents(t.canManageStudents);
    setEditNotes(t.notes);
    setEditError(null);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTeacher) return;
    setEditError(null);
    setEditSaving(true);
    try {
      const res = await superadminUpdateTeacherAccount(editingTeacher, {
        fullName: editFullName,
        phone: editPhone,
        school: editSchool,
        allowedSubjects: editSubjects,
        canCreateClasses: editCanAutoApproveClasses ? true : editCanCreateClasses,
        canAutoApproveClasses: editCanAutoApproveClasses,
        canManageStudents: editCanManageStudents,
        status: editingTeacher.status,
        notes: editNotes,
      });
      if (!res.ok) {
        setEditError(res.errorVi);
        return;
      }
      setEditingTeacher(null);
      onRefreshData?.();
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : 'Không thể cập nhật phân quyền giáo viên.'
      );
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleStatus = async (t: TeacherAccount) => {
    setListError(null);
    setActionBusyId(t.id);
    const nextStatus = t.status === 'active' ? 'suspended' : 'active';
    try {
      const res = await superadminUpdateTeacherAccount(t, {
        fullName: t.fullName,
        phone: t.phone,
        school: t.school,
        allowedSubjects: t.allowedSubjects,
        canCreateClasses: t.canCreateClasses,
        canAutoApproveClasses: Boolean(t.canAutoApproveClasses),
        canManageStudents: t.canManageStudents,
        status: nextStatus,
        notes: t.notes,
      });
      if (!res.ok) {
        setListError(res.errorVi);
      } else {
        onRefreshData?.();
      }
    } catch (err) {
      setListError(
        err instanceof Error ? err.message : 'Không thể đổi trạng thái giáo viên.'
      );
    } finally {
      setActionBusyId(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Pending Teacher Registration Queue */}
      {(pendingTeacherRequests.length > 0 || requestNotice) && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-extrabold text-amber-950 flex items-center gap-2">
              <GraduationCap className="h-4.5 w-4.5 text-amber-700" aria-hidden="true" />
              Yêu cầu tự đăng ký Giáo viên chờ duyệt ({pendingTeacherRequests.length})
            </h2>
          </div>
          {requestNotice && (
            <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800">
              {requestNotice}
            </p>
          )}
          <div className="space-y-2">
            {pendingTeacherRequests.map((req) => (
              <div
                key={req.id}
                className="rounded-xl border border-amber-200/90 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-0.5 text-xs">
                  <p className="font-bold text-slate-900">
                    {req.fullName}{' '}
                    <span className="font-normal text-slate-500">({req.email})</span>
                  </p>
                  <p className="text-slate-600">
                    Đơn vị: {req.school} · Môn:{' '}
                    {req.allowedSubjects.map((s) => SUBJECT_INFO[s].label).join(', ')}
                    {req.phone ? ` · SĐT: ${req.phone}` : ''}
                  </p>
                  {req.notes && <p className="text-slate-500 italic">Ghi chú: {req.notes}</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={reqBusyId === req.id}
                    onClick={async () => {
                      setReqBusyId(req.id);
                      setRequestNotice(null);
                      const nextCode = generateUniqueTeacherCode(usedCodes);
                      const res = await superadminApproveTeacherRequest(superadminUid, req, {
                        teacherCode: nextCode,
                        canAutoApproveClasses: true,
                      });
                      setReqBusyId(null);
                      if (!res.ok) {
                        setRequestNotice(res.errorVi);
                        return;
                      }
                      setTeacherRequests((prev) =>
                        prev.map((x) => (x.id === req.id ? { ...x, status: 'approved' } : x))
                      );
                      setRequestNotice(
                        `Đã duyệt & cấp tài khoản cho ${req.fullName}: ${res.teacherCode} / Mật khẩu: ${res.initialPassword}`
                      );
                      onRefreshData?.();
                    }}
                    className="rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-800 disabled:opacity-50 cursor-pointer"
                  >
                    Duyệt &amp; Cấp mã
                  </button>
                  <button
                    type="button"
                    disabled={reqBusyId === req.id}
                    onClick={async () => {
                      setReqBusyId(req.id);
                      const res = await superadminRejectTeacherRequest(
                        superadminUid,
                        req.id,
                        'Hồ sơ chưa phù hợp tại thời điểm hiện tại.'
                      );
                      setReqBusyId(null);
                      if (res.ok) {
                        setTeacherRequests((prev) =>
                          prev.map((x) => (x.id === req.id ? { ...x, status: 'rejected' } : x))
                        );
                        setRequestNotice(`Đã từ chối yêu cầu của ${req.fullName}.`);
                      }
                    }}
                    className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 disabled:opacity-50 cursor-pointer"
                  >
                    Từ chối
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Provision New Teacher Form */}
      <form
        onSubmit={handleCreateTeacher}
        className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <UserPlus className="h-5 w-5 text-blue-700" aria-hidden="true" />
              Cấp tài khoản Giáo viên (Google Sign-In)
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Superadmin cấp quyền theo Email Google. Giáo viên đăng nhập Google đúng email sẽ tự động kích hoạt bảng điều khiển riêng.
            </p>
          </div>
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            {formError}
          </div>
        )}

        {createdNotice && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{createdNotice}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          <div className="space-y-1">
            <label htmlFor="tch-code" className="text-xs font-semibold text-slate-700 block">
              Mã giáo viên *
            </label>
            <input
              id="tch-code"
              type="text"
              required
              value={teacherCode}
              onChange={(e) => {
                teacherCodeTouchedRef.current = true;
                setTeacherCode(e.target.value);
              }}
              placeholder="GV-0001"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-email" className="text-xs font-semibold text-slate-700 block">
              Email Google đăng nhập *
            </label>
            <input
              id="tch-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="giaovien@gmail.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-name" className="text-xs font-semibold text-slate-700 block">
              Họ và tên giáo viên *
            </label>
            <input
              id="tch-name"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Ví dụ: Cô Nguyễn Thu Hà"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-phone" className="text-xs font-semibold text-slate-700 block">
              Số điện thoại
            </label>
            <input
              id="tch-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0912 345 678"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-school" className="text-xs font-semibold text-slate-700 block">
              Cơ sở / Trường giảng dạy *
            </label>
            <input
              id="tch-school"
              type="text"
              required
              value={school}
              onChange={(e) => setSchool(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-notes" className="text-xs font-semibold text-slate-700 block">
              Ghi chú phân công
            </label>
            <input
              id="tch-notes"
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Phụ trách đội tuyển Python..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="tch-pw" className="text-xs font-semibold text-slate-700 block">
              Mật khẩu đăng nhập nhanh (tùy chọn)
            </label>
            <input
              id="tch-pw"
              type="text"
              value={initialPassword}
              onChange={(e) => setInitialPassword(e.target.value)}
              placeholder="Để trống để tự tạo 8 ký tự..."
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-1">
          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 block">
              Môn học được cấp quyền giảng dạy *
            </span>
            <div className="flex flex-wrap gap-2">
              {SUBJECT_ORDER.map((subj) => {
                const selected = allowedSubjects.includes(subj);
                return (
                  <button
                    key={subj}
                    type="button"
                    onClick={() =>
                      toggleSubject(allowedSubjects, setAllowedSubjects, subj)
                    }
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                      selected
                        ? 'border-blue-600 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {selected ? '✓ ' : ''}
                    {SUBJECT_INFO[subj].label} ({SUBJECT_INFO[subj].gradeRange})
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-semibold text-slate-700 block">
              Quyền hạn nghiệp vụ
            </span>
            <div className="flex flex-wrap gap-2.5 text-xs text-slate-700">
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canCreateClasses}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setCanCreateClasses(checked);
                    if (!checked) setCanAutoApproveClasses(false);
                  }}
                />
                <span>Đề xuất tạo lớp (chờ duyệt)</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-teal-200 bg-teal-50/70 px-3 py-1.5 font-medium text-teal-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canAutoApproveClasses}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setCanAutoApproveClasses(checked);
                    if (checked) setCanCreateClasses(true);
                  }}
                />
                <span>Mở lớp trực tiếp (tạo &amp; mở ngay không cần duyệt)</span>
              </label>
              <label className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={canManageStudents}
                  onChange={(e) => setCanManageStudents(e.target.checked)}
                />
                <span>Cấp TK &amp; quản lý học sinh trong lớp</span>
              </label>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            {saving ? 'Đang cấp tài khoản...' : 'Cấp tài khoản Giáo viên'}
          </button>
        </div>
      </form>

      {/* Teacher List */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-xs">
        <div className="px-5 py-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/70">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
            <GraduationCap className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Danh sách Giáo viên đã cấp quyền ({teachers.length})
          </div>
          <div className="relative w-full sm:w-72">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tên, email, mã GV..."
              className="w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-900"
            />
          </div>
        </div>

        {listError && (
          <div
            role="alert"
            className="mx-5 mt-3 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
          >
            {listError}
          </div>
        )}

        {filteredTeachers.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            Chưa có tài khoản giáo viên nào. Hãy cấp tài khoản Google cho giáo viên ở biểu mẫu phía trên.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {filteredTeachers.map((t) => {
              const classCount = classCountByTeacherId.get(t.id) ?? 0;
              return (
                <div
                  key={t.id}
                  className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3 hover:bg-slate-50/70"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold rounded bg-slate-100 px-2 py-0.5 text-slate-800">
                        {t.teacherCode}
                      </span>
                      <span className="font-bold text-sm text-slate-900">
                        {t.fullName}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          t.status === 'active'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}
                      >
                        {t.status === 'active' ? 'Đang hoạt động' : 'Tạm khóa'}
                      </span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          t.claimedUid
                            ? 'bg-blue-50 text-blue-700'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {t.claimedUid ? 'Đã đăng nhập Google' : 'Chờ đăng nhập lần đầu'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Mail className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {t.email}
                      </span>
                      <span>{t.school}</span>
                      <span>{classCount} lớp phụ trách</span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                      {t.allowedSubjects.map((s) => (
                        <span
                          key={s}
                          className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700"
                        >
                          {SUBJECT_INFO[s].label}
                        </span>
                      ))}
                      {t.canCreateClasses && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Tạo lớp
                        </span>
                      )}
                      {t.canAutoApproveClasses && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-teal-50 border border-teal-200 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                          <Unlock className="h-3 w-3" aria-hidden="true" /> Mở lớp trực tiếp
                        </span>
                      )}
                      {t.canManageStudents && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                          <ShieldCheck className="h-3 w-3" aria-hidden="true" /> Cấp TK &amp; QL HS
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {onMessageTeacher && (
                      <button
                        type="button"
                        onClick={() => onMessageTeacher(t)}
                        className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100 cursor-pointer"
                      >
                        <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                        Nhắn tin
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleOpenEdit(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                      Phân quyền
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPwTeacher(t);
                        setNewTeacherPw(generateStudentPassword(8));
                        setPwNotice(null);
                      }}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-blue-50 cursor-pointer"
                    >
                      <KeyRound className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                      Mật khẩu
                    </button>
                    <button
                      type="button"
                      disabled={actionBusyId === t.id}
                      onClick={() => void handleToggleStatus(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-amber-50 disabled:opacity-50 cursor-pointer"
                    >
                      {t.status === 'active' ? (
                        <>
                          <Lock className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" /> Khóa
                        </>
                      ) : (
                        <>
                          <Unlock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" /> Mở
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteTeacher(t)}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Xóa
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Password Reset Modal */}
      {pwTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Đặt mật khẩu đăng nhập · {pwTeacher.teacherCode}
              </h3>
              <button
                type="button"
                onClick={() => setPwTeacher(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              Giáo viên <strong>{pwTeacher.fullName}</strong> có thể dùng Mã{' '}
              <span className="font-mono font-bold">{pwTeacher.teacherCode}</span> và mật khẩu này để đăng nhập trực tiếp nếu không dùng Google.
            </p>
            <div className="flex gap-2">
              <input
                type="text"
                value={newTeacherPw}
                onChange={(e) => setNewTeacherPw(e.target.value)}
                placeholder="Tối thiểu 4 ký tự"
                className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm font-mono text-slate-900"
              />
              <button
                type="button"
                onClick={() => setNewTeacherPw(generateStudentPassword(8))}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Tạo ngẫu nhiên
              </button>
            </div>
            {pwNotice && (
              <p className="text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-2">
                {pwNotice}
              </p>
            )}
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPwTeacher(null)}
                className="rounded-lg border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={pwSaving}
                onClick={async () => {
                  setPwSaving(true);
                  setPwNotice(null);
                  try {
                    const res = await superadminSetOrResetTeacherPassword(
                      superadminUid,
                      pwTeacher,
                      newTeacherPw
                    );
                    if (!res.ok) {
                      setPwNotice(res.errorVi);
                    } else {
                      setPwNotice(
                        `Đã lưu mật khẩu mới: ${res.password} (Mã GV: ${pwTeacher.teacherCode}).`
                      );
                    }
                  } finally {
                    setPwSaving(false);
                  }
                }}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {pwSaving ? 'Đang lưu...' : 'Lưu mật khẩu'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Teacher Modal */}
      {editingTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleSaveEdit}
            className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">
                Cập nhật quyền Giáo viên {editingTeacher.teacherCode}
              </h3>
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {editError && (
              <p className="text-xs font-semibold text-red-700">{editError}</p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Họ và tên
                </label>
                <input
                  type="text"
                  required
                  value={editFullName}
                  onChange={(e) => setEditFullName(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-700 block">
                  Số điện thoại
                </label>
                <input
                  type="tel"
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Cơ sở / Trường
              </label>
              <input
                type="text"
                required
                value={editSchool}
                onChange={(e) => setEditSchool(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-slate-700 block">
                Môn được phép giảng dạy
              </span>
              <div className="flex flex-wrap gap-2">
                {SUBJECT_ORDER.map((subj) => {
                  const selected = editSubjects.includes(subj);
                  return (
                    <button
                      key={subj}
                      type="button"
                      onClick={() => toggleSubject(editSubjects, setEditSubjects, subj)}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                        selected
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 bg-white text-slate-600'
                      }`}
                    >
                      {selected ? '✓ ' : ''}
                      {SUBJECT_INFO[subj].label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <span className="text-xs font-semibold text-slate-700 block">
                Phân quyền thao tác lớp &amp; học sinh
              </span>
              <div className="grid grid-cols-1 gap-2 text-xs text-slate-700">
                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={editCanCreateClasses}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEditCanCreateClasses(checked);
                      if (!checked) setEditCanAutoApproveClasses(false);
                    }}
                  />
                  <span>
                    <strong className="text-slate-900">Đề xuất tạo lớp mới</strong>
                    <span className="block text-[11px] text-slate-500">
                      Giáo viên tạo lớp mới ở trạng thái chờ Superadmin duyệt.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50/70 px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={editCanAutoApproveClasses}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setEditCanAutoApproveClasses(checked);
                      if (checked) setEditCanCreateClasses(true);
                    }}
                  />
                  <span>
                    <strong className="text-teal-950">Mở lớp trực tiếp (tự tạo &amp; mở lớp hoạt động ngay)</strong>
                    <span className="block text-[11px] text-teal-800">
                      Cho phép giáo viên tự mở lớp mới thành Hoạt động ngay không cần chờ duyệt và bấm Mở lớp trên lớp của mình.
                    </span>
                  </span>
                </label>

                <label className="flex items-start gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 cursor-pointer">
                  <input
                    type="checkbox"
                    className="mt-0.5"
                    checked={editCanManageStudents}
                    onChange={(e) => setEditCanManageStudents(e.target.checked)}
                  />
                  <span>
                    <strong className="text-slate-900">Cấp tài khoản &amp; quản lý học sinh</strong>
                    <span className="block text-[11px] text-slate-500">
                      Cho phép giáo viên cấp mã/mật khẩu học sinh, nhập Excel và xếp học sinh vào lớp.
                    </span>
                  </span>
                </label>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Ghi chú
              </label>
              <input
                type="text"
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditingTeacher(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
              >
                {editSaving ? 'Đang lưu...' : 'Lưu phân quyền'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteTeacher && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl">
            <h3 className="text-base font-bold text-slate-900">
              Thu hồi tài khoản Giáo viên {confirmDeleteTeacher.teacherCode}?
            </h3>
            <p className="text-sm text-slate-600">
              Tài khoản Google <strong>{confirmDeleteTeacher.email}</strong> ({confirmDeleteTeacher.fullName}) sẽ bị xóa quyền truy cập giáo viên.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteTeacher(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Giữ lại
              </button>
              <button
                type="button"
                disabled={actionBusyId === confirmDeleteTeacher.id}
                onClick={async () => {
                  const target = confirmDeleteTeacher;
                  setListError(null);
                  setActionBusyId(target.id);
                  setConfirmDeleteTeacher(null);
                  try {
                    await superadminDeleteTeacherAccount(target);
                    onRefreshData?.();
                  } catch (err) {
                    setListError(
                      err instanceof Error
                        ? err.message
                        : 'Không thể xóa quyền giáo viên.'
                    );
                  } finally {
                    setActionBusyId(null);
                  }
                }}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-50 cursor-pointer"
              >
                Xóa quyền giáo viên
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Superadmin Role Management for `users` Profiles */}
      {users.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-blue-700" aria-hidden="true" />
                Đổi vai trò Người dùng trên hệ thống ({users.length})
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Superadmin chuyển đổi vai trò giữa Học sinh, Phụ huynh và Giáo viên (tài khoản Superadmin được bảo vệ).
              </p>
            </div>
            <div className="relative sm:w-64">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={roleSearch}
                onChange={(e) => setRoleSearch(e.target.value)}
                placeholder="Tìm tên, email, mã..."
                className="w-full h-9 rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs"
              />
            </div>
          </div>

          {roleNotice && (
            <p className="rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-900">
              {roleNotice}
            </p>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">Người dùng</th>
                  <th className="py-2 pr-3 font-semibold">Email / Mã</th>
                  <th className="py-2 pr-3 font-semibold">Vai trò hiện tại</th>
                  <th className="py-2 font-semibold text-right">Đổi vai trò</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRoleUsers.map((u) => {
                  const isSuper = u.role === 'superadmin';
                  return (
                    <tr key={u.uid}>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {u.displayName || 'Người dùng'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {u.email || u.studentCode || u.uid}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="inline-flex rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          {u.role === 'superadmin'
                            ? 'Superadmin'
                            : u.role === 'teacher'
                            ? 'Giáo viên'
                            : u.role === 'parent'
                            ? 'Phụ huynh'
                            : 'Học sinh'}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        {isSuper ? (
                          <span className="text-[11px] font-semibold text-amber-700">
                            Được bảo vệ
                          </span>
                        ) : (
                          <select
                            aria-label={`Đổi vai trò cho ${u.displayName}`}
                            disabled={roleBusyUid === u.uid}
                            value={u.role}
                            onChange={async (e) => {
                              const nextRole = e.target.value as 'student' | 'teacher' | 'parent';
                              setRoleBusyUid(u.uid);
                              setRoleNotice(null);
                              const res = await superadminUpdateUserRole(u, nextRole);
                              setRoleBusyUid(null);
                              if (!res.ok) {
                                setRoleNotice(res.errorVi);
                                return;
                              }
                              setRoleNotice(
                                `Đã đổi vai trò tài khoản "${u.displayName}" sang ${
                                  nextRole === 'teacher'
                                    ? 'Giáo viên'
                                    : nextRole === 'parent'
                                    ? 'Phụ huynh'
                                    : 'Học sinh'
                                }.`
                              );
                              onRefreshData?.();
                            }}
                            className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs font-semibold text-slate-800 cursor-pointer"
                          >
                            <option value="student">Học sinh</option>
                            <option value="parent">Phụ huynh</option>
                            <option value="teacher">Giáo viên</option>
                          </select>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
};
