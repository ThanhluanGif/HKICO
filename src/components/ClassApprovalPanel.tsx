import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Clock,
  GraduationCap,
  X,
  XCircle,
} from 'lucide-react';
import { ClassGroup, SUBJECT_INFO } from '../types/exam';
import { formatFriendlyFirestoreError } from '../firebase';
import {
  superadminApproveClassGroup,
  superadminRejectClassGroup,
} from '../services/accountService';

interface ClassApprovalPanelProps {
  superadminUid: string;
  classes: ClassGroup[];
  onRefreshData?: () => void;
}

export const ClassApprovalPanel: React.FC<ClassApprovalPanelProps> = ({
  superadminUid,
  classes,
  onRefreshData,
}) => {
  const [locallyProcessedIds, setLocallyProcessedIds] = useState<string[]>([]);
  const [approveConfirmTarget, setApproveConfirmTarget] = useState<ClassGroup | null>(null);
  const [successNotice, setSuccessNotice] = useState<string | null>(null);

  const pendingClasses = useMemo(
    () =>
      classes.filter(
        (c) => c.status === 'pending_approval' && !locallyProcessedIds.includes(c.id)
      ),
    [classes, locallyProcessedIds]
  );
  const rejectedClasses = useMemo(
    () =>
      classes.filter(
        (c) => c.status === 'rejected' && !locallyProcessedIds.includes(c.id)
      ),
    [classes, locallyProcessedIds]
  );

  const [busyId, setBusyId] = useState<string | null>(null);
  const [rejectTarget, setRejectTarget] = useState<ClassGroup | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  if (pendingClasses.length === 0 && rejectedClasses.length === 0 && !successNotice && !actionError) {
    return null;
  }

  const handleConfirmApprove = async (cls: ClassGroup) => {
    setBusyId(cls.id);
    setActionError(null);
    try {
      await superadminApproveClassGroup(superadminUid, cls.id);
      onRefreshData?.();
      setLocallyProcessedIds((prev) => (prev.includes(cls.id) ? prev : [...prev, cls.id]));
      setApproveConfirmTarget(null);
      setSuccessNotice(
        `Đã xác nhận duyệt mở lớp ${cls.classCode} (${cls.className}) sang Hoạt động và ẩn khỏi hàng chờ.`
      );
    } catch (err) {
      setActionError(
        formatFriendlyFirestoreError(err, `phê duyệt lớp ${cls.classCode}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;
    const target = rejectTarget;
    setBusyId(target.id);
    setActionError(null);
    try {
      await superadminRejectClassGroup(superadminUid, target.id, rejectReason);
      onRefreshData?.();
      setLocallyProcessedIds((prev) =>
        prev.includes(target.id) ? prev : [...prev, target.id]
      );
      setRejectTarget(null);
      setRejectReason('');
      setSuccessNotice(`Đã từ chối lớp ${target.classCode} và ẩn khỏi hàng chờ duyệt.`);
    } catch (err) {
      setActionError(
        formatFriendlyFirestoreError(err, `từ chối lớp ${target.classCode}`)
      );
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {successNotice && (
        <div
          role="status"
          className="flex items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs text-emerald-900"
        >
          <span className="inline-flex items-center gap-2 font-semibold">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
            {successNotice}
          </span>
          <button
            type="button"
            onClick={() => setSuccessNotice(null)}
            aria-label="Đóng thông báo duyệt lớp"
            className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-900"
        >
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-600" aria-hidden="true" />
          <span className="font-medium">{actionError}</span>
        </div>
      )}
      {pendingClasses.length > 0 && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-amber-950 flex items-center gap-2">
              <Clock className="h-4 w-4 text-amber-700" aria-hidden="true" />
              Hàng chờ Superadmin duyệt lớp học ({pendingClasses.length})
            </h3>
            <span className="text-xs text-amber-800">
              Lớp mới do giáo viên đề xuất cần được duyệt trước khi thêm học sinh
            </span>
          </div>

          <div className="space-y-2.5">
            {pendingClasses.map((cls) => (
              <div
                key={cls.id}
                className="rounded-xl border border-amber-200/80 bg-white p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold rounded bg-amber-100 text-amber-900 px-2 py-0.5">
                      {cls.classCode}
                    </span>
                    <span className="font-bold text-sm text-slate-900">
                      {cls.className}
                    </span>
                    <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[11px] font-semibold text-blue-700">
                      {SUBJECT_INFO[cls.subject].label}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600">
                    <span className="inline-flex items-center gap-1">
                      <GraduationCap className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                      {cls.teacherName} ({cls.teacherEmail})
                    </span>
                    {cls.schedule && (
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
                        {cls.schedule}
                      </span>
                    )}
                  </div>
                  {cls.description && (
                    <p className="text-xs text-slate-500">{cls.description}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {approveConfirmTarget?.id === cls.id ? (
                    <div className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs">
                      <span className="font-semibold text-emerald-900">Xác nhận mở lớp?</span>
                      <button
                        type="button"
                        disabled={busyId === cls.id}
                        onClick={() => void handleConfirmApprove(cls)}
                        className="rounded-md bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        {busyId === cls.id ? 'Đang duyệt...' : 'Xác nhận'}
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cls.id}
                        onClick={() => setApproveConfirmTarget(null)}
                        className="rounded-md border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={busyId === cls.id}
                        onClick={() => setApproveConfirmTarget(cls)}
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Duyệt hoạt động
                      </button>
                      <button
                        type="button"
                        disabled={busyId === cls.id}
                        onClick={() => {
                          setApproveConfirmTarget(null);
                          setRejectTarget(cls);
                          setRejectReason('');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                      >
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Từ chối
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {rejectedClasses.length > 0 && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/50 p-4 space-y-2">
          <div className="text-xs font-bold text-rose-900 flex items-center gap-1.5">
            <AlertCircle className="h-4 w-4 text-rose-700" aria-hidden="true" />
            Lớp đã từ chối gần đây ({rejectedClasses.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            {rejectedClasses.map((cls) => (
              <div
                key={cls.id}
                className="rounded-lg border border-rose-200 bg-white p-3 flex items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 truncate">
                    {cls.classCode} — {cls.className}
                  </div>
                  <div className="text-rose-700 truncate">
                    Lý do: {cls.rejectionReason || 'Chưa đạt yêu cầu'}
                  </div>
                </div>
                {approveConfirmTarget?.id === cls.id ? (
                  <div className="inline-flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      disabled={busyId === cls.id}
                      onClick={() => void handleConfirmApprove(cls)}
                      className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700 cursor-pointer"
                    >
                      {busyId === cls.id ? 'Đang duyệt...' : 'Xác nhận'}
                    </button>
                    <button
                      type="button"
                      disabled={busyId === cls.id}
                      onClick={() => setApproveConfirmTarget(null)}
                      className="rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                    >
                      Hủy
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    disabled={busyId === cls.id}
                    onClick={() => setApproveConfirmTarget(cls)}
                    className="rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 shrink-0 cursor-pointer"
                  >
                    Duyệt lại
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {rejectTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
        >
          <form
            onSubmit={handleConfirmReject}
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                Từ chối lớp {rejectTarget.classCode}?
              </h3>
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-700 block">
                Lý do để giáo viên chỉnh sửa & gửi lại
              </label>
              <textarea
                rows={3}
                required
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                placeholder="Ví dụ: Mã lớp chưa đúng quy chuẩn hoặc cần bổ sung lịch học..."
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setRejectTarget(null)}
                className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={busyId === rejectTarget.id}
                className="rounded-lg bg-red-700 px-4 py-2 text-xs font-semibold text-white hover:bg-red-800 cursor-pointer"
              >
                Xác nhận từ chối
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
