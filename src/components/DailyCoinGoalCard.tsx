import React, { useMemo, useState } from 'react';
import { CheckCircle2, Coins, Sparkles, Target } from 'lucide-react';
import { ExamAttempt } from '../types/exam';
import {
  COIN_MISSIONS,
  CoinMissionId,
  calculateExamCoinReward,
  getGmt7DateKey,
  getMissionPeriodKey,
} from '../utils/monetization';
import {
  WEEKLY_LOGIN_REWARDS,
  WeeklyCheckInState,
  getWeeklyCheckInStatus,
} from '../utils/weeklyLoginAndMascots';

export const DAILY_COIN_GOAL_PRESETS = [50, 100, 150, 200] as const;
export const DEFAULT_DAILY_COIN_GOAL = 100;

export interface DailyCoinProgressSummary {
  todayKey: string;
  examCoinsToday: number;
  examCountToday: number;
  missionCoinsToday: number;
  totalEarnedToday: number;
  goalCoins: number;
  remainingCoins: number;
  progressPercent: number;
  isGoalReached: boolean;
  canQuickCheckin: boolean;
  quickCheckinCoins: number;
}

export function computeDailyCoinProgress(params: {
  attempts: readonly ExamAttempt[];
  claimedMissions: readonly string[];
  weeklyCheckIn?: WeeklyCheckInState | null;
  goalCoins: number;
  now?: Date;
}): DailyCoinProgressSummary {
  const now = params.now ?? new Date();
  const todayKey = getGmt7DateKey(now);
  const safeGoal = Math.max(10, Math.round(params.goalCoins || DEFAULT_DAILY_COIN_GOAL));

  let examCoinsToday = 0;
  let examCountToday = 0;

  for (const attempt of params.attempts) {
    const completedDate = new Date(attempt.completedAt);
    if (Number.isNaN(completedDate.getTime())) continue;
    if (getGmt7DateKey(completedDate) !== todayKey) continue;

    const answeredCount = attempt.answers.filter((ans) => !ans.isSkipped).length;
    examCoinsToday += calculateExamCoinReward({
      accuracyPercent: attempt.score.accuracyPercent,
      answeredCount,
      mode: attempt.mode,
    });
    examCountToday += 1;
  }

  const claimedSet = new Set(params.claimedMissions);
  const checkinKey = getMissionPeriodKey('daily_checkin', now);
  const dailyExamKey = getMissionPeriodKey('daily_exam', now);

  const checkinReward =
    COIN_MISSIONS.find((m) => m.id === 'daily_checkin')?.rewardCoins ?? 5;
  const dailyExamReward =
    COIN_MISSIONS.find((m) => m.id === 'daily_exam')?.rewardCoins ?? 10;

  let missionCoinsToday = 0;
  if (claimedSet.has(checkinKey)) missionCoinsToday += checkinReward;
  if (claimedSet.has(dailyExamKey)) missionCoinsToday += dailyExamReward;

  // Include coins earned from 7-day weekly check-in if claimed today
  const weeklyStatus = getWeeklyCheckInStatus(params.weeklyCheckIn, now);
  if (weeklyStatus.claimedToday && weeklyStatus.claimedDays.length > 0) {
    const lastDay = weeklyStatus.claimedDays[weeklyStatus.claimedDays.length - 1];
    const dayReward = WEEKLY_LOGIN_REWARDS.find((r) => r.day === lastDay);
    if (dayReward) {
      missionCoinsToday += dayReward.coins;
    }
  }

  const totalEarnedToday = examCoinsToday + missionCoinsToday;
  const remainingCoins = Math.max(0, safeGoal - totalEarnedToday);
  const progressPercent = Math.min(100, Math.round((totalEarnedToday / safeGoal) * 100));

  const canWeeklyClaim = Boolean(params.weeklyCheckIn !== undefined && weeklyStatus.canClaimToday);
  const quickCheckinCoins = canWeeklyClaim
    ? weeklyStatus.todayReward?.coins ?? 20
    : checkinReward;

  return {
    todayKey,
    examCoinsToday,
    examCountToday,
    missionCoinsToday,
    totalEarnedToday,
    goalCoins: safeGoal,
    remainingCoins,
    progressPercent,
    isGoalReached: totalEarnedToday >= safeGoal,
    canQuickCheckin: canWeeklyClaim || !claimedSet.has(checkinKey),
    quickCheckinCoins,
  };
}

function getGoalStorageKey(studentId?: string): string {
  const safeId = (studentId || 'guest').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `hkico_daily_coin_goal_v1_${safeId}`;
}

