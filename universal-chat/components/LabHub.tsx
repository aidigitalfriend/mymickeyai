import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X, Search, Activity, Zap } from 'lucide-react';
import MickeyCoinIcon from './MickeyCoinIcon';
import { PanelCardReveal, usePanelCardReveals } from './PanelCardReveal';
import analytics from '@/lib/analytics';
import {
  LAB_CATALOG,
  LAB_ACCENT_STYLES,
  type LabCategory,
  type LabId,
  type LabMeta,
} from './lab/labTypes';
import { ImagePlaygroundLab, MusicGeneratorLab } from './lab/CreativeLabViews';
import {
  FuturePredictorLab,
  DreamInterpreterLab,
  EmotionVisualizerLab,
} from './lab/OracleMindLabViews';
import { DebateArenaLab, BattleArenaLab } from './lab/ArenaLabViews';
import { SpaceExplorerLab } from './lab/SpaceExplorerLab';

interface LabHubProps {
  onCloseAll?: () => void;
}

const LAB_CATEGORIES: Array<'ALL' | LabCategory> = ['ALL', 'CREATIVE', 'ARENA', 'ORACLE', 'MIND', 'SCIENCE'];

function renderLabBody(id: LabId) {
  switch (id) {
    case 'image-playground':
      return <ImagePlaygroundLab />;
    case 'future-prediction':
      return <FuturePredictorLab />;
    case 'debate-arena':
      return <DebateArenaLab />;
    case 'dream-analysis':
      return <DreamInterpreterLab />;
    case 'emotion-visualizer':
      return <EmotionVisualizerLab />;
    case 'battle-arena':
      return <BattleArenaLab />;
    case 'music-generation':
      return <MusicGeneratorLab />;
    case 'space-explorer':
      return <SpaceExplorerLab />;
  }
}

