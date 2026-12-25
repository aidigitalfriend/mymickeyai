import React from 'react';

export type MickeyCoinSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';

interface MickeyCoinIconProps {
  size?: MickeyCoinSize;
  showOuterRing?: boolean;
  spinMode?: 'coin' | 'rotate' | 'calm';
  alt?: string;
  className?: string;
}

const SIZE_CLASSES: Record<MickeyCoinSize, string> = {
  xs: 'w-5 h-5',
  sm: 'w-6 h-6',
  md: 'w-8 h-8',
  lg: 'w-10 h-10',
  xl: 'w-12 h-12',
  '2xl': 'w-16 h-16',
};

const MickeyCoinIcon: React.FC<MickeyCoinIconProps> = ({
  size = 'md',
  showOuterRing = true,
  spinMode = 'coin',
  alt = 'My Mickey AI',
  className = '',
}) => {
  const gradId = React.useId().replace(/:/g, '');
  const outerRingSize =
    size === 'xs' || size === 'sm'
      ? '-inset-[2px] w-[calc(100%+4px)] h-[calc(100%+4px)]'
      : '-inset-[3px] w-[calc(100%+6px)] h-[calc(100%+6px)]';
  const coinAnimation =
    spinMode === 'rotate'
      ? 'mickeyCoinSpinZ 22s linear infinite'
      : spinMode === 'calm'
        ? 'mickeyCoinBreathe 4.2s ease-in-out infinite'
        : 'mickeyCoinFlipY 9s ease-in-out infinite';

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full select-none ${SIZE_CLASSES[size]} ${className}`}
      style={{ perspective: '240px' }}
    >
      {/* Faint rotating dashed outer ring */}
      {showOuterRing && (
        <svg
          viewBox="0 0 64 64"
          className={`mickey-coin-motion pointer-events-none absolute ${outerRingSize}`}
          style={{ animation: 'mickeyCoinRingSpin 16s linear infinite' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`mcRing-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#00f0ff" />
              <stop offset="55%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>
          <circle
            cx="32"
            cy="32"
            r="30"
            fill="none"
            stroke={`url(#mcRing-${gradId})`}
            strokeWidth="1.2"
            strokeDasharray="5 5 11 5"
            opacity="0.72"
          />
        </svg>
      )}

      {/* Glowing circular coin image */}
      <span
        className="mickey-coin-motion relative flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-[#020408] ring-1 ring-cyan-400/50 shadow-[0_0_12px_rgba(0,240,255,0.35),0_0_20px_rgba(168,85,247,0.18)]"
        style={{
          animation: coinAnimation,
          transformStyle: 'preserve-3d',
          willChange: 'transform',
        }}
      >
        <img
          src="/mickey-icon.png"
          alt={alt}
          className="h-full w-full rounded-full object-cover object-center"
          draggable={false}
        />
        <span
          className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-tr from-cyan-400/12 via-transparent to-violet-400/18"
          aria-hidden="true"
        />
      </span>
    </span>
  );
};

export default MickeyCoinIcon;
