import test from 'node:test';
import assert from 'node:assert/strict';
import { generateMascotQuickReply } from './mascotKnowledge';

const BASE_CTX = {
  role: 'student' as const,
  userName: 'An',
  grade: 'Lớp 4',
  activeSubject: 'scratch' as const,
  allowedSubjects: ['scratch' as const],
  isSignedIn: true,
  mascotName: 'Cú Tri Thức 3D',
};

test('mascotKnowledge answers scoring accurately with both Preliminary and National Final formulas', () => {
  const reply = generateMascotQuickReply('Cách tính điểm HKICO thế nào?', BASE_CTX);
  assert.match(reply, /\+2đ/);
  assert.match(reply, /\+4đ/);
  assert.match(reply, /-1đ/);
});

test('mascotKnowledge answers password self-change and support unread replies accurately', () => {
  const pwReply = generateMascotQuickReply('Em muốn tự đổi mật khẩu ở đâu?', BASE_CTX);
  assert.match(pwReply, /Hồ sơ/);

  const techReply = generateMascotQuickReply('Khi kỹ thuật rep tin nhắn thì sao?', {
    ...BASE_CTX,
    unreadSupportReplies: 1,
  });
  assert.match(techReply, /Hỗ trợ kỹ thuật/);
  assert.match(techReply, /1 phản hồi mới/);
});

test('mascotKnowledge explains Lớp 1 and age-adaptive UI cleanly without generic 3D filler', () => {
  const reply = generateMascotQuickReply('Lớp 1 học môn gì và giao diện thế nào?', BASE_CTX);
  assert.match(reply, /Lớp 1–4/);
  assert.match(reply, /Tiểu học \(Lớp 1–5\)/);
  assert.doesNotMatch(reply, /kéo xoay mô hình 3D/);
});

test('mascotKnowledge honestly refuses out-of-scope questions instead of guessing', () => {
  const reply = generateMascotQuickReply('Giá vàng hôm nay bao nhiêu?', BASE_CTX);
  assert.match(reply, /chưa có thông tin chính xác/i);
  assert.doesNotMatch(reply, /kéo xoay mô hình 3D/);
});
