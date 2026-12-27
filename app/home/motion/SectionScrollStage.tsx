'use client';

import React, { createContext, useContext, useRef } from 'react';
import { motionValue, useScroll, type MotionValue } from 'framer-motion';

const FALLBACK_MV = motionValue(1);
const SectionScrollContext = createContext<MotionValue<number>>(FALLBACK_MV);

export function useSectionProgress(): MotionValue<number> {
  return useContext(SectionScrollContext);
}

interface SectionScrollStageProps {
  children: React.ReactNode;
  className?: string;
  id?: string;
  ariaLabelledBy?: string;
  /** Scroll offset end threshold (default 'end 0.45'; use 'end 0.92' for bottom-most sections near footer) */
  endOffset?: 'end 0.25' | 'end 0.45' | 'end 0.65' | 'end 0.92';
}

/**
 * Single shared scroll progress provider per major /home section.
 * Eliminates dozens of redundant nested useScroll observers for 60fps performance.
 */
export default function SectionScrollStage({
  children,
  className,
  id,
  ariaLabelledBy,
  endOffset = 'end 0.45',
}: SectionScrollStageProps) {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start 0.95', endOffset],
  });

  return (
    <SectionScrollContext.Provider value={scrollYProgress}>
      <section ref={ref} id={id} aria-labelledby={ariaLabelledBy} className={className}>
        {children}
      </section>
    </SectionScrollContext.Provider>
  );
}
