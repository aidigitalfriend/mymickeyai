'use client';

import React, { useEffect } from 'react';
import { CheckCircle2 } from 'lucide-react';
import StandaloneHudShell from '@/app/_components/StandaloneHudShell';
import EmbeddedRippleAction from '@/app/_components/EmbeddedRippleAction';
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

        <div className="flex flex-wrap items-center justify-center gap-7 pt-2">
          <EmbeddedRippleAction
            label="Dashboard"
            href="/dashboard"
            iconName="dashboard"
            accent="emerald"
            size="lg"
          />
          <EmbeddedRippleAction
            label="Launch App"
            href="/mint"
            iconName="sparkles"
            accent="cyan"
            size="lg"
          />
        </div>
      </div>
    </StandaloneHudShell>
  );
}
