import React from 'react';
import { MascotId, MASCOT_CATALOG_MAP } from '../utils/weeklyLoginAndMascots';

interface MascotArtworkBadgeProps {
  mascotId: MascotId;
  className?: string;
}

/**
 * Lightweight 3D-shaded SVG portrait badge for all 8 mascots.
 * Used in Store grid cards, 7-day check-in grand prize, and drawers
 * so we never exceed browser WebGL context limits while keeping crisp artwork.
 */
export const MascotArtworkBadge: React.FC<MascotArtworkBadgeProps> = ({
  mascotId,
  className = 'h-16 w-16',
}) => {
  const meta = MASCOT_CATALOG_MAP.get(mascotId);
  const gradClass = meta?.accentGradient ?? 'from-[#0B2242] to-[#0099D6]';

  return (
    <div
      className={`relative inline-flex items-center justify-center rounded-2xl bg-gradient-to-br ${gradClass} p-1.5 shadow-md overflow-hidden shrink-0 ${className}`}
      aria-hidden="true"
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_20%,rgba(255,255,255,0.4),transparent_60%)]" />
      <svg viewBox="0 0 80 80" className="relative h-full w-full drop-shadow-sm">
        {mascotId === 'owl' && (
          <g>
            <ellipse cx="40" cy="48" rx="22" ry="22" fill="#0B2242" />
            <ellipse cx="40" cy="52" rx="14" ry="14" fill="#F8FAFC" />
            <polygon points="22,26 17,12 31,20" fill="#FF8800" />
            <polygon points="58,26 63,12 49,20" fill="#FF8800" />
            <circle cx="40" cy="31" r="18" fill="#164E8C" />
            <circle cx="32" cy="31" r="8" fill="#F8FAFC" stroke="#FF8800" strokeWidth="2.8" />
            <circle cx="48" cy="31" r="8" fill="#F8FAFC" stroke="#FF8800" strokeWidth="2.8" />
            <circle cx="32" cy="31" r="3.5" fill="#0B2242" />
            <circle cx="48" cy="31" r="3.5" fill="#0B2242" />
            <circle cx="33.5" cy="29.5" r="1.4" fill="#38BDF8" />
            <circle cx="49.5" cy="29.5" r="1.4" fill="#38BDF8" />
            <polygon points="40,36 36,42 44,42" fill="#F59E0B" />
            <polygon points="40,48 35,54 40,60 45,54" fill="#38BDF8" />
          </g>
        )}

        {mascotId === 'bot' && (
          <g>
            <line x1="40" y1="10" x2="40" y2="20" stroke="#CBD5E1" strokeWidth="3" strokeLinecap="round" />
            <circle cx="40" cy="10" r="4.5" fill="#FF8800" />
            <rect x="20" y="20" width="40" height="28" rx="12" fill="#F8FAFC" />
            <rect x="25" y="26" width="30" height="15" rx="6" fill="#0B2242" />
            <circle cx="33" cy="33.5" r="3.8" fill="#38BDF8" />
            <circle cx="47" cy="33.5" r="3.8" fill="#38BDF8" />
            <rect x="14" y="29" width="6" height="10" rx="3" fill="#FF8800" />
            <rect x="60" y="29" width="6" height="10" rx="3" fill="#FF8800" />
            <rect x="24" y="50" width="32" height="20" rx="9" fill="#E2E8F0" />
            <polygon points="40,54 35,60 40,66 45,60" fill="#0099D6" />
          </g>
        )}

        {mascotId === 'cyber_cat' && (
          <g>
            <polygon points="21,29 19,10 35,21" fill="#0F2A4A" />
            <polygon points="23,26 22,15 32,21" fill="#2DD4BF" />
            <polygon points="59,29 61,10 45,21" fill="#0F2A4A" />
            <polygon points="57,26 58,15 48,21" fill="#2DD4BF" />
            <ellipse cx="40" cy="36" rx="22" ry="18" fill="#F8FAFC" />
            <rect x="23" y="28" width="34" height="13" rx="6" fill="#0F2A4A" />
            <circle cx="32" cy="34.5" r="3.8" fill="#2DD4BF" />
            <circle cx="48" cy="34.5" r="3.8" fill="#2DD4BF" />
            <polygon points="40,42 37,45 43,45" fill="#FB7185" />
            <rect x="26" y="53" width="28" height="16" rx="8" fill="#0F2A4A" />
            <rect x="26" y="52" width="28" height="4" rx="2" fill="#2DD4BF" />
            <circle cx="40" cy="57" r="4.5" fill="#F59E0B" />
          </g>
        )}

        {mascotId === 'astro_shiba' && (
          <g>
            <circle cx="40" cy="36" r="24" fill="#BAE6FD" fillOpacity="0.32" stroke="#FFFFFF" strokeWidth="2.4" />
            <polygon points="24,25 22,14 33,20" fill="#EA8C34" />
            <polygon points="56,25 58,14 47,20" fill="#EA8C34" />
            <circle cx="40" cy="35" r="16" fill="#EA8C34" />
            <ellipse cx="40" cy="40" rx="11" ry="8" fill="#FEF3C7" />
            <circle cx="34" cy="33" r="2.7" fill="#0F172A" />
            <circle cx="46" cy="33" r="2.7" fill="#0F172A" />
            <circle cx="40" cy="38" r="2.8" fill="#0F172A" />
            <rect x="22" y="57" width="36" height="15" rx="7" fill="#F8FAFC" />
            <rect x="25" y="55" width="30" height="4" rx="2" fill="#FF8800" />
            <circle cx="40" cy="64" r="3.5" fill="#FF8800" />
          </g>
        )}

        {mascotId === 'mecha_dino' && (
          <g>
            <polygon points="34,16 38,8 42,16" fill="#FACC15" />
            <polygon points="44,18 49,10 52,19" fill="#FACC15" />
            <rect x="21" y="18" width="38" height="28" rx="11" fill="#10B981" />
            <circle cx="32" cy="30" r="7" fill="#FFFFFF" stroke="#0B2242" strokeWidth="2.5" />
            <circle cx="48" cy="30" r="7" fill="#FFFFFF" stroke="#0B2242" strokeWidth="2.5" />
            <line x1="39" y1="30" x2="41" y2="30" stroke="#0B2242" strokeWidth="2.5" />
            <circle cx="32" cy="30" r="3" fill="#0B2242" />
            <circle cx="48" cy="30" r="3" fill="#0B2242" />
            <path d="M33 40 Q40 44 47 40" stroke="#064E3B" strokeWidth="2.4" fill="none" strokeLinecap="round" />
            <rect x="25" y="48" width="30" height="22" rx="10" fill="#059669" />
            <ellipse cx="40" cy="59" rx="9" ry="8" fill="#D1FAE5" />
          </g>
        )}

        {mascotId === 'crystal_unicorn' && (
          <g>
            <polygon points="40,6 34,24 46,24" fill="#FDE047" stroke="#F59E0B" strokeWidth="1.5" />
            <polygon points="24,25 20,14 31,22" fill="#FDF4FF" />
            <polygon points="56,25 60,14 49,22" fill="#FDF4FF" />
            <circle cx="24" cy="32" r="7" fill="#F472B6" />
            <circle cx="56" cy="32" r="7" fill="#A78BFA" />
            <circle cx="40" cy="37" r="18" fill="#FDF4FF" />
            <circle cx="33" cy="36" r="3.4" fill="#7C3AED" />
            <circle cx="47" cy="36" r="3.4" fill="#7C3AED" />
            <circle cx="34.2" cy="34.8" r="1.2" fill="#FFFFFF" />
            <circle cx="48.2" cy="34.8" r="1.2" fill="#FFFFFF" />
            <ellipse cx="28" cy="42" rx="3.2" ry="2" fill="#FB7185" fillOpacity="0.65" />
            <ellipse cx="52" cy="42" rx="3.2" ry="2" fill="#FB7185" fillOpacity="0.65" />
            <rect x="26" y="54" width="28" height="16" rx="8" fill="#F5D0FE" />
            <polygon points="40,56 36,62 40,68 44,62" fill="#EC4899" />
          </g>
        )}

        {mascotId === 'santa_reindeer' && (
          <g>
            <path d="M26 24 L17 11 M21 17 L13 18" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M54 24 L63 11 M59 17 L67 18" stroke="#F59E0B" strokeWidth="3.2" strokeLinecap="round" />
            <polygon points="29,23 43,7 53,23" fill="#DC2626" />
            <rect x="26" y="21" width="28" height="5" rx="2.5" fill="#FFFFFF" />
            <circle cx="44" cy="8" r="4" fill="#FFFFFF" />
            <circle cx="40" cy="39" r="17" fill="#8B5A2B" />
            <ellipse cx="40" cy="45" rx="11" ry="8" fill="#FDE68A" />
            <circle cx="33" cy="36" r="2.8" fill="#0F172A" />
            <circle cx="47" cy="36" r="2.8" fill="#0F172A" />
            <circle cx="40" cy="43" r="4.8" fill="#EF4444" />
            <circle cx="38.6" cy="41.5" r="1.4" fill="#FFFFFF" />
            <rect x="25" y="55" width="30" height="6" rx="3" fill="#15803D" />
            <circle cx="40" cy="60" r="4" fill="#F59E0B" />
          </g>
        )}

        {mascotId === 'golden_dragon' && (
          <g>
            <polygon points="22,30 10,44 26,48" fill="#DC2626" />
            <polygon points="58,30 70,44 54,48" fill="#DC2626" />
            <polygon points="26,23 19,9 33,19" fill="#DC2626" />
            <polygon points="54,23 61,9 47,19" fill="#DC2626" />
            <polygon points="32,19 36,11 40,17 44,11 48,19" fill="#FDE047" stroke="#B45309" strokeWidth="1.2" />
            <circle cx="40" cy="36" r="18" fill="#FBBF24" />
            <circle cx="33" cy="34" r="3.8" fill="#0EA5E9" />
            <circle cx="47" cy="34" r="3.8" fill="#0EA5E9" />
            <circle cx="34.2" cy="32.6" r="1.3" fill="#FFFFFF" />
            <circle cx="48.2" cy="32.6" r="1.3" fill="#FFFFFF" />
            <path d="M33 44 Q40 48 47 44" stroke="#92400E" strokeWidth="2.3" fill="none" strokeLinecap="round" />
            <rect x="26" y="53" width="28" height="17" rx="8" fill="#D97706" />
            <polygon points="40,55 35,61 40,67 45,61" fill="#38BDF8" />
          </g>
        )}
      </svg>
    </div>
  );
};
