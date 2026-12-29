'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Check,
  Clock,
  Gift,
  Loader2,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { useSubscriptions } from '@/contexts/SubscriptionContext';
import analytics from '@/lib/analytics';

type PlanKey = '1d' | '1m' | '3m' | '6m' | '1y';

const PLAN_FEATURES = [
  '7-Day Free Trial included',
  'Tools Kit (50 Cyber Defense & Audit Modules)',
  '15 AI Tools + 8 AI Lab Experiments',
  'Unified Memory Vault across sessions',
  'Full-Duplex Live Voice Calls',
  'Priority Edge Speed & Security',
] as const;

interface PricingPlan {
  planKey: PlanKey;
  name: string;
  cycleLabel: string;
  priceDisplay: string;
  unitLabel: string;
  effectiveNote: string;
  badge?: string;
  bestValue?: boolean;
  ctaLabel: string;
  wireClass: string;
  cycleClass: string;
  titleClass: string;
  badgeClass: string;
  priceClass: string;
  buttonClass: string;
}

const PLANS: PricingPlan[] = [
  {
    planKey: '1d',
    name: 'Daily Plan',
    cycleLabel: 'Daily Billing',
    priceDisplay: '$5',
    unitLabel: 'USD / day',
    effectiveNote: 'Pay-as-you-go full access · cancel anytime',
    badge: 'FLEXIBLE DAILY',
    ctaLabel: 'Choose $5/Day',
    wireClass: 'from-[#ffaa00]/80 via-amber-400/40 to-transparent',
    cycleClass: 'text-amber-400/85',
    titleClass: 'text-amber-300 drop-shadow-[0_0_10px_rgba(251,191,36,0.24)]',
    badgeClass: 'border-amber-400/45 bg-amber-950/30 text-amber-300',
    priceClass: 'text-amber-200',
    buttonClass:
      'border-amber-400/45 bg-amber-950/25 hover:border-amber-300 hover:text-white text-amber-100',
  },
  {
    planKey: '1m',
    name: '1 Month Plan',
    cycleLabel: 'Monthly Billing',
    priceDisplay: '$99',
    unitLabel: 'USD / month',
    effectiveNote: '7-day free trial, then $99 every month',
    ctaLabel: 'Choose 1 Month',
    wireClass: 'from-[#00f0ff]/75 via-cyan-400/35 to-transparent',
    cycleClass: 'text-cyan-400/80',
    titleClass: 'text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.24)]',
    badgeClass: 'border-white/15 bg-black/25 text-slate-200',
    priceClass: 'text-cyan-200',
    buttonClass:
      'border-white/15 bg-white/[0.04] hover:border-cyan-400/60 hover:text-cyan-200 text-slate-100',
  },
  {
    planKey: '3m',
    name: '3 Months Plan',
    cycleLabel: 'Quarterly Billing',
    priceDisplay: '$199',
    unitLabel: 'USD / 3 months',
    effectiveNote: '~$66.33/mo · 7-day free trial included',
    badge: 'SAVE 33%',
    ctaLabel: 'Choose 3 Months',
    wireClass: 'from-violet-400/80 via-cyan-400/40 to-transparent',
    cycleClass: 'text-violet-400/80',
    titleClass: 'text-purple-300 drop-shadow-[0_0_10px_rgba(167,139,250,0.24)]',
    badgeClass: 'border-violet-400/45 bg-violet-950/30 text-violet-300',
    priceClass: 'text-purple-200',
    buttonClass:
      'border-violet-400/45 bg-violet-950/25 hover:border-violet-300 hover:text-white text-violet-100',
  },
  {
    planKey: '6m',
    name: '6 Months Plan',
    cycleLabel: 'Semi-Annual Billing',
    priceDisplay: '$249',
    unitLabel: 'USD / 6 months',
    effectiveNote: '~$41.50/mo · 7-day free trial included',
    badge: 'SAVE 58%',
    ctaLabel: 'Choose 6 Months',
    wireClass: 'from-[#00ff88]/80 via-emerald-400/40 to-transparent',
    cycleClass: 'text-emerald-400/80',
    titleClass: 'text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.24)]',
    badgeClass: 'border-emerald-400/45 bg-emerald-950/30 text-emerald-300',
    priceClass: 'text-emerald-200',
    buttonClass:
      'border-emerald-400/45 bg-emerald-950/25 hover:border-emerald-300 hover:text-white text-emerald-100',
  },
  {
    planKey: '1y',
    name: '1 Year Plan',
    cycleLabel: 'Annual Billing',
    priceDisplay: '$299',
    unitLabel: 'USD / year',
    effectiveNote: '~$24.92/mo · 7-day free trial included',
    badge: 'BEST VALUE · SAVE 75%',
    bestValue: true,
    ctaLabel: 'Choose 1 Year',
    wireClass: 'from-[#00f0ff] via-violet-400 to-[#00ff88]',
    cycleClass: 'text-cyan-300/90',
    titleClass: 'bg-gradient-to-r from-cyan-300 via-sky-200 to-emerald-300 bg-clip-text text-transparent',
    badgeClass: 'border-cyan-400/55 bg-cyan-950/35 text-cyan-200',
    priceClass: 'text-cyan-300',
    buttonClass:
      'border-cyan-400/65 bg-cyan-950/40 hover:bg-cyan-500/20 hover:border-cyan-300 text-cyan-100 hover:text-white shadow-[0_0_22px_rgba(0,240,255,0.2)]',
  },
];

