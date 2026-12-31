import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import EmbeddedRippleAction, { type RippleAccent } from '../_components/EmbeddedRippleAction';
import {
  TOOLSKIT_CATALOG,
  type ToolsKitCategory,
} from '@/universal-chat/components/toolskit/toolskitCatalog';
import type { ToolAccent } from '@/universal-chat/components/tools/toolTypes';

export const metadata: Metadata = {
  title: 'Tools Kit (50 Modules) — My Mickey AI',
  description:
    'Complete 50-module real-time Cyber Defense, SOC, AppSec, Cloud, Endpoint, and Compliance suite inside My Mickey AI.',
};

const KIT_CATEGORY_ORDER: ToolsKitCategory[] = [
  'THREAT',
  'SOC',
  'APPSEC',
  'CLOUD',
  'ENDPOINT',
  'COMPLIANCE',
];

const KIT_CATEGORY_META: Record<
  ToolsKitCategory,
  {
    title: string;
    subtitle: string;
    headingClass: string;
    borderClass: string;
    accent: RippleAccent;
  }
> = {
  THREAT: {
    title: 'Threat Intelligence & Fraud Defense',
    subtitle: 'Fraud detection, dark-web exposure, NVD/KEV zero-day tracking, SHA-256 malware inspection, phishing, SAST & PII redaction.',
    headingClass: 'text-rose-300',
    borderClass: 'border-rose-400/25',
    accent: 'rose',
  },
  SOC: {
    title: 'SOC Operations & Incident Response',
    subtitle: 'NIST IR war rooms, log XDR correlation, IAM/JWT audits, AES-256-GCM vault, DNS forensics, STRIDE modeling & CVSS/FAIR risk.',
    headingClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/25',
    accent: 'cyan',
  },
  APPSEC: {
    title: 'Edge & Application Security',
    subtitle: 'WAF OWASP CRS testing, API schema auditing, bot mitigation, edge DDoS checks, Certificate Transparency & SOAR playbooks.',
    headingClass: 'text-purple-300',
    borderClass: 'border-violet-400/25',
    accent: 'violet',
  },
  CLOUD: {
    title: 'Cloud, Zero Trust & Infrastructure',
    subtitle: 'Cloud posture benchmarks, Zero Trust architecture scoring, Kubernetes & container hardening, DNS firewall & VPN inspection.',
    headingClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/25',
    accent: 'emerald',
  },
  ENDPOINT: {
    title: 'Endpoint, IoT, Mobile & Supply Chain',
    subtitle: 'Advanced DLP scanning, IoT firmware/protocol checks, mobile app security, SBOM dependency audits & disaster recovery planning.',
    headingClass: 'text-amber-300',
    borderClass: 'border-amber-400/25',
    accent: 'amber',
  },
  COMPLIANCE: {
    title: 'Privacy & Regulatory Compliance',
    subtitle: 'GDPR, HIPAA, SOC 2 Type II, ISO 27001 readiness assessments, gap checklists, and privacy control auditors.',
    headingClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/25',
    accent: 'cyan',
  },
};

function mapKitAccent(accent: ToolAccent): {
  titleClass: string;
  wireClass: string;
  ripple: RippleAccent;
} {
  switch (accent) {
    case 'emerald':
      return { titleClass: 'text-emerald-300', wireClass: 'from-[#00ff88]/80 to-transparent', ripple: 'emerald' };
    case 'violet':
      return { titleClass: 'text-purple-300', wireClass: 'from-violet-400/80 to-transparent', ripple: 'violet' };
    case 'amber':
      return { titleClass: 'text-amber-300', wireClass: 'from-[#ffaa00]/80 to-transparent', ripple: 'amber' };
    case 'red':
      return { titleClass: 'text-rose-300', wireClass: 'from-rose-400/80 to-transparent', ripple: 'rose' };
    default:
      return { titleClass: 'text-cyan-300', wireClass: 'from-[#00f0ff]/80 to-transparent', ripple: 'cyan' };
  }
}

