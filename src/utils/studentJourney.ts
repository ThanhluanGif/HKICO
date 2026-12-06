import { UnifiedCurriculumChapter } from '../data/curriculumLibrary';
import { ExamAttempt, Question } from '../types/exam';
import { evaluateStudentStreakAndBadges } from './streakAndBadges';

export type ChapterJourneyStatus = 'mastered' | 'in_progress' | 'ready';

export interface ChapterJourneyNode {
  chapterId: string;
  number: number;
  title: string;
  totalQuestions: number;
  attemptedCount: number;
  correctCount: number;
  accuracyPercent: number;
  status: ChapterJourneyStatus;
}

export interface MascotTierInfo {
  tier: 1 | 2 | 3 | 4 | 5;
  title: string;
  variant: 'buddy' | 'guardian';
  nextHint: string;
  earnedBadgeCount: number;
  totalGradedAttempts: number;
}

export function buildChapterJourneyNodes(params: {
  chapters: UnifiedCurriculumChapter[];
  chapterQuestionsMap: Record<string, Question[]>;
  attempts: ExamAttempt[];
}): ChapterJourneyNode[] {
  const bestByQId = new Map<string, boolean>();

  for (const att of params.attempts) {
    for (const ans of att.answers) {
      if (ans.isSkipped || !ans.questionId) continue;
      const prev = bestByQId.get(ans.questionId);
      if (prev === undefined) {
        bestByQId.set(ans.questionId, ans.isCorrect);
      } else if (ans.isCorrect) {
        bestByQId.set(ans.questionId, true);
      }
    }
  }

  return params.chapters.map((ch) => {
    const chQuestions = params.chapterQuestionsMap[ch.id] ?? [];
    let attemptedCount = 0;
    let correctCount = 0;
    for (const q of chQuestions) {
      const outcome = bestByQId.get(q.id);
      if (outcome !== undefined) {
        attemptedCount += 1;
        if (outcome) correctCount += 1;
      }
    }
    const totalQuestions = chQuestions.length;
    const accuracyPercent =
      attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

    let status: ChapterJourneyStatus = 'ready';
    if (
      totalQuestions > 0 &&
      attemptedCount >= Math.max(1, Math.ceil(totalQuestions * 0.6)) &&
      accuracyPercent >= 75
    ) {
      status = 'mastered';
    } else if (attemptedCount > 0) {
      status = 'in_progress';
    }

    return {
      chapterId: ch.id,
      number: ch.number,
      title: ch.title,
      totalQuestions,
      attemptedCount,
      correctCount,
      accuracyPercent,
      status,
    };
  });
}

export function evaluateMascotTier(
  attempts: ExamAttempt[],
  nowMs: number = Date.now()
): MascotTierInfo {
  const streak = evaluateStudentStreakAndBadges(attempts, nowMs);
  const totalGradedAttempts = attempts.filter(
    (a) => a.score && a.score.totalQuestions > 0
  ).length;
  const badges = streak.earnedCount;

  if (badges >= 7 && totalGradedAttempts >= 12) {
    return {
      tier: 5,
      title: 'Kiện Tướng HKICO',
      variant: 'guardian',
      nextHint: 'Đỉnh cao phong độ — giữ vững chuỗi ngày học nhé!',
      earnedBadgeCount: badges,
      totalGradedAttempts,
    };
  }
  if (badges >= 5 || totalGradedAttempts >= 8) {
    return {
      tier: 4,
      title: 'Chiến Binh Thuật Toán',
      variant: 'guardian',
      nextHint: 'Sắp mở khóa cấp Kiện Tướng HKICO (7+ huy hiệu, 12+ bài).',
      earnedBadgeCount: badges,
      totalGradedAttempts,
    };
  }
  if (badges >= 3 || totalGradedAttempts >= 4) {
    return {
      tier: 3,
      title: 'Kỹ Sư Khối Lệnh',
      variant: 'buddy',
      nextHint: 'Đạt thêm huy hiệu để nâng cấp lên Vệ Binh Guardian!',
      earnedBadgeCount: badges,
      totalGradedAttempts,
    };
  }
  if (totalGradedAttempts >= 1) {
    return {
      tier: 2,
      title: 'Thợ Gỡ Lỗi Nhí',
      variant: 'buddy',
      nextHint: 'Hoàn thành 4 bài để lên cấp Kỹ Sư Khối Lệnh.',
      earnedBadgeCount: badges,
      totalGradedAttempts,
    };
  }
  return {
    tier: 1,
    title: 'Mầm Non STEAM',
    variant: 'buddy',
    nextHint: 'Hoàn thành bài đầu tiên để đánh thức linh vật đồng hành!',
    earnedBadgeCount: badges,
    totalGradedAttempts,
  };
}
