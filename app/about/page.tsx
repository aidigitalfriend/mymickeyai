import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Award,
  Check,
  Compass,
  Crown,
  Globe,
  Heart,
  Lightbulb,
  Rocket,
  Shield,
  Sparkles,
  Users,
  Zap,
} from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';

export const metadata: Metadata = {
  title: 'About My Mickey AI — Digital Friend Zone',
  description:
    'Meet the leadership behind My Mickey AI (https://mymickey.ai), operated by Digital Friend Zone — our mission, vision, impact, and core values.',
};

interface LeaderProfile {
  name: string;
  initials: string;
  role: string;
  flag: string;
  countryCode: string;
  bio: string;
  wireClass: string;
  borderClass: string;
  avatarClass: string;
  nameClass: string;
  roleClass: string;
  badgeClass: string;
}

const LEADERSHIP_PROFILES: LeaderProfile[] = [
  {
    name: 'Miss Raschadaphorn Lapa',
    initials: 'RL',
    role: 'Owner / Executive',
    flag: '🇹🇭',
    countryCode: 'TH',
    bio: 'Visionary leader driving the mission and direction of My Mickey AI.',
    wireClass: 'from-[#ffaa00]/85 via-amber-400/45 to-transparent',
    borderClass: 'border-amber-400/30',
    avatarClass: 'border-amber-400/50 bg-amber-950/35 text-amber-200 shadow-[0_0_20px_rgba(251,191,36,0.18)]',
    nameClass: 'text-amber-200',
    roleClass: 'text-amber-300',
    badgeClass: 'border-amber-400/35 bg-amber-950/30 text-amber-200',
  },
  {
    name: 'Prof. Johnny',
    initials: 'PJ',
    role: 'Manager',
    flag: '🇦🇪',
    countryCode: 'UAE',
    bio: 'Operations, strategy, and platform delivery leader.',
    wireClass: 'from-[#00f0ff]/85 via-cyan-400/45 to-transparent',
    borderClass: 'border-cyan-400/30',
    avatarClass: 'border-cyan-400/50 bg-cyan-950/35 text-cyan-200 shadow-[0_0_20px_rgba(34,211,238,0.18)]',
    nameClass: 'text-cyan-200',
    roleClass: 'text-cyan-300',
    badgeClass: 'border-cyan-400/35 bg-cyan-950/30 text-cyan-200',
  },
  {
    name: 'Zane Nicola',
    initials: 'ZN',
    role: 'Developer / Security',
    flag: '🇺🇸',
    countryCode: 'USA',
    bio: 'Platform development, architecture, and security engineering.',
    wireClass: 'from-[#00ff88]/85 via-emerald-400/45 to-transparent',
    borderClass: 'border-emerald-400/30',
    avatarClass: 'border-emerald-400/50 bg-emerald-950/35 text-emerald-200 shadow-[0_0_20px_rgba(52,211,153,0.18)]',
    nameClass: 'text-emerald-200',
    roleClass: 'text-emerald-300',
    badgeClass: 'border-emerald-400/35 bg-emerald-950/30 text-emerald-200',
  },
];

const MISSION_PILLARS = [
  {
    title: 'Modular',
    desc: 'Easily integrated and customized across workflows.',
  },
  {
    title: 'Intuitive',
    desc: 'Seamless user experience across every skill level.',
  },
  {
    title: 'Intelligent',
    desc: 'Advanced frameworks built for real-time reasoning and learning.',
  },
  {
    title: 'Companionable',
    desc: 'Engages with clarity and empathy, not just raw efficiency.',
  },
] as const;

const WHY_PILLARS = [
  {
    title: 'Approachable',
    desc: 'Friendly, responsive, and natural human-first interactions.',
  },
  {
    title: 'Adaptive',
    desc: 'Continuously evolving with your preferences and unified memory.',
  },
  {
    title: 'Secure',
    desc: 'Engineered with edge privacy and strict ethical safeguards.',
  },
  {
    title: 'Scalable',
    desc: 'Enterprise-ready architecture built for global edge performance.',
  },
] as const;

