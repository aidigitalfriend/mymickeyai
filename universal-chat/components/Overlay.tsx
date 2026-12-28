import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import {
  ArrowUp,
  Clock3,
  Cpu,
  Globe2,
  MapPin,
  Monitor,
  Network,
  RefreshCw,
  ShieldCheck,
  Wifi,
  type LucideIcon,
} from 'lucide-react';
import MickeyCoinIcon from './MickeyCoinIcon';

interface OverlayProps {
  active: boolean;
  onActivate: () => void;
  agentName?: string;
}

interface VisitorNetworkInfo {
  status?: 'LIVE' | 'UNAVAILABLE';
  ip: string | null;
  ipVersion: string | null;
  countryCode: string | null;
  region: string | null;
  regionCode: string | null;
  city: string | null;
  timezone: string | null;
  asn: number | string | null;
  isp: string | null;
  httpProtocol: string | null;
  secure: boolean;
}

interface HealthCheckStatus {
  state: 'checking' | 'ONLINE' | 'DEGRADED' | 'OFFLINE';
  latencyMs: number | null;
  openai: 'ONLINE' | 'MISSING_ENV' | 'OFFLINE';
  gemini: 'ONLINE' | 'MISSING_ENV' | 'OFFLINE';
  error: string | null;
}

interface BrowserConnection extends EventTarget {
  effectiveType?: string;
  downlink?: number;
  rtt?: number;
  saveData?: boolean;
}

interface NavigatorWithDiagnostics extends Navigator {
  connection?: BrowserConnection;
  deviceMemory?: number;
  userAgentData?: {
    mobile?: boolean;
    platform?: string;
  };
}

interface LocalDiagnostics {
  browser: string;
  operatingSystem: string;
  deviceType: string;
  userAgent: string;
  screen: string;
  viewport: string;
  language: string;
  timezone: string;
  online: boolean;
  cores: string;
  coresValue: number | null;
  memory: string;
  memoryValue: number | null;
  pixelRatio: string;
  touch: string;
  connection: string;
  downlinkMbps: number | null;
  rttMs: number | null;
  effectiveType: string | null;
}

interface VisitorSection {
  id:
    | 'public-address'
    | 'local-time'
    | 'language-viewport'
    | 'geo-location'
    | 'browser-device'
    | 'connection'
    | 'carrier-network'
    | 'device-profile'
    | 'privacy-status';
  label: string;
  value: string;
  detail: string;
  extra?: string;
  flag?: string;
  tone: 'cyan' | 'green' | 'amber' | 'purple' | 'pink';
  Icon: LucideIcon;
}

const initialNetworkInfo: VisitorNetworkInfo = {
  status: undefined,
  ip: null,
  ipVersion: null,
  countryCode: null,
  region: null,
  regionCode: null,
  city: null,
  timezone: null,
  asn: null,
  isp: null,
  httpProtocol: null,
  secure: false,
};

const initialHealthStatus: HealthCheckStatus = {
  state: 'checking',
  latencyMs: null,
  openai: 'OFFLINE',
  gemini: 'OFFLINE',
  error: null,
};

function normalizeEdgeInfo(raw: Partial<VisitorNetworkInfo> | null): VisitorNetworkInfo {
  const isHttps = typeof window !== 'undefined' && window.location.protocol === 'https:';
  if (!raw) {
    return { ...initialNetworkInfo, status: 'UNAVAILABLE', secure: isHttps };
  }
  return {
    status: raw.status === 'LIVE' || Boolean(raw.ip) ? 'LIVE' : 'UNAVAILABLE',
    ip: typeof raw.ip === 'string' && raw.ip.trim() ? raw.ip.trim() : null,
    ipVersion: typeof raw.ipVersion === 'string' && raw.ipVersion.trim() ? raw.ipVersion.trim() : null,
    countryCode: typeof raw.countryCode === 'string' && raw.countryCode.trim() ? raw.countryCode.trim() : null,
    region: typeof raw.region === 'string' && raw.region.trim() ? raw.region.trim() : null,
    regionCode: typeof raw.regionCode === 'string' && raw.regionCode.trim() ? raw.regionCode.trim() : null,
    city: typeof raw.city === 'string' && raw.city.trim() ? raw.city.trim() : null,
    timezone: typeof raw.timezone === 'string' && raw.timezone.trim() ? raw.timezone.trim() : null,
    asn: raw.asn ?? null,
    isp: typeof raw.isp === 'string' && raw.isp.trim() ? raw.isp.trim() : null,
    httpProtocol: typeof raw.httpProtocol === 'string' && raw.httpProtocol.trim() ? raw.httpProtocol.trim() : null,
    secure: typeof raw.secure === 'boolean' ? raw.secure : isHttps,
  };
}

