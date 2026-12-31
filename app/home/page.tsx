import type { Metadata } from 'next';
import Link from 'next/link';
import HomeNavActions from './HomeNavActions';
import HomeNewsletterBar from './HomeNewsletterBar';
import HomeTechMarquee from './HomeTechMarquee';
import HomeGsapOrchestrator from './motion/HomeGsapOrchestrator';
import HeroGravityHeadline from './motion/HeroGravityHeadline';
import EmbeddedRippleAction from '../_components/EmbeddedRippleAction';
import { getRevealVariant, GsapGateWrap, GsapHeading, type GateAccent } from './motion/HomeMotionMarkup';
import {
  ArrowRight,
  Brain,
  Building2,
  Code2,
  Cpu,
  CreditCard,
  FileText,
  FlaskConical,
  Globe,
  Image as ImageIcon,
  Layers,
  Lock,
  Mic,
  Orbit,
  Radar,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Trash2,
  TrendingUp,
  Zap,
} from 'lucide-react';

export const metadata: Metadata = {
  title: 'My Mickey AI — Private AI Workspace & Edge Tools',
  description:
    'My Mickey AI is a fast, private AI workspace with 64+ autonomous edge tools, Unified Memory Vault, live voice calls, Tools Hub, and AI Lab.',
};

const OVERVIEW_CARDS = [
  {
    icon: Cpu,
    accent: 'cyan',
    wireClass: 'from-[#00f0ff]/85 via-cyan-400/40 to-transparent',
    iconClass: 'text-cyan-300 border-cyan-400/35 bg-cyan-950/40',
    tagClass: 'text-cyan-400/80',
    titleClass: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.26)]',
    tag: '64+ LIVE TOOLS',
    title: '64+ Agent Tools',
    description:
      'Execute live web research, network diagnostics, threat intelligence, structured parsing, Web Crypto, and virtual workspace operations natively.',
  },
  {
    icon: Brain,
    accent: 'violet',
    wireClass: 'from-violet-400/85 via-fuchsia-400/40 to-transparent',
    iconClass: 'text-violet-300 border-violet-400/35 bg-violet-950/40',
    tagClass: 'text-violet-400/80',
    titleClass: 'text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.26)]',
    tag: 'CROSS-SESSION VAULT',
    title: 'Unified Memory Vault',
    description:
      'Pin facts, preferences, and project context once so every conversation stays sharp, personalized, and aligned across sessions.',
  },
  {
    icon: Mic,
    accent: 'emerald',
    wireClass: 'from-[#00ff88]/85 via-emerald-400/40 to-transparent',
    iconClass: 'text-emerald-300 border-emerald-400/35 bg-emerald-950/40',
    tagClass: 'text-emerald-400/80',
    titleClass: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.26)]',
    tag: 'FULL-DUPLEX VOICE',
    title: 'Live Voice & Multimodal Chat',
    description:
      'Switch seamlessly between electric HUD text streaming, selectable male & female live voice calls, visual analysis, and dedicated personas.',
  },
  {
    icon: ShieldCheck,
    accent: 'amber',
    wireClass: 'from-[#ffaa00]/85 via-amber-400/40 to-transparent',
    iconClass: 'text-amber-300 border-amber-400/35 bg-amber-950/40',
    tagClass: 'text-amber-400/80',
    titleClass: 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.26)]',
    tag: 'GLOBAL EDGE',
    title: 'Cloudflare Edge Speed & Security',
    description:
      'Deployed on the global Cloudflare edge with strict outbound SSRF guards, sanitized outputs, and zero mandatory sign-up required to start.',
  },
] as const;

