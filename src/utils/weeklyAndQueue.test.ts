import test from 'node:test';
import assert from 'node:assert/strict';
import type {
  ClassGroup,
  ContestSubmissionEntry,
  ExamAttempt,
  UserAccountDoc,
} from '../types/exam';
import {
  enqueuePendingSubmission,
  getContestPhase,
  getSubmissionQueueKey,
  loadPendingSubmissions,
  removePendingSubmission,
  sortContestLeaderboard,
} from './examSubmissionQueue';
import {
  buildClassWeeklyZaloDigest,
  buildCompactParentWeeklyText,
  buildStudentWeeklyProgressSummary,
  computeDaysSinceIso,
  detectAtRiskStudents,
  selectWeeklyQuestQuestions,
} from './weeklyProgressReport';
import type { ExamPaper, Question } from '../types/exam';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(key) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

function makeStudent(overrides: Partial<UserAccountDoc> = {}): UserAccountDoc {
  return {
    uid: 'stu_1',
    role: 'student',
    accountId: 'acc_1',
    accountCode: 'HS001',
    studentCode: 'HS001',
    email: 'hs001@hkico.local',
    displayName: 'Nguyễn Minh An',
    grade: 'Lớp 5',
    school: 'THCS Demo',
    targetAward: 'Giải Vàng',
    phone: '',
    contactEmail: '',
    status: 'active',
    preferredSubject: 'blockly',
    allowedSubjects: ['blockly'],
    classId: 'cls_1',
    classCode: 'HKICO-5A',
    loginCount: 4,
    lastActiveAt: '2026-12-06T08:00:00.000Z',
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
    ...overrides,
  };
}

