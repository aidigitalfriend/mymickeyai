import React, { useState, useEffect, useCallback } from 'react';
import {
  CreditCard,
  ShieldCheck,
  ShieldAlert,
  Building2,
  Globe,
  Award,
  Loader2,
  Search,
  Lock,
  Fingerprint,
  Cpu,
  Monitor,
  Wifi,
  RefreshCw,
  Eye,
  Volume2,
  CheckCircle2,
  AlertTriangle,
  XCircle,
} from 'lucide-react';
import { hashString, safeApiGet, safeApiPost, isValidIp } from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, RadialGauge } from './toolComponents';

// ─────────────────────────────────────────────────────────────────────────────
// 10. Card BIN Checker (/tools/bin-checker)
// Never logs, stores, or transmits full card numbers — only first 6–8 digits.
// ─────────────────────────────────────────────────────────────────────────────
type CardNetwork = 'Visa' | 'Mastercard' | 'Amex' | 'Discover' | 'JCB' | 'UnionPay' | 'Unknown';

interface BinLookupResult {
  bin: string;
  maskedDisplay: string;
  network: CardNetwork;
  type: 'Credit' | 'Debit' | 'Prepaid';
  tier: string;
  issuer: string;
  issuerUrl?: string;
  country: string;
  countryCode: string;
  currency: string;
  mode: 'live' | 'preview';
}

function detectCardNetwork(digits: string): CardNetwork {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|222[1-9]|22[3-9]\d|2[3-6]\d{2}|27[01]\d|2720)/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'Amex';
  if (/^(6011|65|64[4-9])/.test(digits)) return 'Discover';
  if (/^(352[89]|35[3-8]\d)/.test(digits)) return 'JCB';
  if (/^62/.test(digits)) return 'UnionPay';
  return 'Unknown';
}

function validateLuhn(digits: string): boolean {
  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (Number.isNaN(d)) return false;
    if (shouldDouble) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    shouldDouble = !shouldDouble;
  }
  return sum % 10 === 0;
}

function buildMaskedDisplay(bin: string, totalLen: number): string {
  const padded = totalLen >= 13 ? bin + '•'.repeat(Math.max(0, totalLen - bin.length)) : `${bin}${'•'.repeat(Math.max(0, 16 - bin.length))}`;
  return padded.replace(/(.{4})/g, '$1 ').trim();
}

const KNOWN_BINS: Record<string, Omit<BinLookupResult, 'bin' | 'maskedDisplay' | 'mode'>> = {
  '424242': { network: 'Visa', type: 'Credit', tier: 'Classic', issuer: 'Stripe Test Issuing Bank', country: 'United States', countryCode: 'US', currency: 'USD' },
  '457173': { network: 'Visa', type: 'Debit', tier: 'Dankort Co-Brand', issuer: 'Jyske Bank A/S', country: 'Denmark', countryCode: 'DK', currency: 'DKK' },
  '555555': { network: 'Mastercard', type: 'Credit', tier: 'Platinum', issuer: 'Test Mastercard Financial', country: 'United States', countryCode: 'US', currency: 'USD' },
  '378282': { network: 'Amex', type: 'Credit', tier: 'Business Gold', issuer: 'American Express', country: 'United States', countryCode: 'US', currency: 'USD' },
  '601111': { network: 'Discover', type: 'Credit', tier: 'Classic', issuer: 'Discover Financial Services', country: 'United States', countryCode: 'US', currency: 'USD' },
  '353011': { network: 'JCB', type: 'Credit', tier: 'Standard', issuer: 'JCB Co., Ltd.', country: 'Japan', countryCode: 'JP', currency: 'JPY' },
  '620000': { network: 'UnionPay', type: 'Debit', tier: 'Classic', issuer: 'China UnionPay Demo Bank', country: 'China', countryCode: 'CN', currency: 'CNY' },
};

