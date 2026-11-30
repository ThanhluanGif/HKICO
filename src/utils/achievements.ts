import {
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  LeaderboardEntry,
} from '../types/exam';
import {
  calculateStudyStreak,
  filterAttemptsBySubject,
  getSubjectByExamId,
  mergeAndRankLeaderboard,
} from './scoring';

export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'platinum';

export type AchievementCategory =
  | 'practice'
  | 'excellence'
  | 'ranking'
  | 'consistency';

export type AchievementBadgeId =
  | 'first_exam'
  | 'five_exams'
  | 'ten_exams'
  | 'course_explorer'
  | 'mock_master'
  | 'gold_standard'
  | 'perfect_score'
  | 'top_10_leaderboard'
  | 'top_3_podium'
  | 'streak_3_days'
  | 'streak_7_days'
  | 'question_century';

export const ACHIEVEMENT_CATEGORY_LABELS: Record<AchievementCategory, string> = {
  practice: 'Luyện đề',
  excellence: 'Điểm số',
  ranking: 'Xếp hạng',
  consistency: 'Kiên trì',
};

export const ACHIEVEMENT_TIER_LABELS: Record<AchievementTier, string> = {
  bronze: 'Đồng',
  silver: 'Bạc',
  gold: 'Vàng',
  platinum: 'Kim cương',
};

export interface AchievementProgress {
  id: AchievementBadgeId;
  title: string;
  subtitle: string;
  description: string;
  category: AchievementCategory;
  tier: AchievementTier;
  unlocked: boolean;
  unlockedAt: string | null;
  currentValue: number;
  targetValue: number;
  progressPercent: number;
  progressLabel: string;
  requirementText: string;
  tipText: string;
}

export interface StudentLeaderboardRankInfo {
  bestRank: number | null;
  totalEntries: number;
  bestEntry: (LeaderboardEntry & { rank: number }) | null;
}

export interface AchievementSummary {
  badges: AchievementProgress[];
  unlockedBadges: AchievementProgress[];
  lockedBadges: AchievementProgress[];
  unlockedCount: number;
  totalCount: number;
  completionPercent: number;
  bestLeaderboardRank: number | null;
  totalLeaderboardEntries: number;
  nextMilestone: AchievementProgress | null;
  featuredDashboardBadges: AchievementProgress[];
  tierCounts: Record<AchievementTier, { unlocked: number; total: number }>;
  categoryCounts: Record<AchievementCategory, { unlocked: number; total: number }>;
}

export interface EvaluateAchievementsInput {
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  leaderboardEntries: LeaderboardEntry[];
  allowedSubjects: CourseSubject[];
  selectedSubject: CourseSubject;
  now?: Date;
}

/**
 * Computes the current student's best rank on the live HKICO Arena leaderboard,
 * matching LeaderboardView's default app-participant ranking and including any
 * local attempts not yet reflected in the cloud snapshot.
 */
export function computeStudentLeaderboardRank(
  leaderboardEntries: LeaderboardEntry[],
  attempts: ExamAttempt[],
  filterSubject: CourseSubject | 'all'
): StudentLeaderboardRankInfo {
  const existingIds = new Set(leaderboardEntries.map((entry) => entry.id));
  const unsyncedAttempts = attempts.filter(
    (att) => typeof att.examId === 'number' && !existingIds.has(att.id)
  );

  const ranked = mergeAndRankLeaderboard(
    leaderboardEntries,
    unsyncedAttempts,
    'all',
    {
      onlyAppParticipants: true,
      filterSubject,
    }
  );

  const bestEntry = ranked.find((row) => row.isCurrentUser) ?? null;

  return {
    bestRank: bestEntry ? bestEntry.rank : null,
    totalEntries: ranked.length,
    bestEntry,
  };
}

function sortAttemptsChronologically(attempts: ExamAttempt[]): ExamAttempt[] {
  return [...attempts].sort(
    (a, b) =>
      new Date(a.completedAt).getTime() - new Date(b.completedAt).getTime()
  );
}

function findNthAttemptDate(
  chronologicalAttempts: ExamAttempt[],
  nth: number
): string | null {
  if (chronologicalAttempts.length < nth || nth <= 0) return null;
  return chronologicalAttempts[nth - 1]?.completedAt ?? null;
}

