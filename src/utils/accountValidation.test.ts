import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInitialStudentUserProfilePayloads,
  buildUserPreferencesUpdatePayload,
  classifyTeacherAuthLookupError,
  computeEmailSha256Hex,
  computeStudentProofKey,
  computeVerifierHashBase64,
  DEFAULT_STUDENT_PASSWORD,
  formatSchoolYearLabel,
  generateStudentCode,
  generateStudentPassword,
  generateTeacherCode,
  generateUniqueStudentCode,
  generateUniqueTeacherCode,
  getAgeGroupByGrade,
  getAllowedSubjectsForAccount,
  getSchoolYearStartYear,
  getSubjectByGrade,
  isBootstrappedAdminEmail,
  isStaffRole,
  isSubjectAllowed,
  isSuperadminRole,
  matchTeacherByEmail,
  mergeLiveUserProfile,
  normalizeAvatarId,
  normalizeClassCode,
  normalizeEmail,
  normalizeGrade,
  normalizePhone,
  normalizeStudentCode,
  normalizeTeacherCapabilities,
  pickDefaultAvatarId,
  resolveCurrentGrade,
  sanitizeNonEmptyId,
  sanitizeReminderSettings,
  validateChatMessageInput,
  validateClassGroupInput,
  validatePhone,
  validateStudentAccountInput,
  validateStudentPassword,
  validateTeacherAccountInput,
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

