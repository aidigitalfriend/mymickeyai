'use client';

import React, { createContext, useContext, useEffect, useState } from 'react';
import Lenis from 'lenis';
import { useReducedMotion } from 'framer-motion';

interface HomeMotionEnv {
  isMobile: boolean;
  prefersReduced: boolean;
}

const HomeMotionEnvContext = createContext<HomeMotionEnv>({
  isMobile: false,
  prefersReduced: false,
});

export function useHomeMotionEnv(): HomeMotionEnv {
  return useContext(HomeMotionEnvContext);
}

/**
 * Smooth inertia scrolling (Lenis) strictly scoped to /home.
 * Cleans up RAF + Lenis instance cleanly on unmount so /mint, /tools, and /lab are 100% unaffected.
 */
export default function HomeLenisProvider({ children }: { children: React.ReactNode }) {
  const prefersReduced = Boolean(useReducedMotion());
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (prefersReduced) return;

    const lenis = new Lenis({
      lerp: 0.085,
      smoothWheel: true,
      wheelMultiplier: 0.95,
      touchMultiplier: 1.15,
    });

    let rafId = 0;
    const raf = (time: number) => {
      lenis.raf(time);
      rafId = window.requestAnimationFrame(raf);
    };
    rafId = window.requestAnimationFrame(raf);

    // Smoothly glide in-page #anchor navigation via Lenis
    const handleAnchorClick = (ev: MouseEvent) => {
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
    document.addEventListener('click', handleAnchorClick);

    return () => {
      document.removeEventListener('click', handleAnchorClick);
      window.cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, [prefersReduced]);

  return (
    <HomeMotionEnvContext.Provider value={{ isMobile, prefersReduced }}>
      {children}
    </HomeMotionEnvContext.Provider>
  );
}
