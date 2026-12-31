'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import gsap from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { Volume2, VolumeX } from 'lucide-react';
import EmbeddedRippleAction from '../_components/EmbeddedRippleAction';

gsap.registerPlugin(CustomEase);

/**
 * Editable Gift Configuration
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

type PaletteKey =
  | 'cyanGold'
  | 'celebration'
  | 'year2027'
  | 'warmGift'
  | 'royalViolet'
  | 'emeraldGold'
  | 'roseGold';

const PALETTES: Record<PaletteKey, string[]> = {
  cyanGold: ['#67e8f9', '#22d3ee', '#fde047', '#f8fafc', '#38bdf8'],
  celebration: ['#fde047', '#fb7185', '#38bdf8', '#c084fc', '#34d399', '#fef08a'],
  year2027: ['#fef08a', '#facc15', '#fb923c', '#f472b6', '#ffffff', '#67e8f9'],
  warmGift: ['#fef3c7', '#fde68a', '#fbcfe8', '#fed7aa', '#fffbeb'],
  roseGold: ['#fda4af', '#fbcfe8', '#fde68a', '#fef3c7', '#f472b6'],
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

type ShellType = 'chrysanthemum' | 'willow' | 'doubleRing' | 'crackle' | 'palm' | 'crossette';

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
  shellType: ShellType;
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
  crossetteAt: number;
  phase: number;
}

interface SkyFlash {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}

interface CanvasEngineHandle {
  launchRocket: (
    targetX: number,
    targetY: number,
    palette: PaletteKey,
    shellType?: ShellType,
    size?: number,
    onExplode?: (x: number, y: number) => void,
  ) => void;
  sparkAtElement: (el: HTMLElement | null, palette: PaletteKey, intensity?: number) => void;
  launchBarrage: (count: number, palette?: PaletteKey) => void;
}

/**
 * Rich Pure Web Audio API Firework Synthesizer (zero external audio files).
 * - Soft rising rocket whistle/whoosh
 * - Warm, deep aerial boom + atmospheric echo reflection
 * - Crisp crackling glitter tail for golden/willow/crossette bursts
 * - Attempts autoplay on load and cleanly unlocks on first user tap/click/key.
 */
class FireworkSoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private enabled = true;
  private userMuted = false;
  private lastBurstMs = 0;
  private lastLaunchMs = 0;

  public setEnabled(next: boolean, explicitUserAction = false): void {
    this.enabled = next;
    if (explicitUserAction) {
      this.userMuted = !next;
    }
    if (next) {
      this.unlock();
    }
  }

  public isRunning(): boolean {
    return Boolean(this.enabled && this.ctx && this.ctx.state === 'running');
  }

  public tryAutoStart(): boolean {
    if (this.userMuted || !this.enabled) return false;
    const ctx = this.ensureContext();
    return Boolean(ctx && ctx.state === 'running');
  }

  public unlock(): boolean {
    if (this.userMuted || !this.enabled) return false;
    const ctx = this.ensureContext();
    if (!ctx) return false;
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {});
    }
    return ctx.state === 'running';
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      try {
        this.ctx = new AudioCtx();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => {});
    }
    if (!this.noiseBuffer && this.ctx) {
      const sampleRate = this.ctx.sampleRate;
      const length = Math.floor(sampleRate * 1.6);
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
    const nowMs = performance.now();
    if (nowMs - this.lastLaunchMs < 130) return;
    this.lastLaunchMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.noiseBuffer) return;

    const now = ctx.currentTime;

    // Airy rising rocket whoosh
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(520, now);
    filter.frequency.exponentialRampToValueAtTime(2400, now + 0.36);
    filter.Q.value = 3.2;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.42);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
    src.stop(now + 0.44);

    // Subtle rising rocket whistle shimmer
    const whistle = ctx.createOscillator();
    whistle.type = 'sine';
    whistle.frequency.setValueAtTime(580 + Math.random() * 140, now);
    whistle.frequency.exponentialRampToValueAtTime(1650 + Math.random() * 350, now + 0.32);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0005, now);
    wGain.gain.linearRampToValueAtTime(0.011, now + 0.07);
    wGain.gain.exponentialRampToValueAtTime(0.0005, now + 0.34);

    whistle.connect(wGain);
    wGain.connect(ctx.destination);
    whistle.start(now);
    whistle.stop(now + 0.36);
  }

  public playBurst(intensity = 1, crackle = false): void {
    if (!this.enabled) return;
    const nowMs = performance.now();
    if (nowMs - this.lastBurstMs < 85) return;
    this.lastBurstMs = nowMs;

    const ctx = this.ensureContext();
    if (!ctx || ctx.state !== 'running' || !this.noiseBuffer) return;

    const now = ctx.currentTime;
    const vol = Math.min(0.26, 0.14 * intensity);

    // 1. Warm, deep sub-bass aerial boom
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125 + Math.random() * 30, now);
    osc.frequency.exponentialRampToValueAtTime(28, now + 0.44);

    const oscGain = ctx.createGain();
    oscGain.gain.setValueAtTime(vol * 1.25, now);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(oscGain);
    oscGain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.5);

    // 2. Main filtered explosion pop & warm rumble tail
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lowpass = ctx.createBiquadFilter();
    lowpass.type = 'lowpass';
    lowpass.frequency.setValueAtTime(2200 * intensity, now);
    lowpass.frequency.exponentialRampToValueAtTime(180, now + 0.85);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(vol * 1.05, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);

    noise.connect(lowpass);
    lowpass.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + 1.0);

    // 3. Soft atmospheric sky echo (+150ms)
    const echo = ctx.createBufferSource();
    echo.buffer = this.noiseBuffer;
    const echoLp = ctx.createBiquadFilter();
    echoLp.type = 'lowpass';
    echoLp.frequency.setValueAtTime(520, now + 0.15);
    echoLp.frequency.exponentialRampToValueAtTime(120, now + 0.95);
    const echoGain = ctx.createGain();
    echoGain.gain.setValueAtTime(0.001, now + 0.15);
    echoGain.gain.linearRampToValueAtTime(vol * 0.28, now + 0.21);
    echoGain.gain.exponentialRampToValueAtTime(0.001, now + 1.05);
    echo.connect(echoLp);
    echoLp.connect(echoGain);
    echoGain.connect(ctx.destination);
    echo.start(now + 0.15);
    echo.stop(now + 1.08);

    // 4. Sparkling diamond crackle tail
    if (crackle) {
      const popCount = 7;
      for (let i = 0; i < popCount; i++) {
        const delay = 0.14 + Math.random() * 0.58;
        const popSrc = ctx.createBufferSource();
        popSrc.buffer = this.noiseBuffer;

        const hp = ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 3400 + Math.random() * 2600;
        hp.Q.value = 2.0;

        const popGain = ctx.createGain();
        popGain.gain.setValueAtTime(0.001, now + delay);
        popGain.gain.linearRampToValueAtTime(0.042 * intensity, now + delay + 0.007);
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
 * Crisp micro-glow sprite (bright pinpoint core + clean radial halo — zero muddy white blobs).
 */
function createCrispGlowSprite(color: string): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 24;
  const ctx = c.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(12, 12, 0, 12, 12, 12);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.2, color);
    grad.addColorStop(0.48, `${color}55`);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 24, 24);
  }
  return c;
}

