import type { ExamAttempt, StudentVirtualWalletState } from '../types/exam';

export interface DailyQuestItem {
  id: 'exam_today' | 'code_lab_today' | 'accuracy_or_review';
  title: string;
  subtitle: string;
  rewardXu: number;
  completed: boolean;
  actionTarget: 'arena' | 'code_lab' | 'mistakes';
  actionLabel: string;
}

export interface DailyQuestSummary {
  dateKey: string;
  items: DailyQuestItem[];
  completedCount: number;
  totalCount: number;
  allCompleted: boolean;
  chestRewardXu: number;
  chestClaimedToday: boolean;
}

const DAILY_LAB_KEY_PREFIX = 'hkico_daily_lab_done_v1_';

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function markDailyCodeLabDone(userScope: string, now: Date = new Date()): void {
  try {
    const key = `${DAILY_LAB_KEY_PREFIX}${userScope || 'guest'}`;
    localStorage.setItem(key, getLocalDateKey(now));
  } catch {
    // ignore storage errors
  }
}

export function hasCompletedCodeLabToday(userScope: string, now: Date = new Date()): boolean {
  try {
    const key = `${DAILY_LAB_KEY_PREFIX}${userScope || 'guest'}`;
    return localStorage.getItem(key) === getLocalDateKey(now);
  } catch {
    return false;
  }
}

export function evaluateDailyQuests(params: {
  attempts: ExamAttempt[];
  completedCodeLabToday: boolean;
  spacedReviewDueCount: number;
  claimedQuestDates?: string[];
  now?: Date;
}): DailyQuestSummary {
  const now = params.now ?? new Date();
  const dateKey = getLocalDateKey(now);

  const todayAttempts = params.attempts.filter((att) => {
    const t = Date.parse(att.completedAt);
    if (!Number.isFinite(t)) return false;
    return getLocalDateKey(new Date(t)) === dateKey;
  });

  const didExamToday = todayAttempts.length > 0;
  const highAccuracyOrReviewDone =
    todayAttempts.some(
      (a) => a.mode === 'weak_drill' || a.score.accuracyPercent >= 70
    ) ||
    (didExamToday && params.spacedReviewDueCount === 0);

  const items: DailyQuestItem[] = [
    {
      id: 'exam_today',
      title: 'Hoàn thành 1 bài luyện tập hoặc thi thử',
      subtitle: didExamToday
        ? `Hôm nay đã hoàn thành ${todayAttempts.length} bài!`
        : 'Làm 1 đề hoặc luyện chặng hôm nay để giữ chuỗi.',
      rewardXu: 10,
      completed: didExamToday,
      actionTarget: 'arena',
      actionLabel: 'Làm ngay',
    },
    {
      id: 'code_lab_today',
      title: 'Hoàn thành 1 bài thực hành Code Lab',
      subtitle: params.completedCodeLabToday
        ? 'Đã chạy đạt 100% bài Code Lab hôm nay!'
        : 'Kéo khối hoặc chạy mã Python vượt qua kiểm thử.',
      rewardXu: 10,
      completed: params.completedCodeLabToday,
      actionTarget: 'code_lab',
      actionLabel: 'Mở Code Lab',
    },
    {
      id: 'accuracy_or_review',
      title:
        params.spacedReviewDueCount > 0
          ? `Ôn câu sai hoặc đạt ≥70% trong ngày`
          : 'Đạt ≥70% độ chính xác ở một bài hôm nay',
      subtitle: highAccuracyOrReviewDone
        ? 'Phong độ hôm nay rất vững!'
        : 'Luyện lại câu từng nhầm hoặc đạt ≥70% một bài bất kỳ.',
      rewardXu: 5,
      completed: highAccuracyOrReviewDone,
      actionTarget: 'mistakes',
      actionLabel: 'Ôn câu sai',
    },
  ];

  const completedCount = items.filter((i) => i.completed).length;
  const allCompleted = completedCount === items.length;
  const chestClaimedToday = (params.claimedQuestDates ?? []).includes(dateKey);

  return {
    dateKey,
    items,
    completedCount,
    totalCount: items.length,
    allCompleted,
    chestRewardXu: 25,
    chestClaimedToday,
  };
}

export function claimDailyQuestChest(params: {
  wallet: StudentVirtualWalletState;
  summary: DailyQuestSummary;
}):
  | { ok: true; wallet: StudentVirtualWalletState }
  | { ok: false; errorVi: string } {
  if (!params.summary.allCompleted) {
    return {
      ok: false,
      errorVi: 'Hoàn thành đủ 3 nhiệm vụ hôm nay để mở Rương +25 Xu nhé!',
    };
  }
  if (params.summary.chestClaimedToday) {
    return {
      ok: false,
      errorVi: 'Bạn đã nhận Rương nhiệm vụ hôm nay rồi.',
    };
  }
  const nextDates = Array.from(
    new Set([...(params.wallet.claimedQuestDates ?? []), params.summary.dateKey])
  )
    .sort()
    .slice(-30);
  return {
    ok: true,
    wallet: {
      ...params.wallet,
      claimedQuestDates: nextDates,
    },
  };
}
