import React, { useMemo, useState } from 'react';
import {
  Archive,
  BookOpen,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Edit3,
  Plus,
  Send,
  Trash2,
  X,
} from 'lucide-react';
import {
  AssignedExamRecord,
  ClassGroup,
  CourseSubject,
  ExamPaper,
  SUBJECT_INFO,
  TOPIC_LABELS,
  TopicCategory,
} from '../types/exam';
import {
  deleteAssignedExam,
  saveAssignedExam,
} from '../services/assignedExamService';
import { SUPERADMIN_ACTOR_ID } from '../utils/accountValidation';

interface TeacherExamAssignmentPanelProps {
  role: 'superadmin' | 'teacher';
  adminUid: string;
  teacherId?: string;
  teacherName: string;
  allowedSubjects: CourseSubject[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  assignedExams: AssignedExamRecord[];
  onRefreshData?: () => void;
}

export const TeacherExamAssignmentPanel: React.FC<TeacherExamAssignmentPanelProps> = ({
  role,
  adminUid,
  teacherId = '',
  teacherName,
  allowedSubjects,
  classes,
  exams,
  assignedExams,
  onRefreshData,
}) => {
  const isSuperadmin = role === 'superadmin';
  const activeClasses = useMemo(
    () => classes.filter((c) => c.status === 'active'),
    [classes]
  );

  const [editingId, setEditingId] = useState<string>('');
  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState(() => activeClasses[0]?.id ?? '');
  const [examMode, setExamMode] = useState<'official_exam' | 'custom_questions'>('official_exam');
  const [selectedExamId, setSelectedExamId] = useState<number>(() => exams[0]?.id ?? 1);
  const [selectedTopic, setSelectedTopic] = useState<TopicCategory | 'all'>('all');
  const [customCount, setCustomCount] = useState<number>(10);
  const [dueDate, setDueDate] = useState('');
  const [instructions, setInstructions] = useState('');
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const chosenClass = useMemo(
    () => activeClasses.find((c) => c.id === classId) ?? activeClasses[0] ?? null,
    [activeClasses, classId]
  );

  const effectiveSubject: CourseSubject = useMemo(() => {
    if (chosenClass && allowedSubjects.includes(chosenClass.subject)) {
      return chosenClass.subject;
    }
    return allowedSubjects[0] ?? 'blockly';
  }, [chosenClass, allowedSubjects]);

  const subjectExams = useMemo(
    () => exams.filter((e) => e.subject === effectiveSubject),
    [exams, effectiveSubject]
  );

  const resolvedExamObj = useMemo(
    () => subjectExams.find((e) => e.id === selectedExamId) ?? subjectExams[0] ?? null,
    [subjectExams, selectedExamId]
  );

  const customPreviewQuestionIds = useMemo(() => {
    const pool = subjectExams.flatMap((e) => e.questions);
    const filtered =
      selectedTopic === 'all' ? pool : pool.filter((q) => q.topic === selectedTopic);
    return filtered.slice(0, Math.max(5, Math.min(30, customCount))).map((q) => q.id);
  }, [subjectExams, selectedTopic, customCount]);

  const resetForm = () => {
    setEditingId('');
    setTitle('');
    setDueDate('');
    setInstructions('');
    setExamMode('official_exam');
  };

  const handleStartEdit = (item: AssignedExamRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setClassId(item.classId);
    setExamMode(item.examMode);
    if (typeof item.examId === 'number') setSelectedExamId(item.examId);
    setDueDate(item.dueDate ?? '');
    setInstructions(item.instructions ?? '');
    setNotice(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!chosenClass) {
      setNotice({
        type: 'error',
        text: 'Cần có ít nhất 1 lớp đang Hoạt động trước khi giao đề.',
      });
      return;
    }

    const questionIds =
      examMode === 'official_exam'
        ? (resolvedExamObj?.questions.map((q) => q.id) ?? []).slice(0, 40)
        : customPreviewQuestionIds;

    const autoTitle =
      title.trim() ||
      (examMode === 'official_exam' && resolvedExamObj
        ? resolvedExamObj.title
        : `Luyện tập ${SUBJECT_INFO[effectiveSubject].label} (${questionIds.length} câu)`);

    setSaving(true);
    setNotice(null);
    const res = await saveAssignedExam({
      id: editingId || undefined,
      title: autoTitle,
      subject: effectiveSubject,
      teacherId: isSuperadmin
        ? chosenClass.teacherId || SUPERADMIN_ACTOR_ID
        : teacherId || chosenClass.teacherId || adminUid,
      teacherName: chosenClass.teacherName || teacherName || 'Giáo viên HKICO',
      classId: chosenClass.id,
      classCode: chosenClass.classCode,
      examMode,
      questionIds,
      examId: examMode === 'official_exam' ? resolvedExamObj?.id ?? null : null,
      dueDate: dueDate || null,
      instructions: instructions || null,
      status: 'active',
      createdByUid: adminUid,
    });
    setSaving(false);

    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }

    setNotice({
      type: 'success',
      text: editingId
        ? `Đã cập nhật bài giao "${autoTitle}" cho lớp ${chosenClass.classCode}.`
        : `Đã giao "${autoTitle}" tới lớp ${chosenClass.classCode}! Học sinh sẽ thấy bài ngay trên Trang chủ.`,
    });
    resetForm();
    onRefreshData?.();
  };

