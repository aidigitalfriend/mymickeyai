'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertCircle,
  ArrowRight,
  BarChart3,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  FileText,
  FlaskConical,
  KeyRound,
  Laptop,
  Layers,
  Loader2,
  Lock,
  LogOut,
  MessageSquare,
  Mic,
  RefreshCw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  User as UserIcon,
  Wrench,
} from 'lucide-react';
import { clearUserMeCache, useSubscriptions } from '@/contexts/SubscriptionContext';
import DashboardAnalyticsSection from '@/components/DashboardAnalyticsSection';

type DashboardTab = 'overview' | 'billing' | 'security' | 'sessions';

interface ActiveSessionItem {
  id: string;
  deviceLabel: string;
  ipAddress: string;
  country: string;
  userAgent: string;
  createdAt: string;
  lastActiveAt: string;
  expiresAt: string;
  isCurrent: boolean;
}

interface SecurityLogItem {
  id: string;
  eventType: string;
  ipAddress: string;
  country: string;
  device: string;
  details: string;
  createdAt: string;
}

interface InvoiceItem {
  id: string;
  number: string;
  createdAt: string | null;
  amountPaid: number;
  amountDue: number;
  currency: string;
  status: string;
  hostedUrl: string | null;
  pdfUrl: string | null;
}

interface UsageBucket {
  chat: number;
  tool: number;
  toolskit?: number;
  aiTools?: number;
  lab: number;
  voice: number;
  total: number;
}

interface UsageData {
  totals: UsageBucket;
  last7Days: UsageBucket;
  last30Days: UsageBucket;
  dailySeries: Array<{
    date: string;
    chat: number;
    tool: number;
    toolskit?: number;
    aiTools?: number;
    lab: number;
    voice: number;
    total: number;
  }>;
  recent: Array<{ category: string; actionName: string; createdAt: string }>;
}

function formatDate(iso: string | null): string {
  if (!iso) return 'Not scheduled';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return 'Not scheduled';
    return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return 'Not scheduled';
  }
}

