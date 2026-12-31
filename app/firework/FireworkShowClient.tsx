'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';

/**
 * Editable Gift Configuration
 * Update `giftMessageLine1` / `giftMessageLine2` anytime to personalize the reveal.
 */
const GIFT_CONFIG = {
  brandLine: 'MY MICKEY AI',
  celebrationLine1: 'HAPPY NEW YEAR',
  celebrationLine2: '2027',
  giftMessageLine1: 'A Special New Year Gift,',
  giftMessageLine2: 'Crafted Just for You',
  ctaLabel: 'Open Your Gift',
  targetRoute: '/home',
} as const;

type PaletteKey = 'cyanGold' | 'celebration' | 'year2027' | 'warmGift' | 'royalViolet' | 'emeraldGold';

const PALETTES: Record<PaletteKey, string[]> = {
  cyanGold: ['#67e8f9', '#22d3ee', '#fef08a', '#f8fafc', '#38bdf8'],
  celebration: ['#fde047', '#fb7185', '#38bdf8', '#c084fc', '#34d399', '#fef9c3'],
  year2027: ['#fef08a', '#facc15', '#fb923c', '#f472b6', '#ffffff', '#67e8f9'],
  warmGift: ['#fef3c7', '#fde68a', '#fbcfe8', '#fed7aa', '#fffbeb'],
  royalViolet: ['#e879f9', '#a78bfa', '#38bdf8', '#fef08a', '#ffffff'],
  emeraldGold: ['#34d399', '#6ee7b7', '#fde047', '#67e8f9', '#ffffff'],
};

const ALL_SHOW_PALETTES: PaletteKey[] = [
  'celebration',
  'year2027',
  'cyanGold',
  'royalViolet',
  'emeraldGold',
  'warmGift',
];

interface Star {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  alpha: number;
}

interface TrailPoint {
  x: number;
  y: number;
}

interface Rocket {
  x: number;
  y: number;
  vx: number;
  vy: number;
  targetX: number;
  targetY: number;
  color: string;
  palette: PaletteKey;
  shellType: 'chrysanthemum' | 'willow' | 'doubleRing' | 'crackle';
  size: number;
  trail: TrailPoint[];
  onExplode?: (x: number, y: number) => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  prevX: number;
  prevY: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  drag: number;
  size: number;
  twinkle: boolean;
  crackleAt: number;
  phase: number;
}

interface TextParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
  alpha: number;
  targetAlpha: number;
  phase: number;
  shimmerSpeed: number;
  group: 'brand' | 'title' | 'year' | 'gift';
  arrived: boolean;
  delay: number;
}

interface SkyFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}

interface ScheduledAction {
  timeSec: number;
  fired: boolean;
  run: () => void;
}

/**
 * Pure Web Audio API Firework Synthesizer (zero external audio files).
 */
class FireworkSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = false;

  public setEnabled(next: boolean): void {
    this.enabled = next;
    if (next) {
      this.ensureContext();
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.4);
      const buffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      this.noiseBuffer = buffer;
    }
    return this.ctx;
  }

  public playLaunch(): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(650, now);
    filter.frequency.exponentialRampToValueAtTime(2200, now + 0.35);
    filter.Q.value = 3.5;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.45);
  }

  public playBurst(intensity = 1, crackle = false): void {
    if (!this.enabled) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const vol = Math.min(0.28, 0.14 * intensity);

    // Sub-bass aerial thump
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(vol * 1.15, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

    // Filtered explosion bloom
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(1800 * intensity, now);
    lowpass.frequency.exponentialRampToValueAtTime(220, now + 0.75);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(vol, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);

    noise.connect(lowpass);
    lowpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 0.9);

    // High sparkle crackle pops
    if (crackle) {
      const popCount = 5;
      for (let i = 0; i < popCount; i++) {
        const delay = 0.18 + Math.random() * 0.48;
        const popSrc = ctx.createBufferSource();
        popSrc.buffer = this.noiseBuffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3200 + Math.random() * 2000;

        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.001, now + delay);
        popGain.gain.linearRampToValueAtTime(0.045 * intensity, now + delay + 0.008);
        popGain.gain.exponentialRampToValueAtTime(0.001, now + delay + 0.055);

        popSrc.connect(hp);
        hp.connect(popGain);
        popGain.connect(ctx.destination);
        popSrc.start(now + delay);
        popSrc.stop(now + delay + 0.065);
      }
    }
  }

  public dispose(): void {
    if (this.ctx) {
      void this.ctx.close().catch(() => {});
      this.ctx = null;
    }
  }
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Rasterizes crisp text onto an offscreen canvas and extracts normalized target points.
 * Automatically shrinks font size so text NEVER clips horizontally on mobile portrait screens.
 */