const CircularLabGauge: React.FC<{ lab: LabMeta; onSelect: (id: LabId) => void }> = ({ lab, onSelect }) => {
  const gradId = React.useId().replace(/:/g, '');
  const style = LAB_ACCENT_STYLES[lab.accent];
  const Icon = lab.icon;

  return (
    <button
      type="button"
      data-track={`lab_card_${lab.id}`}
      data-track-label={lab.name}
      onClick={() => onSelect(lab.id)}
      className="group relative w-full h-full flex flex-col items-center text-center gap-3.5 p-5 rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 hover:border-white/25 hover:bg-white/[0.04] transition-all duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00f0ff]"
    >
      {/* Corner brackets */}
      <span className={`pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${style.corner} opacity-65 group-hover:opacity-100 transition-opacity`} />
      <span className={`pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r ${style.corner} opacity-45 group-hover:opacity-100 transition-opacity`} />

      {/* Circular Rotating SVG Gauge */}
      <div
        className={`relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center rounded-full transition-transform duration-300 ease-out group-hover:scale-[1.06] ${style.ringHoverShadow}`}
      >
        <svg
          viewBox="0 0 120 120"
          className="lab-motion absolute inset-0 w-full h-full"
          style={{ animation: 'labGaugeSpin 24s linear infinite' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`lgOuter-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={style.hex} />
              <stop offset="100%" stopColor={style.secondaryHex} stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke={`url(#lgOuter-${gradId})`}
            strokeWidth="1.5"
            strokeDasharray="10 7 22 7"
            opacity="0.82"
          />
        </svg>

        <svg
          viewBox="0 0 120 120"
          className="lab-motion absolute inset-[7px] w-[calc(100%-14px)] h-[calc(100%-14px)]"
          style={{ animation: 'labGaugeSpinReverse 32s linear infinite' }}
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="52"
            fill="none"
            stroke={style.hex}
            strokeWidth="1"
            strokeDasharray="2 8"
            opacity="0.4"
          />
        </svg>

        {/* Core smoked-glass medallion */}
        <div
          className={`relative z-10 w-[82px] h-[82px] sm:w-[92px] sm:h-[92px] rounded-full bg-black/30 backdrop-blur-[2px] border ${style.border} ${style.coreHoverBg} flex items-center justify-center transition-colors duration-300 shadow-[inset_0_0_24px_rgba(0,0,0,0.65)]`}
        >
          <MickeyCoinIcon size="lg" showOuterRing={false} spinMode="coin" alt={lab.name} />
          <span
            className={`absolute -bottom-1 right-1 p-1.5 rounded-full bg-[#020408] border ${style.border} ${style.text} shadow-[0_0_10px_rgba(0,0,0,0.9)]`}
            aria-hidden="true"
          >
            <Icon size={12} />
          </span>
        </div>
      </div>

      {/* Experiment Title, Category, Live Badge & Teaser */}
      <div className="space-y-1.5 w-full">
        <div className="flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em]">
          <span className={style.text}>{lab.category}</span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <span className="text-[#00f0ff]/90">LIVE API</span>
        </div>
        <h3 className={`text-xs sm:text-sm font-bold ${style.text} tracking-[0.06em] group-hover:text-white transition-colors`}>
          {lab.name}
        </h3>
        <p className="text-[10.5px] text-zinc-300 leading-relaxed line-clamp-3">
          {lab.teaser}
        </p>
      </div>
    </button>
  );
};

export const LabHub: React.FC<LabHubProps> = ({ onCloseAll }) => {
  const [category, setCategory] = useState<'ALL' | LabCategory>('ALL');
  const [search, setSearch] = useState('');
  const [activeLabId, setActiveLabId] = useState<LabId | null>(null);
  const [renderedLabId, setRenderedLabId] = useState<LabId | null>(null);
  const [labVisible, setLabVisible] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const closeTimerRef = useRef<number | null>(null);
  const gridRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const filteredLabs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return LAB_CATALOG.filter((lab) => {
      const catOk = category === 'ALL' || lab.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        lab.name.toLowerCase().includes(q) ||
        lab.teaser.toLowerCase().includes(q) ||
        lab.category.toLowerCase().includes(q)
      );
    });
  }, [category, search]);

  usePanelCardReveals(gridRef, [category, search, filteredLabs.length]);

  const openLab = useCallback((id: LabId) => {
    const meta = LAB_CATALOG.find((l) => l.id === id);
    if (!meta) return;
    analytics.trackEvent('lab_open', {
      targetId: meta.id,
      elementName: meta.name,
      pagePath: meta.routePath,
      metadata: { category: meta.category },
    });
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && window.location.pathname !== meta.routePath) {
      window.history.pushState({ helpView: 'lab', labId: id }, '', meta.routePath);
    }
    setRenderedLabId(id);
    setActiveLabId(id);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setLabVisible(true);
      });
    });
  }, []);

  const backToLabHub = useCallback((syncUrl = true) => {
    setActiveLabId(null);
    setLabVisible(false);
    if (syncUrl && typeof window !== 'undefined' && window.location.pathname !== '/lab') {
      window.history.replaceState({ helpView: 'lab' }, '', '/lab');
    }
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setRenderedLabId(null);
    }, 420);
  }, []);

  // Capture Escape inside an active experiment so it returns strictly to /lab
  useEffect(() => {
    if (!activeLabId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        backToLabHub(true);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [activeLabId, backToLabHub]);

  // Browser back pops experiment -> /lab hub
  useEffect(() => {
    const handlePop = () => {
      if (activeLabId) {
        backToLabHub(false);
      }
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [activeLabId, backToLabHub]);

  const activeMeta = renderedLabId ? LAB_CATALOG.find((l) => l.id === renderedLabId) || null : null;
  const activeStyle = activeMeta ? LAB_ACCENT_STYLES[activeMeta.accent] : null;
  const ActiveIcon = activeMeta?.icon;

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes labGaugeSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes labGaugeSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .lab-motion { animation: none !important; }
        }
      `}</style>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          {LAB_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] border transition-colors whitespace-nowrap ${
                category === cat
                  ? 'bg-amber-950/35 border-amber-400/55 text-amber-300'
                  : 'bg-black/25 border-white/10 text-zinc-400 hover:text-white'
              }`}
            >
              {cat === 'ALL' ? `All (${LAB_CATALOG.length})` : cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-64">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter experiments..."
            aria-label="Filter experiments"
            className="w-full bg-black/25 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-amber-400/55 focus:outline-none"
          />
        </div>
      </div>

      {/* Centered Circular Rotating Gauge Grid */}
      {filteredLabs.length === 0 ? (
        <div className="p-10 rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 text-center space-y-2">
          <p className="text-sm text-[#cbd5e1]">No experiments match "{search}".</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('ALL');
            }}
            className="text-xs text-[#ffaa00] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div ref={gridRef} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredLabs.map((lab, idx) => (
            <PanelCardReveal key={lab.id} index={idx} accent={lab.accent} className="h-full">
              <CircularLabGauge lab={lab} onSelect={openLab} />
            </PanelCardReveal>
          ))}
        </div>
      )}

      {/* Full-Screen Individual Experiment Slide-In Overlay (portaled above /lab at z-[130]) */}
      {isMounted &&
        activeMeta &&
        activeStyle &&
        ActiveIcon &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeMeta.name}
            aria-hidden={!labVisible}
            className={`fixed inset-0 z-[130] flex flex-col font-mono text-[#e2e8f0] bg-[#020408] transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
              labVisible ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
            }`}
          >
            {/* Background Artwork + Clear Scrim + Coordinate Grid */}
            <div
              className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
              style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(rgba(0,240,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.032) 1px, transparent 1px)',
                backgroundSize: '44px 44px',
              }}
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.025]"
              style={{
                backgroundImage: 'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
              }}
              aria-hidden="true"
            />

            {/* Experiment Header */}
            <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => backToLabHub(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/15 text-zinc-300 hover:text-amber-300 hover:border-amber-400/50 transition-all shrink-0"
                  aria-label="Back to AI Lab"
                  title="Back to AI Lab"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.14em]">Lab</span>
                </button>

                <div className={`relative p-2 rounded-lg border shrink-0 ${activeStyle.softBg} ${activeStyle.border} ${activeStyle.text}`}>
                  <ActiveIcon size={16} />
                </div>

                <div className="min-w-0">
                  <h2 className={`text-xs sm:text-sm font-bold ${activeStyle.text} uppercase tracking-[0.16em] truncate`}>
                    {activeMeta.name}
                  </h2>
                  <p className="text-[10px] text-zinc-300 truncate hidden sm:block">
                    {activeMeta.teaser}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="hidden md:inline text-[10px] text-[#64748b] tabular-nums">
                  {activeMeta.routePath}
                </span>
                {onCloseAll && (
                  <button
                    type="button"
                    onClick={() => {
                      backToLabHub(true);
                      onCloseAll();
                    }}
                    aria-label="Close overlay"
                    className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>
            </header>

            {/* Scrollable Experiment Body */}
            <main className="relative z-10 flex-1 overflow-y-auto custom-scrollbar">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4">
                <p className="text-xs text-[#94a3b8] sm:hidden leading-relaxed">{activeMeta.teaser}</p>
                {renderLabBody(activeMeta.id)}
              </div>
            </main>

            {/* Footer */}
            <footer className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-white/10 bg-black/35 backdrop-blur-sm shrink-0 text-[9.5px] text-zinc-400">
              <div className="flex items-center gap-2">
                <Activity size={11} className="text-[#00f0ff]" />
                <span>{activeMeta.category} · LIVE API</span>
              </div>
              <div className="flex items-center gap-2">
                <span>My Mickey AI Lab</span>
                <Zap size={11} className={activeStyle.text} />
              </div>
            </footer>
          </div>,
          document.body
        )}
    </div>
  );
};

export default LabHub;
