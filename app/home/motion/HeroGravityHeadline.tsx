'use client';

import React, { useEffect, useLayoutEffect, useRef } from 'react';
import gsap from 'gsap';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const LINE_1 = 'I talk to AI. It listens. It learns. It obeys.';
const LINE_2 = 'Sometimes I build. Sometimes I hack. Always I win.';
const FULL_HEADLINE = `${LINE_1} ${LINE_2}`;

// Exact Line 2 gradient stops: from-[#67e8f9] via-[#c4b5fd] to-[#6ee7b7]
const GRADIENT_START: readonly [number, number, number] = [103, 232, 249];
const GRADIENT_MID: readonly [number, number, number] = [196, 181, 253];
const GRADIENT_END: readonly [number, number, number] = [110, 231, 183];

function lerpChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function getLine2CharColor(progress: number): string {
  const clamped = Math.max(0, Math.min(1, progress));
  if (clamped <= 0.5) {
    const localT = clamped * 2;
    return `rgb(${lerpChannel(GRADIENT_START[0], GRADIENT_MID[0], localT)}, ${lerpChannel(GRADIENT_START[1], GRADIENT_MID[1], localT)}, ${lerpChannel(GRADIENT_START[2], GRADIENT_MID[2], localT)})`;
  }
  const localT = (clamped - 0.5) * 2;
  return `rgb(${lerpChannel(GRADIENT_MID[0], GRADIENT_END[0], localT)}, ${lerpChannel(GRADIENT_MID[1], GRADIENT_END[1], localT)}, ${lerpChannel(GRADIENT_MID[2], GRADIENT_END[2], localT)})`;
}

interface CharToken {
  char: string;
  color?: string;
}

function tokenizeLine(text: string, applyGradient: boolean): CharToken[][] {
  const words = text.split(' ');
  const totalVisibleChars = Math.max(1, text.replace(/\s+/g, '').length - 1);
  let visibleIndex = 0;

  return words.map((word) =>
    Array.from(word).map((char) => {
      const progress = visibleIndex / totalVisibleChars;
      visibleIndex += 1;
      return {
        char,
        color: applyGradient ? getLine2CharColor(progress) : undefined,
      };
    }),
  );
}

const LINE_1_WORDS = tokenizeLine(LINE_1, false);
const LINE_2_WORDS = tokenizeLine(LINE_2, true);

/**
 * Hero <h1> gravity-drop character animation strictly for /home.
 * - Uses GSAP inside gsap.context() for clean React Strict Mode & unmount revert.
 * - Reserves full resting height in-flow on SSR for 0 CLS.
 * - Respects prefers-reduced-motion: reduce (renders full static text with zero animation).
 * - Animates GPU-composited properties only (transform + opacity/autoAlpha) on inner chars
 *   so outer [data-gsap-hero-content] ScrollTrigger exit physics remain completely conflict-free.
 */
export default function HeroGravityHeadline({ className }: { className?: string }) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useIsomorphicLayoutEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ctx = gsap.context(() => {
      const line1Chars = Array.from(
        heading.querySelectorAll<HTMLElement>('[data-gsap-hero-char="true"][data-gsap-hero-line="0"]'),
      );
      const line2Chars = Array.from(
        heading.querySelectorAll<HTMLElement>('[data-gsap-hero-char="true"][data-gsap-hero-line="1"]'),
      );
      const allChars = [...line1Chars, ...line2Chars];

      if (allChars.length === 0) return;

      gsap.set(allChars, {
        y: (i: number) => -(84 + ((i * 11) % 25)),
        x: (i: number) => (i % 2 === 0 ? -1 : 1) * (9 + (i % 4)),
        rotation: (i: number) => (i % 2 === 0 ? -1 : 1) * (8 + ((i * 3) % 5)),
        autoAlpha: 0,
        transformOrigin: '50% 65%',
        force3D: true,
        willChange: 'transform, opacity',
      });

      const STAGGER = 0.038;
      const DROP_DURATION = 0.66;
      const FADE_DURATION = 0.28;
      const SWAY_DURATION = 0.78;

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(allChars, { clearProps: 'transform,opacity,visibility,willChange' });
        },
      });

      if (line1Chars.length > 0) {
        tl.to(
          line1Chars,
          {
            y: 0,
            duration: DROP_DURATION,
            ease: 'bounce.out',
            stagger: STAGGER,
            force3D: true,
          },
          0,
        )
          .to(
            line1Chars,
            {
              autoAlpha: 1,
              duration: FADE_DURATION,
              ease: 'power2.out',
              stagger: STAGGER,
            },
            0,
          )
          .to(
            line1Chars,
            {
              x: 0,
              rotation: 0,
              duration: SWAY_DURATION,
              ease: 'elastic.out(0.75, 0.52)',
              stagger: STAGGER,
              force3D: true,
            },
            0,
          );
      }

      if (line2Chars.length > 0) {
        const line1DropEnd =
          line1Chars.length > 0 ? (line1Chars.length - 1) * STAGGER + DROP_DURATION : 0;
        const line2Start = line1DropEnd + 0.25;

        tl.to(
          line2Chars,
          {
            y: 0,
            duration: DROP_DURATION,
            ease: 'bounce.out',
            stagger: STAGGER,
            force3D: true,
          },
          line2Start,
        )
          .to(
            line2Chars,
            {
              autoAlpha: 1,
              duration: FADE_DURATION,
              ease: 'power2.out',
              stagger: STAGGER,
            },
            line2Start,
          )
          .to(
            line2Chars,
            {
              x: 0,
              rotation: 0,
              duration: SWAY_DURATION,
              ease: 'elastic.out(0.75, 0.52)',
              stagger: STAGGER,
              force3D: true,
            },
            line2Start,
          );
      }
    }, headingRef);

    return () => {
      ctx.revert();
    };
  }, []);

  return (
    <h1 ref={headingRef} className={className} aria-label={FULL_HEADLINE}>
      <span className="sr-only">{FULL_HEADLINE}</span>
      <span aria-hidden="true">
        <span className="block">
          {LINE_1_WORDS.map((wordTokens, wIdx) => (
            <React.Fragment key={`l1-w-${wIdx}`}>
              <span className="inline-block whitespace-nowrap">
                {wordTokens.map((token, cIdx) => (
                  <span
                    key={`l1-c-${wIdx}-${cIdx}`}
                    data-gsap-hero-char="true"
                    data-gsap-hero-line="0"
                    className="inline-block whitespace-pre"
                  >
                    {token.char}
                  </span>
                ))}
              </span>
              {wIdx < LINE_1_WORDS.length - 1 ? ' ' : null}
            </React.Fragment>
          ))}
        </span>

        <span className="block">
          {LINE_2_WORDS.map((wordTokens, wIdx) => (
            <React.Fragment key={`l2-w-${wIdx}`}>
              <span className="inline-block whitespace-nowrap">
                {wordTokens.map((token, cIdx) => (
                  <span
                    key={`l2-c-${wIdx}-${cIdx}`}
                    data-gsap-hero-char="true"
                    data-gsap-hero-line="1"
                    className="inline-block whitespace-pre"
                    style={token.color ? { color: token.color } : undefined}
                  >
                    {token.char}
                  </span>
                ))}
              </span>
              {wIdx < LINE_2_WORDS.length - 1 ? ' ' : null}
            </React.Fragment>
          ))}
        </span>
      </span>
    </h1>
  );
}
