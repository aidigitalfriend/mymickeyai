import React, { useState } from 'react';
import {
  Brain,
  ChevronRight,
  Globe,
  ExternalLink,
  Download,
  Copy,
  Check,
  Sparkles,
  Video,
  Search,
  Layers,
  Loader2,
  Wrench,
  ShieldAlert,
  HelpCircle,
} from 'lucide-react';
import type { ResearchStage, SearchSource, GeneratedMedia, AgentToolEvent, AgentInteractivePrompt } from '../../types';

export const DataModeBadge: React.FC<{ dataMode?: 'live' | 'preview' | 'missing_env' | 'unavailable'; provider?: string }> = ({
  dataMode,
}) => {
  if (!dataMode) return null;
  if (dataMode === 'missing_env' || dataMode === 'preview') {
    return (
      <span
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#120c02] border border-[#ffaa00]/45 text-[#ffaa00] font-mono text-[8.5px] font-bold uppercase tracking-[0.14em]"
        title="This feature is temporarily unavailable"
      >
        <span className="w-1 h-1 rounded-full bg-[#ffaa00]" aria-hidden="true" />
        STANDBY
      </span>
    );
  }
  if (dataMode === 'unavailable') {
    return (
      <span
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#140507] border border-red-500/45 text-red-400 font-mono text-[8.5px] font-bold uppercase tracking-[0.14em]"
        title="This feature is temporarily unavailable"
      >
        <span className="w-1 h-1 rounded-full bg-red-400" aria-hidden="true" />
        UNAVAILABLE
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] font-mono text-[8.5px] font-bold uppercase tracking-[0.14em]">
      <span className="w-1 h-1 rounded-full bg-[#00ff88]" aria-hidden="true" />
      MICKEY AI
    </span>
  );
};

export const ThinkingProcessAccordion: React.FC<{
  steps?: string[];
  reasoningTrace?: string;
  isStreaming?: boolean;
  hasReasoning?: boolean;
  note?: string;
}> = ({
  steps,
  reasoningTrace,
  isStreaming,
  hasReasoning,
  note,
}) => {
  const [expanded, setExpanded] = useState(Boolean(isStreaming));
  const hasSteps = Boolean(steps && steps.length > 0);
  const hasTrace = Boolean(reasoningTrace && reasoningTrace.trim().length > 0);
  const showEmptyNote = !isStreaming && !hasSteps && !hasTrace && hasReasoning === false;

  if (!isStreaming && !hasSteps && !hasTrace && !showEmptyNote) return null;

  const badgeText = hasTrace
    ? `${reasoningTrace!.length.toLocaleString()} chars`
    : hasSteps
      ? `${steps!.length} ${steps!.length === 1 ? 'step' : 'steps'}`
      : isStreaming
        ? 'reasoning...'
        : 'no trace';

  return (
    <div className="mb-3 rounded-lg border border-amber-400/30 bg-[#090602]/95 overflow-hidden">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        className="w-full flex items-center justify-between gap-2 px-3 py-2 text-left hover:bg-[#120c02]/80 transition-colors"
        aria-expanded={expanded}
      >
        <span className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffaa00]">
          <ChevronRight
            size={13}
            className={`transition-transform duration-200 ${expanded ? 'rotate-90' : ''}`}
          />
          <Brain size={13} className={isStreaming ? 'animate-pulse' : ''} />
          <span>Thinking Process</span>
          <span className="text-[#94a3b8] font-normal normal-case tracking-normal">
            ({badgeText})
          </span>
        </span>
        {isStreaming && <Loader2 size={12} className="text-[#ffaa00] animate-spin shrink-0" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-2 border-t border-amber-400/15 space-y-2 font-mono text-[11px] text-[#cbd5e1]">
          {hasTrace && (
            <pre className="whitespace-pre-wrap break-words font-mono text-[11px] leading-relaxed text-[#e2e8f0]/90 max-h-64 overflow-y-auto pr-1">
              {reasoningTrace}
            </pre>
          )}
          {hasSteps && (
            <div className="space-y-1.5">
              {steps!.map((step, i) => (
                <div key={i} className="flex items-start gap-2 leading-relaxed">
                  <span className="text-[#ffaa00]/80 tabular-nums shrink-0 text-[10px] mt-0.5">
                    0{i + 1}
                  </span>
                  <span>{step}</span>
                </div>
              ))}
            </div>
          )}
          {showEmptyNote && (
            <p className="text-[10.5px] text-[#94a3b8] italic">
              {note || 'No reasoning trace available'}
            </p>
          )}
          {isStreaming && !hasTrace && !hasSteps && (
            <p className="text-[10.5px] text-[#ffaa00]/80">
              Thinking through your request...
            </p>
          )}
        </div>
      )}
    </div>
  );
};

