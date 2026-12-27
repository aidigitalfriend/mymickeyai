import type { Metadata } from 'next';
import Link from 'next/link';
import { Crown } from 'lucide-react';
import HomeNavActions from '../home/HomeNavActions';
import PricingPlansClient from './PricingPlansClient';

export const metadata: Metadata = {
  title: 'Pricing — My Mickey AI',
  description:
    'Start with a 7-Day Free Trial of My Mickey AI, then choose flexible 1-month ($99), 3-month ($199), 6-month ($249), or 1-year ($299) USD plans.',
};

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
          <Link href="/dashboard" className="hover:text-emerald-300 transition-colors shrink-0">
            Dashboard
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

          <PricingPlansClient />

          {/* Bottom Account / Return Links */}
          <div className="rounded-2xl border border-slate-800/85 bg-[#040810]/88 backdrop-blur-md p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-[#e2f1ff]">Already have a My Mickey AI account?</div>
              <p className="text-slate-400">
                Sign in to manage your subscription or return to the main overview page.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Link
                href="/login?next=/pricing"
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
            <Link href="/dashboard" className="hover:text-emerald-300 transition-colors">
              Dashboard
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
