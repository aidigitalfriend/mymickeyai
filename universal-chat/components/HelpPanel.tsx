import React, { useState, useRef, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  HelpCircle,
  Bug,
  Smartphone,
  Headphones,
  Wrench,
  Layers,
  FlaskConical,
  BarChart3,
  X,
  Activity,
  Zap,
  ChevronRight,
  Check,
} from 'lucide-react';
import {
  HelpOverlayShell,
  BugReportView,
  LiveSupportView,
  AiToolsView,
  ToolsKitView,
  AiLabView,
  StatsView,
  HELP_VIEW_META,
  type HelpViewId,
  type BugReportPayload,
} from './HelpCenterViews';
import { PanelCardReveal, usePanelCardReveals, type PanelRevealAccent } from './PanelCardReveal';

interface HelpPanelProps {
  isOpen: boolean;
  onClose: () => void;
  userEmail?: string;
  userId?: string;
}

const HelpPanel: React.FC<HelpPanelProps> = ({ isOpen, onClose, userEmail, userId }) => {
  const [activeView, setActiveView] = useState<HelpViewId | null>(null);
  const [renderedView, setRenderedView] = useState<HelpViewId | null>(null);
  const [overlayVisible, setOverlayVisible] = useState(false);

  // Preserved Bug Report state
  const [bugDescription, setBugDescription] = useState('');
  const [bugImages, setBugImages] = useState<File[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitStatus, setSubmitStatus] = useState<'idle' | 'MISSING_ENV' | 'UNAVAILABLE' | 'LIVE_API_ERROR'>('idle');
  const [missingEnvKeys, setMissingEnvKeys] = useState<string[]>([]);
  const [ticketRef, setTicketRef] = useState('');
  const [lastBugPayload, setLastBugPayload] = useState<BugReportPayload | null>(null);
  const [panelHealth, setPanelHealth] = useState<'CHECKING' | 'ONLINE' | 'NO_KEY' | 'OFFLINE'>('CHECKING');

  const [emailCopied, setEmailCopied] = useState(false);
  const previousUrlRef = useRef<string | null>(null);
  const closeTimerRef = useRef<number | null>(null);
  const [isMounted, setIsMounted] = useState(false);
  const menuListRef = useRef<HTMLDivElement | null>(null);
  usePanelCardReveals(menuListRef, [isOpen], isOpen);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    const controller = new AbortController();
    setPanelHealth('CHECKING');
    fetch('/api/health', { signal: controller.signal, cache: 'no-store' })
      .then(async (res) => {
        if (!active) return;
        if (!res.ok) {
          setPanelHealth('OFFLINE');
          return;
        }
        const data = (await res.json()) as {
          status?: string;
          ready?: boolean;
          tiers?: { standard?: boolean; pro?: boolean };
        };
        const hasAiKey = Boolean(data.ready || data.tiers?.standard || data.tiers?.pro);
        setPanelHealth(hasAiKey ? 'ONLINE' : 'NO_KEY');
      })
      .catch(() => {
        if (active) setPanelHealth('OFFLINE');
      });
    return () => {
      active = false;
      controller.abort();
    };
  }, [isOpen]);

  const restorePreviousUrl = useCallback(() => {
    if (typeof window === 'undefined' || previousUrlRef.current === null) return;
    const prev = previousUrlRef.current;
    previousUrlRef.current = null;
    if (window.location.pathname + window.location.search + window.location.hash !== prev) {
      window.history.replaceState(null, '', prev);
    }
  }, []);

  const closeOverlayView = useCallback(
    (restoreUrl = true) => {
      setActiveView(null);
      setOverlayVisible(false);
      if (restoreUrl) restorePreviousUrl();
      if (closeTimerRef.current) window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = window.setTimeout(() => {
        setRenderedView(null);
      }, 480);
    },
    [restorePreviousUrl]
  );

  const openView = useCallback((viewId: HelpViewId) => {
    if (closeTimerRef.current) {
      window.clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }

    if (typeof window !== 'undefined') {
      if (previousUrlRef.current === null) {
        previousUrlRef.current = window.location.pathname + window.location.search + window.location.hash;
      }
      const routePath = HELP_VIEW_META[viewId].routePath;
      if (window.location.pathname !== routePath) {
        window.history.pushState({ helpView: viewId }, '', routePath);
      }
    }

    setRenderedView(viewId);
    setActiveView(viewId);
    // Double rAF guarantees smooth slide-in transition from translate-x-full -> translate-x-0
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setOverlayVisible(true);
      });
    });
  }, []);

  // Automatically close any open full-screen view when HelpPanel closes (single-active-panel sync)
  useEffect(() => {
    if (!isOpen && (activeView || renderedView)) {
      closeOverlayView(true);
    }
  }, [isOpen, activeView, renderedView, closeOverlayView]);

  // Support deep-link opening of Tools Hub or AI Lab from /dashboard
  useEffect(() => {
    const handler = (event: Event) => {
      const view = (event as CustomEvent<{ view?: HelpViewId }>).detail?.view;
      if (view === 'tools' || view === 'toolskit' || view === 'lab') {
        openView(view);
      }
    };
    window.addEventListener('mickey:open-help-view', handler);
    return () => window.removeEventListener('mickey:open-help-view', handler);
  }, [openView]);

  // Handle browser Back button (popstate) cleanly inside the app
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (activeView === 'tools' && (e.state?.helpView === 'tools' || window.location.pathname === '/tools')) {
        return;
      }
      if (activeView === 'toolskit' && (e.state?.helpView === 'toolskit' || window.location.pathname === '/toolskit')) {
        return;
      }
      if (activeView === 'lab' && (e.state?.helpView === 'lab' || window.location.pathname === '/lab')) {
        return;
      }
      if (activeView) {
        closeOverlayView(false);
        previousUrlRef.current = null;
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeView, closeOverlayView]);

  // Handle Escape key on full-screen views
  useEffect(() => {
    if (!activeView) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeOverlayView(true);
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activeView, closeOverlayView]);

  const handleCloseAll = useCallback(() => {
    closeOverlayView(true);
    onClose();
  }, [closeOverlayView, onClose]);

  const menuItems: Array<{
    id: HelpViewId | 'apps';
    icon: React.ComponentType<{ size?: number; className?: string }>;
    label: string;
    description: string;
    color: string;
    comingSoon?: boolean;
    disabled?: boolean;
  }> = [
    {
      id: 'bug',
      icon: Bug,
      label: 'Report Bug',
      description: 'Found an issue? Send to support@mymickey.ai',
      color: 'red',
    },
    {
      id: 'apps',
      icon: Smartphone,
      label: 'Download Apps',
      description: 'Desktop & mobile builds in progress',
      color: 'cyan',
      comingSoon: true,
      disabled: true,
    },
    {
      id: 'support',
      icon: Headphones,
      label: 'Live Support',
      description: 'Open ticket & chat support console',
      color: 'green',
    },
    {
      id: 'tools',
      icon: Wrench,
      label: 'AI Tools',
      description: 'Explore workspace AI modules',
      color: 'purple',
    },
    {
      id: 'toolskit',
      icon: Layers,
      label: 'Tools Kit',
      description: '50-module cyber defense & audit suite',
      color: 'cyan',
    },
    {
      id: 'lab',
      icon: FlaskConical,
      label: 'AI Lab',
      description: 'Experimental beta feature toggles',
      color: 'amber',
    },
    {
      id: 'stats',
      icon: BarChart3,
      label: 'Stats',
      description: 'Analytics, uptime & API health',
      color: 'cyan',
    },
  ];

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files) {
      const newImages = Array.from(files).slice(0, 5 - bugImages.length); // Max 5 images
      setBugImages((prev) => [...prev, ...newImages]);
    }
    e.target.value = '';
  };

  const handleAddBugFiles = (files: File[]) => {
    setBugImages((prev) => {
      const remaining = 5 - prev.length;
      if (remaining <= 0) return prev;
      return [...prev, ...files.slice(0, remaining)];
    });
  };

  const removeImage = (index: number) => {
    setBugImages((prev) => prev.filter((_, i) => i !== index));
  };

  // Real submission routed to /api/support/bug-report (Cloudflare env bindings)
  const handleSubmitBug = async (payload: BugReportPayload) => {
    if (!payload.title.trim() || !payload.description.trim()) {
      setSubmitStatus('LIVE_API_ERROR');
      setSubmitError('Please fill in the required bug title and description.');
      setMissingEnvKeys([]);
      return;
    }

    setLastBugPayload(payload);
    setIsSubmitting(true);
    setSubmitError('');
    setSubmitStatus('idle');
    setMissingEnvKeys([]);

    try {
      const controller = new AbortController();
      const timer = window.setTimeout(() => controller.abort(), 12000);
      const res = await fetch('/api/support/bug-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        signal: controller.signal,
      });
      window.clearTimeout(timer);

      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        status?: string;
        ticketId?: string;
        error?: string;
        missingEnv?: string[];
      };

      if (res.ok && data.ticketId) {
        setTicketRef(data.ticketId);
        setSubmitSuccess(true);
        setBugDescription('');
        setBugImages([]);
        setLastBugPayload(null);
      } else if (data.status === 'MISSING_ENV' || res.status === 503) {
        setSubmitStatus('UNAVAILABLE');
        setMissingEnvKeys([]);
        setSubmitError('This feature is temporarily unavailable. Please try again shortly.');
      } else if (data.status === 'UNAVAILABLE' || res.status === 502) {
        setSubmitStatus('UNAVAILABLE');
        setSubmitError('Something went wrong while processing your request. Please try again in a moment.');
      } else {
        setSubmitStatus('UNAVAILABLE');
        setSubmitError('Something went wrong while processing your request. Please try again in a moment.');
      }
    } catch {
      setSubmitStatus('UNAVAILABLE');
      setSubmitError('Something went wrong while processing your request. Please try again in a moment.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopyEmail = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('support@mymickey.ai').catch(() => {});
    }
    setEmailCopied(true);
    window.setTimeout(() => setEmailCopied(false), 1800);
  };

  const getColorClasses = (color: string) => {
    const colors: Record<
      string,
      { bg: string; border: string; text: string; hover: string; corner: string; glow: string }
    > = {
      red: {
        bg: 'bg-[#140507] border-red-500/35',
        border: 'border-slate-800/90',
        text: 'text-red-400',
        corner: 'border-red-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-red-500/50 hover:bg-[#140507] hover:shadow-[0_0_14px_rgba(239,68,68,0.12)]',
      },
      cyan: {
        bg: 'bg-[#031018] border-[#00f0ff]/35',
        border: 'border-slate-800/90',
        text: 'text-[#00f0ff]',
        corner: 'border-[#00f0ff]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#00f0ff]/50 hover:bg-[#031018] hover:shadow-[0_0_14px_rgba(0,240,255,0.12)]',
      },
      green: {
        bg: 'bg-[#03120c] border-[#00ff88]/35',
        border: 'border-slate-800/90',
        text: 'text-[#00ff88]',
        corner: 'border-[#00ff88]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#00ff88]/50 hover:bg-[#03120c] hover:shadow-[0_0_14px_rgba(0,255,136,0.12)]',
      },
      purple: {
        bg: 'bg-[#0c0614] border-violet-400/35',
        border: 'border-slate-800/90',
        text: 'text-violet-300',
        corner: 'border-violet-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-violet-400/50 hover:bg-[#0c0614] hover:shadow-[0_0_14px_rgba(168,85,247,0.14)]',
      },
      amber: {
        bg: 'bg-[#120c02] border-[#ffaa00]/35',
        border: 'border-slate-800/90',
        text: 'text-[#ffaa00]',
        corner: 'border-[#ffaa00]/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-[#ffaa00]/50 hover:bg-[#120c02] hover:shadow-[0_0_14px_rgba(255,170,0,0.12)]',
      },
      pink: {
        bg: 'bg-[#140614] border-fuchsia-400/35',
        border: 'border-slate-800/90',
        text: 'text-fuchsia-300',
        corner: 'border-fuchsia-400/70',
        glow: 'shadow-[inset_0_1px_0_rgba(148,163,184,0.05)]',
        hover: 'hover:border-fuchsia-400/50 hover:bg-[#140614] hover:shadow-[0_0_14px_rgba(232,121,249,0.14)]',
      },
    };
    return colors[color] || colors.cyan;
  };

  const renderActiveOverlay = () => {
    if (!renderedView) return null;
    const meta = HELP_VIEW_META[renderedView];

    return (
      <HelpOverlayShell
        viewId={renderedView}
        title={meta.title}
        subtitle={meta.subtitle}
        routePath={meta.routePath}
        accentColor={meta.accentColor}
        icon={meta.icon}
        slideFrom={meta.slideFrom}
        isOpen={overlayVisible}
        onBack={() => closeOverlayView(true)}
        onCloseAll={handleCloseAll}
      >
        {renderedView === 'bug' && (
          <BugReportView
            userEmail={userEmail}
            userId={userId}
            bugDescription={bugDescription}
            setBugDescription={setBugDescription}
            bugImages={bugImages}
            onImageUpload={handleImageUpload}
            onAddFiles={handleAddBugFiles}
            onRemoveImage={removeImage}
            isSubmitting={isSubmitting}
            submitSuccess={submitSuccess}
            submitError={submitError}
            submitStatus={submitStatus}
            missingEnvKeys={missingEnvKeys}
            ticketRef={ticketRef}
            onSubmit={handleSubmitBug}
            onRetry={lastBugPayload ? () => handleSubmitBug(lastBugPayload) : undefined}
            onResetSuccess={() => {
              setSubmitSuccess(false);
              setTicketRef('');
              setSubmitError('');
              setSubmitStatus('idle');
              setMissingEnvKeys([]);
            }}
          />
        )}
        {renderedView === 'support' && <LiveSupportView userEmail={userEmail} />}
        {renderedView === 'tools' && <AiToolsView onCloseAll={handleCloseAll} />}
        {renderedView === 'toolskit' && <ToolsKitView onCloseAll={handleCloseAll} />}
        {renderedView === 'lab' && <AiLabView onCloseAll={handleCloseAll} />}
        {renderedView === 'stats' && <StatsView />}
      </HelpOverlayShell>
    );
  };

  return (
    <>
      <aside
        className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full w-[85%] sm:w-72 md:w-80 bg-[#020408] border-l border-slate-800/85 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[-20px_0_60px_rgba(0,0,0,0.75)] ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
        <style>{`
          @keyframes helpPanelScanline {
            0% { transform: translateY(-100%); }
            100% { transform: translateY(100vh); }
          }
          @keyframes helpPanelEq {
            0%, 100% { transform: scaleY(0.3); opacity: 0.6; }
            50% { transform: scaleY(1); opacity: 1; }
          }
          @media (prefers-reduced-motion: reduce) {
            .hp-motion { animation: none !important; transition: none !important; }
          }
        `}</style>

        {/* Deep Grid & Scanline Overlay */}
        <div
          className="absolute inset-0 pointer-events-none opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,240,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.035) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
          }}
          aria-hidden="true"
        />
        <div
          className="hp-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.04] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
          style={{ animation: 'helpPanelScanline 9s linear infinite' }}
          aria-hidden="true"
        />

        {/* TOP HEADER BAR */}
        <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-slate-800/85 bg-[#03060b]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative p-2 rounded-lg bg-[#0c0614] border border-violet-400/40 shadow-[inset_0_0_12px_rgba(168,85,247,0.12)] flex-shrink-0">
              <HelpCircle size={16} className="text-violet-300 animate-pulse" />
              <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]/80" />
              <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-violet-400/80" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[#e2e8f0] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
                HELP_CENTER
              </h2>
              <p className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
                API:{' '}
                <span
                  className={
                    panelHealth === 'ONLINE'
                      ? 'text-[#00ff88]'
                      : panelHealth === 'NO_KEY'
                        ? 'text-[#ffaa00]'
                        : panelHealth === 'OFFLINE'
                          ? 'text-red-400'
                          : 'text-[#00f0ff]'
                  }
                >
                  {panelHealth}
                </span>{' '}
                // HELP
              </p>
            </div>
          </div>
          <button
            onClick={handleCloseAll}
            aria-label="Close help panel"
            className="p-1.5 rounded-full bg-[#04080f] border border-slate-800/90 text-[#64748b] hover:text-red-400 hover:border-red-500/50 transition-all flex-shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* CONTENT — All In-App Full-Screen Slide-In Menu */}
        <div data-panel-scroller="true" className="relative z-10 flex-grow overflow-y-auto custom-scrollbar p-4">
          <div ref={menuListRef} className="space-y-3">
            {menuItems.map((item, idx) => {
              const colors = getColorClasses(item.color);
              const Icon = item.icon;
              const revealAccent: PanelRevealAccent =
                item.color === 'red' ? 'red' :
                item.color === 'green' ? 'emerald' :
                item.color === 'purple' ? 'violet' :
                item.color === 'amber' ? 'amber' :
                'cyan';

              if (item.disabled) {
                return (
                  <PanelCardReveal key={item.id} index={idx} accent={revealAccent} roundedClass="rounded-xl">
                  <button
                    type="button"
                    disabled
                    aria-disabled="true"
                    className="relative w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#04080f]/75 border border-slate-800/75 text-left overflow-hidden opacity-75 cursor-not-allowed"
                  >
                    <span className={`absolute top-0 left-0 w-1.5 h-1.5 border-t border-l pointer-events-none ${colors.corner} opacity-50`} />
                    <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r pointer-events-none ${colors.corner} opacity-50`} />
                    <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0 opacity-70`}>
                      <Icon size={18} className={colors.text} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[#94a3b8] tracking-wider uppercase truncate">
                          {item.label}
                        </span>
                        <span className="shrink-0 text-[7.5px] px-1.5 py-0.5 rounded-full bg-[#120c02] border border-[#ffaa00]/45 text-[#ffaa00] font-bold tracking-[0.16em] uppercase shadow-[0_0_8px_rgba(255,170,0,0.16)]">
                          Coming Soon
                        </span>
                      </div>
                      <p className="text-[10px] text-[#475569] mt-0.5 truncate">{item.description}</p>
                    </div>
                  </button>
                  </PanelCardReveal>
                );
              }

              return (
                <PanelCardReveal key={item.id} index={idx} accent={revealAccent} roundedClass="rounded-xl">
                <button
                  type="button"
                  onClick={() => openView(item.id as HelpViewId)}
                  className={`relative w-full flex items-center gap-3.5 p-3.5 rounded-xl bg-[#04080f] border ${colors.border} ${colors.glow} ${colors.hover} transition-all group text-left overflow-hidden`}
                >
                  <span
                    className="hp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                    aria-hidden="true"
                  />
                  <span className={`absolute top-0 left-0 w-1.5 h-1.5 border-t border-l pointer-events-none ${colors.corner}`} />
                  <span className={`absolute bottom-0 right-0 w-1.5 h-1.5 border-b border-r pointer-events-none ${colors.corner}`} />
                  <div className={`w-9 h-9 rounded-lg border ${colors.bg} flex items-center justify-center flex-shrink-0`}>
                    <Icon size={18} className={colors.text} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-1.5">
                      <span className="text-xs font-bold text-[#e2e8f0] tracking-wider uppercase truncate">
                        {item.label}
                      </span>
                      <ChevronRight
                        size={13}
                        className="text-[#475569] group-hover:text-[#00f0ff] group-hover:translate-x-0.5 transition-all flex-shrink-0"
                      />
                    </div>
                    <p className="text-[10px] text-[#64748b] mt-0.5 truncate">{item.description}</p>
                  </div>
                </button>
                </PanelCardReveal>
              );
            })}
          </div>
        </div>

        {/* BOTTOM STATUS FOOTER BAR */}
        <div className="relative z-10 px-4 py-3 border-t border-slate-800/85 bg-[#020408] space-y-2">
          <p className="text-[10px] text-[#64748b] text-center tracking-wider">
            Need help?{' '}
            <button
              type="button"
              onClick={handleCopyEmail}
              className="inline-flex items-center gap-1 text-[#00f0ff]/85 hover:text-[#00ff88] transition-colors"
              title="Copy support email"
            >
              {emailCopied ? (
                <>
                  <Check size={10} className="text-[#00ff88]" /> Copied
                </>
              ) : (
                'support@mymickey.ai'
              )}
            </button>
          </p>
          <div className="flex items-center justify-between pt-1.5 border-t border-slate-800/75">
            <div className="flex items-center gap-1.5 text-[8px] text-[#64748b] uppercase tracking-[0.2em]">
              <span
                className={`hp-motion w-1.5 h-1.5 rounded-full ${
                  panelHealth === 'ONLINE'
                    ? 'bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse'
                    : panelHealth === 'NO_KEY'
                      ? 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]'
                      : 'bg-red-500'
                }`}
                aria-hidden="true"
              />
              <Activity
                size={11}
                className={`hp-motion ${
                  panelHealth === 'ONLINE'
                    ? 'text-[#00ff88] animate-pulse'
                    : panelHealth === 'NO_KEY'
                      ? 'text-[#ffaa00]'
                      : 'text-red-400'
                }`}
              />
              <span
                className={
                  panelHealth === 'ONLINE'
                    ? 'text-[#00ff88]/85'
                    : panelHealth === 'NO_KEY'
                      ? 'text-[#ffaa00]/85'
                      : 'text-red-400/85'
                }
              >
                SYS: {panelHealth}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <div className="flex gap-[3px] items-end h-3">
                {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                  <span
                    key={i}
                    className="hp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                    style={{
                      height: `${Math.round(peak * 10)}px`,
                      animation: `helpPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
                      animationDelay: `${i * 80}ms`,
                    }}
                  />
                ))}
              </div>
              <Zap size={11} className="text-[#00f0ff]/80" />
            </div>
          </div>
        </div>
      </aside>

      {/* Portal full-screen slide-in overlay so it spans full viewport above transformed ancestors */}
      {isMounted && createPortal(renderActiveOverlay(), document.body)}
    </>
  );
};

export default HelpPanel;