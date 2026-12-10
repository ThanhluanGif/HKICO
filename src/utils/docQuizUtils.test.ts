import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDocQuizLaunchPayload,
  buildFallbackQuizFromDocumentText,
  sanitizeDocQuizQuestions,
  validateDocQuizSaveInput,
} from './docQuizUtils';

test('buildFallbackQuizFromDocumentText generates requested valid 4-option Vietnamese questions', () => {
  const qs = buildFallbackQuizFromDocumentText({
    title: 'Phiếu ôn Vòng lặp Blockly tuần 3',
    subject: 'blockly',
    contentText:
      '[Trang 1] Vòng lặp lồng nhau nhân số lần lặp của vòng ngoài và vòng trong. Biến đếm cần được khởi tạo trước khi vào vòng lặp.',
    count: 6,
    difficulty: 'intermediate',
  });

  assert.equal(qs.length, 6);
  for (let i = 0; i < qs.length; i += 1) {
    assert.equal(qs[i].number, i + 1);
    assert.equal(qs[i].options.length, 4);
    assert.ok(['A', 'B', 'C', 'D'].includes(qs[i].correctAnswer));
    assert.ok(qs[i].explanationVi.length > 5);
  }
});

test('validateDocQuizSaveInput enforces 2-tier RBAC (teacher class-only, superadmin global/class)', () => {
  const sampleQs = buildFallbackQuizFromDocumentText({
    title: 'Đề ôn Scratch',
    subject: 'scratch',
    contentText: 'Khối di chuyển và bút vẽ Pen 2D giúp vẽ đa giác đều.',
    count: 5,
  });

  // Teacher trying to save with scope 'subject' is forced to 'class' and requires classId
  const teacherNoClass = validateDocQuizSaveInput(
    {
      title: 'Quiz Scratch lớp 3A',
      subject: 'scratch',
      scope: 'subject',
      classId: '',
      durationMinutes: 20,
      questions: sampleQs,
    },
    'teacher'
  );
  assert.equal(teacherNoClass.ok, false);

  const teacherWithClass = validateDocQuizSaveInput(
    {
      title: 'Quiz Scratch lớp 3A',
      subject: 'scratch',
      scope: 'subject',
      classId: 'cls-3a',
      classCode: 'SCR-3A',
      durationMinutes: 20,
      questions: sampleQs,
    },
    'teacher'
  );
  assert.equal(teacherWithClass.ok, true);
  if (teacherWithClass.ok) {
    assert.equal(teacherWithClass.value.scope, 'class');
    assert.equal(teacherWithClass.value.classId, 'cls-3a');
  }

  // Superadmin can save with scope 'subject' (global subject library)
  const adminGlobal = validateDocQuizSaveInput(
    {
      title: 'Quiz chuẩn Blockly Chương 1',
      subject: 'blockly',
      scope: 'subject',
      durationMinutes: 25,
      questions: sampleQs,
    },
    'superadmin'
  );
  assert.equal(adminGlobal.ok, true);
  if (adminGlobal.ok) {
    assert.equal(adminGlobal.value.scope, 'subject');
    assert.equal(adminGlobal.value.classId, '');
  }
});

test('sanitizeDocQuizQuestions drops malformed items and buildDocQuizLaunchPayload produces playable questions', () => {
  const cleaned = sanitizeDocQuizQuestions(
    [
      { prompt: 'Ngắn', options: [] }, // invalid -> dropped
      {
        prompt: 'Kết quả của phép toán 9 % 4 trong Python là bao nhiêu?',
        options: [
          { letter: 'A', text: '1' },
          { letter: 'B', text: '2' },
          { letter: 'C', text: '3' },
          { letter: 'D', text: '0' },
        ],
        correctAnswer: 'A',
        topic: 'math',
        difficulty: 'foundation',
        explanationVi: '9 chia 4 dư 1.',
        commonMistakeVi: 'Nhầm thương 2 với dư 1.',
      },
    ],
    'python'
  );

  assert.equal(cleaned.length, 1);
  assert.equal(cleaned[0].correctAnswer, 'A');

  const launch = buildDocQuizLaunchPayload(
    {
      id: 'dq_1',
      title: 'Quiz Python cơ bản',
      subject: 'python',
      sourceResourceId: 'res_1',
      sourceResourceTitle: 'Tài liệu Python 1',
      scope: 'subject',
      classId: '',
      classCode: '',
      durationMinutes: 15,
      questions: cleaned,
      authorUid: 'admin-1',
      authorName: 'Admin',
      authorRole: 'superadmin',
      createdAt: '2026-12-10T00:00:00Z',
      updatedAt: '2026-12-10T00:00:00Z',
    },
    'mock'
  );

  assert.equal(launch.title, 'Quiz Python cơ bản');
  assert.equal(launch.mode, 'mock');
  assert.equal(launch.questions.length, 1);
  assert.equal(launch.scoringConfig.maxScore, 2);
  assert.equal(launch.scoringConfig.durationMinutes, 15);
});
