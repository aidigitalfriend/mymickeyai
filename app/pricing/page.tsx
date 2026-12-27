'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Cpu,
  Crown,
  Loader2,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useSubscriptions } from '@/contexts/SubscriptionContext';

const FREE_FEATURES = [
  'Browse the full obsidian HUD workspace',
  'Explore all Tools Hub panels & categories',
  'Preview AI Lab studio modules & personas',
  'Public access to documentation & legal portals',
];

const PRO_FEATURES = [
  'Unlimited AI chat with smooth HUD streaming & personas',
  'Full-duplex Live Voice Calls with male & female voice selector',
  'Persistent Unified Memory Vault synced across sessions',
  'All 64+ live edge tools: OSINT, WHOIS, Threat Hash & Port Intel',
  'Full AI Lab access: Image Generation, Space Feeds & Arenas',
  'Cancel or manage billing anytime from your Dashboard',
];

export default function PricingPage() {
  const { loading, authenticated, isSubscribed, planName, status, user } = useSubscriptions();
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState('');

  const handleSubscribe = async () => {
    setNotice('');
    if (!authenticated) {
      window.location.href = '/login?next=/pricing';
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ planName: 'Mickey AI Pro' }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        url?: string;
        error?: string;
        code?: string;
      };
      if (res.status === 401 || data.code === 'AUTH_REQUIRED') {
        window.location.href = '/login?next=/pricing';
        return;
      }
      if (!res.ok || !data.url) {
        setNotice(data.error || 'Billing setup pending. Please try again shortly.');
        setSubmitting(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice('Unable to reach the billing service right now. Please try again shortly.');
      setSubmitting(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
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

      {/* Sticky Header */}
      <header className="sticky top-0 z-30 w-full border-b border-slate-800/85 bg-[#03060c]/88 backdrop-blur-xl">
        <div
          className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-violet-400/45 to-[#00ff88]/70"
          aria-hidden="true"
        />
        <div className="mx-auto max-w-6xl px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <Link href="/home" className="flex items-center gap-2.5 group">
            <img
              src="/mickey-icon.png"
              alt="My Mickey AI"
              className="h-8 w-8 rounded-full border border-cyan-400/45 shadow-[0_0_12px_rgba(34,211,238,0.22)]"
            />
            <div className="leading-tight">
              <div className="text-xs sm:text-sm font-bold tracking-[0.2em] uppercase text-[#67e8f9] group-hover:text-white transition-colors">
                My Mickey AI
              </div>
              <div className="text-[9px] tracking-[0.22em] uppercase text-slate-400">
                PRICING // ACCESS
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5 text-[10.5px] uppercase tracking-[0.16em] text-slate-300">
            <Link href="/home" className="hover:text-cyan-300 transition-colors">
              Home
            </Link>
            {authenticated ? (
              <Link href="/dashboard" className="text-emerald-300 hover:text-white transition-colors font-semibold">
                Dashboard
              </Link>
            ) : (
              <Link href="/login?next=/pricing" className="hover:text-cyan-300 transition-colors">
                Login
              </Link>
            )}
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg border border-cyan-400/45 bg-[#031018]/90 text-cyan-200 hover:border-cyan-300 hover:text-white transition-colors"
            >
              Open App
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 py-12 sm:py-16 px-4 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-10">
          {/* Heading */}
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/35 bg-[#031018]/90 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
              <Crown size={12} />
              <span>SUBSCRIPTION PLANS</span>
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-[0.04em] text-[#e2f1ff]">
              Simple, Transparent Access to{' '}
              <span className="bg-gradient-to-r from-[#67e8f9] via-[#c4b5fd] to-[#6ee7b7] bg-clip-text text-transparent">
                My Mickey AI
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
              Browse the interface freely anytime. Upgrade to My Mickey AI Pro for full chat,
              live voice calls, all 64+ edge tools, and AI Lab execution.
            </p>
          </div>

          {notice && (
            <div className="max-w-2xl mx-auto flex items-start gap-2.5 rounded-xl border border-amber-400/45 bg-[#150e03]/92 p-3.5 text-xs text-amber-200">
              <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-300" />
              <span>{notice}</span>
            </div>
          )}

          {/* Two Plan Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            {/* Free Browse Tier */}
            <div className="relative rounded-2xl bg-[#040810]/90 backdrop-blur-xl border border-slate-800/90 shadow-[0_20px_54px_rgba(0,0,0,0.75)] overflow-hidden flex flex-col">
              <div
                className="h-[1px] w-full bg-gradient-to-r from-slate-600/80 via-slate-500/40 to-transparent"
                aria-hidden="true"
              />
              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-slate-700 bg-[#070c16] text-[9.5px] font-bold uppercase tracking-[0.18em] text-slate-300">
                      <Cpu size={11} />
                      <span>EXPLORER</span>
                    </span>
                    <span className="text-[10px] uppercase tracking-[0.18em] text-slate-500">
                      BROWSE ONLY
                    </span>
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-[#e2f1ff]">Free Preview</h2>
                    <div className="mt-2 flex items-baseline gap-1.5">
                      <span className="text-3xl font-bold text-slate-200">$0</span>
                      <span className="text-xs text-slate-500">/ forever</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-400 leading-relaxed">
                      Explore the HUD workspace, Tools Hub layout, and AI Lab studio before subscribing.
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-slate-800/80">
                    {FREE_FEATURES.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs text-slate-300">
                        <Check size={14} className="text-slate-400 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href="/"
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-slate-700/90 bg-[#050b16] hover:border-cyan-400/50 hover:text-cyan-200 text-slate-200 py-3 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all"
                >
                  <span>Browse Workspace</span>
                  <ArrowRight size={14} />
                </Link>
              </div>
            </div>

            {/* Pro Tier */}
            <div className="relative rounded-2xl bg-[#040914]/95 backdrop-blur-xl border border-cyan-400/45 shadow-[0_24px_68px_rgba(0,0,0,0.85),0_0_40px_rgba(0,240,255,0.12)] overflow-hidden flex flex-col">
              <div
                className="h-[2px] w-full bg-gradient-to-r from-[#00f0ff] via-violet-400 to-[#00ff88]"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute top-[2px] left-0 h-3.5 w-3.5 border-t border-l border-cyan-300"
                aria-hidden="true"
              />
              <span
                className="pointer-events-none absolute top-[2px] right-0 h-3.5 w-3.5 border-t border-r border-emerald-300"
                aria-hidden="true"
              />

              <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between gap-6">
                <div className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-cyan-400/45 bg-[#03131f] text-[9.5px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                      <Sparkles size={11} />
                      <span>FULL ACCESS</span>
                    </span>
                    {isSubscribed ? (
                      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border border-emerald-400/45 bg-[#03160e] text-[9.5px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                        <ShieldCheck size={11} />
                        <span>{status.toUpperCase()}</span>
                      </span>
                    ) : (
                      <span className="text-[10px] uppercase tracking-[0.18em] text-emerald-300 font-bold">
                        RECOMMENDED
                      </span>
                    )}
                  </div>

                  <div>
                    <h2 className="text-xl font-bold text-[#e2f1ff]">My Mickey AI Pro</h2>
                    <div className="mt-2 flex items-baseline gap-2">
                      <span className="text-3xl font-bold text-cyan-300">Pro Plan</span>
                      <span className="text-xs text-slate-400">· Monthly Subscription</span>
                    </div>
                    <p className="mt-2 text-xs text-slate-300/90 leading-relaxed">
                      Full execution across AI chat, real-time voice calls, all 64+ live edge tools,
                      Unified Memory Vault, and AI Lab modules.
                    </p>
                  </div>

                  <ul className="space-y-2.5 pt-3 border-t border-slate-800/80">
                    {PRO_FEATURES.map((item) => (
                      <li key={item} className="flex items-start gap-2.5 text-xs text-[#dbeafe]">
                        <Check size={14} className="text-emerald-300 shrink-0 mt-0.5" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {isSubscribed ? (
                  <div className="space-y-2.5">
                    <div className="rounded-xl border border-emerald-400/35 bg-[#03140c]/85 px-3.5 py-2.5 text-[11px] text-emerald-200">
                      Active plan: <span className="font-bold">{planName}</span> ({user?.email})
                    </div>
                    <Link
                      href="/dashboard"
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-[#031810] hover:border-emerald-300 text-emerald-200 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all"
                    >
                      <span>Manage in Dashboard</span>
                      <ArrowRight size={14} />
                    </Link>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    <button
                      type="button"
                      onClick={handleSubscribe}
                      disabled={submitting || loading}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/65 bg-gradient-to-r from-[#042334] via-[#062d42] to-[#042334] hover:border-cyan-300 text-cyan-100 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.18em] shadow-[0_0_24px_rgba(0,240,255,0.22)] transition-all disabled:opacity-55"
                    >
                      {submitting ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} className="text-cyan-300" />
                      )}
                      <span>
                        {submitting
                          ? 'Preparing Checkout...'
                          : authenticated
                            ? 'Subscribe Now'
                            : 'Sign In & Subscribe'}
                      </span>
                      {!submitting && <ArrowRight size={14} />}
                    </button>
                    <p className="text-center text-[10.5px] text-slate-400">
                      {authenticated
                        ? `Signed in as ${user?.email}`
                        : 'No account yet? You can sign in or register right before checkout.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#020408]/92 py-5 px-4 text-center text-[10px] uppercase tracking-[0.15em] text-slate-500">
        <span>&copy; 2026 My Mickey AI — mymickey.ai · </span>
        <Link href="/home" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Home
        </Link>
        <span> · </span>
        <Link href="/dashboard" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Dashboard
        </Link>
        <span> · </span>
        <Link href="/privacy" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Privacy
        </Link>
        <span> · </span>
        <Link href="/terms" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Terms
        </Link>
      </footer>
    </div>
  );
}
