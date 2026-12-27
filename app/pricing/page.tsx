import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  Check,
  Clock,
  Crown,
  Gift,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import HomeNavActions from '../home/HomeNavActions';

export const metadata: Metadata = {
  title: 'Pricing — My Mickey AI',
  description:
    'Start with a 7-Day Free Trial of My Mickey AI, then choose flexible 1-month, 3-month, 6-month, or 1-year plans.',
};

const PLAN_FEATURES = [
  '64+ Agent Tools (OSINT, Recon, Crypto & Data)',
  'Unified Memory Vault across sessions',
  'AI Lab & Media Generation Studio',
  'Full-Duplex Live Voice Calls',
  'Priority Edge Speed & Security',
] as const;

interface PricingPlan {
  slug: string;
  name: string;
  cycleLabel: string;
  priceMonthly: string;
  billedNote: string;
  badge?: string;
  bestValue?: boolean;
  ctaLabel: string;
  wireClass: string;
  badgeClass: string;
  priceClass: string;
  buttonClass: string;
}

const PLANS: PricingPlan[] = [
  {
    slug: '1-month',
    name: '1 Month Plan',
    cycleLabel: 'Monthly Billing',
    priceMonthly: '$19',
    billedNote: 'Billed $19 every month · flexible',
    ctaLabel: 'Choose 1 Month',
    wireClass: 'from-[#00f0ff]/75 via-cyan-400/35 to-transparent',
    badgeClass: 'border-slate-700 bg-[#070d18] text-slate-300',
    priceClass: 'text-[#e2f1ff]',
    buttonClass:
      'border-slate-700/90 bg-[#050b16] hover:border-cyan-400/60 hover:text-cyan-200 text-slate-100',
  },
  {
    slug: '3-months',
    name: '3 Months Plan',
    cycleLabel: 'Quarterly Billing',
    priceMonthly: '$16',
    billedNote: 'Billed $48 every 3 months',
    badge: 'SAVE 15%',
    ctaLabel: 'Choose 3 Months',
    wireClass: 'from-violet-400/80 via-cyan-400/40 to-transparent',
    badgeClass: 'border-violet-400/45 bg-[#120a20] text-violet-300',
    priceClass: 'text-violet-200',
    buttonClass:
      'border-violet-400/45 bg-[#0e081a] hover:border-violet-300 hover:text-white text-violet-100',
  },
  {
    slug: '6-months',
    name: '6 Months Plan',
    cycleLabel: 'Semi-Annual Billing',
    priceMonthly: '$14',
    billedNote: 'Billed $84 every 6 months',
    badge: 'SAVE 26%',
    ctaLabel: 'Choose 6 Months',
    wireClass: 'from-[#00ff88]/80 via-emerald-400/40 to-transparent',
    badgeClass: 'border-emerald-400/45 bg-[#03150d] text-emerald-300',
    priceClass: 'text-emerald-200',
    buttonClass:
      'border-emerald-400/45 bg-[#03150d] hover:border-emerald-300 hover:text-white text-emerald-100',
  },
  {
    slug: '1-year',
    name: '1 Year Plan',
    cycleLabel: 'Annual Billing',
    priceMonthly: '$11',
    billedNote: 'Billed $132 annually · lowest rate',
    badge: 'BEST VALUE · SAVE 42%',
    bestValue: true,
    ctaLabel: 'Choose 1 Year',
    wireClass: 'from-[#00f0ff] via-violet-400 to-[#00ff88]',
    badgeClass: 'border-cyan-400/60 bg-[#031624] text-cyan-200',
    priceClass: 'text-cyan-300',
    buttonClass:
      'border-cyan-400/65 bg-gradient-to-r from-[#042334] via-[#062d42] to-[#042334] hover:border-cyan-300 text-cyan-100 hover:text-white shadow-[0_0_22px_rgba(0,240,255,0.22)]',
  },
];