function clampPercent(value: number, target: number): number {
  if (target <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round((value / target) * 100)));
}

function computeBestHistoricalStreak(attempts: ExamAttempt[], now: Date): {
  currentStreak: number;
  bestStreak: number;
  reached3At: string | null;
  reached7At: string | null;
} {
  const currentStreak = calculateStudyStreak(attempts, now);
  if (attempts.length === 0) {
    return {
      currentStreak: 0,
      bestStreak: 0,
      reached3At: null,
      reached7At: null,
    };
  }

  const chronological = sortAttemptsChronologically(attempts);
  const uniqueDays: Array<{ dayKey: string; completedAt: string; dayMs: number }> = [];
  const seen = new Set<string>();

  for (const att of chronological) {
    const dt = new Date(att.completedAt);
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const d = String(dt.getDate()).padStart(2, '0');
    const key = `${y}-${m}-${d}`;
    if (!seen.has(key)) {
      seen.add(key);
      uniqueDays.push({
        dayKey: key,
        completedAt: att.completedAt,
        dayMs: new Date(y, dt.getMonth(), dt.getDate()).getTime(),
      });
    }
  }

  let run = 0;
  let best = 0;
  let reached3At: string | null = null;
  let reached7At: string | null = null;
  const ONE_DAY_MS = 24 * 60 * 60 * 1000;

  for (let i = 0; i < uniqueDays.length; i += 1) {
    if (i === 0) {
      run = 1;
    } else {
      const diffDays = Math.round(
        (uniqueDays[i].dayMs - uniqueDays[i - 1].dayMs) / ONE_DAY_MS
      );
      run = diffDays === 1 ? run + 1 : 1;
    }
    if (run > best) best = run;
    if (run >= 3 && !reached3At) reached3At = uniqueDays[i].completedAt;
    if (run >= 7 && !reached7At) reached7At = uniqueDays[i].completedAt;
  }

  return {
    currentStreak,
    bestStreak: Math.max(best, currentStreak),
    reached3At,
    reached7At,
  };
}

