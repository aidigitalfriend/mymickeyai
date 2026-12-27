'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion, useScroll, useSpring, useTransform } from 'framer-motion';

interface ScrollParallaxProps {
  children: React.ReactNode;
  className?: string;
  /** Vertical parallax travel in px across viewport scroll (positive or negative for opposing column speeds) */
  ySpeed?: number;
  /** Optional horizontal drift in px (great for marquee layers) */
  xSpeed?: number;
  /** Optional subtle 3D perspective X-tilt in degrees */
  tiltDeg?: number;
}

/**
 * Reversible GPU-accelerated scroll parallax wrapper for staggered card depth and marquee scroll dynamics.
 */
export default function ScrollParallax({
  children,
  className,
  ySpeed = 20,
  xSpeed = 0,
  tiltDeg = 0,
}: ScrollParallaxProps) {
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
    stiffness: 120,
    damping: 26,
    mass: 0.4,
  });

  const factor = isMobile ? 0.35 : 1;
  const effY = Math.round(ySpeed * factor);
  const effX = Math.round(xSpeed * factor);
  const effTilt = tiltDeg * factor;

  const y = useTransform(smooth, [0, 1], [effY, -effY]);
  const x = useTransform(smooth, [0, 1], [-effX, effX]);
  const rotateX = useTransform(smooth, [0, 0.5, 1], [effTilt, 0, -effTilt]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div
      ref={ref}
      className={className}
      style={effTilt !== 0 ? { perspective: 1100 } : undefined}
    >
      <motion.div
        style={{
          y,
          ...(effX !== 0 ? { x } : {}),
          ...(effTilt !== 0 ? { rotateX } : {}),
        }}
        className="h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
