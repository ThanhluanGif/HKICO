import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateAllPassesWithCoins,
  activatePracticePassWithCoins,
  applyCoinTopUpPackage,
  buildSePayQrImageUrl,
  buildUserWalletUpdatePayload,
  buildVietQrImageUrl,
  buyAiProPackWithCoins,
  calculateExamCoinReward,
  calculateOrderBundleBreakdown,
  canGuestOpenLesson,
  computeRevenueReport,
  computeTopUpPackageValueMetrics,
  createEmptyGuestUsage,
  DAILY_REFILL_AMOUNT,
  DAILY_REFILL_CAP,
  DEFAULT_ECONOMY_PRICING,
  evaluateAutomaticCoinResets,
  EXCLUSIVE_3D_AVATAR_OFFERS,
  formatCountdownDurationVi,
  generatePaymentTransferCode,
  generatePersonalReferralCode,
  getActivePassSubjects,
  getComboAllPassesCoinPrice,
  getGmt7DateKey,
  getGmt7WeekKey,
  getGuestRemainingQuotas,
  getMissionPeriodKey,
  getNextDailyResetMs,
  getNextWeeklyResetMs,
  getSubjectPassRemainingLabel,
  GUEST_QUOTAS,
  isAvatarUnlocked,
  isSubjectPassActive,
  KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS,
  KID_MYSTERY_GIFT_PRICE_COINS,
  normalizeBankAccountName,
  openKidMysteryGiftBox,
  resolveCoinTopUpPackages,
  sanitizeEconomyPricing,
  sanitizeSubjectPasses,
  settlePaidOrderWallet,
  unlockAvatarWithCoins,
} from './monetization';
import type { AvatarId, CourseSubject, PaymentOrder, WebsiteRatingRecord } from '../types/exam';
import { normalizeAvatarId } from './accountValidation';
import {
  computeRatingSatisfactionTrends,
  createDefaultSmartRatingState,
  evaluateSmartRatingPrompt,
  markSmartRatingSnoozed,
  markSmartRatingSubmitted,
} from './websiteRatings';

test('Guest usage quota calculations enforce trial caps cleanly', () => {
  const usage = createEmptyGuestUsage();
  assert.deepEqual(getGuestRemainingQuotas(usage), {
    examsRemaining: GUEST_QUOTAS.MAX_EXAM_TRIALS,
    aiMessagesRemaining: GUEST_QUOTAS.MAX_AI_MESSAGES,
    lessonsRemaining: GUEST_QUOTAS.MAX_CURRICULUM_LESSONS,
  });

  usage.curriculumLessonsOpened = ['ch1', 'ch2', 'ch3'];
  assert.equal(canGuestOpenLesson(usage, 'ch1'), true);
  assert.equal(canGuestOpenLesson(usage, 'ch4'), false);
});

test('3D exclusive avatars require unlock except for superadmin', () => {
  assert.equal(isAvatarUnlocked('owl', [], 'student'), true);
  assert.equal(isAvatarUnlocked('mecha_fox_3d', [], 'student'), false);
  assert.equal(isAvatarUnlocked('mecha_fox_3d', ['mecha_fox_3d'], 'student'), true);
  assert.equal(isAvatarUnlocked('holo_champion_3d', [], 'superadmin'), true);
});

