import test from 'node:test';
import assert from 'node:assert/strict';
import type { AssignedExamRecord, ExamAttempt, Question } from '../types/exam';
import type { SpacedReviewSummary } from './spacedReview';
import {
  aggregateClassWrongQuestions,
  computeEarnedStudentXu,
  getEquippedFrameRingClass,
  mergeStudentWallets,
  redeemStudentReward,
  resolveLinkedStudentUids,
  resolveStudentNextAction,
  sanitizeParentReminderPref,
  sanitizeVirtualWallet,
} from './roleHubLogic';

const emptySpaced: SpacedReviewSummary = {
  dueItems: [],
  upcomingItems: [],
  totalPendingCount: 0,
  masteredCount: 0,
  skippedFlaggedCount: 0,
};

test('resolveStudentNextAction prioritizes active session -> assigned exam -> due spaced review -> next exam', () => {
  const act1 = resolveStudentNextAction({
    hasActiveSession: true,
    activeSessionTitle: 'Đề số 3 Blockly',
    activeAssignments: [],
    spacedReview: emptySpaced,
    attempts: [],
    subjectExams: [],
    subject: 'blockly',
  });
  assert.equal(act1.kind, 'resume_exam');
  assert.equal(act1.title, 'Đề số 3 Blockly');

  const act2 = resolveStudentNextAction({
    hasActiveSession: false,
    activeAssignments: [
      {
        id: 'asgn-1',
        title: 'Bài kiểm tra tuần 5',
        subject: 'blockly',
        examId: 5,
        dueDate: '2026-12-20',
      } as AssignedExamRecord,
    ],
    spacedReview: {
      ...emptySpaced,
      dueItems: [
        {
          questionId: 'e1-q1',
          topic: 'loops',
          stageDays: 1,
          wrongCount: 2,
          lastAnsweredAt: '2026-12-08T00:00:00Z',
          dueAt: '2026-12-09T00:00:00Z',
          dueAtMs: Date.parse('2026-12-09T00:00:00Z'),
          isDueNow: true,
        },
      ],
      totalPendingCount: 1,
    },
    attempts: [],
    subjectExams: [],
    subject: 'blockly',
  });
  assert.equal(act2.kind, 'assigned_exam');

  const act3 = resolveStudentNextAction({
    hasActiveSession: false,
    activeAssignments: [],
    spacedReview: {
      ...emptySpaced,
      dueItems: [
        {
          questionId: 'e1-q1',
          topic: 'loops',
          stageDays: 1,
          wrongCount: 2,
          lastAnsweredAt: '2026-12-08T00:00:00Z',
          dueAt: '2026-12-09T00:00:00Z',
          dueAtMs: Date.parse('2026-12-09T00:00:00Z'),
          isDueNow: true,
        },
      ],
      totalPendingCount: 1,
    },
    attempts: [],
    subjectExams: [],
    subject: 'blockly',
  });
  assert.equal(act3.kind, 'spaced_review');
  assert.deepEqual(act3.questionIds, ['e1-q1']);
});

test('Virtual reward shop validates Xu balance and prevents duplicate purchases', () => {
  const earned = computeEarnedStudentXu({
    attempts: [
      {
        id: 'a1',
        examId: 1,
        examTitle: 'Đề 1',
        mode: 'mock',
        studentName: 'Học sinh A',
        studentSchool: 'SteamLab TL',
        startedAt: '2026-12-01T00:00:00Z',
        completedAt: '2026-12-01T00:20:00Z',
        durationSeconds: 1200,
        timeLimitSeconds: 2400,
        timedOut: false,
        answers: [],
        score: {
          basePoints: 0,
          correctPointsTotal: 36,
          wrongPenaltyTotal: 0,
          correctCount: 18,
          wrongCount: 2,
          skippedCount: 0,
          totalQuestions: 20,
          finalScore: 36,
          maxScore: 40,
          accuracyPercent: 90,
          predictedAward: 'Gold',
        },
      },
    ],
    streakDays: 3,
    completedLabCount: 2,
  });
  assert.equal(earned, 20 + 15 + 16); // 51 Xu

  const emptyWallet = {
    ownedIds: [],
    equippedTitleId: null,
    equippedFrameId: null,
    spentXu: 0,
  };

  const tooExpensive = redeemStudentReward({
    wallet: emptyWallet,
    totalEarnedXu: earned,
    itemId: 'title_python_ace', // costs 70 Xu
  });
  assert.equal(tooExpensive.ok, false);

  const bought = redeemStudentReward({
    wallet: emptyWallet,
    totalEarnedXu: earned,
    itemId: 'title_explorer', // costs 20 Xu
  });
  assert.equal(bought.ok, true);
  if (bought.ok) {
    assert.equal(bought.wallet.spentXu, 20);
    assert.equal(bought.wallet.equippedTitleId, 'title_explorer');

    const dup = redeemStudentReward({
      wallet: bought.wallet,
      totalEarnedXu: earned,
      itemId: 'title_explorer',
    });
    assert.equal(dup.ok, false);
  }
});

