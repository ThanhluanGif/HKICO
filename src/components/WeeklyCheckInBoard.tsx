import React, { useEffect, useState } from 'react';
import {
  Bot,
  CalendarCheck2,
  Check,
  Clock,
  Coins,
  Crown,
  Gift,
  Lock,
  Sparkles,
} from 'lucide-react';
import {
  DAY_7_GRAND_PRIZE_MASCOT_ID,
  MASCOT_CATALOG_MAP,
  MascotId,
  WEEKLY_LOGIN_REWARDS,
  WeeklyCheckInState,
  getWeeklyCheckInStatus,
} from '../utils/weeklyLoginAndMascots';
import { formatCountdownDurationVi, getNextDailyResetMs } from '../utils/monetization';
import { MascotArtworkBadge } from './MascotArtworkBadge';

interface WeeklyCheckInBoardProps {
  weeklyCheckIn: WeeklyCheckInState | null | undefined;
  ownedMascots: MascotId[];
  equippedMascot?: MascotId;
  isGuest?: boolean;
  compact?: boolean;
  onClaimToday: () => Promise<{
    ok: boolean;
    message: string;
    unlockedMascotId?: MascotId | null;
  }>;
  onEquipMascot?: (mascotId: MascotId) => void;
  onOpenMascotStore?: () => void;
  onRequestSignIn?: () => void;
}

