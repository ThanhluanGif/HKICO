import React, { useState } from 'react';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { APP_VISUALS } from '../utils/visualAssets';

export type SttlMascotVariant = 'buddy' | 'guardian';
export type SttlMascotSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface SttlMascotProps {
  variant?: SttlMascotVariant;
  size?: SttlMascotSize;
  className?: string;
  animate?: boolean;
  showLabel?: boolean;
  labelText?: string;
}

const SIZE_CLASSES: Record<SttlMascotSize, string> = {
  xs: 'h-9 w-9 rounded-xl p-0.5',
  sm: 'h-12 w-12 rounded-2xl p-1',
  md: 'h-16 w-16 rounded-2xl p-1',
  lg: 'h-24 w-24 rounded-3xl p-1.5',
  xl: 'h-32 w-32 rounded-3xl p-2',
};

export const SttlMascot: React.FC<SttlMascotProps> = ({
  variant = 'buddy',
  size = 'md',
  className = '',
  animate = true,
  showLabel = false,
  labelText,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const asset = APP_VISUALS.mascot[variant];
  const resolvedLabel =
    labelText ?? (variant === 'guardian' ? 'STTL Guardian' : 'STTL Buddy');

  const frameClass =
    variant === 'guardian'
      ? 'border-sky-200/90 bg-gradient-to-br from-sky-50 via-white to-amber-50/70 shadow-[0_8px_22px_-8px_rgba(2,132,199,0.35)]'
      : 'border-amber-200/90 bg-gradient-to-br from-blue-50 via-white to-amber-50/80 shadow-[0_8px_22px_-8px_rgba(11,37,69,0.28)]';

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 shrink-0 ${className}`}>
      <div
        className={`relative overflow-hidden border flex items-center justify-center ${SIZE_CLASSES[size]} ${frameClass} ${
          animate ? 'animate-sttl-float' : ''
        }`}
      >
        {!imgFailed ? (
          <img
            src={asset.src}
            alt={asset.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain rounded-[inherit] select-none pointer-events-none"
          />
        ) : (
          <div className="h-full w-full rounded-[inherit] bg-[#0B2545] text-amber-300 flex flex-col items-center justify-center gap-0.5">
            {variant === 'guardian' ? (
              <ShieldCheck className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Sparkles className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="font-mono text-[9px] font-extrabold tracking-tight text-white">
              STTL
            </span>
          </div>
        )}
      </div>
      {showLabel && (
        <span className="font-mono text-[10px] font-extrabold tracking-wide text-[#0B2545] uppercase">
          {resolvedLabel}
        </span>
      )}
    </div>
  );
};
