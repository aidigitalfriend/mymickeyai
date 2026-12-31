import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import EmbeddedRippleAction, { type RippleAccent } from '../_components/EmbeddedRippleAction';
import {
  TOOLS_CATALOG,
  type ToolAccent,
  type ToolCategory,
} from '@/universal-chat/components/tools/toolTypes';

export const metadata: Metadata = {
  title: 'AI Tools Overview — My Mickey AI',
  description:
    'Explore all 16 real-time AI Tools inside My Mickey AI covering Security, Network diagnostics, OSINT recon, Finance telemetry, and Developer utilities.',
};

const CATEGORY_ORDER: ToolCategory[] = ['SECURITY', 'NETWORK', 'OSINT', 'FINANCE', 'UTILITY'];

const CATEGORY_META: Record<
  ToolCategory,
  {
    title: string;
    subtitle: string;
    accent: RippleAccent;
    headingClass: string;
    borderClass: string;
    wireClass: string;
  }
> = {
  SECURITY: {
    title: 'Security & Threat Diagnostics',
    subtitle: 'Live threat intelligence, email auth checks, port exposure, DNSBL reputation, and privacy leak audits.',
    accent: 'rose',
    headingClass: 'text-rose-300',
    borderClass: 'border-rose-400/25',
    wireClass: 'from-rose-400/80 via-amber-400/40 to-transparent',
  },
  NETWORK: {
    title: 'Network & Edge Infrastructure',
    subtitle: 'Real HTTP latency probes, multi-stage bandwidth telemetry, IP dossiers, netblocks, and live WHOIS.',
    accent: 'cyan',
    headingClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/25',
    wireClass: 'from-[#00f0ff]/80 via-sky-400/40 to-transparent',
  },
  OSINT: {
    title: 'OSINT & Contact Intelligence',
    subtitle: 'Domain email discovery and mailbox deliverability checks powered by live edge queries.',
    accent: 'violet',
    headingClass: 'text-purple-300',
    borderClass: 'border-violet-400/25',
    wireClass: 'from-violet-400/80 via-fuchsia-400/40 to-transparent',
  },
  FINANCE: {
    title: 'Live Market Telemetry',
    subtitle: 'Real-time equities, forex, and digital asset ticker feeds directly inside the HUD.',
    accent: 'emerald',
    headingClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/25',
    wireClass: 'from-[#00ff88]/80 via-teal-400/40 to-transparent',
  },
  UTILITY: {
    title: 'Workspace Utilities',
    subtitle: 'Zero-latency browser-native scratchpads and Markdown utilities with instant persistence.',
    accent: 'amber',
    headingClass: 'text-amber-300',
    borderClass: 'border-amber-400/25',
    wireClass: 'from-[#ffaa00]/80 via-yellow-400/40 to-transparent',
  },
};

function mapToolAccent(accent: ToolAccent): {
  titleClass: string;
  badgeClass: string;
  wireClass: string;
  ripple: RippleAccent;
} {
  switch (accent) {
    case 'emerald':
      return {
        titleClass: 'text-emerald-300',
        badgeClass: 'text-emerald-300/90',
        wireClass: 'from-[#00ff88]/80 to-transparent',
        ripple: 'emerald',
      };
    case 'violet':
      return {
        titleClass: 'text-purple-300',
        badgeClass: 'text-violet-300/90',
        wireClass: 'from-violet-400/80 to-transparent',
        ripple: 'violet',
      };
    case 'amber':
      return {
        titleClass: 'text-amber-300',
        badgeClass: 'text-amber-300/90',
        wireClass: 'from-[#ffaa00]/80 to-transparent',
        ripple: 'amber',
      };
    case 'red':
      return {
        titleClass: 'text-rose-300',
        badgeClass: 'text-rose-300/90',
        wireClass: 'from-rose-400/80 to-transparent',
        ripple: 'rose',
      };
    default:
      return {
        titleClass: 'text-cyan-300',
        badgeClass: 'text-cyan-300/90',
        wireClass: 'from-[#00f0ff]/80 to-transparent',
        ripple: 'cyan',
      };
  }
}

