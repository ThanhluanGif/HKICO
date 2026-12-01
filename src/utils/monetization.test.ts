import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyCoinTopUpPackage,
  buyAiProPackWithCoins,
  calculateExamCoinReward,
  canGuestOpenLesson,
  createEmptyGuestUsage,
  getGuestRemainingQuotas,
  GUEST_QUOTAS,
  isAvatarUnlocked,
  unlockAvatarWithCoins,
  unlockSubjectWithCoins,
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

test('Wallet mutations deduct coins, prevent duplicate purchases, and block low balance', () => {
  const buyAvatar = unlockAvatarWithCoins({
    avatarId: 'mecha_fox_3d',
    coinBalance: 150,
    unlockedAvatars: [],
    unlockedSubjects: [],
    aiProCredits: 5,
  });
  assert.equal(buyAvatar.ok, true);
  if (buyAvatar.ok) {
    assert.equal(buyAvatar.coinBalance, 30);
    assert.deepEqual(buyAvatar.unlockedAvatars, ['mecha_fox_3d']);
  }

  const lowBalance = unlockSubjectWithCoins({
    subject: 'python',
    coinBalance: 100,
    currentAllowedSubjects: ['blockly'],
    unlockedSubjects: [],
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(lowBalance.ok, false);

  const unlockPython = unlockSubjectWithCoins({
    subject: 'python',
    coinBalance: 700,
    currentAllowedSubjects: ['blockly'],
    unlockedSubjects: [],
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(unlockPython.ok, true);
  if (unlockPython.ok) {
    assert.equal(unlockPython.coinBalance, 50);
    assert.deepEqual(unlockPython.unlockedSubjects, ['python']);
  }

  const aiPack = buyAiProPackWithCoins({
    packId: 'ai_pack_20',
    coinBalance: 100,
    unlockedSubjects: [],
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(aiPack.ok, true);
  if (aiPack.ok) {
    assert.equal(aiPack.coinBalance, 10);
    assert.equal(aiPack.aiProCredits, 25);
  }

  const topUp = applyCoinTopUpPackage({
    packageId: 'conqueror_1500',
    coinBalance: 50,
    unlockedSubjects: [],
    unlockedAvatars: [],
    aiProCredits: 5,
  });
  assert.equal(topUp.ok, true);
  if (topUp.ok) {
    assert.equal(topUp.coinBalance, 1750);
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
