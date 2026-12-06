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
  ShieldAlert,
  Trash2,
  Trophy,
  X,
} from 'lucide-react';
import {
  AssignedExamRecord,
  ClassGroup,
  ContestSubmissionEntry,
  CourseSubject,
  ExamPaper,
  SUBJECT_INFO,
  TeacherCustomQuestion,
  TOPIC_LABELS,
  TopicCategory,
} from '../types/exam';
import {
  deleteAssignedExam,
  fetchContestLeaderboard,
  saveAssignedExam,
} from '../services/assignedExamService';
import { SUPERADMIN_ACTOR_ID } from '../utils/accountValidation';
import { getContestPhase } from '../utils/examSubmissionQueue';
import { formatDuration } from '../utils/scoring';
import { TeacherQuestionBankPanel } from './TeacherQuestionBankPanel';

interface TeacherExamAssignmentPanelProps {
  role: 'superadmin' | 'teacher';
  adminUid: string;
  teacherId?: string;
  teacherName: string;
  allowedSubjects: CourseSubject[];
  classes: ClassGroup[];
  exams: ExamPaper[];
  assignedExams: AssignedExamRecord[];
  customQuestions?: TeacherCustomQuestion[];
  onRefreshData?: () => void;
}

function toDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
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
  customQuestions = [],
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
  const [selectedCustomQIds, setSelectedCustomQIds] = useState<string[]>([]);
  const [isContest, setIsContest] = useState(false);
  const [contestCode, setContestCode] = useState('');
  const [contestStartLocal, setContestStartLocal] = useState('');
  const [contestEndLocal, setContestEndLocal] = useState('');
  const [antiTabSwitch, setAntiTabSwitch] = useState(true);
  const [leaderboardTarget, setLeaderboardTarget] = useState<AssignedExamRecord | null>(null);
  const [leaderboardRows, setLeaderboardRows] = useState<ContestSubmissionEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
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
    const hkicoSlots = Math.max(0, Math.min(40, customCount) - selectedCustomQIds.length);
    const hkicoIds = filtered.slice(0, hkicoSlots).map((q) => q.id);
    return [...selectedCustomQIds, ...hkicoIds].slice(0, 40);
  }, [subjectExams, selectedTopic, customCount, selectedCustomQIds]);

  const resetForm = () => {
    setEditingId('');
    setTitle('');
    setDueDate('');
    setInstructions('');
    setExamMode('official_exam');
    setSelectedCustomQIds([]);
    setIsContest(false);
    setContestCode('');
    setContestStartLocal('');
    setContestEndLocal('');
    setAntiTabSwitch(true);
  };

  const handleStartEdit = (item: AssignedExamRecord) => {
    setEditingId(item.id);
    setTitle(item.title);
    setClassId(item.classId);
    setExamMode(item.examMode);
    if (typeof item.examId === 'number') setSelectedExamId(item.examId);
    setDueDate(item.dueDate ?? '');
    setInstructions(item.instructions ?? '');
    setSelectedCustomQIds((item.customQuestions ?? []).map((q) => q.id));
    setIsContest(Boolean(item.isContest));
    setContestCode(item.contestCode ?? '');
    setContestStartLocal(toDatetimeLocalValue(item.contestStartAt));
    setContestEndLocal(toDatetimeLocalValue(item.contestEndAt));
    setAntiTabSwitch(Boolean(item.antiTabSwitch ?? item.isContest));
    setNotice(null);
  };

  const handleOpenLeaderboard = async (item: AssignedExamRecord) => {
    setLeaderboardTarget(item);
    setLeaderboardLoading(true);
    const rows = await fetchContestLeaderboard(item.id, true);
    setLeaderboardRows(rows);
    setLeaderboardLoading(false);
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

    const includedCustomQuestions =
      examMode === 'custom_questions'
        ? customQuestions.filter((q) => selectedCustomQIds.includes(q.id))
        : [];

    const contestStartIso =
      isContest && contestStartLocal ? new Date(contestStartLocal).toISOString() : null;
    const contestEndIso =
      isContest && contestEndLocal ? new Date(contestEndLocal).toISOString() : null;
    if (isContest && contestStartIso && contestEndIso) {
      if (Date.parse(contestEndIso) <= Date.parse(contestStartIso)) {
        setNotice({
          type: 'error',
          text: 'Giờ đóng phòng thi phải sau giờ mở phòng.',
        });
        return;
      }
    }
    const contestDurMin =
      isContest && contestStartIso && contestEndIso
        ? Math.max(
            5,
            Math.round((Date.parse(contestEndIso) - Date.parse(contestStartIso)) / 60_000)
          )
        : null;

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
      isContest,
      contestCode: isContest ? contestCode || undefined : null,
      contestStartAt: contestStartIso,
      contestEndAt: contestEndIso,
      contestDurationMinutes: contestDurMin,
      antiTabSwitch: isContest ? antiTabSwitch : false,
      customQuestions: includedCustomQuestions,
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

          {examMode === 'custom_questions' && (
            <TeacherQuestionBankPanel
              actorUid={adminUid}
              actorName={teacherName}
              actorRole={role}
              subject={effectiveSubject}
              customQuestions={customQuestions}
              selectedIds={selectedCustomQIds}
              onToggleSelectId={(qId) =>
                setSelectedCustomQIds((prev) =>
                  prev.includes(qId) ? prev.filter((id) => id !== qId) : [...prev, qId]
                )
              }
              onQuestionsChanged={() => onRefreshData?.()}
            />
          )}

          {/* Live Contest Room Configuration */}
          <div className="rounded-xl border border-amber-200/90 bg-amber-50/45 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="inline-flex items-center gap-2 text-xs font-bold text-amber-950 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isContest}
                  onChange={(e) => {
                    const next = e.target.checked;
                    setIsContest(next);
                    if (next && !contestCode) {
                      setContestCode(
                        `ARENA-${Math.random().toString(36).slice(2, 6).toUpperCase()}`
                      );
                    }
                  }}
                />
                <Trophy className="h-4 w-4 text-amber-600" />
                Mở chế độ Đấu trường / Phòng thi theo giờ cố định
              </label>

              {isContest && (
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={antiTabSwitch}
                    onChange={(e) => setAntiTabSwitch(e.target.checked)}
                  />
                  <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                  Ghi nhận rời tab thi
                </label>
              )}
            </div>

            {isContest && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <label className="space-y-1 text-xs block">
                  <span className="font-semibold text-slate-700">Mã phòng thi</span>
                  <input
                    type="text"
                    value={contestCode}
                    onChange={(e) =>
                      setContestCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))
                    }
                    placeholder="ARENA-204"
                    className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-mono font-bold"
                  />
                </label>
                <label className="space-y-1 text-xs block">
                  <span className="font-semibold text-slate-700">Giờ mở phòng *</span>
                  <input
                    type="datetime-local"
                    required={isContest}
                    value={contestStartLocal}
                    onChange={(e) => setContestStartLocal(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  />
                </label>
                <label className="space-y-1 text-xs block">
                  <span className="font-semibold text-slate-700">Giờ đóng &amp; chốt BXH *</span>
                  <input
                    type="datetime-local"
                    required={isContest}
                    value={contestEndLocal}
                    onChange={(e) => setContestEndLocal(e.target.value)}
                    className="w-full h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs"
                  />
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
                  {item.isContest && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-100 border border-amber-300 px-2 py-0.5 font-mono text-[11px] font-bold text-amber-900">
                      <Trophy className="h-3 w-3" />
                      {item.contestCode || 'CONTEST'} ·{' '}
                      {getContestPhase(item.contestStartAt, item.contestEndAt) === 'upcoming'
                        ? 'Sắp mở'
                        : getContestPhase(item.contestStartAt, item.contestEndAt) === 'ended'
                        ? 'Đã chốt BXH'
                        : 'Đang diễn ra'}
                    </span>
                  )}
                </div>
                <p className="text-sm font-bold text-slate-900 truncate">{item.title}</p>
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                    {item.questionIds.length} câu hỏi
                    {(item.customQuestions?.length ?? 0) > 0 &&
                      ` (${item.customQuestions!.length} câu GV)`}
                  </span>
                  {item.isContest && item.contestStartAt && item.contestEndAt && (
                    <span className="text-amber-800 font-medium">
                      {new Date(item.contestStartAt).toLocaleString('vi-VN')} →{' '}
                      {new Date(item.contestEndAt).toLocaleString('vi-VN')}
                    </span>
                  )}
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
                {item.isContest && (
                  <button
                    type="button"
                    onClick={() => void handleOpenLeaderboard(item)}
                    className="inline-flex items-center gap-1 rounded-lg border border-amber-300 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 cursor-pointer"
                  >
                    <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                    Bảng xếp hạng
                  </button>
                )}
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
      {/* Live Contest Leaderboard Modal */}
      {leaderboardTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="flex max-h-[85vh] w-full max-w-2xl flex-col rounded-2xl border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
              <div>
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-600" />
                  Bảng xếp hạng phòng {leaderboardTarget.contestCode || ''}
                </h3>
                <p className="text-xs text-slate-500">{leaderboardTarget.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setLeaderboardTarget(null)}
                className="text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">
              {leaderboardLoading ? (
                <p className="py-8 text-center text-xs text-slate-500">Đang tải bảng xếp hạng...</p>
              ) : leaderboardRows.length === 0 ? (
                <p className="py-8 text-center text-xs text-slate-500">
                  Chưa có học sinh nào nộp bài trong phòng thi này.
                </p>
              ) : (
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2">#</th>
                      <th className="px-3 py-2">Mã HS</th>
                      <th className="px-3 py-2">Họ tên</th>
                      <th className="px-3 py-2">Điểm</th>
                      <th className="px-3 py-2">Thời gian</th>
                      <th className="px-3 py-2">Rời tab</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {leaderboardRows.map((row, idx) => (
                      <tr key={row.studentUid}>
                        <td className="px-3 py-2 font-mono font-bold text-amber-700">#{idx + 1}</td>
                        <td className="px-3 py-2 font-mono font-bold">{row.studentCode}</td>
                        <td className="px-3 py-2 font-medium">{row.studentName}</td>
                        <td className="px-3 py-2 font-bold text-blue-700">
                          {row.finalScore}/{row.maxScore} ({row.accuracyPercent}%)
                        </td>
                        <td className="px-3 py-2 font-mono">{formatDuration(row.durationSeconds)}</td>
                        <td className="px-3 py-2 font-mono">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[11px] font-semibold ${
                              row.tabSwitchCount > 0
                                ? 'bg-rose-50 text-rose-700'
                                : 'bg-emerald-50 text-emerald-700'
                            }`}
                          >
                            {row.tabSwitchCount}
                          </span>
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
    </section>
  );
};
