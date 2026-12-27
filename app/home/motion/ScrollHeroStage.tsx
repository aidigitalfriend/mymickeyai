'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

interface ScrollHeroStageProps {
  children: React.ReactNode;
}

export default function ScrollHeroStage({ children }: ScrollHeroStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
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
    target: containerRef,
    offset: ['start start', 'end start'],
  });

  const smooth = useSpring(scrollYProgress, {
    stiffness: 130,
    damping: 26,
    mass: 0.35,
  });

  // Foreground gently recedes, scales down, and fades as user scrolls past the Hero (reverses cleanly on scroll-up)
  const contentY = useTransform(smooth, [0, 1], [0, isMobile ? -18 : -40]);
  const contentScale = useTransform(smooth, [0, 1], [1, isMobile ? 0.97 : 0.935]);
  const contentOpacity = useTransform(smooth, [0, 0.78, 1], [1, 0.72, 0.22]);

  // Ambient aura drifts slower in opposite depth plane
  const auraY = useTransform(smooth, [0, 1], [0, isMobile ? 28 : 68]);
  const auraScale = useTransform(smooth, [0, 1], [1, 1.18]);
  const auraOpacity = useTransform(smooth, [0, 1], [1, 0.4]);

  return (
    <div ref={containerRef} className="relative">
      <motion.div
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[38rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.12)_0%,rgba(167,139,250,0.06)_45%,transparent_75%)] will-change-transform"
        style={prefersReduced ? undefined : { y: auraY, scale: auraScale, opacity: auraOpacity }}
        aria-hidden="true"
      />
      <motion.div
        className="will-change-transform"
        style={
          prefersReduced
            ? undefined
            : {
                y: contentY,
                scale: contentScale,
                opacity: contentOpacity,
              }
        }
      >
        {children}
      </motion.div>
    </div>
  );
}
