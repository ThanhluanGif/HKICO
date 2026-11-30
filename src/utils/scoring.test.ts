import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeTopicPerformance,
  calculateHkicoScore,
  calculateStudyStreak,
  filterAttemptsBySubject,
  getAttemptSubject,
  getSubjectByExamId,
  getWeeklyStudyStatus,
  isReminderDueNow,
  mergeAndRankLeaderboard,
} from './scoring';
import type { ExamAttempt, LeaderboardEntry, ReminderSettings } from '../types/exam';

test('HKICO National Final scoring (+4 correct, -1 wrong, +20 base)', () => {
  const questions = Array.from({ length: 20 }, (_, i) => ({
    id: `q${i + 1}`,
    correctAnswer: 'A' as const,
  }));

  // 15 correct, 3 wrong, 2 skipped => 20 + 60 - 3 = 77
  const answers: Record<string, string | null> = {};
  for (let i = 0; i < 15; i++) answers[`q${i + 1}`] = 'A';
  for (let i = 15; i < 18; i++) answers[`q${i + 1}`] = 'B';
  // q19, q20 skipped

  const result = calculateHkicoScore(questions, answers, {
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    roundType: 'national_final',
  });

  assert.equal(result.correctCount, 15);
  assert.equal(result.wrongCount, 3);
  assert.equal(result.skippedCount, 2);
  assert.equal(result.finalScore, 77);
  assert.equal(result.maxScore, 100);
  assert.equal(result.accuracyPercent, 75);
});

test('HKICO Preliminary scoring (+2 correct, -1 wrong, +16 base) clamps at 0 minimum', () => {
  const questions = Array.from({ length: 16 }, (_, i) => ({
    id: `p${i + 1}`,
    correctAnswer: 'C' as const,
  }));

  const allWrong: Record<string, string> = {};
  questions.forEach((q) => {
    allWrong[q.id] = 'A';
  });

  const result = calculateHkicoScore(questions, allWrong, {
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 16,
    roundType: 'preliminary',
  });

  assert.equal(result.finalScore, 0);
  assert.equal(result.maxScore, 48);
  assert.equal(result.wrongCount, 16);
});

test('analyzeTopicPerformance ranks weakest topics first', () => {
  const attempt: ExamAttempt = {
    id: 'att-1',
    examId: 1,
    examTitle: 'Đề số 1',
    mode: 'mock',
    studentName: 'Minh Anh',
    studentSchool: 'THCS FPT',
    startedAt: '2026-11-28T10:00:00.000Z',
    completedAt: '2026-11-28T10:25:00.000Z',
    durationSeconds: 1500,
    timeLimitSeconds: 3600,
    timedOut: false,
    score: {
      correctCount: 2,
      wrongCount: 2,
      skippedCount: 0,
      totalQuestions: 4,
      basePoints: 20,
      correctPointsTotal: 8,
      wrongPenaltyTotal: 2,
      finalScore: 26,
      maxScore: 36,
      accuracyPercent: 50,
      predictedAward: 'Huy chương Đồng',
    },
    answers: [
      {
        questionId: 'e1-q1',
        examId: 1,
        questionNumber: 1,
        topic: 'lists',
        selectedOption: 'A',
        correctOption: 'C',
        isCorrect: false,
        isSkipped: false,
      },
      {
        questionId: 'e1-q2',
        examId: 1,
        questionNumber: 2,
        topic: 'lists',
        selectedOption: 'B',
        correctOption: 'D',
        isCorrect: false,
        isSkipped: false,
      },
      {
        questionId: 'e1-q3',
        examId: 1,
        questionNumber: 3,
        topic: 'loops',
        selectedOption: 'D',
        correctOption: 'D',
        isCorrect: true,
        isSkipped: false,
      },
      {
        questionId: 'e1-q4',
        examId: 1,
        questionNumber: 4,
        topic: 'loops',
        selectedOption: 'A',
        correctOption: 'A',
        isCorrect: true,
        isSkipped: false,
      },
    ],
  };

  const perf = analyzeTopicPerformance([attempt]);
  assert.equal(perf[0].topic, 'lists');
  assert.equal(perf[0].accuracyPercent, 0);
  assert.equal(perf[0].status, 'weak');
  assert.equal(perf[1].topic, 'loops');
  assert.equal(perf[1].accuracyPercent, 100);
  assert.equal(perf[1].status, 'strong');
});

