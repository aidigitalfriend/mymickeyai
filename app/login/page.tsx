'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Mail, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import { clearUserMeCache } from '@/contexts/SubscriptionContext';
import analytics from '@/lib/analytics';

function getSafeNextPath(): string {
  if (typeof window === 'undefined') return '/mint';
  const raw = new URLSearchParams(window.location.search).get('next') || '';
  if (raw === '/') return '/mint';
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/mint';
}

function mapOAuthError(code: string | null): string {
  if (!code) return '';
  switch (code) {
    case 'google_not_configured':
      return 'Google sign-in is not configured yet. Please sign in with your email and password.';
    case 'google_canceled':
      return 'Google sign-in was canceled. You can try again anytime.';
    case 'google_invalid_state':
      return 'Your sign-in session expired or could not be verified. Please try again.';
    default:
      return 'Unable to complete Google sign-in right now. Please try again shortly.';
  }
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nextPath, setNextPath] = useState('/mint');

  useEffect(() => {
    setNextPath(getSafeNextPath());
    const params = new URLSearchParams(window.location.search);
    const oauthErr = mapOAuthError(params.get('error'));
    if (oauthErr) setError(oauthErr);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-id': analytics.getVisitorId(),
        },
        body: JSON.stringify({ email: cleanEmail, password, next: getSafeNextPath() }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
        requires2fa?: boolean;
        redirectTo?: string;
        user?: { name?: string; email?: string };
      };
      if (!res.ok) {
        setError(data.error || 'Unable to sign in. Please verify your credentials.');
        setLoading(false);
        return;
      }
      if (data.requires2fa) {
        setSuccess('Two-factor verification required. Redirecting...');
        window.location.href = data.redirectTo || '/login/2fa';
        return;
      }
      clearUserMeCache();
      analytics.identifySession();
      setSuccess(data.message || `Signed in as ${data.user?.email || cleanEmail}. Redirecting...`);
      const target = getSafeNextPath();
      setTimeout(() => {
        window.location.href = target;
      }, 700);
    } catch {
      setError('Unable to reach the authentication service. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const googleHref =
    nextPath !== '/mint'
      ? `/api/auth/google?from=login&next=${encodeURIComponent(nextPath)}`
      : '/api/auth/google?from=login';

  return (
    <StandaloneHudShell
      badge="ACCOUNT ACCESS"
      title="Sign In to My Mickey AI"
      subtitle="Access your synced preferences, subscription dashboard, and cross-session memory profile."
    >
      <div className="space-y-4">
        <a
          href={googleHref}
          data-track="auth_google_login"
          className="w-full inline-flex items-center justify-center gap-2.5 rounded-xl border border-white/15 bg-white/[0.04] hover:border-cyan-400/60 hover:bg-white/[0.08] text-[#e2f1ff] hover:text-white py-2.5 px-4 text-xs font-bold tracking-[0.12em] transition-all shadow-[0_6px_20px_rgba(0,0,0,0.35)]"
        >
          <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#EA4335"
              d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
            />
            <path
              fill="#34A853"
              d="M3.6 7.4l3.2 2.3C7.7 7.6 9.7 6 12 6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.4z"
            />
            <path
              fill="#FBBC05"
              d="M12 21.5c2.5 0 4.6-.8 6.2-2.3l-2.9-2.4c-.8.6-1.9 1.1-3.3 1.1-2.5 0-4.7-1.7-5.5-4.1l-3.2 2.5c1.5 3.1 4.8 5.2 8.7 5.2z"
            />
            <path
              fill="#4285F4"
              d="M21.1 12.2c0-.7-.1-1.3-.2-2H12v3.9h5.5c-.3 1.3-1.1 2.4-2.2 3.1l2.9 2.4c1.7-1.6 2.9-4 2.9-7.4z"
            />
          </svg>
          <span>Continue with Google</span>
        </a>

        <div className="relative flex items-center py-0.5">
          <div className="flex-grow border-t border-white/10" />
          <span className="mx-3 shrink-0 text-[10px] uppercase tracking-[0.22em] text-slate-500">
            or
          </span>
          <div className="flex-grow border-t border-white/10" />
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="login-email" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Email Address
          </label>
          <div className="relative">
            <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-xl bg-black/25 border border-white/15 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="login-password" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
              Password
            </label>
            <Link
              href="/forgot-password"
              className="text-[10px] text-emerald-300/90 hover:text-emerald-200 transition-colors"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-xl bg-black/25 border border-white/15 pl-10 pr-10 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-cyan-300 transition-colors"
              aria-label={showPassword ? 'Hide password' : 'Show password'}
            >
              {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-start gap-2 rounded-xl border border-red-500/45 bg-red-950/30 p-3 text-[11px] text-red-200">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/45 bg-emerald-950/25 p-3 text-[11px] text-emerald-200">
            <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-emerald-400" />
            <span>{success}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-cyan-400/60 bg-[#03121c] hover:bg-[#051d2c] hover:border-cyan-300 text-cyan-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <ArrowRight size={14} />}
          <span>{loading ? 'Signing In...' : 'Sign In'}</span>
        </button>
      </form>

      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
        <span>New to My Mickey AI?</span>
        <Link
          href={nextPath !== '/dashboard' ? `/signup?next=${encodeURIComponent(nextPath)}` : '/signup'}
          className="text-cyan-300 hover:text-cyan-200 font-bold transition-colors"
        >
          Create account
        </Link>
      </div>
    </StandaloneHudShell>
  );
}
