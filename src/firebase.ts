import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import {
  Firestore,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

function createCachedFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createCachedFirestore();
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export interface FirestoreHealthAlert {
  code: 'quota_exceeded' | 'permission_denied' | 'offline';
  messageVi: string;
  path: string | null;
  timestamp: number;
}

const healthListeners = new Set<(alert: FirestoreHealthAlert) => void>();
const lastAlertSentAtMs = new Map<FirestoreHealthAlert['code'], number>();

export function subscribeFirestoreHealthAlert(
  listener: (alert: FirestoreHealthAlert) => void
): () => void {
  healthListeners.add(listener);
  return () => {
    healthListeners.delete(listener);
  };
}

function emitFirestoreHealthAlert(alert: FirestoreHealthAlert): void {
  const prevMs = lastAlertSentAtMs.get(alert.code) ?? 0;
  if (Date.now() - prevMs < 25_000) return;
  lastAlertSentAtMs.set(alert.code, Date.now());
  for (const fn of healthListeners) {
    try {
      fn(alert);
    } catch {
      // Ignore subscriber errors
    }
  }
}

export function reportSoftFirestoreReadError(
  error: unknown,
  path: string | null
): void {
  if (isQuotaExceededError(error)) {
    emitFirestoreHealthAlert({
      code: 'quota_exceeded',
      messageVi:
        'Cơ sở dữ liệu Cloud đang tạm chạm hạn mức trong ngày. Hệ thống đang hiển thị dữ liệu đã lưu sẵn trên máy để bạn tiếp tục học bình thường.',
      path,
      timestamp: Date.now(),
    });
    return;
  }
  const msg = (error instanceof Error ? error.message : String(error ?? '')).toLowerCase();
  if (msg.includes('offline') || msg.includes('network') || msg.includes('unavailable')) {
    emitFirestoreHealthAlert({
      code: 'offline',
      messageVi:
        'Kết nối tới máy chủ dữ liệu đang chập chờn. Hệ thống tạm giữ dữ liệu đã tải gần nhất.',
      path,
      timestamp: Date.now(),
    });
  }
}

export function isQuotaExceededError(error: unknown): boolean {
  const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = `${code} ${raw}`.toLowerCase();
  return lower.includes('resource-exhausted') || lower.includes('quota exceeded');
}

export function isPermissionDeniedError(error: unknown): boolean {
  const code = String((error as { code?: unknown })?.code ?? '').toLowerCase();
  const raw = error instanceof Error ? error.message : String(error ?? '');
  const lower = `${code} ${raw}`.toLowerCase();
  return lower.includes('permission-denied') || lower.includes('insufficient permissions');
}

export function formatFriendlyFirestoreError(
  error: unknown,
  fallbackActionVi = 'thực hiện thao tác'
): string {
  if (isQuotaExceededError(error)) {
    return 'Hệ thống dữ liệu Firestore vừa chạm hạn mức đọc/ghi trong ngày (Quota exceeded). Ứng dụng vẫn cho phép ôn luyện với dữ liệu đã lưu đệm; hạn mức sẽ tự khôi phục trong chu kỳ kế tiếp hoặc khi nâng cấp gói Firebase.';
  }
  if (isPermissionDeniedError(error)) {
    return `Không đủ quyền để ${fallbackActionVi}. Vui lòng kiểm tra quyền giáo viên/lớp học do Superadmin cấp hoặc tải lại trang.`;
  }
  const raw = error instanceof Error ? error.message : String(error ?? '');
  if (raw.toLowerCase().includes('offline') || raw.toLowerCase().includes('unavailable')) {
    return `Không thể kết nối máy chủ để ${fallbackActionVi}. Vui lòng kiểm tra mạng và thử lại.`;
  }
  if (
    raw.startsWith('Không đủ quyền') ||
    raw.startsWith('Hệ thống dữ liệu Firestore') ||
    raw.startsWith('Không thể ')
  ) {
    return raw;
  }
  return raw && !raw.startsWith('{')
    ? `Không thể ${fallbackActionVi}: ${raw}`
    : `Không thể ${fallbackActionVi}. Vui lòng thử lại.`;
}

/**
 * Non-throwing error reporter for realtime `onSnapshot` listeners.
 * Prevents quota exhaustion or transient permission errors from crashing the React tree.
 */
export function reportFirestoreListenerError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): void {
  if (!auth.currentUser) return;
  const errMsg = error instanceof Error ? error.message : String(error);
  console.warn(`Firestore listener (${operationType} ${path ?? ''}):`, errMsg);

  if (isQuotaExceededError(error)) {
    emitFirestoreHealthAlert({
      code: 'quota_exceeded',
      messageVi:
        'Cơ sở dữ liệu Firestore đang chạm hạn mức miễn phí trong ngày (Quota exceeded). Các đề thi, bộ trộn đề và dữ liệu đã tải sẵn vẫn hoạt động bình thường; đồng bộ thời gian thực sẽ tự nối lại khi hạn mức mở lại.',
      path,
      timestamp: Date.now(),
    });
  } else if (isPermissionDeniedError(error)) {
    emitFirestoreHealthAlert({
      code: 'permission_denied',
      messageVi:
        'Một số luồng dữ liệu chưa được cấp quyền truy cập cho phiên hiện tại. Vui lòng kiểm tra quyền tài khoản hoặc tải lại trang.',
      path,
      timestamp: Date.now(),
    });
  }
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  if (isQuotaExceededError(error)) {
    emitFirestoreHealthAlert({
      code: 'quota_exceeded',
      messageVi:
        'Cơ sở dữ liệu Firestore đang chạm hạn mức trong ngày (Quota exceeded). Vui lòng thử lưu lại sau ít phút.',
      path,
      timestamp: Date.now(),
    });
    throw new Error(formatFriendlyFirestoreError(error, 'lưu dữ liệu'));
  }

  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(formatFriendlyFirestoreError(error, 'đồng bộ dữ liệu'));
}
