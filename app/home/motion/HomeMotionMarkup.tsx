import React from 'react';

export interface GsapHeadingSegment {
  text: string;
  className?: string;
  breakAfter?: boolean;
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
  const words: Array<{ word: string; className?: string; breakAfter?: boolean }> = [];
  for (const seg of segments) {
    const tokens = seg.text.trim().split(/\s+/).filter(Boolean);
    tokens.forEach((token, tokenIdx) => {
      words.push({
        word: token,
        className: seg.className,
        breakAfter: Boolean(seg.breakAfter && tokenIdx === tokens.length - 1),
      });
    });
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
            {item.breakAfter ? <br /> : idx < words.length - 1 ? ' ' : ''}
          </React.Fragment>
        ))}
      </span>
    </Tag>
  );
}

export type GateAccent = 'cyan' | 'emerald' | 'violet' | 'amber';

export type RevealVariant =
  | 'split'
  | 'left-to-right'
  | 'right-to-left'
  | 'top-to-bottom'
  | 'bottom-to-top';

export const REVEAL_VARIANTS: readonly RevealVariant[] = [
  'split',
  'left-to-right',
  'right-to-left',
  'top-to-bottom',
  'bottom-to-top',
] as const;

export function getRevealVariant(index: number): RevealVariant {
  return REVEAL_VARIANTS[((index % REVEAL_VARIANTS.length) + REVEAL_VARIANTS.length) % REVEAL_VARIANTS.length];
}

const SEAM_GRADIENTS: Record<GateAccent, string> = {
  cyan: 'from-[#00f0ff]/85 via-cyan-300/60 to-transparent',
  emerald: 'from-[#00ff88]/85 via-emerald-300/60 to-transparent',
  violet: 'from-violet-400/85 via-fuchsia-300/60 to-transparent',
  amber: 'from-[#ffaa00]/85 via-amber-300/60 to-transparent',
};

/**
 * Unified Split / Directional Shutter Gate reveal wrapper controlled by HomeGsapOrchestrator.
 * Supports 5 GPU-composited shutter directions (split, left-to-right, right-to-left,
 * top-to-bottom, bottom-to-top), always clipped with overflow-hidden and h-full for equal-height grids.
 */
export function GsapGateWrap({
  children,
  accent = 'cyan',
  revealVariant = 'split',
  bottom = false,
  className,
}: {
  children: React.ReactNode;
  accent?: GateAccent;
  revealVariant?: RevealVariant;
  bottom?: boolean;
  className?: string;
}) {
  const seam = SEAM_GRADIENTS[accent];
  return (
    <div
      data-gsap-gate="true"
      data-gsap-gate-variant={revealVariant}
      {...(bottom ? { 'data-gsap-gate-position': 'bottom' } : {})}
      className={`relative overflow-hidden rounded-2xl ${className || ''}`}
    >
      <div data-gsap-gate-inner="true" className="h-full">
        {children}
      </div>

      {revealVariant === 'split' && (
        <>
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
        </>
      )}

      {revealVariant === 'left-to-right' && (
        <div
          aria-hidden="true"
          data-gsap-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-[#06111e]/85 via-[#040914]/90 to-[#020408]/95 border-l border-white/15"
        >
          <div className={`absolute inset-y-0 left-0 w-[2px] bg-gradient-to-b ${seam}`} />
        </div>
      )}

      {revealVariant === 'right-to-left' && (
        <div
          aria-hidden="true"
          data-gsap-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-l from-[#06111e]/85 via-[#040914]/90 to-[#020408]/95 border-r border-white/15"
        >
          <div className={`absolute inset-y-0 right-0 w-[2px] bg-gradient-to-b ${seam}`} />
        </div>
      )}

      {revealVariant === 'top-to-bottom' && (
        <div
          aria-hidden="true"
          data-gsap-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-b from-[#06111e]/85 via-[#040914]/90 to-[#020408]/95 border-t border-white/15"
        >
          <div className={`absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r ${seam}`} />
        </div>
      )}

      {revealVariant === 'bottom-to-top' && (
        <div
          aria-hidden="true"
          data-gsap-gate-cover="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-[#06111e]/85 via-[#040914]/90 to-[#020408]/95 border-b border-white/15"
        >
          <div className={`absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r ${seam}`} />
        </div>
      )}
    </div>
  );
}
