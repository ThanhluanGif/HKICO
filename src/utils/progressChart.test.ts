import test from 'node:test';
import assert from 'node:assert/strict';
import { ExamAttempt } from '../types/exam';
import {
  buildStudentProgressSeries,
  getAttemptScorePercent,
} from './progressChart';

function makeAttempt(params: {
  id: string;
  examId: number;
  examTitle: string;
  completedAt: string;
  finalScore: number;
  maxScore: number;
  accuracyPercent: number;
}): ExamAttempt {
  return {
    id: params.id,
    examId: params.examId,
    examTitle: params.examTitle,
    mode: 'mock',
    studentName: 'Minh Anh',
    studentSchool: 'THCS Demo',
    startedAt: params.completedAt,
    completedAt: params.completedAt,
    durationSeconds: 600,
    timeLimitSeconds: 3600,
    timedOut: false,
    score: {
      correctCount: 10,
      wrongCount: 2,
      skippedCount: 4,
      totalQuestions: 16,
      basePoints: 16,
      correctPointsTotal: 20,
      wrongPenaltyTotal: 2,
      finalScore: params.finalScore,
      maxScore: params.maxScore,
      accuracyPercent: params.accuracyPercent,
      predictedAward: 'Huy chương Bạc',
    },
    answers: [],
  };
}

test('buildStudentProgressSeries returns clean empty summary when no attempts match', () => {
  const res = buildStudentProgressSeries([], {
    range: '30d',
    scope: 'selected',
    selectedSubject: 'blockly',
    now: new Date('2026-12-01T12:00:00'),
  });

  assert.equal(res.totalExams, 0);
  assert.equal(res.latestCumulativeAvgScorePercent, 0);
  assert.equal(res.bestScorePercent, 0);
  assert.equal(res.scoreDeltaPercent, null);
  assert.equal(res.activeDays, 0);
  assert.deepEqual(res.points, []);
});

test('buildStudentProgressSeries aggregates exams taken vs cumulative & daily avg score chronologically', () => {
  const attempts: ExamAttempt[] = [
    makeAttempt({
      id: 'a3',
      examId: 6,
      examTitle: 'Đề số 6 Blockly',
      completedAt: '2026-12-01T14:00:00',
      finalScore: 80,
      maxScore: 100,
      accuracyPercent: 85,
    }),
    makeAttempt({
      id: 'a1',
      examId: 1,
      examTitle: 'Đề số 1 Blockly',
      completedAt: '2026-11-28T09:00:00',
      finalScore: 50,
      maxScore: 100,
      accuracyPercent: 50,
    }),
    makeAttempt({
      id: 'a2',
      examId: 2,
      examTitle: 'Đề số 2 Blockly',
      completedAt: '2026-11-28T16:30:00',
      finalScore: 70,
      maxScore: 100,
      accuracyPercent: 70,
    }),
    makeAttempt({
      id: 's1',
      examId: 101,
      examTitle: 'Đề số 1 Scratch',
      completedAt: '2026-11-30T10:00:00',
      finalScore: 95,
      maxScore: 100,
      accuracyPercent: 95,
    }),
  ];

  const blocklyOnly = buildStudentProgressSeries(attempts, {
    range: '30d',
    scope: 'selected',
    selectedSubject: 'blockly',
    now: new Date('2026-12-01T18:00:00'),
  });

  assert.equal(blocklyOnly.totalExams, 3);
  assert.equal(blocklyOnly.activeDays, 2);
  assert.equal(blocklyOnly.bestScorePercent, 80);
  // Cumulative avg across 50, 70, 80 = 200/3 => 67
  assert.equal(blocklyOnly.latestCumulativeAvgScorePercent, 67);
  // Growth from day 1 avg (60) to latest cumulative avg (67) => +7
  assert.equal(blocklyOnly.scoreDeltaPercent, 7);

  assert.equal(blocklyOnly.points[0].dateLabel, '28/11');
  assert.equal(blocklyOnly.points[0].examsOnDay, 2);
  assert.equal(blocklyOnly.points[0].cumulativeExams, 2);
  assert.equal(blocklyOnly.points[0].dailyAvgScorePercent, 60);
  assert.equal(blocklyOnly.points[0].cumulativeAvgScorePercent, 60);

  assert.equal(blocklyOnly.points[1].dateLabel, '01/12');
  assert.equal(blocklyOnly.points[1].examsOnDay, 1);
  assert.equal(blocklyOnly.points[1].cumulativeExams, 3);
  assert.equal(blocklyOnly.points[1].dailyAvgScorePercent, 80);
  assert.equal(blocklyOnly.points[1].cumulativeAvgScorePercent, 67);

  const allSubjects = buildStudentProgressSeries(attempts, {
    range: 'all',
    scope: 'all',
    selectedSubject: 'blockly',
    now: new Date('2026-12-01T18:00:00'),
  });
  assert.equal(allSubjects.totalExams, 4);
  assert.equal(allSubjects.bestScorePercent, 95);
});

test('buildStudentProgressSeries respects 7d date cutoff cleanly', () => {
  const attempts: ExamAttempt[] = [
    makeAttempt({
      id: 'old',
      examId: 201,
      examTitle: 'Đề Python cũ',
      completedAt: '2026-11-10T10:00:00',
      finalScore: 40,
      maxScore: 100,
      accuracyPercent: 40,
    }),
    makeAttempt({
      id: 'recent',
      examId: 202,
      examTitle: 'Đề Python mới',
      completedAt: '2026-11-29T10:00:00',
      finalScore: 90,
      maxScore: 100,
      accuracyPercent: 90,
    }),
  ];

  const recent7d = buildStudentProgressSeries(attempts, {
    range: '7d',
    scope: 'selected',
    selectedSubject: 'python',
    now: new Date('2026-12-01T12:00:00'),
  });

  assert.equal(recent7d.totalExams, 1);
  assert.equal(recent7d.points[0].dailyAvgScorePercent, 90);
  assert.equal(getAttemptScorePercent(attempts[1]), 90);
});
