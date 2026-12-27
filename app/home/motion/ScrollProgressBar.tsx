'use client';

import React from 'react';
import { motion, useReducedMotion, useScroll, useSpring } from 'framer-motion';

export default function ScrollProgressBar() {
  const prefersReduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 160,
    damping: 28,
    restDelta: 0.001,
  });

  if (prefersReduced) return null;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed top-0 left-0 right-0 z-[60] h-[2px] bg-transparent"
    >
      <motion.div
        style={{ scaleX }}
        className="h-full w-full origin-left bg-gradient-to-r from-[#00f0ff] via-[#a78bfa] to-[#00ff88] shadow-[0_0_12px_rgba(0,240,255,0.8),0_0_20px_rgba(0,255,136,0.45)] will-change-transform"
      />
    </div>
  );
}
