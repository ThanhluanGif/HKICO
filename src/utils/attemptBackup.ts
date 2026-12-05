import type { ExamAttempt } from '../types/exam';

const BACKUP_KEY_PREFIX = 'hkico_attempts_backup_v1_';
const MAX_BACKUP_ITEMS = 40;

export function getAttemptBackupStorageKey(uid: string): string {
  const safeUid = String(uid ?? '').trim();
  return `${BACKUP_KEY_PREFIX}${safeUid || 'anon'}`;
}

export function loadLocalAttemptBackups(uid: string): ExamAttempt[] {
  if (typeof window === 'undefined' || !uid) return [];
  try {
    const raw = window.localStorage.getItem(getAttemptBackupStorageKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is ExamAttempt =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof (item as ExamAttempt).id === 'string' &&
        typeof (item as ExamAttempt).completedAt === 'string'
    );
  } catch {
    return [];
  }
}

export function saveLocalAttemptBackup(uid: string, attempt: ExamAttempt): void {
  if (typeof window === 'undefined' || !uid) return;
  try {
    const existing = loadLocalAttemptBackups(uid);
    const merged = mergeCloudAndBackupAttempts(existing, [attempt]).slice(
      0,
      MAX_BACKUP_ITEMS
    );
    window.localStorage.setItem(
      getAttemptBackupStorageKey(uid),
      JSON.stringify(merged)
    );
  } catch {
    // Ignore localStorage quota/private mode errors
  }
}

export function mergeCloudAndBackupAttempts(
  cloudAttempts: ExamAttempt[],
  backupAttempts: ExamAttempt[]
): ExamAttempt[] {
  const byId = new Map<string, ExamAttempt>();
  for (const item of backupAttempts) {
    if (item?.id) byId.set(item.id, item);
  }
  for (const item of cloudAttempts) {
    if (item?.id) byId.set(item.id, item);
  }
  return Array.from(byId.values()).sort((a, b) =>
    String(b.completedAt ?? '').localeCompare(String(a.completedAt ?? ''))
  );
}
