'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ArrowRight,
  Compass,
  CreditCard,
  Crown,
  FileText,
  Fingerprint,
  FlaskConical,
  LayoutDashboard,
  Lock,
  LogIn,
  Power,
  Shield,
  Sliders,
  Sparkles,
  Terminal,
  Trash2,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type RippleIconName =
  | 'arrow'
  | 'compass'
  | 'credit-card'
  | 'crown'
  | 'dashboard'
  | 'file'
  | 'fingerprint'
  | 'flask'
  | 'lock'
  | 'login'
  | 'power'
  | 'shield'
  | 'sliders'
  | 'sparkles'
  | 'terminal'
  | 'trash'
  | 'x'
  | 'zap';

export type RippleAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'rose';

const ICON_MAP: Record<RippleIconName, LucideIcon> = {
  arrow: ArrowRight,
  compass: Compass,
  'credit-card': CreditCard,
  crown: Crown,
  dashboard: LayoutDashboard,
  file: FileText,
  fingerprint: Fingerprint,
  flask: FlaskConical,
  lock: Lock,
  login: LogIn,
  power: Power,
  shield: Shield,
  sliders: Sliders,
  sparkles: Sparkles,
  terminal: Terminal,
  trash: Trash2,
  x: X,
  zap: Zap,
};

const ACCENT_STYLES: Record<
  RippleAccent,
  {
    labelText: string;
    iconText: string;
    iconGlow: string;
    haloBg: string;
    rippleRing: string;
    rippleGlow: string;
  }
> = {
  cyan: {
    labelText: 'text-cyan-200/95',
    iconText: 'text-cyan-300 hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(34,211,238,0.65)]',
    haloBg: 'radial-gradient(circle, rgba(0,240,255,0.28) 0%, rgba(0,240,255,0.06) 52%, transparent 74%)',
    rippleRing: 'rgba(103, 232, 249, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(0,240,255,0.42) 44%, transparent 74%)',
  },
  emerald: {
    labelText: 'text-emerald-200/95',
    iconText: 'text-emerald-300 hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(52,211,153,0.65)]',
    haloBg: 'radial-gradient(circle, rgba(0,255,136,0.28) 0%, rgba(0,255,136,0.06) 52%, transparent 74%)',
    rippleRing: 'rgba(110, 231, 183, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(209,250,229,0.85) 0%, rgba(0,255,136,0.42) 44%, transparent 74%)',
  },
  violet: {
    labelText: 'text-purple-200/95',
    iconText: 'text-violet-300 hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(167,139,250,0.65)]',
    haloBg: 'radial-gradient(circle, rgba(167,139,250,0.3) 0%, rgba(167,139,250,0.06) 52%, transparent 74%)',
    rippleRing: 'rgba(196, 181, 253, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(237,233,254,0.85) 0%, rgba(167,139,250,0.42) 44%, transparent 74%)',
  },
  amber: {
    labelText: 'text-amber-200/95',
    iconText: 'text-amber-300 hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.65)]',
    haloBg: 'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0.06) 52%, transparent 74%)',
    rippleRing: 'rgba(252, 211, 77, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(254,243,199,0.85) 0%, rgba(251,191,36,0.42) 44%, transparent 74%)',
  },
  rose: {
    labelText: 'text-rose-200/95',
    iconText: 'text-rose-300 hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(251,113,133,0.65)]',
    haloBg: 'radial-gradient(circle, rgba(251,113,133,0.28) 0%, rgba(251,113,133,0.06) 52%, transparent 74%)',
    rippleRing: 'rgba(253, 164, 175, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(255,228,230,0.85) 0%, rgba(251,113,133,0.42) 44%, transparent 74%)',
  },
};

