import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAttemptXpAward,
  getLevelProgress,
  reconcileGamificationStats,
  sanitizePublicDisplayName,
} from './gamificationXp';
import { ExamAttempt } from '../types/exam';

function makeAttempt(overrides: Partial<ExamAttempt> = {}): ExamAttempt {
  return {
    id: 'att-1',
    examId: 1,
    examTitle: 'Đề số 1 - Blockly',
    mode: 'mock',
    studentName: 'Minh Anh',
    studentSchool: 'THCS Demo',
    startedAt: '2026-12-05T02:00:00.000Z',
    completedAt: '2026-12-05T02:15:00.000Z',
    durationSeconds: 900,
    timeLimitSeconds: 3600,
    timedOut: false,
    score: {
      correctCount: 18,
      wrongCount: 2,
      skippedCount: 0,
      totalQuestions: 20,
      basePoints: 16,
      correctPointsTotal: 36,
      wrongPenaltyTotal: 2,
      finalScore: 50,
      maxScore: 56,
      accuracyPercent: 90,
      predictedAward: 'Huy chương Vàng',
    },
    answers: Array.from({ length: 20 }, (_, i) => ({
      questionId: `q-${i + 1}`,
      examId: 1,
      questionNumber: i + 1,
      selectedOption: 'A',
      correctOption: 'A',
      isCorrect: i < 18,
      isSkipped: false,
      topic: 'loops',
    })),
    ...overrides,
  };
}

test('XP level curve advances deterministically and calculates progress bar', () => {
  const lv1 = getLevelProgress(0);
  assert.equal(lv1.level, 1);
  assert.equal(lv1.nextLevelRequiredXp, 100);
  assert.equal(lv1.progressPercent, 0);

  const lv2 = getLevelProgress(120);
  assert.equal(lv2.level, 2);
  assert.equal(lv2.currentLevelXp, 20);
  assert.equal(lv2.nextLevelRequiredXp, 140);
});

test('Attempt XP award includes completion, accuracy, and 100% bonuses', () => {
  const att90 = makeAttempt();
  const xp90 = computeAttemptXpAward(att90);
  assert.equal(xp90.totalXp, 30 + 18 * 4 + 25);

  const att100 = makeAttempt({
    score: {
      ...att90.score,
      correctCount: 20,
      wrongCount: 0,
      accuracyPercent: 100,
    },
  });
  const xp100 = computeAttemptXpAward(att100);
  assert.equal(xp100.perfectBonusXp, 25);
});

test('Reconcile streak increments consecutively and resets weekly XP on new week', () => {
  const att = makeAttempt();
  const res = reconcileGamificationStats({
    existingXp: 50,
    existingStreakDays: 2,
    existingLongestStreak: 4,
    existingLastStudyDateKey: '2026-12-04',
    existingWeeklyXp: 99,
    existingWeeklyXpWeekKey: '2026-W48',
    existingBadgeIds: [],
    allAttempts: [att],
    allExams: [],
    newAttempt: att,
    now: new Date('2026-12-05T03:00:00.000Z'),
  });

  assert.equal(res.streakDays, 3);
  assert.equal(res.longestStreak, 4);
  assert.equal(res.lastStudyDateKey, '2026-12-05');
  assert.equal(res.xpGained, 127);
  assert.equal(res.xp, 177);
  assert.equal(res.level, 2);
  assert.equal(res.weeklyXp, 127);
  assert.ok(res.badgeIds.includes('first_exam'));
});

test('sanitizePublicDisplayName strips email addresses for privacy', () => {
  assert.equal(sanitizePublicDisplayName('minhanh@gmail.com'), 'minhanh');
  assert.equal(sanitizePublicDisplayName('Nguyễn Minh Anh'), 'Nguyễn Minh Anh');
});
