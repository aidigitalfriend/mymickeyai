'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  /** Vertical entrance/exit offset in px on desktop (automatically halved on mobile) */
  yOffset?: number;
  /** Subtle scale entrance value (e.g. 0.965 -> 1) */
  scaleFrom?: number;
}

/**
 * Reversible scroll-progress-linked section reveal.
 * Scrubs smoothly forward as the section enters the viewport and reverses cleanly when scrolling back up.
 */
export default function ScrollReveal({
  children,
  className,
  yOffset = 36,
  scaleFrom = 0.968,
}: ScrollRevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 140,
    damping: 26,
    mass: 0.35,
  });

  const effY = isMobile ? Math.round(yOffset * 0.45) : yOffset;
  const effScale = isMobile ? 1 - (1 - scaleFrom) * 0.5 : scaleFrom;

  const y = useTransform(smooth, [0, 0.24, 0.8, 1], [effY, 0, 0, -Math.round(effY * 0.3)]);
  const opacity = useTransform(smooth, [0, 0.22, 0.82, 1], [0.16, 1, 1, 0.62]);
  const scale = useTransform(smooth, [0, 0.24, 0.82, 1], [effScale, 1, 1, 0.985]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div ref={ref} className={className}>
      <motion.div
        style={{ y, opacity, scale }}
        className="will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
