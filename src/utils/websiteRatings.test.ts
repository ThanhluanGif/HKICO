import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeWebsiteRatingSummary,
  DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION,
  DEFAULT_RATING_AUTO_REPLIES,
  isLowRatingCareNeeded,
  normalizeStarRating,
  resolveAutoReplyMessage,
  sanitizeRatingAutoReplyTemplates,
} from './websiteRatings';
import { WebsiteRatingRecord } from '../types/exam';

test('normalizeStarRating validates integers 1 through 5 only', () => {
  assert.equal(normalizeStarRating(1), 1);
  assert.equal(normalizeStarRating('5'), 5);
  assert.equal(normalizeStarRating(0), null);
  assert.equal(normalizeStarRating(6), null);
  assert.equal(normalizeStarRating(3.5), null);
  assert.equal(normalizeStarRating('abc'), null);
});

test('ratings under 3 stars trigger automatic follow-up question asking why', () => {
  assert.equal(isLowRatingCareNeeded(1), true);
  assert.equal(isLowRatingCareNeeded(2), true);
  assert.equal(isLowRatingCareNeeded(3), false);
  assert.equal(isLowRatingCareNeeded(4), false);
  assert.equal(isLowRatingCareNeeded(5), false);

  const reply1 = resolveAutoReplyMessage({
    stars: 1,
    userName: 'Minh Khôi',
    userRole: 'student',
  });
  assert.equal(reply1.requiresFollowUp, true);
  assert.equal(reply1.followUpQuestion, DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION);
  assert.ok(reply1.message.includes('Minh Khôi'));
  assert.ok(reply1.message.includes('Vì sao bạn đánh giá 1★ như vậy?'));
  assert.ok(reply1.message.includes('học sinh') && reply1.message.includes('giáo viên'));

  const reply2 = resolveAutoReplyMessage({
    stars: 2,
    userName: 'Cô Lan',
    userRole: 'teacher',
  });
  assert.equal(reply2.requiresFollowUp, true);
  assert.ok(reply2.message.includes('Vì sao bạn đánh giá 2★ như vậy?'));

  const reply5 = resolveAutoReplyMessage({
    stars: 5,
    userName: 'Minh Khôi',
    userRole: 'student',
  });
  assert.equal(reply5.requiresFollowUp, false);
  assert.equal(reply5.followUpQuestion, '');
  assert.ok(reply5.message.includes('5★'));
  assert.ok(reply5.message.includes('học sinh') && reply5.message.includes('thầy cô giáo'));
});

test('sanitizeRatingAutoReplyTemplates preserves defaults and supports custom templates', () => {
  const custom = sanitizeRatingAutoReplyTemplates({
    1: 'Xin lỗi {name} ({role}), vì sao bạn đánh giá 1 sao vậy?',
    3: '', // too short -> falls back to default
  });
  assert.equal(custom[1], 'Xin lỗi {name} ({role}), vì sao bạn đánh giá 1 sao vậy?');
  assert.equal(custom[3], DEFAULT_RATING_AUTO_REPLIES[3]);

  const resolved = resolveAutoReplyMessage({
    stars: 1,
    templates: custom,
    userName: 'An',
    userRole: 'student',
  });
  assert.equal(resolved.message, 'Xin lỗi An (Học sinh), vì sao bạn đánh giá 1 sao vậy?');
});

test('computeWebsiteRatingSummary aggregates average stars, distribution, and care counts', () => {
  const sample: WebsiteRatingRecord[] = [
    {
      id: 'r1',
      visitorId: 'v1',
      userId: 'u1',
      userRole: 'student',
      userName: 'HS A',
      userCode: 'TE-100001',
      userEmail: '',
      stars: 5,
      comment: 'Rất hay',
      autoReplyMessage: 'Cảm ơn 5★',
      requiresFollowUp: false,
      followUpQuestion: '',
      followUpAnswer: '',
      followUpAnsweredAt: null,
      superadminReply: '',
      superadminRepliedBy: '',
      superadminRepliedAt: null,
      createdAt: '2026-12-04T10:00:00.000Z',
      updatedAt: '2026-12-04T10:00:00.000Z',
    },
    {
      id: 'r2',
      visitorId: 'v2',
      userId: 'u2',
      userRole: 'teacher',
      userName: 'GV B',
      userCode: '',
      userEmail: 'gv@example.com',
      stars: 2,
      comment: 'Hơi chậm',
      autoReplyMessage: 'Vì sao bạn đánh giá 2★ như vậy?',
      requiresFollowUp: true,
      followUpQuestion: DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION,
      followUpAnswer: 'Mạng lag lúc tải PDF',
      followUpAnsweredAt: '2026-12-04T10:05:00.000Z',
      superadminReply: 'Đã tối ưu PDF cho cô ạ!',
      superadminRepliedBy: 'nluan5517@gmail.com',
      superadminRepliedAt: '2026-12-04T10:10:00.000Z',
      createdAt: '2026-12-04T10:00:00.000Z',
      updatedAt: '2026-12-04T10:10:00.000Z',
    },
  ];

  const summary = computeWebsiteRatingSummary(sample);
  assert.equal(summary.totalCount, 2);
  assert.equal(summary.averageStars, 3.5);
  assert.equal(summary.lowRatingCount, 1);
  assert.equal(summary.followUpAnsweredCount, 1);
  assert.equal(summary.superadminRepliedCount, 1);
  assert.equal(summary.distribution[5], 1);
  assert.equal(summary.distribution[2], 1);
  assert.equal(summary.distribution[1], 0);
});
