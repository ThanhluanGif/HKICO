import {
  AnswerRecord,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  LeaderboardEntry,
  Question,
  ReminderSettings,
  ScoreBreakdown,
  SmartRecommendation,
  TOPIC_LABELS,
  TopicCategory,
  TopicPerformance,
} from '../types/exam';

export function getSubjectByExamId(examId: number): CourseSubject {
  if (examId >= 101 && examId <= 199) return 'scratch';
  if (examId >= 201 && examId <= 299) return 'python';
  return 'blockly';
}

export function getAttemptSubject(attempt: ExamAttempt): CourseSubject {
  if (typeof attempt.examId === 'number') {
    return getSubjectByExamId(attempt.examId);
  }
  const firstAnsExamId = attempt.answers[0]?.examId;
  if (typeof firstAnsExamId === 'number') {
    return getSubjectByExamId(firstAnsExamId);
  }
  const titleLower = attempt.examTitle.toLowerCase();
  if (titleLower.includes('scratch')) return 'scratch';
  if (titleLower.includes('python')) return 'python';
  return 'blockly';
}

export function filterAttemptsBySubject(
  attempts: ExamAttempt[],
  subject: CourseSubject | 'all'
): ExamAttempt[] {
  if (subject === 'all') return attempts;
  return attempts.filter((a) => getAttemptSubject(a) === subject);
}

export function predictHkicoAward(
  finalScore: number,
  maxScore: number,
  roundType: 'preliminary' | 'national_final'
): string {
  const ratio = maxScore > 0 ? finalScore / maxScore : 0;
  if (roundType === 'preliminary') {
    if (ratio >= 0.85) return 'Top 10% Vòng loại (Đặc biệt xuất sắc)';
    if (ratio >= 0.65) return 'Đủ điều kiện vào Vòng Chung kết QG';
    if (ratio >= 0.5) return 'Sát ngưỡng qua Vòng loại QG';
    return 'Cần ôn tập thêm để vượt Vòng loại';
  }
  if (finalScore === maxScore) return 'Perfect Scorer / Giải Vô địch';
  if (ratio >= 0.85) return 'Huy chương Vàng (Top 8%)';
  if (ratio >= 0.7) return 'Huy chương Bạc (Top 16%)';
  if (ratio >= 0.55) return 'Huy chương Đồng (Top 24%)';
  if (ratio >= 0.4) return 'Giải Khuyến khích';
  return 'Chưa đạt điểm sàn xét giải';
}

export function calculateHkicoScore(
  questions: Pick<Question, 'id' | 'correctAnswer'>[],
  selectedAnswers: Record<string, string | null | undefined>,
  config: {
    correctPoints: number;
    wrongPenalty: number;
    basePoints: number;
    roundType: 'preliminary' | 'national_final';
  }
): ScoreBreakdown {
  let correctCount = 0;
  let wrongCount = 0;
  let skippedCount = 0;

  for (const q of questions) {
    const selected = selectedAnswers[q.id];
    if (!selected) {
      skippedCount += 1;
    } else if (selected === q.correctAnswer) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }
  }

  const totalQuestions = questions.length;
  const correctPointsTotal = correctCount * config.correctPoints;
  const wrongPenaltyTotal = wrongCount * config.wrongPenalty;
  const rawScore = config.basePoints + correctPointsTotal - wrongPenaltyTotal;
  const finalScore = Math.max(0, rawScore);
  const maxScore = config.basePoints + totalQuestions * config.correctPoints;
  const accuracyPercent =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  return {
    correctCount,
    wrongCount,
    skippedCount,
    totalQuestions,
    basePoints: config.basePoints,
    correctPointsTotal,
    wrongPenaltyTotal,
    finalScore,
    maxScore,
    accuracyPercent,
    predictedAward: predictHkicoAward(finalScore, maxScore, config.roundType),
  };
}

export function buildAnswerRecords(
  questions: Question[],
  selectedAnswers: Record<string, string | null | undefined>
): AnswerRecord[] {
  return questions.map((q) => {
    const raw = selectedAnswers[q.id] ?? null;
    const selectedOption =
      raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D' || raw === 'E'
        ? raw
        : null;
    const isSkipped = selectedOption === null;
    const isCorrect = !isSkipped && selectedOption === q.correctAnswer;

    return {
      questionId: q.id,
      examId: q.examId,
      questionNumber: q.number,
      topic: q.topic,
      selectedOption,
      correctOption: q.correctAnswer,
      isCorrect,
      isSkipped,
    };
  });
}

