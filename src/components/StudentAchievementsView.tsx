import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  Check,
  Coins,
  Flame,
  Gift,
  History,
  Trophy,
} from 'lucide-react';
import {
  AttemptReviewDoc,
  CourseSubject,
  ExamAttempt,
  ExamPaper,
  OptionLetter,
  Question,
  UserAccountDoc,
} from '../types/exam';
import { loadCompletedLabIds } from '../utils/codingLabEngine';
import {
  computeEarnedStudentXu,
  loadStudentRewardWallet,
  redeemStudentReward,
  saveStudentRewardWallet,
  StudentVirtualWalletState,
  VIRTUAL_REWARD_ITEMS,
} from '../utils/roleHubLogic';
import { evaluateStudentStreakAndBadges } from '../utils/streakAndBadges';
import { evaluateMascotTier } from '../utils/studentJourney';
import { BadgeMedalArt, RewardItemShowcase } from './AchievementArtwork';
import { HistoryView } from './HistoryView';
import { SttlMascot } from './SttlMascot';
import { StudentProgressChart } from './StudentProgressChart';

interface StudentAchievementsViewProps {
  currentUser: UserAccountDoc;
  attempts: ExamAttempt[];
  exams: ExamPaper[];
  questionsMap: Map<string, Question>;
  allowedSubjects: CourseSubject[];
  selectedSubject: CourseSubject;
  wallet?: StudentVirtualWalletState;
  attemptReviews?: AttemptReviewDoc[];
  onWalletChange?: (next: StudentVirtualWalletState) => Promise<void> | void;
  onInspectAttempt: (attempt: ExamAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
  onDrillMistakes: (questionIds: string[], label: string) => void;
  onGoToArena: () => void;
  onAskChatbotAboutQuestion?: (payload: {
    question: Question;
    selectedOption: OptionLetter | null;
    askMode?: 'why_wrong' | 'step_by_step' | 'similar_example' | 'explain_more';
  }) => void;
}

type AchievementsSubTab = 'rewards' | 'badges' | 'history';
type RewardCategoryFilter = 'all' | 'title' | 'frame' | 'badge';
type BadgeStatusFilter = 'all' | 'earned' | 'locked';

export const StudentAchievementsView: React.FC<StudentAchievementsViewProps> = ({
  currentUser,
  attempts,
  exams,
  questionsMap,
  allowedSubjects,
  selectedSubject,
  wallet: walletProp,
  attemptReviews = [],
  onWalletChange,
  onInspectAttempt,
  onDeleteAttempt,
  onDrillMistakes,
  onGoToArena,
  onAskChatbotAboutQuestion,
}) => {
  const [subTab, setSubTab] = useState<AchievementsSubTab>('rewards');
  const [rewardFilter, setRewardFilter] = useState<RewardCategoryFilter>('all');
  const [badgeFilter, setBadgeFilter] = useState<BadgeStatusFilter>('all');
  const [localWallet, setLocalWallet] = useState<StudentVirtualWalletState>(() =>
    walletProp ?? loadStudentRewardWallet(currentUser.uid)
  );
  const wallet = walletProp ?? localWallet;
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const streakSummary = useMemo(
    () => evaluateStudentStreakAndBadges(attempts),
    [attempts]
  );

  const mascotTier = useMemo(() => evaluateMascotTier(attempts), [attempts]);

  const completedLabCount = useMemo(
    () => loadCompletedLabIds(currentUser.uid).length,
    [currentUser.uid]
  );

  const totalEarnedXu = useMemo(
    () =>
      computeEarnedStudentXu({
        attempts,
        streakDays: streakSummary.currentStreakDays,
        completedLabCount,
        claimedQuestCount: wallet.claimedQuestDates?.length ?? 0,
      }),
    [attempts, streakSummary.currentStreakDays, completedLabCount, wallet.claimedQuestDates]
  );

  const availableXu = Math.max(0, totalEarnedXu - wallet.spentXu);

  const filteredRewards = useMemo(() => {
    if (rewardFilter === 'all') return VIRTUAL_REWARD_ITEMS;
    return VIRTUAL_REWARD_ITEMS.filter((item) => item.category === rewardFilter);
  }, [rewardFilter]);

  const filteredBadges = useMemo(() => {
    if (badgeFilter === 'earned') return streakSummary.badges.filter((b) => b.earned);
    if (badgeFilter === 'locked') return streakSummary.badges.filter((b) => !b.earned);
    return streakSummary.badges;
  }, [badgeFilter, streakSummary.badges]);

  const commitWallet = (next: StudentVirtualWalletState) => {
    setLocalWallet(next);
    saveStudentRewardWallet(currentUser.uid, next);
    void onWalletChange?.(next);
  };

  const handleRedeem = (itemId: string) => {
    const res = redeemStudentReward({
      wallet,
      totalEarnedXu,
      itemId,
    });
    if (!res.ok) {
      setFeedback({ type: 'err', text: res.errorVi });
      return;
    }
    commitWallet(res.wallet);
    const item = VIRTUAL_REWARD_ITEMS.find((i) => i.id === itemId);
    setFeedback({
      type: 'ok',
      text: `Đã đổi thành công "${item?.name ?? 'vật phẩm'}" và đồng bộ trang bị lên tài khoản!`,
    });
  };

  const handleEquip = (itemId: string, category: 'title' | 'frame' | 'badge') => {
    if (category === 'badge') return;
    const next: StudentVirtualWalletState = {
      ...wallet,
      equippedTitleId:
        category === 'title'
          ? wallet.equippedTitleId === itemId
            ? null
            : itemId
          : wallet.equippedTitleId,
      equippedFrameId:
        category === 'frame'
          ? wallet.equippedFrameId === itemId
            ? null
            : itemId
          : wallet.equippedFrameId,
    };
    commitWallet(next);
    setFeedback({
      type: 'ok',
      text: 'Đã lưu trang bị — hiển thị đồng bộ trên Trang chủ, Đấu trường và Hồ sơ.',
    });
  };

  const badgePercent = Math.round((streakSummary.earnedCount / 8) * 100);

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 space-y-6">
      {/* Header Banner with Mascot + Xu Wallet */}
      <section className="rounded-3xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <SttlMascot variant={mascotTier.variant} size="lg" animate={false} />
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-0.5 text-xs font-bold text-amber-800">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Cấp {mascotTier.tier}/5 · {mascotTier.title}
              </div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-[#0B2242]">
                Thành tích &amp; Phần thưởng ảo
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                {mascotTier.nextHint}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-center min-w-[110px]">
              <div className="flex items-center justify-center gap-1 font-mono text-2xl font-extrabold text-amber-700 tabular-nums">
                <Coins className="h-5 w-5" aria-hidden="true" />
                {availableXu}
              </div>
              <div className="text-[11px] font-bold text-amber-900">Xu đổi thưởng</div>
            </div>
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/70 px-4 py-3 text-center min-w-[110px]">
              <div className="font-mono text-2xl font-extrabold text-indigo-800 tabular-nums">
                {streakSummary.earnedCount}/8
              </div>
              <div className="text-[11px] font-bold text-indigo-900">Huy hiệu đạt</div>
            </div>
          </div>
        </div>

        {/* Sub-tab Switcher */}
        <div
          role="tablist"
          aria-label="Khu vực Thành tích"
          className="mt-5 flex flex-wrap gap-1.5 rounded-2xl bg-slate-100 p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'rewards'}
            onClick={() => setSubTab('rewards')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'rewards'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <Gift className="h-4 w-4" aria-hidden="true" />
            Kho Phần thưởng ảo ({wallet.ownedIds.length}/{VIRTUAL_REWARD_ITEMS.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'badges'}
            onClick={() => setSubTab('badges')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'badges'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <Award className="h-4 w-4" aria-hidden="true" />
            Huy hiệu &amp; Chuỗi ngày
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'history'}
            onClick={() => setSubTab('history')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
              subTab === 'history'
                ? 'bg-[#0B2242] text-white'
                : 'text-slate-600 hover:text-[#0B2242]'
            }`}
          >
            <History className="h-4 w-4" aria-hidden="true" />
            Lịch sử điểm ({attempts.length})
          </button>
        </div>
      </section>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-semibold ${
            feedback.type === 'ok'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-amber-200 bg-amber-50 text-amber-900'
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* TAB 1: VIRTUAL REWARDS SHOP (LIVE PREVIEWS, ZERO AI/EMOJI ICONS) */}
      {subTab === 'rewards' && (
        <section className="space-y-4">
          {/* Structured Xu Earning Rules Bar */}
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-extrabold text-[#0B2242]">Nguồn tích lũy Xu:</span>
              <span className="rounded-lg bg-sky-50 border border-sky-200 px-2.5 py-1 font-semibold text-sky-900">
                Bài thi <strong>+10–20 Xu</strong>
              </span>
              <span className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 font-semibold text-emerald-900">
                Code Lab <strong>+8 Xu</strong>
              </span>
              <span className="rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 font-semibold text-amber-900">
                Chuỗi ngày <strong>+5 Xu</strong>
              </span>
              <span className="rounded-lg bg-indigo-50 border border-indigo-200 px-2.5 py-1 font-semibold text-indigo-900">
                Rương ngày <strong>+25 Xu</strong>
              </span>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-[#0B2242] tabular-nums">
              <Coins className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              Tổng tích lũy: <span className="font-mono">{totalEarnedXu} Xu</span>
            </div>
          </div>

          {/* Category Filter Chips */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'all', label: `Tất cả (${VIRTUAL_REWARD_ITEMS.length})` },
                  {
                    id: 'title',
                    label: `Danh hiệu (${VIRTUAL_REWARD_ITEMS.filter((i) => i.category === 'title').length})`,
                  },
                  {
                    id: 'frame',
                    label: `Khung Avatar (${VIRTUAL_REWARD_ITEMS.filter((i) => i.category === 'frame').length})`,
                  },
                  {
                    id: 'badge',
                    label: `Con dấu huy hiệu (${VIRTUAL_REWARD_ITEMS.filter((i) => i.category === 'badge').length})`,
                  },
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setRewardFilter(cat.id)}
                  className={`rounded-xl px-3.5 py-1.5 text-xs font-bold border transition-colors cursor-pointer ${
                    rewardFilter === cat.id
                      ? 'border-[#0B2242] bg-[#0B2242] text-white'
                      : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
            <span className="text-xs font-semibold text-slate-500 tabular-nums">
              Đang sở hữu {wallet.ownedIds.length}/{VIRTUAL_REWARD_ITEMS.length} vật phẩm
            </span>
          </div>

          {/* 3-Column Visual Reward Cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredRewards.map((item) => {
              const owned = wallet.ownedIds.includes(item.id);
              const isEquipped =
                wallet.equippedTitleId === item.id || wallet.equippedFrameId === item.id;
              const canAfford = availableXu >= item.costXu;
              const xuRatio = Math.min(100, Math.round((availableXu / Math.max(1, item.costXu)) * 100));

              return (
                <article
                  key={item.id}
                  className={`flex flex-col justify-between rounded-2xl border bg-white p-4 space-y-4 transition-colors ${
                    isEquipped
                      ? 'border-emerald-300 shadow-[0_4px_16px_-8px_rgba(5,150,105,0.28)]'
                      : 'border-slate-200'
                  }`}
                >
                  <div className="space-y-3">
                    {/* Live Visual Preview Stage */}
                    <RewardItemShowcase
                      item={item}
                      studentName={currentUser.displayName}
                      avatarId={currentUser.avatarId}
                    />

                    {/* Title, Category & Description */}
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-700">
                          {item.category === 'title'
                            ? 'Danh hiệu'
                            : item.category === 'frame'
                            ? 'Khung Avatar'
                            : 'Con dấu huy hiệu'}
                        </span>
                        {isEquipped ? (
                          <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Đang trang bị
                          </span>
                        ) : owned ? (
                          <span className="rounded-md bg-sky-50 border border-sky-200 px-2 py-0.5 text-[11px] font-bold text-sky-800">
                            Đã sở hữu
                          </span>
                        ) : null}
                      </div>

                      <h3 className="text-sm font-extrabold text-[#0B2242] leading-snug">
                        {item.name}
                      </h3>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        {item.description}
                      </p>
                    </div>

                    {/* Xu Progress Bar toward Unlock (when not owned yet) */}
                    {!owned && (
                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500 tabular-nums">
                          <span>Tiến độ đổi thưởng</span>
                          <span>
                            {Math.min(availableXu, item.costXu)}/{item.costXu} Xu
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-[width] duration-300 ${
                              canAfford ? 'bg-emerald-500' : 'bg-sky-500'
                            }`}
                            style={{ width: `${xuRatio}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Card Footer: Price + CTA */}
                  <div className="flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
                    <span className="inline-flex items-center gap-1 font-mono text-sm font-extrabold text-amber-700 tabular-nums">
                      <Coins className="h-4 w-4" aria-hidden="true" />
                      {item.costXu} Xu
                    </span>

                    {owned ? (
                      item.category === 'badge' ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-1.5 text-xs font-bold text-emerald-700">
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          Trong bộ sưu tập
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleEquip(item.id, item.category)}
                          className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                            isEquipped
                              ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                              : 'border border-slate-200 bg-white text-[#0B2242] hover:bg-slate-50'
                          }`}
                        >
                          {isEquipped ? 'Đang dùng' : 'Trang bị'}
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleRedeem(item.id)}
                        disabled={!canAfford}
                        className={`rounded-xl px-3.5 py-1.5 text-xs font-bold transition-colors ${
                          canAfford
                            ? 'bg-[#0B2242] hover:bg-[#13427A] text-white cursor-pointer'
                            : 'bg-slate-100 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {canAfford ? 'Đổi ngay' : `Thiếu ${item.costXu - availableXu} Xu`}
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: UNIFIED STREAK 7-DAY CALENDAR + SINGLE 8-BADGE TROPHY CASE */}
      {subTab === 'badges' && (
        <div className="space-y-5">
          {/* Unified Streak & 7-Day Activity Panel (replaces duplicated Strip) */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
              {/* Left: Streak Metrics */}
              <div className="space-y-2 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-extrabold text-amber-900">
                    <Flame className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
                    Chuỗi ngày tự học
                  </span>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-700 tabular-nums">
                    Kỷ lục dài nhất: {streakSummary.longestStreakDays} ngày
                  </span>
                </div>

                <div className="flex items-baseline gap-2.5">
                  <span className="font-mono text-3xl sm:text-4xl font-extrabold text-[#0B2242] tabular-nums">
                    {streakSummary.currentStreakDays}
                  </span>
                  <span className="text-sm font-bold text-slate-600">ngày liên tiếp</span>
                </div>

                <p className="text-xs sm:text-sm text-slate-600 max-w-xl">
                  {streakSummary.studiedToday
                    ? 'Hôm nay bạn đã hoàn thành bài học và giữ vững chuỗi ngày liên tiếp.'
                    : streakSummary.isStreakBroken
                    ? 'Chuỗi vừa gián đoạn — hoàn thành 1 bài luyện ngay hôm nay để khởi động lại chuỗi mới.'
                    : 'Hoàn thành 1 bài thi hoặc bài ôn tập hôm nay để thắp sáng ô ngày học.'}
                </p>

                {!streakSummary.studiedToday && (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={onGoToArena}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-4 py-2 text-xs font-bold text-white transition-colors cursor-pointer"
                    >
                      Luyện 1 bài giữ chuỗi ngay
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                )}
              </div>

              {/* Right: 7-Day Visual Calendar Strip */}
              <div className="rounded-2xl border border-slate-200/90 bg-[#F6F8FB] p-4 shrink-0">
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="text-xs font-extrabold text-[#0B2242]">
                    Nhịp học 7 ngày gần nhất
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                    {streakSummary.recent7Days.filter((d) => d.studied).length}/7 ngày
                  </span>
                </div>
                <div className="grid grid-cols-7 gap-2">
                  {streakSummary.recent7Days.map((day) => (
                    <div
                      key={day.dayKey}
                      className="flex flex-col items-center gap-1.5 min-w-[40px]"
                    >
                      <span
                        className={`text-[11px] font-bold ${
                          day.isToday ? 'text-sky-700' : 'text-slate-500'
                        }`}
                      >
                        {day.weekdayLabel}
                      </span>
                      <div
                        className={`flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-extrabold transition-colors ${
                          day.studied
                            ? 'border-[#0B2242] bg-[#0B2242] text-white'
                            : day.isToday
                            ? 'border-dashed border-sky-400 bg-white text-sky-700'
                            : 'border-slate-200 bg-white text-slate-400'
                        }`}
                        title={`${day.weekdayLabel} ${day.dateShort}${day.studied ? ' · Đã học' : ''}`}
                      >
                        {day.studied ? (
                          <Check className="h-4 w-4" aria-hidden="true" />
                        ) : (
                          <span className="font-mono text-[10px] tabular-nums">
                            {day.dateShort.slice(0, 2)}
                          </span>
                        )}
                      </div>
                      <span className="text-[10px] font-medium text-slate-400 tabular-nums">
                        {day.isToday ? 'Hôm nay' : day.dateShort}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Badge Collection Overall Progress + Filter */}
            <div className="border-t border-slate-100 pt-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 flex-1 min-w-[220px] max-w-md">
                <div className="text-xs font-extrabold text-[#0B2242] whitespace-nowrap tabular-nums">
                  Bộ sưu tập: {streakSummary.earnedCount}/8 ({badgePercent}%)
                </div>
                <div className="h-2 flex-1 rounded-full bg-slate-100 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-indigo-600 transition-[width] duration-300"
                    style={{ width: `${badgePercent}%` }}
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'all', label: `Tất cả (${streakSummary.badges.length})` },
                    { id: 'earned', label: `Đã đạt (${streakSummary.earnedCount})` },
                    {
                      id: 'locked',
                      label: `Chưa mở (${streakSummary.badges.length - streakSummary.earnedCount})`,
                    },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setBadgeFilter(f.id)}
                    className={`rounded-lg px-3 py-1 text-xs font-bold border transition-colors cursor-pointer ${
                      badgeFilter === f.id
                        ? 'border-[#0B2242] bg-[#0B2242] text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Single Unified 8-Badge Grid (Custom Vector Medallions, Zero Emojis) */}
          {filteredBadges.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center space-y-2">
              <p className="text-sm font-bold text-[#0B2242]">
                {badgeFilter === 'earned'
                  ? 'Bạn chưa mở khóa huy hiệu nào — hoàn thành bài thi đầu tiên để nhận huy hiệu Khởi hành!'
                  : 'Tuyệt vời! Bạn đã chinh phục trọn bộ 8 huy hiệu HKICO.'}
              </p>
              {badgeFilter === 'earned' && (
                <button
                  type="button"
                  onClick={onGoToArena}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B2242] hover:bg-[#13427A] px-4 py-2 text-xs font-bold text-white cursor-pointer"
                >
                  Vào Đấu trường ngay
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
              {filteredBadges.map((badge) => {
                const ratio = Math.min(
                  100,
                  Math.round((badge.progressCurrent / Math.max(1, badge.progressTarget)) * 100)
                );

                return (
                  <article
                    key={badge.id}
                    className={`flex flex-col justify-between rounded-2xl border p-4 space-y-3 transition-colors ${
                      badge.earned
                        ? 'border-amber-200 bg-white shadow-[0_2px_10px_-6px_rgba(217,119,6,0.25)]'
                        : 'border-slate-200 bg-white'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <BadgeMedalArt badgeId={badge.id} earned={badge.earned} size="md" />
                        <div className="flex flex-col items-end gap-1">
                          <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${
                              badge.earned
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {badge.earned ? 'Đã đạt' : 'Chưa mở'}
                          </span>
                          <span className="text-[10px] font-semibold text-slate-400">
                            {badge.categoryLabel}
                          </span>
                        </div>
                      </div>

                      <div>
                        <h3 className="text-sm font-extrabold text-[#0B2242] leading-snug">
                          {badge.title}
                        </h3>
                        <p className="mt-1 text-xs text-slate-600 leading-relaxed">
                          {badge.description}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-1.5 border-t border-slate-100 pt-2.5">
                      <div className="flex items-center justify-between text-[11px] font-semibold tabular-nums">
                        <span className={badge.earned ? 'text-emerald-700' : 'text-slate-500'}>
                          {badge.earned ? 'Hoàn thành mốc' : badge.progressLabel}
                        </span>
                        <span className="font-mono text-[10px] text-slate-400">{badge.code}</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-slate-100 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-[width] duration-300 ${
                            badge.earned ? 'bg-emerald-500' : 'bg-slate-300'
                          }`}
                          style={{ width: `${badge.earned ? 100 : ratio}%` }}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SCORE CHART & FULL ATTEMPT HISTORY */}
      {subTab === 'history' && (
        <div className="space-y-6">
          {attemptReviews.length > 0 && (
            <section className="rounded-2xl border border-sky-200 bg-sky-50/50 p-5 space-y-2.5">
              <h2 className="text-sm font-extrabold text-[#0B2242]">
                Nhận xét gần đây từ Thầy/Cô ({attemptReviews.length})
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {attemptReviews.slice(0, 4).map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-xl border border-sky-200 bg-white p-3 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2 font-bold text-[#0B2242]">
                      <span className="truncate">{rev.examTitle}</span>
                      <span className="text-[10px] text-slate-500 shrink-0">
                        {rev.teacherName}
                      </span>
                    </div>
                    <p className="text-slate-700 leading-relaxed">{rev.comment}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
          <StudentProgressChart
            attempts={attempts}
            selectedSubject={selectedSubject}
            canSwitchAllSubjects={allowedSubjects.length > 1}
            onStartPractice={onGoToArena}
          />
          <HistoryView
            attempts={attempts}
            exams={exams}
            questionsMap={questionsMap}
            allowedSubjects={allowedSubjects}
            initialSubject={selectedSubject}
            onInspectAttempt={onInspectAttempt}
            onDeleteAttempt={onDeleteAttempt}
            onDrillMistakes={onDrillMistakes}
            onGoToExams={onGoToArena}
            onAskChatbotAboutQuestion={onAskChatbotAboutQuestion}
          />
        </div>
      )}
    </div>
  );
};
