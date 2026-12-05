import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DAY_7_ALL_MASCOTS_OWNED_FALLBACK_COINS,
  DAY_7_GRAND_PRIZE_MASCOT_ID,
  DEFAULT_FREE_MASCOT_IDS,
  MASCOT_CATALOG,
  WEEKLY_LOGIN_REWARDS,
  createEmptyWeeklyCheckInState,
  evaluateWeeklyCheckInClaim,
  getWeeklyCheckInStatus,
  purchaseMascotWithCoins,
} from './weeklyLoginAndMascots';
import {
  FESTIVAL_EVENT_LIST,
  detectVietnamFestivalForDate,
  resolveActiveFestivalTheme,
} from './festivalThemes';
import { buildHonorPodium, DEFAULT_SEED_HONOR_ROLL, sanitizeHonorRollRecord } from './honorRoll';

test('7-day weekly check-in progresses Day 1 -> Day 7 and awards Golden Dragon mascot on Day 7', () => {
  assert.equal(WEEKLY_LOGIN_REWARDS.length, 7);
  let state = createEmptyWeeklyCheckInState(new Date('2026-11-30T03:00:00.000Z')); // Mon 2026-11-30 GMT+7
  let owned = [...DEFAULT_FREE_MASCOT_IDS];

  const dates = [
    '2026-11-30T03:00:00.000Z', // Day 1 Mon
    '2026-12-01T03:00:00.000Z', // Day 2 Tue
    '2026-12-02T03:00:00.000Z', // Day 3 Wed
    '2026-12-03T03:00:00.000Z', // Day 4 Thu
    '2026-12-04T03:00:00.000Z', // Day 5 Fri
    '2026-12-05T03:00:00.000Z', // Day 6 Sat
    '2026-12-06T03:00:00.000Z', // Day 7 Sun
  ];

  for (let i = 0; i < dates.length; i++) {
    const now = new Date(dates[i]);
    const res = evaluateWeeklyCheckInClaim({ currentState: state, ownedMascots: owned, now });
    assert.equal(res.ok, true);
    if (!res.ok) continue;
    assert.equal(res.dayClaimed, i + 1);
    assert.equal(res.coinsGranted, WEEKLY_LOGIN_REWARDS[i].coins);
    if (i < 6) {
      assert.equal(res.unlockedMascotId, null);
    } else {
      assert.equal(res.unlockedMascotId, DAY_7_GRAND_PRIZE_MASCOT_ID);
      assert.ok(res.nextOwnedMascots.includes(DAY_7_GRAND_PRIZE_MASCOT_ID));
    }
    state = res.nextState;
    owned = res.nextOwnedMascots;

    // Same-day double claim is blocked
    const dup = evaluateWeeklyCheckInClaim({ currentState: state, ownedMascots: owned, now });
    assert.equal(dup.ok, false);
  }

  const finalStatus = getWeeklyCheckInStatus(state, new Date('2026-12-06T09:00:00.000Z'));
  assert.equal(finalStatus.isWeekCompleted, true);
  assert.equal(finalStatus.canClaimToday, false);

  // Next Monday starts a fresh week automatically
  const nextMonStatus = getWeeklyCheckInStatus(state, new Date('2026-12-07T02:00:00.000Z'));
  assert.equal(nextMonStatus.claimedCount, 0);
  assert.equal(nextMonStatus.canClaimToday, true);
  assert.equal(nextMonStatus.nextClaimDay, 1);
});

test('Day 7 fallback awards bonus coins if student already owns all mascots', () => {
  const allMascotIds = MASCOT_CATALOG.map((m) => m.id);
  const state = {
    weekKey: '2026-W49',
    claimedDays: [1, 2, 3, 4, 5, 6],
    lastClaimDateKey: '2026-12-05',
    totalCheckIns: 6,
    updatedAt: '2026-12-05T04:00:00.000Z',
  };
  const res = evaluateWeeklyCheckInClaim({
    currentState: state,
    ownedMascots: allMascotIds,
    now: new Date('2026-12-06T04:00:00.000Z'),
  });
  assert.equal(res.ok, true);
  if (res.ok) {
    assert.equal(res.unlockedMascotId, null);
    assert.equal(
      res.coinsGranted,
      WEEKLY_LOGIN_REWARDS[6].coins + DAY_7_ALL_MASCOTS_OWNED_FALLBACK_COINS
    );
  }
});

