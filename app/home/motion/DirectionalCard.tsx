'use client';

import React from 'react';
import { motion, useTransform } from 'framer-motion';
import { useSectionProgress } from './SectionScrollStage';
import { useHomeMotionEnv } from './HomeLenisProvider';

export type CardDirection = 'left' | 'right' | 'bottom';

interface DirectionalCardProps {
  children: React.ReactNode;
  direction: CardDirection;
  /** Zero-based index within the section for crisp staggered arrival */
  index: number;
  /** Optional base scroll start offset within the section (0..0.55) */
  baseStart?: number;
  /** Duration window in section scroll progress (default 0.28) */
  span?: number;
  className?: string;
}

/**
 * Bold, reversible, scroll-progress-linked directional card choreography:
 *  - Left:   x -120px -> 0, rotateY +14deg -> 0
 *  - Right:  x +120px -> 0, rotateY -14deg -> 0
 *  - Bottom: y +100px -> 0, rotateX +10deg -> 0
 *  - Depth:  scale 0.88 -> 1, opacity 0 -> 1
 * Reverses smoothly as the user scrolls back upward.
 */
export default function DirectionalCard({
  children,
  direction,
  index,
  baseStart = 0.06,
  span = 0.28,
  className,
}: DirectionalCardProps) {
  const progress = useSectionProgress();
  const { isMobile, prefersReduced } = useHomeMotionEnv();

  const staggerStep = 0.065;
  const start = Math.min(0.62, baseStart + index * staggerStep);
  const end = Math.min(0.95, start + span);

  const distX = isMobile ? 36 : 120;
  const distY = isMobile ? 54 : 100;
  const rotY = isMobile ? 4 : 14;
  const rotX = isMobile ? 4 : 10;

  const fromX = direction === 'left' ? -distX : direction === 'right' ? distX : 0;
  const fromY = direction === 'bottom' ? distY : isMobile ? 16 : 28;
  const fromRotateY = direction === 'left' ? rotY : direction === 'right' ? -rotY : 0;
  const fromRotateX = direction === 'bottom' ? rotX : 0;

  const x = useTransform(progress, [start, end], [fromX, 0]);
  const y = useTransform(progress, [start, end], [fromY, 0]);
  const scale = useTransform(progress, [start, end], [isMobile ? 0.93 : 0.88, 1]);
  const opacity = useTransform(progress, [start, start + span * 0.65, end], [0, 0.85, 1]);
  const rotateY = useTransform(progress, [start, end], [fromRotateY, 0]);
  const rotateX = useTransform(progress, [start, end], [fromRotateX, 0]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <div className={className} style={{ perspective: 1100 }}>
      <motion.div
        style={{
          x,
          y,
          scale,
          opacity,
          rotateY,
          rotateX,
          transformStyle: 'preserve-3d',
        }}
        className="h-full will-change-transform"
      >
        {children}
      </motion.div>
    </div>
  );
}
