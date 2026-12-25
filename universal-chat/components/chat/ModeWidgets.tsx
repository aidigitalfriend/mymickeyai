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
} from 'lucide-react';
import type { ResearchStage, SearchSource, GeneratedMedia } from '../../types';
import { generateCyberPreviewArt, labHash } from '../lab/labTypes';

// Generates a genuine playable neon WebM preview clip via Canvas captureStream + MediaRecorder.
// Falls back cleanly to null if the browser lacks MediaRecorder support.
export function synthesizePreviewVideoBlobUrl(prompt: string): Promise<string | null> {
  return new Promise((resolve) => {
    try {
      if (
        typeof document === 'undefined' ||
        typeof MediaRecorder === 'undefined'
      ) {
        resolve(null);
        return;
      }
      const canvas = document.createElement('canvas');
      canvas.width = 640;
      canvas.height = 360;
      const ctx = canvas.getContext('2d');
      if (!ctx || typeof canvas.captureStream !== 'function') {
        resolve(null);
        return;
      }

      const stream = canvas.captureStream(20);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : MediaRecorder.isTypeSupported('video/webm')
          ? 'video/webm'
          : '';
      if (!mimeType) {
        resolve(null);
        return;
      }

      const recorder = new MediaRecorder(stream, { mimeType });
      const chunks: BlobPart[] = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunks.push(ev.data);
      };
      recorder.onerror = () => resolve(null);
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType });
        resolve(URL.createObjectURL(blob));
      };

      const h = labHash(prompt || 'video');
      const hueA = 180 + (h % 90);
      const hueB = 270 + ((h >> 3) % 70);
      const label = (prompt || 'AI Video Preview').slice(0, 52);

      let frame = 0;
      const totalFrames = 32; // ~1.6s real playable looping clip
      recorder.start();

      const draw = () => {
        const t = frame / totalFrames;
        const grad = ctx.createLinearGradient(0, 0, 640, 360);
        grad.addColorStop(0, '#020408');
        grad.addColorStop(0.5, `hsl(${hueA}, 60%, 10%)`);
        grad.addColorStop(1, `hsl(${hueB}, 60%, 8%)`);
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, 640, 360);

        // Animated cyber horizon grid
        ctx.strokeStyle = `hsla(${hueA}, 100%, 60%, 0.22)`;
        ctx.lineWidth = 1;
        const shift = (t * 24) % 24;
        for (let y = 210 + shift; y < 360; y += 24) {
          ctx.beginPath();
          ctx.moveTo(0, y);
          ctx.lineTo(640, y);
          ctx.stroke();
        }
        for (let x = -6; x <= 6; x++) {
          ctx.beginPath();
          ctx.moveTo(320 + x * 24, 210);
          ctx.lineTo(320 + x * 110, 360);
          ctx.stroke();
        }

        // Orbiting glowing core ring
        const cx = 320 + Math.sin(t * Math.PI * 2) * 32;
        const cy = 148 + Math.cos(t * Math.PI * 2) * 10;
        const orb = ctx.createRadialGradient(cx, cy, 4, cx, cy, 110);
        orb.addColorStop(0, `hsla(${hueA}, 100%, 65%, 0.48)`);
        orb.addColorStop(1, 'transparent');
        ctx.fillStyle = orb;
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.fill();

        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(t * Math.PI * 2);
        ctx.strokeStyle = `hsla(${hueA}, 100%, 65%, 0.9)`;
        ctx.lineWidth = 2;
        ctx.setLineDash([16, 10]);
        ctx.beginPath();
        ctx.arc(0, 0, 56, 0, Math.PI * 2);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.strokeStyle = `hsla(${hueB}, 95%, 70%, 0.85)`;
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Bottom smoked caption strip
        ctx.fillStyle = 'rgba(2, 4, 8, 0.72)';
        ctx.fillRect(0, 304, 640, 56);
        ctx.fillStyle = '#00f0ff';
        ctx.font = 'bold 11px monospace';
        ctx.fillText('DEV_MOCK VIDEO PREVIEW  //  SET VIDEO_API_KEY FOR LIVE RENDER', 20, 326);
        ctx.fillStyle = '#e2e8f0';
        ctx.font = '13px monospace';
        ctx.fillText(label, 20, 346);

        frame++;
        if (frame < totalFrames) {
          window.setTimeout(draw, 50);
        } else {
          recorder.stop();
        }
      };
      draw();
    } catch {
      resolve(null);
    }
  });
}