export default function DetailsToolsPage() {
  return (
    <StandaloneHudShell
      badge={`AI TOOLS SUITE // ${TOOLS_CATALOG.length} LIVE DIAGNOSTIC MODULES`}
      title="My Mickey AI — AI Tools"
      subtitle="Every diagnostic runs live on Cloudflare Edge Workers or native Web APIs — real DNS-over-HTTPS, threat intel, WHOIS, IP routing, and privacy telemetry with zero mock output."
      maxWidthClass="max-w-6xl"
      centerHeader
    >
      <div className="space-y-10">
        {/* Top Launch Bar */}
        <div className="mx-auto w-full rounded-2xl border border-cyan-400/30 bg-black/20 backdrop-blur-[2px] p-6 flex flex-col items-center justify-center text-center gap-4 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <p className="max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Launch any of our <strong className="text-cyan-300">{TOOLS_CATALOG.length} real-time AI Tools</strong>{' '}
            directly inside the workspace — or jump straight into chat and let Mickey AI invoke them automatically.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9">
            <EmbeddedRippleAction
              label="Launch AI Tools"
              href="/tools"
              iconName="wrench"
              accent="cyan"
              size="lg"
              trackId="details_tools_launch_top"
            />
            <EmbeddedRippleAction
              label="Open App"
              href="/mint"
              iconName="smartphone"
              accent="emerald"
              size="lg"
              trackId="details_tools_open_app_top"
            />
          </div>
        </div>

        {/* Category Sections */}
        {CATEGORY_ORDER.map((category) => {
          const items = TOOLS_CATALOG.filter((t) => t.category === category);
          if (items.length === 0) return null;
          const meta = CATEGORY_META[category];

          return (
            <section key={category} className="space-y-5">
              <div className="flex flex-col items-center text-center gap-1.5 border-b border-white/10 pb-4">
                <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${meta.headingClass}`}>
                  {category} // {items.length} {items.length === 1 ? 'TOOL' : 'TOOLS'}
                </span>
                <h2 className={`text-lg sm:text-2xl font-bold ${meta.headingClass}`}>
                  {meta.title}
                </h2>
                <p className="max-w-2xl text-xs text-zinc-300 leading-relaxed">{meta.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((tool) => {
                  const Icon = tool.icon;
                  const tone = mapToolAccent(tool.accent);
                  return (
                    <article
                      key={tool.id}
                      className={`relative rounded-2xl bg-black/15 backdrop-blur-[2px] border ${meta.borderClass} overflow-hidden flex flex-col justify-between items-center text-center shadow-[0_12px_36px_rgba(0,0,0,0.4)]`}
                    >
                      <div
                        className={`h-[1px] w-full bg-gradient-to-r ${tone.wireClass}`}
                        aria-hidden="true"
                      />
                      <div className="p-5 flex-1 w-full flex flex-col items-center text-center gap-3">
                        <div className="flex items-center justify-center gap-2">
                          <Icon size={16} className={tone.titleClass} />
                          <span className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${tone.badgeClass}`}>
                            {tool.badgeLabel || tool.category} · {tool.liveLabel}
                          </span>
                        </div>
                        <h3 className={`text-sm sm:text-base font-bold ${tone.titleClass}`}>
                          {tool.name}
                        </h3>
                        <p className="text-xs text-zinc-300 leading-relaxed">{tool.description}</p>
                      </div>
                      <div className="pb-5 px-5 flex justify-center w-full">
                        <EmbeddedRippleAction
                          label="Open Tool"
                          href="/tools"
                          iconName="arrow"
                          accent={tone.ripple}
                          size="sm"
                        />
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          );
        })}

        {/* Bottom CTA */}
        <div className="mx-auto w-full rounded-2xl border border-emerald-400/30 bg-black/20 backdrop-blur-[2px] p-6 sm:p-8 flex flex-col items-center text-center gap-4">
          <h2 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-[#e2f1ff] to-emerald-300 bg-clip-text text-transparent">
            Ready to Run Live Edge Diagnostics?
          </h2>
          <p className="max-w-xl text-xs sm:text-sm text-zinc-300">
            Jump straight into the live AI Tools console or explore our 50-module Cyber Defense Tools Kit.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 pt-1">
            <EmbeddedRippleAction
              label="Launch AI Tools"
              href="/tools"
              iconName="wrench"
              accent="cyan"
              size="lg"
            />
            <EmbeddedRippleAction
              label="Explore Tools Kit (50)"
              href="/details-toolkit"
              iconName="shield"
              accent="emerald"
              size="lg"
            />
          </div>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
