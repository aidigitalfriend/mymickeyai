'use client';

import React, { useState, useRef, useEffect } from 'react';
import gsap from 'gsap';

export type PanelRevealVariant = 'right-to-left' | 'left-to-right' | 'split';
export type PanelRevealAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'red' | 'pink' | 'slate';

const PANEL_VARIANTS: readonly PanelRevealVariant[] = [
  'right-to-left',
  'left-to-right',
  'split',
] as const;

export function getPanelRevealVariant(index: number): PanelRevealVariant {
  return PANEL_VARIANTS[((index % PANEL_VARIANTS.length) + PANEL_VARIANTS.length) % PANEL_VARIANTS.length];
}

const ACCENT_THEME: Record<
  PanelRevealAccent,
  {
    seam: string;
    text: string;
    lockBorder: string;
    lockBg: string;
    lockGlow: string;
    stroke: string;
  }
> = {
  cyan: {
    seam: 'from-transparent via-[#00f0ff]/80 to-transparent',
    text: 'text-cyan-200',
    lockBorder: 'border-cyan-400/55 hover:border-cyan-300',
    lockBg: 'bg-cyan-950/60 hover:bg-cyan-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(0,240,255,0.28)]',
    stroke: '#22d3ee',
  },
  emerald: {
    seam: 'from-transparent via-[#00ff88]/80 to-transparent',
    text: 'text-emerald-200',
    lockBorder: 'border-emerald-400/55 hover:border-emerald-300',
    lockBg: 'bg-emerald-950/60 hover:bg-emerald-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(0,255,136,0.26)]',
    stroke: '#34d399',
  },
  violet: {
    seam: 'from-transparent via-violet-400/80 to-transparent',
    text: 'text-violet-200',
    lockBorder: 'border-violet-400/55 hover:border-violet-300',
    lockBg: 'bg-violet-950/60 hover:bg-violet-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(167,139,250,0.28)]',
    stroke: '#c084fc',
  },
  amber: {
    seam: 'from-transparent via-[#ffaa00]/80 to-transparent',
    text: 'text-amber-200',
    lockBorder: 'border-amber-400/55 hover:border-amber-300',
    lockBg: 'bg-amber-950/60 hover:bg-amber-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(255,170,0,0.28)]',
    stroke: '#fbbf24',
  },
  red: {
    seam: 'from-transparent via-red-400/80 to-transparent',
    text: 'text-red-200',
    lockBorder: 'border-red-400/55 hover:border-red-300',
    lockBg: 'bg-red-950/60 hover:bg-red-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(248,113,113,0.28)]',
    stroke: '#f87171',
  },
  pink: {
    seam: 'from-transparent via-fuchsia-400/80 to-transparent',
    text: 'text-fuchsia-200',
    lockBorder: 'border-fuchsia-400/55 hover:border-fuchsia-300',
    lockBg: 'bg-fuchsia-950/60 hover:bg-fuchsia-900/70',
    lockGlow: 'shadow-[0_0_18px_rgba(232,121,249,0.28)]',
    stroke: '#e879f9',
  },
  slate: {
    seam: 'from-transparent via-slate-300/75 to-transparent',
    text: 'text-slate-200',
    lockBorder: 'border-slate-400/55 hover:border-slate-200',
    lockBg: 'bg-slate-900/70 hover:bg-slate-800/80',
    lockGlow: 'shadow-[0_0_16px_rgba(203,213,225,0.22)]',
    stroke: '#cbd5e1',
  },
};

/**
 * Animated SVG Padlock icon whose shackle gently clicks open and closed in an idle loop,
 * signaling that tapping it unlocks the frosted glass window shutter.
 */
const AnimatedPadlockIcon: React.FC<{
  stroke: string;
  size?: number;
  shackleRef: React.RefObject<SVGPathElement | null>;
  unlocking: boolean;
}> = ({ stroke, size = 18, shackleRef, unlocking }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className="overflow-visible"
  >
    {/* Shackle — gently clicks up & rotates in idle loop */}
    <path
      ref={shackleRef}
      d="M7 11V7a5 5 0 0 1 10 0v4"
      stroke={stroke}
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={unlocking ? '' : 'mickey-lock-shackle'}
      style={{ transformOrigin: '16px 11px' }}
    />
    {/* Lock body */}
    <rect
      x="4"
      y="11"
      width="16"
      height="10"
      rx="2.5"
      fill="rgba(2, 6, 14, 0.72)"
      stroke={stroke}
      strokeWidth="1.8"
    />
    {/* Keyhole dot */}
    <circle cx="12" cy="16" r="1.4" fill={stroke} />
  </svg>
);

