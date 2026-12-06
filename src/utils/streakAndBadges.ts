import { ExamAttempt, UserAccountDoc } from '../types/exam';
import { buildSpacedReviewSummary } from './spacedReview';

const VN_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

export interface VirtualBadgeDefinition {
  id: string;
  emoji: string;
  title: string;
  description: string;
}

export interface EvaluatedBadge extends VirtualBadgeDefinition {
  earned: boolean;
}

export interface StudentStreakAndBadgeSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  studiedToday: boolean;
  lastStudyDayKey: string | null;
  isStreakBroken: boolean;
  uniqueGradedAttemptsToday: number;
  badges: EvaluatedBadge[];
  earnedCount: number;
}

export const FIRST_8_BADGES: VirtualBadgeDefinition[] = [
  {
    id: 'first_step',
    emoji: '🚀',
    title: 'Khởi hành',
    description: 'Hoàn thành bài làm đầu tiên trên hệ thống.',
  },
  {
    id: 'streak_3',
    emoji: '🔥',
    title: 'Chuyên cần 3 ngày',
    description: 'Duy trì học tập 3 ngày liên tiếp.',
  },
  {
    id: 'streak_7',
    emoji: '⚡',
    title: 'Bền bỉ 7 ngày',
    description: 'Duy trì học tập 7 ngày liên tiếp.',
  },
  {
    id: 'comeback_improve',
    emoji: '💪',
    title: 'Kiên trì vượt bậc',
    description: 'Làm lại cùng một đề và đạt độ chính xác cao hơn lần trước.',
  },
  {
    id: 'bug_hunter',
    emoji: '🛠️',
    title: 'Sửa lỗi giỏi',
    description: 'Làm chủ ít nhất 1 câu từng sai qua lịch ôn tập.',
  },
  {
    id: 'accuracy_80',
    emoji: '🎯',
    title: 'Chuẩn xác 80%+',
    description: 'Đạt từ 80% trở lên ở một đề tối thiểu 10 câu.',
  },
  {
    id: 'perfect_100',
    emoji: '🏆',
    title: 'Điểm tuyệt đối',
    description: 'Đạt 100% câu đúng ở một đề tối thiểu 10 câu.',
  },
  {
    id: 'arena_fighter',
    emoji: '🛡️',
    title: 'Chiến binh Đấu trường',
    description: 'Hoàn thành ít nhất 1 bài thi ở chế độ Đấu trường.',
  },
];

