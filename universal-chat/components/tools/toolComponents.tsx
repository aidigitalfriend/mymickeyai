import React, { useState } from 'react';
import { Copy, Check, Download, AlertTriangle, RefreshCw, Loader2 } from 'lucide-react';
import { type ToolAccent, type ApiErrorStatus, TOOL_ACCENT_STYLES, downloadTextFile } from './toolTypes';

interface HudCardProps {
  accent?: ToolAccent;
  className?: string;
  children: React.ReactNode;
}

export const HudCard: React.FC<HudCardProps> = ({ accent = 'cyan', className = '', children }) => {
  const style = TOOL_ACCENT_STYLES[accent];
  return (
    <div
      className={`relative rounded-xl bg-[#04080f]/95 border border-slate-800/90 shadow-[0_16px_42px_rgba(0,0,0,0.72)] ${className}`}
    >
      <span className={`pointer-events-none absolute top-0 left-0 w-2.5 h-2.5 border-t border-l ${style.corner}`} />
      <span className={`pointer-events-none absolute top-0 right-0 w-2.5 h-2.5 border-t border-r border-slate-700/80`} />
      <span className={`pointer-events-none absolute bottom-0 left-0 w-2.5 h-2.5 border-b border-l border-slate-700/80`} />
      <span className={`pointer-events-none absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r ${style.corner}`} />
      {children}
    </div>
  );
};

interface CopyButtonProps {
  value: string;
  label?: string;
  className?: string;
  compact?: boolean;
}

export const CopyButton: React.FC<CopyButtonProps> = ({ value, label = 'Copy', className = '', compact = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all whitespace-nowrap shrink-0 ${
        compact ? 'px-2 py-1 text-[9.5px]' : 'px-2.5 py-1.5 text-[10px]'
      } ${className}`}
      aria-label={label}
      title={label}
    >
      {copied ? <Check size={compact ? 11 : 12} className="text-[#00ff88]" /> : <Copy size={compact ? 11 : 12} />}
      <span>{copied ? 'Copied' : label}</span>
    </button>
  );
};

interface DownloadButtonProps {
  filename: string;
  content: string;
  mime?: string;
  label?: string;
  className?: string;
}

export const DownloadButton: React.FC<DownloadButtonProps> = ({
  filename,
  content,
  mime = 'text/plain;charset=utf-8',
  label = 'Export',
  className = '',
}) => (
  <button
    type="button"
    onClick={() => downloadTextFile(filename, content, mime)}
    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45 transition-all whitespace-nowrap shrink-0 ${className}`}
  >
    <Download size={12} />
    <span>{label}</span>
  </button>
);

interface SourceNoticeProps {
  mode: 'live' | 'missing_env' | 'unavailable';
  label: string;
  detail?: string;
}

export const DataSourceStrip: React.FC<SourceNoticeProps> = ({ mode, label, detail }) => (
  <div
    className={`flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg border text-[10px] ${
      mode === 'live'
        ? 'bg-[#03120c]/75 border-[#00ff88]/30 text-[#00ff88]'
        : mode === 'unavailable'
          ? 'bg-[#140507]/75 border-red-500/30 text-red-400'
          : 'bg-[#120c02]/65 border-[#ffaa00]/30 text-[#ffaa00]'
    }`}
  >
    <div className="flex items-center gap-2 font-semibold">
      <span>{mode === 'live' ? 'LIVE' : mode === 'unavailable' ? 'UNAVAILABLE' : 'MISSING_ENV'}</span>
      <span className="text-slate-600">·</span>
      <span className="text-[#cbd5e1] font-normal">{label}</span>
    </div>
    {detail && <span className="text-[#94a3b8] text-[9.5px]">{detail}</span>}
  </div>
);

interface ApiErrorCardProps {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
  onRetry?: () => void;
  loading?: boolean;
  endpoint?: string;
}

export const ApiErrorCard: React.FC<ApiErrorCardProps> = ({
  status,
  message,
  missingEnv,
  onRetry,
  loading = false,
  endpoint,
}) => {
  const isMissing = status === 'MISSING_ENV';
  return (
    <div
      className={`rounded-xl border p-4 sm:p-5 space-y-3 bg-[#04080f]/95 ${
        isMissing ? 'border-[#ffaa00]/45' : 'border-red-500/45'
      }`}
      role="alert"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <AlertTriangle
            size={16}
            className={`shrink-0 mt-0.5 ${isMissing ? 'text-[#ffaa00]' : 'text-red-400'}`}
          />
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`text-[10px] font-bold uppercase tracking-[0.16em] ${
                  isMissing ? 'text-[#ffaa00]' : 'text-red-400'
                }`}
              >
                {status}
              </span>
              {endpoint && <span className="text-[9.5px] text-[#64748b]">{endpoint}</span>}
            </div>
            <p className="text-xs text-[#cbd5e1] leading-relaxed">{message}</p>
          </div>
        </div>
        {onRetry && (
          <button
            type="button"
            disabled={loading}
            onClick={onRetry}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#020408] border border-slate-700 text-[10px] font-bold uppercase tracking-wider text-[#e2e8f0] hover:border-[#00f0ff]/60 hover:text-[#00f0ff] disabled:opacity-50 transition-colors shrink-0"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            <span>Retry</span>
          </button>
        )}
      </div>
      {missingEnv && missingEnv.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-800/80 text-[10px]">
          <span className="text-[#64748b]">Required Cloudflare bindings:</span>
          {missingEnv.map((key) => (
            <code
              key={key}
              className="px-2 py-0.5 rounded bg-[#120c02] border border-[#ffaa00]/40 text-[#ffaa00]"
            >
              {key}
            </code>
          ))}
        </div>
      )}
    </div>
  );
};

interface RadialGaugeProps {
  value: number;
  max?: number;
  label: string;
  unit?: string;
  sublabel?: string;
  colorHex: string;
  size?: number;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  max = 100,
  label,
  unit = '',
  sublabel,
  colorHex,
  size = 152,
}) => {
  const gradId = React.useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(max, value));
  const pct = max > 0 ? clamped / max : 0;
  const r = 58;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center justify-center gap-2">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 140 140" className="w-full h-full -rotate-90" aria-hidden="true">
          <defs>
            <linearGradient id={`gauge-${gradId}`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={colorHex} stopOpacity="1" />
              <stop offset="100%" stopColor={colorHex} stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <circle cx="70" cy="70" r={r + 8} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth="1" strokeDasharray="3 5" />
          <circle cx="70" cy="70" r={r} fill="none" stroke="rgba(30,41,59,0.85)" strokeWidth="10" />
          <circle
            cx="70"
            cy="70"
            r={r}
            fill="none"
            stroke={`url(#gauge-${gradId})`}
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{
              transition: 'stroke-dashoffset 600ms cubic-bezier(0.16, 1, 0.3, 1)',
              filter: `drop-shadow(0 0 8px ${colorHex}66)`,
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-3xl font-bold tabular-nums tracking-tight" style={{ color: colorHex }}>
            {Number.isInteger(clamped) ? clamped : clamped.toFixed(1)}
          </span>
          {unit && <span className="text-[10px] text-[#94a3b8] uppercase tracking-wider">{unit}</span>}
          {sublabel && <span className="text-[9px] text-[#64748b] mt-0.5">{sublabel}</span>}
        </div>
      </div>
      <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1]">{label}</span>
    </div>
  );
};
