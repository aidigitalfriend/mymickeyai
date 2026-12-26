import type React from 'react';
import {
  Sparkles,
  Compass,
  Scale,
  MoonStar,
  HeartPulse,
  Swords,
  Music2,
  Rocket,
} from 'lucide-react';
import { apiPost, type ApiCallResult } from '../tools/toolTypes';

export type LabId =
  | 'image-playground'
  | 'future-prediction'
  | 'debate-arena'
  | 'dream-analysis'
  | 'emotion-visualizer'
  | 'battle-arena'
  | 'music-generation'
  | 'space-explorer';

export type LabCategory = 'CREATIVE' | 'ARENA' | 'ORACLE' | 'MIND' | 'SCIENCE';
export type LabAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'pink';

export interface LabMeta {
  id: LabId;
  name: string;
  category: LabCategory;
  accent: LabAccent;
  routePath: string;
  apiEndpoint: string;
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
    teaser: 'Compose original cyber beats & soundtracks from text — choose genre, mood, and duration.',
    icon: Music2,
  },
  {
    id: 'space-explorer',
    name: 'NASA Space Explorer',
    category: 'SCIENCE',
    accent: 'cyan',
    routePath: '/lab/space-explorer',
    apiEndpoint: '/api/lab/nasa',
    teaser: "Live cosmic telemetry — explore NASA's Astronomy Picture of the Day, Near-Earth asteroids, and Mars rover feeds.",
    icon: Rocket,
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

export type { ApiCallResult };

export function labApiPost<T>(endpoint: string, payload: Record<string, unknown>): Promise<ApiCallResult<T>> {
  return apiPost<T>(endpoint, payload, 30000);
}

export function downloadBlobOrUrl(filename: string, url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