test('purchaseMascotWithCoins enforces price and ownership cleanly', () => {
  const failLow = purchaseMascotWithCoins({
    mascotId: 'cyber_cat',
    coinBalance: 80,
    ownedMascots: ['owl', 'bot'],
  });
  assert.equal(failLow.ok, false);

  const success = purchaseMascotWithCoins({
    mascotId: 'cyber_cat',
    coinBalance: 200,
    ownedMascots: ['owl', 'bot'],
  });
  assert.equal(success.ok, true);
  if (success.ok) {
    assert.equal(success.nextCoinBalance, 50);
    assert.ok(success.nextOwnedMascots.includes('cyber_cat'));
  }

  const dup = purchaseMascotWithCoins({
    mascotId: 'cyber_cat',
    coinBalance: 500,
    ownedMascots: ['owl', 'bot', 'cyber_cat'],
  });
  assert.equal(dup.ok, false);
});

test('Vietnam festival detection covers Christmas, Tet, Trung Thu, 30/4, 2/9, 20/11, Halloween', () => {
  assert.ok(FESTIVAL_EVENT_LIST.length >= 12);
  assert.equal(detectVietnamFestivalForDate(new Date('2026-12-04T05:00:00.000Z')), 'christmas');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-02-17T05:00:00.000Z')), 'tet');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-04-26T05:00:00.000Z')), 'hung_kings');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-04-30T05:00:00.000Z')), 'reunification');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-06-01T05:00:00.000Z')), 'childrens_day');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-09-02T05:00:00.000Z')), 'national_day');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-09-05T05:00:00.000Z')), 'back_to_school');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-09-25T05:00:00.000Z')), 'mid_autumn');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-10-20T05:00:00.000Z')), 'womens_day_oct');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-10-31T05:00:00.000Z')), 'halloween');
  assert.equal(detectVietnamFestivalForDate(new Date('2026-11-20T05:00:00.000Z')), 'teachers_day');

  const resolved = resolveActiveFestivalTheme('auto', new Date('2026-12-04T05:00:00.000Z'));
  assert.equal(resolved.id, 'christmas');
});

test('Honor roll podium deduplicates students and orders by score ratio & accuracy', () => {
  const podium = buildHonorPodium(
    [
      {
        id: 'a1',
        studentName: 'An',
        school: 'THCS A',
        examId: 6,
        examTitle: 'Đề 1',
        mode: 'mock',
        score: 80,
        maxScore: 100,
        accuracyPercent: 85,
        durationSeconds: 600,
        completedAt: '2026-12-01T00:00:00Z',
        subject: 'blockly',
      },
      {
        id: 'a2',
        studentName: 'An',
        school: 'THCS A',
        examId: 6,
        examTitle: 'Đề 2',
        mode: 'mock',
        score: 96,
        maxScore: 100,
        accuracyPercent: 95,
        durationSeconds: 500,
        completedAt: '2026-12-02T00:00:00Z',
        subject: 'blockly',
      },
      {
        id: 'b1',
        studentName: 'Bình',
        school: 'THCS B',
        examId: 106,
        examTitle: 'Đề Scratch',
        mode: 'mock',
        score: 92,
        maxScore: 100,
        accuracyPercent: 90,
        durationSeconds: 450,
        completedAt: '2026-12-02T00:00:00Z',
        subject: 'scratch',
      },
    ],
    []
  );
  assert.equal(podium.length, 2);
  assert.equal(podium[0].studentName, 'An');
  assert.equal(podium[0].score, 96);
  assert.equal(podium[1].studentName, 'Bình');
  assert.ok(DEFAULT_SEED_HONOR_ROLL.length >= 3);
  assert.ok(sanitizeHonorRollRecord(DEFAULT_SEED_HONOR_ROLL[0]) !== null);
});
