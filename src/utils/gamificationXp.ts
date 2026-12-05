import { CourseSubject, ExamAttempt, ExamPaper } from '../types/exam';
import { evaluateStudentAchievements } from './achievements';
import { getGmt7DateKey, getGmt7WeekKey } from './monetization';

export const MAX_PLAYER_LEVEL = 99;
export const MAX_TOTAL_XP = 1_000_000;

export interface LevelProgressInfo {
  level: number;
  totalXp: number;
  currentLevelXp: number;
  nextLevelRequiredXp: number;
  progressPercent: number;
  rankTitleVi: string;
}

export function xpRequiredForLevelStep(level: number): number {
  const safeLevel = Math.max(1, Math.floor(level));
  return 100 + (safeLevel - 1) * 40;
}

export function getLevelProgress(rawXp: number): LevelProgressInfo {
  const totalXp = Math.max(0, Math.min(MAX_TOTAL_XP, Math.round(rawXp || 0)));
  let level = 1;
  let remaining = totalXp;

  while (level < MAX_PLAYER_LEVEL) {
    const step = xpRequiredForLevelStep(level);
    if (remaining < step) {
      return {
        level,
        totalXp,
        currentLevelXp: remaining,
        nextLevelRequiredXp: step,
        progressPercent: Math.min(100, Math.round((remaining / step) * 100)),
        rankTitleVi: getRankTitleForLevel(level),
      };
    }
    remaining -= step;
    level += 1;
  }

  const finalStep = xpRequiredForLevelStep(MAX_PLAYER_LEVEL);
  return {
    level: MAX_PLAYER_LEVEL,
    totalXp,
    currentLevelXp: finalStep,
    nextLevelRequiredXp: finalStep,
    progressPercent: 100,
    rankTitleVi: getRankTitleForLevel(MAX_PLAYER_LEVEL),
  };
}

export function getRankTitleForLevel(level: number): string {
  if (level >= 25) return 'Kiện tướng HKICO';
  if (level >= 15) return 'Cao thủ Thuật toán';
  if (level >= 9) return 'Chiến binh STEAM';
  if (level >= 4) return 'Nhà thám hiểm Code';
  return 'Tân binh HKICO';
}

export function computeAttemptXpAward(attempt: ExamAttempt): {
  totalXp: number;
  baseXp: number;
  accuracyBonusXp: number;
  perfectBonusXp: number;
  reasonVi: string;
} {
  const baseModeXp =
    attempt.mode === 'mock' ? 30 : attempt.mode === 'weak_drill' ? 25 : 20;
  const correctXp = Math.max(0, attempt.score.correctCount) * 4;
  const baseXp = baseModeXp + correctXp;

  const pct = attempt.score.accuracyPercent;
  const accuracyBonusXp = pct >= 90 ? 25 : pct >= 75 ? 15 : pct >= 60 ? 8 : 0;
  const perfectBonusXp = pct >= 100 && attempt.answers.length >= 5 ? 25 : 0;

  const totalXp = Math.max(10, Math.min(400, baseXp + accuracyBonusXp + perfectBonusXp));
  const reasonParts: string[] = [`+${baseXp} XP hoàn thành`];
  if (accuracyBonusXp > 0) reasonParts.push(`+${accuracyBonusXp} XP độ chính xác`);
  if (perfectBonusXp > 0) reasonParts.push(`+${perfectBonusXp} XP đạt 100%`);

  return {
    totalXp,
    baseXp,
    accuracyBonusXp,
    perfectBonusXp,
    reasonVi: reasonParts.join(' · '),
  };
}