export default function PricingPage() {
  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
      {/* Background artwork + deep-dark smoked glass scrim */}
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#020408]/82 via-[#040812]/82 to-[#020408]/92 backdrop-blur-[2px]"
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

      {/* Sticky Glass Navbar */}
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/85 bg-[#03060c]/90 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-violet-400/45 to-[#00ff88]/70"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/home" className="flex items-center gap-2.5 group shrink-0">
            <img
              src="/mickey-icon.png"
              alt="My Mickey AI"
              className="h-8 w-8 rounded-full border border-cyan-400/45 shadow-[0_0_14px_rgba(34,211,238,0.25)]"
            />
            <div className="leading-tight">
              <div className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-[#67e8f9] group-hover:text-white transition-colors">
                My Mickey AI
              </div>
              <div className="text-[9px] tracking-[0.22em] uppercase text-slate-400">
                MYMICKEY.AI
              </div>
            </div>
          </Link>

          <nav
            aria-label="Primary Navigation"
            className="hidden md:flex items-center gap-5 text-[11px] uppercase tracking-[0.16em] text-slate-300"
          >
            <Link href="/home" className="hover:text-cyan-300 transition-colors">
              Home
            </Link>
            <Link href="/home#tools" className="hover:text-cyan-300 transition-colors">
              Tools
            </Link>
            <Link href="/home#lab" className="hover:text-cyan-300 transition-colors">
              AI Lab
            </Link>
            <Link href="/pricing" className="text-cyan-300 font-bold">
              Pricing
            </Link>
            <Link href="/privacy" className="hover:text-cyan-300 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-cyan-300 transition-colors">
              Terms
            </Link>
          </nav>

          <HomeNavActions />
        </div>

        {/* Mobile compact nav strip */}
        <nav
          aria-label="Mobile Navigation"
          className="md:hidden border-t border-slate-800/70 bg-[#02050a]/90 px-4 py-2 flex items-center justify-between gap-3 overflow-x-auto text-[10px] uppercase tracking-[0.15em] text-slate-400"
        >
          <Link href="/home" className="hover:text-cyan-300 transition-colors shrink-0">
            Home
          </Link>
          <Link href="/pricing" className="text-cyan-300 font-bold shrink-0">
            Pricing
          </Link>
          <Link href="/login" className="hover:text-cyan-300 transition-colors shrink-0">
            Login
          </Link>
          <Link href="/privacy" className="hover:text-cyan-300 transition-colors shrink-0">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-cyan-300 transition-colors shrink-0">
            Terms
          </Link>
        </nav>
      </header>

      <main className="relative z-10 flex-1 py-12 sm:py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-6xl space-y-10">
          {/* Page Header */}
          <div className="text-center max-w-3xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/35 bg-[#031018]/90 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              <Crown size={12} aria-hidden="true" />
              <span>MEMBERSHIP PLANS · MY MICKEY AI</span>
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-[0.03em] leading-tight text-[#e2f1ff]">
              Flexible Plans Built for{' '}
              <span className="bg-gradient-to-r from-[#67e8f9] via-[#c4b5fd] to-[#6ee7b7] bg-clip-text text-transparent">
                Full Edge Intelligence
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300/90 leading-relaxed max-w-2xl mx-auto">
              Start with full access during your 7-day free trial, then continue on the billing
              cadence that fits your workflow—every plan unlocks the complete My Mickey AI suite.
            </p>
          </div>

          {/* 7-Day Free Trial Featured Banner */}
          <section
            aria-labelledby="trial-heading"
            className="relative rounded-2xl bg-[#040a14]/94 backdrop-blur-xl border border-emerald-400/45 shadow-[0_24px_64px_rgba(0,0,0,0.85),0_0_36px_rgba(0,255,136,0.1)] overflow-hidden"
          >
            <div
              className="h-[2px] w-full bg-gradient-to-r from-[#00ff88] via-[#00f0ff] to-violet-400"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute top-[2px] left-0 h-3.5 w-3.5 border-t border-l border-emerald-300"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute bottom-0 right-0 h-3.5 w-3.5 border-b border-r border-cyan-300"
              aria-hidden="true"
            />

            <div className="p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
              <div className="space-y-3 max-w-2xl">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full border border-emerald-400/45 bg-[#03160e] text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                  <Gift size={12} aria-hidden="true" />
                  <span>INCLUDED FIRST · 7 DAYS FREE</span>
                </div>

                <h2
                  id="trial-heading"
                  className="text-xl sm:text-2xl font-bold tracking-[0.03em] text-[#e2f1ff]"
                >
                  Start with a 7-Day Free Trial
                </h2>

                <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                  Experience unrestricted access to all 64+ Agent Tools, Unified Memory Vault, AI
                  Lab &amp; Media Generation, and Live Voice Calls for 7 full days—then pick any
                  subscription plan below.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-1 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1.5 text-emerald-300">
                    <ShieldCheck size={13} aria-hidden="true" />
                    Full Feature Access
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-cyan-300">
                    <Clock size={13} aria-hidden="true" />
                    7 Full Days
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-violet-300">
                    <Zap size={13} aria-hidden="true" />
                    Instant Activation
                  </span>
                </div>
              </div>

              <div className="w-full lg:w-auto flex flex-col items-stretch lg:items-end gap-2 shrink-0">
                <Link
                  href="/signup?plan=trial"
                  className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-emerald-400/65 bg-gradient-to-r from-[#032417] via-[#052f1e] to-[#032417] hover:border-emerald-300 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-emerald-100 hover:text-white shadow-[0_0_24px_rgba(0,255,136,0.2)] transition-all"
                >
                  <Sparkles size={15} className="text-emerald-300" aria-hidden="true" />
                  <span>Start 7-Day Free Trial</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <span className="text-[10px] text-slate-400 text-center lg:text-right">
                  Online billing checkout is being connected next.
                </span>
              </div>
            </div>
          </section>

          {/* 4 Subscription Plan Cards */}
          <section aria-labelledby="plans-heading" className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                  CHOOSE YOUR BILLING CYCLE
                </div>
                <h2
                  id="plans-heading"
                  className="mt-1 text-xl sm:text-2xl font-bold text-[#e2f1ff]"
                >
                  4 Simple Subscription Plans
                </h2>
              </div>
              <p className="text-[11px] text-slate-400">
                Placeholder preview pricing · automated checkout launching next
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 items-stretch">
              {PLANS.map((plan) => (
                <article
                  key={plan.slug}
                  className={`relative rounded-2xl backdrop-blur-xl overflow-hidden flex flex-col justify-between transition-all ${
                    plan.bestValue
                      ? 'bg-[#040a16]/95 border border-cyan-400/55 shadow-[0_24px_64px_rgba(0,0,0,0.88),0_0_36px_rgba(0,240,255,0.14)]'
                      : 'bg-[#040810]/92 border border-slate-800/90 shadow-[0_20px_54px_rgba(0,0,0,0.75)]'
                  }`}
                >
                  <div
                    className={`${plan.bestValue ? 'h-[2px]' : 'h-[1px]'} w-full bg-gradient-to-r ${plan.wireClass}`}
                    aria-hidden="true"
                  />
                  {plan.bestValue && (
                    <>
                      <span
                        className="pointer-events-none absolute top-[2px] left-0 h-3 w-3 border-t border-l border-cyan-300"
                        aria-hidden="true"
                      />
                      <span
                        className="pointer-events-none absolute top-[2px] right-0 h-3 w-3 border-t border-r border-emerald-300"
                        aria-hidden="true"
                      />
                    </>
                  )}

                  <div className="p-6 flex-1 flex flex-col justify-between gap-6">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-2 min-h-[24px]">
                        <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-slate-400">
                          {plan.cycleLabel}
                        </span>
                        {plan.badge && (
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-[0.14em] ${plan.badgeClass}`}
                          >
                            {plan.badge}
                          </span>
                        )}
                      </div>

                      <div>
                        <h3 className="text-lg font-bold text-[#e2f1ff]">{plan.name}</h3>
                        <div className="mt-2.5 flex items-baseline gap-1">
                          <span className={`text-3xl font-bold ${plan.priceClass}`}>
                            {plan.priceMonthly}
                          </span>
                          <span className="text-xs text-slate-400">/mo</span>
                        </div>
                        <p className="mt-1 text-[11px] text-slate-400">{plan.billedNote}</p>
                      </div>

                      <ul className="space-y-2.5 pt-4 border-t border-slate-800/80">
                        {PLAN_FEATURES.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-start gap-2 text-[11.5px] text-slate-300 leading-snug"
                          >
                            <Check
                              size={13}
                              className="text-emerald-300 shrink-0 mt-0.5"
                              aria-hidden="true"
                            />
                            <span>{feature}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="space-y-2 pt-2">
                      <Link
                        href={`/signup?plan=${plan.slug}`}
                        className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 px-4 text-xs font-bold uppercase tracking-[0.15em] transition-all ${plan.buttonClass}`}
                      >
                        <span>{plan.ctaLabel}</span>
                        <ArrowRight size={13} aria-hidden="true" />
                      </Link>
                      <p className="text-center text-[10px] text-slate-500">
                        Checkout activation coming next
                      </p>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Bottom Account / Return Links */}
          <div className="rounded-2xl border border-slate-800/85 bg-[#040810]/88 backdrop-blur-md p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-[#e2f1ff]">Already have a My Mickey AI account?</div>
              <p className="text-slate-400">
                Sign in to view your dashboard or return to the main overview page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="px-4 py-2 rounded-lg border border-cyan-400/45 bg-[#03131f] text-cyan-200 hover:border-cyan-300 hover:text-white font-bold uppercase tracking-[0.15em] text-[11px] transition-all"
              >
                Login
              </Link>
              <Link
                href="/home"
                className="px-4 py-2 rounded-lg border border-slate-700/90 bg-[#050b16] text-slate-200 hover:border-slate-500 hover:text-white font-bold uppercase tracking-[0.15em] text-[11px] transition-all"
              >
                Back to Home
              </Link>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 border-t border-slate-800/85 bg-[#020408]/94 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-[10.5px] uppercase tracking-[0.15em] text-slate-400">
          <span>&copy; 2026 My Mickey AI — mymickey.ai</span>
          <nav aria-label="Footer Links" className="flex flex-wrap items-center gap-5">
            <Link href="/home" className="hover:text-cyan-300 transition-colors">
              Home
            </Link>
            <Link href="/login" className="hover:text-cyan-300 transition-colors">
              Login
            </Link>
            <Link href="/privacy" className="hover:text-cyan-300 transition-colors">
              Privacy
            </Link>
            <Link href="/terms" className="hover:text-cyan-300 transition-colors">
              Terms
            </Link>
            <Link href="/" className="text-cyan-300 hover:text-white font-semibold transition-colors">
              Open App
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