export const DataModeBadge: React.FC<{ dataMode?: 'live' | 'preview'; provider?: string }> = ({
  dataMode,
  provider,
}) => {
  if (!dataMode) return null;
  if (dataMode === 'preview') {
    return (
      <span
        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#120c02] border border-[#ffaa00]/45 text-[#ffaa00] font-mono text-[8.5px] font-bold uppercase tracking-[0.14em]"
        title="Preview fallback — add API keys in Cloudflare Dashboard for live output"
      >
        <span className="w-1 h-1 rounded-full bg-[#ffaa00]" aria-hidden="true" />
        DEV_MOCK
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#03120c] border border-[#00ff88]/40 text-[#00ff88] font-mono text-[8.5px] font-bold uppercase tracking-[0.14em]">
      <span className="w-1 h-1 rounded-full bg-[#00ff88]" aria-hidden="true" />
      LIVE{provider ? ` · ${provider.toUpperCase()}` : ''}
    </span>
  );
};

export const ThinkingProcessAccordion: React.FC<{ steps: string[]; isStreaming?: boolean }> = ({
  steps,
  isStreaming,
}) => {
  const [expanded, setExpanded] = useState(Boolean(isStreaming));
  if (!steps || steps.length === 0) return null;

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
            ({steps.length} {steps.length === 1 ? 'step' : 'steps'})
          </span>
        </span>
        {isStreaming && <Loader2 size={12} className="text-[#ffaa00] animate-spin shrink-0" />}
      </button>

      {expanded && (
        <div className="px-3 pb-3 pt-1.5 border-t border-amber-400/15 space-y-1.5 font-mono text-[11px] text-[#cbd5e1]">
          {steps.map((step, i) => (
            <div key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="text-[#ffaa00]/80 tabular-nums shrink-0 text-[10px] mt-0.5">
                0{i + 1}
              </span>
              <span>{step}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const RESEARCH_STAGES: Array<{ id: ResearchStage; label: string }> = [
  { id: 'querying', label: 'Querying' },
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

  const activeIdx = stage === 'done' ? 3 : RESEARCH_STAGES.findIndex((s) => s.id === stage);

  return (
    <div className="mb-3 p-3 rounded-lg bg-[#0b0614]/95 border border-violet-400/35 space-y-2">
      <div className="flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
        <Layers size={12} className="animate-pulse" />
        <span>Deep Research Pipeline</span>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {RESEARCH_STAGES.map((st, idx) => {
          const done = idx < activeIdx || stage === 'done';
          const active = idx === activeIdx && stage !== 'done';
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
          return (
            <a
              key={`${safeHref}-${i}`}
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (onOpenPortal && safeHref !== '#') {
                  e.preventDefault();
                  onOpenPortal(safeHref);
                }
              }}
              className="group relative flex flex-col gap-1 p-2.5 rounded-lg bg-[#02060c]/95 border border-slate-800/90 hover:border-[#00f0ff]/50 transition-all text-left"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[9px] text-[#00f0ff] uppercase tracking-wider truncate">
                  [{i + 1}] {src.domain || 'source'}
                </span>
                <ExternalLink size={10} className="text-[#475569] group-hover:text-[#00f0ff] shrink-0" />
              </div>
              <p className="text-[11px] font-medium text-[#e2e8f0] group-hover:text-white line-clamp-1">
                {src.title}
              </p>
              {src.snippet && (
                <p className="text-[10px] text-[#64748b] line-clamp-2 leading-snug">
                  {src.snippet}
                </p>
              )}
            </a>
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
  dataMode?: 'live' | 'preview';
  onDownload: (url: string, filename: string) => void;
}> = ({ media, dataMode, onDownload }) => {
  const [copied, setCopied] = useState(false);
  const posterUrl = React.useMemo(
    () => (media.prompt ? generateCyberPreviewArt(media.prompt, 'Digital Art') : ''),
    [media.prompt]
  );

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
          <button
            type="button"
            onClick={() => onDownload(isPlayableUrl ? media.url : posterUrl, isPlayableUrl ? 'mickey-video.webm' : 'mickey-video-poster.png')}
            className="inline-flex items-center gap-1 px-2 py-1 text-[10px] font-mono text-[#00ff88] bg-[#03120c] border border-[#00ff88]/40 hover:border-[#00ff88] rounded-md transition-all"
            title="Download video"
          >
            <Download size={11} />
            <span>Download</span>
          </button>
        </div>
      </div>

      {isPlayableUrl ? (
        <video
          src={media.url}
          poster={posterUrl || undefined}
          controls
          autoPlay
          loop
          muted
          playsInline
          className="w-full max-w-[460px] h-auto block bg-black"
        />
      ) : (
        <div className="relative max-w-[460px]">
          {posterUrl && <img src={posterUrl} alt={media.alt || 'Video Preview'} className="w-full h-auto block" />}
          <div className="px-3 py-2 bg-[#020408]/90 text-[10px] font-mono text-[#ffaa00]">
            Animated preview frame ready — add VIDEO_API_KEY in Cloudflare env for live video streaming.
          </div>
        </div>
      )}
    </div>
  );
};
