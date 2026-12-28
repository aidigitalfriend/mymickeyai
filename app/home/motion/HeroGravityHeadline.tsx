'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface TaglineRow {
  text: string;
  gradient?: boolean;
}

const HERO_TAGLINE_LINES: readonly TaglineRow[] = [
  { text: 'I talk to AI.' },
  { text: 'It listens. It learns. It obeys.' },
  { text: 'Sometimes I build.', gradient: true },
  { text: 'Sometimes I hack.', gradient: true },
  { text: 'Always I win.', gradient: true },
] as const;

const FULL_TAGLINE = HERO_TAGLINE_LINES.map((line) => line.text).join(' ');

/**
 * Hero brand display (`mymickey.ai`) + 5 strictly locked non-wrapping tagline lines for /home.
 * - Replaces the old badge with a prominent cyber-HUD `mymickey.ai` brand header.
 * - Locks all 5 tagline lines via `block whitespace-nowrap` + fluid `clamp()` sizing so lines
 *   never auto-wrap on mobile or desktop.
 * - Runs a crisp, fast (~1.12s) line-by-line GSAP entrance inside `gsap.context()` using
 *   GPU-composited properties only, leaving the outer `[data-gsap-hero-content]` ScrollTrigger
 *   exit animation conflict-free.
 * - Reserves full height from SSR frame 0 (0 CLS) and respects `prefers-reduced-motion: reduce`.
 */
export default function HeroGravityHeadline() {
  const containerRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = gsap.context(() => {
      const brandEl = container.querySelector<HTMLElement>('[data-gsap-hero-brand="true"]');
      const ruleEl = container.querySelector<HTMLElement>('[data-gsap-hero-rule="true"]');
      const lineEls = Array.from(container.querySelectorAll<HTMLElement>('[data-gsap-hero-line]'));
      const animatedNodes: HTMLElement[] = [
        ...(brandEl ? [brandEl] : []),
        ...(ruleEl ? [ruleEl] : []),
        ...lineEls,
      ];

      if (animatedNodes.length === 0) return;

      if (brandEl) {
        gsap.set(brandEl, {
          y: -16,
          scale: 0.96,
          autoAlpha: 0,
          force3D: true,
          willChange: 'transform, opacity',
        });
      }

      if (ruleEl) {
        gsap.set(ruleEl, {
          scaleX: 0,
          autoAlpha: 0,
          transformOrigin: '50% 50%',
          force3D: true,
          willChange: 'transform, opacity',
        });
      }

      if (lineEls.length > 0) {
        gsap.set(lineEls, {
          y: 20,
          scale: 0.985,
          autoAlpha: 0,
          force3D: true,
          willChange: 'transform, opacity',
        });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(animatedNodes, { clearProps: 'transform,opacity,visibility,willChange' });
        },
      });

      if (brandEl) {
        tl.to(
          brandEl,
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.44,
            ease: 'power3.out',
            force3D: true,
          },
          0,
        );
      }

      if (ruleEl) {
        tl.to(
          ruleEl,
          {
            scaleX: 1,
            autoAlpha: 0.85,
            duration: 0.42,
            ease: 'power2.out',
            force3D: true,
          },
          0.1,
        );
      }

      if (lineEls.length > 0) {
        tl.to(
          lineEls,
          {
            y: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.5,
            stagger: 0.11,
            ease: 'back.out(1.25)',
            force3D: true,
          },
          0.18,
        );
      }
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={containerRef} className="flex flex-col items-center space-y-5 sm:space-y-6">
      {/* Prominent HUD Brand Display */}
      <div className="flex flex-col items-center">
        <div
          data-gsap-hero-brand="true"
          className="whitespace-nowrap font-bold tracking-[0.08em] leading-none text-[clamp(1.85rem,6.2vw,4.15rem)] bg-gradient-to-r from-[#00f0ff] via-sky-200 to-[#00ff88] bg-clip-text text-transparent drop-shadow-[0_0_24px_rgba(0,240,255,0.42)] select-none"
          style={{ fontFamily: "'Orbitron', ui-monospace, monospace" }}
        >
          mymickey.ai
        </div>
        <div
          data-gsap-hero-rule="true"
          aria-hidden="true"
          className="mt-3 sm:mt-4 h-[2px] w-36 sm:w-52 bg-gradient-to-r from-transparent via-[#00f0ff] to-transparent opacity-85 shadow-[0_0_12px_rgba(0,240,255,0.75)]"
        />
      </div>

      {/* 5 Strictly Locked, Non-Wrapping Tagline Lines */}
      <h1
        aria-label={FULL_TAGLINE}
        className="mx-auto flex flex-col items-center gap-1 sm:gap-1.5 font-bold tracking-[0.015em] leading-[1.24] text-[clamp(0.88rem,3.4vw,2.3rem)] text-[#e2f1ff]"
      >
        {HERO_TAGLINE_LINES.map((line, idx) => (
          <span
            key={line.text}
            data-gsap-hero-line={idx}
            className={`block whitespace-nowrap ${
              line.gradient
                ? 'bg-gradient-to-r from-[#67e8f9] via-[#c4b5fd] to-[#6ee7b7] bg-clip-text text-transparent'
                : 'text-[#e2f1ff]'
            }`}
          >
            {line.text}
          </span>
        ))}
      </h1>
    </div>
  );
}
