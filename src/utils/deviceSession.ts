import { DeviceSessionSlot, DeviceSlotType } from '../types/exam';

const DEVICE_ID_STORAGE_KEY = 'hkico_device_id_v1';

export function classifyDeviceTier(
  userAgent?: string,
  maxTouchPoints?: number,
  screenWidth?: number
): DeviceSlotType {
  const ua = (
    userAgent ??
    (typeof navigator !== 'undefined' ? navigator.userAgent : '')
  ).toLowerCase();

  const touch =
    typeof maxTouchPoints === 'number'
      ? maxTouchPoints
      : typeof navigator !== 'undefined'
        ? navigator.maxTouchPoints ?? 0
        : 0;

  if (
    /iphone|ipad|ipod|android|mobile|tablet|silk|kindle|playbook|bb10|windows phone/.test(
      ua
    )
  ) {
    return 'mobile_tablet';
  }

  // iPadOS Safari reports Macintosh with multi-touch points
  if (ua.includes('macintosh') && touch > 1) {
    return 'mobile_tablet';
  }

  if (typeof screenWidth === 'number' && screenWidth > 0 && screenWidth <= 900 && touch > 0) {
    return 'mobile_tablet';
  }

  return 'desktop';
}

export function getDeviceSlotLabelVi(slotType: DeviceSlotType): string {
  return slotType === 'mobile_tablet'
    ? 'Điện thoại / Tablet'
    : 'Laptop / Máy tính bàn';
}

export function buildLocalDeviceInfo(
  userAgent?: string,
  maxTouchPoints?: number,
  screenWidth?: number
): {
  slotType: DeviceSlotType;
  deviceLabel: string;
  platformLabel: string;
} {
  const ua =
    userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const lower = ua.toLowerCase();
  const slotType = classifyDeviceTier(ua, maxTouchPoints, screenWidth);

  let os = 'Thiết bị không xác định';
  if (lower.includes('iphone')) os = 'iPhone';
  else if (lower.includes('ipad') || (lower.includes('macintosh') && (maxTouchPoints ?? (typeof navigator !== 'undefined' ? navigator.maxTouchPoints : 0)) > 1)) os = 'iPad';
  else if (lower.includes('android')) os = slotType === 'mobile_tablet' ? 'Android Mobile/Tablet' : 'Android';
  else if (lower.includes('windows')) os = 'Windows PC/Laptop';
  else if (lower.includes('macintosh') || lower.includes('mac os')) os = 'MacBook / macOS';
  else if (lower.includes('linux')) os = 'Linux PC';

  let browser = 'Trình duyệt Web';
  if (lower.includes('edg/')) browser = 'Microsoft Edge';
  else if (lower.includes('chrome/') && !lower.includes('chromium')) browser = 'Google Chrome';
  else if (lower.includes('safari/') && !lower.includes('chrome')) browser = 'Safari';
  else if (lower.includes('firefox/')) browser = 'Mozilla Firefox';

  return {
    slotType,
    platformLabel: os,
    deviceLabel: `${os} · ${browser}`.slice(0, 120),
  };
}

export function generateSessionNonce(): string {
  const cryptoObj = typeof globalThis !== 'undefined' ? globalThis.crypto : undefined;
  if (cryptoObj && typeof cryptoObj.getRandomValues === 'function') {
    const bytes = new Uint8Array(12);
    cryptoObj.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateLocalDeviceId(): string {
  if (typeof window === 'undefined') {
    return `dev_srv_${generateSessionNonce()}`;
  }
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const next = `dev_${generateSessionNonce()}`;
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, next);
    return next;
  } catch {
    return `dev_${generateSessionNonce()}`;
  }
}

export function evaluateDeviceSlotConflict(params: {
  existingSlot: Pick<DeviceSessionSlot, 'deviceId' | 'sessionNonce' | 'deviceLabel' | 'signedInAt'> | null;
  localDeviceId: string;
}):
  | { status: 'clear' }
  | { status: 'conflict'; activeDeviceLabel: string; activeSignedInAt: string } {
  const { existingSlot, localDeviceId } = params;
  if (!existingSlot || !existingSlot.deviceId) {
    return { status: 'clear' };
  }
  if (existingSlot.deviceId === localDeviceId) {
    return { status: 'clear' };
  }
  return {
    status: 'conflict',
    activeDeviceLabel: existingSlot.deviceLabel || 'Thiết bị khác',
    activeSignedInAt: existingSlot.signedInAt || new Date().toISOString(),
  };
}

export function isDisplacedByRemoteSlot(params: {
  remoteSlot: Pick<DeviceSessionSlot, 'deviceId' | 'sessionNonce'> | null;
  localDeviceId: string;
  localSessionNonce: string;
  hasClaimed: boolean;
}): boolean {
  if (!params.hasClaimed) return false;
  if (!params.remoteSlot) return true;
  return (
    params.remoteSlot.deviceId !== params.localDeviceId ||
    params.remoteSlot.sessionNonce !== params.localSessionNonce
  );
}