const TOOLS_CATEGORIES = [
  {
    icon: Radar,
    badge: 'RECON // NETWORK',
    title: 'Network & OSINT Recon',
    description:
      'Inspect live infrastructure directly from the edge with real-time HTTP reachability, DNS-over-HTTPS queries, domain WHOIS records, IP geolocation, ASN intelligence, and header checks.',
    wireClass: 'from-[#00f0ff]/80 via-cyan-400/45 to-transparent',
    badgeClass: 'text-cyan-300 border-cyan-400/35 bg-black/25',
    titleClass: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.22)]',
    chips: ['HTTP Ping', 'DNS Lookup', 'Domain WHOIS', 'IP Geolocation', 'Email Verify'],
  },
  {
    icon: ShieldAlert,
    badge: 'INTEL // THREAT',
    title: 'Threat Intelligence & File Hash Scanning',
    description:
      'Evaluate URLs, domains, IP addresses, and SHA-256 file hashes for malicious signals, abuse confidence scores, and exposed service banners with clean structured telemetry.',
    wireClass: 'from-rose-400/80 via-amber-400/45 to-transparent',
    badgeClass: 'text-amber-300 border-amber-400/35 bg-black/25',
    titleClass: 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.22)]',
    chips: ['SHA-256 Scan', 'URL Reputation', 'IP Abuse Score', 'Port Intel', 'Secret Scanner'],
  },
  {
    icon: TrendingUp,
    badge: 'DATA // LIVE',
    title: 'Market & News Intel',
    description:
      'Pull categorized global news headlines with citations, live equity, forex, and digital asset quotes, live weather telemetry, and built-in pricing and A/B statistical modeling.',
    wireClass: 'from-[#00ff88]/80 via-emerald-400/45 to-transparent',
    badgeClass: 'text-emerald-300 border-emerald-400/35 bg-black/25',
    titleClass: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.22)]',
    chips: ['Market Quotes', 'Live News', 'Weather Telemetry', 'Data Profiler', 'A/B Analyzer'],
  },
  {
    icon: Code2,
    badge: 'DEV // CRYPTO',
    title: 'Code/VFS & Web Crypto Utilities',
    description:
      'Work inside an in-memory virtual workspace with project trees, regex search, unified diffs, static security checks, AES-GCM encryption, SHA hashing, and CSV/HTML/Markdown parsers.',
    wireClass: 'from-violet-400/80 via-cyan-400/45 to-transparent',
    badgeClass: 'text-violet-300 border-violet-400/35 bg-black/25',
    titleClass: 'text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.22)]',
    chips: ['Virtual Workspace', 'Unified Diff', 'AES-GCM Crypto', 'SHA-256/512', 'CSV & Markdown'],
  },
] as const;

const LAB_MODULES = [
  {
    icon: ImageIcon,
    code: 'LAB-01',
    title: 'Image Generation',
    description:
      'Create high-resolution artwork, concept visuals, UI references, and custom media assets directly inside the AI Lab studio with clean prompt controls and instant preview.',
    wireClass: 'from-[#00f0ff]/85 via-violet-400/50 to-transparent',
    accentText: 'text-cyan-300',
    titleClass: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.24)]',
    highlights: ['Prompt-to-Image Studio', 'Multimodal Visual Analysis', 'Instant HUD Preview'],
  },
  {
    icon: Orbit,
    code: 'LAB-02',
    title: 'Space & Astronomy Feeds',
    description:
      'Explore daily deep-space imagery, astronomical dispatches, and near-Earth telemetry rendered in crisp dark-glass intelligence cards built for curiosity and research.',
    wireClass: 'from-violet-400/85 via-fuchsia-400/50 to-transparent',
    accentText: 'text-violet-300',
    titleClass: 'text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.24)]',
    highlights: ['Astronomy Picture Feed', 'Near-Earth Object Intel', 'Structured Briefings'],
  },
  {
    icon: FlaskConical,
    code: 'LAB-03',
    title: 'Research & Experimental Workflows',
    description:
      'Stress-test ideas with multi-agent debate sessions, structured step-by-step reasoning, workflow planning, knowledge graph synthesis, and custom voice previews.',
    wireClass: 'from-[#00ff88]/85 via-cyan-400/50 to-transparent',
    accentText: 'text-emerald-300',
    titleClass: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.24)]',
    highlights: ['Debate & Battle Arena', 'Knowledge Graph Vault', 'Workflow Planner'],
  },
] as const;

