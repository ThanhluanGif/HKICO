import test from 'node:test';
import assert from 'node:assert/strict';
import type { SupportMessage } from '../types/exam';
import {
  countUnreadSupportReplies,
  getSupportReplyFingerprint,
  mergeSeenSupportReplyKeys,
} from './supportReadState';

function makeMsg(
  id: string,
  status: 'open' | 'replied',
  repliedAt: string | null = null
): SupportMessage {
  return {
    id,
    profileId: 'acc_1',
    studentCode: 'TE-123456',
    studentName: 'Minh An',
    contactEmail: '',
    subject: 'Hỗ trợ',
    message: 'Em cần hỗ trợ',
    chatTranscript: '',
    status,
    adminReply: status === 'replied' ? 'Thầy đã kiểm tra xong.' : '',
    repliedByEmail: status === 'replied' ? 'nluan5517@gmail.com' : '',
    repliedAt,
    createdAt: '2026-12-05T07:00:00.000Z',
    updatedAt: repliedAt ?? '2026-12-05T07:00:00.000Z',
  };
}

test('countUnreadSupportReplies counts unseen replied tickets and clears when marked seen', () => {
  const openMsg = makeMsg('m1', 'open', null);
  const repliedMsg = makeMsg('m2', 'replied', '2026-12-05T08:00:00.000Z');
  const messages = [openMsg, repliedMsg];

  assert.equal(countUnreadSupportReplies(messages, []), 1);

  const seenAfterOpen = mergeSeenSupportReplyKeys([], messages);
  assert.equal(countUnreadSupportReplies(messages, seenAfterOpen), 0);

  // If a newer reply or updated timestamp arrives later, it becomes unread (1) again
  const updatedReply = makeMsg('m2', 'replied', '2026-12-05T09:30:00.000Z');
  const newReply = makeMsg('m3', 'replied', '2026-12-05T10:00:00.000Z');
  assert.notEqual(
    getSupportReplyFingerprint(repliedMsg),
    getSupportReplyFingerprint(updatedReply)
  );
  assert.equal(countUnreadSupportReplies([openMsg, updatedReply], seenAfterOpen), 1);
  assert.equal(
    countUnreadSupportReplies([openMsg, repliedMsg, newReply], seenAfterOpen),
    1
  );
});
