'use client';

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { ArrowLeft, X, Search, Activity, Zap } from 'lucide-react';
import MickeyCoinIcon from '../MickeyCoinIcon';
import { PanelCardReveal } from '../PanelCardReveal';
import analytics from '@/lib/analytics';
import { TOOL_ACCENT_STYLES } from '../tools/toolTypes';
import {
  TOOLSKIT_CATALOG,
  TOOLSKIT_CATEGORIES,
  type ToolsKitCategory,
  type ToolsKitId,
  type ToolsKitMeta,
} from './toolskitCatalog';
import {
  FraudGuardModule,
  DarkWebMonitorModule,
  ZeroDayDetectModule,
  RansomShieldModule,
  PhishNetAIModule,
  VulnScanModule,
  PenTestAIModule,
  CodeSentinelModule,
  RuntimeGuardModule,
  DataGuardianModule,
} from './ThreatFraudTools';
import {
  IncidentResponseModule,
  XDRPlatformModule,
  IdentityForgeModule,
  SecretVaultModule,
  PrivilegeGuardModule,
  NetworkForensicsModule,
  AuditTrailProModule,
  ThreatModelModule,
  RiskQuantifyModule,
  SecurityDashboardModule,
} from './SocOperationsTools';
import {
  WAFManagerModule,
  APIShieldModule,
  BotMitigationModule,
  DDoSDefenderModule,
  SSLMonitorModule,
  BlueTeamAIModule,
  SIEMCommanderModule,
  SOAREngineModule,
  BehaviorAnalyticsModule,
  PolicyEngineModule,
} from './EdgeAppSecTools';
import {
  CloudPostureModule,
  ZeroTrustModule,
  KubeArmorModule,
  ContainerScanModule,
  EmailDefenderModule,
  BrowserIsolationModule,
  DNSFirewallModule,
  FirewallAIModule,
  VPNAnalyzerModule,
  WirelessHunterModule,
} from './CloudInfraTools';
import {
  DLPAdvancedModule,
  IoTSentinelModule,
  MobileShieldModule,
  SupplyChainAIModule,
  DRPlanModule,
  PrivacyShieldModule,
  GDPRComplianceModule,
  HIPAAGuardModule,
  SOC2AutomatorModule,
  ISO27001Module,
} from './EndpointComplianceTools';

interface ToolsKitHubProps {
  onCloseAll?: () => void;
}

function renderToolsKitBody(id: ToolsKitId): React.ReactNode {
  switch (id) {
    case 'fraudguard': return <FraudGuardModule />;
    case 'darkwebmonitor': return <DarkWebMonitorModule />;
    case 'zerodaydetect': return <ZeroDayDetectModule />;
    case 'ransomshield': return <RansomShieldModule />;
    case 'phishnetai': return <PhishNetAIModule />;
    case 'vulnscan': return <VulnScanModule />;
    case 'pentestai': return <PenTestAIModule />;
    case 'codesentinel': return <CodeSentinelModule />;
    case 'runtimeguard': return <RuntimeGuardModule />;
    case 'dataguardian': return <DataGuardianModule />;
    case 'incidentresponse': return <IncidentResponseModule />;
    case 'xdrplatform': return <XDRPlatformModule />;
    case 'identityforge': return <IdentityForgeModule />;
    case 'secretvault': return <SecretVaultModule />;
    case 'privilegeguard': return <PrivilegeGuardModule />;
    case 'networkforensics': return <NetworkForensicsModule />;
    case 'audittrailpro': return <AuditTrailProModule />;
    case 'threatmodel': return <ThreatModelModule />;
    case 'riskquantify': return <RiskQuantifyModule />;
    case 'securitydashboard': return <SecurityDashboardModule />;
    case 'wafmanager': return <WAFManagerModule />;
    case 'apishield': return <APIShieldModule />;
    case 'botmitigation': return <BotMitigationModule />;
    case 'ddosdefender': return <DDoSDefenderModule />;
    case 'sslmonitor': return <SSLMonitorModule />;
    case 'blueteamai': return <BlueTeamAIModule />;
    case 'siemcommander': return <SIEMCommanderModule />;
    case 'soarengine': return <SOAREngineModule />;
    case 'behavioranalytics': return <BehaviorAnalyticsModule />;
    case 'policyengine': return <PolicyEngineModule />;
    case 'cloudposture': return <CloudPostureModule />;
    case 'zerotrust': return <ZeroTrustModule />;
    case 'kubearmor': return <KubeArmorModule />;
    case 'containerscan': return <ContainerScanModule />;
    case 'emaildefender': return <EmailDefenderModule />;
    case 'browserisolation': return <BrowserIsolationModule />;
    case 'dnsfirewall': return <DNSFirewallModule />;
    case 'firewallai': return <FirewallAIModule />;
    case 'vpnanalyzer': return <VPNAnalyzerModule />;
    case 'wirelesshunter': return <WirelessHunterModule />;
    case 'dlpadvanced': return <DLPAdvancedModule />;
    case 'iotsentinel': return <IoTSentinelModule />;
    case 'mobileshield': return <MobileShieldModule />;
    case 'supplychainai': return <SupplyChainAIModule />;
    case 'drplan': return <DRPlanModule />;
    case 'privacyshield': return <PrivacyShieldModule />;
    case 'gdprcompliance': return <GDPRComplianceModule />;
    case 'hipaaguard': return <HIPAAGuardModule />;
    case 'soc2automator': return <SOC2AutomatorModule />;
    case 'iso27001': return <ISO27001Module />;
  }
}