function makeAttempt(
  id: string,
  completedAt: string,
  accuracyPercent: number,
  wrongTopics: Array<'loops' | 'text' | 'lists'> = []
): ExamAttempt {
  return {
    id,
    examId: 1,
    examTitle: `Đề ${id}`,
    mode: 'mock',
    studentName: 'Nguyễn Minh An',
    studentSchool: 'THCS Demo',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 300,
    timeLimitSeconds: 1800,
    timedOut: false,
    score: {
      correctCount: Math.round((accuracyPercent / 100) * 10),
      wrongCount: Math.max(0, 10 - Math.round((accuracyPercent / 100) * 10)),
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
    answers: wrongTopics.map((topic, idx) => ({
      examId: 1,
      questionId: `b_e1_q${idx + 1}`,
      questionNumber: idx + 1,
      selectedOption: 'B',
      correctOption: 'A',
      isCorrect: false,
      isSkipped: false,
      topic,
      difficulty: 'basic',
    })),
  };
}

test('examSubmissionQueue enqueues, deduplicates, loads, and removes pending items', () => {
  const storage = createMemoryStorage();
  const uid = 'stu_queue_1';
  assert.equal(getSubmissionQueueKey(uid), 'hkico_pending_submissions_v1_stu_queue_1');

  const att1 = makeAttempt('att_q1', '2026-12-06T10:00:00.000Z', 80);
  const att2 = makeAttempt('att_q2', '2026-12-06T10:05:00.000Z', 90);

  enqueuePendingSubmission(uid, { attempt: att1, queuedAt: att1.completedAt }, storage);
  enqueuePendingSubmission(uid, { attempt: att2, queuedAt: att2.completedAt }, storage);
  enqueuePendingSubmission(
    uid,
    { attempt: { ...att1, durationSeconds: 250 }, queuedAt: att1.completedAt },
    storage
  );

  const loaded = loadPendingSubmissions(uid, storage);
  assert.equal(loaded.length, 2);
  assert.equal(loaded[0].attempt.id, 'att_q1');
  assert.equal(loaded[0].attempt.durationSeconds, 250);

  const afterRemove = removePendingSubmission(uid, 'att_q1', storage);
  assert.equal(afterRemove.length, 1);
  assert.equal(afterRemove[0].attempt.id, 'att_q2');

  removePendingSubmission(uid, 'att_q2', storage);
  assert.equal(loadPendingSubmissions(uid, storage).length, 0);
  assert.equal(storage.getItem(getSubmissionQueueKey(uid)), null);
});

test('sortContestLeaderboard sorts by score desc, duration asc, then tabSwitchCount asc', () => {
  const entries: ContestSubmissionEntry[] = [
    {
      studentUid: 'u3',
      studentCode: 'HS003',
      studentName: 'C',
      finalScore: 80,
      maxScore: 100,
      accuracyPercent: 80,
      durationSeconds: 400,
      tabSwitchCount: 0,
      submittedAt: '2026-12-06T13:10:00.000Z',
    },
    {
      studentUid: 'u1',
      studentCode: 'HS001',
      studentName: 'A',
      finalScore: 90,
      maxScore: 100,
      accuracyPercent: 90,
      durationSeconds: 500,
      tabSwitchCount: 2,
      submittedAt: '2026-12-06T13:12:00.000Z',
    },
    {
      studentUid: 'u2',
      studentCode: 'HS002',
      studentName: 'B',
      finalScore: 90,
      maxScore: 100,
      accuracyPercent: 90,
      durationSeconds: 450,
      tabSwitchCount: 1,
      submittedAt: '2026-12-06T13:15:00.000Z',
    },
    {
      studentUid: 'u4',
      studentCode: 'HS004',
      studentName: 'D',
      finalScore: 90,
      maxScore: 100,
      accuracyPercent: 90,
      durationSeconds: 450,
      tabSwitchCount: 0,
      submittedAt: '2026-12-06T13:16:00.000Z',
    },
  ];

  const sorted = sortContestLeaderboard(entries);
  assert.deepEqual(
    sorted.map((x) => x.studentUid),
    ['u4', 'u2', 'u1', 'u3']
  );
});

test('getContestPhase detects upcoming, live, and ended boundaries accurately', () => {
  const start = '2026-12-06T13:00:00.000Z';
  const end = '2026-12-06T14:00:00.000Z';
  assert.equal(getContestPhase(start, end, Date.parse('2026-12-06T12:59:59.000Z')), 'upcoming');
  assert.equal(getContestPhase(start, end, Date.parse('2026-12-06T13:30:00.000Z')), 'live');
  assert.equal(getContestPhase(start, end, Date.parse('2026-12-06T14:00:00.000Z')), 'ended');
});

test('weeklyProgressReport builds weekly summary, Zalo digest, and flags at-risk students', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00.000Z');
  const cls: ClassGroup = {
    id: 'cls_1',
    classCode: 'HKICO-5A',
    className: 'Đội tuyển 5A',
    subject: 'blockly',
    teacherName: 'Cô Lan',
    teacherEmail: 'lan@hkico.local',
    schedule: 'Tối Chủ nhật 20:00',
    description: 'Lớp luyện thi',
    status: 'active',
    createdByUid: 'gv_1',
    createdAt: '2026-10-01T00:00:00.000Z',
    updatedAt: '2026-12-06T00:00:00.000Z',
  };

  assert.equal(computeDaysSinceIso('2026-11-30T12:00:00.000Z', nowMs), 6);

  const activeWeakStudent = makeStudent({
    uid: 'stu_weak',
    accountCode: 'HS001',
    studentCode: 'HS001',
    displayName: 'Trần Gia Bảo',
    loginCount: 5,
    lastActiveAt: '2026-12-05T12:00:00.000Z',
  });
  const absentStudent = makeStudent({
    uid: 'stu_absent',
    accountCode: 'HS002',
    studentCode: 'HS002',
    displayName: 'Lê Thảo Vy',
    loginCount: 1,
    lastActiveAt: '2026-11-28T12:00:00.000Z',
  });
  const suspendedStudent = makeStudent({
    uid: 'stu_susp',
    status: 'suspended',
    loginCount: 0,
    lastActiveAt: undefined,
  });

  const weakAttempt = makeAttempt('w1', '2026-12-04T10:00:00.000Z', 40, [
    'loops',
    'loops',
    'loops',
  ]);
  const summary = buildStudentWeeklyProgressSummary({
    student: activeWeakStudent,
    classGroup: cls,
    attempts: [weakAttempt],
    nowMs,
  });

  assert.equal(summary.weeklyAttemptCount, 1);
  assert.equal(summary.weeklyAvgAccuracyPercent, 40);
  assert.equal(summary.weakestTopics[0]?.topic, 'loops');
  assert.ok(summary.formattedZaloText.includes('Trần Gia Bảo'));
  assert.ok(summary.formattedZaloText.includes('5 lượt truy cập'));

  const digest = buildClassWeeklyZaloDigest([summary], cls);
  assert.ok(digest.includes('HKICO-5A'));
  assert.ok(digest.includes('Trần Gia Bảo'));

  const alerts = detectAtRiskStudents({
    students: [activeWeakStudent, absentStudent, suspendedStudent],
    attemptsMap: {
      stu_weak: [weakAttempt],
      stu_absent: [],
      stu_susp: [],
    },
    classSubject: 'blockly',
    nowMs,
    inactiveDaysThreshold: 5,
    weakScoreThreshold: 60,
  });

  assert.equal(alerts.length, 2);
  const weakAlert = alerts.find((a) => a.student.uid === 'stu_weak');
  const absentAlert = alerts.find((a) => a.student.uid === 'stu_absent');
  assert.ok(weakAlert);
  assert.equal(weakAlert.isInactive, false);
  assert.equal(weakAlert.weakTopicAccuracy, 0);
  assert.ok(absentAlert);
  assert.equal(absentAlert.isInactive, true);
  assert.equal(absentAlert.daysSinceLastActive, 8);

  const compact = buildCompactParentWeeklyText(summary);
  assert.ok(compact.includes('Trần Gia Bảo'));
  assert.ok(compact.includes('1) Chuyên cần:'));
  assert.ok(compact.includes('2) Tiến bộ:'));
  assert.ok(compact.includes('3) Lỗ hổng cần củng cố:'));
});

