'use client';

import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

gsap.registerPlugin(ScrollTrigger);

interface HomeGsapOrchestratorProps {
  children: React.ReactNode;
}

/**
 * Single unified GSAP + ScrollTrigger + Lenis controller strictly scoped to /home.
 * - Uses gsap.context() + gsap.matchMedia() for clean React Strict Mode revert & unmount cleanup.
 * - Syncs Lenis with ScrollTrigger.update + gsap.ticker (lagSmoothing(0)).
 * - Respects prefers-reduced-motion: reduce and shrinks horizontal travel on <768px mobile.
 * - Zero impact on /mint, /tools, /lab, or any other route.
 */
export default function HomeGsapOrchestrator({ children }: HomeGsapOrchestratorProps) {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    let lenis: Lenis | null = null;
    let tickerFn: ((time: number) => void) | null = null;

    const handleAnchorClick = (ev: MouseEvent) => {
      if (!lenis) return;
      const target = ev.target as HTMLElement | null;
      const anchor = target?.closest<HTMLAnchorElement>('a[href^="#"]');
      if (!anchor) return;
      const hash = anchor.getAttribute('href');
      if (!hash || hash === '#') return;
      const dest = document.querySelector<HTMLElement>(hash);
      if (!dest) return;
      ev.preventDefault();
      lenis.scrollTo(dest, { offset: -76, duration: 1.15 });
    };

    if (!reducedMotionQuery.matches) {
      lenis = new Lenis({
        lerp: 0.085,
        smoothWheel: true,
        wheelMultiplier: 0.95,
        touchMultiplier: 1.15,
      });

      lenis.on('scroll', ScrollTrigger.update);

      tickerFn = (time: number) => {
        lenis?.raf(time * 1000);
      };
      gsap.ticker.add(tickerFn);
      gsap.ticker.lagSmoothing(0);
      document.addEventListener('click', handleAnchorClick);
    }

    const mm = gsap.matchMedia(root);

    mm.add(
      {
        isDesktop: '(min-width: 768px) and (prefers-reduced-motion: no-preference)',
        isMobile: '(max-width: 767px) and (prefers-reduced-motion: no-preference)',
        reduceMotion: '(prefers-reduced-motion: reduce)',
      },
      (context) => {
        const cond = context.conditions || {};
        const isMobile = Boolean(cond.isMobile);
        const reduceMotion = Boolean(cond.reduceMotion);

        if (reduceMotion) {
          gsap.set('[data-gsap-gate-left], [data-gsap-gate-right]', { display: 'none' });
          gsap.set('[data-gsap-progress]', { display: 'none' });
          return;
        }

        // 1. Razor-thin top viewport scroll progress bar (GPU scaleX 0 -> 1)
        const progressEl = root.querySelector<HTMLElement>('[data-gsap-progress]');
        if (progressEl) {
          gsap.fromTo(
            progressEl,
            { scaleX: 0 },
            {
              scaleX: 1,
              ease: 'none',
              scrollTrigger: {
                trigger: root,
                start: 'top top',
                end: 'bottom bottom',
                scrub: true,
              },
            },
          );
        }

        // 2. Hero word-by-word entrance on mount + reversible scroll exit (normal document flow, zero overlap)
        const heroWords = root.querySelectorAll<HTMLElement>('[data-gsap-hero-word]');
        if (heroWords.length > 0) {
          gsap.fromTo(
            heroWords,
            {
              y: isMobile ? 22 : 36,
              autoAlpha: 0,
              rotateX: isMobile ? 10 : 18,
              transformOrigin: '50% 100%',
            },
            {
              y: 0,
              autoAlpha: 1,
              rotateX: 0,
              duration: 0.65,
              stagger: 0.04,
              ease: 'power3.out',
              clearProps: 'transform,opacity,visibility',
            },
          );
        }

        const heroSection = root.querySelector<HTMLElement>('#home');
        const heroContent = root.querySelector<HTMLElement>('[data-gsap-hero-content]');
        if (heroSection && heroContent) {
          gsap.to(heroContent, {
            y: isMobile ? -42 : -90,
            scale: isMobile ? 0.94 : 0.9,
            autoAlpha: 0,
            ease: 'none',
            scrollTrigger: {
              trigger: heroSection,
              start: 'top top',
              end: 'bottom top',
              scrub: 0.6,
            },
          });
        }

        // 3. Cinematic Split / Gate Reveals (Tools Hub, AI Lab, Bottom Launch Callout)
        const gates = root.querySelectorAll<HTMLElement>('[data-gsap-gate]');
        gates.forEach((gate) => {
          const leftShutter = gate.querySelector<HTMLElement>('[data-gsap-gate-left]');
          const rightShutter = gate.querySelector<HTMLElement>('[data-gsap-gate-right]');
          const inner = gate.querySelector<HTMLElement>('[data-gsap-gate-inner]');
          const isBottomGate = gate.dataset.gsapGatePosition === 'bottom';

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: gate,
              start: isBottomGate ? 'top 96%' : 'top 92%',
              end: isBottomGate ? 'bottom 94%' : 'top 48%',
              scrub: 0.55,
            },
          });

          if (inner) {
            tl.fromTo(
              inner,
              { scale: isMobile ? 0.96 : 0.94, autoAlpha: 0.25, y: isMobile ? 16 : 26 },
              { scale: 1, autoAlpha: 1, y: 0, ease: 'power2.out' },
              0,
            );
          }
          if (leftShutter) {
            tl.fromTo(
              leftShutter,
              { xPercent: 0, autoAlpha: 0.92 },
              { xPercent: -105, autoAlpha: 0, ease: 'power2.inOut' },
              0,
            );
          }
          if (rightShutter) {
            tl.fromTo(
              rightShutter,
              { xPercent: 0, autoAlpha: 0.92 },
              { xPercent: 105, autoAlpha: 0, ease: 'power2.inOut' },
              0,
            );
          }
        });

        // 4. Word-by-word scrubbed section heading reveals (reversible on scroll up)
        const headings = root.querySelectorAll<HTMLElement>('[data-gsap-heading]');
        headings.forEach((heading) => {
          const words = heading.querySelectorAll<HTMLElement>('[data-gsap-word]');
          if (words.length === 0) return;
          const isBottomHeading = heading.dataset.gsapHeadingPosition === 'bottom';

          gsap.fromTo(
            words,
            {
              y: isMobile ? 22 : 36,
              autoAlpha: 0,
              rotateX: isMobile ? 8 : 16,
              transformOrigin: '50% 100%',
            },
            {
              y: 0,
              autoAlpha: 1,
              rotateX: 0,
              stagger: 0.045,
              ease: 'power2.out',
              scrollTrigger: {
                trigger: heading,
                start: isBottomHeading ? 'top 96%' : 'top 92%',
                end: isBottomHeading ? 'bottom 92%' : 'top 56%',
                scrub: 0.5,
              },
            },
          );
        });

        // 5. Unified Bold Directional Card Entrances across every /home grid (scrubbed & 100% reversible)
        const grids = root.querySelectorAll<HTMLElement>('[data-gsap-grid]');
        const xDist = isMobile ? 24 : 60;
        const yDist = isMobile ? 26 : 40;

        grids.forEach((grid) => {
          const cards = Array.from(grid.querySelectorAll<HTMLElement>('[data-gsap-card]'));
          if (cards.length === 0) return;
          const isLow = grid.dataset.gsapGridPosition === 'low';

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: grid,
              start: isLow ? 'top 95%' : 'top 90%',
              end: isLow ? 'bottom 92%' : 'top 42%',
              scrub: 0.55,
            },
          });

          cards.forEach((card, idx) => {
            const dir = card.dataset.gsapDir || 'bottom';
            const fromX = dir === 'left' ? -xDist : dir === 'right' ? xDist : 0;
            const fromY = dir === 'bottom' ? yDist : isMobile ? 14 : 22;

            tl.fromTo(
              card,
              {
                x: fromX,
                y: fromY,
                scale: 0.94,
                autoAlpha: 0,
              },
              {
                x: 0,
                y: 0,
                scale: 1,
                autoAlpha: 1,
                duration: 0.65,
                ease: 'power2.out',
              },
              idx * 0.14,
            );
          });
        });

        ScrollTrigger.refresh();
      },
    );

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      if (tickerFn) {
        gsap.ticker.remove(tickerFn);
      }
      if (lenis) {
        lenis.destroy();
        lenis = null;
      }
      mm.revert();
    };
  }, []);

  return (
    <div ref={rootRef} className="relative min-h-screen w-full overflow-x-clip bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
      {children}
    </div>
  );
}