function formatDateTime(iso: string | null): string {
  if (!iso) return '—';
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString(undefined, {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

function getStatusBadgeStyle(status: string): { label: string; className: string } {
  switch (status) {
    case 'active':
      return { label: 'ACTIVE', className: 'border-emerald-400/50 bg-[#03160e] text-emerald-300' };
    case 'trialing':
      return { label: '7-DAY TRIAL', className: 'border-cyan-400/50 bg-[#03131f] text-cyan-300' };
    case 'past_due':
      return { label: 'PAST DUE', className: 'border-amber-400/50 bg-[#170f03] text-amber-300' };
    case 'canceled':
      return { label: 'CANCELED', className: 'border-rose-400/50 bg-[#17060a] text-rose-300' };
    default:
      return { label: 'FREE / INACTIVE', className: 'border-slate-700 bg-[#070c16] text-slate-300' };
  }
}

function getEventBadgeStyle(eventType: string): { label: string; className: string } {
  switch (eventType) {
    case 'login_success':
      return { label: 'LOGIN', className: 'border-emerald-400/40 bg-[#03140c] text-emerald-300' };
    case 'login_failed':
      return { label: 'FAILED LOGIN', className: 'border-rose-400/50 bg-[#19060a] text-rose-300' };
    case 'logout':
      return { label: 'SIGN OUT', className: 'border-slate-700 bg-[#080d17] text-slate-300' };
    case 'logout_all':
      return { label: 'LOGOUT ALL', className: 'border-amber-400/45 bg-[#160f03] text-amber-300' };
    case 'password_changed':
      return { label: 'PASSWORD CHANGED', className: 'border-cyan-400/45 bg-[#03131f] text-cyan-300' };
    case '2fa_enabled':
      return { label: '2FA ENABLED', className: 'border-emerald-400/45 bg-[#03150e] text-emerald-300' };
    case '2fa_disabled':
      return { label: '2FA DISABLED', className: 'border-amber-400/45 bg-[#170f03] text-amber-300' };
    case '2fa_backup_used':
      return { label: 'BACKUP CODE', className: 'border-violet-400/45 bg-[#12091f] text-violet-300' };
    case 'plan_changed':
      return { label: 'PLAN UPDATED', className: 'border-cyan-400/45 bg-[#03131f] text-cyan-300' };
    default:
      return { label: eventType.toUpperCase(), className: 'border-slate-700 bg-[#070c16] text-slate-300' };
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
    twoFactorEnabled,
    backupCodesRemaining,
    refresh,
  } = useSubscriptions();

  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [notice, setNotice] = useState<{ type: 'info' | 'error' | 'success'; text: string } | null>(null);
  const [portalLoading, setPortalLoading] = useState(false);
  const [logoutLoading, setLogoutLoading] = useState(false);

  // Usage Analytics
  const [usage, setUsage] = useState<UsageData | null>(null);
  const [usageLoading, setUsageLoading] = useState(false);

  // Invoices
  const [invoices, setInvoices] = useState<InvoiceItem[]>([]);
  const [invoicesLoading, setInvoicesLoading] = useState(false);

  // Active Sessions & Security Logs
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [securityLogs, setSecurityLogs] = useState<SecurityLogItem[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);
  const [revokingAll, setRevokingAll] = useState(false);

  // 2FA Setup / Management
  const [twoFaSetup, setTwoFaSetup] = useState<{
    secret: string;
    otpauthUrl: string;
    qrDataUrl: string;
  } | null>(null);
  const [twoFaLoading, setTwoFaLoading] = useState(false);
  const [verifyCode, setVerifyCode] = useState('');
  const [disableCode, setDisableCode] = useState('');
  const [regenCode, setRegenCode] = useState('');
  const [freshBackupCodes, setFreshBackupCodes] = useState<string[] | null>(null);
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  const loadUsage = useCallback(async () => {
    setUsageLoading(true);
    try {
      const res = await fetch('/api/user/usage', { credentials: 'include', cache: 'no-store' });
      if (res.ok) {
        setUsage((await res.json()) as UsageData);
      }
    } finally {
      setUsageLoading(false);
    }
  }, []);

  const loadInvoices = useCallback(async () => {
    setInvoicesLoading(true);
    try {
      const res = await fetch('/api/user/invoices', { credentials: 'include', cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as { invoices?: InvoiceItem[] };
        setInvoices(Array.isArray(data.invoices) ? data.invoices : []);
      }
    } finally {
      setInvoicesLoading(false);
    }
  }, []);

  const loadSessionsAndLogs = useCallback(async () => {
    setSessionsLoading(true);
    try {
      const [sRes, lRes] = await Promise.all([
        fetch('/api/user/sessions', { credentials: 'include', cache: 'no-store' }),
        fetch('/api/user/security-logs', { credentials: 'include', cache: 'no-store' }),
      ]);
      if (sRes.ok) {
        const sd = (await sRes.json()) as { sessions?: ActiveSessionItem[] };
        setSessions(Array.isArray(sd.sessions) ? sd.sessions : []);
      }
      if (lRes.ok) {
        const ld = (await lRes.json()) as { logs?: SecurityLogItem[] };
        setSecurityLogs(Array.isArray(ld.logs) ? ld.logs : []);
      }
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh(true);
  }, [refresh]);

  useEffect(() => {
    if (!authenticated) return;
    if (activeTab === 'overview') void loadUsage();
    if (activeTab === 'billing') void loadInvoices();
    if (activeTab === 'sessions') void loadSessionsAndLogs();
  }, [authenticated, activeTab, loadUsage, loadInvoices, loadSessionsAndLogs]);

  const handleOpenPortal = async () => {
    setNotice(null);
    setPortalLoading(true);
    try {
      const res = await fetch('/api/billing/portal', { method: 'POST', credentials: 'include' });
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        setNotice({ type: 'error', text: data.error || 'Billing portal is unavailable until you subscribe.' });
        setPortalLoading(false);
        return;
      }
      window.location.href = data.url;
    } catch {
      setNotice({ type: 'error', text: 'Unable to reach the billing portal right now.' });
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

  const handleStart2faSetup = async () => {
    setNotice(null);
    setTwoFaLoading(true);
    try {
      const res = await fetch('/api/auth/2fa/setup', { method: 'POST', credentials: 'include' });
      const data = (await res.json().catch(() => ({}))) as {
        enabled?: boolean;
        secret?: string;
        otpauthUrl?: string;
        qrDataUrl?: string;
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Unable to start 2FA setup.' });
        return;
      }
      if (data.enabled) {
        await refresh(true);
        setNotice({ type: 'info', text: 'Two-factor authentication is already active.' });
        return;
      }
      if (data.secret && data.qrDataUrl && data.otpauthUrl) {
        setTwoFaSetup({ secret: data.secret, otpauthUrl: data.otpauthUrl, qrDataUrl: data.qrDataUrl });
      }
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleEnable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setTwoFaLoading(true);
    try {
      const res = await fetch('/api/auth/2fa/enable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: verifyCode.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        backupCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Invalid 6-digit code.' });
        return;
      }
      setTwoFaSetup(null);
      setVerifyCode('');
      setFreshBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : null);
      clearUserMeCache();
      await refresh(true);
      setNotice({
        type: 'success',
        text: 'Two-factor authentication is now enabled. Save your one-time backup codes below right away.',
      });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleDisable2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setTwoFaLoading(true);
    try {
      const res = await fetch('/api/auth/2fa/disable', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: disableCode.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Invalid verification code.' });
        return;
      }
      setDisableCode('');
      setFreshBackupCodes(null);
      clearUserMeCache();
      await refresh(true);
      setNotice({ type: 'info', text: 'Two-factor authentication has been disabled.' });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleRegenerateCodes = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    setTwoFaLoading(true);
    try {
      const res = await fetch('/api/auth/2fa/backup-codes/regenerate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ code: regenCode.trim() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        backupCodes?: string[];
        error?: string;
      };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Invalid 6-digit code.' });
        return;
      }
      setRegenCode('');
      setFreshBackupCodes(Array.isArray(data.backupCodes) ? data.backupCodes : null);
      clearUserMeCache();
      await refresh(true);
      setNotice({
        type: 'success',
        text: '10 fresh backup recovery codes generated. Previous backup codes have been invalidated.',
      });
    } finally {
      setTwoFaLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setNotice(null);
    setRevokingId(sessionId);
    try {
      const res = await fetch('/api/user/sessions/revoke', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ sessionId }),
      });
      const data = (await res.json().catch(() => ({}))) as { revokedCurrent?: boolean; error?: string };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Unable to sign out session.' });
        return;
      }
      if (data.revokedCurrent) {
        clearUserMeCache();
        window.location.href = '/login';
        return;
      }
      setNotice({ type: 'success', text: 'Device session revoked cleanly.' });
      await loadSessionsAndLogs();
    } finally {
      setRevokingId(null);
    }
  };

  const handleRevokeAll = async (includeCurrent: boolean) => {
    setNotice(null);
    setRevokingAll(true);
    try {
      const res = await fetch('/api/user/sessions/revoke-all', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ includeCurrent }),
      });
      const data = (await res.json().catch(() => ({}))) as { signedOutCurrent?: boolean; error?: string };
      if (!res.ok) {
        setNotice({ type: 'error', text: data.error || 'Unable to log out devices.' });
        return;
      }
      if (data.signedOutCurrent) {
        clearUserMeCache();
        window.location.href = '/login';
        return;
      }
      setNotice({ type: 'success', text: 'All other active device sessions have been signed out.' });
      await loadSessionsAndLogs();
    } finally {
      setRevokingAll(false);
    }
  };

  const copyText = (value: string, which: 'secret' | 'codes') => {
    navigator.clipboard?.writeText(value).catch(() => {});
    if (which === 'secret') {
      setCopiedSecret(true);
      window.setTimeout(() => setCopiedSecret(false), 1800);
    } else {
      setCopiedCodes(true);
      window.setTimeout(() => setCopiedCodes(false), 1800);
    }
  };

  const downloadBackupCodes = (codes: string[]) => {
    const content = [
      'My Mickey AI — Two-Factor Backup Recovery Codes',
      `Account: ${user?.email || ''}`,
      `Generated: ${new Date().toISOString()}`,
      '',
      'Each code can be used once if you lose access to your authenticator app:',
      ...codes.map((c, idx) => `${String(idx + 1).padStart(2, '0')}. ${c}`),
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mymickeyai-backup-codes.txt';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const statusBadge = getStatusBadgeStyle(status);
  const initials = (user?.name || user?.email || 'M')
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const maxDailyTotal = Math.max(1, ...(usage?.dailySeries || []).map((d) => d.total));

  const tabs: Array<{ id: DashboardTab; label: string; icon: React.ComponentType<{ size?: number }> }> = [
    { id: 'overview', label: 'Overview & Usage', icon: BarChart3 },
    { id: 'billing', label: 'Billing & Invoices', icon: CreditCard },
    { id: 'security', label: 'Security & 2FA', icon: Shield },
    { id: 'sessions', label: 'Devices & Logs', icon: Laptop },
  ];

  return (
    <div className="relative min-h-screen w-full overflow-x-clip bg-[#020408] text-[#e2f1ff] font-mono flex flex-col">
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-cover bg-center bg-no-repeat"
        style={{ backgroundImage: "url('/839288080575578381.jpg')" }}
        aria-hidden="true"
      />
      <div
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-b from-[#020408]/58 via-[#040812]/54 to-[#020408]/68"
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
      <header className="sticky top-0 z-50 w-full border-b border-white/10 bg-black/40 backdrop-blur-md shadow-[0_8px_32px_rgba(0,0,0,0.45)]">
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
              href="/mint"
              className="px-3 py-1.5 rounded-lg border border-cyan-400/45 bg-cyan-950/30 text-cyan-200 hover:border-cyan-300 hover:text-white transition-colors"
            >
              Open App
            </Link>
          </nav>
        </div>
      </header>

      <main className="relative z-10 flex-1 flex flex-col w-full px-0 py-0">
        <div
          data-hud-fullbleed="true"
          className="relative w-full flex-1 rounded-none border-x-0 border-y border-white/10 bg-black/25 backdrop-blur-[3px] shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]"
        >
          <div className="mx-auto w-full max-w-6xl px-6 md:px-12 py-8 sm:py-12 space-y-6">
          {loading ? (
            <div className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-12 flex flex-col items-center justify-center gap-3 text-xs text-slate-300">
              <Loader2 size={22} className="animate-spin text-cyan-300" />
              <span>Loading your My Mickey AI account...</span>
            </div>
          ) : !authenticated || !user ? (
            <div className="max-w-lg mx-auto relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 shadow-[0_18px_50px_rgba(0,0,0,0.55)] overflow-hidden">
              <div
                className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/75"
                aria-hidden="true"
              />
              <div className="p-7 sm:p-8 space-y-5 text-center">
                <div className="mx-auto h-12 w-12 rounded-2xl border border-cyan-400/40 bg-[#03121c] flex items-center justify-center text-cyan-300">
                  <UserIcon size={22} />
                </div>
                <div className="space-y-2">
                  <h1 className="text-xl sm:text-2xl font-bold bg-gradient-to-r from-cyan-300 via-sky-200 to-purple-300 bg-clip-text text-transparent">
                    Sign In to View Your Dashboard
                  </h1>
                  <p className="text-xs text-zinc-300 leading-relaxed">
                    Manage your profile, invoices, usage analytics, active devices, and two-factor
                    authentication from one private command center.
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
                <div className="flex items-center gap-3.5">
                  <div className="h-12 w-12 rounded-2xl border border-cyan-400/45 bg-[#03131f] flex items-center justify-center text-base font-bold text-cyan-200 shadow-[0_0_20px_rgba(0,240,255,0.16)] shrink-0">
                    {initials}
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="text-xl sm:text-2xl font-bold tracking-[0.03em] text-cyan-300 drop-shadow-[0_0_10px_rgba(34,211,238,0.22)] truncate">
                        {user.name}
                      </h1>
                      <span
                        className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-[0.15em] ${statusBadge.className}`}
                      >
                        {statusBadge.label}
                      </span>
                      {twoFactorEnabled && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full border border-emerald-400/45 bg-[#03160e] text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                          <ShieldCheck size={10} />
                          2FA ON
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-400 truncate">{user.email}</div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={logoutLoading}
                  className="inline-flex items-center gap-2 self-start sm:self-auto px-4 py-2 rounded-xl border border-white/15 bg-white/[0.04] hover:border-rose-400/55 hover:text-rose-300 text-slate-200 text-[11px] font-bold uppercase tracking-[0.16em] transition-all disabled:opacity-50"
                >
                  {logoutLoading ? <Loader2 size={13} className="animate-spin" /> : <LogOut size={13} />}
                  <span>Sign Out</span>
                </button>
              </div>

              {/* Smoked-Glass Tab Bar */}
              <div
                role="tablist"
                aria-label="Dashboard Sections"
                className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-white/10"
              >
                {tabs.map((tab) => {
                  const Icon = tab.icon;
                  const isActive = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        setActiveTab(tab.id);
                        setNotice(null);
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl border-b-2 text-[11px] font-bold uppercase tracking-[0.15em] transition-all shrink-0 ${
                        isActive
                          ? 'border-cyan-400 bg-white/[0.06] text-cyan-200'
                          : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
                      }`}
                    >
                      <Icon size={14} />
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {notice && (
                <div
                  className={`flex items-start gap-2.5 rounded-xl border backdrop-blur-[2px] p-3.5 text-xs ${
                    notice.type === 'error'
                      ? 'border-rose-500/45 bg-rose-950/30 text-rose-200'
                      : notice.type === 'success'
                        ? 'border-emerald-400/45 bg-emerald-950/25 text-emerald-200'
                        : 'border-cyan-400/45 bg-cyan-950/25 text-cyan-200'
                  }`}
                >
                  {notice.type === 'success' ? (
                    <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-emerald-300" />
                  ) : (
                    <AlertCircle size={15} className="shrink-0 mt-0.5" />
                  )}
                  <span>{notice.text}</span>
                </div>
              )}

              {/* TAB 1: OVERVIEW & USAGE ANALYTICS */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Summary Metrics */}
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
                    <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 overflow-hidden">
                      <div className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#00f0ff]/80 to-transparent" />
                      <div className="flex items-center justify-between text-cyan-300">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Chats</span>
                        <MessageSquare size={15} />
                      </div>
                      <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#e2f1ff] tabular-nums">
                        {usage?.totals.chat ?? 0}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {usage?.last7Days.chat ?? 0} last 7d · {usage?.last30Days.chat ?? 0} last 30d
                      </div>
                    </div>

                    <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 overflow-hidden">
                      <div className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-sky-400/85 to-transparent" />
                      <div className="flex items-center justify-between text-sky-300">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Tools Kit</span>
                        <Layers size={15} />
                      </div>
                      <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#e2f1ff] tabular-nums">
                        {usage?.totals.toolskit ?? 0}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        50 modules · {usage?.last7Days.toolskit ?? 0} last 7d
                      </div>
                    </div>

                    <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 overflow-hidden">
                      <div className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#00ff88]/80 to-transparent" />
                      <div className="flex items-center justify-between text-emerald-300">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">AI Tools</span>
                        <Wrench size={15} />
                      </div>
                      <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#e2f1ff] tabular-nums">
                        {usage?.totals.aiTools ?? usage?.totals.tool ?? 0}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        15 diagnostics · {usage?.last7Days.aiTools ?? usage?.last7Days.tool ?? 0} last 7d
                      </div>
                    </div>

                    <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 overflow-hidden">
                      <div className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-violet-400/80 to-transparent" />
                      <div className="flex items-center justify-between text-violet-300">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">AI Lab</span>
                        <FlaskConical size={15} />
                      </div>
                      <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#e2f1ff] tabular-nums">
                        {usage?.totals.lab ?? 0}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        8 experiments · {usage?.last7Days.lab ?? 0} last 7d
                      </div>
                    </div>

                    <div className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 overflow-hidden col-span-2 sm:col-span-1">
                      <div className="h-[1px] w-full absolute top-0 left-0 bg-gradient-to-r from-[#ffaa00]/80 to-transparent" />
                      <div className="flex items-center justify-between text-amber-300">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em]">Voice</span>
                        <Mic size={15} />
                      </div>
                      <div className="mt-2 text-2xl sm:text-3xl font-bold text-[#e2f1ff] tabular-nums">
                        {usage?.totals.voice ?? 0}
                      </div>
                      <div className="mt-1 text-[10px] text-slate-400">
                        {usage?.last7Days.voice ?? 0} last 7d · {usage?.last30Days.voice ?? 0} last 30d
                      </div>
                    </div>
                  </div>

                  {/* 7-Day Activity Trend + Account Summary */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                    <section className="lg:col-span-2 rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-6 space-y-5">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                          <Activity size={13} />
                          <span>7-DAY ACTIVITY TREND</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => void loadUsage()}
                          className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-cyan-300 transition-colors"
                        >
                          <RefreshCw size={11} className={usageLoading ? 'animate-spin' : ''} />
                          Refresh
                        </button>
                      </div>

                      <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4">
                        {(usage?.dailySeries || []).map((day) => {
                          const pct = Math.max(6, Math.round((day.total / maxDailyTotal) * 100));
                          return (
                            <div key={day.date} className="flex flex-col items-center gap-1.5 h-full justify-end">
                              <span className="text-[10px] text-cyan-300 font-bold">{day.total}</span>
                              <div className="w-full max-w-[36px] flex-1 flex items-end bg-white/[0.03] rounded-md overflow-hidden border border-white/10">
                                <div
                                  className="w-full bg-gradient-to-t from-cyan-500/80 via-violet-400/75 to-emerald-400/80 rounded-t-sm transition-all"
                                  style={{ height: `${day.total > 0 ? pct : 4}%` }}
                                />
                              </div>
                              <span className="text-[9px] text-slate-500">{day.date.slice(5)}</span>
                            </div>
                          );
                        })}
                        {!usage && (
                          <div className="col-span-7 text-center text-xs text-slate-500 py-8">
                            {usageLoading ? 'Loading usage telemetry...' : 'No usage recorded yet.'}
                          </div>
                        )}
                      </div>
                    </section>

                    <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-6 space-y-4 flex flex-col justify-between">
                      <div className="space-y-3">
                        <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                          ACCOUNT STATUS
                        </div>
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <span className="text-slate-400">Plan</span>
                            <span className="font-bold text-[#e2f1ff]">
                              {isSubscribed ? planName : 'Free Explorer'}
                            </span>
                          </div>
                          <div className="flex items-center justify-between border-b border-white/10 pb-2">
                            <span className="text-slate-400">Renewal</span>
                            <span className="text-slate-200">{formatDate(currentPeriodEnd)}</span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-400">2FA Security</span>
                            <span className={twoFactorEnabled ? 'text-emerald-300 font-bold' : 'text-amber-300'}>
                              {twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-1 gap-2 pt-2">
                        <Link
                          href="/mint"
                          className="inline-flex items-center justify-between px-3.5 py-2.5 rounded-xl border border-cyan-400/45 bg-[#03131f] hover:border-cyan-300 text-xs font-bold text-cyan-200 hover:text-white transition-all"
                        >
                          <span>Open Chat App</span>
                          <ArrowRight size={14} />
                        </Link>
                        <Link
                          href="/mint?panel=toolskit"
                          className="inline-flex items-center justify-between px-3.5 py-2 rounded-xl border border-sky-400/40 bg-[#041422] hover:border-sky-300 text-[11px] font-bold text-sky-200 hover:text-white transition-all"
                        >
                          <span className="inline-flex items-center gap-1.5">
                            <Layers size={12} />
                            Tools Kit (50 Modules)
                          </span>
                          <ArrowRight size={12} />
                        </Link>
                        <div className="grid grid-cols-2 gap-2">
                          <Link
                            href="/mint?panel=tools"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-emerald-400/35 bg-[#03140c] hover:border-emerald-300 text-[11px] font-bold text-emerald-200 transition-all"
                          >
                            <Wrench size={12} />
                            AI Tools
                          </Link>
                          <Link
                            href="/mint?panel=lab"
                            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-violet-400/35 bg-[#10091c] hover:border-violet-300 text-[11px] font-bold text-violet-200 transition-all"
                          >
                            <FlaskConical size={12} />
                            AI Lab
                          </Link>
                        </div>
                      </div>
                    </section>
                  </div>
                </div>
              )}

              {/* TAB 2: SUBSCRIPTION & INVOICES */}
              {activeTab === 'billing' && (
                <div className="space-y-6">
                  <section className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 overflow-hidden">
                    <div className="h-[1px] w-full bg-gradient-to-r from-[#00ff88]/80 via-[#00f0ff]/60 to-violet-400/60" />
                    <div className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
                      <div className="space-y-2">
                        <div className="flex items-center gap-2">
                          <Crown size={14} className="text-emerald-300" />
                          <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-300">
                            ACTIVE MEMBERSHIP
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-[0.14em] ${statusBadge.className}`}
                          >
                            {statusBadge.label}
                          </span>
                        </div>
                        <h2 className="text-xl font-bold text-emerald-300 drop-shadow-[0_0_10px_rgba(52,211,153,0.24)]">
                          {isSubscribed ? planName : 'Free Explorer'}
                        </h2>
                        <div className="flex items-center gap-2 text-xs text-slate-400">
                          <Calendar size={13} className="text-violet-300" />
                          <span>
                            {status === 'canceled' ? 'Access Ends:' : 'Next Renewal / Trial End:'}{' '}
                            <strong className="text-slate-200">{formatDate(currentPeriodEnd)}</strong>
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href="/pricing"
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-400/55 bg-[#031910] hover:border-emerald-300 text-xs font-bold uppercase tracking-[0.15em] text-emerald-100 hover:text-white transition-all"
                        >
                          <Crown size={14} />
                          <span>{isSubscribed ? 'Switch Plan' : 'Upgrade Plan'}</span>
                        </Link>

                        <button
                          type="button"
                          onClick={handleOpenPortal}
                          disabled={portalLoading || !hasBillingPortal}
                          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-400/50 bg-[#03131f] hover:border-cyan-300 text-xs font-bold uppercase tracking-[0.15em] text-cyan-200 hover:text-white transition-all disabled:opacity-45"
                        >
                          {portalLoading ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                          <span>Manage Payment Method</span>
                        </button>
                      </div>
                    </div>
                  </section>

                  {/* Available Plans & Included Suite Strip */}
                  <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 p-5 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-amber-300">
                        AVAILABLE PLANS &amp; INCLUDED WORKSPACE SUITE
                      </span>
                      <Link href="/pricing" className="text-[10px] font-bold uppercase tracking-[0.16em] text-cyan-300 hover:text-white">
                        Compare All Plans →
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 text-center">
                      {[
                        { label: 'Daily Pass', price: '$5 / day', tone: 'border-amber-400/35 text-amber-300' },
                        { label: '1 Month', price: '$99 / mo', tone: 'border-cyan-400/30 text-cyan-300' },
                        { label: '3 Months', price: '$199 / 3m', tone: 'border-violet-400/30 text-purple-300' },
                        { label: '6 Months', price: '$249 / 6m', tone: 'border-emerald-400/30 text-emerald-300' },
                        { label: '1 Year', price: '$299 / yr', tone: 'border-cyan-400/45 text-cyan-200' },
                      ].map((p) => (
                        <Link
                          key={p.label}
                          href="/pricing"
                          className={`rounded-xl border bg-black/25 px-3 py-2.5 hover:bg-white/[0.04] transition-all ${p.tone}`}
                        >
                          <div className="text-[9.5px] uppercase tracking-[0.14em] text-slate-400">{p.label}</div>
                          <div className="text-xs font-bold mt-0.5 tabular-nums">{p.price}</div>
                        </Link>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 pt-1 text-[10px] text-slate-300">
                      <span className="px-2 py-0.5 rounded-md border border-sky-400/30 bg-sky-950/25 text-sky-200">
                        Tools Kit · 50 Modules
                      </span>
                      <span className="px-2 py-0.5 rounded-md border border-emerald-400/30 bg-emerald-950/25 text-emerald-200">
                        AI Tools · 15 Diagnostics
                      </span>
                      <span className="px-2 py-0.5 rounded-md border border-violet-400/30 bg-violet-950/25 text-violet-200">
                        AI Lab · 8 Experiments
                      </span>
                      <span className="px-2 py-0.5 rounded-md border border-amber-400/30 bg-amber-950/25 text-amber-200">
                        Live Voice &amp; Memory Vault
                      </span>
                    </div>
                  </section>

                  {/* Invoices Table */}
                  <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                        <FileText size={14} />
                        <span>INVOICES &amp; BILLING HISTORY</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadInvoices()}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-cyan-300"
                      >
                        <RefreshCw size={11} className={invoicesLoading ? 'animate-spin' : ''} />
                        Refresh
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-slate-300 bg-black/25">
                            <th className="px-6 py-3">Date</th>
                            <th className="px-6 py-3">Invoice</th>
                            <th className="px-6 py-3">Amount</th>
                            <th className="px-6 py-3">Status</th>
                            <th className="px-6 py-3 text-right">Receipt / PDF</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {invoicesLoading ? (
                            <tr>
                              <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                                <Loader2 size={16} className="animate-spin inline mr-2 text-cyan-300" />
                                Loading invoices...
                              </td>
                            </tr>
                          ) : invoices.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-6 py-8 text-center text-slate-400">
                                No invoices yet. Subscribe to a plan on{' '}
                                <Link href="/pricing" className="text-cyan-300 hover:underline">
                                  /pricing
                                </Link>{' '}
                                to start your 7-day free trial.
                              </td>
                            </tr>
                          ) : (
                            invoices.map((inv) => (
                              <tr key={inv.id} className="hover:bg-white/[0.03]">
                                <td className="px-6 py-3.5 text-slate-300">{formatDate(inv.createdAt)}</td>
                                <td className="px-6 py-3.5 font-semibold text-[#e2f1ff]">{inv.number}</td>
                                <td className="px-6 py-3.5 text-cyan-300 font-bold">
                                  ${(inv.amountPaid || inv.amountDue).toFixed(2)} {inv.currency}
                                </td>
                                <td className="px-6 py-3.5">
                                  <span className="px-2 py-0.5 rounded-full border border-slate-700 bg-[#070d18] text-[10px] uppercase text-emerald-300">
                                    {inv.status}
                                  </span>
                                </td>
                                <td className="px-6 py-3.5 text-right space-x-3">
                                  {inv.hostedUrl && (
                                    <a
                                      href={inv.hostedUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-cyan-300 hover:text-white"
                                    >
                                      <span>View</span>
                                      <ExternalLink size={11} />
                                    </a>
                                  )}
                                  {inv.pdfUrl && (
                                    <a
                                      href={inv.pdfUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="inline-flex items-center gap-1 text-emerald-300 hover:text-white"
                                    >
                                      <Download size={11} />
                                      <span>PDF</span>
                                    </a>
                                  )}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* TAB 3: SECURITY & 2FA */}
              {activeTab === 'security' && (
                <div className="space-y-6">
                  {/* 2FA Status & Setup Card */}
                  <section className="relative rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 overflow-hidden">
                    <div className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/80 via-violet-400/55 to-[#00ff88]/80" />
                    <div className="p-6 space-y-6">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <Shield size={15} className="text-cyan-300" />
                            <span className="text-[10.5px] font-bold uppercase tracking-[0.2em] text-cyan-300">
                              TWO-FACTOR AUTHENTICATION (TOTP)
                            </span>
                            <span
                              className={`px-2 py-0.5 rounded-full border text-[9px] font-bold uppercase tracking-[0.14em] ${
                                twoFactorEnabled
                                  ? 'border-emerald-400/50 bg-[#03160e] text-emerald-300'
                                  : 'border-amber-400/45 bg-[#170f03] text-amber-300'
                              }`}
                            >
                              {twoFactorEnabled ? 'ENABLED' : 'DISABLED'}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 max-w-2xl leading-relaxed">
                            Protect your My Mickey AI account with a time-based 6-digit code from
                            Google Authenticator, Authy, 1Password, or Apple Passwords, plus 10
                            single-use recovery backup codes.
                          </p>
                        </div>

                        {!twoFactorEnabled && !twoFaSetup && (
                          <button
                            type="button"
                            onClick={handleStart2faSetup}
                            disabled={twoFaLoading}
                            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-emerald-400/60 bg-[#031910] hover:border-emerald-300 text-xs font-bold uppercase tracking-[0.16em] text-emerald-100 hover:text-white transition-all shrink-0 disabled:opacity-50"
                          >
                            {twoFaLoading ? <Loader2 size={14} className="animate-spin" /> : <Lock size={14} />}
                            <span>Enable 2FA</span>
                          </button>
                        )}
                      </div>

                      {/* Setup Wizard: QR Code + Manual Secret + 6-Digit Verify */}
                      {!twoFactorEnabled && twoFaSetup && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-white/10">
                          <div className="space-y-4">
                            <div className="text-xs font-bold text-cyan-300">
                              1. Scan QR Code in Your Authenticator App
                            </div>
                            <div className="inline-block p-3 rounded-2xl bg-white border-2 border-cyan-400/50 shadow-[0_0_24px_rgba(0,240,255,0.18)]">
                              <img
                                src={twoFaSetup.qrDataUrl}
                                alt="My Mickey AI 2FA QR Code"
                                className="w-44 h-44 block"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="text-[10px] uppercase tracking-[0.16em] text-slate-400">
                                Or enter manual setup key:
                              </div>
                              <div className="flex items-center gap-2">
                                <code className="flex-1 px-3 py-2 rounded-lg border border-white/15 bg-black/25 text-xs text-amber-200 tracking-[0.14em] break-all">
                                  {twoFaSetup.secret}
                                </code>
                                <button
                                  type="button"
                                  onClick={() => copyText(twoFaSetup.secret, 'secret')}
                                  className="px-3 py-2 rounded-lg border border-cyan-400/45 bg-[#03131f] text-cyan-200 hover:text-white text-[11px] inline-flex items-center gap-1.5 shrink-0"
                                >
                                  {copiedSecret ? <Check size={13} className="text-emerald-300" /> : <Copy size={13} />}
                                  <span>{copiedSecret ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>
                          </div>

                          <form onSubmit={handleEnable2fa} className="space-y-4">
                            <div className="text-xs font-bold text-emerald-300">
                              2. Verify 6-Digit Code to Activate
                            </div>
                            <p className="text-xs text-slate-400 leading-relaxed">
                              Enter the 6-digit code currently shown in your authenticator app to
                              confirm setup and generate your 10 backup recovery codes.
                            </p>
                            <div className="relative">
                              <Smartphone size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-300" />
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={8}
                                required
                                value={verifyCode}
                                onChange={(e) => setVerifyCode(e.target.value)}
                                placeholder="123456"
                                className="w-full rounded-xl bg-black/25 border border-white/15 pl-10 pr-4 py-3 text-sm tracking-[0.28em] font-bold text-[#e2f1ff] focus:border-cyan-400/65 focus:outline-none"
                              />
                            </div>
                            <div className="flex items-center gap-3">
                              <button
                                type="submit"
                                disabled={twoFaLoading}
                                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-emerald-400/60 bg-[#031910] hover:border-emerald-300 text-xs font-bold uppercase tracking-[0.16em] text-emerald-100 hover:text-white transition-all disabled:opacity-50"
                              >
                                {twoFaLoading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
                                <span>Verify &amp; Enable 2FA</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => setTwoFaSetup(null)}
                                className="px-3.5 py-2.5 rounded-xl border border-slate-800 text-xs text-slate-400 hover:text-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          </form>
                        </div>
                      )}

                      {/* One-Time Backup Codes Display */}
                      {freshBackupCodes && freshBackupCodes.length > 0 && (
                        <div className="rounded-xl border border-amber-400/40 bg-amber-950/20 backdrop-blur-[2px] p-5 space-y-4">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                            <div className="space-y-1">
                              <div className="inline-flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.18em] text-amber-300">
                                <KeyRound size={13} />
                                <span>SAVE YOUR ONE-TIME BACKUP RECOVERY CODES</span>
                              </div>
                              <p className="text-[11px] text-slate-300">
                                These codes are shown only once. Store them somewhere safe—each code
                                works once if you ever lose your authenticator device.
                              </p>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() => copyText(freshBackupCodes.join('\n'), 'codes')}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-cyan-400/45 bg-[#03131f] text-[11px] text-cyan-200 hover:text-white"
                              >
                                {copiedCodes ? <Check size={12} className="text-emerald-300" /> : <Copy size={12} />}
                                <span>{copiedCodes ? 'Copied' : 'Copy All'}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => downloadBackupCodes(freshBackupCodes)}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-400/45 bg-[#03150d] text-[11px] text-emerald-200 hover:text-white"
                              >
                                <Download size={12} />
                                <span>Download .txt</span>
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
                            {freshBackupCodes.map((c) => (
                              <code
                                key={c}
                                className="px-2.5 py-2 rounded-lg border border-white/15 bg-black/30 text-center text-xs font-bold tracking-[0.14em] text-amber-200"
                              >
                                {c}
                              </code>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Active 2FA Controls: Regenerate Backup Codes & Disable */}
                      {twoFactorEnabled && (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-4 border-t border-white/10">
                          <form
                            onSubmit={handleRegenerateCodes}
                            className="rounded-xl border border-white/10 bg-black/20 p-4 space-y-3"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[10.5px] font-bold uppercase tracking-[0.16em] text-cyan-300">
                                Backup Recovery Codes
                              </span>
                              <span className="text-[10px] text-emerald-300 font-bold">
                                {backupCodesRemaining} remaining
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              Enter your current 6-digit authenticator code to invalidate old backup
                              codes and generate 10 new ones.
                            </p>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                inputMode="numeric"
                                maxLength={8}
                                required
                                value={regenCode}
                                onChange={(e) => setRegenCode(e.target.value)}
                                placeholder="6-digit code"
                                className="flex-1 rounded-lg bg-[#040810] border border-slate-800 px-3 py-2 text-xs text-[#e2f1ff] focus:border-cyan-400/60 focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={twoFaLoading}
                                className="px-3.5 py-2 rounded-lg border border-cyan-400/50 bg-[#03131f] text-[11px] font-bold uppercase tracking-[0.12em] text-cyan-200 hover:text-white disabled:opacity-50 shrink-0"
                              >
                                Regenerate
                              </button>
                            </div>
                          </form>

                          <form
                            onSubmit={handleDisable2fa}
                            className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-4 space-y-3"
                          >
                            <div className="flex items-center gap-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-rose-300">
                              <ShieldAlert size={13} />
                              <span>Disable Two-Factor Auth</span>
                            </div>
                            <p className="text-[11px] text-slate-400">
                              Confirm with your current 6-digit authenticator code or an unused
                              backup code to turn off 2FA.
                            </p>
                            <div className="flex items-center gap-2">
                              <input
                                type="text"
                                maxLength={16}
                                required
                                value={disableCode}
                                onChange={(e) => setDisableCode(e.target.value)}
                                placeholder="6-digit or backup code"
                                className="flex-1 rounded-lg bg-[#040810] border border-slate-800 px-3 py-2 text-xs text-[#e2f1ff] focus:border-rose-400/60 focus:outline-none"
                              />
                              <button
                                type="submit"
                                disabled={twoFaLoading}
                                className="px-3.5 py-2 rounded-lg border border-rose-400/50 bg-[#1f080d] text-[11px] font-bold uppercase tracking-[0.12em] text-rose-200 hover:text-white disabled:opacity-50 shrink-0"
                              >
                                Disable
                              </button>
                            </div>
                          </form>
                        </div>
                      )}
                    </div>
                  </section>

                  {/* Account Deletion Link */}
                  <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-rose-500/25 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="text-[10.5px] font-bold uppercase tracking-[0.18em] text-rose-300">
                        ACCOUNT &amp; DATA DELETION
                      </div>
                      <p className="text-xs text-zinc-300/85">
                        Permanently remove your My Mickey AI profile, sessions, memory vault, and
                        usage logs.
                      </p>
                    </div>
                    <Link
                      href="/delete-account"
                      className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-rose-400/50 bg-rose-950/30 hover:border-rose-300 text-xs font-bold uppercase tracking-[0.14em] text-rose-200 hover:text-white transition-all shrink-0"
                    >
                      <span>Delete Account</span>
                      <ArrowRight size={13} />
                    </Link>
                  </section>
                </div>
              )}

              {/* TAB 4: ACTIVE DEVICES & SECURITY ACTIVITY LOGS */}
              {activeTab === 'sessions' && (
                <div className="space-y-6">
                  {/* Active Devices */}
                  <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-cyan-300">
                        <Laptop size={14} />
                        <span>ACTIVE SESSIONS &amp; DEVICES ({sessions.length})</span>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleRevokeAll(false)}
                          disabled={revokingAll}
                          className="px-3 py-1.5 rounded-lg border border-amber-400/45 bg-[#160f03] text-[10px] font-bold uppercase tracking-[0.14em] text-amber-200 hover:text-white disabled:opacity-50"
                        >
                          Log Out Other Devices
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRevokeAll(true)}
                          disabled={revokingAll}
                          className="px-3 py-1.5 rounded-lg border border-rose-400/45 bg-[#19060a] text-[10px] font-bold uppercase tracking-[0.14em] text-rose-200 hover:text-white disabled:opacity-50"
                        >
                          Log Out All Devices
                        </button>
                      </div>
                    </div>

                    <div className="divide-y divide-white/10">
                      {sessionsLoading ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          <Loader2 size={16} className="animate-spin inline mr-2 text-cyan-300" />
                          Loading active devices...
                        </div>
                      ) : sessions.length === 0 ? (
                        <div className="p-8 text-center text-xs text-slate-400">
                          No active sessions found.
                        </div>
                      ) : (
                        sessions.map((s) => (
                          <div
                            key={s.id}
                            className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-white/[0.03]"
                          >
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-xs font-bold text-[#e2f1ff]">
                                  {s.deviceLabel}
                                </span>
                                {s.isCurrent && (
                                  <span className="px-2 py-0.5 rounded-full border border-emerald-400/45 bg-[#03150e] text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                                    CURRENT DEVICE
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-slate-400">
                                IP: <span className="text-cyan-300">{s.ipAddress}</span> · Country:{' '}
                                <span className="text-slate-200">{s.country}</span> · Last active:{' '}
                                {formatDateTime(s.lastActiveAt)}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => void handleRevokeSession(s.id)}
                              disabled={revokingId === s.id}
                              className="self-start sm:self-auto px-3 py-1.5 rounded-lg border border-slate-700 hover:border-rose-400/55 text-[10.5px] font-bold uppercase tracking-[0.14em] text-slate-300 hover:text-rose-300 transition-colors disabled:opacity-50"
                            >
                              {revokingId === s.id ? 'Signing Out...' : 'Sign Out'}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </section>

                  {/* Security Activity History Table */}
                  <section className="rounded-2xl bg-black/15 backdrop-blur-[2px] border border-white/10 overflow-hidden">
                    <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between">
                      <div className="flex items-center gap-2 text-[10.5px] font-bold uppercase tracking-[0.18em] text-emerald-300">
                        <ShieldCheck size={14} />
                        <span>SECURITY &amp; LOGIN ACTIVITY LOG</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => void loadSessionsAndLogs()}
                        className="inline-flex items-center gap-1 text-[10px] text-slate-400 hover:text-cyan-300"
                      >
                        <RefreshCw size={11} className={sessionsLoading ? 'animate-spin' : ''} />
                        Refresh
                      </button>
                    </div>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs">
                        <thead>
                          <tr className="border-b border-white/10 text-[10px] uppercase tracking-[0.16em] text-slate-300 bg-black/25">
                            <th className="px-5 py-3">Event</th>
                            <th className="px-5 py-3">Details</th>
                            <th className="px-5 py-3">IP &amp; Country</th>
                            <th className="px-5 py-3">Device</th>
                            <th className="px-5 py-3 text-right">Time</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/10">
                          {securityLogs.length === 0 ? (
                            <tr>
                              <td colSpan={5} className="px-5 py-8 text-center text-slate-400">
                                No security activity recorded yet.
                              </td>
                            </tr>
                          ) : (
                            securityLogs.map((log) => {
                              const badge = getEventBadgeStyle(log.eventType);
                              return (
                                <tr key={log.id} className="hover:bg-white/[0.03]">
                                  <td className="px-5 py-3 whitespace-nowrap">
                                    <span
                                      className={`px-2 py-0.5 rounded-full border text-[9.5px] font-bold uppercase tracking-[0.12em] ${badge.className}`}
                                    >
                                      {badge.label}
                                    </span>
                                  </td>
                                  <td className="px-5 py-3 text-slate-300 max-w-xs truncate">
                                    {log.details || '—'}
                                  </td>
                                  <td className="px-5 py-3 whitespace-nowrap text-slate-300">
                                    <span className="text-cyan-300">{log.ipAddress}</span>{' '}
                                    <span className="text-slate-500">({log.country})</span>
                                  </td>
                                  <td className="px-5 py-3 text-slate-400 max-w-[180px] truncate">
                                    {log.device || '—'}
                                  </td>
                                  <td className="px-5 py-3 whitespace-nowrap text-right text-slate-400">
                                    {formatDateTime(log.createdAt)}
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </div>
              )}

              {/* LIVE INTERACTIVE USAGE ANALYTICS (BOTTOM OF DASHBOARD) */}
              <DashboardAnalyticsSection />
            </>
          )}
          </div>
        </div>
      </main>

      <footer className="relative z-10 border-t border-white/10 bg-black/35 backdrop-blur-sm py-5 px-4 text-center text-[10px] uppercase tracking-[0.15em] text-slate-400">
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
        <span> · </span>
        <Link href="/delete-account" className="text-slate-400 hover:text-rose-300 transition-colors">
          Delete Account
        </Link>
      </footer>
    </div>
  );
}
