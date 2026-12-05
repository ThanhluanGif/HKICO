import type { SupportMessage } from '../types/exam';

const STORAGE_PREFIX = 'hkico_seen_support_replies_v1_';
const MAX_STORED_KEYS = 100;

export function getSupportReplyFingerprint(msg: Pick<SupportMessage, 'id' | 'status' | 'repliedAt' | 'updatedAt' | 'adminReply'>): string {
  const stamp = msg.repliedAt || msg.updatedAt || '';
  return `${msg.id}::${stamp}`;
}

export function getSupportReadStorageKey(profileId: string): string {
  const safe = String(profileId ?? '').trim();
  return `${STORAGE_PREFIX}${safe || 'guest'}`;
}

export function loadSeenSupportReplyKeys(profileId: string): string[] {
  if (typeof window === 'undefined' || !profileId) return [];
  try {
    const raw = window.localStorage.getItem(getSupportReadStorageKey(profileId));
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((item): item is string => typeof item === 'string' && item.length > 0);
  } catch {
    return [];
  }
}

export function saveSeenSupportReplyKeys(profileId: string, keys: string[]): void {
  if (typeof window === 'undefined' || !profileId) return;
  try {
    const deduped = Array.from(new Set(keys)).slice(-MAX_STORED_KEYS);
    window.localStorage.setItem(getSupportReadStorageKey(profileId), JSON.stringify(deduped));
  } catch {
    // Ignore storage errors
  }
}

export function countUnreadSupportReplies(
  messages: SupportMessage[],
  seenKeys: Iterable<string>
): number {
  const seen = seenKeys instanceof Set ? seenKeys : new Set(seenKeys);
  return messages.filter(
    (m) => m.status === 'replied' && !seen.has(getSupportReplyFingerprint(m))
  ).length;
}

export function getUnreadSupportReplyKeys(
  messages: SupportMessage[],
  seenKeys: Iterable<string>
): string[] {
  const seen = seenKeys instanceof Set ? seenKeys : new Set(seenKeys);
  return messages
    .filter((m) => m.status === 'replied' && !seen.has(getSupportReplyFingerprint(m)))
    .map((m) => getSupportReplyFingerprint(m));
}

export function mergeSeenSupportReplyKeys(
  existingKeys: Iterable<string>,
  messages: SupportMessage[]
): string[] {
  const next = new Set(existingKeys);
  for (const msg of messages) {
    if (msg.status === 'replied') {
      next.add(getSupportReplyFingerprint(msg));
    }
  }
  return Array.from(next).slice(-MAX_STORED_KEYS);
}
