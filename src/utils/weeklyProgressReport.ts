import {
  ClassGroup,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  getTopicLabelForSubject,
  Question,
  TopicCategory,
  UserAccountDoc,
} from '../types/exam';
import { analyzeTopicPerformance } from './scoring';

export interface StudentWeeklyProgressSummary {
  studentUid: string;
  studentCode: string;
  studentName: string;
  classCode: string;
  loginCount: number;
  lastActiveAt: string | null;
  daysSinceLastActive: number | null;
  activeLast7Days: boolean;
  weeklyAttemptCount: number;
  totalAttemptCount: number;
  weeklyAvgScorePercent: number;
  weeklyAvgAccuracyPercent: number;
  weakestTopics: Array<{
    topic: TopicCategory;
    label: string;
    accuracyPercent: number;
    totalAttempted: number;
  }>;
  formattedZaloText: string;
}

export interface AtRiskStudentAlert {
  student: UserAccountDoc;
  daysSinceLastActive: number | null;
  isInactive: boolean;
  weakTopic: TopicCategory;
  weakTopicLabel: string;
  weakTopicAccuracy: number | null;
  recentAvgPercent: number | null;
  reasonsVi: string[];
}

export function computeDaysSinceIso(
  iso: string | undefined | null,
  nowMs: number = Date.now()
): number | null {
  if (!iso) return null;
  const parsed = Date.parse(iso);
  if (!Number.isFinite(parsed)) return null;
  return Math.max(0, Math.floor((nowMs - parsed) / 86_400_000));
}

export function buildStudentWeeklyProgressSummary(params: {
  student: UserAccountDoc;
  classGroup?: ClassGroup | null;
  attempts: ExamAttempt[];
  nowMs?: number;
}): StudentWeeklyProgressSummary {
  const nowMs = params.nowMs ?? Date.now();
  const sevenDaysAgoMs = nowMs - 7 * 86_400_000;
  const st = params.student;
  const studentCode = st.accountCode || st.studentCode;
  const subject = params.classGroup?.subject ?? st.preferredSubject ?? 'blockly';

  const weeklyAttempts = params.attempts.filter((a) => {
    const t = Date.parse(a.completedAt);
    return Number.isFinite(t) && t >= sevenDaysAgoMs;
  });

  const evalPool = weeklyAttempts.length > 0 ? weeklyAttempts : params.attempts.slice(0, 10);
  let scoreRatioSum = 0;
  let scoreRatioCount = 0;
  let accuracySum = 0;
  for (const a of evalPool) {
    if (a.score.maxScore > 0) {
      scoreRatioSum += (a.score.finalScore / a.score.maxScore) * 100;
      scoreRatioCount += 1;
    }
    accuracySum += a.score.accuracyPercent;
  }

  const weeklyAvgScorePercent =
    scoreRatioCount > 0 ? Math.round(scoreRatioSum / scoreRatioCount) : 0;
  const weeklyAvgAccuracyPercent =
    evalPool.length > 0 ? Math.round(accuracySum / evalPool.length) : 0;

  const topicStats = analyzeTopicPerformance(params.attempts)
    .filter((t) => t.totalAttempted > 0)
    .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.wrongCount - a.wrongCount);

  const weakestTopics = topicStats
    .filter((t) => t.accuracyPercent < 75)
    .slice(0, 3)
    .map((t) => ({
      topic: t.topic,
      label: getTopicLabelForSubject(t.topic, subject),
      accuracyPercent: t.accuracyPercent,
      totalAttempted: t.totalAttempted,
    }));

  const daysSinceLastActive = computeDaysSinceIso(st.lastActiveAt, nowMs);
  const activeLast7Days = daysSinceLastActive !== null && daysSinceLastActive <= 7;
  const loginCount = st.loginCount ?? 0;

  const classLabel = params.classGroup
    ? `${params.classGroup.classCode} (${params.classGroup.className})`
    : st.classCode || 'Chưa xếp lớp';

  const weakText =
    weakestTopics.length > 0
      ? weakestTopics.map((w) => `${w.label} (${w.accuracyPercent}%)`).join(', ')
      : params.attempts.length > 0
      ? 'Chưa phát hiện chuyên đề yếu (<75%)'
      : 'Chưa có bài làm để đánh giá';

  const attendanceText =
    loginCount > 0
      ? `${loginCount} lượt truy cập${
          daysSinceLastActive !== null
            ? daysSinceLastActive === 0
              ? ' (hoạt động hôm nay)'
              : ` (cách đây ${daysSinceLastActive} ngày)`
            : ''
        }`
      : 'Chưa ghi nhận đăng nhập tuần này';

  const adviceText =
    weakestTopics.length > 0
      ? `Nhờ Phụ huynh nhắc con ôn thêm chuyên đề ${weakestTopics[0].label}.`
      : weeklyAttempts.length === 0
      ? 'Nhờ Phụ huynh nhắc con vào app hoàn thành ít nhất 1 đề luyện tuần này.'
      : 'Con duy trì nhịp ôn tập tốt, tiếp tục phát huy!';

  const formattedZaloText = [
    `[HKICO Arena] PHIẾU NHẬN XÉT TUẦN`,
    `• Học sinh: ${st.displayName} (${studentCode}) · Lớp: ${classLabel}`,
    `• Chuyên cần app: ${attendanceText}`,
    `• Bài làm 7 ngày qua: ${weeklyAttempts.length} đề (Tổng đã làm: ${params.attempts.length} đề)`,
    `• Kết quả trung bình: ${weeklyAvgAccuracyPercent}% chính xác (${weeklyAvgScorePercent}% điểm tối đa)`,
    `• Chuyên đề cần củng cố: ${weakText}`,
    `• Ghi chú: ${adviceText}`,
  ].join('\n');

  return {
    studentUid: st.uid,
    studentCode,
    studentName: st.displayName,
    classCode: params.classGroup?.classCode || st.classCode || '',
    loginCount,
    lastActiveAt: st.lastActiveAt ?? null,
    daysSinceLastActive,
    activeLast7Days,
    weeklyAttemptCount: weeklyAttempts.length,
    totalAttemptCount: params.attempts.length,
    weeklyAvgScorePercent,
    weeklyAvgAccuracyPercent,
    weakestTopics,
    formattedZaloText,
  };
}

