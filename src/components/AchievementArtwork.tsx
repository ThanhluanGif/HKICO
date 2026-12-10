import React from 'react';
import type { VirtualRewardItem } from '../utils/roleHubLogic';
import { StudentAvatar } from './StudentAvatar';

interface BadgeMedalArtProps {
  badgeId: string;
  earned: boolean;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_PX: Record<'sm' | 'md' | 'lg', number> = {
  sm: 36,
  md: 52,
  lg: 64,
};

interface Palette {
  outerFill: string;
  outerStroke: string;
  innerFill: string;
  accent: string;
  ink: string;
}

const LOCKED_PALETTE: Palette = {
  outerFill: '#F1F5F9',
  outerStroke: '#CBD5E1',
  innerFill: '#FFFFFF',
  accent: '#94A3B8',
  ink: '#64748B',
};

const EARNED_PALETTES: Record<string, Palette> = {
  first_step: {
    outerFill: '#E0F2FE',
    outerStroke: '#0284C7',
    innerFill: '#0B2242',
    accent: '#38BDF8',
    ink: '#FFFFFF',
  },
  streak_3: {
    outerFill: '#FEF3C7',
    outerStroke: '#D97706',
    innerFill: '#FFFBEB',
    accent: '#D97706',
    ink: '#92400E',
  },
  streak_7: {
    outerFill: '#E0E7FF',
    outerStroke: '#4338CA',
    innerFill: '#1E1B4B',
    accent: '#818CF8',
    ink: '#FFFFFF',
  },
  comeback_improve: {
    outerFill: '#D1FAE5',
    outerStroke: '#059669',
    innerFill: '#ECFDF5',
    accent: '#059669',
    ink: '#065F46',
  },
  bug_hunter: {
    outerFill: '#CFFAFE',
    outerStroke: '#0891B2',
    innerFill: '#0B2242',
    accent: '#22D3EE',
    ink: '#FFFFFF',
  },
  accuracy_80: {
    outerFill: '#FFE4E6',
    outerStroke: '#E11D48',
    innerFill: '#FFF1F2',
    accent: '#E11D48',
    ink: '#9F1239',
  },
  perfect_100: {
    outerFill: '#FEF3C7',
    outerStroke: '#B45309',
    innerFill: '#0B2242',
    accent: '#FBBF24',
    ink: '#FEF3C7',
  },
  arena_fighter: {
    outerFill: '#DBEAFE',
    outerStroke: '#1D4ED8',
    innerFill: '#0B2242',
    accent: '#F59E0B',
    ink: '#FFFFFF',
  },
};

/**
 * Hand-crafted geometric Olympic medallion SVG for each of the 8 HKICO badges.
 * Zero Unicode emojis and zero generic AI sparkle icons.
 */
export const BadgeMedalArt: React.FC<BadgeMedalArtProps> = ({
  badgeId,
  earned,
  size = 'md',
}) => {
  const px = SIZE_PX[size];
  const p = earned ? EARNED_PALETTES[badgeId] ?? EARNED_PALETTES.first_step : LOCKED_PALETTE;

  return (
    <svg
      width={px}
      height={px}
      viewBox="0 0 56 56"
      fill="none"
      aria-hidden="true"
      className="shrink-0 select-none"
    >
      {badgeId === 'first_step' && (
        <>
          <polygon
            points="28,3 49,15 49,41 28,53 7,41 7,15"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <polygon
            points="28,9 43,18 43,38 28,47 13,38 13,18"
            fill={p.innerFill}
          />
          <path
            d="M21 33L28 25L35 33"
            stroke={p.accent}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.5 25L28 19L33.5 25"
            stroke={p.ink}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <line
            x1="21"
            y1="38"
            x2="35"
            y2="38"
            stroke={p.accent}
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </>
      )}

      {badgeId === 'streak_3' && (
        <>
          <circle
            cx="28"
            cy="28"
            r="24"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <circle
            cx="28"
            cy="28"
            r="19"
            fill={p.innerFill}
            stroke={p.outerStroke}
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />
          {/* 3 rising daily rhythm columns */}
          <rect x="17" y="29" width="5" height="9" rx="1.8" fill={p.accent} opacity="0.65" />
          <rect x="25.5" y="23" width="5" height="15" rx="1.8" fill={p.accent} opacity="0.85" />
          <rect x="34" y="17" width="5" height="21" rx="1.8" fill={p.ink} />
          <circle cx="36.5" cy="13.5" r="2.2" fill={p.accent} />
        </>
      )}

      {badgeId === 'streak_7' && (
        <>
          <polygon
            points="19,4 37,4 52,19 52,37 37,52 19,52 4,37 4,19"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <polygon
            points="21,10 35,10 46,21 46,35 35,46 21,46 10,35 10,21"
            fill={p.innerFill}
          />
          {/* 7 day perimeter nodes */}
          {[0, 1, 2, 3, 4, 5, 6].map((idx) => {
            const angle = (-90 + idx * (360 / 7)) * (Math.PI / 180);
            const cx = 28 + Math.cos(angle) * 14.2;
            const cy = 28 + Math.sin(angle) * 14.2;
            return <circle key={idx} cx={cx} cy={cy} r="1.7" fill={p.accent} />;
          })}
          <text
            x="28"
            y="33"
            textAnchor="middle"
            fill={p.ink}
            fontSize="14"
            fontWeight="800"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            7D
          </text>
        </>
      )}

      {badgeId === 'comeback_improve' && (
        <>
          <path
            d="M28 4L48 11V29C48 40.5 39.2 48.2 28 52C16.8 48.2 8 40.5 8 29V11L28 4Z"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <path
            d="M28 10L42.5 15V28.5C42.5 37.2 36.2 43.2 28 46.2C19.8 43.2 13.5 37.2 13.5 28.5V15L28 10Z"
            fill={p.innerFill}
          />
          <path
            d="M17 34L24 27L29 31L38 20"
            stroke={p.accent}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M32 20H38V26"
            stroke={p.ink}
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {badgeId === 'bug_hunter' && (
        <>
          <circle
            cx="28"
            cy="28"
            r="24"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <circle cx="28" cy="28" r="18" fill={p.innerFill} />
          {/* Precision brackets + check */}
          <path
            d="M19 20H16V36H19"
            stroke={p.accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M37 20H40V36H37"
            stroke={p.accent}
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M22.5 28.5L26.5 32.5L34.5 23.5"
            stroke={p.ink}
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </>
      )}

      {badgeId === 'accuracy_80' && (
        <>
          <circle
            cx="28"
            cy="28"
            r="24"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <circle
            cx="28"
            cy="28"
            r="17"
            fill={p.innerFill}
            stroke={p.accent}
            strokeWidth="1.8"
          />
          <line x1="28" y1="6" x2="28" y2="12" stroke={p.outerStroke} strokeWidth="2" />
          <line x1="28" y1="44" x2="28" y2="50" stroke={p.outerStroke} strokeWidth="2" />
          <line x1="6" y1="28" x2="12" y2="28" stroke={p.outerStroke} strokeWidth="2" />
          <line x1="44" y1="28" x2="50" y2="28" stroke={p.outerStroke} strokeWidth="2" />
          <text
            x="28"
            y="32.5"
            textAnchor="middle"
            fill={p.ink}
            fontSize="12.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            80+
          </text>
        </>
      )}

      {badgeId === 'perfect_100' && (
        <>
          {/* Ribbon tails */}
          <path d="M18 39L14 53L22 49L26 53V41" fill={p.outerStroke} opacity="0.85" />
          <path d="M38 39L42 53L34 49L30 53V41" fill={p.outerStroke} opacity="0.85" />
          <circle
            cx="28"
            cy="24"
            r="20"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.4"
          />
          <circle
            cx="28"
            cy="24"
            r="15.5"
            fill={p.innerFill}
            stroke={p.accent}
            strokeWidth="1.6"
          />
          <text
            x="28"
            y="28.5"
            textAnchor="middle"
            fill={p.ink}
            fontSize="12.5"
            fontWeight="800"
            fontFamily="JetBrains Mono, ui-monospace, monospace"
          >
            100
          </text>
        </>
      )}

      {badgeId === 'arena_fighter' && (
        <>
          <path
            d="M28 3L49 11V27C49 39.8 39.8 48.8 28 53C16.2 48.8 7 39.8 7 27V11L28 3Z"
            fill={p.outerFill}
            stroke={p.outerStroke}
            strokeWidth="2.2"
          />
          <path
            d="M28 9L43.5 14.8V26.8C43.5 36.4 36.7 43.4 28 46.8C19.3 43.4 12.5 36.4 12.5 26.8V14.8L28 9Z"
            fill={p.innerFill}
          />
          <polygon
            points="28,15 36,27 28,39 20,27"
            fill="none"
            stroke={p.accent}
            strokeWidth="2.4"
          />
          <polygon points="28,21.5 31.8,27 28,32.5 24.2,27" fill={p.ink} />
        </>
      )}
    </svg>
  );
};

interface TitleCrestMiniProps {
  itemId: string;
}

const TitleCrestMini: React.FC<TitleCrestMiniProps> = ({ itemId }) => {
  if (itemId === 'title_block_master') {
    return (
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M3 5C3 3.9 3.9 3 5 3H8L9.5 4.8H11.5L13 3H15C16.1 3 17 3.9 17 5V14C17 15.1 16.1 16 15 16H13L11.5 17.8H9.5L8 16H5C3.9 16 3 15.1 3 14V5Z"
          fill="currentColor"
          opacity="0.92"
        />
      </svg>
    );
  }
  if (itemId === 'title_python_ace') {
    return (
      <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
        <path
          d="M7 5L2.5 10L7 15M13 5L17.5 10L13 15"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }
  return (
    <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <polygon
        points="10,2 17,10 10,18 3,10"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
      <circle cx="10" cy="10" r="2.2" fill="currentColor" />
    </svg>
  );
};

interface RewardSealArtProps {
  itemId: string;
}

const RewardSealArt: React.FC<RewardSealArtProps> = ({ itemId }) => {
  if (itemId === 'badge_code_craft') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <polygon
          points="32,4 56,18 56,46 32,60 8,46 8,18"
          fill="#E0F2FE"
          stroke="#0284C7"
          strokeWidth="2.4"
        />
        <polygon points="32,11 50,21.5 50,42.5 32,53 14,42.5 14,21.5" fill="#0B2242" />
        <path
          d="M25 23L19 32L25 41M39 23L45 32L39 41"
          stroke="#38BDF8"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <line
          x1="34.5"
          y1="21.5"
          x2="29.5"
          y2="42.5"
          stroke="#F8FAFC"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </svg>
    );
  }
  if (itemId === 'badge_olympiad_star') {
    return (
      <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
        <circle cx="32" cy="32" r="28" fill="#FEF3C7" stroke="#B45309" strokeWidth="2.4" />
        <circle cx="32" cy="32" r="22" fill="#0B2242" stroke="#FBBF24" strokeWidth="1.8" />
        <polygon
          points="32,14 44,32 32,50 20,32"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="2.2"
        />
        <polygon points="32,21 38,32 32,43 26,32" fill="#FDE68A" />
        <circle cx="32" cy="32" r="3" fill="#0B2242" />
      </svg>
    );
  }
  // badge_streak_hero (default)
  return (
    <svg width="64" height="64" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <polygon
        points="21,4 43,4 60,21 60,43 43,60 21,60 4,43 4,21"
        fill="#FFE4E6"
        stroke="#BE123C"
        strokeWidth="2.4"
      />
      <polygon
        points="23.5,10.5 40.5,10.5 53.5,23.5 53.5,40.5 40.5,53.5 23.5,53.5 10.5,40.5 10.5,23.5"
        fill="#881337"
      />
      <rect x="20" y="34" width="5" height="10" rx="1.5" fill="#FDA4AF" />
      <rect x="29.5" y="27" width="5" height="17" rx="1.5" fill="#FB7185" />
      <rect x="39" y="20" width="5" height="24" rx="1.5" fill="#FFFFFF" />
    </svg>
  );
};

interface RewardItemShowcaseProps {
  item: VirtualRewardItem;
  studentName: string;
  avatarId?: string;
}

/**
 * Tactile live visual preview stage for each item in Kho Phần thưởng ảo:
 * - Titles render a real mini-nameplate showing the student's actual name + ribbon.
 * - Avatar Frames render the student's actual Avatar wrapped in the live ornamental ring.
 * - Badges render a large custom Olympiad geometric SVG seal.
 */
export const RewardItemShowcase: React.FC<RewardItemShowcaseProps> = ({
  item,
  studentName,
  avatarId,
}) => {
  if (item.category === 'title') {
    return (
      <div className="relative rounded-xl border border-slate-200/80 bg-[#F6F8FB] px-3.5 py-3.5 overflow-hidden">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
          Xem trước trên hồ sơ
        </div>
        <div className="rounded-xl bg-white border border-slate-200/90 px-3 py-2.5 shadow-[0_1px_2px_rgba(15,23,42,0.04)] flex items-center gap-2.5">
          <StudentAvatar avatarId={avatarId} role="student" size="sm" />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-xs font-extrabold text-[#0B2242] truncate">
              {studentName}
            </div>
            <span
              className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-bold max-w-full ${item.ribbonClass}`}
            >
              <TitleCrestMini itemId={item.id} />
              <span className="truncate">{item.name}</span>
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (item.category === 'frame') {
    const ringStyle =
      item.id === 'frame_gold'
        ? {
            outer: '#F59E0B',
            inner: '#FDE68A',
            bg: 'from-amber-50/90 to-white',
            ringClass: 'ring-[3px] ring-amber-400 ring-offset-2 ring-offset-white',
            tag: 'VIỀN VÀNG OLYMPIC',
          }
        : item.id === 'frame_emerald'
        ? {
            outer: '#059669',
            inner: '#A7F3D0',
            bg: 'from-emerald-50/90 to-white',
            ringClass: 'ring-[3px] ring-emerald-500 ring-offset-2 ring-offset-white',
            tag: 'VIỀN LỤC BẢO',
          }
        : {
            outer: '#0284C7',
            inner: '#BAE6FD',
            bg: 'from-sky-50/90 to-white',
            ringClass: 'ring-[3px] ring-sky-500 ring-offset-2 ring-offset-white',
            tag: 'VIỀN CYBER CÔNG NGHỆ',
          };

    return (
      <div
        className={`relative rounded-xl border border-slate-200/80 bg-gradient-to-br ${ringStyle.bg} px-3.5 py-3.5 flex items-center justify-between gap-3`}
      >
        <div className="space-y-1">
          <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Xem trước khung Avatar
          </div>
          <span className="inline-block rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-700">
            {ringStyle.tag}
          </span>
        </div>
        <div className="relative flex items-center justify-center shrink-0">
          <svg
            width="68"
            height="68"
            viewBox="0 0 68 68"
            fill="none"
            aria-hidden="true"
            className="absolute inset-0 -m-2.5 pointer-events-none"
          >
            <circle
              cx="34"
              cy="34"
              r="31"
              stroke={ringStyle.outer}
              strokeWidth="1.5"
              strokeDasharray="4 4"
            />
            <circle cx="34" cy="3" r="2.2" fill={ringStyle.outer} />
            <circle cx="34" cy="65" r="2.2" fill={ringStyle.outer} />
            <circle cx="3" cy="34" r="2.2" fill={ringStyle.inner} stroke={ringStyle.outer} />
            <circle cx="65" cy="34" r="2.2" fill={ringStyle.inner} stroke={ringStyle.outer} />
          </svg>
          <div className={`rounded-full ${ringStyle.ringClass}`}>
            <StudentAvatar avatarId={avatarId} role="student" size="md" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200/80 bg-[#F6F8FB] px-3.5 py-3 flex items-center justify-between gap-3">
      <div className="space-y-1">
        <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
          Con dấu bộ sưu tập
        </div>
        <span className="inline-block rounded-md bg-white border border-slate-200 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-700">
          MÃ #{item.icon}
        </span>
      </div>
      <RewardSealArt itemId={item.id} />
    </div>
  );
};
