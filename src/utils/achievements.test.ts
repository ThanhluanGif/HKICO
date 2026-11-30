import assert from 'node:assert/strict';
import test from 'node:test';
import { ExamAttempt, ExamPaper, LeaderboardEntry } from '../types/exam';
import {
  computeStudentLeaderboardRank,
  evaluateStudentAchievements,
} from './achievements';

function makeExam(id: number, subject: 'scratch' | 'blockly' | 'python' = 'blockly'): ExamPaper {
  return {
    id,
    subject,
    title: `Đề số ${id}`,
    subtitle: 'Đề luyện chuẩn',
    roundType: id % 2 === 0 ? 'national_final' : 'preliminary',
    yearLabel: '2025',
    questionCount: 20,
    durationMinutes: 60,
    correctPoints: 4,
    wrongPenalty: 1,
    basePoints: 20,
    maxScore: 100,
    pdfStartPage: 1,
    questions: [],
  };
}

function makeAttempt(overrides: Partial<ExamAttempt> = {}): ExamAttempt {
  const correctCount = overrides.score?.correctCount ?? 15;
  const finalScore = overrides.score?.finalScore ?? 80;
  const maxScore = overrides.score?.maxScore ?? 100;
  return {
    id: overrides.id ?? `att_${Math.random().toString(36).slice(2, 8)}`,
    examId: overrides.examId ?? 1,
    examTitle: overrides.examTitle ?? 'Đề số 1',
    mode: overrides.mode ?? 'practice',
    studentName: overrides.studentName ?? 'Nguyễn Minh Quân',
    studentSchool: overrides.studentSchool ?? 'THCS FPT',
    startedAt: overrides.startedAt ?? '2026-11-20T09:00:00.000Z',
    completedAt: overrides.completedAt ?? '2026-11-20T09:30:00.000Z',
    durationSeconds: overrides.durationSeconds ?? 1200,
    timeLimitSeconds: overrides.timeLimitSeconds ?? null,
    timedOut: overrides.timedOut ?? false,
    score: {
      correctCount,
      wrongCount: 20 - correctCount,
      skippedCount: 0,
      totalQuestions: 20,
      basePoints: 20,
      correctPointsTotal: correctCount * 4,
      wrongPenaltyTotal: 20 - correctCount,
      finalScore,
      maxScore,
      accuracyPercent: Math.round((correctCount / 20) * 100),
      predictedAward: 'Huy chương Bạc',
      ...overrides.score,
    },
    answers: overrides.answers ?? [],
  };
}

function makeLeaderboardEntry(
  id: string,
  score: number,
  options: Partial<LeaderboardEntry> = {}
): LeaderboardEntry {
  return {
    id,
    studentName: options.studentName ?? `Thí sinh ${id}`,
    school: options.school ?? 'THCS Demo',
    subject: options.subject ?? 'blockly',
    examId: options.examId ?? 1,
    examTitle: options.examTitle ?? 'Đề số 1',
    mode: options.mode ?? 'mock',
    score,
    maxScore: options.maxScore ?? 100,
    accuracyPercent: options.accuracyPercent ?? score,
    durationSeconds: options.durationSeconds ?? 1500,
    completedAt: options.completedAt ?? '2026-11-25T10:00:00.000Z',
    isCurrentUser: options.isCurrentUser ?? false,
    isAppParticipant: options.isAppParticipant ?? true,
  };
}

const NINE_BLOCKLY_EXAMS: ExamPaper[] = [1, 2, 3, 4, 5, 6, 7, 8, 9].map((id) =>
  makeExam(id, 'blockly')
);

test('returns 0 unlocked badges for a brand-new student with no attempts', () => {
  const summary = evaluateStudentAchievements({
    attempts: [],
    exams: NINE_BLOCKLY_EXAMS,
    leaderboardEntries: [],
    allowedSubjects: ['blockly'],
    selectedSubject: 'blockly',
    now: new Date('2026-11-30T10:00:00.000Z'),
  });

  assert.equal(summary.totalCount, 12);
  assert.equal(summary.unlockedCount, 0);
  assert.equal(summary.completionPercent, 0);
  assert.equal(summary.bestLeaderboardRank, null);
  assert.equal(summary.nextMilestone?.id, 'first_exam');
  assert.equal(summary.featuredDashboardBadges.length, 6);
  // Signature milestones are visible in the dashboard showcase
  const featuredIds = new Set(summary.featuredDashboardBadges.map((b) => b.id));
  assert.ok(featuredIds.has('ten_exams'));
  assert.ok(featuredIds.has('top_10_leaderboard'));
});