const CircularToolsKitGauge: React.FC<{ tool: ToolsKitMeta; onSelect: (id: ToolsKitId) => void }> = ({
  tool,
  onSelect,
}) => {
  const gradId = React.useId().replace(/:/g, '');
  const style = TOOL_ACCENT_STYLES[tool.accent];
  const Icon = tool.icon;

  return (
    <button
      type="button"
      data-track={`toolskit_card_${tool.id}`}
      data-track-label={tool.name}
      onClick={() => onSelect(tool.id)}
      className="group relative w-full h-full flex flex-col items-center text-center gap-3.5 p-5 rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 hover:border-white/25 hover:bg-white/[0.04] transition-all duration-300 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#00f0ff]"
    >
      {/* Subtle corner brackets */}
      <span
        className={`pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${style.corner} opacity-65 group-hover:opacity-100 transition-opacity`}
      />
      <span
        className={`pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r ${style.corner} opacity-45 group-hover:opacity-100 transition-opacity`}
      />
      <span className="pointer-events-none absolute top-2.5 right-3 text-[9px] font-bold tabular-nums text-zinc-500">
        {String(tool.index).padStart(2, '0')}
      </span>

      {/* Circular Rotating SVG Gauge (exact match to AI Tools HUD) */}
      <div
        className={`relative w-28 h-28 sm:w-32 sm:h-32 flex items-center justify-center rounded-full transition-transform duration-300 ease-out group-hover:scale-[1.06] ${style.ringHoverShadow}`}
      >
        <svg
          viewBox="0 0 120 120"
          className="tk-motion absolute inset-0 w-full h-full"
          style={{ animation: 'tkGaugeSpin 24s linear infinite' }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`tkOuter-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={style.hex} />
              <stop offset="100%" stopColor={style.secondaryHex} stopOpacity="0.35" />
            </linearGradient>
          </defs>
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke={`url(#tkOuter-${gradId})`}
            strokeWidth="1.5"
            strokeDasharray="10 7 22 7"
            opacity="0.82"
          />
        </svg>

        <svg
          viewBox="0 0 120 120"
          className="tk-motion absolute inset-[7px] w-[calc(100%-14px)] h-[calc(100%-14px)]"
          style={{ animation: 'tkGaugeSpinReverse 32s linear infinite' }}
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

        <div
          className={`relative z-10 w-[82px] h-[82px] sm:w-[92px] sm:h-[92px] rounded-full bg-black/30 backdrop-blur-[2px] border ${style.border} ${style.coreHoverBg} flex items-center justify-center transition-colors duration-300 shadow-[inset_0_0_24px_rgba(0,0,0,0.65)]`}
        >
          <MickeyCoinIcon size="lg" showOuterRing={false} spinMode="coin" alt={tool.name} />
          <span
            className={`absolute -bottom-1 right-1 p-1.5 rounded-full bg-[#020408] border ${style.border} ${style.text} shadow-[0_0_10px_rgba(0,0,0,0.9)]`}
            aria-hidden="true"
          >
            <Icon size={12} />
          </span>
        </div>
      </div>

      {/* Tool Metadata */}
      <div className="space-y-1.5 w-full">
        <div className="flex items-center justify-center gap-2 text-[9px] font-bold uppercase tracking-[0.16em]">
          <span className={style.text}>{tool.badgeLabel}</span>
          <span className="text-slate-700" aria-hidden="true">·</span>
          <span className="text-[#00ff88]/90">{tool.liveLabel}</span>
        </div>
        <h3 className={`text-xs sm:text-sm font-bold ${style.text} tracking-[0.06em] group-hover:text-white transition-colors`}>
          {tool.name}
        </h3>
        <p className="text-[10.5px] text-zinc-300 leading-relaxed line-clamp-3">
          {tool.description}
        </p>
      </div>
    </button>
  );
};

export const ToolsKitHub: React.FC<ToolsKitHubProps> = ({ onCloseAll }) => {
  const [category, setCategory] = useState<'ALL' | ToolsKitCategory>('ALL');
  const [search, setSearch] = useState('');
  const [activeToolId, setActiveToolId] = useState<ToolsKitId | null>(null);
  const [renderedToolId, setRenderedToolId] = useState<ToolsKitId | null>(null);
  const [toolVisible, setToolVisible] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const closeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  const filteredTools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return TOOLSKIT_CATALOG.filter((tool) => {
      const catOk = category === 'ALL' || tool.category === category;
      if (!catOk) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.badgeLabel.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        String(tool.index).padStart(2, '0').includes(q)
      );
    });
  }, [category, search]);

  const openTool = useCallback((id: ToolsKitId) => {
    const meta = TOOLSKIT_CATALOG.find((t) => t.id === id);
    if (!meta) return;
    analytics.trackEvent('toolskit_run', {
      targetId: `toolskit:${meta.id}`,
      elementName: meta.name,
      pagePath: meta.routePath,
      metadata: { suite: 'toolskit', category: meta.category },
    });
    // Record to D1 usage_logs for authenticated users (covers all 50 API + local-engine modules)
    fetch('/api/toolskit/track', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ toolId: meta.id, category: meta.category }),
    }).catch(() => {});
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
    if (typeof window !== 'undefined' && window.location.pathname !== meta.routePath) {
      window.history.pushState({ helpView: 'toolskit', toolId: id }, '', meta.routePath);
    }
    setRenderedToolId(id);
    setActiveToolId(id);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setToolVisible(true);
      });
    });
  }, []);

  const backToToolsKit = useCallback((syncUrl = true) => {
    setActiveToolId(null);
    setToolVisible(false);
    if (syncUrl && typeof window !== 'undefined' && window.location.pathname !== '/toolskit') {
      window.history.replaceState({ helpView: 'toolskit' }, '', '/toolskit');
    }
    if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    closeTimerRef.current = window.setTimeout(() => {
      setRenderedToolId(null);
    }, 420);
  }, []);

  useEffect(() => {
    if (!activeToolId) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        backToToolsKit(true);
      }
    };
    window.addEventListener('keydown', handleKey, true);
    return () => window.removeEventListener('keydown', handleKey, true);
  }, [activeToolId, backToToolsKit]);

  useEffect(() => {
    const handlePop = () => {
      if (activeToolId) backToToolsKit(false);
    };
    window.addEventListener('popstate', handlePop);
    return () => window.removeEventListener('popstate', handlePop);
  }, [activeToolId, backToToolsKit]);

  const activeMeta = renderedToolId ? TOOLSKIT_CATALOG.find((t) => t.id === renderedToolId) || null : null;
  const activeStyle = activeMeta ? TOOL_ACCENT_STYLES[activeMeta.accent] : null;
  const ActiveIcon = activeMeta?.icon;

  return (
    <div className="space-y-6">
      <style>{`
        @keyframes tkGaugeSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes tkGaugeSpinReverse {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          .tk-motion { animation: none !important; }
        }
      `}</style>

      {/* Filter & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-4 rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10">
        <div className="flex flex-wrap items-center gap-1.5">
          {TOOLSKIT_CATEGORIES.map((cat) => {
            const count =
              cat === 'ALL'
                ? TOOLSKIT_CATALOG.length
                : TOOLSKIT_CATALOG.filter((t) => t.category === cat).length;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-[0.14em] border transition-colors whitespace-nowrap ${
                  category === cat
                    ? 'bg-cyan-950/40 border-cyan-400/55 text-cyan-300'
                    : 'bg-black/25 border-white/10 text-zinc-400 hover:text-white'
                }`}
              >
                {cat === 'ALL' ? `All (${count})` : `${cat} (${count})`}
              </button>
            );
          })}
        </div>

        <div className="relative w-full md:w-64">
          <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search 50 Tools Kit modules..."
            aria-label="Search Tools Kit modules"
            className="w-full bg-black/25 border border-white/15 rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none"
          />
        </div>
      </div>

      {/* Circular Rotating Gauge Grid */}
      {filteredTools.length === 0 ? (
        <div className="p-10 rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 text-center space-y-2">
          <p className="text-sm text-[#cbd5e1]">No Tools Kit modules match &ldquo;{search}&rdquo;.</p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategory('ALL');
            }}
            className="text-xs text-[#00f0ff] hover:underline"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredTools.map((tool, idx) => (
            <PanelCardReveal key={tool.id} index={idx} label={tool.name} accent={tool.accent} group="toolskit" className="h-full">
              <CircularToolsKitGauge tool={tool} onSelect={openTool} />
            </PanelCardReveal>
          ))}
        </div>
      )}

      {/* Full-Screen Individual Tool Panel — Slides smoothly Left → Right (-translate-x-full -> translate-x-0) */}
      {isMounted &&
        activeMeta &&
        activeStyle &&
        ActiveIcon &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeMeta.name}
            aria-hidden={!toolVisible}
            className={`fixed inset-0 z-[130] flex flex-col font-mono text-[#e2e8f0] bg-[#020408] transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
              toolVisible ? 'translate-x-0 pointer-events-auto' : '-translate-x-full pointer-events-none'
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

            {/* Tool Header with Back Arrow (←) to Tools Kit */}
            <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => backToToolsKit(true)}
                  className="inline-flex items-center gap-1.5 px-2.5 py-2 rounded-lg bg-white/[0.04] border border-white/15 text-zinc-300 hover:text-cyan-300 hover:border-cyan-400/50 transition-all shrink-0"
                  aria-label="Back to Tools Kit"
                  title="Back to Tools Kit"
                >
                  <ArrowLeft size={16} />
                  <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.14em]">
                    Tools Kit
                  </span>
                </button>

                <div
                  className={`relative p-2 rounded-lg border shrink-0 ${activeStyle.softBg} ${activeStyle.border} ${activeStyle.text}`}
                >
                  <ActiveIcon size={16} />
                </div>

                <div className="min-w-0">
                  <h2 className={`text-xs sm:text-sm font-bold ${activeStyle.text} uppercase tracking-[0.16em] truncate`}>
                    #{String(activeMeta.index).padStart(2, '0')} · {activeMeta.name}
                  </h2>
                  <p className="text-[10px] text-zinc-300 truncate hidden sm:block">
                    {activeMeta.description}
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
                      backToToolsKit(true);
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

            {/* Scrollable Tool Content */}
            <main className="relative z-10 flex-1 overflow-y-auto custom-scrollbar">
              <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-4">
                <p className="text-xs text-[#94a3b8] sm:hidden leading-relaxed">{activeMeta.description}</p>
                {renderToolsKitBody(activeMeta.id)}
              </div>
            </main>

            {/* Footer */}
            <footer className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-white/10 bg-black/35 backdrop-blur-sm shrink-0 text-[9.5px] text-zinc-400">
              <div className="flex items-center gap-2">
                <Activity size={11} className="text-[#00ff88]" />
                <span>
                  {activeMeta.badgeLabel} · {activeMeta.liveLabel}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span>My Mickey AI Tools Kit</span>
                <Zap size={11} className={activeStyle.text} />
              </div>
            </footer>
          </div>,
          document.body,
        )}
    </div>
  );
};

export default ToolsKitHub;
