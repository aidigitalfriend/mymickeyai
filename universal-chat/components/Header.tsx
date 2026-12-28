import React from 'react';
import { Columns, Menu, Trash2, ExternalLink, Lock, ChevronRight, HelpCircle, Home, Map, Zap } from 'lucide-react';
import MickeyCoinIcon from './MickeyCoinIcon';

interface HeaderProps {
  onToggleLeft: () => void;
  onToggleRight: () => void;
  onToggleNav: () => void;
  onToggleFiles?: () => void;
  onToggleMap: () => void;
  onToggleHelp: () => void;
  onToggleInfo: () => void;
  onClear: () => void;
  onLock: () => void;
  leftOpen: boolean;
  rightOpen: boolean;
  helpOpen: boolean;
  infoOpen?: boolean;
  navOpen?: boolean;
  mapOpen?: boolean;
  fileCount?: number;
}

const Header: React.FC<HeaderProps> = ({
  onToggleLeft,
  onToggleRight,
  onToggleNav,
  onToggleFiles,
  onToggleMap,
  onToggleHelp,
  onToggleInfo,
  onClear,
  onLock,
  leftOpen,
  rightOpen,
  helpOpen,
  infoOpen = false,
  navOpen = false,
  mapOpen = false,
  fileCount = 0
}) => {
  return (
    <header className="relative bg-[#03060b]/95 backdrop-blur-md border-b border-slate-800/85 px-3 py-2 flex items-center justify-between flex-shrink-0 z-50 font-mono overflow-hidden shadow-[0_8px_28px_rgba(0,0,0,0.85)]">
      {/* Inline Keyframes for Bottom Light-Sweep */}
      <style>{`
        @keyframes headerBottomSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.75; }
          82% { opacity: 0.75; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .hd-motion { animation: none !important; }
        }
      `}</style>

      {/* Subtle Bottom Neon Hairline */}
      <div
        className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-cyan-500/15 via-[#00f0ff]/40 to-violet-500/15 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="hd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
          style={{ animation: 'headerBottomSweep 5s ease-in-out infinite' }}
        />
      </div>

      {/* Left Controls */}
      <div className="relative flex items-center gap-1.5">
        <button
          onClick={onToggleLeft}
          className={`header-control header-control--green p-1.5 rounded-lg border transition-all ${
            leftOpen
              ? 'is-active bg-[#03120c] border-[#00ff88]/55 text-[#00ff88] shadow-[0_0_10px_rgba(0,255,136,0.22)]'
              : 'bg-[#020408] border-slate-800/90 text-slate-400 hover:text-[#00ff88] hover:border-[#00ff88]/45 hover:bg-[#03120c]/70'
          }`}
          aria-label="Toggle chat history"
          aria-pressed={leftOpen}
          title="Toggle chat history"
        >
          <Columns size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleNav}
          className={`header-control header-control--purple p-1.5 rounded-lg border transition-all ${
            navOpen
              ? 'is-active bg-[#0c0614] border-violet-400/55 text-violet-300 shadow-[0_0_10px_rgba(168,85,247,0.22)]'
              : 'bg-[#020408] border-slate-800/90 text-slate-400 hover:text-violet-300 hover:border-violet-400/45 hover:bg-[#0c0614]/70'
          }`}
          aria-label="Open navigation"
          aria-pressed={navOpen}
          title="Navigation"
        >
          <Menu size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleMap}
          className={`header-control header-control--blue p-1.5 rounded-lg border transition-all ${
            mapOpen
              ? 'is-active bg-gradient-to-br from-[#031c24] to-[#031814] border-[#00f0ff]/80 text-[#00f0ff] shadow-[0_0_14px_rgba(0,240,255,0.42),0_0_6px_rgba(0,255,136,0.28),inset_0_0_8px_rgba(0,240,255,0.16)]'
              : 'bg-[#020408] border-slate-800/90 text-cyan-400/75 hover:text-[#00f0ff] hover:border-[#00f0ff]/65 hover:bg-gradient-to-br hover:from-[#031922] hover:to-[#031612] hover:shadow-[0_0_12px_rgba(0,240,255,0.32),0_0_4px_rgba(0,255,136,0.2)]'
          }`}
          aria-label="Open map panel"
          aria-pressed={mapOpen}
          title="Open map panel"
        >
          <Map size={15} strokeWidth={1.75} className={mapOpen ? 'drop-shadow-[0_0_6px_rgba(0,240,255,0.75)]' : ''} />
        </button>

        <button
          onClick={onClear}
          className="header-control header-control--red p-1.5 rounded-lg border bg-[#020408] border-slate-800/90 text-slate-400 hover:text-red-400 hover:border-red-500/45 hover:bg-[#140507] hover:shadow-[0_0_10px_rgba(239,68,68,0.2)] transition-all"
          aria-label="Clear conversation"
          title="Clear conversation"
        >
          <Trash2 size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleInfo}
          className={`header-control header-control--cyan p-1.5 rounded-lg border transition-all ${
            infoOpen
              ? 'is-active bg-[#031018] border-[#00f0ff]/70 text-[#00f0ff] shadow-[0_0_12px_rgba(0,240,255,0.34),inset_0_0_8px_rgba(0,240,255,0.14)]'
              : 'bg-[#020408] border-slate-800/90 text-slate-400 hover:text-[#00f0ff] hover:border-[#00f0ff]/45 hover:bg-[#031018]/70 hover:shadow-[0_0_10px_rgba(0,240,255,0.2)]'
          }`}
          aria-label="System Info and Legal Hub"
          aria-pressed={infoOpen}
          title="System Info & Legal Hub"
        >
          <ExternalLink size={15} strokeWidth={1.65} className={infoOpen ? 'drop-shadow-[0_0_6px_rgba(0,240,255,0.75)]' : ''} />
        </button>
      </div>

      {/* Center Subtle HUD Readout */}
      <div className="hidden md:flex items-center gap-2 text-[9px] uppercase tracking-[0.22em] text-[#64748b] select-none">
        <MickeyCoinIcon size="sm" spinMode="coin" alt="My Mickey AI" />
        <span className="text-[#e2e8f0] font-bold">MY_MICKEY_AI</span>
        <span className="text-slate-700">//</span>
        <span className="text-[#00ff88]">SYS: ONLINE</span>
        <Zap size={10} className="text-[#ffaa00]/80" />
      </div>

      {/* Right Controls */}
      <div className="relative flex items-center gap-1.5 flex-shrink-0">
        <a
          href="/home"
          className="header-control header-control--cyan p-1.5 rounded-lg border bg-[#020408] border-slate-800/90 text-slate-400 hover:text-[#00f0ff] hover:border-[#00f0ff]/45 hover:bg-[#031018]/70 hover:shadow-[0_0_10px_rgba(0,240,255,0.2)] transition-all inline-flex items-center justify-center"
          aria-label="Home"
          title="Home"
        >
          <Home size={15} strokeWidth={1.65} />
        </a>

        <button
          onClick={onToggleHelp}
          className={`header-control header-control--pink p-1.5 rounded-lg border transition-all ${
            helpOpen
              ? 'is-active bg-[#120614] border-fuchsia-400/55 text-fuchsia-300 shadow-[0_0_10px_rgba(232,121,249,0.22)]'
              : 'bg-[#020408] border-slate-800/90 text-slate-400 hover:text-fuchsia-300 hover:border-fuchsia-400/45 hover:bg-[#120614]/70'
          }`}
          aria-label="Help and support"
          aria-pressed={helpOpen}
          title="Help & Support"
        >
          <HelpCircle size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onLock}
          className="header-control header-control--amber p-1.5 rounded-lg border bg-[#020408] border-slate-800/90 text-slate-400 hover:text-[#ffaa00] hover:border-[#ffaa00]/45 hover:bg-[#120c02] hover:shadow-[0_0_10px_rgba(255,170,0,0.2)] transition-all"
          aria-label="Lock screen"
          title="Lock Screen"
        >
          <Lock size={15} strokeWidth={1.65} />
        </button>

        <button
          onClick={onToggleRight}
          className={`header-control header-control--teal p-1.5 rounded-lg border transition-all ${
            rightOpen
              ? 'is-active bg-[#031018] border-[#00f0ff]/55 text-[#00f0ff] shadow-[0_0_10px_rgba(0,240,255,0.22)]'
              : 'bg-[#020408] border-slate-800/90 text-slate-400 hover:text-[#00f0ff] hover:border-[#00f0ff]/45 hover:bg-[#031018]/70'
          }`}
          aria-label="Toggle settings"
          aria-pressed={rightOpen}
          title="Toggle Settings"
        >
          <ChevronRight size={15} strokeWidth={1.65} className={`transition-transform duration-300 ${rightOpen ? 'rotate-180' : ''}`} />
        </button>
      </div>
    </header>
  );
};

export default Header;