function identifyBrowser(userAgent: string): string {
  if (/Edg\//i.test(userAgent)) return 'Microsoft Edge';
  if (/OPR\/|Opera/i.test(userAgent)) return 'Opera';
  if (/Firefox\//i.test(userAgent)) return 'Mozilla Firefox';
  if (/CriOS\//i.test(userAgent)) return 'Chrome for iOS';
  if (/Chrome\//i.test(userAgent)) return 'Google Chrome';
  if (/Safari\//i.test(userAgent)) return 'Safari';
  return 'Browser not identified';
}

function collectLocalDiagnostics(): LocalDiagnostics {
  const nav = navigator as NavigatorWithDiagnostics;
  const userAgent = nav.userAgent;
  const platform = nav.userAgentData?.platform || nav.platform || userAgent;
  const isMobile = nav.userAgentData?.mobile ?? /Android|iPhone|iPod|Mobile/i.test(userAgent);
  const isTablet = /iPad|Tablet/i.test(userAgent);
  const connection = nav.connection;
  const connectionDetails = [
    connection?.effectiveType?.toUpperCase(),
    typeof connection?.downlink === 'number' ? `${connection.downlink} Mbps` : null,
    typeof connection?.rtt === 'number' ? `${connection.rtt} ms RTT` : null,
    connection?.saveData ? 'data saver' : null,
  ].filter(Boolean);
  const rawCores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 ? nav.hardwareConcurrency : null;
  const rawMemory = typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0 ? nav.deviceMemory : null;

  return {
    browser: identifyBrowser(userAgent),
    operatingSystem: /Windows/i.test(platform) ? 'Windows'
      : /Android/i.test(platform) ? 'Android'
        : /iPhone|iPad|iPod|iOS/i.test(platform) ? 'iOS'
          : /Mac/i.test(platform) ? 'macOS'
            : /Linux/i.test(platform) ? 'Linux'
              : /CrOS/i.test(platform) ? 'ChromeOS'
                : 'Unknown OS',
    deviceType: isTablet ? 'Tablet' : isMobile ? 'Mobile' : 'Desktop',
    userAgent: userAgent || 'N/A',
    screen: `${window.screen.width} × ${window.screen.height}`,
    viewport: `${window.innerWidth} × ${window.innerHeight}`,
    language: nav.languages?.slice(0, 3).join(', ') || nav.language || 'N/A',
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
    online: nav.onLine,
    cores: rawCores !== null ? `${rawCores} Logical Cores` : 'Cores N/A',
    coresValue: rawCores,
    memory: rawMemory !== null ? `~${rawMemory} GB RAM` : 'RAM N/A',
    memoryValue: rawMemory,
    pixelRatio: `${window.devicePixelRatio || 1}×`,
    touch: nav.maxTouchPoints > 0 ? `${nav.maxTouchPoints}-point Touch` : 'No Touch',
    connection: connectionDetails.join(' · ') || 'N/A',
    downlinkMbps: typeof connection?.downlink === 'number' ? connection.downlink : null,
    rttMs: typeof connection?.rtt === 'number' ? connection.rtt : null,
    effectiveType: connection?.effectiveType?.toUpperCase() || null,
  };
}

function countryName(code: string | null, language: string): string {
  if (!code) return '';
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(code) || code;
  } catch {
    return code;
  }
}

function countryFlag(code: string | null): string {
  if (!code || !/^[A-Z]{2}$/.test(code)) return '';
  return String.fromCodePoint(...Array.from(code, char => 127397 + char.charCodeAt(0)));
}

function safeFormatDateTime(now: Date, language: string, timeZone: string, options: Intl.DateTimeFormatOptions): string {
  try {
    return new Intl.DateTimeFormat(language, { ...options, timeZone }).format(now);
  } catch {
    return new Intl.DateTimeFormat('en', options).format(now);
  }
}

function createVisitorSections(
  edge: VisitorNetworkInfo | null,
  local: LocalDiagnostics,
  now: Date,
  edgeError: string | null,
): VisitorSection[] {
  const language = local.language.split(',')[0] || 'en';
  const location = [
    edge?.city,
    edge?.region,
    countryName(edge?.countryCode ?? null, language),
  ].filter((part): part is string => Boolean(part)).join(', ');
  const localTime = safeFormatDateTime(now, language, local.timezone, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  });
  const localDate = safeFormatDateTime(now, language, local.timezone, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
  const connectionHeadline = [
    edge?.httpProtocol || null,
    local.effectiveType,
    local.downlinkMbps !== null ? `${local.downlinkMbps} Mbps` : null,
    local.rttMs !== null ? `${local.rttMs} ms` : null,
  ]
    .filter(Boolean)
    .join(' · ');

  return [
    {
      id: 'public-address',
      label: 'PUBLIC ADDRESS',
      value: edge?.ip || 'UNAVAILABLE',
      detail: edge?.ipVersion || 'Network details unavailable',
      tone: 'cyan',
      Icon: Network,
    },
    {
      id: 'local-time',
      label: 'LOCAL TIME',
      value: localTime,
      detail: localDate,
      extra: local.timezone,
      tone: 'cyan',
      Icon: Clock3,
    },
    {
      id: 'language-viewport',
      label: 'LANGUAGE / VIEWPORT',
      value: local.language,
      detail: `${local.viewport}px · ${local.touch}`,
      tone: 'cyan',
      Icon: Monitor,
    },
    {
      id: 'geo-location',
      label: 'GEO LOCATION',
      value: location || 'UNAVAILABLE',
      detail:
        [edge?.regionCode, edge?.countryCode, edge?.timezone].filter(Boolean).join(' · ') ||
        'Location details unavailable',
      flag: countryFlag(edge?.countryCode ?? null),
      tone: 'green',
      Icon: MapPin,
    },
    {
      id: 'browser-device',
      label: 'BROWSER / DEVICE',
      value: local.browser,
      detail: `${local.operatingSystem} · ${local.deviceType}`,
      tone: 'green',
      Icon: Monitor,
    },
    {
      id: 'connection',
      label: 'CONNECTION',
      value: local.online ? connectionHeadline || 'Online · Metrics N/A' : 'OFFLINE',
      detail: !local.online
        ? 'No active network connection'
        : edge?.secure
          ? 'HTTPS Secure · TLS Active'
          : 'Unencrypted HTTP Transport',
      tone: 'green',
      Icon: Wifi,
    },
    {
      id: 'carrier-network',
      label: 'CARRIER / NETWORK',
      value: edge?.isp || 'UNAVAILABLE',
      detail: edge?.asn ? `AS${edge.asn}` : 'Network details unavailable',
      tone: 'purple',
      Icon: Globe2,
    },
    {
      id: 'device-profile',
      label: 'DEVICE PROFILE',
      value: `${local.screen}px · ${local.pixelRatio} DPR`,
      detail: `${local.cores} · ${local.memory}`,
      tone: 'purple',
      Icon: Cpu,
    },
    {
      id: 'privacy-status',
      label: 'PRIVACY STATUS',
      value: edge?.secure ? 'Encrypted Transport' : 'Unencrypted Transport',
      detail: 'Ephemeral Diagnostics · No Profile Stored',
      tone: 'purple',
      Icon: ShieldCheck,
    },
  ];
}

/* ───────────────────────── Inline Cyber Visuals ───────────────────────── */

const AnalogClock: React.FC<{ date: Date | null }> = ({ date }) => {
  const seconds = date ? date.getSeconds() : 0;
  const minutes = date ? date.getMinutes() + seconds / 60 : 0;
  const hours = date ? (date.getHours() % 12) + minutes / 60 : 0;

  return (
    <svg
      viewBox="0 0 64 64"
      className="h-12 w-12 shrink-0 drop-shadow-[0_0_10px_rgba(34,211,238,0.45)]"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="overlayClockRing" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#22d3ee" />
          <stop offset="60%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#c084fc" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="28" fill="rgba(6, 15, 28, 0.9)" stroke="url(#overlayClockRing)" strokeWidth="2.5" />
      <circle cx="32" cy="32" r="23.5" fill="none" stroke="rgba(103, 232, 249, 0.25)" strokeWidth="1" />
      {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map(deg => (
        <line
          key={deg}
          x1="32"
          y1={deg % 90 === 0 ? '9.5' : '11.5'}
          x2="32"
          y2="14"
          stroke={deg % 90 === 0 ? '#67e8f9' : 'rgba(148,163,184,0.55)'}
          strokeWidth={deg % 90 === 0 ? '2' : '1'}
          transform={`rotate(${deg} 32 32)`}
        />
      ))}
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="20"
        stroke="#67e8f9"
        strokeWidth="2.2"
        strokeLinecap="round"
        transform={`rotate(${hours * 30} 32 32)`}
      />
      <line
        x1="32"
        y1="32"
        x2="32"
        y2="14.5"
        stroke="#e2e8f0"
        strokeWidth="1.6"
        strokeLinecap="round"
        transform={`rotate(${minutes * 6} 32 32)`}
      />
      <line
        x1="32"
        y1="35"
        x2="32"
        y2="12"
        stroke="#c084fc"
        strokeWidth="1.1"
        strokeLinecap="round"
        transform={`rotate(${seconds * 6} 32 32)`}
      />
      <circle cx="32" cy="32" r="2.2" fill="#22d3ee" />
    </svg>
  );
};

const MY_MICKEY_ASCII_LINES = [
  '███╗   ███╗██╗   ██╗    ███╗   ███╗██╗ ██████╗██╗  ██╗███████╗██╗   ██╗     █████╗ ██╗',
  '████╗ ████║╚██╗ ██╔╝    ████╗ ████║██║██╔════╝██║ ██╔╝██╔════╝╚██╗ ██╔╝    ██╔══██╗██║',
  '██╔████╔██║ ╚████╔╝     ██╔████╔██║██║██║     █████╔╝ █████╗   ╚████╔╝     ███████║██║',
  '██║╚██╔╝██║  ╚██╔╝      ██║╚██╔╝██║██║██║     ██╔═██╗ ██╔══╝    ╚██╔╝      ██╔══██║██║',
  '██║ ╚═╝ ██║   ██║       ██║ ╚═╝ ██║██║╚██████╗██║  ██╗███████╗   ██║       ██║  ██║██║',
  '╚═╝     ╚═╝   ╚═╝       ╚═╝     ╚═╝╚═╝ ╚═════╝╚═╝  ╚═╝╚══════╝   ╚═╝       ╚═╝  ╚═╝╚═╝',
] as const;

interface AsciiGlyphToken {
  id: string;
  isSpace?: boolean;
  side?: 'left' | 'right';
  gradientClass?: string;
  art: string;
}

const ASCII_GLYPH_DEFS: Array<{
  id: string;
  start: number;
  end: number;
  isSpace?: boolean;
  side?: 'left' | 'right';
  gradientClass?: string;
}> = [
  { id: 'm1', start: 0, end: 11, side: 'left', gradientClass: 'from-[#00f0ff] to-[#22d3ee]' },
  { id: 'y1', start: 11, end: 20, side: 'left', gradientClass: 'from-[#22d3ee] to-[#38bdf8]' },
  { id: 'sp1', start: 20, end: 24, isSpace: true },
  { id: 'm2', start: 24, end: 35, side: 'left', gradientClass: 'from-[#38bdf8] to-[#67e8f9]' },
  { id: 'i1', start: 35, end: 38, side: 'left', gradientClass: 'from-[#67e8f9] to-[#a5f3fc]' },
  { id: 'c', start: 38, end: 46, side: 'left', gradientClass: 'from-[#a5f3fc] via-[#e0f2fe] to-[#67e8f9]' },
  { id: 'k', start: 46, end: 54, side: 'right', gradientClass: 'from-[#67e8f9] via-[#e0f2fe] to-[#a5f3fc]' },
  { id: 'e', start: 54, end: 62, side: 'right', gradientClass: 'from-[#a5f3fc] to-[#6ee7b7]' },
  { id: 'y2', start: 62, end: 71, side: 'right', gradientClass: 'from-[#6ee7b7] to-[#34d399]' },
  { id: 'sp2', start: 71, end: 75, isSpace: true },
  { id: 'a', start: 75, end: 83, side: 'right', gradientClass: 'from-[#34d399] to-[#10b981]' },
  { id: 'i2', start: 83, end: 86, side: 'right', gradientClass: 'from-[#10b981] to-[#00ff88]' },
];

const MY_MICKEY_ASCII_TOKENS: AsciiGlyphToken[] = ASCII_GLYPH_DEFS.map((def) => ({
  id: def.id,
  isSpace: def.isSpace,
  side: def.side,
  gradientClass: def.gradientClass,
  art: MY_MICKEY_ASCII_LINES.map((line) => line.slice(def.start, def.end)).join('\n'),
}));

const CyberMickeyEmblem: React.FC = () => (
  <div
    data-overlay-circuit-span="true"
    className="flex items-center justify-center gap-0 w-full"
  >
    {/* Left Single Continuous Seamless Circuit Wing (Unlit Base + Progressive Edge-to-Center Ignition Layer) */}
    <div className="relative h-10 sm:h-14 lg:h-16 flex-1 min-w-0 overflow-hidden">
      {/* Unlit dim wire bed (visible dimly before Phase 3 ignition) */}
      <svg
        viewBox="0 0 1000 60"
        preserveAspectRatio="xMaxYMid slice"
        className="h-full w-full block overflow-hidden opacity-20"
        aria-hidden="true"
      >
        <g fill="none" stroke="#22d3ee" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M-800 8 H944 L958 20 H1000" strokeOpacity="0.45" />
          <path d="M-800 30 H1000" strokeOpacity="0.6" />
          <path d="M-800 52 H940 L954 40 H1000" strokeOpacity="0.42" />
          <path d="M-800 18 H916 L928 12 H968 L980 20" stroke="#67e8f9" strokeOpacity="0.26" />
          <path d="M-800 42 H912 L920 47 H962 L976 40" stroke="#c084fc" strokeOpacity="0.26" />
        </g>
      </svg>

      {/* Lit / live wire layer — progressively revealed Left Edge -> Center Logo during Phase 3 */}
      <div
        data-boot-wire-lit-left="true"
        className="absolute inset-0"
      >
        <svg
          data-overlay-circuit-left="true"
          viewBox="0 0 1000 60"
          preserveAspectRatio="xMaxYMid slice"
          className="h-full w-full block overflow-hidden opacity-95"
          aria-hidden="true"
        >
          <defs>
            <filter id="circuitPacketGlowL" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="1.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Single unbroken paths from far off-screen left (x=-800) through 45° bends straight into logo (x=1000) */}
          <g fill="none" stroke="#22d3ee" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M-800 8 H944 L958 20 H1000" strokeOpacity="0.52" />
            <path d="M-800 30 H1000" strokeOpacity="0.7" />
            <path d="M-800 52 H940 L954 40 H1000" strokeOpacity="0.48" />
            <path d="M-800 18 H916 L928 12 H968 L980 20" stroke="#67e8f9" strokeOpacity="0.32" />
            <path d="M-800 42 H912 L920 47 H962 L976 40" stroke="#c084fc" strokeOpacity="0.32" />
          </g>
          {/* Continuous inward electric pulse strokes */}
          <g data-boot-wire-live="true" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.55">
            <path d="M-800 8 H944 L958 20 H1000" pathLength={100} stroke="#67e8f9" className="hud-wire-pulse" style={{ animationDuration: '3.2s', animationDelay: '0s' }} />
            <path d="M-800 30 H1000" pathLength={100} stroke="#00f0ff" className="hud-wire-pulse" style={{ animationDuration: '2.6s', animationDelay: '-0.8s' }} />
            <path d="M-800 52 H940 L954 40 H1000" pathLength={100} stroke="#c084fc" className="hud-wire-pulse" style={{ animationDuration: '3.5s', animationDelay: '-1.5s' }} />
            <path d="M-800 18 H916 L928 12 H968 L980 20" pathLength={100} stroke="#6ee7b7" className="hud-wire-pulse" style={{ animationDuration: '3.9s', animationDelay: '-0.4s' }} />
            <path d="M-800 42 H912 L920 47 H962 L976 40" pathLength={100} stroke="#e879f9" className="hud-wire-pulse" style={{ animationDuration: '3.7s', animationDelay: '-2.1s' }} />
          </g>
          {/* Traveling inward data packets */}
          <g data-boot-wire-live="true" filter="url(#circuitPacketGlowL)">
            <circle r="2" fill="#e0f2fe">
              <animateMotion dur="3.4s" repeatCount="indefinite" path="M100 8 H944 L958 20 H1000" />
            </circle>
            <circle r="2.2" fill="#67e8f9">
              <animateMotion dur="2.8s" begin="-0.8s" repeatCount="indefinite" path="M100 30 H1000" />
            </circle>
            <circle r="1.9" fill="#e879f9">
              <animateMotion dur="3.8s" begin="-1.5s" repeatCount="indefinite" path="M100 52 H940 L954 40 H1000" />
            </circle>
            <circle r="1.4" fill="#6ee7b7">
              <animateMotion dur="4.2s" begin="-0.4s" repeatCount="indefinite" path="M100 18 H916 L928 12 H968 L980 20" />
            </circle>
            <circle r="1.4" fill="#c084fc">
              <animateMotion dur="4s" begin="-1.9s" repeatCount="indefinite" path="M100 42 H912 L920 47 H962 L976 40" />
            </circle>
          </g>
          {/* Live inline relay junction nodes */}
          <circle cx="892" cy="8" r="2.5" fill="none" stroke="#67e8f9" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '2.8s', animationDelay: '1.2s', transformOrigin: '892px 8px' }} />
          <circle cx="892" cy="8" r="2.3" fill="#061221" stroke="#67e8f9" strokeWidth="1.3" />
          <circle cx="884" cy="30" r="2.8" fill="none" stroke="#22d3ee" strokeWidth="1.1" className="hud-node-ping" style={{ animationDuration: '2.3s', animationDelay: '0.7s', transformOrigin: '884px 30px' }} />
          <circle cx="884" cy="30" r="2.6" fill="#22d3ee" className="hud-dot-pulse" />
          <circle cx="900" cy="52" r="2.5" fill="none" stroke="#c084fc" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '3.2s', animationDelay: '1.5s', transformOrigin: '900px 52px' }} />
          <circle cx="900" cy="52" r="2.3" fill="#061221" stroke="#a855f7" strokeWidth="1.3" />
          <circle cx="928" cy="12" r="1.8" fill="#6ee7b7" className="hud-dot-pulse" style={{ animationDelay: '0.5s' }} />
          <circle cx="920" cy="47" r="1.8" fill="#a855f7" className="hud-dot-pulse" style={{ animationDelay: '1.1s' }} />
        </svg>
      </div>

      {/* Leading electric energy surge front sweeping left edge -> logo border */}
      <div
        data-boot-wire-front-left="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-24 opacity-0"
        style={{
          background:
            'linear-gradient(90deg, rgba(0,240,255,0) 0%, rgba(0,240,255,0.45) 70%, rgba(224,242,254,0.95) 95%, rgba(0,255,136,0) 100%)',
        }}
        aria-hidden="true"
      />
    </div>

    {/* Centerpiece circular housing (dark/blank interior during Phases 0–3, ignites on Phase 4) */}
    <div
      data-boot-logo-shell="true"
      className="relative flex h-20 w-20 sm:h-24 sm:w-24 lg:h-28 lg:w-28 shrink-0 items-center justify-center mx-1.5 sm:mx-2.5 rounded-full border border-white/10 bg-[#020408]/90 shadow-[inset_0_0_20px_rgba(0,0,0,0.9)]"
    >
      {/* Ignition ring flare */}
      <span
        data-boot-logo-flare="true"
        className="pointer-events-none absolute -inset-2 rounded-full opacity-0"
        style={{
          background:
            'radial-gradient(circle, rgba(224,242,254,0.55) 0%, rgba(0,240,255,0.45) 45%, rgba(0,255,136,0.28) 68%, transparent 78%)',
        }}
        aria-hidden="true"
      />
      <div
        data-boot-logo-avatar="true"
        className="hud-emblem-breathe relative flex h-full w-full items-center justify-center"
      >
        <MickeyCoinIcon size="2xl" showOuterRing={true} spinMode="coin" alt="My Mickey AI" className="!h-full !w-full" />
      </div>
    </div>

    {/* Right Single Continuous Seamless Circuit Wing (Unlit Base + Progressive Edge-to-Center Ignition Layer) */}
    <div className="relative h-10 sm:h-14 lg:h-16 flex-1 min-w-0 overflow-hidden">
      {/* Unlit dim wire bed (visible dimly before Phase 3 ignition) */}
      <svg
        viewBox="0 0 1000 60"
        preserveAspectRatio="xMinYMid slice"
        className="h-full w-full block overflow-hidden opacity-20"
        aria-hidden="true"
      >
        <g fill="none" stroke="#22d3ee" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M1800 8 H56 L42 20 H0" strokeOpacity="0.45" />
          <path d="M1800 30 H0" strokeOpacity="0.6" />
          <path d="M1800 52 H60 L46 40 H0" strokeOpacity="0.42" />
          <path d="M1800 18 H84 L72 12 H32 L20 20" stroke="#67e8f9" strokeOpacity="0.26" />
          <path d="M1800 42 H88 L80 47 H38 L24 40" stroke="#c084fc" strokeOpacity="0.26" />
        </g>
      </svg>

      {/* Lit / live wire layer — progressively revealed Right Edge -> Center Logo during Phase 3 */}
      <div
        data-boot-wire-lit-right="true"
        className="absolute inset-0"
      >
        <svg
          data-overlay-circuit-right="true"
          viewBox="0 0 1000 60"
          preserveAspectRatio="xMinYMid slice"
          className="h-full w-full block overflow-hidden opacity-95"
          aria-hidden="true"
        >
          <defs>
            <filter id="circuitPacketGlowR" x="-100%" y="-100%" width="300%" height="300%">
              <feGaussianBlur stdDeviation="1.6" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          {/* Single unbroken paths from far off-screen right (x=1800) through 45° bends straight into logo (x=0) */}
          <g fill="none" stroke="#22d3ee" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <path d="M1800 8 H56 L42 20 H0" strokeOpacity="0.52" />
            <path d="M1800 30 H0" strokeOpacity="0.7" />
            <path d="M1800 52 H60 L46 40 H0" strokeOpacity="0.48" />
            <path d="M1800 18 H84 L72 12 H32 L20 20" stroke="#67e8f9" strokeOpacity="0.32" />
            <path d="M1800 42 H88 L80 47 H38 L24 40" stroke="#c084fc" strokeOpacity="0.32" />
          </g>
          {/* Continuous inward electric pulse strokes */}
          <g data-boot-wire-live="true" fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.55">
            <path d="M1800 8 H56 L42 20 H0" pathLength={100} stroke="#67e8f9" className="hud-wire-pulse" style={{ animationDuration: '3.2s', animationDelay: '-0.5s' }} />
            <path d="M1800 30 H0" pathLength={100} stroke="#00f0ff" className="hud-wire-pulse" style={{ animationDuration: '2.6s', animationDelay: '-1.3s' }} />
            <path d="M1800 52 H60 L46 40 H0" pathLength={100} stroke="#c084fc" className="hud-wire-pulse" style={{ animationDuration: '3.5s', animationDelay: '-0.2s' }} />
            <path d="M1800 18 H84 L72 12 H32 L20 20" pathLength={100} stroke="#6ee7b7" className="hud-wire-pulse" style={{ animationDuration: '3.9s', animationDelay: '-1.4s' }} />
            <path d="M1800 42 H88 L80 47 H38 L24 40" pathLength={100} stroke="#e879f9" className="hud-wire-pulse" style={{ animationDuration: '3.7s', animationDelay: '-0.7s' }} />
          </g>
          {/* Traveling inward data packets */}
          <g data-boot-wire-live="true" filter="url(#circuitPacketGlowR)">
            <circle r="2" fill="#e0f2fe">
              <animateMotion dur="3.4s" begin="-0.5s" repeatCount="indefinite" path="M900 8 H56 L42 20 H0" />
            </circle>
            <circle r="2.2" fill="#67e8f9">
              <animateMotion dur="2.8s" begin="-1.3s" repeatCount="indefinite" path="M900 30 H0" />
            </circle>
            <circle r="1.9" fill="#e879f9">
              <animateMotion dur="3.8s" begin="-0.2s" repeatCount="indefinite" path="M900 52 H60 L46 40 H0" />
            </circle>
            <circle r="1.4" fill="#6ee7b7">
              <animateMotion dur="4.2s" begin="-1.4s" repeatCount="indefinite" path="M900 18 H84 L72 12 H32 L20 20" />
            </circle>
            <circle r="1.4" fill="#c084fc">
              <animateMotion dur="4s" begin="-0.7s" repeatCount="indefinite" path="M900 42 H88 L80 47 H38 L24 40" />
            </circle>
          </g>
          {/* Live inline relay junction nodes */}
          <circle cx="108" cy="8" r="2.5" fill="none" stroke="#67e8f9" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '2.8s', animationDelay: '1.7s', transformOrigin: '108px 8px' }} />
          <circle cx="108" cy="8" r="2.3" fill="#061221" stroke="#67e8f9" strokeWidth="1.3" />
          <circle cx="116" cy="30" r="2.8" fill="none" stroke="#22d3ee" strokeWidth="1.1" className="hud-node-ping" style={{ animationDuration: '2.3s', animationDelay: '1.1s', transformOrigin: '116px 30px' }} />
          <circle cx="116" cy="30" r="2.6" fill="#22d3ee" className="hud-dot-pulse" />
          <circle cx="100" cy="52" r="2.5" fill="none" stroke="#c084fc" strokeWidth="1" className="hud-node-ping" style={{ animationDuration: '3.2s', animationDelay: '2.4s', transformOrigin: '100px 52px' }} />
          <circle cx="100" cy="52" r="2.3" fill="#061221" stroke="#a855f7" strokeWidth="1.3" />
          <circle cx="72" cy="12" r="1.8" fill="#6ee7b7" className="hud-dot-pulse" style={{ animationDelay: '0.8s' }} />
          <circle cx="80" cy="47" r="1.8" fill="#a855f7" className="hud-dot-pulse" style={{ animationDelay: '1.4s' }} />
        </svg>
      </div>

      {/* Leading electric energy surge front sweeping right edge -> logo border */}
      <div
        data-boot-wire-front-right="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-24 opacity-0"
        style={{
          background:
            'linear-gradient(270deg, rgba(0,240,255,0) 0%, rgba(0,240,255,0.45) 70%, rgba(224,242,254,0.95) 95%, rgba(0,255,136,0) 100%)',
        }}
        aria-hidden="true"
      />
    </div>
  </div>
);

