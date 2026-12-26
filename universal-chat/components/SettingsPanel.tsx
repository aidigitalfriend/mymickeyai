import React, { useState, useEffect, useCallback, useRef } from 'react';
import { Settings, Sliders, Cpu, RefreshCw, Zap, Activity, Heart, Moon, Compass, Crown, Radio, Sparkles, AlertCircle, Lock, ShieldCheck } from 'lucide-react';
import { SettingsState, NeuralPresetConfig } from '../types';
import { PROVIDER_CONFIG } from '../constants';
import { AGENTS, getAgentConfig } from '../../src/agents';

interface PersonaPublicProfile {
  description: string;
  tone: string;
}

const PERSONA_PUBLIC_PROFILES: Record<string, PersonaPublicProfile> = {
  'comedy-king': {
    description: 'High-energy comedic storyteller blending sharp wit, playful callbacks, and theatrical punchlines.',
    tone: 'Theatrical Wit',
  },
  girlfriend: {
    description: 'Warm, affectionate conversational partner focused on attentive listening and playful chemistry.',
    tone: 'Warm & Affectionate',
  },
  lazy: {
    description: 'Ultra-concise, low-effort straight shooter delivering compressed answers with zero filler.',
    tone: 'Dry & Minimal',
  },
  'travel-buddy': {
    description: 'Upbeat trip planner for itineraries, hidden local gems, routes, and spontaneous adventures.',
    tone: 'Adventurous',
  },
  jockey: {
    description: 'Quick-witted banter specialist serving unfiltered humor, sharp roasts, and punchy takes.',
    tone: 'Playful Roast',
  },
  'emma-emotional': {
    description: 'Calm, empathetic companion offering grounded support and thoughtful emotional clarity.',
    tone: 'Empathetic',
  },
  'mrs-boss': {
    description: 'Decisive, high-standards strategist focused on crisp execution, accountability, and results.',
    tone: 'Executive Drive',
  },
};

const PERSONA_ICONS: Record<NeuralPresetConfig['icon'], React.ComponentType<{ size?: number; className?: string }>> = {
  heart: Heart,
  moon: Moon,
  compass: Compass,
  crown: Crown,
  radio: Radio,
  sparkles: Sparkles,
};

const PERSONA_ACCENT_STYLES: Record<
  NeuralPresetConfig['accentColor'],
  { active: string; idle: string; text: string; dot: string; corner: string; glow: string }
