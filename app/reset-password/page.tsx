'use client';

import React, { Suspense, useState, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { KeyRound, Lock, Eye, EyeOff, Loader2, CheckCircle2, AlertCircle, ShieldCheck } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';

function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const queryToken = searchParams.get('token');
    if (queryToken) {
      setToken(queryToken.trim());
    }
  }, [searchParams]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!token.trim()) {
      setError('A valid password reset token is required.');
      return;
    }
    if (password.length < 8) {
      setError('New password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: token.trim(), password }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to reset password. Your reset link may have expired.');
        setLoading(false);
        return;
      }
      setSuccess(data.message || 'Your password has been updated. You may now sign in.');
      setPassword('');
      setConfirmPassword('');
    } catch {
      setError('Unable to reach the password reset service. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-1.5">
        <label htmlFor="reset-token" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
          Reset Token
        </label>
        <div className="relative">
          <KeyRound size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            id="reset-token"
            type="text"
            required
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Paste reset token from your email"
            className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label htmlFor="reset-password" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
          New Password
        </label>
        <div className="relative">
          <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            id="reset-password"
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
        <label htmlFor="reset-confirm" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
          Confirm New Password
        </label>
        <div className="relative">
          <Lock size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input
            id="reset-confirm"
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            required
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter your new password"
            className="w-full rounded-xl bg-[#02050b] border border-slate-800/90 pl-10 pr-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder:text-slate-600 focus:border-cyan-400/65 focus:outline-none transition-colors"
          />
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
        className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-400/60 bg-[#031710] hover:bg-[#052418] hover:border-emerald-300 text-emerald-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all disabled:opacity-50"
      >
        {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={14} />}
        <span>{loading ? 'Updating Password...' : 'Reset Password'}</span>
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <StandaloneHudShell
      badge="SECURE RESET"
      title="Reset Your Password"
      subtitle="Enter your reset token and choose a strong new password for your My Mickey AI account."
    >
      <Suspense fallback={<div className="text-xs text-slate-400 py-4">Loading reset form...</div>}>
        <ResetPasswordForm />
      </Suspense>

      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <Link href="/login" className="text-cyan-300 hover:text-cyan-200 font-bold transition-colors">
          Return to Sign In
        </Link>
        <Link href="/forgot-password" className="text-slate-400 hover:text-amber-300 transition-colors">
          Request new link
        </Link>
      </div>
    </StandaloneHudShell>
  );
}
