import type { CourseSubject } from '../types/exam';
import type { HkicoGroup } from '../types/knowledgeGraph';
import {
  BLUEPRINT_LIMITS,
  normalizePhone,
  normalizeStudentCode,
  validatePhone,
} from './accountValidation';
import {
  getSubjectByHkicoGroup,
  resolveHkico2026GroupByGrade,
} from './knowledgeGraph';

export type SelfRegisterRole = 'student' | 'parent';

export interface SelfRegistrationInput {
  role: string;
  fullName: string;
  password: string;
  grade?: string;
  school?: string;
  phone?: string;
  linkedStudentCode?: string;
  acceptedTerms?: boolean;
}

export interface ValidatedSelfRegistration {
  role: SelfRegisterRole;
  fullName: string;
  password: string;
  grade: string;
  school: string;
  phone: string;
  linkedStudentCode: string;
  hkicoGroup: HkicoGroup | null;
  subject: CourseSubject | null;
}

export type SelfRegistrationValidationResult =
  | { ok: true; data: ValidatedSelfRegistration }
  | { ok: false; errorVi: string };

export const HKICO_2026_GRADE_OPTIONS = [
  'Lớp 2',
  'Lớp 3',
  'Lớp 4',
  'Lớp 5',
  'Lớp 6',
  'Lớp 7',
  'Lớp 8',
  'Lớp 9',
  'Lớp 10',
  'Lớp 11',
  'Lớp 12',
] as const;

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

/**
 * Sinh mã tài khoản tự đăng ký dễ đọc (loại bỏ ký tự dễ nhầm 0/O/1/I):
 * - Học sinh: HS-XXXXXX
 * - Phụ huynh: PH-XXXXXX
 */
export function generateSelfRegistrationCode(role: SelfRegisterRole): string {
  const prefix = role === 'parent' ? 'PH' : 'HS';
  const bytes = new Uint8Array(6);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let suffix = '';
  for (let i = 0; i < bytes.length; i += 1) {
    suffix += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
  }
  return `${prefix}-${suffix}`;
}

/**
 * Kiểm tra dữ liệu tự đăng ký ở cả frontend lẫn backend Worker:
 * - Chặn tuyệt đối vai trò đặc quyền (`teacher`, `superadmin`)
 * - Học sinh bắt buộc chọn Lớp 2–12 (tự động gán Nhóm A/B/C chuẩn HKICO 2026)
 * - Phụ huynh bắt buộc nhập Mã học sinh của con để liên kết
 */
export function validateSelfRegistrationInput(
  raw: SelfRegistrationInput
): SelfRegistrationValidationResult {
  if (raw.role !== 'student' && raw.role !== 'parent') {
    return {
      ok: false,
      errorVi:
        'Tự đăng ký chỉ áp dụng cho Học sinh hoặc Phụ huynh. Giáo viên vui lòng liên hệ Quản trị viên.',
    };
  }
  const role: SelfRegisterRole = raw.role;

  const fullName = String(raw.fullName ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.fullNameMaxLength);
  if (fullName.length < 2) {
    return { ok: false, errorVi: 'Vui lòng nhập Họ và tên (tối thiểu 2 ký tự).' };
  }

  const password = String(raw.password ?? '').trim();
  if (password.length < 6 || password.length > 64) {
    return { ok: false, errorVi: 'Mật khẩu cần từ 6 đến 64 ký tự.' };
  }

  const school = String(raw.school ?? '')
    .trim()
    .slice(0, BLUEPRINT_LIMITS.schoolMaxLength);

  const rawPhone = String(raw.phone ?? '').trim();
  if (!rawPhone) {
    return {
      ok: false,
      errorVi:
        role === 'student'
          ? 'Vui lòng nhập Số điện thoại liên hệ (của phụ huynh hoặc học sinh) để xếp lớp.'
          : 'Vui lòng nhập Số điện thoại liên hệ của Phụ huynh.',
    };
  }
  if (!validatePhone(rawPhone)) {
    return {
      ok: false,
      errorVi: 'Số điện thoại chưa đúng định dạng (ví dụ: 0912345678).',
    };
  }
  const phone = normalizePhone(rawPhone);

  if (raw.acceptedTerms !== true) {
    return {
      ok: false,
      errorVi:
        'Vui lòng tích chọn đồng ý Điều khoản sử dụng và Chính sách bảo mật trước khi tạo tài khoản.',
    };
  }

  if (role === 'student') {
    if (school.length < 2) {
      return {
        ok: false,
        errorVi: 'Vui lòng nhập tên Trường học đang theo học (tối thiểu 2 ký tự).',
      };
    }
    const resolved = resolveHkico2026GroupByGrade(raw.grade);
    if (!resolved.isEligibleHkico2026 || !resolved.group || !resolved.gradeNumber) {
      return {
        ok: false,
        errorVi:
          resolved.gradeNumber === 1
            ? 'Lớp 1 nằm ngoài thể lệ HKICO 2026. Vui lòng chọn từ Lớp 2 đến Lớp 12.'
            : 'Vui lòng chọn khối lớp hợp lệ từ Lớp 2 đến Lớp 12.',
      };
    }
    return {
      ok: true,
      data: {
        role,
        fullName,
        password,
        grade: `Lớp ${resolved.gradeNumber}`,
        school,
        phone,
        linkedStudentCode: '',
        hkicoGroup: resolved.group,
        subject: getSubjectByHkicoGroup(resolved.group),
      },
    };
  }

  // role === 'parent'
  const linkedStudentCode = normalizeStudentCode(raw.linkedStudentCode ?? '');
  if (linkedStudentCode.length < 3 || linkedStudentCode.length > 32) {
    return {
      ok: false,
      errorVi: 'Phụ huynh cần nhập Mã học sinh của con (ví dụ: HS-001) để liên kết.',
    };
  }

  return {
    ok: true,
    data: {
      role,
      fullName,
      password,
      grade: '',
      school,
      phone,
      linkedStudentCode,
      hkicoGroup: null,
      subject: null,
    },
  };
}