export function analyzeTopicPerformance(
  attempts: ExamAttempt[]
): TopicPerformance[] {
  const allTopics = Object.keys(TOPIC_LABELS) as TopicCategory[];
  const statsMap = new Map<
    TopicCategory,
    { total: number; correct: number; wrong: number; skipped: number }
  >();

  for (const t of allTopics) {
    statsMap.set(t, { total: 0, correct: 0, wrong: 0, skipped: 0 });
  }

  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      const current = statsMap.get(ans.topic);
      if (!current) continue;
      current.total += 1;
      if (ans.isCorrect) current.correct += 1;
      else if (ans.isSkipped) current.skipped += 1;
      else current.wrong += 1;
    }
  }

  return allTopics
    .map((topic): TopicPerformance => {
      const s = statsMap.get(topic)!;
      const accuracyPercent =
        s.total > 0 ? Math.round((s.correct / s.total) * 100) : 0;

      let status: TopicPerformance['status'] = 'untested';
      if (s.total > 0) {
        if (accuracyPercent < 60) status = 'weak';
        else if (accuracyPercent < 80) status = 'developing';
        else status = 'strong';
      }

      // Higher weaknessScore means higher urgency to practice
      const errorRate = s.total > 0 ? (s.wrong * 1.2 + s.skipped * 0.7) / s.total : 0;
      const weaknessScore = s.total > 0 ? Math.round(errorRate * 100) : 0;

      return {
        topic,
        label: TOPIC_LABELS[topic],
        totalAttempted: s.total,
        correctCount: s.correct,
        wrongCount: s.wrong,
        skippedCount: s.skipped,
        accuracyPercent,
        weaknessScore,
        status,
      };
    })
    .sort((a, b) => {
      if (a.totalAttempted === 0 && b.totalAttempted > 0) return 1;
      if (b.totalAttempted === 0 && a.totalAttempted > 0) return -1;
      if (a.accuracyPercent !== b.accuracyPercent) {
        return a.accuracyPercent - b.accuracyPercent;
      }
      return b.wrongCount - a.wrongCount;
    });
}

export function generateSmartRecommendations(
  attempts: ExamAttempt[],
  allExams: ExamPaper[],
  maxRecommendations = 3
): SmartRecommendation[] {
  const performance = analyzeTopicPerformance(attempts);
  const allQuestions = allExams.flatMap((e) => e.questions);

  // Collect recently wrong question IDs to prioritize them
  const wrongQuestionIds = new Set<string>();
  for (const attempt of attempts) {
    for (const ans of attempt.answers) {
      if (!ans.isCorrect) {
        wrongQuestionIds.add(ans.questionId);
      }
    }
  }

  const candidateTopics = performance.filter(
    (p) => p.totalAttempted > 0 && (p.accuracyPercent < 85 || p.wrongCount > 0)
  );

  const selected =
    candidateTopics.length > 0
      ? candidateTopics.slice(0, maxRecommendations)
      : performance.slice(0, maxRecommendations);

  return selected.map((perf) => {
    const topicQuestions = allQuestions.filter((q) => q.topic === perf.topic);
    // Prioritize wrong questions in this topic first, then intermediate/advanced questions
    const prioritized = [...topicQuestions].sort((a, b) => {
      const aWrong = wrongQuestionIds.has(a.id) ? 1 : 0;
      const bWrong = wrongQuestionIds.has(b.id) ? 1 : 0;
      return bWrong - aWrong;
    });

    const suggestedQuestionIds = prioritized.slice(0, 8).map((q) => q.id);

    let reasonVi = '';
    if (perf.totalAttempted === 0) {
      reasonVi = `Chủ đề ${perf.label} chưa được luyện tập. Hãy làm bài khởi động để hệ thống đo năng lực.`;
    } else if (perf.accuracyPercent < 60) {
      reasonVi = `Độ chính xác mới đạt ${perf.accuracyPercent}% (${perf.wrongCount} câu sai / ${perf.totalAttempted} câu). Cần ôn tập trọng tâm ngay để tránh mất điểm (-1 điểm/câu sai).`;
    } else {
      reasonVi = `Độ chính xác ${perf.accuracyPercent}% (${perf.wrongCount} lỗi sai). Luyện thêm ${suggestedQuestionIds.length} câu nâng cao để đạt mức Huy chương Vàng.`;
    }

    return {
      topic: perf.topic,
      label: perf.label,
      accuracyPercent: perf.accuracyPercent,
      wrongCount: perf.wrongCount,
      totalAttempted: perf.totalAttempted,
      reasonVi,
      suggestedQuestionIds,
      priority: perf.accuracyPercent < 65 || perf.wrongCount >= 2 ? 'high' : 'medium',
    };
  });
}

