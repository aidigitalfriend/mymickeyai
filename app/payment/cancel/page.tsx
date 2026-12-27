'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowLeft, Home, RefreshCw, XCircle } from 'lucide-react';
import StandaloneHudShell from '@/app/_components/StandaloneHudShell';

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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
          <Link
            href="/pricing"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-[#042334] hover:border-cyan-300 text-cyan-100 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all"
          >
            <RefreshCw size={14} />
            <span>Return to Pricing</span>
          </Link>

          <Link
            href="/home"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-white/30 text-slate-200 hover:text-white py-3 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all"
          >
            <Home size={14} />
            <span>Back to Home</span>
            <ArrowLeft size={14} className="hidden" />
          </Link>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
