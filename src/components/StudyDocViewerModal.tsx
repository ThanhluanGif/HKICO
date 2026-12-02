import React, { useMemo } from 'react';
import { BookOpen, Lock, ShieldAlert, X } from 'lucide-react';

interface StudyDocViewerModalProps {
  isOpen: boolean;
  pdfUrl: string;
  title: string;
  page?: number;
  viewerIdentity?: {
    displayName?: string;
    studentCode?: string;
    email?: string;
  };
  onClose: () => void;
}

export const StudyDocViewerModal: React.FC<StudyDocViewerModalProps> = ({
  isOpen,
  pdfUrl,
  title,
  page,
  viewerIdentity,
  onClose,
}) => {
  const watermarkText = useMemo(() => {
    const code = viewerIdentity?.studentCode?.trim() || 'KHACH-HOC-THU';
    const name = viewerIdentity?.displayName?.trim() || 'Thí sinh HKICO';
    const email = viewerIdentity?.email?.trim() || 'HKICO Arena Protected';
    return `${code} · ${name} · ${email}`;
  }, [viewerIdentity]);

  const embeddedSrc = useMemo(() => {
    const cleanUrl = pdfUrl.trim();
    if (!cleanUrl) return '';
    const pagePart = page && page > 0 ? `page=${Math.floor(page)}&` : '';
    return `${cleanUrl}#${pagePart}toolbar=0&navpanes=0&scrollbar=1`;
  }, [pdfUrl, page]);

  if (!isOpen || !embeddedSrc) return null;

  return (
    <div
      className="fixed inset-0 z-[105] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-doc-viewer-title"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div className="bg-white w-full max-w-5xl h-[90vh] rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden">
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-400/20 border border-amber-300/30 flex items-center justify-center text-amber-300 shrink-0">
              <BookOpen className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2
                id="study-doc-viewer-title"
                className="font-bold text-sm sm:text-base truncate"
              >
                {title}
                {page && page > 0 ? ` · Trang ${page}` : ''}
              </h2>
              <p className="text-[11px] text-slate-300 flex items-center gap-1.5 truncate">
                <Lock className="w-3 h-3 text-amber-300 shrink-0" />
                Chế độ xem bảo vệ trực tuyến · Đã khóa nút tải xuống & lưu bản sao
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng trình xem tài liệu"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-900 text-xs flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <ShieldAlert className="w-3.5 h-3.5 text-amber-600 shrink-0" />
            Tài liệu bản quyền HKICO Arena chỉ hiển thị trong ứng dụng theo tài khoản cá nhân để chống phát tán.
          </span>
          <span className="text-[11px] font-semibold text-amber-800 truncate max-w-full">
            Định danh: {watermarkText}
          </span>
        </div>

        <div className="relative flex-1 bg-slate-100 overflow-hidden">
          <iframe
            src={embeddedSrc}
            title={title}
            className="w-full h-full border-0"
          />

          {/* Diagonal non-blocking identity watermark layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden grid grid-cols-2 grid-rows-3 gap-6 p-8 opacity-[0.14]"
          >
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="flex items-center justify-center -rotate-24 text-center text-slate-900 font-bold text-xs sm:text-sm tracking-wide break-words"
              >
                {watermarkText}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
