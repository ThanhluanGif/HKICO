import test from 'node:test';
import assert from 'node:assert/strict';
import {
  activateAllPassesWithCoins,
  activatePracticePassWithCoins,
  applyCoinTopUpPackage,
  buildSePayQrImageUrl,
  buildVietQrImageUrl,
  buyAiProPackWithCoins,
  calculateExamCoinReward,
  calculateOrderBundleBreakdown,
  canGuestOpenLesson,
  createEmptyGuestUsage,
  DAILY_REFILL_CAP,
  evaluateAutomaticCoinResets,
  EXCLUSIVE_3D_AVATAR_OFFERS,
  formatCountdownDurationVi,
  generatePaymentTransferCode,
  getActivePassSubjects,
  getComboAllPassesCoinPrice,
  getGmt7DateKey,
  getGmt7WeekKey,
  getGuestRemainingQuotas,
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
  sanitizeSubjectPasses,
  settlePaidOrderWallet,
  unlockAvatarWithCoins,
} from './monetization';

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

  // Daily refill restores up to 30 Xu when below threshold
  const dailyRefill = evaluateAutomaticCoinResets({
    coinBalance: 5,
    lastDailyCoinResetKey: '2026-12-01',
    lastWeeklyCoinResetKey: '2026-W49',
    now: new Date('2026-12-02T03:00:00.000Z'),
  });
  assert.equal(dailyRefill.didChange, true);
  assert.equal(dailyRefill.dailyAdded, 25);
  assert.equal(dailyRefill.nextCoinBalance, DAILY_REFILL_CAP);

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

  // Weekly reset awards +80 Xu (and lifts low wallets to >= 100 Xu)
  const weeklyReset = evaluateAutomaticCoinResets({
    coinBalance: 10,
    lastDailyCoinResetKey: '2026-12-06',
    lastWeeklyCoinResetKey: '2026-W49',
    now: monMidnightGmt7,
  });
  assert.equal(weeklyReset.weeklyAdded, 90);
  assert.equal(weeklyReset.dailyAdded, 0);
  assert.equal(weeklyReset.nextCoinBalance, 100);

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

  // Activate 24h Python pass
  const firstPass = activatePracticePassWithCoins({
    subject: 'python',
    planId: 'pass_24h',
    coinBalance: 300,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(firstPass.ok, true);
  if (!firstPass.ok) return;
  assert.equal(firstPass.coinBalance, 240);
  assert.equal(isSubjectPassActive(firstPass.subjectPasses, 'python', baseNow + 1000), true);
  assert.deepEqual(getActivePassSubjects(firstPass.subjectPasses, baseNow + 1000), ['python']);
  assert.ok(getSubjectPassRemainingLabel(firstPass.subjectPasses, 'python', baseNow + 1000));

  // Stack another 7d pass on top of remaining 24h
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
  assert.equal(extendedPass.coinBalance, 60);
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
    coinBalance: 100,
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
    assert.equal(topUp.coinBalance, 1100);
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

  // Starter 300 (330 Xu) + 7d single subject (180 Xu) -> leaves +150 Xu & unlocks Python 7d
  const starter7d = calculateOrderBundleBreakdown({
    packageId: 'starter_300',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_7d',
    permanentSubjects: ['blockly'],
  });
  assert.equal(starter7d.valid, true);
  assert.equal(starter7d.passCostCoins, 180);
  assert.equal(starter7d.netWalletCoins, 150);

  // Starter 300 cannot afford 30d pass (390 Xu > 330 Xu)
  const starter30d = calculateOrderBundleBreakdown({
    packageId: 'starter_300',
    autoUnlockMode: 'single_subject',
    targetSubject: 'python',
    targetPassPlan: 'pass_30d',
    permanentSubjects: ['blockly'],
  });
  assert.equal(starter30d.valid, false);

  // Champion 2200 (2650 Xu) + all 3 subjects 30d where blockly is permanent -> only charges 2 subjects (780 Xu)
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
  // 50 + 2650 - (390 * 2) = 1920 Xu
  assert.equal(settled.coinBalance, 1920);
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

  // Starter 5 AI Tutor Pro credits for 25 Xu
  const aiStarter = buyAiProPackWithCoins({
    packId: 'ai_pack_5',
    coinBalance: 40,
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
  assert.equal(getComboAllPassesCoinPrice('pass_24h', 3), 150);
  assert.equal(getComboAllPassesCoinPrice('pass_7d', 3), 450);
  assert.equal(getComboAllPassesCoinPrice('pass_30d', 3), 990);
  assert.equal(getComboAllPassesCoinPrice('pass_24h', 2), 100);

  // Insufficient coins fails cleanly
  const lowCombo = activateAllPassesWithCoins({
    planId: 'pass_24h',
    coinBalance: 90,
    currentPermanentSubjects: ['blockly'],
    unlockedSubjects: [],
    subjectPasses: {},
    unlockedAvatars: [],
    aiProCredits: 5,
    nowMs: baseNow,
  });
  assert.equal(lowCombo.ok, false);

  // 2 unowned subjects (scratch + python) 24h combo costs 100 Xu and opens both
  const combo2 = activateAllPassesWithCoins({
    planId: 'pass_24h',
    coinBalance: 120,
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