test('mergeAndRankLeaderboard sorts by ratio then faster duration', () => {
  const seed: LeaderboardEntry[] = [
    {
      id: 's1',
      studentName: 'An',
      school: 'Vinschool',
      examId: 1,
      examTitle: 'Đề số 1',
      mode: 'mock',
      score: 90,
      maxScore: 100,
      accuracyPercent: 90,
      durationSeconds: 1800,
      completedAt: '2026-11-27T10:00:00.000Z',
    },
    {
      id: 's2',
      studentName: 'Bình',
      school: 'Chu Văn An',
      examId: 1,
      examTitle: 'Đề số 1',
      mode: 'mock',
      score: 90,
      maxScore: 100,
      accuracyPercent: 90,
      durationSeconds: 1200,
      completedAt: '2026-11-27T11:00:00.000Z',
    },
  ];

  const ranked = mergeAndRankLeaderboard(seed, [], 1);
  assert.equal(ranked[0].studentName, 'Bình');
  assert.equal(ranked[0].rank, 1);
  assert.equal(ranked[1].studentName, 'An');
  assert.equal(ranked[1].rank, 2);
});

test('isReminderDueNow respects time, weekday, daily goal, and dismissal', () => {
  const now = new Date(2026, 10, 28, 19, 30, 0); // Saturday (day 6), 19:30
  const settings: ReminderSettings = {
    enabled: true,
    timeOfDay: '19:00',
    daysOfWeek: [6],
    dailyQuestionGoal: 20,
    soundAlert: true,
    browserNotifications: false,
    focusWeakTopicReminder: true,
    lastDismissedDate: null,
  };

  assert.equal(isReminderDueNow(settings, [], now), true);
  assert.equal(
    isReminderDueNow({ ...settings, timeOfDay: '20:00' }, [], now),
    false
  );
  assert.equal(
    isReminderDueNow({ ...settings, lastDismissedDate: '2026-11-28' }, [], now),
    false
  );
});

test('calculateStudyStreak counts consecutive days', () => {
  const now = new Date(2026, 10, 28, 12, 0, 0);
  const makeAttempt = (dateStr: string): ExamAttempt => ({
    id: dateStr,
    examId: 1,
    examTitle: 'Đề số 1',
    mode: 'practice',
    studentName: 'Học sinh',
    studentSchool: 'Trường',
    startedAt: `${dateStr}T09:00:00.000Z`,
    completedAt: `${dateStr}T09:20:00.000Z`,
    durationSeconds: 1200,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: 10,
      wrongCount: 0,
      skippedCount: 0,
      totalQuestions: 10,
      basePoints: 20,
      correctPointsTotal: 40,
      wrongPenaltyTotal: 0,
      finalScore: 60,
      maxScore: 100,
      accuracyPercent: 100,
      predictedAward: 'Huy chương Vàng',
    },
    answers: [],
  });

  const streak = calculateStudyStreak(
    [makeAttempt('2026-11-28'), makeAttempt('2026-11-27'), makeAttempt('2026-11-26')],
    now
  );
  assert.equal(streak, 3);
});

test('mergeAndRankLeaderboard filters to app participants when requested', () => {
  const entries: LeaderboardEntry[] = [
    {
      id: 'ref-1',
      studentName: 'Tham chiếu',
      school: 'Vinschool',
      examId: 1,
      examTitle: 'Đề số 1',
      mode: 'mock',
      score: 100,
      maxScore: 100,
      accuracyPercent: 100,
      durationSeconds: 1000,
      completedAt: '2026-11-27T10:00:00.000Z',
      isAppParticipant: false,
    },
    {
      id: 'app-1',
      studentName: 'Học sinh ứng dụng',
      school: 'THCS FPT',
      examId: 1,
      examTitle: 'Đề số 1',
      mode: 'mock',
      score: 88,
      maxScore: 100,
      accuracyPercent: 88,
      durationSeconds: 1300,
      completedAt: '2026-11-28T10:00:00.000Z',
      isAppParticipant: true,
    },
  ];

  const all = mergeAndRankLeaderboard(entries, [], 'all');
  assert.equal(all.length, 2);

  const appOnly = mergeAndRankLeaderboard(entries, [], 'all', {
    onlyAppParticipants: true,
  });
  assert.equal(appOnly.length, 1);
  assert.equal(appOnly[0].studentName, 'Học sinh ứng dụng');
  assert.equal(appOnly[0].rank, 1);
});

