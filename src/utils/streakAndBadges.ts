import { ExamAttempt, UserAccountDoc } from '../types/exam';
import { buildSpacedReviewSummary } from './spacedReview';

const VN_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

export interface VirtualBadgeDefinition {
  id: string;
  code: string;
  /** @deprecated Keep optional fallback string empty; render BadgeMedalArt SVG instead. */
  emoji: string;
  title: string;
  description: string;
  categoryLabel: string;
}

export interface EvaluatedBadge extends VirtualBadgeDefinition {
  earned: boolean;
  progressCurrent: number;
  progressTarget: number;
  progressLabel: string;
}

export interface StreakCalendarDay {
  dayKey: string;
  weekdayLabel: string;
  dateShort: string;
  studied: boolean;
  isToday: boolean;
}

export interface StudentStreakAndBadgeSummary {
  currentStreakDays: number;
  longestStreakDays: number;
  studiedToday: boolean;
  lastStudyDayKey: string | null;
  isStreakBroken: boolean;
  uniqueGradedAttemptsToday: number;
  recent7Days: StreakCalendarDay[];
  badges: EvaluatedBadge[];
  earnedCount: number;
}

export const FIRST_8_BADGES: VirtualBadgeDefinition[] = [
  {
    id: 'first_step',
    code: 'STEP-01',
    emoji: '',
    title: 'Khởi hành',
    description: 'Hoàn thành bài làm đầu tiên trên hệ thống.',
    categoryLabel: 'Khởi động',
  },
  {
    id: 'streak_3',
    code: 'STRK-03',
    emoji: '',
    title: 'Chuyên cần 3 ngày',
    description: 'Duy trì học tập 3 ngày liên tiếp.',
    categoryLabel: 'Chuỗi ngày',
  },
  {
    id: 'streak_7',
    code: 'STRK-07',
    emoji: '',
    title: 'Bền bỉ 7 ngày',
    description: 'Duy trì học tập 7 ngày liên tiếp.',
    categoryLabel: 'Chuỗi ngày',
  },
  {
    id: 'comeback_improve',
    code: 'UP-01',
    emoji: '',
    title: 'Kiên trì vượt bậc',
    description: 'Làm lại cùng một đề và đạt độ chính xác cao hơn lần trước.',
    categoryLabel: 'Vượt khó',
  },
  {
    id: 'bug_hunter',
    code: 'FIX-01',
    emoji: '',
    title: 'Sửa lỗi giỏi',
    description: 'Làm chủ ít nhất 1 câu từng sai qua lịch ôn tập.',
    categoryLabel: 'Ôn câu sai',
  },
  {
    id: 'accuracy_80',
    code: 'ACC-80',
    emoji: '',
    title: 'Chuẩn xác 80%+',
    description: 'Đạt từ 80% trở lên ở một đề tối thiểu 10 câu.',
    categoryLabel: 'Độ chính xác',
  },
  {
    id: 'perfect_100',
    code: 'MAX-100',
    emoji: '',
    title: 'Điểm tuyệt đối',
    description: 'Đạt 100% câu đúng ở một đề tối thiểu 10 câu.',
    categoryLabel: 'Đỉnh cao',
  },
  {
    id: 'arena_fighter',
    code: 'ARN-01',
    emoji: '',
    title: 'Chiến binh Đấu trường',
    description: 'Hoàn thành ít nhất 1 bài thi ở chế độ Đấu trường.',
    categoryLabel: 'Đấu trường',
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

function formatVnWeekdayShort(dayKey: string): { weekdayLabel: string; dateShort: string } {
  const [y, m, d] = dayKey.split('-').map(Number);
  const utcDay = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  const labels = ['CN', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7'];
  return {
    weekdayLabel: labels[utcDay] ?? 'T2',
    dateShort: `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}`,
  };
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
  let bestAccuracy10Q = 0;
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
      if (att.score.accuracyPercent > bestAccuracy10Q) {
        bestAccuracy10Q = Math.round(att.score.accuracyPercent);
      }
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

  const recent7Days: StreakCalendarDay[] = [];
  for (let offset = -6; offset <= 0; offset += 1) {
    const dk = addDaysToKey(todayKey, offset);
    const { weekdayLabel, dateShort } = formatVnWeekdayShort(dk);
    recent7Days.push({
      dayKey: dk,
      weekdayLabel,
      dateShort,
      studied: studyDaySet.has(dk),
      isToday: offset === 0,
    });
  }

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

  const progressMap: Record<string, { current: number; target: number; label: string }> = {
    first_step: {
      current: Math.min(1, validAttempts.length),
      target: 1,
      label: `${Math.min(1, validAttempts.length)}/1 bài`,
    },
    streak_3: {
      current: Math.min(3, longestStreakDays),
      target: 3,
      label: `${Math.min(3, longestStreakDays)}/3 ngày`,
    },
    streak_7: {
      current: Math.min(7, longestStreakDays),
      target: 7,
      label: `${Math.min(7, longestStreakDays)}/7 ngày`,
    },
    comeback_improve: {
      current: hasImprovedOnRetry ? 1 : 0,
      target: 1,
      label: hasImprovedOnRetry ? 'Đã vượt điểm cũ' : '0/1 lần cải thiện',
    },
    bug_hunter: {
      current: Math.min(1, spaced.masteredCount),
      target: 1,
      label: `${Math.min(1, spaced.masteredCount)}/1 câu ôn`,
    },
    accuracy_80: {
      current: Math.min(80, bestAccuracy10Q),
      target: 80,
      label: `Tốt nhất ${bestAccuracy10Q}% / 80%`,
    },
    perfect_100: {
      current: Math.min(100, bestAccuracy10Q),
      target: 100,
      label: `Tốt nhất ${bestAccuracy10Q}% / 100%`,
    },
    arena_fighter: {
      current: hasContest ? 1 : 0,
      target: 1,
      label: hasContest ? '1/1 đấu trường' : '0/1 đấu trường',
    },
  };

  const badges: EvaluatedBadge[] = FIRST_8_BADGES.map((b) => {
    const p = progressMap[b.id] ?? { current: 0, target: 1, label: '0/1' };
    return {
      ...b,
      earned: earnedSet.has(b.id),
      progressCurrent: p.current,
      progressTarget: p.target,
      progressLabel: p.label,
    };
  });

  return {
    currentStreakDays,
    longestStreakDays,
    studiedToday,
    lastStudyDayKey,
    isStreakBroken,
    uniqueGradedAttemptsToday,
    recent7Days,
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