test('GMT+7 daily & weekly Xu reset boundaries and auto-refill rules', () => {
  // 2026-11-30T17:30:00Z == 2026-12-01T00:30:00+07:00 (Tuesday morning GMT+7)
  const tueMorningGmt7 = new Date('2026-11-30T17:30:00.000Z');
  assert.equal(getGmt7DateKey(tueMorningGmt7), '2026-12-01');
  assert.equal(getGmt7WeekKey(tueMorningGmt7), '2026-W49');

  // Sunday night GMT+7: 2026-12-06 23:59:59+07:00 == 2026-12-06T16:59:59Z
  const sunNightGmt7 = new Date('2026-12-06T16:59:59.000Z');
  assert.equal(getGmt7DateKey(sunNightGmt7), '2026-12-06');
  assert.equal(getGmt7WeekKey(sunNightGmt7), '2026-W49');

  // 2 seconds later -> Monday 00:00:01 GMT+7 (new day + new week W50)
  const monMidnightGmt7 = new Date('2026-12-06T17:00:01.000Z');
  assert.equal(getGmt7DateKey(monMidnightGmt7), '2026-12-07');
  assert.equal(getGmt7WeekKey(monMidnightGmt7), '2026-W50');

  // Next daily & weekly reset timestamps should be strictly ahead
  const nextDaily = getNextDailyResetMs(sunNightGmt7);
  const nextWeekly = getNextWeeklyResetMs(sunNightGmt7);
  assert.equal(nextDaily - sunNightGmt7.getTime(), 1000);
  assert.equal(nextWeekly - sunNightGmt7.getTime(), 1000);
  assert.equal(formatCountdownDurationVi(90061_000), '1 ngày 01:01:01');

  // Daily refill restores up to 30 Xu when below threshold (+20 max)
  const dailyRefill = evaluateAutomaticCoinResets({
    coinBalance: 5,
    lastDailyCoinResetKey: '2026-12-01',
    lastWeeklyCoinResetKey: '2026-W49',
    now: new Date('2026-12-02T03:00:00.000Z'),
  });
  assert.equal(dailyRefill.didChange, true);
  assert.equal(dailyRefill.dailyAdded, DAILY_REFILL_AMOUNT);
  assert.equal(dailyRefill.nextCoinBalance, 25);

  // Does not daily-refill when balance >= 30
  const noRefillNeeded = evaluateAutomaticCoinResets({
    coinBalance: 50,
    lastDailyCoinResetKey: '2026-12-01',
    lastWeeklyCoinResetKey: '2026-W49',
    now: new Date('2026-12-02T03:00:00.000Z'),
  });
  assert.equal(noRefillNeeded.didChange, true);
  assert.equal(noRefillNeeded.dailyAdded, 0);
  assert.equal(noRefillNeeded.nextCoinBalance, 50);

  // Weekly reset awards +60 Xu (and lifts low wallets to >= 100 Xu)
  const weeklyReset = evaluateAutomaticCoinResets({
    coinBalance: 10,
    lastDailyCoinResetKey: '2026-12-06',
    lastWeeklyCoinResetKey: '2026-W49',
    now: monMidnightGmt7,
  });
  assert.equal(weeklyReset.weeklyAdded, 90);
  assert.equal(weeklyReset.dailyAdded, 0);
  assert.equal(weeklyReset.nextCoinBalance, 100);
  assert.equal(DAILY_REFILL_CAP, 30);

  // Legacy account baseline (>= 120 Xu, no keys yet) records keys cleanly without double bonus
  const legacyBaseline = evaluateAutomaticCoinResets({
    coinBalance: 120,
    now: tueMorningGmt7,
  });
  assert.equal(legacyBaseline.didChange, true);
  assert.equal(legacyBaseline.weeklyAdded, 0);
  assert.equal(legacyBaseline.dailyAdded, 0);
  assert.equal(legacyBaseline.nextCoinBalance, 120);
  assert.equal(legacyBaseline.nextDailyKey, '2026-12-01');
  assert.equal(legacyBaseline.nextWeeklyKey, '2026-W49');
});