function getPreviousGmt7DateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return '';
  const dt = new Date(Date.UTC(y, m - 1, d - 1, 12, 0, 0));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
    dt.getUTCDate()
  ).padStart(2, '0')}`;
}

export interface ReconcileGamificationInput {
  existingXp?: number;
  existingStreakDays?: number;
  existingLongestStreak?: number;
  existingLastStudyDateKey?: string | null;
  existingWeeklyXp?: number;
  existingWeeklyXpWeekKey?: string | null;
  existingBadgeIds?: string[];
  allAttempts: ExamAttempt[];
  allExams: ExamPaper[];
  allowedSubjects?: CourseSubject[];
  selectedSubject?: CourseSubject;
  newAttempt?: ExamAttempt;
  now?: Date;
}

export interface ReconciledGamificationState {
  xp: number;
  level: number;
  streakDays: number;
  longestStreak: number;
  lastStudyDateKey: string;
  weeklyXp: number;
  weeklyXpWeekKey: string;
  badgeIds: string[];
  xpGained: number;
  xpBreakdownVi: string;
  newlyUnlockedBadgeTitles: string[];
}

export function reconcileGamificationStats(
  input: ReconcileGamificationInput
): ReconciledGamificationState {
  const now = input.now ?? new Date();
  const todayKey = getGmt7DateKey(now);
  const weekKey = getGmt7WeekKey(now);

  const award = input.newAttempt
    ? computeAttemptXpAward(input.newAttempt)
    : { totalXp: 0, reasonVi: '' };

  const prevXp = Math.max(0, Math.round(input.existingXp ?? 0));
  const nextXp = Math.min(MAX_TOTAL_XP, prevXp + award.totalXp);
  const levelInfo = getLevelProgress(nextXp);

  const prevWeekKey = (input.existingWeeklyXpWeekKey ?? '').trim();
  const prevWeeklyXp = prevWeekKey === weekKey ? Math.max(0, Math.round(input.existingWeeklyXp ?? 0)) : 0;
  const nextWeeklyXp = Math.min(MAX_TOTAL_XP, prevWeeklyXp + award.totalXp);

  const prevDateKey = (input.existingLastStudyDateKey ?? '').trim();
  let streakDays = Math.max(0, Math.round(input.existingStreakDays ?? 0));
  if (input.newAttempt) {
    if (prevDateKey === todayKey) {
      streakDays = Math.max(1, streakDays);
    } else if (prevDateKey && prevDateKey === getPreviousGmt7DateKey(todayKey)) {
      streakDays += 1;
    } else {
      streakDays = 1;
    }
  }
  const longestStreak = Math.max(
    streakDays,
    Math.max(0, Math.round(input.existingLongestStreak ?? 0))
  );

  const achievementSummary = evaluateStudentAchievements({
    attempts: input.allAttempts,
    exams: input.allExams,
    leaderboardEntries: [],
    allowedSubjects: input.allowedSubjects ?? ['blockly', 'scratch', 'python'],
    selectedSubject: input.selectedSubject ?? 'blockly',
    now,
  });

  const prevBadgeSet = new Set(input.existingBadgeIds ?? []);
  const badgeSet = new Set(prevBadgeSet);
  const newlyUnlockedBadgeTitles: string[] = [];

  for (const badge of achievementSummary.unlockedBadges) {
    if (!badgeSet.has(badge.id)) {
      badgeSet.add(badge.id);
      if (input.newAttempt) {
        newlyUnlockedBadgeTitles.push(badge.title);
      }
    }
  }

  return {
    xp: nextXp,
    level: levelInfo.level,
    streakDays,
    longestStreak,
    lastStudyDateKey: input.newAttempt ? todayKey : prevDateKey,
    weeklyXp: nextWeeklyXp,
    weeklyXpWeekKey: weekKey,
    badgeIds: Array.from(badgeSet).slice(0, 32),
    xpGained: award.totalXp,
    xpBreakdownVi: award.reasonVi,
    newlyUnlockedBadgeTitles,
  };
}

/** Ensures public leaderboards never accidentally render emails or student codes. */
export function sanitizePublicDisplayName(rawName: string | null | undefined): string {
  const cleaned = (rawName ?? '').trim();
  if (!cleaned) return 'Thí sinh ẩn danh';
  if (cleaned.includes('@')) {
    const prefix = cleaned.split('@')[0]?.trim();
    return prefix || 'Thí sinh HKICO';
  }
  return cleaned;
}