const IMPACT_STATS = [
  {
    value: '50M+',
    label: 'Conversations Processed',
    wireClass: 'from-[#00f0ff]/80 via-cyan-400/40 to-transparent',
    borderClass: 'border-cyan-400/25',
    valueClass: 'text-cyan-300',
  },
  {
    value: '10K+',
    label: 'Active Users',
    wireClass: 'from-violet-400/80 via-purple-400/40 to-transparent',
    borderClass: 'border-violet-400/25',
    valueClass: 'text-purple-300',
  },
  {
    value: '99.9%',
    label: 'Platform Uptime',
    wireClass: 'from-[#00ff88]/80 via-emerald-400/40 to-transparent',
    borderClass: 'border-emerald-400/25',
    valueClass: 'text-emerald-300',
  },
  {
    value: '150+',
    label: 'Countries Served',
    wireClass: 'from-[#ffaa00]/80 via-amber-400/40 to-transparent',
    borderClass: 'border-amber-400/25',
    valueClass: 'text-amber-300',
  },
] as const;

const CORE_VALUES = [
  {
    title: 'Innovation',
    desc: 'Continuously pushing the boundaries of what is possible with human-centric AI technology.',
    Icon: Rocket,
    wireClass: 'from-[#00f0ff]/80 via-cyan-400/40 to-transparent',
    borderClass: 'border-cyan-400/25',
    iconClass: 'border-cyan-400/40 bg-cyan-950/35 text-cyan-300',
    titleClass: 'text-cyan-300',
  },
  {
    title: 'Trust',
    desc: 'Building secure, reliable, and transparent AI solutions you can depend on every day.',
    Icon: Shield,
    wireClass: 'from-violet-400/80 via-purple-400/40 to-transparent',
    borderClass: 'border-violet-400/25',
    iconClass: 'border-violet-400/40 bg-violet-950/35 text-purple-300',
    titleClass: 'text-purple-300',
  },
  {
    title: 'Excellence',
    desc: 'Delivering fast, thoughtful, and dependable experiences that exceed expectations every time.',
    Icon: Award,
    wireClass: 'from-[#00ff88]/80 via-emerald-400/40 to-transparent',
    borderClass: 'border-emerald-400/25',
    iconClass: 'border-emerald-400/40 bg-emerald-950/35 text-emerald-300',
    titleClass: 'text-emerald-300',
  },
] as const;

