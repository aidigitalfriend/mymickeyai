import type React from 'react';
import {
  Sparkles,
  Compass,
  Scale,
  MoonStar,
  HeartPulse,
  Swords,
  Music2,
} from 'lucide-react';

export type LabId =
  | 'image-playground'
  | 'future-prediction'
  | 'debate-arena'
  | 'dream-analysis'
  | 'emotion-visualizer'
  | 'battle-arena'
  | 'music-generation';

export type LabCategory = 'CREATIVE' | 'ARENA' | 'ORACLE' | 'MIND';
export type LabAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'pink';

export interface LabMeta {
  id: LabId;
  name: string;
  category: LabCategory;
  accent: LabAccent;
  routePath: string;
  apiEndpoint: string;
  activeUsers: string;
  teaser: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

export const LAB_CATALOG: LabMeta[] = [
  {
    id: 'image-playground',
    name: 'AI Image Playground',
    category: 'CREATIVE',
    accent: 'pink',
    routePath: '/lab/image-playground',
    apiEndpoint: '/api/lab/image-generation',
    activeUsers: '142 live',
    teaser: 'Turn wild ideas into neon art — pick a style, dial the vibe, and watch magic render.',
    icon: Sparkles,
  },
  {
    id: 'future-prediction',
    name: 'Future Predictor',
    category: 'ORACLE',
    accent: 'cyan',
    routePath: '/lab/future-prediction',
    apiEndpoint: '/api/lab/future-prediction',
    activeUsers: '98 live',
    teaser: 'Crystal-ball telemetry — forecast tech, market, and world trends across 6 months to 10 years.',
    icon: Compass,
  },
  {
    id: 'debate-arena',
    name: 'AI Debate Arena',
    category: 'ARENA',
    accent: 'amber',
    routePath: '/lab/debate-arena',
    apiEndpoint: '/api/lab/debate-arena',
    activeUsers: '214 live',
    teaser: 'Two rival AIs clash live on any topic — read the arguments, pick a side, and cast your vote.',
    icon: Scale,
  },
  {
    id: 'dream-analysis',
    name: 'Dream Interpreter',
    category: 'MIND',
    accent: 'violet',
    routePath: '/lab/dream-analysis',
    apiEndpoint: '/api/lab/dream-analysis',
    activeUsers: '76 live',
    teaser: 'Decode your subconscious — uncover hidden themes, emotions, and dream symbols in seconds.',
    icon: MoonStar,
  },
  {
    id: 'emotion-visualizer',
    name: 'Emotion Visualizer',
    category: 'MIND',
    accent: 'emerald',
    routePath: '/lab/emotion-visualizer',
    apiEndpoint: '/api/lab/emotion-visualizer',
    activeUsers: '119 live',
    teaser: 'Read the hidden emotional pulse of any text or voice note with color maps and EI scores.',
    icon: HeartPulse,
  },
  {
    id: 'battle-arena',
    name: 'AI Battle Arena',
    category: 'ARENA',
    accent: 'amber',
    routePath: '/lab/battle-arena',
    apiEndpoint: '/api/lab/battle-arena',
    activeUsers: '308 live',
    teaser: '3-round AI showdown — pit fighters head-to-head, judge their outputs, and crown a champion.',
    icon: Swords,
  },
  {
    id: 'music-generation',
    name: 'AI Music Generator',
    category: 'CREATIVE',
    accent: 'cyan',
    routePath: '/lab/music-generation',
    apiEndpoint: '/api/lab/music-generation',
    activeUsers: '87 live',
    teaser: 'Compose original cyber beats & soundtracks from text — choose genre, mood, and duration.',
    icon: Music2,
  },
];

export const LAB_ACCENT_STYLES: Record<
  LabAccent,
  {
    hex: string;
    secondaryHex: string;
    text: string;
    softBg: string;
    border: string;
    badge: string;
    corner: string;
    ringHoverShadow: string;
    coreHoverBg: string;
  }
> = {
  cyan: {
    hex: '#00f0ff',
    secondaryHex: '#0284c7',
    text: 'text-[#00f0ff]',
    softBg: 'bg-[#031018]',
    border: 'border-[#00f0ff]/40',
    badge: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]',
    corner: 'border-[#00f0ff]/80',
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(0,240,255,0.28)]',
    coreHoverBg: 'group-hover:bg-[#041a26] group-hover:border-[#00f0ff]/80',
  },
  emerald: {
    hex: '#00ff88',
    secondaryHex: '#059669',
    text: 'text-[#00ff88]',
    softBg: 'bg-[#03120c]',
    border: 'border-[#00ff88]/40',
    badge: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]',
    corner: 'border-[#00ff88]/80',
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(0,255,136,0.26)]',
    coreHoverBg: 'group-hover:bg-[#051d13] group-hover:border-[#00ff88]/80',
  },
  violet: {
    hex: '#a78bfa',
    secondaryHex: '#7c3aed',
    text: 'text-violet-300',
    softBg: 'bg-[#0c0614]',
    border: 'border-violet-400/40',
    badge: 'bg-[#0c0614] border-violet-400/45 text-violet-300',
    corner: 'border-violet-400/80',
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(167,139,250,0.28)]',
    coreHoverBg: 'group-hover:bg-[#160b24] group-hover:border-violet-400/80',
  },
  amber: {
    hex: '#ffaa00',
    secondaryHex: '#d97706',
    text: 'text-[#ffaa00]',
    softBg: 'bg-[#120c02]',
    border: 'border-[#ffaa00]/40',
    badge: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
    corner: 'border-[#ffaa00]/80',
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(255,170,0,0.26)]',
    coreHoverBg: 'group-hover:bg-[#1f1404] group-hover:border-[#ffaa00]/80',
  },
  pink: {
    hex: '#f472b6',
    secondaryHex: '#9333ea',
    text: 'text-fuchsia-300',
    softBg: 'bg-[#140614]',
    border: 'border-fuchsia-400/40',
    badge: 'bg-[#140614] border-fuchsia-400/45 text-fuchsia-300',
    corner: 'border-fuchsia-400/80',
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(244,114,182,0.28)]',
    coreHoverBg: 'group-hover:bg-[#210b21] group-hover:border-fuchsia-400/80',
  },
};

