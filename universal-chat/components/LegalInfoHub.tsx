import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createPortal } from 'react-dom';
import {
  X,
  ArrowLeft,
  ShieldCheck,
  FileText,
  Info,
  CreditCard,
  Activity,
  Zap,
  Cpu,
  Lock,
  Database,
  EyeOff,
  HardDrive,
  Mail,
  Check,
  AlertTriangle,
  Sparkles,
  Layers,
  Globe,
  Clock,
  Scale,
  Server,
} from 'lucide-react';
import MickeyCoinIcon from './MickeyCoinIcon';
import { PanelCardReveal, usePanelCardReveals } from './PanelCardReveal';

export type LegalViewId = 'privacy' | 'terms' | 'about' | 'payments';

interface LegalHubItemMeta {
  id: LegalViewId;
  label: string;
  shortLabel: string;
  title: string;
  subtitle: string;
  routePath: string;
  accent: 'cyan' | 'violet' | 'emerald' | 'amber';
  icon: React.ComponentType<{ size?: number; className?: string }>;
}

const HUB_ITEMS: LegalHubItemMeta[] = [
  {
    id: 'privacy',
    label: 'Privacy Policy',
    shortLabel: 'PRIVACY',
    title: 'PRIVACY_POLICY',
    subtitle: 'DATA HANDLING, DIAGNOSTICS & STORAGE DISCLOSURE',
    routePath: '/privacy',
    accent: 'cyan',
    icon: ShieldCheck,
  },
  {
    id: 'terms',
    label: 'Terms of Service',
    shortLabel: 'TERMS',
    title: 'TERMS_OF_SERVICE',
    subtitle: 'ACCEPTABLE USE, DISCLAIMERS & OWNERSHIP',
    routePath: '/terms',
    accent: 'violet',
    icon: FileText,
  },
  {
    id: 'about',
    label: 'About',
    shortLabel: 'ABOUT',
    title: 'ABOUT_MYMICKEY',
    subtitle: 'PLATFORM OVERVIEW // OPENAI & GEMINI POWERED',
    routePath: '/about',
    accent: 'emerald',
    icon: Info,
  },
  {
    id: 'payments',
    label: 'Payments',
    shortLabel: 'PAYMENTS',
    title: 'PAYMENTS_AND_PLANS',
    subtitle: 'PREVIEW ACCESS STATUS & FUTURE TIER ROADMAP',
    routePath: '/payments',
    accent: 'amber',
    icon: CreditCard,
  },
];

const ACCENT_STYLES: Record<
  LegalHubItemMeta['accent'],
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
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(0,240,255,0.28)]',
    coreHoverBg: 'group-hover:bg-[#041a26] group-hover:border-[#00f0ff]/80',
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
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(167,139,250,0.28)]',
    coreHoverBg: 'group-hover:bg-[#160b24] group-hover:border-violet-400/80',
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
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(0,255,136,0.26)]',
    coreHoverBg: 'group-hover:bg-[#051d13] group-hover:border-[#00ff88]/80',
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
    ringHoverShadow: 'group-hover:shadow-[0_0_32px_rgba(255,170,0,0.26)]',
    coreHoverBg: 'group-hover:bg-[#1f1404] group-hover:border-[#ffaa00]/80',
  },
};

