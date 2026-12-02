import { CourseSubject, ExamAttempt } from '../types/exam';
import { filterAttemptsBySubject, getTodayDateKey } from './scoring';

export type ProgressChartRange = '7d' | '30d' | 'all';
export type ProgressSubjectScope = 'selected' | 'all';

export interface ProgressChartPoint {
  dateKey: string;
  dateLabel: string;
  fullDateLabel: string;
  examsOnDay: number;
  cumulativeExams: number;
  dailyAvgScorePercent: number;
  cumulativeAvgScorePercent: number;
  dailyAvgAccuracyPercent: number;
  sampleExamTitle: string;
}

export interface StudentProgressSummary {
  totalExams: number;
  latestCumulativeAvgScorePercent: number;
  bestScorePercent: number;
  scoreDeltaPercent: number | null;
  activeDays: number;
  points: ProgressChartPoint[];
}

export function getAttemptScorePercent(attempt: ExamAttempt): number {
  const maxScore = attempt.score?.maxScore ?? 0;
  const finalScore = attempt.score?.finalScore ?? 0;
  if (maxScore > 0) {
    return Math.max(0, Math.min(100, Math.round((finalScore / maxScore) * 100)));
  }
  return Math.max(0, Math.min(100, Math.round(attempt.score?.accuracyPercent ?? 0)));
}

function formatShortViDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}`;
}

function formatFullViDate(dateKey: string): string {
  const parts = dateKey.split('-');
  if (parts.length !== 3) return dateKey;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

function getCutoffDateKey(range: ProgressChartRange, now: Date): string | null {
  if (range === 'all') return null;
  const days = range === '7d' ? 6 : 29;
  const cutoff = new Date(now);
  cutoff.setHours(0, 0, 0, 0);
  cutoff.setDate(cutoff.getDate() - days);
  return getTodayDateKey(cutoff);
}

export function buildStudentProgressSeries(
  attempts: ExamAttempt[],
  options: {
    range: ProgressChartRange;
    scope: ProgressSubjectScope;
    selectedSubject: CourseSubject;
    now?: Date;
  }
): StudentProgressSummary {
  const now = options.now ?? new Date();
  const subjectFiltered =
    options.scope === 'all'
      ? attempts
      : filterAttemptsBySubject(attempts, options.selectedSubject);

  const cutoffKey = getCutoffDateKey(options.range, now);

  const chronological = [...subjectFiltered]
    .filter((attempt) => {
      const completed = new Date(attempt.completedAt);
      if (Number.isNaN(completed.getTime())) return false;
      if (!cutoffKey) return true;
      return getTodayDateKey(completed) >= cutoffKey;
    })
    .sort(
      (a, b) =>
        new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
    );

  if (chronological.length === 0) {
    return {
      totalExams: 0,
      latestCumulativeAvgScorePercent: 0,
      bestScorePercent: 0,
      scoreDeltaPercent: null,
      activeDays: 0,
      points: [],
    };
  }

  const groupedByDate = new Map<
    string,
    {
      examsOnDay: number;
      dayScoreSum: number;
      dayAccuracySum: number;
      lastExamTitle: string;
    }
  >();

  let bestScorePercent = 0;

  for (const attempt of chronological) {
    const dateKey = getTodayDateKey(new Date(attempt.completedAt));
    const scorePct = getAttemptScorePercent(attempt);
    const accPct = Math.max(
      0,
      Math.min(100, Math.round(attempt.score?.accuracyPercent ?? scorePct))
    );
    if (scorePct > bestScorePercent) {
      bestScorePercent = scorePct;
    }

    const existing = groupedByDate.get(dateKey);
    if (existing) {
      existing.examsOnDay += 1;
      existing.dayScoreSum += scorePct;
      existing.dayAccuracySum += accPct;
      existing.lastExamTitle = attempt.examTitle;
    } else {
      groupedByDate.set(dateKey, {
        examsOnDay: 1,
        dayScoreSum: scorePct,
        dayAccuracySum: accPct,
        lastExamTitle: attempt.examTitle,
      });
    }
  }

  const sortedDateKeys = Array.from(groupedByDate.keys()).sort();
  let cumulativeExams = 0;
  let cumulativeScoreSum = 0;

  const points: ProgressChartPoint[] = sortedDateKeys.map((dateKey) => {
    const bucket = groupedByDate.get(dateKey)!;
    cumulativeExams += bucket.examsOnDay;
    cumulativeScoreSum += bucket.dayScoreSum;

    return {
      dateKey,
      dateLabel: formatShortViDate(dateKey),
      fullDateLabel: formatFullViDate(dateKey),
      examsOnDay: bucket.examsOnDay,
      cumulativeExams,
      dailyAvgScorePercent: Math.round(bucket.dayScoreSum / bucket.examsOnDay),
      cumulativeAvgScorePercent: Math.round(cumulativeScoreSum / cumulativeExams),
      dailyAvgAccuracyPercent: Math.round(bucket.dayAccuracySum / bucket.examsOnDay),
      sampleExamTitle: bucket.lastExamTitle,
    };
  });

  const latestPoint = points[points.length - 1];
  const scoreDeltaPercent =
    points.length >= 2
      ? latestPoint.cumulativeAvgScorePercent - points[0].dailyAvgScorePercent
      : null;

  return {
    totalExams: chronological.length,
    latestCumulativeAvgScorePercent: latestPoint.cumulativeAvgScorePercent,
    bestScorePercent,
    scoreDeltaPercent,
    activeDays: points.length,
    points,
  };
}
