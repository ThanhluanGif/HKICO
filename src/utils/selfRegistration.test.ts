import test from 'node:test';
import assert from 'node:assert/strict';
import {
  generateSelfRegistrationCode,
  validateSelfRegistrationInput,
} from './selfRegistration';
import { VALID_SPA_PATHS, resolveAuthorizedViewFromPath } from './appRoutes';

test('generateSelfRegistrationCode creates HS-/PH- codes without confusing characters', () => {
  const hs = generateSelfRegistrationCode('student');
  const ph = generateSelfRegistrationCode('parent');
  assert.match(hs, /^HS-[A-HJ-NP-Z2-9]{6}$/);
  assert.match(ph, /^PH-[A-HJ-NP-Z2-9]{6}$/);
});

test('validateSelfRegistrationInput blocks privileged roles (teacher/superadmin)', () => {
  const resTeacher = validateSelfRegistrationInput({
    role: 'teacher',
    fullName: 'Nguyen Van A',
    password: 'Password123',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(resTeacher.ok, false);

  const resAdmin = validateSelfRegistrationInput({
    role: 'superadmin',
    fullName: 'Admin Fake',
    password: 'Password123',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(resAdmin.ok, false);
});

test('validateSelfRegistrationInput requires phone, school (for student), and acceptedTerms', () => {
  const missingPhone = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Trần Gia Huy',
    password: 'Password123',
    grade: 'Lớp 3',
    school: 'Tiểu học Dịch Vọng',
    phone: '',
    acceptedTerms: true,
  });
  assert.equal(missingPhone.ok, false);

  const missingSchool = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Trần Gia Huy',
    password: 'Password123',
    grade: 'Lớp 3',
    school: '',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(missingSchool.ok, false);

  const missingTerms = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Trần Gia Huy',
    password: 'Password123',
    grade: 'Lớp 3',
    school: 'Tiểu học Dịch Vọng',
    phone: '0912345678',
    acceptedTerms: false,
  });
  assert.equal(missingTerms.ok, false);
});

test('validateSelfRegistrationInput auto-assigns HKICO 2026 group A/B/C for grades 2-12 and rejects Grade 1', () => {
  const g1 = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Bé Minh An',
    password: 'Password123',
    grade: 'Lớp 1',
    school: 'Tiểu học SteamLab',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(g1.ok, false);

  const g3 = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Trần Gia Huy',
    password: 'Password123',
    grade: 'Lớp 3',
    school: 'Tiểu học SteamLab',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(g3.ok, true);
  if (g3.ok) {
    assert.equal(g3.data.hkicoGroup, 'A');
    assert.equal(g3.data.subject, 'scratch');
  }

  const g6 = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Nguyễn Trần Bảo Ngọc Minh Anh',
    password: 'Password123',
    grade: 'Lớp 6',
    school: 'THCS Cầu Giấy',
    phone: '0987654321',
    acceptedTerms: true,
  });
  assert.equal(g6.ok, true);
  if (g6.ok) {
    assert.equal(g6.data.hkicoGroup, 'B');
    assert.equal(g6.data.subject, 'blockly');
  }

  const g10 = validateSelfRegistrationInput({
    role: 'student',
    fullName: 'Lê Hoàng Nam',
    password: 'Password123',
    grade: 'Lớp 10',
    school: 'THPT Chuyên',
    phone: '0901234567',
    acceptedTerms: true,
  });
  assert.equal(g10.ok, true);
  if (g10.ok) {
    assert.equal(g10.data.hkicoGroup, 'C');
    assert.equal(g10.data.subject, 'python');
  }
});

test('validateSelfRegistrationInput requires linkedStudentCode, phone, and terms for parent role', () => {
  const missingCode = validateSelfRegistrationInput({
    role: 'parent',
    fullName: 'Phụ huynh Minh Anh',
    password: 'Password123',
    phone: '0912345678',
    linkedStudentCode: '',
    acceptedTerms: true,
  });
  assert.equal(missingCode.ok, false);

  const validParent = validateSelfRegistrationInput({
    role: 'parent',
    fullName: 'Phụ huynh Minh Anh',
    password: 'Password123',
    linkedStudentCode: 'hs-1234',
    phone: '0912345678',
    acceptedTerms: true,
  });
  assert.equal(validParent.ok, true);
  if (validParent.ok) {
    assert.equal(validParent.data.role, 'parent');
    assert.equal(validParent.data.linkedStudentCode, 'HS-1234');
  }
});

test('/register is registered as a valid public SPA path', () => {
  assert.equal(VALID_SPA_PATHS.has('/register'), true);
  const resolved = resolveAuthorizedViewFromPath('/register', false);
  assert.equal(resolved.canonicalPath, '/register');
  assert.equal(resolved.blockedAdminAccess, false);
});