const RESEARCH_STAGES: Array<{ id: ResearchStage; label: string }> = [
  { id: 'planning', label: 'Planning' },
  { id: 'searching', label: 'Searching' },
  { id: 'analyzing', label: 'Analyzing' },
  { id: 'synthesizing', label: 'Synthesizing' },
];

export const ResearchProgressCard: React.FC<{
  mode: 'web-search' | 'deep-search';
  stage?: ResearchStage;
  isStreaming?: boolean;
}> = ({ mode, stage, isStreaming }) => {
  if (!stage || (stage === 'done' && !isStreaming)) return null;
  if (mode === 'web-search') {
    return (
      <div className="mb-3 flex items-center gap-2.5 px-3 py-2 rounded-lg bg-[#031018]/90 border border-[#00f0ff]/35 font-mono text-[10.5px] text-[#00f0ff]">
        <Search size={13} className="animate-pulse shrink-0" />
        <span className="uppercase tracking-[0.14em] font-bold">Searching live web sources...</span>
      </div>
    );
  }

  const normalizedStage: ResearchStage = stage === 'querying' ? 'searching' : stage;
  const activeIdx = normalizedStage === 'done'
    ? RESEARCH_STAGES.length
    : RESEARCH_STAGES.findIndex((s) => s.id === normalizedStage);

  return (
    <div className="mb-3 p-3 rounded-lg bg-[#0b0614]/95 border border-violet-400/35 space-y-2">
      <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
        <Layers size={12} className="animate-pulse" />
        <span>Deep Research Pipeline</span>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {RESEARCH_STAGES.map((st, idx) => {
          const done = idx < activeIdx || normalizedStage === 'done';
          const active = idx === activeIdx && normalizedStage !== 'done';
          return (
            <div
              key={st.id}
              className={`px-2 py-1.5 rounded border text-center font-mono text-[9.5px] uppercase tracking-[0.12em] transition-all ${
                done
                  ? 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]'
                  : active
                    ? 'bg-[#160b24] border-violet-400/70 text-violet-200 shadow-[0_0_12px_rgba(167,139,250,0.22)]'
                    : 'bg-[#020408] border-slate-800/85 text-[#475569]'
              }`}
            >
              {st.label}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const SourceCitationCards: React.FC<{ sources: SearchSource[]; onOpenPortal?: (url: string) => void }> = ({
  sources,
  onOpenPortal,
}) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 pt-3 border-t border-slate-800/80 space-y-2">
      <div className="flex items-center gap-1.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-[#64748b]">
        <Globe size={11} className="text-[#00f0ff]" />
        <span>Sources ({sources.length})</span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {sources.map((src, i) => {
          const safeHref = /^https?:\/\//i.test(src.url) ? src.url : '#';
          const sourceTag = src.source ? src.source.toUpperCase() : null;
          return (
            <div
              key={`${safeHref}-${i}`}
              className="group relative flex flex-col gap-1 p-2.5 rounded-lg bg-[#02060c]/95 border border-slate-800/90 hover:border-[#00f0ff]/50 transition-all text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] text-[#00f0ff] uppercase tracking-wider truncate">
                  [{i + 1}] {src.domain || 'source'}
                </span>
                <div className="flex items-center gap-1.5 shrink-0">
                  {sourceTag && (
                    <span className="font-mono text-[8px] px-1 py-0.5 rounded bg-[#031018] border border-slate-700/80 text-[#94a3b8] uppercase tracking-wider">
                      {sourceTag}
                    </span>
                  )}
                  {onOpenPortal && safeHref !== '#' && (
                    <button
                      type="button"
                      onClick={() => onOpenPortal(safeHref)}
                      className="font-mono text-[8px] px-1.5 py-0.5 rounded bg-[#031018] border border-[#00f0ff]/35 text-[#00f0ff] hover:bg-[#062030] uppercase tracking-wider transition-colors"
                      title="Open in Portal"
                    >
                      Portal
                    </button>
                  )}
                </div>
              </div>
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="flex flex-col gap-1 focus:outline-none"
              >
                <div className="flex items-start justify-between gap-1.5">
                  <p className="text-[11px] font-medium text-[#e2e8f0] group-hover:text-white line-clamp-1">
                    {src.title}
                  </p>
                  <ExternalLink size={10} className="text-[#475569] group-hover:text-[#00f0ff] shrink-0 mt-0.5" />
                </div>
                {src.snippet && (
                  <p className="text-[10px] text-[#64748b] line-clamp-2 leading-snug">
                    {src.snippet}
                  </p>
                )}
              </a>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MediaScannerCard: React.FC<{
  kind: 'image' | 'video';
  progress?: number;
  label?: string;
}> = ({ kind, progress = 35, label }) => {
  const isVideo = kind === 'video';
  const clamped = Math.max(8, Math.min(100, progress));

  return (
    <div
      className={`mb-3 relative overflow-hidden rounded-xl border p-4 space-y-3 bg-[#02050c] ${
        isVideo ? 'border-rose-400/40' : 'border-fuchsia-400/40'
      }`}
    >
      <span
        className={`pointer-events-none absolute top-0 left-0 h-2 w-2 border-t border-l ${
          isVideo ? 'border-rose-400' : 'border-fuchsia-400'
        }`}
        aria-hidden="true"
      />
      <span
        className={`pointer-events-none absolute bottom-0 right-0 h-2 w-2 border-b border-r ${
          isVideo ? 'border-rose-400' : 'border-fuchsia-400'
        }`}
        aria-hidden="true"
      />
      <div className="flex items-center justify-between gap-2">
        <span
          className={`flex items-center gap-2 font-mono text-[10.5px] font-bold uppercase tracking-[0.15em] ${
            isVideo ? 'text-rose-300' : 'text-fuchsia-300'
          }`}
        >
          {isVideo ? <Video size={14} className="animate-pulse" /> : <Sparkles size={14} className="animate-pulse" />}
          <span>{label || (isVideo ? 'Rendering video preview...' : 'Scanning image latents...')}</span>
        </span>
        <span className="font-mono text-[10px] tabular-nums text-[#94a3b8]">{clamped}%</span>
      </div>
      <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-300 ${
            isVideo
              ? 'bg-gradient-to-r from-rose-500 to-amber-400 shadow-[0_0_12px_rgba(244,63,94,0.45)]'
              : 'bg-gradient-to-r from-fuchsia-500 to-[#00f0ff] shadow-[0_0_12px_rgba(232,121,249,0.45)]'
          }`}
          style={{ width: `${clamped}%` }}
        />
      </div>
    </div>
  );
};

export const GeneratedVideoCard: React.FC<{
  media: GeneratedMedia;
  dataMode?: 'live' | 'preview' | 'missing_env' | 'unavailable';
  onDownload: (url: string, filename: string) => void;
}> = ({ media, dataMode, onDownload }) => {
  const [copied, setCopied] = useState(false);

  const isPlayableUrl =
    media.url.startsWith('blob:') ||
    media.url.startsWith('data:video/') ||
    /^https?:\/\//i.test(media.url);

  const handleCopyPrompt = () => {
    if (!media.prompt) return;
    navigator.clipboard?.writeText(media.prompt).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className="relative my-3 rounded-xl overflow-hidden bg-[#03060c] border border-rose-400/35 shadow-[0_12px_32px_rgba(0,0,0,0.85)]">
      <div className="flex items-center justify-between px-3 py-2 bg-[#020408] border-b border-slate-800/85 gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <Video size={13} className="text-rose-400 shrink-0" />
          <span className="text-[11px] font-mono tracking-wide text-[#e2e8f0] truncate">
            AI_GENERATED_VIDEO
          </span>
          <DataModeBadge dataMode={dataMode} />
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {media.prompt && (
            <button
              type="button"
              onClick={handleCopyPrompt}
              className="p-1.5 text-[#64748b] hover:text-[#00f0ff] hover:bg-[#031018] border border-transparent hover:border-[#00f0ff]/35 rounded-md transition-all"
              title="Copy prompt"
            >
              {copied ? <Check size={12} className="text-[#00ff88]" /> : <Copy size={12} />}
            </button>
          )}
          {isPlayableUrl && (
            <button
              type="button"
              onClick={() => onDownload(media.url, 'mickey-video.mp4')}
              className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-[#00ff88] bg-[#03120c] border border-[#00ff88]/40 hover:border-[#00ff88] rounded-md transition-all"
              title="Download video"
            >
              <Download size={11} />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>

      {isPlayableUrl ? (
        <video
          src={media.url}
          controls
          autoPlay
          loop
          muted
          playsInline
          className="w-full max-w-[460px] h-auto block bg-black"
        />
      ) : (
        <div className="px-4 py-5 bg-[#020408]/95 font-mono text-[11px] text-[#ffaa00] flex items-center gap-2.5">
          <Video size={14} className="shrink-0 opacity-80" />
          <span>
            Video generation is temporarily unavailable. Please try again shortly.
          </span>
        </div>
      )}
    </div>
  );
};

export const ToolEventPills: React.FC<{ events: AgentToolEvent[] }> = ({ events }) => {
  if (!events || events.length === 0) return null;

  return (
    <div className="mb-3 flex flex-wrap gap-1.5">
      {events.map((evt, idx) => {
        const isLive = evt.status === 'LIVE';
        const isMissing = evt.status === 'MISSING_ENV';
        const toneClasses = isLive
          ? 'bg-[#03120c] border-[#00ff88]/35 text-[#00ff88]'
          : isMissing
            ? 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]'
            : 'bg-[#140507] border-red-500/40 text-red-300';
        const dotColor = isLive ? 'bg-[#00ff88]' : isMissing ? 'bg-[#ffaa00]' : 'bg-red-400';
        const statusLabel = isLive ? 'DONE' : isMissing || evt.status === 'UNAVAILABLE' ? 'UNAVAILABLE' : 'INVALID';

        return (
          <div
            key={`${evt.name}-${idx}`}
            className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-md border font-mono text-[9.5px] tracking-wide ${toneClasses}`}
            title={isLive ? evt.summary : 'Temporarily unavailable'}
          >
            <Wrench size={10} className="shrink-0 opacity-85" />
            <span className="font-bold uppercase">{evt.name}</span>
            <span className="opacity-50">·</span>
            <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dotColor}`} aria-hidden="true" />
            <span className="uppercase font-semibold">{statusLabel}</span>
          </div>
        );
      })}
    </div>
  );
};

export const AgentPromptCard: React.FC<{
  prompt: AgentInteractivePrompt;
  onSelectOption: (choice: string) => void;
}> = ({ prompt, onSelectOption }) => {
  const [selected, setSelected] = useState<string | null>(prompt.resolvedChoice || null);
  const isApproval = prompt.kind === 'approval';

  const handleChoose = (opt: string) => {
    if (selected) return;
    setSelected(opt);
    onSelectOption(opt);
  };

  return (
    <div
      className={`mt-3 rounded-xl border p-3.5 space-y-2.5 bg-[#03070e]/95 backdrop-blur-md ${
        isApproval ? 'border-amber-400/45' : 'border-cyan-400/40'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div
          className={`flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.18em] ${
            isApproval ? 'text-amber-300' : 'text-cyan-300'
          }`}
        >
          {isApproval ? <ShieldAlert size={13} /> : <HelpCircle size={13} />}
          <span>{prompt.title}</span>
        </div>
        {selected && (
          <span className="font-mono text-[9px] uppercase tracking-[0.16em] px-2 py-0.5 rounded border border-emerald-400/40 bg-[#03120c] text-emerald-300">
            Selected: {selected}
          </span>
        )}
      </div>

      <p className="text-xs font-semibold text-[#e2f1ff] leading-relaxed">
        {prompt.prompt}
      </p>

      {prompt.detail && prompt.detail !== prompt.prompt && (
        <p className="text-[11px] text-[#94a3b8] leading-relaxed">
          {prompt.detail}
        </p>
      )}

      {prompt.impact && (
        <p className="font-mono text-[10px] text-amber-200/85 bg-[#120c02]/85 border border-amber-400/25 rounded-md px-2.5 py-1.5">
          Impact: {prompt.impact}
        </p>
      )}

      {prompt.options.length > 0 && (
        <div className="flex flex-wrap gap-2 pt-1">
          {prompt.options.map((opt) => {
            const lower = opt.toLowerCase();
            const isApproveBtn = isApproval && (lower === 'approve' || lower.startsWith('confirm') || lower === 'yes');
            const isCancelBtn = isApproval && (lower === 'cancel' || lower === 'deny' || lower === 'no');
            const isPicked = selected === opt;
            return (
              <button
                key={opt}
                type="button"
                disabled={Boolean(selected)}
                onClick={() => handleChoose(opt)}
                className={`px-3 py-1.5 rounded-lg border font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-colors disabled:cursor-default ${
                  isPicked
                    ? 'border-emerald-400/65 bg-[#031a12] text-emerald-300'
                    : selected
                      ? 'border-slate-800/70 bg-[#02050a] text-slate-600 opacity-60'
                      : isApproveBtn
                        ? 'border-emerald-400/55 bg-[#03150e] text-emerald-300 hover:border-emerald-300 hover:text-white'
                        : isCancelBtn
                          ? 'border-red-500/45 bg-[#140507] text-red-300 hover:border-red-400 hover:text-white'
                          : 'border-cyan-400/45 bg-[#031018] text-cyan-200 hover:border-cyan-300 hover:text-white'
                }`}
              >
                {opt}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
