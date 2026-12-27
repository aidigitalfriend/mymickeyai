'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, UserPlus } from 'lucide-react';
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
      return 'Google sign-in is not configured yet. Please register with your email and password.';
    case 'google_canceled':
      return 'Google sign-in was canceled. You can try again anytime.';
    case 'google_invalid_state':
      return 'Your sign-in session expired or could not be verified. Please try again.';
    default:
      return 'Unable to complete Google sign-in right now. Please try again shortly.';
  }
}

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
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
      setError('Email and password are required.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/signup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-id': analytics.getVisitorId(),
        },
        body: JSON.stringify({ name: name.trim(), email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to create account right now.');
        setLoading(false);
        return;
      }
      clearUserMeCache();
      analytics.identifySession();
      setSuccess(data.message || 'Account created cleanly. Redirecting...');
      const target = getSafeNextPath();
      setTimeout(() => {
        window.location.href = target;
      }, 750);
    } catch {
      setError('Unable to reach the registration service. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  const googleHref =
    nextPath !== '/mint'
      ? `/api/auth/google?from=signup&next=${encodeURIComponent(nextPath)}`
      : '/api/auth/google?from=signup';

  return (
    <StandaloneHudShell
      badge="NEW ACCOUNT"
      title="Create Your Account"
      subtitle="Create your My Mickey AI account to manage subscriptions, dashboard access, and synced memory."
    >
      <div className="space-y-4">
        <a
          href={googleHref}
          data-track="auth_google_signup"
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
          <label htmlFor="signup-name" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Display Name
          </label>
          <div className="relative">
            <User size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-name"
              type="text"
              autoComplete="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              maxLength={80}
              className="w-full rounded-xl bg-black/25 border border-white/15 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none transition-colors"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="signup-email" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Email Address
          </label>
          <div className="relative">
            <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-email"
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
          <label htmlFor="signup-password" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Password
          </label>
          <div className="relative">
            <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 8 characters"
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

        <div className="space-y-1.5">
          <label htmlFor="signup-confirm" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Confirm Password
          </label>
          <div className="relative">
            <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="signup-confirm"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Re-enter your password"
              className="w-full rounded-xl bg-black/25 border border-white/15 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none transition-colors"
            />
          </div>
        </div>

        <p className="text-[10.5px] text-slate-400 leading-relaxed">
          By creating an account, you agree to the{' '}
          <Link href="/terms" className="text-cyan-300 hover:underline">
            Terms of Service
          </Link>{' '}
          and{' '}
          <Link href="/privacy" className="text-cyan-300 hover:underline">
            Privacy Policy
          </Link>
          .
        </p>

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
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-[#031710] hover:bg-[#052418] hover:border-emerald-300 text-emerald-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
          <span>{loading ? 'Creating Account...' : 'Sign Up'}</span>
        </button>
      </form>

      <div className="pt-4 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
        <span>Already have an account?</span>
        <Link
          href={nextPath !== '/dashboard' ? `/login?next=${encodeURIComponent(nextPath)}` : '/login'}
          className="text-cyan-300 hover:text-cyan-200 font-bold transition-colors"
        >
          Sign in
        </Link>
      </div>
    </StandaloneHudShell>
  );
}
