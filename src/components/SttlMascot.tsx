import React, { useState } from 'react';
import { Cpu, ShieldCheck } from 'lucide-react';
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
  xs: 'h-9 w-9',
  sm: 'h-12 w-12',
  md: 'h-16 w-16',
  lg: 'h-24 w-24',
  xl: 'h-32 w-32',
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
    labelText ?? (variant === 'guardian' ? 'Bit-Bot Guardian' : 'Bit-Bot STTL');

  return (
    <div className={`inline-flex flex-col items-center gap-1.5 shrink-0 ${className}`}>
      <div
        className={`relative rounded-full flex items-center justify-center ${SIZE_CLASSES[size]} ${
          animate ? 'animate-sttl-float' : ''
        }`}
      >
        {!imgFailed ? (
          <img
            src={asset.src}
            alt={asset.alt}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-contain select-none pointer-events-none drop-shadow-[0_6px_12px_rgba(11,34,66,0.14)]"
          />
        ) : (
          <div className="h-full w-full rounded-full bg-[#0B2242] text-sky-300 flex flex-col items-center justify-center gap-0.5 border border-sky-200">
            {variant === 'guardian' ? (
              <ShieldCheck className="h-5 w-5 text-amber-300" aria-hidden="true" />
            ) : (
              <Cpu className="h-5 w-5" aria-hidden="true" />
            )}
            <span className="font-mono text-[9px] font-extrabold tracking-tight text-white">
              STTL
            </span>
          </div>
        )}
      </div>
      {showLabel && (
        <span className="font-mono text-[10px] font-extrabold tracking-wide text-[#0B2242] uppercase">
          {resolvedLabel}
        </span>
      )}
    </div>
  );
};
