'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, LayoutDashboard, LogIn } from 'lucide-react';
import { useSubscriptions } from '@/contexts/SubscriptionContext';

export default function HomeNavActions({ minimal = false }: { minimal?: boolean }) {
  const { authenticated, loading } = useSubscriptions();

  if (minimal) {
    return (
      <div className="flex items-center shrink-0">
        {!loading && authenticated ? (
          <Link
            href="/dashboard"
            data-track="nav_dashboard"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-emerald-400/65 bg-emerald-500/15 text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-emerald-100 hover:border-emerald-300 hover:bg-emerald-400/25 hover:text-white shadow-[0_0_20px_rgba(16,185,129,0.24)] transition-all"
          >
            <LayoutDashboard className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        ) : (
          <Link
            href="/login"
            data-track="nav_login"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-cyan-400/65 bg-cyan-500/15 text-[11px] sm:text-xs font-bold uppercase tracking-[0.16em] text-cyan-100 hover:border-cyan-300 hover:bg-cyan-400/25 hover:text-white shadow-[0_0_20px_rgba(34,211,238,0.24)] transition-all"
          >
            <LogIn className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
            <span>Login</span>
          </Link>
        )}
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
      {!loading && authenticated ? (
        <Link
          href="/dashboard"
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-400/45 bg-emerald-950/30 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.15em] text-emerald-200 hover:border-emerald-300 hover:text-white transition-all"
        >
          <LayoutDashboard className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dashboard</span>
        </Link>
      ) : (
        <>
          <Link
            href="/login"
            className="hidden sm:inline-flex items-center px-3 py-2 rounded-lg border border-white/15 bg-white/[0.04] text-[10.5px] font-bold uppercase tracking-[0.15em] text-slate-200 hover:border-cyan-400/50 hover:text-cyan-200 transition-all"
          >
            Login
          </Link>
          <Link
            href="/signup"
            className="hidden lg:inline-flex items-center px-3 py-2 rounded-lg border border-emerald-400/40 bg-emerald-950/25 text-[10.5px] font-bold uppercase tracking-[0.15em] text-emerald-200 hover:border-emerald-300 hover:text-white transition-all"
          >
            Sign Up
          </Link>
        </>
      )}

      <Link
        href="/mint"
        data-track="nav_open_app"
        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-cyan-400/50 bg-cyan-950/35 text-[10.5px] sm:text-[11px] font-bold uppercase tracking-[0.16em] text-cyan-200 hover:border-cyan-300 hover:bg-cyan-500/20 hover:text-white shadow-[0_0_18px_rgba(0,240,255,0.16)] transition-all"
      >
        <span>Open App</span>
        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
      </Link>
    </div>
  );
}
