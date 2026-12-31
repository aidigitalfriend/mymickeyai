'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Compass,
  Cookie,
  CreditCard,
  Crown,
  FileText,
  Fingerprint,
  Flag,
  FlaskConical,
  Gift,
  Home,
  LayoutDashboard,
  Loader2,
  Lock,
  LogIn,
  Mail,
  Power,
  RefreshCw,
  Scale,
  Send,
  Shield,
  Sliders,
  Smartphone,
  Sparkles,
  Terminal,
  Trash2,
  UserPlus,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react';

export type RippleIconName =
  | 'alert'
  | 'arrow'
  | 'check'
  | 'compass'
  | 'cookie'
  | 'credit-card'
  | 'crown'
  | 'dashboard'
  | 'file'
  | 'fingerprint'
  | 'flag'
  | 'flask'
  | 'gift'
  | 'home'
  | 'lock'
  | 'login'
  | 'mail'
  | 'power'
  | 'refresh'
  | 'scale'
  | 'send'
  | 'shield'
  | 'sliders'
  | 'smartphone'
  | 'sparkles'
  | 'terminal'
  | 'trash'
  | 'user-plus'
  | 'wrench'
  | 'x'
  | 'zap';

export type RippleAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'rose';

const ICON_MAP: Record<RippleIconName, LucideIcon> = {
  alert: AlertTriangle,
  arrow: ArrowRight,
  check: Check,
  compass: Compass,
  cookie: Cookie,
  'credit-card': CreditCard,
  crown: Crown,
  dashboard: LayoutDashboard,
  file: FileText,
  fingerprint: Fingerprint,
  flag: Flag,
  flask: FlaskConical,
  gift: Gift,
  home: Home,
  lock: Lock,
  login: LogIn,
  mail: Mail,
  power: Power,
  refresh: RefreshCw,
  scale: Scale,
  send: Send,
  shield: Shield,
  sliders: Sliders,
  smartphone: Smartphone,
  sparkles: Sparkles,
  terminal: Terminal,
  trash: Trash2,
  'user-plus': UserPlus,
  wrench: Wrench,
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
    ringGradient: string;
    ringFocusClass: string;
    rippleRing: string;
    rippleGlow: string;
  }
