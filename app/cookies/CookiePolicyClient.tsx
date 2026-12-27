'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Cookie, Eye, Settings, Shield, X } from 'lucide-react';
import {
  LegalArticleButton,
  LegalArticleModal,
  LegalCallout,
  LegalSection,
  LegalTable,
  type LegalArticleReference,
} from '../_components/LegalHudPrimitives';
import { COOKIE_ARTICLES } from '../_components/legal-articles';

interface CookiePrefs {
  necessary: true;
  analytics: boolean;
  functional: boolean;
  updatedAt?: string;
}

const CONSENT_STORAGE_KEY = 'mickey_cookie_consent';

export default function CookiePolicyClient() {
  const [selectedArticle, setSelectedArticle] = useState<LegalArticleReference | null>(null);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState<CookiePrefs>({
    necessary: true,
    analytics: true,
    functional: true,
  });
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(CONSENT_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CookiePrefs>;
        setPrefs({
          necessary: true,
          analytics: parsed.analytics !== false,
          functional: parsed.functional !== false,
          updatedAt: parsed.updatedAt,
        });
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const persistPrefs = (next: CookiePrefs) => {
    const payload: CookiePrefs = {
      necessary: true,
      analytics: next.analytics,
      functional: next.functional,
      updatedAt: new Date().toISOString(),
    };
    setPrefs(payload);
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, JSON.stringify(payload));
      const val = encodeURIComponent(JSON.stringify({ a: payload.analytics ? 1 : 0, f: payload.functional ? 1 : 0 }));
      document.cookie = `mickey_cookie_consent=${val}; path=/; max-age=31536000; SameSite=Lax; Secure`;
    } catch {
      // Ignore cookie write errors
    }
    setSavedNotice(true);
    setPrefsOpen(false);
    setTimeout(() => setSavedNotice(false), 4000);
  };

  return (
    <div className="space-y-6">
      {/* 1. Introduction */}
      <LegalSection title="1. Introduction" accent="cyan">
        <div className="flex items-start gap-3">
          <Cookie className="h-5 w-5 text-cyan-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-3">
            <p>
              This Cookie Policy explains how <strong className="text-white">My Mickey AI</strong>,
              operated by <strong className="text-white">Digital Friend Zone</strong> (&ldquo;we,&rdquo;
              &ldquo;our,&rdquo; or &ldquo;us&rdquo;), uses cookies and similar browser storage technologies on{' '}
              <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                https://mymickey.ai
              </a>{' '}
              and across our web modules (<code className="markdown-inline-code">/mint</code> AI Chat &amp; Voice
              Workspace, <code className="markdown-inline-code">/tools</code> Live Edge Tools Hub, and{' '}
              <code className="markdown-inline-code">/lab</code> AI Lab Studio) as well as our Android application (
              <code className="markdown-inline-code">ai.mymickey.app</code>).
            </p>
            <p>
              By using our website, you acknowledge our use of strictly necessary cookies and may choose your
              preferences for optional analytics and functional cookies in accordance with this policy and our{' '}
              <Link href="/privacy" className="text-cyan-300 underline hover:text-cyan-100">
                Privacy Policy
              </Link>
              .
            </p>
          </div>
        </div>

        <LegalCallout accent="cyan" title="Legal Framework">
          <p>
            Our cookie practices comply with the{' '}
            <LegalArticleButton onClick={() => setSelectedArticle(COOKIE_ARTICLES.ePrivacy)}>
              ePrivacy Directive (EU Cookie Law)
            </LegalArticleButton>
            , GDPR,{' '}
            <LegalArticleButton onClick={() => setSelectedArticle(COOKIE_ARTICLES.ccpaOptOut)}>
              CCPA / CPRA requirements
            </LegalArticleButton>
            , Thailand&rsquo;s Personal Data Protection Act (PDPA B.E. 2562), Singapore&rsquo;s Personal Data Protection
            Act 2012, and the UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL).
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 2. What Are Cookies */}
      <LegalSection title="2. What Are Cookies?" accent="violet">
        <p>
          Cookies are small text files stored on your device when you visit a website. They help modern web
          applications operate reliably:
        </p>

        <div className="grid sm:grid-cols-2 gap-3">
          {[
            { title: 'Remember Your Session', desc: 'Maintain optional sign-in authentication and security state.' },
            { title: 'Measure Edge Reliability', desc: 'Understand which workspace modules and tools are used most.' },
            { title: 'Optimize Performance', desc: 'Improve edge response speed, loading times, and HUD stability.' },
            { title: 'Personalize Workspace', desc: 'Remember voice choices, personas, and display preferences.' },
          ].map((card) => (
            <div key={card.title} className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 space-y-1">
              <div className="font-bold text-purple-300 text-xs uppercase tracking-[0.1em]">{card.title}</div>
              <p className="text-zinc-300 text-xs">{card.desc}</p>
            </div>
          ))}
        </div>

        <div className="grid sm:grid-cols-2 gap-3 pt-1">
          <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">By Duration</h3>
            <p className="text-xs text-zinc-300">
              <strong className="text-white">Session Cookies:</strong> Temporary cookies cleared when you close your
              browser, used for security handshakes (such as OAuth state verification).
            </p>
            <p className="text-xs text-zinc-300">
              <strong className="text-white">Persistent Cookies:</strong> Remain until expiration or manual clearing to
              remember active login sessions and cookie preferences.
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">By Source</h3>
            <p className="text-xs text-zinc-300">
              <strong className="text-white">First-Party Cookies:</strong> Set directly by My Mickey AI on{' '}
              <code className="markdown-inline-code">mymickey.ai</code> under our full control.
            </p>
            <p className="text-xs text-zinc-300">
              <strong className="text-white">Third-Party Cookies:</strong> Set only during external payment checkout
              (Stripe fraud protection). We do <strong className="text-emerald-300">not</strong> use Google Analytics,
              Facebook Pixel, or third-party ad trackers.
            </p>
          </div>
        </div>
      </LegalSection>

      {/* 3. Cookies We Use */}
      <LegalSection title="3. Cookies We Use" accent="emerald">
        <div className="space-y-5">
          {/* 3.1 Strictly Necessary */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 font-bold text-xs sm:text-sm uppercase tracking-[0.1em]">
              <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>3.1 Strictly Necessary Cookies (Always Active)</span>
            </div>
            <p className="text-zinc-300">
              Essential for authentication, OAuth CSRF protection, 2FA verification, and storing your consent choice.
              These do not require opt-in consent because the service cannot securely authenticate without them.
            </p>
            <LegalTable
              headers={['Cookie Name', 'Purpose', 'Attributes', 'Duration']}
              rows={[
                [
                  <code key="1" className="markdown-inline-code">mymickey_session</code>,
                  'Authenticated user session token (SHA-256 hashed in Cloudflare D1)',
                  'HttpOnly, Secure, SameSite=Lax',
                  'Session / 7 days',
                ],
                [
                  <code key="2" className="markdown-inline-code">mymickey_oauth_state</code>,
                  'CSRF state verification during Google Sign-In redirect',
                  'HttpOnly, Secure, SameSite=Lax',
                  '10 minutes',
                ],
                [
                  <code key="3" className="markdown-inline-code">mymickey_2fa_challenge</code>,
                  'Temporary TOTP two-factor login verification token',
                  'HttpOnly, Secure, SameSite=Lax',
                  '10 minutes',
                ],
                [
                  <code key="4" className="markdown-inline-code">mickey_cookie_consent</code>,
                  'Stores your cookie consent selections',
                  'Secure, SameSite=Lax',
                  '1 year',
                ],
              ]}
            />
          </div>

          {/* 3.2 Performance & First-Party Analytics */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-cyan-300 font-bold text-xs sm:text-sm uppercase tracking-[0.1em]">
              <Eye className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>3.2 First-Party Performance &amp; Usage Analytics</span>
            </div>
            <p className="text-zinc-300">
              We run our own self-hosted analytics stored exclusively in our Cloudflare D1 database.{' '}
              <strong className="text-white">
                We do not load Google Analytics, Meta/Facebook Pixel, or any third-party advertising trackers.
              </strong>
            </p>
            <LegalTable
              headers={['Data Recorded', 'Purpose', 'Storage & Retention']}
              rows={[
                ['Page views & URL paths (/home, /mint, /tools, /lab)', 'Understand feature engagement and navigation drop-offs', 'Cloudflare D1 · 1 year'],
                ['Anonymous visitor & session identifiers', 'Group visits into sessions and measure scroll/latency health', 'Cloudflare D1 · 1 year'],
                ['UTM & referrer parameters', 'Evaluate referral sources without cross-site ad profiling', 'Cloudflare D1 · 1 year'],
                ['AI request counts, tool runs & latency metrics', 'Service reliability, capacity planning, and Dashboard analytics', 'Cloudflare D1 · 2 years'],
              ]}
            />
          </div>

          {/* 3.3 Functional Preferences */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-2 text-purple-300 font-bold text-xs sm:text-sm uppercase tracking-[0.1em]">
              <Settings className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>3.3 Functional &amp; Workspace Preferences</span>
            </div>
            <p className="text-zinc-300">
              Remember your HUD preferences, selected persona, and Live Voice choices so your workspace feels seamless
              across visits.
            </p>
            <LegalTable
              headers={['Preference Key', 'Purpose', 'Duration']}
              rows={[
                [<code key="a" className="markdown-inline-code">mickey_voice_prefs</code>, 'Selected Live Voice profile and audio preview preferences', 'Until cleared'],
                [<code key="b" className="markdown-inline-code">mickey_persona_config</code>, 'Active persona selection and custom DEFAULT directive', 'Until cleared'],
                [<code key="c" className="markdown-inline-code">mickey_hud_layout</code>, 'Workspace panel layout and accessibility settings', 'Until cleared'],
              ]}
            />
          </div>
        </div>
      </LegalSection>

      {/* 4. Third-Party Services */}
      <LegalSection title="4. Third-Party Services" accent="cyan">
        <LegalCallout accent="emerald" title="Zero Third-Party Advertising or Tracking Cookies" icon={CheckCircle2}>
          <p>
            We do <strong>not</strong> use Google Analytics, Facebook Pixel, ad-tech beacons, or cross-site behavioral
            tracking cookies. All site analytics remain first-party inside our Cloudflare D1 infrastructure.
          </p>
        </LegalCallout>

        <div className="grid sm:grid-cols-2 gap-3">
          <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5">
            <h3 className="font-bold text-cyan-300 text-xs uppercase tracking-[0.1em]">Stripe (Payment Processing)</h3>
            <p className="text-xs text-zinc-300">
              PCI DSS Level 1 certified payment processor. Stripe may place strictly necessary anti-fraud cookies during
              checkout at <code className="markdown-inline-code">/pricing</code>. Card numbers never touch our servers.{' '}
              <a
                href="https://stripe.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline hover:text-cyan-100"
              >
                stripe.com/privacy
              </a>
            </p>
          </div>
          <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1.5">
            <h3 className="font-bold text-purple-300 text-xs uppercase tracking-[0.1em]">
              Server-Side AI &amp; Edge Infrastructure
            </h3>
            <p className="text-xs text-zinc-300">
              All AI inference, voice synthesis, and edge tool requests are routed server-to-server via My Mickey
              AI&rsquo;s platform bindings on Cloudflare Workers. Upstream AI and diagnostic providers never set browser
              cookies on your device and never receive your password or billing card details.
            </p>
          </div>
        </div>
      </LegalSection>

      {/* 5. Local Storage */}
      <LegalSection title="5. Local Storage & Client-Side Data" accent="amber">
        <p>
          In addition to cookies, My Mickey AI uses browser <code className="markdown-inline-code">localStorage</code>{' '}
          for client-side workspace features across <code className="markdown-inline-code">/mint</code>,{' '}
          <code className="markdown-inline-code">/tools</code>, and <code className="markdown-inline-code">/lab</code>:
        </p>
        <LegalTable
          headers={['Key', 'Module', 'Data Stored', 'Purpose']}
          rows={[
            [<code key="1" className="markdown-inline-code">mickey_visitor_id</code>, 'All pages', 'Anonymous UUID', 'Link first-party session telemetry'],
            [<code key="2" className="markdown-inline-code">mickey_memory_vault</code>, '/mint', 'User-saved facts & context', 'Unified Memory Vault (user-editable & deletable)'],
            [<code key="3" className="markdown-inline-code">mickey_voice_prefs</code>, '/mint Live Voice', 'Voice profile choice', 'Persist selected Male/Female Live Voice'],
            [<code key="4" className="markdown-inline-code">mickey_cookie_consent</code>, 'All pages', 'Consent JSON flags', 'Remember your cookie preferences'],
            [<code key="5" className="markdown-inline-code">mickey_chat_draft</code>, '/mint', 'Unsent composer draft', 'Prevent accidental message loss'],
          ]}
        />
        <LegalCallout accent="amber" title="How to Clear Local Storage">
          <p>
            You can clear all locally stored items anytime through your browser&rsquo;s Site Data settings or inside
            My Mickey AI&rsquo;s Memory &amp; Settings controls. Clearing local storage resets device preferences without
            deleting your server-side account.
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 6. Regional Cookie Compliance */}
      <LegalSection title="6. Regional Cookie Compliance" accent="violet">
        <p>
          In addition to EU/EEA ePrivacy &amp; GDPR and California CCPA/CPRA rules, My Mickey AI complies with regional
          data protection frameworks:
        </p>
        <div className="space-y-3">
          <div className="rounded-xl border border-violet-400/25 bg-violet-950/15 p-4 space-y-1">
            <h3 className="font-bold text-purple-300 text-xs uppercase tracking-[0.12em]">
              Thailand — PDPA (B.E. 2562 / 2019)
            </h3>
            <p className="text-xs text-zinc-300">
              We rely on <strong>consent</strong> for non-essential analytics/functional cookies and{' '}
              <strong>contract performance / legitimate interest</strong> for strictly necessary cookies. Thai users may
              withdraw consent anytime without affecting prior lawful processing. Supervisory authority: Personal Data
              Protection Committee (PDPC) —{' '}
              <a
                href="https://www.pdpc.or.th"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline hover:text-cyan-100"
              >
                www.pdpc.or.th
              </a>
              .
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/15 p-4 space-y-1">
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em]">
              Singapore — PDPA (2012, amended 2020)
            </h3>
            <p className="text-xs text-zinc-300">
              We provide clear notice of cookie purposes and obtain consent for optional cookies in alignment with
              PDPC Advisory Guidelines. Supervisory authority: Personal Data Protection Commission (PDPC) —{' '}
              <a
                href="https://www.pdpc.gov.sg"
                target="_blank"
                rel="noopener noreferrer"
                className="text-cyan-300 underline hover:text-cyan-100"
              >
                www.pdpc.gov.sg
              </a>
              .
            </p>
          </div>
          <div className="rounded-xl border border-amber-400/25 bg-amber-950/15 p-4 space-y-1">
            <h3 className="font-bold text-amber-300 text-xs uppercase tracking-[0.12em]">
              United Arab Emirates — PDPL (Federal Decree-Law No. 45 of 2021)
            </h3>
            <p className="text-xs text-zinc-300">
              Non-essential cookies rely on user consent, while strictly necessary cookies operate on contract/security
              grounds. Any cross-border processing adheres to Article 22 safeguards under the UAE Data Office.
            </p>
          </div>
        </div>
      </LegalSection>

      {/* 7. Managing Your Cookie Preferences */}
      <LegalSection title="7. Managing Your Cookie Preferences" accent="cyan">
        <div className="space-y-4">
          <div className="rounded-xl border border-cyan-400/30 bg-cyan-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="font-bold text-cyan-200 text-xs uppercase tracking-[0.14em]">
                7.1 On-Site Cookie Controls
              </div>
              <p className="text-xs text-zinc-300">
                Current status: Necessary <strong className="text-emerald-300">ON</strong> · Analytics{' '}
                <strong className={prefs.analytics ? 'text-emerald-300' : 'text-amber-300'}>
                  {prefs.analytics ? 'ON' : 'OFF'}
                </strong>{' '}
                · Functional{' '}
                <strong className={prefs.functional ? 'text-emerald-300' : 'text-amber-300'}>
                  {prefs.functional ? 'ON' : 'OFF'}
                </strong>
              </p>
            </div>
            <button
              type="button"
              onClick={() => setPrefsOpen(true)}
              className="px-4 py-2.5 rounded-xl border border-cyan-400/60 bg-cyan-500/15 hover:bg-cyan-400/25 hover:border-cyan-300 text-xs font-bold uppercase tracking-[0.14em] text-cyan-100 hover:text-white transition-all shrink-0"
            >
              Manage Cookie Preferences
            </button>
          </div>

          {savedNotice && (
            <div
              role="status"
              className="rounded-xl border border-emerald-400/40 bg-emerald-950/30 px-4 py-2.5 text-xs text-emerald-200 flex items-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" aria-hidden="true" />
              <span>Your cookie preferences have been saved.</span>
            </div>
          )}

          <div>
            <h3 className="font-bold text-white text-xs uppercase tracking-[0.12em] mb-2">7.2 Browser Controls</h3>
            <div className="grid sm:grid-cols-2 gap-2.5">
              {[
                ['Google Chrome', 'Settings → Privacy and Security → Cookies and other site data'],
                ['Mozilla Firefox', 'Settings → Privacy & Security → Cookies and Site Data'],
                ['Safari', 'Settings / Preferences → Privacy → Manage Website Data'],
                ['Microsoft Edge', 'Settings → Cookies and site permissions → Manage and delete cookies'],
              ].map(([browser, steps]) => (
                <div key={browser} className="rounded-lg border border-white/10 bg-black/25 p-3">
                  <div className="font-semibold text-cyan-200 text-xs">{browser}</div>
                  <div className="text-[11.5px] text-zinc-400 mt-0.5">{steps}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="font-bold text-white text-xs uppercase tracking-[0.12em]">7.3 Signals &amp; Opt-Out</h3>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
              <li>
                <strong className="text-white">Do Not Track (DNT):</strong> Because there is no uniform industry
                standard, My Mickey AI does not currently alter behavior for browser DNT headers, though we never run
                third-party ad tracking.
              </li>
              <li>
                <strong className="text-white">Global Privacy Control (GPC):</strong> Learn more at{' '}
                <a
                  href="https://globalprivacycontrol.org"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-cyan-300 underline hover:text-cyan-100"
                >
                  globalprivacycontrol.org
                </a>
                .
              </li>
            </ul>
          </div>

          <LegalCallout accent="amber" title="Important Note">
            <p>
              Blocking strictly necessary cookies may prevent optional account login, Google OAuth, 2FA verification,
              and Stripe billing portal sessions from functioning properly.
            </p>
          </LegalCallout>
        </div>
      </LegalSection>

      {/* 8. Updates */}
      <LegalSection title="8. Updates to This Policy" accent="emerald">
        <p>
          We may update this Cookie Policy periodically to reflect technical improvements or regulatory changes.
          Updates will appear at <code className="markdown-inline-code">https://mymickey.ai/cookies</code> with a
          revised effective date.
        </p>
      </LegalSection>

      {/* 9. Contact */}
      <LegalSection title="9. Contact Us About Cookies" accent="violet">
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Privacy Team:</strong>{' '}
              <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                privacy@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-white">Data Protection Officer:</strong>{' '}
              <a href="mailto:dpo@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                dpo@mymickey.ai
              </a>
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-white">Support:</strong>{' '}
              <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                support@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-white">Website:</strong>{' '}
              <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                https://mymickey.ai
              </a>
            </p>
          </div>
        </div>
      </LegalSection>

      {/* Cookie Preferences Dark HUD Modal */}
      {prefsOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cookie-prefs-title"
          className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setPrefsOpen(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl bg-[#050912]/95 border border-cyan-400/35 shadow-[0_24px_70px_rgba(0,0,0,0.85)] overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="h-[1px] w-full bg-gradient-to-r from-[#00f0ff]/85 via-violet-400/60 to-[#00ff88]/80" />
            <div className="px-5 py-4 border-b border-white/10 flex items-center justify-between">
              <h3 id="cookie-prefs-title" className="text-sm font-bold uppercase tracking-[0.14em] text-cyan-200">
                Cookie Preferences
              </h3>
              <button
                type="button"
                onClick={() => setPrefsOpen(false)}
                aria-label="Close cookie preferences"
                className="p-1.5 rounded-lg border border-white/10 bg-white/[0.04] text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="p-5 space-y-4 text-xs text-[#dbeafe]">
              <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/15 p-3.5 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-emerald-300">Strictly Necessary</div>
                  <p className="text-zinc-400 text-[11px] mt-0.5">Required for auth sessions, OAuth, and security.</p>
                </div>
                <span className="text-[10px] font-bold uppercase tracking-[0.14em] text-emerald-300 shrink-0">
                  Always On
                </span>
              </div>

              <label className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-bold text-cyan-200">First-Party Analytics</div>
                  <p className="text-zinc-400 text-[11px] mt-0.5">Self-hosted D1 page and feature health telemetry.</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.analytics}
                  onChange={(e) => setPrefs((p) => ({ ...p, analytics: e.target.checked }))}
                  className="h-4 w-4 accent-cyan-400 cursor-pointer"
                />
              </label>

              <label className="rounded-xl border border-white/10 bg-white/[0.02] p-3.5 flex items-center justify-between gap-3 cursor-pointer">
                <div>
                  <div className="font-bold text-purple-200">Functional Preferences</div>
                  <p className="text-zinc-400 text-[11px] mt-0.5">Voice selection, persona state, and HUD preferences.</p>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.functional}
                  onChange={(e) => setPrefs((p) => ({ ...p, functional: e.target.checked }))}
                  className="h-4 w-4 accent-purple-400 cursor-pointer"
                />
              </label>
            </div>
            <div className="px-5 py-3.5 border-t border-white/10 bg-black/35 flex flex-wrap items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => persistPrefs({ necessary: true, analytics: false, functional: false })}
                className="px-3.5 py-2 rounded-lg border border-white/15 bg-white/[0.04] text-[11px] font-bold uppercase tracking-[0.12em] text-slate-200 hover:border-amber-400/50 hover:text-white"
              >
                Essential Only
              </button>
              <button
                type="button"
                onClick={() => persistPrefs(prefs)}
                className="px-4 py-2 rounded-lg border border-cyan-400/60 bg-cyan-500/20 hover:bg-cyan-400/30 text-[11px] font-bold uppercase tracking-[0.14em] text-cyan-100 hover:text-white"
              >
                Save Preferences
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Legal Article Reference Modal */}
      <LegalArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />
    </div>
  );
}