export default function DetailsToolkitPage() {
  return (
    <StandaloneHudShell
      badge={`TOOLS KIT // ${TOOLSKIT_CATALOG.length} REAL-TIME CYBER DEFENSE & AUDIT MODULES`}
      title="My Mickey AI — Tools Kit"
      subtitle="50 specialized real-time security, SOC, AppSec, cloud, endpoint, and compliance modules — engineered with zero mock data and instant edge execution."
      maxWidthClass="max-w-6xl"
      centerHeader
    >
      <div className="space-y-10">
        {/* Top Launch & Domain Summary Bar */}
        <div className="mx-auto w-full rounded-2xl border border-cyan-400/30 bg-black/20 backdrop-blur-[2px] p-6 flex flex-col items-center justify-center text-center gap-5 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <p className="max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Browse all <strong className="text-cyan-300">{TOOLSKIT_CATALOG.length} modules</strong> across 6 security
            domains below, then launch the live interactive Tools Kit directly inside your workspace.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9">
            <EmbeddedRippleAction
              label="Launch Tools Kit"
              href="/toolkit"
              iconName="shield"
              accent="cyan"
              size="lg"
              trackId="details_toolkit_launch_top"
            />
            <EmbeddedRippleAction
              label="Open App"
              href="/mint"
              iconName="smartphone"
              accent="emerald"
              size="lg"
              trackId="details_toolkit_open_app_top"
            />
          </div>

          {/* Domain Jump Strip */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 pt-3 border-t border-white/10 text-[10.5px] font-bold uppercase tracking-[0.16em]">
            {KIT_CATEGORY_ORDER.map((cat) => {
              const count = TOOLSKIT_CATALOG.filter((m) => m.category === cat).length;
              return (
                <a
                  key={cat}
                  href={`#toolkit-${cat.toLowerCase()}`}
                  className={`${KIT_CATEGORY_META[cat].headingClass} hover:text-white transition-colors`}
                >
                  {cat} ({count})
                </a>
              );
            })}
          </div>
        </div>

        {/* All 6 Categories (#01 -> #50) */}
        {KIT_CATEGORY_ORDER.map((category) => {
          const modules = TOOLSKIT_CATALOG.filter((m) => m.category === category);
          if (modules.length === 0) return null;
          const meta = KIT_CATEGORY_META[category];

          return (
            <section
              key={category}
              id={`toolkit-${category.toLowerCase()}`}
              className="scroll-mt-24 space-y-5"
            >
              <div className="flex flex-col items-center text-center gap-1.5 border-b border-white/10 pb-4">
                <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${meta.headingClass}`}>
                  {category} DOMAIN // {modules.length} MODULES
                </span>
                <h2 className={`text-lg sm:text-2xl font-bold ${meta.headingClass}`}>
                  {meta.title}
                </h2>
                <p className="max-w-2xl text-xs text-zinc-300 leading-relaxed">{meta.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {modules.map((mod) => {
                  const Icon = mod.icon;
                  const tone = mapKitAccent(mod.accent);
                  const idxLabel = `#${String(mod.index).padStart(2, '0')}`;
                  return (
                    <article
                      key={mod.id}
                      className={`relative rounded-2xl bg-black/15 backdrop-blur-[2px] border ${meta.borderClass} overflow-hidden flex flex-col justify-between items-center text-center shadow-[0_12px_36px_rgba(0,0,0,0.4)]`}
                    >
                      <div
                        className={`h-[1px] w-full bg-gradient-to-r ${tone.wireClass}`}
                        aria-hidden="true"
                      />
                      <div className="p-5 flex-1 w-full flex flex-col items-center text-center gap-2.5">
                        <div className="flex items-center justify-center gap-2">
                          <Icon size={15} className={tone.titleClass} />
                          <span className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${tone.titleClass}`}>
                            {idxLabel} · {mod.badgeLabel} · {mod.liveLabel}
                          </span>
                        </div>
                        <h3 className={`text-sm sm:text-base font-bold ${tone.titleClass}`}>
                          {mod.name}
                        </h3>
                        <p className="text-xs text-zinc-300 leading-relaxed">{mod.description}</p>
                      </div>
                      <div className="pb-5 px-5 flex justify-center w-full">
                        <EmbeddedRippleAction
                          label="Open Module"
                          href="/toolkit"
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
        <div className="mx-auto w-full rounded-2xl border border-cyan-400/30 bg-black/20 backdrop-blur-[2px] p-6 sm:p-8 flex flex-col items-center text-center gap-4">
          <h2 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-purple-300 to-emerald-300 bg-clip-text text-transparent">
            Launch All 50 Real-Time Modules Inside Tools Kit
          </h2>
          <p className="max-w-xl text-xs sm:text-sm text-zinc-300">
            Jump straight into the interactive Tools Kit panel inside My Mickey AI with zero setup required.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 pt-1">
            <EmbeddedRippleAction
              label="Launch Tools Kit"
              href="/toolkit"
              iconName="shield"
              accent="cyan"
              size="lg"
            />
            <EmbeddedRippleAction
              label="Explore AI Lab"
              href="/details-lab"
              iconName="flask"
              accent="violet"
              size="lg"
            />
          </div>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