> = {
  pink: {
    active: 'border-fuchsia-400/70 bg-[#140614] text-fuchsia-200 shadow-[0_0_16px_rgba(244,114,182,0.18),inset_0_0_16px_rgba(244,114,182,0.08)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-fuchsia-400/45 hover:bg-[#100612] hover:text-fuchsia-200',
    text: 'text-fuchsia-300',
    dot: 'bg-fuchsia-400 shadow-[0_0_6px_#e879f9]',
    corner: 'border-fuchsia-400',
    glow: 'from-transparent via-fuchsia-400/12 to-transparent',
  },
  slate: {
    active: 'border-slate-400/65 bg-[#0b1018] text-slate-100 shadow-[0_0_14px_rgba(148,163,184,0.16),inset_0_0_14px_rgba(148,163,184,0.06)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-slate-500/50 hover:bg-[#090e16] hover:text-slate-200',
    text: 'text-slate-300',
    dot: 'bg-slate-300 shadow-[0_0_6px_#cbd5e1]',
    corner: 'border-slate-300',
    glow: 'from-transparent via-slate-300/10 to-transparent',
  },
  emerald: {
    active: 'border-[#00ff88]/70 bg-[#03120c] text-[#a7f3d0] shadow-[0_0_16px_rgba(0,255,136,0.18),inset_0_0_16px_rgba(0,255,136,0.08)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-[#00ff88]/45 hover:bg-[#03100b] hover:text-[#00ff88]',
    text: 'text-[#00ff88]',
    dot: 'bg-[#00ff88] shadow-[0_0_6px_#00ff88]',
    corner: 'border-[#00ff88]',
    glow: 'from-transparent via-[#00ff88]/12 to-transparent',
  },
  amber: {
    active: 'border-[#ffaa00]/70 bg-[#120c02] text-amber-200 shadow-[0_0_16px_rgba(255,170,0,0.18),inset_0_0_16px_rgba(255,170,0,0.08)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-[#ffaa00]/45 hover:bg-[#100a02] hover:text-[#ffaa00]',
    text: 'text-[#ffaa00]',
    dot: 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]',
    corner: 'border-[#ffaa00]',
    glow: 'from-transparent via-[#ffaa00]/12 to-transparent',
  },
  violet: {
    active: 'border-violet-400/70 bg-[#0c0614] text-violet-200 shadow-[0_0_16px_rgba(167,139,250,0.18),inset_0_0_16px_rgba(167,139,250,0.08)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-violet-400/45 hover:bg-[#0a0512] hover:text-violet-300',
    text: 'text-violet-300',
    dot: 'bg-violet-400 shadow-[0_0_6px_#a78bfa]',
    corner: 'border-violet-400',
    glow: 'from-transparent via-violet-400/12 to-transparent',
  },
  cyan: {
    active: 'border-[#00f0ff]/70 bg-[#031018] text-cyan-200 shadow-[0_0_16px_rgba(0,240,255,0.18),inset_0_0_16px_rgba(0,240,255,0.08)]',
    idle: 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-[#00f0ff]/45 hover:bg-[#030e16] hover:text-[#00f0ff]',
    text: 'text-[#00f0ff]',
    dot: 'bg-[#00f0ff] shadow-[0_0_6px_#00f0ff]',
    corner: 'border-[#00f0ff]',
    glow: 'from-transparent via-[#00f0ff]/12 to-transparent',
  },
};

type HealthState = {
  state: 'checking' | 'online' | 'no_key' | 'offline';
  openaiKey: boolean | null;
  geminiKey: boolean | null;
  latencyMs: number | null;
  error: string | null;
};

interface SettingsPanelProps {
  settings: SettingsState;
  onChange: (settings: SettingsState) => void;
  onApplyPreset: (type: string) => void;
  onReset: () => void;
  isOpen: boolean;
}

