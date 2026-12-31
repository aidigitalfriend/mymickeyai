'use client';

import React, { useEffect, useRef } from 'react';

export type EcgActivityKind = 'idle' | 'text' | 'code' | 'image' | 'tool' | 'voice';

interface TokenVelocityEcgBarProps {
  /** True while AI is generating, streaming, invoking tools, or speaking */
  isActive: boolean;
  /** Monotonic character/token progress counter used to measure real streaming velocity */
  streamChars: number;
  /** Activity type influences spike crispness & waveform energy */
  activityKind?: EcgActivityKind;
  /** Slim inline mode fitted tightly inside the single composer toolbar row */
  compact?: boolean;
}

/**
 * Generates an authentic P-Q-R-S-T hospital ECG cardiac pulse wave for phase t in [0, 1).
 * Multi-peak sharp R-wave with crisp Q/S dips and smooth P/T humps.
 */
function ecgWaveform(phase: number, amplitude: number, secondaryEnergy: number): number {
  const t = ((phase % 1) + 1) % 1;

  // P-wave (small gentle precursor bump)
  const p = 0.16 * Math.exp(-Math.pow((t - 0.18) / 0.042, 2));
  // Q-wave (sharp downward dip)
  const q = -0.22 * Math.exp(-Math.pow((t - 0.32) / 0.014, 2));
  // R-wave (tall, razor-sharp upward heartbeat spike)
  const r = 1.0 * Math.exp(-Math.pow((t - 0.365) / 0.015, 2));
  // S-wave (crisp downward undershoot)
  const s = -0.42 * Math.exp(-Math.pow((t - 0.415) / 0.018, 2));
  // T-wave (smooth recovery hump)
  const tw = 0.28 * Math.exp(-Math.pow((t - 0.59) / 0.062, 2));
  // High-frequency harmonic ripple during heavy code/image/tool bursts
  const ripple =
    secondaryEnergy > 0.05
      ? secondaryEnergy * 0.14 * Math.sin(t * Math.PI * 18) * Math.exp(-Math.pow((t - 0.42) / 0.22, 2))
      : 0;

  return (p + q + r + s + tw + ripple) * amplitude;
}

/**
 * HD Multi-Color Hospital ECG / Heartbeat Token-Velocity Monitor
 * - Calm, glowing flat/resting baseline when idle.
 * - Dynamically spikes like a real-time hospital ECG monitor in multi-color neon gradients
 *   (cyan -> emerald -> amber -> magenta) reacting live to actual token velocity & AI work.
 * - GPU-smooth Retina `<canvas>` with zero layout shift and prefers-reduced-motion support.
 */
