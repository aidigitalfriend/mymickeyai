'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, CheckCircle2, LayoutDashboard, Sparkles } from 'lucide-react';
import StandaloneHudShell from '@/app/_components/StandaloneHudShell';
import { useSubscriptions } from '@/contexts/SubscriptionContext';

export default function PaymentSuccessPage() {
  const { refresh, planName, isSubscribed, status } = useSubscriptions();

  useEffect(() => {
    void refresh(true);
    const timer = window.setTimeout(() => {
      void refresh(true);
    }, 2500);
    return () => window.clearTimeout(timer);
  }, [refresh]);

  return (
    <StandaloneHudShell
      badge="PAYMENT CONFIRMED"
      title="Subscription Activated"
      subtitle="Thank you for subscribing to My Mickey AI. Your account is now syncing with full workspace access."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/25 backdrop-blur-[2px] p-4 flex items-start gap-3">
          <CheckCircle2 size={20} className="text-emerald-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-bold text-emerald-200 uppercase tracking-[0.14em]">
              {isSubscribed ? `${planName} · ${status.toUpperCase()}` : 'Confirming Subscription Status'}
            </div>
            <p className="text-slate-300 leading-relaxed">
              Your full access to AI Chat, Live Voice Calls, 64+ Tools Hub utilities, Unified
              Memory Vault, and AI Lab modules is ready.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Link
            href="/dashboard"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/55 bg-[#031710] hover:border-emerald-300 text-emerald-200 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all"
          >
            <LayoutDashboard size={14} />
            <span>Dashboard</span>
          </Link>

          <Link
            href="/mint"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-gradient-to-r from-[#042334] to-[#062c40] hover:border-cyan-300 text-cyan-100 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.16em] shadow-[0_0_20px_rgba(0,240,255,0.2)] transition-all"
          >
            <Sparkles size={14} className="text-cyan-300" />
            <span>Launch App</span>
            <ArrowRight size={14} />
          </Link>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
