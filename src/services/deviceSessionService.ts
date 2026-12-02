import {
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../firebase';
import { DeviceSessionSlot, DeviceSlotType } from '../types/exam';
import {
  buildLocalDeviceInfo,
  evaluateDeviceSlotConflict,
  generateSessionNonce,
  getOrCreateLocalDeviceId,
  isDisplacedByRemoteSlot,
} from '../utils/deviceSession';

function timestampToIso(value: unknown): string {
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (typeof value === 'string' && value.trim()) return value;
  return new Date().toISOString();
}

function mapDeviceSessionSlot(data: Record<string, unknown>, slotType: DeviceSlotType): DeviceSessionSlot {
  return {
    slotType:
      data.slotType === 'mobile_tablet' || data.slotType === 'desktop'
        ? data.slotType
        : slotType,
    accountId: String(data.accountId ?? ''),
    deviceId: String(data.deviceId ?? ''),
    sessionNonce: String(data.sessionNonce ?? ''),
    deviceLabel: String(data.deviceLabel ?? 'Thiết bị khác'),
    platformLabel: String(data.platformLabel ?? 'Web'),
    signedInAt: typeof data.signedInAt === 'string' ? data.signedInAt : timestampToIso(data.updatedAt),
    updatedAt: timestampToIso(data.updatedAt ?? data.signedInAt),
  };
}

export async function checkDeviceSlotBeforeEnter(params: {
  profileId: string;
  slotType: DeviceSlotType;
  localDeviceId: string;
}): Promise<
  | { status: 'clear' }
  | { status: 'conflict'; activeDeviceLabel: string; activeSignedInAt: string }
> {
  try {
    const snap = await getDoc(
      doc(db, 'users', params.profileId, 'device_slots', params.slotType)
    );
    if (!snap.exists()) {
      return { status: 'clear' };
    }
    const slot = mapDeviceSessionSlot(
      snap.data() as Record<string, unknown>,
      params.slotType
    );
    return evaluateDeviceSlotConflict({
      existingSlot: slot,
      localDeviceId: params.localDeviceId,
    });
  } catch (error) {
    console.warn('checkDeviceSlotBeforeEnter warning:', error);
    return { status: 'clear' };
  }
}

export async function claimDeviceSlot(params: {
  profileId: string;
  accountId: string;
  slotType?: DeviceSlotType;
  deviceId?: string;
  sessionNonce?: string;
}): Promise<{
  slotType: DeviceSlotType;
  deviceId: string;
  sessionNonce: string;
  deviceLabel: string;
}> {
  const localInfo = buildLocalDeviceInfo();
  const slotType = params.slotType ?? localInfo.slotType;
  const deviceId = params.deviceId ?? getOrCreateLocalDeviceId();
  const sessionNonce = params.sessionNonce ?? generateSessionNonce();

  await setDoc(doc(db, 'users', params.profileId, 'device_slots', slotType), {
    slotType,
    accountId: params.accountId,
    deviceId,
    sessionNonce,
    deviceLabel: localInfo.deviceLabel,
    platformLabel: localInfo.platformLabel,
    signedInAt: new Date().toISOString(),
    updatedAt: serverTimestamp(),
  });

  return {
    slotType,
    deviceId,
    sessionNonce,
    deviceLabel: localInfo.deviceLabel,
  };
}

export async function releaseDeviceSlotIfOwned(params: {
  profileId: string;
  slotType: DeviceSlotType;
  deviceId: string;
}): Promise<void> {
  if (!params.profileId || !params.deviceId) return;
  try {
    const slotRef = doc(db, 'users', params.profileId, 'device_slots', params.slotType);
    const snap = await getDoc(slotRef);
    if (!snap.exists()) return;
    const data = snap.data() as Record<string, unknown>;
    if (String(data.deviceId ?? '') === params.deviceId) {
      await deleteDoc(slotRef);
    }
  } catch {
    // Best-effort cleanup on sign out
  }
}

export function subscribeDeviceSlotWatcher(params: {
  profileId: string;
  slotType: DeviceSlotType;
  localDeviceId: string;
  localSessionNonce: string;
  onDisplaced: (remoteDeviceLabel: string) => void;
}): () => void {
  if (!params.profileId || !params.localDeviceId || !params.localSessionNonce) {
    return () => {};
  }
  let hasSeenLocalClaim = false;

  return onSnapshot(
    doc(db, 'users', params.profileId, 'device_slots', params.slotType),
    (snap) => {
      if (!snap.exists()) {
        if (
          isDisplacedByRemoteSlot({
            remoteSlot: null,
            localDeviceId: params.localDeviceId,
            localSessionNonce: params.localSessionNonce,
            hasClaimed: hasSeenLocalClaim,
          })
        ) {
          params.onDisplaced('Phiên đăng nhập đã được kết thúc từ thiết bị khác.');
        }
        return;
      }

      const remoteSlot = mapDeviceSessionSlot(
        snap.data() as Record<string, unknown>,
        params.slotType
      );
      if (
        remoteSlot.deviceId === params.localDeviceId &&
        remoteSlot.sessionNonce === params.localSessionNonce
      ) {
        hasSeenLocalClaim = true;
        return;
      }

      if (
        isDisplacedByRemoteSlot({
          remoteSlot,
          localDeviceId: params.localDeviceId,
          localSessionNonce: params.localSessionNonce,
          hasClaimed: true,
        })
      ) {
        params.onDisplaced(remoteSlot.deviceLabel || 'Thiết bị khác cùng loại');
      }
    },
    (error) => {
      console.warn('Device slot watcher error:', error);
    }
  );
}