export default function PricingPlansClient() {
  const { loading, authenticated, isSubscribed, planName, status, user } = useSubscriptions();
  const [activePlanLoading, setActivePlanLoading] = useState<string | null>(null);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    analytics.trackPlanEvent('all', 'viewed_pricing', {
      metadata: { authenticated, isSubscribed },
    });
  }, []);

  const startCheckout = async (planKey: PlanKey, triggerId: string) => {
    setNotice('');
    const planAmounts: Record<PlanKey, number> = { '1d': 5, '1m': 99, '3m': 199, '6m': 249, '1y': 299 };
    analytics.trackEvent('plan_click', {
      targetId: `pricing_${triggerId}`,
      elementName: triggerId === 'trial' ? 'Start 7-Day Free Trial' : `Choose ${planKey}`,
      pagePath: '/pricing',
      metadata: { planKey, triggerId, amount: planAmounts[planKey], authenticated },
    });
    analytics.trackPlanEvent(planKey, 'selected_plan', {
      amount: planAmounts[planKey],
      currency: 'USD',
      provider: 'stripe',
      metadata: { triggerId, authenticated },
    });
    if (!authenticated) {
      window.location.href = '/login?next=/pricing';
      return;
    }

    setActivePlanLoading(triggerId);
    try {
      const res = await fetch('/api/billing/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ plan: planKey }),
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
        setNotice(data.error || 'Unable to launch checkout right now. Please try again shortly.');
        setActivePlanLoading(null);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice('Unable to reach the billing service right now. Please try again shortly.');
      setActivePlanLoading(null);
    }
  };

  return (
    <div className="space-y-10">
      {/* Active subscription banner if already subscribed */}
      {!loading && isSubscribed && (
        <div className="mx-auto w-full rounded-2xl border border-emerald-400/40 bg-black/20 backdrop-blur-[2px] p-5 flex flex-col items-center justify-center text-center gap-4">
          <div className="space-y-1 text-xs flex flex-col items-center">
            <div className="inline-flex items-center justify-center gap-2 font-bold uppercase tracking-[0.16em] text-emerald-300">
              <ShieldCheck size={14} aria-hidden="true" />
              <span>
                ACTIVE MEMBERSHIP · {status.toUpperCase()}
              </span>
            </div>
            <p className="text-slate-300">
              You are currently subscribed to <span className="font-bold text-[#e2f1ff]">{planName}</span>
              {user?.email ? ` (${user.email})` : ''}.
            </p>
          </div>
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-400/60 bg-[#031c12] hover:border-emerald-300 text-emerald-100 hover:text-white text-[11px] font-bold uppercase tracking-[0.16em] transition-all shrink-0"
          >
            <span>Manage in Dashboard</span>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}

      {notice && (
        <div className="max-w-2xl mx-auto flex items-center justify-center text-center gap-2.5 rounded-xl border border-amber-400/45 bg-amber-950/30 backdrop-blur-[2px] p-3.5 text-xs text-amber-200">
          <AlertCircle size={15} className="shrink-0 text-amber-300" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}

      {/* 7-Day Free Trial Featured Banner */}
      <section
        aria-labelledby="trial-heading"
        className="relative mx-auto w-full rounded-2xl bg-black/15 backdrop-blur-[2px] border border-emerald-400/35 shadow-[0_18px_50px_rgba(0,0,0,0.5),0_0_32px_rgba(0,255,136,0.08)] overflow-hidden"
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

        <div className="p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-6">
          <div className="space-y-3 max-w-2xl flex flex-col items-center">
            <div className="inline-flex items-center justify-center gap-2 px-2.5 py-1 rounded-full border border-emerald-400/45 bg-emerald-950/30 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
              <Gift size={12} aria-hidden="true" />
              <span>INCLUDED ON EVERY PLAN · 7 DAYS FREE</span>
            </div>

            <h2
              id="trial-heading"
              className="text-xl sm:text-2xl font-bold tracking-[0.03em] text-emerald-300 drop-shadow-[0_0_12px_rgba(52,211,153,0.26)]"
            >
              Start with a 7-Day Free Trial
            </h2>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Experience unrestricted access to all 64+ Agent Tools, Unified Memory Vault, AI Lab
              &amp; Media Generation, and Live Voice Calls for 7 full days—then continue seamlessly
              on any plan below.
            </p>

            <div className="flex flex-wrap items-center justify-center gap-4 pt-1 text-[11px] text-slate-400">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <ShieldCheck size={13} aria-hidden="true" />
                Full Feature Access
              </span>
              <span className="inline-flex items-center gap-1.5 text-cyan-300">
                <Clock size={13} aria-hidden="true" />
                7 Full Days Free
              </span>
              <span className="inline-flex items-center gap-1.5 text-violet-300">
                <Zap size={13} aria-hidden="true" />
                Cancel Anytime in Dashboard
              </span>
            </div>
          </div>

          <div className="w-full sm:w-auto flex flex-col items-center justify-center gap-2 shrink-0">
            <button
              type="button"
              data-track="pricing_trial_cta"
              onClick={() => startCheckout('1m', 'trial')}
              disabled={loading || activePlanLoading !== null}
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl border border-emerald-400/65 bg-gradient-to-r from-[#032417] via-[#052f1e] to-[#032417] hover:border-emerald-300 text-xs sm:text-sm font-bold uppercase tracking-[0.16em] text-emerald-100 hover:text-white shadow-[0_0_24px_rgba(0,255,136,0.2)] transition-all disabled:opacity-55"
            >
              {activePlanLoading === 'trial' ? (
                <Loader2 size={15} className="animate-spin text-emerald-300" aria-hidden="true" />
              ) : (
                <Sparkles size={15} className="text-emerald-300" aria-hidden="true" />
              )}
              <span>
                {activePlanLoading === 'trial' ? 'Opening Checkout...' : 'Start 7-Day Free Trial'}
              </span>
              {activePlanLoading !== 'trial' && <ArrowRight size={15} aria-hidden="true" />}
            </button>
            <span className="text-[10px] text-slate-400 text-center">
              {authenticated
                ? `Signed in as ${user?.email}`
                : 'Sign in or create an account to activate your trial'}
            </span>
          </div>
        </div>
      </section>

      {/* 5 Subscription Plan Cards */}
      <section aria-labelledby="plans-heading" className="space-y-5">
        <div className="flex flex-col items-center justify-center text-center gap-2">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
            CHOOSE YOUR BILLING CYCLE
          </div>
          <h2
            id="plans-heading"
            className="mt-1 text-xl sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-purple-300 to-emerald-300 bg-clip-text text-transparent"
          >
            5 Flexible Subscription Plans (USD)
          </h2>
          <p className="text-[11px] text-slate-400">
            From our $5/day Daily Pass to annual savings — full Tools Kit, AI Tools &amp; AI Lab access
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-5 items-stretch justify-items-center">
          {PLANS.map((plan) => {
            const isBusy = activePlanLoading === plan.planKey;
            return (
              <article
                key={plan.planKey}
                className={`relative mx-auto w-full rounded-2xl backdrop-blur-[2px] overflow-hidden flex flex-col justify-between transition-all ${
                  plan.bestValue
                    ? 'bg-white/[0.03] border border-cyan-400/40 shadow-[0_18px_50px_rgba(0,0,0,0.55),0_0_32px_rgba(0,240,255,0.1)]'
                    : 'bg-black/15 border border-white/10 shadow-[0_14px_42px_rgba(0,0,0,0.45)]'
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

                <div className="p-6 flex-1 flex flex-col justify-between items-center text-center gap-6">
                  <div className="w-full space-y-4 flex flex-col items-center">
                    <div className="flex flex-col items-center justify-center gap-1.5 min-h-[42px]">
                      <span className={`text-[10px] font-bold uppercase tracking-[0.16em] ${plan.cycleClass}`}>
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

                    <div className="flex flex-col items-center">
                      <h3 className={`text-lg font-bold ${plan.titleClass}`}>{plan.name}</h3>
                      <div className="mt-2.5 flex items-baseline justify-center gap-1.5">
                        <span className={`text-3xl font-bold ${plan.priceClass}`}>
                          {plan.priceDisplay}
                        </span>
                        <span className="text-xs text-zinc-300/80">{plan.unitLabel}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-zinc-300/80">{plan.effectiveNote}</p>
                    </div>

                    <ul className="w-full space-y-2.5 pt-4 border-t border-white/10 flex flex-col items-center">
                      {PLAN_FEATURES.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-center justify-center gap-2 text-[11.5px] text-slate-300 leading-snug text-center"
                        >
                          <Check
                            size={13}
                            className="text-emerald-300 shrink-0"
                            aria-hidden="true"
                          />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="w-full space-y-2 pt-2">
                    <button
                      type="button"
                      data-track={`pricing_plan_${plan.planKey}`}
                      onClick={() => startCheckout(plan.planKey, plan.planKey)}
                      disabled={loading || activePlanLoading !== null}
                      className={`w-full inline-flex items-center justify-center gap-2 rounded-xl border py-2.5 px-4 text-xs font-bold uppercase tracking-[0.15em] transition-all disabled:opacity-55 ${plan.buttonClass}`}
                    >
                      {isBusy && <Loader2 size={13} className="animate-spin" aria-hidden="true" />}
                      <span>{isBusy ? 'Redirecting...' : plan.ctaLabel}</span>
                      {!isBusy && <ArrowRight size={13} aria-hidden="true" />}
                    </button>
                    <p className="text-center text-[10px] text-slate-500">
                      Starts with 7-day free trial
                    </p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
