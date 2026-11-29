import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  generateStudentCode,
  generateStudentPassword,
  generateUniqueStudentCode,
  isBootstrappedAdminEmail,
  normalizeAvatarId,
  normalizeEmail,
  normalizeGrade,
  normalizeStudentCode,
  pickDefaultAvatarId,
  sanitizeReminderSettings,
  validateStudentAccountInput,
  validateStudentPassword,
} from './accountValidation';

test('normalizeStudentCode strips invalid characters and uppercases', () => {
  assert.equal(normalizeStudentCode(' te-013575 @ '), 'TE-013575');
  assert.equal(normalizeStudentCode('te_01-b'), 'TE_01-B');
});

test('generateStudentCode matches TE-XXXXXX format', () => {
  const randomCode = generateStudentCode();
  assert.match(randomCode, /^TE-\d{6}$/);
  assert.equal(generateStudentCode(13575), 'TE-013575');
});

test('generateUniqueStudentCode avoids collisions in existing set', () => {
  const used = new Set(['TE-013575', 'TE-013576']);
  const seqNext = generateUniqueStudentCode(used, 13575);
  assert.equal(seqNext, 'TE-013577');
  assert.equal(used.has('TE-013577'), true);

  const randomNext = generateUniqueStudentCode(used);
  assert.match(randomNext, /^TE-\d{6}$/);
  assert.equal(used.has(randomNext), true);
});

test('generateStudentPassword and validateStudentPassword enforce bounds', () => {
  const pw = generateStudentPassword(8);
  assert.equal(pw.length, 8);
  assert.equal(validateStudentPassword(pw).valid, true);
  assert.equal(validateStudentPassword('123').valid, false);
  assert.equal(validateStudentPassword('  abcd  ').password, 'abcd');
});

test('computeStudentProofKey and computeVerifierHashBase64 produce deterministic SHA-256 digests', async () => {
  const proof1 = await computeStudentProofKey('te-013575', 'Pass1234');
  const proof2 = await computeStudentProofKey('TE-013575', 'Pass1234');
  assert.equal(proof1.length, 64);
  assert.match(proof1, /^[a-f0-9]{64}$/);
  assert.equal(proof1, proof2);

  const verifier1 = await computeVerifierHashBase64(proof1);
  const verifierOther = await computeVerifierHashBase64(
    await computeStudentProofKey('TE-013575', 'WrongPass')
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

test('DEFAULT_STUDENT_PASSWORD is Teky@123 and avatar helpers normalize safely', () => {
  assert.equal(DEFAULT_STUDENT_PASSWORD, 'Teky@123');
  assert.equal(validateStudentPassword(DEFAULT_STUDENT_PASSWORD).valid, true);
  assert.equal(normalizeAvatarId('ROCKET'), 'rocket');
  assert.equal(normalizeAvatarId('unknown_avatar'), 'owl');
  const picked1 = pickDefaultAvatarId('TE-013575');
  const picked2 = pickDefaultAvatarId('TE-013575');
  assert.equal(picked1, picked2);
  assert.equal(normalizeAvatarId(picked1), picked1);
});
