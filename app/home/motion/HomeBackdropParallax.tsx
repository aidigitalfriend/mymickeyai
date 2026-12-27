'use client';

import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

export default function HomeBackdropParallax() {
  const prefersReduced = useReducedMotion();
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const update = () => setIsMobile(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const { scrollYProgress } = useScroll();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 26,
    mass: 0.4,
  });

  const bgY = useTransform(smoothProgress, [0, 1], [0, isMobile ? -20 : -48]);
  const gridY = useTransform(smoothProgress, [0, 1], [0, isMobile ? -36 : -88]);

  return (
    <>
      <motion.div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat will-change-transform"
        style={{
          backgroundImage: "url('/839288080575578381.jpg')",
          scale: prefersReduced ? 1 : 1.08,
          y: prefersReduced ? 0 : bgY,
        }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
        aria-hidden="true"
      />
      <motion.div
        className="pointer-events-none fixed inset-[-60px] z-0 will-change-transform"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.025) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
          y: prefersReduced ? 0 : gridY,
        }}
        aria-hidden="true"
      />
    </>
  );
}
