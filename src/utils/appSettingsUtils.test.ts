import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_APP_FEATURE_SETTINGS,
  formatAuditActionLabel,
  maskStudentDisplayName,
  sanitizeAppFeatureSettings,
} from './appSettingsUtils';

test('sanitizeAppFeatureSettings clamps quest count and preserves defaults on missing/invalid inputs', () => {
  const empty = sanitizeAppFeatureSettings(null);
  assert.deepEqual(empty, DEFAULT_APP_FEATURE_SETTINGS);

  const clampedHigh = sanitizeAppFeatureSettings({
    spacedReviewEnabled: false,
    defaultWeeklyQuestCount: 99,
    anonymizeContestNames: true,
  });
  assert.equal(clampedHigh.spacedReviewEnabled, false);
  assert.equal(clampedHigh.streakAndBadgesEnabled, true);
  assert.equal(clampedHigh.defaultWeeklyQuestCount, 20);
  assert.equal(clampedHigh.anonymizeContestNames, true);

  const clampedLow = sanitizeAppFeatureSettings({
    defaultWeeklyQuestCount: 1,
  });
  assert.equal(clampedLow.defaultWeeklyQuestCount, 5);
});

test('maskStudentDisplayName protects real name when anonymizeContestNames is enabled', () => {
  assert.equal(maskStudentDisplayName('Nguyễn Minh An', 'TE-0012', false), 'Nguyễn Minh An');
  assert.equal(maskStudentDisplayName('Nguyễn Minh An', 'TE-0012', true), 'An #0012');
  assert.equal(maskStudentDisplayName('Bảo', '', true), 'Bảo');
});

test('formatAuditActionLabel maps every action cleanly in Vietnamese', () => {
  assert.equal(formatAuditActionLabel('role_change'), 'Đổi vai trò tài khoản');
  assert.equal(formatAuditActionLabel('feature_toggle'), 'Cập nhật công tắc tính năng');
});
