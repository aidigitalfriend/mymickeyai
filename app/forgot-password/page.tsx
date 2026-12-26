'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Mail, Loader2, CheckCircle2, AlertCircle, Send } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = (await res.json().catch(() => ({}))) as { error?: string; message?: string };
      if (!res.ok) {
        setError(data.error || 'Unable to process your reset request right now.');
        setLoading(false);
        return;
      }
      setSuccess(
        data.message ||
          'If an account matches that email address, a password reset link has been prepared.',
      );
    } catch {
      setError('Unable to reach the password recovery service. Please try again shortly.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <StandaloneHudShell
      badge="PASSWORD RECOVERY"
      title="Forgot Password"
      subtitle="Enter the email address associated with your My Mickey AI account to request a password reset link."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1.5">
          <label htmlFor="forgot-email" className="block text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-300">
            Account Email
          </label>
          <div className="relative">
            <Mail size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
            <input
              id="forgot-email"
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
          className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-amber-400/55 bg-[#140e02] hover:bg-[#1e1504] hover:border-amber-300 text-amber-200 hover:text-white py-2.5 px-4 text-xs font-bold uppercase tracking-[0.18em] transition-all disabled:opacity-50"
        >
          {loading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          <span>{loading ? 'Sending Request...' : 'Send Reset Link'}</span>
        </button>
      </form>

      <div className="pt-4 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
        <Link href="/login" className="text-cyan-300 hover:text-cyan-200 font-bold transition-colors">
          Back to Sign In
        </Link>
        <Link href="/reset-password" className="text-slate-400 hover:text-emerald-300 transition-colors">
          Have a reset token?
        </Link>
      </div>
    </StandaloneHudShell>
  );
}
