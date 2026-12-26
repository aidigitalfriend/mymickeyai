import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Download,
  Share2,
  Check,
  Loader2,
  Music2,
  Volume2,
  Clock,
  Wand2,
} from 'lucide-react';
import { labApiPost, downloadBlobOrUrl } from './labTypes';
import type { ApiErrorStatus } from '../tools/toolTypes';
import { HudCard, DataSourceStrip, ApiErrorCard } from '../tools/toolComponents';

interface LabFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. AI Image Playground (/lab/image-playground)
// ─────────────────────────────────────────────────────────────────────────────
const IMAGE_STYLES = [
  { id: 'Realistic', hint: 'Photoreal detail' },
  { id: 'Artistic', hint: 'Expressive brush' },
  { id: 'Anime', hint: 'Cel-shaded neon' },
  { id: 'Oil Painting', hint: 'Impasto canvas' },
  { id: 'Watercolor', hint: 'Soft pigment flow' },
  { id: 'Digital Art', hint: 'Cyber concept' },
  { id: '3D Render', hint: 'Octane lighting' },
  { id: 'Pixel Art', hint: 'Retro 16-bit grid' },
] as const;

const IMAGE_EXAMPLES = [
  'Cyberpunk Tokyo rooftop in rain with holographic koi fish',
  'Bioluminescent glass library floating inside a deep ocean trench',
  'Futuristic desert observatory beneath twin neon moons',
  'Isometric hacker workshop with glowing cyan circuit bonsai',
];

interface GeneratedArtItem {
  id: string;
  prompt: string;
  style: string;
  url: string;
  provider?: string;
  createdAt: string;
}