function buildBinFallback(bin: string, originalLength: number): BinLookupResult {
  const known = KNOWN_BINS[bin.slice(0, 6)];
  if (known) {
    return {
      bin,
      maskedDisplay: buildMaskedDisplay(bin, originalLength),
      ...known,
      mode: 'preview',
    };
  }
  const h = hashString(bin);
  const network = detectCardNetwork(bin);
  const types: BinLookupResult['type'][] = ['Credit', 'Debit', 'Prepaid'];
  const tiers = ['Classic', 'Gold', 'Platinum', 'Signature', 'Business'];
  const issuers = ['Global Commerce Bank', 'Meridian National Bank', 'Horizon Issuing Corp', 'Pacific Trust Financial'];
  const countries = [
    { name: 'United States', code: 'US', currency: 'USD' },
    { name: 'United Kingdom', code: 'GB', currency: 'GBP' },
    { name: 'Canada', code: 'CA', currency: 'CAD' },
    { name: 'Germany', code: 'DE', currency: 'EUR' },
  ];
  const c = countries[h % countries.length];
  return {
    bin,
    maskedDisplay: buildMaskedDisplay(bin, originalLength),
    network,
    type: types[h % types.length],
    tier: tiers[h % tiers.length],
    issuer: issuers[h % issuers.length],
    country: c.name,
    countryCode: c.code,
    currency: c.currency,
    mode: 'preview',
  };
}

const NETWORK_BADGE: Record<CardNetwork, string> = {
  Visa: 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]',
  Mastercard: 'bg-[#140804] border-orange-500/45 text-orange-400',
  Amex: 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]',
  Discover: 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]',
  JCB: 'bg-[#0c0614] border-violet-400/45 text-violet-300',
  UnionPay: 'bg-[#140507] border-red-500/45 text-red-400',
  Unknown: 'bg-[#04080f] border-slate-700 text-[#94a3b8]',
};