export function toVnDateKey(isoOrMs: string | number): string | null {
  const ms = typeof isoOrMs === 'number' ? isoOrMs : Date.parse(isoOrMs);
  if (!Number.isFinite(ms)) return null;
  const shifted = new Date(ms + VN_OFFSET_MS);
  const y = shifted.getUTCFullYear();
  const m = String(shifted.getUTCMonth() + 1).padStart(2, '0');
  const d = String(shifted.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function addDaysToKey(dayKey: string, deltaDays: number): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  const utcMs = Date.UTC(y, m - 1, d) + deltaDays * DAY_MS;
  const next = new Date(utcMs);
  const ny = next.getUTCFullYear();
  const nm = String(next.getUTCMonth() + 1).padStart(2, '0');
  const nd = String(next.getUTCDate()).padStart(2, '0');
  return `${ny}-${nm}-${nd}`;
}

export function evaluateStudentStreakAndBadges(
  attempts: ExamAttempt[],
  nowMs: number = Date.now()
): StudentStreakAndBadgeSummary {
  const todayKey = toVnDateKey(nowMs) ?? '1970-01-01';
  const yesterdayKey = addDaysToKey(todayKey, -1);

  const validAttempts = [...attempts]
    .filter((a) => {
      if (!a.score || a.score.totalQuestions <= 0) return false;
      const answeredCount = a.answers.filter((ans) => !ans.isSkipped).length;
      return answeredCount > 0 || a.score.correctCount > 0;
    })
    .sort((a, b) => Date.parse(a.completedAt) - Date.parse(b.completedAt));

  const studyDaySet = new Set<string>();
  const seenSameExamPerDay = new Set<string>();
  let uniqueGradedAttemptsToday = 0;

  const accuracyHistoryByExam = new Map<string, number[]>();
  let hasImprovedOnRetry = false;
  let hasAccuracy80 = false;
  let hasPerfect100 = false;
  let hasContest = false;

  for (const att of validAttempts) {
    const dayKey = toVnDateKey(att.completedAt);
    if (!dayKey) continue;
    studyDaySet.add(dayKey);

    const examKey = `${String(att.examId)}::${att.examTitle.trim().toLowerCase()}`;
    const dailyKey = `${dayKey}::${examKey}`;
    if (!seenSameExamPerDay.has(dailyKey)) {
      seenSameExamPerDay.add(dailyKey);
      if (dayKey === todayKey) {
        uniqueGradedAttemptsToday += 1;
      }
    }

    const prevAccs = accuracyHistoryByExam.get(examKey) ?? [];
    if (prevAccs.some((prev) => att.score.accuracyPercent > prev)) {
      hasImprovedOnRetry = true;
    }
    prevAccs.push(att.score.accuracyPercent);
    accuracyHistoryByExam.set(examKey, prevAccs);

    if (att.score.totalQuestions >= 10) {
      if (att.score.accuracyPercent >= 80) hasAccuracy80 = true;
      if (att.score.accuracyPercent === 100) hasPerfect100 = true;
    }
    if (att.contestCode) {
      hasContest = true;
    }
  }

  const sortedDays = Array.from(studyDaySet).sort();
  let longestStreakDays = 0;
  let run = 0;
  let prevDay: string | null = null;
  for (const dk of sortedDays) {
    if (prevDay && addDaysToKey(prevDay, 1) === dk) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > longestStreakDays) longestStreakDays = run;
    prevDay = dk;
  }

  const lastStudyDayKey =
    sortedDays.length > 0 ? sortedDays[sortedDays.length - 1] : null;
  const studiedToday = lastStudyDayKey === todayKey;
  let currentStreakDays = 0;
  if (lastStudyDayKey === todayKey || lastStudyDayKey === yesterdayKey) {
    let cursor = lastStudyDayKey;
    while (studyDaySet.has(cursor)) {
      currentStreakDays += 1;
      cursor = addDaysToKey(cursor, -1);
    }
  }

  const isStreakBroken = Boolean(
    lastStudyDayKey && lastStudyDayKey !== todayKey && lastStudyDayKey !== yesterdayKey
  );

  const spaced = buildSpacedReviewSummary({ attempts: validAttempts, nowMs });
  const earnedSet = new Set<string>();
  if (validAttempts.length >= 1) earnedSet.add('first_step');
  if (longestStreakDays >= 3) earnedSet.add('streak_3');
  if (longestStreakDays >= 7) earnedSet.add('streak_7');
  if (hasImprovedOnRetry) earnedSet.add('comeback_improve');
  if (spaced.masteredCount >= 1) earnedSet.add('bug_hunter');
  if (hasAccuracy80) earnedSet.add('accuracy_80');
  if (hasPerfect100) earnedSet.add('perfect_100');
  if (hasContest) earnedSet.add('arena_fighter');

  const badges: EvaluatedBadge[] = FIRST_8_BADGES.map((b) => ({
    ...b,
    earned: earnedSet.has(b.id),
  }));

  return {
    currentStreakDays,
    longestStreakDays,
    studiedToday,
    lastStudyDayKey,
    isStreakBroken,
    uniqueGradedAttemptsToday,
    badges,
    earnedCount: earnedSet.size,
  };
}

export function findBrokenStreakStudents(params: {
  students: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  nowMs?: number;
}): Array<{ student: UserAccountDoc; longestStreakDays: number; lastStudyDayKey: string }> {
  const nowMs = params.nowMs ?? Date.now();
  const list: Array<{
    student: UserAccountDoc;
    longestStreakDays: number;
    lastStudyDayKey: string;
  }> = [];
  for (const st of params.students) {
    if (st.status === 'suspended') continue;
    const summary = evaluateStudentStreakAndBadges(params.attemptsMap[st.uid] ?? [], nowMs);
    if (summary.isStreakBroken && summary.lastStudyDayKey) {
      list.push({
        student: st,
        longestStreakDays: summary.longestStreakDays,
        lastStudyDayKey: summary.lastStudyDayKey,
      });
    }
  }
  return list.sort((a, b) => b.longestStreakDays - a.longestStreakDays);
}