export function buildClassWeeklyZaloDigest(
  summaries: StudentWeeklyProgressSummary[],
  classGroup?: ClassGroup | null
): string {
  const header = classGroup
    ? `[HKICO Arena] BÁO CÁO TUẦN LỚP ${classGroup.classCode} — ${classGroup.className}`
    : '[HKICO Arena] BÁO CÁO TUẦN LỚP HỌC';
  const lines = summaries.map((s, idx) => {
    const weak =
      s.weakestTopics.length > 0
        ? `Yếu: ${s.weakestTopics[0].label} (${s.weakestTopics[0].accuracyPercent}%)`
        : s.totalAttemptCount > 0
        ? 'Ổn định'
        : 'Chưa làm bài';
    const active =
      s.daysSinceLastActive === null
        ? 'Chưa vào app'
        : s.daysSinceLastActive === 0
        ? 'Vào hôm nay'
        : `Cách ${s.daysSinceLastActive} ngày`;
    return `${idx + 1}. ${s.studentName} (${s.studentCode}): ${s.weeklyAttemptCount} đề tuần | ${s.weeklyAvgAccuracyPercent}% đúng | ${active} | ${weak}`;
  });
  return [header, ...lines].join('\n');
}

export function detectAtRiskStudents(params: {
  students: UserAccountDoc[];
  attemptsMap: Record<string, ExamAttempt[]>;
  classSubject?: ClassGroup['subject'];
  nowMs?: number;
  inactiveDaysThreshold?: number;
  weakScoreThreshold?: number;
}): AtRiskStudentAlert[] {
  const nowMs = params.nowMs ?? Date.now();
  const inactiveDays = params.inactiveDaysThreshold ?? 5;
  const weakThreshold = params.weakScoreThreshold ?? 60;
  const subject = params.classSubject ?? 'blockly';

  const alerts: AtRiskStudentAlert[] = [];

  for (const st of params.students) {
    if (st.status === 'suspended') continue;
    const list = params.attemptsMap[st.uid] ?? [];
    const daysSinceLastActive = computeDaysSinceIso(st.lastActiveAt, nowMs);
    const isInactive =
      daysSinceLastActive === null ? (st.loginCount ?? 0) === 0 : daysSinceLastActive >= inactiveDays;

    const topicStats = analyzeTopicPerformance(list)
      .filter((t) => t.totalAttempted >= 2)
      .sort((a, b) => a.accuracyPercent - b.accuracyPercent || b.wrongCount - a.wrongCount);

    const weakest = topicStats[0] ?? null;
    const recent = list.slice(0, 3);
    const recentAvgPercent =
      recent.length > 0
        ? Math.round(recent.reduce((acc, a) => acc + a.score.accuracyPercent, 0) / recent.length)
        : null;

    const hasWeakTopic = Boolean(weakest && weakest.accuracyPercent < weakThreshold);
    const hasLowRecent = recentAvgPercent !== null && recentAvgPercent < weakThreshold;

    if (!isInactive && !hasWeakTopic && !hasLowRecent) continue;

    const reasonsVi: string[] = [];
    if (isInactive) {
      reasonsVi.push(
        daysSinceLastActive === null
          ? 'Chưa vào app lần nào'
          : `Chưa vào app ${daysSinceLastActive} ngày`
      );
    }
    const weakTopic: TopicCategory = weakest?.topic ?? 'loops';
    const weakTopicLabel = getTopicLabelForSubject(weakTopic, subject);
    if (weakest && weakest.accuracyPercent < weakThreshold) {
      reasonsVi.push(`${weakTopicLabel}: ${weakest.accuracyPercent}% đúng`);
    } else if (hasLowRecent && recentAvgPercent !== null) {
      reasonsVi.push(`Điểm 3 bài gần nhất thấp (${recentAvgPercent}%)`);
    }

    alerts.push({
      student: st,
      daysSinceLastActive,
      isInactive,
      weakTopic,
      weakTopicLabel,
      weakTopicAccuracy: weakest ? weakest.accuracyPercent : null,
      recentAvgPercent,
      reasonsVi,
    });
  }

  return alerts.sort((a, b) => {
    const scoreA = a.weakTopicAccuracy ?? (a.isInactive ? -1 : 100);
    const scoreB = b.weakTopicAccuracy ?? (b.isInactive ? -1 : 100);
    return scoreA - scoreB;
  });
}