export const ImagePlaygroundLab: React.FC = () => {
  const [prompt, setPrompt] = useState(IMAGE_EXAMPLES[0]);
  const [style, setStyle] = useState<string>('Digital Art');
  const [loading, setLoading] = useState(false);
  const [shared, setShared] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [current, setCurrent] = useState<GeneratedArtItem | null>(null);
  const [history, setHistory] = useState<GeneratedArtItem[]>([]);

  const handleGenerate = async (overridePrompt?: string) => {
    const cleanPrompt = (overridePrompt ?? prompt).trim();
    if (!cleanPrompt) return;
    setPrompt(cleanPrompt);
    setApiError(null);
    setLoading(true);

    const resp = await labApiPost<{ imageUrl?: string; provider?: string }>('/api/lab/image-generation', {
      prompt: `${cleanPrompt} (style: ${style})`,
      style,
    });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.imageUrl) {
      setApiError({
        status: 'LIVE_API_ERROR',
        message: 'Live image endpoint responded without an image URL.',
      });
      setLoading(false);
      return;
    }

    const item: GeneratedArtItem = {
      id: `art-${Date.now()}`,
      prompt: cleanPrompt,
      style,
      url: resp.data.imageUrl,
      provider: resp.data.provider,
      createdAt: new Date().toTimeString().slice(0, 8),
    };
    setCurrent(item);
    setHistory((prev) => [item, ...prev].slice(0, 8));
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'OPENAI_API_KEY not configured on Cloudflare'
              : 'Image generation endpoint unavailable'
            : 'Live OpenAI image generation endpoint'
        }
        detail="/api/lab/image-generation"
      />

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/lab/image-generation"
          loading={loading}
          onRetry={() => handleGenerate()}
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5 items-start">
        <HudCard accent="violet" className="lg:col-span-2 p-5 space-y-4">
          <div className="space-y-2">
            <label htmlFor="img-prompt" className="text-[10px] font-bold uppercase tracking-[0.16em] text-fuchsia-300">
              Creative Prompt
            </label>
            <textarea
              id="img-prompt"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              rows={3}
              placeholder="Describe the scene, lighting, mood, and composition..."
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg p-3 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-fuchsia-400/60 focus:outline-none resize-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {IMAGE_EXAMPLES.map((ex, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setPrompt(ex)}
                  className="px-2 py-1 rounded bg-[#020408] border border-slate-800/90 text-[9.5px] text-[#94a3b8] hover:text-fuchsia-300 hover:border-fuchsia-400/45 transition-colors text-left truncate max-w-full"
                >
                  {ex.slice(0, 32)}…
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1]">
              Style Preset ({style})
            </div>
            <div className="grid grid-cols-2 gap-2">
              {IMAGE_STYLES.map((tile) => {
                const active = style === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => setStyle(tile.id)}
                    className={`p-2.5 rounded-lg border text-left transition-all ${
                      active
                        ? 'bg-[#140614] border-fuchsia-400/65 text-fuchsia-200 shadow-[0_0_16px_rgba(244,114,182,0.18)]'
                        : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#e2e8f0] hover:border-slate-700'
                    }`}
                  >
                    <div className="text-[11px] font-bold">{tile.id}</div>
                    <div className="text-[9.5px] text-[#64748b]">{tile.hint}</div>
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={() => handleGenerate()}
            className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#140614] border border-fuchsia-400/60 text-fuchsia-200 text-xs font-bold uppercase tracking-wider hover:border-fuchsia-300 hover:shadow-[0_0_22px_rgba(244,114,182,0.28)] transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Wand2 size={15} />}
            {loading ? 'Rendering Image...' : 'Generate Artwork'}
          </button>
        </HudCard>

        <HudCard accent="cyan" className="lg:col-span-3 p-5 space-y-4">
          <div className="relative aspect-[3/2] rounded-xl bg-[#020408] border border-slate-800/90 overflow-hidden flex items-center justify-center">
            {current ? (
              <img
                src={current.url}
                alt={current.prompt}
                className={`w-full h-full object-cover transition-opacity duration-300 ${loading ? 'opacity-30' : 'opacity-100'}`}
              />
            ) : !loading ? (
              <div className="text-center p-6 space-y-2.5">
                <Sparkles size={28} className="mx-auto text-fuchsia-300/60" />
                <p className="text-xs text-[#94a3b8]">
                  Enter a prompt and click Generate Artwork to call the live image model.
                </p>
              </div>
            ) : null}
            {loading && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-[#020408]/60 backdrop-blur-sm">
                <Loader2 size={28} className="animate-spin text-fuchsia-400" />
                <div className="text-xs font-bold uppercase tracking-[0.2em] text-fuchsia-200">
                  Generating live image...
                </div>
              </div>
            )}
          </div>

          {current && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-[#e2e8f0] truncate">{current.prompt}</div>
                <div className="text-[10px] text-[#94a3b8] mt-0.5">
                  {current.style}
                  {current.provider ? ` · ${current.provider}` : ''}
                  {` · ${current.createdAt}`}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => downloadBlobOrUrl(`mymickey-art-${Date.now()}.png`, current.url)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#03120c] border border-[#00ff88]/45 text-[#00ff88] text-[10px] font-bold uppercase tracking-wider hover:border-[#00ff88]"
                >
                  <Download size={13} /> Download
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) navigator.clipboard.writeText(current.prompt).catch(() => {});
                    setShared(true);
                    window.setTimeout(() => setShared(false), 1600);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800 text-[#94a3b8] text-[10px] font-bold uppercase tracking-wider hover:text-[#00f0ff] hover:border-[#00f0ff]/45"
                >
                  {shared ? <Check size={13} className="text-[#00ff88]" /> : <Share2 size={13} />}
                  {shared ? 'Copied' : 'Copy Prompt'}
                </button>
              </div>
            </div>
          )}
        </HudCard>
      </div>

      {history.length > 0 && (
        <HudCard accent="violet" className="p-4 space-y-3">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#e2e8f0]">
            <Clock size={13} className="text-violet-300" />
            Session Prompt History ({history.length})
          </div>
          <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar">
            {history.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setCurrent(item);
                  setPrompt(item.prompt);
                  setStyle(item.style);
                }}
                className="shrink-0 w-44 rounded-lg bg-[#020408] border border-slate-800/90 hover:border-fuchsia-400/55 overflow-hidden text-left transition-colors"
              >
                <img src={item.url} alt={item.prompt} className="w-full h-24 object-cover" />
                <div className="p-2">
                  <div className="text-[10px] text-[#e2e8f0] truncate">{item.prompt}</div>
                  <div className="text-[9px] text-fuchsia-300 mt-0.5">{item.style}</div>
                </div>
              </button>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 7. AI Music Generator (/lab/music-generation)
// ─────────────────────────────────────────────────────────────────────────────
const MUSIC_GENRES = ['Electronic', 'Rock', 'Jazz', 'Classical', 'Hip Hop', 'Ambient', 'Pop', 'Cinematic'] as const;
const MUSIC_MOODS = ['Energetic', 'Calm', 'Dark', 'Uplifting', 'Mysterious', 'Romantic'] as const;

interface TrackItem {
  title: string;
  prompt: string;
  genre: string;
  mood: string;
  durationSec: number;
  audioUrl: string;
}

export const MusicGeneratorLab: React.FC = () => {
  const [prompt, setPrompt] = useState('Midnight synthwave chase through glowing neon rain');
  const [genre, setGenre] = useState<string>('Electronic');
  const [mood, setMood] = useState<string>('Energetic');
  const [duration, setDuration] = useState<number>(30);
  const [loading, setLoading] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [apiError, setApiError] = useState<LabFailureState | null>(null);
  const [track, setTrack] = useState<TrackItem | null>(null);
  const prevUrlRef = useRef<string | null>(null);

  useEffect(() => {
    return () => {
      if (prevUrlRef.current && prevUrlRef.current.startsWith('blob:')) {
        URL.revokeObjectURL(prevUrlRef.current);
      }
    };
  }, []);

  const handleCompose = async () => {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) return;
    setApiError(null);
    setLoading(true);
    const resp = await labApiPost<{ audioUrl?: string; title?: string }>(
      '/api/lab/music-generation',
      { prompt: cleanPrompt, genre, mood, duration }
    );
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    if (!resp.data.audioUrl) {
      setApiError({
        status: 'LIVE_API_ERROR',
        message: 'Live music endpoint responded without an audio URL.',
      });
      setLoading(false);
      return;
    }

    if (prevUrlRef.current && prevUrlRef.current.startsWith('blob:')) {
      URL.revokeObjectURL(prevUrlRef.current);
    }
    prevUrlRef.current = resp.data.audioUrl;

    setTrack({
      title: resp.data.title || `${mood} ${genre} Track`,
      prompt: cleanPrompt,
      genre,
      mood,
      durationSec: duration,
      audioUrl: resp.data.audioUrl,
    });
    setIsPlaying(false);
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : track ? 'live' : 'missing_env'}
        label={
          track
            ? 'Live AI music composition active'
            : 'MUSIC_API_KEY required in Cloudflare env vars for live audio generation'
        }
        detail="/api/lab/music-generation"
      />

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/lab/music-generation"
          loading={loading}
          onRetry={handleCompose}
        />
      )}

      <HudCard accent="cyan" className="p-5 space-y-5">
        <div className="space-y-2">
          <label htmlFor="music-prompt" className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
            Soundtrack Prompt
          </label>
          <textarea
            id="music-prompt"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            rows={2}
            placeholder="Describe instruments, tempo, and vibe..."
            className="w-full bg-[#020408] border border-slate-800/90 rounded-lg p-3 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none resize-none"
          />
        </div>

        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1]">Genre</div>
          <div className="flex flex-wrap gap-2">
            {MUSIC_GENRES.map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGenre(g)}
                className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold border transition-all ${
                  genre === g
                    ? 'bg-[#031018] border-[#00f0ff]/65 text-[#00f0ff] shadow-[0_0_12px_rgba(0,240,255,0.18)]'
                    : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                {g}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1]">Mood</div>
          <div className="flex flex-wrap gap-2">
            {MUSIC_MOODS.map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMood(m)}
                className={`px-3 py-1.5 rounded-lg text-[10.5px] font-bold border transition-all ${
                  mood === m
                    ? 'bg-[#0c0614] border-violet-400/65 text-violet-300 shadow-[0_0_12px_rgba(167,139,250,0.18)]'
                    : 'bg-[#020408] border-slate-800/90 text-[#94a3b8] hover:text-[#e2e8f0]'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pt-2 border-t border-slate-800/80">
          <div className="flex-1 space-y-1.5">
            <div className="flex items-center justify-between text-[10.5px]">
              <span className="text-[#94a3b8]">Duration</span>
              <span className="text-[#00f0ff] font-bold tabular-nums">{duration}s</span>
            </div>
            <input
              type="range"
              min={15}
              max={60}
              step={5}
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
              className="w-full accent-[#00f0ff]"
            />
          </div>

          <button
            type="button"
            disabled={loading || !prompt.trim()}
            onClick={handleCompose}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-lg bg-[#031018] border border-[#00f0ff]/60 text-[#00f0ff] text-xs font-bold uppercase tracking-wider hover:border-[#00f0ff] hover:shadow-[0_0_20px_rgba(0,240,255,0.22)] disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={15} className="animate-spin" /> : <Music2 size={15} />}
            {loading ? 'Composing...' : 'Compose Track'}
          </button>
        </div>
      </HudCard>

      {track && (
        <HudCard accent="emerald" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/45 text-[#00ff88]">
                <Volume2 size={18} />
              </div>
              <div>
                <div className="text-sm font-bold text-[#e2e8f0]">{track.title}</div>
                <div className="text-[10px] text-[#94a3b8]">
                  {track.genre} · {track.mood} · {track.durationSec}s target
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => downloadBlobOrUrl(`mymickey-${track.genre.toLowerCase()}.wav`, track.audioUrl)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#03120c] border border-[#00ff88]/45 text-[#00ff88] text-[10px] font-bold uppercase tracking-wider hover:border-[#00ff88]"
            >
              <Download size={13} /> Download Audio
            </button>
          </div>

          <div className="flex items-end justify-center gap-1.5 h-16 px-4 py-3 rounded-lg bg-[#020408] border border-slate-800/90" aria-hidden="true">
            {Array.from({ length: 24 }, (_, i) => {
              const peak = 28 + ((i * 37) % 62);
              return (
                <span
                  key={i}
                  className="flex-1 max-w-[10px] rounded-t bg-gradient-to-t from-[#00f0ff] via-violet-400 to-[#00ff88] transition-all duration-300"
                  style={{
                    height: isPlaying ? `${peak}%` : '22%',
                    animation: isPlaying ? `labEqBounce ${0.55 + (i % 5) * 0.14}s ease-in-out infinite alternate` : 'none',
                    animationDelay: `${i * 45}ms`,
                  }}
                />
              );
            })}
          </div>

          <audio
            controls
            src={track.audioUrl}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onEnded={() => setIsPlaying(false)}
            className="w-full"
          />
          <style>{`
            @keyframes labEqBounce {
              from { transform: scaleY(0.3); opacity: 0.65; }
              to { transform: scaleY(1); opacity: 1; }
            }
          `}</style>
        </HudCard>
      )}
    </div>
  );
};
