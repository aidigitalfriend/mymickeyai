import React, { useState, useEffect } from 'react';
import { Activity, Zap } from 'lucide-react';

const Footer: React.FC = () => {
  const [currentTime, setCurrentTime] = useState('--:--:--');

  useEffect(() => {
    // Set real time immediately on client mount (avoids hydration mismatch)
    setCurrentTime(new Date().toLocaleTimeString([], { hour12: false }));
    const timer = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString([], { hour12: false }));
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <footer className="relative bg-[#020408]/95 border-t border-slate-800/85 px-4 py-2 text-[10px] font-mono flex flex-wrap gap-2 justify-between items-center z-50 overflow-hidden shadow-[0_-8px_28px_rgba(0,0,0,0.85)]">
      {/* Inline Keyframes for Equalizer & Top Shimmer */}
      <style>{`
        @keyframes footerEqPulse {
          0%, 100% { transform: scaleY(0.3); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes footerShimmer {
          0% { transform: translateX(-120%); opacity: 0; }
          15% { opacity: 0.7; }
          85% { opacity: 0.7; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @media (prefers-reduced-motion: reduce) {
          .ft-motion { animation: none !important; }
        }
      `}</style>

      {/* Subtle Scanline Glow Hairline along Top Edge */}
      <div
        className="absolute inset-x-0 top-0 h-[1px] bg-gradient-to-r from-cyan-500/15 via-[#00ff88]/35 to-violet-500/15 pointer-events-none overflow-hidden"
        aria-hidden="true"
      >
        <span
          className="ft-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
          style={{ animation: 'footerShimmer 5.5s linear infinite' }}
        />
      </div>

      {/* Left: Brand & System Status */}
      <div className="relative flex items-center gap-2.5 text-[#e2e8f0]/85 uppercase tracking-[0.2em]">
        <Activity size={12} className="text-[#00ff88] animate-pulse flex-shrink-0" />
        <span className="truncate">
          My Mickey AI Studio
          <span className="text-slate-700 mx-2 hidden sm:inline">//</span>
          <span className="text-[#64748b] hidden sm:inline">TERMINAL: STABLE // PACKETS: OK</span>
        </span>
      </div>

      {/* Right: Connection Pill, Mini Equalizer & Live Grid Clock */}
      <div className="relative flex items-center gap-3 sm:gap-4">
        {/* Mini Live Equalizer Bars */}
        <div className="hidden md:flex items-end gap-[2.5px] h-3" aria-hidden="true">
          {[0.45, 0.85, 0.6, 1, 0.5, 0.9, 0.65, 0.8].map((peak, i) => (
            <span
              key={i}
              className="ft-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
              style={{
                height: `${Math.round(peak * 11)}px`,
                animation: `footerEqPulse ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                animationDelay: `${i * 75}ms`,
                boxShadow: '0 0 4px rgba(0,255,136,0.28)',
              }}
            />
          ))}
        </div>

        {/* Connected Indicator */}
        <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/35">
          <span className="w-1.5 h-1.5 bg-[#00ff88] rounded-full animate-pulse shadow-[0_0_6px_#00ff88]" />
          <span className="text-[#00ff88] font-bold tracking-widest uppercase text-[9px]">
            Connected
          </span>
        </div>

        {/* Live Grid Time */}
        <div className="flex items-center gap-1.5 pl-2 border-l border-slate-800/90">
          <span className="text-[8px] text-[#64748b] tracking-widest hidden sm:inline">GRID</span>
          <span className="text-[#00f0ff] font-bold tabular-nums tracking-wider">
            {currentTime}
          </span>
        </div>

        <Zap size={12} className="text-[#00f0ff]/85 flex-shrink-0" />
      </div>
    </footer>
  );
};

export default Footer;