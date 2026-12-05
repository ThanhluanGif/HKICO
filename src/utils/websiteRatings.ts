import {
  RatingAutoReplyTemplates,
  StarRatingValue,
  TrafficVisitorRole,
  WebsiteRatingRecord,
  WebsiteRatingSummary,
} from '../types/exam';

export const DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION =
  'Vì sao bạn đánh giá như vậy? Hãy chia sẻ chi tiết điều khiến bạn chưa hài lòng để Superadmin hỗ trợ và phục vụ bạn tận tâm hơn nhé!';

export const DEFAULT_RATING_AUTO_REPLIES: RatingAutoReplyTemplates = {
  1: 'Superadmin HKICO Arena chân thành xin lỗi vì trải nghiệm 1★ chưa làm bạn hài lòng! Vì sao bạn đánh giá 1★ như vậy? Xin hãy nhắn lại lý do (lỗi đăng nhập, đề thi, tốc độ hay giao diện) để đội ngũ hỗ trợ tận tâm khắc phục ngay cho bạn. Cảm ơn mọi học sinh và giáo viên đã luôn đồng hành và góp ý thẳng thắn cùng hệ thống!',
  2: 'Cảm ơn bạn đã góp ý 2★ cho HKICO Arena! Vì sao bạn đánh giá 2★ như vậy? Bạn đang gặp khó khăn ở điểm nào trong lúc ôn luyện hay giảng dạy? Hãy chia sẻ để Superadmin lắng nghe, cải thiện và phục vụ bạn tận tâm hơn nữa. Trân trọng cảm ơn mọi học sinh và quý thầy cô giáo đã đồng hành cùng hệ thống!',
  3: 'Cảm ơn bạn đã dành thời gian đánh giá 3★ cho HKICO Arena! Hệ thống rất trân trọng sự đồng hành của mọi học sinh và quý thầy cô giáo. Nếu có tính năng hay nội dung nào cần hoàn thiện thêm để đạt 5★ trong lần tới, bạn hãy nhắn góp ý cho chúng mình nhé — đội ngũ luôn sẵn sàng phục vụ tận tâm!',
  4: 'Tuyệt vời! Xin cảm ơn bạn đã tin tưởng và đánh giá 4★ cho HKICO Arena. Sự nỗ lực của các bạn học sinh cùng tâm huyết của quý thầy cô giáo chính là động lực để hệ thống phục vụ ngày càng chu đáo hơn. Chúc bạn ôn thi thật hiệu quả và bứt phá huy chương!',
  5: 'Xin gửi lời cảm ơn chân thành nhất vì đánh giá 5★ tuyệt đối của bạn dành cho HKICO Arena! Sự yêu mến và đồng hành của mọi học sinh cùng quý thầy cô giáo là niềm tự hào lớn nhất giúp chúng mình tiếp tục phục vụ tận tâm và phát triển hệ thống ngày một tốt hơn. Chúc bạn chinh phục đỉnh cao HKICO!',
};

export const STAR_RATING_LABELS: Record<
  StarRatingValue,
  { title: string; subtitle: string; badgeClass: string }
