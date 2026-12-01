import React, { useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';

export type BotMood = 'idle' | 'thinking' | 'happy' | 'locked';

interface BotMascot3DProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  mood?: BotMood;
  interactive?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<BotMascot3DProps['size']>, number> = {
  xs: 32,
  sm: 44,
  md: 64,
  lg: 92,
  xl: 124,
};

export const BotMascot3D: React.FC<BotMascot3DProps> = ({
  size = 'md',
  mood = 'idle',
  interactive = true,
  className = '',
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hover: false });
  const px = SIZE_MAP[size];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!interactive || prefersReducedMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const y = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setTilt({
      rx: Math.round(-y * 18),
      ry: Math.round(x * 22),
      hover: true,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rx: 0, ry: 0, hover: false });
  };

  const visorAccent =
    mood === 'locked'
      ? '#F59E0B'
      : mood === 'happy'
        ? '#10B981'
        : mood === 'thinking'
          ? '#06B6D4'
          : '#38BDF8';

  const coreGlow =
    mood === 'locked'
      ? 'rgba(245, 158, 11, 0.35)'
      : mood === 'happy'
        ? 'rgba(16, 185, 129, 0.35)'
        : 'rgba(37, 99, 235, 0.32)';

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      style={{
        width: px,
        height: px,
        perspective: '520px',
      }}
      className={`relative inline-flex items-center justify-center select-none ${className}`}
      aria-hidden="true"
    >
      {/* Orbital 3D Halo Ring */}
      {!prefersReducedMotion && (
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: mood === 'thinking' ? 4 : 11, repeat: Infinity, ease: 'linear' }}
          className="pointer-events-none absolute inset-0 rounded-full"
          style={{
            border: `1.5px dashed ${mood === 'locked' ? 'rgba(245,158,11,0.45)' : 'rgba(56,189,248,0.45)'}`,
          }}
        />
      )}

      {/* Ambient Depth Glow */}
      <div
        className="pointer-events-none absolute inset-1.5 rounded-full blur-md transition-colors duration-300"
        style={{ background: coreGlow }}
      />

      {/* 3D Floating Robot Body */}
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: tilt.hover ? -3 : [0, -3.5, 0],
                rotateX: tilt.rx,
                rotateY: tilt.ry,
              }
        }
        transition={
          tilt.hover
            ? { type: 'spring', stiffness: 260, damping: 18 }
            : {
                y: { duration: mood === 'thinking' ? 1.4 : 2.8, repeat: Infinity, ease: 'easeInOut' },
                rotateX: { duration: 0.35 },
                rotateY: { duration: 0.35 },
              }
        }
        style={{ transformStyle: 'preserve-3d' }}
        className="relative flex items-center justify-center w-full h-full"
      >
        <svg
          viewBox="0 0 120 120"
          width={px}
          height={px}
          className="drop-shadow-[0_10px_14px_rgba(15,23,42,0.28)]"
        >
          <defs>
            <linearGradient id="bot-shell-grad" x1="15%" y1="5%" x2="85%" y2="95%">
              <stop offset="0%" stopColor="#FFFFFF" />
              <stop offset="45%" stopColor="#E2E8F0" />
              <stop offset="100%" stopColor="#94A3B8" />
            </linearGradient>
            <linearGradient id="bot-blue-cap" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" />
              <stop offset="60%" stopColor="#1D4ED8" />
              <stop offset="100%" stopColor="#1E3A8A" />
            </linearGradient>
            <linearGradient id="bot-visor-grad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#1E293B" />
            </linearGradient>
            <radialGradient id="bot-specular" cx="32%" cy="24%" r="55%">
              <stop offset="0%" stopColor="rgba(255,255,255,0.85)" />
              <stop offset="60%" stopColor="rgba(255,255,255,0.12)" />
              <stop offset="100%" stopColor="rgba(255,255,255,0)" />
            </radialGradient>
          </defs>

          {/* Soft 3D Ground Shadow */}
          <ellipse cx="60" cy="109" rx="28" ry="5.5" fill="rgba(15,23,42,0.22)" />

          {/* Antenna Mast & Glowing Beacon */}
          <rect x="57.5" y="12" width="5" height="12" rx="2.5" fill="#64748B" />
          <circle cx="60" cy="10" r="6" fill={visorAccent} />
          <circle cx="58.2" cy="8.2" r="2.1" fill="#FFFFFF" opacity="0.85" />

          {/* Left & Right 3D Ear Pods */}
          <rect x="13" y="42" width="12" height="24" rx="6" fill="url(#bot-blue-cap)" />
          <rect x="95" y="42" width="12" height="24" rx="6" fill="url(#bot-blue-cap)" />
          <circle cx="19" cy="54" r="3" fill="#93C5FD" />
          <circle cx="101" cy="54" r="3" fill="#93C5FD" />

          {/* Lower Rounded Hover Torso */}
          <path
            d="M36 81 C36 74, 84 74, 84 81 L81 98 C80 103, 40 103, 39 98 Z"
            fill="url(#bot-shell-grad)"
            stroke="#CBD5E1"
            strokeWidth="1.5"
          />
          <rect x="48" y="84" width="24" height="9" rx="4.5" fill="#1E293B" />
          <circle cx="54" cy="88.5" r="2.2" fill={visorAccent} />
          <circle cx="60" cy="88.5" r="2.2" fill="#F59E0B" />
          <circle cx="66" cy="88.5" r="2.2" fill="#34D399" />

          {/* Side Hover Arms */}
          <rect x="22" y="79" width="11" height="16" rx="5.5" fill="url(#bot-blue-cap)" />
          <rect x="87" y="79" width="11" height="16" rx="5.5" fill="url(#bot-blue-cap)" />

          {/* Main 3D Domed Head Capsule */}
          <rect
            x="22"
            y="22"
            width="76"
            height="58"
            rx="24"
            fill="url(#bot-shell-grad)"
            stroke="#E2E8F0"
            strokeWidth="2"
          />
          {/* Top Metallic Crown Stripe */}
          <path
            d="M38 22 H82 C85 22, 87 26, 84 28 H36 C33 26, 35 22, 38 22 Z"
            fill="url(#bot-blue-cap)"
          />

          {/* Glossy Dark Visor Screen */}
          <rect
            x="30"
            y="34"
            width="60"
            height="36"
            rx="14"
            fill="url(#bot-visor-grad)"
            stroke="#334155"
            strokeWidth="1.5"
          />

          {/* Dynamic Mood Expressions */}
          {mood === 'happy' ? (
            <>
              <path
                d="M40 52 Q46 44 52 52"
                fill="none"
                stroke={visorAccent}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M68 52 Q74 44 80 52"
                fill="none"
                stroke={visorAccent}
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M53 60 Q60 66 67 60"
                fill="none"
                stroke="#34D399"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          ) : mood === 'thinking' ? (
            <>
              <circle cx="44" cy="51" r="4.5" fill={visorAccent}>
                <animate
                  attributeName="opacity"
                  values="0.35;1;0.35"
                  dur="0.9s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx="60" cy="51" r="4.5" fill={visorAccent}>
                <animate
                  attributeName="opacity"
                  values="0.35;1;0.35"
                  dur="0.9s"
                  begin="0.2s"
                  repeatCount="indefinite"
                />
              </circle>
              <circle cx="76" cy="51" r="4.5" fill={visorAccent}>
                <animate
                  attributeName="opacity"
                  values="0.35;1;0.35"
                  dur="0.9s"
                  begin="0.4s"
                  repeatCount="indefinite"
                />
              </circle>
            </>
          ) : mood === 'locked' ? (
            <>
              <rect x="49" y="47" width="22" height="15" rx="4" fill="#F59E0B" />
              <path
                d="M54 47 V43 A6 6 0 0 1 66 43 V47"
                fill="none"
                stroke="#FDE68A"
                strokeWidth="3"
                strokeLinecap="round"
              />
              <circle cx="60" cy="54.5" r="2" fill="#0F172A" />
            </>
          ) : (
            <>
              <rect x="40" y="44" width="12" height="14" rx="6" fill={visorAccent}>
                <animate
                  attributeName="height"
                  values="14;14;2;14"
                  keyTimes="0;0.9;0.95;1"
                  dur="4s"
                  repeatCount="indefinite"
                />
              </rect>
              <rect x="68" y="44" width="12" height="14" rx="6" fill={visorAccent}>
                <animate
                  attributeName="height"
                  values="14;14;2;14"
                  keyTimes="0;0.9;0.95;1"
                  dur="4s"
                  repeatCount="indefinite"
                />
              </rect>
              <circle cx="43.5" cy="48.5" r="2.2" fill="#FFFFFF" opacity="0.9" />
              <circle cx="71.5" cy="48.5" r="2.2" fill="#FFFFFF" opacity="0.9" />
              <path
                d="M54 61 Q60 65 66 61"
                fill="none"
                stroke="#93C5FD"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </>
          )}

          {/* 3D Specular Glass Highlight Overlay */}
          <ellipse cx="47" cy="36" rx="18" ry="8" fill="url(#bot-specular)" opacity="0.55" />
        </svg>
      </motion.div>
    </div>
  );
};