test('getWeeklyStudyStatus returns 7 days Mon-Sun with accurate completion', () => {
  // 2026-11-28 is Saturday
  const now = new Date(2026, 10, 28, 12, 0, 0);
  const attempt: ExamAttempt = {
    id: 'w-1',
    examId: 1,
    examTitle: 'Đề số 1',
    mode: 'practice',
    studentName: 'Minh',
    studentSchool: 'THCS A',
    startedAt: '2026-11-28T08:00:00',
    completedAt: '2026-11-28T08:20:00',
    durationSeconds: 1200,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: 10,
      wrongCount: 0,
      skippedCount: 0,
      totalQuestions: 10,
      basePoints: 20,
      correctPointsTotal: 40,
      wrongPenaltyTotal: 0,
      finalScore: 60,
      maxScore: 100,
      accuracyPercent: 100,
      predictedAward: 'Vàng',
    },
    answers: [],
  };

  const week = getWeeklyStudyStatus([attempt], now);
  assert.equal(week.length, 7);
  assert.equal(week[0].short, 'T2');
  assert.equal(week[6].short, 'CN');
  const sat = week.find((d) => d.dateKey === '2026-11-28');
  assert.ok(sat);
  assert.equal(sat.isToday, true);
  assert.equal(sat.completed, true);
});

test('getSubjectByExamId and filterAttemptsBySubject separate Blockly, Scratch, and Python', () => {
  assert.equal(getSubjectByExamId(1), 'blockly');
  assert.equal(getSubjectByExamId(9), 'blockly');
  assert.equal(getSubjectByExamId(101), 'scratch');
  assert.equal(getSubjectByExamId(109), 'scratch');
  assert.equal(getSubjectByExamId(201), 'python');
  assert.equal(getSubjectByExamId(209), 'python');

  const mkAttempt = (examId: number | 'weak_drill', answerExamId: number): ExamAttempt => ({
    id: `att-${examId}-${answerExamId}`,
    examId,
    examTitle: `Đề ${examId}`,
    mode: examId === 'weak_drill' ? 'weak_drill' : 'mock',
    studentName: 'Minh',
    studentSchool: 'THCS A',
    startedAt: '2026-11-28T08:00:00',
    completedAt: '2026-11-28T08:20:00',
    durationSeconds: 1200,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: 5,
      wrongCount: 0,
      skippedCount: 0,
      totalQuestions: 5,
      basePoints: 20,
      correctPointsTotal: 20,
      wrongPenaltyTotal: 0,
      finalScore: 40,
      maxScore: 40,
      accuracyPercent: 100,
      predictedAward: 'Vàng',
    },
    answers: [
      {
        questionId: `q-${answerExamId}`,
        examId: answerExamId,
        questionNumber: 1,
        topic: 'loops',
        selectedOption: 'A',
        correctOption: 'A',
        isCorrect: true,
        isSkipped: false,
      },
    ],
  });

  const blocklyAtt = mkAttempt(1, 1);
  const scratchAtt = mkAttempt(102, 102);
  const pythonDrill = mkAttempt('weak_drill', 205);

  assert.equal(getAttemptSubject(pythonDrill), 'python');
  assert.equal(filterAttemptsBySubject([blocklyAtt, scratchAtt, pythonDrill], 'scratch').length, 1);
  assert.equal(filterAttemptsBySubject([blocklyAtt, scratchAtt, pythonDrill], 'python').length, 1);
  assert.equal(filterAttemptsBySubject([blocklyAtt, scratchAtt, pythonDrill], 'all').length, 3);
});