export default function FireworkShowClient() {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const soundRef = useRef<FireworkSoundEngine | null>(null);
  const engineRef = useRef<CanvasEngineHandle | null>(null);

  const [soundEnabled, setSoundEnabled] = useState(true);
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
    }, 340);
  }, [isLeaving, router]);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      soundRef.current?.setEnabled(next, true);
      if (next) {
        soundRef.current?.playBurst(0.75, true);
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
    // Attempt autoplay immediately on load; also unlock cleanly on the user's very first tap/click/key
    sound.tryAutoStart();
    const handleFirstGestureUnlock = () => {
      sound.unlock();
    };
    window.addEventListener('pointerdown', handleFirstGestureUnlock, { passive: true });
    window.addEventListener('keydown', handleFirstGestureUnlock, { passive: true });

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
    const flashes: SkyFlash[] = [];

    const seedStars = () => {
      stars.length = 0;
      const count = Math.min(200, Math.max(85, Math.floor((width * height) / 8000)));
      for (let i = 0; i < count; i++) {
        stars.push({
          x: Math.random() * width,
          y: Math.random() * height * 0.92,
          r: 0.5 + Math.random() * 1.35,
          phase: Math.random() * Math.PI * 2,
          speed: 0.6 + Math.random() * 2.0,
          alpha: 0.28 + Math.random() * 0.65,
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
        ctx.fillStyle = `rgba(226, 241, 255, ${s.alpha * 0.72})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      if (stageRef.current) {
        gsap.set(stageRef.current.querySelectorAll('[data-fw-char], [data-fw-word]'), {
          opacity: 1,
          scale: 1,
          y: 0,
        });
      }
      setPhaseLabel('HAPPY NEW YEAR 2027');
      setShowGiftCta(true);
      setShowSkip(false);

      return () => {
        window.removeEventListener('resize', resize);
        window.removeEventListener('pointerdown', handleFirstGestureUnlock);
        window.removeEventListener('keydown', handleFirstGestureUnlock);
        sound.dispose();
      };
    }

    const MAX_SPARKS = width < 640 ? 1500 : 2800;

    const spawnBurst = (
      x: number,
      y: number,
      paletteKey: PaletteKey,
      shellType: ShellType = 'chrysanthemum',
      scale = 1,
    ) => {
      const colors = PALETTES[paletteKey];
      const primary = pick(colors);
      const secondary = pick(colors);
      const isMobile = width < 640;
      const baseCount =
        shellType === 'palm'
          ? isMobile
            ? 28
            : 44
          : shellType === 'crossette'
            ? isMobile
              ? 36
              : 54
            : isMobile
              ? 84
              : 138;
      const count = Math.round(baseCount * scale);

      flashes.push({
        x,
        y,
        radius: Math.max(width, height) * (0.26 + 0.14 * scale),
        color: primary,
        alpha: Math.min(0.24, 0.15 * scale),
      });

      sound.playBurst(scale, shellType === 'crackle' || shellType === 'willow' || shellType === 'crossette');

      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) break;
        const angle =
          shellType === 'doubleRing' || shellType === 'palm' || shellType === 'crossette'
            ? (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.07
            : Math.random() * Math.PI * 2;

        const speedBase =
          shellType === 'willow'
            ? 1.4 + Math.random() * 4.4
            : shellType === 'palm'
              ? 3.8 + Math.random() * 1.4
              : shellType === 'crossette'
                ? 3.2 + Math.random() * 1.2
                : shellType === 'doubleRing'
                  ? i % 2 === 0
                    ? 4.9 + Math.random() * 0.8
                    : 2.3 + Math.random() * 0.6
                  : 1.0 + Math.pow(Math.random(), 0.52) * 5.9;

        const speed = speedBase * (0.76 + scale * 0.34) * (isMobile ? 0.78 : 1);
        const color =
          shellType === 'doubleRing'
            ? i % 2 === 0
              ? primary
              : secondary
            : shellType === 'willow'
              ? pick(['#fef08a', '#facc15', '#fed7aa', '#fde047', '#ffffff'])
              : shellType === 'palm'
                ? pick(['#fde047', '#f59e0b', '#fef9c3'])
                : pick(colors);

        sparks.push({
          x,
          y,
          prevX: x,
          prevY: y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          color,
          alpha: 0.96,
          decay:
            shellType === 'willow'
              ? 0.0068 + Math.random() * 0.005
              : shellType === 'palm'
                ? 0.0085 + Math.random() * 0.006
                : 0.011 + Math.random() * 0.01,
          gravity: shellType === 'willow' ? 0.088 : shellType === 'palm' ? 0.075 : 0.052,
          drag: shellType === 'willow' ? 0.968 : 0.962,
          size: (shellType === 'palm' ? 2.2 : shellType === 'willow' ? 1.65 : 1.9) * (0.75 + Math.random() * 0.55),
          twinkle: shellType === 'willow' || shellType === 'crackle' || Math.random() < 0.42,
          crackleAt: shellType === 'crackle' && Math.random() < 0.36 ? 0.36 + Math.random() * 0.25 : -1,
          crossetteAt: shellType === 'crossette' && Math.random() < 0.45 ? 0.52 + Math.random() * 0.14 : -1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const launchRocket = (
      targetX: number,
      targetY: number,
      palette: PaletteKey,
      shellType: ShellType = 'chrysanthemum',
      size = 1,
      onExplode?: (x: number, y: number) => void,
    ) => {
      const startX = targetX + (Math.random() - 0.5) * Math.min(200, width * 0.24);
      const clampedStartX = Math.max(width * 0.06, Math.min(width * 0.94, startX));
      const startY = height + 14;
      const travelFrames = 34 + Math.random() * 14;
      const gravity = 0.046;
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

    /**
     * Emits crisp firework sparkler jets directly off an illuminated letter/word's
     * live screen coordinates so GSAP text reveals look actively written by fireworks.
     */
    const sparkAtElement = (el: HTMLElement | null, palette: PaletteKey, intensity = 1) => {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) return;
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const colors = PALETTES[palette];
      const count = Math.round((width < 640 ? 11 : 16) * intensity);

      for (let i = 0; i < count; i++) {
        if (sparks.length >= MAX_SPARKS) break;
        const ang = Math.random() * Math.PI * 2;
        const spd = (1.1 + Math.random() * 3.1) * intensity;
        sparks.push({
          x: cx + (Math.random() - 0.5) * rect.width * 0.45,
          y: cy + (Math.random() - 0.5) * rect.height * 0.35,
          prevX: cx,
          prevY: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 0.5,
          color: pick(colors),
          alpha: 0.95,
          decay: 0.024 + Math.random() * 0.02,
          gravity: 0.055,
          drag: 0.945,
          size: 1.15 + Math.random() * 0.85,
          twinkle: true,
          crackleAt: -1,
          crossetteAt: -1,
          phase: Math.random() * Math.PI * 2,
        });
      }
    };

    const launchBarrage = (count: number, forcedPalette?: PaletteKey) => {
      const shellTypes: ShellType[] = ['chrysanthemum', 'willow', 'doubleRing', 'crackle', 'palm', 'crossette'];
      for (let i = 0; i < count; i++) {
        const delayMs = i * 155 + Math.random() * 85;
        window.setTimeout(() => {
          const ratioX = count === 1 ? 0.5 : 0.08 + (i / Math.max(1, count - 1)) * 0.84;
          const tx = width * Math.max(0.06, Math.min(0.94, ratioX + (Math.random() - 0.5) * 0.08));
          const ty = height * (0.1 + Math.random() * 0.42);
          launchRocket(
            tx,
            ty,
            forcedPalette || pick(ALL_SHOW_PALETTES),
            pick(shellTypes),
            0.85 + Math.random() * 0.45,
          );
        }, delayMs);
      }
    };

    engineRef.current = { launchRocket, sparkAtElement, launchBarrage };

    // Interactive click/tap launches a vibrant double firework shell anywhere in the sky
    const handleCanvasPointer = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && target.closest('button, a')) return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = Math.min(height * 0.82, Math.max(height * 0.08, e.clientY - rect.top));
      const pal = pick(ALL_SHOW_PALETTES);
      launchRocket(x, y, pal, pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle', 'crossette']), 1.15);
    };
    window.addEventListener('pointerdown', handleCanvasPointer);

    // ─────────────────────────────────────────────────────────────────────────
    // GSAP Master Choreography Timeline (Firework-Written Character & Word Ignitions)
    // ─────────────────────────────────────────────────────────────────────────
    const sparkEase = CustomEase.create('fwSpark', 'M0,0 C0.12,0.88 0.28,1.14 0.52,1.02 0.72,0.96 0.86,1 1,1');

    const gsapCtx = gsap.context(() => {
      const root = stageRef.current;
      if (!root) return;

      const brandChars = Array.from(root.querySelectorAll<HTMLElement>('[data-fw-group="brand"] [data-fw-char]'));
      const titleChars = Array.from(root.querySelectorAll<HTMLElement>('[data-fw-group="title"] [data-fw-char]'));
      const yearChars = Array.from(root.querySelectorAll<HTMLElement>('[data-fw-group="year"] [data-fw-char]'));
      const giftWords = Array.from(root.querySelectorAll<HTMLElement>('[data-fw-group="gift"] [data-fw-word]'));
      const ownerWords = Array.from(root.querySelectorAll<HTMLElement>('[data-fw-group="owner"] [data-fw-word]'));

      gsap.set([...brandChars, ...titleChars, ...yearChars, ...giftWords, ...ownerWords], {
        opacity: 0,
        scale: 1.4,
        y: -10,
      });

      const tl = gsap.timeline();

      // 0.0s: Grand opening fan barrage across the night sky
      tl.call(() => {
        setPhaseLabel('PHASE 01 · GRAND IGNITION');
        launchBarrage(5, 'cyanGold');
      }, [], 0.15);

      // 1.3s: Launch brand rockets, then spark-write "MY MICKEY AI" letter by letter
      tl.call(() => {
        launchRocket(width * 0.24, height * 0.18, 'cyanGold', 'doubleRing', 1.05);
        launchRocket(width * 0.76, height * 0.18, 'cyanGold', 'doubleRing', 1.05);
        launchRocket(width * 0.5, height * 0.16, 'cyanGold', 'crackle', 1.15);
      }, [], 1.3);

      tl.call(() => setPhaseLabel('MY MICKEY AI'), [], 2.05);

      brandChars.forEach((charEl, idx) => {
        const at = 2.05 + idx * 0.1;
        tl.to(
          charEl,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.48,
            ease: sparkEase,
            onStart: () => sparkAtElement(charEl, 'cyanGold', 0.95),
          },
          at,
        );
      });

      // 3.8s: Show discreet Skip + sweeping willow symphony
      tl.call(() => {
        setShowSkip(true);
        launchRocket(width * 0.12, height * 0.25, 'emeraldGold', 'willow', 1.2);
        launchRocket(width * 0.88, height * 0.25, 'royalViolet', 'willow', 1.2);
        launchRocket(width * 0.35, height * 0.14, 'celebration', 'crossette', 1.0);
        launchRocket(width * 0.65, height * 0.14, 'year2027', 'crossette', 1.0);
      }, [], 3.8);

      // 5.5s: Grand multi-color salvo before HAPPY NEW YEAR
      tl.call(() => {
        setPhaseLabel('PHASE 02 · CELEBRATION');
        launchBarrage(6, 'celebration');
      }, [], 5.5);

      // 6.6s: Spark-write "HAPPY NEW YEAR" letter by letter with sparkling jets
      titleChars.forEach((charEl, idx) => {
        const at = 6.65 + idx * 0.105;
        tl.to(
          charEl,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.52,
            ease: sparkEase,
            onStart: () => sparkAtElement(charEl, 'celebration', 1.15),
          },
          at,
        );
      });

      // 8.6s: Framing palm + double-ring burst
      tl.call(() => {
        launchRocket(width * 0.14, height * 0.36, 'year2027', 'palm', 1.15);
        launchRocket(width * 0.86, height * 0.36, 'year2027', 'palm', 1.15);
        launchRocket(width * 0.28, height * 0.2, 'royalViolet', 'doubleRing', 1.1);
        launchRocket(width * 0.72, height * 0.2, 'cyanGold', 'doubleRing', 1.1);
      }, [], 8.6);

      // 9.8s: Huge royal-gold barrage & dramatic spark-write of "2 0 2 7"
      tl.call(() => {
        setPhaseLabel('HAPPY NEW YEAR 2027');
        launchBarrage(5, 'year2027');
      }, [], 9.8);

      yearChars.forEach((charEl, idx) => {
        const at = 10.6 + idx * 0.32;
        tl.to(
          charEl,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.65,
            ease: sparkEase,
            onStart: () => {
              sparkAtElement(charEl, 'year2027', 1.55);
              const r = charEl.getBoundingClientRect();
              spawnBurst(
                r.left + r.width / 2,
                r.top + r.height / 2,
                'year2027',
                idx % 2 === 0 ? 'crackle' : 'willow',
                0.78,
              );
            },
          },
          at,
        );
      });

      // 12.6s: Rich mid-show golden willow + crossette sky showcase
      tl.call(() => {
        launchRocket(width * 0.1, height * 0.2, 'year2027', 'willow', 1.25);
        launchRocket(width * 0.9, height * 0.2, 'year2027', 'willow', 1.25);
        launchRocket(width * 0.24, height * 0.45, 'emeraldGold', 'crossette', 1.05);
        launchRocket(width * 0.76, height * 0.45, 'roseGold', 'crossette', 1.05);
      }, [], 12.6);

      // 14.3s: Phase 3A — Warm golden blossoms + spark-write "A Special New Year Gift, Crafted Only for You"
      tl.call(() => {
        setPhaseLabel('PHASE 03 · YOUR GIFT');
        launchRocket(width * 0.18, height * 0.56, 'warmGift', 'willow', 1.05);
        launchRocket(width * 0.82, height * 0.56, 'warmGift', 'willow', 1.05);
      }, [], 14.3);

      giftWords.forEach((wordEl, idx) => {
        const at = 15.0 + idx * 0.2;
        tl.to(
          wordEl,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.52,
            ease: 'power3.out',
            onStart: () => sparkAtElement(wordEl, 'warmGift', 0.85),
          },
          at,
        );
      });

      // 17.4s: Phase 3B — Rose-gold celebration + spark-write "❤️ Miss Raschadaphorn Lapa ❤️"
      tl.call(() => {
        launchRocket(width * 0.16, height * 0.65, 'roseGold', 'doubleRing', 1.1);
        launchRocket(width * 0.84, height * 0.65, 'roseGold', 'doubleRing', 1.1);
        launchRocket(width * 0.5, height * 0.15, 'roseGold', 'willow', 1.15);
      }, [], 17.4);

      ownerWords.forEach((wordEl, idx) => {
        const at = 18.1 + idx * 0.24;
        tl.to(
          wordEl,
          {
            opacity: 1,
            scale: 1,
            y: 0,
            duration: 0.6,
            ease: sparkEase,
            onStart: () => sparkAtElement(wordEl, 'roseGold', 1.15),
          },
          at,
        );
      });

      // 19.8s: GRAND FINALE — Full-sky layered multi-stage barrage
      tl.call(() => {
        setPhaseLabel('GRAND FINALE · 2027');
        launchBarrage(7);
      }, [], 19.8);

      tl.call(() => {
        launchBarrage(6, 'year2027');
      }, [], 21.1);

      // 22.0s: Reveal Open Your Gift CTA
      tl.call(() => {
        setPhaseLabel('YOUR GIFT IS READY');
        setShowGiftCta(true);
        setShowSkip(false);
      }, [], 22.0);
    }, stageRef);

    // ─────────────────────────────────────────────────────────────────────────
    // High-FPS Continuous Fireworks Render Loop (Rich, Layered, Never Empty)
    // ─────────────────────────────────────────────────────────────────────────
    const startTime = performance.now();
    let lastAmbientAt = 2.6;
    let rafId = 0;

    ctx.fillStyle = '#02030a';
    ctx.fillRect(0, 0, width, height);

    const animate = (now: number) => {
      const elapsedSec = (now - startTime) / 1000;

      // Continuous rich background fireworks throughout AND after the show (dense, lively sky!)
      const interval = elapsedSec < 22.5 ? 1.15 : 0.85;
      if (elapsedSec - lastAmbientAt > interval + Math.random() * 0.55) {
        lastAmbientAt = elapsedSec;
        const burstCount = Math.random() < 0.45 ? 2 : 1;
        for (let b = 0; b < burstCount; b++) {
          // Prefer full sky spread with crisp framing along upper/left/right/lower horizon
          const lane = Math.random();
          const tx =
            lane < 0.36
              ? width * (0.06 + Math.random() * 0.24)
              : lane < 0.72
                ? width * (0.7 + Math.random() * 0.24)
                : width * (0.28 + Math.random() * 0.44);
          const ty =
            lane >= 0.72
              ? height * (0.08 + Math.random() * 0.14)
              : height * (0.1 + Math.random() * 0.46);
          launchRocket(
            tx,
            ty,
            pick(ALL_SHOW_PALETTES),
            pick(['chrysanthemum', 'willow', 'doubleRing', 'crackle', 'palm', 'crossette']),
            0.85 + Math.random() * 0.45,
          );
        }
      }

      // Midnight trail fade (clean contrast, glowing streaks without muddiness)
      ctx.globalCompositeOperation = 'source-over';
      ctx.fillStyle = 'rgba(2, 4, 12, 0.22)';
      ctx.fillRect(0, 0, width, height);

      // Subtle dynamic sky flashes reflecting burst hues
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

      // Twinkling deep-night starfield
      for (let i = 0; i < stars.length; i++) {
        const s = stars[i];
        const tw = 0.45 + 0.55 * Math.sin(elapsedSec * s.speed + s.phase);
        ctx.fillStyle = `rgba(226, 241, 255, ${(s.alpha * tw * 0.75).toFixed(3)})`;
        ctx.fillRect(s.x, s.y, s.r, s.r);
      }

      ctx.globalCompositeOperation = 'lighter';

      // Ascending luminous rockets
      for (let i = rockets.length - 1; i >= 0; i--) {
        const r = rockets[i];
        r.trail.push({ x: r.x, y: r.y });
        if (r.trail.length > 10) r.trail.shift();

        r.x += r.vx;
        r.y += r.vy;
        r.vy += 0.046;

        if (r.trail.length > 1) {
          ctx.beginPath();
          ctx.moveTo(r.trail[0].x, r.trail[0].y);
          for (let t = 1; t < r.trail.length; t++) {
            ctx.lineTo(r.trail[t].x, r.trail[t].y);
          }
          ctx.strokeStyle = r.color;
          ctx.lineWidth = 1.75;
          ctx.globalAlpha = 0.85;
          ctx.stroke();
        }

        const sp = getSprite(r.color);
        ctx.globalAlpha = 0.92;
        ctx.drawImage(sp, r.x - 8, r.y - 8, 16, 16);

        if (Math.random() < 0.55 && sparks.length < MAX_SPARKS) {
          sparks.push({
            x: r.x,
            y: r.y,
            prevX: r.x,
            prevY: r.y,
            vx: (Math.random() - 0.5) * 0.9,
            vy: 0.5 + Math.random() * 1.1,
            color: '#fef08a',
            alpha: 0.72,
            decay: 0.048,
            gravity: 0.03,
            drag: 0.95,
            size: 1.15,
            twinkle: false,
            crackleAt: -1,
            crossetteAt: -1,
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

      // Rich layered pyrotechnic sparks, golden willow trails, crackles & crossettes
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

        // Secondary crackle glitter pops
        if (s.crackleAt > 0 && s.alpha <= s.crackleAt) {
          s.crackleAt = -1;
          for (let c = 0; c < 4; c++) {
            if (sparks.length >= MAX_SPARKS) break;
            const ang = Math.random() * Math.PI * 2;
            const spd = 0.8 + Math.random() * 1.9;
            sparks.push({
              x: s.x,
              y: s.y,
              prevX: s.x,
              prevY: s.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: '#ffffff',
              alpha: 0.9,
              decay: 0.052,
              gravity: 0.02,
              drag: 0.94,
              size: 1.25,
              twinkle: true,
              crackleAt: -1,
              crossetteAt: -1,
              phase: Math.random() * 6,
            });
          }
        }

        // 4-way crossette split
        if (s.crossetteAt > 0 && s.alpha <= s.crossetteAt) {
          s.crossetteAt = -1;
          for (let c = 0; c < 4; c++) {
            if (sparks.length >= MAX_SPARKS) break;
            const ang = (c * Math.PI) / 2 + Math.PI / 4;
            const spd = 1.6 + Math.random() * 0.7;
            sparks.push({
              x: s.x,
              y: s.y,
              prevX: s.x,
              prevY: s.y,
              vx: Math.cos(ang) * spd,
              vy: Math.sin(ang) * spd,
              color: s.color,
              alpha: 0.92,
              decay: 0.022,
              gravity: 0.04,
              drag: 0.96,
              size: 1.4,
              twinkle: true,
              crackleAt: -1,
              crossetteAt: -1,
              phase: Math.random() * 6,
            });
          }
        }

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        const flicker = s.twinkle ? 0.45 + 0.55 * Math.sin(elapsedSec * 22 + s.phase) : 1;
        const drawAlpha = Math.max(0, Math.min(0.92, s.alpha * flicker));

        ctx.beginPath();
        ctx.moveTo(s.prevX, s.prevY);
        ctx.lineTo(s.x, s.y);
        ctx.strokeStyle = s.color;
        ctx.lineWidth = Math.max(0.85, s.size * 0.7);
        ctx.globalAlpha = drawAlpha * 0.88;
        ctx.stroke();

        const sp = getSprite(s.color);
        const rad = s.size * 2.25;
        ctx.globalAlpha = drawAlpha;
        ctx.drawImage(sp, s.x - rad, s.y - rad, rad * 2, rad * 2);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      gsapCtx.revert();
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointerdown', handleCanvasPointer);
      window.removeEventListener('pointerdown', handleFirstGestureUnlock);
      window.removeEventListener('keydown', handleFirstGestureUnlock);
      sound.dispose();
    };
  }, []);

  const renderAnimatedChars = (text: string, spanClassName: string) =>
    Array.from(text).map((ch, idx) =>
      ch === ' ' ? (
        <span key={`sp-${idx}`} className="inline-block w-[0.34em]" aria-hidden="true">
          &nbsp;
        </span>
      ) : (
        <span
          key={`${ch}-${idx}`}
          data-fw-char="true"
          className={`inline-block will-change-transform ${spanClassName}`}
        >
          {ch}
        </span>
      ),
    );

  const renderAnimatedWords = (text: string, spanClassName: string) =>
    text.split(' ').map((word, idx, arr) => (
      <React.Fragment key={`${word}-${idx}`}>
        <span data-fw-word="true" className={`inline-block will-change-transform ${spanClassName}`}>
          {word}
        </span>
        {idx < arr.length - 1 ? ' ' : null}
      </React.Fragment>
    ));

  return (
    <main
      aria-label="My Mickey AI Happy New Year 2027 Fireworks Gift"
      className={`fixed inset-0 h-[100dvh] w-screen overflow-hidden bg-[#02030a] select-none transition-opacity duration-300 ${
        isLeaving ? 'opacity-0' : 'opacity-100'
      }`}
    >
      {/* Layer 0: Rich, Grand Multi-Stage HTML5 Fireworks Canvas */}
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 block h-full w-full cursor-pointer"
        aria-hidden="true"
      />

      {/* Refined Soft Center Readability Scrim (Keeps Fireworks Vivid While Text Stays Razor-Sharp) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5] bg-[radial-gradient(ellipse_at_center,rgba(2,4,12,0.56)_0%,rgba(2,4,12,0.22)_46%,rgba(2,4,12,0)_76%)]"
      />

      {/* Layer 1: GSAP Firework-Written Razor-Sharp Illuminated Typography */}
      <div
        ref={stageRef}
        className="pointer-events-none relative z-10 flex h-full w-full flex-col items-center justify-center px-5 pt-14 pb-28 sm:px-8 sm:pt-16 sm:pb-32 text-center"
      >
        <div className="mx-auto flex w-full max-w-3xl flex-col items-center gap-3 sm:gap-4">
          {/* 1. MY MICKEY AI */}
          <div
            data-firework-line="brand"
            data-fw-group="brand"
            aria-label={GIFT_CONFIG.brandLine}
            className="font-bold uppercase tracking-[0.24em] sm:tracking-[0.32em] text-base sm:text-xl md:text-2xl"
            style={{
              fontFamily: "'Orbitron', ui-monospace, sans-serif",
              filter: 'drop-shadow(0 0 8px rgba(34,211,238,0.45))',
            }}
          >
            {renderAnimatedChars(
              GIFT_CONFIG.brandLine,
              'bg-gradient-to-r from-[#67e8f9] via-[#fef08a] to-[#34d399] bg-clip-text text-transparent',
            )}
          </div>

          {/* 2. HAPPY NEW YEAR */}
          <h1
            data-firework-line="celebration"
            data-fw-group="title"
            aria-label={GIFT_CONFIG.celebrationLine1}
            className="mt-1 sm:mt-2 whitespace-nowrap font-extrabold uppercase tracking-[0.12em] sm:tracking-[0.18em] text-[clamp(1.4rem,6.1vw,3.35rem)] leading-tight"
            style={{
              fontFamily: "'Orbitron', system-ui, sans-serif",
              filter: 'drop-shadow(0 2px 10px rgba(250,204,21,0.36))',
            }}
          >
            {renderAnimatedChars(
              GIFT_CONFIG.celebrationLine1,
              'bg-gradient-to-r from-[#fef9c3] via-[#fde047] to-[#67e8f9] bg-clip-text text-transparent',
            )}
          </h1>

          {/* 3. 2027 */}
          <div
            data-firework-line="year"
            data-fw-group="year"
            aria-label={GIFT_CONFIG.celebrationLine2}
            className="font-black tracking-[0.16em] text-[clamp(3.3rem,16.5vw,6.75rem)] leading-none"
            style={{
              fontFamily: "'Orbitron', system-ui, sans-serif",
              filter: 'drop-shadow(0 4px 14px rgba(245,158,11,0.45))',
            }}
          >
            {renderAnimatedChars(
              GIFT_CONFIG.celebrationLine2,
              'bg-gradient-to-b from-[#fffbeb] via-[#fde047] to-[#f59e0b] bg-clip-text text-transparent',
            )}
          </div>

          {/* 4. A Special New Year Gift, Crafted Only for You */}
          <p
            data-firework-line="gift"
            data-fw-group="gift"
            className="mt-2 sm:mt-3 max-w-md sm:max-w-xl font-sans font-medium tracking-[0.04em] text-sm sm:text-lg md:text-xl leading-relaxed text-[#fef3c7]"
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.88), 0 0 12px rgba(253,224,71,0.3)',
            }}
          >
            {renderAnimatedWords(GIFT_CONFIG.giftMessage, '')}
          </p>

          {/* 5. ❤️ Miss Raschadaphorn Lapa ❤️ */}
          <p
            data-firework-line="owner"
            data-fw-group="owner"
            className="mt-0.5 font-sans font-semibold tracking-[0.06em] text-base sm:text-xl md:text-2xl leading-snug text-[#fecdd3]"
            style={{
              textShadow: '0 2px 10px rgba(0,0,0,0.92), 0 0 14px rgba(251,113,133,0.45)',
            }}
          >
            {renderAnimatedWords(GIFT_CONFIG.ownerDedication, '')}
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

      {/* Lower-Center Gift Reveal Action (Minimalist Plain Text + Rotating Color-Ring Gift Icon) */}
      <div
        className={`pointer-events-none fixed inset-x-0 bottom-5 sm:bottom-9 z-20 flex flex-col items-center justify-center px-4 transition-all duration-1000 ease-out ${
          showGiftCta ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-5'
        }`}
      >
        <div className={showGiftCta ? 'pointer-events-auto' : 'pointer-events-none'}>
          <EmbeddedRippleAction
            label={GIFT_CONFIG.ctaLabel}
            onClick={navigateHome}
            iconName="gift"
            accent="amber"
            size="lg"
            disabled={!showGiftCta || isLeaving}
            trackId="firework_open_gift"
            ariaLabel="Open Your Gift"
          />
        </div>

        {!reducedMotion && showGiftCta && (
          <span className="mt-2.5 text-[9.5px] font-mono uppercase tracking-[0.18em] text-zinc-400/80">
            Tap anywhere in the sky for more fireworks
          </span>
        )}
      </div>

      {/* Ultra-Discreet Skip Option (Appears gently after 3.8s, hides once Gift CTA is revealed) */}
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
