import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Lock,
  Medal,
  Sparkles,
  Target,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import {
  ACHIEVEMENT_CATEGORY_LABELS,
  ACHIEVEMENT_TIER_LABELS,
  AchievementBadgeId,
  AchievementCategory,
  AchievementProgress,
  AchievementSummary,
  AchievementTier,
} from '../utils/achievements';

interface MedalVisualTheme {
  outerGradStart: string;
  outerGradEnd: string;
  innerBg: string;
  rimStroke: string;
  iconColor: string;
  accentText: string;
  progressBar: string;
  surfaceTint: string;
}

const TIER_VISUALS: Record<AchievementTier, MedalVisualTheme> = {
  bronze: {
    outerGradStart: '#D97706',
    outerGradEnd: '#92400E',
    innerBg: '#FEF3C7',
    rimStroke: '#F59E0B',
    iconColor: '#92400E',
    accentText: 'text-amber-800',
    progressBar: 'bg-amber-600',
    surfaceTint: 'bg-amber-50/55 border-amber-200/80',
  },
  silver: {
    outerGradStart: '#64748B',
    outerGradEnd: '#334155',
    innerBg: '#F1F5F9',
    rimStroke: '#94A3B8',
    iconColor: '#1E293B',
    accentText: 'text-slate-700',
    progressBar: 'bg-slate-700',
    surfaceTint: 'bg-slate-50/75 border-slate-200/90',
  },
  gold: {
    outerGradStart: '#EAB308',
    outerGradEnd: '#B45309',
    innerBg: '#FEF9C3',
    rimStroke: '#FACC15',
    iconColor: '#854D0E',
    accentText: 'text-amber-700',
    progressBar: 'bg-amber-500',
    surfaceTint: 'bg-amber-50/60 border-amber-300/80',
  },
  platinum: {
    outerGradStart: '#2563EB',
    outerGradEnd: '#0F172A',
    innerBg: '#EFF6FF',
    rimStroke: '#60A5FA',
    iconColor: '#1D4ED8',
    accentText: 'text-blue-700',
    progressBar: 'bg-blue-700',
    surfaceTint: 'bg-blue-50/55 border-blue-200/90',
  },
};

function renderBadgeGlyph(id: AchievementBadgeId, className: string) {
  switch (id) {
    case 'first_exam':
      return <Zap className={className} aria-hidden="true" />;
    case 'five_exams':
      return <Medal className={className} aria-hidden="true" />;
    case 'ten_exams':
      return <Award className={className} aria-hidden="true" />;
    case 'course_explorer':
      return <Compass className={className} aria-hidden="true" />;
    case 'mock_master':
      return <Timer className={className} aria-hidden="true" />;
    case 'gold_standard':
      return <Sparkles className={className} aria-hidden="true" />;
    case 'perfect_score':
      return <Crown className={className} aria-hidden="true" />;
    case 'top_10_leaderboard':
      return <Trophy className={className} aria-hidden="true" />;
    case 'top_3_podium':
      return <Crown className={className} aria-hidden="true" />;
    case 'streak_3_days':
    case 'streak_7_days':
      return <Flame className={className} aria-hidden="true" />;
    case 'question_century':
      return <Target className={className} aria-hidden="true" />;
  }
}

