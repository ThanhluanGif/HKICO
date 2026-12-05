/**
 * Lightweight TTL cache for non-realtime Firestore queries (`getDocs` / `getDoc`)
 * to prevent hitting Firebase Spark daily read limits from excessive `onSnapshot` listeners.
 */

interface CacheEntry<T> {
  value: T;
  fetchedAtMs: number;
  ttlMs: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
const inflightRequests = new Map<string, Promise<unknown>>();

export const DEFAULT_FIRESTORE_CACHE_TTL_MS = 3 * 60 * 1000; // 3 minutes

export async function getCachedOrFetch<T>(
  key: string,
  fetcher: () => Promise<T>,
  options?: {
    ttlMs?: number;
    forceRefresh?: boolean;
  }
): Promise<T> {
  const ttlMs = options?.ttlMs ?? DEFAULT_FIRESTORE_CACHE_TTL_MS;
  const now = Date.now();
  const cached = memoryCache.get(key) as CacheEntry<T> | undefined;

  if (!options?.forceRefresh) {
    if (cached && now - cached.fetchedAtMs < cached.ttlMs) {
      return cached.value;
    }
    const existingInflight = inflightRequests.get(key) as Promise<T> | undefined;
    if (existingInflight) {
      return existingInflight;
    }
  }

  const req = fetcher()
    .then((result) => {
      memoryCache.set(key, {
        value: result,
        fetchedAtMs: Date.now(),
        ttlMs,
      });
      return result;
    })
    .catch((err) => {
      if (cached !== undefined) {
        return cached.value;
      }
      throw err;
    })
    .finally(() => {
      inflightRequests.delete(key);
    });

  inflightRequests.set(key, req);
  return req;
}

export function setFirestoreCacheValue<T>(
  key: string,
  value: T,
  ttlMs: number = DEFAULT_FIRESTORE_CACHE_TTL_MS
): void {
  memoryCache.set(key, {
    value,
    fetchedAtMs: Date.now(),
    ttlMs,
  });
}

export function invalidateFirestoreCache(key: string): void {
  memoryCache.delete(key);
}

export function invalidateFirestoreCachePrefix(prefix: string): void {
  for (const key of Array.from(memoryCache.keys())) {
    if (key.startsWith(prefix)) {
      memoryCache.delete(key);
    }
  }
}

export function clearAllFirestoreCache(): void {
  memoryCache.clear();
}
