import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { X, Cpu, Activity, Zap, TrendingUp, Clock, Server, Gauge, MessageSquare, FileText, Timer, Hash, Wifi } from 'lucide-react';
import { NAV_ITEMS } from '../constants';
import { NavItem, SettingsState, Message, ChatSession } from '../types';
import MickeyCoinIcon from './MickeyCoinIcon';

// Map provider keys to display names
const PROVIDER_DISPLAY: Record<string, string> = {
  openai: 'Mickey Standard',
  gemini: 'Mickey Pro',
};

interface NavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onModuleSelect: (item: NavItem) => void;
  currentSettings: SettingsState;
  onSettingsChange: (settings: SettingsState) => void;
  // Agent-specific props
  agentId?: string;
  agentName?: string;
  agentIcon?: string;
  agentSpecialty?: string;
  agentColor?: string;
  agentCategory?: string;
  agentProvider?: string;
  agentModel?: string;
  agentFallbacks?: string[];
  // Per-user session data
  messages?: Message[];
  sessions?: ChatSession[];
}

const NavigationDrawer: React.FC<NavigationDrawerProps> = ({
  isOpen,
  onClose,
  onModuleSelect,
  currentSettings,
  onSettingsChange,
  agentId = 'default',
  agentName = 'AI Assistant',
  agentIcon = '🤖',
  agentSpecialty = '',
  agentColor = 'from-emerald-400 to-cyan-500',
  agentCategory = '',
  agentProvider = 'gemini',
  agentModel = 'gemini-2.5-flash',
  agentFallbacks = [],
  messages = [],
  sessions = [],
}) => {
  // Derive display values from agent config
  const displayId = agentId.toUpperCase().replace(/-/g, '_');
  const providerDisplay = PROVIDER_DISPLAY[agentProvider] || agentProvider;
  const modelDisplay = agentModel.split('/').pop() || agentModel;
  const fallbackCount = agentFallbacks.length;

  // Client mount guard & live ticking Grid Time clock (avoids SSR hydration mismatch)
  const [isMounted, setIsMounted] = useState(false);
  const [gridTime, setGridTime] = useState<string>('--:--:--');

  useEffect(() => {
    setIsMounted(true);
    setGridTime(new Date().toTimeString().slice(0, 8));
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    setGridTime(new Date().toTimeString().slice(0, 8));
    const timer = setInterval(() => {
      setGridTime(new Date().toTimeString().slice(0, 8));
    }, 1000);
    return () => clearInterval(timer);
  }, [isOpen]);

  // Per-user analytics computed from real message data
  const userStats = useMemo(() => {
    const userMessages = messages.filter(m => m.sender === 'YOU');
    const agentMessages = messages.filter(m => m.sender === 'AGENT');
    const totalMessages = messages.length;

    // Word counts
    const wordsGenerated = agentMessages.reduce((sum, m) => sum + (m.text?.split(/\s+/).filter(Boolean).length || 0), 0);
    const userWords = userMessages.reduce((sum, m) => sum + (m.text?.split(/\s+/).filter(Boolean).length || 0), 0);
    const avgResponseWords = agentMessages.length > 0 ? Math.round(wordsGenerated / agentMessages.length) : 0;

    // Character count as rough token estimate (~4 chars per token)
    const totalChars = messages.reduce((sum, m) => sum + (m.text?.length || 0), 0);
    const estimatedTokens = Math.round(totalChars / 4);

    // Session duration from timestamps (client-only to avoid SSR mismatch)
    let sessionDuration = 0;
    if (isMounted && messages.length >= 2) {
      const today = new Date().toDateString();
      const firstTs = new Date(`${today} ${messages[0].timestamp}`).getTime();
      const lastTs = new Date(`${today} ${messages[messages.length - 1].timestamp}`).getTime();
      if (!isNaN(firstTs) && !isNaN(lastTs)) {
        sessionDuration = Math.max(0, lastTs - firstTs);
      }
    }
    const durationMinutes = Math.floor(sessionDuration / 60000);
    const durationSeconds = Math.floor((sessionDuration % 60000) / 1000);

    // Session count
    const sessionCount = sessions.length || 1;

    // Longest message
    const longestResponse = agentMessages.reduce((max, m) => Math.max(max, m.text?.length || 0), 0);

    return {
      userMessageCount: userMessages.length,
      agentMessageCount: agentMessages.length,
      totalMessages,
      wordsGenerated,
      userWords,
      avgResponseWords,
      estimatedTokens,
      durationMinutes,
      durationSeconds,
      sessionCount,
      longestResponse,
    };
  }, [isMounted, messages, sessions]);

  // Activity chart — real message frequency across all sessions
  const { chartBars, peakCount } = useMemo(() => {
    const allMessages: Message[] = [
      ...messages,
      ...sessions.filter(s => !s.active).flatMap(s => s.messages),
    ];

    if (!isMounted || allMessages.length === 0) {
      return {
        chartBars: [...Array(48)].map(() => ({ height: 6, count: 0, isFailed: false })),
        peakCount: 0,
      };
    }

    const now = new Date();
    const today = now.toDateString();
    const parsed = allMessages
      .map(m => {
        const d = new Date(`${today} ${m.timestamp}`);
        return isNaN(d.getTime()) ? null : d;
      })
      .filter((d): d is Date => d !== null);

    const buckets = new Array(48).fill(0);
    const nowMs = now.getTime();
    for (const d of parsed) {
      let diffMs = nowMs - d.getTime();
      if (diffMs < 0) diffMs += 86400000;
      const slot = 47 - Math.min(47, Math.floor(diffMs / (30 * 60 * 1000)));
      buckets[slot]++;
    }

    const maxCount = Math.max(...buckets, 1);
    return {
      chartBars: buckets.map(count => ({
        height: count === 0 ? 5 : 14 + (count / maxCount) * 86,
        count,
        isFailed: false,
      })),
      peakCount: maxCount,
    };
  }, [isMounted, messages, sessions]);

  // Live stats — fetched from real backend
  const [stats, setStats] = useState({
    successRate: 99.0,
    avgLatency: 0,
    requestsToday: 0,
    uptime: 99.9,
  });

  const [isLive, setIsLive] = useState(false);
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  // Fetch real platform metrics on open
  const fetchMetrics = useCallback(async () => {
    try {
      const { statusService } = await import('../services/statusService');
      const metrics = await statusService.getMetrics();
      if (metrics) {
        setStats(prev => ({
          ...prev,
          avgLatency: metrics.avgLatency || prev.avgLatency,
          uptime: metrics.uptime || prev.uptime,
          successRate: metrics.successRate || prev.successRate,
          requestsToday: metrics.requestsToday || prev.requestsToday,
        }));
        setIsLive(true);
      }
    } catch {
      setIsLive(false);
    }
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    fetchMetrics();
    const interval = setInterval(fetchMetrics, 5000);
    return () => clearInterval(interval);
  }, [isOpen, fetchMetrics]);

  // Build SVG path for glowing overlay wave in 24h chart
  const wavePath = useMemo(() => {
    if (!chartBars.length) return '';
    const w = 1000;
    const h = 120;
    const step = w / (chartBars.length - 1);
    return chartBars
      .map((b, i) => {
        const x = i * step;
        const y = h - (b.height / 100) * (h - 14) - 4;
        return `${i === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`;
      })
      .join(' ');
  }, [chartBars]);

  const waveAreaPath = useMemo(() => {
    if (!wavePath) return '';
    return `${wavePath} L 1000 120 L 0 120 Z`;
  }, [wavePath]);

  const latencyStatus = stats.avgLatency === 0
    ? { label: 'CALIBRATING', color: 'text-amber-400' }
    : stats.avgLatency < 300
    ? { label: 'OPTIMAL', color: 'text-emerald-400' }
    : { label: 'ELEVATED', color: 'text-red-400' };

  return (
    <div
      className={`cyber-drawer fixed inset-0 bg-[#020408] z-[200] transition-all duration-300 ease-out flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[0_-30px_80px_rgba(0,0,0,0.85)] ${isOpen ? 'translate-y-0' : 'translate-y-full'}`}
    >
      {/* Inline Keyframes for 60fps HUD Animations */}
      <style>{`
        @keyframes cyberScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes cyberEqPulse {
          0%, 100% { transform: scaleY(0.28); opacity: 0.65; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes cyberSpinSlow {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes cyberSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes cyberGlowPulse {
          0%, 100% { opacity: 0.72; }
          50% { opacity: 1; }
        }
        @keyframes cyberEkgDraw {
          0% { stroke-dashoffset: 160; opacity: 0.35; }
          45% { stroke-dashoffset: 0; opacity: 1; }
          75% { stroke-dashoffset: 0; opacity: 1; }
          100% { stroke-dashoffset: -160; opacity: 0.35; }
        }
        @keyframes cyberLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.95; }
          82% { opacity: 0.95; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @keyframes cyberPacketTravel {
          0% { transform: translateX(-20px); opacity: 0; }
          10% { opacity: 1; }
          90% { opacity: 1; }
          100% { transform: translateX(calc(100vw + 20px)); opacity: 0; }
        }
        @keyframes cyberWaveFlow {
          0% { stroke-dashoffset: 260; }
          100% { stroke-dashoffset: 0; }
        }
        @keyframes cyberBorderSweep {
          0% { transform: translateX(-100%); }
          100% { transform: translateX(220%); }
        }
        @media (prefers-reduced-motion: reduce) {
          .nd-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Background Artwork + Clear Scrim + Deep Grid & Scanline Overlay */}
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
        className="absolute inset-0 pointer-events-none opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      <div
        className="absolute inset-0 pointer-events-none opacity-[0.03]"
        style={{
          backgroundImage: 'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
        }}
      />
      <div
        className="nd-motion absolute left-0 right-0 h-24 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'cyberScanline 8s linear infinite' }}
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-5 py-3 border-b border-white/10 bg-black/40 backdrop-blur-md overflow-hidden">
        {/* Bottom electric light-sweep */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
            style={{ animation: 'cyberLightSweep 5s ease-in-out infinite' }}
          />
        </div>
        {/* Left: Core Title + Telemetry */}
        <div className="flex items-center gap-3.5">
          <div className="relative p-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/35">
            <Cpu size={20} className="text-[#00f0ff] animate-pulse" />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00f0ff]/80" />
          </div>
          <div>
            <h3 className="bg-gradient-to-r from-cyan-300 via-sky-200 to-purple-300 bg-clip-text text-transparent font-bold text-lg tracking-[0.22em] leading-none">
              MY_MICKEY_AI
            </h3>
            <p className="text-[9px] text-[#64748b] uppercase tracking-[0.22em] mt-1.5 flex flex-wrap items-center gap-x-1.5">
              <span>STATUS: <span className="text-[#00ff88]">ONLINE</span></span>
              <span className="text-slate-700">//</span>
              <span>LATENCY: <span className="text-[#ffaa00]">{stats.avgLatency ? `${stats.avgLatency}MS` : '...MS'}</span></span>
              <span className="text-slate-700 hidden sm:inline">//</span>
              <span className="hidden sm:inline">PROTOCOL: <span className="text-[#00f0ff]">v2.4.9</span></span>
              <span className="text-slate-700 hidden md:inline">//</span>
              <span className="hidden md:inline text-[#00ff88]/80">ENCRYPTED</span>
            </p>
          </div>
        </div>

        {/* Center: Live EKG Waveform + Micro Telemetry */}
        <div className="hidden lg:flex items-center gap-4 px-4 py-1.5 rounded-lg bg-black/25 backdrop-blur-[2px] border border-white/10">
          <svg width="110" height="28" viewBox="0 0 110 28" className="overflow-visible">
            {/* Faint oscilloscope persistence trail */}
            <polyline
              fill="none"
              stroke="rgba(0,255,136,0.16)"
              strokeWidth="1.2"
              points="0,14 14,14 22,5 28,23 36,10 42,18 48,14 66,14 74,4 80,24 88,12 96,14 110,14"
            />
            {/* Live animated EKG pulse trace */}
            <polyline
              className="nd-motion"
              fill="none"
              stroke="#00ff88"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="160"
              points="0,14 14,14 22,5 28,23 36,10 42,18 48,14 66,14 74,4 80,24 88,12 96,14 110,14"
              style={{
                filter: 'drop-shadow(0 0 3px rgba(0,255,136,0.65))',
                animation: 'cyberEkgDraw 2.6s ease-in-out infinite',
              }}
            />
          </svg>
          <div className="text-[8px] leading-tight text-[#64748b] uppercase tracking-widest border-l border-slate-800 pl-3">
            <div>MOD: <span className="text-[#e2e8f0]">{providerDisplay}</span></div>
            <div>CORE: <span className="text-[#00ff88]">{modelDisplay.slice(0, 14)}</span></div>
            <div>FBK: <span className="text-[#ffaa00]">{fallbackCount} READY</span></div>
          </div>
        </div>

        {/* Right: Ping, Active State, Grid Clock, Close */}
        <div className="flex items-center gap-4">
          <div className="hidden sm:flex items-center gap-2 text-[10px]">
            <Wifi size={14} className="text-[#00f0ff] animate-pulse" />
            <div className="text-right leading-tight">
              <div className="text-[#64748b]">PING: <span className="text-[#e2e8f0]">{stats.avgLatency ? `${stats.avgLatency}ms` : 'LIVE'}</span></div>
              <div className="text-[#00ff88]/80 text-[8px] tracking-widest">CORE_SYS: ACTIVE</div>
            </div>
          </div>
          <div className="hidden md:block text-right leading-tight border-l border-slate-800 pl-3">
            <div className="text-[8px] text-[#64748b] tracking-widest">GRID TIME</div>
            <div className="text-xs font-bold text-[#e2e8f0] tracking-wider">{gridTime}</div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close panel"
            className="text-zinc-300 hover:text-red-400 p-2 rounded-full bg-white/[0.04] border border-white/15 hover:border-red-500/50 transition-all"
          >
            <X size={18} />
          </button>
        </div>
      </div>

      {/* HERO BANNER — MICKEY NEURAL LINK STRIP */}
      <div className="relative z-10 px-5 pt-4 pb-2">
        <div className="relative rounded-xl border border-white/10 bg-black/15 backdrop-blur-[2px] overflow-hidden">
          {/* Animated border shimmer sweep */}
          <div
            className="nd-motion pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden"
            aria-hidden="true"
          >
            <span
              className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
              style={{ animation: 'cyberBorderSweep 4.8s ease-in-out infinite' }}
            />
          </div>
          <div className="relative px-5 py-3.5 bg-transparent flex items-center justify-between overflow-hidden">
            {/* Horizontal circuit trace with live traveling data packets */}
            <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1px] bg-gradient-to-r from-transparent via-slate-800 to-transparent pointer-events-none" aria-hidden="true">
              <span
                className="nd-motion absolute top-1/2 left-0 -translate-y-1/2 w-10 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#00f0ff] to-cyan-200 shadow-[0_0_6px_rgba(0,240,255,0.65)]"
                style={{ animation: 'cyberPacketTravel 3.8s linear infinite' }}
              />
              <span
                className="nd-motion absolute top-1/2 left-0 -translate-y-1/2 w-7 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-[#00ff88] to-emerald-200 shadow-[0_0_6px_rgba(0,255,136,0.65)]"
                style={{ animation: 'cyberPacketTravel 5s linear 1.5s infinite' }}
              />
              <span
                className="nd-motion absolute top-1/2 left-0 -translate-y-1/2 w-6 h-[1.5px] rounded-full bg-gradient-to-r from-transparent via-violet-400 to-violet-200 shadow-[0_0_6px_rgba(168,85,247,0.6)]"
                style={{ animation: 'cyberPacketTravel 5.6s linear 2.8s infinite' }}
              />
            </div>

            <div className="relative flex items-center gap-4">
              <div className="relative flex items-center justify-center w-12 h-12 rounded-full bg-[#0c0614] border border-violet-400/40">
                <MickeyCoinIcon size="lg" showOuterRing={false} spinMode="coin" alt={agentName} />
                <span
                  className="nd-motion pointer-events-none absolute inset-0 rounded-full border border-dashed border-[#00f0ff]/45"
                  style={{ animation: 'cyberSpinSlow 16s linear infinite' }}
                />
              </div>
              <div>
                <div className="text-xl font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.24)] tracking-wide">
                  {agentName}
                </div>
                {agentSpecialty ? (
                  <div className="text-[10px] text-[#64748b] mt-0.5 uppercase tracking-[0.22em]">
                    {agentSpecialty}{agentCategory ? ` • ${agentCategory}` : ''}
                  </div>
                ) : (
                  <div className="text-[9px] text-violet-300/80 uppercase tracking-[0.22em]">
                    NEURAL INTERFACE // {providerDisplay.toUpperCase()}
                  </div>
                )}
              </div>
            </div>

            {/* Right: Live Equalizer + Neural Link Status */}
            <div className="relative flex items-center gap-4">
              <div className="hidden sm:flex items-center gap-[3px] h-7">
                {[0.5, 0.9, 0.6, 1, 0.4, 0.85, 0.65, 1, 0.55, 0.75, 0.35, 0.8].map((peak, i) => (
                  <span
                    key={i}
                    className="nd-motion w-[2.5px] rounded-full bg-gradient-to-t from-cyan-600 to-[#00ff88] origin-center"
                    style={{
                      height: `${Math.round(peak * 24)}px`,
                      animation: `cyberEqPulse ${0.8 + (i % 4) * 0.22}s ease-in-out infinite`,
                      animationDelay: `${i * 75}ms`,
                    }}
                  />
                ))}
              </div>
              <div className="flex items-center gap-2 px-3 py-1 rounded-full bg-black/25 border border-white/10">
                <span className={`nd-motion w-2 h-2 rounded-full ${isLive ? 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]' : 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]'} animate-pulse`} />
                <span className={`nd-motion text-[10px] font-bold tracking-widest ${isLive ? 'text-[#00ff88]' : 'text-[#ffaa00]'}`}>
                  {isLive ? 'LIVE // NEURAL LINK ESTABLISHED' : 'SIM // STANDBY LINK'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Sub-bar Metadata Strip */}
        <div className="flex items-center justify-between px-2 pt-2 text-[9px] text-[#64748b] tracking-[0.2em]">
          <div className="flex items-center gap-2">
            <span>| AGENT CORE: <span className="text-[#00ff88]">{displayId}</span></span>
            <span className="hidden sm:inline tracking-tighter text-slate-800">////////</span>
          </div>
          <div className="hidden md:block text-[#64748b]">
            PROVIDER: {providerDisplay.toUpperCase()} // {modelDisplay.toUpperCase()}
          </div>
        </div>
      </div>

      {/* MAIN ANALYTICS DASHBOARD */}
      <div className="flex-1 overflow-y-auto px-5 py-3 relative z-10 space-y-4">
        {/* 4 PRIMARY REAL-TIME METRIC CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. MESSAGES SENT */}
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 hover:border-cyan-400/45 transition-all overflow-hidden">
            <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden" aria-hidden="true">
              <span
                className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
                style={{ animation: 'cyberLightSweep 4.8s ease-in-out infinite' }}
              />
            </div>
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
            <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#00f0ff]/65" />
            <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#00f0ff]/65" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f0ff]/65" />

            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-cyan-300 uppercase tracking-[0.2em]">Messages Sent</span>
              <div className="p-1.5 rounded bg-cyan-950/35 border border-cyan-400/30">
                <MessageSquare size={13} className="text-[#00f0ff]" />
              </div>
            </div>

            <div className="relative h-28 flex items-center justify-center">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="42" fill="none" stroke="rgba(0,240,255,0.22)" strokeWidth="2" strokeDasharray="3 4"
                  style={{ transformOrigin: '50% 50%', animation: 'cyberSpinSlow 22s linear infinite' }}
                />
                <circle cx="50" cy="50" r="35" fill="none" stroke="#0d1724" strokeWidth="7" />
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="35" fill="none" stroke="#00f0ff" strokeWidth="7"
                  strokeDasharray={`${Math.min((userStats.userMessageCount / Math.max(userStats.totalMessages, 1)) * 220, 220)} 220`}
                  strokeLinecap="round"
                  style={{
                    filter: 'drop-shadow(0 0 4px rgba(0,240,255,0.55))',
                    animation: 'cyberGlowPulse 3.2s ease-in-out infinite',
                  }}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-bold text-[#00f0ff]">
                  {userStats.userMessageCount}
                </div>
                <div className="text-[8px] text-[#64748b] uppercase tracking-widest">YOU</div>
              </div>
            </div>

            <div className="text-center text-[9px] text-[#64748b] tracking-wider mt-1 border-t border-slate-800/80 pt-2">
              {userStats.agentMessageCount} agent replies <span className="text-slate-700">//</span>{' '}
              <span className="text-[#00ff88]">OK: {stats.successRate}%</span>
            </div>
          </div>

          {/* 2. WORDS GENERATED */}
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 hover:border-emerald-400/45 transition-all overflow-hidden">
            <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden" aria-hidden="true">
              <span
                className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/75 to-transparent"
                style={{ animation: 'cyberLightSweep 4.8s ease-in-out 0.9s infinite' }}
              />
            </div>
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88]/65" />
            <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#00ff88]/65" />
            <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#00ff88]/65" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/65" />

            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-emerald-300 uppercase tracking-[0.2em]">Words Generated</span>
              <div className="p-1.5 rounded bg-emerald-950/35 border border-emerald-400/30">
                <FileText size={13} className="text-[#00ff88]" />
              </div>
            </div>

            <div className="relative h-28 flex items-center justify-center">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="42" fill="none" stroke="rgba(0,255,136,0.22)" strokeWidth="2.5" strokeDasharray="2 5"
                  style={{ transformOrigin: '50% 50%', animation: 'cyberSpinSlow 24s linear infinite' }}
                />
                <circle cx="50" cy="50" r="35" fill="none" stroke="#0c1c16" strokeWidth="7" />
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="35" fill="none" stroke="#00ff88" strokeWidth="7"
                  strokeDasharray={`${Math.min((userStats.wordsGenerated / Math.max(userStats.wordsGenerated + userStats.userWords, 1)) * 220, 220)} 220`}
                  strokeLinecap="round"
                  style={{
                    filter: 'drop-shadow(0 0 4px rgba(0,255,136,0.55))',
                    animation: 'cyberGlowPulse 3.4s ease-in-out 0.5s infinite',
                  }}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-bold text-[#00ff88]">
                  {userStats.wordsGenerated > 999 ? `${(userStats.wordsGenerated / 1000).toFixed(1)}K` : userStats.wordsGenerated}
                </div>
                <div className="text-[8px] text-[#64748b] uppercase tracking-widest">WORDS</div>
              </div>
            </div>

            <div className="text-center text-[9px] text-[#64748b] tracking-wider mt-1 border-t border-slate-800/80 pt-2">
              ~{userStats.avgResponseWords} avg/reply <span className="text-slate-700">//</span>{' '}
              <span className="text-[#00f0ff]">MAX: {userStats.longestResponse}c</span>
            </div>
          </div>

          {/* 3. AVG LATENCY */}
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 hover:border-amber-400/45 transition-all overflow-hidden">
            <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden" aria-hidden="true">
              <span
                className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#ffaa00]/75 to-transparent"
                style={{ animation: 'cyberLightSweep 4.8s ease-in-out 1.8s infinite' }}
              />
            </div>
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#ffaa00]/65" />
            <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#ffaa00]/65" />
            <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#ffaa00]/65" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#ffaa00]/65" />

            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-amber-300 uppercase tracking-[0.2em]">Avg Latency</span>
              <div className="p-1.5 rounded bg-amber-950/35 border border-amber-400/30">
                <Clock size={13} className="text-[#ffaa00]" />
              </div>
            </div>

            <div className="relative h-28 flex items-center justify-center">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="42" fill="none" stroke="rgba(255,170,0,0.22)" strokeWidth="2" strokeDasharray="6 4"
                  style={{ transformOrigin: '50% 50%', animation: 'cyberSpinReverse 20s linear infinite' }}
                />
                <circle cx="50" cy="50" r="35" fill="none" stroke="#1e1608" strokeWidth="7" />
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="35" fill="none" stroke="#ffaa00" strokeWidth="7"
                  strokeDasharray={`${Math.min(((stats.avgLatency || 12) / 500) * 220, 220)} 220`}
                  strokeLinecap="round"
                  style={{
                    filter: 'drop-shadow(0 0 4px rgba(255,170,0,0.55))',
                    animation: 'cyberGlowPulse 3s ease-in-out 1s infinite',
                  }}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-bold text-[#ffaa00]">
                  {stats.avgLatency ? `${stats.avgLatency}` : '...'}
                </div>
                <div className="text-[8px] text-[#64748b] uppercase tracking-widest">MS</div>
              </div>
            </div>

            <div className="text-center text-[9px] text-[#64748b] tracking-wider mt-1 border-t border-slate-800/80 pt-2">
              Target: &lt;300ms <span className="text-slate-700">//</span>{' '}
              <span className={latencyStatus.color}>{latencyStatus.label}</span>
            </div>
          </div>

          {/* 4. SESSION TIME */}
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 hover:border-violet-400/45 transition-all overflow-hidden">
            <div className="pointer-events-none absolute top-0 inset-x-0 h-[1px] overflow-hidden" aria-hidden="true">
              <span
                className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-violet-400/75 to-transparent"
                style={{ animation: 'cyberLightSweep 4.8s ease-in-out 2.7s infinite' }}
              />
            </div>
            <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
            <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-violet-400/65" />
            <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-violet-400/65" />
            <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00f0ff]/65" />

            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-purple-300 uppercase tracking-[0.2em]">Session Time</span>
              <div className="p-1.5 rounded bg-violet-950/35 border border-violet-400/30">
                <Timer size={13} className="text-violet-300" />
              </div>
            </div>

            <div className="relative h-28 flex items-center justify-center">
              <svg className="w-24 h-24 transform -rotate-90" viewBox="0 0 100 100">
                <defs>
                  <linearGradient id="sessionGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00f0ff" />
                    <stop offset="100%" stopColor="#a855f7" />
                  </linearGradient>
                </defs>
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="42" fill="none" stroke="rgba(168,85,247,0.25)" strokeWidth="2" strokeDasharray="4 4"
                  style={{ transformOrigin: '50% 50%', animation: 'cyberSpinReverse 18s linear infinite' }}
                />
                <circle cx="50" cy="50" r="35" fill="none" stroke="#150e26" strokeWidth="7" />
                <circle
                  className="nd-motion"
                  cx="50" cy="50" r="35" fill="none" stroke="url(#sessionGrad)" strokeWidth="7"
                  strokeDasharray={`${Math.min(((userStats.durationMinutes || 1) / 60) * 220, 220)} 220`}
                  strokeLinecap="round"
                  style={{
                    filter: 'drop-shadow(0 0 4px rgba(168,85,247,0.55))',
                    animation: 'cyberGlowPulse 3.6s ease-in-out 1.4s infinite',
                  }}
                />
              </svg>
              <div className="absolute text-center">
                <div className="text-xl font-bold text-[#e2e8f0]">
                  {userStats.durationMinutes}m
                </div>
                <div className="text-[8px] text-[#64748b] uppercase tracking-widest">{userStats.durationSeconds}s</div>
              </div>
            </div>

            <div className="text-center text-[9px] text-[#64748b] tracking-wider mt-1 border-t border-slate-800/80 pt-2">
              {userStats.sessionCount} session{userStats.sessionCount !== 1 ? 's' : ''} <span className="text-slate-700">//</span>{' '}
              <span className="text-[#00ff88]">UPTIME: {stats.uptime}%</span>
            </div>
          </div>
        </div>

        {/* 24H MESSAGE ACTIVITY CHART */}
        <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 overflow-hidden">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
          <span className="absolute top-0 right-0 w-2 h-2 border-t border-r border-[#00ff88]/65" />
          <span className="absolute bottom-0 left-0 w-2 h-2 border-b border-l border-[#00f0ff]/65" />
          <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/65" />

          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <TrendingUp size={14} className="text-cyan-300" />
              <span className="text-xs font-bold text-cyan-300 uppercase tracking-[0.22em]">Message Activity (24H)</span>
            </div>
            <div className="flex items-center gap-3 text-[10px]">
              <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/30">
                <span className="w-2 h-2 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse" />
                <span className="text-[#00ff88]">Messages (Peak: {peakCount}/slot)</span>
              </div>
            </div>
          </div>

          <div className="relative h-36 pt-2">
            {/* Horizontal grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-25">
              {[...Array(5)].map((_, idx) => (
                <div key={idx} className="w-full border-t border-dashed border-slate-700" />
              ))}
            </div>

            {/* Layered SVG Glowing Wave Area */}
            <svg
              viewBox="0 0 1000 120"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none z-10"
            >
              <defs>
                <linearGradient id="cyberWaveFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00ff88" stopOpacity="0.16" />
                  <stop offset="100%" stopColor="#00f0ff" stopOpacity="0.01" />
                </linearGradient>
              </defs>
              {waveAreaPath && <path d={waveAreaPath} fill="url(#cyberWaveFill)" />}
              {wavePath && (
                <>
                  <path
                    d={wavePath}
                    fill="none"
                    stroke="rgba(0,240,255,0.45)"
                    strokeWidth="1.8"
                  />
                  {/* Live flowing telemetry shimmer */}
                  <path
                    className="nd-motion"
                    d={wavePath}
                    fill="none"
                    stroke="#00ff88"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeDasharray="65 195"
                    style={{
                      filter: 'drop-shadow(0 0 4px rgba(0,255,136,0.65))',
                      animation: 'cyberWaveFlow 3.4s linear infinite',
                    }}
                  />
                </>
              )}
            </svg>

            {/* Vertical Neon Gradient Bars */}
            <div className="relative z-0 h-full flex items-end gap-[3px]">
              {chartBars.map((bar, i) => {
                const isHovered = hoveredBar === i;
                return (
                  <div
                    key={i}
                    onMouseEnter={() => setHoveredBar(i)}
                    onMouseLeave={() => setHoveredBar(null)}
                    title={`Slot ${i + 1}: ${bar.count} msg`}
                    className="relative flex-1 h-full flex items-end cursor-crosshair"
                  >
                    <div
                      className={`w-full rounded-t-sm transition-all duration-200 ${
                        bar.isFailed
                          ? 'bg-gradient-to-t from-red-900/70 to-red-400'
                          : isHovered
                          ? 'bg-gradient-to-t from-cyan-600/80 via-[#00ff88] to-emerald-100'
                          : 'bg-gradient-to-t from-cyan-950/70 via-cyan-600/55 to-[#00ff88]/85'
                      }`}
                      style={{
                        height: `${bar.height}%`,
                      }}
                    />
                  </div>
                );
              })}
            </div>

            {/* Crisp Floating HUD Tooltip (above wave & bars) */}
            {hoveredBar !== null && chartBars[hoveredBar] && (
              <div
                className="pointer-events-none absolute -top-6 z-30 whitespace-nowrap rounded px-1.5 py-0.5 bg-[#020408] border border-slate-700 text-[9px] text-[#e2e8f0] shadow-[0_8px_20px_rgba(0,0,0,0.85)]"
                style={{
                  left: `${((hoveredBar + 0.5) / chartBars.length) * 100}%`,
                  transform:
                    hoveredBar < 5
                      ? 'translateX(0%)'
                      : hoveredBar > chartBars.length - 6
                      ? 'translateX(-100%)'
                      : 'translateX(-50%)',
                }}
              >
                <span className="text-[#00ff88] font-bold">{chartBars[hoveredBar].count}</span> msg
                <span className="text-slate-600 mx-1">·</span>
                <span className="text-[#00f0ff]">S{String(hoveredBar + 1).padStart(2, '0')}</span>
              </div>
            )}
          </div>

          <div className="flex justify-between mt-2 text-[9px] text-[#64748b] tracking-widest border-t border-slate-800/80 pt-1.5">
            <span>00:00</span>
            <span>06:00</span>
            <span>12:00</span>
            <span>18:00</span>
            <span className="text-[#00ff88]">24:00 (NOW)</span>
          </div>
        </div>

        {/* BOTTOM 3 SUMMARY TELEMETRY CARDS */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-1">
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 text-center hover:border-cyan-400/45 transition-all">
            <Hash size={13} className="absolute top-3 right-3 text-cyan-400/50" />
            <div className="text-2xl font-bold text-cyan-300">
              ~{userStats.estimatedTokens > 999 ? `${(userStats.estimatedTokens / 1000).toFixed(1)}K` : userStats.estimatedTokens}
            </div>
            <div className="text-[9px] text-cyan-300/80 uppercase tracking-[0.2em] mt-1 font-semibold">Est. Tokens Used</div>
          </div>
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 text-center hover:border-emerald-400/45 transition-all">
            <Gauge size={13} className="absolute top-3 right-3 text-emerald-400/50" />
            <div className="text-2xl font-bold text-emerald-300">
              {userStats.totalMessages}
            </div>
            <div className="text-[9px] text-emerald-300/80 uppercase tracking-[0.2em] mt-1 font-semibold">Total Exchanges</div>
          </div>
          <div className="relative bg-black/15 backdrop-blur-[2px] border border-white/10 rounded-xl p-4 text-center hover:border-amber-400/45 transition-all">
            <Server size={13} className="absolute top-3 right-3 text-amber-400/50" />
            <div className="text-2xl font-bold text-amber-300">
              {stats.uptime}%
            </div>
            <div className="text-[9px] text-amber-300/80 uppercase tracking-[0.2em] mt-1 font-semibold">Platform Uptime</div>
          </div>
        </div>
      </div>

      {/* BOTTOM STATUS FOOTER BAR */}
      <div className="relative z-10 px-5 py-3 bg-black/35 backdrop-blur-sm flex flex-wrap gap-2 justify-between items-center border-t border-white/10 overflow-hidden">
        {/* Moving electric pulse along top hairline */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="nd-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/70 to-transparent"
            style={{ animation: 'cyberLightSweep 5.4s linear infinite' }}
          />
        </div>
        <div className="flex items-center gap-3">
          <Activity size={14} className="nd-motion text-[#00ff88] animate-pulse" />
          <span className="text-[10px] text-[#64748b] uppercase tracking-[0.2em]">
            MY_MICKEY_AI: <span className="text-[#00ff88]">{displayId}</span>{' '}
            <span className="text-slate-700 hidden sm:inline">//</span>{' '}
            <span className="hidden sm:inline text-[#64748b]">TERMINAL: STABLE // PACKETS: OK</span>
          </span>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex gap-1 items-end h-4">
            {[0.55, 0.9, 0.65, 1, 0.5, 0.85, 0.7, 0.4, 0.3, 0.25].map((peak, i) => (
              <div
                key={i}
                className={`nd-motion w-1 rounded-sm origin-bottom ${i < 7 ? 'bg-gradient-to-t from-cyan-600 to-[#00ff88]' : 'bg-slate-800'}`}
                style={{
                  height: `${Math.round(peak * 15)}px`,
                  animation: i < 7 ? `cyberEqPulse ${0.85 + (i % 3) * 0.22}s ease-in-out infinite` : undefined,
                  animationDelay: `${i * 90}ms`,
                }}
              />
            ))}
          </div>
          <Zap size={14} className="text-[#00f0ff]/80" />
        </div>
      </div>
    </div>
  );
};

export default NavigationDrawer;