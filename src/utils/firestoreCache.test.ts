import test from 'node:test';
import assert from 'node:assert/strict';
import {
  clearAllFirestoreCache,
  getCachedOrFetch,
  invalidateFirestoreCache,
  invalidateFirestoreCachePrefix,
  setFirestoreCacheValue,
} from './firestoreCache';

test('getCachedOrFetch caches values within TTL and deduplicates concurrent requests', async () => {
  clearAllFirestoreCache();
  let calls = 0;
  const slowFetch = async () => {
    calls += 1;
    await new Promise((r) => setTimeout(r, 15));
    return { count: calls };
  };

  const [a, b] = await Promise.all([
    getCachedOrFetch('classes:all', slowFetch, { ttlMs: 60_000 }),
    getCachedOrFetch('classes:all', slowFetch, { ttlMs: 60_000 }),
  ]);
  assert.equal(calls, 1);
  assert.deepEqual(a, { count: 1 });
  assert.deepEqual(b, { count: 1 });

  const c = await getCachedOrFetch('classes:all', slowFetch, { ttlMs: 60_000 });
  assert.equal(calls, 1);
  assert.deepEqual(c, { count: 1 });

  const forced = await getCachedOrFetch('classes:all', slowFetch, {
    ttlMs: 60_000,
    forceRefresh: true,
  });
  assert.equal(calls, 2);
  assert.deepEqual(forced, { count: 2 });
});

test('invalidateFirestoreCache and prefix clear matching keys cleanly', async () => {
  clearAllFirestoreCache();
  setFirestoreCacheValue('teacher:tch1:classes', ['C1']);
  setFirestoreCacheValue('teacher:tch1:students', ['S1']);
  setFirestoreCacheValue('leaderboard:global', ['L1']);

  invalidateFirestoreCachePrefix('teacher:tch1:');
  let fetchedClasses = false;
  const classes = await getCachedOrFetch('teacher:tch1:classes', async () => {
    fetchedClasses = true;
    return ['C2'];
  });
  assert.equal(fetchedClasses, true);
  assert.deepEqual(classes, ['C2']);

  let fetchedLeaderboard = false;
  const lb = await getCachedOrFetch('leaderboard:global', async () => {
    fetchedLeaderboard = true;
    return ['L2'];
  });
  assert.equal(fetchedLeaderboard, false);
  assert.deepEqual(lb, ['L1']);

  invalidateFirestoreCache('leaderboard:global');
  await getCachedOrFetch('leaderboard:global', async () => {
    fetchedLeaderboard = true;
    return ['L3'];
  });
  assert.equal(fetchedLeaderboard, true);
});

test('getCachedOrFetch returns stale cached value when fetcher fails (quota/offline fallback)', async () => {
  clearAllFirestoreCache();
  setFirestoreCacheValue('classes:stale', ['C_OLD'], -10);
  const res = await getCachedOrFetch(
    'classes:stale',
    async () => {
      throw new Error('Quota exceeded');
    },
    { ttlMs: 1000 }
  );
  assert.deepEqual(res, ['C_OLD']);
});
