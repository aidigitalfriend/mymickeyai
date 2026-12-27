'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Lock, Mail, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ArrowRight } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import { clearUserMeCache } from '@/contexts/SubscriptionContext';

function getSafeNextPath(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const raw = new URLSearchParams(window.location.search).get('next') || '';
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard';
}

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [nextPath, setNextPath] = useState('/dashboard');

  useEffect(() => {
    setNextPath(getSafeNextPath());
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string; user?: { name?: string; email?: string } };
      if (!res.ok) {
        setError(data.error || 'Unable to sign in. Please verify your credentials.');
        setLoading(false);
        return;
      }
      clearUserMeCache();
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

  return (
    <StandaloneHudShell
      badge="ACCOUNT ACCESS"
      title="Sign In to My Mickey AI"
      subtitle="Access your synced preferences and cross-session memory profile. No account is required to chat."
    >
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
              className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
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
              className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-10 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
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
          <div className="flex items-start gap-2 rounded-xl border border-red-500/45 bg-[#140507]/90 p-3 text-[11px] text-red-300">
            <AlertCircle size={14} className="shrink-0 mt-0.5 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/45 bg-[#03120c]/90 p-3 text-[11px] text-emerald-300">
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

      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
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