const ViewportMiniGraphic: React.FC = () => (
  <svg viewBox="0 0 64 38" className="h-9 w-[60px] shrink-0 drop-shadow-[0_0_6px_rgba(0,240,255,0.16)]" aria-hidden="true">
    <rect x="2" y="2" width="60" height="34" rx="5" fill="rgba(4,8,15,0.92)" stroke="rgba(71,85,105,0.6)" strokeWidth="1.2" />
    <rect x="7" y="6" width="50" height="26" rx="2.5" fill="rgba(2,4,8,0.95)" stroke="rgba(0,240,255,0.24)" strokeWidth="0.9" />
    <circle cx="59" cy="19" r="1.2" fill="#00f0ff" />
    <line x1="22" y1="28" x2="42" y2="28" stroke="rgba(0,240,255,0.4)" strokeWidth="1.2" strokeLinecap="round" />
    <rect x="10" y="9" width="14" height="14" rx="2" fill="rgba(0,240,255,0.06)" />
    <path d="M7 22 L38 6 H54 L23 32 H7 Z" fill="rgba(148,163,184,0.03)" />
  </svg>
);

const CarrierSignalChart: React.FC<{ isLive: boolean }> = ({ isLive }) => {
  const heights = isLive ? [12, 18, 22, 28, 34, 40] : [6, 6, 6, 6, 6, 6];
  return (
    <svg viewBox="0 0 66 44" className="h-11 w-[66px] shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id="carrierBarGrad" x1="0%" y1="100%" x2="0%" y2="0%">
          <stop offset="0%" stopColor="#a855f7" />
          <stop offset="55%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
        <filter id="carrierBarGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="1.8" result="blur" />
          <feMerge>
            <feMergeNode in="blur" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <g filter="url(#carrierBarGlow)">
        {heights.map((h, i) => (
          <rect
            key={i}
            x={3 + i * 10}
            y={42 - h}
            width="6.5"
            height={h}
            rx="2.5"
            fill="url(#carrierBarGrad)"
            className="hud-signal-bar"
            style={{
              transformOrigin: `${6.25 + i * 10}px 42px`,
              animationDelay: `${i * 0.16}s`,
            }}
          />
        ))}
      </g>
    </svg>
  );
};

const BrowserOsBadges: React.FC<{ os: string; browser: string }> = ({ os, browser }) => {
  const isWindows = /windows/i.test(os);
  const isMac = /mac|ios/i.test(os);
  const isEdge = /edge/i.test(browser);
  const isChrome = /chrome/i.test(browser);

  return (
    <div className="flex items-center gap-2 shrink-0" aria-hidden="true">
      {/* OS glyph */}
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#04080f]/90 backdrop-blur-md border border-slate-700/70 shadow-[inset_0_1px_0_rgba(148,163,184,0.1),0_4px_12px_rgba(0,0,0,0.65)]">
        {isWindows ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5 drop-shadow-[0_0_6px_rgba(56,189,248,0.4)]">
            <path fill="#38bdf8" d="M2.5 5 11 3.7v7.6H2.5V5Z" />
            <path fill="#0ea5e9" d="M12.2 3.5 21.5 2v9.3h-9.3V3.5Z" />
            <path fill="#0284c7" d="M2.5 12.6H11v7.6l-8.5-1.2v-6.4Z" />
            <path fill="#38bdf8" d="M12.2 12.6h9.3V22l-9.3-1.4v-8Z" />
          </svg>
        ) : isMac ? (
          <span className="text-[11px] font-bold text-slate-200 tracking-wide">macOS</span>
        ) : (
          <Monitor size={16} className="text-cyan-400/85" />
        )}
      </div>
      {/* Browser glyph */}
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#04080f]/90 backdrop-blur-md border border-slate-700/70 shadow-[inset_0_1px_0_rgba(148,163,184,0.1),0_4px_12px_rgba(0,0,0,0.65)]">
        {isEdge ? (
          <svg viewBox="0 0 24 24" className="h-5 w-5 drop-shadow-[0_0_8px_rgba(34,211,238,0.45)]">
            <defs>
              <linearGradient id="edgeSwirlA" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#0ea5e9" />
                <stop offset="100%" stopColor="#1e3a8a" />
              </linearGradient>
              <linearGradient id="edgeSwirlB" x1="0%" y1="100%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#34d399" />
                <stop offset="100%" stopColor="#38bdf8" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="9.5" fill="url(#edgeSwirlA)" />
            <path d="M12 2.5a9.5 9.5 0 0 1 9.1 6.7c-1.8-1.4-4.3-2-6.8-1.4-3.7.8-6.4 4.1-5.8 7.5a5.5 5.5 0 0 0 5.4 4.6c2.6 0 4.9-1.2 6.3-2.9a9.5 9.5 0 0 1-8.2 4.5 9.5 9.5 0 0 1 0-19Z" fill="url(#edgeSwirlB)" opacity="0.92" />
            <circle cx="13.2" cy="13.4" r="3.4" fill="#07111c" opacity="0.72" />
          </svg>
        ) : (
          <svg viewBox="0 0 24 24" className="h-5 w-5 drop-shadow-[0_0_8px_rgba(52,211,153,0.4)]">
            <defs>
              <linearGradient id="browserBadgeGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor={isChrome ? '#34d399' : '#a78bfa'} />
                <stop offset="100%" stopColor="#22d3ee" />
              </linearGradient>
            </defs>
            <circle cx="12" cy="12" r="9.5" fill="none" stroke="url(#browserBadgeGrad)" strokeWidth="2.4" />
            <circle cx="12" cy="12" r="4" fill="url(#browserBadgeGrad)" />
            <path d="M12 2.5 A9.5 9.5 0 0 1 21 15" fill="none" stroke="#67e8f9" strokeWidth="1.6" strokeOpacity="0.65" />
          </svg>
        )}
      </div>
    </div>
  );
};

