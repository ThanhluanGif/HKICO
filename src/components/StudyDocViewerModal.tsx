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
  EMPTY_VIOLATION_STATE,
  formatDocRemainingTimeVi,
  getActiveDocLockoutRemainingMs,
  isPreemptiveCaptureModifier,
  isScreenshotOrCaptureShortcut,
  normalizeViolationState,
  recordStudyDocViolation,
  STUDY_DOC_GUARD_POLICY,
  STUDY_DOC_PASS_PLANS,
  StudyDocAccessDecision,
  StudyDocPassPlanId,
  StudyDocViolationState,
} from '../utils/studyDocAccess';
import { loadStoredPdfBytes } from '../services/knowledgeResourceService';
import { parseFirestorePdfRef } from '../utils/pdfBinaryStorage';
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

const MAX_CAPTURE_WARNINGS = STUDY_DOC_GUARD_POLICY.MAX_VIOLATIONS;

function getGuardStorageKey(identity?: {
  studentCode?: string;
  email?: string;
  displayName?: string;
}): string {
  const seed = (
    identity?.studentCode ||
    identity?.email ||
    identity?.displayName ||
    'guest'
  )
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_');
  return `sttl_doc_guard_v2_${seed || 'guest'}`;
}

function loadViolationState(storageKey: string): StudyDocViolationState {
  if (typeof window === 'undefined') return { ...EMPTY_VIOLATION_STATE };
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return { ...EMPTY_VIOLATION_STATE };
    return normalizeViolationState(JSON.parse(raw) as Partial<StudyDocViolationState>);
  } catch {
    return { ...EMPTY_VIOLATION_STATE };
  }
}

