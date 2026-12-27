'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CreditCard,
  Crown,
  FlaskConical,
  Loader2,
  LogOut,
  MessageSquare,
  ShieldCheck,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { clearUserMeCache, useSubscriptions } from '@/contexts/SubscriptionContext';

function formatPeriodDate(iso: string | null): string {
  if (!iso) return 'Not scheduled';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Not scheduled';
    return d.toLocaleDateString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  } catch {
    return 'Not scheduled';
  }
}

function getStatusBadgeStyle(status: string): { label: string; className: string } {
  switch (status) {
    case 'active':
      return {
        label: 'ACTIVE',
        className: 'border-emerald-400/50 bg-[#03160e] text-emerald-300',
      };
    case 'trialing':
      return {
        label: 'TRIALING',
        className: 'border-cyan-400/50 bg-[#03131f] text-cyan-300',
      };
    case 'past_due':
      return {
        label: 'PAST DUE',
        className: 'border-amber-400/50 bg-[#170f03] text-amber-300',
      };
    case 'canceled':
      return {
        label: 'CANCELED',
        className: 'border-rose-400/50 bg-[#17060a] text-rose-300',
      };
    default:
      return {
        label: 'FREE / INACTIVE',
        className: 'border-slate-700 bg-[#070c16] text-slate-300',
      };
  }
}

