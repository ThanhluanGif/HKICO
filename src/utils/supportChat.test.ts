import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildSupportMailtoHref,
  formatChatTranscript,
  getChatbotQuickPrompts,
  validateSupportMessageInput,
} from './supportChat.ts';

test('validateSupportMessageInput rejects empty or short messages and invalid emails', () => {
  const emptyRes = validateSupportMessageInput({ message: 'hi' });
  assert.equal(emptyRes.valid, false);

  const badEmail = validateSupportMessageInput({
    message: 'Em cần cấp lại mật khẩu cho mã TE-013575',
    contactEmail: 'khonghople',
  });
  assert.equal(badEmail.valid, false);
});

test('validateSupportMessageInput sanitizes valid messages and default subject', () => {
  const ok = validateSupportMessageInput({
    message: '  Em muốn hỏi về câu vòng lặp ở Đề số 2 ạ.  ',
    contactEmail: ' PHUHUYNH@Example.COM ',
    subject: '',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.contactEmail, 'phuhuynh@example.com');
  assert.ok((ok.sanitized?.subject.length ?? 0) > 0);
  assert.equal(ok.sanitized?.message, 'Em muốn hỏi về câu vòng lặp ở Đề số 2 ạ.');
});

test('buildSupportMailtoHref builds prefilled mailto targeting nluan5517@gmail.com', () => {
  const href = buildSupportMailtoHref({
    studentName: 'Nguyễn Minh Khang',
    studentCode: 'te-013575',
    contactEmail: 'ph@example.com',
    message: 'Nhờ thầy reset mật khẩu giúp con ạ.',
    chatTranscript: 'Học sinh/PH: Quên mật khẩu',
  });
  assert.ok(href.startsWith('mailto:nluan5517@gmail.com?subject='));
  const decoded = decodeURIComponent(href);
  assert.ok(decoded.includes('TE-013575'));
  assert.ok(decoded.includes('Nguyễn Minh Khang'));
  assert.ok(decoded.includes('Nhờ thầy reset mật khẩu giúp con ạ.'));
  assert.ok(decoded.includes('Lịch sử trao đổi trên Chatbot'));
});

test('formatChatTranscript keeps recent turns formatted cleanly', () => {
  const transcript = formatChatTranscript([
    { id: '1', role: 'user', text: 'Xin chào', createdAt: '2026-01-01T00:00:00Z' },
    { id: '2', role: 'assistant', text: 'Chào em!', createdAt: '2026-01-01T00:00:01Z' },
  ]);
  assert.equal(transcript, 'Học sinh/PH: Xin chào\nChatbot: Chào em!');
});

test('getChatbotQuickPrompts adapts to signed-in subject, class, weak topics, single-course lock, and active question', () => {
  const guestPrompts = getChatbotQuickPrompts({ isSignedIn: false });
  assert.ok(guestPrompts.some((p) => p.id === 'forgot_pw'));
  assert.ok(guestPrompts.some((p) => p.id === 'reset_features'));

  const pythonPrompts = getChatbotQuickPrompts({
    isSignedIn: true,
    activeSubject: 'python',
    allowedSubjects: ['python'],
    hasWeakTopics: false,
    hasClass: true,
  });
  assert.ok(pythonPrompts.some((p) => p.label.includes('Python')));
  assert.ok(!pythonPrompts.some((p) => p.id === 'subjects'));
  assert.ok(pythonPrompts.some((p) => p.id === 'reset_features'));

  const questionPrompts = getChatbotQuickPrompts({
    isSignedIn: true,
    activeSubject: 'blockly',
    allowedSubjects: ['blockly'],
    activeQuestion: {
      questionNumber: 7,
      selectedOption: 'A',
      correctOption: 'C',
    },
  });
  assert.ok(questionPrompts.some((p) => p.id === 'q_why_wrong'));
  assert.ok(questionPrompts[0].label.includes('A'));
  assert.ok(questionPrompts.some((p) => p.id === 'q_similar_practice'));
});