> = {
  1: {
    title: '1 sao · Rất chưa hài lòng',
    subtitle: 'Superadmin sẽ hỏi thăm ngay để hỗ trợ tận tâm',
    badgeClass: 'bg-rose-100 text-rose-800 border-rose-200',
  },
  2: {
    title: '2 sao · Cần cải thiện thêm',
    subtitle: 'Superadmin sẽ hỏi thăm lý do để phục vụ tốt hơn',
    badgeClass: 'bg-orange-100 text-orange-800 border-orange-200',
  },
  3: {
    title: '3 sao · Khá ổn',
    subtitle: 'Ghi nhận góp ý để nâng chất lượng lên 5 sao',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  4: {
    title: '4 sao · Hài lòng',
    subtitle: 'Cảm ơn đã đồng hành cùng HKICO Arena',
    badgeClass: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  5: {
    title: '5 sao · Tuyệt vời!',
    subtitle: 'Tri ân học sinh & giáo viên luôn đồng hành',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
};

export const LOW_RATING_QUICK_REASONS: readonly string[] = [
  'Khó đăng nhập / Lỗi tài khoản',
  'Đề thi hoặc lời giải chưa rõ',
  'Giao diện khó thao tác trên điện thoại',
  'Tốc độ tải trang hơi chậm',
  'Cần thêm hướng dẫn cho học sinh / giáo viên',
];

export function normalizeStarRating(raw: unknown): StarRatingValue | null {
  const num = Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 5) return null;
  return num as StarRatingValue;
}

export function isLowRatingCareNeeded(stars: StarRatingValue): boolean {
  return stars < 3;
}

export function sanitizeRatingAutoReplyTemplates(raw: unknown): RatingAutoReplyTemplates {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<string, unknown>>;
  const next: RatingAutoReplyTemplates = { ...DEFAULT_RATING_AUTO_REPLIES };
  ([1, 2, 3, 4, 5] as const).forEach((star) => {
    const val = obj[String(star)] ?? obj[star];
    if (typeof val === 'string' && val.trim().length >= 5) {
      next[star] = val.trim().slice(0, 600);
    }
  });
  return next;
}

export function formatRoleLabelVi(role: TrafficVisitorRole): string {
  switch (role) {
    case 'superadmin':
      return 'Superadmin';
    case 'teacher':
      return 'Giáo viên';
    case 'student':
      return 'Học sinh';
    default:
      return 'Khách trải nghiệm';
  }
}

export function resolveAutoReplyMessage(params: {
  stars: StarRatingValue;
  templates?: Partial<RatingAutoReplyTemplates> | null;
  userName?: string;
  userRole?: TrafficVisitorRole;
}): {
  message: string;
  requiresFollowUp: boolean;
  followUpQuestion: string;
} {
  const templates = sanitizeRatingAutoReplyTemplates(params.templates);
  const rawTemplate = templates[params.stars] || DEFAULT_RATING_AUTO_REPLIES[params.stars];
  const safeName = (params.userName ?? '').trim();
  const roleLabel = formatRoleLabelVi(params.userRole ?? 'guest');

  const greetingPrefix = safeName
    ? `Thân gửi ${roleLabel.toLowerCase()} ${safeName}: `
    : '';
  const message = rawTemplate
    .replace(/\{name\}/gi, safeName || roleLabel)
    .replace(/\{role\}/gi, roleLabel);

  const finalMessage =
    safeName && !rawTemplate.includes('{name}') && !message.startsWith('Thân gửi ')
      ? `${greetingPrefix}${message}`
      : message;

  const requiresFollowUp = isLowRatingCareNeeded(params.stars);
  return {
    message: finalMessage,
    requiresFollowUp,
    followUpQuestion: requiresFollowUp ? DEFAULT_LOW_RATING_FOLLOW_UP_QUESTION : '',
  };
}

export function computeWebsiteRatingSummary(
  ratings: readonly WebsiteRatingRecord[]
): WebsiteRatingSummary {
  const distribution: Record<StarRatingValue, number> = {
    1: 0,
    2: 0,
    3: 0,
    4: 0,
    5: 0,
  };

  let sum = 0;
  let lowRatingCount = 0;
  let followUpAnsweredCount = 0;
  let superadminRepliedCount = 0;

  for (const r of ratings) {
    const s = normalizeStarRating(r.stars);
    if (!s) continue;
    distribution[s] += 1;
    sum += s;
    if (s < 3) lowRatingCount += 1;
    if (r.followUpAnswer && r.followUpAnswer.trim().length > 0) followUpAnsweredCount += 1;
    if (r.superadminReply && r.superadminReply.trim().length > 0) superadminRepliedCount += 1;
  }

  const totalCount =
    distribution[1] + distribution[2] + distribution[3] + distribution[4] + distribution[5];
  const averageStars = totalCount > 0 ? Math.round((sum / totalCount) * 10) / 10 : 0;

  return {
    totalCount,
    averageStars,
    lowRatingCount,
    followUpAnsweredCount,
    superadminRepliedCount,
    distribution,
  };
}

// ─── Smart Usage-Based & Periodic Re-Rating Prompt Algorithm ──────────────────

export interface SmartRatingPromptState {
  firstSeenAtMs: number;
  activeSecondsTotal: number;
  activeSecondsSinceLastRating: number;
  examsCompletedAtLastRating: number;
  lastRatedAtMs: number | null;
  lastRatedStars: StarRatingValue | null;
  ratingCount: number;
  lastDismissedAtMs: number | null;
  dismissCountInCycle: number;
}

export interface SmartRatingPromptDecision {
  shouldPrompt: boolean;
  reason: 'first_usage_milestone' | 'first_exam_milestone' | 'periodic_recheck' | 'none';
  cycleNumber: number;
  daysSinceLastRating: number | null;
  previousStars: StarRatingValue | null;
  headlineVi: string;
  subtitleVi: string;
}

export const SMART_RATING_THRESHOLDS = {
  /** Minimum active dwell in current session before any auto-prompt (prevents arrival popups) */
  MIN_SESSION_DWELL_SEC: 45,
  /** First-time rating triggers after 3 minutes of active learning */
  FIRST_PROMPT_ACTIVE_SEC: 180,
  /** Or right after completing >= 1 exam/practice with at least 45s dwell */
  FIRST_PROMPT_MIN_EXAMS: 1,
  /** Standard periodic re-evaluation cycle after a 4★-5★ rating */
  RECHECK_CYCLE_DAYS_SATISFIED: 14,
  /** Faster follow-up re-evaluation cycle after a <= 3★ rating to check improvement */
  RECHECK_CYCLE_DAYS_FOLLOWUP: 7,
  /** Minimum new active usage in the new cycle before re-prompting */
  RECHECK_MIN_NEW_ACTIVE_SEC: 120,
  /** Snooze duration after 1st dismiss ("Nhắc sau 3 ngày") */
  SNOOZE_FIRST_DAYS: 3,
  /** Snooze duration after >= 2 dismisses in the same cycle */
  SNOOZE_REPEAT_DAYS: 7,
} as const;

const DAY_MS = 24 * 60 * 60 * 1000;

export function createDefaultSmartRatingState(nowMs: number = Date.now()): SmartRatingPromptState {
  return {
    firstSeenAtMs: nowMs,
    activeSecondsTotal: 0,
    activeSecondsSinceLastRating: 0,
    examsCompletedAtLastRating: 0,
    lastRatedAtMs: null,
    lastRatedStars: null,
    ratingCount: 0,
    lastDismissedAtMs: null,
    dismissCountInCycle: 0,
  };
}

export function loadSmartRatingState(accountKey: string, nowMs: number = Date.now()): SmartRatingPromptState {
  const storageKey = `sttl_smart_rating_v1_${accountKey || 'guest'}`;
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return createDefaultSmartRatingState(nowMs);
    const parsed = JSON.parse(raw) as Partial<SmartRatingPromptState>;
    const base = createDefaultSmartRatingState(nowMs);
    return {
      firstSeenAtMs: typeof parsed.firstSeenAtMs === 'number' && Number.isFinite(parsed.firstSeenAtMs) ? parsed.firstSeenAtMs : base.firstSeenAtMs,
      activeSecondsTotal: typeof parsed.activeSecondsTotal === 'number' && parsed.activeSecondsTotal >= 0 ? parsed.activeSecondsTotal : 0,
      activeSecondsSinceLastRating: typeof parsed.activeSecondsSinceLastRating === 'number' && parsed.activeSecondsSinceLastRating >= 0 ? parsed.activeSecondsSinceLastRating : 0,
      examsCompletedAtLastRating: typeof parsed.examsCompletedAtLastRating === 'number' && parsed.examsCompletedAtLastRating >= 0 ? parsed.examsCompletedAtLastRating : 0,
      lastRatedAtMs: typeof parsed.lastRatedAtMs === 'number' && Number.isFinite(parsed.lastRatedAtMs) ? parsed.lastRatedAtMs : null,
      lastRatedStars: normalizeStarRating(parsed.lastRatedStars),
      ratingCount: typeof parsed.ratingCount === 'number' && parsed.ratingCount >= 0 ? parsed.ratingCount : 0,
      lastDismissedAtMs: typeof parsed.lastDismissedAtMs === 'number' && Number.isFinite(parsed.lastDismissedAtMs) ? parsed.lastDismissedAtMs : null,
      dismissCountInCycle: typeof parsed.dismissCountInCycle === 'number' && parsed.dismissCountInCycle >= 0 ? parsed.dismissCountInCycle : 0,
    };
  } catch {
    return createDefaultSmartRatingState(nowMs);
  }
}

export function saveSmartRatingState(accountKey: string, state: SmartRatingPromptState): void {
  const storageKey = `sttl_smart_rating_v1_${accountKey || 'guest'}`;
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Evaluates whether the website satisfaction rating modal should automatically appear
 * based on active usage milestones and periodic re-evaluation cycles.
 */
export function evaluateSmartRatingPrompt(params: {
  state: SmartRatingPromptState;
  nowMs: number;
  sessionDwellSec: number;
  completedExamsCount: number;
  userRole: TrafficVisitorRole;
  isBusyOrInExam: boolean;
}): SmartRatingPromptDecision {
  const { state, nowMs, sessionDwellSec, completedExamsCount, userRole, isBusyOrInExam } = params;
  const noPrompt: SmartRatingPromptDecision = {
    shouldPrompt: false,
    reason: 'none',
    cycleNumber: state.ratingCount + 1,
    daysSinceLastRating:
      state.lastRatedAtMs !== null ? Math.max(0, Math.floor((nowMs - state.lastRatedAtMs) / DAY_MS)) : null,
    previousStars: state.lastRatedStars,
    headlineVi: '',
    subtitleVi: '',
  };

  if (isBusyOrInExam || userRole === 'superadmin') return noPrompt;
  if (sessionDwellSec < SMART_RATING_THRESHOLDS.MIN_SESSION_DWELL_SEC) return noPrompt;

  // Respect snooze cooldown if the user recently dismissed the prompt
  if (state.lastDismissedAtMs !== null) {
    const snoozeDays =
      state.dismissCountInCycle >= 2
        ? SMART_RATING_THRESHOLDS.SNOOZE_REPEAT_DAYS
        : SMART_RATING_THRESHOLDS.SNOOZE_FIRST_DAYS;
    if (nowMs - state.lastDismissedAtMs < snoozeDays * DAY_MS) {
      return noPrompt;
    }
  }

  // Case A: Never rated before → trigger after real learning engagement
  if (state.lastRatedAtMs === null || state.ratingCount === 0) {
    if (completedExamsCount >= SMART_RATING_THRESHOLDS.FIRST_PROMPT_MIN_EXAMS) {
      return {
        shouldPrompt: true,
        reason: 'first_exam_milestone',
        cycleNumber: 1,
        daysSinceLastRating: null,
        previousStars: null,
        headlineVi: 'Chúc mừng bạn đã hoàn thành bài luyện tập đầu tiên!',
        subtitleVi:
          'Hãy dành 10 giây đánh giá 1–5 sao để SteamLab TL nâng cấp đề thi & trải nghiệm học tập tốt hơn cho bạn nhé.',
      };
    }

    if (state.activeSecondsTotal >= SMART_RATING_THRESHOLDS.FIRST_PROMPT_ACTIVE_SEC) {
      const minutes = Math.max(3, Math.round(state.activeSecondsTotal / 60));
      return {
        shouldPrompt: true,
        reason: 'first_usage_milestone',
        cycleNumber: 1,
        daysSinceLastRating: null,
        previousStars: null,
        headlineVi: `Bạn đã trải nghiệm SteamLab TL được ${minutes} phút rồi!`,
        subtitleVi:
          'Cảm nhận ban đầu của bạn về giao diện, kho đề và linh vật 3D như thế nào? Chấm điểm 1–5 sao ngay nhé!',
      };
    }

    return noPrompt;
  }

  // Case B: Already rated before → periodic re-evaluation to track satisfaction changes
  const daysSince = Math.floor((nowMs - state.lastRatedAtMs) / DAY_MS);
  const requiredDays =
    state.lastRatedStars !== null && state.lastRatedStars <= 3
      ? SMART_RATING_THRESHOLDS.RECHECK_CYCLE_DAYS_FOLLOWUP
      : SMART_RATING_THRESHOLDS.RECHECK_CYCLE_DAYS_SATISFIED;

  if (daysSince < requiredDays) return noPrompt;

  const newExamsDone = Math.max(0, completedExamsCount - state.examsCompletedAtLastRating);
  const hasNewEngagement =
    state.activeSecondsSinceLastRating >= SMART_RATING_THRESHOLDS.RECHECK_MIN_NEW_ACTIVE_SEC ||
    newExamsDone >= 1;

  if (!hasNewEngagement) return noPrompt;

  const prevLabel = state.lastRatedStars ? `${state.lastRatedStars}★` : 'trước đó';
  return {
    shouldPrompt: true,
    reason: 'periodic_recheck',
    cycleNumber: state.ratingCount + 1,
    daysSinceLastRating: daysSince,
    previousStars: state.lastRatedStars,
    headlineVi: `Cập nhật cảm nhận định kỳ (Lần #${state.ratingCount + 1})`,
    subtitleVi: `Lần trước bạn đánh giá ${prevLabel} cách đây ${daysSince} ngày. Sau thời gian sử dụng gần đây, mức độ hài lòng của bạn đã thay đổi ra sao?`,
  };
}

export function markSmartRatingSubmitted(
  state: SmartRatingPromptState,
  stars: StarRatingValue,
  completedExamsCount: number,
  nowMs: number = Date.now()
): SmartRatingPromptState {
  return {
    ...state,
    lastRatedAtMs: nowMs,
    lastRatedStars: stars,
    ratingCount: state.ratingCount + 1,
    activeSecondsSinceLastRating: 0,
    examsCompletedAtLastRating: completedExamsCount,
    lastDismissedAtMs: null,
    dismissCountInCycle: 0,
  };
}

export function markSmartRatingSnoozed(
  state: SmartRatingPromptState,
  nowMs: number = Date.now()
): SmartRatingPromptState {
  return {
    ...state,
    lastDismissedAtMs: nowMs,
    dismissCountInCycle: state.dismissCountInCycle + 1,
  };
}

// ─── Satisfaction Trend & Repeat-Rater Analytics (Superadmin) ─────────────────

export interface RepeatRaterJourney {
  userKey: string;
  displayName: string;
  userRole: TrafficVisitorRole;
  totalRatings: number;
  firstStars: StarRatingValue;
  latestStars: StarRatingValue;
  deltaStars: number;
  latestAt: string;
  historyStars: StarRatingValue[];
}

export interface RatingSatisfactionTrendSummary {
  recent30dAvg: number;
  recent30dCount: number;
  previous30dAvg: number;
  previous30dCount: number;
  avgDelta: number | null;
  repeatRatersCount: number;
  improvedCount: number;
  steadyCount: number;
  declinedCount: number;
  repeatJourneys: RepeatRaterJourney[];
}

export function computeRatingSatisfactionTrends(
  ratings: readonly WebsiteRatingRecord[],
  nowMs: number = Date.now()
): RatingSatisfactionTrendSummary {
  const window30Start = nowMs - 30 * DAY_MS;
  const prev30Start = nowMs - 60 * DAY_MS;

  let recentSum = 0;
  let recentCount = 0;
  let prevSum = 0;
  let prevCount = 0;

  const groupedByUser = new Map<string, WebsiteRatingRecord[]>();

  for (const r of ratings) {
    const s = normalizeStarRating(r.stars);
    if (!s) continue;
    const ts = Date.parse(r.createdAt);
    if (Number.isFinite(ts)) {
      if (ts >= window30Start) {
        recentSum += s;
        recentCount += 1;
      } else if (ts >= prev30Start && ts < window30Start) {
        prevSum += s;
        prevCount += 1;
      }
    }

    const identity =
      (r.userCode || '').trim().toLowerCase() ||
      (r.userEmail || '').trim().toLowerCase() ||
      (r.userName || '').trim().toLowerCase();
    if (!identity || identity === 'khách trải nghiệm') continue;
    const list = groupedByUser.get(identity) ?? [];
    list.push(r);
    groupedByUser.set(identity, list);
  }

  const recent30dAvg = recentCount > 0 ? Math.round((recentSum / recentCount) * 10) / 10 : 0;
  const previous30dAvg = prevCount > 0 ? Math.round((prevSum / prevCount) * 10) / 10 : 0;
  const avgDelta =
    recentCount > 0 && prevCount > 0
      ? Math.round((recent30dAvg - previous30dAvg) * 10) / 10
      : null;

  const repeatJourneys: RepeatRaterJourney[] = [];
  let improvedCount = 0;
  let steadyCount = 0;
  let declinedCount = 0;

  for (const [userKey, userRatings] of groupedByUser.entries()) {
    if (userRatings.length < 2) continue;
    const sortedAsc = [...userRatings].sort(
      (a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0)
    );
    const first = sortedAsc[0];
    const latest = sortedAsc[sortedAsc.length - 1];
    const firstStars = normalizeStarRating(first.stars) ?? 3;
    const latestStars = normalizeStarRating(latest.stars) ?? 3;
    const deltaStars = latestStars - firstStars;
    if (deltaStars > 0) improvedCount += 1;
    else if (deltaStars < 0) declinedCount += 1;
    else steadyCount += 1;

    repeatJourneys.push({
      userKey,
      displayName: latest.userName || latest.userCode || latest.userEmail || userKey,
      userRole: latest.userRole,
      totalRatings: sortedAsc.length,
      firstStars,
      latestStars,
      deltaStars,
      latestAt: latest.createdAt,
      historyStars: sortedAsc.map((item) => normalizeStarRating(item.stars) ?? 3),
    });
  }

  repeatJourneys.sort((a, b) => (Date.parse(b.latestAt) || 0) - (Date.parse(a.latestAt) || 0));

  return {
    recent30dAvg,
    recent30dCount: recentCount,
    previous30dAvg,
    previous30dCount: prevCount,
    avgDelta,
    repeatRatersCount: repeatJourneys.length,
    improvedCount,
    steadyCount,
    declinedCount,
    repeatJourneys: repeatJourneys.slice(0, 8),
  };
}