/**
 * Locked, click-to-open translucent frosted glass shutter overlay for /mint panel cards.
 * - Starts CLOSED by default (never auto-opens on scroll) with a light frosted veil so the
 *   underlying tool card faintly peeks through.
 * - Displays the embedded card/tool name + animated padlock positioned on the opening side:
 *     - right-to-left (index % 3 === 0): bottom-right corner
 *     - left-to-right (index % 3 === 1): bottom-left corner
 *     - split         (index % 3 === 2): dead-center over the seam
 * - Clicking the padlock snaps it open (0.25s) and slowly glides the glass shutter open
 *   (1.25s, power2.inOut), revealing the fully interactive card underneath.
 */
export const PanelCardReveal: React.FC<{
  children: React.ReactNode;
  index: number;
  label?: string;
  accent?: PanelRevealAccent;
  roundedClass?: string;
  compact?: boolean;
  className?: string;
}> = ({
  children,
  index,
  label,
  accent = 'cyan',
  roundedClass = 'rounded-2xl',
  compact = false,
  className = '',
}) => {
  const variant = getPanelRevealVariant(index);
  const theme = ACCENT_THEME[accent] || ACCENT_THEME.cyan;

  const [unlocked, setUnlocked] = useState(false);
  const [unlocking, setUnlocking] = useState(false);

  const rootRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const leftPaneRef = useRef<HTMLDivElement | null>(null);
  const rightPaneRef = useRef<HTMLDivElement | null>(null);
  const singlePaneRef = useRef<HTMLDivElement | null>(null);
  const lockWrapRef = useRef<HTMLButtonElement | null>(null);
  const shackleRef = useRef<SVGPathElement | null>(null);
  const labelRef = useRef<HTMLDivElement | null>(null);
  const tlRef = useRef<gsap.core.Timeline | null>(null);

  useEffect(() => {
    return () => {
      tlRef.current?.kill();
    };
  }, []);

  const handleUnlock = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    if (unlocked || unlocking) return;

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setUnlocked(true);
      return;
    }

    setUnlocking(true);
    tlRef.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        if (innerRef.current) {
          gsap.set(innerRef.current, { clearProps: 'transform,opacity' });
        }
        setUnlocked(true);
        setUnlocking(false);
      },
    });
    tlRef.current = tl;

    // 1. Snap padlock shackle open & fade out lock + embedded label (~0.25s)
    if (shackleRef.current) {
      tl.to(
        shackleRef.current,
        {
          y: -3.5,
          rotation: -26,
          duration: 0.14,
          ease: 'back.out(2)',
        },
        0,
      );
    }
    if (lockWrapRef.current) {
      tl.to(
        lockWrapRef.current,
        {
          scale: 1.15,
          autoAlpha: 0,
          duration: 0.24,
          ease: 'power2.out',
        },
        0.08,
      );
    }
    if (labelRef.current) {
      tl.to(
        labelRef.current,
        {
          autoAlpha: 0,
          y: -6,
          duration: 0.26,
          ease: 'power2.out',
        },
        0.06,
      );
    }

    // 2. Deliberate, slow, silky-smooth glass window slide (~1.25s, power2.inOut)
    if (variant === 'split') {
      if (leftPaneRef.current) {
        tl.to(
          leftPaneRef.current,
          {
            xPercent: -105,
            autoAlpha: 0,
            duration: 1.25,
            ease: 'power2.inOut',
          },
          0.22,
        );
      }
      if (rightPaneRef.current) {
        tl.to(
          rightPaneRef.current,
          {
            xPercent: 105,
            autoAlpha: 0,
            duration: 1.25,
            ease: 'power2.inOut',
          },
          0.22,
        );
      }
    } else if (singlePaneRef.current) {
      const targetX = variant === 'left-to-right' ? 105 : -105;
      tl.to(
        singlePaneRef.current,
        {
          xPercent: targetX,
          autoAlpha: 0,
          duration: 1.25,
          ease: 'power2.inOut',
        },
        0.22,
      );
    }

    // Subtle crisp focus lift on underlying card as glass parts
    if (innerRef.current) {
      tl.fromTo(
        innerRef.current,
        { scale: 0.985 },
        { scale: 1, duration: 1.1, ease: 'power2.out' },
        0.28,
      );
    }
  };

  // Padlock alignment based strictly on opening direction (index % 3)
  const lockPositionClass =
    variant === 'split'
      ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
      : variant === 'right-to-left'
        ? compact
          ? 'bottom-2 right-2'
          : 'bottom-3.5 right-3.5'
        : compact
          ? 'bottom-2 left-2'
          : 'bottom-3.5 left-3.5';

  // Label alignment avoids colliding with center padlock on split cards
  const labelPositionClass =
    variant === 'split'
      ? compact
        ? 'top-2 inset-x-2 text-center'
        : 'top-4 inset-x-4 text-center'
      : compact
        ? 'top-2.5 inset-x-2.5 text-center'
        : 'top-1/2 -translate-y-1/2 inset-x-4 text-center';

  return (
    <div
      ref={rootRef}
      data-panel-gate="true"
      data-panel-variant={variant}
      data-panel-unlocked={unlocked ? '1' : '0'}
      className={`relative overflow-hidden ${roundedClass} ${className}`}
    >
      <style>{`
        @keyframes mickeyPadlockClick {
          0%, 58%, 100% { transform: translateY(0px) rotate(0deg); }
          70% { transform: translateY(-2.4px) rotate(-14deg); }
          82% { transform: translateY(-1.8px) rotate(-10deg); }
          92% { transform: translateY(0px) rotate(0deg); }
        }
        .mickey-lock-shackle {
          animation: mickeyPadlockClick 2.6s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .mickey-lock-shackle { animation: none !important; }
        }
      `}</style>

      {/* Underlying Card — faintly visible through frosted glass while locked; 100% interactive once unlocked */}
      <div
        ref={innerRef}
        data-panel-gate-inner="true"
        className={`h-full w-full transition-opacity duration-500 ${
          unlocked ? 'opacity-100 pointer-events-auto' : 'opacity-65 pointer-events-none select-none'
        }`}
      >
        {children}
      </div>

      {/* Closed-by-Default Semi-Transparent Frosted Glass Shutter Overlay */}
      {!unlocked && (
        <div
          data-panel-shutter-overlay="true"
          className="absolute inset-0 z-20"
        >
          {/* Translucent Glass Panes */}
          {variant === 'split' ? (
            <>
              <div
                ref={leftPaneRef}
                aria-hidden="true"
                data-panel-gate-left="true"
                className="pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-[#050b16]/58 via-[#081222]/46 to-[#0b182c]/42 backdrop-blur-[3.5px] border-r border-white/15 will-change-transform"
              >
                <div className={`absolute inset-y-0 right-0 w-[1.5px] bg-gradient-to-b ${theme.seam}`} />
              </div>
              <div
                ref={rightPaneRef}
                aria-hidden="true"
                data-panel-gate-right="true"
                className="pointer-events-none absolute inset-y-0 right-0 w-1/2 bg-gradient-to-l from-[#050b16]/58 via-[#081222]/46 to-[#0b182c]/42 backdrop-blur-[3.5px] border-l border-white/15 will-change-transform"
              >
                <div className={`absolute inset-y-0 left-0 w-[1.5px] bg-gradient-to-b ${theme.seam}`} />
              </div>
            </>
          ) : (
            <div
              ref={singlePaneRef}
              aria-hidden="true"
              data-panel-gate-cover="true"
              className={`pointer-events-none absolute inset-0 backdrop-blur-[3.5px] will-change-transform ${
                variant === 'left-to-right'
                  ? 'bg-gradient-to-r from-[#0b182c]/42 via-[#081222]/48 to-[#050b16]/58 border-l border-white/15'
                  : 'bg-gradient-to-l from-[#0b182c]/42 via-[#081222]/48 to-[#050b16]/58 border-r border-white/15'
              }`}
            >
              <div
                className={`absolute inset-y-0 ${variant === 'left-to-right' ? 'left-0' : 'right-0'} w-[1.5px] bg-gradient-to-b ${theme.seam}`}
              />
            </div>
          )}

          {/* Embedded Tool Name on Frosted Glass */}
          {label && (
            <div
              ref={labelRef}
              className={`pointer-events-none absolute z-30 ${labelPositionClass}`}
            >
              <div
                className={`font-bold uppercase tracking-[0.14em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] truncate ${theme.text} ${
                  compact ? 'text-[9.5px]' : 'text-xs sm:text-sm'
                }`}
              >
                {label}
              </div>
              {!compact && variant !== 'split' && (
                <div className="mt-1 text-[8.5px] uppercase tracking-[0.2em] text-zinc-300/80 drop-shadow-[0_1px_6px_rgba(0,0,0,0.95)]">
                  Tap lock to unlock
                </div>
              )}
            </div>
          )}

          {/* Animated Padlock Trigger positioned cleanly per shutter direction */}
          <button
            ref={lockWrapRef}
            type="button"
            data-panel-lock-btn="true"
            onClick={handleUnlock}
            aria-label={label ? `Unlock ${label}` : 'Unlock card'}
            title={label ? `Unlock ${label}` : 'Unlock card'}
            className={`absolute z-40 ${lockPositionClass} inline-flex items-center justify-center rounded-full border backdrop-blur-md transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] cursor-pointer ${theme.lockBorder} ${theme.lockBg} ${theme.lockGlow} ${
              compact ? 'w-7 h-7' : 'w-10 h-10 sm:w-11 sm:h-11'
            }`}
          >
            <AnimatedPadlockIcon
              stroke={theme.stroke}
              size={compact ? 13 : 18}
              shackleRef={shackleRef}
              unlocking={unlocking}
            />
          </button>
        </div>
      )}
    </div>
  );
};