export function labHash(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export async function labApiPost<T>(endpoint: string, payload: Record<string, unknown>): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function downloadBlobOrUrl(filename: string, url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

// Pure browser procedural canvas cyber-artwork generator (used when live image API is unavailable)
export function generateCyberPreviewArt(prompt: string, style: string): string {
  const h = labHash(`${prompt}:${style}`);
  const palettes: Record<string, [string, string, string]> = {
    Realistic: ['#00f0ff', '#0ea5e9', '#1e293b'],
    Artistic: ['#f472b6', '#a78bfa', '#00f0ff'],
    Anime: ['#38bdf8', '#f472b6', '#fde047'],
    'Oil Painting': ['#ffaa00', '#f97316', '#8b5cf6'],
    Watercolor: ['#2dd4bf', '#818cf8', '#f472b6'],
    'Digital Art': ['#00ff88', '#00f0ff', '#a78bfa'],
    '3D Render': ['#a78bfa', '#00f0ff', '#00ff88'],
    'Pixel Art': ['#00ff88', '#ffaa00', '#f472b6'],
  };
  const [c1, c2, c3] = palettes[style] || palettes['Digital Art'];

  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Obsidian backdrop
  const bg = ctx.createLinearGradient(0, 0, 768, 512);
  bg.addColorStop(0, '#020408');
  bg.addColorStop(0.5, '#070d1c');
  bg.addColorStop(1, '#03060c');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 768, 512);

  // Neon radial glows
  const drawOrb = (x: number, y: number, r: number, color: string, alpha: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color + alpha);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  };
  drawOrb(180 + (h % 180), 140 + (h % 140), 260, c1, '55');
  drawOrb(520 + (h % 140), 280 + ((h >> 3) % 120), 240, c2, '48');
  drawOrb(380, 380, 220, c3, '33');

  // Subtle horizon grid
  ctx.strokeStyle = `${c1}26`;
  ctx.lineWidth = 1;
  for (let i = 0; i < 16; i++) {
    const y = 300 + i * 16;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(768, y);
    ctx.stroke();
  }
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath();
    ctx.moveTo(384 + i * 28, 300);
    ctx.lineTo(384 + i * 110, 512);
    ctx.stroke();
  }

  if (style === 'Pixel Art') {
    const cell = 24;
    for (let x = 0; x < 768; x += cell) {
      for (let y = 0; y < 320; y += cell) {
        const v = labHash(`${x}-${y}-${h}`) % 11;
        if (v === 0) {
          ctx.fillStyle = `${c1}44`;
          ctx.fillRect(x, y, cell - 2, cell - 2);
        } else if (v === 1) {
          ctx.fillStyle = `${c2}38`;
          ctx.fillRect(x, y, cell - 2, cell - 2);
        }
      }
    }
  } else {
    // Centerpiece geometric emblem
    ctx.save();
    ctx.translate(384, 220);
    ctx.strokeStyle = `${c1}cc`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 108, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = `${c2}aa`;
    ctx.setLineDash([12, 8]);
    ctx.beginPath();
    ctx.arc(0, 0, 128, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    const sides = 3 + (h % 5);
    ctx.strokeStyle = `${c3}dd`;
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const ang = (i / sides) * Math.PI * 2 + (h % 360) * 0.01;
      const px = Math.cos(ang) * 76;
      const py = Math.sin(ang) * 76;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.restore();
  }

  // Prompt label footer
  ctx.fillStyle = 'rgba(2,4,8,0.72)';
  ctx.fillRect(0, 444, 768, 68);
  ctx.fillStyle = c1;
  ctx.font = 'bold 12px monospace';
  ctx.fillText(`STYLE: ${style.toUpperCase()}  //  MISSING_ENV`, 24, 470);
  ctx.fillStyle = '#e2e8f0';
  ctx.font = '14px monospace';
  const cleanLabel = prompt.length > 68 ? prompt.slice(0, 65) + '...' : prompt;
  ctx.fillText(cleanLabel, 24, 494);

  return canvas.toDataURL('image/png');
}

