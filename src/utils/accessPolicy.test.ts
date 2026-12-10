import test from 'node:test';
import assert from 'node:assert/strict';
import {
  isCodeLabExerciseUnlockedForPolicy,
  isExamUnlockedForPolicy,
  isLessonChapterUnlockedForPolicy,
  resolveStudentAccessPolicy,
} from './accessPolicy';

test('Self-registered student without classId gets limited trial policy (2 exams, 1 lesson, 2 labs)', () => {
  const trial = resolveStudentAccessPolicy({
    role: 'student',
    createdByUid: 'self_register',
    classId: '',
  });
  assert.equal(trial.tier, 'trial');
  assert.equal(trial.isTrial, true);
  assert.equal(trial.canAccessFullStudyPdfs, false);
  assert.equal(trial.canUseAiExerciseGenerator, false);

  assert.equal(isExamUnlockedForPolicy(0, trial), true);
  assert.equal(isExamUnlockedForPolicy(1, trial), true);
  assert.equal(isExamUnlockedForPolicy(2, trial), false);

  assert.equal(isLessonChapterUnlockedForPolicy(0, trial), true);
  assert.equal(isLessonChapterUnlockedForPolicy(1, trial), false);

  assert.equal(isCodeLabExerciseUnlockedForPolicy(0, trial), true);
  assert.equal(isCodeLabExerciseUnlockedForPolicy(1, trial), true);
  assert.equal(isCodeLabExerciseUnlockedForPolicy(2, trial), false);
});

test('Self-registered student immediately unlocks official tier once assigned to a class', () => {
  const promoted = resolveStudentAccessPolicy({
    role: 'student',
    createdByUid: 'self_register',
    classId: 'BLOCKLY-CN-16H',
  });
  assert.equal(promoted.tier, 'official');
  assert.equal(promoted.isTrial, false);
  assert.equal(promoted.canAccessFullStudyPdfs, true);
  assert.equal(promoted.canUseAiExerciseGenerator, true);
  assert.equal(isExamUnlockedForPolicy(10, promoted), true);
  assert.equal(isLessonChapterUnlockedForPolicy(5, promoted), true);
  assert.equal(isCodeLabExerciseUnlockedForPolicy(8, promoted), true);
});

test('Admin-created students and staff/parent roles always keep official policy', () => {
  const adminStudent = resolveStudentAccessPolicy({
    role: 'student',
    createdByUid: 'admin-uid-1',
    classId: '',
  });
  assert.equal(adminStudent.isTrial, false);

  const teacher = resolveStudentAccessPolicy({
    role: 'teacher',
    createdByUid: 'self_register',
    classId: '',
  });
  assert.equal(teacher.isTrial, false);
});
