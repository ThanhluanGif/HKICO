import test from 'node:test';
import assert from 'node:assert/strict';
import { ChatConversation, ChatMessage, ClassGroup } from '../types/exam';
import {
  buildSharedMessageCopyText,
  canRecallMessageForEveryone,
  canShareMessage,
  composeForwardedMessageText,
  filterVisibleMessagesForActor,
  formatRecallRemainingLabel,
  getShareableConversations,
  isMessageHiddenForActor,
  MESSAGE_RECALL_WINDOW_MS,
} from './chatMessageActions';

function makeMsg(overrides: Partial<ChatMessage> = {}): ChatMessage {
  return {
    id: 'm_1',
    conversationId: 'ST_A_B',
    senderId: 'actor_1',
    senderRole: 'student',
    senderName: 'Minh Khôi',
    text: 'Thầy ơi giải thích giúp em câu này với ạ',
    attachmentType: '',
    attachmentLabel: '',
    attachmentQuestionId: '',
    createdAt: '2026-12-01T10:00:00.000Z',
    ...overrides,
  };
}

test('canRecallMessageForEveryone allows sender within 24 hours including exact boundary', () => {
  const createdMs = Date.parse('2026-12-01T10:00:00.000Z');
  const msg = makeMsg({ createdAt: new Date(createdMs).toISOString() });

  const after1h = canRecallMessageForEveryone(msg, 'actor_1', createdMs + 60 * 60 * 1000);
  assert.equal(after1h.allowed, true);
  if (after1h.allowed) {
    assert.equal(after1h.remainingMs, 23 * 60 * 60 * 1000);
    assert.equal(after1h.remainingLabelVi, '23 giờ');
  }

  const exact24h = canRecallMessageForEveryone(
    msg,
    'actor_1',
    createdMs + MESSAGE_RECALL_WINDOW_MS
  );
  assert.equal(exact24h.allowed, true);
});

test('canRecallMessageForEveryone blocks recall strictly after 24 hours', () => {
  const createdMs = Date.parse('2026-12-01T10:00:00.000Z');
  const msg = makeMsg({ createdAt: new Date(createdMs).toISOString() });

  const past24h = canRecallMessageForEveryone(
    msg,
    'actor_1',
    createdMs + MESSAGE_RECALL_WINDOW_MS + 1
  );
  assert.equal(past24h.allowed, false);
  if (!past24h.allowed) {
    assert.equal(past24h.reason, 'expired_24h');
    assert.match(past24h.reasonVi, /24 giờ/);
  }
});

test('canRecallMessageForEveryone blocks non-sender and already-recalled messages', () => {
  const createdMs = Date.parse('2026-12-01T10:00:00.000Z');
  const msg = makeMsg({ createdAt: new Date(createdMs).toISOString() });

  const notSender = canRecallMessageForEveryone(msg, 'actor_2', createdMs + 5000);
  assert.equal(notSender.allowed, false);
  if (!notSender.allowed) {
    assert.equal(notSender.reason, 'not_sender');
  }

  const recalled = canRecallMessageForEveryone(
    makeMsg({ isRecalled: true, createdAt: new Date(createdMs).toISOString() }),
    'actor_1',
    createdMs + 5000
  );
  assert.equal(recalled.allowed, false);
  if (!recalled.allowed) {
    assert.equal(recalled.reason, 'already_recalled');
  }
});

test('formatRecallRemainingLabel formats hours, minutes, and sub-minute cleanly', () => {
  assert.equal(formatRecallRemainingLabel(30_000), 'dưới 1 phút');
  assert.equal(formatRecallRemainingLabel(45 * 60 * 1000), '45 phút');
  assert.equal(formatRecallRemainingLabel(2 * 60 * 60 * 1000 + 15 * 60 * 1000), '2 giờ 15 phút');
});

test('delete-for-me hides message only for actors in deletedForActorIds', () => {
  const m1 = makeMsg({ id: 'm_1', deletedForActorIds: ['actor_1'] });
  const m2 = makeMsg({ id: 'm_2' });

  assert.equal(isMessageHiddenForActor(m1, 'actor_1'), true);
  assert.equal(isMessageHiddenForActor(m1, 'actor_2'), false);

  const visibleFor1 = filterVisibleMessagesForActor([m1, m2], 'actor_1');
  assert.deepEqual(visibleFor1.map((m) => m.id), ['m_2']);

  const visibleFor2 = filterVisibleMessagesForActor([m1, m2], 'actor_2');
  assert.deepEqual(visibleFor2.map((m) => m.id), ['m_1', 'm_2']);
});

