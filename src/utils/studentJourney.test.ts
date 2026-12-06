import test from 'node:test';
import assert from 'node:assert/strict';
import type { UnifiedCurriculumChapter } from '../data/curriculumLibrary';
import type { ExamAttempt, Question } from '../types/exam';
import {
  buildChapterJourneyNodes,
  evaluateMascotTier,
} from './studentJourney';

function mkQ(id: string): Question {
  return {
    id,
    examId: 1,
    number: 1,
    topic: 'loops',
    difficulty: 'basic',
    prompt: `Prompt ${id}`,
    options: [
      { letter: 'A', text: '1' },
      { letter: 'B', text: '2' },
    ],
    correctAnswer: 'A',
    explanationVi: 'ok',
    commonMistakeVi: 'none',
  };
}

function mkAttempt(
  id: string,
  completedAt: string,
  answers: Array<{ questionId: string; isCorrect: boolean; isSkipped?: boolean }>,
  accuracyPercent = 80
): ExamAttempt {
  return {
    id,
    examId: 1,
    examTitle: `Exam ${id}`,
    mode: 'practice',
    studentName: 'HS Test',
    studentSchool: 'THCS Demo',
    startedAt: completedAt,
    completedAt,
    durationSeconds: 180,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: answers.filter((a) => a.isCorrect).length,
      wrongCount: answers.filter((a) => !a.isCorrect && !a.isSkipped).length,
      skippedCount: 0,
      totalQuestions: Math.max(10, answers.length),
      basePoints: 10,
      correctPointsTotal: accuracyPercent,
      wrongPenaltyTotal: 0,
      finalScore: accuracyPercent,
      maxScore: 100,
      accuracyPercent,
      predictedAward: 'Giải Bạc',
    },
    answers: answers.map((a, idx) => ({
      examId: 1,
      questionId: a.questionId,
      questionNumber: idx + 1,
      selectedOption: a.isCorrect ? 'A' : 'B',
      correctOption: 'A',
      isCorrect: a.isCorrect,
      isSkipped: Boolean(a.isSkipped),
      topic: 'loops',
    })),
  };
}

test('buildChapterJourneyNodes classifies mastered, in_progress, and ready stops accurately', () => {
  const chapters: UnifiedCurriculumChapter[] = [
    {
      id: 'ch1',
      subject: 'blockly',
      number: 1,
      title: 'Chương 1',
      englishTitle: 'Ch1',
      pageRange: '1-10',
      pdfUrl: '/a.pdf',
      pdfStartPage: 1,
      summary: 's1',
      topics: ['loops'],
      keyTakeaways: [],
      figures: [],
    },
    {
      id: 'ch2',
      subject: 'blockly',
      number: 2,
      title: 'Chương 2',
      englishTitle: 'Ch2',
      pageRange: '11-20',
      pdfUrl: '/a.pdf',
      pdfStartPage: 11,
      summary: 's2',
      topics: ['lists'],
      keyTakeaways: [],
      figures: [],
    },
    {
      id: 'ch3',
      subject: 'blockly',
      number: 3,
      title: 'Chương 3',
      englishTitle: 'Ch3',
      pageRange: '21-30',
      pdfUrl: '/a.pdf',
      pdfStartPage: 21,
      summary: 's3',
      topics: ['math'],
      keyTakeaways: [],
      figures: [],
    },
  ];

  const chapterQuestionsMap = {
    ch1: [mkQ('c1_1'), mkQ('c1_2'), mkQ('c1_3')],
    ch2: [mkQ('c2_1'), mkQ('c2_2'), mkQ('c2_3')],
    ch3: [mkQ('c3_1'), mkQ('c3_2')],
  };

  const att = mkAttempt('a1', '2026-12-06T08:00:00.000Z', [
    { questionId: 'c1_1', isCorrect: true },
    { questionId: 'c1_2', isCorrect: true },
    { questionId: 'c1_3', isCorrect: true },
    { questionId: 'c2_1', isCorrect: false },
  ]);

  const nodes = buildChapterJourneyNodes({
    chapters,
    chapterQuestionsMap,
    attempts: [att],
  });

  assert.equal(nodes[0].status, 'mastered');
  assert.equal(nodes[0].accuracyPercent, 100);
  assert.equal(nodes[1].status, 'in_progress');
  assert.equal(nodes[1].attemptedCount, 1);
  assert.equal(nodes[2].status, 'ready');
});

test('evaluateMascotTier progresses cleanly across graded milestones', () => {
  const nowMs = Date.parse('2026-12-06T12:00:00.000Z');
  assert.equal(evaluateMascotTier([], nowMs).tier, 1);

  const oneAttempt = [
    mkAttempt('a1', '2026-12-06T08:00:00.000Z', [{ questionId: 'q1', isCorrect: true }], 70),
  ];
  assert.equal(evaluateMascotTier(oneAttempt, nowMs).tier, 2);

  const eightAttempts = Array.from({ length: 8 }, (_, idx) =>
    mkAttempt(
      `m_${idx}`,
      `2026-12-0${Math.min(6, 1 + (idx % 6))}T08:00:00.000Z`,
      [{ questionId: `q_${idx}`, isCorrect: true }],
      90
    )
  );
  const highTier = evaluateMascotTier(eightAttempts, nowMs);
  assert.ok(highTier.tier >= 4);
  assert.equal(highTier.variant, 'guardian');
});