export default function AboutPage() {
  return (
    <StandaloneHudShell
      badge="ABOUT // MY MICKEY AI · DIGITAL FRIEND ZONE"
      title="About My Mickey AI"
      subtitle="Transforming how people and teams work with emotionally intelligent, human-centric AI — engineered at the edge by Digital Friend Zone."
      maxWidthClass="max-w-6xl"
      centerHeader
    >
      <div className="space-y-12 text-center">
        {/* 1. Hero Section — Leadership Display (EXACTLY 3 Profiles) */}
        <section aria-labelledby="about-leadership-heading" className="space-y-6">
          <div className="mx-auto w-full rounded-2xl border border-white/10 bg-black/20 backdrop-blur-[2px] overflow-hidden shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
            <div
              className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/80"
              aria-hidden="true"
            />
            <div className="p-6 sm:p-8 flex flex-col items-center justify-center text-center space-y-6">
              <div className="max-w-2xl mx-auto flex flex-col items-center space-y-2.5">
                <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full border border-cyan-400/35 bg-cyan-950/30 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  <Users className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LEADERSHIP &amp; CORE TEAM</span>
                </div>
                <h2
                  id="about-leadership-heading"
                  className="text-xl sm:text-3xl font-bold tracking-[0.04em] bg-gradient-to-r from-cyan-300 via-[#e2f1ff] to-emerald-300 bg-clip-text text-transparent"
                >
                  The People Driving My Mickey AI
                </h2>
                <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                  United across Thailand, the UAE, and the USA to craft private, resilient,
                  human-first AI systems that work at global edge speed.
                </p>
              </div>

              {/* Exactly 3 Leadership Cards */}
              <div
                data-about-leadership-grid="true"
                className="w-full grid grid-cols-1 md:grid-cols-3 gap-5 justify-items-center items-stretch"
              >
                {LEADERSHIP_PROFILES.map((leader) => (
                  <article
                    key={leader.name}
                    data-leader-card="true"
                    className={`relative mx-auto w-full rounded-2xl border ${leader.borderClass} bg-black/25 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.45)] flex flex-col items-center justify-between text-center`}
                  >
                    <div
                      className={`h-[1px] w-full bg-gradient-to-r ${leader.wireClass}`}
                      aria-hidden="true"
                    />
                    <div className="p-6 flex-1 w-full flex flex-col items-center justify-start text-center space-y-3.5">
                      <div
                        className={`h-16 w-16 rounded-2xl border flex items-center justify-center text-lg font-bold tracking-[0.12em] ${leader.avatarClass}`}
                        aria-hidden="true"
                      >
                        {leader.initials}
                      </div>

                      <div className="space-y-1 flex flex-col items-center">
                        <h3 className={`text-base sm:text-lg font-bold leading-snug ${leader.nameClass}`}>
                          {leader.name}
                        </h3>
                        <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${leader.roleClass}`}>
                          {leader.role}
                        </p>
                      </div>

                      <div
                        className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-full border text-[10.5px] font-bold tracking-[0.12em] ${leader.badgeClass}`}
                      >
                        <span className="text-sm leading-none" aria-hidden="true">
                          {leader.flag}
                        </span>
                        <span>{leader.countryCode}</span>
                      </div>

                      <p className="text-xs text-zinc-300 leading-relaxed max-w-xs mx-auto">
                        {leader.bio}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* 2. About My Mickey AI / Digital Friend Zone & Grand Pa United™ */}
        <section aria-labelledby="about-initiative-heading" className="space-y-5">
          <div className="mx-auto w-full rounded-2xl border border-cyan-400/25 bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
            <div
              className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-cyan-400/40 to-transparent"
              aria-hidden="true"
            />
            <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
              <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full border border-cyan-400/35 bg-cyan-950/30 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span>DIGITAL FRIEND ZONE // THE INITIATIVE</span>
              </div>
              <h2
                id="about-initiative-heading"
                className="text-xl sm:text-2xl font-bold text-cyan-300"
              >
                Digital Friend Zone &amp; the Grand Pa United&trade; Legacy
              </h2>
              <div className="max-w-3xl mx-auto space-y-3 text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                <p>
                  <strong className="text-white">My Mickey AI</strong> is crafted and operated by{' '}
                  <strong className="text-cyan-200">Digital Friend Zone</strong>, carrying forward
                  the spirit of <strong className="text-white">Grand Pa United&trade;</strong> — a
                  global alliance of innovators spanning Thailand, the UAE, the USA, and beyond,
                  united by a shared mission to build emotionally intelligent, human-centric AI
                  systems that redefine digital companionship and everyday productivity.
                </p>
                <p>
                  Our focus goes beyond isolated utilities: we build intelligent allies designed to
                  support, understand, and evolve with users across cultures and contexts —
                  combining live voice, persistent memory, real-time edge diagnostics, and creative
                  AI studio capabilities inside one cohesive workspace.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Our Mission & Why My Mickey AI? */}
        <section aria-labelledby="about-mission-heading" className="space-y-5">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 justify-items-center items-stretch">
            {/* Our Mission */}
            <article className="mx-auto w-full rounded-2xl border border-violet-400/25 bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.4)] flex flex-col justify-between items-center text-center">
              <div
                className="h-[1px] w-full bg-gradient-to-r from-violet-400/85 via-fuchsia-400/45 to-transparent"
                aria-hidden="true"
              />
              <div className="p-6 sm:p-7 w-full flex-1 flex flex-col items-center text-center space-y-5">
                <div className="h-12 w-12 rounded-2xl border border-violet-400/40 bg-violet-950/35 flex items-center justify-center text-purple-300">
                  <Zap className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h2 id="about-mission-heading" className="text-xl font-bold text-purple-300">
                    Our Mission
                  </h2>
                  <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-md mx-auto">
                    To develop modular, adaptive, and emotionally aware AI agents that enhance
                    human life through intuitive interaction, deep learning, and ethical design.
                  </p>
                </div>

                <ul className="w-full space-y-3 pt-2 border-t border-white/10">
                  {MISSION_PILLARS.map((item) => (
                    <li
                      key={item.title}
                      className="rounded-xl border border-white/10 bg-black/20 p-3 flex flex-col items-center text-center space-y-0.5"
                    >
                      <span className="text-xs font-bold uppercase tracking-[0.14em] text-purple-200">
                        {item.title}
                      </span>
                      <span className="text-[11.5px] text-zinc-300">{item.desc}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-[11.5px] text-purple-200/85 font-semibold pt-2">
                  Bridging the gap between AI and human connection — making technology smarter and
                  more relatable.
                </p>
              </div>
            </article>

            {/* Why My Mickey AI? */}
            <article className="mx-auto w-full rounded-2xl border border-emerald-400/25 bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.4)] flex flex-col justify-between items-center text-center">
              <div
                className="h-[1px] w-full bg-gradient-to-r from-[#00ff88]/85 via-emerald-400/45 to-transparent"
                aria-hidden="true"
              />
              <div className="p-6 sm:p-7 w-full flex-1 flex flex-col items-center text-center space-y-5">
                <div className="h-12 w-12 rounded-2xl border border-emerald-400/40 bg-emerald-950/35 flex items-center justify-center text-emerald-300">
                  <Lightbulb className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="space-y-2">
                  <h2 className="text-xl font-bold text-emerald-300">Why My Mickey AI?</h2>
                  <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-md mx-auto">
                    In a world full of automation, the future belongs to human-aware AI — systems
                    that understand context, nuance, and intent.
                  </p>
                </div>

                <ul className="w-full space-y-3 pt-2 border-t border-white/10">
                  {WHY_PILLARS.map((item) => (
                    <li
                      key={item.title}
                      className="rounded-xl border border-white/10 bg-black/20 p-3 flex flex-col items-center text-center space-y-0.5"
                    >
                      <span className="inline-flex items-center justify-center gap-1.5 text-xs font-bold uppercase tracking-[0.14em] text-emerald-200">
                        <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                        <span>{item.title}</span>
                      </span>
                      <span className="text-[11.5px] text-zinc-300">{item.desc}</span>
                    </li>
                  ))}
                </ul>

                <p className="text-[11.5px] text-emerald-200/85 font-semibold pt-2">
                  Building timeless technology that serves real needs, not just passing trends.
                </p>
              </div>
            </article>
          </div>
        </section>

        {/* 4. Our Vision & Impact Stats */}
        <section aria-labelledby="about-vision-heading" className="space-y-6">
          <div className="mx-auto w-full rounded-2xl border border-cyan-400/25 bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
            <div
              className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/50 to-[#00ff88]/80"
              aria-hidden="true"
            />
            <div className="p-6 sm:p-8 flex flex-col items-center text-center space-y-4">
              <div className="h-12 w-12 rounded-2xl border border-cyan-400/40 bg-cyan-950/35 flex items-center justify-center text-cyan-300">
                <Globe className="h-5 w-5" aria-hidden="true" />
              </div>
              <h2 id="about-vision-heading" className="text-xl sm:text-2xl font-bold text-cyan-300">
                Our Vision &amp; Global Impact
              </h2>
              <p className="text-xs sm:text-[13px] text-zinc-300 leading-relaxed max-w-3xl mx-auto">
                We envision a future where AI and humanity co-create solutions, elevate everyday
                creativity, and improve global well-being. My Mickey AI is designed to be
                accessible, transparent, and built to augment human capabilities rather than
                replace them.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 justify-items-center items-stretch">
            {IMPACT_STATS.map((stat) => (
              <article
                key={stat.label}
                className={`mx-auto w-full rounded-2xl border ${stat.borderClass} bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_10px_30px_rgba(0,0,0,0.38)] flex flex-col items-center justify-center text-center`}
              >
                <div
                  className={`h-[1px] w-full bg-gradient-to-r ${stat.wireClass}`}
                  aria-hidden="true"
                />
                <div className="p-6 flex flex-col items-center justify-center text-center space-y-1.5">
                  <div className={`text-3xl font-bold tracking-[0.04em] ${stat.valueClass}`}>
                    {stat.value}
                  </div>
                  <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-300">
                    {stat.label}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 5. Core Values */}
        <section aria-labelledby="about-values-heading" className="space-y-6">
          <div className="flex flex-col items-center text-center space-y-2">
            <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full border border-violet-400/35 bg-violet-950/30 text-[10px] font-bold uppercase tracking-[0.2em] text-purple-300">
              <Heart className="h-3.5 w-3.5" aria-hidden="true" />
              <span>PRINCIPLES WE BUILD BY</span>
            </div>
            <h2
              id="about-values-heading"
              className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-purple-300 to-emerald-300 bg-clip-text text-transparent"
            >
              Our Core Values
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5 justify-items-center items-stretch">
            {CORE_VALUES.map(({ title, desc, Icon, wireClass, borderClass, iconClass, titleClass }) => (
              <article
                key={title}
                className={`mx-auto w-full rounded-2xl border ${borderClass} bg-black/15 backdrop-blur-[2px] overflow-hidden shadow-[0_12px_36px_rgba(0,0,0,0.4)] flex flex-col items-center justify-between text-center`}
              >
                <div
                  className={`h-[1px] w-full bg-gradient-to-r ${wireClass}`}
                  aria-hidden="true"
                />
                <div className="p-6 flex-1 w-full flex flex-col items-center text-center space-y-3">
                  <div
                    className={`h-12 w-12 rounded-2xl border flex items-center justify-center ${iconClass}`}
                    aria-hidden="true"
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className={`text-base font-bold ${titleClass}`}>{title}</h3>
                  <p className="text-xs text-zinc-300 leading-relaxed">{desc}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        {/* 6. CTA Section */}
        <section aria-labelledby="about-cta-heading">
          <div className="mx-auto w-full rounded-2xl border border-cyan-400/35 bg-black/20 backdrop-blur-[2px] overflow-hidden shadow-[0_18px_50px_rgba(0,0,0,0.5),0_0_28px_rgba(0,240,255,0.08)]">
            <div
              className="h-[2px] w-full bg-gradient-to-r from-[#00f0ff] via-violet-400 to-[#00ff88]"
              aria-hidden="true"
            />
            <div className="p-7 sm:p-9 flex flex-col items-center justify-center text-center space-y-5">
              <div className="inline-flex items-center justify-center gap-2 px-3 py-1 rounded-full border border-emerald-400/35 bg-emerald-950/30 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>READY TO EXPLORE</span>
              </div>
              <h2
                id="about-cta-heading"
                className="text-xl sm:text-3xl font-bold bg-gradient-to-r from-cyan-300 via-[#e2f1ff] to-emerald-300 bg-clip-text text-transparent"
              >
                Experience My Mickey AI Today
              </h2>
              <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed max-w-xl mx-auto">
                Step into our private edge workspace for streaming AI chat, full-duplex live voice,
                64+ live diagnostic tools, and AI Lab studio workflows.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <Link
                  href="/mint"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-cyan-400/65 bg-gradient-to-r from-[#042334] via-[#062d42] to-[#042334] hover:border-cyan-300 text-xs font-bold uppercase tracking-[0.16em] text-cyan-100 hover:text-white shadow-[0_0_22px_rgba(0,240,255,0.2)] transition-all"
                >
                  <Sparkles className="h-4 w-4 text-cyan-300" aria-hidden="true" />
                  <span>Launch My Mickey AI</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
                <Link
                  href="/pricing"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-emerald-400/45 bg-emerald-950/25 hover:border-emerald-300 text-xs font-bold uppercase tracking-[0.16em] text-emerald-100 hover:text-white transition-all"
                >
                  <Crown className="h-4 w-4 text-emerald-300" aria-hidden="true" />
                  <span>View Pricing</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </StandaloneHudShell>
  );
}
