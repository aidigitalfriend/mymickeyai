'use client';

import React, { useState, useRef, useEffect, useId, useCallback } from 'react';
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

// ── Exclusive Group Coordinator (only one shutter open at a time per section) ──
type GroupListener = (openedInstanceId: string) => void;
const SHUTTER_GROUPS = new Map<string, Set<GroupListener>>();

function subscribeShutterGroup(group: string, listener: GroupListener): () => void {
  let set = SHUTTER_GROUPS.get(group);
  if (!set) {
    set = new Set<GroupListener>();
    SHUTTER_GROUPS.set(group, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
    if (set && set.size === 0) {
      SHUTTER_GROUPS.delete(group);
    }
  };
}

function notifyShutterOpened(group: string, openedInstanceId: string): void {
  const set = SHUTTER_GROUPS.get(group);
  if (!set) return;
  set.forEach((fn) => fn(openedInstanceId));
}

const ACCENT_THEME: Record<
  PanelRevealAccent,
  {
    seam: string;
    text: string;
    stroke: string;
    haloBg: string;
    ringGradient: string;
  }
> = {
  cyan: {
    seam: 'from-transparent via-[#00f0ff]/80 to-transparent',
    text: 'text-cyan-200',
    stroke: '#22d3ee',
    haloBg: 'radial-gradient(circle, rgba(0,240,255,0.34) 0%, rgba(167,139,250,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #00f0ff, #00ff88, #c084fc, #fbbf24, #00f0ff)',
  },
  emerald: {
    seam: 'from-transparent via-[#00ff88]/80 to-transparent',
    text: 'text-emerald-200',
    stroke: '#34d399',
    haloBg: 'radial-gradient(circle, rgba(0,255,136,0.34) 0%, rgba(0,240,255,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #00ff88, #00f0ff, #fbbf24, #a78bfa, #00ff88)',
  },
  violet: {
    seam: 'from-transparent via-violet-400/80 to-transparent',
    text: 'text-violet-200',
    stroke: '#c084fc',
    haloBg: 'radial-gradient(circle, rgba(192,132,252,0.34) 0%, rgba(0,240,255,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #c084fc, #00f0ff, #f472b6, #00ff88, #c084fc)',
  },
  amber: {
    seam: 'from-transparent via-[#ffaa00]/80 to-transparent',
    text: 'text-amber-200',
    stroke: '#fbbf24',
    haloBg: 'radial-gradient(circle, rgba(251,191,36,0.34) 0%, rgba(244,63,94,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #fbbf24, #fb7185, #00f0ff, #34d399, #fbbf24)',
  },
  red: {
    seam: 'from-transparent via-red-400/80 to-transparent',
    text: 'text-red-200',
    stroke: '#fb7185',
    haloBg: 'radial-gradient(circle, rgba(251,113,133,0.34) 0%, rgba(251,191,36,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #fb7185, #fbbf24, #c084fc, #00f0ff, #fb7185)',
  },
  pink: {
    seam: 'from-transparent via-fuchsia-400/80 to-transparent',
    text: 'text-fuchsia-200',
    stroke: '#e879f9',
    haloBg: 'radial-gradient(circle, rgba(232,121,249,0.34) 0%, rgba(0,240,255,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #e879f9, #00f0ff, #fbbf24, #fb7185, #e879f9)',
  },
  slate: {
    seam: 'from-transparent via-slate-300/75 to-transparent',
    text: 'text-slate-200',
    stroke: '#67e8f9',
    haloBg: 'radial-gradient(circle, rgba(103,232,249,0.28) 0%, rgba(167,139,250,0.12) 55%, transparent 78%)',
    ringGradient:
      'conic-gradient(from 0deg, #67e8f9, #cbd5e1, #c084fc, #34d399, #67e8f9)',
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
    className="relative z-10 overflow-visible drop-shadow-[0_0_8px_rgba(34,211,238,0.55)]"
  >
    <path
      ref={shackleRef}
      d="M7 11V7a5 5 0 0 1 10 0v4"
      stroke={stroke}
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={unlocking ? '' : 'mickey-lock-shackle'}
      style={{ transformOrigin: '16px 11px' }}
    />
    <rect
      x="4"
      y="11"
      width="16"
      height="10"
      rx="2.5"
      fill="rgba(2, 6, 14, 0.85)"
      stroke={stroke}
      strokeWidth="1.9"
    />
    <circle cx="12" cy="16" r="1.45" fill={stroke} />
  </svg>
);

/**
 * Locked, click-to-open translucent frosted glass shutter overlay for /mint panel cards.
 * - Exclusive auto-close per `group`: opening any card smoothly closes any previously opened card
 *   in the same section (`Tools Kit`, `AI Tools`, `AI Lab`, `Neural Configs`, etc.).
 * - Animated multi-color rotating neon ring + glowing shackle click on every padlock trigger.
 */
export const PanelCardReveal: React.FC<{
  children: React.ReactNode;
  index: number;
  label?: string;
  accent?: PanelRevealAccent;
  group?: string;
  roundedClass?: string;
  compact?: boolean;
  className?: string;
}> = ({
  children,
  index,
  label,
  accent = 'cyan',
  group = 'default',
  roundedClass = 'rounded-2xl',
  compact = false,
  className = '',
}) => {
  const instanceId = useId();
  const variant = getPanelRevealVariant(index);
  const theme = ACCENT_THEME[accent] || ACCENT_THEME.cyan;

  const [unlocked, setUnlocked] = useState(false);
  const [unlocking, setUnlocking] = useState(false);
  const [shutterMounted, setShutterMounted] = useState(true);

  const unlockedRef = useRef(false);
  const unlockingRef = useRef(false);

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
    unlockedRef.current = unlocked;
  }, [unlocked]);

  useEffect(() => {
    unlockingRef.current = unlocking;
  }, [unlocking]);

  const closeShutterSmoothly = useCallback(() => {
    if (!unlockedRef.current && !unlockingRef.current) return;

    tlRef.current?.kill();
    setUnlocked(false);
    setUnlocking(false);
    unlockedRef.current = false;
    unlockingRef.current = false;
    setShutterMounted(true);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) return;

    // Wait one animation frame for shutter overlay DOM nodes to mount if they were unmounted
    window.requestAnimationFrame(() => {
      const tl = gsap.timeline();
      tlRef.current = tl;

      if (variant === 'split') {
        if (leftPaneRef.current) {
          tl.fromTo(
            leftPaneRef.current,
            { xPercent: -105, autoAlpha: 0 },
            { xPercent: 0, autoAlpha: 1, duration: 0.65, ease: 'power2.inOut' },
            0,
          );
        }
        if (rightPaneRef.current) {
          tl.fromTo(
            rightPaneRef.current,
            { xPercent: 105, autoAlpha: 0 },
            { xPercent: 0, autoAlpha: 1, duration: 0.65, ease: 'power2.inOut' },
            0,
          );
        }
      } else if (singlePaneRef.current) {
        const startX = variant === 'left-to-right' ? 105 : -105;
        tl.fromTo(
          singlePaneRef.current,
          { xPercent: startX, autoAlpha: 0 },
          { xPercent: 0, autoAlpha: 1, duration: 0.65, ease: 'power2.inOut' },
          0,
        );
      }

      if (labelRef.current) {
        tl.fromTo(
          labelRef.current,
          { autoAlpha: 0, y: -4 },
          { autoAlpha: 1, y: 0, duration: 0.35, ease: 'power2.out' },
          0.32,
        );
      }

      if (lockWrapRef.current) {
        tl.fromTo(
          lockWrapRef.current,
          { scale: 0.85, autoAlpha: 0 },
          { scale: 1, autoAlpha: 1, duration: 0.32, ease: 'back.out(1.7)' },
          0.38,
        );
      }

      if (shackleRef.current) {
        tl.set(shackleRef.current, { y: 0, rotation: 0 }, 0);
      }
    });
  }, [variant]);

  // Listen for any sibling card opening in the same group -> auto-close this shutter
  useEffect(() => {
    const unsubscribe = subscribeShutterGroup(group, (openedId) => {
      if (openedId !== instanceId) {
        closeShutterSmoothly();
      }
    });
    return () => {
      unsubscribe();
      tlRef.current?.kill();
    };
  }, [group, instanceId, closeShutterSmoothly]);

  const handleUnlock = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    if (unlocked || unlocking) return;

    // Immediately notify siblings in this section to close smoothly
    notifyShutterOpened(group, instanceId);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setUnlocked(true);
      setShutterMounted(false);
      return;
    }

    setUnlocking(true);
    unlockingRef.current = true;
    tlRef.current?.kill();

    const tl = gsap.timeline({
      onComplete: () => {
        if (innerRef.current) {
          gsap.set(innerRef.current, { clearProps: 'transform,opacity' });
        }
        setUnlocked(true);
        unlockedRef.current = true;
        setUnlocking(false);
        unlockingRef.current = false;
        setShutterMounted(false);
      },
    });
    tlRef.current = tl;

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

    if (variant === 'split') {
      if (leftPaneRef.current) {
        tl.to(
          leftPaneRef.current,
          {
            xPercent: -105,
            autoAlpha: 0,
            duration: 1.1,
            ease: 'power2.inOut',
          },
          0.2,
        );
      }
      if (rightPaneRef.current) {
        tl.to(
          rightPaneRef.current,
          {
            xPercent: 105,
            autoAlpha: 0,
            duration: 1.1,
            ease: 'power2.inOut',
          },
          0.2,
        );
      }
    } else if (singlePaneRef.current) {
      const targetX = variant === 'left-to-right' ? 105 : -105;
      tl.to(
        singlePaneRef.current,
        {
          xPercent: targetX,
          autoAlpha: 0,
          duration: 1.1,
          ease: 'power2.inOut',
        },
        0.2,
      );
    }

    if (innerRef.current) {
      tl.fromTo(
        innerRef.current,
        { scale: 0.985 },
        { scale: 1, duration: 0.95, ease: 'power2.out' },
        0.26,
      );
    }
  };

  const lockPositionClass =
    variant === 'split'
      ? 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'
      : variant === 'right-to-left'
        ? compact
          ? 'bottom-1.5 right-1.5'
          : 'bottom-3.5 right-3.5'
        : compact
          ? 'bottom-1.5 left-1.5'
          : 'bottom-3.5 left-3.5';

  const labelPositionClass =
    variant === 'split'
      ? compact
        ? 'top-1.5 inset-x-2 text-center'
        : 'top-4 inset-x-4 text-center'
      : compact
        ? 'top-2 inset-x-2 text-center'
        : 'top-1/2 -translate-y-1/2 inset-x-4 text-center';

  return (
    <div
      ref={rootRef}
      data-panel-gate="true"
      data-panel-group={group}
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
          animation: mickeyPadlockClick 2.5s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .mickey-lock-shackle { animation: none !important; }
        }
      `}</style>

      {/* Underlying Card */}
      <div
        ref={innerRef}
        data-panel-gate-inner="true"
        className={`h-full w-full transition-opacity duration-500 ${
          unlocked ? 'opacity-100 pointer-events-auto' : 'opacity-65 pointer-events-none select-none'
        }`}
      >
        {children}
      </div>

      {/* Closed-by-Default Translucent Frosted Glass Shutter Overlay */}
      {shutterMounted && (
        <div
          data-panel-shutter-overlay="true"
          className="absolute inset-0 z-20"
        >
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

          {/* Embedded Tool Name */}
          {label && (
            <div
              ref={labelRef}
              className={`pointer-events-none absolute z-30 ${labelPositionClass}`}
            >
              <div
                className={`font-bold uppercase tracking-[0.14em] drop-shadow-[0_2px_10px_rgba(0,0,0,0.95)] truncate ${theme.text} ${
                  compact ? 'text-[9px]' : 'text-xs sm:text-sm'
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

          {/* Animated Multi-Color Rotating Ring + Glowing Padlock Trigger */}
          <button
            ref={lockWrapRef}
            type="button"
            data-panel-lock-btn="true"
            onClick={handleUnlock}
            aria-label={label ? `Unlock ${label}` : 'Unlock card'}
            title={label ? `Unlock ${label}` : 'Unlock card'}
            className={`group absolute z-40 ${lockPositionClass} inline-flex items-center justify-center rounded-full border-0 bg-black/50 backdrop-blur-md transition-transform duration-200 hover:scale-110 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00f0ff] cursor-pointer ${
              compact ? 'w-7 h-7' : 'w-11 h-11 sm:w-12 sm:h-12'
            }`}
          >
            {/* Shifting Multi-Color Halo Glow */}
            <span
              aria-hidden="true"
              className="hud-sensor-idle pointer-events-none absolute -inset-1 rounded-full"
              style={{ background: theme.haloBg }}
            />
            {/* Active Rotating Multi-Color Neon Ring */}
            <span
              aria-hidden="true"
              data-padlock-color-ring="true"
              className="hud-sensor-ring pointer-events-none absolute inset-0 rounded-full opacity-95 group-hover:opacity-100"
              style={{ background: theme.ringGradient }}
            />
            <AnimatedPadlockIcon
              stroke={theme.stroke}
              size={compact ? 11 : 18}
              shackleRef={shackleRef}
              unlocking={unlocking}
            />
          </button>
        </div>
      )}
    </div>
  );
};