function saveViolationState(storageKey: string, state: StudyDocViolationState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota / iframe restrictions
  }
}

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
  const instantBlackoutRef = useRef<HTMLDivElement | null>(null);
  const pdfDocRef = useRef<unknown>(null);
  const renderTaskRef = useRef<{ cancel?: () => void } | null>(null);
  const [numPages, setNumPages] = useState<number>(0);
  const [currentPage, setCurrentPage] = useState<number>(page && page > 0 ? Math.floor(page) : 1);
  const [zoomScale, setZoomScale] = useState<number>(1.25);
  const [pdfLoading, setPdfLoading] = useState<boolean>(false);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [canvasRenderNonce, setCanvasRenderNonce] = useState<number>(0);

  // Live countdown tick for timed Xu passes & lockout/cooldown timers
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const expiredNotifiedRef = useRef<boolean>(false);

  // Persistent anti-screenshot / anti-capture shield state
  const guardStorageKey = useMemo(
    () => getGuardStorageKey(viewerIdentity),
    [viewerIdentity]
  );
  const [violationState, setViolationState] = useState<StudyDocViolationState>(() =>
    loadViolationState(guardStorageKey)
  );
  const violationStateRef = useRef<StudyDocViolationState>(violationState);
  violationStateRef.current = violationState;

  const [privacyShieldReason, setPrivacyShieldReason] = useState<string | null>(null);
  const privacyShieldReasonRef = useRef<string | null>(privacyShieldReason);
  privacyShieldReasonRef.current = privacyShieldReason;

  const [preemptiveBlackout, setPreemptiveBlackout] = useState<boolean>(false);
  const preemptiveBlackoutRef = useRef<boolean>(false);
  preemptiveBlackoutRef.current = preemptiveBlackout;

  const subjectMeta = SUBJECT_INFO[subject];

  const viewerStudentCode = viewerIdentity?.studentCode?.trim() || 'KHACH-HOC-THU';
  const viewerDisplayName = viewerIdentity?.displayName?.trim() || 'Thành viên STTL';
  const viewerEmail = viewerIdentity?.email?.trim() || 'no-email@sttl.protected';

  const highContrastIdentityLine = useMemo(
    () => `ID: ${viewerStudentCode} · ${viewerEmail}`,
    [viewerStudentCode, viewerEmail]
  );

  const watermarkText = useMemo(
    () => `STTL · ${viewerStudentCode} · ${viewerDisplayName} · ${viewerEmail}`,
    [viewerStudentCode, viewerDisplayName, viewerEmail]
  );

  const liveRemainingMs = useMemo(() => {
    if (!access.expiresAt) return null;
    const exp = Date.parse(access.expiresAt);
    if (!Number.isFinite(exp)) return null;
    return Math.max(0, exp - nowMs);
  }, [access.expiresAt, nowMs]);

  const lockoutRemainingMs = useMemo(
    () => getActiveDocLockoutRemainingMs(violationState, nowMs),
    [violationState, nowMs]
  );
  const isLockedOut = lockoutRemainingMs > 0;
  const captureAttempts = violationState.count;
  const isViewerObscured = Boolean(privacyShieldReason || preemptiveBlackout || isLockedOut);

  // Synchronously wipe canvas pixels & show opaque DOM blackout BEFORE React re-renders
  const wipeCanvasAndBlackoutNow = useCallback(() => {
    if (renderTaskRef.current?.cancel) {
      try {
        renderTaskRef.current.cancel();
      } catch {
        // Ignore cancellation errors
      }
      renderTaskRef.current = null;
    }
    const canvas = canvasRef.current;
    if (canvas && canvas.width > 0 && canvas.height > 0) {
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.save();
        ctx.fillStyle = '#071730';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.restore();
      }
      canvas.style.visibility = 'hidden';
    }
    if (instantBlackoutRef.current) {
      instantBlackoutRef.current.style.display = 'flex';
    }
  }, []);

  const restoreCanvasVisibility = useCallback(() => {
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.style.visibility = 'visible';
    }
    if (instantBlackoutRef.current) {
      instantBlackoutRef.current.style.display = 'none';
    }
    setCanvasRenderNonce((n) => n + 1);
  }, []);

  // Reset modal navigation state on open / document change, while PRESERVING persisted violations & active lock
  useEffect(() => {
    if (!isOpen) return;
    const freshNow = Date.now();
    const persisted = loadViolationState(guardStorageKey);
    violationStateRef.current = persisted;
    setViolationState(persisted);
    setCurrentPage(page && page > 0 ? Math.floor(page) : 1);
    setZoomScale(1.25);
    setUnlockFeedback(null);
    setPrivacyShieldReason(null);
    setPreemptiveBlackout(false);
    expiredNotifiedRef.current = false;
    setNowMs(freshNow);
    setCanvasRenderNonce((n) => n + 1);
  }, [isOpen, pdfUrl, page, guardStorageKey]);

  // Live tick whenever timed pass or temporary security lockout is active
  useEffect(() => {
    if (!isOpen || !access.allowed) return;
    const needsTick = Boolean(access.expiresAt) || isLockedOut;
    if (!needsTick) return;
    const timer = window.setInterval(() => {
      const now = Date.now();
      setNowMs(now);
      if (violationStateRef.current.lockedUntilMs && violationStateRef.current.lockedUntilMs <= now) {
        const cleared = normalizeViolationState(violationStateRef.current, now);
        violationStateRef.current = cleared;
        saveViolationState(guardStorageKey, cleared);
        setViolationState(cleared);
        setPrivacyShieldReason(null);
        setPreemptiveBlackout(false);
        restoreCanvasVisibility();
      }
    }, 500);
    return () => window.clearInterval(timer);
  }, [isOpen, access.allowed, access.expiresAt, isLockedOut, guardStorageKey, restoreCanvasVisibility]);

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
      // 1. Wipe canvas pixels synchronously before any OS compositor snapshot completes
      wipeCanvasAndBlackoutNow();
      setPreemptiveBlackout(false);
      setPrivacyShieldReason(reason);

      if (!countAsViolation) return;

      const now = Date.now();
      const recorded = recordStudyDocViolation({
        prevState: violationStateRef.current,
        reason,
        nowMs: now,
      });

      violationStateRef.current = recorded.nextState;
      saveViolationState(guardStorageKey, recorded.nextState);
      setViolationState(recorded.nextState);
      setNowMs(now);

      if (!recorded.debounced) {
        onSecurityIncident?.({
          reason: `${reason} (Vi phạm ${recorded.nextState.count}/${MAX_CAPTURE_WARNINGS} · Tạm khóa ${formatDocRemainingTimeVi(recorded.lockDurationMs)}).`,
          closedViewer: false,
        });
      }
    },
    [guardStorageKey, onSecurityIncident, wipeCanvasAndBlackoutNow]
  );

  const handleSuperadminResetLockout = useCallback(() => {
    const clean = { ...EMPTY_VIOLATION_STATE };
    violationStateRef.current = clean;
    saveViolationState(guardStorageKey, clean);
    setViolationState(clean);
    setPrivacyShieldReason(null);
    setPreemptiveBlackout(false);
    restoreCanvasVisibility();
  }, [guardStorageKey, restoreCanvasVisibility]);

  // Body print shield + zero-lag synchronous anti-screenshot / blur / visibility / copy guards
  useEffect(() => {
    if (!isOpen || !access.allowed || isLockedOut) return;
    document.body.classList.add('sttl-doc-shield-active');

    const overwriteClipboardWarning = () => {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        void navigator.clipboard
          .writeText(
            'Tài liệu STTL được bảo vệ bản quyền — Không cho phép sao chép hoặc chụp màn hình.'
          )
          .catch(() => undefined);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (isScreenshotOrCaptureShortcut(e)) {
        e.preventDefault();
        e.stopPropagation();
        wipeCanvasAndBlackoutNow();
        overwriteClipboardWarning();
        triggerPrivacyShield(
          'Phát hiện tổ hợp phím chụp màn hình, in ấn, DevTools hoặc sao chép tài liệu. Nội dung trang đã bị xóa trắng khỏi bộ nhớ hiển thị ngay lập tức.',
          true
        );
        return;
      }

      // Pre-emptive zero-lag blackout the instant Cmd/Win/Ctrl+Shift is pressed (BEFORE OS takes screenshot)
      if (isPreemptiveCaptureModifier(e)) {
        wipeCanvasAndBlackoutNow();
        setPreemptiveBlackout(true);
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'PrintScreen' || e.code === 'PrintScreen') {
        e.preventDefault();
        wipeCanvasAndBlackoutNow();
        overwriteClipboardWarning();
        triggerPrivacyShield(
          'Phát hiện phím PrintScreen (Chụp màn hình). Bộ nhớ hình ảnh tài liệu đã bị xóa trắng để bảo vệ bản quyền STTL.',
          true
        );
        return;
      }

      // If user released modifier keys without completing a screenshot or losing focus, restore canvas cleanly
      if (
        preemptiveBlackoutRef.current &&
        !privacyShieldReasonRef.current &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey
      ) {
        setPreemptiveBlackout(false);
        restoreCanvasVisibility();
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        wipeCanvasAndBlackoutNow();
        triggerPrivacyShield(
          'Phát hiện rời khỏi tab tài liệu hoặc mở công cụ chụp/quay màn hình ngoài. Nội dung tài liệu đã bị xóa khỏi màn hình và ghi nhận cảnh báo.',
          true
        );
      }
    };

    const handleWindowBlur = () => {
      wipeCanvasAndBlackoutNow();
      triggerPrivacyShield(
        'Cửa sổ trình duyệt mất tiêu điểm (phát hiện mở Snipping Tool / công cụ chụp ảnh ngoài hoặc chuyển ứng dụng). Trang tài liệu đã bị xóa trắng tức thời.',
        true
      );
    };

    const handlePageHide = () => {
      wipeCanvasAndBlackoutNow();
    };

    const handleBeforePrint = (e: Event) => {
      e.preventDefault();
      wipeCanvasAndBlackoutNow();
      triggerPrivacyShield(
        'Chức năng in ấn và xuất PDF đã bị vô hiệu hóa đối với tài liệu bản quyền STTL.',
        true
      );
    };

    const handleCopyOrCut = (e: ClipboardEvent) => {
      e.preventDefault();
      wipeCanvasAndBlackoutNow();
      overwriteClipboardWarning();
      triggerPrivacyShield(
        'Không thể sao chép nội dung từ tài liệu bảo vệ bản quyền STTL.',
        true
      );
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('keyup', handleKeyUp, { capture: true });
    window.addEventListener('blur', handleWindowBlur);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeprint', handleBeforePrint);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    document.addEventListener('copy', handleCopyOrCut);
    document.addEventListener('cut', handleCopyOrCut);

    return () => {
      document.body.classList.remove('sttl-doc-shield-active');
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('keyup', handleKeyUp, { capture: true });
      window.removeEventListener('blur', handleWindowBlur);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeprint', handleBeforePrint);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      document.removeEventListener('copy', handleCopyOrCut);
      document.removeEventListener('cut', handleCopyOrCut);
    };
  }, [
    isOpen,
    access.allowed,
    isLockedOut,
    triggerPrivacyShield,
    wipeCanvasAndBlackoutNow,
    restoreCanvasVisibility,
  ]);

  // Load PDF via pdfjs-dist into memory for protected canvas rendering
  useEffect(() => {
    if (!isOpen || !access.allowed || isLockedOut || !pdfUrl.trim()) return;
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

        let pdfBytes: Uint8Array;
        const firestoreResourceId = parseFirestorePdfRef(pdfUrl);
        if (firestoreResourceId) {
          const loaded = await loadStoredPdfBytes(firestoreResourceId);
          if (!loaded.ok) {
            throw new Error(loaded.errorVi);
          }
          pdfBytes = loaded.bytes;
        } else {
          const resp = await fetch(pdfUrl.trim());
          if (!resp.ok) {
            throw new Error(`Không tải được tài liệu (HTTP ${resp.status}).`);
          }
          const buffer = await resp.arrayBuffer();
          pdfBytes = new Uint8Array(buffer);
        }
        const loadingTask = pdfjsLib.getDocument({ data: pdfBytes });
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
  }, [isOpen, access.allowed, isLockedOut, pdfUrl]);

  // Render active page to canvas with baked-in dense forensic identity + live timestamp watermark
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
    if (
      !isOpen ||
      !access.allowed ||
      isViewerObscured ||
      !pdfDoc ||
      !canvas ||
      numPages <= 0
    ) {
      return;
    }

    let cancelled = false;
    const renderPage = async () => {
      try {
        if (renderTaskRef.current?.cancel) {
          renderTaskRef.current.cancel();
        }
        const safePage = Math.max(1, Math.min(numPages, currentPage));
        const pdfPage = await pdfDoc.getPage(safePage);
        if (cancelled || privacyShieldReasonRef.current || preemptiveBlackoutRef.current) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = pdfPage.getViewport({ scale: zoomScale * dpr });
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        canvas.style.width = `${Math.round(viewport.width / dpr)}px`;
        canvas.style.height = `${Math.round(viewport.height / dpr)}px`;
        canvas.style.visibility = 'visible';

        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const task = pdfPage.render({
          canvasContext: ctx,
          viewport,
          canvas,
        });
        renderTaskRef.current = task;
        await task.promise;
        if (cancelled || privacyShieldReasonRef.current || preemptiveBlackoutRef.current) {
          wipeCanvasAndBlackoutNow();
          return;
        }

        // Bake high-contrast dual-stroke forensic watermark (ID + Email + live timestamp) directly into canvas pixels
        ctx.save();
        const nowStamp = new Date().toLocaleString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
        });
        const stamp = `${highContrastIdentityLine} · ${nowStamp}`;
        ctx.font = `800 ${Math.max(13, Math.round(14 * dpr))}px "JetBrains Mono", "Be Vietnam Pro", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.lineWidth = Math.max(2, 2.5 * dpr);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
        ctx.fillStyle = 'rgba(7, 23, 48, 0.24)';
        const stepX = Math.max(260 * dpr, canvas.width / 2.4);
        const stepY = Math.max(165 * dpr, canvas.height / 4.2);
        let rowIdx = 0;
        for (let y = stepY * 0.35; y < canvas.height + stepY; y += stepY) {
          const offsetX = rowIdx % 2 === 1 ? stepX * 0.45 : 0;
          for (let x = -stepX * 0.2 + offsetX; x < canvas.width + stepX; x += stepX) {
            ctx.save();
            ctx.translate(x, y);
            ctx.rotate((-24 * Math.PI) / 180);
            ctx.strokeText(stamp, 0, 0);
            ctx.fillText(stamp, 0, 0);
            ctx.restore();
          }
          rowIdx += 1;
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
  }, [
    isOpen,
    access.allowed,
    isViewerObscured,
    numPages,
    currentPage,
    zoomScale,
    highContrastIdentityLine,
    watermarkText,
    canvasRenderNonce,
    wipeCanvasAndBlackoutNow,
  ]);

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
      onContextMenu={(e) => {
        e.preventDefault();
        if (access.allowed && !isLockedOut) {
          triggerPrivacyShield(
            'Đã chặn thao tác chuột phải để ngăn lưu hình ảnh trang tài liệu STTL.',
            true
          );
        }
      }}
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
                        <strong>Giáo viên:</strong> được xem trọn bộ giáo trình và kho tài liệu giảng dạy cho lớp học.
                      </span>
                    </li>
                    <li className="flex items-center gap-2">
                      <ShieldCheck className="h-3.5 w-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                      <span>
                        <strong>Học sinh đã mua khóa học / vào lớp {subjectMeta.label}:</strong> mở xem trọn bộ tài liệu miễn phí không giới hạn.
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

            {/* Canvas Stage + Zero-Lag Anti-Capture Privacy Curtain & Lockout Screen */}
            <div className="relative flex-1 bg-slate-200/80 overflow-auto flex justify-center p-4 sm:p-6">
              {/* Synchronous DOM-controlled instant blackout overlay (shown at 0ms before React paints) */}
              <div
                ref={instantBlackoutRef}
                aria-hidden="true"
                className={`${
                  isViewerObscured ? 'flex' : 'hidden'
                } fixed inset-0 sm:absolute sm:inset-0 z-10 items-center justify-center bg-[#071730] text-white`}
              >
                <div className="text-center space-y-2 px-6">
                  <EyeOff className="h-8 w-8 text-amber-400 mx-auto" aria-hidden="true" />
                  <p className="text-sm font-extrabold tracking-wide text-amber-300">
                    STTL GUARDIAN · ĐÃ XÓA TRẮNG KHUNG HÌNH BẢO VỆ
                  </p>
                  <p className="font-mono text-xs text-slate-300">{watermarkText}</p>
                </div>
              </div>

              {isLockedOut ? (
                <div
                  role="alertdialog"
                  aria-modal="true"
                  aria-labelledby="security-policy-violation-title"
                  data-testid="security-policy-violation-modal"
                  className="relative z-30 self-center max-w-lg w-full rounded-3xl border-2 border-rose-500/60 bg-[#0B2545] p-6 sm:p-7 text-center space-y-4 shadow-2xl text-white"
                >
                  <div className="flex justify-center">
                    <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/20 border border-rose-400/40 text-rose-300">
                      <ShieldAlert className="h-8 w-8" aria-hidden="true" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="font-mono text-[11px] font-extrabold tracking-wider text-rose-300 uppercase">
                      Security Policy Violation · Khóa tạm thời tức thì
                    </p>
                    <h3
                      id="security-policy-violation-title"
                      className="text-lg sm:text-xl font-extrabold text-white"
                    >
                      Vi phạm Chính sách Bảo mật Tài liệu
                    </h3>
                  </div>
                  <p className="text-sm text-slate-100 leading-relaxed">
                    {violationState.lastReason ||
                      privacyShieldReason ||
                      'Phát hiện hành vi chụp màn hình, sao chép hoặc rời khỏi cửa sổ tài liệu trái phép. Trình xem đã bị khóa tạm thời ngay lập tức.'}
                  </p>
                  <div className="rounded-2xl border border-white/15 bg-slate-950/55 px-4 py-3 text-left space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">Tài khoản ghi nhận:</span>
                      <span className="font-mono font-bold text-amber-300 truncate">
                        {highContrastIdentityLine}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-300">Số lần vi phạm:</span>
                      <span className="font-mono font-extrabold text-rose-300 tabular-nums">
                        Lần {captureAttempts}/{MAX_CAPTURE_WARNINGS} (Lần 1: 1 phút · Lần 2: 5 phút · Lần 3: 15 phút)
                      </span>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-rose-400/30 bg-rose-500/15 px-4 py-3">
                    <p className="text-[11px] font-semibold text-rose-200">
                      Trình xem tài liệu đang bị khóa — Tự động mở lại sau
                    </p>
                    <p className="font-mono text-2xl font-extrabold text-amber-300 tabular-nums mt-0.5">
                      {formatDocRemainingTimeVi(lockoutRemainingMs)}
                    </p>
                  </div>
                  <div className="flex flex-col gap-2 pt-1">
                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-white/15 px-4 text-xs sm:text-sm font-bold text-white hover:bg-white/25 transition-colors cursor-pointer"
                    >
                      Đóng trình xem tài liệu
                    </button>
                    {role === 'superadmin' && (
                      <button
                        type="button"
                        onClick={handleSuperadminResetLockout}
                        className="w-full inline-flex h-9 items-center justify-center gap-1.5 rounded-xl border border-amber-300/40 bg-amber-400/15 px-4 text-xs font-bold text-amber-200 hover:bg-amber-400/25 transition-colors cursor-pointer"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Đặt lại bộ đếm &amp; mở khóa ngay (Superadmin)
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                <>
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
                      className={`relative inline-block bg-white shadow-xl rounded-xl overflow-hidden border border-slate-300 ${
                        isViewerObscured ? 'invisible' : ''
                      }`}
                    >
                      <canvas
                        ref={canvasRef}
                        className="block max-w-full h-auto pointer-events-none select-none"
                      />

                      {/* High-Contrast Forensic Visual Watermark Layer (Student ID + Email) */}
                      <div
                        aria-hidden="true"
                        data-testid="study-doc-high-contrast-watermark"
                        className="pointer-events-none select-none absolute inset-0 z-[5] overflow-hidden"
                      >
                        <svg className="h-full w-full" xmlns="http://www.w3.org/2000/svg">
                          <defs>
                            <pattern
                              id="sttl-hc-watermark-grid"
                              width="340"
                              height="190"
                              patternUnits="userSpaceOnUse"
                              patternTransform="rotate(-24)"
                            >
                              <text
                                x="170"
                                y="70"
                                textAnchor="middle"
                                fontFamily="JetBrains Mono, ui-monospace, monospace"
                                fontSize="13"
                                fontWeight="800"
                                fill="#071730"
                                fillOpacity="0.34"
                                stroke="#FFFFFF"
                                strokeOpacity="0.78"
                                strokeWidth="3.5"
                                paintOrder="stroke"
                              >
                                {highContrastIdentityLine}
                              </text>
                              <text
                                x="170"
                                y="92"
                                textAnchor="middle"
                                fontFamily="Be Vietnam Pro, sans-serif"
                                fontSize="10.5"
                                fontWeight="700"
                                fill="#B45309"
                                fillOpacity="0.34"
                                stroke="#FFFFFF"
                                strokeOpacity="0.72"
                                strokeWidth="2.5"
                                paintOrder="stroke"
                              >
                                STTL PROTECTED · DO NOT CAPTURE OR SHARE
                              </text>
                            </pattern>
                          </defs>
                          <rect width="100%" height="100%" fill="url(#sttl-hc-watermark-grid)" />
                        </svg>

                        {/* High-contrast corner forensic bands */}
                        <div className="absolute top-3 right-3 rounded-lg bg-[#071730]/80 border border-white/30 px-2.5 py-1 font-mono text-[11px] font-extrabold text-amber-300 shadow-xs">
                          {highContrastIdentityLine}
                        </div>
                        <div className="absolute bottom-3 left-3 rounded-lg bg-[#071730]/80 border border-white/30 px-2.5 py-1 font-mono text-[11px] font-extrabold text-white shadow-xs">
                          {highContrastIdentityLine} · STTL GUARDIAN
                        </div>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
