'use client';

import React from 'react';
import { motion, useTransform } from 'framer-motion';
import { useSectionProgress } from './SectionScrollStage';
import { useHomeMotionEnv } from './HomeLenisProvider';

interface SplitGateRevealProps {
  children: React.ReactNode;
  accent?: 'cyan' | 'emerald' | 'violet';
  /** Start and end within the parent SectionScrollStage progress */
  start?: number;
  end?: number;
  className?: string;
}

const SEAM_COLORS: Record<'cyan' | 'emerald' | 'violet', string> = {
  cyan: 'from-[#00f0ff]/85 via-cyan-300/60 to-transparent',
  emerald: 'from-[#00ff88]/85 via-emerald-300/60 to-transparent',
  violet: 'from-violet-400/85 via-fuchsia-300/60 to-transparent',
};

/**
 * Cinematic Kubrick-style Split / Gate Reveal:
 * Two smoked-obsidian HUD shutter halves part horizontally as scroll progresses,
 * uncovering the scaling content beneath — and converge cleanly shut when scrolling back up.
 */
export default function SplitGateReveal({
  children,
  accent = 'cyan',
  start = 0.0,
  end = 0.34,
  className,
}: SplitGateRevealProps) {
  const progress = useSectionProgress();
  const { isMobile, prefersReduced } = useHomeMotionEnv();

  const leftGateX = useTransform(progress, [start, end], ['0%', '-104%']);
  const rightGateX = useTransform(progress, [start, end], ['0%', '104%']);
  const gateOpacity = useTransform(progress, [start, end * 0.85, end], [0.94, 0.72, 0]);
  const contentScale = useTransform(progress, [start, end], [isMobile ? 0.96 : 0.92, 1]);
  const contentOpacity = useTransform(progress, [start, start + (end - start) * 0.55], [0.2, 1]);

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  const seamGrad = SEAM_COLORS[accent];

  return (
    <div className={`relative overflow-hidden rounded-2xl ${className || ''}`}>
      <motion.div
        style={{ scale: contentScale, opacity: contentOpacity }}
        className="will-change-transform"
      >
        {children}
      </motion.div>

      {/* Left HUD Gate Shutter */}
      <motion.div
        aria-hidden="true"
        style={{ x: leftGateX, opacity: gateOpacity }}
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-[#020408]/95 via-[#040914]/90 to-[#06111e]/85 border-r border-white/15 will-change-transform"
      >
        <div
          className={`absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b ${seamGrad}`}
        />
      </motion.div>

      {/* Right HUD Gate Shutter */}
      <motion.div
        aria-hidden="true"
        style={{ x: rightGateX, opacity: gateOpacity }}
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-[#020408]/95 via-[#040914]/90 to-[#06111e]/85 border-l border-white/15 will-change-transform"
      >
        <div
          className={`absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b ${seamGrad}`}
        />
      </motion.div>
    </div>
  );
}
