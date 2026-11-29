import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStudentProofKey,
  computeVerifierHashBase64,
  generateStudentCode,
  generateStudentPassword,
  generateUniqueStudentCode,
  isBootstrappedAdminEmail,
  normalizeEmail,
  normalizeGrade,
  normalizeStudentCode,
  sanitizeReminderSettings,
  validateStudentAccountInput,
  validateStudentPassword,
} from './accountValidation';

test('normalizeStudentCode strips invalid characters and uppercases', () => {
  assert.equal(normalizeStudentCode(' hs2026 @ a1 '), 'HS2026A1');
  assert.equal(normalizeStudentCode('hs_01-b'), 'HS_01-B');
});

test('generateStudentCode matches blueprint code pattern', () => {
  const code = generateStudentCode(4);
  assert.match(code, /^[A-Z0-9_-]{4,32}$/);
  assert.ok(code.endsWith('-005'));
});

test('generateUniqueStudentCode avoids collisions in existing set', () => {
  const year = new Date().getFullYear();
  const used = new Set([`HS${year}-001`, `HS${year}-002`]);
  const next = generateUniqueStudentCode(used, 0);
  assert.equal(next, `HS${year}-003`);
  assert.equal(used.has(`HS${year}-003`), true);
});

test('generateStudentPassword and validateStudentPassword enforce bounds', () => {
  const pw = generateStudentPassword(8);
  assert.equal(pw.length, 8);
  assert.equal(validateStudentPassword(pw).valid, true);
  assert.equal(validateStudentPassword('123').valid, false);
  assert.equal(validateStudentPassword('  abcd  ').password, 'abcd');
});

test('computeStudentProofKey and computeVerifierHashBase64 produce deterministic SHA-256 digests', async () => {
  const proof1 = await computeStudentProofKey('hs2026-001', 'Pass1234');
  const proof2 = await computeStudentProofKey('HS2026-001', 'Pass1234');
  assert.equal(proof1.length, 64);
  assert.match(proof1, /^[a-f0-9]{64}$/);
  assert.equal(proof1, proof2);

  const verifier1 = await computeVerifierHashBase64(proof1);
  const verifierOther = await computeVerifierHashBase64(
    await computeStudentProofKey('HS2026-001', 'WrongPass')
  );
  assert.ok(verifier1.length >= 40);
  assert.notEqual(verifier1, verifierOther);
});

test('normalizeGrade normalizes Vietnamese grade variants', () => {
  assert.equal(normalizeGrade('5'), 'Lớp 5');
  assert.equal(normalizeGrade('lop 6'), 'Lớp 6');
  assert.equal(normalizeGrade('Lớp 7 (Blockly)'), 'Lớp 7');
  assert.equal(normalizeGrade(''), 'Lớp 6');
});

test('isBootstrappedAdminEmail matches case-insensitively', () => {
  assert.equal(isBootstrappedAdminEmail('NLuan5517@gmail.com'), true);
  assert.equal(isBootstrappedAdminEmail('student@gmail.com'), false);
  assert.equal(normalizeEmail('  HS1@GMAIL.COM '), 'hs1@gmail.com');
});

test('validateStudentAccountInput enforces blueprint bounds and rejects invalid input', () => {
  const badCode = validateStudentAccountInput({
    studentCode: 'a1',
    email: 'hocsinh@gmail.com',
    fullName: 'Lê An',
    school: 'THCS Cầu Giấy',
    grade: 'Lớp 6',
    targetAward: 'HCV',
    notes: '',
  });
  assert.equal(badCode.valid, false);

  const badEmail = validateStudentAccountInput({
    studentCode: 'HS2026-01',
    email: 'invalid-email',
    fullName: 'Lê An',
    school: 'THCS Cầu Giấy',
    grade: 'Lớp 6',
    targetAward: '',
    notes: '',
  });
  assert.equal(badEmail.valid, false);

  const ok = validateStudentAccountInput({
    studentCode: 'hs2026-01',
    email: '  HOCSINH@GMAIL.COM ',
    fullName: '  Lê Minh An ',
    school: ' THCS FPT Cầu Giấy ',
    grade: 'Lớp 6',
    targetAward: '',
    notes: 'Đội tuyển',
    password: 'PassWord1',
  }, { requirePassword: true });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.studentCode, 'HS2026-01');
  assert.equal(ok.sanitized?.email, 'hocsinh@gmail.com');
  assert.equal(ok.sanitized?.targetAward, 'Huy chương Vàng HKICO');
  assert.equal(ok.sanitized?.password, 'PassWord1');
});

test('sanitizeReminderSettings clamps daily goal and ensures non-empty weekdays', () => {
  const sanitized = sanitizeReminderSettings({
    enabled: true,
    timeOfDay: 'bad',
    daysOfWeek: [],
    dailyQuestionGoal: 500,
    soundAlert: true,
    browserNotifications: false,
    focusWeakTopicReminder: true,
    lastDismissedDate: null,
  });
  assert.equal(sanitized.timeOfDay, '19:30');
  assert.deepEqual(sanitized.daysOfWeek, [1, 2, 3, 4, 5, 6]);
  assert.equal(sanitized.dailyQuestionGoal, 200);
});
