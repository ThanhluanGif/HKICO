import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExamAttempt } from '../types/exam';
import {
  claimDailyQuestChest,
  evaluateDailyQuests,
  getLocalDateKey,
} from './dailyQuests';
import { computeEarnedStudentXu, EMPTY_VIRTUAL_WALLET } from './roleHubLogic';

const now = new Date('2026-12-10T09:00:00+07:00');
const todayKey = getLocalDateKey(now);

const sampleAttempt: ExamAttempt = {
  id: 'att-today-1',
  examId: 1,
  examTitle: 'Đề Blockly 1',
  mode: 'practice',
  studentName: 'Minh An',
  studentSchool: 'SteamLab',
  startedAt: now.toISOString(),
  completedAt: now.toISOString(),
  durationSeconds: 600,
  timeLimitSeconds: 2400,
  timedOut: false,
  answers: [],
  score: {
    basePoints: 0,
    correctPointsTotal: 32,
    wrongPenaltyTotal: 0,
    correctCount: 16,
    wrongCount: 4,
    skippedCount: 0,
    totalQuestions: 20,
    finalScore: 32,
    maxScore: 40,
    accuracyPercent: 80,
    predictedAward: 'Gold',
  },
};

test('evaluateDailyQuests tracks 3 daily quests and unlocks +25 Xu chest once all 3 pass', () => {
  const incomplete = evaluateDailyQuests({
    attempts: [sampleAttempt],
    completedCodeLabToday: false,
    spacedReviewDueCount: 2,
    claimedQuestDates: [],
    now,
  });
  assert.equal(incomplete.completedCount, 2);
  assert.equal(incomplete.allCompleted, false);

  const blockedClaim = claimDailyQuestChest({
    wallet: EMPTY_VIRTUAL_WALLET,
    summary: incomplete,
  });
  assert.equal(blockedClaim.ok, false);

  const complete = evaluateDailyQuests({
    attempts: [sampleAttempt],
    completedCodeLabToday: true,
    spacedReviewDueCount: 0,
    claimedQuestDates: [],
    now,
  });
  assert.equal(complete.completedCount, 3);
  assert.equal(complete.allCompleted, true);

  const claimed = claimDailyQuestChest({
    wallet: EMPTY_VIRTUAL_WALLET,
    summary: complete,
  });
  assert.equal(claimed.ok, true);
  if (claimed.ok) {
    assert.deepEqual(claimed.wallet.claimedQuestDates, [todayKey]);

    const afterClaim = evaluateDailyQuests({
      attempts: [sampleAttempt],
      completedCodeLabToday: true,
      spacedReviewDueCount: 0,
      claimedQuestDates: claimed.wallet.claimedQuestDates,
      now,
    });
    assert.equal(afterClaim.chestClaimedToday, true);

    const dup = claimDailyQuestChest({
      wallet: claimed.wallet,
      summary: afterClaim,
    });
    assert.equal(dup.ok, false);

    // Earned Xu includes +25 Xu for claimed daily chest
    const baseXu = computeEarnedStudentXu({
      attempts: [sampleAttempt],
      streakDays: 1,
      completedLabCount: 1,
      claimedQuestCount: 0,
    });
    const withChestXu = computeEarnedStudentXu({
      attempts: [sampleAttempt],
      streakDays: 1,
      completedLabCount: 1,
      claimedQuestCount: claimed.wallet.claimedQuestDates?.length ?? 0,
    });
    assert.equal(withChestXu - baseXu, 25);
  }
});
