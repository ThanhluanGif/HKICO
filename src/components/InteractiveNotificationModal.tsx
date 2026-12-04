import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BookLock,
  CheckCircle2,
  Coins,
  CreditCard,
  Info,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import type { AppNotificationItem, AppNotificationKind } from '../types/exam';
import { SttlMascot } from './SttlMascot';

interface InteractiveNotificationModalProps {
  queue: AppNotificationItem[];
  onDismissCurrent: (id: string) => void;
}

const KIND_STYLES: Record<
  AppNotificationKind,
  {
    badgeLabel: string;
    headerGradient: string;
    badgeClass: string;
    icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
    defaultMascot: 'buddy' | 'guardian';
  }
> = {
  coin: {
    badgeLabel: 'Thưởng Xu STTL',
    headerGradient: 'from-[#0B2545] via-[#133b6e] to-[#0284C7]',
    badgeClass: 'bg-amber-400 text-slate-950',
    icon: Coins,
    defaultMascot: 'buddy',
  },
  payment: {
    badgeLabel: 'Thanh toán & Ví Xu',
    headerGradient: 'from-[#0B2545] via-emerald-900 to-teal-800',
    badgeClass: 'bg-emerald-300 text-emerald-950',
    icon: CreditCard,
    defaultMascot: 'buddy',
  },
  reminder: {
    badgeLabel: 'Nhắc lịch ôn thi',
    headerGradient: 'from-[#0B2545] via-blue-900 to-indigo-800',
    badgeClass: 'bg-sky-300 text-slate-950',
    icon: Bell,
    defaultMascot: 'buddy',
  },
  document: {
    badgeLabel: 'Bảo vệ tài liệu STTL',
    headerGradient: 'from-[#0B2545] via-slate-900 to-sky-900',
    badgeClass: 'bg-amber-300 text-slate-950',
    icon: BookLock,
    defaultMascot: 'guardian',
  },
  ai_audit: {
    badgeLabel: 'AI Kiểm định tài liệu',
    headerGradient: 'from-[#0B2545] via-indigo-950 to-sky-900',
    badgeClass: 'bg-cyan-300 text-slate-950',
    icon: ShieldCheck,
    defaultMascot: 'guardian',
  },
  warning: {
    badgeLabel: 'Cảnh báo hệ thống',
    headerGradient: 'from-slate-900 via-amber-950 to-slate-900',
    badgeClass: 'bg-amber-400 text-slate-950',
    icon: AlertTriangle,
    defaultMascot: 'guardian',
  },
  info: {
    badgeLabel: 'Thông báo STTL',
    headerGradient: 'from-[#0B2545] via-blue-950 to-[#0B2545]',
    badgeClass: 'bg-blue-200 text-blue-950',
    icon: Info,
    defaultMascot: 'buddy',
  },
};

/**
 * Mandatory-interaction notification dialog window.
 * Unlike passive toast banners, this window remains visible until the user
 * explicitly interacts with one of the action buttons (backdrop clicks and
 * passive timeouts never dismiss it).
 */
export const InteractiveNotificationModal: React.FC<
  InteractiveNotificationModalProps
> = ({ queue, onDismissCurrent }) => {
  const current = queue[0] ?? null;
  const [nudgeVisible, setNudgeVisible] = useState(false);

  useEffect(() => {
    setNudgeVisible(false);
  }, [current?.id]);

  // Prevent accidental Escape key dismissal — nudge user to click a button
  useEffect(() => {
    if (!current) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        setNudgeVisible(true);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [current]);

  if (!current) return null;

  const meta = KIND_STYLES[current.kind] ?? KIND_STYLES.info;
  const KindIcon = meta.icon;
  const mascotVariant = current.mascotVariant ?? meta.defaultMascot;

  const handlePrimaryClick = () => {
    const action = current.primaryAction;
    onDismissCurrent(current.id);
    action?.onClick();
  };

  const handleSecondaryClick = () => {
    const action = current.secondaryAction;
    onDismissCurrent(current.id);
    action?.onClick();
  };

  const handleAcknowledgeClick = () => {
    onDismissCurrent(current.id);
  };

  return (
    <div
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sttl-interactive-notif-title"
      aria-describedby="sttl-interactive-notif-desc"
      data-testid="sttl-interactive-notification-modal"
      onClick={() => setNudgeVisible(true)}
      className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/75 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg overflow-hidden rounded-3xl border border-slate-200/90 bg-white shadow-[0_24px_60px_-14px_rgba(11,37,69,0.45)] animate-view-fade-in"
      >
        {/* Top Brand Header with STTL Mascot */}
        <div
          className={`relative bg-gradient-to-r ${meta.headerGradient} px-5 sm:px-6 pt-5 pb-5 text-white`}
        >
          <div className="flex items-start gap-4">
            <SttlMascot
              variant={mascotVariant}
              size="md"
              animate
              className="shrink-0"
            />
            <div className="min-w-0 flex-1 space-y-2 pt-0.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-0.5 text-[11px] font-extrabold ${meta.badgeClass}`}
                >
                  <KindIcon className="h-3.5 w-3.5 shrink-0" aria-hidden={true} />
                  <span>{meta.badgeLabel}</span>
                </span>
                {queue.length > 1 && (
                  <span className="rounded-lg bg-white/15 border border-white/20 px-2 py-0.5 font-mono text-[11px] font-bold text-white tabular-nums">
                    1 / {queue.length} thông báo
                  </span>
                )}
              </div>
              <h2
                id="sttl-interactive-notif-title"
                className="text-base sm:text-lg font-extrabold leading-snug text-white"
              >
                {current.title}
              </h2>
            </div>
          </div>
        </div>

        {/* Message Body */}
        <div className="p-5 sm:p-6 space-y-4">
          <p
            id="sttl-interactive-notif-desc"
            className="text-sm text-slate-800 leading-relaxed font-medium"
          >
            {current.message}
          </p>

          {current.detail && (
            <div className="rounded-2xl border border-slate-200 bg-slate-50/90 px-4 py-3 text-xs text-slate-700 leading-relaxed">
              {current.detail}
            </div>
          )}

          {nudgeVisible && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-950"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-700 shrink-0" aria-hidden="true" />
              <span>
                Vui lòng chọn một nút tương tác bên dưới để xác nhận thông báo này.
              </span>
            </div>
          )}

          {/* Mandatory Interactive Footer Actions */}
          <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2.5 pt-2 border-t border-slate-100">
            {current.secondaryAction && (
              <button
                type="button"
                onClick={handleSecondaryClick}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                {current.secondaryAction.label}
              </button>
            )}

            {current.primaryAction ? (
              <>
                <button
                  type="button"
                  onClick={handleAcknowledgeClick}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 text-xs sm:text-sm font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  {current.acknowledgeLabel ?? 'Đã hiểu'}
                </button>
                <button
                  type="button"
                  onClick={handlePrimaryClick}
                  className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2545] to-blue-700 px-5 text-xs sm:text-sm font-bold text-white shadow-sm hover:from-blue-900 hover:to-blue-800 transition-colors cursor-pointer"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{current.primaryAction.label}</span>
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleAcknowledgeClick}
                data-testid="sttl-interactive-notif-ack"
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#0B2545] to-blue-700 px-5 text-xs sm:text-sm font-bold text-white shadow-sm hover:from-blue-900 hover:to-blue-800 transition-colors cursor-pointer"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{current.acknowledgeLabel ?? 'Đã hiểu & Xác nhận'}</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