test('unlocks 10 exams completed, 5 exams, first exam, and 100 correct answers accurately', () => {
  const attempts: ExamAttempt[] = Array.from({ length: 10 }, (_, i) =>
    makeAttempt({
      id: `a_${i + 1}`,
      examId: (i % 9) + 1,
      mode: i < 3 ? 'mock' : 'practice',
      completedAt: `2026-11-${String(10 + i).padStart(2, '0')}T10:00:00.000Z`,
      score: {
        correctCount: 12,
        wrongCount: 8,
        skippedCount: 0,
        totalQuestions: 20,
        basePoints: 20,
        correctPointsTotal: 48,
        wrongPenaltyTotal: 8,
        finalScore: 60,
        maxScore: 100,
        accuracyPercent: 60,
        predictedAward: 'Huy chương Đồng',
      },
    })
  );

  const summary = evaluateStudentAchievements({
    attempts,
    exams: NINE_BLOCKLY_EXAMS,
    leaderboardEntries: [],
    allowedSubjects: ['blockly'],
    selectedSubject: 'blockly',
    now: new Date('2026-11-19T12:00:00.000Z'),
  });

  const byId = new Map(summary.badges.map((b) => [b.id, b]));
  assert.equal(byId.get('first_exam')?.unlocked, true);
  assert.equal(byId.get('five_exams')?.unlocked, true);
  assert.equal(byId.get('ten_exams')?.unlocked, true);
  assert.equal(byId.get('ten_exams')?.progressPercent, 100);
  assert.equal(byId.get('ten_exams')?.unlockedAt, '2026-11-19T10:00:00.000Z');
  assert.equal(byId.get('course_explorer')?.unlocked, true);
  assert.equal(byId.get('mock_master')?.unlocked, true);
  assert.equal(byId.get('question_century')?.unlocked, true);
  assert.equal(byId.get('streak_3_days')?.unlocked, true);
  assert.equal(byId.get('streak_7_days')?.unlocked, true);
  assert.equal(byId.get('gold_standard')?.unlocked, false);
  assert.equal(byId.get('perfect_score')?.unlocked, false);
});

test('unlocks Top 10 in Leaderboard when ranked #10, and locks Top 3 when ranked #10', () => {
  // 9 higher app participants + current user at #10
  const higherEntries = Array.from({ length: 9 }, (_, i) =>
    makeLeaderboardEntry(`peer_${i + 1}`, 95 - i, { isCurrentUser: false })
  );
  const myEntry = makeLeaderboardEntry('me_1', 70, {
    isCurrentUser: true,
    completedAt: '2026-11-28T09:00:00.000Z',
  });

  const summary = evaluateStudentAchievements({
    attempts: [makeAttempt({ id: 'me_1', score: { finalScore: 70, maxScore: 100 } as ExamAttempt['score'] })],
    exams: NINE_BLOCKLY_EXAMS,
    leaderboardEntries: [...higherEntries, myEntry],
    allowedSubjects: ['blockly'],
    selectedSubject: 'blockly',
  });

  const byId = new Map(summary.badges.map((b) => [b.id, b]));
  assert.equal(summary.bestLeaderboardRank, 10);
  assert.equal(byId.get('top_10_leaderboard')?.unlocked, true);
  assert.equal(byId.get('top_3_podium')?.unlocked, false);
});

test('locks Top 10 in Leaderboard when student is ranked #11', () => {
  const higherEntries = Array.from({ length: 10 }, (_, i) =>
    makeLeaderboardEntry(`peer_${i + 1}`, 98 - i, { isCurrentUser: false })
  );
  const myEntry = makeLeaderboardEntry('me_11', 50, { isCurrentUser: true });

  const rankInfo = computeStudentLeaderboardRank(
    [...higherEntries, myEntry],
    [],
    'blockly'
  );
  assert.equal(rankInfo.bestRank, 11);

  const summary = evaluateStudentAchievements({
    attempts: [makeAttempt({ id: 'me_11' })],
    exams: NINE_BLOCKLY_EXAMS,
    leaderboardEntries: [...higherEntries, myEntry],
    allowedSubjects: ['blockly'],
    selectedSubject: 'blockly',
  });

  const byId = new Map(summary.badges.map((b) => [b.id, b]));
  assert.equal(byId.get('top_10_leaderboard')?.unlocked, false);
  assert.equal(byId.get('top_3_podium')?.unlocked, false);
  assert.match(byId.get('top_10_leaderboard')?.progressLabel ?? '', /#11/);
});

test('unlocks Top 3 Podium, Gold Standard, and Perfect Score on 100% official attempt', () => {
  const peer = makeLeaderboardEntry('peer_1', 90, { isCurrentUser: false });
  const myPerfect = makeAttempt({
    id: 'perf_1',
    examId: 6,
    mode: 'mock',
    completedAt: '2026-11-29T11:00:00.000Z',
    score: {
      correctCount: 20,
      wrongCount: 0,
      skippedCount: 0,
      totalQuestions: 20,
      basePoints: 20,
      correctPointsTotal: 80,
      wrongPenaltyTotal: 0,
      finalScore: 100,
      maxScore: 100,
      accuracyPercent: 100,
      predictedAward: 'Perfect Scorer / Giải Vô địch',
    },
  });

  // Even before Firestore syncs perf_1 into cloudLeaderboard, unsynced attempt ranks #1!
  const summary = evaluateStudentAchievements({
    attempts: [myPerfect],
    exams: NINE_BLOCKLY_EXAMS,
    leaderboardEntries: [peer],
    allowedSubjects: ['blockly'],
    selectedSubject: 'blockly',
  });

  const byId = new Map(summary.badges.map((b) => [b.id, b]));
  assert.equal(summary.bestLeaderboardRank, 1);
  assert.equal(byId.get('top_10_leaderboard')?.unlocked, true);
  assert.equal(byId.get('top_3_podium')?.unlocked, true);
  assert.equal(byId.get('gold_standard')?.unlocked, true);
  assert.equal(byId.get('perfect_score')?.unlocked, true);
});
