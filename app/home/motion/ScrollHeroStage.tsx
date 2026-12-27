'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { useHomeMotionEnv } from './HomeLenisProvider';

interface ScrollHeroStageProps {
  children: React.ReactNode;
}

/**
 * Bold Kubrick-inspired Hero Cinematic Exit:
 *  - Scales cleanly from 1 -> 0.85 as user scrolls down
 *  - Shifts smoothly upward (0 -> -95px desktop, -36px mobile)
 *  - Fades smoothly (1 -> 0.08) while the following content rises over it like a curtain
 *  - Reverses 1:1 seamlessly when scrolling back upward
 */
export default function ScrollHeroStage({ children }: ScrollHeroStageProps) {
  const sectionRef = useRef<HTMLElement>(null);
  const { isMobile, prefersReduced } = useHomeMotionEnv();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end start'],
  });

  const heroScale = useTransform(scrollYProgress, [0, 1], [1, isMobile ? 0.91 : 0.85]);
  const heroY = useTransform(scrollYProgress, [0, 1], [0, isMobile ? -36 : -96]);
  const heroOpacity = useTransform(scrollYProgress, [0, 0.72, 1], [1, 0.58, 0.08]);

  return (
    <section
      ref={sectionRef}
      id="home"
      className="scroll-mt-24 relative z-10 md:sticky md:top-16 pt-12 pb-14 sm:pt-20 sm:pb-20 px-4 sm:px-6"
    >
      <motion.div
        className="mx-auto max-w-6xl will-change-transform"
        style={
          prefersReduced
            ? undefined
            : {
                scale: heroScale,
                y: heroY,
                opacity: heroOpacity,
              }
        }
      >
        {children}
      </motion.div>
    </section>
  );
}