export const BinCheckerTool: React.FC = () => {
  const [rawInput, setRawInput] = useState('424242');
  const [luhnStatus, setLuhnStatus] = useState<'valid' | 'invalid' | 'bin-only'>('bin-only');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<BinLookupResult>(() => buildBinFallback('424242', 6));

  const handleLookup = useCallback(async (overrideInput?: string) => {
    const source = overrideInput ?? rawInput;
    const digitsOnly = source.replace(/\D/g, '');
    if (digitsOnly.length < 6) {
      setError('Enter at least 6 digits (first 6–8 BIN/IIN digits, or a test card number).');
      return;
    }
    setError('');
    // Compute Luhn in-memory ONLY, then immediately discard digits beyond first 8
    const bin = digitsOnly.slice(0, digitsOnly.length >= 8 ? 8 : 6);
    const originalLen = digitsOnly.length;
    if (originalLen >= 13 && originalLen <= 19) {
      setLuhnStatus(validateLuhn(digitsOnly) ? 'valid' : 'invalid');
    } else {
      setLuhnStatus('bin-only');
    }
    // Immediately mask/strip the visible input so full card numbers are never retained in state
    setRawInput(bin);

    setLoading(true);
    const apiData = await safeApiPost<BinLookupResult>('/api/tools/bin-lookup', { bin });
    const resolved =
      apiData && apiData.bin && apiData.issuer
        ? { ...apiData, maskedDisplay: buildMaskedDisplay(bin, originalLen) }
        : buildBinFallback(bin, originalLen);
    setResult(resolved);
    setLoading(false);
  }, [rawInput]);

  const jsonExport = JSON.stringify({ ...result, luhnStatus }, null, 2);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live BIN/IIN lookup active'
            : 'DEV_MOCK telemetry — configure BINLIST_API_KEY in Cloudflare env vars for live issuer lookups'
        }
      />

      <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#031018]/80 border border-[#00f0ff]/35 text-[10.5px] text-[#cbd5e1]">
        <Lock size={14} className="shrink-0 mt-0.5 text-[#00f0ff]" />
        <span>
          Privacy Guarantee: Full card numbers are <strong className="text-[#00ff88]">never stored, logged, or transmitted</strong>. Digits past the first 6–8 BIN/IIN prefix are immediately stripped in your browser after running the local Luhn check.
        </span>
      </div>

      <HudCard accent="amber" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleLookup();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <CreditCard size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              inputMode="numeric"
              autoComplete="off"
              maxLength={23}
              value={rawInput}
              onChange={(e) => {
                // Keep digits and spaces only; avoid keeping excessive input
                setRawInput(e.target.value.replace(/[^\d\s]/g, '').slice(0, 23));
              }}
              placeholder="Enter 6–8 digit BIN (e.g., 424242) or test number"
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] tabular-nums tracking-wider focus:border-[#ffaa00]/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/50 text-[#ffaa00] text-[11px] font-bold uppercase tracking-wider hover:border-[#ffaa00] hover:shadow-[0_0_16px_rgba(255,170,0,0.2)] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Decoding...' : 'Decode BIN'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Test BINs:</span>
          {[
            { label: 'Visa 424242', val: '424242' },
            { label: 'Mastercard 555555', val: '555555' },
            { label: 'Amex 378282', val: '378282' },
            { label: 'Discover 601111', val: '601111' },
            { label: 'JCB 353011', val: '353011' },
          ].map((item) => (
            <button
              key={item.val}
              type="button"
              onClick={() => {
                setRawInput(item.val);
                handleLookup(item.val);
              }}
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#ffaa00] hover:border-[#ffaa00]/45 transition-colors"
            >
              {item.label}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {/* Masked Card Preview Banner */}
      <HudCard accent="amber" className="p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-[10px] text-[#64748b] uppercase tracking-[0.18em]">Masked IIN / BIN Prefix</div>
          <div className="text-xl sm:text-2xl font-bold text-[#e2e8f0] tracking-[0.18em] tabular-nums">
            {result.maskedDisplay}
          </div>
          <div className="text-[10px] text-[#94a3b8]">Prefix queried: <span className="text-[#ffaa00] font-bold">{result.bin}</span></div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold uppercase tracking-widest ${NETWORK_BADGE[result.network]}`}>
            {result.network}
          </span>
          <CopyButton value={jsonExport} label="Copy JSON" compact />
          <DownloadButton filename={`bin-${result.bin}.json`} content={jsonExport} mime="application/json" label="Export" />
        </div>
      </HudCard>

      {/* Smoked-Glass Dossier Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <HudCard accent="cyan" className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#00f0ff]">
            <Building2 size={14} /> Bank / Issuer
          </div>
          <div className="text-sm font-bold text-[#e2e8f0]">{result.issuer}</div>
          <div className="text-[10px] text-[#64748b]">BIN Range: {result.bin}xx</div>
        </HudCard>

        <HudCard accent="violet" className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-300">
            <CreditCard size={14} /> Card Type
          </div>
          <div className="text-sm font-bold text-[#e2e8f0]">{result.type}</div>
          <div className="text-[10px] text-[#64748b]">Network: {result.network}</div>
        </HudCard>

        <HudCard accent="amber" className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#ffaa00]">
            <Award size={14} /> Level / Tier
          </div>
          <div className="text-sm font-bold text-[#e2e8f0]">{result.tier}</div>
          <div className="text-[10px] text-[#64748b]">Issuer product tier</div>
        </HudCard>

        <HudCard accent="emerald" className="p-4 space-y-2">
          <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#00ff88]">
            <Globe size={14} /> Country & Currency
          </div>
          <div className="text-sm font-bold text-[#e2e8f0]">
            {result.country} ({result.countryCode})
          </div>
          <div className="text-[10px] text-[#94a3b8]">Settlement currency: {result.currency}</div>
        </HudCard>

        <HudCard
          accent={luhnStatus === 'valid' ? 'emerald' : luhnStatus === 'invalid' ? 'red' : 'cyan'}
          className="p-4 space-y-2 sm:col-span-2"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.16em] text-[#cbd5e1]">
              {luhnStatus === 'valid' ? (
                <ShieldCheck size={14} className="text-[#00ff88]" />
              ) : luhnStatus === 'invalid' ? (
                <ShieldAlert size={14} className="text-red-400" />
              ) : (
                <Lock size={14} className="text-[#00f0ff]" />
              )}
              Luhn Format Status (Client-Side Only)
            </div>
            <span
              className={`text-[10px] font-bold uppercase tracking-wider ${
                luhnStatus === 'valid'
                  ? 'text-[#00ff88]'
                  : luhnStatus === 'invalid'
                    ? 'text-red-400'
                    : 'text-[#00f0ff]'
              }`}
            >
              {luhnStatus === 'valid' ? 'VALID CHECKSUM' : luhnStatus === 'invalid' ? 'INVALID CHECKSUM' : 'BIN-ONLY PREFIX'}
            </span>
          </div>
          <p className="text-[10.5px] text-[#94a3b8] leading-relaxed">
            {luhnStatus === 'valid'
              ? 'Passed local mod-10 Luhn checksum verification before trailing digits were discarded.'
              : luhnStatus === 'invalid'
                ? 'Failed local mod-10 Luhn checksum verification. Trailing digits were discarded immediately.'
                : 'Showing issuer lookup for the 6–8 digit BIN prefix. Paste a 13–19 digit test number to run the local Luhn checksum validator.'}
          </p>
        </HudCard>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 11. Device Fingerprint & Leak Auditor (/tools/device-fingerprint)
// Runs live in-browser with Web Crypto SHA-256 + WebRTC STUN + WebGL/Canvas
// ─────────────────────────────────────────────────────────────────────────────
type WebRtcStatus = 'SCANNING' | 'CLEAN' | 'LEAK DETECTED' | 'BLOCKED';

interface LeakEnrichment {
  publicIp: string;
  vpn: boolean;
  proxy: boolean;
  tor: boolean;
  hosting: boolean;
  dnsStatus: 'Masked / Secure' | 'Standard Resolver' | 'Unverified';
  isp: string;
  country: string;
  mode: 'live' | 'preview';
}

interface FingerprintReport {
  canvasHash: string;
  webglHash: string;
  gpuVendor: string;
  gpuRenderer: string;
  webrtcStatus: WebRtcStatus;
  webrtcIps: string[];
  audioRate: string;
  audioState: string;
  cpuCores: number | string;
  deviceMemory: string;
  screen: string;
  dpr: number;
  timezone: string;
  language: string;
  languages: string;
  touchPoints: number;
  platformHint: string;
  exposureScore: number;
  leak: LeakEnrichment;
  scannedAt: string;
}

async function sha256Hex(text: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(text);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return hashString(text).toString(16).padStart(16, '0');
}

function captureCanvasSignature(): string {
  try {
    const canvas = document.createElement('canvas');
    canvas.width = 240;
    canvas.height = 60;
    const ctx = canvas.getContext('2d');
    if (!ctx) return 'canvas-unavailable';
    ctx.fillStyle = '#03060b';
    ctx.fillRect(0, 0, 240, 60);
    ctx.fillStyle = '#00f0ff';
    ctx.font = 'bold 14px monospace';
    ctx.fillText('MyMickeyAI // FP Audit 2026', 10, 26);
    ctx.strokeStyle = '#a78bfa';
    ctx.beginPath();
    ctx.arc(200, 30, 18, 0, Math.PI * 1.6);
    ctx.stroke();
    return canvas.toDataURL();
  } catch {
    return 'canvas-blocked';
  }
}

function captureWebglInfo(): { vendor: string; renderer: string; sig: string } {
  try {
    const canvas = document.createElement('canvas');
    const gl = (canvas.getContext('webgl') || canvas.getContext('experimental-webgl')) as WebGLRenderingContext | null;
    if (!gl) return { vendor: 'Unavailable', renderer: 'WebGL disabled', sig: 'webgl-none' };
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const vendor = ext ? String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL)) : String(gl.getParameter(gl.VENDOR));
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
    const sig = `${vendor}|${renderer}|${gl.getParameter(gl.MAX_TEXTURE_SIZE)}|${gl.getParameter(gl.SHADING_LANGUAGE_VERSION)}`;
    return { vendor, renderer, sig };
  } catch {
    return { vendor: 'Blocked', renderer: 'Protected by browser policy', sig: 'webgl-blocked' };
  }
}

function runWebRtcLeakCheck(): Promise<{ status: WebRtcStatus; ips: string[] }> {
  return new Promise((resolve) => {
    const RTCPC = (window as unknown as { RTCPeerConnection?: typeof RTCPeerConnection }).RTCPeerConnection;
    if (!RTCPC) {
      resolve({ status: 'BLOCKED', ips: [] });
      return;
    }
    const found = new Set<string>();
    let finished = false;
    let pc: RTCPeerConnection | null = null;
    const done = (status: WebRtcStatus) => {
      if (finished) return;
      finished = true;
      try {
        pc?.close();
      } catch {
        // ignore close errors
      }
      resolve({ status, ips: Array.from(found) });
    };

    try {
      pc = new RTCPC({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
      pc.createDataChannel('fp-audit');
      const timer = window.setTimeout(() => {
        done(found.size > 0 ? 'LEAK DETECTED' : 'CLEAN');
      }, 2200);
      pc.onicecandidate = (evt) => {
        if (!evt.candidate) {
          window.clearTimeout(timer);
          done(found.size > 0 ? 'LEAK DETECTED' : 'CLEAN');
          return;
        }
        const cand = evt.candidate.candidate || '';
        const matches = cand.match(/\b(?:[0-9]{1,3}\.){3}[0-9]{1,3}\b/g) || [];
        for (const ip of matches) {
          if (isValidIp(ip) && ip !== '0.0.0.0') found.add(ip);
        }
      };
      pc.createOffer()
        .then((offer) => pc?.setLocalDescription(offer))
        .catch(() => {
          window.clearTimeout(timer);
          done('BLOCKED');
        });
    } catch {
      done('BLOCKED');
    }
  });
}

function captureAudioInfo(): { rate: string; state: string } {
  try {
    const AC = (window as unknown as { AudioContext?: typeof AudioContext; webkitAudioContext?: typeof AudioContext }).AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return { rate: 'Unavailable', state: 'Blocked' };
    const ctx = new AC();
    const rate = `${ctx.sampleRate} Hz`;
    const state = ctx.state;
    ctx.close().catch(() => {});
    return { rate, state };
  } catch {
    return { rate: 'Protected', state: 'Unavailable' };
  }
}

const DEFAULT_LEAK: LeakEnrichment = {
  publicIp: 'Preview / Local Node',
  vpn: false,
  proxy: false,
  tor: false,
  hosting: false,
  dnsStatus: 'Unverified',
  isp: 'Configure IPINFO_TOKEN for live exit node check',
  country: '—',
  mode: 'preview',
};

export const DeviceFingerprintTool: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [report, setReport] = useState<FingerprintReport | null>(null);

  const runAudit = useCallback(async () => {
    setLoading(true);
    const canvasSig = captureCanvasSignature();
    const webgl = captureWebglInfo();
    const audio = captureAudioInfo();
    const [canvasHash, webglHash, webrtc, leakResp] = await Promise.all([
      sha256Hex(canvasSig),
      sha256Hex(webgl.sig),
      runWebRtcLeakCheck(),
      safeApiGet<LeakEnrichment>('/api/tools/leak-check'),
    ]);

    const nav = navigator as Navigator & {
      deviceMemory?: number;
      userAgentData?: { platform?: string; mobile?: boolean; brands?: Array<{ brand: string }> };
    };
    const uaPlatform = nav.userAgentData?.platform || navigator.platform || 'Unknown';
    const uaBrand = nav.userAgentData?.brands?.[0]?.brand || '';
    const platformHint = uaBrand ? `${uaPlatform} · ${uaBrand}` : uaPlatform;

    let exposure = 34;
    if (canvasSig !== 'canvas-blocked' && canvasSig !== 'canvas-unavailable') exposure += 18;
    if (webgl.vendor !== 'Blocked' && webgl.vendor !== 'Unavailable') exposure += 16;
    if (webrtc.status === 'LEAK DETECTED') exposure += 22;
    else if (webrtc.status === 'CLEAN') exposure += 4;
    if (nav.hardwareConcurrency && nav.hardwareConcurrency > 4) exposure += 6;
    if (nav.deviceMemory) exposure += 4;
    exposure = Math.min(99, Math.max(12, exposure));

    setReport({
      canvasHash,
      webglHash,
      gpuVendor: webgl.vendor,
      gpuRenderer: webgl.renderer,
      webrtcStatus: webrtc.status,
      webrtcIps: webrtc.ips,
      audioRate: audio.rate,
      audioState: audio.state,
      cpuCores: navigator.hardwareConcurrency || 'Hidden',
      deviceMemory: nav.deviceMemory ? `${nav.deviceMemory} GB` : 'Hidden',
      screen: `${window.screen.width} × ${window.screen.height} (${window.screen.colorDepth}-bit)`,
      dpr: window.devicePixelRatio || 1,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      language: navigator.language || 'Unknown',
      languages: (navigator.languages || []).join(', ') || navigator.language || '—',
      touchPoints: navigator.maxTouchPoints || 0,
      platformHint,
      exposureScore: exposure,
      leak: leakResp && leakResp.publicIp ? leakResp : DEFAULT_LEAK,
      scannedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    runAudit();
  }, [runAudit]);

  const jsonExport = report ? JSON.stringify(report, null, 2) : '';
  const scoreColor = !report
    ? '#00f0ff'
    : report.exposureScore >= 75
      ? '#f87171'
      : report.exposureScore >= 50
        ? '#ffaa00'
        : '#00ff88';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode="live"
        label="Live in-browser WebRTC, Canvas/WebGL SHA-256 & hardware audit"
        detail={report?.leak.mode === 'live' ? 'Server exit-node feed live' : 'Exit-node flags in DEV_MOCK until IPINFO_TOKEN is set'}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] text-[#94a3b8]">
          {loading ? 'Collecting live browser signals...' : `Last scan: ${report?.scannedAt}`}
        </div>
        <div className="flex items-center gap-2">
          {report && (
            <>
              <CopyButton value={jsonExport} label="Copy JSON" compact />
              <DownloadButton filename="device-fingerprint-audit.json" content={jsonExport} mime="application/json" label="Export" />
            </>
          )}
          <button
            type="button"
            onClick={runAudit}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#031018] border border-[#00f0ff]/50 text-[#00f0ff] text-[10px] font-bold uppercase tracking-wider hover:border-[#00f0ff] disabled:opacity-50"
          >
            {loading ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}
            Re-Scan
          </button>
        </div>
      </div>

      {report && (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            <HudCard accent="cyan" className="p-6 flex flex-col items-center justify-center gap-3">
              <RadialGauge
                value={report.exposureScore}
                max={100}
                label="Uniqueness / Exposure"
                unit="/ 100"
                sublabel={report.exposureScore >= 75 ? 'High Trackability' : report.exposureScore >= 50 ? 'Moderate' : 'Low Exposure'}
                colorHex={scoreColor}
              />
              <p className="text-[10px] text-[#94a3b8] text-center max-w-[240px]">
                Higher score means more distinguishing hardware, graphics, or WebRTC signals are exposed.
              </p>
            </HudCard>

            <HudCard accent={report.webrtcStatus === 'LEAK DETECTED' ? 'red' : 'emerald'} className="lg:col-span-2 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
                <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
                  <Wifi size={15} className={report.webrtcStatus === 'LEAK DETECTED' ? 'text-red-400' : 'text-[#00ff88]'} />
                  WebRTC IP Leak Test
                </div>
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider ${
                    report.webrtcStatus === 'LEAK DETECTED'
                      ? 'bg-[#140507] border-red-500/50 text-red-400'
                      : report.webrtcStatus === 'BLOCKED'
                        ? 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]'
                        : 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]'
                  }`}
                >
                  {report.webrtcStatus === 'LEAK DETECTED' ? <AlertTriangle size={12} /> : <CheckCircle2 size={12} />}
                  {report.webrtcStatus}
                </span>
              </div>

              <div className="text-[11px] text-[#cbd5e1] leading-relaxed">
                {report.webrtcStatus === 'LEAK DETECTED'
                  ? `ICE candidate gathering exposed ${report.webrtcIps.length} IP address${report.webrtcIps.length === 1 ? '' : 'es'} via WebRTC STUN.`
                  : report.webrtcStatus === 'BLOCKED'
                    ? 'WebRTC peer connections are disabled or blocked by your browser policy.'
                    : 'No raw IPv4 addresses leaked through STUN ICE candidates during this probe.'}
              </div>

              {report.webrtcIps.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {report.webrtcIps.map((ip) => (
                    <span key={ip} className="px-2.5 py-1 rounded bg-[#140507] border border-red-500/40 text-red-300 text-[11px] tabular-nums">
                      {ip}
                    </span>
                  ))}
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/75 text-[10.5px]">
                <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/85">
                  <div className="text-[#64748b] text-[9.5px] uppercase">DNS Masking & Exit Node</div>
                  <div className="text-[#e2e8f0] font-bold mt-1">{report.leak.publicIp}</div>
                  <div className="text-[10px] text-[#94a3b8] mt-0.5">{report.leak.isp}</div>
                </div>
                <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/85 flex items-center justify-between">
                  <div>
                    <div className="text-[#64748b] text-[9.5px] uppercase">Exit Flags</div>
                    <div className="text-[10px] text-[#cbd5e1] mt-1">
                      VPN: <strong className={report.leak.vpn ? 'text-[#ffaa00]' : 'text-[#00ff88]'}>{report.leak.vpn ? 'YES' : 'NO'}</strong>
                      {' · '}
                      Tor: <strong className={report.leak.tor ? 'text-red-400' : 'text-[#00ff88]'}>{report.leak.tor ? 'YES' : 'NO'}</strong>
                      {' · '}
                      Proxy: <strong className={report.leak.proxy ? 'text-[#ffaa00]' : 'text-[#00ff88]'}>{report.leak.proxy ? 'YES' : 'NO'}</strong>
                    </div>
                  </div>
                  <span className="text-[9.5px] text-[#64748b]">{report.leak.mode === 'live' ? 'LIVE' : 'DEV_MOCK'}</span>
                </div>
              </div>
            </HudCard>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <HudCard accent="violet" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-300">
                <Eye size={14} /> Canvas & WebGL SHA-256 Fingerprints
              </div>
              <div className="space-y-3 text-[10.5px]">
                <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/85 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">Canvas 2D SHA-256</span>
                    <CopyButton value={report.canvasHash} label="Copy" compact />
                  </div>
                  <code className="block text-[10px] text-[#00f0ff] break-all">{report.canvasHash}</code>
                </div>
                <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/85 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748b]">WebGL SHA-256</span>
                    <CopyButton value={report.webglHash} label="Copy" compact />
                  </div>
                  <code className="block text-[10px] text-violet-300 break-all">{report.webglHash}</code>
                </div>
                <div className="space-y-1 pt-1">
                  <div className="flex justify-between gap-2"><span className="text-[#64748b]">GPU Vendor</span><span className="text-[#e2e8f0] text-right truncate max-w-[65%]">{report.gpuVendor}</span></div>
                  <div className="flex justify-between gap-2"><span className="text-[#64748b]">GPU Renderer</span><span className="text-[#cbd5e1] text-right truncate max-w-[65%]" title={report.gpuRenderer}>{report.gpuRenderer}</span></div>
                </div>
              </div>
            </HudCard>

            <HudCard accent="emerald" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#00ff88]">
                <Cpu size={14} /> Hardware, Audio & Locale Profile
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">CPU Cores</span><span className="text-[#e2e8f0] font-bold tabular-nums">{report.cpuCores}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Device Memory</span><span className="text-[#e2e8f0] font-bold tabular-nums">{report.deviceMemory}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Screen / DPR</span><span className="text-[#00f0ff] font-bold tabular-nums text-[10.5px]">{report.screen} · {report.dpr}x</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]"><Volume2 size={10} className="inline mr-1" />AudioContext</span><span className="text-[#e2e8f0] font-bold tabular-nums">{report.audioRate}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Timezone</span><span className="text-[#cbd5e1] truncate block">{report.timezone}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Language</span><span className="text-[#cbd5e1] truncate block">{report.language}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Touch Points</span><span className="text-[#e2e8f0] tabular-nums">{report.touchPoints}</span></div>
                <div className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]"><Monitor size={10} className="inline mr-1" />UA Client Hint</span><span className="text-[#cbd5e1] truncate block" title={report.platformHint}>{report.platformHint}</span></div>
              </div>
              <div className="text-[10px] text-[#64748b] pt-1 border-t border-slate-800/75 flex items-center gap-1.5">
                {report.leak.dnsStatus === 'Masked / Secure' ? (
                  <CheckCircle2 size={12} className="text-[#00ff88]" />
                ) : (
                  <XCircle size={12} className="text-[#64748b]" />
                )}
                DNS Masking Status: <span className="text-[#cbd5e1]">{report.leak.dnsStatus}</span> · Country: {report.leak.country}
              </div>
            </HudCard>
          </div>
        </>
      )}
    </div>
  );
};