export const AchievementMedalIcon: React.FC<{
  id: AchievementBadgeId;
  tier: AchievementTier;
  unlocked: boolean;
  size?: 'sm' | 'md' | 'lg';
}> = ({ id, tier, unlocked, size = 'md' }) => {
  const theme = TIER_VISUALS[tier];
  const gradId = `medal-grad-${id}-${tier}-${size}`;
  const dimClass =
    size === 'sm'
      ? 'h-11 w-11'
      : size === 'lg'
      ? 'h-16 w-16'
      : 'h-13 w-13';
  const iconClass =
    size === 'sm'
      ? 'h-4.5 w-4.5'
      : size === 'lg'
      ? 'h-6.5 w-6.5'
      : 'h-5 w-5';

  return (
    <div
      className={`relative inline-flex ${dimClass} shrink-0 items-center justify-center select-none`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 64 64"
        className="h-full w-full drop-shadow-[0_2px_4px_rgba(15,23,42,0.12)]"
        fill="none"
      >
        <defs>
          <linearGradient id={gradId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={unlocked ? theme.outerGradStart : '#CBD5E1'} />
            <stop offset="100%" stopColor={unlocked ? theme.outerGradEnd : '#94A3B8'} />
          </linearGradient>
        </defs>
        {/* Olympiad Geometric Hex-Shield */}
        <path
          d="M32 4L55 15.5V35.5C55 47.8 45.1 56.3 32 60C18.9 56.3 9 47.8 9 35.5V15.5L32 4Z"
          fill={`url(#${gradId})`}
          opacity={unlocked ? 1 : 0.45}
        />
        <path
          d="M32 9.5L49.5 18.2V34.6C49.5 44.2 41.9 51 32 54.2C22.1 51 14.5 44.2 14.5 34.6V18.2L32 9.5Z"
          fill={unlocked ? theme.innerBg : '#F8FAFC'}
          stroke={unlocked ? theme.rimStroke : '#CBD5E1'}
          strokeWidth="1.75"
          strokeDasharray={unlocked ? undefined : '3 2.5'}
        />
      </svg>
      <span
        className="absolute inset-0 flex items-center justify-center"
        style={{ color: unlocked ? theme.iconColor : '#94A3B8' }}
      >
        {renderBadgeGlyph(id, iconClass)}
      </span>
      {!unlocked && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-200 text-slate-600 ring-2 ring-white">
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
      {unlocked && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white">
          <CheckCircle2 className="h-3 w-3" />
        </span>
      )}
    </div>
  );
};

function formatUnlockDateVi(isoDate: string | null): string {
  if (!isoDate) return '';
  const dt = new Date(isoDate);
  if (Number.isNaN(dt.getTime())) return '';
  return dt.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

/* -------------------------------------------------------------------------- */
/* 1. Compact Dashboard Achievement Showcase                                  */
/* -------------------------------------------------------------------------- */

interface AchievementDashboardWidgetProps {
  summary: AchievementSummary;
  onOpenAchievements: () => void;
  onOpenLeaderboard: () => void;
}

export const AchievementDashboardWidget: React.FC<AchievementDashboardWidgetProps> = ({
  summary,
  onOpenAchievements,
  onOpenLeaderboard,
}) => {
  const next = summary.nextMilestone;

  return (
    <section
      aria-labelledby="dashboard-achievements-heading"
      className="surface-card rounded-2xl p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-blue-700">Huy hiệu & Thành tích số</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono font-semibold tabular-nums text-slate-700">
              {summary.unlockedCount}/{summary.totalCount} huy hiệu ({summary.completionPercent}%)
            </span>
            {summary.bestLeaderboardRank !== null && (
              <>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="font-mono font-semibold tabular-nums text-amber-700">
                  Hạng cao nhất #{summary.bestLeaderboardRank}
                </span>
              </>
            )}
          </div>
          <h2
            id="dashboard-achievements-heading"
            className="text-lg sm:text-xl font-extrabold text-slate-900 tracking-tight"
          >
            Cột mốc chinh phục HKICO Arena
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs shrink-0">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="font-semibold text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap cursor-pointer"
          >
            Bảng xếp hạng
          </button>
          <span aria-hidden="true" className="text-slate-300">·</span>
          <button
            type="button"
            onClick={onOpenAchievements}
            className="inline-flex items-center gap-1 font-bold text-blue-700 hover:underline whitespace-nowrap cursor-pointer"
          >
            Xem tủ huy hiệu ({summary.totalCount})
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Main Content Split: 6 Featured Digital Badges + Next Milestone Spotlight */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* 6 Featured Badges */}
        <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
          {summary.featuredDashboardBadges.map((badge) => {
            const theme = TIER_VISUALS[badge.tier];
            return (
              <button
                key={badge.id}
                type="button"
                onClick={onOpenAchievements}
                className={`group flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-150 cursor-pointer ${
                  badge.unlocked
                    ? `${theme.surfaceTint} hover:shadow-xs`
                    : 'border-slate-200/80 bg-slate-50/55 hover:bg-slate-50 hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <AchievementMedalIcon
                    id={badge.id}
                    tier={badge.tier}
                    unlocked={badge.unlocked}
                    size="sm"
                  />
                  <span
                    className={`font-mono text-[10.5px] font-bold tabular-nums ${
                      badge.unlocked ? 'text-emerald-700' : 'text-slate-500'
                    }`}
                  >
                    {badge.unlocked ? 'Đã đạt' : `${badge.progressPercent}%`}
                  </span>
                </div>

                <div className="mt-2.5 space-y-1">
                  <p
                    className={`text-xs font-bold leading-snug line-clamp-2 ${
                      badge.unlocked ? 'text-slate-900' : 'text-slate-700'
                    }`}
                  >
                    {badge.title}
                  </p>
                  <p className="text-[11px] font-mono tabular-nums text-slate-500 truncate">
                    {badge.progressLabel}
                  </p>
                </div>

                <div className="mt-2.5 h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${
                      badge.unlocked ? theme.progressBar : 'bg-blue-600/75'
                    }`}
                    style={{ width: `${badge.progressPercent}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Column: Next Closest Milestone Tracker */}
        <div className="lg:col-span-4 flex flex-col justify-between rounded-xl border border-slate-200/85 bg-slate-50/75 p-4.5 space-y-4">
          {next ? (
            <>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold text-slate-700">Mục tiêu kế tiếp</span>
                  <span className="font-mono font-semibold tabular-nums text-blue-700">
                    {next.progressPercent}%
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <AchievementMedalIcon
                    id={next.id}
                    tier={next.tier}
                    unlocked={false}
                    size="md"
                  />
                  <div className="min-w-0">
                    <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                      {next.title}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Hạng {ACHIEVEMENT_TIER_LABELS[next.tier]} ·{' '}
                      {ACHIEVEMENT_CATEGORY_LABELS[next.category]}
                    </p>
                  </div>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed">
                  {next.description}
                </p>
              </div>

              <div className="space-y-2.5 pt-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">Tiến độ hiện tại</span>
                  <span className="font-mono font-bold tabular-nums text-slate-900">
                    {next.progressLabel}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-slate-200/90 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-blue-700 transition-all"
                    style={{ width: `${Math.max(4, next.progressPercent)}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={
                    next.category === 'ranking'
                      ? onOpenLeaderboard
                      : onOpenAchievements
                  }
                  className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-100/80 transition-colors cursor-pointer"
                >
                  {next.category === 'ranking'
                    ? 'Xem vị trí Bảng xếp hạng'
                    : 'Xem chi tiết cột mốc'}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col justify-between h-full space-y-3">
              <div className="space-y-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  Hoàn thành toàn bộ bộ sưu tập
                </div>
                <h3 className="text-base font-extrabold text-slate-900">
                  Nhà vô địch toàn diện HKICO!
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Bạn đã mở khóa trọn bộ {summary.totalCount}/{summary.totalCount} huy hiệu thành tích trên hệ thống.
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenAchievements}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
              >
                Mở tủ huy hiệu đầy đủ
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

/* -------------------------------------------------------------------------- */
/* 2. Full Digital Achievement Cabinet for ProfileView                        */
/* -------------------------------------------------------------------------- */

type ProfileBadgeFilter = 'all' | 'unlocked' | AchievementCategory;

interface AchievementProfileSectionProps {
  summary: AchievementSummary;
  onGoToExams: () => void;
  onOpenLeaderboard: () => void;
}

export const AchievementProfileSection: React.FC<AchievementProfileSectionProps> = ({
  summary,
  onGoToExams,
  onOpenLeaderboard,
}) => {
  const [activeFilter, setActiveFilter] = useState<ProfileBadgeFilter>('all');
  const [selectedBadgeId, setSelectedBadgeId] = useState<AchievementBadgeId | null>(null);

  const filteredBadges = useMemo(() => {
    if (activeFilter === 'all') return summary.badges;
    if (activeFilter === 'unlocked') return summary.unlockedBadges;
    return summary.badges.filter((b) => b.category === activeFilter);
  }, [activeFilter, summary]);

  const inspectedBadge = useMemo(() => {
    if (selectedBadgeId) {
      return summary.badges.find((b) => b.id === selectedBadgeId) ?? null;
    }
    return summary.unlockedBadges[0] ?? summary.nextMilestone ?? summary.badges[0] ?? null;
  }, [selectedBadgeId, summary]);

  const filterButtons: Array<{ id: ProfileBadgeFilter; label: string; count: number }> = [
    { id: 'all', label: 'Tất cả', count: summary.totalCount },
    { id: 'unlocked', label: 'Đã mở khóa', count: summary.unlockedCount },
    {
      id: 'practice',
      label: ACHIEVEMENT_CATEGORY_LABELS.practice,
      count: summary.categoryCounts.practice.total,
    },
    {
      id: 'excellence',
      label: ACHIEVEMENT_CATEGORY_LABELS.excellence,
      count: summary.categoryCounts.excellence.total,
    },
    {
      id: 'ranking',
      label: ACHIEVEMENT_CATEGORY_LABELS.ranking,
      count: summary.categoryCounts.ranking.total,
    },
    {
      id: 'consistency',
      label: ACHIEVEMENT_CATEGORY_LABELS.consistency,
      count: summary.categoryCounts.consistency.total,
    },
  ];

  return (
    <section
      id="profile-achievements-section"
      aria-labelledby="profile-achievements-heading"
      className="surface-card rounded-2xl p-6 space-y-6 scroll-mt-24"
    >
      {/* Top Header + Progress Overview */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-100 pb-5">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-bold text-blue-700">Bộ sưu tập Huy hiệu số</span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums">
              Kim cương {summary.tierCounts.platinum.unlocked}/{summary.tierCounts.platinum.total}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums">
              Vàng {summary.tierCounts.gold.unlocked}/{summary.tierCounts.gold.total}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums">
              Bạc {summary.tierCounts.silver.unlocked}/{summary.tierCounts.silver.total}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono tabular-nums">
              Đồng {summary.tierCounts.bronze.unlocked}/{summary.tierCounts.bronze.total}
            </span>
          </div>
          <h2
            id="profile-achievements-heading"
            className="text-xl font-extrabold text-slate-900 tracking-tight"
          >
            Thành tích & Cột mốc HKICO ({summary.unlockedCount}/{summary.totalCount})
          </h2>
          <p className="text-sm text-slate-600">
            Hoàn thành các cột mốc luyện đề, chuỗi ngày học tập, điểm số xuất sắc và thứ hạng Bảng xếp hạng để tự động mở khóa huy hiệu số.
          </p>
        </div>

        <div className="w-full lg:w-72 shrink-0 space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-600">Tiến độ sưu tập</span>
            <span className="font-mono font-bold tabular-nums text-blue-700">
              {summary.completionPercent}%
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-blue-700 transition-all duration-300"
              style={{ width: `${summary.completionPercent}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-[11.5px] text-slate-500">
            <span>
              {summary.bestLeaderboardRank !== null
                ? `Xếp hạng cao nhất: #${summary.bestLeaderboardRank}`
                : 'Chưa có thứ hạng trên Bảng xếp hạng'}
            </span>
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="font-semibold text-blue-700 hover:underline cursor-pointer"
            >
              Xem BXH →
            </button>
          </div>
        </div>
      </div>

      {/* Category Filter Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div
          role="tablist"
          aria-label="Lọc huy hiệu thành tích theo nhóm"
          className="inline-flex items-center gap-1 rounded-xl bg-slate-100/90 p-1 overflow-x-auto no-scrollbar max-w-full"
        >
          {filterButtons.map((btn) => {
            const active = activeFilter === btn.id;
            return (
              <button
                key={btn.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveFilter(btn.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {btn.label}{' '}
                <span className="font-mono text-[11px] tabular-nums text-slate-400">
                  ({btn.count})
                </span>
              </button>
            );
          })}
        </div>

        <span className="text-xs font-mono text-slate-500 tabular-nums shrink-0">
          Đang hiển thị {filteredBadges.length} huy hiệu
        </span>
      </div>

      {/* Selected Badge Inspector Strip */}
      {inspectedBadge && (
        <div className="rounded-xl border border-slate-200/85 bg-slate-50/75 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 min-w-0">
            <AchievementMedalIcon
              id={inspectedBadge.id}
              tier={inspectedBadge.tier}
              unlocked={inspectedBadge.unlocked}
              size="lg"
            />
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span className="font-bold text-slate-800">
                  Hạng {ACHIEVEMENT_TIER_LABELS[inspectedBadge.tier]}
                </span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span>{ACHIEVEMENT_CATEGORY_LABELS[inspectedBadge.category]}</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span
                  className={`font-semibold ${
                    inspectedBadge.unlocked ? 'text-emerald-700' : 'text-amber-700'
                  }`}
                >
                  {inspectedBadge.unlocked
                    ? `Đã mở khóa${
                        inspectedBadge.unlockedAt
                          ? ` ngày ${formatUnlockDateVi(inspectedBadge.unlockedAt)}`
                          : ''
                      }`
                    : 'Chưa mở khóa'}
                </span>
              </div>
              <h3 className="text-base font-extrabold text-slate-900">
                {inspectedBadge.title}
              </h3>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed">
                {inspectedBadge.description}{' '}
                <span className="text-slate-500">{inspectedBadge.tipText}</span>
              </p>
            </div>
          </div>

          <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
            <span className="font-mono text-sm font-extrabold tabular-nums text-slate-900">
              {inspectedBadge.progressLabel}
            </span>
            {!inspectedBadge.unlocked && (
              <button
                type="button"
                onClick={
                  inspectedBadge.category === 'ranking'
                    ? onOpenLeaderboard
                    : onGoToExams
                }
                className="inline-flex items-center gap-1 rounded-xl bg-blue-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors whitespace-nowrap cursor-pointer"
              >
                {inspectedBadge.category === 'ranking'
                  ? 'Xem Bảng xếp hạng'
                  : 'Luyện đề ngay'}
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Badge Cabinet Grid */}
      {filteredBadges.length === 0 ? (
        <div className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-8 text-center space-y-2">
          <p className="text-sm font-bold text-slate-900">
            Bạn chưa mở khóa huy hiệu nào trong mục này
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Hãy bắt đầu bài thi đầu tiên để nhận ngay huy hiệu Khởi đầu hành trình và tích lũy điểm lên Bảng xếp hạng.
          </p>
          <button
            type="button"
            onClick={onGoToExams}
            className="mt-1 inline-flex items-center gap-1.5 rounded-xl bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
          >
            Vào luyện đề ngay
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredBadges.map((badge) => {
            const theme = TIER_VISUALS[badge.tier];
            const isSelected = inspectedBadge?.id === badge.id;
            return (
              <button
                key={badge.id}
                type="button"
                onClick={() => setSelectedBadgeId(badge.id)}
                aria-pressed={isSelected}
                className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 bg-white ring-2 ring-blue-600/15 shadow-xs'
                    : badge.unlocked
                    ? `${theme.surfaceTint} hover:border-slate-300 hover:shadow-xs`
                    : 'border-slate-200/80 bg-white hover:border-slate-300'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <AchievementMedalIcon
                      id={badge.id}
                      tier={badge.tier}
                      unlocked={badge.unlocked}
                      size="md"
                    />
                    <div className="text-right space-y-0.5">
                      <span
                        className={`block text-[11px] font-bold ${
                          badge.unlocked ? theme.accentText : 'text-slate-400'
                        }`}
                      >
                        Hạng {ACHIEVEMENT_TIER_LABELS[badge.tier]}
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
                          badge.unlocked ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        {badge.unlocked ? (
                          <>
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            Đã đạt
                          </>
                        ) : (
                          <>
                            <Lock className="h-3 w-3" aria-hidden="true" />
                            Đang tiến hành
                          </>
                        )}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-extrabold text-slate-900 leading-snug">
                      {badge.title}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1 line-clamp-2 leading-relaxed">
                      {badge.requirementText}
                    </p>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-200/70 space-y-1.5">
                  <div className="flex items-center justify-between text-[11.5px]">
                    <span className="font-mono font-semibold tabular-nums text-slate-700">
                      {badge.progressLabel}
                    </span>
                    <span className="font-mono tabular-nums text-slate-500">
                      {badge.unlocked && badge.unlockedAt
                        ? formatUnlockDateVi(badge.unlockedAt)
                        : `${badge.progressPercent}%`}
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-200/80 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all ${
                        badge.unlocked ? theme.progressBar : 'bg-blue-600/80'
                      }`}
                      style={{ width: `${badge.progressPercent}%` }}
                    />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