const ALLOWED_PROVIDERS = PROVIDER_CONFIG.filter(
  (p) => p.id === 'openai' || p.id === 'gemini'
);

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange, onApplyPreset, onReset, isOpen }) => {
  const [health, setHealth] = useState<HealthState>({
    state: 'checking',
    openaiKey: null,
    geminiKey: null,
    latencyMs: null,
    error: null,
  });
  const abortRef = useRef<AbortController | null>(null);

  const activeProviderId = settings.provider === 'gemini' ? 'gemini' : 'openai';
  const activeProvider = ALLOWED_PROVIDERS.find((p) => p.id === activeProviderId) || ALLOWED_PROVIDERS[0];
  const activeModelId = activeProvider.models.some((m) => m.id === settings.model)
    ? settings.model
    : activeProvider.defaultModel;

  // Determine which preset is currently active (preferring matching agentId + exact verbatim prompt)
  const activePreset =
    Object.entries(AGENTS).find(
      ([key, p]) => (p.id === settings.agentId || key === settings.agentId) && p.prompt === settings.customPrompt
    )?.[0] ??
    Object.entries(AGENTS).find(
      ([, p]) => p.prompt === settings.customPrompt
    )?.[0];

  // Built-in non-default personas are always locked in the UI so internal prompts never leak
  const lockedPersona =
    (settings.agentId && settings.agentId !== 'default' && settings.agentId !== 'ai-studio'
      ? getAgentConfig(settings.agentId)
      : undefined) ??
    (activePreset && activePreset !== 'default' ? getAgentConfig(activePreset) : undefined);

  const isDefaultPersona = !lockedPersona || lockedPersona.id === 'default';

  const probeHealth = useCallback(async () => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const timeoutId = window.setTimeout(() => controller.abort(), 5000);

    setHealth((prev) => ({ ...prev, state: 'checking', error: null }));
    const start = performance.now();

    try {
      const res = await fetch('/api/health', {
        method: 'GET',
        cache: 'no-store',
        signal: controller.signal,
      });
      const latencyMs = Math.max(1, Math.round(performance.now() - start));
      if (!res.ok) {
        setHealth({
          state: 'offline',
          openaiKey: null,
          geminiKey: null,
          latencyMs,
          error: 'UNAVAILABLE',
        });
        return;
      }
      const data = await res.json();
      const tiers = data?.tiers && typeof data.tiers === 'object' ? data.tiers : {};
      const openaiKey = typeof tiers.standard === 'boolean' ? tiers.standard : Boolean(data?.ready);
      const geminiKey = typeof tiers.pro === 'boolean' ? tiers.pro : Boolean(data?.ready);
      const selectedHasKey = activeProviderId === 'gemini' ? geminiKey : openaiKey;

      setHealth({
        state: selectedHasKey ? 'online' : 'no_key',
        openaiKey,
        geminiKey,
        latencyMs,
        error: null,
      });
    } catch (err) {
      const aborted = err instanceof DOMException && err.name === 'AbortError';
      if (aborted && controller.signal.aborted) {
        setHealth({
          state: 'offline',
          openaiKey: null,
          geminiKey: null,
          latencyMs: null,
          error: 'TIMEOUT',
        });
        return;
      }
      setHealth({
        state: 'offline',
        openaiKey: null,
        geminiKey: null,
        latencyMs: null,
        error: 'UNREACHABLE',
      });
    } finally {
      window.clearTimeout(timeoutId);
    }
  }, [activeProviderId]);

  useEffect(() => {
    if (!isOpen) return;
    probeHealth();
    return () => {
      abortRef.current?.abort();
    };
  }, [isOpen, probeHealth]);

  const handleProviderChange = (providerId: string) => {
    const nextProvider = ALLOWED_PROVIDERS.find((p) => p.id === providerId);
    if (!nextProvider) return;
    onChange({
      ...settings,
      provider: nextProvider.id,
      model: nextProvider.defaultModel,
    });
  };

  const handleModelChange = (modelId: string) => {
    if (!activeProvider.models.some((m) => m.id === modelId)) return;
    onChange({
      ...settings,
      provider: activeProvider.id,
      model: modelId,
    });
  };

  const handleTemperatureChange = (raw: string) => {
    const parsed = parseFloat(raw);
    const safeTemp = Number.isFinite(parsed) ? Math.min(2, Math.max(0, parsed)) : 0.7;
    onChange({ ...settings, temperature: safeTemp });
  };

  const statusMeta =
    health.state === 'online'
      ? {
          label: 'ONLINE',
          badgeClass: 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]',
          dotClass: 'bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse',
          textClass: 'text-[#00ff88]',
        }
      : health.state === 'no_key'
        ? {
            label: 'NO_KEY',
            badgeClass: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
            dotClass: 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]',
            textClass: 'text-[#ffaa00]',
          }
        : health.state === 'offline'
          ? {
              label: 'OFFLINE',
              badgeClass: 'bg-[#140507] border-red-500/45 text-red-400',
              dotClass: 'bg-red-400 shadow-[0_0_6px_#f87171]',
              textClass: 'text-red-400',
            }
          : {
              label: 'CHECKING',
              badgeClass: 'bg-[#031018] border-[#00f0ff]/35 text-[#00f0ff]',
              dotClass: 'bg-[#00f0ff] shadow-[0_0_6px_#00f0ff] animate-pulse',
              textClass: 'text-[#00f0ff]',
            };

  const formatKeyStatus = (value: boolean | null) => {
    if (value === true) return { label: 'ON', cls: 'text-[#00ff88]' };
    if (value === false) return { label: 'NO_KEY', cls: 'text-[#ffaa00]' };
    return { label: 'OFFLINE', cls: 'text-[#64748b]' };
  };

  const openAiStatus = formatKeyStatus(health.openaiKey);
  const geminiStatus = formatKeyStatus(health.geminiKey);

  return (
    <aside
      className={`workspace-panel workspace-panel--right absolute top-0 right-0 h-full w-[85%] sm:w-72 md:w-80 bg-[#020408] backdrop-blur-xl border-l border-slate-800/85 transition-transform duration-500 ease-out z-[55] flex flex-col font-mono text-[#e2e8f0] overflow-hidden shadow-[-20px_0_70px_rgba(0,0,0,0.92)] ${
        isOpen ? 'translate-x-0' : 'translate-x-full'
      }`}
    >
      {/* Inline Keyframes for Cyberpunk Scanline & Equalizer */}
      <style>{`
        @keyframes settingsPanelScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @keyframes settingsPanelEq {
          0%, 100% { transform: scaleY(0.3); opacity: 0.55; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes settingsLightSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.78; }
          82% { opacity: 0.78; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        .sp-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          background: #00f0ff;
          border: 2px solid #020408;
          box-shadow: 0 0 8px rgba(0, 240, 255, 0.55);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .sp-slider:hover::-webkit-slider-thumb,
        .sp-slider:focus::-webkit-slider-thumb,
        .sp-slider:active::-webkit-slider-thumb {
          transform: scale(1.16);
          box-shadow: 0 0 12px rgba(0, 240, 255, 0.8), 0 0 5px rgba(0, 255, 136, 0.5);
        }
        .sp-slider::-moz-range-thumb {
          width: 14px;
          height: 14px;
          border-radius: 9999px;
          background: #00f0ff;
          border: 2px solid #020408;
          box-shadow: 0 0 8px rgba(0, 240, 255, 0.55);
          transition: transform 0.15s ease, box-shadow 0.15s ease;
        }
        .sp-slider:hover::-moz-range-thumb,
        .sp-slider:focus::-moz-range-thumb,
        .sp-slider:active::-moz-range-thumb {
          transform: scale(1.16);
          box-shadow: 0 0 12px rgba(0, 240, 255, 0.8), 0 0 5px rgba(0, 255, 136, 0.5);
        }
        @media (prefers-reduced-motion: reduce) {
          .sp-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Deep Grid & Subtle Scanline Overlay */}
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
        className="sp-motion absolute left-0 right-0 h-16 pointer-events-none opacity-[0.035] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
        style={{ animation: 'settingsPanelScanline 9s linear infinite' }}
        aria-hidden="true"
      />

      {/* TOP HEADER BAR */}
      <div className="relative z-10 flex items-center justify-between px-4 py-3.5 border-b border-slate-800/85 bg-[#03060b]/95 backdrop-blur-md overflow-hidden">
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden"
          aria-hidden="true"
        >
          <span
            className="sp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/75 to-transparent"
            style={{ animation: 'settingsLightSweep 4.8s ease-in-out infinite' }}
          />
        </div>
        <div className="flex items-center gap-3 min-w-0">
          <div className="relative p-2 rounded-lg bg-[#031018] border border-[#00f0ff]/40 shadow-[0_0_10px_rgba(0,240,255,0.16)] flex-shrink-0">
            <Settings size={16} className="text-[#00f0ff] animate-spin" style={{ animationDuration: '12s' }} />
            <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]" />
            <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00ff88]" />
          </div>
          <div className="min-w-0">
            <h2 className="text-[#00f0ff] font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate">
              NEURAL_CONFIG
            </h2>
            <p className="text-[8px] text-[#64748b] uppercase tracking-[0.22em] mt-0.5">
              ENGINE: <span className={statusMeta.textClass}>{activeProviderId === 'gemini' ? 'MICKEY PRO' : 'MICKEY AI'}</span>
            </p>
          </div>
        </div>
        <span className={`inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full border font-bold tracking-widest flex-shrink-0 ${statusMeta.badgeClass}`}>
          <span
            className={`sp-motion w-1.5 h-1.5 rounded-full ${statusMeta.dotClass}`}
            aria-hidden="true"
          />
          {statusMeta.label}
        </span>
      </div>

      {/* SCROLLABLE CONTENT */}
      <div className="relative z-10 flex-grow overflow-y-auto custom-scrollbar p-4 space-y-5 text-xs font-mono">
        {/* Runtime Status HUD Card (real /api/health probe) */}
        <div className="relative p-4 bg-[#04080f] border border-slate-800/90 rounded-xl shadow-[inset_0_1px_0_rgba(148,163,184,0.06)] space-y-3 overflow-hidden">
          <div
            className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] overflow-hidden"
            aria-hidden="true"
          >
            <span
              className="sp-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00ff88]/70 to-transparent"
              style={{ animation: 'settingsLightSweep 5.2s ease-in-out 1.2s infinite' }}
            />
          </div>
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/60 pointer-events-none" />
          <span className="absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]/60 pointer-events-none" />

          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2 gap-2">
            <div className="flex items-center gap-2">
              <Cpu size={13} className="text-[#00f0ff]" />
              <h3 className="text-[#00f0ff] font-bold uppercase tracking-[0.2em] text-[9px]">Engine State</h3>
            </div>
            <button
              type="button"
              onClick={probeHealth}
              disabled={health.state === 'checking'}
              className="inline-flex items-center gap-1 text-[8px] px-1.5 py-0.5 rounded bg-[#03060c] border border-slate-800 hover:border-[#00f0ff]/45 text-[#94a3b8] hover:text-[#00f0ff] tracking-widest transition-all disabled:opacity-50"
              title="Refresh /api/health status"
            >
              <RefreshCw size={9} className={health.state === 'checking' ? 'animate-spin' : ''} />
              RETRY
            </button>
          </div>

          <div className="grid grid-cols-2 gap-y-2 text-[9px]">
            <span className="text-[#64748b] uppercase tracking-wider">Health:</span>
            <span className={`font-bold flex items-center gap-1.5 ${statusMeta.textClass}`}>
              <span className={`sp-motion w-1.5 h-1.5 rounded-full inline-block ${statusMeta.dotClass}`} />
              {statusMeta.label}
              {health.latencyMs !== null && (
                <span className="text-[#64748b] font-normal tabular-nums">{health.latencyMs}ms</span>
              )}
            </span>
            <span className="text-[#64748b] uppercase tracking-wider">Standard:</span>
            <span className={`font-bold ${openAiStatus.cls}`}>{openAiStatus.label}</span>
            <span className="text-[#64748b] uppercase tracking-wider">Pro:</span>
            <span className={`font-bold ${geminiStatus.cls}`}>{geminiStatus.label}</span>
            <span className="text-[#64748b] uppercase tracking-wider">Context:</span>
            <span className="text-[#e2e8f0] font-bold">{(settings.maxTokens / 1024).toFixed(1)}k PKTS</span>
            <span className="text-[#64748b] uppercase tracking-wider">Volatility:</span>
            <span className="text-[#ffaa00] font-bold tabular-nums">{settings.temperature}</span>
            <span className="text-[#64748b] uppercase tracking-wider">Mode:</span>
            <span className="text-violet-300 font-bold truncate">{settings.workspaceMode}</span>
          </div>

          {health.state === 'offline' && health.error && (
            <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80 text-[8.5px] text-red-400">
              <AlertCircle size={11} className="shrink-0" />
              <span>Service check is temporarily unavailable.</span>
            </div>
          )}
          {health.state === 'no_key' && (
            <div className="flex items-center gap-1.5 pt-2 border-t border-slate-800/80 text-[8.5px] text-[#ffaa00]">
              <AlertCircle size={11} className="shrink-0" />
              <span>Selected tier is temporarily unavailable. Please try again shortly.</span>
            </div>
          )}
        </div>

        {/* Engine Tier Selector */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[#00f0ff] font-bold uppercase text-[9px] tracking-[0.2em]">| Mickey AI Engine</h3>
            <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#031018] border border-[#00f0ff]/30 text-[#00f0ff]/90 uppercase tracking-widest">
              2 TIERS
            </span>
          </div>
          <div className="grid grid-cols-2 gap-2">
            {ALLOWED_PROVIDERS.map((provider) => {
              const selected = activeProviderId === provider.id;
              const pKey = provider.id === 'gemini' ? geminiStatus : openAiStatus;
              return (
                <button
                  key={provider.id}
                  type="button"
                  onClick={() => handleProviderChange(provider.id)}
                  aria-pressed={selected}
                  className={`relative flex flex-col items-start gap-1 p-2.5 rounded-xl border text-left transition-all ${
                    selected
                      ? 'border-[#00f0ff]/70 bg-[#031018] text-cyan-100 shadow-[0_0_14px_rgba(0,240,255,0.16)]'
                      : 'border-slate-800/90 bg-[#04080f] text-[#94a3b8] hover:border-[#00f0ff]/40 hover:text-[#e2e8f0]'
                  }`}
                >
                  {selected && (
                    <>
                      <span className="pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]" aria-hidden="true" />
                      <span className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r border-[#00ff88]" aria-hidden="true" />
                    </>
                  )}
                  <div className="w-full flex items-center justify-between gap-1">
                    <span className="text-[10px] font-bold uppercase tracking-[0.12em]">
                      {provider.id === 'gemini' ? 'Pro' : 'Standard'}
                    </span>
                    <span className={`text-[7.5px] font-bold tracking-[0.12em] ${pKey.cls}`}>
                      {pKey.label}
                    </span>
                  </div>
                  <span className="text-[8px] text-[#64748b] truncate w-full">
                    {provider.models[0]?.name || provider.name}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="relative">
            <label htmlFor="sp-model-select" className="sr-only">Select Model</label>
            <select
              id="sp-model-select"
              value={activeModelId}
              onChange={(e) => handleModelChange(e.target.value)}
              className="w-full bg-[#03060c] border border-slate-800/90 rounded-lg px-3 py-2 text-[10px] text-[#e2e8f0] focus:border-[#00f0ff]/60 focus:outline-none focus:ring-1 focus:ring-[#00f0ff]/20 transition-all"
            >
              {activeProvider.models.map((m) => (
                <option key={m.id} value={m.id} className="bg-[#020408] text-[#e2e8f0]">
                  {m.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Persona / System Directive — Editable for DEFAULT, Locked Profile Card for built-in personas */}
        <div className="space-y-2">
          <div className="flex justify-between items-center gap-2">
            <h3 className="text-[#00ff88] font-bold uppercase text-[9px] tracking-[0.2em]">| System Directive</h3>
            {isDefaultPersona ? (
              <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/30 text-[#00ff88]/85">
                EDITABLE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-[8px] px-1.5 py-0.5 rounded bg-[#0c0a14] border border-slate-700/90 text-slate-300 tracking-[0.14em]">
                <Lock size={9} className="text-[#ffaa00]" />
                LOCKED
              </span>
            )}
          </div>

          {isDefaultPersona ? (
            <div className="relative">
              <textarea
                value={settings.customPrompt}
                onChange={(e) => onChange({ ...settings, customPrompt: e.target.value })}
                rows={5}
                className="w-full bg-[#03060c] border border-slate-800/90 rounded-xl p-3 text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none focus:ring-1 focus:ring-[#00f0ff]/20 resize-none text-[10px] leading-relaxed transition-all"
                placeholder="Input system instructions..."
              />
            </div>
          ) : (() => {
            const persona = lockedPersona!;
            const PersonaIcon = PERSONA_ICONS[persona.icon];
            const accent = PERSONA_ACCENT_STYLES[persona.accentColor];
            const publicProfile = PERSONA_PUBLIC_PROFILES[persona.id] ?? {
              description: persona.tagline,
              tone: persona.badgeLabel,
            };
            return (
              <div className="relative min-h-[116px] rounded-xl bg-[#03060c]/95 backdrop-blur-md border border-slate-800/90 p-3.5 space-y-2.5 shadow-[inset_0_1px_0_rgba(148,163,184,0.06)] overflow-hidden">
                <span className={`pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l ${accent.corner}`} aria-hidden="true" />
                <span className={`pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r ${accent.corner}`} aria-hidden="true" />

                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={`p-1.5 rounded-lg border bg-[#04080f] shrink-0 ${accent.active}`}>
                      <PersonaIcon size={13} className={accent.text} />
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#e2f1ff] truncate">
                      {persona.label}
                    </span>
                  </div>
                  <span className={`shrink-0 text-[7.5px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 rounded border bg-[#04080f] border-slate-800 ${accent.text}`}>
                    {persona.badgeLabel}
                  </span>
                </div>

                <p className="text-[9.5px] text-[#94a3b8] leading-relaxed line-clamp-2">
                  {publicProfile.description}
                </p>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-800/90 bg-[#040a14] text-[8px] uppercase tracking-[0.12em] text-cyan-300">
                    Tone: {publicProfile.tone}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-slate-800/90 bg-[#040a14] text-[8px] uppercase tracking-[0.12em] text-amber-300 tabular-nums">
                    Temp: {settings.temperature}
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-500/30 bg-[#03120c] text-[8px] uppercase tracking-[0.12em] text-emerald-300">
                    <ShieldCheck size={9} />
                    Character Locked
                  </span>
                </div>
              </div>
            );
          })()}
        </div>

        {/* Agent Persona Modes (Quick Presets loaded from src/agents/) */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[#ffaa00] font-bold uppercase text-[9px] tracking-[0.2em]">| Persona Modes</h3>
            {(() => {
              const current = activePreset ? getAgentConfig(activePreset) : null;
              const style = current ? PERSONA_ACCENT_STYLES[current.accentColor] : null;
              return (
                <span className={`inline-flex items-center gap-1.5 text-[8px] font-bold uppercase tracking-[0.14em] px-1.5 py-0.5 rounded bg-[#03060c] border border-slate-800/90 ${style ? style.text : 'text-[#64748b]'}`}>
                  <span className={`sp-motion w-1.5 h-1.5 rounded-full ${style ? `${style.dot} animate-pulse` : 'bg-slate-600'}`} aria-hidden="true" />
                  {current ? current.label : 'Custom'}
                </span>
              );
            })()}
          </div>
          <div className="grid grid-cols-2 gap-2">
            {Object.entries(AGENTS).map(([key, preset]) => {
              const isActive = activePreset === key;
              const Icon = PERSONA_ICONS[preset.icon];
              const accent = PERSONA_ACCENT_STYLES[preset.accentColor];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => onApplyPreset(key)}
                  aria-pressed={isActive}
                  title={preset.tagline}
                  className={`group relative flex flex-col items-start text-left gap-1.5 p-2.5 rounded-xl border transition-all overflow-hidden active:scale-[0.98] ${
                    isActive ? accent.active : accent.idle
                  }`}
                >
                  <span
                    className={`sp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r ${accent.glow} -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out`}
                    aria-hidden="true"
                  />
                  {isActive && (
                    <>
                      <span className={`pointer-events-none absolute top-0 left-0 w-2 h-2 border-t border-l ${accent.corner}`} aria-hidden="true" />
                      <span className={`pointer-events-none absolute bottom-0 right-0 w-2 h-2 border-b border-r ${accent.corner}`} aria-hidden="true" />
                    </>
                  )}
                  <div className="w-full flex items-center justify-between gap-1">
                    <Icon size={13} className={isActive ? accent.text : 'text-[#64748b] group-hover:text-current'} />
                    <span className={`text-[7.5px] font-bold tracking-[0.14em] uppercase ${isActive ? accent.text : 'text-[#475569]'}`}>
                      {preset.badgeLabel}
                    </span>
                  </div>
                  <div className="w-full min-w-0">
                    <div className="text-[10px] font-bold uppercase tracking-[0.12em] truncate">
                      {preset.label}
                    </div>
                    <div className="text-[8px] text-[#64748b] leading-tight line-clamp-1 mt-0.5">
                      {preset.tagline}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Precision Sliders */}
        <div className="space-y-4 pt-1">
          <div className="relative p-3.5 rounded-xl bg-[#04080f] border border-slate-800/90 space-y-3">
            <div className="flex justify-between items-center">
              <label className="text-[#e2e8f0]/85 uppercase text-[9px] tracking-[0.2em] flex items-center gap-2">
                <Sliders size={11} className="text-[#ffaa00]" /> Volatility
              </label>
              <span className="text-[#ffaa00] font-bold tabular-nums">
                {settings.temperature}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="2"
              step="0.1"
              value={settings.temperature}
              onChange={(e) => handleTemperatureChange(e.target.value)}
              className="sp-slider w-full accent-[#00f0ff] h-1.5 bg-gradient-to-r from-slate-800 via-cyan-950 to-amber-900/60 rounded-lg appearance-none cursor-pointer transition-shadow hover:shadow-[0_0_8px_rgba(0,240,255,0.25)] focus:outline-none focus:shadow-[0_0_10px_rgba(0,240,255,0.35)]"
            />
            <div className="flex justify-between text-[8px] text-[#64748b] tracking-widest">
              <span>0.0 PRECISE</span>
              <span>1.0 BALANCED</span>
              <span>2.0 CREATIVE</span>
            </div>
          </div>

          <div className="relative p-3.5 rounded-xl bg-[#04080f] border border-slate-800/90 space-y-2">
            <div className="flex justify-between items-center">
              <label className="text-[#e2e8f0]/85 uppercase text-[9px] tracking-[0.2em] flex items-center gap-2">
                <Zap size={11} className="text-[#00ff88]" /> Output Limit
              </label>
              <span className="text-[#00ff88] font-bold text-[9px] tracking-widest px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/30">
                AUTO
              </span>
            </div>
            <p className="text-[9px] text-[#64748b] leading-relaxed">
              Uses the active engine&apos;s native maximum output limit automatically.
            </p>
          </div>
        </div>

        {/* Agent Name / Protocol ID */}
        <div className="space-y-2 pt-3 border-t border-slate-800/80">
          <label className="text-violet-300/90 uppercase text-[9px] font-bold tracking-[0.2em] block">
            | Agent Name
          </label>
          <input
            type="text"
            value={settings.agentName}
            onChange={(e) => onChange({ ...settings, agentName: e.target.value })}
            className="w-full bg-[#03060c] border border-slate-800/90 rounded-lg p-2.5 text-[#e2e8f0] focus:border-violet-400/60 focus:ring-1 focus:ring-violet-400/20 outline-none text-[10px] uppercase font-bold tracking-[0.18em] transition-all"
          />
        </div>
      </div>

      {/* BOTTOM ACTION + STATUS FOOTER */}
      <div className="relative z-10 p-4 border-t border-slate-800/85 bg-[#020408] space-y-3">
        <button
          type="button"
          onClick={onReset}
          className="w-full p-3 rounded-lg border border-red-500/40 bg-[#140507] hover:bg-[#1f070a] hover:border-red-400/70 hover:shadow-[0_0_16px_rgba(239,68,68,0.18)] text-red-400 text-[10px] font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 group"
        >
          <RefreshCw size={13} className="group-hover:rotate-180 transition-transform duration-700" />
          Reset to Default
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/75">
          <div className="flex items-center gap-1.5 text-[8px] text-[#64748b] uppercase tracking-[0.2em]">
            <Activity size={11} className={statusMeta.textClass} />
            <span>EDGE: {statusMeta.label}</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="sp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: health.state === 'online' ? `settingsPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite` : 'none',
                    animationDelay: `${i * 80}ms`,
                    opacity: health.state === 'online' ? 1 : 0.35,
                  }}
                />
              ))}
            </div>
            <Zap size={11} className="text-[#00f0ff]/80" />
          </div>
        </div>
      </div>
    </aside>
  );
};

export default SettingsPanel;