> = {
  cyan: {
    labelText: 'text-cyan-200/95',
    iconText: 'text-cyan-300 group-hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(34,211,238,0.7)]',
    haloBg: 'radial-gradient(circle, rgba(0,240,255,0.28) 0%, rgba(0,240,255,0.06) 52%, transparent 74%)',
    ringGradient:
      'conic-gradient(from 0deg, rgba(0,240,255,0.95), rgba(52,211,153,0.8), rgba(167,139,250,0.75), rgba(0,240,255,0.18), rgba(0,240,255,0.95))',
    ringFocusClass: 'focus-visible:ring-cyan-300/80',
    rippleRing: 'rgba(103, 232, 249, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(224,242,254,0.85) 0%, rgba(0,240,255,0.42) 44%, transparent 74%)',
  },
  emerald: {
    labelText: 'text-emerald-200/95',
    iconText: 'text-emerald-300 group-hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(52,211,153,0.7)]',
    haloBg: 'radial-gradient(circle, rgba(0,255,136,0.28) 0%, rgba(0,255,136,0.06) 52%, transparent 74%)',
    ringGradient:
      'conic-gradient(from 0deg, rgba(0,255,136,0.95), rgba(34,211,238,0.85), rgba(251,191,36,0.72), rgba(0,255,136,0.18), rgba(0,255,136,0.95))',
    ringFocusClass: 'focus-visible:ring-emerald-300/80',
    rippleRing: 'rgba(110, 231, 183, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(209,250,229,0.85) 0%, rgba(0,255,136,0.42) 44%, transparent 74%)',
  },
  violet: {
    labelText: 'text-purple-200/95',
    iconText: 'text-violet-300 group-hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(167,139,250,0.7)]',
    haloBg: 'radial-gradient(circle, rgba(167,139,250,0.3) 0%, rgba(167,139,250,0.06) 52%, transparent 74%)',
    ringGradient:
      'conic-gradient(from 0deg, rgba(192,132,252,0.95), rgba(34,211,238,0.82), rgba(244,114,182,0.75), rgba(167,139,250,0.18), rgba(192,132,252,0.95))',
    ringFocusClass: 'focus-visible:ring-violet-300/80',
    rippleRing: 'rgba(196, 181, 253, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(237,233,254,0.85) 0%, rgba(167,139,250,0.42) 44%, transparent 74%)',
  },
  amber: {
    labelText: 'text-amber-200/95',
    iconText: 'text-amber-300 group-hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(251,191,36,0.7)]',
    haloBg: 'radial-gradient(circle, rgba(251,191,36,0.28) 0%, rgba(251,191,36,0.06) 52%, transparent 74%)',
    ringGradient:
      'conic-gradient(from 0deg, rgba(251,191,36,0.95), rgba(251,113,133,0.78), rgba(34,211,238,0.72), rgba(251,191,36,0.18), rgba(251,191,36,0.95))',
    ringFocusClass: 'focus-visible:ring-amber-300/80',
    rippleRing: 'rgba(252, 211, 77, 0.92)',
    rippleGlow: 'radial-gradient(circle, rgba(254,243,199,0.85) 0%, rgba(251,191,36,0.42) 44%, transparent 74%)',
  },
  rose: {
    labelText: 'text-rose-200/95',
    iconText: 'text-rose-300 group-hover:text-white',
    iconGlow: 'drop-shadow-[0_0_10px_rgba(251,113,133,0.7)]',
    haloBg: 'radial-gradient(circle, rgba(251,113,133,0.28) 0%, rgba(251,113,133,0.06) 52%, transparent 74%)',
    ringGradient:
      'conic-gradient(from 0deg, rgba(251,113,133,0.95), rgba(251,191,36,0.8), rgba(192,132,252,0.75), rgba(251,113,133,0.18), rgba(251,113,133,0.95))',
    ringFocusClass: 'focus-visible:ring-rose-300/80',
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
  size?: 'xs' | 'sm' | 'md' | 'lg';
  type?: 'button' | 'submit';
  disabled?: boolean;
  loading?: boolean;
  trackId?: string;
  ariaLabel?: string;
  className?: string;
}

/**
 * Standardized Public/Marketing Action Trigger:
 * - Plain, flat, non-interactive embedded text paired with a dedicated animated icon trigger.
 * - Zero solid button boxes, pill shells, or background fills.
 * - The icon ONLY displays a signature GPU-smooth rotating color ring + gentle breathing glow,
 *   plus a tactile radial light-ripple on click/tap.
 * - Comfortable 36px–44px accessible tap target on mobile and respects `prefers-reduced-motion`.
 */
export default function EmbeddedRippleAction({
  label,
  href,
  onClick,
  iconName,
  accent = 'cyan',
  iconPosition = 'right',
  size = 'md',
  type = 'button',
  disabled = false,
  loading = false,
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

    if (href.startsWith('mailto:') || href.startsWith('http://') || href.startsWith('https://')) {
      window.location.href = href;
      return;
    }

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
    if (disabled || loading) return;

    // For form submit buttons, trigger ripple immediately and let native submit proceed cleanly.
    if (type === 'submit') {
      setRippleKey((prev) => prev + 1);
      return;
    }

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
    }, 210);
  }, [disabled, executeAction, loading, type]);

  const Icon = ICON_MAP[iconName] || ArrowRight;
  const theme = ACCENT_STYLES[accent];

  const labelSizeClass =
    size === 'xs'
      ? 'text-[10px] tracking-[0.14em]'
      : size === 'sm'
        ? 'text-[10px] sm:text-[10.5px] tracking-[0.16em]'
        : size === 'lg'
          ? 'text-xs sm:text-[13px] tracking-[0.18em]'
          : 'text-[10.5px] sm:text-[11.5px] tracking-[0.17em]';

  // Accessible 36px–44px mobile tap targets
  const iconHitClass =
    size === 'xs'
      ? 'h-9 w-9'
      : size === 'sm'
        ? 'h-9 w-9'
        : size === 'lg'
          ? 'h-11 w-11'
          : 'h-10 w-10';

  const iconPixelClass =
    size === 'xs'
      ? 'h-3.5 w-3.5'
      : size === 'sm'
        ? 'h-4 w-4'
        : size === 'lg'
          ? 'h-[19px] w-[19px]'
          : 'h-[17px] w-[17px]';

  const layoutClass =
    iconPosition === 'top'
      ? 'flex-col gap-1.5'
      : iconPosition === 'left'
        ? 'flex-row-reverse gap-2'
        : 'flex-row gap-2';

  const isDisabled = disabled || loading;

  return (
    <span
      data-embedded-action="true"
      className={`inline-flex items-center justify-center ${layoutClass} ${isDisabled ? 'opacity-55' : ''} ${className}`}
    >
      {/* Plain Flat Embedded Typography (NOT animated, NOT boxed) */}
      <span
        data-embedded-label="true"
        className={`pointer-events-none select-none font-bold uppercase leading-none ${labelSizeClass} ${theme.labelText}`}
      >
        {label}
      </span>

      {/* Borderless Clickable Animated Icon Trigger (ONLY interactive element) */}
      <button
        type={type}
        disabled={isDisabled}
        data-embedded-trigger="true"
        data-track={trackId}
        data-href={href}
        aria-label={ariaLabel || label}
        onClick={handleIconTrigger}
        className={`group relative inline-flex ${iconHitClass} shrink-0 items-center justify-center rounded-full border-0 bg-transparent p-0 select-none focus-visible:outline-none focus-visible:ring-2 ${theme.ringFocusClass} transition-transform duration-150 ${
          isDisabled
            ? 'cursor-not-allowed'
            : pressing
              ? 'cursor-pointer scale-90'
              : 'cursor-pointer hover:scale-110 active:scale-90'
        }`}
      >
        {/* Soft Breathing Neon Halo */}
        <span
          aria-hidden="true"
          className="hud-sensor-idle pointer-events-none absolute inset-0 rounded-full"
          style={{ background: theme.haloBg }}
        />

        {/* Active Rotating Multi-Color Ring (Strictly around the icon) */}
        <span
          aria-hidden="true"
          data-embedded-ring="true"
          className="hud-sensor-ring pointer-events-none absolute inset-[2px] rounded-full opacity-85 group-hover:opacity-100 transition-opacity"
          style={{ background: theme.ringGradient }}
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

        {loading ? (
          <Loader2
            aria-hidden="true"
            className={`relative z-10 ${iconPixelClass} animate-spin ${theme.iconText}`}
          />
        ) : (
          <Icon
            aria-hidden="true"
            strokeWidth={1.9}
            className={`hud-sensor-icon-breathe relative z-10 ${iconPixelClass} transition-colors duration-150 ${theme.iconText} ${theme.iconGlow}`}
          />
        )}
      </button>
    </span>
  );
}
