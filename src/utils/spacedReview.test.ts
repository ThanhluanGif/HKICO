import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExamAttempt } from '../types/exam';
import { buildSpacedReviewSummary } from './spacedReview';

function makeReviewAttempt(
  id: string,
  completedAt: string,
  items: Array<{ questionId: string; isCorrect: boolean; isSkipped?: boolean }>
): ExamAttempt {
  return {
    id,
    examId: 1,
    examTitle: `Attempt ${id}`,
    mode: 'practice',
    studentName: 'Học sinh Test',
    studentSchool: 'THCS Demo',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 180,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: items.filter((i) => i.isCorrect).length,
      wrongCount: items.filter((i) => !i.isCorrect && !i.isSkipped).length,
      skippedCount: items.filter((i) => i.isSkipped).length,
      totalQuestions: items.length,
      basePoints: items.length,
      correctPointsTotal: 0,
      wrongPenaltyTotal: 0,
      finalScore: 0,
      maxScore: 100,
      accuracyPercent: 0,
      predictedAward: 'Giải Khuyến khích',
    },
    answers: items.map((item, idx) => ({
      examId: 1,
      questionId: item.questionId,
      questionNumber: idx + 1,
      selectedOption: item.isSkipped ? null : item.isCorrect ? 'A' : 'B',
      correctOption: 'A',
      isCorrect: item.isCorrect,
      isSkipped: Boolean(item.isSkipped),
      topic: 'loops',
      difficulty: 'basic',
    })),
  };
}

test('spacedReview advances 1 -> 3 -> 7 days -> mastered and resets to 1 on wrong', () => {
  const day0 = '2026-12-01T08:00:00.000Z';
  const day1 = '2026-12-02T09:00:00.000Z';
  const day4 = '2026-12-05T09:00:00.000Z';
  const day11 = '2026-12-12T09:00:00.000Z';

  // Wrong at Day 0 -> stage 1, due Day 1
  const att0 = makeReviewAttempt('a0', day0, [{ questionId: 'q1', isCorrect: false }]);
  const s0 = buildSpacedReviewSummary({
    attempts: [att0],
    nowMs: Date.parse('2026-12-01T12:00:00.000Z'),
  });
  assert.equal(s0.dueItems.length, 0);
  assert.equal(s0.upcomingItems[0]?.stageDays, 1);

  const sDueDay1 = buildSpacedReviewSummary({
    attempts: [att0],
    nowMs: Date.parse(day1),
  });
  assert.equal(sDueDay1.dueItems.length, 1);
  assert.equal(sDueDay1.dueItems[0].stageDays, 1);

  // Answered correctly at Day 1 -> stage 3, due Day 4
  const att1 = makeReviewAttempt('a1', day1, [{ questionId: 'q1', isCorrect: true }]);
  const s2 = buildSpacedReviewSummary({
    attempts: [att0, att1],
    nowMs: Date.parse('2026-12-04T00:00:00.000Z'),
  });
  assert.equal(s2.dueItems.length, 0);
  assert.equal(s2.upcomingItems[0]?.stageDays, 3);

  // Answered correctly at Day 4 -> stage 7, due Day 11
  const att2 = makeReviewAttempt('a2', day4, [{ questionId: 'q1', isCorrect: true }]);
  const s3 = buildSpacedReviewSummary({
    attempts: [att0, att1, att2],
    nowMs: Date.parse(day11),
  });
  assert.equal(s3.dueItems.length, 1);
  assert.equal(s3.dueItems[0].stageDays, 7);

  // Answered correctly at Day 11 -> mastered
  const att3 = makeReviewAttempt('a3', day11, [{ questionId: 'q1', isCorrect: true }]);
  const s4 = buildSpacedReviewSummary({
    attempts: [att0, att1, att2, att3],
    nowMs: Date.parse('2026-12-20T00:00:00.000Z'),
  });
  assert.equal(s4.dueItems.length, 0);
  assert.equal(s4.masteredCount, 1);

  // Missed again -> resets back to stage 1
  const att4 = makeReviewAttempt('a4', '2026-12-13T08:00:00.000Z', [
    { questionId: 'q1', isCorrect: false },
  ]);
  const s5 = buildSpacedReviewSummary({
    attempts: [att0, att1, att2, att3, att4],
    nowMs: Date.parse('2026-12-15T00:00:00.000Z'),
  });
  assert.equal(s5.dueItems.length, 1);
  assert.equal(s5.dueItems[0].stageDays, 1);
});

test('spacedReview enforces max 10 items per day and excludes flagged questions', () => {
  const items = Array.from({ length: 14 }, (_, idx) => ({
    questionId: `q_${idx + 1}`,
    isCorrect: false,
  }));
  const att = makeReviewAttempt('bulk', '2026-12-01T08:00:00.000Z', items);

  const summary = buildSpacedReviewSummary({
    attempts: [att],
    flaggedQuestionIds: new Set(['q_1', 'q_2']),
    nowMs: Date.parse('2026-12-03T08:00:00.000Z'),
    maxDaily: 10,
  });

  assert.equal(summary.skippedFlaggedCount, 2);
  assert.equal(summary.dueItems.length, 10);
  assert.ok(!summary.dueItems.some((i) => i.questionId === 'q_1' || i.questionId === 'q_2'));
  assert.equal(summary.totalPendingCount, 12);
});
