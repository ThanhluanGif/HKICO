import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExamAttempt } from '../types/exam';
import {
  evaluateStudentStreakAndBadges,
  toVnDateKey,
} from './streakAndBadges';

function makeAttempt(
  id: string,
  completedAt: string,
  overrides: {
    examId?: number | string;
    examTitle?: string;
    accuracyPercent?: number;
    totalQuestions?: number;
    contestCode?: string;
  } = {}
): ExamAttempt {
  const totalQuestions = overrides.totalQuestions ?? 10;
  const accuracy = overrides.accuracyPercent ?? 80;
  return {
    id,
    examId: (overrides.examId ?? 1) as ExamAttempt['examId'],
    examTitle: overrides.examTitle ?? 'Đề mẫu 1',
    mode: 'mock',
    studentName: 'HS Test',
    studentSchool: 'THCS Demo',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 300,
    timeLimitSeconds: 1800,
    timedOut: false,
    contestCode: overrides.contestCode,
    score: {
      correctCount: Math.round((accuracy / 100) * totalQuestions),
      wrongCount: Math.max(0, totalQuestions - Math.round((accuracy / 100) * totalQuestions)),
      skippedCount: 0,
      totalQuestions,
      basePoints: totalQuestions,
      correctPointsTotal: accuracy,
      wrongPenaltyTotal: 0,
      finalScore: accuracy,
      maxScore: 100,
      accuracyPercent: accuracy,
      predictedAward: 'Giải Bạc',
    },
    answers: [
      {
        examId: 1,
        questionId: 'b_e1_q1',
        questionNumber: 1,
        selectedOption: accuracy === 0 ? 'B' : 'A',
        correctOption: 'A',
        isCorrect: accuracy > 0,
        isSkipped: false,
        topic: 'loops',
      },
    ],
  };
}

test('toVnDateKey handles UTC midnight boundary consistently in UTC+7', () => {
  // 2026-12-05T17:30:00Z is 2026-12-06T00:30:00+07:00 (Dec 6 in Vietnam)
  assert.equal(toVnDateKey('2026-12-05T17:30:00.000Z'), '2026-12-06');
  // 2026-12-05T16:59:00Z is 2026-12-05T23:59:00+07:00 (Dec 5 in Vietnam)
  assert.equal(toVnDateKey('2026-12-05T16:59:00.000Z'), '2026-12-05');
});

test('evaluateStudentStreakAndBadges deduplicates same-day retries, detects broken streaks, and awards earned badges', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00.000Z'); // 19:00 VN on Dec 6

  const day4Retry1 = makeAttempt('a1', '2026-12-04T03:00:00.000Z', {
    examId: 1,
    accuracyPercent: 60,
  });
  const day4Retry2SameExam = makeAttempt('a2', '2026-12-04T08:00:00.000Z', {
    examId: 1,
    accuracyPercent: 90,
  });
  const day5 = makeAttempt('a3', '2026-12-05T03:00:00.000Z', {
    examId: 2,
    examTitle: 'Đề mẫu 2',
    accuracyPercent: 100,
    contestCode: 'ARENA-01',
  });
  const day6 = makeAttempt('a4', '2026-12-06T03:00:00.000Z', {
    examId: 1,
    accuracyPercent: 80,
  });

  const activeSummary = evaluateStudentStreakAndBadges(
    [day4Retry1, day4Retry2SameExam, day5, day6],
    nowMs
  );

  assert.equal(activeSummary.currentStreakDays, 3);
  assert.equal(activeSummary.longestStreakDays, 3);
  assert.equal(activeSummary.studiedToday, true);
  assert.equal(activeSummary.isStreakBroken, false);
  assert.equal(activeSummary.uniqueGradedAttemptsToday, 1);

  const earnedIds = new Set(activeSummary.badges.filter((b) => b.earned).map((b) => b.id));
  assert.ok(earnedIds.has('first_step'));
  assert.ok(earnedIds.has('streak_3'));
  assert.ok(earnedIds.has('comeback_improve'));
  assert.ok(earnedIds.has('accuracy_80'));
  assert.ok(earnedIds.has('perfect_100'));
  assert.ok(earnedIds.has('arena_fighter'));

  // Missing a day resets currentStreakDays to 0 and flags isStreakBroken
  const brokenSummary = evaluateStudentStreakAndBadges(
    [day4Retry1],
    Date.parse('2026-12-06T12:00:00.000Z')
  );
  assert.equal(brokenSummary.currentStreakDays, 0);
  assert.equal(brokenSummary.isStreakBroken, true);

  // Verify recent7Days calendar & progress metadata on activeSummary
  assert.equal(activeSummary.recent7Days.length, 7);
  assert.equal(activeSummary.recent7Days[6].dayKey, '2026-12-06');
  assert.equal(activeSummary.recent7Days[6].isToday, true);
  assert.equal(activeSummary.recent7Days[6].studied, true);
  assert.equal(activeSummary.recent7Days[4].dayKey, '2026-12-04');
  assert.equal(activeSummary.recent7Days[4].studied, true);
  assert.equal(activeSummary.recent7Days[0].studied, false);
  for (const badge of activeSummary.badges) {
    assert.equal(badge.emoji, '');
    assert.ok(badge.progressLabel.length > 0);
  }
});