export const WeeklyCheckInBoard: React.FC<WeeklyCheckInBoardProps> = ({
  weeklyCheckIn,
  ownedMascots,
  equippedMascot,
  isGuest = false,
  compact = false,
  onClaimToday,
  onEquipMascot,
  onOpenMascotStore,
  onRequestSignIn,
}) => {
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [claiming, setClaiming] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    text: string;
    unlockedMascotId?: MascotId | null;
  } | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  const nowDate = new Date(nowMs);
  const status = getWeeklyCheckInStatus(weeklyCheckIn, nowDate);
  const nextDayCountdown = formatCountdownDurationVi(
    Math.max(0, getNextDailyResetMs(nowDate) - nowMs)
  );
  const day7MascotMeta = MASCOT_CATALOG_MAP.get(DAY_7_GRAND_PRIZE_MASCOT_ID);
  const alreadyOwnsDragon = ownedMascots.includes(DAY_7_GRAND_PRIZE_MASCOT_ID);

  const handleClaim = async () => {
    if (isGuest) {
      onRequestSignIn?.();
      return;
    }
    if (claiming || !status.canClaimToday) return;
    setClaiming(true);
    setFeedback(null);
    try {
      const res = await onClaimToday();
      setFeedback({
        ok: res.ok,
        text: res.message,
        unlockedMascotId: res.unlockedMascotId ?? null,
      });
    } catch (err) {
      setFeedback({
        ok: false,
        text: err instanceof Error ? err.message : 'Không thể nhận quà điểm danh lúc này.',
      });
    } finally {
      setClaiming(false);
    }
  };

  return (
    <section
      aria-label="Bảng Đăng nhập 7 Ngày Nhận Xu & Linh vật Mascot 3D"
      className={`rounded-2xl border border-amber-200/90 bg-gradient-to-br from-amber-50/75 via-white to-sky-50/70 shadow-xs overflow-hidden ${
        compact ? 'p-4 sm:p-5' : 'p-5 sm:p-6'
      }`}
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
        <div className="space-y-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#0B2242] to-[#0099D6] px-2.5 py-0.5 text-[11px] font-extrabold text-white">
              <CalendarCheck2 className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
              ĐIỂM DANH 7 NGÀY · TUẦN {status.weekKey}
            </span>
            <span className="font-mono text-xs font-extrabold text-amber-800 tabular-nums">
              {status.claimedCount}/7 ngày
            </span>
          </div>
          <h2 className="text-base sm:text-lg font-extrabold text-[#0B2242] tracking-tight">
            Đăng nhập mỗi ngày nhận Xu &amp; Quà Ngày 7 Mascot 3D Xịn Sò
          </h2>
          <p className="text-xs text-slate-600">
            Xu kiếm trực tiếp qua điểm danh hằng ngày — không cần chờ hồi Xu. Đủ 7 ngày tặng ngay{' '}
            <strong className="text-amber-800">
              {alreadyOwnsDragon
                ? 'Mascot 3D mới hoặc +200 Xu thưởng thêm'
                : day7MascotMeta?.name ?? 'Rồng Vàng Hoàng Kim 3D'}
            </strong>
            !
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {isGuest ? (
            <button
              type="button"
              onClick={onRequestSignIn}
              className="inline-flex items-center gap-1.5 rounded-xl steam-cta-orange px-4 py-2.5 text-xs font-extrabold text-slate-950 cursor-pointer"
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng nhập điểm danh
            </button>
          ) : status.canClaimToday && status.todayReward ? (
            <button
              type="button"
              disabled={claiming}
              onClick={handleClaim}
              className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#FF8800] to-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-sm hover:from-amber-500 hover:to-amber-400 disabled:opacity-60 transition-all cursor-pointer"
            >
              <Gift className="h-4 w-4" aria-hidden="true" />
              {claiming
                ? 'Đang nhận thưởng...'
                : `Nhận quà ${status.todayReward.title} (+${status.todayReward.coins} Xu)`}
            </button>
          ) : (
            <div className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-bold text-emerald-800">
              <Clock className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
              {status.isWeekCompleted ? (
                <span>Đã trọn bộ 7 ngày tuần này!</span>
              ) : (
                <span>
                  Quà tiếp theo sau:{' '}
                  <strong className="font-mono tabular-nums">{nextDayCountdown}</strong>
                </span>
              )}
            </div>
          )}

          {onOpenMascotStore && (
            <button
              type="button"
              onClick={onOpenMascotStore}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3 py-2.5 text-xs font-bold text-[#0B2242] hover:bg-sky-50 transition-colors cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#0099D6]" aria-hidden="true" />
              Cửa hàng Mascot 3D
            </button>
          )}
        </div>
      </div>

      {/* Claim Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={`mb-4 rounded-xl border px-3.5 py-2.5 text-xs font-bold flex flex-wrap items-center justify-between gap-2 ${
            feedback.ok
              ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
              : 'border-amber-300 bg-amber-50 text-amber-950'
          }`}
        >
          <span>{feedback.text}</span>
          {feedback.ok &&
            feedback.unlockedMascotId &&
            onEquipMascot &&
            equippedMascot !== feedback.unlockedMascotId && (
              <button
                type="button"
                onClick={() => onEquipMascot(feedback.unlockedMascotId!)}
                className="rounded-lg bg-[#0B2242] px-3 py-1 text-[11px] font-extrabold text-amber-300 hover:bg-[#164E8C] cursor-pointer"
              >
                Trang bị góc phải ngay →
              </button>
            )}
        </div>
      )}

      {/* 7-Day Reward Grid: Days 1-6 + Day 7 Grand Prize */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
        {WEEKLY_LOGIN_REWARDS.map((reward) => {
          const isClaimed = status.claimedDays.includes(reward.day);
          const isToday = !isGuest && status.canClaimToday && status.nextClaimDay === reward.day;
          const isDay7 = reward.day === 7;

          return (
            <div
              key={reward.day}
              className={`relative rounded-2xl border p-3 flex flex-col justify-between gap-2 transition-all ${
                isDay7
                  ? isClaimed
                    ? 'col-span-2 sm:col-span-2 lg:col-span-1 border-emerald-400 bg-gradient-to-b from-emerald-50 to-amber-50/70'
                    : isToday
                      ? 'col-span-2 sm:col-span-2 lg:col-span-1 border-amber-500 bg-gradient-to-b from-amber-100/90 via-yellow-50 to-orange-50 ring-2 ring-amber-400/60 shadow-md'
                      : 'col-span-2 sm:col-span-2 lg:col-span-1 border-amber-300 bg-gradient-to-b from-amber-50/90 via-white to-orange-50/60'
                  : isClaimed
                    ? 'border-emerald-300 bg-emerald-50/60'
                    : isToday
                      ? 'border-[#0099D6] bg-white ring-2 ring-sky-400/45 shadow-sm'
                      : 'border-slate-200 bg-white/85'
              }`}
            >
              {/* Day Label & Status Pill */}
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-tight ${
                    isDay7
                      ? 'text-amber-900'
                      : isToday
                        ? 'text-[#0099D6]'
                        : isClaimed
                          ? 'text-emerald-800'
                          : 'text-slate-600'
                  }`}
                >
                  {reward.title}
                </span>
                {isClaimed ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-emerald-600 text-white">
                    <Check className="h-3 w-3" aria-hidden="true" />
                  </span>
                ) : isToday ? (
                  <span className="rounded-md bg-[#FF8800] px-1.5 py-0.5 text-[9.5px] font-extrabold text-white">
                    Hôm nay
                  </span>
                ) : isDay7 ? (
                  <Crown className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                ) : null}
              </div>

              {/* Center Reward Visual */}
              <div className="flex flex-col items-center text-center py-1 gap-1">
                {isDay7 ? (
                  <>
                    <MascotArtworkBadge mascotId={DAY_7_GRAND_PRIZE_MASCOT_ID} className="h-12 w-12" />
                    <div className="text-[11px] font-extrabold text-amber-950 leading-tight">
                      Rồng Hoàng Kim 3D
                    </div>
                  </>
                ) : (
                  <div
                    className={`h-10 w-10 rounded-xl flex items-center justify-center ${
                      isClaimed
                        ? 'bg-emerald-100 text-emerald-700'
                        : isToday
                          ? 'bg-amber-100 text-amber-700'
                          : 'bg-slate-100 text-amber-600'
                    }`}
                  >
                    <Coins className="h-5 w-5" aria-hidden="true" />
                  </div>
                )}

                <div className="font-mono text-sm font-extrabold text-[#0B2242] tabular-nums">
                  +{reward.coins} Xu
                </div>

                {reward.aiProCredits > 0 ? (
                  <div className="inline-flex items-center gap-0.5 text-[10px] font-bold text-[#0099D6]">
                    <Bot className="h-3 w-3" aria-hidden="true" />+{reward.aiProCredits} AI Pro
                  </div>
                ) : (
                  <div className="text-[10px] text-slate-500 line-clamp-1">{reward.subtitle}</div>
                )}
              </div>

              {/* Footer Action/State */}
              {isToday ? (
                <button
                  type="button"
                  disabled={claiming}
                  onClick={handleClaim}
                  className="w-full rounded-xl bg-[#0B2242] py-1.5 text-[11px] font-extrabold text-amber-300 hover:bg-[#164E8C] disabled:opacity-60 transition-colors cursor-pointer"
                >
                  {claiming ? '...' : 'Nhận ngay'}
                </button>
              ) : (
                <div
                  className={`text-center text-[10.5px] font-bold py-1 rounded-lg ${
                    isClaimed
                      ? 'bg-emerald-100/80 text-emerald-800'
                      : isDay7
                        ? 'bg-amber-100/90 text-amber-900'
                        : 'bg-slate-100 text-slate-500'
                  }`}
                >
                  {isClaimed ? 'Đã nhận' : isDay7 ? 'Quà lớn Ngày 7' : 'Chưa mở'}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