  const handleToggleArchive = async (item: AssignedExamRecord) => {
    setBusyId(item.id);
    const nextStatus = item.status === 'active' ? 'archived' : 'active';
    const res = await saveAssignedExam({
      id: item.id,
      title: item.title,
      subject: item.subject,
      teacherId: item.teacherId,
      teacherName: item.teacherName,
      classId: item.classId,
      classCode: item.classCode,
      examMode: item.examMode,
      questionIds: item.questionIds,
      examId: item.examId ?? null,
      dueDate: item.dueDate ?? null,
      instructions: item.instructions ?? null,
      status: nextStatus,
      createdByUid: item.createdByUid || adminUid,
    });
    setBusyId(null);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    setNotice({
      type: 'success',
      text:
        nextStatus === 'archived'
          ? `Đã ẩn bài giao "${item.title}".`
          : `Đã mở lại bài giao "${item.title}".`,
    });
    onRefreshData?.();
  };

  const handleDelete = async (item: AssignedExamRecord) => {
    setBusyId(item.id);
    const res = await deleteAssignedExam(item.id);
    setBusyId(null);
    if (!res.ok) {
      setNotice({ type: 'error', text: res.errorVi });
      return;
    }
    if (editingId === item.id) resetForm();
    setNotice({ type: 'success', text: `Đã xóa bài giao "${item.title}".` });
    onRefreshData?.();
  };

