import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  EyeOff,
  Loader2,
  Lock,
  LogIn,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type { CourseSubject, UserRole } from '../types/exam';
import { SUBJECT_INFO } from '../types/exam';
import {
  formatDocRemainingTimeVi,
  isScreenshotOrCaptureShortcut,
  STUDY_DOC_PASS_PLANS,
  StudyDocAccessDecision,
  StudyDocPassPlanId,
} from '../utils/studyDocAccess';
import { SttlMascot } from './SttlMascot';

interface StudyDocViewerModalProps {
  isOpen: boolean;
  pdfUrl: string;
  title: string;
  subject: CourseSubject;
  page?: number;
  role: UserRole;
  isGuest: boolean;
  coinBalance: number;
  access: StudyDocAccessDecision;
  viewerIdentity?: {
    displayName?: string;
    studentCode?: string;
    email?: string;
  };
  onUnlockWithCoins?: (
    subject: CourseSubject,
    planId: StudyDocPassPlanId
  ) => Promise<{ ok: boolean; message: string }>;
  onOpenStore?: (tab?: 'topup' | 'courses' | 'avatars') => void;
  onRequestSignIn?: () => void;
  onSecurityIncident?: (detail: { reason: string; closedViewer: boolean }) => void;
  onPassExpired?: (subject: CourseSubject) => void;
  onClose: () => void;
}

const MAX_CAPTURE_WARNINGS = 3;