export function evaluateStudentAchievements(
  input: EvaluateAchievementsInput
): AchievementSummary {
  const {
    attempts,
    exams,
    leaderboardEntries,
    allowedSubjects,
    selectedSubject,
    now = new Date(),
  } = input;

  const chronological = sortAttemptsChronologically(attempts);
  const totalCompleted = chronological.length;

  // Unique official exams completed in the active subject (or across allowed subjects)
  const activeSubjectExams = exams.filter((e) => e.subject === selectedSubject);
  const targetUniqueExams = Math.max(1, activeSubjectExams.length || 9);
  const subjectChronological = sortAttemptsChronologically(
    filterAttemptsBySubject(attempts, selectedSubject)
  );
  const uniqueSubjectExamIds = new Set<number>();
  let courseExplorerAt: string | null = null;
  for (const att of subjectChronological) {
    if (typeof att.examId === 'number') {
      uniqueSubjectExamIds.add(att.examId);
      if (uniqueSubjectExamIds.size >= targetUniqueExams && !courseExplorerAt) {
        courseExplorerAt = att.completedAt;
      }
    }
  }
  const uniqueSubjectExamsCount = uniqueSubjectExamIds.size;

  // Timed mock exams completed
  const mockAttempts = chronological.filter((a) => a.mode === 'mock');
  const mockCount = mockAttempts.length;

  // Score ratios across official numeric exams
  const officialAttempts = chronological.filter(
    (a) => typeof a.examId === 'number' && a.score.maxScore > 0
  );
  let bestScoreRatioPercent = 0;
  let goldStandardAt: string | null = null;
  let perfectScoreAt: string | null = null;

  for (const att of officialAttempts) {
    const ratioPct = Math.round((att.score.finalScore / att.score.maxScore) * 100);
    if (ratioPct > bestScoreRatioPercent) {
      bestScoreRatioPercent = ratioPct;
    }
    if (ratioPct >= 85 && !goldStandardAt) {
      goldStandardAt = att.completedAt;
    }
    if (
      (att.score.finalScore >= att.score.maxScore ||
        (att.score.totalQuestions > 0 &&
          att.score.correctCount === att.score.totalQuestions)) &&
      !perfectScoreAt
    ) {
      perfectScoreAt = att.completedAt;
    }
  }

  // Cumulative correct answers
  let totalCorrectAnswers = 0;
  let questionCenturyAt: string | null = null;
  for (const att of chronological) {
    totalCorrectAnswers += Math.max(0, att.score.correctCount);
    if (totalCorrectAnswers >= 100 && !questionCenturyAt) {
      questionCenturyAt = att.completedAt;
    }
  }

  // Study streak (current & historical best so earned streak badges stay unlocked)
  const streakInfo = computeBestHistoricalStreak(attempts, now);

  // Leaderboard rank (strictly scoped for single-course students)
  const rankFilterSubject: CourseSubject | 'all' =
    allowedSubjects.length === 1 ? allowedSubjects[0] : 'all';
  const rankInfo = computeStudentLeaderboardRank(
    leaderboardEntries,
    attempts,
    rankFilterSubject
  );
  const bestRank = rankInfo.bestRank;
  const top10Unlocked = bestRank !== null && bestRank <= 10;
  const top3Unlocked = bestRank !== null && bestRank <= 3;

  // Also ensure single-course subject check on leaderboard entry
  const rankUnlockedAt = rankInfo.bestEntry?.completedAt ?? null;
  const top10ProgressPct =
    bestRank === null
      ? 0
      : bestRank <= 10
      ? 100
      : Math.max(15, Math.min(90, Math.round((10 / bestRank) * 100)));
  const top3ProgressPct =
    bestRank === null
      ? 0
      : bestRank <= 3
      ? 100
      : Math.max(15, Math.min(90, Math.round((3 / bestRank) * 100)));

  const badges: AchievementProgress[] = [
    {
      id: 'first_exam',
      title: 'Khởi đầu hành trình',
      subtitle: 'Bài thi đầu tiên',
      description: 'Hoàn thành bài thi hoặc lượt luyện tập đầu tiên trên HKICO Arena.',
      category: 'practice',
      tier: 'bronze',
      unlocked: totalCompleted >= 1,
      unlockedAt: findNthAttemptDate(chronological, 1),
      currentValue: Math.min(totalCompleted, 1),
      targetValue: 1,
      progressPercent: clampPercent(totalCompleted, 1),
      progressLabel: `${Math.min(totalCompleted, 1)}/1 bài`,
      requirementText: 'Hoàn thành ít nhất 1 bài thi',
      tipText: 'Chọn bất kỳ đề Vòng loại hoặc Chung kết để khởi động ngay hôm nay.',
    },
    {
      id: 'five_exams',
      title: 'Chiến binh bền bỉ',
      subtitle: '5 lượt hoàn thành',
      description: 'Tích lũy kinh nghiệm qua 5 lượt hoàn thành đề thi hoặc luyện chuyên đề.',
      category: 'practice',
      tier: 'silver',
      unlocked: totalCompleted >= 5,
      unlockedAt: findNthAttemptDate(chronological, 5),
      currentValue: Math.min(totalCompleted, 5),
      targetValue: 5,
      progressPercent: clampPercent(totalCompleted, 5),
      progressLabel: `${Math.min(totalCompleted, 5)}/5 bài`,
      requirementText: 'Hoàn thành 5 bài thi hoặc lượt ôn tập',
      tipText: 'Kết hợp thi thử áp lực và ôn lại các đề đã sai để nâng điểm ổn định.',
    },
    {
      id: 'ten_exams',
      title: 'Cột mốc 10 đề thi',
      subtitle: '10 bài thi hoàn thành',
      description: 'Hoàn thành xuất sắc 10 lượt thi trên hệ thống — minh chứng cho sự rèn luyện nghiêm túc.',
      category: 'practice',
      tier: 'gold',
      unlocked: totalCompleted >= 10,
      unlockedAt: findNthAttemptDate(chronological, 10),
      currentValue: Math.min(totalCompleted, 10),
      targetValue: 10,
      progressPercent: clampPercent(totalCompleted, 10),
      progressLabel: `${Math.min(totalCompleted, 10)}/10 bài`,
      requirementText: 'Hoàn thành 10 bài thi trên hệ thống',
      tipText: 'Mỗi lượt thi thử hoặc làm lại đề để cải thiện kỷ lục đều được tính vào cột mốc này.',
    },
    {
      id: 'course_explorer',
      title: 'Chinh phục trọn bộ đề',
      subtitle: `${targetUniqueExams}/${targetUniqueExams} đề chuẩn`,
      description: `Thử sức toàn bộ ${targetUniqueExams} đề thi chính thức trong khóa học hiện tại.`,
      category: 'practice',
      tier: 'platinum',
      unlocked: uniqueSubjectExamsCount >= targetUniqueExams,
      unlockedAt: courseExplorerAt,
      currentValue: Math.min(uniqueSubjectExamsCount, targetUniqueExams),
      targetValue: targetUniqueExams,
      progressPercent: clampPercent(uniqueSubjectExamsCount, targetUniqueExams),
      progressLabel: `${Math.min(uniqueSubjectExamsCount, targetUniqueExams)}/${targetUniqueExams} đề`,
      requirementText: `Hoàn thành đủ ${targetUniqueExams} đề khác nhau của môn học`,
      tipText: 'Trải nghiệm đầy đủ cả đề Vòng loại QG lẫn Chung kết QG để làm chủ mọi dạng bài.',
    },
    {
      id: 'mock_master',
      title: 'Bản lĩnh phòng thi',
      subtitle: '3 lượt thi thử tính giờ',
      description: 'Hoàn thành 3 lượt Thi thử áp lực thời gian thực theo đúng chuẩn thi HKICO.',
      category: 'excellence',
      tier: 'silver',
      unlocked: mockCount >= 3,
      unlockedAt: findNthAttemptDate(mockAttempts, 3),
      currentValue: Math.min(mockCount, 3),
      targetValue: 3,
      progressPercent: clampPercent(mockCount, 3),
      progressLabel: `${Math.min(mockCount, 3)}/3 lượt thi thử`,
      requirementText: 'Hoàn thành 3 lượt ở chế độ Thi thử áp lực',
      tipText: 'Luyện tốc độ đọc đề và chiến thuật bỏ qua câu chưa chắc chắn để tránh trừ -1 điểm.',
    },
    {
      id: 'gold_standard',
      title: 'Chuẩn Huy chương Vàng',
      subtitle: 'Đạt từ 85% điểm tối đa',
      description: 'Chạm mốc ≥ 85% tổng điểm tối đa trong một đề thi HKICO chính thức.',
      category: 'excellence',
      tier: 'gold',
      unlocked: Boolean(goldStandardAt),
      unlockedAt: goldStandardAt,
      currentValue: Math.min(bestScoreRatioPercent, 85),
      targetValue: 85,
      progressPercent: clampPercent(bestScoreRatioPercent, 85),
      progressLabel:
        bestScoreRatioPercent >= 85
          ? `Kỷ lục ${bestScoreRatioPercent}%`
          : `Cao nhất ${bestScoreRatioPercent}%/85%`,
      requirementText: 'Đạt tối thiểu 85% tổng điểm trong 1 đề chuẩn',
      tipText: 'Ưu tiên giải chắc các câu cơ bản và kiểm tra kỹ điều kiện biên trước khi nộp bài.',
    },
    {
      id: 'perfect_score',
      title: 'Tuyệt đối 100%',
      subtitle: 'Perfect Scorer HKICO',
      description: 'Hoàn thành một đề thi chính thức với số điểm tuyệt đối 100% không sai câu nào.',
      category: 'excellence',
      tier: 'platinum',
      unlocked: Boolean(perfectScoreAt),
      unlockedAt: perfectScoreAt,
      currentValue: Math.min(bestScoreRatioPercent, 100),
      targetValue: 100,
      progressPercent: clampPercent(bestScoreRatioPercent, 100),
      progressLabel: perfectScoreAt
        ? '100% Tuyệt đối'
        : `Cao nhất ${bestScoreRatioPercent}%/100%`,
      requirementText: 'Đạt điểm tối đa 100% trong 1 đề thi chính thức',
      tipText: 'Rà soát kỹ từng khối lệnh, biến đếm và hình vẽ trước khi xác nhận đáp án.',
    },
    {
      id: 'top_10_leaderboard',
      title: 'Top 10 Bảng xếp hạng',
      subtitle: 'Ghi danh Top 10',
      description: 'Lọt vào Top 10 thí sinh dẫn đầu trên Bảng xếp hạng HKICO Arena.',
      category: 'ranking',
      tier: 'gold',
      unlocked: top10Unlocked,
      unlockedAt: top10Unlocked ? rankUnlockedAt : null,
      currentValue: top10Unlocked ? 1 : 0,
      targetValue: 1,
      progressPercent: top10ProgressPct,
      progressLabel:
        bestRank !== null
          ? top10Unlocked
            ? `Đang hạng #${bestRank}`
            : `Hạng hiện tại #${bestRank} (mục tiêu ≤ #10)`
          : 'Chưa xếp hạng',
      requirementText: 'Đạt thứ hạng từ #1 đến #10 trên Bảng xếp hạng',
      tipText: 'Thứ hạng xét theo tỷ lệ điểm số cao nhất và thời gian làm bài nhanh hơn.',
    },
    {
      id: 'top_3_podium',
      title: 'Bục vinh quang Top 3',
      subtitle: 'Dẫn đầu Bảng xếp hạng',
      description: 'Xuất sắc góp mặt trong Top 3 thí sinh có thành tích ấn tượng nhất trên Bảng xếp hạng.',
      category: 'ranking',
      tier: 'platinum',
      unlocked: top3Unlocked,
      unlockedAt: top3Unlocked ? rankUnlockedAt : null,
      currentValue: top3Unlocked ? 1 : 0,
      targetValue: 1,
      progressPercent: top3ProgressPct,
      progressLabel:
        bestRank !== null
          ? top3Unlocked
            ? `Đang hạng #${bestRank}`
            : `Hạng hiện tại #${bestRank} (mục tiêu ≤ #3)`
          : 'Chưa xếp hạng',
      requirementText: 'Đạt thứ hạng #1, #2 hoặc #3 trên Bảng xếp hạng',
      tipText: 'Chinh phục tỷ lệ điểm trên 90% cùng tốc độ xử lý đề nhanh để bứt phá lên Top 3.',
    },
    {
      id: 'streak_3_days',
      title: 'Chuỗi 3 ngày liên tiếp',
      subtitle: 'Thói quen ôn luyện',
      description: 'Duy trì nhịp độ ôn thi HKICO đều đặn trong 3 ngày liên tiếp.',
      category: 'consistency',
      tier: 'bronze',
      unlocked: streakInfo.bestStreak >= 3,
      unlockedAt: streakInfo.reached3At,
      currentValue: Math.min(streakInfo.bestStreak, 3),
      targetValue: 3,
      progressPercent: clampPercent(streakInfo.bestStreak, 3),
      progressLabel: `${Math.min(streakInfo.bestStreak, 3)}/3 ngày`,
      requirementText: 'Luyện tập ít nhất 3 ngày liên tiếp',
      tipText: 'Bật nhắc nhở học tập hằng ngày để giữ vững mạch ôn tập không bị gián đoạn.',
    },
    {
      id: 'streak_7_days',
      title: 'Bền bỉ 7 ngày vàng',
      subtitle: 'Trọn tuần kỷ luật',
      description: 'Kiên trì luyện tập 7 ngày liên tiếp — bí quyết vàng của thí sinh đạt Huy chương.',
      category: 'consistency',
      tier: 'gold',
      unlocked: streakInfo.bestStreak >= 7,
      unlockedAt: streakInfo.reached7At,
      currentValue: Math.min(streakInfo.bestStreak, 7),
      targetValue: 7,
      progressPercent: clampPercent(streakInfo.bestStreak, 7),
      progressLabel: `${Math.min(streakInfo.bestStreak, 7)}/7 ngày`,
      requirementText: 'Luyện tập liên tiếp đủ 7 ngày',
      tipText: 'Chỉ cần dành 15 phút mỗi ngày làm 1 đề ngắn hoặc luyện chuyên đề yếu là đủ duy trì chuỗi.',
    },
    {
      id: 'question_century',
      title: '100 câu hỏi chuẩn xác',
      subtitle: 'Tích lũy 100 câu đúng',
      description: 'Trả lời chính xác tích lũy từ 100 câu hỏi lập trình HKICO trở lên.',
      category: 'consistency',
      tier: 'silver',
      unlocked: totalCorrectAnswers >= 100,
      unlockedAt: questionCenturyAt,
      currentValue: Math.min(totalCorrectAnswers, 100),
      targetValue: 100,
      progressPercent: clampPercent(totalCorrectAnswers, 100),
      progressLabel: `${Math.min(totalCorrectAnswers, 100)}/100 câu đúng`,
      requirementText: 'Trả lời đúng tích lũy 100 câu hỏi',
      tipText: 'Mỗi câu đúng trong cả Thi thử, Ôn tập và Luyện điểm yếu đều được cộng dồn.',
    },
  ];

  const unlockedBadges = badges.filter((b) => b.unlocked);
  const lockedBadges = badges.filter((b) => !b.unlocked);

  // Pick the closest locked milestone (highest progress %, preferring signature goals on tie)
  const signaturePriority: Record<AchievementBadgeId, number> = {
    first_exam: 1,
    ten_exams: 2,
    top_10_leaderboard: 3,
    gold_standard: 4,
    five_exams: 5,
    streak_3_days: 6,
    mock_master: 7,
    question_century: 8,
    course_explorer: 9,
    streak_7_days: 10,
    top_3_podium: 11,
    perfect_score: 12,
  };

  const nextMilestone =
    lockedBadges.length > 0
      ? [...lockedBadges].sort((a, b) => {
          if (b.progressPercent !== a.progressPercent) {
            return b.progressPercent - a.progressPercent;
          }
          return signaturePriority[a.id] - signaturePriority[b.id];
        })[0]
      : null;

  // Featured badges for the compact Dashboard showcase (6 slots):
  // Always include unlocked badges first, and ensure 'ten_exams' & 'top_10_leaderboard' appear visibly
  const mustShowIds: AchievementBadgeId[] = ['ten_exams', 'top_10_leaderboard'];
  const featuredList: AchievementProgress[] = [];
  const added = new Set<AchievementBadgeId>();

  for (const badge of unlockedBadges) {
    if (featuredList.length < 4) {
      featuredList.push(badge);
      added.add(badge.id);
    }
  }
  for (const mustId of mustShowIds) {
    if (!added.has(mustId)) {
      const found = badges.find((b) => b.id === mustId);
      if (found) {
        featuredList.push(found);
        added.add(mustId);
      }
    }
  }
  for (const badge of [...unlockedBadges, ...lockedBadges]) {
    if (featuredList.length >= 6) break;
    if (!added.has(badge.id)) {
      featuredList.push(badge);
      added.add(badge.id);
    }
  }

  const tierCounts: Record<AchievementTier, { unlocked: number; total: number }> = {
    bronze: { unlocked: 0, total: 0 },
    silver: { unlocked: 0, total: 0 },
    gold: { unlocked: 0, total: 0 },
    platinum: { unlocked: 0, total: 0 },
  };
  const categoryCounts: Record<
    AchievementCategory,
    { unlocked: number; total: number }
  > = {
    practice: { unlocked: 0, total: 0 },
    excellence: { unlocked: 0, total: 0 },
    ranking: { unlocked: 0, total: 0 },
    consistency: { unlocked: 0, total: 0 },
  };

  for (const badge of badges) {
    tierCounts[badge.tier].total += 1;
    categoryCounts[badge.category].total += 1;
    if (badge.unlocked) {
      tierCounts[badge.tier].unlocked += 1;
      categoryCounts[badge.category].unlocked += 1;
    }
  }

  // Keep reference to getSubjectByExamId clean in case callers inspect subject
  void getSubjectByExamId;

  return {
    badges,
    unlockedBadges,
    lockedBadges,
    unlockedCount: unlockedBadges.length,
    totalCount: badges.length,
    completionPercent: clampPercent(unlockedBadges.length, badges.length),
    bestLeaderboardRank: bestRank,
    totalLeaderboardEntries: rankInfo.totalEntries,
    nextMilestone,
    featuredDashboardBadges: featuredList.slice(0, 6),
    tierCounts,
    categoryCounts,
  };
}