  return (
    <section
      aria-labelledby="assigned-exams-heading"
      className="rounded-xl border border-slate-200 bg-white p-6 space-y-6"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="flex items-start gap-2.5">
          <ClipboardCheck className="h-5 w-5 text-blue-700 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <h2 id="assigned-exams-heading" className="text-base font-bold text-slate-900">
              Giao đề &amp; Bài tập cho Lớp ({assignedExams.length})
            </h2>
            <p className="text-xs text-slate-500">
              Tạo, chỉnh sửa và giao bộ đề chuẩn HKICO hoặc bộ câu hỏi theo chuyên đề lên Firestore cho từng lớp học.
            </p>
          </div>
        </div>
      </div>

      {notice && (
        <div
          role={notice.type === 'error' ? 'alert' : 'status'}
          className={`rounded-lg border px-4 py-3 text-xs font-semibold flex items-center justify-between gap-2 ${
            notice.type === 'error'
              ? 'border-red-200 bg-red-50 text-red-800'
              : 'border-emerald-200 bg-emerald-50 text-emerald-800'
          }`}
        >
          <span>{notice.text}</span>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Đóng thông báo"
            className="p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {activeClasses.length === 0 ? (
        <div className="rounded-xl border border-dashed border-amber-300 bg-amber-50/70 p-4 text-xs text-amber-900">
          Chưa có lớp học nào ở trạng thái Hoạt động để giao đề. Vui lòng tạo hoặc mở lớp trong mục Lớp học trước.
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-slate-700">
              {editingId ? 'Chỉnh sửa bài giao' : 'Tạo bài giao mới cho lớp'}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Hủy sửa
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Lớp nhận bài</span>
              <select
                value={chosenClass?.id ?? ''}
                onChange={(e) => setClassId(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
              >
                {activeClasses.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {cls.classCode} — {cls.className} ({SUBJECT_INFO[cls.subject].label})
                  </option>
                ))}
              </select>
            </label>

            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Hình thức bài giao</span>
              <select
                value={examMode}
                onChange={(e) =>
                  setExamMode(e.target.value as 'official_exam' | 'custom_questions')
                }
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
              >
                <option value="official_exam">Giao nguyên bộ đề chuẩn HKICO</option>
                <option value="custom_questions">Trích bộ câu hỏi theo chuyên đề</option>
              </select>
            </label>

            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Hạn hoàn thành (tuỳ chọn)</span>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              />
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs block">
              <span className="font-semibold text-slate-700">Tiêu đề hiển thị cho học sinh</span>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={160}
                placeholder={
                  resolvedExamObj
                    ? `Ví dụ: Bài tập tuần - ${resolvedExamObj.title}`
                    : 'Nhập tên bài giao...'
                }
                className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
              />
            </label>

            {examMode === 'official_exam' ? (
              <label className="space-y-1 text-xs block">
                <span className="font-semibold text-slate-700">
                  Chọn bộ đề {SUBJECT_INFO[effectiveSubject].label}
                </span>
                <select
                  value={resolvedExamObj?.id ?? ''}
                  onChange={(e) => setSelectedExamId(Number(e.target.value))}
                  className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-900"
                >
                  {subjectExams.map((ex) => (
                    <option key={ex.id} value={ex.id}>
                      {ex.title} ({ex.questionCount} câu)
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1 text-xs block">
                  <span className="font-semibold text-slate-700">Chuyên đề lọc</span>
                  <select
                    value={selectedTopic}
                    onChange={(e) =>
                      setSelectedTopic(e.target.value as TopicCategory | 'all')
                    }
                    className="w-full h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900"
                  >
                    <option value="all">Tổng hợp các chuyên đề</option>
                    {Object.entries(TOPIC_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>
                        {label}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 text-xs block">
                  <span className="font-semibold text-slate-700">Số câu hỏi</span>
                  <select
                    value={customCount}
                    onChange={(e) => setCustomCount(Number(e.target.value))}
                    className="w-full h-10 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-900"
                  >
                    {[5, 10, 15, 20, 25].map((n) => (
                      <option key={n} value={n}>
                        {n} câu
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>

          <label className="space-y-1 text-xs block">
            <span className="font-semibold text-slate-700">Lời dặn / Ghi chú cho lớp</span>
            <input
              type="text"
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              maxLength={500}
              placeholder="Ví dụ: Các em làm cẩn thận trước tối Chủ nhật nhé!"
              className="w-full h-10 rounded-lg border border-slate-300 bg-white px-3 text-xs text-slate-900"
            />
          </label>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-bold text-white hover:bg-blue-800 disabled:opacity-50 cursor-pointer"
            >
              {editingId ? (
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Send className="h-4 w-4" aria-hidden="true" />
              )}
              <span>
                {saving
                  ? 'Đang lưu...'
                  : editingId
                  ? 'Cập nhật bài giao'
                  : 'Giao đề cho lớp ngay'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Assigned list */}
      <div className="space-y-2.5">
        {assignedExams.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-500">
            Chưa có bài tập hay đề thi nào được giao trên Firestore. Tạo bài giao ở biểu mẫu phía trên để học sinh trong lớp làm ngay!
          </p>
        ) : (
          assignedExams.map((item) => (
            <div
              key={item.id}
              className={`rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                item.status === 'archived'
                  ? 'border-slate-200 bg-slate-50 opacity-75'
                  : 'border-sky-200/80 bg-white'
              }`}
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-blue-50 border border-blue-200 px-2 py-0.5 text-[11px] font-bold text-blue-800">
                    {item.classCode}
                  </span>
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                    {SUBJECT_INFO[item.subject].label}
                  </span>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold ${
                      item.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {item.status === 'active' ? 'Đang mở cho lớp' : 'Đã lưu trữ'}
                  </span>
                </div>
                <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.questionIds.length} câu hỏi
                  </span>
                  {item.dueDate && (
                    <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
                      <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                      Hạn: {item.dueDate}
                    </span>
                  )}
                  {item.instructions && (
                    <span className="truncate max-w-md">{item.instructions}</span>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => handleStartEdit(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  Sửa
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleToggleArchive(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  {item.status === 'active' ? (
                    <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  {item.status === 'active' ? 'Ẩn' : 'Mở lại'}
                </button>
                <button
                  type="button"
                  disabled={busyId === item.id}
                  onClick={() => void handleDelete(item)}
                  className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-red-50/70 px-2.5 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Xóa
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};