const CopyEmailButton: React.FC<{ accentText?: string }> = ({ accentText = 'text-[#00f0ff]' }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText('support@mymickey.ai').catch(() => {});
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 hover:border-slate-600 transition-all text-[10.5px] font-bold ${accentText}`}
      title="Copy support@mymickey.ai"
    >
      <Mail size={11} />
      {copied ? (
        <>
          <Check size={11} className="text-[#00ff88]" /> Copied
        </>
      ) : (
        'support@mymickey.ai'
      )}
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-view Content: /privacy
// ─────────────────────────────────────────────────────────────────────────────
const PrivacyContent: React.FC = () => {
  const cards = [
    {
      icon: Lock,
      title: 'No Mandatory Sign-In',
      body: 'My Mickey AI is currently free to use with no mandatory account registration or personal login required. You can open the workspace and interact immediately using anonymous, session-scoped state.',
    },
    {
      icon: Database,
      title: 'Data Handling & Messages',
      body: 'Prompts and uploaded files are processed solely to generate responses and render workspace tools inside your session. We do not sell user conversations or build advertising profiles from your prompts.',
    },
    {
      icon: Activity,
      title: 'Ephemeral Visitor Diagnostics',
      body: 'When you submit a bug report or inspect workspace status, lightweight diagnostic metadata (browser family, viewport dimensions, OS platform, and route path) may be displayed locally so issues can be reproduced reliably.',
    },
    {
      icon: EyeOff,
      title: 'No Third-Party Ad Tracking',
      body: 'This interface intentionally excludes third-party advertising pixels, behavioral cross-site trackers, and commercial retargeting scripts. Operational metrics remain internal and minimal.',
    },
    {
      icon: HardDrive,
      title: 'Local & Session Storage',
      body: 'Preferences, panel flags, draft chats, and preview settings may be stored temporarily in your browser (localStorage / sessionStorage) or ephemeral session memory so your workspace stays responsive between views.',
    },
    {
      icon: Mail,
      title: 'Privacy Requests & Contact',
      body: 'Questions about data handling, deletion requests, or future privacy updates can be directed to our support channel. Formal policy revisions will be reflected inside this panel.',
      showEmail: true,
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-cyan-400/35 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00f0ff]/85" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/65" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[9px] text-cyan-400/85 font-bold uppercase tracking-[0.22em]">
              PRIVACY_FIRST // FREE PREVIEW
            </span>
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.18em] text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.24)]">
              Your Workspace Privacy Commitment
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
              My Mickey AI is designed as a private, low-friction workspace. No mandatory sign-in, no third-party ad networks, and transparent session handling.
            </p>
          </div>
          <span className="text-[9px] px-2.5 py-1 rounded-full bg-cyan-950/35 border border-cyan-400/45 text-cyan-300 font-bold tracking-[0.18em] uppercase">
            Updated 2026
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.title}
              className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-2.5 hover:border-cyan-400/40 transition-colors"
            >
              <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/65" />
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-cyan-950/35 border border-cyan-400/35 text-cyan-300">
                  <Icon size={15} />
                </div>
                <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-cyan-300">
                  {card.title}
                </h3>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">{card.body}</p>
              {card.showEmail && (
                <div className="pt-1">
                  <CopyEmailButton accentText="text-cyan-300" />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-view Content: /terms
// ─────────────────────────────────────────────────────────────────────────────
const TermsContent: React.FC = () => {
  const sections = [
    {
      num: '01',
      icon: Scale,
      title: 'Acceptable Use',
      body: 'Use My Mickey AI responsibly and in compliance with applicable laws. Do not attempt to abuse API endpoints, disrupt service availability, bypass rate controls, or submit unlawful, harmful, or infringing content.',
    },
    {
      num: '02',
      icon: AlertTriangle,
      title: 'AI-Generated Output Disclaimer',
      body: 'Responses are generated by automated language models and may contain inaccuracies or outdated details. Always verify critical medical, legal, financial, security, or production engineering guidance before acting on it.',
    },
    {
      num: '03',
      icon: Server,
      title: 'Service Availability & Preview Mode',
      body: 'My Mickey AI is provided on an "as is" and "as available" basis during preview and beta development. Features, mock responses, session limits, and model routing may change, pause, or update without prior notice.',
    },
    {
      num: '04',
      icon: Sparkles,
      title: 'Intellectual Property & Ownership',
      body: 'The My Mickey AI interface, branding, HUD design, and platform code remain the property of their respective owners. Subject to provider terms, you retain rights to your original prompts and content you provide.',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-violet-400/35 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-violet-400/85" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-violet-400/65" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[9px] text-purple-300 font-bold uppercase tracking-[0.22em]">
              USAGE_AGREEMENT // PREVIEW
            </span>
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.18em] text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.24)]">
              Terms of Service Summary
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
              Clear, plain-language guidelines governing your use of the My Mickey AI workspace while in open preview.
            </p>
          </div>
          <span className="text-[9px] px-2.5 py-1 rounded-full bg-violet-950/35 border border-violet-400/45 text-purple-300 font-bold tracking-[0.18em] uppercase">
            Rev 2.4
          </span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {sections.map((section) => {
          const Icon = section.icon;
          return (
            <div
              key={section.num}
              className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-3 hover:border-violet-400/40 transition-colors"
            >
              <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-violet-400/70" />
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-lg bg-violet-950/35 border border-violet-400/35 text-purple-300">
                    <Icon size={15} />
                  </div>
                  <h3 className="text-xs font-bold uppercase tracking-[0.15em] text-purple-300">
                    {section.title}
                  </h3>
                </div>
                <span className="text-[10px] font-bold text-purple-300/75 tabular-nums">
                  {section.num}
                </span>
              </div>
              <p className="text-[11px] text-zinc-300 leading-relaxed">{section.body}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-[10.5px] text-zinc-300">
          By continuing to use this workspace, you acknowledge these preview terms. Legal inquiries:
        </p>
        <CopyEmailButton accentText="text-purple-300" />
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-view Content: /about
// ─────────────────────────────────────────────────────────────────────────────
const AboutContent: React.FC = () => {
  const highlights = [
    {
      icon: Layers,
      title: 'Multi-Panel Terminal HUD',
      desc: 'Unified smoked-glass workspace with single-active-panel coordination across chat history, navigation, settings, help, map, and info hubs.',
    },
    {
      icon: Zap,
      title: 'Voice & Multimodal Ready',
      desc: 'Built-in speech controls, file previews, code rendering, math formatting, and real-time voice UI scaffolding.',
    },
    {
      icon: ShieldCheck,
      title: 'Privacy-First Access',
      desc: 'Anonymous session identity with zero mandatory sign-up required during preview, keeping friction low and focus sharp.',
    },
    {
      icon: Globe,
      title: 'Responsive In-App Routing',
      desc: 'Sub-views glide seamlessly inside the app with synchronized history state so you never lose your active chat thread.',
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-emerald-400/35 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.45)] space-y-3">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#00ff88]/85" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#00f0ff]/65" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[9px] text-emerald-400/85 font-bold uppercase tracking-[0.22em]">
              PLATFORM_OVERVIEW // MY_MICKEY_AI
            </span>
            <h2 className="text-base sm:text-lg font-bold uppercase tracking-[0.18em] text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.24)]">
              Fast, Focused AI Command Workspace
            </h2>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-full bg-emerald-950/35 border border-emerald-400/45 text-emerald-300 font-bold tracking-[0.18em] uppercase">
            <span className="w-1.5 h-1.5 rounded-full bg-[#00ff88] li-motion animate-pulse" />
            v2.4.9
          </span>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed max-w-3xl">
          My Mickey AI combines a clean high-contrast hacker terminal aesthetic with everyday productivity tools—chat, code, research, files, maps, and voice—inside one fast, zero-clutter web interface.
        </p>
      </div>

      {/* Mickey AI Engine Tiers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-2.5">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00ff88]/75" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
              <Cpu size={15} />
              Mickey Standard
            </div>
            <span className="text-[8.5px] px-2 py-0.5 rounded-full bg-emerald-950/35 border border-emerald-400/40 text-emerald-300 font-bold tracking-widest">
              ACTIVE
            </span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            Balanced conversational intelligence designed for fast everyday chat, writing, code workflows, and live voice sessions.
          </p>
        </div>

        <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-2.5">
          <span className="absolute top-0 left-0 w-2 h-2 border-t border-l border-[#00f0ff]/75" />
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-cyan-300">
              <Sparkles size={15} />
              Mickey Pro
            </div>
            <span className="text-[8.5px] px-2 py-0.5 rounded-full bg-cyan-950/35 border border-cyan-400/40 text-cyan-300 font-bold tracking-widest">
              ACTIVE
            </span>
          </div>
          <p className="text-[11px] text-zinc-300 leading-relaxed">
            High-speed deep reasoning and multimodal analysis engineered for complex research, planning, and creative work.
          </p>
        </div>
      </div>

      {/* Architecture Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {highlights.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 space-y-2 hover:border-emerald-400/35 transition-colors"
            >
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
                <Icon size={14} className="text-emerald-300" />
                {item.title}
              </div>
              <p className="text-[10.5px] text-zinc-300 leading-relaxed">{item.desc}</p>
            </div>
          );
        })}
      </div>

      {/* Version Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[10px]">
        {[
          { label: 'Build Version', value: 'v2.4.9 HUD' },
          { label: 'Runtime', value: 'Next.js 16 · Node 22' },
          { label: 'Engine', value: 'Mickey AI' },
          { label: 'Support', value: 'support@mymickey.ai' },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg bg-white/[0.03] border border-white/10 px-3.5 py-2.5"
          >
            <div className="text-[8.5px] text-emerald-400/80 uppercase tracking-[0.18em]">{stat.label}</div>
            <div className="text-[#e2e8f0] font-bold mt-1 truncate">{stat.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Sub-view Content: /payments
// ─────────────────────────────────────────────────────────────────────────────
const PaymentsContent: React.FC = () => {
  const tiers = [
    {
      name: 'Preview Free',
      price: '$0',
      period: '/ month',
      badge: 'CURRENTLY ACTIVE',
      active: true,
      features: [
        'Full HUD chat workspace access',
        'No sign-in or credit card required',
        'Local session history & file tools',
        'Help Center, diagnostics & stats views',
      ],
    },
    {
      name: 'Pro Workspace',
      price: 'TBD',
      period: 'future plan',
      badge: 'COMING SOON',
      active: false,
      features: [
        'Higher priority Mickey AI limits',
        'Persistent cross-device cloud sync',
        'Expanded realtime voice & media quotas',
        'Priority support routing',
      ],
    },
    {
      name: 'Team Node',
      price: 'TBD',
      period: 'future plan',
      badge: 'COMING SOON',
      active: false,
      features: [
        'Shared workspaces & agent presets',
        'Team usage telemetry & controls',
        'Role-based access & billing management',
        'Dedicated support SLA',
      ],
    },
  ];

  return (
    <div className="space-y-5">
      <div className="relative rounded-xl bg-black/15 backdrop-blur-[2px] border border-amber-400/35 p-5 sm:p-6 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <span className="absolute top-0 left-0 w-2.5 h-2.5 border-t border-l border-[#ffaa00]/85" />
        <span className="absolute bottom-0 right-0 w-2.5 h-2.5 border-b border-r border-[#ffaa00]/65" />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="text-[9px] text-amber-400/85 font-bold uppercase tracking-[0.22em]">
              BILLING_STATUS // NO CHARGE
            </span>
            <h2 className="text-sm sm:text-base font-bold uppercase tracking-[0.18em] text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.24)]">
              Currently Free in Preview / Beta
            </h2>
            <p className="text-xs text-zinc-300 leading-relaxed max-w-2xl">
              My Mickey AI requires zero payment information right now. No subscriptions are active and no cards are collected. Optional plans below are placeholders for future releases.
            </p>
          </div>
          <div className="text-right shrink-0">
            <div className="text-2xl font-bold text-[#00ff88] tabular-nums drop-shadow-[0_0_10px_rgba(0,255,136,0.35)]">
              $0.00
            </div>
            <div className="text-[9px] text-zinc-400 uppercase tracking-widest">Active Balance</div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`relative rounded-xl bg-black/15 backdrop-blur-[2px] border p-5 flex flex-col justify-between gap-4 ${
              tier.active
                ? 'border-emerald-400/45 shadow-[0_0_24px_rgba(0,255,136,0.08)]'
                : 'border-white/10 opacity-90'
            }`}
          >
            <span
              className={`absolute top-0 left-0 w-2 h-2 border-t border-l ${
                tier.active ? 'border-[#00ff88]/80' : 'border-[#ffaa00]/55'
              }`}
            />
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className={`text-xs font-bold uppercase tracking-[0.16em] ${tier.active ? 'text-emerald-300' : 'text-amber-300'}`}>
                  {tier.name}
                </h3>
                <span
                  className={`text-[8px] px-2 py-0.5 rounded-full border font-bold tracking-[0.14em] uppercase ${
                    tier.active
                      ? 'bg-emerald-950/35 border-emerald-400/45 text-emerald-300'
                      : 'bg-amber-950/30 border-amber-400/40 text-amber-300'
                  }`}
                >
                  {tier.badge}
                </span>
              </div>

              <div className="flex items-baseline gap-1.5 pb-2 border-b border-white/10">
                <span className={`text-2xl font-bold tabular-nums ${tier.active ? 'text-emerald-300' : 'text-amber-200'}`}>
                  {tier.price}
                </span>
                <span className="text-[10px] text-zinc-400 uppercase tracking-wider">{tier.period}</span>
              </div>

              <ul className="space-y-2 text-[10.5px] text-zinc-300">
                {tier.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2">
                    <Check
                      size={12}
                      className={`shrink-0 mt-0.5 ${tier.active ? 'text-emerald-300' : 'text-amber-300/70'}`}
                    />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-2">
              <div
                className={`w-full text-center py-2 rounded-lg border text-[10px] font-bold uppercase tracking-[0.18em] ${
                  tier.active
                    ? 'bg-emerald-950/30 border-emerald-400/45 text-emerald-300'
                    : 'bg-white/[0.03] border-white/10 text-zinc-400'
                }`}
              >
                {tier.active ? 'Active Access' : 'Placeholder Only'}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="rounded-xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[10.5px] text-zinc-300">
          <Clock size={13} className="text-amber-300" />
          Billing questions or enterprise inquiries?
        </div>
        <CopyEmailButton accentText="text-amber-300" />
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Rotating Electronic Gauge Button Component
// ─────────────────────────────────────────────────────────────────────────────
const GaugeActionButton: React.FC<{
  item: LegalHubItemMeta;
  onSelect: (id: LegalViewId) => void;
}> = ({ item, onSelect }) => {
  const style = ACCENT_STYLES[item.accent];
  const Icon = item.icon;

  return (
    <button
      type="button"
      onClick={() => onSelect(item.id)}
      className="group flex flex-col items-center gap-3 p-2 focus:outline-none cursor-pointer"
      aria-label={`Open ${item.label}`}
    >
      <div
        className={`relative w-28 h-28 sm:w-32 sm:h-32 md:w-36 md:h-36 flex items-center justify-center rounded-full transition-transform duration-300 ease-out group-hover:scale-105 group-active:scale-95 ${style.ringHoverShadow}`}
      >
        {/* Outer slowly rotating dashed SVG gauge ring */}
        <svg
          viewBox="0 0 120 120"
          className="li-motion absolute inset-0 w-full h-full"
          style={{ animation: 'liRingSpin 18s linear infinite' }}
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke={style.hex}
            strokeWidth="1.2"
            strokeDasharray="6 6 18 6"
            opacity="0.5"
          />
          <circle
            cx="60"
            cy="60"
            r="56"
            fill="none"
            stroke={style.hex}
            strokeWidth="2.5"
            strokeDasharray="12 164"
            strokeLinecap="round"
            opacity="0.95"
          />
        </svg>

        {/* Counter-rotating inner segmented ring */}
        <svg
          viewBox="0 0 120 120"
          className="li-motion absolute inset-0 w-full h-full"
          style={{ animation: 'liRingSpinRev 12s linear infinite' }}
          aria-hidden="true"
        >
          <circle
            cx="60"
            cy="60"
            r="46"
            fill="none"
            stroke={style.hex}
            strokeWidth="1"
            strokeDasharray="2 7"
            opacity="0.45"
          />
          <path
            d="M 60 14 A 46 46 0 0 1 101 40"
            fill="none"
            stroke={style.hex}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
          <path
            d="M 60 106 A 46 46 0 0 1 19 80"
            fill="none"
            stroke={style.secondaryHex}
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </svg>

        {/* Subtle ambient pulse halo */}
        <span
          className="li-motion absolute inset-5 rounded-full pointer-events-none opacity-20 group-hover:opacity-40 transition-opacity"
          style={{
            background: `radial-gradient(circle, ${style.hex}44 0%, transparent 72%)`,
            animation: 'liGaugePulse 3s ease-in-out infinite',
          }}
          aria-hidden="true"
        />

        {/* Smoked-glass circular core */}
        <div
          className={`relative z-10 w-16 h-16 sm:w-[72px] sm:h-[72px] md:w-20 md:h-20 rounded-full bg-black/25 backdrop-blur-[2px] border ${style.border} ${style.coreHoverBg} flex flex-col items-center justify-center gap-1 shadow-[inset_0_0_20px_rgba(0,0,0,0.65)] transition-all duration-300`}
        >
          <Icon size={22} className={`${style.text} transition-transform duration-300 group-hover:scale-110`} />
          <span className={`text-[7.5px] font-bold tracking-[0.2em] uppercase opacity-80 ${style.text}`}>
            {item.shortLabel}
          </span>
        </div>

        {/* Tiny coin-sized Mickey AI brand seal anchored on the gauge rim */}
        <span className="absolute bottom-0.5 sm:bottom-1 left-1/2 -translate-x-1/2 z-20 pointer-events-none">
          <MickeyCoinIcon size="xs" showOuterRing={false} spinMode="coin" alt="My Mickey AI seal" />
        </span>
      </div>

      {/* Label + route badge */}
      <div className="text-center space-y-1">
        <div className={`text-xs font-bold uppercase tracking-[0.16em] ${style.text} group-hover:text-white transition-colors`}>
          {item.label}
        </div>
        <span
          className={`inline-block text-[8.5px] px-2 py-0.5 rounded-full border font-bold tracking-[0.18em] ${style.badge} opacity-80 group-hover:opacity-100 transition-opacity`}
        >
          {item.routePath}
        </span>
      </div>
    </button>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// Main Export: LegalInfoHub (Top-to-Bottom Hub + Full-Screen Slide-In Views)
// ─────────────────────────────────────────────────────────────────────────────
interface LegalInfoHubProps {
  isOpen: boolean;
  onClose: () => void;
}

const LegalInfoHub: React.FC<LegalInfoHubProps> = ({ isOpen, onClose }) => {
  const [isMounted, setIsMounted] = useState(false);
  const [activeView, setActiveView] = useState<LegalViewId | null>(null);
  const [renderedView, setRenderedView] = useState<LegalViewId | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const previousUrlRef = useRef<string | null>(null);
  const closeDetailTimerRef = useRef<number | null>(null);
  const hubGridRef = useRef<HTMLDivElement | null>(null);
  usePanelCardReveals(hubGridRef, [isOpen], isOpen);

  useEffect(() => {
    setIsMounted(true);
    return () => {
      if (closeDetailTimerRef.current) window.clearTimeout(closeDetailTimerRef.current);
    };
  }, []);

  const restoreUrl = useCallback(() => {
    if (typeof window === 'undefined' || previousUrlRef.current === null) return;
    const prev = previousUrlRef.current;
    previousUrlRef.current = null;
    if (window.location.pathname + window.location.search + window.location.hash !== prev) {
      window.history.replaceState(null, '', prev);
    }
  }, []);

  // STRICT Back Arrow handler: closes ONLY the detail sub-view and returns to the 4-button top hub panel
  const backToHub = useCallback(
    (shouldRestoreUrl = true) => {
      setActiveView(null);
      setDetailVisible(false);
      if (shouldRestoreUrl) restoreUrl();
      if (closeDetailTimerRef.current) window.clearTimeout(closeDetailTimerRef.current);
      closeDetailTimerRef.current = window.setTimeout(() => {
        setRenderedView(null);
      }, 460);
    },
    [restoreUrl]
  );

  const openSubView = useCallback((viewId: LegalViewId) => {
    const meta = HUB_ITEMS.find((item) => item.id === viewId);
    if (!meta) return;

    if (closeDetailTimerRef.current) {
      window.clearTimeout(closeDetailTimerRef.current);
      closeDetailTimerRef.current = null;
    }

    if (typeof window !== 'undefined') {
      if (previousUrlRef.current === null) {
        previousUrlRef.current = window.location.pathname + window.location.search + window.location.hash;
      }
      if (window.location.pathname !== meta.routePath) {
        window.history.pushState({ legalView: viewId }, '', meta.routePath);
      }
    }

    setRenderedView(viewId);
    setActiveView(viewId);
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        setDetailVisible(true);
      });
    });
  }, []);

  // Close any open detail view when the hub panel itself is closed (e.g. another outer panel opened)
  useEffect(() => {
    if (!isOpen && (activeView || renderedView)) {
      backToHub(true);
    }
  }, [isOpen, activeView, renderedView, backToHub]);

  // Handle Escape key cleanly: detail view -> hub panel; hub panel -> chat
  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (activeView) {
        backToHub(true);
      } else {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, activeView, backToHub, onClose]);

  // Handle browser Back button cleanly: returns from detail view back to the hub panel
  useEffect(() => {
    const handlePopState = () => {
      if (activeView) {
        backToHub(false);
        previousUrlRef.current = null;
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [activeView, backToHub]);

  if (!isMounted) return null;

  const activeMeta = renderedView ? HUB_ITEMS.find((i) => i.id === renderedView) : null;
  const activeStyle = activeMeta ? ACCENT_STYLES[activeMeta.accent] : null;
  const ActiveIcon = activeMeta?.icon;

  return createPortal(
    <>
      <style>{`
        @keyframes liRingSpin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
        @keyframes liRingSpinRev {
          from { transform: rotate(360deg); }
          to { transform: rotate(0deg); }
        }
        @keyframes liGaugePulse {
          0%, 100% { transform: scale(0.95); opacity: 0.16; }
          50% { transform: scale(1.06); opacity: 0.34; }
        }
        @keyframes liSweep {
          0% { transform: translateX(-120%); opacity: 0; }
          18% { opacity: 0.85; }
          82% { opacity: 0.85; }
          100% { transform: translateX(360%); opacity: 0; }
        }
        @keyframes liScanline {
          0% { transform: translateY(-100%); }
          100% { transform: translateY(100vh); }
        }
        @media (prefers-reduced-motion: reduce) {
          .li-motion { animation: none !important; transition: none !important; }
        }
      `}</style>

      {/* Backdrop Scrim behind Top Hub Panel */}
      <div
        onClick={() => {
          if (!activeView) onClose();
        }}
        aria-hidden="true"
        className={`fixed inset-0 z-[100] bg-black/65 backdrop-blur-sm transition-opacity duration-300 ${
          isOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      {/* 1. TOP-TO-BOTTOM SLIDING HUB PANEL */}
      <section
        role="dialog"
        aria-modal="true"
        aria-label="System Info and Legal Hub"
        aria-hidden={!isOpen}
        className={`fixed inset-x-0 top-0 z-[110] font-mono text-[#e2e8f0] bg-[#020408] border-b border-white/15 shadow-[0_24px_80px_rgba(0,0,0,0.85)] transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
          isOpen ? 'translate-y-0 pointer-events-auto' : '-translate-y-full pointer-events-none'
        }`}
      >
        {/* Background Artwork + Clear Scrim + Grid */}
        <div
          className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
          style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020408]/60 via-[#040812]/56 to-[#020408]/72"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-25"
          style={{
            backgroundImage:
              'linear-gradient(rgba(0,240,255,0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.04) 1px, transparent 1px)',
            backgroundSize: '44px 44px',
          }}
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.03]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
          }}
          aria-hidden="true"
        />

        {/* Animated bottom electric hairline */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden" aria-hidden="true">
          <span
            className="li-motion block h-full w-1/3 bg-gradient-to-r from-transparent via-[#00f0ff]/85 to-transparent"
            style={{ animation: 'liSweep 4.5s ease-in-out infinite' }}
          />
        </div>

        {/* Corner Brackets */}
        <span className="pointer-events-none absolute top-2 left-2 w-3 h-3 border-t border-l border-[#00f0ff]/75" />
        <span className="pointer-events-none absolute top-2 right-2 w-3 h-3 border-t border-r border-violet-400/75" />
        <span className="pointer-events-none absolute bottom-2 left-2 w-3 h-3 border-b border-l border-[#00ff88]/70" />
        <span className="pointer-events-none absolute bottom-2 right-2 w-3 h-3 border-b border-r border-[#ffaa00]/70" />

        {/* Hub Header Bar */}
        <div className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative p-2 rounded-lg bg-cyan-950/35 border border-cyan-400/45 text-cyan-300 shrink-0">
              <Cpu size={16} className="li-motion animate-pulse" />
              <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l border-[#00f0ff]" />
              <span className="absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r border-[#00ff88]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.22em] bg-gradient-to-r from-cyan-300 via-sky-200 to-purple-300 bg-clip-text text-transparent truncate">
                SYSTEM_INFO // LEGAL_HUB
              </h2>
              <div className="flex items-center gap-2 text-[8.5px] text-[#64748b] uppercase tracking-[0.2em] mt-0.5">
                <span className="inline-flex items-center gap-1 text-[#00ff88]">
                  <span className="li-motion w-1.5 h-1.5 rounded-full bg-[#00ff88] shadow-[0_0_6px_#00ff88] animate-pulse" />
                  ONLINE
                </span>
                <span className="text-slate-700">//</span>
                <span className="truncate">IN-APP MODULE HUB</span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Legal and Info Hub"
            title="Close"
            className="p-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#94a3b8] hover:text-red-400 hover:border-red-500/50 hover:bg-[#140507] transition-all shrink-0"
          >
            <X size={16} />
          </button>
        </div>

        {/* Center 4 Rotating Electronic Gauge Buttons */}
        <div className="relative z-10 max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-10">
          <div ref={hubGridRef} className="grid grid-cols-2 md:grid-cols-4 gap-5 sm:gap-6 justify-items-center">
            {HUB_ITEMS.map((item, idx) => (
              <PanelCardReveal key={item.id} index={idx} accent={item.accent} className="w-full h-full flex items-center justify-center">
                <GaugeActionButton item={item} onSelect={openSubView} />
              </PanelCardReveal>
            ))}
          </div>

          <div className="mt-7 pt-3.5 border-t border-slate-800/75 flex flex-wrap items-center justify-between gap-2 text-[9px] text-[#64748b] uppercase tracking-[0.18em]">
            <span className="inline-flex items-center gap-1.5">
              <Zap size={11} className="text-[#00f0ff]/80" />
              Select a node to inspect documentation inside this workspace
            </span>
            <span className="text-[#475569]">ESC to close</span>
          </div>
        </div>
      </section>

      {/* 2. FULL-SCREEN SLIDE-IN SUB-VIEW OVERLAY */}
      {renderedView && activeMeta && activeStyle && ActiveIcon && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={activeMeta.label}
          aria-hidden={!detailVisible}
          className={`fixed inset-0 z-[130] flex flex-col font-mono text-[#e2e8f0] bg-[#020408] transition-transform duration-500 ease-out will-change-transform overflow-hidden ${
            detailVisible ? 'translate-x-0 pointer-events-auto' : 'translate-x-full pointer-events-none'
          }`}
        >
          {/* Background Artwork + Clear Scrim + Coordinate Grid */}
          <div
            className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
            style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 pointer-events-none opacity-25"
            style={{
              backgroundImage:
                'linear-gradient(rgba(0,240,255,0.032) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.032) 1px, transparent 1px)',
              backgroundSize: '44px 44px',
            }}
            aria-hidden="true"
          />
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(0deg, #00f0ff 0px, #00f0ff 1px, transparent 1px, transparent 4px)',
            }}
            aria-hidden="true"
          />
          <div
            className="li-motion absolute left-0 right-0 h-20 pointer-events-none opacity-[0.03] bg-gradient-to-b from-transparent via-[#00f0ff] to-transparent"
            style={{ animation: 'liScanline 10s linear infinite' }}
            aria-hidden="true"
          />

          {/* Detail Header — ONE clear Back Arrow (←) returning strictly to the 4-button top hub */}
          <header className="relative z-10 flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40 backdrop-blur-md shrink-0 overflow-hidden">
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[1px] overflow-hidden" aria-hidden="true">
              <span
                className={`li-motion block h-full w-1/3 bg-gradient-to-r from-transparent ${activeStyle.beam} to-transparent`}
                style={{ animation: 'liSweep 5s ease-in-out infinite' }}
              />
            </div>

            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => backToHub(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#04080f] border border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/55 hover:bg-[#031018] transition-all shrink-0"
                aria-label="Back to Legal Hub"
                title="Back to Legal Hub"
              >
                <ArrowLeft size={16} />
                <span className="hidden sm:inline text-[10px] font-bold uppercase tracking-[0.16em]">Hub</span>
              </button>

              <div className={`relative p-2 rounded-lg border shrink-0 ${activeStyle.softBg} ${activeStyle.border} ${activeStyle.text}`}>
                <ActiveIcon size={16} />
                <span className={`absolute -top-0.5 -left-0.5 w-1.5 h-1.5 border-t border-l ${activeStyle.corner}`} />
                <span className={`absolute -bottom-0.5 -right-0.5 w-1.5 h-1.5 border-b border-r ${activeStyle.corner}`} />
              </div>

              <div className="min-w-0">
                <h1 className={`${activeStyle.text} font-bold uppercase tracking-[0.2em] text-xs sm:text-sm truncate`}>
                  {activeMeta.title}
                </h1>
                <p className="text-[9px] text-[#64748b] uppercase tracking-[0.2em] mt-0.5 truncate">
                  {activeMeta.subtitle}
                </p>
              </div>
            </div>

            <span className={`inline-flex items-center gap-1.5 text-[9px] px-2.5 py-1 rounded-full border font-bold tracking-[0.18em] shrink-0 ${activeStyle.badge}`}>
              <span className="li-motion w-1.5 h-1.5 rounded-full bg-current animate-pulse" aria-hidden="true" />
              {activeMeta.routePath}
            </span>
          </header>

          {/* Scrollable Sub-View Body */}
          <main className="relative z-10 flex-1 overflow-y-auto custom-scrollbar">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
              {renderedView === 'privacy' && <PrivacyContent />}
              {renderedView === 'terms' && <TermsContent />}
              {renderedView === 'about' && <AboutContent />}
              {renderedView === 'payments' && <PaymentsContent />}
            </div>
          </main>

          {/* Footer Status Bar */}
          <footer className="relative z-10 flex items-center justify-between px-4 sm:px-6 py-2.5 border-t border-white/10 bg-black/35 backdrop-blur-sm shrink-0">
            <div className="flex items-center gap-2 text-[9px] text-[#64748b] uppercase tracking-[0.2em]">
              <Activity size={11} className="li-motion text-[#00ff88] animate-pulse" />
              <span>LEGAL_HUB // {activeMeta.routePath.toUpperCase()}</span>
            </div>
            <div className="flex items-center gap-2 text-[9px] text-[#64748b] uppercase tracking-[0.18em]">
              <span className="hidden sm:inline">support@mymickey.ai</span>
              <Zap size={11} className="text-[#00f0ff]/80" />
            </div>
          </footer>
        </div>
      )}
    </>,
    document.body
  );
};

export default LegalInfoHub;
