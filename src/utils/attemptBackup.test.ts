import test from 'node:test';
import assert from 'node:assert/strict';
import type { ExamAttempt } from '../types/exam';
import {
  getAttemptBackupStorageKey,
  mergeCloudAndBackupAttempts,
} from './attemptBackup';

function makeAttempt(id: string, completedAt: string, score = 60): ExamAttempt {
  return {
    id,
    examId: 1,
    examTitle: `Exam ${id}`,
    mode: 'practice',
    studentName: 'Học sinh Test',
    studentSchool: 'THCS Demo',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 120,
    timeLimitSeconds: null,
    timedOut: false,
    answers: [],
    score: {
      correctCount: 10,
      wrongCount: 2,
      skippedCount: 4,
      totalQuestions: 16,
      basePoints: 16,
      correctPointsTotal: score,
      wrongPenaltyTotal: 0,
      finalScore: score,
      maxScore: 100,
      accuracyPercent: 62,
      predictedAward: 'Giải Bạc',
    },
  };
}

test('getAttemptBackupStorageKey scopes per user uid', () => {
  assert.equal(
    getAttemptBackupStorageKey('acc_123'),
    'hkico_attempts_backup_v1_acc_123'
  );
});

test('mergeCloudAndBackupAttempts preserves unsynced local attempts and prefers cloud duplicates', () => {
  const localOnly = makeAttempt('att_local', '2026-12-05T10:10:00.000Z', 84);
  const sharedLocal = makeAttempt('att_shared', '2026-12-05T10:00:00.000Z', 50);
  const sharedCloud = makeAttempt('att_shared', '2026-12-05T10:00:00.000Z', 64);

  const merged = mergeCloudAndBackupAttempts(
    [sharedCloud],
    [localOnly, sharedLocal]
  );

  assert.equal(merged.length, 2);
  assert.equal(merged[0].id, 'att_local');
  assert.equal(merged[1].id, 'att_shared');
  assert.equal(merged[1].score.finalScore, 64);
});