function sampleTextPoints(
  text: string,
  canvasWidth: number,
  centerY: number,
  options: {
    desiredFontPx: number;
    maxWidthRatio: number;
    fontWeight: number;
    letterSpacingPx?: number;
    step: number;
    fontFamily?: string;
  },
): Array<{ x: number; y: number }> {
  if (typeof document === 'undefined' || canvasWidth <= 0) return [];
  const off = document.createElement('canvas');
  const ctx = off.getContext('2d', { willReadFrequently: true });
  if (!ctx) return [];

  const fontFamily =
    options.fontFamily ||
    '"Segoe UI", system-ui, -apple-system, BlinkMacSystemFont, "Helvetica Neue", Arial, sans-serif';
  const maxAllowedWidth = canvasWidth * options.maxWidthRatio;
  let fontSize = options.desiredFontPx;

  const measureWithSpacing = (sz: number) => {
    ctx.font = `${options.fontWeight} ${sz}px ${fontFamily}`;
    const base = ctx.measureText(text).width;
    const extra = Math.max(0, text.length - 1) * (options.letterSpacingPx || 0) * (sz / options.desiredFontPx);
    return base + extra;
  };

  while (fontSize > 14 && measureWithSpacing(fontSize) > maxAllowedWidth) {
    fontSize -= 2;
  }

  const spacing = (options.letterSpacingPx || 0) * (fontSize / options.desiredFontPx);
  const measuredW = measureWithSpacing(fontSize);
  const padX = Math.ceil(fontSize * 0.45);
  const padY = Math.ceil(fontSize * 0.45);
  off.width = Math.max(10, Math.ceil(measuredW + padX * 2));
  off.height = Math.max(10, Math.ceil(fontSize * 1.4 + padY * 2));

  ctx.clearRect(0, 0, off.width, off.height);
  ctx.font = `${options.fontWeight} ${fontSize}px ${fontFamily}`;
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';

  let cursorX = padX;
  const midY = off.height / 2;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    ctx.fillText(ch, cursorX, midY);
    cursorX += ctx.measureText(ch).width + spacing;
  }

  const img = ctx.getImageData(0, 0, off.width, off.height).data;
  const pts: Array<{ x: number; y: number }> = [];
  const startX = canvasWidth / 2 - off.width / 2;
  const startY = centerY - off.height / 2;
  const step = Math.max(2, Math.round(options.step));

  for (let y = 0; y < off.height; y += step) {
    for (let x = 0; x < off.width; x += step) {
      const alpha = img[(y * off.width + x) * 4 + 3];
      if (alpha > 115) {
        pts.push({
          x: startX + x + (Math.random() - 0.5) * 0.7,
          y: startY + y + (Math.random() - 0.5) * 0.7,
        });
      }
    }
  }
  return pts;
}

/**
 * Creates a small pre-rendered radial glow sprite for fast GPU-smooth bloom.
 */
function createGlowSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 32;
  c.height = 32;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(16, 16, 0, 16, 16, 16);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, color);
    grad.addColorStop(0.55, `${color}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 32, 32);
  }
  return c;
}

export default function FireworkShowClient() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const soundRef = useRef<FireworkSoundEngine | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(false);
  const [showSkip, setShowSkip] = useState(false);
  const [showGiftCta, setShowGiftCta] = useState(false);
  const [isLeaving, setIsLeaving] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState<string>('IGNITING SKY');

  const navigateHome = useCallback(() => {
    if (isLeaving) return;
    setIsLeaving(true);
    window.setTimeout(() => {
      router.push(GIFT_CONFIG.targetRoute);
    }, 360);
  }, [isLeaving, router]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next);
      if (next) {
        soundRef.current?.playBurst(0.65, true);
      }
      return next;
    });
  }, []);

  useEffect(() => {
    const mq = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const prefersReduced = Boolean(mq?.matches);
    setReducedMotion(prefersReduced);

    const sound = new FireworkSoundEngine();
    soundRef.current = sound;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Pre-cache radial glow sprites for every palette color
    const spriteCache = new Map<string, HTMLCanvasElement>();
    const getSprite = (hex: string): HTMLCanvasElement => {
      let sp = spriteCache.get(hex);
      if (!sp) {
        sp = createGlowSprite(hex);
        spriteCache.set(hex, sp);
      }
      return sp;
    };

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const stars: Star[] = [];
    const rockets: Rocket[] = [];
    const sparks: Spark[] = [];
    const textParticles: TextParticle[] = [];
    const flashes: SkyFlash[] = [];

    const seedStars = () => {
      stars.length = 0;
      const count = Math.min(180, Math.max(70, Math.floor((width * height) / 9500)));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.88,
          r: 0.5 + Math.random() * 1.4,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
          alpha: 0.25 + Math.random() * 0.65,
        });
      }
    };

    const getLayoutMetrics = () => {
      const isCompact = width < 640;
      const isShort = height < 680;
      return {
        isCompact,
        brandY: height * (isCompact ? 0.16 : 0.17),
        titleY: height * (isCompact ? 0.37 : 0.38),
        yearY: height * (isCompact ? 0.51 : 0.53),
        gift1Y: height * (isCompact ? 0.66 : 0.69),
        gift2Y: height * (isCompact ? 0.725 : 0.755),
        brandFont: isCompact ? 34 : isShort ? 44 : 58,
        titleFont: isCompact ? 42 : isShort ? 56 : 76,
        yearFont: isCompact ? 76 : isShort ? 104 : 138,
        giftFont: isCompact ? 21 : isShort ? 26 : 33,
        stepDense: isCompact ? 2 : 3,
        stepBig: isCompact ? 3 : 4,
        stepGift: 2,
      };
    };

    const spawnBurst = (
      x: number,
      y: number,
      paletteKey: PaletteKey,
      shellType: Rocket['shellType'] = 'chrysanthemum',
      scale = 1,
    ) => {
      const colors = PALETTES[paletteKey];
      const primary = pick(colors);
      const secondary = pick(colors);
      const isMobile = width < 640;
      const baseCount = isMobile ? 64 : 108;
      const count = Math.round(baseCount * scale);

      flashes.push({
        x,
        y,
        radius: Math.max(width, height) * (0.28 + 0.12 * scale),
        color: primary,
        alpha: Math.min(0.28, 0.16 * scale),
      });

      sound.playBurst(scale, shellType === 'crackle' || shellType === 'willow');

      for (let i = 0; i < count; i++) {
        const angle =
          shellType === 'doubleRing'
            ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.08
            : Math.random() * Math.PI * 2;
        const speedBase =
          shellType === 'willow'
            ? 1.5 + Math.random() * 4.2
            : shellType === 'doubleRing'
              ? i % 2 === 0
                ? 4.6 + Math.random() * 0.8
                : 2.3 + Math.random() * 0.6
              : 1.2 + Math.pow(Math.random(), 0.55) * 5.6;

        const speed = speedBase * (0.75 + scale * 0.35) * (isMobile ? 0.78 : 1);
        const color =
          shellType === 'doubleRing'
            ? i % 2 === 0
              ? primary
              : secondary
            : shellType === 'willow'
              ? pick(['#fef08a', '#facc15', '#fed7aa', '#ffffff'])
              : pick(colors);

        sparks.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 1,
          decay:
            shellType === 'willow'
              ? 0.0075 + Math.random() * 0.006
              : 0.011 + Math.random() * 0.011,
          gravity: shellType === 'willow' ? 0.085 : 0.052,
          drag: shellType === 'willow' ? 0.968 : 0.962,
          size: (shellType === 'willow' ? 2.2 : 2.6) * (0.7 + Math.random() * 0.65),
          twinkle: shellType === 'willow' || shellType === 'crackle' || Math.random() < 0.35,
          crackleAt: shellType === 'crackle' && Math.random() < 0.32 ? 0.35 + Math.random() * 0.25 : -1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const launchRocket = (
      targetX: number,
      targetY: number,
      palette: PaletteKey,
      shellType: Rocket['shellType'] = 'chrysanthemum',
      size = 1,
      onExplode?: (x: number, y: number) => void,
    ) => {
      const startX = targetX + (Math.random() - 0.5) * Math.min(180, width * 0.22);
      const clampedStartX = Math.max(width * 0.08, Math.min(width * 0.92, startX));
      const startY = height + 12;
      const travelFrames = 40 + Math.random() * 14;
      const gravity = 0.045;
      const vx = (targetX - clampedStartX) / travelFrames;
      const vy = (targetY - startY - 0.5 * gravity * travelFrames * travelFrames) / travelFrames;

      rockets.push({
        x: clampedStartX,
        y: startY,
        vx,
        vy,
        targetX,
        targetY,
        color: pick(PALETTES[palette]),
        palette,
        shellType,
        size,
        trail: [],
        onExplode,
      });
      sound.playLaunch();
    };

    const spawnTextFormation = (
      text: string,
      centerY: number,
      group: TextParticle['group'],
      paletteKey: PaletteKey,
      originX: number,
      originY: number,
      opts: {
        desiredFontPx: number;
        maxWidthRatio: number;
        fontWeight: number;
        letterSpacingPx?: number;
        step: number;
        sizeMin: number;
        sizeMax: number;
        instant?: boolean;
      },
    ) => {
      const pts = sampleTextPoints(text, width, centerY, {
        desiredFontPx: opts.desiredFontPx,
        maxWidthRatio: opts.maxWidthRatio,
        fontWeight: opts.fontWeight,
        letterSpacingPx: opts.letterSpacingPx,
        step: opts.step,
      });

      const colors = PALETTES[paletteKey];
      const maxParticles = group === 'gift' ? (width < 640 ? 1400 : 2100) : width < 640 ? 1150 : 1850;
      const stride = pts.length > maxParticles ? Math.ceil(pts.length / maxParticles) : 1;

      for (let i = 0; i < pts.length; i += stride) {
        const pt = pts[i];
        const angle = Math.random() * Math.PI * 2;
        const burstRadius = 25 + Math.random() * (width < 640 ? 90 : 160);
        const startX = opts.instant ? pt.x : originX + Math.cos(angle) * burstRadius * 0.35;
        const startY = opts.instant ? pt.y : originY + Math.sin(angle) * burstRadius * 0.35;
        const color = pick(colors);

        textParticles.push({
          x: startX,
          y: startY,
          vx: opts.instant ? 0 : Math.cos(angle) * (2.5 + Math.random() * 5.2),
          vy: opts.instant ? 0 : Math.sin(angle) * (2.5 + Math.random() * 5.2),
          tx: pt.x,
          ty: pt.y,
          color,
          size: opts.sizeMin + Math.random() * (opts.sizeMax - opts.sizeMin),
          alpha: opts.instant ? 0.92 : 0.15,
          targetAlpha: 0.85 + Math.random() * 0.15,
          phase: Math.random() * Math.PI * 2,
          shimmerSpeed: 2.2 + Math.random() * 3.8,
          group,
          arrived: Boolean(opts.instant),
          delay: opts.instant ? 0 : Math.random() * 14,
        });
      }
    };

    const rebuildTextLayoutOnResize = () => {
      const activeGroups = new Set(textParticles.map((p) => p.group));
      if (activeGroups.size === 0) return;
      textParticles.length = 0;
      const m = getLayoutMetrics();
      if (activeGroups.has('brand')) {
        spawnTextFormation(GIFT_CONFIG.brandLine, m.brandY, 'brand', 'cyanGold', width / 2, m.brandY, {
          desiredFontPx: m.brandFont,
          maxWidthRatio: 0.88,
          fontWeight: 800,
          letterSpacingPx: 8,
          step: m.stepDense,
          sizeMin: 1.5,
          sizeMax: 2.6,
          instant: true,
        });
      }
      if (activeGroups.has('title')) {
        spawnTextFormation(GIFT_CONFIG.celebrationLine1, m.titleY, 'title', 'celebration', width / 2, m.titleY, {
          desiredFontPx: m.titleFont,
          maxWidthRatio: 0.92,
          fontWeight: 900,
          letterSpacingPx: 5,
          step: m.stepBig,
          sizeMin: 1.7,
          sizeMax: 2.9,
          instant: true,
        });
      }
      if (activeGroups.has('year')) {
        spawnTextFormation(GIFT_CONFIG.celebrationLine2, m.yearY, 'year', 'year2027', width / 2, m.yearY, {
          desiredFontPx: m.yearFont,
          maxWidthRatio: 0.82,
          fontWeight: 900,
          letterSpacingPx: 12,
          step: m.stepBig,
          sizeMin: 2.0,
          sizeMax: 3.4,
          instant: true,
        });
      }
      if (activeGroups.has('gift')) {
        spawnTextFormation(GIFT_CONFIG.giftMessageLine1, m.gift1Y, 'gift', 'warmGift', width / 2, m.gift1Y, {
          desiredFontPx: m.giftFont,
          maxWidthRatio: 0.9,
          fontWeight: 700,
          letterSpacingPx: 1.5,
          step: m.stepGift,
          sizeMin: 1.15,
          sizeMax: 1.85,
          instant: true,
        });
        spawnTextFormation(GIFT_CONFIG.giftMessageLine2, m.gift2Y, 'gift', 'warmGift', width / 2, m.gift2Y, {
          desiredFontPx: m.giftFont,
          maxWidthRatio: 0.9,
          fontWeight: 700,
          letterSpacingPx: 1.5,
          step: m.stepGift,
          sizeMin: 1.15,
          sizeMax: 1.85,
          instant: true,
        });
      }
    };

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedStars();
      rebuildTextLayoutOnResize();
    };

    resize();
    window.addEventListener('resize', resize);

    // Reduced-motion immediate graceful render
    if (prefersReduced) {
      const m = getLayoutMetrics();
      spawnTextFormation(GIFT_CONFIG.brandLine, m.brandY, 'brand', 'cyanGold', width / 2, m.brandY, {
        desiredFontPx: m.brandFont,
        maxWidthRatio: 0.88,
        fontWeight: 800,
        letterSpacingPx: 8,
        step: m.stepDense,
        sizeMin: 1.6,
        sizeMax: 2.5,
        instant: true,
      });
      spawnTextFormation(GIFT_CONFIG.celebrationLine1, m.titleY, 'title', 'celebration', width / 2, m.titleY, {
        desiredFontPx: m.titleFont,
        maxWidthRatio: 0.92,
        fontWeight: 900,
        letterSpacingPx: 5,
        step: m.stepBig,
        sizeMin: 1.8,
        sizeMax: 2.9,
        instant: true,
      });
      spawnTextFormation(GIFT_CONFIG.celebrationLine2, m.yearY, 'year', 'year2027', width / 2, m.yearY, {
        desiredFontPx: m.yearFont,
        maxWidthRatio: 0.82,
        fontWeight: 900,
        letterSpacingPx: 12,
        step: m.stepBig,
        sizeMin: 2.0,
        sizeMax: 3.3,
        instant: true,
      });
      spawnTextFormation(GIFT_CONFIG.giftMessageLine1, m.gift1Y, 'gift', 'warmGift', width / 2, m.gift1Y, {
        desiredFontPx: m.giftFont,
        maxWidthRatio: 0.88,
        fontWeight: 600,
        letterSpacingPx: 1.5,
        step: m.stepGift,
        sizeMin: 1.25,
        sizeMax: 2.0,
        instant: true,
      });
      spawnTextFormation(GIFT_CONFIG.giftMessageLine2, m.gift2Y, 'gift', 'warmGift', width / 2, m.gift2Y, {
        desiredFontPx: m.giftFont,
        maxWidthRatio: 0.88,
        fontWeight: 600,
        letterSpacingPx: 1.5,
        step: m.stepGift,
        sizeMin: 1.25,
        sizeMax: 2.0,
        instant: true,
      });

      // Draw static midnight starry sky + glowing particle text
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#020309');
      skyGrad.addColorStop(0.6, '#050816');
      skyGrad.addColorStop(1, '#090d1f');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        ctx.fillStyle = `rgba(226, 241, 255, ${s.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalCompositeOperation = 'lighter';
      for (const p of textParticles) {
        const sp = getSprite(p.color);
        const rad = p.size * 3.1;
        ctx.globalAlpha = p.alpha;
        ctx.drawImage(sp, p.x - rad, p.y - rad, rad * 2, rad * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';

      setPhaseLabel('HAPPY NEW YEAR 2027');
      setShowGiftCta(true);
      setShowSkip(false);

      return () => {
        window.removeEventListener('resize', resize);
        sound.dispose();
      };
    }

    // ─────────────────────────────────────────────────────────────────────────
    // 25-Second Choreographed New Year 2027 Fireworks Timeline
    // ─────────────────────────────────────────────────────────────────────────
    const schedule: ScheduledAction[] = [
      // Opening prelude shells
      {
        timeSec: 0.35,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 01 · IGNITION');
          launchRocket(width * 0.22, height * 0.28, 'cyanGold', 'chrysanthemum', 0.95);
          launchRocket(width * 0.78, height * 0.28, 'royalViolet', 'chrysanthemum', 0.95);
        },
      },
      // Phase 1: Brand Intro — MY MICKEY AI
      {
        timeSec: 1.55,
        fired: false,
        run: () => {
          const m = getLayoutMetrics();
          launchRocket(width * 0.32, m.brandY, 'cyanGold', 'doubleRing', 0.85);
          launchRocket(width * 0.68, m.brandY, 'cyanGold', 'doubleRing', 0.85);
          launchRocket(width * 0.5, m.brandY, 'cyanGold', 'crackle', 1.15, (bx, by) => {
            setPhaseLabel('MY MICKEY AI');
            spawnTextFormation(GIFT_CONFIG.brandLine, m.brandY, 'brand', 'cyanGold', bx, by, {
              desiredFontPx: m.brandFont,
              maxWidthRatio: 0.88,
              fontWeight: 800,
              letterSpacingPx: 8,
              step: m.stepDense,
              sizeMin: 1.5,
              sizeMax: 2.6,
            });
          });
        },
      },
      // Discreet skip button becomes available after 4s
      {
        timeSec: 4.0,
        fired: false,
        run: () => {
          setShowSkip(true);
        },
      },
      // Celebratory flankers while brand sparkles
      {
        timeSec: 4.4,
        fired: false,
        run: () => {
          launchRocket(width * 0.14, height * 0.32, 'emeraldGold', 'willow', 1.0);
          launchRocket(width * 0.86, height * 0.32, 'celebration', 'willow', 1.0);
        },
      },
      {
        timeSec: 6.2,
        fired: false,
        run: () => {
          launchRocket(width * 0.24, height * 0.22, 'royalViolet', 'doubleRing', 0.9);
          launchRocket(width * 0.76, height * 0.22, 'year2027', 'doubleRing', 0.9);
        },
      },
      // Phase 2A: Sweeping multi-color barrage -> HAPPY NEW YEAR
      {
        timeSec: 7.4,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 02 · CELEBRATION');
          const m = getLayoutMetrics();
          launchRocket(width * 0.2, m.titleY - 20, 'celebration', 'chrysanthemum', 1.05);
          launchRocket(width * 0.8, m.titleY - 20, 'celebration', 'chrysanthemum', 1.05);
          launchRocket(width * 0.5, m.titleY, 'celebration', 'crackle', 1.35, (bx, by) => {
            spawnTextFormation(GIFT_CONFIG.celebrationLine1, m.titleY, 'title', 'celebration', bx, by, {
              desiredFontPx: m.titleFont,
              maxWidthRatio: 0.92,
              fontWeight: 900,
              letterSpacingPx: 5,
              step: m.stepBig,
              sizeMin: 1.7,
              sizeMax: 2.9,
            });
          });
        },
      },
      // Phase 2B: Grand golden/diamond burst -> 2027
      {
        timeSec: 11.1,
        fired: false,
        run: () => {
          const m = getLayoutMetrics();
          launchRocket(width * 0.34, m.yearY, 'year2027', 'willow', 1.15);
          launchRocket(width * 0.66, m.yearY, 'year2027', 'willow', 1.15);
          launchRocket(width * 0.5, m.yearY, 'year2027', 'doubleRing', 1.45, (bx, by) => {
            setPhaseLabel('HAPPY NEW YEAR 2027');
            spawnTextFormation(GIFT_CONFIG.celebrationLine2, m.yearY, 'year', 'year2027', bx, by, {
              desiredFontPx: m.yearFont,
              maxWidthRatio: 0.82,
              fontWeight: 900,
              letterSpacingPx: 12,
              step: m.stepBig,
              sizeMin: 2.0,
              sizeMax: 3.4,
            });
          });
        },
      },
      // Framing multi-stage willow + crackle symphony
      {
        timeSec: 14.0,
        fired: false,
        run: () => {
          launchRocket(width * 0.12, height * 0.26, 'cyanGold', 'willow', 1.1);
          launchRocket(width * 0.88, height * 0.26, 'royalViolet', 'willow', 1.1);
        },
      },
      {
        timeSec: 15.6,
        fired: false,
        run: () => {
          launchRocket(width * 0.18, height * 0.45, 'emeraldGold', 'crackle', 0.95);
          launchRocket(width * 0.82, height * 0.45, 'celebration', 'crackle', 0.95);
        },
      },
      // Phase 3: Warm golden/pastel blossoms -> Personal Gift Message
      {
        timeSec: 16.9,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 03 · YOUR GIFT');
          const m = getLayoutMetrics();
          launchRocket(width * 0.38, m.gift1Y, 'warmGift', 'willow', 0.95, (bx, by) => {
            spawnTextFormation(GIFT_CONFIG.giftMessageLine1, m.gift1Y, 'gift', 'warmGift', bx, by, {
              desiredFontPx: m.giftFont,
              maxWidthRatio: 0.88,
              fontWeight: 600,
              letterSpacingPx: 1.5,
              step: m.stepGift,
              sizeMin: 1.25,
              sizeMax: 2.05,
            });
          });
          launchRocket(width * 0.62, m.gift2Y, 'warmGift', 'willow', 0.95, (bx, by) => {
            spawnTextFormation(GIFT_CONFIG.giftMessageLine2, m.gift2Y, 'gift', 'warmGift', bx, by, {
              desiredFontPx: m.giftFont,
              maxWidthRatio: 0.88,
              fontWeight: 600,
              letterSpacingPx: 1.5,
              step: m.stepGift,
              sizeMin: 1.25,
              sizeMax: 2.05,
            });
          });
        },
      },
      // Grand Finale salvo framing the complete sky message
      {
        timeSec: 20.6,
        fired: false,
        run: () => {
          setPhaseLabel('GRAND FINALE · 2027');
          launchRocket(width * 0.12, height * 0.22, 'year2027', 'willow', 1.25);
          launchRocket(width * 0.88, height * 0.22, 'year2027', 'willow', 1.25);
        },
      },
      {
        timeSec: 21.5,
        fired: false,
        run: () => {
          launchRocket(width * 0.24, height * 0.16, 'celebration', 'doubleRing', 1.1);
          launchRocket(width * 0.76, height * 0.16, 'cyanGold', 'doubleRing', 1.1);
        },
      },
      {
        timeSec: 22.4,
        fired: false,
        run: () => {
          launchRocket(width * 0.15, height * 0.42, 'royalViolet', 'crackle', 1.1);
          launchRocket(width * 0.85, height * 0.42, 'emeraldGold', 'crackle', 1.1);
        },
      },
      // Phase 4: Reveal the Gift CTA button
      {
        timeSec: 23.6,
        fired: false,
        run: () => {
          setPhaseLabel('YOUR GIFT IS READY');
          setShowGiftCta(true);
          setShowSkip(false);
        },
      },
    ];

    // Interactive click/tap on the sky launches a custom celebration burst
    const handleCanvasPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a')) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = Math.min(height * 0.78, Math.max(height * 0.1, e.clientY - rect.top));
      launchRocket(x, y, pick(ALL_SHOW_PALETTES), pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']), 1.05);
    };
    window.addEventListener('pointerdown', handleCanvasPointer);

    const startTime = performance.now();
    let lastAmbientAt = 24.2;
    let rafId = 0;

    // Initial clear to midnight sky
    ctx.fillStyle = '#02030a';
    ctx.fillRect(0, 0, width, height);

    const animate = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;

      // Fire choreographed events
      for (let i = 0; i < schedule.length; i++) {
        const ev = schedule[i];
        if (!ev.fired && elapsedSec >= ev.timeSec) {
          ev.fired = true;
          ev.run();
        }
      }

      // Gentle ambient celebration fireworks after the show completes
      if (elapsedSec > 24.5 && elapsedSec - lastAmbientAt > 1.85 + Math.random() * 1.4) {
        lastAmbientAt = elapsedSec;
        const leftSide = Math.random() < 0.5;
        const tx = leftSide ? width * (0.08 + Math.random() * 0.18) : width * (0.74 + Math.random() * 0.18);
        const ty = height * (0.12 + Math.random() * 0.38);
        launchRocket(
          tx,
          ty,
          pick(ALL_SHOW_PALETTES),
          pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']),
          0.78 + Math.random() * 0.32,
        );
      }

      // Semi-transparent midnight fade for realistic glowing trails
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(3, 5, 14, 0.24)';
      ctx.fillRect(0, 0, width, height);

      // Subtle atmospheric flash glows from recent bursts
      for (let i = flashes.length - 1; i >= 0; i--) {
        const f = flashes[i];
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.radius);
        const hexAlpha = Math.max(0, Math.min(255, Math.round(f.alpha * 255)))
          .toString(16)
          .padStart(2, '0');
        g.addColorStop(0, `${f.color}${hexAlpha}`);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);
        f.alpha *= 0.88;
        if (f.alpha < 0.006) flashes.splice(i, 1);
      }

      // Twinkling deep-night stars
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.45 + 0.55 * Math.sin(elapsedSec * s.speed + s.phase);
        ctx.fillStyle = `rgba(226, 241, 255, ${(s.alpha * tw * 0.72).toFixed(3)})`;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      ctx.globalCompositeOperation = 'lighter';

      // Update & draw ascending rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.045;

        // Rocket incandescent tail
        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let t = 1; t < r.trail.length; t++) {
            ctx.lineTo(r.trail[t].x, r.trail[t].y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 2.1;
          ctx.globalAlpha = 0.85;
          ctx.stroke();
        }

        // Rocket tip flare
        const sp = getSprite(r.color);
        ctx.globalAlpha = 0.95;
        ctx.drawImage(sp, r.x - 10, r.y - 10, 20, 20);

        // Occasional rising exhaust spark
        if (Math.random() < 0.55) {
          sparks.push({
            x: r.x,
            y: r.y,
            prevX: r.x,
            prevY: r.y,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 0.6 + Math.random() * 1.1,
            color: '#fef08a',
            alpha: 0.75,
            decay: 0.045,
            gravity: 0.03,
            drag: 0.95,
            size: 1.4,
            twinkle: false,
            crackleAt: -1,
            phase: 0,
          });
        }

        if (r.y <= r.targetY || r.vy >= 0) {
          const ex = r.x;
          const ey = r.y;
          spawnBurst(ex, ey, r.palette, r.shellType, r.size);
          r.onExplode?.(ex, ey);
          rockets.splice(i, 1);
        }
      }

      // Update & draw explosion sparks
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.prevX = s.x;
        s.prevY = s.y;
        s.vx *= s.drag;
        s.vy *= s.drag;
        s.vy += s.gravity;
        s.x += s.vx;
        s.y += s.vy;
        s.alpha -= s.decay;

        // Secondary crackle micro-burst
        if (s.crackleAt > 0 && s.alpha <= s.crackleAt) {
          s.crackleAt = -1;
          for (let c = 0; c < 4; c++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.8 + Math.random() * 1.8;
            sparks.push({
              x: s.x,
              y: s.y,
              prevX: s.x,
              prevY: s.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: '#ffffff',
              alpha: 0.95,
              decay: 0.055,
              gravity: 0.02,
              drag: 0.94,
              size: 1.6,
              twinkle: true,
              crackleAt: -1,
              phase: Math.random() * 6,
            });
          }
        }

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle ? 0.45 + 0.55 * Math.sin(elapsedSec * 22 + s.phase) : 1;
        const drawAlpha = Math.max(0, Math.min(1, s.alpha * flicker));

        // Glowing streak line
        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(1, s.size * 0.72);
        ctx.globalAlpha = drawAlpha * 0.85;
        ctx.stroke();

        // Bloom head
        const sp = getSprite(s.color);
        const rad = s.size * 3.0;
        ctx.globalAlpha = drawAlpha;
        ctx.drawImage(sp, s.x - rad, s.y - rad, rad * 2, rad * 2);
      }

      // Update & draw sparkling particle text (MY MICKEY AI / HAPPY NEW YEAR 2027 / Gift Message)
      for (let i = 0; i < textParticles.length; i++) {
        const p = textParticles[i];
        if (p.delay > 0) {
          p.delay -= 1;
          continue;
        }

        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        const distSq = dx * dx + dy * dy;

        if (!p.arrived) {
          // Spring-magnetic convergence from explosion sparks into crisp letter shapes
          p.vx = (p.vx + dx * 0.055) * 0.82;
          p.vy = (p.vy + dy * 0.055) * 0.82;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha = Math.min(p.targetAlpha, p.alpha + 0.045);
          if (distSq < 1.2 && Math.abs(p.vx) < 0.25 && Math.abs(p.vy) < 0.25) {
            p.arrived = true;
            p.x = p.tx;
            p.y = p.ty;
          }
        } else {
          // Living sparkler shimmer while locked in formation
          const driftX = Math.sin(elapsedSec * 1.4 + p.phase) * 0.45;
          const driftY = Math.cos(elapsedSec * 1.15 + p.phase) * 0.45;
          p.x = p.tx + driftX;
          p.y = p.ty + driftY;

          // Rare falling fairy-dust ember off the glowing letters
          if (sparks.length < 700 && Math.random() < 0.00055) {
            sparks.push({
              x: p.x,
              y: p.y,
              prevX: p.x,
              prevY: p.y,
              vx: (Math.random() - 0.5) * 0.35,
              vy: 0.35 + Math.random() * 0.75,
              color: p.color,
              alpha: 0.7,
              decay: 0.022,
              gravity: 0.02,
              drag: 0.98,
              size: 1.2,
              twinkle: true,
              crackleAt: -1,
              phase: Math.random() * 6,
            });
          }
        }

        const shimmer = 0.72 + 0.28 * Math.sin(elapsedSec * p.shimmerSpeed + p.phase);
        const glint = Math.sin(elapsedSec * 11 + p.phase * 3) > 0.968 ? 1.4 : 1;
        const glowMul = p.group === 'gift' ? 2.1 : 2.45;
        const rad = p.size * glowMul * glint;
        const sp = getSprite(p.color);
        const finalAlpha = Math.min(1, p.alpha * shimmer);
        ctx.globalAlpha = finalAlpha * 0.85;
        ctx.drawImage(sp, p.x - rad, p.y - rad, rad * 2, rad * 2);
        ctx.globalAlpha = finalAlpha;
        ctx.fillStyle = '#ffffff';
        const core = Math.max(1.0, p.size * 0.72);
        ctx.fillRect(p.x - core * 0.5, p.y - core * 0.5, core, core);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handleCanvasPointer);
      sound.dispose();
    };
  }, []);

  return (
    <main
      aria-label="My Mickey AI Happy New Year 2027 Fireworks Gift"
      className={`fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#02030a] select-none transition-opacity duration-300 ${
        isLeaving ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Accessible screen-reader announcement of the particle text */}
      <div className="sr-only">
        <h1>
          {GIFT_CONFIG.brandLine} — {GIFT_CONFIG.celebrationLine1} {GIFT_CONFIG.celebrationLine2}
        </h1>
        <p>
          {GIFT_CONFIG.giftMessageLine1} {GIFT_CONFIG.giftMessageLine2}
        </p>
      </div>

      {/* Full-Screen High-FPS HTML5 Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        className="block h-full w-full cursor-pointer"
        aria-hidden="true"
      />

      {/* Top-Right Subtle Controls (Sound Mute/Unmute Toggle) */}
      <div className="pointer-events-none fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/35 backdrop-blur-md px-3 py-1.5 text-[9.5px] font-mono uppercase tracking-[0.2em] text-amber-200/80">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse shadow-[0_0_8px_#fde047]" />
          {phaseLabel}
        </span>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute fireworks sound' : 'Unmute fireworks sound'}
          title={soundEnabled ? 'Mute fireworks sound' : 'Enable fireworks sound'}
          className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/40 backdrop-blur-md text-zinc-300 hover:border-amber-300/60 hover:text-amber-200 transition-all shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {soundEnabled ? <Volume2 size={16} className="text-amber-300" /> : <VolumeX size={16} />}
        </button>
      </div>

      {/* Lower-Center Gift Reveal Button (Smooth Fade/Glow after Fireworks Sequence) */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-8 sm:bottom-11 z-20 flex flex-col items-center justify-center px-4 transition-all duration-1000 ease-out ${
          showGiftCta
            ? 'opacity-100 translate-y-0'
            : 'opacity-0 translate-y-5'
        }`}
      >
        <button
          type="button"
          onClick={navigateHome}
          disabled={!showGiftCta || isLeaving}
          tabIndex={showGiftCta ? 0 : -1}
          aria-hidden={!showGiftCta}
          className={`group relative inline-flex items-center justify-center gap-2.5 rounded-full border border-amber-300/55 bg-black/45 backdrop-blur-md px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-[0.22em] text-amber-100 shadow-[0_0_32px_rgba(251,191,36,0.28),0_0_64px_rgba(34,211,238,0.16)] transition-all duration-300 hover:scale-[1.03] hover:border-cyan-300/80 hover:text-white hover:shadow-[0_0_40px_rgba(34,211,238,0.42),0_0_72px_rgba(251,191,36,0.28)] active:scale-[0.97] ${
            showGiftCta ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        >
          <span
            className="pointer-events-none absolute -inset-[1px] rounded-full bg-gradient-to-r from-amber-300/30 via-cyan-300/30 to-rose-300/30 opacity-60 blur-[6px] group-hover:opacity-100 transition-opacity"
            aria-hidden="true"
          />
          <Sparkles size={15} className="relative text-amber-300 group-hover:text-cyan-200 transition-colors" aria-hidden="true" />
          <span className="relative">{GIFT_CONFIG.ctaLabel}</span>
          <ArrowRight
            size={15}
            className="relative text-cyan-300 transition-transform duration-300 group-hover:translate-x-1"
            aria-hidden="true"
          />
        </button>

        {!reducedMotion && showGiftCta && (
          <span className="mt-2.5 text-[10px] font-mono uppercase tracking-[0.2em] text-zinc-400/75">
            Tap anywhere in the sky for more fireworks
          </span>
        )}
      </div>

      {/* Ultra-Discreet Skip Option (Appears gently after 4s, hides once Gift CTA is revealed) */}
      {showSkip && !showGiftCta && (
        <button
          type="button"
          onClick={navigateHome}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 rounded-full border border-white/10 bg-black/25 backdrop-blur-sm px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400/75 hover:border-white/25 hover:text-zinc-200 transition-all"
        >
          Skip →
        </button>
      )}
    </main>
  );
}