interface PanelTheme {
  headerText: string;
  headerBg: string;
  accentLine: string;
  borderOuter: string;
  glowShadow: string;
  rowIconText: string;
  beamGradient: string;
}

const PANEL_THEMES: Record<'cyan' | 'green' | 'purple', PanelTheme> = {
  cyan: {
    headerText: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.26)]',
    headerBg: 'from-cyan-500/[0.06] via-cyan-950/[0.02] to-transparent',
    accentLine: 'from-[#00f0ff]/75 via-cyan-400/30 to-transparent',
    borderOuter: 'linear-gradient(145deg, rgba(0,240,255,0.34) 0%, rgba(255,255,255,0.10) 48%, rgba(168,85,247,0.22) 100%)',
    glowShadow: '0 14px 42px rgba(0,0,0,0.45), 0 0 18px rgba(0,240,255,0.06)',
    rowIconText: 'text-cyan-300',
    beamGradient: 'linear-gradient(90deg, transparent 0%, rgba(0,240,255,0.75) 50%, transparent 100%)',
  },
  green: {
    headerText: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.26)]',
    headerBg: 'from-emerald-500/[0.06] via-cyan-950/[0.02] to-transparent',
    accentLine: 'from-[#00ff88]/70 via-emerald-400/30 to-transparent',
    borderOuter: 'linear-gradient(145deg, rgba(0,255,136,0.30) 0%, rgba(255,255,255,0.10) 48%, rgba(0,240,255,0.24) 100%)',
    glowShadow: '0 14px 42px rgba(0,0,0,0.45), 0 0 18px rgba(0,255,136,0.05)',
    rowIconText: 'text-emerald-300',
    beamGradient: 'linear-gradient(90deg, transparent 0%, rgba(0,255,136,0.7) 50%, transparent 100%)',
  },
  purple: {
    headerText: 'text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.26)]',
    headerBg: 'from-violet-500/[0.06] via-fuchsia-950/[0.02] to-transparent',
    accentLine: 'from-violet-400/70 via-purple-400/30 to-transparent',
    borderOuter: 'linear-gradient(145deg, rgba(168,85,247,0.34) 0%, rgba(255,255,255,0.10) 48%, rgba(255,170,0,0.18) 100%)',
    glowShadow: '0 14px 42px rgba(0,0,0,0.45), 0 0 18px rgba(168,85,247,0.06)',
    rowIconText: 'text-purple-300',
    beamGradient: 'linear-gradient(90deg, transparent 0%, rgba(196,181,253,0.75) 50%, transparent 100%)',
  },
};

/* ───────────────────────── Main Overlay Component ───────────────────────── */

