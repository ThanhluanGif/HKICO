import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  formatSchoolYearLabel,
  generateStudentCode,
  generateStudentPassword,
  generateUniqueStudentCode,
  getAllowedSubjectsForAccount,
  getSchoolYearStartYear,
  getSubjectByGrade,
  isBootstrappedAdminEmail,
  isSubjectAllowed,
  normalizeAvatarId,
  normalizeClassCode,
  normalizeEmail,
  normalizeGrade,
  normalizePhone,
  normalizeStudentCode,
  pickDefaultAvatarId,
  resolveCurrentGrade,
  sanitizeReminderSettings,
  validateClassGroupInput,
  validatePhone,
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
  assert.match(verifier1, /^[A-Za-z0-9_-]+={0,2}$/);
  assert.match(verifierOther, /^[A-Za-z0-9_-]+={0,2}$/);
  assert.notEqual(verifier1, verifierOther);

  // Verify base64url format holds across multiple accounts/passwords (no '+' or '/')
  for (let i = 0; i < 12; i += 1) {
    const p = await computeStudentProofKey(`TE-01357${i}`, DEFAULT_STUDENT_PASSWORD);
    const v = await computeVerifierHashBase64(p);
    assert.match(v, /^[A-Za-z0-9_-]+={0,2}$/);
  }
});

test('normalizeGrade normalizes Vietnamese grade variants across Lớp 2–12', () => {
  assert.equal(normalizeGrade('2'), 'Lớp 2');
  assert.equal(normalizeGrade('5'), 'Lớp 5');
  assert.equal(normalizeGrade('lop 6'), 'Lớp 6');
  assert.equal(normalizeGrade('Lớp 7 (Blockly)'), 'Lớp 7');
  assert.equal(normalizeGrade('Lớp 10 (Python)'), 'Lớp 10');
  assert.equal(normalizeGrade('11'), 'Lớp 11');
  assert.equal(normalizeGrade('Lớp 12'), 'Lớp 12');
  assert.equal(normalizeGrade(''), 'Lớp 6');
  assert.equal(getSubjectByGrade('Lớp 3'), 'scratch');
  assert.equal(getSubjectByGrade('Lớp 6'), 'blockly');
  assert.equal(getSubjectByGrade('Lớp 10'), 'python');
});

test('normalizeClassCode and validateClassGroupInput enforce blueprint limits', () => {
  assert.equal(normalizeClassCode(' hkico py 01 '), 'HKICO-PY-01');
  const invalid = validateClassGroupInput({
    classCode: 'A1',
    className: 'Lớp Scratch Sáng T7',
    subject: 'scratch',
    teacherName: 'Cô Lan',
  });
  assert.equal(invalid.valid, false);

  const ok = validateClassGroupInput({
    classCode: ' py_hkico_08 ',
    className: '  Đội tuyển Python 8A ',
    subject: 'python',
    teacherName: ' Thầy Luân ',
    teacherEmail: ' TEACHER@GMAIL.COM ',
    schedule: ' Thứ 7 · 19:30 ',
  });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.classCode, 'PY_HKICO_08');
  assert.equal(ok.sanitized?.className, 'Đội tuyển Python 8A');
  assert.equal(ok.sanitized?.teacherName, 'Thầy Luân');
  assert.equal(ok.sanitized?.teacherEmail, 'teacher@gmail.com');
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
    classCode: ' bl-2026 ',
    password: 'PassWord1',
  }, { requirePassword: true });
  assert.equal(ok.valid, true);
  assert.equal(ok.sanitized?.studentCode, 'HS2026-01');
  assert.equal(ok.sanitized?.email, 'hocsinh@gmail.com');
  assert.equal(ok.sanitized?.targetAward, 'Huy chương Vàng HKICO');
  assert.equal(ok.sanitized?.classCode, 'BL-2026');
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

