import type { UserAccountDoc } from '../types/exam';

export const TRIAL_LIMITS = {
  maxExamsPerSubject: 2,
  maxLessonChapters: 1,
  maxCodeLabExercises: 2,
} as const;

export interface StudentAccessPolicy {
  tier: 'official' | 'trial';
  isTrial: boolean;
  maxExamsPerSubject: number;
  maxLessonChapters: number;
  maxCodeLabExercises: number;
  canAccessFullStudyPdfs: boolean;
  canUseAiExerciseGenerator: boolean;
  labelVi: string;
  upgradeHintVi: string;
}

export function resolveStudentAccessPolicy(
  user: Pick<UserAccountDoc, 'role' | 'createdByUid' | 'classId'> | null | undefined
): StudentAccessPolicy {
  const isSelfRegisteredUnassigned =
    Boolean(user) &&
    user?.role === 'student' &&
    String(user?.createdByUid ?? '').trim() === 'self_register' &&
    !String(user?.classId ?? '').trim();

  if (isSelfRegisteredUnassigned) {
    return {
      tier: 'trial',
      isTrial: true,
      maxExamsPerSubject: TRIAL_LIMITS.maxExamsPerSubject,
      maxLessonChapters: TRIAL_LIMITS.maxLessonChapters,
      maxCodeLabExercises: TRIAL_LIMITS.maxCodeLabExercises,
      canAccessFullStudyPdfs: false,
      canUseAiExerciseGenerator: false,
      labelVi: 'Trải nghiệm giới hạn (Chờ xếp lớp)',
      upgradeHintVi:
        'Tài khoản tự đăng ký mở sẵn 2 đề đầu, Bài giảng 1 và 2 bài Code Lab. Nhắn Ban Quản trị / Thầy Cô xếp lớp để mở khóa toàn bộ 35 đề & tài liệu gốc.',
    };
  }

  return {
    tier: 'official',
    isTrial: false,
    maxExamsPerSubject: Number.POSITIVE_INFINITY,
    maxLessonChapters: Number.POSITIVE_INFINITY,
    maxCodeLabExercises: Number.POSITIVE_INFINITY,
    canAccessFullStudyPdfs: true,
    canUseAiExerciseGenerator: true,
    labelVi: 'Học viên chính thức',
    upgradeHintVi: '',
  };
}

export function isExamUnlockedForPolicy(
  examIndexInSubject: number,
  policy: StudentAccessPolicy
): boolean {
  if (!policy.isTrial) return true;
  return examIndexInSubject >= 0 && examIndexInSubject < policy.maxExamsPerSubject;
}

export function isLessonChapterUnlockedForPolicy(
  chapterIndex: number,
  policy: StudentAccessPolicy
): boolean {
  if (!policy.isTrial) return true;
  return chapterIndex >= 0 && chapterIndex < policy.maxLessonChapters;
}

export function isCodeLabExerciseUnlockedForPolicy(
  exerciseIndex: number,
  policy: StudentAccessPolicy
): boolean {
  if (!policy.isTrial) return true;
  return exerciseIndex >= 0 && exerciseIndex < policy.maxCodeLabExercises;
}