export default function DashboardPage() {
  const {
    loading,
    authenticated,
    user,
    isSubscribed,
    planName,
    status,
    currentPeriodEnd,
    hasBillingPortal,
    refresh,
  } = useSubscriptions();

  const [portalLoading, setPortalLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  const handleOpenPortal = async () => {
    setNotice('');
    setPortalLoading(true);
    try {
      const res = await fetch('/api/billing/portal', {
        method: 'POST',
        credentials: 'include',
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setNotice(data.error || 'Billing setup pending. Please try again shortly.');
        setPortalLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice('Unable to reach the billing portal right now.');
      setPortalLoading(false);
    }
  };

  const handleSignOut = async () => {
    setLogoutLoading(true);
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
      clearUserMeCache();
      await refresh(true);
      window.location.href = '/home';
    } catch {
      setLogoutLoading(false);
    }
  };

  const statusBadge = getStatusBadgeStyle(status);
  const initials = (user?.name || user?.email || 'M')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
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
      <header className="sticky top-0 z-50 w-full border-b border-slate-800/85 bg-[#03060c]/90 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.55)]">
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
                USER DASHBOARD
              </div>
            </div>
          </Link>

          <nav className="flex items-center gap-3 sm:gap-5 text-[10.5px] uppercase tracking-[0.16em] text-slate-300">
            <Link href="/home" className="hover:text-cyan-300 transition-colors">
              Home
            </Link>
            <Link href="/pricing" className="hover:text-cyan-300 transition-colors">
              Pricing
            </Link>
            <Link
              href="/"
              className="px-3 py-1.5 rounded-lg border border-cyan-400/45 bg-[#031018]/90 text-cyan-200 hover:border-cyan-300 hover:text-white transition-colors"
            >
              Open App
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 py-10 sm:py-14 px-4 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-6">
          {loading ? (
            <div className="rounded-2xl bg-[#040810]/92 border border-slate-800/90 p-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-400">
              <Loader2 size={22} className="animate-spin text-cyan-300" />
              <span>Loading your My Mickey AI account...</span>
            </div>
          ) : !authenticated || !user ? (
            <div className="max-w-lg mx-auto relative rounded-2xl bg-[#040810]/94 backdrop-blur-xl border border-slate-800/90 shadow-[0_24px_64px_rgba(0,0,0,0.85)] overflow-hidden">
              <div
                className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/75"
                aria-hidden="true"
              />
              <div className="p-7 sm:p-8 space-y-5 text-center">
                <div className="mx-auto h-12 w-12 rounded-2xl border border-cyan-400/40 bg-[#03121c] flex items-center justify-center text-cyan-300">
                  <UserIcon size={22} />
                </div>
                <div className="space-y-2">
                  <h1 className="text-xl sm:text-2xl font-bold text-[#e2f1ff]">
                    Sign In to View Your Dashboard
                  </h1>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Manage your My Mickey AI profile, check real-time subscription status, and
                    launch your workspace tools from one command center.
                  </p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <Link
                    href="/login?next=/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-[#042334] hover:border-cyan-300 text-cyan-100 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all"
                  >
                    <span>Sign In</span>
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    href="/signup?next=/dashboard"
                    className="inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-[#031710] hover:border-emerald-300 text-emerald-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all"
                  >
                    <span>Create Account</span>
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <>
              {/* Top Greeting & Sign Out */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                    <ShieldCheck size={13} />
                    <span>ACCOUNT COMMAND CENTER</span>
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-[0.03em] text-[#e2f1ff]">
                    Welcome back, <span className="text-cyan-300">{user.name}</span>
                  </h1>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={logoutLoading}
                  className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-xl border border-slate-700/90 bg-[#050a14]/90 hover:border-rose-400/55 hover:text-rose-300 text-slate-300 text-[11px] font-bold uppercase tracking-[0.16em] transition-all disabled:opacity-50"
                >
                  {logoutLoading ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <LogOut size={13} />
                  )}
                  <span>Sign Out</span>
                </button>
              </div>

              {notice && (
                <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/45 bg-[#150e03]/92 p-3.5 text-xs text-amber-200">
                  <AlertCircle size={15} className="shrink-0 mt-0.5 text-amber-300" />
                  <span>{notice}</span>
                </div>
              )}

              {/* Profile + Subscription Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* User Profile Card */}
                <section className="relative rounded-2xl bg-[#040810]/92 backdrop-blur-xl border border-slate-800/90 shadow-[0_20px_54px_rgba(0,0,0,0.75)] overflow-hidden">
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-cyan-400/40 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="p-6 space-y-5">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                        USER PROFILE
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full border border-slate-700 bg-[#060b14] text-[9.5px] uppercase tracking-[0.16em] text-slate-300">
                        {user.role}
                      </span>
                    </div>

                    <div className="flex items-center gap-4">
                      <div className="h-14 w-14 rounded-2xl border border-cyan-400/45 bg-[#03131f] flex items-center justify-center text-lg font-bold text-cyan-200 shadow-[0_0_20px_rgba(0,240,255,0.16)]">
                        {initials}
                      </div>
                      <div className="min-w-0">
                        <div className="text-base sm:text-lg font-bold text-[#e2f1ff] truncate">
                          {user.name}
                        </div>
                        <div className="text-xs text-slate-400 truncate">{user.email}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3 pt-3 border-t border-slate-800/80 text-xs">
                      <div className="rounded-xl border border-slate-800/80 bg-[#02050b]/90 p-3">
                        <div className="text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
                          Workspace Access
                        </div>
                        <div className="mt-1 font-bold text-emerald-300">
                          {isSubscribed ? 'Full Execution' : 'Browse Preview'}
                        </div>
                      </div>
                      <div className="rounded-xl border border-slate-800/80 bg-[#02050b]/90 p-3">
                        <div className="text-[9.5px] uppercase tracking-[0.16em] text-slate-500">
                          Memory Sync
                        </div>
                        <div className="mt-1 font-bold text-cyan-300">Enabled</div>
                      </div>
                    </div>
                  </div>
                </section>

                {/* Subscription & Billing Card */}
                <section className="relative rounded-2xl bg-[#040810]/92 backdrop-blur-xl border border-slate-800/90 shadow-[0_20px_54px_rgba(0,0,0,0.75)] overflow-hidden">
                  <div
                    className="h-[1px] w-full bg-gradient-to-r from-[#00ff88]/80 via-violet-400/50 to-transparent"
                    aria-hidden="true"
                  />
                  <div className="p-6 space-y-5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                        <Crown size={12} />
                        <span>SUBSCRIPTION STATUS</span>
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[9.5px] font-bold uppercase tracking-[0.16em] ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                    </div>

                    <div className="space-y-3">
                      <div>
                        <div className="text-[10px] uppercase tracking-[0.16em] text-slate-500">
                          Active Plan
                        </div>
                        <div className="mt-0.5 text-lg font-bold text-[#e2f1ff]">
                          {isSubscribed ? planName : 'Free Explorer'}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-300">
                        <Calendar size={14} className="text-violet-300 shrink-0" />
                        <span className="text-slate-400">
                          {status === 'canceled' ? 'Access Ends:' : 'Billing Renewal:'}
                        </span>
                        <span className="font-semibold text-[#e2f1ff]">
                          {formatPeriodDate(currentPeriodEnd)}
                        </span>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800/80 flex flex-col sm:flex-row gap-3">
                      {hasBillingPortal ? (
                        <button
                          type="button"
                          onClick={handleOpenPortal}
                          disabled={portalLoading}
                          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/55 bg-[#03131f] hover:border-cyan-300 text-cyan-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.16em] transition-all disabled:opacity-55"
                        >
                          {portalLoading ? (
                            <Loader2 size={14} className="animate-spin" />
                          ) : (
                            <CreditCard size={14} />
                          )}
                          <span>Manage Billing</span>
                        </button>
                      ) : null}

                      {!isSubscribed && (
                        <Link
                          href="/pricing"
                          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-gradient-to-r from-[#032014] to-[#04291b] hover:border-emerald-300 text-emerald-100 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.16em] shadow-[0_0_18px_rgba(0,255,136,0.16)] transition-all"
                        >
                          <Crown size={14} className="text-emerald-300" />
                          <span>Upgrade Plan</span>
                          <ArrowRight size={14} />
                        </Link>
                      )}
                    </div>
                  </div>
                </section>
              </div>

              {/* Quick Launch Workspace Section */}
              <section className="relative rounded-2xl bg-[#040810]/92 backdrop-blur-xl border border-slate-800/90 shadow-[0_20px_54px_rgba(0,0,0,0.75)] overflow-hidden">
                <div
                  className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-violet-400/55 to-[#00ff88]/75"
                  aria-hidden="true"
                />
                <div className="p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-slate-400">
                      QUICK LAUNCH
                    </span>
                    <span className="text-[10px] text-slate-500">
                      Jump straight into any module
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Link
                      href="/"
                      className="group rounded-xl border border-cyan-400/35 bg-[#03101a]/85 hover:border-cyan-300 p-4 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg border border-cyan-400/40 bg-cyan-950/40 flex items-center justify-center text-cyan-300">
                          <MessageSquare size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2f1ff]">
                            Open Chat App
                          </div>
                          <div className="text-[10.5px] text-slate-400">Chat, Voice &amp; Memory</div>
                        </div>
                      </div>
                      <ArrowRight
                        size={15}
                        className="text-cyan-300 group-hover:translate-x-0.5 transition-transform"
                      />
                    </Link>

                    <Link
                      href="/?panel=tools"
                      className="group rounded-xl border border-emerald-400/35 bg-[#03140c]/85 hover:border-emerald-300 p-4 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg border border-emerald-400/40 bg-emerald-950/40 flex items-center justify-center text-emerald-300">
                          <Wrench size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2f1ff]">
                            Tools Hub
                          </div>
                          <div className="text-[10.5px] text-slate-400">OSINT, Recon &amp; Intel</div>
                        </div>
                      </div>
                      <ArrowRight
                        size={15}
                        className="text-emerald-300 group-hover:translate-x-0.5 transition-transform"
                      />
                    </Link>

                    <Link
                      href="/?panel=lab"
                      className="group rounded-xl border border-violet-400/35 bg-[#10091c]/85 hover:border-violet-300 p-4 flex items-center justify-between gap-3 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="h-10 w-10 rounded-lg border border-violet-400/40 bg-violet-950/40 flex items-center justify-center text-violet-300">
                          <FlaskConical size={18} />
                        </div>
                        <div>
                          <div className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2f1ff]">
                            AI Lab
                          </div>
                          <div className="text-[10.5px] text-slate-400">Image, Space &amp; Arenas</div>
                        </div>
                      </div>
                      <ArrowRight
                        size={15}
                        className="text-violet-300 group-hover:translate-x-0.5 transition-transform"
                      />
                    </Link>
                  </div>
                </div>
              </section>
            </>
          )}
        </div>
      </main>

      <footer className="relative z-10 border-t border-slate-800/80 bg-[#020408]/92 py-5 px-4 text-center text-[10px] uppercase tracking-[0.15em] text-slate-500">
        <span>&copy; 2026 My Mickey AI — mymickey.ai · </span>
        <Link href="/home" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Home
        </Link>
        <span> · </span>
        <Link href="/pricing" className="text-slate-400 hover:text-cyan-300 transition-colors">
          Pricing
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