export const TokenVelocityEcgBar: React.FC<TokenVelocityEcgBarProps> = ({
  isActive,
  streamChars,
  activityKind = 'idle',
  compact = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const liveRef = useRef({
    isActive,
    streamChars,
    prevChars: streamChars,
    activityKind,
    velocity: 0, // smoothed normalized intensity [0 .. 1.35]
    charRateCps: 0, // exponential moving average of visible chars/sec
    lastCharChangeMs: 0,
  });

  useEffect(() => {
    const now = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const state = liveRef.current;
    const delta = Math.max(0, streamChars - state.prevChars);
    if (delta > 0) {
      const elapsedSec = state.lastCharChangeMs > 0
        ? Math.max(0.016, Math.min(1.0, (now - state.lastCharChangeMs) / 1000))
        : 0.05;
      const instantCps = delta / elapsedSec;
      state.charRateCps = state.charRateCps * 0.65 + instantCps * 0.35;
      // Scale ECG amplitude directly to real visible output rate (slow prose -> moderate, fast code -> tall spikes)
      const rateBoost = Math.min(1.32, 0.58 + Math.log1p(state.charRateCps / 18) * 0.28);
      state.velocity = Math.max(state.velocity, rateBoost);
      state.lastCharChangeMs = now;
    } else if (!isActive) {
      state.charRateCps = 0;
    }
    state.prevChars = streamChars;
    state.streamChars = streamChars;
    state.isActive = isActive;
    state.activityKind = activityKind;
  }, [isActive, streamChars, activityKind]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = container.clientWidth || 200;
    let height = container.clientHeight || (compact ? 18 : 34);
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Circular buffer of normalized Y offsets [-1 .. 1] across pixel columns
    let samples = new Float32Array(Math.max(80, Math.floor(width)));
    let writeHead = 0;

    const resize = () => {
      width = Math.max(80, container.clientWidth || 200);
      height = Math.max(compact ? 14 : 28, container.clientHeight || (compact ? 18 : 34));
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const nextLen = Math.max(80, Math.floor(width));
      if (nextLen !== samples.length) {
        const nextSamples = new Float32Array(nextLen);
        const copyCount = Math.min(samples.length, nextLen);
        for (let i = 0; i < copyCount; i++) {
          nextSamples[i] = samples[i];
        }
        samples = nextSamples;
        writeHead = writeHead % nextLen;
      }
    };

    resize();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(container);

    const drawStaticBaseline = () => {
      ctx.clearRect(0, 0, width, height);
      const midY = Math.round(height * 0.56);
      const grad = ctx.createLinearGradient(0, 0, width, 0);
      grad.addColorStop(0, 'rgba(0, 240, 255, 0.35)');
      grad.addColorStop(0.5, 'rgba(0, 255, 136, 0.55)');
      grad.addColorStop(1, 'rgba(0, 240, 255, 0.35)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();
    };

    if (prefersReduced) {
      drawStaticBaseline();
      return () => {
        ro?.disconnect();
      };
    }

    let rafId = 0;
    let lastTime = performance.now();
    let beatPhase = 0;
    let pixelCarry = 0;

    const animate = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.004, (now - lastTime) / 1000));
      lastTime = now;

      const state = liveRef.current;
      const msSinceChar = state.lastCharChangeMs > 0 ? now - state.lastCharChangeMs : Infinity;
      const activelyTypingVisible = msSinceChar < 360;

      // Decay smoothed char rate gently when pauses happen between chunks
      if (msSinceChar > 140) {
        state.charRateCps *= Math.max(0, 1 - dt * 3.8);
      }

      // Target energy:
      // - 0 when completely idle (returns smoothly to calm flatline ONLY after final token renders)
      // - Alive thinking floor while waiting on upstream/tools
      // - Rate-driven vigorous ECG spikes while visible words/code are actively streaming
      let targetEnergy = 0;
      if (state.isActive) {
        const waitingFloor =
          state.activityKind === 'image'
            ? 0.88
            : state.activityKind === 'voice'
              ? 0.72
              : state.activityKind === 'tool'
                ? 0.56
                : 0.46;
        const rateEnergy = activelyTypingVisible
          ? Math.min(1.32, 0.64 + Math.log1p(state.charRateCps / 22) * 0.26 + (state.activityKind === 'code' ? 0.12 : 0))
          : 0;
        targetEnergy = Math.max(waitingFloor, rateEnergy);
      } else if (activelyTypingVisible && msSinceChar < 180) {
        targetEnergy = Math.min(0.65, state.velocity * 0.75);
      }

      // Smooth attack when tokens surge; clean hospital-monitor decay to flatline on completion
      const lerpRate = targetEnergy > state.velocity ? 12.0 : state.isActive ? 4.2 : 4.8;
      state.velocity += (targetEnergy - state.velocity) * Math.min(1, dt * lerpRate);
      if (!state.isActive && !activelyTypingVisible && state.velocity < 0.012) {
        state.velocity = 0;
      }

      const energy = state.velocity;
      // Sweep speed: calm resting scan (52 px/s) -> energetic heartbeat sweep (115–195 px/s)
      const sweepPxPerSec = energy > 0.02 ? 105 + energy * 85 : 54;
      // Heartbeat frequency: faster beats when tokens stream quickly
      const beatsPerSec = energy > 0.02 ? 1.55 + energy * 1.45 : 0.75;

      pixelCarry += sweepPxPerSec * dt;
      const steps = Math.min(12, Math.floor(pixelCarry));
      pixelCarry -= steps;

      const len = samples.length;
      for (let s = 0; s < steps; s++) {
        beatPhase = (beatPhase + (beatsPerSec * dt) / Math.max(1, steps)) % 1;
        let val = 0;
        if (energy > 0.015) {
          const amp = Math.min(0.96, energy * 0.88);
          val = ecgWaveform(beatPhase, amp, Math.max(0, energy - 0.55));
        } else {
          // Ultra-calm flat resting baseline with negligible micro-hum
          val = Math.sin(now * 0.002 + writeHead * 0.02) * 0.012;
        }
        samples[writeHead] = val;
        writeHead = (writeHead + 1) % len;
      }

      // ── Render HD Hospital Monitor ──────────────────────────────────────
      ctx.clearRect(0, 0, width, height);

      // Subtle medical oscilloscope micro-grid
      ctx.strokeStyle = compact ? 'rgba(0, 240, 255, 0.045)' : 'rgba(0, 240, 255, 0.055)';
      ctx.lineWidth = 1;
      const midY = height * (compact ? 0.58 : 0.6);
      const ampPx = height * (compact ? 0.44 : 0.48);

      ctx.beginPath();
      ctx.moveTo(0, Math.round(midY) + 0.5);
      ctx.lineTo(width, Math.round(midY) + 0.5);
      if (!compact) {
        for (let gx = 28; gx < width; gx += 28) {
          ctx.moveTo(gx + 0.5, 2);
          ctx.lineTo(gx + 0.5, height - 2);
        }
      }
      ctx.stroke();

      // Multi-color neon gradient across the waveform (cyan -> emerald -> amber -> magenta)
      const strokeGrad = ctx.createLinearGradient(0, 0, width, 0);
      if (energy > 0.04) {
        strokeGrad.addColorStop(0, '#00f0ff');
        strokeGrad.addColorStop(0.32, '#00ff88');
        strokeGrad.addColorStop(0.64, '#fbbf24');
        strokeGrad.addColorStop(0.86, '#f43f5e');
        strokeGrad.addColorStop(1, '#e879f9');
      } else {
        strokeGrad.addColorStop(0, 'rgba(0, 240, 255, 0.35)');
        strokeGrad.addColorStop(0.5, 'rgba(0, 255, 136, 0.62)');
        strokeGrad.addColorStop(1, 'rgba(0, 240, 255, 0.35)');
      }

      // Hospital oscilloscope erase gap right ahead of the moving scan head
      const gapWidth = Math.max(10, Math.min(22, Math.floor(len * 0.045)));

      // Draw continuous waveform segments cleanly skipping the erase gap
      const drawTrace = (lineWidth: number, alpha: number) => {
        ctx.save();
        ctx.strokeStyle = strokeGrad;
        ctx.lineWidth = lineWidth;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';
        ctx.globalAlpha = alpha;

        let drawing = false;
        ctx.beginPath();
        for (let x = 0; x < len; x++) {
          const ahead = (x - writeHead + len) % len;
          if (ahead < gapWidth) {
            if (drawing) {
              ctx.stroke();
              ctx.beginPath();
              drawing = false;
            }
            continue;
          }
          const px = (x / (len - 1)) * width;
          const pad = compact ? 1.5 : 3;
          const py = Math.max(pad, Math.min(height - pad, midY - samples[x] * ampPx));
          if (!drawing) {
            ctx.moveTo(px, py);
            drawing = true;
          } else {
            ctx.lineTo(px, py);
          }
        }
        if (drawing) ctx.stroke();
        ctx.restore();
      };

      // Soft neon bloom under-trace + razor-sharp HD primary trace
      drawTrace(energy > 0.04 ? (compact ? 3.2 : 4.2) : (compact ? 2.2 : 2.6), energy > 0.04 ? 0.26 : 0.18);
      drawTrace(energy > 0.04 ? (compact ? 1.55 : 1.85) : (compact ? 1.2 : 1.35), energy > 0.04 ? 0.98 : 0.8);

      // Luminous leading phosphor scanner dot right at the writeHead
      const headIdx = (writeHead - 1 + len) % len;
      const headX = (headIdx / (len - 1)) * width;
      const headPad = compact ? 1.5 : 3;
      const headY = Math.max(headPad, Math.min(height - headPad, midY - samples[headIdx] * ampPx));
      const dotR = energy > 0.04 ? (compact ? 4.5 : 6.5) : (compact ? 3.2 : 4.2);
      const glow = ctx.createRadialGradient(headX, headY, 0, headX, headY, dotR);
      glow.addColorStop(0, '#ffffff');
      glow.addColorStop(0.35, energy > 0.04 ? '#00ff88' : '#00f0ff');
      glow.addColorStop(1, 'rgba(0, 240, 255, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(headX, headY, dotR, 0, Math.PI * 2);
      ctx.fill();

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      ro?.disconnect();
    };
  }, [compact]);

  if (compact) {
    return (
      <div
        ref={containerRef}
        data-ecg-velocity-bar="true"
        data-ecg-compact="true"
        data-ecg-active={isActive ? 'true' : 'false'}
        data-ecg-chars={streamChars}
        data-ecg-kind={activityKind}
        aria-label={isActive ? 'AI generation waveform active' : 'AI generation waveform idle'}
        className="relative w-full h-[18px] rounded bg-[#02060c]/85 overflow-hidden select-none"
      >
        <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      data-ecg-velocity-bar="true"
      data-ecg-active={isActive ? 'true' : 'false'}
      aria-label={isActive ? 'AI generation waveform active' : 'AI generation waveform idle'}
      className="relative w-full h-[32px] sm:h-[36px] bg-[#02050a] border-b border-slate-800/80 overflow-hidden select-none"
    >
      <canvas ref={canvasRef} className="block w-full h-full" aria-hidden="true" />
      <div className="pointer-events-none absolute top-1 right-2.5 flex items-center gap-1.5 font-mono text-[8.5px] uppercase tracking-[0.18em]">
        <span
          className={`h-1.5 w-1.5 rounded-full transition-colors duration-300 ${
            isActive
              ? 'bg-[#00ff88] shadow-[0_0_8px_#00ff88] animate-pulse'
              : 'bg-cyan-400/55 shadow-[0_0_5px_rgba(34,211,238,0.45)]'
          }`}
          aria-hidden="true"
        />
        <span className={isActive ? 'text-emerald-300/90 font-bold' : 'text-cyan-400/55'}>
          {isActive
            ? activityKind === 'image'
              ? 'RENDER'
              : activityKind === 'code'
                ? 'SYNTH'
                : activityKind === 'tool'
                  ? 'TOOL'
                  : activityKind === 'voice'
                    ? 'VOICE'
                    : 'LIVE'
            : 'IDLE'}
        </span>
      </div>
    </div>
  );
};

export default TokenVelocityEcgBar;
