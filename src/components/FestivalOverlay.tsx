import React, { useMemo } from 'react';
import { X } from 'lucide-react';
import { FestivalThemeDefinition } from '../utils/festivalThemes';
import { FestivalAnimatedIcon } from './FestivalAnimatedIcons';

interface FestivalOverlayProps {
  theme: FestivalThemeDefinition;
  enabled: boolean;
  disabled?: boolean;
}

interface ParticleConfig {
  id: number;
  leftPct: number;
  delaySec: number;
  durationSec: number;
  driftPx: number;
  sizePx: number;
  symbol: string;
  color: string;
}

function buildDeterministicParticles(theme: FestivalThemeDefinition, count: number): ParticleConfig[] {
  const symbols = theme.particleSymbols.length > 0 ? theme.particleSymbols : ['✦'];
  const colors = theme.particleColors.length > 0 ? theme.particleColors : ['#FFFFFF'];
  const items: ParticleConfig[] = [];
  for (let i = 0; i < count; i++) {
    const seed = (i * 37 + 13) % 100;
    items.push({
      id: i,
      leftPct: ((i * 100) / count + (seed % 7)) % 98,
      delaySec: -((i * 1.15) % 14),
      durationSec: 9 + (seed % 8),
      driftPx: (seed % 2 === 0 ? 1 : -1) * (18 + (seed % 34)),
      sizePx: 13 + (seed % 11),
      symbol: symbols[i % symbols.length],
      color: colors[i % colors.length],
    });
  }
  return items;
}

/**
 * Full-screen non-interactive Vietnamese festival atmosphere overlay.
 * Automatically pauses during exams or when user turns off animations.
 */
