'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Loader2, LogIn, Mail, Trash2 } from 'lucide-react';
import { clearUserMeCache, useSubscriptions } from '@/contexts/SubscriptionContext';

export default function DeleteAccountActionCard() {
  const { loading, authenticated, user, refresh } = useSubscriptions();
  const [confirmation, setConfirmation] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleted, setDeleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (confirmation.trim().toUpperCase() !== 'DELETE') {
      setError('Please type DELETE to confirm permanent account deletion.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch('/api/user/delete-account', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ confirmation: 'DELETE' }),
      });
      const data = (await res.json().catch(() => ({}))) as { success?: boolean; error?: string };
      if (!res.ok || !data.success) {
        setError(data.error || 'Unable to process account deletion right now. Please email support@mymickey.ai.');
        setSubmitting(false);
        return;
      }
      clearUserMeCache();
      await refresh(true);
      setDeleted(true);
      setConfirmation('');
    } catch {
      setError('Unable to reach the server right now. Please email support@mymickey.ai.');
    } finally {
      setSubmitting(false);
    }
  };

  if (deleted) {
    return (
      <div className="rounded-xl border border-emerald-400/40 bg-emerald-950/20 backdrop-blur-[2px] p-5 space-y-3">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-emerald-300">
          <CheckCircle2 size={16} />
          <span>Account Permanently Deleted</span>
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed">
          Your My Mickey AI profile, active sessions, 2FA configuration, saved memory vault records,
          and usage logs have been permanently removed from our database. You may also clear local
          browser or app storage on your device to remove any locally cached preferences.
        </p>
        <div className="pt-1">
          <Link
            href="/home"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-cyan-400/45 bg-cyan-950/30 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-200 hover:text-white transition-colors"
          >
            Return to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-rose-400/35 bg-white/[0.02] backdrop-blur-[2px] p-5 space-y-4">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-rose-300">
        <Trash2 size={15} />
        <span>Self-Service Account Deletion</span>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-zinc-300">
          <Loader2 size={14} className="animate-spin text-cyan-300" />
          <span>Checking account session...</span>
        </div>
      ) : authenticated && user ? (
        <form onSubmit={handleDelete} className="space-y-3.5">
          <p className="text-xs text-zinc-300 leading-relaxed">
            Signed in as <strong className="text-cyan-300">{user.email}</strong>. Deleting your
            account permanently removes your profile, sessions, 2FA credentials, memory vault, and
            usage logs. This action cannot be undone.
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor="delete-confirm-input"
              className="block text-[10px] font-bold uppercase tracking-[0.16em] text-rose-300"
            >
              Type DELETE to confirm
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                id="delete-confirm-input"
                type="text"
                value={confirmation}
                onChange={(e) => setConfirmation(e.target.value)}
                placeholder="DELETE"
                autoComplete="off"
                className="flex-1 rounded-xl bg-black/30 border border-white/15 px-3.5 py-2.5 text-xs text-[#e2f1ff] placeholder-zinc-500 focus:border-rose-400/65 focus:outline-none"
              />
              <button
                type="submit"
                disabled={submitting || confirmation.trim().toUpperCase() !== 'DELETE'}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-rose-400/55 bg-rose-950/35 hover:border-rose-300 text-xs font-bold uppercase tracking-[0.14em] text-rose-200 hover:text-white transition-all disabled:opacity-45 disabled:cursor-not-allowed shrink-0"
              >
                {submitting ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                <span>{submitting ? 'Deleting...' : 'Delete Account Permanently'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-500/45 bg-rose-950/30 p-3 text-xs text-rose-200">
              <AlertTriangle size={14} className="shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>
      ) : (
        <div className="space-y-3.5">
          <p className="text-xs text-zinc-300 leading-relaxed">
            Sign in to delete your account immediately via self-service, or send a direct deletion
            request from your registered email address if you no longer have access to sign in.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/login?next=/delete-account"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-cyan-400/50 bg-cyan-950/30 hover:border-cyan-300 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:text-white transition-all"
            >
              <LogIn size={14} />
              <span>Sign In to Delete Account</span>
            </Link>
            <a
              href="mailto:support@mymickey.ai?subject=Account%20Deletion%20Request%20%E2%80%94%20My%20Mickey%20AI"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-amber-400/45 bg-amber-950/25 hover:border-amber-300 text-xs font-bold uppercase tracking-[0.14em] text-amber-200 hover:text-white transition-all"
            >
              <Mail size={14} />
              <span>Email support@mymickey.ai</span>
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