export default function HomePage() {
  return (
    <HomeGsapOrchestrator>
      {/* Razor-thin glowing top scroll progress bar (GSAP scaleX 0 -> 1) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-0 left-0 right-0 z-[60] h-[2px] bg-transparent"
      >
        <div
          data-gsap-progress="true"
          className="h-full w-full origin-left scale-x-0 bg-gradient-to-r from-[#00f0ff] via-[#a78bfa] to-[#00ff88] shadow-[0_0_12px_rgba(0,240,255,0.8),0_0_20px_rgba(0,255,136,0.45)]"
        />
      </div>

      {/* Lightweight static fixed background artwork + HUD grid (zero continuous repaints) */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            'linear-gradient(rgba(0,240,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.025) 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
        aria-hidden="true"
      />

      {/* Minimal Sticky Centered Brand Header (Logo Left | MY MICKEY AI + Digital Friend Zone Center | Borderless Login Ripple Right) */}
      <header
        data-public-header="true"
        className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/45 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.45)]"
      >
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/50 to-[#00ff88]/75"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 grid grid-cols-3 items-center gap-2">
          {/* Left: Circular My Mickey AI Logo */}
          <Link
            href="/home"
            aria-label="My Mickey AI Home"
            className="justify-self-start inline-flex items-center group shrink-0"
          >
            <img
              src="/mickey-icon.png"
              alt="My Mickey AI"
              className="h-8 w-8 sm:h-9 sm:w-9 rounded-full shadow-[0_0_16px_rgba(34,211,238,0.34)] group-hover:scale-105 transition-transform"
            />
          </Link>

          {/* Center: MY MICKEY AI + Digital Friend Zone */}
          <div className="justify-self-center text-center leading-tight min-w-0">
            <div className="text-[11px] sm:text-sm font-bold tracking-[0.2em] uppercase text-cyan-200 drop-shadow-[0_0_10px_rgba(34,211,238,0.28)] whitespace-nowrap">
              MY MICKEY AI
            </div>
            <div className="mt-0.5 text-[8.5px] sm:text-[9.5px] tracking-[0.18em] uppercase text-emerald-300/85 whitespace-nowrap">
              Digital Friend Zone
            </div>
          </div>

          {/* Right: Borderless LOGIN + Clickable Ripple Icon */}
          <div className="justify-self-end">
            <HomeNavActions minimal />
          </div>
        </div>
      </header>

      <main className="relative z-10 flex-1">
        {/* Hero Section — normal document flow (NO sticky overlap with SYSTEM OVERVIEW) */}
        <section id="home" className="scroll-mt-24 relative z-[1] pt-12 pb-14 sm:pt-20 sm:pb-20 px-4 sm:px-6">
          <div data-gsap-hero-content="true" className="mx-auto max-w-6xl">
            <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.06)]">
              {/* Clipped decorative HUD border wire, corner reticles & radial aura (lets Hero H1 drop freely from y:-140 above) */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-2xl" aria-hidden="true">
                <div className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80" />
                <span className="absolute top-[1px] left-0 h-4 w-4 border-t border-l border-cyan-400/80" />
                <span className="absolute top-[1px] right-0 h-4 w-4 border-t border-r border-violet-400/75" />
                <span className="absolute bottom-0 left-0 h-4 w-4 border-b border-l border-cyan-400/65" />
                <span className="absolute bottom-0 right-0 h-4 w-4 border-b border-r border-emerald-400/75" />
                <div className="absolute -top-24 left-1/2 -translate-x-1/2 h-72 w-[38rem] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(0,240,255,0.12)_0%,rgba(167,139,250,0.06)_45%,transparent_75%)]" />
              </div>

              <div className="relative px-6 py-10 sm:px-8 sm:py-16 text-center max-w-6xl mx-auto space-y-6">
                <HeroGravityHeadline />

                <p
                  data-gsap-hero-followup="true"
                  className="mx-auto max-w-2xl text-sm sm:text-base text-slate-300/90 leading-relaxed"
                >
                  My Mickey AI unites real-time voice conversations, a persistent Unified Memory
                  Vault, 64+ autonomous security, OSINT, market, and code utilities, and an
                  experimental AI Lab inside one fast obsidian HUD workspace.
                </p>

                <div
                  data-gsap-hero-followup="true"
                  className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-5 sm:gap-9"
                >
                  <EmbeddedRippleAction
                    label="About Us"
                    href="/about"
                    iconName="compass"
                    accent="cyan"
                    size="lg"
                    trackId="hero_about_us"
                  />

                  <EmbeddedRippleAction
                    label="Join Us"
                    href="/login"
                    iconName="user-plus"
                    accent="emerald"
                    size="lg"
                    trackId="hero_join_us"
                  />
                </div>

                {/* Compact HUD telemetry strip */}
                <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-3 border-t border-white/10 text-center">
                  <div className="mx-auto w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 flex flex-col items-center justify-center text-center">
                    <div className="text-[10px] uppercase tracking-[0.16em] text-cyan-400/80">
                      Tool Suite
                    </div>
                    <div className="mt-0.5 text-sm sm:text-base font-bold text-cyan-300">
                      64+ Live Tools
                    </div>
                  </div>
                  <div className="mx-auto w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 flex flex-col items-center justify-center text-center">
                    <div className="text-[10px] uppercase tracking-[0.16em] text-violet-400/80">
                      Memory Engine
                    </div>
                    <div className="mt-0.5 text-sm sm:text-base font-bold text-purple-300">
                      Unified Vault
                    </div>
                  </div>
                  <div className="mx-auto w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 flex flex-col items-center justify-center text-center">
                    <div className="text-[10px] uppercase tracking-[0.16em] text-emerald-400/80">
                      Interaction
                    </div>
                    <div className="mt-0.5 text-sm sm:text-base font-bold text-emerald-300">
                      Voice + Vision
                    </div>
                  </div>
                  <div className="mx-auto w-full rounded-xl border border-white/10 bg-white/[0.02] px-3.5 py-3 flex flex-col items-center justify-center text-center">
                    <div className="text-[10px] uppercase tracking-[0.16em] text-amber-400/80">
                      Runtime
                    </div>
                    <div className="mt-0.5 text-sm sm:text-base font-bold text-amber-300">
                      Global Edge
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Double Opposing Tech-Stack Marquee Banner (100% pure CSS GPU transforms) */}
        <HomeTechMarquee />

        {/* Overview / Platform Highlights Section */}
        <section aria-labelledby="overview-heading" className="py-10 sm:py-14 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-8">
            <div className="flex flex-col items-center text-center gap-3 max-w-3xl mx-auto">
              <div className="inline-flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                <span>SYSTEM OVERVIEW</span>
              </div>
              <GsapHeading
                as="h2"
                id="overview-heading"
                className="text-2xl sm:text-3xl font-bold tracking-[0.04em] text-center"
                segments={[
                  {
                    text: 'Engineered for Speed, Precision & Privacy',
                    className:
                      'bg-gradient-to-r from-cyan-300 via-sky-200 to-purple-300 bg-clip-text text-transparent',
                  },
                ]}
              />
              <p className="max-w-xl text-xs sm:text-sm text-zinc-300 leading-relaxed text-center">
                Every subsystem is built to feel immediate—zero bloated menus, strict privacy
                defaults, and real execution behind every panel.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 justify-items-center">
              {OVERVIEW_CARDS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <GsapGateWrap
                    key={item.title}
                    accent={item.accent as GateAccent}
                    revealVariant={getRevealVariant(idx)}
                    className="mx-auto w-full h-full"
                  >
                  <article
                    className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center text-center"
                  >
                    <div
                      className={`h-[1px] w-full bg-gradient-to-r ${item.wireClass}`}
                      aria-hidden="true"
                    />
                    <div className="p-5 flex-1 w-full flex flex-col items-center justify-center text-center gap-3">
                      <Icon className={`h-5 w-5 ${item.tagClass}`} aria-hidden="true" />
                      <span className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${item.tagClass}`}>
                        {item.tag}
                      </span>

                      <h3 className={`text-sm sm:text-base font-bold tracking-[0.02em] ${item.titleClass}`}>
                        {item.title}
                      </h3>

                      <p className="text-xs text-zinc-300 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </article>
                  </GsapGateWrap>
                );
              })}
            </div>
          </div>
        </section>

        {/* Tools Hub Showcase Section */}
        <section id="tools" aria-labelledby="tools-heading" className="scroll-mt-24 py-12 sm:py-16 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-8">
            <GsapGateWrap accent="emerald" className="mx-auto w-full">
            <div className="flex flex-col items-center justify-center text-center gap-4 border-b border-white/10 pb-6 px-4 pt-2">
              <div className="space-y-2.5 flex flex-col items-center text-center max-w-2xl mx-auto">
                <div className="inline-flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LIVE TOOLS HUB</span>
                </div>
                <GsapHeading
                  as="h2"
                  id="tools-heading"
                  className="text-2xl sm:text-3xl font-bold tracking-[0.04em] text-center"
                  segments={[
                    {
                      text: 'Real Diagnostics, Intel & Developer Utilities',
                      className:
                        'bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 bg-clip-text text-transparent',
                    },
                  ]}
                />
                <p className="max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed text-center">
                  Run tools directly from the Tools Hub panel or let Mickey AI invoke them
                  automatically during chat—no mock output, no local setup needed.
                </p>
              </div>

              <EmbeddedRippleAction
                label="Open Tools in App"
                href="/mint?panel=tools"
                iconName="zap"
                accent="emerald"
                size="md"
                trackId="home_open_tools"
              />
            </div>
            </GsapGateWrap>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-5 justify-items-center">
              {TOOLS_CATEGORIES.map((cat, idx) => {
                const Icon = cat.icon;
                const toolAccents: GateAccent[] = ['cyan', 'amber', 'emerald', 'violet'];
                return (
                  <GsapGateWrap
                    key={cat.title}
                    accent={toolAccents[idx % toolAccents.length]}
                    revealVariant={getRevealVariant(4 + idx)}
                    className="mx-auto w-full h-full"
                  >
                  <article
                    className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                  >
                    <div
                      className={`h-[1px] w-full bg-gradient-to-r ${cat.wireClass}`}
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute top-[1px] left-0 h-3 w-3 border-t border-l border-cyan-400/50"
                      aria-hidden="true"
                    />
                    <span
                      className="pointer-events-none absolute bottom-0 right-0 h-3 w-3 border-b border-r border-emerald-400/50"
                      aria-hidden="true"
                    />

                    <div className="p-6 w-full flex-1 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="flex items-center justify-center gap-2">
                        <span
                          className={`inline-flex items-center justify-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.18em] ${cat.titleClass}`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{cat.badge}</span>
                        </span>
                      </div>

                      <div className="space-y-2 max-w-lg mx-auto">
                        <h3 className={`text-base sm:text-lg font-bold ${cat.titleClass}`}>
                          {cat.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                          {cat.description}
                        </p>
                      </div>

                      <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 pt-1 text-[10px] tracking-[0.1em] text-slate-300/90">
                        {cat.chips.map((chip, chipIdx) => (
                          <span key={chip} className="inline-flex items-center gap-2.5">
                            {chipIdx > 0 && <span className="text-slate-600" aria-hidden="true">·</span>}
                            <span>{chip}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </article>
                  </GsapGateWrap>
                );
              })}
            </div>
          </div>
        </section>

        {/* AI Lab Showcase Section */}
        <section id="lab" aria-labelledby="lab-heading" className="scroll-mt-24 py-12 sm:py-16 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-8">
            <GsapGateWrap accent="violet" className="mx-auto w-full">
            <div className="flex flex-col items-center justify-center text-center gap-4 border-b border-white/10 pb-6 px-4 pt-2">
              <div className="space-y-2.5 flex flex-col items-center text-center max-w-2xl mx-auto">
                <div className="inline-flex items-center justify-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-violet-300">
                  <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>EXPERIMENTAL STUDIO // AI LAB</span>
                </div>
                <GsapHeading
                  as="h2"
                  id="lab-heading"
                  className="text-2xl sm:text-3xl font-bold tracking-[0.04em] text-center"
                  segments={[
                    {
                      text: 'Create, Explore & Experiment Beyond Standard Chat',
                      className:
                        'bg-gradient-to-r from-purple-300 via-violet-200 to-cyan-300 bg-clip-text text-transparent',
                    },
                  ]}
                />
                <p className="max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed text-center">
                  Step into dedicated creative and research modules engineered right inside the
                  My Mickey AI interface.
                </p>
              </div>

              <EmbeddedRippleAction
                label="Enter AI Lab"
                href="/mint?panel=lab"
                iconName="flask"
                accent="violet"
                size="md"
                trackId="home_open_lab"
              />
            </div>
            </GsapGateWrap>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 justify-items-center">
              {LAB_MODULES.map((mod, idx) => {
                const Icon = mod.icon;
                const labAccents: GateAccent[] = ['cyan', 'violet', 'emerald'];
                return (
                  <GsapGateWrap
                    key={mod.code}
                    accent={labAccents[idx % labAccents.length]}
                    revealVariant={getRevealVariant(8 + idx)}
                    className="mx-auto w-full h-full"
                  >
                  <article
                    className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                  >
                    <div
                      className={`h-[1px] w-full bg-gradient-to-r ${mod.wireClass}`}
                      aria-hidden="true"
                    />
                    <div className="p-6 w-full flex-1 flex flex-col items-center justify-center text-center space-y-4">
                      <div className="flex flex-col items-center justify-center gap-2">
                        <Icon className={`h-6 w-6 ${mod.accentText}`} aria-hidden="true" />
                        <span
                          className={`text-[10px] font-bold uppercase tracking-[0.2em] ${mod.accentText}`}
                        >
                          {mod.code}
                        </span>
                      </div>

                      <div className="space-y-2">
                        <h3 className={`text-base sm:text-lg font-bold ${mod.titleClass}`}>
                          {mod.title}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                          {mod.description}
                        </p>
                      </div>

                      <ul className="w-full space-y-2 pt-3 border-t border-white/10 flex flex-col items-center">
                        {mod.highlights.map((point) => (
                          <li
                            key={point}
                            className="flex items-center justify-center gap-2 text-[11px] text-slate-300"
                          >
                            <span
                              className="h-1.5 w-1.5 rounded-full bg-cyan-300 shrink-0"
                              aria-hidden="true"
                            />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </article>
                  </GsapGateWrap>
                );
              })}
            </div>
          </div>
        </section>

        {/* Dedicated Preview Sections: Pricing, About (Digital Friend Zone), Privacy, Terms & Data Control */}
        <section className="py-8 sm:py-12 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl space-y-6">
              {/* 1. Pricing & Plans Preview + 2. About Digital Friend Zone Preview */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 justify-items-center">
                <GsapGateWrap accent="cyan" revealVariant={getRevealVariant(11)} className="mx-auto w-full h-full">
                <article
                  id="pricing-preview"
                  aria-labelledby="pricing-preview-heading"
                  className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-cyan-400/25 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                >
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-emerald-400/55 to-transparent"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute top-[1px] left-0 h-3 w-3 border-t border-l border-cyan-400/75"
                    aria-hidden="true"
                  />
                  <div className="p-6 sm:p-7 w-full flex flex-col items-center text-center space-y-4">
                    <div className="inline-flex items-center justify-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                      <CreditCard className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>PRICING &amp; PLANS // 7-DAY FREE TRIAL</span>
                    </div>
                    <GsapHeading
                      as="h2"
                      id="pricing-preview-heading"
                      className="text-xl sm:text-2xl font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.24)] text-center"
                      segments={[{ text: 'Flexible Plans Built for Everyday Edge AI' }]}
                    />
                    <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-lg mx-auto">
                      Start with a full-access 7-day free trial and pick the billing cycle that fits
                      your pace — 1 Month ($99), 3 Months ($199), 6 Months ($249), or Best-Value
                      Annual ($299 USD) with transparent management anytime.
                    </p>
                  </div>
                  <div className="px-6 sm:px-7 pb-6 sm:pb-7 flex justify-center w-full">
                    <EmbeddedRippleAction
                      label="View Pricing & Plans"
                      href="/pricing"
                      iconName="credit-card"
                      accent="cyan"
                      size="md"
                      trackId="home_preview_pricing"
                    />
                  </div>
                </article>
                </GsapGateWrap>

                <GsapGateWrap accent="violet" revealVariant={getRevealVariant(12)} className="mx-auto w-full h-full">
                <article
                  id="about-preview"
                  aria-labelledby="about-preview-heading"
                  className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-violet-400/25 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                >
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-violet-400/85 via-cyan-400/55 to-transparent"
                    aria-hidden="true"
                  />
                  <span
                    className="pointer-events-none absolute top-[1px] left-0 h-3 w-3 border-t border-l border-violet-400/75"
                    aria-hidden="true"
                  />
                  <div className="p-6 sm:p-7 w-full flex flex-col items-center text-center space-y-4">
                    <div className="inline-flex items-center justify-center gap-2 text-[9.5px] font-bold uppercase tracking-[0.2em] text-violet-300">
                      <Building2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>ABOUT MY MICKEY AI // DIGITAL FRIEND ZONE</span>
                    </div>
                    <GsapHeading
                      as="h2"
                      id="about-preview-heading"
                      className="text-xl sm:text-2xl font-bold text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.24)] text-center"
                      segments={[{ text: '12 Years of Crafting Practical, Human-First AI' }]}
                    />
                    <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-lg mx-auto">
                      Built on Digital Friend Zone&rsquo;s 12-year legacy of shipping dependable
                      digital products, My Mickey AI strips away complexity to deliver fast,
                      private intelligence, real diagnostic tools, and voice workflows you can rely
                      on every day.
                    </p>
                  </div>
                  <div className="px-6 sm:px-7 pb-6 sm:pb-7 flex justify-center w-full">
                    <EmbeddedRippleAction
                      label="Explore About Us"
                      href="/about"
                      iconName="compass"
                      accent="violet"
                      size="md"
                      trackId="home_preview_about"
                    />
                  </div>
                </article>
                </GsapGateWrap>
              </div>

              {/* 3. Privacy Policy + 4. Terms of Service + 5. Account & Data Control */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5 justify-items-center">
                <GsapGateWrap accent="emerald" revealVariant={getRevealVariant(13)} bottom className="mx-auto w-full h-full">
                <article
                  aria-labelledby="privacy-preview-heading"
                  className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                >
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-[#00ff88]/80 via-emerald-400/40 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="p-6 w-full flex flex-col items-center text-center space-y-3">
                    <div className="inline-flex items-center justify-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>DATA PROTECTION</span>
                    </div>
                    <h3
                      id="privacy-preview-heading"
                      className="text-base sm:text-lg font-bold text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.22)]"
                    >
                      Privacy Policy
                    </h3>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Zero contacts, SMS, or call-log harvesting. Microphone access activates only
                      when you initiate voice, and every edge request stays strictly scoped to your
                      session.
                    </p>
                  </div>
                  <div className="px-6 pb-6 flex justify-center w-full">
                    <EmbeddedRippleAction
                      label="Read Privacy Policy"
                      href="/privacy"
                      iconName="lock"
                      accent="emerald"
                      size="sm"
                      trackId="home_preview_privacy"
                    />
                  </div>
                </article>
                </GsapGateWrap>

                <GsapGateWrap accent="cyan" revealVariant={getRevealVariant(14)} bottom className="mx-auto w-full h-full">
                <article
                  aria-labelledby="terms-preview-heading"
                  className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                >
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-sky-400/40 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="p-6 w-full flex flex-col items-center text-center space-y-3">
                    <div className="inline-flex items-center justify-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                      <FileText className="h-3 w-3" aria-hidden="true" />
                      <span>FAIR USE &amp; TERMS</span>
                    </div>
                    <h3
                      id="terms-preview-heading"
                      className="text-base sm:text-lg font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.22)]"
                    >
                      Terms of Service
                    </h3>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Clear, plain-language service terms covering acceptable use, subscriptions,
                      and web &amp; Android platform rights so you always know how My Mickey AI
                      operates.
                    </p>
                  </div>
                  <div className="px-6 pb-6 flex justify-center w-full">
                    <EmbeddedRippleAction
                      label="Read Terms of Service"
                      href="/terms"
                      iconName="file"
                      accent="cyan"
                      size="sm"
                      trackId="home_preview_terms"
                    />
                  </div>
                </article>
                </GsapGateWrap>

                <GsapGateWrap accent="amber" revealVariant={getRevealVariant(15)} bottom className="mx-auto w-full h-full">
                <article
                  aria-labelledby="data-control-preview-heading"
                  className="h-full w-full relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)] overflow-hidden flex flex-col items-center justify-between text-center"
                >
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-amber-400/80 via-rose-400/50 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="p-6 w-full flex flex-col items-center text-center space-y-3">
                    <div className="inline-flex items-center justify-center gap-1.5 text-[9.5px] font-bold uppercase tracking-[0.2em] text-amber-300">
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>SELF-SERVE CONTROL</span>
                    </div>
                    <h3
                      id="data-control-preview-heading"
                      className="text-base sm:text-lg font-bold text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.22)]"
                    >
                      Account &amp; Data Control
                    </h3>
                    <p className="text-xs text-zinc-300 leading-relaxed">
                      Your account stays in your hands. Permanently delete your profile, active
                      sessions, memory vault, and chat records anytime with one self-serve request.
                    </p>
                  </div>
                  <div className="px-6 pb-6 flex justify-center w-full">
                    <EmbeddedRippleAction
                      label="Manage Data"
                      href="/delete-account"
                      iconName="trash"
                      accent="amber"
                      size="sm"
                      trackId="home_preview_delete_account"
                    />
                  </div>
                </article>
                </GsapGateWrap>
              </div>
          </div>
        </section>

        {/* Bottom Launch Callout */}
        <section className="pt-2 pb-14 px-4 sm:px-6">
          <div className="mx-auto max-w-6xl">
            <GsapGateWrap accent="cyan" revealVariant={getRevealVariant(16)} bottom className="mx-auto w-full">
            <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-cyan-400/25 p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-5 overflow-hidden">
              <div
                className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/80"
                aria-hidden="true"
              />
              <div className="space-y-2 flex flex-col items-center text-center max-w-2xl mx-auto">
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  READY WHEN YOU ARE
                </div>
                <GsapHeading
                  as="h3"
                  bottom
                  className="text-lg sm:text-xl font-bold text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.22)] text-center"
                  segments={[{ text: 'Start using My Mickey AI immediately—no account gate required.' }]}
                />
                <p className="text-xs sm:text-sm text-zinc-300 text-center">
                  Jump straight into the live chat workspace, Tools Hub, AI Lab, and voice overlay.
                </p>
              </div>
              <EmbeddedRippleAction
                label="Open App"
                href="/mint"
                iconName="smartphone"
                accent="cyan"
                size="lg"
                trackId="home_footer_launch_app"
              />
            </div>
            </GsapGateWrap>
          </div>
        </section>
      </main>

      {/* Professional, Mobile-Ready Grouped Footer */}
      <footer className="relative z-20 border-t border-white/10 bg-black/45 backdrop-blur-md">
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/65 via-violet-400/45 to-[#00ff88]/65"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-10 flex flex-col gap-8">
          {/* Slim Newsletter Subscription Bar */}
          <HomeNewsletterBar />

          {/* Structured Multi-Column Footer Grid (Desktop: 12-col split; Mobile: clean stacked brand + 2-col groups) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 pt-2">
            {/* Brand & Mission Column */}
            <div className="lg:col-span-5 space-y-4">
              <Link href="/home" className="inline-flex items-center gap-3 group">
                <img
                  src="/mickey-icon.png"
                  alt="My Mickey AI"
                  className="h-9 w-9 rounded-full border border-cyan-400/50 shadow-[0_0_16px_rgba(34,211,238,0.25)]"
                />
                <div className="leading-tight">
                  <div className="text-sm font-bold uppercase tracking-[0.2em] text-cyan-200 group-hover:text-white transition-colors">
                    My Mickey AI
                  </div>
                  <div className="text-[10px] uppercase tracking-[0.18em] text-emerald-300/80">
                    Private AI Workspace · Edge Tools · AI Lab
                  </div>
                </div>
              </Link>

              <p className="max-w-sm text-xs text-slate-300/90 leading-relaxed">
                Built by Digital Friend Zone for fast, private AI chat, full-duplex voice, 64+
                real-time edge diagnostics, and experimental AI Lab workflows.
              </p>

              <div className="pt-1">
                <EmbeddedRippleAction
                  label="Open App"
                  href="/mint"
                  iconName="smartphone"
                  accent="cyan"
                  size="sm"
                  trackId="footer_open_app_cta"
                />
              </div>
            </div>

            {/* Grouped Navigation Columns (Clean Text-Only Footer Links) */}
            <nav
              aria-label="Footer Navigation"
              className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8"
            >
              {/* Product Column */}
              <div className="space-y-3">
                <h3 className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  Product
                </h3>
                <ul className="space-y-2 text-xs">
                  <li>
                    <Link
                      href="/home"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-cyan-200 transition-colors"
                    >
                      Home
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/details-tools"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-cyan-200 transition-colors"
                    >
                      AI Tools
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/details-lab"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-purple-200 transition-colors"
                    >
                      AI Lab
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/details-toolkit"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-emerald-200 transition-colors"
                    >
                      Tools Kit
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/pricing"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-cyan-200 transition-colors"
                    >
                      Pricing
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/mint"
                      className="inline-flex items-center py-0.5 font-semibold text-cyan-300 hover:text-white transition-colors"
                    >
                      Open App
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Company & Account Column */}
              <div className="space-y-3">
                <h3 className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                  Company
                </h3>
                <ul className="space-y-2 text-xs">
                  <li>
                    <Link
                      href="/about"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-emerald-200 transition-colors"
                    >
                      About
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/faqs"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-cyan-200 transition-colors"
                    >
                      FAQs
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/dashboard"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-emerald-200 transition-colors"
                    >
                      Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/login"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-emerald-200 transition-colors"
                    >
                      Login
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/signup"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-emerald-200 transition-colors"
                    >
                      Sign Up
                    </Link>
                  </li>
                </ul>
              </div>

              {/* Legal & Data Control Column */}
              <div className="col-span-2 sm:col-span-1 space-y-3">
                <h3 className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-purple-300">
                  Legal &amp; Data
                </h3>
                <ul className="space-y-2 text-xs">
                  <li>
                    <Link
                      href="/terms"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-purple-200 transition-colors"
                    >
                      Terms of Service
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/privacy"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-purple-200 transition-colors"
                    >
                      Privacy Policy
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/cookies"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-purple-200 transition-colors"
                    >
                      Cookie Policy
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/refunds"
                      className="inline-flex items-center py-0.5 text-slate-200 hover:text-purple-200 transition-colors"
                    >
                      Payments &amp; Refunds
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/reports"
                      className="inline-flex items-center py-0.5 text-cyan-200 hover:text-white transition-colors"
                    >
                      Report an Issue
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/delete-account"
                      className="inline-flex items-center py-0.5 text-amber-200/95 hover:text-amber-100 transition-colors"
                    >
                      Delete Account / Data Control
                    </Link>
                  </li>
                </ul>
              </div>
            </nav>
          </div>

          {/* Bottom Bar */}
          <div className="border-t border-white/10 pt-5 flex flex-col sm:flex-row items-center justify-between gap-2.5 text-[11px] tracking-[0.12em] text-slate-300/90 text-center sm:text-left">
            <span>&copy; 2026 My Mickey AI — mymickey.ai</span>
            <a
              href="mailto:support@mymickey.ai"
              className="text-cyan-300/95 hover:text-cyan-200 transition-colors"
            >
              support@mymickey.ai
            </a>
          </div>
        </div>
      </footer>
    </HomeGsapOrchestrator>
  );
}
