import assert from 'node:assert/strict';
import test from 'node:test';
import {
  evaluateCommonStudyDocAccess,
  evaluateTeacherResourceAccess,
  formatDocRemainingTimeVi,
  isScreenshotOrCaptureShortcut,
  sanitizeDocPasses,
  STUDY_DOC_PASS_PLANS,
  unlockDocPassWithCoins,
} from './studyDocAccess';

test('superadmin always gets unlimited access to common study docs', () => {
  const decision = evaluateCommonStudyDocAccess({
    role: 'superadmin',
    isGuest: false,
    subject: 'blockly',
  });
  assert.equal(decision.allowed, true);
  assert.equal(decision.reason, 'superadmin');
  assert.equal(decision.isTimedAccess, false);
});

test('guest is blocked from opening protected common study docs', () => {
  const decision = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: true,
    subject: 'scratch',
  });
  assert.equal(decision.allowed, false);
  assert.equal(decision.reason, 'guest_blocked');
});

test('student who purchased course (unlockedSubjects or enrolled class) views common docs freely', () => {
  const viaUnlocked = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: false,
    subject: 'python',
    unlockedSubjects: ['python'],
  });
  assert.equal(viaUnlocked.allowed, true);
  assert.equal(viaUnlocked.reason, 'course_purchased');

  const viaClass = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: false,
    subject: 'scratch',
    classSubject: 'scratch',
  });
  assert.equal(viaClass.allowed, true);
  assert.equal(viaClass.reason, 'course_purchased');
});

test('student without purchased course is gated and unlocks timed access via Xu docPasses', () => {
  const nowMs = Date.parse('2026-05-01T10:00:00.000Z');

  const locked = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: false,
    subject: 'blockly',
    unlockedSubjects: ['scratch'],
    nowMs,
  });
  assert.equal(locked.allowed, false);
  assert.equal(locked.reason, 'requires_course_or_coins');

  const unlock = unlockDocPassWithCoins({
    coinBalance: 80,
    subject: 'blockly',
    planId: 'doc_2h',
    nowMs,
  });
  assert.equal(unlock.ok, true);
  if (!unlock.ok) return;
  assert.equal(unlock.nextCoinBalance, 55);

  const active = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: false,
    subject: 'blockly',
    docPasses: unlock.nextDocPasses,
    nowMs: nowMs + 30 * 60 * 1000,
  });
  assert.equal(active.allowed, true);
  assert.equal(active.reason, 'doc_coin_pass');
  assert.equal(active.isTimedAccess, true);
  assert.equal(active.remainingMs, 90 * 60 * 1000);

  const expired = evaluateCommonStudyDocAccess({
    role: 'student',
    isGuest: false,
    subject: 'blockly',
    docPasses: unlock.nextDocPasses,
    nowMs: nowMs + 2 * 60 * 60 * 1000 + 1000,
  });
  assert.equal(expired.allowed, false);
  assert.equal(expired.reason, 'requires_course_or_coins');
});

test('teacher views own uploaded docs and classroom docs freely, but common library requires timed Xu pass', () => {
  const nowMs = Date.parse('2026-05-01T10:00:00.000Z');

  // Even when teacher profile has unlockedSubjects populated, common docs still require timed Xu pass
  const commonLocked = evaluateCommonStudyDocAccess({
    role: 'teacher',
    isGuest: false,
    subject: 'blockly',
    unlockedSubjects: ['scratch', 'blockly', 'python'],
    nowMs,
  });
  assert.equal(commonLocked.allowed, false);
  assert.equal(commonLocked.reason, 'teacher_common_requires_coins');

  // Teacher's own uploaded resource (even if scope === 'subject') is completely free
  const ownResource = evaluateTeacherResourceAccess({
    role: 'teacher',
    isGuest: false,
    actorId: 'teacher_01',
    resource: { scope: 'subject', authorId: 'teacher_01', subject: 'blockly' },
    commonAccess: commonLocked,
  });
  assert.equal(ownResource.allowed, true);
  assert.equal(ownResource.reason, 'teacher_own_doc');

  // Classroom doc is free for teacher
  const classResource = evaluateTeacherResourceAccess({
    role: 'teacher',
    isGuest: false,
    actorId: 'teacher_01',
    resource: { scope: 'class', authorId: 'teacher_02', subject: 'blockly' },
    commonAccess: commonLocked,
  });
  assert.equal(classResource.allowed, true);
  assert.equal(classResource.reason, 'classroom_doc');

  // Another author's common doc is gated for teacher until unlocked with Xu
  const otherCommon = evaluateTeacherResourceAccess({
    role: 'teacher',
    isGuest: false,
    actorId: 'teacher_01',
    resource: { scope: 'subject', authorId: 'SUPERADMIN', subject: 'blockly' },
    commonAccess: commonLocked,
  });
  assert.equal(otherCommon.allowed, false);
  assert.equal(otherCommon.reason, 'teacher_common_requires_coins');
});

