'use client';

import React from 'react';
import { XCircle } from 'lucide-react';
import StandaloneHudShell from '@/app/_components/StandaloneHudShell';
import EmbeddedRippleAction from '@/app/_components/EmbeddedRippleAction';

export default function PaymentCancelPage() {
  return (
    <StandaloneHudShell
      badge="CHECKOUT CANCELED"
      title="No Charge Was Made"
      subtitle="Your checkout session was canceled before completion. You can return to Pricing anytime to finish subscribing."
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-5">
        <div className="rounded-xl border border-amber-400/35 bg-amber-950/25 backdrop-blur-[2px] p-4 flex items-start gap-3">
          <XCircle size={20} className="text-amber-300 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs">
            <div className="font-bold text-amber-200 uppercase tracking-[0.14em]">
              Checkout Interrupted
            </div>
            <p className="text-slate-300 leading-relaxed">
              Your account remains unchanged and no payment has been processed. Whenever you are
              ready, you can retry checkout or keep browsing My Mickey AI.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-7 pt-2">
          <EmbeddedRippleAction
            label="Return to Pricing"
            href="/pricing"
            iconName="refresh"
            accent="cyan"
            size="lg"
          />
          <EmbeddedRippleAction
            label="Back to Home"
            href="/home"
            iconName="home"
            accent="emerald"
            size="lg"
          />
        </div>
      </div>
    </StandaloneHudShell>
  );
}
