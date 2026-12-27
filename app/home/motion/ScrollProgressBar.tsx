'use client';

import React from 'react';
import { motion, useScroll } from 'framer-motion';
import { useHomeMotionEnv } from './HomeLenisProvider';

/**
 * Razor-thin GPU-accelerated top viewport scroll progress bar.
 * Driven directly by Lenis-smoothed scrollYProgress via scaleX (no extra spring lag).
 */
export default function ScrollProgressBar() {
  const { prefersReduced } = useHomeMotionEnv();
  const { scrollYProgress } = useScroll();

  if (prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[60] h-[2px] bg-transparent"
    >
      <motion.div
        style={{ scaleX: scrollYProgress }}
        className="h-full w-full origin-left bg-gradient-to-r from-[#00f0ff] via-[#a78bfa] to-[#00ff88] shadow-[0_0_12px_rgba(0,240,255,0.8),0_0_20px_rgba(0,255,136,0.45)] will-change-transform"
      />
    </div>
  );
}
