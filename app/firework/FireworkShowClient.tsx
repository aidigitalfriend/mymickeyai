'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Sparkles, Volume2, VolumeX } from 'lucide-react';

/**
 * Editable Gift Configuration
 * Customize any line below in seconds.
 */
const GIFT_CONFIG = {
  brandLine: 'MY MICKEY AI',
  celebrationLine1: 'HAPPY NEW YEAR',
  celebrationLine2: '2027',
  giftMessage: 'A Special New Year Gift, Crafted Only for You',
  ownerDedication: '❤️ Miss Raschadaphorn Lapa ❤️',
  ctaLabel: 'Open Your Gift',
  targetRoute: '/home',
} as const;

type PaletteKey = 'cyanGold' | 'celebration' | 'year2027' | 'warmGift' | 'royalViolet' | 'emeraldGold' | 'roseGold';

const PALETTES: Record<PaletteKey, string[]> = {
  cyanGold: ['#67e8f9', '#22d3ee', '#fde047', '#f8fafc', '#38bdf8'],
  celebration: ['#fde047', '#fb7185', '#38bdf8', '#c084fc', '#34d399', '#fef08a'],
  year2027: ['#fef08a', '#facc15', '#fb923c', '#f472b6', '#ffffff', '#67e8f9'],
  warmGift: ['#fef3c7', '#fde68a', '#fbcfe8', '#fed7aa', '#fffbeb'],
  roseGold: ['#fda4af', '#fbcfe8', '#fde68a', '#fef3c7', '#f9a8d4'],
  royalViolet: ['#e879f9', '#a78bfa', '#38bdf8', '#fde047', '#ffffff'],
  emeraldGold: ['#34d399', '#6ee7b7', '#fde047', '#67e8f9', '#ffffff'],
};

