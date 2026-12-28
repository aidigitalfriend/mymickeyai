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
  pauseAfter: 'none' | 'space' | 'punctuation';
}

function tokenizeLine(text: string, applyGradient: boolean): CharToken[][] {
  const words = text.split(' ');
  const totalVisibleChars = Math.max(1, text.replace(/\s+/g, '').length - 1);
  let visibleIndex = 0;

  return words.map((word, wordIdx) => {
    const chars = Array.from(word);
    const isLastWord = wordIdx === words.length - 1;
    return chars.map((char, charIdx) => {
      const progress = visibleIndex / totalVisibleChars;
      visibleIndex += 1;
      const isLastCharInWord = charIdx === chars.length - 1;
      let pauseAfter: CharToken['pauseAfter'] = 'none';
      if (!isLastWord && isLastCharInWord) {
        pauseAfter = /[.,!?;:]/.test(char) ? 'punctuation' : 'space';
      }
      return {
        char,
        color: applyGradient ? getLine2CharColor(progress) : undefined,
        pauseAfter,
      };
    });
  });
}

const LINE_1_WORDS = tokenizeLine(LINE_1, false);
const LINE_2_WORDS = tokenizeLine(LINE_2, true);

/**
 * Hero <h1> true sequential single-character bouncing-ball drop animation strictly for /home.
 * - Uses a single GSAP timeline inside gsap.context() iterating character-by-character in reading order.
 * - Each character starts hidden high above (y: -140), oversized (scale: 2.8), and tilted (±35deg),
 *   falls heavily to baseline (0.22s, power3.in), then rebounds and bounces like a rubber ball
 *   (0.42s, bounce.out) while spinning smoothly to 0deg before the next letter begins.
 * - Reserves full resting height in-flow on SSR for 0 CLS.
 * - Respects prefers-reduced-motion: reduce (renders full static text immediately).
 * - Animates GPU-composited properties only on inner chars so outer [data-gsap-hero-content]
 *   ScrollTrigger exit physics remain completely conflict-free.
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

      // Initial state: hidden until each character's turn, high above, oversized, alternating tilt
      allChars.forEach((charEl, idx) => {
        const startRot = idx % 2 === 0 ? -35 : 35;
        gsap.set(charEl, {
          autoAlpha: 0,
          y: -140,
          scale: 2.8,
          rotation: startRot,
          transformOrigin: '50% 75%',
          force3D: true,
          willChange: 'transform, opacity',
        });
      });

      const DROP_DURATION = 0.22;
      const REBOUND_RISE = 0.07;
      const BOUNCE_SETTLE = 0.35; // REBOUND_RISE + BOUNCE_SETTLE = 0.42s Phase 2 total
      const PHASE2_TOTAL = REBOUND_RISE + BOUNCE_SETTLE;
      const CHAR_OVERLAP = 0.21; // Next letter begins as current letter finishes its main bounce (-=0.21)
      const SPACE_PAUSE = 0.07;
      const PUNCTUATION_PAUSE = 0.16;
      const LINE_BREAK_PAUSE = 0.25;

      const tl = gsap.timeline({
        onComplete: () => {
          gsap.set(allChars, { clearProps: 'transform,opacity,visibility,willChange' });
        },
      });

      let globalIdx = 0;

      const appendLineChars = (chars: HTMLElement[], startOffset: number): number => {
        let cursor = startOffset;

        chars.forEach((charEl, localIdx) => {
          const idx = globalIdx;
          globalIdx += 1;
          const sign = idx % 2 === 0 ? -1 : 1;
          const midRot = sign * 15; // Rotates partway during heavy drop (±35 -> ±15)

          const phase1Start = cursor;
          const phase2Start = phase1Start + DROP_DURATION;

          // Phase 1 — Heavy drop & shrink (y: -140 -> 0, scale: 2.8 -> 1, rot: ±35 -> ±15)
          tl.to(
            charEl,
            {
              autoAlpha: 1,
              duration: 0.08,
              ease: 'power1.out',
            },
            phase1Start,
          )
            .to(
              charEl,
              {
                y: 0,
                scale: 1,
                rotation: midRot,
                duration: DROP_DURATION,
                ease: 'power3.in',
                force3D: true,
              },
              phase1Start,
            )
            // Phase 2 — Rubber-ball bounce (rebound off baseline + 2-3 bounce.out hops) & smooth spin to 0
            .to(
              charEl,
              {
                y: -36,
                duration: REBOUND_RISE,
                ease: 'power2.out',
                force3D: true,
              },
              phase2Start,
            )
            .to(
              charEl,
              {
                y: 0,
                duration: BOUNCE_SETTLE,
                ease: 'bounce.out',
                force3D: true,
              },
              phase2Start + REBOUND_RISE,
            )
            .to(
              charEl,
              {
                rotation: 0,
                scale: 1,
                duration: PHASE2_TOTAL,
                ease: 'power2.out',
                force3D: true,
                onComplete: () => {
                  gsap.set(charEl, { clearProps: 'willChange' });
                },
              },
              phase2Start,
            );

          const charEnd = phase2Start + PHASE2_TOTAL;
          const isLastInLine = localIdx === chars.length - 1;

          if (isLastInLine) {
            cursor = charEnd;
          } else {
            const pauseKind = charEl.dataset.gsapPauseAfter;
            const extraPause =
              pauseKind === 'punctuation'
                ? PUNCTUATION_PAUSE
                : pauseKind === 'space'
                  ? SPACE_PAUSE
                  : 0;
            cursor = charEnd - CHAR_OVERLAP + extraPause;
          }
        });

        return cursor;
      };

      const line1FinishedAt = appendLineChars(line1Chars, 0);
      if (line2Chars.length > 0) {
        appendLineChars(line2Chars, line1FinishedAt + LINE_BREAK_PAUSE);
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
                    data-gsap-pause-after={token.pauseAfter !== 'none' ? token.pauseAfter : undefined}
                    className="inline-block"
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
                    data-gsap-pause-after={token.pauseAfter !== 'none' ? token.pauseAfter : undefined}
                    className="inline-block"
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
