import React from 'react';

export interface GsapHeadingSegment {
  text: string;
  className?: string;
}

/**
 * Pure SSR heading helper for GSAP word-by-word reveals.
 * Screen-reader safe (`sr-only` full sentence + `aria-hidden` animated spans).
 */
export function GsapHeading({
  as = 'h2',
  id,
  className,
  segments,
  hero = false,
  bottom = false,
}: {
  as?: 'h1' | 'h2' | 'h3';
  id?: string;
  className?: string;
  segments: GsapHeadingSegment[];
  hero?: boolean;
  bottom?: boolean;
}) {
  const words: Array<{ word: string; className?: string }> = [];
  for (const seg of segments) {
    for (const token of seg.text.trim().split(/\s+/)) {
      if (token) words.push({ word: token, className: seg.className });
    }
  }
  const fullText = segments.map((s) => s.text).join(' ').replace(/\s+/g, ' ').trim();
  const Tag = as;

  return (
    <Tag
      id={id}
      className={className}
      aria-label={fullText}
      {...(hero ? {} : { 'data-gsap-heading': 'true' })}
      {...(bottom ? { 'data-gsap-heading-position': 'bottom' } : {})}
    >
      <span className="sr-only">{fullText}</span>
      <span aria-hidden="true">
        {words.map((item, idx) => (
          <React.Fragment key={`${item.word}-${idx}`}>
            <span className="inline-block" style={{ perspective: '900px' }}>
              <span
                {...(hero ? { 'data-gsap-hero-word': 'true' } : { 'data-gsap-word': 'true' })}
                className={`inline-block ${item.className || ''}`}
              >
                {item.word}
              </span>
            </span>
            {idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
}

export type GateAccent = 'cyan' | 'emerald' | 'violet' | 'amber';

const SEAM_GRADIENTS: Record<GateAccent, string> = {
  cyan: 'from-[#00f0ff]/85 via-cyan-300/60 to-transparent',
  emerald: 'from-[#00ff88]/85 via-emerald-300/60 to-transparent',
  violet: 'from-violet-400/85 via-fuchsia-300/60 to-transparent',
  amber: 'from-[#ffaa00]/85 via-amber-300/60 to-transparent',
};

/**
 * Unified Split / Gate reveal wrapper (exact AI Lab intro block animation style)
 * controlled cleanly by HomeGsapOrchestrator. Preserves h-full for equal-height card grids.
 */
export function GsapGateWrap({
  children,
  accent = 'cyan',
  bottom = false,
  className,
}: {
  children: React.ReactNode;
  accent?: GateAccent;
  bottom?: boolean;
  className?: string;
}) {
  const seam = SEAM_GRADIENTS[accent];
  return (
    <div
      data-gsap-gate="true"
      {...(bottom ? { 'data-gsap-gate-position': 'bottom' } : {})}
      className={`relative overflow-hidden rounded-2xl ${className || ''}`}
    >
      <div data-gsap-gate-inner="true" className="h-full">
        {children}
      </div>
      <div
        aria-hidden="true"
        data-gsap-gate-left="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-1/2 z-20 bg-gradient-to-r from-[#020408]/95 via-[#040914]/90 to-[#06111e]/85 border-r border-white/15"
      >
        <div className={`absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b ${seam}`} />
      </div>
      <div
        aria-hidden="true"
        data-gsap-gate-right="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-1/2 z-20 bg-gradient-to-l from-[#020408]/95 via-[#040914]/90 to-[#06111e]/85 border-l border-white/15"
      >
        <div className={`absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b ${seam}`} />
      </div>
    </div>
  );
}
