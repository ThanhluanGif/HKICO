import React, { useState } from 'react';
import { AlertOctagon, Bot, CheckCircle2, RefreshCw, X, XCircle } from 'lucide-react';
import { QuestionReportDoc, UserAccountDoc } from '../types/exam';
import { resolveQuestionReport } from '../services/questionReportService';

interface QuestionReportsReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  reports: QuestionReportDoc[];
  currentUser: UserAccountDoc;
  onRefreshReports: () => Promise<void>;
}

export const QuestionReportsReviewModal: React.FC<QuestionReportsReviewModalProps> = ({
  isOpen,
  onClose,
  reports,
  currentUser,
  onRefreshReports,
}) => {
  const [filterStatus, setFilterStatus] = useState<'open' | 'all'>('open');
  const [noteById, setNoteById] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const visible =
    filterStatus === 'open'
      ? reports.filter((r) => r.status === 'open')
      : reports;

  const handleResolve = async (
    rep: QuestionReportDoc,
    status: 'resolved' | 'dismissed'
  ) => {
    setBusyId(rep.id);
    setErrorMsg(null);
    const res = await resolveQuestionReport({
      report: rep,
      status,
      resolvedNote: noteById[rep.id] ?? '',
      actorUid: currentUser.uid,
      actorName: currentUser.displayName,
      actorRole: currentUser.role,
    });
    setBusyId(null);
    if (!res.ok) {
      setErrorMsg(res.errorVi);
      return;
    }
    await onRefreshReports();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl rounded-2xl bg-white shadow-xl flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="text-sm sm:text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertOctagon className="h-4 w-4 text-rose-600" />
              Danh sách câu hỏi &amp; giải thích AI bị báo lỗi
            </h3>
            <p className="text-xs text-slate-500">
              Câu lỗi đang mở sẽ tự động ẩn khỏi lịch ôn câu sai của học sinh cho tới khi được xử lý.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-5 py-2.5">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFilterStatus('open')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                filterStatus === 'open'
                  ? 'bg-rose-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Chờ xử lý ({reports.filter((r) => r.status === 'open').length})
            </button>
            <button
              type="button"
              onClick={() => setFilterStatus('all')}
              className={`rounded-lg px-3 py-1 text-xs font-semibold cursor-pointer ${
                filterStatus === 'all'
                  ? 'bg-slate-900 text-white'
                  : 'bg-white border border-slate-200 text-slate-600'
              }`}
            >
              Tất cả ({reports.length})
            </button>
          </div>
          <button
            type="button"
            onClick={() => void onRefreshReports()}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Làm mới
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-3">
          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {errorMsg}
            </div>
          )}

          {visible.length === 0 ? (
            <p className="py-10 text-center text-xs text-slate-500">
              Không có báo lỗi nào trong mục này.
            </p>
          ) : (
            visible.map((rep) => (
              <div
                key={rep.id}
                className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {rep.kind === 'ai_explanation' ? (
                      <span className="inline-flex items-center gap-1 rounded bg-purple-100 px-2 py-0.5 font-bold text-purple-800">
                        <Bot className="h-3 w-3" />
                        Giải thích AI
                      </span>
                    ) : (
                      <span className="rounded bg-rose-100 px-2 py-0.5 font-bold text-rose-800">
                        Lỗi câu hỏi
                      </span>
                    )}
                    <span className="font-mono font-semibold text-slate-800">
                      {rep.questionId}
                    </span>
                    {rep.examTitle && (
                      <span className="text-slate-500">· {rep.examTitle}</span>
                    )}
                  </div>
                  <span
                    className={`rounded-md px-2 py-0.5 font-semibold ${
                      rep.status === 'open'
                        ? 'bg-amber-100 text-amber-800'
                        : rep.status === 'resolved'
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-200 text-slate-600'
                    }`}
                  >
                    {rep.status === 'open'
                      ? 'Đang mở'
                      : rep.status === 'resolved'
                      ? 'Đã sửa'
                      : 'Không lỗi'}
                  </span>
                </div>

                <p className="text-slate-800 bg-white rounded-lg border border-slate-100 p-2.5">
                  <strong>{rep.reporterName}:</strong> {rep.reason}
                </p>

                {rep.status === 'open' ? (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={noteById[rep.id] ?? ''}
                      onChange={(e) =>
                        setNoteById((prev) => ({ ...prev, [rep.id]: e.target.value }))
                      }
                      placeholder="Ghi chú hướng xử lý (tùy chọn)..."
                      className="flex-1 min-w-44 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      disabled={busyId === rep.id}
                      onClick={() => void handleResolve(rep, 'resolved')}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã xử lý &amp; mở lại
                    </button>
                    <button
                      type="button"
                      disabled={busyId === rep.id}
                      onClick={() => void handleResolve(rep, 'dismissed')}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Không lỗi
                    </button>
                  </div>
                ) : (
                  rep.resolvedNote && (
                    <div className="text-[11px] text-slate-500">
                      Ghi chú xử lý: {rep.resolvedNote}
                    </div>
                  )
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