test('Timed Practice Passes activate, stack duration, expire, and reject low balance', () => {
  const baseNow = Date.parse('2026-12-01T00:00:00.000Z');

  const lowBalance = activatePracticePassWithCoins({
    subject: 'python',
    planId: 'pass_7d',
    coinBalance: 100,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(lowBalance.ok, false);

  const alreadyPermanent = activatePracticePassWithCoins({
    subject: 'blockly',
    planId: 'pass_24h',
    coinBalance: 300,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(alreadyPermanent.ok, false);

  // Activate 24h Python pass (90 Xu)
  const firstPass = activatePracticePassWithCoins({
    subject: 'python',
    planId: 'pass_24h',
    coinBalance: 400,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(firstPass.ok, true);
  if (!firstPass.ok) return;
  assert.equal(firstPass.coinBalance, 310);
  assert.equal(isSubjectPassActive(firstPass.subjectPasses, 'python', baseNow + 1000), true);
  assert.deepEqual(getActivePassSubjects(firstPass.subjectPasses, baseNow + 1000), ['python']);
  assert.ok(getSubjectPassRemainingLabel(firstPass.subjectPasses, 'python', baseNow + 1000));

  // Stack another 7d pass (260 Xu) on top of remaining 24h
  const extendedPass = activatePracticePassWithCoins({
    subject: 'python',
    planId: 'pass_7d',
    coinBalance: firstPass.coinBalance,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: firstPass.subjectPasses,
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(extendedPass.ok, true);
  if (!extendedPass.ok) return;
  assert.equal(extendedPass.coinBalance, 50);
  const expMs = Date.parse(extendedPass.subjectPasses.python!);
  assert.equal(expMs - baseNow, 8 * 24 * 3600_000);

  // After 9 days -> expired
  assert.equal(
    isSubjectPassActive(extendedPass.subjectPasses, 'python', baseNow + 9 * 24 * 3600_000),
    false
  );

  // Sanitization drops malformed dates
  const sanitized = sanitizeSubjectPasses({
    python: extendedPass.subjectPasses.python,
    scratch: 'not-a-date',
    unknown: '2026-12-30T00:00:00Z',
  });
  assert.ok(sanitized.python);
  assert.equal(sanitized.scratch, undefined);
});

test('Wallet mutations deduct coins for avatars, AI Pro packs, and top-up packages', () => {
  const buyAvatar = unlockAvatarWithCoins({
    avatarId: 'mecha_fox_3d',
    coinBalance: 150,
    unlockedAvatars: [],
    unlockedSubjects: [],
    subjectPasses: {},
    aiProCredits: 5,
  });
  assert.equal(buyAvatar.ok, true);
  if (buyAvatar.ok) {
    assert.equal(buyAvatar.coinBalance, 30);
    assert.deepEqual(buyAvatar.unlockedAvatars, ['mecha_fox_3d']);
  }

  const aiPack = buyAiProPackWithCoins({
    packId: 'ai_pack_20',
    coinBalance: 150,
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(aiPack.ok, true);
  if (aiPack.ok) {
    assert.equal(aiPack.coinBalance, 10);
    assert.equal(aiPack.aiProCredits, 25);
  }

  const topUp = applyCoinTopUpPackage({
    packageId: 'conqueror_900',
    coinBalance: 50,
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(topUp.ok, true);
  if (topUp.ok) {
    assert.equal(topUp.coinBalance, 1230);
  }
});

test('Exam coin reward gives meaningful Xu for effort and accuracy', () => {
  assert.equal(
    calculateExamCoinReward({ accuracyPercent: 0, answeredCount: 0, mode: 'practice' }),
    0
  );
  const highReward = calculateExamCoinReward({
    accuracyPercent: 92,
    answeredCount: 20,
    mode: 'mock',
  });
  const midReward = calculateExamCoinReward({
    accuracyPercent: 65,
    answeredCount: 8,
    mode: 'practice',
  });
  assert.ok(highReward > midReward);
  assert.ok(midReward >= 20);
});

test('VietQR URL builder, bank name normalization, and transfer code format', () => {
  assert.equal(normalizeBankAccountName('Nguyễn Thành Luân'), 'NGUYEN THANH LUAN');
  const code = generatePaymentTransferCode('hkico', 'HS-001');
  assert.match(code, /^HKICO[A-Z0-9]+$/);
  assert.ok(code.length >= 10 && code.length <= 24);

  const qrUrl = buildVietQrImageUrl({
    bankCode: 'mb',
    accountNumber: '0912 345 678',
    accountName: 'Nguyễn Thành Luân',
    amountVnd: 79000,
    addInfo: code,
  });
  assert.ok(qrUrl.startsWith('https://img.vietqr.io/image/MB-0912345678-compact2.png?'));
  assert.ok(qrUrl.includes('amount=79000'));
  assert.ok(qrUrl.includes(`addInfo=${code}`));
  assert.ok(qrUrl.includes('accountName=NGUYEN+THANH+LUAN'));

  const sepayQrUrl = buildSePayQrImageUrl({
    bankCode: 'mb',
    accountNumber: '0912 345 678',
    amountVnd: 79000,
    addInfo: code,
  });
  assert.ok(sepayQrUrl.startsWith('https://qr.sepay.vn/img?'));
  assert.ok(sepayQrUrl.includes('acc=0912345678'));
  assert.ok(sepayQrUrl.includes('bank=MB'));
  assert.ok(sepayQrUrl.includes('amount=79000'));
  assert.ok(sepayQrUrl.includes(`des=${code}`));
  assert.ok(sepayQrUrl.includes('template=compact'));
});

test('Order bundle breakdown and settlePaidOrderWallet auto-unlock student course passes', () => {
  const baseNow = Date.parse('2026-12-01T00:00:00.000Z');

  // Starter 300 (380 Xu) + 7d single subject (260 Xu) -> leaves +120 Xu & unlocks Python 7d
  const starter7d = calculateOrderBundleBreakdown({
    packageId: 'starter_300',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_7d',
    permanentSubjects: ['blockly'],
  });
  assert.equal(starter7d.valid, true);
  assert.equal(starter7d.passCostCoins, 260);
  assert.equal(starter7d.netWalletCoins, 120);

  // Starter 300 cannot afford 30d pass (590 Xu > 380 Xu)
  const starter30d = calculateOrderBundleBreakdown({
    packageId: 'starter_300',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_30d',
    permanentSubjects: ['blockly'],
  });
  assert.equal(starter30d.valid, false);

  // Champion 2200 (3000 Xu) + all 3 subjects 30d where blockly is permanent -> charges 2-subject Combo (-15% = 1005 Xu)
  const settled = settlePaidOrderWallet({
    coinBalance: 50,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    order: {
      packageId: 'champion_2200',
      autoUnlockMode: 'all_subjects',
      targetSubject: '',
      targetPassPlan: 'pass_30d',
    },
    nowMs: baseNow,
  });
  assert.equal(settled.ok, true);
  if (!settled.ok) return;
  // 50 + 3000 - getComboAllPassesCoinPrice('pass_30d', 2) [1005] = 2045 Xu
  assert.equal(settled.coinBalance, 2045);
  assert.equal(isSubjectPassActive(settled.subjectPasses, 'scratch', baseNow + 1000), true);
  assert.equal(isSubjectPassActive(settled.subjectPasses, 'python', baseNow + 1000), true);
  assert.equal(settled.subjectPasses.blockly, undefined);
  assert.deepEqual(settled.unlockedPassSubjects, ['scratch', 'python']);
});

test('openKidMysteryGiftBox unlocks kid 3D avatars and falls back to AI credits when all owned', () => {
  const insufficient = openKidMysteryGiftBox({
    coinBalance: KID_MYSTERY_GIFT_PRICE_COINS - 1,
    unlockedAvatars: [],
    unlockedSubjects: [],
    aiProCredits: 5,
    randomSeed: 0.1,
  });
  assert.equal(insufficient.ok, false);

  const gift1 = openKidMysteryGiftBox({
    coinBalance: 200,
    unlockedAvatars: [],
    unlockedSubjects: [],
    aiProCredits: 5,
    randomSeed: 0.0,
  });
  assert.equal(gift1.ok, true);
  if (gift1.ok) {
    assert.equal(gift1.coinBalance, 200 - KID_MYSTERY_GIFT_PRICE_COINS);
    assert.equal(gift1.rewardAvatarId, 'kid_ninja_3d');
    assert.ok(gift1.unlockedAvatars.includes('kid_ninja_3d'));
  }

  const allAvatarIds = EXCLUSIVE_3D_AVATAR_OFFERS.map((a) => a.id);
  const giftAllOwned = openKidMysteryGiftBox({
    coinBalance: 150,
    unlockedAvatars: allAvatarIds,
    unlockedSubjects: [],
    aiProCredits: 5,
  });
  assert.equal(giftAllOwned.ok, true);
  if (giftAllOwned.ok) {
    assert.equal(giftAllOwned.bonusAiCredits, KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS);
    assert.equal(giftAllOwned.aiProCredits, 5 + KID_MYSTERY_GIFT_ALL_OWNED_AI_BONUS);
  }
});

test('Combo all-subject Xu purchase and starter AI Tutor Pro pack work cleanly', () => {
  const baseNow = Date.parse('2026-12-01T00:00:00.000Z');

  // Starter 5 AI Tutor Pro credits for 40 Xu
  const aiStarter = buyAiProPackWithCoins({
    packId: 'ai_pack_5',
    coinBalance: 55,
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(aiStarter.ok, true);
  if (aiStarter.ok) {
    assert.equal(aiStarter.coinBalance, 15);
    assert.equal(aiStarter.aiProCredits, 10);
  }

  // Discounted combo prices
  assert.equal(getComboAllPassesCoinPrice('pass_24h', 3), 220);
  assert.equal(getComboAllPassesCoinPrice('pass_7d', 3), 650);
  assert.equal(getComboAllPassesCoinPrice('pass_30d', 3), 1490);
  assert.equal(getComboAllPassesCoinPrice('pass_24h', 2), 155);

  // Insufficient coins fails cleanly
  const lowCombo = activateAllPassesWithCoins({
    planId: 'pass_24h',
    coinBalance: 140,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(lowCombo.ok, false);

  // 2 unowned subjects (scratch + python) 24h combo costs 155 Xu and opens both
  const combo2 = activateAllPassesWithCoins({
    planId: 'pass_24h',
    coinBalance: 175,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(combo2.ok, true);
  if (combo2.ok) {
    assert.equal(combo2.coinBalance, 20);
    assert.deepEqual(combo2.activatedSubjects, ['scratch', 'python']);
    assert.equal(isSubjectPassActive(combo2.subjectPasses, 'scratch', baseNow + 1000), true);
    assert.equal(isSubjectPassActive(combo2.subjectPasses, 'python', baseNow + 1000), true);
    assert.equal(combo2.subjectPasses.blockly, undefined);
  }

  // All 3 permanent -> rejected cleanly
  const allOwned = activateAllPassesWithCoins({
    planId: 'pass_7d',
    coinBalance: 1000,
    currentPermanentSubjects: ['scratch', 'blockly', 'python'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(allOwned.ok, false);
});

test('Editable pricing overrides, revenue reporting, referral codes, and mission keys work cleanly', () => {
  const customPricing = sanitizeEconomyPricing({
    ...DEFAULT_ECONOMY_PRICING,
    packages: [
      { id: 'starter_300', title: 'Gói Tết Nhí', coins: 400, bonusCoins: 50, priceVnd: 59000 },
    ],
    passPricesCoins: { pass_24h: 100, pass_7d: 300, pass_30d: 680 },
  });
  const pkgs = resolveCoinTopUpPackages(customPricing);
  const starter = pkgs.find((p) => p.id === 'starter_300')!;
  assert.equal(starter.priceVnd, 59000);
  assert.equal(starter.coins, 400);
  assert.equal(starter.bonusCoins, 50);

  const customBreakdown = calculateOrderBundleBreakdown({
    packageId: 'starter_300',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_7d',
    permanentSubjects: [],
    pricing: customPricing,
  });
  assert.equal(customBreakdown.valid, true);
  assert.equal(customBreakdown.passCostCoins, 300);
  assert.equal(customBreakdown.netWalletCoins, 150);

  assert.equal(generatePersonalReferralCode('te-210404'), 'REF-TE210404');
  const now = new Date('2026-12-03T05:00:00.000Z');
  assert.equal(getMissionPeriodKey('daily_checkin', now), 'daily_checkin:2026-12-03');
  assert.equal(getMissionPeriodKey('weekly_high_score', now), 'weekly_high_score:2026-W49');

  const mkOrder = (id: string, amountVnd: number, paidAt: string, status: 'paid' | 'pending', txRef = ''): PaymentOrder => ({
    id,
    userId: 'u1',
    studentCode: 'TE-100001',
    userName: 'Hoc Sinh A',
    userEmail: '',
    packageId: 'conqueror_900',
    packageTitle: 'Gói Tăng Tốc',
    coins: 1000,
    bonusCoins: 180,
    amountVnd,
    transferCode: 'HKICOTEST1',
    bankCode: 'BIDV',
    bankAccountNumber: '8810638188',
    bankAccountName: 'NGUYEN THANH LUAN',
    autoUnlockMode: 'coins_only',
    targetSubject: '',
    targetPassPlan: '',
    status,
    fulfilled: status === 'paid',
    studentReportedPaidAt: null,
    paidAt,
    confirmedByUid: 'admin',
    webhookTxRef: txRef,
    note: '',
    createdAt: paidAt,
    updatedAt: paidAt,
  });

  const report = computeRevenueReport(
    [
      mkOrder('o1', 119000, '2026-12-03T04:00:00.000Z', 'paid', 'SP_1'),
      mkOrder('o2', 49000, '2026-11-15T04:00:00.000Z', 'paid', ''),
      mkOrder('o3', 249000, '2026-12-02T04:00:00.000Z', 'pending', ''),
    ],
    '2026-12',
    now
  );
  assert.equal(report.todayVnd, 119000);
  assert.equal(report.selectedMonthVnd, 119000);
  assert.equal(report.yearVnd, 168000);
  assert.equal(report.yearCount, 2);
  assert.equal(report.autoMatchedCount, 1);
  assert.equal(report.monthlyBuckets.length, 2);
});

test('buildUserWalletUpdatePayload rejects NaN/Infinity, clamps bounds, and strips disallowed fields', () => {
  const emptyRes = buildUserWalletUpdatePayload(
    {
      coinBalance: Number.NaN,
      aiProCredits: Number.POSITIVE_INFINITY,
    },
    normalizeAvatarId
  );
  assert.equal(emptyRes.hasFields, false);
  assert.deepEqual(emptyRes.payload, {});

  const validRes = buildUserWalletUpdatePayload(
    {
      coinBalance: 500.6,
      aiProCredits: 999999,
      lastDailyCoinResetKey: '  2026-12-03-extra-long-key  ',
      lastWeeklyCoinResetKey: '2026-W49',
      unlockedSubjects: ['python', 'invalid' as CourseSubject, 'python', 'scratch'],
      subjectPasses: {
        python: '2026-12-10T00:00:00.000Z',
        scratch: 'not-a-date',
      },
      unlockedAvatars: ['mecha_fox_3d', 'unknown_avatar' as AvatarId],
      avatarId: 'teacher_mentor_3d',
    },
    normalizeAvatarId
  );
  assert.equal(validRes.hasFields, true);
  assert.equal(validRes.payload.coinBalance, 501);
  assert.equal(validRes.payload.aiProCredits, 10000);
  assert.equal(validRes.payload.lastDailyCoinResetKey, '2026-12-03-extra');
  assert.equal(validRes.payload.lastWeeklyCoinResetKey, '2026-W49');
  assert.deepEqual(validRes.payload.unlockedSubjects, ['python', 'scratch']);
  assert.deepEqual(validRes.payload.subjectPasses, {
    python: '2026-12-10T00:00:00.000Z',
  });
  assert.deepEqual(validRes.payload.unlockedAvatars, ['mecha_fox_3d', 'owl']);
  assert.equal(validRes.payload.avatarId, 'teacher_mentor_3d');
});

test('Long-term 90d Semester and 365d Full-Year passes and Best Value Xu metrics work cleanly', () => {
  const pkgs = resolveCoinTopUpPackages(DEFAULT_ECONOMY_PRICING);
  const metrics = computeTopUpPackageValueMetrics(pkgs, DEFAULT_ECONOMY_PRICING);
  const starter = metrics.get('starter_300')!;
  const conqueror = metrics.get('conqueror_900')!;
  const champion = metrics.get('champion_2200')!;

  assert.equal(starter.isBestValue, false);
  assert.equal(conqueror.isPopular, true);
  assert.equal(champion.isBestValue, true);
  assert.ok(champion.vndPerCoin < conqueror.vndPerCoin && conqueror.vndPerCoin < starter.vndPerCoin);
  assert.ok(champion.savingsPercentVsStarter >= 30);
  assert.ok(champion.bonusValueVnd >= 50_000);

  // Conqueror (1,180 Xu) fits 90-day Semester pass (990 Xu) + 190 Xu surplus
  const semesterBreakdown = calculateOrderBundleBreakdown({
    packageId: 'conqueror_900',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_90d',
    permanentSubjects: [],
  });
  assert.equal(semesterBreakdown.valid, true);
  assert.equal(semesterBreakdown.passCostCoins, 990);
  assert.equal(semesterBreakdown.netWalletCoins, 190);

  // Champion (3,000 Xu) fits 365-day Full-Year pass (1,990 Xu) + 1,010 Xu surplus
  const yearBreakdown = calculateOrderBundleBreakdown({
    packageId: 'champion_2200',
    autoUnlockMode: 'single_subject',
    targetSubject: 'blockly',
    targetPassPlan: 'pass_365d',
    permanentSubjects: [],
  });
  assert.equal(yearBreakdown.valid, true);
  assert.equal(yearBreakdown.passCostCoins, 1990);
  assert.equal(yearBreakdown.netWalletCoins, 1010);

  // Champion (3,000 Xu) also fits Combo 3-subject 90-day Semester pass (2,390 Xu) + 610 Xu surplus
  const combo90Breakdown = calculateOrderBundleBreakdown({
    packageId: 'champion_2200',
    autoUnlockMode: 'all_subjects',
    targetPassPlan: 'pass_90d',
    permanentSubjects: [],
  });
  assert.equal(combo90Breakdown.valid, true);
  assert.equal(combo90Breakdown.passCostCoins, 2390);
  assert.equal(combo90Breakdown.netWalletCoins, 610);

  const nowMs = Date.parse('2026-12-05T00:00:00.000Z');
  const settled = settlePaidOrderWallet({
    coinBalance: 100,
    currentPermanentSubjects: [],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: ['owl'],
    aiProCredits: 3,
    order: {
      packageId: 'champion_2200',
      autoUnlockMode: 'single_subject',
      targetSubject: 'blockly',
      targetPassPlan: 'pass_365d',
    },
    nowMs,
  });
  assert.equal(settled.ok, true);
  if (settled.ok) {
    assert.equal(settled.coinBalance, 1110);
    assert.equal(settled.passPlanApplied, 'pass_365d');
    const expMs = Date.parse(settled.subjectPasses.blockly ?? '');
    assert.equal(Math.round((expMs - nowMs) / (24 * 3600_000)), 365);
  }
});

test('Smart periodic rating prompt enforces dwell, snooze, and periodic re-check + trend analytics', () => {
  const DAY = 24 * 60 * 60 * 1000;
  const t0 = Date.parse('2026-11-01T00:00:00.000Z');
  let state = createDefaultSmartRatingState(t0);

  // Never pops up immediately on arrival (dwell < 45s)
  const arrival = evaluateSmartRatingPrompt({
    state: { ...state, activeSecondsTotal: 300 },
    nowMs: t0 + 10_000,
    sessionDwellSec: 15,
    completedExamsCount: 2,
    userRole: 'student',
    isBusyOrInExam: false,
  });
  assert.equal(arrival.shouldPrompt, false);

  // Never pops up during active exam or for superadmin
  const inExam = evaluateSmartRatingPrompt({
    state: { ...state, activeSecondsTotal: 300 },
    nowMs: t0 + 60_000,
    sessionDwellSec: 60,
    completedExamsCount: 1,
    userRole: 'student',
    isBusyOrInExam: true,
  });
  assert.equal(inExam.shouldPrompt, false);

  // Triggers first milestone after >= 180s active usage & >= 45s dwell
  const firstPrompt = evaluateSmartRatingPrompt({
    state: { ...state, activeSecondsTotal: 195 },
    nowMs: t0 + 195_000,
    sessionDwellSec: 60,
    completedExamsCount: 0,
    userRole: 'student',
    isBusyOrInExam: false,
  });
  assert.equal(firstPrompt.shouldPrompt, true);
  assert.equal(firstPrompt.reason, 'first_usage_milestone');

  // Snooze suppresses for 3 days
  state = markSmartRatingSnoozed({ ...state, activeSecondsTotal: 195 }, t0 + 200_000);
  const duringSnooze = evaluateSmartRatingPrompt({
    state,
    nowMs: t0 + 2 * DAY,
    sessionDwellSec: 90,
    completedExamsCount: 1,
    userRole: 'student',
    isBusyOrInExam: false,
  });
  assert.equal(duringSnooze.shouldPrompt, false);

  // Submit a 3-star rating → triggers periodic re-check after 7 days (faster follow-up for <=3★)
  state = markSmartRatingSubmitted(state, 3, 1, t0 + 4 * DAY);
  const tooEarlyRecheck = evaluateSmartRatingPrompt({
    state: { ...state, activeSecondsSinceLastRating: 240 },
    nowMs: t0 + 9 * DAY,
    sessionDwellSec: 60,
    completedExamsCount: 2,
    userRole: 'student',
    isBusyOrInExam: false,
  });
  assert.equal(tooEarlyRecheck.shouldPrompt, false);

  const dueRecheck = evaluateSmartRatingPrompt({
    state: { ...state, activeSecondsSinceLastRating: 240 },
    nowMs: t0 + 12 * DAY,
    sessionDwellSec: 60,
    completedExamsCount: 2,
    userRole: 'student',
    isBusyOrInExam: false,
  });
  assert.equal(dueRecheck.shouldPrompt, true);
  assert.equal(dueRecheck.reason, 'periodic_recheck');
  assert.equal(dueRecheck.previousStars, 3);
  assert.equal(dueRecheck.cycleNumber, 2);

  // Trend analytics tracks 30-day delta and repeat-rater improvement (3★ -> 5★ = +2★)
  const nowMs = Date.parse('2026-12-05T00:00:00.000Z');
  const mkRating = (
    id: string,
    userId: string,
    stars: 1 | 2 | 3 | 4 | 5,
    createdAt: string
  ): WebsiteRatingRecord => ({
    id,
    userId,
    visitorId: userId,
    userRole: 'student',
    userName: `Hoc Sinh ${userId}`,
    userCode: userId,
    userEmail: `${userId}@example.com`,
    stars,
    comment: '',
    autoReplyMessage: 'Cảm ơn bạn',
    requiresFollowUp: stars < 3,
    followUpQuestion: '',
    followUpAnswer: '',
    followUpAnsweredAt: null,
    superadminReply: '',
    superadminRepliedAt: null,
    superadminRepliedBy: '',
    createdAt,
    updatedAt: createdAt,
  });

  const trends = computeRatingSatisfactionTrends(
    [
      mkRating('r1', 'stu1', 3, '2026-10-20T00:00:00.000Z'),
      mkRating('r2', 'stu1', 5, '2026-12-01T00:00:00.000Z'),
      mkRating('r3', 'stu2', 4, '2026-10-25T00:00:00.000Z'),
      mkRating('r4', 'stu2', 4, '2026-12-02T00:00:00.000Z'),
    ],
    nowMs
  );
  assert.equal(trends.recent30dCount, 2);
  assert.equal(trends.recent30dAvg, 4.5);
  assert.equal(trends.previous30dCount, 2);
  assert.equal(trends.previous30dAvg, 3.5);
  assert.equal(trends.avgDelta, 1);
  assert.equal(trends.repeatRatersCount, 2);
  assert.equal(trends.improvedCount, 1);
  assert.equal(trends.steadyCount, 1);
  assert.equal(trends.declinedCount, 0);
  const stu1Journey = trends.repeatJourneys.find((j) => j.userKey === 'stu1');
  assert.ok(stu1Journey);
  assert.equal(stu1Journey.deltaStars, 2);
});




