import type React from 'react';
import {
  ShieldAlert,
  MailCheck,
  Gauge,
  Activity,
  Radar,
  FileCode2,
  ShieldBan,
  Globe,
  Network,
  CreditCard,
  Fingerprint,
} from 'lucide-react';

export type ToolId =
  | 'threat-intelligence'
  | 'spf-checker'
  | 'speed-test'
  | 'ping-test'
  | 'port-scanner'
  | 'notepad'
  | 'ip-blacklist'
  | 'ip-info'
  | 'ip-netblocks'
  | 'bin-checker'
  | 'device-fingerprint';

export type ToolCategory = 'SECURITY' | 'NETWORK' | 'UTILITY';
export type ToolAccent = 'cyan' | 'emerald' | 'violet' | 'amber' | 'red';

export interface ToolMeta {
  id: ToolId;
  name: string;
  shortName: string;
  category: ToolCategory;
  badgeLabel?: string;
  accent: ToolAccent;
  routePath: string;
  apiEndpoint?: string;
  liveMode: 'LIVE_BROWSER' | 'LIVE_DOH' | 'API_PREVIEW';
  liveLabel: string;
  description: string;
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

export const TOOLS_CATALOG: ToolMeta[] = [
  {
    id: 'threat-intelligence',
    name: 'Threat Intelligence',
    shortName: 'THREAT INTEL',
    category: 'SECURITY',
    accent: 'red',
    routePath: '/tools/threat-intelligence',
    apiEndpoint: '/api/tools/threat-intelligence',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Real-time domain & IP risk radar — detects phishing, malware, spam, and botnet footprints with a 0–100 threat index.',
    icon: ShieldAlert,
  },
  {
    id: 'spf-checker',
    name: 'SPF Record Checker',
    shortName: 'SPF CHECKER',
    category: 'SECURITY',
    accent: 'emerald',
    routePath: '/tools/spf-checker',
    liveMode: 'LIVE_DOH',
    liveLabel: 'Live DoH',
    description:
      'Live DNS-over-HTTPS email auth validator — decodes SPF mechanisms, qualifiers, and raw TXT records to stop spoofing.',
    icon: MailCheck,
  },
  {
    id: 'speed-test',
    name: 'Internet Speed Test',
    shortName: 'SPEED TEST',
    category: 'NETWORK',
    accent: 'cyan',
    routePath: '/tools/speed-test',
    apiEndpoint: '/api/tools/speed-test',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Multi-stage bandwidth telemetry — measures download, upload, ping, and jitter with live stability grading.',
    icon: Gauge,
  },
  {
    id: 'ping-test',
    name: 'Ping Test',
    shortName: 'PING TEST',
    category: 'NETWORK',
    accent: 'cyan',
    routePath: '/tools/ping-test',
    apiEndpoint: '/api/tools/ping-test',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Instant host reachability & round-trip analyzer — tracks min/avg/max latency and packet loss to diagnose routing lags.',
    icon: Activity,
  },
  {
    id: 'port-scanner',
    name: 'Port Scanner',
    shortName: 'PORT SCAN',
    category: 'SECURITY',
    accent: 'amber',
    routePath: '/tools/port-scanner',
    apiEndpoint: '/api/tools/port-scanner',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Service exposure & firewall auditor — maps open, closed, and filtered TCP ports with mapped protocol names.',
    icon: Radar,
  },
  {
    id: 'notepad',
    name: 'Notepad Online',
    shortName: 'NOTEPAD',
    category: 'UTILITY',
    accent: 'violet',
    routePath: '/tools/notepad',
    liveMode: 'LIVE_BROWSER',
    liveLabel: 'Live Local',
    description:
      'Multi-tab hacker scratchpad — full code/text editor with live Markdown preview, Find & Replace, undo/redo, and auto-save.',
    icon: FileCode2,
  },
  {
    id: 'ip-blacklist',
    name: 'IP Blacklist Checker',
    shortName: 'DNSBL CHECK',
    category: 'SECURITY',
    accent: 'amber',
    routePath: '/tools/ip-blacklist',
    apiEndpoint: '/api/tools/ip-blacklist',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'DNSBL reputation scanner — checks IPs against major spam & abuse lists to protect email deliverability and trust.',
    icon: ShieldBan,
  },
  {
    id: 'ip-info',
    name: 'IP Address Lookup',
    shortName: 'IP LOOKUP',
    category: 'NETWORK',
    accent: 'emerald',
    routePath: '/tools/ip-info',
    apiEndpoint: '/api/tools/ip-info',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Deep IP intelligence dossier — maps geolocation, ISP/ASN routing, VPN/Proxy/Tor flags, abuse contacts, and raw JSON.',
    icon: Globe,
  },
  {
    id: 'ip-netblocks',
    name: 'IP Netblocks',
    shortName: 'NETBLOCKS',
    category: 'NETWORK',
    accent: 'violet',
    routePath: '/tools/ip-netblocks',
    apiEndpoint: '/api/tools/ip-netblocks',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'CIDR & ownership mapper — uncovers IP ranges, netblock sizes, ASN routes, org IDs, abuse contacts, and allocation dates.',
    icon: Network,
  },
  {
    id: 'bin-checker',
    name: 'Card BIN Checker',
    shortName: 'BIN CHECKER',
    category: 'SECURITY',
    badgeLabel: 'FINTECH / SECURITY',
    accent: 'amber',
    routePath: '/tools/bin-checker',
    apiEndpoint: '/api/tools/bin-lookup',
    liveMode: 'API_PREVIEW',
    liveLabel: 'DEV_MOCK / API',
    description:
      'Instant payment card BIN/IIN decoder — identifies issuing bank, card network, type, tier, and country with Luhn validation.',
    icon: CreditCard,
  },
  {
    id: 'device-fingerprint',
    name: 'Device Fingerprint & Leak Auditor',
    shortName: 'FINGERPRINT',
    category: 'SECURITY',
    badgeLabel: 'PRIVACY / SECURITY',
    accent: 'cyan',
    routePath: '/tools/device-fingerprint',
    apiEndpoint: '/api/tools/leak-check',
    liveMode: 'LIVE_BROWSER',
    liveLabel: 'Live Browser',
    description:
      'Deep browser privacy scanner — inspects WebRTC IP leaks, Canvas/WebGL fingerprints, DNS masking clues, and exit node signals.',
    icon: Fingerprint,
  },
];

export const TOOL_ACCENT_STYLES: Record<
  ToolAccent,
  {
    hex: string;
    secondaryHex: string;
    text: string;
    softBg: string;
    border: string;
    badge: string;
    corner: string;
    beam: string;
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
    beam: 'via-[#00f0ff]/75',
    ringHoverShadow: 'group-hover:shadow-[0_0_30px_rgba(0,240,255,0.28)]',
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
    beam: 'via-[#00ff88]/75',
    ringHoverShadow: 'group-hover:shadow-[0_0_30px_rgba(0,255,136,0.26)]',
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
    beam: 'via-violet-400/75',
    ringHoverShadow: 'group-hover:shadow-[0_0_30px_rgba(167,139,250,0.28)]',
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
    beam: 'via-[#ffaa00]/75',
    ringHoverShadow: 'group-hover:shadow-[0_0_30px_rgba(255,170,0,0.26)]',
    coreHoverBg: 'group-hover:bg-[#1f1404] group-hover:border-[#ffaa00]/80',
  },
  red: {
    hex: '#f87171',
    secondaryHex: '#dc2626',
    text: 'text-red-400',
    softBg: 'bg-[#140507]',
    border: 'border-red-500/40',
    badge: 'bg-[#140507] border-red-500/45 text-red-400',
    corner: 'border-red-400/80',
    beam: 'via-red-400/75',
    ringHoverShadow: 'group-hover:shadow-[0_0_30px_rgba(248,113,113,0.28)]',
    coreHoverBg: 'group-hover:bg-[#22080c] group-hover:border-red-400/80',
  },
};

// Shared validation & deterministic hash utilities (client-safe)
const DOMAIN_RE = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
const IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const IPV6_RE = /^[0-9a-fA-F:]{2,39}$/;

export function sanitizeTargetHost(raw: string): string {
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase();
}

export function isValidDomain(val: string): boolean {
  return DOMAIN_RE.test(val.trim());
}

export function isValidIp(val: string): boolean {
  const v = val.trim();
  return IPV4_RE.test(v) || (v.includes(':') && IPV6_RE.test(v));
}

export function isValidHostOrIp(val: string): boolean {
  const cleaned = sanitizeTargetHost(val);
  return isValidDomain(cleaned) || isValidIp(cleaned);
}

export function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h >>> 0);
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function safeApiPost<T>(endpoint: string, payload: Record<string, unknown>): Promise<T | null> {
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

export async function safeApiGet<T>(endpoint: string): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 5500);
    const res = await fetch(endpoint, { signal: controller.signal });
    window.clearTimeout(timer);
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}