test('selectWeeklyQuestQuestions mixes weak topic basic/intermediate first, skips excluded, and falls back when no history', () => {
  const mkQ = (
    id: string,
    topic: Question['topic'],
    difficulty: Question['difficulty']
  ): Question => ({
    id,
    examId: 1,
    number: 1,
    topic,
    difficulty,
    prompt: `Q ${id}`,
    options: [
      { letter: 'A', text: '1' },
      { letter: 'B', text: '2' },
    ],
    correctAnswer: 'A',
    explanationVi: 'ok',
    commonMistakeVi: 'none',
  });

  const fakePaper: ExamPaper = {
    id: 1,
    title: 'Sample Blockly',
    subtitle: 'Demo',
    yearLabel: '2026',
    subject: 'blockly',
    roundType: 'preliminary',
    questionCount: 6,
    pdfStartPage: 1,
    durationMinutes: 60,
    correctPoints: 2,
    wrongPenalty: 1,
    basePoints: 10,
    maxScore: 40,
    questions: [
      mkQ('q_loop_adv', 'loops', 'advanced'),
      mkQ('q_loop_bas1', 'loops', 'basic'),
      mkQ('q_loop_int1', 'loops', 'intermediate'),
      mkQ('q_loop_bad', 'loops', 'basic'),
      mkQ('q_list_bas1', 'lists', 'basic'),
      mkQ('q_math_bas1', 'math', 'basic'),
    ],
  };

  const picked = selectWeeklyQuestQuestions({
    exams: [fakePaper],
    subject: 'blockly',
    weakTopic: 'loops',
    targetCount: 4,
    excludedQuestionIds: new Set(['q_loop_bad']),
  });

  assert.equal(picked.length, 4);
  assert.ok(!picked.some((q) => q.id === 'q_loop_bad'));
  assert.equal(picked[0].id, 'q_loop_bas1');
  assert.equal(picked[1].id, 'q_loop_int1');

  // Fallback with null weakTopic still returns accessible basic pack
  const starter = selectWeeklyQuestQuestions({
    exams: [fakePaper],
    subject: 'blockly',
    weakTopic: null,
    targetCount: 3,
  });
  assert.equal(starter.length, 3);
  assert.equal(starter[0].difficulty, 'basic');
});
