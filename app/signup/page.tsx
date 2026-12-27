'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { User, Mail, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, UserPlus } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import { clearUserMeCache } from '@/contexts/SubscriptionContext';

function getSafeNextPath(): string {
  if (typeof window === 'undefined') return '/dashboard';
  const raw = new URLSearchParams(window.location.search).get('next') || '';
  return raw.startsWith('/') && !raw.startsWith('//') ? raw : '/dashboard';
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
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: cleanEmail, password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to create account right now.');
        setLoading(false);
        return;
      }
      clearUserMeCache();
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

  return (
    <StandaloneHudShell
      badge="NEW ACCOUNT"
      title="Create Your Account"
      subtitle="Optional account registration for My Mickey AI. Guest chat works immediately without signing up."
    >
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
              className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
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
              className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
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
              className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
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
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-[#031710] hover:bg-[#052418] hover:border-emerald-300 text-emerald-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
          <span>{loading ? 'Creating Account...' : 'Sign Up'}</span>
        </button>
      </form>

      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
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