// Pure browser procedural WAV audio synthesizer so Music Generator plays & downloads real audio!
export function generateSynthWavUrl(genre: string, mood: string, durationSec: number): string {
  const sampleRate = 22050;
  const clampedSec = Math.max(5, Math.min(20, Math.min(durationSec, 20)));
  const numSamples = sampleRate * clampedSec;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numSamples * 2, true);

  const moodScales: Record<string, number[]> = {
    Energetic: [261.63, 329.63, 392.0, 523.25],
    Calm: [220.0, 261.63, 329.63, 392.0],
    Dark: [146.83, 174.61, 207.65, 220.0],
    Uplifting: [293.66, 369.99, 440.0, 587.33],
    Mysterious: [196.0, 233.08, 293.66, 311.13],
    Romantic: [246.94, 311.13, 369.99, 493.88],
  };
  const genreBpm: Record<string, number> = {
    Electronic: 124,
    Rock: 116,
    Jazz: 96,
    Classical: 78,
    'Hip Hop': 90,
    Ambient: 62,
    Pop: 118,
    Cinematic: 82,
  };
  const freqs = moodScales[mood] || moodScales.Energetic;
  const bpm = genreBpm[genre] || 110;
  const beatDur = 60 / bpm;

  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const beatIdx = Math.floor(t / beatDur);
    const beatFrac = (t % beatDur) / beatDur;
    const base = freqs[beatIdx % freqs.length];
    const padEnv = Math.sin(Math.min(1, t / 1.5) * Math.PI * 0.5) * Math.min(1, (clampedSec - t) / 1.5);
    const arpEnv = Math.exp(-beatFrac * (genre === 'Ambient' ? 1.5 : 4.5));
    const pad = Math.sin(2 * Math.PI * (base * 0.5) * t) * 0.22;
    const lead = Math.sin(2 * Math.PI * base * t + Math.sin(2 * Math.PI * 3 * t) * 0.15) * 0.24 * arpEnv;
    const kick = genre === 'Ambient' || genre === 'Classical' ? 0 : Math.sin(2 * Math.PI * (55 + 65 * Math.exp(-beatFrac * 18)) * t) * Math.exp(-beatFrac * 12) * 0.3;
    const sample = Math.max(-0.95, Math.min(0.95, (pad + lead + kick) * padEnv));
    view.setInt16(44 + i * 2, sample * 0x7fff, true);
  }

  return URL.createObjectURL(new Blob([buffer], { type: 'audio/wav' }));
}
