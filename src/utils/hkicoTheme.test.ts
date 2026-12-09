import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_EXAMS } from '../data/exams';
import type { ExamAttempt } from '../types/exam';
import {
  computeStudentSkillMap,
  resolveWorkspaceTheme,
} from './hkicoTheme';

test('resolveWorkspaceTheme maps grades and subjects to HKICO 2026 themes and C-compact density', () => {
  const tA = resolveWorkspaceTheme({ grade: 'Lớp 3', subject: 'scratch', role: 'student' });
  assert.equal(tA.group, 'A');
  assert.equal(tA.density, 'standard');
  assert.equal(tA.languageLabel, 'Scratch 3.0');

  const tB = resolveWorkspaceTheme({ grade: 'Lớp 6', subject: 'blockly', role: 'student' });
  assert.equal(tB.group, 'B');
  assert.equal(tB.density, 'standard');

  const tC8 = resolveWorkspaceTheme({ grade: 'Lớp 8', subject: 'python', role: 'student' });
  assert.equal(tC8.group, 'C');
  assert.equal(tC8.density, 'standard');

  const tC11 = resolveWorkspaceTheme({ grade: 'Lớp 11', subject: 'python', role: 'student' });
  assert.equal(tC11.group, 'C');
  assert.equal(tC11.density, 'compact');
});

test('computeStudentSkillMap computes mastery statuses and prerequisite unlocks from real attempts', () => {
  const blocklyExam = ALL_EXAMS.find((e) => e.subject === 'blockly')!;
  const coreQ = blocklyExam.questions.find((q) => q.topic === 'blockly_core')!;
  const loopQ = blocklyExam.questions.find((q) => q.topic === 'loops')!;

  const mockAttempt: ExamAttempt = {
    id: 'att-skill-1',
    examId: blocklyExam.id,
    examTitle: blocklyExam.title,
    mode: 'practice',
    studentName: 'Minh Anh',
    studentSchool: 'THCS Cầu Giấy',
    startedAt: '2026-12-09T09:00:00.000Z',
    completedAt: '2026-12-09T09:10:00.000Z',
    durationSeconds: 600,
    timeLimitSeconds: null,
    timedOut: false,
    score: {
      correctCount: 1,
      wrongCount: 1,
      skippedCount: 0,
      totalQuestions: 2,
      basePoints: 16,
      correctPointsTotal: 2,
      wrongPenaltyTotal: 1,
      finalScore: 17,
      maxScore: 56,
      accuracyPercent: 50,
      predictedAward: 'Hoàn thành',
    },
    answers: [
      {
        questionId: coreQ.id,
        examId: blocklyExam.id,
        questionNumber: coreQ.number,
        topic: coreQ.topic,
        selectedOption: coreQ.correctAnswer,
        correctOption: coreQ.correctAnswer,
        isCorrect: true,
        isSkipped: false,
      },
      {
        questionId: loopQ.id,
        examId: blocklyExam.id,
        questionNumber: loopQ.number,
        topic: loopQ.topic,
        selectedOption: 'A',
        correctOption: loopQ.correctAnswer === 'A' ? 'B' : loopQ.correctAnswer,
        isCorrect: false,
        isSkipped: false,
      },
    ],
  };

  const map = computeStudentSkillMap({
    group: 'B',
    attempts: [mockAttempt],
    exams: ALL_EXAMS,
  });

  assert.equal(map.group, 'B');
  assert.equal(map.totalSkills, 12);
  assert.ok(map.masteredCount >= 1);
  assert.ok(map.weakCount >= 1);
  assert.ok(map.recommendedNext.length >= 1);
  assert.ok(map.strongSkills.length >= 1);
  assert.ok(map.weakSkills.length >= 1);
});
