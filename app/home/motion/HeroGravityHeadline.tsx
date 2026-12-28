'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

interface BrandToken {
  id: string;
  char: string;
  isSpace?: boolean;
  x?: number;
  rot?: number;
  gradientClass?: string;
}

const BRAND_TOKENS: readonly BrandToken[] = [
  { id: 'm1', char: 'M', x: 148, rot: -22, gradientClass: 'from-[#00f0ff] to-[#22d3ee]' },
  { id: 'y1', char: 'Y', x: -124, rot: 24, gradientClass: 'from-[#22d3ee] to-[#38bdf8]' },
  { id: 'sp1', char: '\u00A0', isSpace: true },
  { id: 'm2', char: 'M', x: 158, rot: 19, gradientClass: 'from-[#38bdf8] to-[#7dd3fc]' },
  { id: 'i1', char: 'I', x: -146, rot: -25, gradientClass: 'from-[#7dd3fc] to-[#bae6fd]' },
  { id: 'c', char: 'C', x: 96, rot: 21, gradientClass: 'from-[#bae6fd] to-[#e0f2fe]' },
  { id: 'k', char: 'K', x: -92, rot: -18, gradientClass: 'from-[#e0f2fe] to-[#a5f3fc]' },
  { id: 'e', char: 'E', x: 136, rot: -24, gradientClass: 'from-[#a5f3fc] to-[#6ee7b7]' },
  { id: 'y2', char: 'Y', x: -156, rot: 22, gradientClass: 'from-[#6ee7b7] to-[#34d399]' },
  { id: 'sp2', char: '\u00A0', isSpace: true },
  { id: 'a', char: 'A', x: -112, rot: -20, gradientClass: 'from-[#34d399] to-[#10b981]' },
  { id: 'i2', char: 'I', x: -142, rot: 25, gradientClass: 'from-[#10b981] to-[#00ff88]' },
] as const;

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
 * Hero brand (`MY MICKEY AI`) with simultaneous shuffled drop -> magnetic reorder snap,
 * followed by a 5-line wave entrance and description/CTA fade-in inside one GSAP timeline.
 * - Uses GPU-composited properties only inside `gsap.context()` so the outer
 *   `[data-gsap-hero-content]` ScrollTrigger exit stays conflict-free.
 * - Reserves full geometry from SSR frame 0 (0 CLS) and respects `prefers-reduced-motion: reduce`.
 */
export default function HeroGravityHeadline() {
  const containerRef = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const heroCard = container.closest<HTMLElement>('[data-gsap-hero-content="true"]');
    const followupEls = heroCard
      ? Array.from(heroCard.querySelectorAll<HTMLElement>('[data-gsap-hero-followup="true"]'))
      : [];

    const ctx = gsap.context(() => {
      const letterEls = Array.from(
        container.querySelectorAll<HTMLElement>('[data-gsap-hero-letter]'),
      );
      const ruleEl = container.querySelector<HTMLElement>('[data-gsap-hero-rule="true"]');
      const lineEls = Array.from(
        container.querySelectorAll<HTMLElement>('[data-gsap-hero-line]'),
      );

      const allAnimated: HTMLElement[] = [
        ...letterEls,
        ...(ruleEl ? [ruleEl] : []),
        ...lineEls,
        ...followupEls,
      ];

      if (allAnimated.length === 0) return;

      const isNarrow = window.innerWidth < 640;
      const xScale = isNarrow ? 0.52 : 1;

      const letterDefs = BRAND_TOKENS.filter((token) => !token.isSpace);

      // Phase 0: Stage all 10 letters above in scrambled horizontal offsets & alternating rotations
      letterEls.forEach((el, idx) => {
        const def = letterDefs[idx];
        gsap.set(el, {
          x: Math.round((def?.x ?? 0) * xScale),
          y: -140,
          rotation: def?.rot ?? 0,
          autoAlpha: 0,
          transformOrigin: '50% 60%',
          force3D: true,
          willChange: 'transform, opacity',
        });
      });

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
          y: 18,
          skewX: -6,
          scale: 0.96,
          autoAlpha: 0,
          transformOrigin: '50% 50%',
          force3D: true,
          willChange: 'transform, opacity',
        });
      }

      if (followupEls.length > 0) {
        gsap.set(followupEls, {
          y: 14,
          autoAlpha: 0,
          force3D: true,
          willChange: 'transform, opacity',
        });
      }

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(allAnimated, { clearProps: 'transform,opacity,visibility,willChange' });
        },
      });

      // Phase 1: Simultaneous Shuffled Drop (all 10 letters drop together with crisp bounce)
      if (letterEls.length > 0) {
        tl.to(
          letterEls,
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.45,
            ease: 'bounce.out',
            force3D: true,
          },
          0.04,
        );

        // Phase 2: Magnetic Reorder & Snap (letters slide smoothly into exact MY MICKEY AI positions)
        tl.to(
          letterEls,
          {
            x: 0,
            rotation: 0,
            duration: 0.4,
            ease: 'back.out(1.4)',
            force3D: true,
          },
          '>',
        );
      }

      if (ruleEl) {
        tl.to(
          ruleEl,
          {
            scaleX: 1,
            autoAlpha: 0.85,
            duration: 0.36,
            ease: 'power2.out',
            force3D: true,
          },
          '<0.08',
        );
      }

      // Phase 3: 5-Line Tagline Wave Entrance (starts right after MY MICKEY AI snaps into place)
      if (lineEls.length > 0) {
        tl.to(
          lineEls,
          {
            y: 0,
            skewX: 0,
            scale: 1,
            autoAlpha: 1,
            duration: 0.46,
            stagger: 0.12,
            ease: 'power3.out',
            force3D: true,
          },
          '>-0.02',
        );
      }

      // Phase 4: Description paragraph & CTA buttons smoothly follow once Line 5 settles
      if (followupEls.length > 0) {
        tl.to(
          followupEls,
          {
            y: 0,
            autoAlpha: 1,
            duration: 0.42,
            stagger: 0.1,
            ease: 'power3.out',
            force3D: true,
          },
          '>-0.06',
        );
      }
    }, containerRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <div ref={containerRef} className="flex flex-col items-center space-y-5 sm:space-y-6">
      {/* Prominent HUD Brand Display: MY MICKEY AI */}
      <div className="flex flex-col items-center">
        <div
          data-gsap-hero-brand="true"
          aria-label="MY MICKEY AI"
          className="inline-flex items-baseline justify-center whitespace-nowrap font-bold tracking-[0.06em] leading-none text-[clamp(1.6rem,5.8vw,3.95rem)] drop-shadow-[0_0_24px_rgba(0,240,255,0.42)] select-none"
          style={{ fontFamily: "'Orbitron', ui-monospace, monospace" }}
        >
          <span className="sr-only">MY MICKEY AI</span>
          <span aria-hidden="true" className="inline-flex items-baseline whitespace-nowrap">
            {BRAND_TOKENS.map((token) =>
              token.isSpace ? (
                <span key={token.id} className="inline-block w-[0.38em]">
                  {'\u00A0'}
                </span>
              ) : (
                <span
                  key={token.id}
                  data-gsap-hero-letter={token.id}
                  className={`inline-block bg-gradient-to-r ${token.gradientClass || 'from-[#00f0ff] to-[#00ff88]'} bg-clip-text text-transparent`}
                >
                  {token.char}
                </span>
              ),
            )}
          </span>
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
