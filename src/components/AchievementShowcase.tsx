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
  outerGradMid: string;
  outerGradEnd: string;
  innerBg: string;
  innerEdge: string;
  rimStroke: string;
  ribbonStart: string;
  ribbonEnd: string;
  iconColor: string;
  accentText: string;
  progressBar: string;
  surfaceTint: string;
  glowClass: string;
}

const TIER_VISUALS: Record<AchievementTier, MedalVisualTheme> = {
  bronze: {
    outerGradStart: '#FBBF24',
    outerGradMid: '#D97706',
    outerGradEnd: '#78350F',
    innerBg: '#FFFBEB',
    innerEdge: '#FDE68A',
    rimStroke: '#F59E0B',
    ribbonStart: '#EF4444',
    ribbonEnd: '#991B1B',
    iconColor: '#92400E',
    accentText: 'text-amber-800',
    progressBar: 'bg-gradient-to-r from-amber-500 to-orange-600',
    surfaceTint: 'bg-gradient-to-br from-amber-50/85 via-white to-orange-50/70 border-amber-300/80',
    glowClass: 'drop-shadow-[0_6px_10px_rgba(217,119,6,0.28)]',
  },
  silver: {
    outerGradStart: '#E2E8F0',
    outerGradMid: '#94A3B8',
    outerGradEnd: '#334155',
    innerBg: '#F8FAFC',
    innerEdge: '#E2E8F0',
    rimStroke: '#CBD5E1',
    ribbonStart: '#3B82F6',
    ribbonEnd: '#1E40AF',
    iconColor: '#1E293B',
    accentText: 'text-slate-700',
    progressBar: 'bg-gradient-to-r from-slate-500 to-slate-700',
    surfaceTint: 'bg-gradient-to-br from-slate-50/90 via-white to-sky-50/60 border-slate-300/90',
    glowClass: 'drop-shadow-[0_6px_10px_rgba(51,65,85,0.24)]',
  },
  gold: {
    outerGradStart: '#FEF08A',
    outerGradMid: '#F59E0B',
    outerGradEnd: '#B45309',
    innerBg: '#FEFCE8',
    innerEdge: '#FDE047',
    rimStroke: '#FACC15',
    ribbonStart: '#F43F5E',
    ribbonEnd: '#BE123C',
    iconColor: '#854D0E',
    accentText: 'text-amber-700',
    progressBar: 'bg-gradient-to-r from-yellow-400 via-amber-500 to-orange-500',
    surfaceTint: 'bg-gradient-to-br from-yellow-50/85 via-white to-amber-50/75 border-amber-300/90',
    glowClass: 'drop-shadow-[0_6px_12px_rgba(245,158,11,0.34)]',
  },
  platinum: {
    outerGradStart: '#93C5FD',
    outerGradMid: '#3B82F6',
    outerGradEnd: '#1E1B4B',
    innerBg: '#EFF6FF',
    innerEdge: '#BFDBFE',
    rimStroke: '#60A5FA',
    ribbonStart: '#8B5CF6',
    ribbonEnd: '#4338CA',
    iconColor: '#1D4ED8',
    accentText: 'text-blue-700',
    progressBar: 'bg-gradient-to-r from-cyan-500 via-blue-600 to-indigo-600',
    surfaceTint: 'bg-gradient-to-br from-sky-50/85 via-white to-indigo-50/75 border-blue-300/90',
    glowClass: 'drop-shadow-[0_6px_14px_rgba(37,99,235,0.34)]',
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
  const uid = `${id}-${tier}-${size}`;
  const gradId = `medal-grad-${uid}`;
  const domeId = `medal-dome-${uid}`;
  const ribbonId = `medal-rib-${uid}`;
  const dimClass =
    size === 'sm'
      ? 'h-12 w-12'
      : size === 'lg'
      ? 'h-18 w-18'
      : 'h-14 w-14';
  const iconClass =
    size === 'sm'
      ? 'h-4.5 w-4.5'
      : size === 'lg'
      ? 'h-7 w-7'
      : 'h-5.5 w-5.5';

  return (
    <div
      className={`relative inline-flex ${dimClass} shrink-0 items-center justify-center select-none transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-3`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 68 72"
        className={`h-full w-full ${
          unlocked
            ? theme.glowClass
            : 'drop-shadow-[0_2px_4px_rgba(15,23,42,0.1)]'
        }`}
        fill="none"
      >
        <defs>
          <linearGradient id={gradId} x1="10" y1="8" x2="58" y2="66" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={unlocked ? theme.outerGradStart : '#E2E8F0'} />
            <stop offset="52%" stopColor={unlocked ? theme.outerGradMid : '#CBD5E1'} />
            <stop offset="100%" stopColor={unlocked ? theme.outerGradEnd : '#94A3B8'} />
          </linearGradient>
          <radialGradient id={domeId} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="65%" stopColor={unlocked ? theme.innerBg : '#F8FAFC'} />
            <stop offset="100%" stopColor={unlocked ? theme.innerEdge : '#E2E8F0'} />
          </radialGradient>
          <linearGradient id={ribbonId} x1="20" y1="2" x2="48" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={unlocked ? theme.ribbonStart : '#CBD5E1'} />
            <stop offset="100%" stopColor={unlocked ? theme.ribbonEnd : '#94A3B8'} />
          </linearGradient>
        </defs>

        {/* Top 3D Olympiad Ribbon */}
        <path
          d="M21 4H47L42 17H26L21 4Z"
          fill={`url(#${ribbonId})`}
          opacity={unlocked ? 1 : 0.5}
        />
        <rect
          x="25"
          y="3"
          width="18"
          height="3"
          rx="1.5"
          fill="#FFFFFF"
          opacity={unlocked ? 0.45 : 0.25}
        />

        {/* Extruded 3D bottom edge shadow */}
        <path
          d="M34 14L57 24.5V43.5C57 55.6 47.1 63.9 34 67.8C20.9 63.9 11 55.6 11 43.5V24.5L34 14Z"
          fill={unlocked ? theme.outerGradEnd : '#94A3B8'}
          opacity={unlocked ? 0.9 : 0.45}
        />

        {/* Main 3D Metallic/Crystal Hex-Shield */}
        <path
          d="M34 11L57 21.8V40.8C57 52.8 47.1 61 34 64.8C20.9 61 11 52.8 11 40.8V21.8L34 11Z"
          fill={`url(#${gradId})`}
          opacity={unlocked ? 1 : 0.65}
        />

        {/* Inner 3D Recessed Dome */}
        <path
          d="M34 16.5L51.5 25V40C51.5 49.4 43.8 56 34 59.2C24.2 56 16.5 49.4 16.5 40V25L34 16.5Z"
          fill={`url(#${domeId})`}
          stroke={unlocked ? theme.rimStroke : '#CBD5E1'}
          strokeWidth="1.8"
          strokeDasharray={unlocked ? undefined : '3 2.5'}
        />

        {/* Glossy 3D Specular Glass Highlight */}
        {unlocked && (
          <path
            d="M20 26.5L34 19.5L47 25.5C41 29.5 27 32 20 35V26.5Z"
            fill="#FFFFFF"
            opacity="0.48"
          />
        )}

        {/* Twinkling 3D Star Sparkles */}
        {unlocked && (
          <>
            <path
              d="M57 14L58.4 10.6L59.8 14L63.2 15.4L59.8 16.8L58.4 20.2L57 16.8L53.6 15.4Z"
              fill="#FACC15"
            />
            <circle cx="11" cy="19" r="1.8" fill="#FFFFFF" opacity="0.85" />
          </>
        )}
      </svg>

      <span
        className="absolute inset-0 pt-2 flex items-center justify-center drop-shadow-[0_1px_1px_rgba(255,255,255,0.8)]"
        style={{ color: unlocked ? theme.iconColor : '#94A3B8' }}
      >
        {renderBadgeGlyph(id, iconClass)}
      </span>
      {!unlocked && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-slate-200 text-slate-600 ring-2 ring-white shadow-2xs">
          <Lock className="h-2.5 w-2.5" />
        </span>
      )}
      {unlocked && (
        <span className="absolute -bottom-0.5 -right-0.5 flex h-4.5 w-4.5 items-center justify-center rounded-full bg-emerald-600 text-white ring-2 ring-white shadow-xs">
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
                data-mascot-title={`Huy hiệu: ${badge.title}`}
                data-mascot-guide={
                  badge.unlocked
                    ? `Chúc mừng bạn đã đạt huy hiệu ${badge.title}! Bấm để xem toàn bộ tủ huy hiệu STEAM & Olympiad.`
                    : `${badge.description} (${badge.progressLabel}) — Hãy tiếp tục luyện tập để mở khóa huy hiệu này nhé!`
                }
                className={`group surface-3d-sheen steam-badge-3d flex flex-col justify-between rounded-xl border p-3.5 text-left transition-all duration-200 cursor-pointer ${
                  badge.unlocked
                    ? `${theme.surfaceTint}`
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
                className={`group surface-3d-sheen flex flex-col justify-between rounded-2xl border p-4 text-left transition-all duration-200 cursor-pointer hover:-translate-y-0.5 ${
                  isSelected
                    ? 'border-blue-600 bg-white ring-2 ring-blue-600/15 shadow-sm'
                    : badge.unlocked
                    ? `${theme.surfaceTint} hover:border-slate-300 hover:shadow-md`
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
