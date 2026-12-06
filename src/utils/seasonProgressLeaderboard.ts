import { ClassGroup, ExamAttempt, UserAccountDoc } from '../types/exam';
import { maskStudentDisplayName } from './appSettingsUtils';
import { buildSpacedReviewSummary } from './spacedReview';
import { toVnDateKey } from './streakAndBadges';

export interface ProgressLeaderboardRow {
  studentUid: string;
  displayLabel: string;
  classCode: string;
  attemptCount: number;
  recentAvgPercent: number;
  previousAvgPercent: number;
  deltaPercent: number;
  masteredWrongCount: number;
  progressPoints: number;
}

export interface ClassClanStandingRow {
  classId: string;
  classCode: string;
  className: string;
  memberCount: number;
  active7dCount: number;
  activeRatePercent: number;
  teamProgressPoints: number;
}

export interface RetentionAndImpactMetrics {
  totalActiveStudents: number;
  activeLast7DaysCount: number;
  retentionRate7dPercent: number;
  totalAttempts: number;
  masteredWrongQuestionsCount: number;
  estimatedTeacherMinutesSaved: number;
  openReportsCount: number;
}

export function buildProgressLeaderboardRows(params: {
  students: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  anonymizeNames?: boolean;
  nowMs?: number;
}): ProgressLeaderboardRow[] {
  const nowMs = params.nowMs ?? Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;
  const rows: ProgressLeaderboardRow[] = [];

  for (const st of params.students) {
    if (st.status === 'suspended') continue;
    const rawList = params.attemptsMap[st.uid] ?? [];
    const sorted = [...rawList].sort(
      (a, b) => Date.parse(b.completedAt) - Date.parse(a.completedAt)
    );

    const recentSlice = sorted.slice(0, 2);
    const prevSlice = sorted.slice(2, 6);

    const recentAvgPercent =
      recentSlice.length > 0
        ? Math.round(
            recentSlice.reduce((s, a) => s + a.score.accuracyPercent, 0) /
              recentSlice.length
          )
        : 0;
    const previousAvgPercent =
      prevSlice.length > 0
        ? Math.round(
            prevSlice.reduce((s, a) => s + a.score.accuracyPercent, 0) /
              prevSlice.length
          )
        : recentAvgPercent;

    const deltaPercent =
      prevSlice.length > 0 ? recentAvgPercent - previousAvgPercent : 0;

    const activeDayKeys = new Set<string>();
    for (const a of sorted) {
      const t = Date.parse(a.completedAt);
      if (Number.isFinite(t) && t >= sevenDaysAgoMs) {
        const dk = toVnDateKey(t);
        if (dk) activeDayKeys.add(dk);
      }
    }

    const spaced = buildSpacedReviewSummary({ attempts: sorted, nowMs });
    const progressPoints =
      Math.max(0, deltaPercent) * 2 +
      activeDayKeys.size * 5 +
      spaced.masteredCount * 3 +
      Math.min(20, sorted.length * 2);

    rows.push({
      studentUid: st.uid,
      displayLabel: maskStudentDisplayName(
        st.displayName,
        st.accountCode || st.studentCode,
        Boolean(params.anonymizeNames)
      ),
      classCode: st.classCode || '',
      attemptCount: sorted.length,
      recentAvgPercent,
      previousAvgPercent,
      deltaPercent,
      masteredWrongCount: spaced.masteredCount,
      progressPoints,
    });
  }

  return rows.sort(
    (a, b) =>
      b.progressPoints - a.progressPoints ||
      b.deltaPercent - a.deltaPercent ||
      b.attemptCount - a.attemptCount
  );
}

export function buildClassClanStandings(params: {
  classes: ClassGroup[];
  students: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  nowMs?: number;
}): ClassClanStandingRow[] {
  const nowMs = params.nowMs ?? Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;

  return params.classes
    .filter((c) => c.status !== 'archived')
    .map((cls) => {
      const members = params.students.filter(
        (s) => s.status !== 'suspended' && (s.classId || '') === cls.id
      );
      const progressRows = buildProgressLeaderboardRows({
        students: members,
        attemptsMap: params.attemptsMap,
        nowMs,
      });

      let active7dCount = 0;
      for (const m of members) {
        const list = params.attemptsMap[m.uid] ?? [];
        const activeViaAttempt = list.some(
          (a) => Date.parse(a.completedAt) >= sevenDaysAgoMs
        );
        const activeViaLogin =
          m.lastActiveAt && Date.parse(m.lastActiveAt) >= sevenDaysAgoMs;
        if (activeViaAttempt || activeViaLogin) active7dCount += 1;
      }

      const activeRatePercent =
        members.length > 0 ? Math.round((active7dCount / members.length) * 100) : 0;
      const teamProgressPoints = progressRows.reduce(
        (sum, r) => sum + r.progressPoints,
        0
      );

      return {
        classId: cls.id,
        classCode: cls.classCode,
        className: cls.className,
        memberCount: members.length,
        active7dCount,
        activeRatePercent,
        teamProgressPoints,
      };
    })
    .sort(
      (a, b) =>
        b.teamProgressPoints - a.teamProgressPoints ||
        b.activeRatePercent - a.activeRatePercent
    );
}

export function computeRetentionAndImpactMetrics(params: {
  students: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  openReportsCount?: number;
  nowMs?: number;
}): RetentionAndImpactMetrics {
  const nowMs = params.nowMs ?? Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;
  const activeStudents = params.students.filter((s) => s.status !== 'suspended');

  let activeLast7DaysCount = 0;
  let totalAttempts = 0;
  let masteredWrongQuestionsCount = 0;

  for (const st of activeStudents) {
    const list = params.attemptsMap[st.uid] ?? [];
    totalAttempts += list.length;
    if (list.length > 0) {
      masteredWrongQuestionsCount += buildSpacedReviewSummary({
        attempts: list,
        nowMs,
      }).masteredCount;
    }

    const activeViaAttempt = list.some(
      (a) => Date.parse(a.completedAt) >= sevenDaysAgoMs
    );
    const activeViaLogin =
      st.lastActiveAt && Date.parse(st.lastActiveAt) >= sevenDaysAgoMs;
    if (activeViaAttempt || activeViaLogin) activeLast7DaysCount += 1;
  }

  const retentionRate7dPercent =
    activeStudents.length > 0
      ? Math.round((activeLast7DaysCount / activeStudents.length) * 100)
      : 0;
  const estimatedTeacherMinutesSaved =
    totalAttempts * 2 + activeLast7DaysCount * 3;

  return {
    totalActiveStudents: activeStudents.length,
    activeLast7DaysCount,
    retentionRate7dPercent,
    totalAttempts,
    masteredWrongQuestionsCount,
    estimatedTeacherMinutesSaved,
    openReportsCount: params.openReportsCount ?? 0,
  };
}