const Overlay: React.FC<OverlayProps> = ({ active, onActivate }) => {
  const [networkInfo, setNetworkInfo] = useState(initialNetworkInfo);
  const [edgeError, setEdgeError] = useState<string | null>(null);
  const [health, setHealth] = useState<HealthCheckStatus>(initialHealthStatus);
  const [diagnostics, setDiagnostics] = useState<LocalDiagnostics | null>(null);
  const [sections, setSections] = useState<VisitorSection[]>([]);
  const [typingCursor, setTypingCursor] = useState<{ cardIndex: number; charOffset: number }>({
    cardIndex: 0,
    charOffset: 0,
  });
  const [sequenceComplete, setSequenceComplete] = useState(false);
  const [localDate, setLocalDate] = useState<Date | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [bootUnlocked, setBootUnlocked] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const logoBlockRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const handleRetry = useCallback(() => {
    setIsRefreshing(true);
    setRefreshTick(prev => prev + 1);
  }, []);

  useEffect(() => {
    if (!active) return;

    let cancelled = false;
    let settled = false;
    let edgeData: VisitorNetworkInfo | null = null;
    let currentEdgeError: string | null = null;
    const edgeAbort = new AbortController();
    const healthAbort = new AbortController();
    const initialDiagnostics = collectLocalDiagnostics();
    setNetworkInfo(initialNetworkInfo);
    setEdgeError(null);
    setHealth(initialHealthStatus);
    setDiagnostics(initialDiagnostics);
    if (refreshTick === 0) {
      setSections([]);
      setTypingCursor({ cardIndex: 0, charOffset: 0 });
      setSequenceComplete(false);
    }
    setLocalDate(new Date());

    const finalizeEdge = (rawData: Partial<VisitorNetworkInfo> | null, err: string | null) => {
      if (cancelled || settled) return;
      settled = true;
      window.clearTimeout(fallbackTimer);
      const currentDiagnostics = collectLocalDiagnostics();
      const info = normalizeEdgeInfo(rawData);
      edgeData = info;
      currentEdgeError = err;
      setNetworkInfo(info);
      setEdgeError(err);
      setDiagnostics(currentDiagnostics);
      setSections(createVisitorSections(info, currentDiagnostics, new Date(), err));
      setIsRefreshing(false);
    };

    const fallbackTimer = window.setTimeout(() => {
      edgeAbort.abort();
      finalizeEdge(null, 'Edge request timed out');
    }, 5000);

    const healthTimer = window.setTimeout(() => {
      healthAbort.abort();
    }, 5000);

    const updateClock = () => setLocalDate(new Date());
    const updateDiagnostics = () => {
      const currentDiagnostics = collectLocalDiagnostics();
      setDiagnostics(currentDiagnostics);
      if (settled && edgeData) {
        setSections(createVisitorSections(edgeData, currentDiagnostics, new Date(), currentEdgeError));
      }
    };
    const clockInterval = window.setInterval(updateClock, 1000);
    window.addEventListener('resize', updateDiagnostics);
    window.addEventListener('online', updateDiagnostics);
    window.addEventListener('offline', updateDiagnostics);
    const navConn = (navigator as NavigatorWithDiagnostics).connection;
    navConn?.addEventListener?.('change', updateDiagnostics);

    // 1. Live Cloudflare edge visitor intelligence
    fetch('/api/visitor-intelligence', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      headers: { Accept: 'application/json' },
      signal: edgeAbort.signal,
    })
      .then(async response => {
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const json = (await response.json()) as Partial<VisitorNetworkInfo>;
        return { data: json, error: null as string | null };
      })
      .catch(err => ({
        data: null as Partial<VisitorNetworkInfo> | null,
        error: err instanceof Error ? err.message : 'Request failed',
      }))
      .then(result => finalizeEdge(result.data, result.error));

    // 2. Live backend health check with actual round-trip latency (ms)
    const healthStartedAt = performance.now();
    fetch('/api/health', {
      method: 'GET',
      cache: 'no-store',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
      signal: healthAbort.signal,
    })
      .then(async response => {
        window.clearTimeout(healthTimer);
        const latencyMs = Math.max(1, Math.round(performance.now() - healthStartedAt));
        if (!response.ok) {
          if (!cancelled) {
            setHealth({
              state: 'OFFLINE',
              latencyMs,
              openai: 'OFFLINE',
              gemini: 'OFFLINE',
              error: 'Service unavailable',
            });
          }
          return;
        }
        const payload = (await response.json()) as {
          status?: string;
          ready?: boolean;
          tiers?: { standard?: boolean; pro?: boolean };
        };
        const hasStandard = typeof payload.tiers?.standard === 'boolean' ? payload.tiers.standard : Boolean(payload.ready);
        const hasPro = typeof payload.tiers?.pro === 'boolean' ? payload.tiers.pro : Boolean(payload.ready);
        const state: HealthCheckStatus['state'] = hasStandard && hasPro ? 'ONLINE' : hasStandard || hasPro ? 'DEGRADED' : 'OFFLINE';
        if (!cancelled) {
          setHealth({
            state,
            latencyMs,
            openai: hasStandard ? 'ONLINE' : 'MISSING_ENV',
            gemini: hasPro ? 'ONLINE' : 'MISSING_ENV',
            error: !hasStandard && !hasPro ? 'Temporarily unavailable' : null,
          });
        }
      })
      .catch(() => {
        window.clearTimeout(healthTimer);
        if (!cancelled) {
          setHealth({
            state: 'OFFLINE',
            latencyMs: null,
            openai: 'OFFLINE',
            gemini: 'OFFLINE',
            error: 'Service unavailable',
          });
        }
      });

    return () => {
      cancelled = true;
      window.clearTimeout(fallbackTimer);
      window.clearTimeout(healthTimer);
      edgeAbort.abort();
      healthAbort.abort();
      window.clearInterval(clockInterval);
      window.removeEventListener('resize', updateDiagnostics);
      window.removeEventListener('online', updateDiagnostics);
      window.removeEventListener('offline', updateDiagnostics);
      navConn?.removeEventListener?.('change', updateDiagnostics);
    };
  }, [active, refreshTick]);

  // Unified, strictly sequential 7-phase GSAP AI Power-Up Boot Sequence
  useEffect(() => {
    if (!active) {
      setBootUnlocked(false);
      return;
    }

    const rootEl = rootRef.current;
    if (!rootEl) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = 0;
    }

    const ctx = gsap.context(() => {
      const curtain = rootEl.querySelector('[data-boot-curtain="true"]');
      const beamLeft = rootEl.querySelector<HTMLElement>('[data-boot-beam-left="true"]');
      const beamRight = rootEl.querySelector<HTMLElement>('[data-boot-beam-right="true"]');
      const sparkLeft = rootEl.querySelector<HTMLElement>('[data-boot-spark-left="true"]');
      const sparkRight = rootEl.querySelector<HTMLElement>('[data-boot-spark-right="true"]');
      const logoBlock = logoBlockRef.current;
      const wireLitLeft = rootEl.querySelector('[data-boot-wire-lit-left="true"]');
      const wireLitRight = rootEl.querySelector('[data-boot-wire-lit-right="true"]');
      const wireFrontLeft = rootEl.querySelector('[data-boot-wire-front-left="true"]');
      const wireFrontRight = rootEl.querySelector('[data-boot-wire-front-right="true"]');
      const wireLive = rootEl.querySelectorAll('[data-boot-wire-live="true"]');
      const logoAvatar = rootEl.querySelector('[data-boot-logo-avatar="true"]');
      const logoFlare = rootEl.querySelector('[data-boot-logo-flare="true"]');
      const brandBlock = rootEl.querySelector('[data-overlay-glass-brand-block="true"]');
      const brandStrip = rootEl.querySelector('[data-overlay-ascii-header="true"]');
      const impactFlash = rootEl.querySelector('[data-boot-impact-flash="true"]');
      const telemetryCards = rootEl.querySelectorAll('[data-boot-telemetry-card="true"]');
      const footerEl = rootEl.querySelector('[data-boot-footer="true"]');

      const letterById = (id: string) =>
        rootEl.querySelector<HTMLElement>(`[data-boot-letter="${id}"]`);

      const leftIds = ['m1', 'y1', 'm2', 'i1', 'c'];
      const rightIds = ['k', 'e', 'y2', 'a', 'i2'];
      const leftLetters = leftIds.map(letterById).filter((el): el is HTMLElement => Boolean(el));
      const rightLetters = rightIds.map(letterById).filter((el): el is HTMLElement => Boolean(el));

      if (prefersReduced) {
        gsap.set([beamLeft, beamRight, sparkLeft, sparkRight, wireFrontLeft, wireFrontRight, logoFlare, impactFlash, curtain], {
          autoAlpha: 0,
        });
        gsap.set([logoBlock, brandBlock, logoAvatar, wireLive, telemetryCards, footerEl, ...leftLetters, ...rightLetters], {
          autoAlpha: 1,
          x: 0,
          y: 0,
          scale: 1,
        });
        gsap.set([wireLitLeft, wireLitRight], { clipPath: 'inset(0 0% 0 0)' });
        setBootUnlocked(true);
        return;
      }

      // Compute exact Logo Block horizontal circuit centerline for beam stop & spark intersection
      let stopY = 92;
      if (logoBlock) {
        const rootRect = rootEl.getBoundingClientRect();
        const logoRect = logoBlock.getBoundingClientRect();
        if (logoRect.height > 0) {
          stopY = Math.max(24, Math.round(logoRect.top - rootRect.top + logoRect.height / 2));
        }
      }
      if (beamLeft) beamLeft.style.top = `${stopY}px`;
      if (beamRight) beamRight.style.top = `${stopY}px`;
      if (sparkLeft) sparkLeft.style.top = `${stopY}px`;
      if (sparkRight) sparkRight.style.top = `${stopY}px`;

      setBootUnlocked(false);

      // ── Phase 0: Dark & Locked Start ──────────────────────────────────────
      gsap.set(curtain, { autoAlpha: 1, yPercent: 0 });
      gsap.set([beamLeft, beamRight], { scaleY: 0, transformOrigin: 'bottom center', autoAlpha: 1 });
      gsap.set([sparkLeft, sparkRight], { autoAlpha: 0, scale: 0.25 });
      gsap.set(logoBlock, { opacity: 0.35 });
      gsap.set(wireLitLeft, { clipPath: 'inset(0 100% 0 0)' });
      gsap.set(wireLitRight, { clipPath: 'inset(0 0 0 100%)' });
      gsap.set(wireFrontLeft, { autoAlpha: 0, x: -96 });
      gsap.set(wireFrontRight, { autoAlpha: 0, x: 96 });
      gsap.set(wireLive, { autoAlpha: 0 });
      gsap.set(logoAvatar, { autoAlpha: 0, scale: 0.86 });
      gsap.set(logoFlare, { autoAlpha: 0, scale: 0.75 });
      gsap.set(brandBlock, { autoAlpha: 0.1 });
      gsap.set(impactFlash, { autoAlpha: 0, scaleX: 0.35 });
      gsap.set(leftLetters, { x: '-58vw', autoAlpha: 0 });
      gsap.set(rightLetters, { x: '58vw', autoAlpha: 0 });
      gsap.set(telemetryCards, { autoAlpha: 0, y: 26 });
      gsap.set(footerEl, { autoAlpha: 0, y: 18 });

      const leftWingWidth = wireLitLeft?.getBoundingClientRect().width || 560;
      const rightWingWidth = wireLitRight?.getBoundingClientRect().width || 560;

      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      // ── Phase 1: Dual Edge Power Surge (Bottom -> Logo Block Level) ───────
      tl.to([beamLeft, beamRight], {
        scaleY: 1,
        duration: 0.48,
        ease: 'power3.in',
      }, 0.08);

      // ── Phase 2: Electric Spark at Logo Block Junction & Fade Side Beams ──
      tl.addLabel('spark')
        .to([sparkLeft, sparkRight], {
          autoAlpha: 1,
          scale: 1.35,
          duration: 0.06,
          ease: 'power4.out',
        }, 'spark')
        .to(logoBlock, { opacity: 1, duration: 0.14, ease: 'power2.out' }, 'spark')
        .to([sparkLeft, sparkRight], {
          autoAlpha: 0.35,
          scale: 0.9,
          duration: 0.05,
        })
        .to([sparkLeft, sparkRight], {
          autoAlpha: 0.95,
          scale: 1.18,
          duration: 0.05,
        })
        .to([sparkLeft, sparkRight], {
          autoAlpha: 0,
          scale: 0.3,
          duration: 0.14,
          ease: 'power2.out',
        })
        .to([beamLeft, beamRight], {
          autoAlpha: 0,
          duration: 0.2,
          ease: 'power2.out',
        }, 'spark+=0.04');

      // ── Phase 3: Circuit Wires Ignite (Outer Edges -> Center Logo) ────────
      tl.addLabel('wires', 'spark+=0.18')
        .to(wireLitLeft, {
          clipPath: 'inset(0 0% 0 0)',
          duration: 0.56,
          ease: 'power2.inOut',
        }, 'wires')
        .to(wireLitRight, {
          clipPath: 'inset(0 0 0 0%)',
          duration: 0.56,
          ease: 'power2.inOut',
        }, 'wires')
        .fromTo(
          wireFrontLeft,
          { autoAlpha: 0.95, x: -72 },
          { x: leftWingWidth, autoAlpha: 0, duration: 0.56, ease: 'power2.inOut' },
          'wires',
        )
        .fromTo(
          wireFrontRight,
          { autoAlpha: 0.95, x: 72 },
          { x: -rightWingWidth, autoAlpha: 0, duration: 0.56, ease: 'power2.inOut' },
          'wires',
        )
        .to(wireLive, {
          autoAlpha: 1,
          duration: 0.24,
          ease: 'power2.out',
        }, 'wires+=0.46');

      // ── Phase 4: Logo Ignition (Avatar Flickers & Glows ON at Arrival) ────
      tl.addLabel('logoOn', 'wires+=0.56')
        .to(logoFlare, {
          autoAlpha: 0.95,
          scale: 1.24,
          duration: 0.1,
          ease: 'power3.out',
        }, 'logoOn')
        .to(logoAvatar, {
          autoAlpha: 0.85,
          scale: 1.03,
          duration: 0.08,
          ease: 'power2.out',
        }, 'logoOn')
        .to(logoAvatar, {
          autoAlpha: 0.3,
          duration: 0.05,
        })
        .to(logoAvatar, {
          autoAlpha: 1,
          scale: 1,
          duration: 0.16,
          ease: 'power2.out',
        })
        .to(logoFlare, {
          autoAlpha: 0,
          scale: 1.45,
          duration: 0.28,
          ease: 'power2.out',
        }, 'logoOn+=0.12');

      // ── Phase 5: Brand Block Lights Up & Darkness Curtain Sweeps Down ─────
      tl.addLabel('brandLight', 'logoOn+=0.34')
        .to(brandBlock, {
          autoAlpha: 1,
          duration: 0.26,
          ease: 'power2.out',
        }, 'brandLight')
        .to(curtain, {
          yPercent: 36,
          duration: 0.34,
          ease: 'power2.out',
        }, 'brandLight');

      // ── Phase 6: MY MICKEY AI Center-Out Dual-Side Collision (5 Pairs) ────
      const pairs: Array<{ leftId: string; rightId: string; recoil: number; strongFlash?: boolean }> = [
        { leftId: 'c', rightId: 'k', recoil: 8, strongFlash: true },
        { leftId: 'i1', rightId: 'e', recoil: 6 },
        { leftId: 'm2', rightId: 'y2', recoil: 5 },
        { leftId: 'y1', rightId: 'a', recoil: 4.5 },
        { leftId: 'm1', rightId: 'i2', recoil: 4, strongFlash: true },
      ];

      tl.addLabel('collide', 'brandLight+=0.30');

      pairs.forEach((pair, idx) => {
        const lEl = letterById(pair.leftId);
        const rEl = letterById(pair.rightId);
        const pairStart = `collide+=${(idx * 0.17).toFixed(2)}`;
        const impactAt = `collide+=${(idx * 0.17 + 0.18).toFixed(2)}`;

        if (lEl) {
          tl.to(lEl, {
            x: 0,
            autoAlpha: 1,
            duration: 0.18,
            ease: 'power4.in',
          }, pairStart)
            .to(lEl, {
              x: -pair.recoil,
              duration: 0.05,
              ease: 'power2.out',
            }, impactAt)
            .to(lEl, {
              x: 0,
              duration: 0.11,
              ease: 'back.out(2.6)',
            }, `${impactAt}+=0.05`);
        }

        if (rEl) {
          tl.to(rEl, {
            x: 0,
            autoAlpha: 1,
            duration: 0.18,
            ease: 'power4.in',
          }, pairStart)
            .to(rEl, {
              x: pair.recoil,
              duration: 0.05,
              ease: 'power2.out',
            }, impactAt)
            .to(rEl, {
              x: 0,
              duration: 0.11,
              ease: 'back.out(2.6)',
            }, `${impactAt}+=0.05`);
        }

        // Crisp impact flash & subtle horizontal recoil shake on collision
        if (impactFlash) {
          tl.fromTo(
            impactFlash,
            { autoAlpha: pair.strongFlash ? 0.95 : 0.45, scaleX: pair.strongFlash ? 0.45 : 0.65 },
            {
              autoAlpha: 0,
              scaleX: pair.strongFlash ? 2.4 : 1.55,
              duration: pair.strongFlash ? 0.2 : 0.14,
              ease: 'power2.out',
            },
            impactAt,
          );
        }

        if (brandStrip && pair.strongFlash) {
          tl.to(brandStrip, { x: -3, duration: 0.03, ease: 'none' }, impactAt)
            .to(brandStrip, { x: 3, duration: 0.03, ease: 'none' })
            .to(brandStrip, { x: 0, duration: 0.06, ease: 'power2.out' });
        }
      });

      // ── Phase 7: Strictly AFTER Final Pair Locks -> Unlock & Cascade Cards ─
      const unlockStart = `collide+=${((pairs.length - 1) * 0.17 + 0.36).toFixed(2)}`;
      tl.addLabel('unlock', unlockStart)
        .to(curtain, {
          yPercent: 105,
          autoAlpha: 0,
          duration: 0.38,
          ease: 'power2.inOut',
        }, 'unlock')
        .call(() => {
          setBootUnlocked(true);
        }, [], 'unlock+=0.05')
        .to(telemetryCards, {
          autoAlpha: 1,
          y: 0,
          duration: 0.42,
          stagger: 0.1,
          ease: 'power3.out',
        }, 'unlock+=0.10')
        .to(footerEl, {
          autoAlpha: 1,
          y: 0,
          duration: 0.34,
          ease: 'power2.out',
        }, 'unlock+=0.28');
    }, rootRef);

    return () => {
      ctx.revert();
    };
  }, [active]);

  // Slow, sequential typewriter engine across all 9 overlay telemetry cards (starts strictly after Phase 7 unlock)
  useEffect(() => {
    if (!active || !bootUnlocked || sections.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setTypingCursor({ cardIndex: sections.length, charOffset: 9999 });
      setSequenceComplete(true);
      return;
    }

    let cancelled = false;
    const sleep = (ms: number) => new Promise<void>(resolve => { window.setTimeout(resolve, ms); });

    const runTypewriter = async () => {
      setSequenceComplete(false);
      setTypingCursor({ cardIndex: 0, charOffset: 0 });

      for (let i = 0; i < sections.length; i += 1) {
        if (cancelled) return;
        const sec = sections[i];
        const totalChars =
          (sec.value?.length || 0) +
          (sec.detail?.length || 0) +
          (sec.extra?.length || 0);

        for (let c = 1; c <= totalChars; c += 1) {
          if (cancelled) return;
          setTypingCursor({ cardIndex: i, charOffset: c });
          await sleep(28);
        }
        // Brief readable pause before starting the next card in sequence
        await sleep(140);
      }

      if (!cancelled) {
        setTypingCursor({ cardIndex: sections.length, charOffset: 9999 });
        setSequenceComplete(true);
      }
    };

    void runTypewriter();
    return () => { cancelled = true; };
  }, [active, bootUnlocked, sections.length]);

  const language = diagnostics?.language.split(',')[0] || 'en';
  const timezone = diagnostics?.timezone || 'Detecting timezone…';
  let liveTime = '--:--:--';
  let liveDateLabel = '';
  if (localDate) {
    try {
      liveTime = new Intl.DateTimeFormat(language, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZone: timezone === 'Detecting timezone…' ? undefined : timezone,
      }).format(localDate);
      liveDateLabel = new Intl.DateTimeFormat(language, {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        timeZone: timezone === 'Detecting timezone…' ? undefined : timezone,
      }).format(localDate);
    } catch {
      liveTime = localDate.toTimeString().slice(0, 8);
      liveDateLabel = localDate.toDateString();
    }
  }

  const sectionState = edgeError
    ? 'UNAVAILABLE'
    : networkInfo.status === 'LIVE' && networkInfo.ip
      ? 'LIVE'
      : networkInfo.status === 'UNAVAILABLE'
        ? 'UNAVAILABLE'
        : 'LINKING';

  const isLiveBadge = sectionState === 'LIVE';
  const isLimitedBadge = sectionState === 'UNAVAILABLE';

  const panelGroups = useMemo(() => {
    const byId = new Map(sections.map((s, idx) => [s.id, { section: s, index: idx }]));
    return [
      {
        title: 'PUBLIC ADDRESS & TELEMETRY',
        theme: 'cyan' as const,
        items: ['public-address', 'local-time', 'language-viewport']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
      {
        title: 'GEOLOCATION & CLIENT ENVIRONMENT',
        theme: 'green' as const,
        items: ['geo-location', 'browser-device', 'connection']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
      {
        title: 'NETWORK & HARDWARE',
        theme: 'purple' as const,
        items: ['carrier-network', 'device-profile', 'privacy-status']
          .map(id => byId.get(id as VisitorSection['id']))
          .filter((item): item is { section: VisitorSection; index: number } => Boolean(item)),
      },
    ];
  }, [sections]);

  // Progress bar ratios derived strictly from live local diagnostics (0 when not exposed by browser)
  const speedRatio = diagnostics?.downlinkMbps !== null && diagnostics?.downlinkMbps !== undefined
    ? Math.min(100, Math.max(4, (diagnostics.downlinkMbps / 20) * 100))
    : 0;
  const coresRatio = diagnostics?.coresValue !== null && diagnostics?.coresValue !== undefined
    ? Math.min(100, Math.max(6, (diagnostics.coresValue / 16) * 100))
    : 0;
  const memoryRatio = diagnostics?.memoryValue !== null && diagnostics?.memoryValue !== undefined
    ? Math.min(100, Math.max(6, (diagnostics.memoryValue / 32) * 100))
    : 0;

  return (
    <div
      ref={rootRef}
      data-overlay-root="true"
      data-boot-unlocked={bootUnlocked ? 'true' : 'false'}
      className={`cyber-welcome cyber-welcome--intel fixed inset-0 w-screen h-[100dvh] rounded-none z-[150] flex flex-col overflow-hidden bg-[#020408] font-sans text-[#e2e8f0] transition-all duration-700 will-change-transform ${
        active
          ? `translate-y-0 opacity-100 ${bootUnlocked ? 'pointer-events-auto' : 'pointer-events-none select-none'}`
          : '-translate-y-full opacity-0 pointer-events-none'
      }`}
      aria-hidden={!active}
    >
      {/* Scoped GPU-accelerated glass HUD animations */}
      <style>{`
        @keyframes hudOrbFloat {
          0%, 100% { transform: translate3d(0, 0, 0) scale(1); }
          50% { transform: translate3d(14px, -12px, 0) scale(1.06); }
        }
        @keyframes hudSignalBar {
          0%, 100% { transform: scaleY(0.86); opacity: 0.85; }
          50% { transform: scaleY(1); opacity: 1; }
        }
        @keyframes hudGridScan {
          0% { transform: translateY(-25vh); opacity: 0; }
          12% { opacity: 0.65; }
          88% { opacity: 0.65; }
          100% { transform: translateY(115vh); opacity: 0; }
        }
        @keyframes hudReticlePulse {
          0%, 100% { opacity: 0.5; filter: drop-shadow(0 0 2px rgba(34,211,238,0.22)); }
          50% { opacity: 0.95; filter: drop-shadow(0 0 6px rgba(34,211,238,0.65)); }
        }
        @keyframes hudEdgeSweepL {
          0% { transform: translateX(-100%); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translateX(260%); opacity: 0; }
        }
        @keyframes hudEdgeSweepR {
          0% { transform: translateX(100%); opacity: 0; }
          30% { opacity: 1; }
          100% { transform: translateX(-260%); opacity: 0; }
        }
        @keyframes hudNeonFlicker {
          0%, 92%, 95%, 97.5%, 100% { opacity: 1; }
          93% { opacity: 0.88; }
          96% { opacity: 0.94; }
          98.2% { opacity: 0.86; }
        }
        @keyframes hudDotPulse {
          0%, 100% { opacity: 0.72; transform: scale(0.95); }
          50% { opacity: 1; transform: scale(1.16); }
        }
        @keyframes hudWirePulse {
          0% { stroke-dashoffset: 118; opacity: 0; }
          10% { opacity: 1; }
          85% { opacity: 1; }
          100% { stroke-dashoffset: -18; opacity: 0; }
        }
        @keyframes hudNodePing {
          0% { transform: scale(1); opacity: 0.85; }
          38% { transform: scale(2.6); opacity: 0; }
          100% { transform: scale(2.6); opacity: 0; }
        }
        @keyframes hudHaloSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes hudEmblemBreathe {
          0%, 100% { filter: drop-shadow(0 0 10px rgba(34,211,238,0.45)) drop-shadow(0 0 18px rgba(168,85,247,0.22)); }
          50% { filter: drop-shadow(0 0 16px rgba(34,211,238,0.75)) drop-shadow(0 0 28px rgba(232,121,249,0.42)); }
        }
        @keyframes hudHeadTrace {
          from { stroke-dashoffset: 100; }
          to { stroke-dashoffset: -100; }
        }
        @keyframes hudEkgDraw {
          0% { stroke-dashoffset: 100; opacity: 0.55; }
          55% { stroke-dashoffset: 0; opacity: 1; }
          100% { stroke-dashoffset: -100; opacity: 0.55; }
        }
        @keyframes hudRadarArc {
          0%, 100% { opacity: 0.28; }
          45% { opacity: 1; }
        }
        @keyframes hudStatusPulse {
          0%, 100% { box-shadow: 0 0 10px rgba(0,255,136,0.12), inset 0 1px 0 rgba(0,255,136,0.18); }
          50% { box-shadow: 0 0 18px rgba(0,255,136,0.24), inset 0 1px 0 rgba(0,255,136,0.28); }
        }
        @keyframes hudPanelBeam {
          0% { transform: translateX(-110%); opacity: 0; }
          18% { opacity: 0.9; }
          82% { opacity: 0.9; }
          100% { transform: translateX(260%); opacity: 0; }
        }
        @keyframes hudBarShimmer {
          0% { transform: translateX(-120%) skewX(-20deg); }
          100% { transform: translateX(280%) skewX(-20deg); }
        }
        @keyframes hudLaunchSweep {
          0% { transform: translateX(-140%) skewX(-22deg); }
          45%, 100% { transform: translateX(260%) skewX(-22deg); }
        }
        @keyframes hudLaunchAura {
          0%, 100% { box-shadow: 0 0 16px rgba(0,240,255,0.18), 0 0 12px rgba(168,85,247,0.1), inset 0 1px 0 rgba(0,240,255,0.22); }
          50% { box-shadow: 0 0 26px rgba(0,240,255,0.32), 0 0 18px rgba(168,85,247,0.2), inset 0 1px 0 rgba(0,240,255,0.36); }
        }
        @keyframes hudTypeCursor {
          0%, 49% { opacity: 1; }
          50%, 100% { opacity: 0.15; }
        }
        .hud-type-cursor { animation: hudTypeCursor 0.85s steps(1, end) infinite; }

        .hud-orb-float { animation: hudOrbFloat 11s ease-in-out infinite; }
        .hud-signal-bar { animation: hudSignalBar 2.4s ease-in-out infinite; }
        .hud-grid-scan { animation: hudGridScan 9.5s linear infinite; }
        .hud-reticle-pulse { animation: hudReticlePulse 3.8s ease-in-out infinite; }
        .hud-edge-sweep-l { animation: hudEdgeSweepL 4.6s linear infinite; }
        .hud-edge-sweep-r { animation: hudEdgeSweepR 4.6s linear infinite; }
        .hud-neon-flicker { animation: hudNeonFlicker 8s linear infinite; }
        .hud-dot-pulse { animation: hudDotPulse 2.1s ease-in-out infinite; }
        .hud-wire-pulse { stroke-dasharray: 18 100; animation: hudWirePulse 2.8s linear infinite; }
        .hud-node-ping { animation: hudNodePing 2.8s ease-out infinite; }
        .hud-halo-spin { animation: hudHaloSpin 22s linear infinite; }
        .hud-emblem-breathe { animation: hudEmblemBreathe 3.4s ease-in-out infinite; }
        .hud-head-trace { stroke-dasharray: 18 82; animation: hudHeadTrace 3.6s linear infinite; }
        .hud-ekg-draw { stroke-dasharray: 65 35; animation: hudEkgDraw 2.1s linear infinite; }
        .hud-radar-inner { animation: hudRadarArc 1.8s ease-in-out infinite; }
        .hud-radar-outer { animation: hudRadarArc 1.8s ease-in-out 0.32s infinite; }
        .hud-status-pulse { animation: hudStatusPulse 2.8s ease-in-out infinite; }
        .hud-panel-beam { animation: hudPanelBeam 5.4s ease-in-out infinite; }
        .hud-bar-shimmer { animation: hudBarShimmer 2.6s ease-in-out infinite; }
        .hud-launch-sweep { animation: hudLaunchSweep 3.8s ease-in-out infinite; }
        .hud-launch-aura { animation: hudLaunchAura 2.8s ease-in-out infinite; }

        @media (prefers-reduced-motion: reduce) {
          .hud-orb-float,
          .hud-signal-bar,
          .hud-grid-scan,
          .hud-reticle-pulse,
          .hud-edge-sweep-l,
          .hud-edge-sweep-r,
          .hud-neon-flicker,
          .hud-dot-pulse,
          .hud-wire-pulse,
          .hud-node-ping,
          .hud-halo-spin,
          .hud-emblem-breathe,
          .hud-head-trace,
          .hud-ekg-draw,
          .hud-radar-inner,
          .hud-radar-outer,
          .hud-status-pulse,
          .hud-panel-beam,
          .hud-bar-shimmer,
          .hud-launch-sweep,
          .hud-launch-aura {
            animation: none !important;
          }
        }
      `}</style>

      {/* Full-bleed background artwork + deep-dark smoked scrim */}
      <div
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
        aria-hidden="true"
      />

      {/* Restrained Deep-Void Ambient Accents (keeps obsidian canvas dark) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="hud-orb-float absolute -top-28 left-1/2 -translate-x-1/2 h-[260px] w-[520px] rounded-full bg-cyan-950/30 blur-3xl" />
        <div
          className="hud-orb-float absolute top-[38%] left-[42%] h-[240px] w-[260px] rounded-full bg-violet-950/20 blur-3xl"
          style={{ animationDelay: '-2.5s' }}
        />
        <div
          className="hud-orb-float absolute top-[18%] right-[8%] h-[200px] w-[220px] rounded-full bg-emerald-950/15 blur-3xl"
          style={{ animationDelay: '-6s' }}
        />
      </div>

      {/* Delicate digital coordinate grid (rgba(0, 240, 255, 0.028)) */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0, 240, 255, 0.028) 1px, transparent 1px), linear-gradient(90deg, rgba(0, 240, 255, 0.028) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
        aria-hidden="true"
      />
      {/* Slow subtle scanline sweep */}
      <div
        className="hud-grid-scan pointer-events-none absolute inset-x-0 top-0 h-24"
        style={{
          background:
            'linear-gradient(180deg, transparent 0%, rgba(0,240,255,0.015) 65%, rgba(0,240,255,0.065) 98%, transparent 100%)',
        }}
        aria-hidden="true"
      />

      {/* Phase 0–7 Darkness Curtain (veils screen on boot, sweeps down in Phase 5, clears completely in Phase 7) */}
      <div
        data-boot-curtain="true"
        className="pointer-events-none fixed inset-0 z-20 bg-gradient-to-b from-[#020408]/95 via-[#020408]/92 to-[#020408]/96 will-change-transform"
        aria-hidden="true"
      />

      {/* Phase 1–2 Dual Edge Vertical Power Surge Beams + Electric Spark Bursts (Bottom -> Logo Block Centerline) */}
      <div
        data-boot-power-layer="true"
        className="pointer-events-none fixed inset-0 z-40 overflow-hidden"
        aria-hidden="true"
      >
        {/* Left Vertical Power Beam */}
        <span
          data-boot-beam-left="true"
          className="absolute left-0 bottom-0 w-[2.5px] will-change-transform"
          style={{
            top: '92px',
            background:
              'linear-gradient(0deg, rgba(0,240,255,0.18) 0%, rgba(0,240,255,0.95) 68%, rgba(224,242,254,1) 100%)',
            boxShadow: '0 0 12px rgba(0,240,255,0.85), 0 0 24px rgba(0,255,136,0.45)',
          }}
        />
        {/* Right Vertical Power Beam */}
        <span
          data-boot-beam-right="true"
          className="absolute right-0 bottom-0 w-[2.5px] will-change-transform"
          style={{
            top: '92px',
            background:
              'linear-gradient(0deg, rgba(0,240,255,0.18) 0%, rgba(0,240,255,0.95) 68%, rgba(224,242,254,1) 100%)',
            boxShadow: '0 0 12px rgba(0,240,255,0.85), 0 0 24px rgba(0,255,136,0.45)',
          }}
        />

        {/* Left Electric Arc / Spark Burst */}
        <div
          data-boot-spark-left="true"
          className="absolute left-0 -translate-y-1/2 -translate-x-1/3 h-14 w-14 flex items-center justify-center opacity-0 will-change-transform"
          style={{ top: '92px' }}
        >
          <span
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(165,243,252,0.9) 24%, rgba(0,240,255,0.55) 52%, transparent 74%)',
            }}
          />
          <svg viewBox="0 0 40 40" className="relative h-12 w-12 overflow-visible" fill="none">
            <path d="M8 20 L18 14 L15 20 L29 12 L22 21 L34 20 L21 25 L26 32 L16 24 L11 30 Z" fill="#e0f2fe" stroke="#00f0ff" strokeWidth="1" />
          </svg>
        </div>

        {/* Right Electric Arc / Spark Burst */}
        <div
          data-boot-spark-right="true"
          className="absolute right-0 -translate-y-1/2 translate-x-1/3 h-14 w-14 flex items-center justify-center opacity-0 will-change-transform"
          style={{ top: '92px' }}
        >
          <span
            className="absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, rgba(255,255,255,1) 0%, rgba(165,243,252,0.9) 24%, rgba(0,240,255,0.55) 52%, transparent 74%)',
            }}
          />
          <svg viewBox="0 0 40 40" className="relative h-12 w-12 overflow-visible -scale-x-100" fill="none">
            <path d="M8 20 L18 14 L15 20 L29 12 L22 21 L34 20 L21 25 L26 32 L16 24 L11 30 Z" fill="#e0f2fe" stroke="#00f0ff" strokeWidth="1" />
          </svg>
        </div>
      </div>

      {/* Full Edge-to-Edge Inner Glass Container (scroll locked during boot, unlocks cleanly in Phase 7) */}
      <div
        ref={scrollContainerRef}
        data-overlay-glass="true"
        className={`relative z-30 flex h-full min-h-0 w-full flex-1 flex-col overflow-x-hidden rounded-none bg-transparent ${
          bootUnlocked ? 'overflow-y-auto' : 'overflow-y-hidden'
        }`}
      >
        <div className="flex min-h-full w-full flex-1 flex-col pt-3 pb-4 sm:pt-4 sm:pb-5 lg:pt-5 lg:pb-6">
        <h1 className="sr-only">MY MICKEY AI</h1>

        {/* 1. Top Crystal-Clear Glass Logo Block (matches /home hero glass exactly; scrolls cleanly above sticky brand bridge) */}
        <div
          ref={logoBlockRef}
          data-overlay-glass-logo-block="true"
          data-overlay-emblem-row="true"
          className="relative z-10 shrink-0 w-full rounded-none border-x-0 border-y border-white/10 bg-black/15 backdrop-blur-[2px] py-3.5 sm:py-4 px-0 shadow-[0_18px_50px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden flex items-center justify-center"
        >
          {/* Top hairline electric wire */}
          <div
            className="pointer-events-none absolute top-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80"
            aria-hidden="true"
          />
          {/* Subtle static HUD radial aura matching /home hero */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-[34rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.10)_0%,rgba(167,139,250,0.05)_45%,transparent_75%)]"
            aria-hidden="true"
          />
          <div
            data-overlay-center-logo="true"
            className="relative z-10 w-full flex items-center justify-center min-w-0"
          >
            <CyberMickeyEmblem />
          </div>
          {/* Bottom hairline accent */}
          <div
            className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00ff88]/45 via-cyan-400/30 to-violet-400/45"
            aria-hidden="true"
          />
        </div>

        {/* 2. Sticky Crystal-Clear Glass Brand Bridge (10-letter center-out dual-side collision; locks to top-0 while telemetry cards glide underneath) */}
        <header
          data-overlay-glass-brand-block="true"
          className="sticky top-0 z-30 mt-2.5 sm:mt-3 shrink-0 w-full rounded-none border-x-0 border-y border-white/10 bg-black/15 backdrop-blur-[2px] py-3 sm:py-3.5 px-3 sm:px-8 shadow-[0_18px_50px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)] overflow-hidden flex items-center justify-center"
        >
          {/* Top hairline electric wire */}
          <div
            className="pointer-events-none absolute top-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80"
            aria-hidden="true"
          />
          {/* Subtle static HUD radial aura matching /home hero */}
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-48 w-[34rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.10)_0%,rgba(167,139,250,0.05)_45%,transparent_75%)]"
            aria-hidden="true"
          />
          {/* Crisp Center Collision Impact Flash */}
          <div
            data-boot-impact-flash="true"
            className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-28 opacity-0 will-change-transform"
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(255,255,255,0.92) 0%, rgba(103,232,249,0.55) 38%, rgba(0,255,136,0.22) 62%, transparent 78%)',
            }}
            aria-hidden="true"
          />
          <div className="relative z-10 w-full flex justify-center overflow-hidden py-0.5">
            <div
              aria-hidden="true"
              data-overlay-ascii-header="true"
              className="inline-flex items-start select-none"
              style={{
                fontFamily:
                  "'JetBrains Mono', 'Fira Code', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                fontSize: 'clamp(5.2px, 1.44vw, 17px)',
                fontVariantLigatures: 'none',
              }}
            >
              {MY_MICKEY_ASCII_TOKENS.map((token) =>
                token.isSpace ? (
                  <pre
                    key={token.id}
                    className="m-0 whitespace-pre font-mono font-bold tracking-normal leading-[1.05] text-left select-none"
                  >
                    {token.art}
                  </pre>
                ) : (
                  <pre
                    key={token.id}
                    data-boot-letter={token.id}
                    className={`m-0 whitespace-pre font-mono font-bold tracking-normal leading-[1.05] text-left bg-gradient-to-r ${token.gradientClass || 'from-[#00f0ff] to-[#00ff88]'} bg-clip-text text-transparent drop-shadow-[0_0_12px_rgba(0,240,255,0.28)] select-none will-change-transform`}
                  >
                    {token.art}
                  </pre>
                ),
              )}
            </div>
          </div>
          {/* Bottom hairline accent */}
          <div
            className="pointer-events-none absolute bottom-0 left-0 h-[1px] w-full bg-gradient-to-r from-[#00ff88]/45 via-cyan-400/30 to-violet-400/45"
            aria-hidden="true"
          />
        </header>

        {/* ─── MAIN 3-COLUMN FROSTED GLASS TELEMETRY PANELS (glides underneath the sticky brand bridge) ─── */}
        <section
          aria-label="Live visitor intelligence"
          className="relative z-10 my-auto py-4 lg:py-5 px-3 sm:px-8 lg:px-10 mx-auto w-full grid grid-cols-1 lg:grid-cols-3 gap-4 xl:gap-5 items-stretch"
        >
          {panelGroups.map((group, groupIndex) => {
            const theme = PANEL_THEMES[group.theme];
            return (
              <div
                key={group.title}
                data-boot-telemetry-card="true"
                className="relative mx-auto w-full rounded-2xl flex flex-col overflow-hidden border border-white/10 bg-black/15 backdrop-blur-[2px] shadow-[0_14px_42px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] will-change-transform"
              >
                {/* Subtle animated top-border light sweep */}
                <span
                  className="hud-panel-beam pointer-events-none absolute top-0 left-0 h-[1.5px] w-1/2 z-20"
                  style={{
                    animationDelay: `${groupIndex * 1.4}s`,
                    background: theme.beamGradient,
                  }}
                  aria-hidden="true"
                />

                {/* Crystal-Clear Transparent Glass Card Surface */}
                <div className="relative flex flex-1 flex-col rounded-[15px] bg-transparent p-3.5 sm:p-4 overflow-hidden">
                  {/* Subtle Top-edge dark wash */}
                  <div
                    className={`pointer-events-none absolute inset-x-0 top-0 h-12 bg-gradient-to-b ${theme.headerBg}`}
                    aria-hidden="true"
                  />

                  {/* Panel Header (Strictly Centered) */}
                  <div className="relative mb-3 pb-2 border-b border-white/10 text-center">
                    <h2 className={`text-[10.5px] sm:text-[11px] font-semibold tracking-[0.16em] uppercase font-mono ${theme.headerText}`}>
                      {group.title}
                    </h2>
                    <span className={`mt-1.5 relative block h-[1px] w-full overflow-hidden bg-gradient-to-r ${theme.accentLine}`}>
                      <span
                        className="hud-panel-beam absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-cyan-200/60 to-transparent"
                        style={{ animationDelay: `${groupIndex * 1.4 + 0.6}s` }}
                        aria-hidden="true"
                      />
                    </span>
                  </div>

                  {/* 3 Stacked Clear Glass Sub-cards (Centered + Zero-Shift Sequential Typewriter) */}
                  <div className="relative flex flex-1 flex-col gap-2.5 justify-between">
                    {group.items.map(({ section, index }) => {
                      const isDone = sequenceComplete || index < typingCursor.cardIndex;
                      const isTyping = !sequenceComplete && index === typingCursor.cardIndex;
                      const hasStarted = isDone || isTyping;

                      const fullValue = section.id === 'local-time' ? liveTime : section.value;
                      const fullDetail = section.id === 'local-time' ? (liveDateLabel || section.detail) : section.detail;
                      const fullExtra = section.id === 'local-time' ? (section.extra || timezone) : (section.extra || '');

                      const offset = isDone ? 99999 : isTyping ? typingCursor.charOffset : 0;
                      const valLen = fullValue.length;
                      const detLen = fullDetail.length;

                      const shownValue = isDone ? fullValue : fullValue.slice(0, Math.min(offset, valLen));
                      const shownDetail = isDone
                        ? fullDetail
                        : fullDetail.slice(0, Math.max(0, Math.min(offset - valLen, detLen)));
                      const shownExtra = isDone
                        ? fullExtra
                        : fullExtra.slice(0, Math.max(0, offset - valLen - detLen));

                      const cursorOnValue = isTyping && offset <= valLen;
                      const cursorOnDetail = isTyping && offset > valLen && offset <= valLen + detLen;
                      const cursorOnExtra = isTyping && Boolean(fullExtra) && offset > valLen + detLen;

                      const cursorEl = (
                        <span
                          className="hud-type-cursor inline-block ml-0.5 text-[#00f0ff] font-normal"
                          aria-hidden="true"
                        >
                          ▍
                        </span>
                      );

                      const renderReservedLine = (
                        fullText: string,
                        shownText: string,
                        showCursor: boolean,
                        className: string,
                        prefix?: React.ReactNode,
                      ) => (
                        <div className="grid justify-items-center w-full">
                          <div
                            aria-hidden="true"
                            className={`[grid-area:1/1] invisible select-none pointer-events-none ${className}`}
                          >
                            {prefix}
                            {fullText || '\u00A0'}
                          </div>
                          <div className={`[grid-area:1/1] ${className}`}>
                            {shownText ? prefix : null}
                            {shownText}
                            {showCursor ? cursorEl : null}
                          </div>
                        </div>
                      );

                      return (
                        <div
                          key={section.id}
                          className={`mx-auto w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 shadow-[0_6px_18px_rgba(0,0,0,0.22)] transition-all duration-300 flex flex-col items-center justify-center text-center ${
                            hasStarted ? 'opacity-100 translate-y-0' : 'opacity-35 translate-y-0.5'
                          }`}
                        >
                          {/* Row Label (Centered) */}
                          <div className={`flex items-center justify-center gap-2 text-[9.5px] uppercase tracking-[0.14em] ${theme.rowIconText} mb-2 font-mono font-semibold`}>
                            <section.Icon size={13} className={`${theme.rowIconText} shrink-0`} strokeWidth={1.75} aria-hidden="true" />
                            <span>{section.label}</span>
                          </div>

                          {/* Custom centered rich content */}
                          {section.id === 'local-time' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <AnalogClock date={localDate} />
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-lg sm:text-xl font-bold tracking-wider text-[#e2e8f0] tabular-nums leading-tight font-mono',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-slate-400 mt-0.5',
                                )}
                                {renderReservedLine(
                                  fullExtra,
                                  shownExtra,
                                  cursorOnExtra,
                                  'text-[10px] text-[#64748b]',
                                )}
                              </div>
                            </div>
                          ) : section.id === 'language-viewport' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <ViewportMiniGraphic />
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-sm font-semibold text-[#e2e8f0] break-words',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5 tabular-nums',
                                )}
                              </div>
                            </div>
                          ) : section.id === 'geo-location' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-500/30 bg-[#040d15] shadow-[inset_0_1px_0_rgba(0,240,255,0.14)]">
                                <MapPin size={16} className="text-[#00f0ff]" aria-hidden="true" />
                              </div>
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-sm font-semibold text-[#e2e8f0] leading-snug break-words',
                                  section.flag ? <span className="mr-1.5">{section.flag}</span> : undefined,
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5',
                                )}
                              </div>
                            </div>
                          ) : section.id === 'browser-device' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <BrowserOsBadges
                                os={diagnostics?.operatingSystem || ''}
                                browser={diagnostics?.browser || ''}
                              />
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-sm font-semibold text-[#e2e8f0]',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5',
                                )}
                              </div>
                            </div>
                          ) : section.id === 'connection' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-sm font-semibold text-[#e2e8f0] tabular-nums',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5',
                                )}
                              </div>
                              <div className="flex flex-col items-center gap-1 w-28">
                                <div className="h-2 w-full rounded-full bg-[#020408] overflow-hidden border border-slate-800/90 p-[1px]">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-violet-500 via-[#00f0ff] to-[#00ff88] shadow-[0_0_6px_rgba(0,240,255,0.4)] transition-all duration-700"
                                    style={{ width: `${speedRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/55 to-transparent" />
                                  </div>
                                </div>
                                <span className="text-[9px] text-[#64748b] tracking-wide">Connect Speed</span>
                              </div>
                            </div>
                          ) : section.id === 'carrier-network' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <CarrierSignalChart isLive={isLiveBadge} />
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-[15px] font-semibold text-[#e2e8f0] tracking-wide break-words leading-snug',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5 font-mono tabular-nums',
                                )}
                              </div>
                            </div>
                          ) : section.id === 'device-profile' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-sm font-semibold text-[#e2e8f0] tabular-nums',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5 tabular-nums',
                                )}
                              </div>
                              <div className="flex flex-col gap-1.5 w-28" aria-hidden="true">
                                <div className="h-2 w-full rounded-full bg-[#020408] overflow-hidden border border-slate-800/90 p-[1px]">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-violet-500 to-[#00f0ff] shadow-[0_0_5px_rgba(168,85,247,0.4)]"
                                    style={{ width: `${coresRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" style={{ animationDelay: '-0.8s' }} />
                                  </div>
                                </div>
                                <div className="h-2 w-full rounded-full bg-[#020408] overflow-hidden border border-slate-800/90 p-[1px]">
                                  <div
                                    className="relative overflow-hidden h-full rounded-full bg-gradient-to-r from-cyan-500 to-[#00ff88] shadow-[0_0_5px_rgba(0,255,136,0.35)]"
                                    style={{ width: `${memoryRatio}%` }}
                                  >
                                    <span className="hud-bar-shimmer pointer-events-none absolute inset-y-0 left-0 w-1/2 bg-gradient-to-r from-transparent via-white/50 to-transparent" style={{ animationDelay: '-1.7s' }} />
                                  </div>
                                </div>
                              </div>
                            </div>
                          ) : section.id === 'privacy-status' ? (
                            <div className="flex flex-col items-center justify-center gap-2 w-full">
                              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet-500/35 bg-[#090612] shadow-[inset_0_1px_0_rgba(168,85,247,0.18),0_0_10px_rgba(168,85,247,0.15)]">
                                <ShieldCheck size={17} className="text-violet-300" aria-hidden="true" />
                              </div>
                              <div className="min-w-0 w-full flex flex-col items-center">
                                {renderReservedLine(
                                  fullValue,
                                  shownValue,
                                  cursorOnValue,
                                  'text-[15px] font-semibold text-[#e2e8f0] tracking-wide break-words leading-snug',
                                )}
                                {renderReservedLine(
                                  fullDetail,
                                  shownDetail,
                                  cursorOnDetail,
                                  'text-[11px] text-[#64748b] mt-0.5',
                                )}
                              </div>
                            </div>
                          ) : (
                            <div className="w-full flex flex-col items-center">
                              {renderReservedLine(
                                fullValue,
                                shownValue,
                                cursorOnValue,
                                'text-[15px] font-semibold text-[#00f0ff] tracking-wide break-words font-mono tabular-nums',
                              )}
                              {renderReservedLine(
                                fullDetail,
                                shownDetail,
                                cursorOnDetail,
                                'text-[11px] text-[#64748b] mt-0.5',
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                    {/* Clear glass placeholder skeletons while initial fetch resolves */}
                    {group.items.length === 0 && [0, 1, 2].map(slot => (
                      <div
                        key={slot}
                        className="h-[88px] rounded-xl border border-white/[0.16] bg-white/[0.03] px-3.5 py-3 animate-pulse flex flex-col items-center justify-center gap-2"
                      >
                        <div className="h-2.5 w-24 rounded bg-white/[0.14]" />
                        <div className="h-3.5 w-2/3 rounded bg-white/[0.08]" />
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </section>

        {/* ─── BOTTOM GLASS STATUS BAR & LAUNCH BUTTON ─── */}
        <footer data-boot-footer="true" className="relative z-10 shrink-0 pt-1 px-3 sm:px-8 lg:px-10 will-change-transform">
          {/* Sleek Smoked Obsidian Status Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-xl bg-black/25 backdrop-blur-[2px] border border-white/10 px-4 py-2 shadow-[0_10px_24px_rgba(0,0,0,0.45)] text-[10px] tracking-[0.12em] font-mono">
            <div className="flex flex-wrap items-center gap-3">
              <span className="inline-flex items-center gap-2 text-[#e2e8f0] font-semibold">
                <span
                  className={`h-2 w-2 rounded-full ${
                    isLiveBadge
                      ? 'bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse'
                      : isLimitedBadge
                      ? 'bg-[#ffaa00] shadow-[0_0_6px_#ffaa00]'
                      : 'bg-[#00f0ff] shadow-[0_0_6px_#00f0ff] animate-pulse'
                  }`}
                  aria-hidden="true"
                />
                {sectionState}
              </span>
              <span className="text-slate-700">|</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="text-[#64748b]">API</span>
                <span
                  className={
                    health.state === 'ONLINE'
                      ? 'text-[#00ff88]'
                      : health.state === 'DEGRADED'
                        ? 'text-[#ffaa00]'
                        : health.state === 'OFFLINE'
                          ? 'text-red-400'
                          : 'text-[#00f0ff]'
                  }
                >
                  {health.state === 'checking' ? 'PROBING' : health.state}
                </span>
                {health.latencyMs !== null && (
                  <span className="text-slate-400 tabular-nums">{health.latencyMs} ms</span>
                )}
              </span>
              <span className="text-slate-700">|</span>
              <span className="inline-flex items-center gap-2">
                <span className={health.openai === 'ONLINE' ? 'text-[#00ff88]' : health.openai === 'MISSING_ENV' ? 'text-[#ffaa00]' : 'text-red-400'}>
                  STD:{health.openai === 'ONLINE' ? 'ON' : health.openai === 'MISSING_ENV' ? 'STANDBY' : 'OFF'}
                </span>
                <span className={health.gemini === 'ONLINE' ? 'text-[#00ff88]' : health.gemini === 'MISSING_ENV' ? 'text-[#ffaa00]' : 'text-red-400'}>
                  PRO:{health.gemini === 'ONLINE' ? 'ON' : health.gemini === 'MISSING_ENV' ? 'STANDBY' : 'OFF'}
                </span>
              </span>
              {(edgeError || health.state === 'OFFLINE' || health.state === 'DEGRADED' || sectionState === 'UNAVAILABLE') && (
                <button
                  type="button"
                  onClick={handleRetry}
                  disabled={isRefreshing}
                  className="inline-flex items-center gap-1 rounded-md border border-[#00f0ff]/35 bg-[#040c14] px-2 py-0.5 text-[9.5px] font-semibold text-[#00f0ff] hover:border-[#00f0ff] hover:bg-[#071826] transition-colors disabled:opacity-50"
                >
                  <RefreshCw size={10} className={isRefreshing ? 'animate-spin' : ''} aria-hidden="true" />
                  <span>RETRY</span>
                </button>
              )}
            </div>
            <span className="text-[#64748b] uppercase text-[9.5px] sm:text-[10px]">
              LOCAL <span className="text-[#00f0ff] font-semibold tabular-nums">{liveTime}</span> - {timezone}{' '}
              <span className="mx-2 text-slate-700">|</span>
              <span className="text-slate-400">EPHEMERAL / NO PROFILE STORED</span>
            </span>
          </div>

          {/* Sharp Smoked-Black Launch Button */}
          <div className="mt-4 pb-1 flex items-center justify-center">
            <button
              type="button"
              onClick={onActivate}
              className={`group relative overflow-hidden rounded-xl bg-black/30 hover:bg-cyan-950/40 backdrop-blur-sm border border-[#00f0ff]/55 hover:border-[#00f0ff] px-8 sm:px-10 py-2.5 transition-all duration-300 ${
                active && bootUnlocked && sections.length > 0
                  ? 'hud-launch-aura opacity-100 translate-y-0 scale-100'
                  : 'opacity-0 translate-y-2 scale-95 pointer-events-none'
              }`}
              aria-label="Meet Mickey AI and open the workspace"
              aria-hidden={!active || !bootUnlocked || sections.length === 0}
              tabIndex={active && bootUnlocked && sections.length > 0 ? 0 : -1}
            >
              {active && sections.length > 0 && (
                <span
                  className="hud-launch-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/20 to-transparent"
                  aria-hidden="true"
                />
              )}
              <span
                className="relative flex items-center gap-2.5 text-xs sm:text-sm font-bold tracking-[0.2em] text-[#e2e8f0] uppercase transition-colors group-hover:text-white"
                style={{ fontFamily: "'Orbitron', ui-sans-serif, sans-serif" }}
              >
                <ArrowUp
                  size={16}
                  strokeWidth={2.2}
                  className="text-[#00f0ff] transition-transform duration-200 group-hover:-translate-y-0.5"
                  aria-hidden="true"
                />
                <span>MEET MICKEY AI</span>
              </span>
            </button>
          </div>
        </footer>
        </div>
      </div>
    </div>
  );
};

export default Overlay;