test('aggregateClassWrongQuestions ranks most frequently missed class questions first', () => {
  const qMap = new Map<string, Question>([
    [
      'e1-q1',
      {
        id: 'e1-q1',
        examId: 1,
        number: 1,
        topic: 'loops',
        difficulty: 'intermediate',
        prompt: 'Vòng lặp lặp bao nhiêu lần?',
        options: [],
        correctAnswer: 'A',
        explanationVi: '...',
        commonMistakeVi: '...',
      },
    ],
    [
      'e1-q2',
      {
        id: 'e1-q2',
        examId: 1,
        number: 2,
        topic: 'logic',
        difficulty: 'basic',
        prompt: 'Kết quả phép toán logic là gì?',
        options: [],
        correctAnswer: 'B',
        explanationVi: '...',
        commonMistakeVi: '...',
      },
    ],
  ]);

  const makeAttempt = (q1Ok: boolean, q2Ok: boolean): ExamAttempt => ({
    id: `att-${Math.random()}`,
    examId: 1,
    examTitle: 'Đề 1',
    mode: 'mock',
    studentName: 'Học sinh',
    studentSchool: 'SteamLab TL',
    startedAt: '2026-12-09T08:00:00Z',
    completedAt: '2026-12-09T08:20:00Z',
    durationSeconds: 1200,
    timeLimitSeconds: 2400,
    timedOut: false,
    answers: [
      {
        questionId: 'e1-q1',
        examId: 1,
        questionNumber: 1,
        topic: 'loops',
        selectedOption: 'A',
        correctOption: 'A',
        isCorrect: q1Ok,
        isSkipped: false,
      },
      {
        questionId: 'e1-q2',
        examId: 1,
        questionNumber: 2,
        topic: 'logic',
        selectedOption: 'B',
        correctOption: 'B',
        isCorrect: q2Ok,
        isSkipped: false,
      },
    ],
    score: {
      basePoints: 0,
      correctPointsTotal: 2,
      wrongPenaltyTotal: 0,
      correctCount: (q1Ok ? 1 : 0) + (q2Ok ? 1 : 0),
      wrongCount: (q1Ok ? 0 : 1) + (q2Ok ? 0 : 1),
      skippedCount: 0,
      totalQuestions: 2,
      finalScore: 2,
      maxScore: 4,
      accuracyPercent: 50,
      predictedAward: 'Merit',
    },
  });

  const ranked = aggregateClassWrongQuestions({
    attemptsByStudent: [
      { studentName: 'An', attempts: [makeAttempt(false, true)] },
      { studentName: 'Bình', attempts: [makeAttempt(false, false)] },
      { studentName: 'Chi', attempts: [makeAttempt(false, true)] },
    ],
    questionsMap: qMap,
  });

  assert.equal(ranked.length, 2);
  assert.equal(ranked[0].questionId, 'e1-q1');
  assert.equal(ranked[0].wrongCount, 3);
  assert.equal(ranked[0].wrongRatePercent, 100);
  assert.equal(ranked[1].questionId, 'e1-q2');
  assert.equal(ranked[1].wrongCount, 1);
});

test('resolveLinkedStudentUids merges single and multi-child fields without duplicates', () => {
  assert.deepEqual(
    resolveLinkedStudentUids({
      linkedStudentUid: 'stu-1',
      linkedStudentUids: ['stu-1', 'stu-2', '  ', 'stu-3'],
    }),
    ['stu-1', 'stu-2', 'stu-3']
  );
});

test('sanitizeVirtualWallet and mergeStudentWallets enforce bounds and preserve cloud/local union', () => {
  const dirty = sanitizeVirtualWallet({
    ownedIds: ['title_explorer', 'title_explorer', ''],
    equippedTitleId: 'unowned_title',
    equippedFrameId: 'frame_gold',
    spentXu: -50,
  });
  assert.deepEqual(dirty.ownedIds, ['title_explorer']);
  assert.equal(dirty.equippedTitleId, null);
  assert.equal(dirty.equippedFrameId, null);
  assert.equal(dirty.spentXu, 0);

  const merged = mergeStudentWallets(
    {
      ownedIds: ['title_explorer'],
      equippedTitleId: 'title_explorer',
      equippedFrameId: null,
      spentXu: 20,
    },
    {
      ownedIds: ['frame_gold'],
      equippedTitleId: null,
      equippedFrameId: 'frame_gold',
      spentXu: 60,
    }
  );
  assert.deepEqual(merged.ownedIds, ['title_explorer', 'frame_gold']);
  assert.equal(merged.equippedTitleId, 'title_explorer');
  assert.equal(merged.equippedFrameId, 'frame_gold');
  assert.equal(merged.spentXu, 60);
  assert.ok(getEquippedFrameRingClass('frame_gold').includes('amber-400'));
  assert.equal(getEquippedFrameRingClass(null), '');
});

test('sanitizeParentReminderPref validates HH:MM format and boolean flags', () => {
  const fallback = sanitizeParentReminderPref({
    dailyStudyTime: 'invalid-time',
    notifyOnMissedDay: false,
  });
  assert.equal(fallback.dailyStudyTime, '19:30');
  assert.equal(fallback.notifyOnMissedDay, false);
  assert.equal(fallback.notifyBeforeDueExam, true);

  const valid = sanitizeParentReminderPref({
    dailyStudyTime: '20:15',
    notifyOnMissedDay: true,
    notifyBeforeDueExam: false,
  });
  assert.equal(valid.dailyStudyTime, '20:15');
  assert.equal(valid.notifyBeforeDueExam, false);
});