export function buildCompactParentWeeklyText(
  summary: StudentWeeklyProgressSummary
): string {
  const attendanceLine =
    summary.loginCount > 0
      ? `Chuyên cần: Con đã vào app ${summary.loginCount} lượt và hoàn thành ${summary.weeklyAttemptCount} bài trong 7 ngày qua.`
      : `Chuyên cần: Tuần này con chưa ghi nhận bài làm mới (nhờ gia đình nhắc con vào app 10 phút/ngày).`;

  const progressLine =
    summary.totalAttemptCount > 0
      ? `Tiến bộ: Độ chính xác gần đây đạt ${summary.weeklyAvgAccuracyPercent}% (${summary.weeklyAvgScorePercent}% điểm tối đa).`
      : `Tiến bộ: Đang ở bước khởi động, sẵn sàng làm bộ câu cơ bản đầu tiên.`;

  const focusTopic = summary.weakestTopics[0];
  const focusLine = focusTopic
    ? `Lỗ hổng cần củng cố: Chuyên đề ${focusTopic.label} (${focusTopic.accuracyPercent}% đúng) — nên làm thêm gói 10 câu ôn tuần này.`
    : `Mục tiêu tuần tới: Duy trì nhịp ôn tập đều đặn và thử sức bài nâng cao nhẹ nhàng.`;

  return [
    `[HKICO Arena · ${summary.studentName}]`,
    `1) ${attendanceLine}`,
    `2) ${progressLine}`,
    `3) ${focusLine}`,
  ].join('\n');
}

export function selectWeeklyQuestQuestions(params: {
  exams: ExamPaper[];
  extraQuestions?: Question[];
  subject: CourseSubject;
  weakTopic?: TopicCategory | null;
  targetCount?: number;
  excludedQuestionIds?: Set<string>;
}): Question[] {
  const targetCount = Math.min(20, Math.max(1, params.targetCount ?? 10));
  const excluded = params.excludedQuestionIds ?? new Set<string>();

  const subjectExamQuestions = params.exams
    .filter((e) => e.subject === params.subject)
    .flatMap((e) => e.questions);
  const poolMap = new Map<string, Question>();
  for (const q of [...subjectExamQuestions, ...(params.extraQuestions ?? [])]) {
    if (!excluded.has(q.id) && !poolMap.has(q.id)) {
      poolMap.set(q.id, q);
    }
  }
  const pool = Array.from(poolMap.values());

  const diffRank = (d: Question['difficulty']): number =>
    d === 'basic' ? 0 : d === 'intermediate' ? 1 : 2;

  const sortByAccessibleDifficulty = (list: Question[]) =>
    [...list].sort((a, b) => diffRank(a.difficulty) - diffRank(b.difficulty));

  const picked: Question[] = [];
  const pickedIds = new Set<string>();

  const pushUnique = (q: Question) => {
    if (picked.length >= targetCount || pickedIds.has(q.id)) return;
    pickedIds.add(q.id);
    picked.push(q);
  };

  // 1. Prioritize basic + intermediate questions matching weakest topic
  if (params.weakTopic) {
    const topicMatches = sortByAccessibleDifficulty(
      pool.filter((q) => q.topic === params.weakTopic)
    );
    for (const q of topicMatches) {
      if (q.difficulty !== 'advanced') pushUnique(q);
    }
    for (const q of topicMatches) {
      pushUnique(q);
    }
  }

  // 2. Fill remaining slots with balanced basic/intermediate starter questions
  for (const q of sortByAccessibleDifficulty(pool)) {
    pushUnique(q);
  }

  return picked;
}