export const FestivalOverlay: React.FC<FestivalOverlayProps> = ({
  theme,
  enabled,
  disabled = false,
}) => {
  const isRising =
    theme.animationKind === 'childrens_balloons' ||
    theme.animationKind === 'mid_autumn_lanterns' ||
    theme.animationKind === 'valentine_hearts';

  const particles = useMemo(
    () => (theme.id === 'default' ? [] : buildDeterministicParticles(theme, 20)),
    [theme]
  );

  if (!enabled || disabled || theme.id === 'default' || theme.animationKind === 'none') {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-20 overflow-hidden select-none"
    >
      {/* Top Festive Garland Lights / Flags Strip */}
      {theme.topGarlandColors.length > 0 && (
        <div className="absolute top-0 left-0 right-0 flex items-start justify-around px-4 pt-0.5 opacity-85">
          {Array.from({ length: 14 }).map((_, idx) => {
            const bulbColor = theme.topGarlandColors[idx % theme.topGarlandColors.length];
            const isFlag =
              theme.animationKind === 'national_flags_fireworks' ||
              theme.animationKind === 'flags_peace_doves';
            return (
              <div
                key={idx}
                className="festival-twinkle-bulb flex flex-col items-center"
                style={{ animationDelay: `${(idx % 5) * 0.35}s` }}
              >
                <span className="h-2 w-0.5 bg-slate-500/40" />
                {isFlag ? (
                  <svg viewBox="0 0 24 16" className="h-3.5 w-5 drop-shadow-xs">
                    <rect width="24" height="16" rx="2" fill="#DC2626" />
                    <polygon
                      points="12,3 13.5,7.2 18,7.2 14.3,9.8 15.7,14 12,11.4 8.3,14 9.7,9.8 6,7.2 10.5,7.2"
                      fill="#FACC15"
                    />
                  </svg>
                ) : (
                  <span
                    className="h-2.5 w-2.5 rounded-full shadow-sm"
                    style={{
                      backgroundColor: bulbColor,
                      boxShadow: `0 0 8px ${bulbColor}`,
                    }}
                  />
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* CHRISTMAS SPECIAL: Flying Santa Claus & Reindeer Sleigh across top sky! */}
      {theme.animationKind === 'christmas_santa_snow' && (
        <div className="festival-santa-sleigh">
          <svg
            viewBox="0 0 270 76"
            className="w-[215px] sm:w-[260px] h-auto drop-shadow-[0_6px_14px_rgba(11,34,66,0.28)]"
          >
            {/* Magic stardust trail */}
            <circle cx="14" cy="48" r="3" fill="#FEF08A" opacity="0.85" />
            <circle cx="28" cy="40" r="2.2" fill="#BAE6FD" opacity="0.8" />
            <circle cx="42" cy="52" r="2.5" fill="#FDE047" opacity="0.85" />

            {/* Santa's Red & Gold Sleigh */}
            <g transform="translate(36, 16)">
              {/* Sleigh runners */}
              <path
                d="M4 44 Q28 49 62 44 Q72 42 75 34"
                stroke="#F59E0B"
                strokeWidth="3.2"
                fill="none"
                strokeLinecap="round"
              />
              <line x1="16" y1="36" x2="16" y2="44" stroke="#F59E0B" strokeWidth="2.5" />
              <line x1="50" y1="36" x2="50" y2="44" stroke="#F59E0B" strokeWidth="2.5" />

              {/* Gift Sack */}
              <ellipse cx="21" cy="24" rx="13" ry="11" fill="#15803D" />
              <rect x="13" y="13" width="8" height="8" rx="1.5" fill="#FACC15" />
              <rect x="22" y="11" width="7" height="7" rx="1.5" fill="#38BDF8" />

              {/* Santa Claus */}
              <circle cx="45" cy="14" r="7.5" fill="#FED7AA" />
              {/* Santa Beard */}
              <path d="M39 16 Q45 25 51 16 Z" fill="#FFFFFF" />
              {/* Santa Hat */}
              <path d="M37 11 Q44 0 53 10 Z" fill="#DC2626" />
              <circle cx="37" cy="11" r="2.5" fill="#FFFFFF" />
              <rect x="38" y="9" width="14" height="3" rx="1.5" fill="#FFFFFF" />
              {/* Santa Coat */}
              <path d="M36 21 Q45 19 54 22 L54 34 L36 34 Z" fill="#DC2626" />

              {/* Sleigh Body */}
              <path
                d="M6 25 Q12 39 28 39 L58 39 Q69 39 70 25 L57 25 Q54 31 44 31 L20 31 Q13 31 11 23 Z"
                fill="#B91C1C"
                stroke="#FACC15"
                strokeWidth="1.6"
              />
            </g>

            {/* Reins connecting Sleigh to Reindeer */}
            <path
              d="M104 42 Q132 37 162 39"
              stroke="#F59E0B"
              strokeWidth="1.8"
              fill="none"
            />
            <path
              d="M104 42 Q158 32 214 36"
              stroke="#F59E0B"
              strokeWidth="1.5"
              fill="none"
              opacity="0.8"
            />

            {/* Back Reindeer */}
            <g transform="translate(148, 22)">
              <ellipse cx="18" cy="22" rx="13" ry="7.5" fill="#92400E" />
              <line x1="10" y1="28" x2="6" y2="39" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
              <line x1="25" y1="28" x2="31" y2="38" stroke="#78350F" strokeWidth="2.6" strokeLinecap="round" />
              <circle cx="31" cy="13" r="6" fill="#92400E" />
              <path d="M30 8 L27 1 M32 7 L36 2" stroke="#F59E0B" strokeWidth="1.8" strokeLinecap="round" />
              <circle cx="37" cy="13" r="2" fill="#0F172A" />
              <rect x="24" y="16" width="8" height="3" rx="1.5" fill="#DC2626" />
            </g>

            {/* Lead Rudolph Reindeer with Glowing Red Nose! */}
            <g transform="translate(202, 18)">
              <ellipse cx="18" cy="22" rx="14" ry="8" fill="#8B5A2B" />
              <line x1="10" y1="28" x2="5" y2="40" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
              <line x1="25" y1="28" x2="33" y2="39" stroke="#78350F" strokeWidth="2.8" strokeLinecap="round" />
              <circle cx="32" cy="13" r="6.5" fill="#8B5A2B" />
              <path d="M31 7 L27 0 M33 6 L38 0" stroke="#FACC15" strokeWidth="2" strokeLinecap="round" />
              <circle cx="39" cy="13.5" r="3" fill="#EF4444" />
              <circle cx="39" cy="13.5" r="5.5" fill="#EF4444" opacity="0.32" />
              <rect x="24" y="16" width="9" height="3.2" rx="1.5" fill="#16A34A" />
              <circle cx="31" cy="19.5" r="1.8" fill="#FACC15" />
            </g>
          </svg>
        </div>
      )}

      {/* TẾT NGUYÊN ĐÁN SPECIAL: Swaying Corner Red Lanterns & Firework Sparkles */}
      {theme.animationKind === 'tet_blossoms_fireworks' && (
        <>
          <div className="festival-sway-ornament absolute top-14 left-4 hidden sm:block">
            <svg viewBox="0 0 56 96" className="h-20 w-12 drop-shadow-md">
              <line x1="28" y1="0" x2="28" y2="16" stroke="#FACC15" strokeWidth="2.5" />
              <rect x="18" y="15" width="20" height="6" rx="2" fill="#F59E0B" />
              <ellipse cx="28" cy="40" rx="20" ry="22" fill="#DC2626" stroke="#FACC15" strokeWidth="2" />
              <text x="28" y="45" textAnchor="middle" fill="#FEF08A" fontSize="14" fontWeight="800">
                Tết
              </text>
              <rect x="18" y="60" width="20" height="5" rx="2" fill="#F59E0B" />
              <line x1="28" y1="65" x2="28" y2="88" stroke="#EF4444" strokeWidth="3" />
            </svg>
          </div>
          <div className="festival-sway-ornament absolute top-14 right-4 hidden sm:block">
            <svg viewBox="0 0 56 96" className="h-20 w-12 drop-shadow-md">
              <line x1="28" y1="0" x2="28" y2="16" stroke="#FACC15" strokeWidth="2.5" />
              <rect x="18" y="15" width="20" height="6" rx="2" fill="#F59E0B" />
              <ellipse cx="28" cy="40" rx="20" ry="22" fill="#DC2626" stroke="#FACC15" strokeWidth="2" />
              <text x="28" y="45" textAnchor="middle" fill="#FEF08A" fontSize="13" fontWeight="800">
                Xuân
              </text>
              <rect x="18" y="60" width="20" height="5" rx="2" fill="#F59E0B" />
              <line x1="28" y1="65" x2="28" y2="88" stroke="#EF4444" strokeWidth="3" />
            </svg>
          </div>
        </>
      )}

      {/* MID-AUTUMN SPECIAL: Full Glowing Moon + Star Lantern */}
      {theme.animationKind === 'mid_autumn_lanterns' && (
        <div className="absolute top-16 right-6 hidden sm:flex flex-col items-center opacity-85">
          <svg viewBox="0 0 90 90" className="h-20 w-20 drop-shadow-[0_0_20px_rgba(250,204,21,0.65)]">
            <circle cx="45" cy="45" r="32" fill="#FEF08A" />
            <circle cx="35" cy="36" r="6" fill="#FDE047" opacity="0.7" />
            <circle cx="56" cy="52" r="4.5" fill="#FDE047" opacity="0.6" />
          </svg>
        </div>
      )}

      {/* FIREWORKS ACCENT FOR TẾT & QUỐC KHÁNH 2/9 & 30/4 */}
      {(theme.animationKind === 'tet_blossoms_fireworks' ||
        theme.animationKind === 'national_flags_fireworks' ||
        theme.animationKind === 'flags_peace_doves') && (
        <>
          <svg
            viewBox="0 0 80 80"
            className="festival-firework-burst absolute top-20 left-[14%] h-16 w-16 opacity-80"
          >
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i * Math.PI) / 4;
              return (
                <line
                  key={i}
                  x1="40"
                  y1="40"
                  x2={40 + Math.cos(angle) * 28}
                  y2={40 + Math.sin(angle) * 28}
                  stroke={i % 2 === 0 ? '#FACC15' : '#EF4444'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
          <svg
            viewBox="0 0 80 80"
            className="festival-firework-burst absolute top-24 right-[16%] h-14 w-14 opacity-80"
            style={{ animationDelay: '1.6s' }}
          >
            {Array.from({ length: 8 }).map((_, i) => {
              const angle = (i * Math.PI) / 4;
              return (
                <line
                  key={i}
                  x1="40"
                  y1="40"
                  x2={40 + Math.cos(angle) * 26}
                  y2={40 + Math.sin(angle) * 26}
                  stroke={i % 2 === 0 ? '#FDE047' : '#FB7185'}
                  strokeWidth="3"
                  strokeLinecap="round"
                />
              );
            })}
          </svg>
        </>
      )}

      {/* Bottom-Left Animated Holiday Corner Ornaments (clear of bottom-right 3D Mascot) */}
      <div className="absolute bottom-4 left-4 hidden xl:flex items-end gap-2 opacity-90">
        <FestivalAnimatedIcon eventId={theme.id} variant="primary" size="lg" />
        <FestivalAnimatedIcon eventId={theme.id} variant="secondary" size="md" />
      </div>

      {/* Falling or Rising Seasonal Particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className={isRising ? 'festival-particle-rise' : 'festival-particle-fall'}
          style={
            {
              '--fx-left': `${p.leftPct}%`,
              '--fx-delay': `${p.delaySec}s`,
              '--fx-duration': `${p.durationSec}s`,
              '--fx-drift': `${p.driftPx}px`,
              '--fx-size': `${p.sizePx}px`,
              '--fx-color': p.color,
            } as React.CSSProperties
          }
        >
          {p.symbol}
        </span>
      ))}
    </div>
  );
};

interface FestivalGreetingBannerProps {
  theme: FestivalThemeDefinition;
  dismissed?: boolean;
  onDismiss?: () => void;
  onOpenMascotStore?: () => void;
}

/**
 * Compact celebratory holiday greeting banner shown at the top of the Dashboard
 * whenever a Vietnamese festival theme is active, featuring animated holiday SVG icons
 * and active color palette swatches.
 */
export const FestivalGreetingBanner: React.FC<FestivalGreetingBannerProps> = ({
  theme,
  dismissed = false,
  onDismiss,
  onOpenMascotStore,
}) => {
  if (dismissed || theme.id === 'default') return null;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-r ${theme.bannerGradientClass} px-4 sm:px-5 py-3.5 text-white shadow-md border border-white/20 flex flex-wrap items-center justify-between gap-3`}
    >
      <div className="flex items-center gap-3.5 min-w-0">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/18 border border-white/30 backdrop-blur-xs shrink-0 shadow-sm">
          <FestivalAnimatedIcon eventId={theme.id} variant="primary" size="md" />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-[11px] font-extrabold text-amber-200">
              {theme.dateLabel}
            </span>
            <span aria-hidden="true" className="text-white/40">·</span>
            <span className="inline-flex items-center gap-1" aria-hidden="true">
              {theme.paletteSwatches.map((hex, idx) => (
                <span
                  key={`${theme.id}-banner-sw-${idx}`}
                  className="h-2.5 w-2.5 rounded-full border border-white/60 shadow-2xs"
                  style={{ backgroundColor: hex }}
                />
              ))}
            </span>
            <span className="hidden md:inline text-[11px] font-semibold text-white/85">
              {theme.paletteLabel}
            </span>
          </div>
          <h3 className="text-sm sm:text-base font-extrabold tracking-tight truncate mt-0.5">
            {theme.greetingTitle}
          </h3>
          <p className="text-[11.5px] sm:text-xs text-white/92 leading-snug mt-0.5">
            {theme.greetingSubtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <div className="hidden sm:flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/25">
          <FestivalAnimatedIcon eventId={theme.id} variant="secondary" size="sm" />
        </div>
        {theme.id === 'christmas' && onOpenMascotStore && (
          <button
            type="button"
            onClick={onOpenMascotStore}
            className="rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-[#991B1B] shadow-xs hover:bg-amber-50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Xem Tuần Lộc Noel 3D →
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Ẩn băng rôn lễ hội"
            className="rounded-lg bg-white/15 p-1.5 text-white/90 hover:bg-white/25 cursor-pointer"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
};
