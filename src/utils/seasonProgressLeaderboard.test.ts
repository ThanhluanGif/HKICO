import test from 'node:test';
import assert from 'node:assert/strict';
import type { ClassGroup, ExamAttempt, UserAccountDoc } from '../types/exam';
import {
  buildClassClanStandings,
  buildProgressLeaderboardRows,
  computeRetentionAndImpactMetrics,
} from './seasonProgressLeaderboard';

function mkStudent(uid: string, name: string, classId: string, lastActiveAt?: string): UserAccountDoc {
  return {
    uid,
    role: 'student',
    accountId: uid,
    accountCode: uid.toUpperCase(),
    studentCode: uid.toUpperCase(),
    email: `${uid}@hkico.local`,
    displayName: name,
    grade: 'Lớp 5',
    school: 'THCS Demo',
    targetAward: 'Giải Vàng',
    status: 'active',
    classId,
    classCode: classId.toUpperCase(),
    lastActiveAt,
    reminderSettings: {
      enabled: false,
      timeOfDay: '19:30',
      daysOfWeek: [1, 3, 5],
      dailyQuestionGoal: 10,
      soundAlert: false,
      browserNotifications: false,
      focusWeakTopicReminder: false,
      lastDismissedDate: null,
    },
  };
}

function mkAttempt(id: string, completedAt: string, accuracyPercent: number): ExamAttempt {
  return {
    id,
    examId: 1,
    examTitle: `Exam ${id}`,
    mode: 'mock',
    studentName: 'HS',
    studentSchool: 'THCS',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 200,
    timeLimitSeconds: 1800,
    timedOut: false,
    score: {
      correctCount: Math.round((accuracyPercent / 100) * 10),
      wrongCount: 10 - Math.round((accuracyPercent / 100) * 10),
      skippedCount: 0,
      totalQuestions: 10,
      basePoints: 10,
      correctPointsTotal: accuracyPercent,
      wrongPenaltyTotal: 0,
      finalScore: accuracyPercent,
      maxScore: 100,
      accuracyPercent,
      predictedAward: 'Giải Bạc',
    },
    answers: [],
  };
}

test('buildProgressLeaderboardRows rewards student improvement and masks names when anonymizeNames is true', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00.000Z');
  const s1 = mkStudent('te-0001', 'Nguyễn Minh An', 'c1');
  const s2 = mkStudent('te-0002', 'Trần Bảo Châu', 'c1');

  // s1 improved from 40% to 75% (+35 delta)
  const attemptsMap: Record<string, ExamAttempt[]> = {
    'te-0001': [
      mkAttempt('a3', '2026-12-06T08:00:00.000Z', 80),
      mkAttempt('a2', '2026-12-05T08:00:00.000Z', 70),
      mkAttempt('a1', '2026-12-02T08:00:00.000Z', 40),
    ],
    // s2 stayed flat at 85%
    'te-0002': [
      mkAttempt('b3', '2026-12-06T08:00:00.000Z', 85),
      mkAttempt('b2', '2026-12-05T08:00:00.000Z', 85),
      mkAttempt('b1', '2026-12-02T08:00:00.000Z', 85),
    ],
  };

  const rows = buildProgressLeaderboardRows({
    students: [s1, s2],
    attemptsMap,
    anonymizeNames: true,
    nowMs,
  });

  assert.equal(rows[0].studentUid, 'te-0001');
  assert.equal(rows[0].deltaPercent, 35);
  assert.equal(rows[0].displayLabel, 'An #0001');
});

test('buildClassClanStandings and computeRetentionAndImpactMetrics summarize clan points and 7d retention', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00.000Z');
  const cls1: ClassGroup = {
    id: 'c1',
    classCode: 'HKICO-5A',
    className: 'Đội 5A',
    subject: 'blockly',
    teacherName: 'GV',
    teacherEmail: 'gv@hkico.local',
    schedule: 'CN',
    description: '',
    status: 'active',
    createdByUid: 'gv1',
    createdAt: '2026-11-01T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
  };
  const s1 = mkStudent('s1', 'HS 1', 'c1', '2026-12-06T09:00:00.000Z');
  const s2 = mkStudent('s2', 'HS 2', 'c1', '2026-11-10T09:00:00.000Z');

  const attemptsMap: Record<string, ExamAttempt[]> = {
    s1: [mkAttempt('x1', '2026-12-06T09:00:00.000Z', 90)],
    s2: [],
  };

  const clans = buildClassClanStandings({
    classes: [cls1],
    students: [s1, s2],
    attemptsMap,
    nowMs,
  });
  assert.equal(clans.length, 1);
  assert.equal(clans[0].active7dCount, 1);
  assert.equal(clans[0].activeRatePercent, 50);

  const metrics = computeRetentionAndImpactMetrics({
    students: [s1, s2],
    attemptsMap,
    openReportsCount: 1,
    nowMs,
  });
  assert.equal(metrics.totalActiveStudents, 2);
  assert.equal(metrics.activeLast7DaysCount, 1);
  assert.equal(metrics.retentionRate7dPercent, 50);
  assert.equal(metrics.estimatedTeacherMinutesSaved, 5);
  assert.equal(metrics.openReportsCount, 1);
});
