import React from 'react';
import { Settings, Sliders, Cpu, RefreshCw, Zap, Activity } from 'lucide-react';
import { SettingsState } from '../types';
import { NEURAL_PRESETS } from '../constants';

interface SettingsPanelProps {
  settings: SettingsState;
  onChange: (settings: SettingsState) => void;
  onApplyPreset: (type: string) => void;
  onReset: () => void;
  isOpen: boolean;
}

const SettingsPanel: React.FC<SettingsPanelProps> = ({ settings, onChange, onApplyPreset, onReset, isOpen }) => {
  // Determine which preset is currently active (if any)
  const activePreset = Object.entries(NEURAL_PRESETS).find(
    ([, p]) => p.prompt === settings.customPrompt && p.temp === settings.temperature
  )?.[0];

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
              CORE: <span className="text-[#00ff88]">TUNABLE</span> // v2.4.9
            </p>
          </div>
        </div>
        <span className="inline-flex items-center gap-1.5 text-[9px] px-2 py-0.5 rounded-full bg-[#03120c] border border-[#00ff88]/35 text-[#00ff88] font-bold tracking-widest flex-shrink-0">
          <span
            className="sp-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse"
            aria-hidden="true"
          />
          LIVE
        </span>
      </div>

      {/* SCROLLABLE CONTENT */}
      <div className="relative z-10 flex-grow overflow-y-auto custom-scrollbar p-4 space-y-5 text-xs font-mono">
        {/* Runtime Status HUD Card */}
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

          <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
            <div className="flex items-center gap-2">
              <Cpu size={13} className="text-[#00f0ff] animate-pulse" />
              <h3 className="text-[#00f0ff] font-bold uppercase tracking-[0.2em] text-[9px]">Engine State</h3>
            </div>
            <span className="text-[8px] text-[#64748b] tracking-widest">SYS_OK</span>
          </div>

          <div className="grid grid-cols-2 gap-y-2 text-[9px]">
            <span className="text-[#64748b] uppercase tracking-wider">Status:</span>
            <span className="text-[#00ff88] font-bold flex items-center gap-1.5">
              <span className="sp-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse inline-block" />
              ACTIVE
            </span>
            <span className="text-[#64748b] uppercase tracking-wider">Context:</span>
            <span className="text-[#e2e8f0] font-bold">{(settings.maxTokens / 1024).toFixed(1)}k PKTS</span>
            <span className="text-[#64748b] uppercase tracking-wider">Volatility:</span>
            <span className="text-[#ffaa00] font-bold">{settings.temperature}</span>
            <span className="text-[#64748b] uppercase tracking-wider">Mode:</span>
            <span className="text-violet-300 font-bold truncate">{settings.workspaceMode}</span>
          </div>
        </div>

        {/* Persona / System Prompt */}
        <div className="space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-[#00ff88] font-bold uppercase text-[9px] tracking-[0.2em]">| System Directive</h3>
            <span className="text-[8px] px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/30 text-[#00ff88]/85">
              EDITABLE
            </span>
          </div>
          <div className="relative">
            <textarea
              value={settings.customPrompt}
              onChange={(e) => onChange({ ...settings, customPrompt: e.target.value })}
              rows={5}
              className="w-full bg-[#03060c] border border-slate-800/90 rounded-xl p-3 text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none focus:ring-1 focus:ring-[#00f0ff]/20 resize-none text-[10px] leading-relaxed transition-all"
              placeholder="Input system instructions..."
            />
          </div>
        </div>

        {/* Neural Presets */}
        <div className="space-y-2.5">
          <h3 className="text-[#ffaa00] font-bold uppercase text-[9px] tracking-[0.2em]">| Quick Presets</h3>
          <div className="grid grid-cols-2 gap-2">
            {Object.keys(NEURAL_PRESETS).map((t) => {
              const isActive = activePreset === t;
              return (
                <button
                  key={t}
                  onClick={() => onApplyPreset(t)}
                  className={`group relative text-[9px] uppercase p-2.5 rounded-lg border transition-all font-bold tracking-[0.16em] overflow-hidden active:scale-[0.98] ${
                    isActive
                      ? 'border-[#00f0ff]/60 bg-[#031018] text-[#00f0ff] shadow-[inset_0_0_16px_rgba(0,240,255,0.08)]'
                      : 'border-slate-800/90 bg-[#04080f] text-[#64748b] hover:border-[#00f0ff]/45 hover:bg-[#031018] hover:text-[#e2e8f0]'
                  }`}
                >
                  <span
                    className="sp-motion pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 skew-x-[-20deg] bg-gradient-to-r from-transparent via-cyan-400/10 to-transparent -translate-x-full group-hover:translate-x-[400%] transition-transform duration-700 ease-out"
                    aria-hidden="true"
                  />
                  {isActive && (
                    <span className="absolute top-0 left-0 w-1.5 h-1.5 border-t border-l border-[#00f0ff]" />
                  )}
                  {t}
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
              onChange={(e) => onChange({ ...settings, temperature: parseFloat(e.target.value) })}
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
              Each provider&apos;s native max is used automatically. If a response hits the limit, another provider continues seamlessly.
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
          onClick={onReset}
          className="w-full p-3 rounded-lg border border-red-500/40 bg-[#140507] hover:bg-[#1f070a] hover:border-red-400/70 hover:shadow-[0_0_16px_rgba(239,68,68,0.18)] text-red-400 text-[10px] font-bold uppercase tracking-[0.22em] transition-all flex items-center justify-center gap-2 group"
        >
          <RefreshCw size={13} className="group-hover:rotate-180 transition-transform duration-700" />
          Factory Wipe
        </button>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800/75">
          <div className="flex items-center gap-1.5 text-[8px] text-[#64748b] uppercase tracking-[0.2em]">
            <Activity size={11} className="text-[#00ff88] animate-pulse" />
            <span>CONFIG: SYNCED</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-[3px] items-end h-3">
              {[0.5, 0.9, 0.6, 1, 0.45, 0.8].map((peak, i) => (
                <span
                  key={i}
                  className="sp-motion w-[2px] rounded-sm bg-gradient-to-t from-cyan-600 to-[#00ff88]"
                  style={{
                    height: `${Math.round(peak * 10)}px`,
                    animation: `settingsPanelEq ${0.85 + (i % 3) * 0.2}s ease-in-out infinite`,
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
  );
};

export default SettingsPanel;