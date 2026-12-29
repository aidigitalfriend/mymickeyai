'use client';

import React, { useEffect, type RefObject } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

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

const SEAM_GRADIENTS: Record<PanelRevealAccent, string> = {
  cyan: 'from-[#00f0ff]/85 via-cyan-300/60 to-transparent',
  emerald: 'from-[#00ff88]/85 via-emerald-300/60 to-transparent',
  violet: 'from-violet-400/85 via-fuchsia-300/60 to-transparent',
  amber: 'from-[#ffaa00]/85 via-amber-300/60 to-transparent',
  red: 'from-red-400/85 via-rose-300/60 to-transparent',
  pink: 'from-fuchsia-400/85 via-pink-300/60 to-transparent',
  slate: 'from-slate-300/80 via-slate-400/50 to-transparent',
};

/**
 * Reusable cover-open / center-split shutter wrapper matching /home's HUD aesthetic.
 * Always pointer-events-none on shutters and overflow-hidden on frame so clicks & borders stay crisp.
 */
export const PanelCardReveal: React.FC<{
  children: React.ReactNode;
  index: number;
  accent?: PanelRevealAccent;
  roundedClass?: string;
  className?: string;
}> = ({ children, index, accent = 'cyan', roundedClass = 'rounded-2xl', className = '' }) => {
  const variant = getPanelRevealVariant(index);
  const seam = SEAM_GRADIENTS[accent] || SEAM_GRADIENTS.cyan;

  return (
    <div
      data-panel-gate="true"
      data-panel-variant={variant}
      className={`relative overflow-hidden ${roundedClass} ${className}`}
    >
      <div data-panel-gate-inner="true" className="h-full w-full">
        {children}
      </div>

      {variant === 'split' && (
        <>
          <div
            aria-hidden="true"
            data-panel-gate-left="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-[#020408]/95 via-[#040914]/92 to-[#06111e]/88 border-r border-white/15 will-change-transform"
          >
            <div className={`absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b ${seam}`} />
          </div>
          <div
            aria-hidden="true"
            data-panel-gate-right="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-[#020408]/95 via-[#040914]/92 to-[#06111e]/88 border-l border-white/15 will-change-transform"
          >
            <div className={`absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b ${seam}`} />
          </div>
        </>
      )}

      {variant === 'right-to-left' && (
        <div
          aria-hidden="true"
          data-panel-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-l from-[#06111e]/88 via-[#040914]/92 to-[#020408]/95 border-r border-white/15 will-change-transform"
        >
          <div className={`absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b ${seam}`} />
        </div>
      )}

      {variant === 'left-to-right' && (
        <div
          aria-hidden="true"
          data-panel-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-[#06111e]/88 via-[#040914]/92 to-[#020408]/95 border-l border-white/15 will-change-transform"
        >
          <div className={`absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b ${seam}`} />
        </div>
      )}
    </div>
  );
};

function findScrollContainer(el: HTMLElement): HTMLElement | null {
  const explicit = el.closest<HTMLElement>('[data-panel-scroller="true"]');
  if (explicit) return explicit;
  let cur: HTMLElement | null = el;
  while (cur && cur !== document.body) {
    const style = window.getComputedStyle(cur);
    if (style.overflowY === 'auto' || style.overflowY === 'scroll') {
      return cur;
    }
    cur = cur.parentElement;
  }
  return null;
}

/**
 * Attaches GPU-composited GSAP ScrollTrigger cover-open reveals scoped strictly
 * to the panel's own scroll container (never `window`), firing immediately for
 * initially visible cards and `once: true` for cards scrolled into view.
 */
export function usePanelCardReveals(
  containerRef: RefObject<HTMLElement | null>,
  deps: ReadonlyArray<unknown> = [],
  enabled = true,
): void {
  useEffect(() => {
    const container = containerRef.current;
    if (!container || !enabled) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const gates = Array.from(container.querySelectorAll<HTMLElement>('[data-panel-gate="true"]'));
    if (gates.length === 0) return;

    if (reducedMotion) {
      gates.forEach((gate) => {
        const shutters = gate.querySelectorAll<HTMLElement>(
          '[data-panel-gate-left], [data-panel-gate-right], [data-panel-gate-cover]',
        );
        shutters.forEach((s) => {
          s.style.display = 'none';
        });
        const inner = gate.querySelector<HTMLElement>('[data-panel-gate-inner]');
        if (inner) {
          inner.style.opacity = '1';
          inner.style.transform = 'none';
        }
      });
      return;
    }

    const scroller = findScrollContainer(container);
    let postSlideTimer: number | null = null;
    let rafId: number | null = null;

    const ctx = gsap.context(() => {
      const revealGate = (gate: HTMLElement, delay = 0) => {
        if (gate.dataset.panelOpened === '1') return;
        gate.dataset.panelOpened = '1';

        const variant = (gate.dataset.panelVariant as PanelRevealVariant) || 'split';
        const left = gate.querySelector<HTMLElement>('[data-panel-gate-left]');
        const right = gate.querySelector<HTMLElement>('[data-panel-gate-right]');
        const cover = gate.querySelector<HTMLElement>('[data-panel-gate-cover]');
        const inner = gate.querySelector<HTMLElement>('[data-panel-gate-inner]');

        const tl = gsap.timeline({
          delay,
          onComplete: () => {
            if (left) left.style.display = 'none';
            if (right) right.style.display = 'none';
            if (cover) cover.style.display = 'none';
            if (inner) gsap.set(inner, { clearProps: 'transform,opacity,visibility' });
          },
        });

        if (inner) {
          tl.to(
            inner,
            {
              scale: 1,
              autoAlpha: 1,
              y: 0,
              duration: 0.52,
              ease: 'power3.out',
            },
            0,
          );
        }

        if (variant === 'split') {
          if (left) {
            tl.to(left, { xPercent: -105, autoAlpha: 0, duration: 0.58, ease: 'power3.out' }, 0);
          }
          if (right) {
            tl.to(right, { xPercent: 105, autoAlpha: 0, duration: 0.58, ease: 'power3.out' }, 0);
          }
        } else if (cover) {
          const targetX = variant === 'left-to-right' ? 105 : -105;
          tl.to(cover, { xPercent: targetX, autoAlpha: 0, duration: 0.56, ease: 'power3.out' }, 0);
        }
      };

      const scrollerRect = scroller
        ? scroller.getBoundingClientRect()
        : { top: 0, bottom: window.innerHeight };

      let initialVisibleCount = 0;

      gates.forEach((gate) => {
        // Reset closed initial state cleanly on fresh mount / filter change
        delete gate.dataset.panelOpened;
        const left = gate.querySelector<HTMLElement>('[data-panel-gate-left]');
        const right = gate.querySelector<HTMLElement>('[data-panel-gate-right]');
        const cover = gate.querySelector<HTMLElement>('[data-panel-gate-cover]');
        const inner = gate.querySelector<HTMLElement>('[data-panel-gate-inner]');

        if (left) {
          left.style.display = '';
          gsap.set(left, { xPercent: 0, autoAlpha: 0.96 });
        }
        if (right) {
          right.style.display = '';
          gsap.set(right, { xPercent: 0, autoAlpha: 0.96 });
        }
        if (cover) {
          cover.style.display = '';
          gsap.set(cover, { xPercent: 0, autoAlpha: 0.96 });
        }
        if (inner) {
          gsap.set(inner, { scale: 0.95, autoAlpha: 0.25, y: 12 });
        }

        const rect = gate.getBoundingClientRect();
        const isInInitialView =
          rect.height > 0 && rect.top < scrollerRect.bottom - 10 && rect.bottom > scrollerRect.top;

        if (isInInitialView) {
          const delay = Math.min(initialVisibleCount * 0.045, 0.36);
          initialVisibleCount += 1;
          revealGate(gate, delay);
        } else {
          ScrollTrigger.create({
            trigger: gate,
            scroller: scroller || undefined,
            start: 'top 95%',
            once: true,
            onEnter: () => revealGate(gate, 0),
          });
        }
      });

      rafId = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
      });

      // Refresh again after 500ms panel slide-in transition settles so off-axis transforms are resolved
      postSlideTimer = window.setTimeout(() => {
        ScrollTrigger.refresh();
        // Safety sweep: reveal any card currently inside the scroller viewport that wasn't caught before slide-in
        const sRect = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
        let sweepIdx = 0;
        gates.forEach((gate) => {
          if (gate.dataset.panelOpened === '1') return;
          const r = gate.getBoundingClientRect();
          if (r.height > 0 && r.top < sRect.bottom - 8 && r.bottom > sRect.top) {
            revealGate(gate, Math.min(sweepIdx * 0.04, 0.28));
            sweepIdx += 1;
          }
        });
      }, 540);
    }, container);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      if (postSlideTimer !== null) window.clearTimeout(postSlideTimer);
      ctx.revert();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, ...deps]);
}