export const StudyDocViewerModal: React.FC<StudyDocViewerModalProps> = ({
  isOpen,
  pdfUrl,
  title,
  subject,
  page,
  role,
  isGuest,
  coinBalance,
  access,
  viewerIdentity,
  onUnlockWithCoins,
  onOpenStore,
  onRequestSignIn,
  onSecurityIncident,
  onPassExpired,
  onClose,
}) => {
  const [unlockBusyPlan, setUnlockBusyPlan] = useState<StudyDocPassPlanId | null>(null);
  const [unlockFeedback, setUnlockFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);

  // Canvas PDF rendering state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pdfDocRef = useRef<unknown>(null);
  const renderTaskRef = useRef<{ cancel?: () => void } | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(page && page > 0 ? Math.floor(page) : 1);
  const [zoomScale, setZoomScale] = useState<number>(1.25);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);

  // Live countdown tick for timed Xu passes
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const expiredNotifiedRef = useRef<boolean>(false);

  // Anti-screenshot / Anti-capture shield state
  const [privacyShieldReason, setPrivacyShieldReason] = useState<string | null>(null);
  const [captureAttempts, setCaptureAttempts] = useState<number>(0);

  const subjectMeta = SUBJECT_INFO[subject];

  const watermarkText = useMemo(() => {
    const code = viewerIdentity?.studentCode?.trim() || 'KHACH-HOC-THU';
    const name = viewerIdentity?.displayName?.trim() || 'Thành viên STTL';
    const email = viewerIdentity?.email?.trim() || 'STTL Protected';
    return `STTL · ${code} · ${name} · ${email}`;
  }, [viewerIdentity]);

  const liveRemainingMs = useMemo(() => {
    if (!access.expiresAt) return null;
    const exp = Date.parse(access.expiresAt);
    if (!Number.isFinite(exp)) return null;
    return Math.max(0, exp - nowMs);
  }, [access.expiresAt, nowMs]);

  // Reset modal state on open / document change
  useEffect(() => {
    if (!isOpen) return;
    setCurrentPage(page && page > 0 ? Math.floor(page) : 1);
    setZoomScale(1.25);
    setUnlockFeedback(null);
    setPrivacyShieldReason(null);
    setCaptureAttempts(0);
    expiredNotifiedRef.current = false;
    setNowMs(Date.now());
  }, [isOpen, pdfUrl, page]);

  // Live countdown timer when viewing under timed access
  useEffect(() => {
    if (!isOpen || !access.allowed || !access.expiresAt) return;
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isOpen, access.allowed, access.expiresAt]);

  // Auto-close and notify when timed Xu pass expires mid-read
  useEffect(() => {
    if (!isOpen || !access.allowed || !access.expiresAt) return;
    if (liveRemainingMs !== null && liveRemainingMs <= 0 && !expiredNotifiedRef.current) {
      expiredNotifiedRef.current = true;
      onPassExpired?.(subject);
      onClose();
    }
  }, [isOpen, access.allowed, access.expiresAt, liveRemainingMs, subject, onPassExpired, onClose]);

  const triggerPrivacyShield = useCallback(
    (reason: string, countAsViolation: boolean) => {
      setPrivacyShieldReason(reason);
      if (countAsViolation) {
        setCaptureAttempts((prev) => {
          const next = prev + 1;
          if (next >= MAX_CAPTURE_WARNINGS) {
            window.setTimeout(() => {
              onSecurityIncident?.({ reason, closedViewer: true });
              onClose();
            }, 60);
          } else {
            onSecurityIncident?.({ reason, closedViewer: false });
          }
          return next;
        });
      }
    },
    [onClose, onSecurityIncident]
  );

  // Body print shield + keyboard / window blur / visibility anti-screenshot guards
  useEffect(() => {
    if (!isOpen || !access.allowed) return;
    document.body.classList.add('sttl-doc-shield-active');

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotOrCaptureShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          void navigator.clipboard
            .writeText('Tài liệu STTL được bảo vệ bản quyền — Không cho phép sao chép hoặc chụp màn hình.')
            .catch(() => undefined);
        }
        triggerPrivacyShield(
          'Phát hiện tổ hợp phím chụp màn hình, in ấn hoặc sao chép tài liệu. Nội dung đã được che tức thời để bảo vệ bản quyền STTL.',
          true
        );
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
          void navigator.clipboard
            .writeText('Tài liệu STTL được bảo vệ bản quyền — Không cho phép chụp màn hình.')
            .catch(() => undefined);
        }
        triggerPrivacyShield(
          'Phát hiện phím PrintScreen (Chụp màn hình). Màn hình tài liệu đã bị khóa bảo vệ.',
          true
        );
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        triggerPrivacyShield(
          'Bạn vừa chuyển khỏi cửa sổ tài liệu hoặc mở công cụ chụp màn hình ngoài. Tài liệu được che tự động để chống chụp lén.',
          false
        );
      }
    };

    const handleWindowBlur = () => {
      triggerPrivacyShield(
        'Cửa sổ trình duyệt mất tiêu điểm (có thể đang mở Snipping Tool / công cụ chụp ảnh). Bấm nút bên dưới để tiếp tục đọc.',
        false
      );
    };

    const handleBeforePrint = (e: Event) => {
      e.preventDefault();
      triggerPrivacyShield(
        'Chức năng in ấn và xuất PDF đã bị vô hiệu hóa đối với tài liệu bản quyền STTL.',
        true
      );
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerPrivacyShield(
        'Không thể sao chép nội dung từ tài liệu bảo vệ bản quyền STTL.',
        true
      );
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('beforeprint', handleBeforePrint);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);

    return () => {
      document.body.classList.remove('sttl-doc-shield-active');
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('beforeprint', handleBeforePrint);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
    };
  }, [isOpen, access.allowed, triggerPrivacyShield]);

  // Load PDF via pdfjs-dist into memory for protected canvas rendering
  useEffect(() => {
    if (!isOpen || !access.allowed || !pdfUrl.trim()) return;
    let cancelled = false;

    const loadPdf = async () => {
      setPdfLoading(true);
      setPdfError(null);
      pdfDocRef.current = null;
      setNumPages(0);

      try {
        const [pdfjsLib, workerMod] = await Promise.all([
          import('pdfjs-dist'),
          import('pdfjs-dist/build/pdf.worker.min.mjs?url'),
        ]);
        if (pdfjsLib.GlobalWorkerOptions) {
          pdfjsLib.GlobalWorkerOptions.workerSrc = workerMod.default;
        }

        const resp = await fetch(pdfUrl.trim());
        if (!resp.ok) {
          throw new Error(`Không tải được tài liệu (HTTP ${resp.status}).`);
        }
        const buffer = await resp.arrayBuffer();
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(buffer) });
        const pdfDoc = await loadingTask.promise;
        if (cancelled) {
          void loadingTask.destroy();
          return;
        }
        pdfDocRef.current = pdfDoc;
        const total = pdfDoc.numPages || 1;
        setNumPages(total);
        setCurrentPage((prev) => Math.max(1, Math.min(total, prev)));
      } catch (err) {
        if (!cancelled) {
          setPdfError(
            err instanceof Error
              ? err.message
              : 'Không thể giải mã trang tài liệu PDF lúc này.'
          );
        }
      } finally {
        if (!cancelled) setPdfLoading(false);
      }
    };

    void loadPdf();

    return () => {
      cancelled = true;
      const existing = pdfDocRef.current as { destroy?: () => Promise<void> } | null;
      pdfDocRef.current = null;
      if (existing && typeof existing.destroy === 'function') {
        void existing.destroy().catch(() => undefined);
      }
    };
  }, [isOpen, access.allowed, pdfUrl]);

  // Render active page to canvas with baked-in forensic identity watermark
  useEffect(() => {
    const pdfDoc = pdfDocRef.current as {
      getPage: (n: number) => Promise<{
        getViewport: (opts: { scale: number }) => { width: number; height: number };
        render: (opts: {
          canvasContext: CanvasRenderingContext2D;
          viewport: { width: number; height: number };
          canvas: HTMLCanvasElement;
        }) => { promise: Promise<void>; cancel?: () => void };
      }>;
    } | null;

    const canvas = canvasRef.current;
    if (!isOpen || !access.allowed || !pdfDoc || !canvas || numPages <= 0) return;

    let cancelled = false;
    const renderPage = async () => {
      try {
        if (renderTaskRef.current?.cancel) {
          renderTaskRef.current.cancel();
        }
        const safePage = Math.max(1, Math.min(numPages, currentPage));
        const pdfPage = await pdfDoc.getPage(safePage);
        if (cancelled) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: zoomScale * dpr });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const task = pdfPage.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled) return;

        // Bake diagonal forensic watermark directly into canvas pixels
        ctx.save();
        ctx.fillStyle = 'rgba(11, 37, 69, 0.13)';
        ctx.font = `700 ${Math.max(14, Math.round(16 * dpr))}px "Be Vietnam Pro", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const stamp = `${watermarkText} · ${new Date().toLocaleDateString('vi-VN')}`;
        const stepX = Math.max(320 * dpr, canvas.width / 2.2);
        const stepY = Math.max(220 * dpr, canvas.height / 3.4);
        for (let y = stepY * 0.45; y < canvas.height + stepY; y += stepY) {
          for (let x = stepX * 0.45; x < canvas.width + stepX; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((-24 * Math.PI) / 180);
            ctx.fillText(stamp, 0, 0);
            ctx.restore();
          }
        }
        ctx.restore();
      } catch (err) {
        if (!cancelled && !(err instanceof Error && err.name === 'RenderingCancelledException')) {
          setPdfError('Không thể hiển thị trang tài liệu này.');
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      if (renderTaskRef.current?.cancel) {
        renderTaskRef.current.cancel();
      }
    };
  }, [isOpen, access.allowed, numPages, currentPage, zoomScale, watermarkText]);

  const handleUnlockPlanClick = async (planId: StudyDocPassPlanId) => {
    if (!onUnlockWithCoins || unlockBusyPlan) return;
    setUnlockBusyPlan(planId);
    setUnlockFeedback(null);
    try {
      const res = await onUnlockWithCoins(subject, planId);
      setUnlockFeedback({
        type: res.ok ? 'success' : 'error',
        text: res.message,
      });
    } finally {
      setUnlockBusyPlan(null);
    }
  };

  if (!isOpen || !pdfUrl.trim()) return null;

  return (
    <div
      className="sttl-protected-doc-root fixed inset-0 z-[105] bg-slate-950/85 flex items-center justify-center p-2 sm:p-4 select-none"
      role="dialog"
      aria-modal="true"
      aria-labelledby="study-doc-viewer-title"
      data-testid="study-doc-viewer-modal"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <div
        className={`bg-white w-full max-w-5xl max-h-[92vh] ${
          access.allowed ? 'h-[90vh]' : ''
        } rounded-3xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden`}
      >
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0B2545] via-[#123769] to-[#0B2545] text-white px-4 sm:px-5 py-3.5 flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <SttlMascot variant="guardian" size="xs" animate={false} />
            <div className="min-w-0">
              <h2
                id="study-doc-viewer-title"
                className="font-bold text-sm sm:text-base truncate"
              >
                {title}
                {access.allowed && numPages > 0 ? ` · Trang ${currentPage}/${numPages}` : ''}
              </h2>
              <p className="text-[11px] text-sky-200 flex items-center gap-1.5 truncate">
                <Lock className="w-3 h-3 text-amber-300 shrink-0" aria-hidden="true" />
                {access.allowed
                  ? `Chế độ bảo vệ chống chụp ảnh màn hình STTL · ${access.labelVi}`
                  : `Kho tài liệu chung ${subjectMeta.title} · Bảo vệ bản quyền STTL`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {access.allowed && liveRemainingMs !== null && (
              <span
                className="hidden sm:inline-flex items-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/20 px-2.5 py-1 font-mono text-xs font-bold text-amber-200 tabular-nums"
                title="Thời gian xem tài liệu còn lại"
              >
                <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                Còn {formatDocRemainingTimeVi(liveRemainingMs)}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình xem tài liệu"
              className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* ACCESS GATE (LOCKED STATE) */}
        {!access.allowed ? (
          <div
            className="flex-1 overflow-y-auto p-5 sm:p-7 bg-slate-50/70"
            data-testid="study-doc-access-gate"
          >
            <div className="mx-auto max-w-3xl space-y-6">
              <div className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xs flex flex-col sm:flex-row items-center sm:items-start gap-5">
                <SttlMascot variant="guardian" size="lg" showLabel labelText="STTL Guardian" />
                <div className="space-y-2.5 text-center sm:text-left flex-1">
                  <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-100 border border-amber-200 px-2.5 py-1 text-xs font-bold text-amber-950">
                    <ShieldAlert className="h-3.5 w-3.5 text-amber-700" aria-hidden="true" />
                    <span>
                      {isGuest
                        ? 'Cần đăng nhập để xem Tài liệu bảo vệ'
                        : role === 'teacher'
                        ? 'Tài liệu chung STTL — Mở bằng Xu theo thời gian'
                        : 'Cần mua Khóa học hoặc Mở khóa bằng Xu'}
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-extrabold text-[#0B2545]">
                    {title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {access.labelVi}
                  </p>
                  <ul className="text-xs text-slate-700 space-y-1 pt-1">
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Học sinh đã mua khóa học / vào lớp {subjectMeta.label}:</strong> xem trọn bộ tài liệu miễn phí không giới hạn.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Giáo viên:</strong> tự do xem toàn bộ tài liệu do chính mình tải lên &amp; tài liệu lớp học; tài liệu chung hệ thống mở nhanh bằng Xu theo thời gian.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Lock className="h-3.5 w-3.5 text-amber-600 shrink-0" aria-hidden="true" />
                      <span>
                        Tích hợp <strong>khiên khóa chụp ảnh màn hình</strong> &amp; đóng dấu định danh cá nhân khi đọc.
                      </span>
                    </li>
                  </ul>
                </div>
              </div>

              {isGuest ? (
                <div className="rounded-2xl border border-blue-200 bg-blue-50/80 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="space-y-1 text-center sm:text-left">
                    <p className="text-sm font-bold text-[#0B2545]">
                      Đăng nhập bằng Mã học sinh hoặc tài khoản Giáo viên để mở khóa tài liệu
                    </p>
                    <p className="text-xs text-slate-600">
                      Tài khoản đã mua khóa học sẽ mở trực tiếp, hoặc có thể dùng Xu để mở đọc theo thời gian.
                    </p>
                  </div>
                  {onRequestSignIn && (
                    <button
                      type="button"
                      onClick={() => {
                        onClose();
                        onRequestSignIn();
                      }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-[#0B2545] px-5 text-xs sm:text-sm font-bold text-white hover:bg-blue-900 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <LogIn className="h-4 w-4" aria-hidden="true" />
                      Đăng nhập ngay
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                        Chọn gói Xu mở đọc Tài liệu chung ({subjectMeta.label})
                      </h4>
                      <p className="text-xs text-slate-600">
                        Mở ngay toàn bộ tài liệu chung môn {subjectMeta.label} trong thời hạn đã chọn kèm bảo vệ chống chụp ảnh.
                      </p>
                    </div>
                    <div className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-extrabold text-amber-950">
                      <Coins className="h-4 w-4 text-amber-600" aria-hidden="true" />
                      <span className="tabular-nums">
                        Ví hiện có: {coinBalance.toLocaleString('vi-VN')} Xu
                      </span>
                    </div>
                  </div>

                  {unlockFeedback && (
                    <div
                      role="alert"
                      className={`rounded-xl border px-4 py-3 text-xs sm:text-sm font-semibold ${
                        unlockFeedback.type === 'error'
                          ? 'border-rose-200 bg-rose-50 text-rose-900'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-900'
                      }`}
                    >
                      {unlockFeedback.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    {STUDY_DOC_PASS_PLANS.map((plan) => {
                      const canAfford = coinBalance >= plan.costCoins;
                      const isBusy = unlockBusyPlan === plan.id;
                      return (
                        <div
                          key={plan.id}
                          className={`rounded-2xl border p-4 flex flex-col justify-between gap-4 bg-white ${
                            plan.recommended
                              ? 'border-blue-500 ring-2 ring-blue-500/15 shadow-sm'
                              : 'border-slate-200'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-xs font-extrabold text-blue-700">
                                {plan.durationLabel.toUpperCase()}
                              </span>
                              {plan.recommended && (
                                <span className="rounded-md bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                  Phổ biến
                                </span>
                              )}
                            </div>
                            <h5 className="text-sm font-extrabold text-slate-900">
                              {plan.label}
                            </h5>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {plan.description}
                            </p>
                          </div>

                          <div className="space-y-2.5 pt-2 border-t border-slate-100">
                            <div className="flex items-baseline justify-between">
                              <span className="font-mono text-xl font-extrabold text-[#0B2545] tabular-nums">
                                {plan.costCoins} Xu
                              </span>
                              <span className="text-[11px] font-semibold text-slate-500">
                                / {plan.durationLabel}
                              </span>
                            </div>
                            <button
                              type="button"
                              disabled={Boolean(unlockBusyPlan)}
                              onClick={() => void handleUnlockPlanClick(plan.id)}
                              className={`w-full inline-flex h-10 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
                                canAfford
                                  ? 'bg-[#0B2545] text-white hover:bg-blue-800'
                                  : 'border border-amber-300 bg-amber-50 text-amber-950 hover:bg-amber-100'
                              }`}
                            >
                              {isBusy ? (
                                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                              ) : (
                                <Coins className="h-3.5 w-3.5" aria-hidden="true" />
                              )}
                              {canAfford
                                ? `Mở ngay (${plan.costCoins} Xu)`
                                : `Thiếu ${plan.costCoins - coinBalance} Xu`}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {onOpenStore && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3.5">
                      <p className="text-xs text-slate-600">
                        Muốn xem toàn bộ tài liệu + kho đề không giới hạn? Bạn có thể nạp Xu QR 24/7 hoặc kích hoạt khóa học trọn bộ.
                      </p>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenStore('topup');
                          }}
                          className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-amber-400 px-3.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                        >
                          <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                          Nạp Xu QR
                        </button>
                        {role === 'student' && (
                          <button
                            type="button"
                            onClick={() => {
                              onClose();
                              onOpenStore('courses');
                            }}
                            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 text-xs font-bold text-blue-900 hover:bg-blue-100 transition-colors cursor-pointer"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            Mua khóa học
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          /* PROTECTED ANTI-SCREENSHOT CANVAS VIEWER */
          <>
            {/* Protection Status & Navigation Toolbar */}
            <div className="px-4 py-2 bg-amber-50 border-b border-amber-200 text-amber-950 text-xs flex items-center justify-between gap-3 flex-wrap shrink-0">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
                Khiên chống chụp màn hình đang bật · Cảnh báo vi phạm:{' '}
                <span className="font-mono font-extrabold tabular-nums">
                  {captureAttempts}/{MAX_CAPTURE_WARNINGS}
                </span>
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  aria-label="Trang trước"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-slate-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="px-2 font-mono text-xs font-bold text-slate-900 tabular-nums">
                  {numPages > 0 ? `${currentPage} / ${numPages}` : '...'}
                </span>
                <button
                  type="button"
                  disabled={numPages === 0 || currentPage >= numPages}
                  onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                  aria-label="Trang sau"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-slate-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <span aria-hidden="true" className="mx-1 h-4 w-px bg-amber-300" />
                <button
                  type="button"
                  disabled={zoomScale <= 0.75}
                  onClick={() => setZoomScale((z) => Math.max(0.75, +(z - 0.2).toFixed(2)))}
                  aria-label="Thu nhỏ"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-slate-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomOut className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="font-mono text-[11px] font-bold text-slate-800 tabular-nums w-11 text-center">
                  {Math.round(zoomScale * 100)}%
                </span>
                <button
                  type="button"
                  disabled={zoomScale >= 2.2}
                  onClick={() => setZoomScale((z) => Math.min(2.2, +(z + 0.2).toFixed(2)))}
                  aria-label="Phóng to"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-amber-300 bg-white text-slate-800 hover:bg-amber-100 disabled:opacity-40 cursor-pointer"
                >
                  <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Canvas Stage + Anti-Capture Privacy Curtain */}
            <div className="relative flex-1 bg-slate-200/80 overflow-auto flex justify-center p-4 sm:p-6">
              {pdfLoading && (
                <div className="self-center flex flex-col items-center gap-3 text-slate-700 py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-blue-700" aria-hidden="true" />
                  <p className="text-sm font-semibold">
                    Đang giải mã &amp; đóng dấu bảo mật trang tài liệu STTL...
                  </p>
                </div>
              )}

              {!pdfLoading && pdfError && (
                <div className="self-center max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center space-y-3 shadow-sm">
                  <AlertTriangle className="h-8 w-8 text-rose-600 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-bold text-slate-900">
                    Không thể hiển thị tài liệu PDF
                  </p>
                  <p className="text-xs text-slate-600 leading-relaxed">{pdfError}</p>
                </div>
              )}

              {!pdfLoading && !pdfError && (
                <div
                  className={`relative inline-block bg-white shadow-xl rounded-xl overflow-hidden border border-slate-300 transition-[filter] duration-150 ${
                    privacyShieldReason ? 'blur-2xl opacity-10' : ''
                  }`}
                >
                  <canvas
                    ref={canvasRef}
                    className="block max-w-full h-auto pointer-events-none select-none"
                  />
                  {/* Secondary non-blocking transparent shield overlay */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 flex flex-col justify-between p-6 opacity-[0.12]"
                  >
                    <div className="text-right font-mono text-[11px] font-extrabold text-slate-900">
                      {watermarkText}
                    </div>
                    <div className="text-left font-mono text-[11px] font-extrabold text-slate-900">
                      Bản quyền STTL · Không chụp màn hình
                    </div>
                  </div>
                </div>
              )}

              {/* Instant Opaque Privacy Curtain on Screenshot / Blur / Tab Switch */}
              {privacyShieldReason && (
                <div
                  role="alertdialog"
                  aria-modal="true"
                  data-testid="study-doc-privacy-curtain"
                  className="fixed inset-0 sm:absolute sm:inset-0 z-20 flex items-center justify-center bg-slate-950/95 p-6 text-white"
                >
                  <div className="max-w-md w-full rounded-3xl border border-sky-400/30 bg-[#0B2545] p-6 text-center space-y-4 shadow-2xl">
                    <div className="flex justify-center">
                      <SttlMascot variant="guardian" size="md" animate={false} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 rounded-lg bg-amber-400 px-3 py-1 text-xs font-extrabold text-slate-950">
                      <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đã kích hoạt Khiên khóa chụp màn hình STTL</span>
                    </div>
                    <p className="text-sm text-slate-100 leading-relaxed font-medium">
                      {privacyShieldReason}
                    </p>
                    <p className="text-xs text-sky-200 font-mono tabular-nums">
                      Số lần cảnh báo phiên này: {captureAttempts}/{MAX_CAPTURE_WARNINGS} (Đạt {MAX_CAPTURE_WARNINGS} lần sẽ tự động đóng tài liệu)
                    </p>
                    <button
                      type="button"
                      onClick={() => setPrivacyShieldReason(null)}
                      className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-amber-400 px-4 text-xs sm:text-sm font-extrabold text-slate-950 hover:bg-amber-300 transition-colors cursor-pointer"
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Tôi đã hiểu — Tiếp tục xem tài liệu
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
