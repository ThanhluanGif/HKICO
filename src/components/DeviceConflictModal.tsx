import React from 'react';
import {
  AlertTriangle,
  Laptop,
  LogOut,
  ShieldAlert,
  Smartphone,
  X,
} from 'lucide-react';
import { DeviceConflictState } from '../types/exam';
import { getDeviceSlotLabelVi } from '../utils/deviceSession';

interface DeviceConflictModalProps {
  conflict: DeviceConflictState | null;
  busy?: boolean;
  onCancelKeepExisting: () => void;
  onConfirmTakeOver: () => void;
}

function formatIsoVi(iso: string): string {
  try {
    return new Date(iso).toLocaleString('vi-VN', {
      hour: '2-digit',
      minute: '2-digit',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
}

export const DeviceConflictModal: React.FC<DeviceConflictModalProps> = ({
  conflict,
  busy = false,
  onCancelKeepExisting,
  onConfirmTakeOver,
}) => {
  if (!conflict) return null;

  const isMobile = conflict.slotType === 'mobile_tablet';
  const SlotIcon = isMobile ? Smartphone : Laptop;
  const tierLabel = getDeviceSlotLabelVi(conflict.slotType);

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-conflict-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 text-white px-5 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div>
              <h2 id="device-conflict-title" className="font-bold text-base leading-snug">
                Phát hiện đăng nhập trùng thiết bị
              </h2>
              <p className="text-xs text-amber-100">
                Quy tắc 1 {tierLabel} / tài khoản (giống Zalo)
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={onCancelKeepExisting}
            aria-label="Đóng thông báo thiết bị"
            className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 flex items-center justify-center disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-sm font-semibold text-slate-900 leading-relaxed">
            Tài khoản của bạn đang được đăng nhập trên 1 thiết bị khác cùng nhóm ({tierLabel}).
          </p>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3.5 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center shrink-0">
              <SlotIcon className="w-4 h-4" />
            </div>
            <div className="text-xs text-slate-600 space-y-1 min-w-0">
              <div className="font-bold text-slate-900 truncate">
                {conflict.activeDeviceLabel}
              </div>
              <div>
                Tài khoản: <span className="font-semibold text-slate-800">{conflict.accountLabel}</span>
              </div>
              <div>
                Đăng nhập lúc:{' '}
                <span className="font-medium text-slate-800">
                  {formatIsoVi(conflict.activeSignedInAt)}
                </span>
              </div>
            </div>
          </div>

          <p className="text-xs text-slate-600 leading-relaxed">
            Mỗi tài khoản chỉ được duy trì đồng thời tối đa <strong>1 Điện thoại/Tablet</strong> và{' '}
            <strong>1 Laptop/Máy tính bàn</strong> để bảo vệ tài liệu và tiến độ thi. Nếu tiếp tục, thiết bị kia sẽ tự động đăng xuất.
          </p>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={onCancelKeepExisting}
              className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs sm:text-sm font-semibold transition-colors disabled:opacity-50"
            >
              Giữ thiết bị kia & Hủy
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirmTakeOver}
              className="flex-1 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm transition-colors disabled:opacity-60"
            >
              <LogOut className="w-4 h-4" />
              {busy ? 'Đang chuyển phiên...' : 'Đăng xuất kia & Tiếp tục'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

interface DeviceDisplacedModalProps {
  displacedMessage: string | null;
  onDismiss: () => void;
}

export const DeviceDisplacedModal: React.FC<DeviceDisplacedModalProps> = ({
  displacedMessage,
  onDismiss,
}) => {
  if (!displacedMessage) return null;

  return (
    <div
      className="fixed inset-0 z-[125] bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-displaced-title"
    >
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-rose-200 overflow-hidden">
        <div className="bg-rose-600 text-white px-5 py-4 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <h2 id="device-displaced-title" className="font-bold text-base">
              Phiên đăng nhập đã kết thúc
            </h2>
            <p className="text-xs text-rose-100">
              Tài khoản của bạn vừa đăng nhập trên thiết bị khác
            </p>
          </div>
        </div>
        <div className="p-5 space-y-4">
          <p className="text-sm text-slate-700 leading-relaxed">{displacedMessage}</p>
          <button
            type="button"
            onClick={onDismiss}
            className="w-full px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-bold transition-colors"
          >
            Đã hiểu · Quay lại màn hình đăng nhập
          </button>
        </div>
      </div>
    </div>
  );
};
