import type { Metadata } from 'next';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import EmbeddedRippleAction, { type RippleAccent } from '../_components/EmbeddedRippleAction';
import {
  LAB_CATALOG,
  type LabAccent,
  type LabCategory,
} from '@/universal-chat/components/lab/labTypes';

export const metadata: Metadata = {
  title: 'AI Lab Experiments — My Mickey AI',
  description:
    'Discover all 8 interactive AI Lab modules inside My Mickey AI: Image Playground, Music Generator, Debate & Battle Arenas, Future Predictor, Dream Interpreter, Emotion Visualizer, and NASA Space Explorer.',
};

const LAB_CATEGORY_ORDER: LabCategory[] = ['CREATIVE', 'ARENA', 'ORACLE', 'MIND', 'SCIENCE'];

const LAB_CATEGORY_META: Record<
  LabCategory,
  {
    title: string;
    subtitle: string;
    headingClass: string;
    borderClass: string;
  }
> = {
  CREATIVE: {
    title: 'Creative Synthesis Studio',
    subtitle: 'Generate high-resolution artwork, visual concepts, and custom AI soundtracks directly inside the HUD.',
    headingClass: 'text-purple-300',
    borderClass: 'border-violet-400/25',
  },
  ARENA: {
    title: 'Multi-Agent Arenas',
    subtitle: 'Watch rival AI minds debate tough questions or clash head-to-head across scored 3-round showdowns.',
    headingClass: 'text-amber-300',
    borderClass: 'border-amber-400/25',
  },
  ORACLE: {
    title: 'Forecasting & Horizon Intel',
    subtitle: 'Structured multi-horizon scenario analysis spanning 6 months to 10 years.',
    headingClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/25',
  },
  MIND: {
    title: 'Mind & Affective Analytics',
    subtitle: 'Symbolic dream analysis and deep emotional pulse mapping with structured insights.',
    headingClass: 'text-emerald-300',
    borderClass: 'border-emerald-400/25',
  },
  SCIENCE: {
    title: 'Live Cosmic & Science Feeds',
    subtitle: 'Real-time astronomy imagery, Near-Earth asteroid tracking, and planetary rover telemetry.',
    headingClass: 'text-cyan-300',
    borderClass: 'border-cyan-400/25',
  },
};

function mapLabAccent(accent: LabAccent): {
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
    case 'pink':
      return { titleClass: 'text-rose-300', wireClass: 'from-rose-400/80 via-fuchsia-400/50 to-transparent', ripple: 'rose' };
    default:
      return { titleClass: 'text-cyan-300', wireClass: 'from-[#00f0ff]/80 to-transparent', ripple: 'cyan' };
  }
}

export default function DetailsLabPage() {
  return (
    <StandaloneHudShell
      badge={`AI LAB STUDIO // ${LAB_CATALOG.length} INTERACTIVE EXPERIMENTS`}
      title="My Mickey AI — AI Lab"
      subtitle="Step beyond standard chat into dedicated creative generators, multi-agent arenas, horizon forecasting, and live cosmic research feeds."
      maxWidthClass="max-w-6xl"
      centerHeader
    >
      <div className="space-y-10">
        {/* Top Launch Banner */}
        <div className="mx-auto w-full rounded-2xl border border-violet-400/30 bg-black/20 backdrop-blur-[2px] p-6 flex flex-col items-center justify-center text-center gap-4 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
          <p className="max-w-2xl text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Every AI Lab experiment runs live inside the obsidian glass HUD — zero static demos,
            instant interactive controls, and real-time D1 telemetry tracking.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9">
            <EmbeddedRippleAction
              label="Enter AI Lab"
              href="/lab"
              iconName="flask"
              accent="violet"
              size="lg"
              trackId="details_lab_launch_top"
            />
            <EmbeddedRippleAction
              label="Open App"
              href="/mint"
              iconName="smartphone"
              accent="cyan"
              size="lg"
              trackId="details_lab_open_app_top"
            />
          </div>
        </div>

        {/* Grouped Lab Experiments */}
        {LAB_CATEGORY_ORDER.map((category) => {
          const items = LAB_CATALOG.filter((l) => l.category === category);
          if (items.length === 0) return null;
          const meta = LAB_CATEGORY_META[category];

          return (
            <section key={category} className="space-y-5">
              <div className="flex flex-col items-center text-center gap-1.5 border-b border-white/10 pb-4">
                <span className={`text-[10px] font-bold uppercase tracking-[0.22em] ${meta.headingClass}`}>
                  {category} // {items.length} {items.length === 1 ? 'EXPERIMENT' : 'EXPERIMENTS'}
                </span>
                <h2 className={`text-lg sm:text-2xl font-bold ${meta.headingClass}`}>
                  {meta.title}
                </h2>
                <p className="max-w-2xl text-xs text-zinc-300 leading-relaxed">{meta.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {items.map((lab) => {
                  const Icon = lab.icon;
                  const tone = mapLabAccent(lab.accent);
                  return (
                    <article
                      key={lab.id}
                      className={`relative rounded-2xl bg-black/15 backdrop-blur-[2px] border ${meta.borderClass} overflow-hidden flex flex-col justify-between items-center text-center shadow-[0_12px_36px_rgba(0,0,0,0.4)]`}
                    >
                      <div
                        className={`h-[1px] w-full bg-gradient-to-r ${tone.wireClass}`}
                        aria-hidden="true"
                      />
                      <div className="p-6 flex-1 w-full flex flex-col items-center text-center gap-3">
                        <div className="flex items-center justify-center gap-2">
                          <Icon size={17} className={tone.titleClass} />
                          <span className={`text-[9.5px] font-bold uppercase tracking-[0.18em] ${tone.titleClass}`}>
                            {lab.category} · LIVE API
                          </span>
                        </div>
                        <h3 className={`text-base sm:text-lg font-bold ${tone.titleClass}`}>
                          {lab.name}
                        </h3>
                        <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-md">
                          {lab.teaser}
                        </p>
                      </div>
                      <div className="pb-6 px-6 flex justify-center w-full">
                        <EmbeddedRippleAction
                          label="Launch Experiment"
                          href="/lab"
                          iconName="flask"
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
          <h2 className="text-lg sm:text-2xl font-bold bg-gradient-to-r from-purple-300 via-[#e2f1ff] to-cyan-300 bg-clip-text text-transparent">
            Start Experimenting Inside AI Lab
          </h2>
          <p className="max-w-xl text-xs sm:text-sm text-zinc-300">
            Open the live AI Lab studio now or browse our diagnostic AI Tools and 50-module Tools Kit.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 pt-1">
            <EmbeddedRippleAction
              label="Enter AI Lab"
              href="/lab"
              iconName="flask"
              accent="violet"
              size="lg"
            />
            <EmbeddedRippleAction
              label="Explore AI Tools"
              href="/details-tools"
              iconName="wrench"
              accent="cyan"
              size="lg"
            />
          </div>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
