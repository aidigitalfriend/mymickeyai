'use client';

import React, { useMemo } from 'react';
import { motion, useTransform, type MotionValue } from 'framer-motion';
import { useSectionProgress } from './SectionScrollStage';
import { useHomeMotionEnv } from './HomeLenisProvider';

export interface HeadingSegment {
  text: string;
  className?: string;
}

interface KineticHeadingProps {
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
  segments: HeadingSegment[];
  /** 'scroll' links every word reversibly to section scroll progress; 'hero' animates cleanly on mount */
  mode?: 'scroll' | 'hero';
  /** Start progress within the parent section (for mode='scroll') */
  start?: number;
  /** End progress within the parent section (for mode='scroll') */
  end?: number;
}

function ScrollWord({
  word,
  wordClassName,
  progress,
  wordStart,
  wordEnd,
  travelY,
  tiltX,
}: {
  word: string;
  wordClassName?: string;
  progress: MotionValue<number>;
  wordStart: number;
  wordEnd: number;
  travelY: number;
  tiltX: number;
}) {
  const y = useTransform(progress, [wordStart, wordEnd], [travelY, 0]);
  const opacity = useTransform(progress, [wordStart, wordEnd], [0, 1]);
  const rotateX = useTransform(progress, [wordStart, wordEnd], [tiltX, 0]);

  return (
    <span className="inline-block" style={{ perspective: 900 }}>
      <motion.span
        style={{
          y,
          opacity,
          rotateX,
          transformOrigin: '50% 100%',
        }}
        className={`inline-block ${wordClassName || ''}`}
      >
        {word}
      </motion.span>
    </span>
  );
}

/**
 * Reversible word-by-word kinetic typography (y: 40px -> 0, opacity: 0 -> 1, rotateX: 18deg -> 0).
 * Preserves exact gradient classes, fonts, sizes, and full screen-reader accessibility.
 */
export default function KineticHeading({
  as = 'h2',
  id,
  className,
  segments,
  mode = 'scroll',
  start = 0.0,
  end = 0.34,
}: KineticHeadingProps) {
  const progress = useSectionProgress();
  const { isMobile, prefersReduced } = useHomeMotionEnv();

  const { flatWords, fullText } = useMemo(() => {
    const words: Array<{ word: string; className?: string }> = [];
    for (const seg of segments) {
      for (const token of seg.text.trim().split(/\s+/)) {
        if (token) words.push({ word: token, className: seg.className });
      }
    }
    return {
      flatWords: words,
      fullText: segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim(),
    };
  }, [segments]);

  const Tag = as;

  if (prefersReduced) {
    return (
      <Tag id={id} className={className}>
        {segments.map((seg, i) => (
          <React.Fragment key={i}>
            {i > 0 ? ' ' : ''}
            {seg.className ? <span className={seg.className}>{seg.text}</span> : seg.text}
          </React.Fragment>
        ))}
      </Tag>
    );
  }

  const travelY = isMobile ? 22 : 40;
  const tiltX = isMobile ? 10 : 18;
  const total = Math.max(1, flatWords.length);
  const windowSpan = Math.max(0.12, end - start);
  const perWordDuration = Math.min(0.16, windowSpan * 0.55);
  const staggerRange = Math.max(0.01, windowSpan - perWordDuration);

  return (
    <Tag id={id} className={className} aria-label={fullText}>
      <span className="sr-only">{fullText}</span>
      <span aria-hidden="true">
        {flatWords.map((item, idx) => {
          const isLast = idx === flatWords.length - 1;
          if (mode === 'hero') {
            return (
              <React.Fragment key={`${item.word}-${idx}`}>
                <span className="inline-block" style={{ perspective: 900 }}>
                  <motion.span
                    initial={{ y: travelY, opacity: 0, rotateX: tiltX }}
                    animate={{ y: 0, opacity: 1, rotateX: 0 }}
                    transition={{
                      duration: 0.62,
                      delay: 0.05 + idx * 0.045,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    style={{ transformOrigin: '50% 100%' }}
                    className={`inline-block ${item.className || ''}`}
                  >
                    {item.word}
                  </motion.span>
                </span>
                {!isLast && ' '}
              </React.Fragment>
            );
          }

          const wordStart = start + (total > 1 ? (idx / (total - 1)) * staggerRange : 0);
          const wordEnd = Math.min(0.95, wordStart + perWordDuration);

          return (
            <React.Fragment key={`${item.word}-${idx}`}>
              <ScrollWord
                word={item.word}
                wordClassName={item.className}
                progress={progress}
                wordStart={wordStart}
                wordEnd={wordEnd}
                travelY={travelY}
                tiltX={tiltX}
              />
              {!isLast && ' '}
            </React.Fragment>
          );
        })}
      </span>
    </Tag>
  );
}
