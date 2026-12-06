import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
} from 'firebase/firestore';
import { db, formatFriendlyFirestoreError, reportSoftFirestoreReadError } from '../firebase';
import {
  AppFeatureSettings,
  AuditLogAction,
  AuditLogEntry,
  UserRole,
} from '../types/exam';
import {
  DEFAULT_APP_FEATURE_SETTINGS,
  sanitizeAppFeatureSettings,
} from '../utils/appSettingsUtils';
import {
  getCachedOrFetch,
  invalidateFirestoreCachePrefix,
} from '../utils/firestoreCache';

const FEATURE_DOC_ID = 'feature_flags';

function tsToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  return new Date().toISOString();
}

export async function fetchAppFeatureSettings(
  forceRefresh = false
): Promise<AppFeatureSettings> {
  return getCachedOrFetch(
    'app_settings:feature_flags',
    async () => {
      try {
        const snap = await getDoc(doc(db, 'app_settings', FEATURE_DOC_ID));
        if (!snap.exists()) return { ...DEFAULT_APP_FEATURE_SETTINGS };
        const data = snap.data() as Record<string, unknown>;
        return sanitizeAppFeatureSettings({
          ...data,
          updatedAt: data.updatedAt ? tsToIso(data.updatedAt) : undefined,
        });
      } catch (err) {
        reportSoftFirestoreReadError(err, `app_settings/${FEATURE_DOC_ID}`);
        return { ...DEFAULT_APP_FEATURE_SETTINGS };
      }
    },
    { ttlMs: 120_000, forceRefresh }
  );
}

export async function saveAppFeatureSettings(params: {
  settings: AppFeatureSettings;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
}): Promise<{ ok: true; settings: AppFeatureSettings } | { ok: false; errorVi: string }> {
  const clean = sanitizeAppFeatureSettings(params.settings);
  try {
    await setDoc(
      doc(db, 'app_settings', FEATURE_DOC_ID),
      {
        spacedReviewEnabled: clean.spacedReviewEnabled,
        streakAndBadgesEnabled: clean.streakAndBadgesEnabled,
        weeklyReportZaloEnabled: clean.weeklyReportZaloEnabled,
        weeklyQuestEnabled: clean.weeklyQuestEnabled,
        questionReportEnabled: clean.questionReportEnabled,
        anonymizeContestNames: clean.anonymizeContestNames,
        defaultWeeklyQuestCount: clean.defaultWeeklyQuestCount,
        updatedByUid: params.actorUid,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    invalidateFirestoreCachePrefix('app_settings:');

    await recordAuditLog({
      action: 'feature_toggle',
      actorUid: params.actorUid,
      actorName: params.actorName,
      actorRole: params.actorRole,
      targetId: FEATURE_DOC_ID,
      targetLabel: 'Công tắc tính năng hệ thống',
      detail: `Ôn câu sai=${clean.spacedReviewEnabled}, Chuỗi/Huy hiệu=${clean.streakAndBadgesEnabled}, Phiếu Zalo=${clean.weeklyReportZaloEnabled}, Nhiệm vụ tuần=${clean.weeklyQuestEnabled} (${clean.defaultWeeklyQuestCount} câu), Báo lỗi=${clean.questionReportEnabled}, Ẩn danh BXH=${clean.anonymizeContestNames}`,
    });

    return {
      ok: true,
      settings: {
        ...clean,
        updatedByUid: params.actorUid,
        updatedAt: new Date().toISOString(),
      },
    };
  } catch (err) {
    return { ok: false, errorVi: formatFriendlyFirestoreError(err) };
  }
}

export async function recordAuditLog(params: {
  action: AuditLogAction;
  actorUid: string;
  actorName: string;
  actorRole: UserRole;
  targetId: string;
  targetLabel: string;
  detail: string;
}): Promise<void> {
  if (!params.actorUid || !params.targetId) return;
  const logId = `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'audit_logs', logId), {
      id: logId,
      action: params.action,
      actorUid: params.actorUid,
      actorName: params.actorName.trim().slice(0, 80),
      actorRole: params.actorRole,
      targetId: params.targetId.trim().slice(0, 120),
      targetLabel: params.targetLabel.trim().slice(0, 160),
      detail: params.detail.trim().slice(0, 500),
      createdAt: serverTimestamp(),
    });
    invalidateFirestoreCachePrefix('audit_logs:');
  } catch {
    // Non-blocking audit logging so core operations don't break on transient quota
  }
}

export async function fetchAuditLogs(
  maxRows = 50,
  forceRefresh = false
): Promise<AuditLogEntry[]> {
  return getCachedOrFetch(
    `audit_logs:${maxRows}`,
    async () => {
      try {
        const q = query(
          collection(db, 'audit_logs'),
          orderBy('createdAt', 'desc'),
          limit(maxRows)
        );
        const snap = await getDocs(q);
        return snap.docs.map((d) => {
          const data = d.data() as Record<string, unknown>;
          return {
            id: d.id,
            action: (String(data.action ?? 'feature_toggle') as AuditLogAction),
            actorUid: String(data.actorUid ?? ''),
            actorName: String(data.actorName ?? ''),
            actorRole: (String(data.actorRole ?? 'superadmin') as UserRole),
            targetId: String(data.targetId ?? ''),
            targetLabel: String(data.targetLabel ?? ''),
            detail: String(data.detail ?? ''),
            createdAt: tsToIso(data.createdAt),
          };
        });
      } catch (err) {
        reportSoftFirestoreReadError(err, 'audit_logs');
        return [];
      }
    },
    { ttlMs: 60_000, forceRefresh }
  );
}
