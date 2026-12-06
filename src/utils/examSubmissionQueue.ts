import { ContestSubmissionEntry, ExamAttempt } from '../types/exam';

export interface PendingExamSubmission {
  attempt: ExamAttempt;
  contestSubmission?: {
    assignmentId: string;
    entry: ContestSubmissionEntry;
  };
  queuedAt: string;
}

const QUEUE_STORAGE_PREFIX = 'hkico_pending_submissions_v1_';

export function getSubmissionQueueKey(uid: string): string {
  return `${QUEUE_STORAGE_PREFIX}${uid || 'anon'}`;
}

export function loadPendingSubmissions(
  uid: string,
  storage: Storage | null | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : null
): PendingExamSubmission[] {
  if (!uid || !storage) return [];
  try {
    const raw = storage.getItem(getSubmissionQueueKey(uid));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PendingExamSubmission =>
        Boolean(item && typeof item === 'object' && item.attempt?.id)
    );
  } catch {
    return [];
  }
}

function savePendingSubmissionsList(
  uid: string,
  items: PendingExamSubmission[],
  storage: Storage | null | undefined = typeof window !== 'undefined'
    ? window.localStorage
    : null
): void {
  if (!uid || !storage) return;
  try {
    if (items.length === 0) {
      storage.removeItem(getSubmissionQueueKey(uid));
    } else {
      storage.setItem(getSubmissionQueueKey(uid), JSON.stringify(items.slice(0, 40)));
    }
  } catch {
    // Ignore storage quota errors
  }
}

export function enqueuePendingSubmission(
  uid: string,
  item: PendingExamSubmission,
  storage?: Storage | null
): PendingExamSubmission[] {
  const existing = loadPendingSubmissions(uid, storage);
  const filtered = existing.filter((x) => x.attempt.id !== item.attempt.id);
  const next = [item, ...filtered];
  savePendingSubmissionsList(uid, next, storage);
  return next;
}

export function removePendingSubmission(
  uid: string,
  attemptId: string,
  storage?: Storage | null
): PendingExamSubmission[] {
  const existing = loadPendingSubmissions(uid, storage);
  const next = existing.filter((x) => x.attempt.id !== attemptId);
  savePendingSubmissionsList(uid, next, storage);
  return next;
}

export function sortContestLeaderboard(
  entries: ContestSubmissionEntry[]
): ContestSubmissionEntry[] {
  return [...entries].sort((a, b) => {
    if (b.finalScore !== a.finalScore) return b.finalScore - a.finalScore;
    if (a.durationSeconds !== b.durationSeconds) {
      return a.durationSeconds - b.durationSeconds;
    }
    if (a.tabSwitchCount !== b.tabSwitchCount) {
      return a.tabSwitchCount - b.tabSwitchCount;
    }
    return a.submittedAt.localeCompare(b.submittedAt);
  });
}

export function getContestPhase(
  startAtIso: string | null | undefined,
  endAtIso: string | null | undefined,
  nowMs: number = Date.now()
): 'upcoming' | 'live' | 'ended' {
  const startMs = startAtIso ? Date.parse(startAtIso) : NaN;
  const endMs = endAtIso ? Date.parse(endAtIso) : NaN;
  if (Number.isFinite(startMs) && nowMs < startMs) return 'upcoming';
  if (Number.isFinite(endMs) && nowMs >= endMs) return 'ended';
  return 'live';
}