export function mergeAndRankLeaderboard(
  seedEntries: LeaderboardEntry[],
  userAttempts: ExamAttempt[],
  filterExamId: number | 'all',
  options?: { onlyAppParticipants?: boolean; filterSubject?: CourseSubject | 'all' }
): Array<LeaderboardEntry & { rank: number }> {
  const userEntries: LeaderboardEntry[] = userAttempts
    .filter((a): a is ExamAttempt & { examId: number } => typeof a.examId === 'number')
    .map((a) => ({
      id: a.id,
      studentName: a.studentName,
      school: a.studentSchool,
      subject: getSubjectByExamId(a.examId),
      examId: a.examId,
      examTitle: a.examTitle,
      mode: a.mode,
      score: a.score.finalScore,
      maxScore: a.score.maxScore,
      accuracyPercent: a.score.accuracyPercent,
      durationSeconds: a.durationSeconds,
      completedAt: a.completedAt,
      isCurrentUser: true,
      isAppParticipant: true,
    }));

  const onlyApp = Boolean(options?.onlyAppParticipants);
  const filterSubject = options?.filterSubject ?? 'all';

  const combined = [...seedEntries, ...userEntries]
    .filter((entry) => (onlyApp ? Boolean(entry.isAppParticipant) : true))
    .filter((entry) =>
      filterSubject === 'all'
        ? true
        : (entry.subject ?? getSubjectByExamId(entry.examId)) === filterSubject
    )
    .filter((entry) =>
      filterExamId === 'all' ? true : entry.examId === filterExamId
    );

  // Sort by score ratio desc, then raw score desc, then faster duration asc
  combined.sort((a, b) => {
    const ratioA = a.maxScore > 0 ? a.score / a.maxScore : 0;
    const ratioB = b.maxScore > 0 ? b.score / b.maxScore : 0;
    if (Math.abs(ratioB - ratioA) > 0.0001) return ratioB - ratioA;
    if (b.score !== a.score) return b.score - a.score;
    return a.durationSeconds - b.durationSeconds;
  });

  return combined.map((entry, idx) => ({
    ...entry,
    rank: idx + 1,
  }));
}

export function formatDuration(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function getTodayDateKey(now = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function countQuestionsDoneToday(
  attempts: ExamAttempt[],
  now = new Date()
): number {
  const todayKey = getTodayDateKey(now);
  return attempts
    .filter((a) => getTodayDateKey(new Date(a.completedAt)) === todayKey)
    .reduce((sum, a) => sum + a.answers.filter((ans) => !ans.isSkipped).length, 0);
}

export function calculateStudyStreak(
  attempts: ExamAttempt[],
  now = new Date()
): number {
  if (attempts.length === 0) return 0;
  const dateSet = new Set(
    attempts.map((a) => getTodayDateKey(new Date(a.completedAt)))
  );
  let streak = 0;
  const cursor = new Date(now);

  // If user hasn't practiced today yet, start checking from yesterday
  const todayKey = getTodayDateKey(cursor);
  if (!dateSet.has(todayKey)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  while (dateSet.has(getTodayDateKey(cursor))) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function isReminderDueNow(
  settings: ReminderSettings,
  attempts: ExamAttempt[],
  now = new Date()
): boolean {
  if (!settings.enabled) return false;
  const todayKey = getTodayDateKey(now);
  if (settings.lastDismissedDate === todayKey) return false;

  const dayOfWeek = now.getDay();
  if (!settings.daysOfWeek.includes(dayOfWeek)) return false;

  const doneToday = countQuestionsDoneToday(attempts, now);
  if (doneToday >= settings.dailyQuestionGoal) return false;

  const [hh, mm] = settings.timeOfDay.split(':').map(Number);
  if (Number.isNaN(hh) || Number.isNaN(mm)) return false;

  const currentMinutes = now.getHours() * 60 + now.getMinutes();
  const targetMinutes = hh * 60 + mm;
  return currentMinutes >= targetMinutes;
}

export function getWeeklyStudyStatus(
  attempts: ExamAttempt[],
  now = new Date()
): Array<{ dayId: number; short: string; dateKey: string; completed: boolean; isToday: boolean }> {
  const completedDates = new Set(
    attempts.map((a) => getTodayDateKey(new Date(a.completedAt)))
  );
  const todayKey = getTodayDateKey(now);
  const dayIndex = now.getDay(); // 0=Sun..6=Sat
  const offsetFromMonday = dayIndex === 0 ? 6 : dayIndex - 1;
  const monday = new Date(now);
  monday.setHours(0, 0, 0, 0);
  monday.setDate(now.getDate() - offsetFromMonday);

  const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
  const dayIds = [1, 2, 3, 4, 5, 6, 0];

  return labels.map((short, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const key = getTodayDateKey(d);
    return {
      dayId: dayIds[i],
      short,
      dateKey: key,
      completed: completedDates.has(key),
      isToday: key === todayKey,
    };
  });
}
