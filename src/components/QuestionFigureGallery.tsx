import React, { useEffect, useState } from 'react';
import { Code2, Image as ImageIcon, Maximize2, X } from 'lucide-react';
import { getQuestionPdfFigures } from '../data/examFigureManifest';
import type { QuestionVisual } from '../types/exam';
import { QuestionVisualRenderer } from './BlockVisual';

interface QuestionFigureGalleryProps {
  questionId: string;
  figureUrls?: string[];
  sourceLabel?: string;
  fallbackVisual?: QuestionVisual;
  compact?: boolean;
}

export const QuestionFigureGallery: React.FC<QuestionFigureGalleryProps> = ({
  questionId,
  figureUrls,
  sourceLabel,
  fallbackVisual,
  compact = false,
}) => {
  const pdfEntry = getQuestionPdfFigures(questionId);
  const manifestFigures = pdfEntry?.figures ?? [];
  const pdfFigures =
    figureUrls && figureUrls.length > 0 ? figureUrls : manifestFigures;

  const [viewMode, setViewMode] = useState<'pdf' | 'interactive'>('pdf');
  const [failedUrls, setFailedUrls] = useState<Record<string, boolean>>({});
  const [zoomedUrl, setZoomedUrl] = useState<string | null>(null);

  useEffect(() => {
    setViewMode('pdf');
    setZoomedUrl(null);
    setFailedUrls({});
  }, [questionId]);

  useEffect(() => {
    if (!zoomedUrl) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomedUrl(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zoomedUrl]);

  const validPdfFigures = pdfFigures.filter((url) => !failedUrls[url]);
  const isCustomTeacherWithCode =
    questionId.startsWith('tq_') && Boolean(fallbackVisual) && validPdfFigures.length > 0;
  const isGeneratedSvg =
    validPdfFigures.length > 0 && validPdfFigures.every((u) => u.startsWith('data:image/svg+xml'));

  if (validPdfFigures.length === 0) {
    if (fallbackVisual) {
      return <QuestionVisualRenderer visual={fallbackVisual} />;
    }
    if (pdfFigures.length > 0) {
      return (
        <div className="rounded-xl border border-amber-200 bg-amber-50/75 px-3.5 py-2.5 text-xs font-medium text-amber-900">
          Không thể tải hình minh họa đề thi lúc này. Vui lòng thử tải lại trang nếu cần xem hình gốc.
        </div>
      );
    }
    return null;
  }

  const labelBase = sourceLabel || 'Hình đề thi';

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <span className="inline-flex items-center gap-1.5 font-semibold text-slate-600">
          <ImageIcon className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
          {viewMode === 'pdf'
            ? validPdfFigures.length > 1
              ? `${labelBase} (${validPdfFigures.length} hình · bấm để phóng to)`
              : `${labelBase} · Bấm ảnh để phóng to`
            : 'Ảnh khối / mã minh họa'}
        </span>

        {fallbackVisual && !isCustomTeacherWithCode && !isGeneratedSvg && (
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === 'pdf' ? 'interactive' : 'pdf'))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-600 hover:border-blue-300 hover:text-blue-700 transition-colors cursor-pointer"
          >
            {viewMode === 'pdf' ? (
              <>
                <Code2 className="h-3 w-3" aria-hidden="true" />
                Ảnh dựng nét
              </>
            ) : (
              <>
                <ImageIcon className="h-3 w-3" aria-hidden="true" />
                Ảnh gốc PDF
              </>
            )}
          </button>
        )}
      </div>

      {viewMode === 'interactive' && fallbackVisual ? (
        <QuestionVisualRenderer visual={fallbackVisual} />
      ) : (
        <div
          className={`grid gap-3 ${
            validPdfFigures.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {validPdfFigures.map((url, idx) => (
            <div
              key={url}
              className="group relative rounded-2xl border border-slate-200/90 bg-white p-3 sm:p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] transition-colors hover:border-blue-300"
            >
              <button
                type="button"
                onClick={() => setZoomedUrl(url)}
                aria-label={`Phóng to hình đề số ${idx + 1}`}
                className="block w-full text-left cursor-zoom-in focus:outline-none"
              >
                <img
                  src={url}
                  alt={`Hình minh họa đề thi HKICO câu hỏi (${idx + 1})`}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  onError={() =>
                    setFailedUrls((prev) => ({
                      ...prev,
                      [url]: true,
                    }))
                  }
                  className={`mx-auto w-auto max-w-full rounded-lg object-contain select-none ${
                    compact ? 'max-h-[260px]' : 'max-h-[420px]'
                  }`}
                />
              </button>

              <button
                type="button"
                onClick={() => setZoomedUrl(url)}
                className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-slate-700 opacity-90 shadow-xs backdrop-blur-xs transition-all group-hover:opacity-100 hover:border-blue-300 hover:text-blue-700 cursor-pointer"
              >
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                Phóng to
              </button>
            </div>
          ))}
        </div>
      )}

      {isCustomTeacherWithCode && fallbackVisual && (
        <QuestionVisualRenderer visual={fallbackVisual} />
      )}

      {/* Fullscreen Lightbox Modal */}
      {zoomedUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Phóng to hình đề thi HKICO"
          onClick={(e) => {
            if (e.target === e.currentTarget) setZoomedUrl(null);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs p-4 sm:p-8"
        >
          <div className="relative max-w-5xl max-h-[90vh] w-full flex flex-col items-center">
            <button
              type="button"
              onClick={() => setZoomedUrl(null)}
              aria-label="Đóng chế độ phóng to"
              className="self-end mb-3 inline-flex items-center gap-1.5 rounded-xl border border-white/20 bg-slate-900/90 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
              Đóng (Esc)
            </button>
            <div className="overflow-auto rounded-2xl bg-white p-4 sm:p-6 shadow-2xl max-h-[82vh] w-full flex items-center justify-center">
              <img
                src={zoomedUrl}
                alt="Hình đề thi HKICO phóng to"
                referrerPolicy="no-referrer"
                className="max-w-full max-h-[75vh] w-auto object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
