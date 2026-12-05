import React from 'react';
import { FestivalEventId } from '../utils/festivalThemes';

interface FestivalAnimatedIconProps {
  eventId: FestivalEventId;
  variant?: 'primary' | 'secondary';
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASS_MAP: Record<NonNullable<FestivalAnimatedIconProps['size']>, string> = {
  xs: 'h-5 w-5',
  sm: 'h-7 w-7',
  md: 'h-10 w-10',
  lg: 'h-12 w-12',
};

/**
 * Hand-crafted animated SVG festival icons for every Vietnamese holiday.
 * Uses GPU-composited CSS animations (wiggle, float, bob, twinkle) and respects
 * prefers-reduced-motion cleanly.
 */
export const FestivalAnimatedIcon: React.FC<FestivalAnimatedIconProps> = ({
  eventId,
  variant = 'primary',
  size = 'md',
  className = '',
}) => {
  const sizeCls = SIZE_CLASS_MAP[size];

  if (eventId === 'default') return null;

  // CHRISTMAS: Pine Tree (primary) + Gingerbread & Holly Bell (secondary) in Red/White/Brown/Green
  if (eventId === 'christmas') {
    if (variant === 'secondary') {
      return (
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
        >
          {/* Cute Gingerbread Cookie (Brown) with Snow-White Icing & Red/Green Buttons */}
          <circle cx="32" cy="18" r="11" fill="#8B4E24" stroke="#5C3114" strokeWidth="2" />
          <path
            d="M17 31 C17 27, 47 27, 47 31 L52 36 C54 38, 51 43, 47 41 L42 38 L44 55 C44 59, 37 60, 35 56 L32 48 L29 56 C27 60, 20 59, 20 55 L22 38 L17 41 C13 43, 10 38, 12 36 Z"
            fill="#8B4E24"
            stroke="#5C3114"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          {/* White frosting zigzag & eyes */}
          <circle cx="28" cy="16" r="2" fill="#FFFFFF" />
          <circle cx="36" cy="16" r="2" fill="#FFFFFF" />
          <path d="M27 21 Q32 25 37 21" stroke="#FFFFFF" strokeWidth="2" fill="none" strokeLinecap="round" />
          {/* Red bow tie & green/red candy buttons */}
          <path d="M26 29 L32 32 L26 35 Z M38 29 L32 32 L38 35 Z" fill="#DC2626" />
          <circle cx="32" cy="32" r="2" fill="#FACC15" />
          <circle cx="32" cy="39" r="2.6" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1" />
          <circle cx="32" cy="45" r="2.6" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
          {/* White icing cuffs */}
          <path d="M14 37 L19 35 M45 35 L50 37" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-bob shrink-0 drop-shadow-xs ${className}`}
      >
        {/* Brown tree trunk */}
        <rect x="27" y="48" width="10" height="11" rx="2" fill="#7C4A22" stroke="#451A03" strokeWidth="1.8" />
        {/* Layered Pine Green Tree */}
        <polygon points="32,12 14,32 50,32" fill="#15803D" stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="32,22 10,43 54,43" fill="#166534" stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
        <polygon points="32,31 8,51 56,51" fill="#15803D" stroke="#14532D" strokeWidth="1.8" strokeLinejoin="round" />
        {/* Snow-White Frost Garland */}
        <path d="M22 28 Q32 33 42 28" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        <path d="M16 40 Q32 46 48 40" stroke="#FFFFFF" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        {/* Red & Gold Ornaments */}
        <circle cx="24" cy="35" r="3" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
        <circle cx="40" cy="36" r="3" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1" />
        <circle cx="32" cy="46" r="3.2" fill="#DC2626" stroke="#FFFFFF" strokeWidth="1" />
        <circle cx="20" cy="47" r="2.6" fill="#FFFFFF" />
        <circle cx="44" cy="47" r="2.6" fill="#FACC15" />
        {/* Twinkling Golden Star Topper */}
        <polygon
          className="festival-twinkle-bulb"
          style={{ transformOrigin: '32px 10px' }}
          points="32,3 34.4,8.2 40,8.7 35.6,12.2 37,17.5 32,14.5 27,17.5 28.4,12.2 24,8.7 29.6,8.2"
          fill="#FACC15"
          stroke="#B45309"
          strokeWidth="1.2"
        />
      </svg>
    );
  }

  // TẾT NGUYÊN ĐÁN: Lucky Red Envelope (primary) + Golden Mai Blossom (secondary)
  if (eventId === 'tet') {
    if (variant === 'secondary') {
      return (
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className={`${sizeCls} festival-icon-spin-slow shrink-0 drop-shadow-xs ${className}`}
        >
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse
              key={deg}
              cx="32"
              cy="17"
              rx="8.5"
              ry="12"
              fill="#FACC15"
              stroke="#B45309"
              strokeWidth="1.6"
              transform={`rotate(${deg} 32 32)`}
            />
          ))}
          <circle cx="32" cy="32" r="7" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />
          <circle cx="32" cy="32" r="2.5" fill="#FEF08A" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
      >
        <rect x="14" y="8" width="36" height="48" rx="6" fill="#DC2626" stroke="#FACC15" strokeWidth="2.4" />
        <path d="M14 20 Q32 33 50 20" fill="#B91C1C" stroke="#FACC15" strokeWidth="2" />
        <circle cx="32" cy="31" r="9.5" fill="#FACC15" stroke="#991B1B" strokeWidth="1.6" />
        <rect x="28.5" y="27.5" width="7" height="7" rx="1" fill="#DC2626" />
      </svg>
    );
  }

  // TRUNG THU: Star Lantern (primary) + Full Moon (secondary)
  if (eventId === 'mid_autumn') {
    if (variant === 'secondary') {
      return (
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className={`${sizeCls} festival-icon-bob shrink-0 drop-shadow-xs ${className}`}
        >
          <circle cx="32" cy="32" r="22" fill="#FEF08A" stroke="#F59E0B" strokeWidth="2.2" />
          <circle cx="24" cy="25" r="4" fill="#FDE047" />
          <circle cx="40" cy="38" r="5" fill="#FDE047" />
          <path d="M16 44 Q32 38 48 44" stroke="#EA580C" strokeWidth="2" fill="none" strokeLinecap="round" opacity="0.55" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
      >
        <line x1="32" y1="2" x2="32" y2="10" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="32" cy="34" r="22" fill="#1E1B4B" stroke="#FACC15" strokeWidth="2.4" />
        <polygon
          points="32,14 37.5,27 52,28 41,37 44.5,51 32,43.5 19.5,51 23,37 12,28 26.5,27"
          fill="#EA580C"
          stroke="#FEF08A"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="32" cy="34" r="5" fill="#FEF08A" />
      </svg>
    );
  }

  // QUỐC KHÁNH 2/9 & 30/4–1/5: Waving Red Flag with Golden Star
  if (eventId === 'national_day' || eventId === 'reunification') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
      >
        <line x1="12" y1="8" x2="12" y2="58" stroke="#78350F" strokeWidth="3.5" strokeLinecap="round" />
        <circle cx="12" cy="8" r="3" fill="#FACC15" />
        <path
          d="M14 12 Q28 8 38 14 T56 13 L56 41 Q44 43 34 38 T14 40 Z"
          fill="#DC2626"
          stroke="#991B1B"
          strokeWidth="1.6"
        />
        <polygon
          points="35,18 37.4,24.6 44.4,24.6 38.8,28.7 41,35.4 35,31.3 29,35.4 31.2,28.7 25.6,24.6 32.6,24.6"
          fill="#FACC15"
        />
      </svg>
    );
  }

  // GIỖ TỔ HÙNG VƯƠNG: Bronze Drum Sun Motif & Lotus
  if (eventId === 'hung_kings') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-spin-slow shrink-0 drop-shadow-xs ${className}`}
      >
        <circle cx="32" cy="32" r="25" fill="#78350F" stroke="#FACC15" strokeWidth="2.5" />
        <circle cx="32" cy="32" r="19" fill="none" stroke="#F59E0B" strokeWidth="1.5" strokeDasharray="3 3" />
        {Array.from({ length: 12 }).map((_, i) => (
          <polygon
            key={i}
            points="32,14 34.5,24 29.5,24"
            fill="#FACC15"
            transform={`rotate(${i * 30} 32 32)`}
          />
        ))}
        <circle cx="32" cy="32" r="8" fill="#FACC15" stroke="#991B1B" strokeWidth="2" />
      </svg>
    );
  }

  // NHÀ GIÁO VIỆT NAM 20/11: Blooming Sunflower (primary) + Open Book (secondary)
  if (eventId === 'teachers_day') {
    if (variant === 'secondary') {
      return (
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          className={`${sizeCls} festival-icon-bob shrink-0 drop-shadow-xs ${className}`}
        >
          <path d="M10 18 Q21 14 32 20 Q43 14 54 18 L54 48 Q43 44 32 50 Q21 44 10 48 Z" fill="#FFFBEB" stroke="#115E59" strokeWidth="2.4" />
          <line x1="32" y1="20" x2="32" y2="50" stroke="#B45309" strokeWidth="2" />
          <path d="M16 26 H27 M16 33 H27 M37 26 H48 M37 33 H48" stroke="#115E59" strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
      >
        {Array.from({ length: 10 }).map((_, i) => (
          <ellipse
            key={i}
            cx="32"
            cy="14"
            rx="5.5"
            ry="10"
            fill="#FACC15"
            stroke="#B45309"
            strokeWidth="1.4"
            transform={`rotate(${i * 36} 32 32)`}
          />
        ))}
        <circle cx="32" cy="32" r="11" fill="#78350F" stroke="#FDE047" strokeWidth="2" />
        <circle cx="29" cy="29" r="1.5" fill="#FDE047" />
        <circle cx="35" cy="31" r="1.5" fill="#FDE047" />
        <circle cx="31" cy="35" r="1.5" fill="#FDE047" />
      </svg>
    );
  }

  // THIẾU NHI 1/6: Colorful Balloons
  if (eventId === 'childrens_day') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-bob shrink-0 drop-shadow-xs ${className}`}
      >
        <path d="M22 42 Q24 52 28 58 M42 40 Q38 50 32 58 M32 36 L30 58" stroke="#64748B" strokeWidth="1.6" fill="none" />
        <ellipse cx="22" cy="27" rx="11" ry="14" fill="#0284C7" stroke="#FFFFFF" strokeWidth="1.6" />
        <ellipse cx="42" cy="26" rx="11" ry="14" fill="#F97316" stroke="#FFFFFF" strokeWidth="1.6" />
        <ellipse cx="32" cy="22" rx="11.5" ry="14.5" fill="#16A34A" stroke="#FFFFFF" strokeWidth="1.8" />
        <ellipse cx="28" cy="17" rx="2.5" ry="4" fill="#FFFFFF" opacity="0.55" />
      </svg>
    );
  }

  // KHAI GIẢNG 5/9: School Drum & Star
  if (eventId === 'back_to_school') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
      >
        <ellipse cx="32" cy="34" rx="22" ry="16" fill="#B91C1C" stroke="#78350F" strokeWidth="2.2" />
        <ellipse cx="14" cy="34" rx="6" ry="15" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
        <ellipse cx="50" cy="34" rx="6" ry="15" fill="#FEF3C7" stroke="#92400E" strokeWidth="2" />
        <line x1="20" y1="12" x2="36" y2="26" stroke="#F59E0B" strokeWidth="3" strokeLinecap="round" />
        <circle cx="37" cy="27" r="3.5" fill="#FACC15" />
      </svg>
    );
  }

  // HALLOWEEN 31/10: Cute Smiling Pumpkin
  if (eventId === 'halloween') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-bob shrink-0 drop-shadow-xs ${className}`}
      >
        <path d="M32 10 Q36 6 39 11 L35 19 L29 19 Z" fill="#15803D" />
        <ellipse cx="21" cy="36" rx="11" ry="16" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.8" />
        <ellipse cx="43" cy="36" rx="11" ry="16" fill="#EA580C" stroke="#7C2D12" strokeWidth="1.8" />
        <ellipse cx="32" cy="37" rx="13" ry="17" fill="#F97316" stroke="#7C2D12" strokeWidth="1.8" />
        <polygon points="24,33 28,28 30,34" fill="#FEF08A" />
        <polygon points="40,33 36,28 34,34" fill="#FEF08A" />
        <path d="M23 42 Q32 49 41 42 L38 45 L35 43 L32 46 L29 43 L26 45 Z" fill="#FEF08A" />
      </svg>
    );
  }

  // VALENTINE 14/2: Beating Heart & Ribbon
  if (eventId === 'valentine') {
    return (
      <svg
        viewBox="0 0 64 64"
        aria-hidden="true"
        className={`${sizeCls} festival-icon-pulse shrink-0 drop-shadow-xs ${className}`}
      >
        <path
          d="M32 54 C32 54 10 40 10 24 C10 15 17 10 24 10 C28.5 10 31 13 32 15.5 C33 13 35.5 10 40 10 C47 10 54 15 54 24 C54 40 32 54 32 54 Z"
          fill="#E11D48"
          stroke="#FFF1F2"
          strokeWidth="2.2"
        />
        <ellipse cx="21" cy="21" rx="3.5" ry="5.5" fill="#FDA4AF" transform="rotate(-24 21 21)" />
      </svg>
    );
  }

  // 8/3 & 20/10: Blooming Rose / Tulip
  return (
    <svg
      viewBox="0 0 64 64"
      aria-hidden="true"
      className={`${sizeCls} festival-icon-wiggle shrink-0 drop-shadow-xs ${className}`}
    >
      <path d="M32 34 L32 58" stroke="#15803D" strokeWidth="3.2" strokeLinecap="round" />
      <path d="M32 46 Q21 44 19 36 Q27 38 32 44 Z" fill="#16A34A" />
      <path d="M32 48 Q43 45 45 37 Q37 39 32 45 Z" fill="#15803D" />
      <path d="M18 22 C18 33 25 38 32 38 C39 38 46 33 46 22 L41 12 L36 20 L32 10 L28 20 L23 12 Z" fill="#E11D48" stroke="#FBCFE8" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
};
