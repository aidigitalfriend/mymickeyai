'use client';

import React, { useEffect } from 'react';
import { X, Scale } from 'lucide-react';

export interface LegalArticleReference {
  title: string;
  content: string;
  source: string;
}

export type LegalAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'rose';

const SECTION_WIRE: Record<LegalAccent, string> = {
  cyan: 'from-[#00f0ff]/80 via-cyan-400/40 to-transparent',
  emerald: 'from-[#00ff88]/80 via-emerald-400/40 to-transparent',
  violet: 'from-violet-400/80 via-fuchsia-400/40 to-transparent',
  amber: 'from-[#ffaa00]/80 via-amber-400/40 to-transparent',
  rose: 'from-rose-400/85 via-red-400/45 to-transparent',
};

const SECTION_BORDER: Record<LegalAccent, string> = {
  cyan: 'border-white/10',
  emerald: 'border-emerald-400/20',
  violet: 'border-violet-400/20',
  amber: 'border-amber-400/20',
  rose: 'border-rose-400/30',
};

const SECTION_HEADING: Record<LegalAccent, string> = {
  cyan: 'text-cyan-300 border-cyan-400/25',
  emerald: 'text-emerald-300 border-emerald-400/25',
  violet: 'text-purple-300 border-violet-400/25',
  amber: 'text-amber-300 border-amber-400/25',
  rose: 'text-rose-300 border-rose-400/30',
};

const CALLOUT_STYLES: Record<LegalAccent, string> = {
  cyan: 'border-cyan-400/30 bg-cyan-950/20 text-[#dbeafe]',
  emerald: 'border-emerald-400/30 bg-emerald-950/20 text-[#dcfce7]',
  violet: 'border-violet-400/30 bg-violet-950/20 text-[#ede9fe]',
  amber: 'border-amber-400/30 bg-amber-950/20 text-[#fef3c7]',
  rose: 'border-rose-400/35 bg-rose-950/25 text-[#ffe4e6]',
};

const BADGE_STYLES: Record<LegalAccent, string> = {
  cyan: 'border-cyan-400/35 bg-cyan-950/35 text-cyan-200',
  emerald: 'border-emerald-400/35 bg-emerald-950/35 text-emerald-200',
  violet: 'border-violet-400/35 bg-violet-950/35 text-purple-200',
  amber: 'border-amber-400/35 bg-amber-950/35 text-amber-200',
  rose: 'border-rose-400/35 bg-rose-950/35 text-rose-200',
};

export function LegalArticleModal({
  article,
  onClose,
}: {
  article: LegalArticleReference | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!article) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [article, onClose]);

  if (!article) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="legal-article-modal-title"
      className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-2xl max-h-[85vh] rounded-2xl bg-[#050912]/95 border border-cyan-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.85),0_0_30px_rgba(0,240,255,0.12)] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80 shrink-0"
          aria-hidden="true"
        />

        <div className="flex items-start justify-between gap-4 px-5 py-4 border-b border-white/10 bg-black/35 shrink-0">
          <div className="flex items-start gap-2.5 min-w-0">
            <Scale className="h-4 w-4 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
            <h3
              id="legal-article-modal-title"
              className="text-sm sm:text-base font-bold tracking-[0.04em] text-cyan-200 leading-snug"
            >
              {article.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close legal reference"
            className="p-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:border-cyan-400/50 hover:text-white transition-colors shrink-0"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          <div className="text-xs sm:text-[13px] text-[#dbeafe] whitespace-pre-line leading-relaxed">
            {article.content}
          </div>
          <div className="pt-3 border-t border-white/10">
            <p className="text-[11px] font-semibold tracking-[0.06em] text-emerald-300">
              Source: {article.source}
            </p>
          </div>
        </div>

        <div className="px-5 py-3.5 border-t border-white/10 bg-black/35 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-xl border border-cyan-400/55 bg-cyan-950/35 hover:bg-cyan-500/20 hover:border-cyan-300 text-xs font-bold uppercase tracking-[0.16em] text-cyan-100 hover:text-white transition-all"
          >
            Close Reference
          </button>
        </div>
      </div>
    </div>
  );
}

export function LegalBadge({
  icon: Icon,
  label,
  accent = 'cyan',
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  accent?: LegalAccent;
  onClick?: () => void;
}) {
  const cls = `inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[10px] font-bold uppercase tracking-[0.14em] transition-all ${BADGE_STYLES[accent]} ${
    onClick ? 'cursor-pointer hover:brightness-125' : ''
  }`;
  if (onClick) {
    return (
      <button type="button" onClick={onClick} className={cls}>
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  }
  return (
    <span className={cls}>
      <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function LegalSection({
  id,
  title,
  accent = 'cyan',
  badge,
  children,
}: {
  id?: string;
  title: string;
  accent?: LegalAccent;
  badge?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className={`scroll-mt-24 relative rounded-2xl bg-black/15 backdrop-blur-[2px] border ${SECTION_BORDER[accent]} shadow-[0_12px_36px_rgba(0,0,0,0.4)] overflow-hidden`}
    >
      <div
        className={`h-[1px] w-full bg-gradient-to-r ${SECTION_WIRE[accent]}`}
        aria-hidden="true"
      />
      <div className="p-5 sm:p-6 space-y-4">
        <div className={`flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 ${SECTION_HEADING[accent]}`}>
          <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.12em]">
            {title}
          </h2>
          {badge}
        </div>
        <div className="space-y-4 text-xs sm:text-[13px] leading-relaxed text-[#dbeafe]">
          {children}
        </div>
      </div>
    </section>
  );
}

export function LegalCallout({
  accent = 'cyan',
  title,
  icon: Icon,
  iconNode,
  children,
}: {
  accent?: LegalAccent;
  title?: string;
  icon?: React.ElementType;
  iconNode?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <div className={`rounded-xl border p-4 space-y-2 ${CALLOUT_STYLES[accent]}`}>
      {(title || Icon || iconNode) && (
        <div className="flex items-center gap-2 font-bold text-xs sm:text-[13px] tracking-[0.04em]">
          {iconNode || (Icon && <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />)}
          {title && <span>{title}</span>}
        </div>
      )}
      <div className="text-xs sm:text-[13px] leading-relaxed text-[#dbeafe]/95 space-y-2">
        {children}
      </div>
    </div>
  );
}

export function LegalArticleButton({
  onClick,
  children,
}: {
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="text-cyan-300 hover:text-cyan-100 underline decoration-cyan-400/60 underline-offset-2 font-semibold transition-colors text-left"
    >
      {children}
    </button>
  );
}

export function LegalTable({
  headers,
  rows,
}: {
  headers: string[];
  rows: React.ReactNode[][];
}) {
  return (
    <div className="overflow-x-auto rounded-xl border border-white/10 bg-black/25">
      <table className="w-full text-left text-xs border-collapse">
        <thead>
          <tr className="border-b border-white/10 bg-white/[0.04]">
            {headers.map((h) => (
              <th
                key={h}
                className="px-3.5 py-2.5 text-[10.5px] font-bold uppercase tracking-[0.14em] text-cyan-200 whitespace-nowrap"
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.07] text-[#dbeafe]/90">
          {rows.map((cells, rIdx) => (
            <tr key={rIdx} className="hover:bg-white/[0.02] transition-colors">
              {cells.map((cell, cIdx) => (
                <td key={cIdx} className="px-3.5 py-2.5 align-top leading-relaxed">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