const ALL_SHOW_PALETTES: PaletteKey[] = [
  'celebration',
  'year2027',
  'cyanGold',
  'royalViolet',
  'emeraldGold',
  'roseGold',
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

/**
 * Fine micro-sparkler particle that swirls into a target band around each illuminated line
 * and dances as crisp 1px–1.8px pinpoint diamonds without blurring or bleeding letters.
 */
interface SparklerPinpoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  color: string;
  size: number;
  alpha: number;
  maxAlpha: number;
  phase: number;
  speed: number;
  arrived: boolean;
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

interface RevealState {
  brand: boolean;
  happyNewYear: boolean;
  year2027: boolean;
  giftMessage: boolean;
  ownerLine: boolean;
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
    gain.gain.linearRampToValueAtTime(0.04, now + 0.06);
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
    const vol = Math.min(0.24, 0.13 * intensity);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(115 + Math.random() * 35, now);
    osc.frequency.exponentialRampToValueAtTime(32, now + 0.38);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(vol * 1.1, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.45);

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

    if (crackle) {
      for (let i = 0; i < 5; i++) {
        const delay = 0.18 + Math.random() * 0.48;
        const popSrc = ctx.createBufferSource();
        popSrc.buffer = this.noiseBuffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'highpass';
        hp.frequency.value = 3200 + Math.random() * 2000;

        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.001, now + delay);
        popGain.gain.linearRampToValueAtTime(0.04 * intensity, now + delay + 0.008);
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
 * Tight, crisp micro-glow sprite (small core, rapid falloff — zero muddy white bloom blobs).
 */
function createCrispGlowSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.18, color);
    grad.addColorStop(0.42, `${color}44`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 24, 24);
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
  const [reveal, setReveal] = useState<RevealState>({
    brand: false,
    happyNewYear: false,
    year2027: false,
    giftMessage: false,
    ownerLine: false,
  });

  const navigateHome = useCallback(() => {
    if (isLeaving) return;
    setIsLeaving(true);
    window.setTimeout(() => {
      router.push(GIFT_CONFIG.targetRoute);
    }, 340);
  }, [isLeaving, router]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next);
      if (next) {
        soundRef.current?.playBurst(0.55, true);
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

    const spriteCache = new Map<string, HTMLCanvasElement>();
    const getSprite = (hex: string): HTMLCanvasElement => {
      let sp = spriteCache.get(hex);
      if (!sp) {
        sp = createCrispGlowSprite(hex);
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
    const pinpoints: SparklerPinpoint[] = [];
    const flashes: SkyFlash[] = [];

    const seedStars = () => {
      stars.length = 0;
      const count = Math.min(180, Math.max(70, Math.floor((width * height) / 9200)));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.9,
          r: 0.5 + Math.random() * 1.25,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 1.8,
          alpha: 0.25 + Math.random() * 0.6,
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
    };

    resize();
    window.addEventListener('resize', resize);

    // Reduced-motion immediate crisp display
    if (prefersReduced) {
      const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
      skyGrad.addColorStop(0, '#020309');
      skyGrad.addColorStop(0.55, '#050816');
      skyGrad.addColorStop(1, '#090d1f');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, width, height);

      for (const s of stars) {
        ctx.fillStyle = `rgba(226, 241, 255, ${s.alpha * 0.7})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      setReveal({
        brand: true,
        happyNewYear: true,
        year2027: true,
        giftMessage: true,
        ownerLine: true,
      });
      setPhaseLabel('HAPPY NEW YEAR 2027');
      setShowGiftCta(true);
      setShowSkip(false);

      return () => {
        window.removeEventListener('resize', resize);
        sound.dispose();
      };
    }

    /**
     * Spawns crisp, delicate pinpoint sparkler glints framing a text band
     * without obscuring or blurring the crisp vector typography.
     */
    const spawnSparklerBand = (
      originX: number,
      originY: number,
      bandCenterY: number,
      bandWidthRatio: number,
      bandHalfHeight: number,
      paletteKey: PaletteKey,
      count: number,
    ) => {
      const colors = PALETTES[paletteKey];
      const halfW = (width * bandWidthRatio) / 2;
      for (let i = 0; i < count; i++) {
        const tx = width / 2 + (Math.random() * 2 - 1) * halfW;
        // Bias sparklers near the perimeter of the text line so letters stay razor-clear
        const edgeBias = Math.random() < 0.65 ? (Math.random() < 0.5 ? -1 : 1) * (0.65 + Math.random() * 0.55) : (Math.random() * 2 - 1);
        const ty = bandCenterY + edgeBias * bandHalfHeight;
        const ang = Math.random() * Math.PI * 2;
        const spd = 2.2 + Math.random() * 4.2;
        pinpoints.push({
          x: originX,
          y: originY,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          tx,
          ty,
          color: pick(colors),
          size: 0.9 + Math.random() * 0.85, // Fine 0.9px–1.75px pinpoint sparkles
          alpha: 0.2,
          maxAlpha: 0.62 + Math.random() * 0.3,
          phase: Math.random() * Math.PI * 2,
          speed: 2.5 + Math.random() * 4.0,
          arrived: false,
        });
      }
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
      const baseCount = isMobile ? 56 : 96;
      const count = Math.round(baseCount * scale);

      flashes.push({
        x,
        y,
        radius: Math.max(width, height) * (0.24 + 0.1 * scale),
        color: primary,
        alpha: Math.min(0.2, 0.12 * scale),
      });

      sound.playBurst(scale, shellType === 'crackle' || shellType === 'willow');

      for (let i = 0; i < count; i++) {
        const angle =
          shellType === 'doubleRing'
            ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.06
            : Math.random() * Math.PI * 2;
        const speedBase =
          shellType === 'willow'
            ? 1.3 + Math.random() * 3.8
            : shellType === 'doubleRing'
              ? i % 2 === 0
                ? 4.3 + Math.random() * 0.7
                : 2.1 + Math.random() * 0.5
              : 1.1 + Math.pow(Math.random(), 0.55) * 5.2;

        const speed = speedBase * (0.72 + scale * 0.32) * (isMobile ? 0.76 : 1);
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
          alpha: 0.92,
          decay:
            shellType === 'willow'
              ? 0.0085 + Math.random() * 0.006
              : 0.0125 + Math.random() * 0.011,
          gravity: shellType === 'willow' ? 0.08 : 0.05,
          drag: shellType === 'willow' ? 0.968 : 0.962,
          size: (shellType === 'willow' ? 1.55 : 1.85) * (0.75 + Math.random() * 0.55),
          twinkle: shellType === 'willow' || shellType === 'crackle' || Math.random() < 0.38,
          crackleAt: shellType === 'crackle' && Math.random() < 0.3 ? 0.35 + Math.random() * 0.25 : -1,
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
      const startX = targetX + (Math.random() - 0.5) * Math.min(160, width * 0.2);
      const clampedStartX = Math.max(width * 0.08, Math.min(width * 0.92, startX));
      const startY = height + 12;
      const travelFrames = 38 + Math.random() * 12;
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

    // ─────────────────────────────────────────────────────────────────────────
    // 23.5-Second Choreographed New Year 2027 Fireworks Gift Show
    // ─────────────────────────────────────────────────────────────────────────
    const schedule: ScheduledAction[] = [
      // Opening corner bursts
      {
        timeSec: 0.3,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 01 · IGNITION');
          launchRocket(width * 0.18, height * 0.22, 'cyanGold', 'chrysanthemum', 0.9);
          launchRocket(width * 0.82, height * 0.22, 'royalViolet', 'chrysanthemum', 0.9);
        },
      },
      // Phase 1: MY MICKEY AI
      {
        timeSec: 1.5,
        fired: false,
        run: () => {
          launchRocket(width * 0.26, height * 0.2, 'cyanGold', 'doubleRing', 0.8);
          launchRocket(width * 0.74, height * 0.2, 'cyanGold', 'doubleRing', 0.8);
          launchRocket(width * 0.5, height * 0.2, 'cyanGold', 'crackle', 0.95, (bx, by) => {
            setPhaseLabel('MY MICKEY AI');
            setReveal((prev) => ({ ...prev, brand: true }));
            spawnSparklerBand(bx, by, height * 0.21, 0.72, 22, 'cyanGold', width < 640 ? 48 : 78);
          });
        },
      },
      // Discreet skip appears at 4s
      {
        timeSec: 4.0,
        fired: false,
        run: () => setShowSkip(true),
      },
      // Framing golden willows along left/right edges
      {
        timeSec: 4.3,
        fired: false,
        run: () => {
          launchRocket(width * 0.12, height * 0.28, 'emeraldGold', 'willow', 0.95);
          launchRocket(width * 0.88, height * 0.28, 'celebration', 'willow', 0.95);
        },
      },
      // Phase 2A: HAPPY NEW YEAR
      {
        timeSec: 6.8,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 02 · CELEBRATION');
          launchRocket(width * 0.16, height * 0.34, 'celebration', 'chrysanthemum', 0.95);
          launchRocket(width * 0.84, height * 0.34, 'celebration', 'chrysanthemum', 0.95);
          launchRocket(width * 0.5, height * 0.34, 'celebration', 'crackle', 1.05, (bx, by) => {
            setReveal((prev) => ({ ...prev, happyNewYear: true }));
            spawnSparklerBand(bx, by, height * 0.35, 0.82, 26, 'celebration', width < 640 ? 60 : 95);
          });
        },
      },
      // Phase 2B: 2027
      {
        timeSec: 10.4,
        fired: false,
        run: () => {
          launchRocket(width * 0.15, height * 0.44, 'year2027', 'willow', 1.05);
          launchRocket(width * 0.85, height * 0.44, 'year2027', 'willow', 1.05);
          launchRocket(width * 0.5, height * 0.45, 'year2027', 'doubleRing', 1.15, (bx, by) => {
            setPhaseLabel('HAPPY NEW YEAR 2027');
            setReveal((prev) => ({ ...prev, year2027: true }));
            spawnSparklerBand(bx, by, height * 0.47, 0.65, 34, 'year2027', width < 640 ? 68 : 110);
          });
        },
      },
      // Side framing bursts
      {
        timeSec: 13.4,
        fired: false,
        run: () => {
          launchRocket(width * 0.1, height * 0.22, 'cyanGold', 'willow', 1.0);
          launchRocket(width * 0.9, height * 0.22, 'royalViolet', 'willow', 1.0);
        },
      },
      // Phase 3A: Gift Subtitle — A Special New Year Gift, Crafted Only for You
      {
        timeSec: 15.6,
        fired: false,
        run: () => {
          setPhaseLabel('PHASE 03 · YOUR GIFT');
          launchRocket(width * 0.22, height * 0.58, 'warmGift', 'willow', 0.85);
          launchRocket(width * 0.78, height * 0.58, 'warmGift', 'willow', 0.85, (bx, by) => {
            setReveal((prev) => ({ ...prev, giftMessage: true }));
            spawnSparklerBand(bx, by, height * 0.6, 0.78, 22, 'warmGift', width < 640 ? 46 : 72);
          });
        },
      },
      // Phase 3B: Owner Dedication — ❤️ Miss Raschadaphorn Lapa ❤️
      {
        timeSec: 18.2,
        fired: false,
        run: () => {
          launchRocket(width * 0.2, height * 0.68, 'roseGold', 'doubleRing', 0.85);
          launchRocket(width * 0.8, height * 0.68, 'roseGold', 'doubleRing', 0.85, (bx, by) => {
            setReveal((prev) => ({ ...prev, ownerLine: true }));
            spawnSparklerBand(bx, by, height * 0.69, 0.74, 20, 'roseGold', width < 640 ? 52 : 80);
          });
        },
      },
      // Grand Finale framing the perimeter so text stays crystal clear in center
      {
        timeSec: 20.6,
        fired: false,
        run: () => {
          setPhaseLabel('GRAND FINALE · 2027');
          launchRocket(width * 0.1, height * 0.16, 'year2027', 'willow', 1.15);
          launchRocket(width * 0.9, height * 0.16, 'year2027', 'willow', 1.15);
        },
      },
      {
        timeSec: 21.6,
        fired: false,
        run: () => {
          launchRocket(width * 0.14, height * 0.42, 'celebration', 'crackle', 1.0);
          launchRocket(width * 0.86, height * 0.42, 'cyanGold', 'crackle', 1.0);
        },
      },
      // Phase 4: Reveal Open Your Gift Button
      {
        timeSec: 22.8,
        fired: false,
        run: () => {
          setPhaseLabel('YOUR GIFT IS READY');
          setShowGiftCta(true);
          setShowSkip(false);
        },
      },
    ];

    // Interactive click/tap launches a celebration firework anywhere on the sky
    const handleCanvasPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a')) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = Math.min(height * 0.8, Math.max(height * 0.1, e.clientY - rect.top));
      launchRocket(x, y, pick(ALL_SHOW_PALETTES), pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']), 0.95);
    };
    window.addEventListener('pointerdown', handleCanvasPointer);

    const startTime = performance.now();
    let lastAmbientAt = 23.4;
    let rafId = 0;

    ctx.fillStyle = '#02030a';
    ctx.fillRect(0, 0, width, height);

    const animate = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;

      for (let i = 0; i < schedule.length; i++) {
        const ev = schedule[i];
        if (!ev.fired && elapsedSec >= ev.timeSec) {
          ev.fired = true;
          ev.run();
        }
      }

      // Gentle ambient fireworks around outer sky flanks after the show completes
      if (elapsedSec > 23.8 && elapsedSec - lastAmbientAt > 1.9 + Math.random() * 1.4) {
        lastAmbientAt = elapsedSec;
        const leftSide = Math.random() < 0.5;
        const tx = leftSide ? width * (0.06 + Math.random() * 0.16) : width * (0.78 + Math.random() * 0.16);
        const ty = height * (0.12 + Math.random() * 0.42);
        launchRocket(
          tx,
          ty,
          pick(ALL_SHOW_PALETTES),
          pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle']),
          0.75 + Math.random() * 0.25,
        );
      }

      // Clean dark midnight trail fade (keeps background crisp, never muddy)
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(2, 4, 12, 0.26)';
      ctx.fillRect(0, 0, width, height);

      // Subtle sky illumination flashes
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
        f.alpha *= 0.87;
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

      // Ascending rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 9) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.045;

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let t = 1; t < r.trail.length; t++) {
            ctx.lineTo(r.trail[t].x, r.trail[t].y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.8;
          ctx.stroke();
        }

        const sp = getSprite(r.color);
        ctx.globalAlpha = 0.9;
        ctx.drawImage(sp, r.x - 7, r.y - 7, 14, 14);

        if (Math.random() < 0.5) {
          sparks.push({
            x: r.x,
            y: r.y,
            prevX: r.x,
            prevY: r.y,
            vx: (Math.random() - 0.5) * 0.8,
            vy: 0.5 + Math.random() * 1.0,
            color: '#fef08a',
            alpha: 0.65,
            decay: 0.05,
            gravity: 0.03,
            drag: 0.95,
            size: 1.1,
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

      // Crisp firework sparks (tight radius so background bursts look sharp & never wash out text)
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

        if (s.crackleAt > 0 && s.alpha <= s.crackleAt) {
          s.crackleAt = -1;
          for (let c = 0; c < 4; c++) {
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.7 + Math.random() * 1.6;
            sparks.push({
              x: s.x,
              y: s.y,
              prevX: s.x,
              prevY: s.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: '#ffffff',
              alpha: 0.85,
              decay: 0.055,
              gravity: 0.02,
              drag: 0.94,
              size: 1.2,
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
        const drawAlpha = Math.max(0, Math.min(0.82, s.alpha * flicker * 0.85));

        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(0.8, s.size * 0.65);
        ctx.globalAlpha = drawAlpha * 0.85;
        ctx.stroke();

        const sp = getSprite(s.color);
        const rad = s.size * 2.15;
        ctx.globalAlpha = drawAlpha;
        ctx.drawImage(sp, s.x - rad, s.y - rad, rad * 2, rad * 2);
      }

      // Delicate pinpoint sparkler dust framing each revealed line (1px–1.8px crisp diamonds)
      for (let i = 0; i < pinpoints.length; i++) {
        const p = pinpoints[i];
        const dx = p.tx - p.x;
        const dy = p.ty - p.y;
        if (!p.arrived) {
          p.vx = (p.vx + dx * 0.045) * 0.84;
          p.vy = (p.vy + dy * 0.045) * 0.84;
          p.x += p.vx;
          p.y += p.vy;
          p.alpha = Math.min(p.maxAlpha, p.alpha + 0.035);
          if (dx * dx + dy * dy < 3 && Math.abs(p.vx) < 0.3 && Math.abs(p.vy) < 0.3) {
            p.arrived = true;
          }
        } else {
          p.x = p.tx + Math.sin(elapsedSec * 1.1 + p.phase) * 3.5;
          p.y = p.ty + Math.cos(elapsedSec * 0.9 + p.phase) * 2.5;
        }

        const tw = 0.25 + 0.75 * Math.pow(0.5 + 0.5 * Math.sin(elapsedSec * p.speed + p.phase), 2);
        const a = p.alpha * tw;
        if (a < 0.08) continue;

        const sp = getSprite(p.color);
        const rad = p.size * 2.0;
        ctx.globalAlpha = a * 0.7;
        ctx.drawImage(sp, p.x - rad, p.y - rad, rad * 2, rad * 2);
        ctx.globalAlpha = a;
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(p.x - p.size * 0.5, p.y - p.size * 0.5, p.size, p.size);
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
      {/* Layer 0: Full-Screen High-FPS HTML5 Fireworks Canvas (Vibrant, Behind Text) */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 block h-full w-full cursor-pointer"
        aria-hidden="true"
      />

      {/* Subtle Soft Center Vignette so Fireworks Never Wash Out the Crisp Text */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,rgba(2,4,12,0.52)_0%,rgba(2,4,12,0.22)_46%,rgba(2,4,12,0)_76%)]"
      />

      {/* Layer 1: Razor-Sharp Hybrid Illuminated Typography Stack */}
      <div className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center px-5 pt-14 pb-28 sm:px-8 sm:pt-16 sm:pb-32 text-center">
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 sm:gap-4">
          {/* 1. MY MICKEY AI */}
          <div
            data-firework-line="brand"
            className={`transition-all duration-1000 ease-out ${
              reveal.brand
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 -translate-y-3 scale-95'
            }`}
          >
            <span
              className="inline-block font-bold uppercase tracking-[0.26em] sm:tracking-[0.34em] text-base sm:text-xl md:text-2xl bg-gradient-to-r from-[#67e8f9] via-[#fef08a] to-[#34d399] bg-clip-text text-transparent"
              style={{
                fontFamily: "'Orbitron', ui-monospace, sans-serif",
                filter: 'drop-shadow(0 0 8px rgba(34,211,238,0.42))',
              }}
            >
              {GIFT_CONFIG.brandLine}
            </span>
          </div>

          {/* 2. HAPPY NEW YEAR */}
          <h1
            data-firework-line="celebration"
            className={`mt-1 sm:mt-2 transition-all duration-1000 ease-out ${
              reveal.happyNewYear
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-3 scale-95'
            }`}
          >
            <span
              className="block whitespace-nowrap font-extrabold uppercase tracking-[0.14em] sm:tracking-[0.2em] text-[clamp(1.45rem,6.4vw,3.35rem)] leading-tight bg-gradient-to-r from-[#fef9c3] via-[#fde047] to-[#67e8f9] bg-clip-text text-transparent"
              style={{
                fontFamily: "'Orbitron', system-ui, sans-serif",
                filter: 'drop-shadow(0 2px 10px rgba(250,204,21,0.34))',
              }}
            >
              {GIFT_CONFIG.celebrationLine1}
            </span>
          </h1>

          {/* 3. 2027 */}
          <div
            data-firework-line="year"
            className={`transition-all duration-1000 ease-out ${
              reveal.year2027
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-4 scale-90'
            }`}
          >
            <span
              className="block font-black tracking-[0.18em] text-[clamp(3.3rem,17vw,6.75rem)] leading-none bg-gradient-to-b from-[#fffbeb] via-[#fde047] to-[#f59e0b] bg-clip-text text-transparent"
              style={{
                fontFamily: "'Orbitron', system-ui, sans-serif",
                filter: 'drop-shadow(0 4px 14px rgba(245,158,11,0.42))',
              }}
            >
              {GIFT_CONFIG.celebrationLine2}
            </span>
          </div>

          {/* 4. A Special New Year Gift, Crafted Only for You */}
          <p
            data-firework-line="gift"
            className={`mt-2 sm:mt-3 max-w-md sm:max-w-xl font-sans font-medium tracking-[0.04em] text-sm sm:text-lg md:text-xl leading-relaxed text-[#fef3c7] transition-all duration-1000 ease-out ${
              reveal.giftMessage
                ? 'opacity-100 translate-y-0'
                : 'opacity-0 translate-y-3'
            }`}
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.85), 0 0 12px rgba(253,224,71,0.28)',
            }}
          >
            {GIFT_CONFIG.giftMessage}
          </p>

          {/* 5. ❤️ Miss Raschadaphorn Lapa ❤️ */}
          <p
            data-firework-line="owner"
            className={`mt-0.5 font-sans font-semibold tracking-[0.06em] text-base sm:text-xl md:text-2xl leading-snug text-[#fecdd3] transition-all duration-1000 ease-out ${
              reveal.ownerLine
                ? 'opacity-100 translate-y-0 scale-100'
                : 'opacity-0 translate-y-3 scale-95'
            }`}
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.9), 0 0 14px rgba(251,113,133,0.42)',
            }}
          >
            {GIFT_CONFIG.ownerDedication}
          </p>
        </div>
      </div>

      {/* Top-Right Subtle Controls (Sound Mute/Unmute Toggle) */}
      <div className="pointer-events-none fixed top-4 right-4 sm:top-6 sm:right-6 z-20 flex items-center gap-2">
        <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 backdrop-blur-md px-3 py-1.5 text-[9.5px] font-mono uppercase tracking-[0.2em] text-amber-200/85">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-300 animate-pulse shadow-[0_0_8px_#fde047]" />
          {phaseLabel}
        </span>
        <button
          type="button"
          onClick={toggleSound}
          aria-label={soundEnabled ? 'Mute fireworks sound' : 'Unmute fireworks sound'}
          title={soundEnabled ? 'Mute fireworks sound' : 'Enable fireworks sound'}
          className="pointer-events-auto inline-flex h-9 w-9 items-center justify-center rounded-full border border-white/15 bg-black/45 backdrop-blur-md text-zinc-300 hover:border-amber-300/60 hover:text-amber-200 transition-all shadow-[0_8px_24px_rgba(0,0,0,0.45)]"
        >
          {soundEnabled ? <Volume2 size={16} className="text-amber-300" /> : <VolumeX size={16} />}
        </button>
      </div>

      {/* Lower-Center Gift Reveal Button (Smooth Fade/Glow after Fireworks Sequence) */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-5 sm:bottom-9 z-20 flex flex-col items-center justify-center px-4 transition-all duration-1000 ease-out ${
          showGiftCta ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
      >
        <button
          type="button"
          onClick={navigateHome}
          disabled={!showGiftCta || isLeaving}
          tabIndex={showGiftCta ? 0 : -1}
          aria-hidden={!showGiftCta}
          className={`group relative inline-flex items-center justify-center gap-2.5 rounded-full border border-amber-300/55 bg-black/55 backdrop-blur-md px-7 py-3.5 text-xs sm:text-sm font-mono font-bold uppercase tracking-[0.22em] text-amber-100 shadow-[0_0_28px_rgba(251,191,36,0.26),0_0_52px_rgba(34,211,238,0.14)] transition-all duration-300 hover:scale-[1.03] hover:border-cyan-300/80 hover:text-white hover:shadow-[0_0_36px_rgba(34,211,238,0.38),0_0_64px_rgba(251,191,36,0.24)] active:scale-[0.97] ${
            showGiftCta ? 'pointer-events-auto cursor-pointer' : 'pointer-events-none'
          }`}
        >
          <span
            className="pointer-events-none absolute -inset-[1px] rounded-full bg-gradient-to-r from-amber-300/25 via-cyan-300/25 to-rose-300/25 opacity-60 blur-[5px] group-hover:opacity-100 transition-opacity"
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
          <span className="mt-2 text-[9.5px] font-mono uppercase tracking-[0.18em] text-zinc-400/80">
            Tap anywhere in the sky for more fireworks
          </span>
        )}
      </div>

      {/* Ultra-Discreet Skip Option (Appears gently after 4s, hides once Gift CTA is revealed) */}
      {showSkip && !showGiftCta && (
        <button
          type="button"
          onClick={navigateHome}
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-20 rounded-full border border-white/10 bg-black/30 backdrop-blur-sm px-3 py-1 text-[10px] font-mono uppercase tracking-[0.18em] text-zinc-400/80 hover:border-white/25 hover:text-zinc-200 transition-all"
        >
          Skip →
        </button>
      )}
    </main>
  );
}