test('normalizeGrade normalizes Vietnamese grade variants across Lớp 1–12', () => {
  assert.equal(normalizeGrade('1'), 'Lớp 1');
  assert.equal(normalizeGrade('Lớp 1'), 'Lớp 1');
  assert.equal(normalizeGrade('2'), 'Lớp 2');
  assert.equal(normalizeGrade('5'), 'Lớp 5');
  assert.equal(normalizeGrade('lop 6'), 'Lớp 6');
  assert.equal(normalizeGrade('Lớp 7 (Blockly)'), 'Lớp 7');
  assert.equal(normalizeGrade('Lớp 10 (Python)'), 'Lớp 10');
  assert.equal(normalizeGrade('11'), 'Lớp 11');
  assert.equal(normalizeGrade('Lớp 12'), 'Lớp 12');
  assert.equal(normalizeGrade(''), 'Lớp 6');
  assert.equal(getSubjectByGrade('Lớp 1'), 'scratch');
  assert.equal(getSubjectByGrade('Lớp 3'), 'scratch');
  assert.equal(getSubjectByGrade('Lớp 6'), 'blockly');
  assert.equal(getSubjectByGrade('Lớp 10'), 'python');
  assert.equal(getAgeGroupByGrade('Lớp 1'), 'elementary_1_5');
  assert.equal(getAgeGroupByGrade('Lớp 5'), 'elementary_1_5');
  assert.equal(getAgeGroupByGrade('Lớp 6'), 'middle_6_9');
  assert.equal(getAgeGroupByGrade('Lớp 9'), 'middle_6_9');
  assert.equal(getAgeGroupByGrade('Lớp 10'), 'high_10_12');
  assert.equal(getAgeGroupByGrade('Lớp 12'), 'high_10_12');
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

  // Student with active timed pass gains temporary access to that subject too
  assert.deepEqual(
    getAllowedSubjectsForAccount({
      role: 'student',
      classSubject: 'scratch',
      activePassSubjects: ['python'],
    }),
    ['scratch', 'python']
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

test('computeEmailSha256Hex normalizes email and returns 64-char lowercase hex', async () => {
  const h1 = await computeEmailSha256Hex('  GiaoVien@Gmail.COM ');
  const h2 = await computeEmailSha256Hex('giaovien@gmail.com');
  assert.equal(h1, h2);
  assert.match(h1, /^[a-f0-9]{64}$/);
});

test('teacher RBAC helpers, code generation, and validation enforce invariants', () => {
  assert.equal(isSuperadminRole('superadmin'), true);
  assert.equal(isSuperadminRole('teacher'), false);
  assert.equal(isStaffRole('teacher'), true);
  assert.equal(isStaffRole('student'), false);

  assert.deepEqual(
    getAllowedSubjectsForAccount({ role: 'superadmin' }),
    ['scratch', 'blockly', 'python']
  );
  assert.deepEqual(
    getAllowedSubjectsForAccount({
      role: 'teacher',
      teacherAllowedSubjects: ['python', 'scratch'],
    }),
    ['python', 'scratch']
  );

  const used = new Set(['GV-0001']);
  assert.equal(generateTeacherCode(2), 'GV-0002');
  assert.equal(generateUniqueTeacherCode(used, 1), 'GV-0002');

  const rejectSuperadminEmail = validateTeacherAccountInput({
    teacherCode: 'GV-0003',
    email: 'nluan5517@gmail.com',
    fullName: 'Test',
    school: 'HKICO',
    allowedSubjects: ['python'],
  });
  assert.equal(rejectSuperadminEmail.valid, false);

  const rejectNoSubjects = validateTeacherAccountInput({
    teacherCode: 'GV-0003',
    email: 'gv@gmail.com',
    fullName: 'Cô Hà',
    school: 'HKICO',
    allowedSubjects: [],
  });
  assert.equal(rejectNoSubjects.valid, false);

  const validTeacher = validateTeacherAccountInput({
    teacherCode: 'gv-0005',
    email: '  CoHa@Gmail.COM ',
    fullName: '  Cô Thu Hà ',
    phone: '0912345678',
    school: ' Cơ sở Cầu Giấy ',
    allowedSubjects: ['scratch', 'blockly'],
  });
  assert.equal(validTeacher.valid, true);
  assert.equal(validTeacher.sanitized?.teacherCode, 'GV-0005');
  assert.equal(validTeacher.sanitized?.email, 'coha@gmail.com');
  assert.deepEqual(validTeacher.sanitized?.allowedSubjects, ['scratch', 'blockly']);
});

test('validateChatMessageInput rejects whitespace and trims long input', () => {
  assert.equal(validateChatMessageInput('   ').valid, false);
  const ok = validateChatMessageInput('  Thầy ơi giải thích giúp em câu 3 ạ  ');
  assert.equal(ok.valid, true);
  assert.equal(ok.text, 'Thầy ơi giải thích giúp em câu 3 ạ');
});

test('normalizeTeacherCapabilities and matchTeacherByEmail enforce teacher permission invariants', () => {
  assert.deepEqual(normalizeTeacherCapabilities({}), {
    canCreateClasses: true,
    canAutoApproveClasses: false,
    canManageStudents: true,
  });

  // Auto-approve always implies canCreateClasses
  assert.deepEqual(
    normalizeTeacherCapabilities({
      canCreateClasses: false,
      canAutoApproveClasses: true,
      canManageStudents: false,
    }),
    {
      canCreateClasses: true,
      canAutoApproveClasses: true,
      canManageStudents: false,
    }
  );

  const validatedAutoTeacher = validateTeacherAccountInput({
    teacherCode: 'GV-0010',
    email: 'auto@gmail.com',
    fullName: 'Thầy Minh',
    school: 'HKICO',
    allowedSubjects: ['blockly'],
    canCreateClasses: false,
    canAutoApproveClasses: true,
    canManageStudents: true,
  });
  assert.equal(validatedAutoTeacher.valid, true);
  assert.equal(validatedAutoTeacher.sanitized?.canCreateClasses, true);
  assert.equal(validatedAutoTeacher.sanitized?.canAutoApproveClasses, true);
  assert.equal(validatedAutoTeacher.sanitized?.canManageStudents, true);

  const teachers = [
    { id: 't1', email: 'coha@gmail.com', fullName: 'Cô Hà' },
    { id: 't2', email: 'thaynam@gmail.com', fullName: 'Thầy Nam' },
  ];
  assert.equal(matchTeacherByEmail(teachers, '  COHA@GMAIL.COM ')?.id, 't1');
  assert.equal(matchTeacherByEmail(teachers, 'unknown@gmail.com'), null);
  assert.equal(matchTeacherByEmail(teachers, ''), null);
  assert.equal(matchTeacherByEmail(teachers, null), null);
});

test('sanitizeNonEmptyId returns empty string for blank input without fabricating ids', () => {
  assert.equal(sanitizeNonEmptyId(''), '');
  assert.equal(sanitizeNonEmptyId('   '), '');
  assert.equal(sanitizeNonEmptyId(null), '');
  assert.equal(sanitizeNonEmptyId('tch_123-abc'), 'tch_123-abc');
  assert.equal(sanitizeNonEmptyId('conv:123/45'), 'conv_123_45');
});

test('mergeLiveUserProfile preserves authoritative teacherId and accountId when users/{uid} lacks them', () => {
  const baseTeacher = {
    uid: 'uid_teacher_1',
    email: 'luannt@teky.vn',
    phone: '0901234567',
    displayName: 'Thầy Luân',
    school: 'Teky',
    grade: 'Giáo viên',
    targetAward: 'Giảng dạy HKICO',
    studentCode: 'GV-0001',
    accountId: 'tch_1764000_ab12',
    teacherId: 'tch_1764000_ab12',
    classId: '',
    classCode: '',
    preferredSubject: 'python' as const,
    allowedSubjects: ['python', 'blockly'] as ('python' | 'blockly')[],
    canCreateClasses: true,
    canAutoApproveClasses: true,
    canManageStudents: true,
    role: 'teacher' as const,
    status: 'active' as const,
    coinBalance: 500,
    reminderSettings: {
      enabled: false,
      timeOfDay: '19:30',
      daysOfWeek: [1, 2, 3, 4, 5],
      dailyQuestionGoal: 20,
      soundAlert: true,
      browserNotifications: false,
      focusWeakTopicReminder: true,
      lastDismissedDate: null,
    },
  };

  // Legacy users/{uid} snapshot missing teacherId and having UID as accountId
  const legacySnapshot = {
    ...baseTeacher,
    email: '',
    displayName: 'Thầy Luân Teky',
    studentCode: '',
    accountId: 'uid_teacher_1',
    teacherId: 'tch_stale_old',
    allowedSubjects: ['scratch'] as ('scratch' | 'blockly' | 'python')[],
    coinBalance: 650,
    role: 'teacher' as const,
  };

  const merged = mergeLiveUserProfile(
    { ...baseTeacher, allowedSubjects: ['python'] },
    legacySnapshot
  );
  assert.equal(merged.email, baseTeacher.email);
  assert.equal(merged.teacherId, 'tch_1764000_ab12');
  assert.equal(merged.accountId, 'tch_1764000_ab12');
  assert.equal(merged.studentCode, 'GV-0001');
  assert.equal(merged.role, 'teacher');
  assert.equal(merged.canAutoApproveClasses, true);
  assert.deepEqual(merged.allowedSubjects, ['python']);
  assert.equal(merged.displayName, 'Thầy Luân Teky');
  assert.equal(merged.coinBalance, 650);

  // Student live snapshot updates classId/classCode/coins normally
  const baseStudent = {
    ...baseTeacher,
    uid: 'stu_1',
    studentCode: 'TE-000001',
    accountId: 'stu_1',
    teacherId: 'tch_1',
    classId: '',
    classCode: '',
    role: 'student' as const,
  };
  const updatedStudentSnapshot = {
    ...baseStudent,
    classId: 'PY01',
    classCode: 'PY01',
    coinBalance: 320,
  };
  const mergedStudent = mergeLiveUserProfile(baseStudent, updatedStudentSnapshot);
  assert.equal(mergedStudent.classId, 'PY01');
  assert.equal(mergedStudent.classCode, 'PY01');
  assert.equal(mergedStudent.coinBalance, 320);
});

test('classifyTeacherAuthLookupError distinguishes quota, network, permission-denied, and unknown errors accurately', () => {
  const quotaErr = classifyTeacherAuthLookupError(
    { code: 'resource-exhausted', message: 'Quota exceeded.' },
    'luannt@teky.vn'
  );
  assert.equal(quotaErr.kind, 'quota');
  assert.match(quotaErr.reasonVi, /Quota exceeded/i);
  assert.doesNotMatch(quotaErr.reasonVi, /chưa được Superadmin cấp quyền/i);

  const netErr = classifyTeacherAuthLookupError(
    { code: 'unavailable', message: 'Failed to get document because the client is offline.' },
    'luannt@teky.vn'
  );
  assert.equal(netErr.kind, 'network');
  assert.match(netErr.reasonVi, /kết nối/i);

  const permErr = classifyTeacherAuthLookupError(
    { code: 'permission-denied', message: 'Missing or insufficient permissions.' },
    'luannt@teky.vn'
  );
  assert.equal(permErr.kind, 'permission');
  assert.match(permErr.reasonVi, /permission-denied/i);
  assert.doesNotMatch(permErr.reasonVi, /chưa được Superadmin cấp quyền/i);

  const unknownErr = classifyTeacherAuthLookupError(
    new Error('Unexpected transport failure'),
    'luannt@teky.vn'
  );
  assert.equal(unknownErr.kind, 'unknown');
  assert.match(unknownErr.reasonVi, /luannt@teky\.vn/);
});

test('buildInitialStudentUserProfilePayloads satisfies isValidUserProfile and canStudentCreateProfile constraints', () => {
  const { userDoc, fullCreateData, minimalCreateData } =
    buildInitialStudentUserProfilePayloads({
      profileId: 'acc_1796236466498_j20d',
      accountId: 'acc_1796236466498_j20d',
      studentCode: 'te-012345',
      sessionStudentCode: 'TE-012345',
      email: '',
      phone: '0912345678',
      fullName: '  Nguyễn Minh Anh  ',
      school: 'THCS FPT',
      grade: 'Lớp 6',
      gradeBaseYear: 2026,
      targetAward: 'Huy chương Vàng HKICO',
      teacherId: 'tch_001',
      classId: 'PY-01',
      classCode: '',
      preferredSubject: 'python',
      avatarId: 'student_boy_3d',
      reminderSettings: {
        enabled: true,
        timeOfDay: '19:30',
        daysOfWeek: [1, 2, 3, 4, 5, 6],
        dailyQuestionGoal: 20,
        soundAlert: true,
        browserNotifications: false,
        focusWeakTopicReminder: true,
        lastDismissedDate: null,
      },
      dailyCoinResetKey: '2026-12-04',
      weeklyCoinResetKey: '2026-W49',
      welcomeCoins: 999, // clamped to <= 120
      welcomeAiCredits: 99, // clamped to <= 5
    });

  // Full create payload omits empty subjectPasses, clamps starter wallet, pins sessionStudentCode & classCode fallback
  assert.equal('subjectPasses' in fullCreateData, false);
  assert.equal(fullCreateData.studentCode, 'TE-012345');
  assert.equal(fullCreateData.classId, 'PY-01');
  assert.equal(fullCreateData.classCode, 'PY-01');
  assert.equal(fullCreateData.coinBalance, 120);
  assert.equal(fullCreateData.aiProCredits, 5);
  assert.equal(fullCreateData.role, 'student');
  assert.equal(fullCreateData.status, 'active');
  assert.equal(userDoc.displayName, 'Nguyễn Minh Anh');

  // Minimal fallback payload includes only required blueprint keys
  assert.deepEqual(Object.keys(minimalCreateData).sort(), [
    'accountId',
    'displayName',
    'email',
    'grade',
    'reminderSettings',
    'role',
    'school',
    'status',
    'studentCode',
    'targetAward',
    'uid',
  ]);
  assert.equal(minimalCreateData.studentCode, 'TE-012345');
  assert.equal(minimalCreateData.accountId, 'acc_1796236466498_j20d');
});

test('buildUserPreferencesUpdatePayload strips grade for students and keeps authorized preferredSubject', () => {
  const reminderSettings = {
    enabled: true,
    timeOfDay: '19:30',
    daysOfWeek: [1, 2, 3, 4, 5, 6],
    dailyQuestionGoal: 20,
    soundAlert: true,
    browserNotifications: false,
    focusWeakTopicReminder: true,
    lastDismissedDate: null,
  };

  const studentPayload = buildUserPreferencesUpdatePayload(
    {
      displayName: '  Nguyễn Minh Anh  ',
      phone: '0912 345 678',
      school: '  THCS FPT  ',
      grade: 'Lớp 9',
      targetAward: 'Huy chương Vàng HKICO',
      avatarId: 'student_boy_3d',
      preferredSubject: 'python',
      reminderSettings,
    },
    { allowGradeEdit: false, allowPreferredSubjectEdit: true }
  );

  assert.equal('grade' in studentPayload, false);
  assert.equal(studentPayload.preferredSubject, 'python');
  assert.equal(studentPayload.displayName, 'Nguyễn Minh Anh');
  assert.equal(studentPayload.school, 'THCS FPT');
  assert.equal(studentPayload.avatarId, 'student_boy_3d');

  const staffPayload = buildUserPreferencesUpdatePayload(
    {
      displayName: 'Giáo viên A',
      school: 'Teky',
      grade: 'Giáo viên',
      targetAward: 'Giảng dạy',
      preferredSubject: 'scratch',
      reminderSettings,
    },
    { allowGradeEdit: true, allowPreferredSubjectEdit: true }
  );

  assert.equal(staffPayload.grade, 'Giáo viên');
  assert.equal(staffPayload.preferredSubject, 'scratch');
});