function loadSavedDailyCoinGoal(studentId?: string): number {
  if (typeof window === 'undefined') return DEFAULT_DAILY_COIN_GOAL;
  try {
    const raw = window.localStorage.getItem(getGoalStorageKey(studentId));
    const parsed = raw ? Number(raw) : NaN;
    if (
      Number.isFinite(parsed) &&
      (DAILY_COIN_GOAL_PRESETS as readonly number[]).includes(parsed)
    ) {
      return parsed;
    }
  } catch {
    // Ignore storage read errors in restricted iframe modes
  }
  return DEFAULT_DAILY_COIN_GOAL;
}

interface DailyCoinGoalCardProps {
  attempts: ExamAttempt[];
  claimedMissions?: string[];
  weeklyCheckIn?: WeeklyCheckInState | null;
  coinBalance: number;
  studentId?: string;
  onClaimWeeklyCheckIn?: () => Promise<{ ok: boolean; message: string }>;
  onClaimMission?: (missionId: CoinMissionId) => Promise<{ ok: boolean; message: string }>;
  onOpenStore?: (tab?: 'topup' | 'courses' | 'rewards' | 'avatars' | 'mascots') => void;
  onStartQuickPractice?: () => void;
}

export const DailyCoinGoalCard: React.FC<DailyCoinGoalCardProps> = ({
  attempts,
  claimedMissions = [],
  weeklyCheckIn,
  coinBalance,
  studentId,
  onClaimWeeklyCheckIn,
  onClaimMission,
  onOpenStore,
  onStartQuickPractice,
}) => {
  const [goalCoins, setGoalCoins] = useState<number>(() =>
    loadSavedDailyCoinGoal(studentId)
  );
  const [claimingCheckin, setClaimingCheckin] = useState(false);
  const [checkinFeedback, setCheckinFeedback] = useState<string | null>(null);

  const summary = useMemo(
    () =>
      computeDailyCoinProgress({
        attempts,
        claimedMissions,
        weeklyCheckIn,
        goalCoins,
      }),
    [attempts, claimedMissions, weeklyCheckIn, goalCoins]
  );

  const weeklyStatus = useMemo(
    () => getWeeklyCheckInStatus(weeklyCheckIn),
    [weeklyCheckIn]
  );

  const handleSelectGoal = (nextGoal: number) => {
    setGoalCoins(nextGoal);
    try {
      window.localStorage.setItem(getGoalStorageKey(studentId), String(nextGoal));
    } catch {
      // Ignore storage write errors
    }
  };

  const handleQuickCheckin = async () => {
    if (claimingCheckin) return;
    setClaimingCheckin(true);
    setCheckinFeedback(null);
    try {
      if (weeklyStatus.canClaimToday && onClaimWeeklyCheckIn) {
        const res = await onClaimWeeklyCheckIn();
        setCheckinFeedback(res.message);
      } else if (onClaimMission) {
        const res = await onClaimMission('daily_checkin');
        setCheckinFeedback(res.message);
      }
    } finally {
      setClaimingCheckin(false);
    }
  };

  // Circular SVG ring geometry
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringDashOffset =
    ringCircumference - (summary.progressPercent / 100) * ringCircumference;

  // Segmented horizontal bar proportions (capped to 100% total)
  const examBarPct = Math.min(
    100,
    Math.round((summary.examCoinsToday / summary.goalCoins) * 100)
  );
  const missionBarPct = Math.min(
    Math.max(0, 100 - examBarPct),
    Math.round((summary.missionCoinsToday / summary.goalCoins) * 100)
  );

  return (
    <section
      aria-label="Mục tiêu kiếm Xu hôm nay"
      className="surface-card rounded-2xl px-5 py-4 sm:px-6 sm:py-4.5"
    >
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Left: Compact Circular Progress Ring + Readout */}
        <div className="flex items-center gap-4 min-w-0 flex-1">
          <div
            className="relative h-14 w-14 shrink-0 flex items-center justify-center"
            role="img"
            aria-label={`Tiến độ kiếm Xu hôm nay đạt ${summary.progressPercent}%`}
          >
            <svg
              className="h-14 w-14 -rotate-90"
              viewBox="0 0 56 56"
              aria-hidden="true"
            >
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke="#E2E8F0"
                strokeWidth="5"
              />
              <circle
                cx="28"
                cy="28"
                r={ringRadius}
                fill="none"
                stroke={summary.isGoalReached ? '#059669' : '#D97706'}
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={ringCircumference}
                strokeDashoffset={ringDashOffset}
                className="transition-[stroke-dashoffset] duration-300 ease-out"
              />
            </svg>
            <span
              className={`absolute font-mono text-xs font-extrabold tabular-nums ${
                summary.isGoalReached ? 'text-emerald-700' : 'text-amber-800'
              }`}
            >
              {summary.progressPercent}%
            </span>
          </div>

          <div className="min-w-0 flex-1 space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <div className="flex flex-wrap items-center gap-2 min-w-0">
                <h2 className="text-sm font-bold text-slate-900 whitespace-nowrap">
                  Mục tiêu kiếm Xu hôm nay
                </h2>
                <span aria-hidden="true" className="text-slate-300">
                  ·
                </span>
                <span
                  className={`inline-flex items-center gap-1 text-xs font-semibold whitespace-nowrap ${
                    summary.isGoalReached ? 'text-emerald-700' : 'text-amber-800'
                  }`}
                >
                  {summary.isGoalReached ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Đã hoàn thành mục tiêu
                    </>
                  ) : (
                    <>
                      <Target className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      Còn thiếu{' '}
                      <span className="font-mono font-bold tabular-nums">
                        {summary.remainingCoins.toLocaleString('vi-VN')}
                      </span>{' '}
                      Xu
                    </>
                  )}
                </span>
              </div>

              <p className="font-mono text-sm font-extrabold tabular-nums text-slate-900 whitespace-nowrap">
                <span
                  className={
                    summary.isGoalReached ? 'text-emerald-700' : 'text-amber-700'
                  }
                >
                  {summary.totalEarnedToday.toLocaleString('vi-VN')}
                </span>
                <span className="text-slate-400 font-semibold">
                  {' '}
                  / {summary.goalCoins.toLocaleString('vi-VN')} Xu
                </span>
              </p>
            </div>

            {/* Segmented Linear Progress Bar */}
            <div
              className="h-2 w-full rounded-full bg-slate-100 overflow-hidden"
              role="progressbar"
              aria-valuenow={summary.totalEarnedToday}
              aria-valuemin={0}
              aria-valuemax={summary.goalCoins}
              aria-label="Tiến độ Xu kiếm được trong ngày"
            >
              <svg
                className="h-full w-full block"
                viewBox="0 0 100 8"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {examBarPct > 0 && (
                  <rect
                    x="0"
                    y="0"
                    width={examBarPct}
                    height="8"
                    fill={summary.isGoalReached ? '#10B981' : '#F59E0B'}
                  />
                )}
                {missionBarPct > 0 && (
                  <rect
                    x={examBarPct}
                    y="0"
                    width={missionBarPct}
                    height="8"
                    fill={summary.isGoalReached ? '#2DD4BF' : '#0EA5E9'}
                  />
                )}
              </svg>
            </div>

            {/* Clean Unboxed Metadata Breakdown */}
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs text-slate-500">
              <span>
                Làm đề:{' '}
                <strong className="font-mono font-semibold text-slate-700 tabular-nums">
                  +{summary.examCoinsToday.toLocaleString('vi-VN')} Xu
                </strong>{' '}
                ({summary.examCountToday} bài)
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                Nhiệm vụ ngày:{' '}
                <strong className="font-mono font-semibold text-slate-700 tabular-nums">
                  +{summary.missionCoinsToday.toLocaleString('vi-VN')} Xu
                </strong>
              </span>
              <span aria-hidden="true" className="text-slate-300">
                ·
              </span>
              <span>
                Ví hiện có:{' '}
                <strong className="font-mono font-semibold text-slate-700 tabular-nums">
                  {coinBalance.toLocaleString('vi-VN')} Xu
                </strong>
              </span>
            </div>

            {checkinFeedback && (
              <p className="text-xs font-medium text-emerald-700">{checkinFeedback}</p>
            )}
          </div>
        </div>

        {/* Right: Goal Selector Tabs + Single Contextual Action */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-2.5 pt-2.5 lg:pt-0 border-t lg:border-t-0 border-slate-100 shrink-0">
          <div
            className="inline-flex items-center gap-0.5 rounded-lg bg-slate-100 p-0.5"
            role="group"
            aria-label="Chọn mục tiêu Xu mỗi ngày"
          >
            {DAILY_COIN_GOAL_PRESETS.map((preset) => {
              const active = goalCoins === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectGoal(preset)}
                  className={`rounded-md px-2.5 py-1 font-mono text-xs font-semibold tabular-nums transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 ${
                    active
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {preset}
                </button>
              );
            })}
          </div>

          {summary.canQuickCheckin && (onClaimWeeklyCheckIn || onClaimMission) ? (
            <button
              type="button"
              disabled={claimingCheckin}
              onClick={handleQuickCheckin}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              {claimingCheckin
                ? 'Đang nhận...'
                : `Điểm danh +${summary.quickCheckinCoins} Xu`}
            </button>
          ) : onOpenStore ? (
            <button
              type="button"
              onClick={() => onOpenStore('rewards')}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
            >
              <Coins className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Quà 7 ngày
            </button>
          ) : onStartQuickPractice ? (
            <button
              type="button"
              onClick={onStartQuickPractice}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Coins className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Luyện đề kiếm Xu
            </button>
          ) : null}
        </div>
      </div>
    </section>
  );
};