export interface EmbeddedRippleActionProps {
  label: string;
  href?: string;
  onClick?: () => void;
  iconName: RippleIconName;
  accent?: RippleAccent;
  iconPosition?: 'right' | 'left' | 'top';
  size?: 'sm' | 'md' | 'lg';
  trackId?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Embedded Glass Text + Clickable Ripple Icon Trigger (for public/marketing pages).
 * - Zero borders, zero badge pills, zero button boxes or backgrounds.
 * - The label is flat, non-interactive embedded glass typography.
 * - ONLY the glowing icon button is interactive: on press it scales inward (`0.90`),
 *   emits a radial fingerprint-sensor light-ripple burst, and then navigates/triggers.
 */
export default function EmbeddedRippleAction({
  label,
  href,
  onClick,
  iconName,
  accent = 'cyan',
  iconPosition = 'right',
  size = 'md',
  trackId,
  ariaLabel,
  className = '',
}: EmbeddedRippleActionProps) {
  const router = useRouter();
  const [pressing, setPressing] = useState(false);
  const [rippleKey, setRippleKey] = useState(0);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const executeAction = useCallback(() => {
    if (onClick) {
      onClick();
    }
    if (!href) return;

    if (href.startsWith('#')) {
      const target = document.querySelector<HTMLElement>(href);
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        window.location.hash = href;
      }
      return;
    }

    router.push(href);
  }, [href, onClick, router]);

  const handleIconTrigger = useCallback(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      executeAction();
      return;
    }

    setPressing(true);
    setRippleKey((prev) => prev + 1);

    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }

    timerRef.current = window.setTimeout(() => {
      setPressing(false);
      executeAction();
    }, 230);
  }, [executeAction]);

  const Icon = ICON_MAP[iconName] || ArrowRight;
  const theme = ACCENT_STYLES[accent];

  const labelSizeClass =
    size === 'sm'
      ? 'text-[10px] sm:text-[10.5px] tracking-[0.16em]'
      : size === 'lg'
        ? 'text-xs sm:text-[13px] tracking-[0.18em]'
        : 'text-[10.5px] sm:text-[11.5px] tracking-[0.17em]';

  const iconHitClass =
    size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-10 w-10' : 'h-9 w-9';

  const iconPixelClass =
    size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-[19px] w-[19px]' : 'h-[17px] w-[17px]';

  const layoutClass =
    iconPosition === 'top'
      ? 'flex-col gap-1'
      : iconPosition === 'left'
        ? 'flex-row-reverse gap-2'
        : 'flex-row gap-2';

  return (
    <span
      data-embedded-action="true"
      className={`inline-flex items-center justify-center ${layoutClass} ${className}`}
    >
      {/* Flat Embedded Glass Typography (NOT clickable) */}
      <span
        data-embedded-label="true"
        className={`pointer-events-none select-none font-bold uppercase leading-none ${labelSizeClass} ${theme.labelText}`}
      >
        {label}
      </span>

      {/* Borderless Clickable Ripple Icon Trigger (ONLY interactive element) */}
      <button
        type="button"
        data-embedded-trigger="true"
        data-track={trackId}
        data-href={href}
        aria-label={ariaLabel || label}
        onClick={handleIconTrigger}
        className={`group relative inline-flex ${iconHitClass} shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 cursor-pointer select-none focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-cyan-300/70 transition-transform duration-150 ${
          pressing ? 'scale-90' : 'hover:scale-110 active:scale-90'
        }`}
      >
        {/* Subtle Alive Idle Glow Halo (signals interactivity without any border/box) */}
        <span
          aria-hidden="true"
          className="hud-sensor-idle pointer-events-none absolute inset-0 rounded-full"
          style={{ background: theme.haloBg }}
        />

        {/* Radial Fingerprint-Sensor Light-Ripple Burst on Press */}
        {rippleKey > 0 && (
          <React.Fragment key={rippleKey}>
            <span
              data-embedded-ripple="true"
              aria-hidden="true"
              className="hud-sensor-ripple pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: `0 0 0 1.5px ${theme.rippleRing}, 0 0 18px ${theme.rippleRing}`,
                background: theme.rippleGlow,
              }}
            />
            <span
              aria-hidden="true"
              className="hud-sensor-ripple-outer pointer-events-none absolute inset-0 rounded-full"
              style={{
                boxShadow: `0 0 0 1px ${theme.rippleRing}`,
              }}
            />
          </React.Fragment>
        )}

        <Icon
          aria-hidden="true"
          strokeWidth={1.85}
          className={`relative z-10 ${iconPixelClass} transition-all duration-150 ${theme.iconText} ${theme.iconGlow}`}
        />
      </button>
    </span>
  );
}
