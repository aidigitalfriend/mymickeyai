'use client';

import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Mail, AlertCircle } from 'lucide-react';
import analytics from '@/lib/analytics';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export default function HomeNewsletterBar() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<'idle' | 'success' | 'duplicate' | 'error'>('idle');
  const [feedback, setFeedback] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = email.trim().toLowerCase();
    if (!cleaned || !EMAIL_RE.test(cleaned)) {
      setStatus('error');
      setFeedback('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    setStatus('idle');
    setFeedback('');

    try {
      const res = await fetch('/api/newsletter/subscribe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-visitor-id': analytics.getVisitorId(),
        },
        body: JSON.stringify({ email: cleaned, source: 'home_footer' }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        success?: boolean;
        alreadySubscribed?: boolean;
        message?: string;
        error?: string;
      };

      if (!res.ok || !data.success) {
        setStatus('error');
        setFeedback(data.error || 'Unable to subscribe right now. Please try again.');
        return;
      }

      analytics.trackEvent('newsletter_subscribe', {
        targetId: 'home_footer_newsletter',
        elementName: 'Home Footer Newsletter',
        pagePath: '/home',
        metadata: { alreadySubscribed: Boolean(data.alreadySubscribed), source: 'home_footer' },
      });

      if (data.alreadySubscribed) {
        setStatus('duplicate');
        setFeedback(data.message || "You're already subscribed!");
      } else {
        setStatus('success');
        setFeedback(data.message || 'Subscribed! Check your inbox.');
        setEmail('');
      }
    } catch {
      setStatus('error');
      setFeedback('Connection interrupted. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative rounded-xl border border-cyan-400/25 bg-black/25 backdrop-blur-sm shadow-[0_8px_28px_rgba(0,0,0,0.4),0_0_20px_rgba(0,240,255,0.06)] overflow-hidden">
      <div
        className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/75 via-emerald-400/60 to-transparent"
        aria-hidden="true"
      />
      <div className="px-4 py-2.5 flex flex-col lg:flex-row lg:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="h-7 w-7 rounded-lg border border-cyan-400/35 bg-cyan-950/35 text-cyan-300 flex items-center justify-center shrink-0">
            <Mail className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5 text-[11px] leading-snug">
            <span className="font-bold uppercase tracking-[0.16em] text-cyan-300">
              Stay in the loop
            </span>
            <span className="text-zinc-300/90">
              Get My Mickey AI feature drops, new tools &amp; AI Lab updates.
            </span>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-2 w-full lg:w-auto shrink-0">
          <form onSubmit={handleSubmit} noValidate className="flex items-center gap-2 w-full sm:w-auto">
            <label htmlFor="home-footer-newsletter-email" className="sr-only">
              Email address
            </label>
            <input
              id="home-footer-newsletter-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (status !== 'idle') {
                  setStatus('idle');
                  setFeedback('');
                }
              }}
              placeholder="you@domain.com"
              autoComplete="email"
              disabled={loading}
              className="flex-1 min-w-0 sm:flex-none sm:w-56 md:w-64 rounded-lg border border-white/15 bg-black/45 px-3 py-1.5 text-xs text-[#e2f1ff] placeholder:text-slate-500 focus:border-cyan-400/65 focus:outline-none transition-colors disabled:opacity-60"
            />
            <button
              type="submit"
              data-track="home_footer_newsletter_submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-emerald-400/50 bg-emerald-950/35 hover:border-emerald-300 hover:bg-emerald-500/20 text-[10.5px] font-bold uppercase tracking-[0.15em] text-emerald-200 hover:text-white shadow-[0_0_16px_rgba(0,255,136,0.14)] transition-all shrink-0 disabled:opacity-55"
            >
              {loading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-300" aria-hidden="true" />
              ) : (
                <>
                  <span>Subscribe</span>
                  <ArrowRight className="h-3 w-3" aria-hidden="true" />
                </>
              )}
            </button>
          </form>

          {feedback && (
            <div
              role="status"
              aria-live="polite"
              className={`inline-flex items-center gap-1.5 text-[11px] font-medium ${
                status === 'success'
                  ? 'text-emerald-300'
                  : status === 'duplicate'
                    ? 'text-cyan-300'
                    : 'text-amber-300'
              }`}
            >
              {status === 'error' ? (
                <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{feedback}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