test('unlockDocPassWithCoins rejects insufficient coins and stacks remaining time when renewing', () => {
  const nowMs = Date.parse('2026-05-01T10:00:00.000Z');
  const fail = unlockDocPassWithCoins({
    coinBalance: 10,
    subject: 'scratch',
    planId: 'doc_2h',
    nowMs,
  });
  assert.equal(fail.ok, false);

  const first = unlockDocPassWithCoins({
    coinBalance: 200,
    subject: 'scratch',
    planId: 'doc_2h',
    nowMs,
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  const second = unlockDocPassWithCoins({
    coinBalance: first.nextCoinBalance,
    docPasses: first.nextDocPasses,
    subject: 'scratch',
    planId: 'doc_24h',
    nowMs: nowMs + 60 * 60 * 1000, // 1h left
  });
  assert.equal(second.ok, true);
  if (!second.ok) return;

  const expectedExpiry =
    nowMs + STUDY_DOC_PASS_PLANS[0].durationMs + STUDY_DOC_PASS_PLANS[1].durationMs;
  assert.equal(Date.parse(second.expiresAt), expectedExpiry);
});

test('sanitizeDocPasses strips invalid keys and malformed timestamps', () => {
  const cleaned = sanitizeDocPasses({
    scratch: '2026-06-01T00:00:00.000Z',
    blockly: 'not-a-date',
    python: 12345,
    hacked: '2099-01-01T00:00:00.000Z',
  });
  assert.deepEqual(cleaned, { scratch: '2026-06-01T00:00:00.000Z' });
});

test('formatDocRemainingTimeVi formats days, hours, minutes, seconds cleanly', () => {
  assert.equal(formatDocRemainingTimeVi(0), '00 phút 00 giây');
  assert.equal(formatDocRemainingTimeVi(45_000), '00 phút 45 giây');
  assert.equal(formatDocRemainingTimeVi(3 * 60_000 + 12_000), '03 phút 12 giây');
  assert.equal(formatDocRemainingTimeVi(2 * 3600_000 + 15 * 60_000), '2 giờ 15 phút 00 giây');
  assert.equal(formatDocRemainingTimeVi(86400_000 + 3600_000 + 5 * 60_000), '1 ngày 1 giờ 05 phút');
});

test('isScreenshotOrCaptureShortcut detects screenshot, print, save, copy, and DevTools shortcuts', () => {
  assert.equal(isScreenshotOrCaptureShortcut({ key: 'PrintScreen' }), true);
  assert.equal(
    isScreenshotOrCaptureShortcut({ key: '4', metaKey: true, shiftKey: true }),
    true
  );
  assert.equal(
    isScreenshotOrCaptureShortcut({ key: 's', metaKey: true, shiftKey: true }),
    true
  );
  assert.equal(isScreenshotOrCaptureShortcut({ key: 'p', ctrlKey: true }), true);
  assert.equal(isScreenshotOrCaptureShortcut({ key: 'F12' }), true);
  assert.equal(isScreenshotOrCaptureShortcut({ key: 'ArrowRight' }), false);
});