test('canShareMessage allows text, question, or media messages and blocks recalled messages', () => {
  assert.equal(canShareMessage(makeMsg()), true);
  assert.equal(canShareMessage(makeMsg({ isRecalled: true })), false);
  assert.equal(
    canShareMessage(
      makeMsg({
        text: '',
        attachmentType: 'question',
        attachmentQuestionId: 'sc1-q1',
      })
    ),
    true
  );
  assert.equal(
    canShareMessage(
      makeMsg({
        text: '',
        mediaType: 'image',
        mediaDataUrl: 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/',
      })
    ),
    true
  );
  assert.equal(canShareMessage(makeMsg({ text: '' })), false);
});

test('buildSharedMessageCopyText and composeForwardedMessageText format clean share output', () => {
  const msg = makeMsg({
    senderName: 'Cô Lan',
    attachmentType: 'question',
    attachmentLabel: 'Scratch · Đề 1 · Câu 3',
    mediaType: 'audio',
    mediaDurationSec: 18,
    text: 'Các em chú ý vòng lặp ở khối lệnh thứ 2 nhé.',
  });
  const copy = buildSharedMessageCopyText(msg);
  assert.match(copy, /Chia sẻ từ Cô Lan/);
  assert.match(copy, /Scratch · Đề 1 · Câu 3/);
  assert.match(copy, /0:18/);
  assert.match(copy, /vòng lặp/);

  assert.equal(
    composeForwardedMessageText('Nội dung gốc', 'Gửi cả lớp tham khảo'),
    'Gửi cả lớp tham khảo\n\nNội dung gốc'
  );
  assert.equal(composeForwardedMessageText('', 'Xem hình này nhé'), 'Xem hình này nhé');
});

test('getShareableConversations excludes locked class chats for students and filters by search query', () => {
  const baseConv: ChatConversation = {
    id: 'CLASS_SC01',
    type: 'class_group',
    title: 'Nhóm lớp SC01 · Scratch K1',
    classId: 'SC01',
    subject: 'scratch',
    participantIds: ['teacher_1'],
    participantLabels: { teacher_1: 'Cô Lan' },
    lastMessageText: '',
    lastMessageAt: null,
    lastSenderId: '',
    lastSenderName: '',
    lastReadAtByParticipant: {},
    requestCategory: '',
    requestStatus: '',
    createdByActorId: 'teacher_1',
    createdAt: '2026-12-01T00:00:00.000Z',
    updatedAt: '2026-12-01T00:00:00.000Z',
  };
  const directConv: ChatConversation = {
    ...baseConv,
    id: 'ST_A_B',
    type: 'student_teacher',
    title: 'Hỏi bài · Cô Lan',
    classId: '',
  };

  const classesById = new Map<string, ClassGroup>([
    [
      'SC01',
      {
        id: 'SC01',
        classCode: 'SC01',
        className: 'Scratch K1',
        subject: 'scratch',
        teacherId: 'teacher_1',
        teacherName: 'Cô Lan',
        teacherEmail: 'lan@example.com',
        schedule: 'Thứ 7 · 08:30',
        description: 'Lớp luyện thi Scratch',
        status: 'active',
        chatEnabled: false,
        createdByUid: 'uid_teacher_1',
        createdAt: '2026-12-01T00:00:00.000Z',
        updatedAt: '2026-12-01T00:00:00.000Z',
      },
    ],
  ]);

  const studentTargets = getShareableConversations({
    conversations: [baseConv, directConv],
    role: 'student',
    classesById,
  });
  assert.deepEqual(studentTargets.map((c) => c.id), ['ST_A_B']);

  const teacherTargets = getShareableConversations({
    conversations: [baseConv, directConv],
    role: 'teacher',
    classesById,
    searchQuery: 'sc01',
  });
  assert.deepEqual(teacherTargets.map((c) => c.id), ['CLASS_SC01']);
});