test('getAllowedSubjectsForAccount locks students to their assigned course while allowing admins all 3', () => {
  assert.deepEqual(
    getAllowedSubjectsForAccount({ role: 'admin', preferredSubject: 'scratch' }),
    ['scratch', 'blockly', 'python']
  );

  // Classroom subject strictly overrides any other field for students
  const scratchClassAllowed = getAllowedSubjectsForAccount({
    role: 'student',
    classSubject: 'scratch',
    preferredSubject: 'python',
    grade: 'Lớp 9',
  });
  assert.deepEqual(scratchClassAllowed, ['scratch']);
  assert.equal(isSubjectAllowed('scratch', scratchClassAllowed), true);
  assert.equal(isSubjectAllowed('blockly', scratchClassAllowed), false);
  assert.equal(isSubjectAllowed('python', scratchClassAllowed), false);

  // Student without class uses admin-assigned preferredSubject
  assert.deepEqual(
    getAllowedSubjectsForAccount({
      role: 'student',
      preferredSubject: 'python',
      grade: 'Lớp 6',
    }),
    ['python']
  );

  // Fallback by grade when neither class nor preferredSubject is set
  assert.deepEqual(
    getAllowedSubjectsForAccount({ role: 'student', grade: 'Lớp 3' }),
    ['scratch']
  );
  assert.deepEqual(
    getAllowedSubjectsForAccount({ role: 'student', grade: 'Lớp 6' }),
    ['blockly']
  );
  assert.deepEqual(
    getAllowedSubjectsForAccount({ role: 'student', grade: 'Lớp 10' }),
    ['python']
  );
});

test('resolveCurrentGrade auto-advances grade every August school year and caps at Lớp 12', () => {
  assert.equal(getSchoolYearStartYear(new Date('2026-11-30T00:00:00Z')), 2026);
  assert.equal(getSchoolYearStartYear(new Date('2027-05-15T00:00:00Z')), 2026);
  assert.equal(getSchoolYearStartYear(new Date('2027-08-01T00:00:00Z')), 2027);
  assert.equal(formatSchoolYearLabel(new Date('2026-11-30T00:00:00Z')), '2026–2027');

  // Same academic year (Nov 2026 -> May 2027): unchanged
  assert.equal(
    resolveCurrentGrade('Lớp 4', 2026, null, new Date('2027-05-15T00:00:00Z')),
    'Lớp 4'
  );
  // New academic year starts August 2027 -> advances +1
  assert.equal(
    resolveCurrentGrade('Lớp 4', 2026, null, new Date('2027-08-15T00:00:00Z')),
    'Lớp 5'
  );
  // Two school years later -> advances +2
  assert.equal(
    resolveCurrentGrade('Lớp 4', 2026, null, new Date('2028-09-05T00:00:00Z')),
    'Lớp 6'
  );
  // Caps at Lớp 12
  assert.equal(
    resolveCurrentGrade('Lớp 11', 2025, null, new Date('2028-09-05T00:00:00Z')),
    'Lớp 12'
  );
  // Fallback using createdAt timestamp when gradeBaseYear is absent
  assert.equal(
    resolveCurrentGrade('Lớp 5', undefined, '2025-10-01T00:00:00Z', new Date('2026-11-30T00:00:00Z')),
    'Lớp 6'
  );
  // Admin label stays untouched
  assert.equal(
    resolveCurrentGrade('Quản trị viên', 2024, null, new Date('2028-09-05T00:00:00Z')),
    'Quản trị viên'
  );
});

test('normalizePhone and validatePhone accept valid numbers and reject malformed ones', () => {
  assert.equal(normalizePhone(' 0912 345 678 '), '0912 345 678');
  assert.equal(validatePhone('').valid, true);
  assert.equal(validatePhone('0912345678').valid, true);
  assert.equal(validatePhone('+84 912 345 678').valid, true);
  assert.equal(validatePhone('12345').valid, false);
});
