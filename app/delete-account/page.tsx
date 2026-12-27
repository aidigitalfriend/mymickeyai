import type { Metadata } from 'next';
import Link from 'next/link';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import DeleteAccountActionCard from '@/components/DeleteAccountActionCard';

export const metadata: Metadata = {
  title: 'Account & Data Deletion — My Mickey AI',
  description:
    'Request permanent deletion of your My Mickey AI account and associated personal data for web (https://mymickey.ai) and Android (ai.mymickey.app).',
};

export default function DeleteAccountPage() {
  return (
    <StandaloneHudShell
      badge="DATA SAFETY // ACCOUNT DELETION"
      title="Account & Data Deletion"
      subtitle="My Mickey AI (https://mymickey.ai · Android App: ai.mymickey.app) — Permanent account and personal data removal guide"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-6 text-xs sm:text-[13px] leading-relaxed text-zinc-300">
        {/* Section 1: App & Developer Overview */}
        <section className="rounded-xl border border-cyan-400/25 bg-white/[0.02] p-5 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-cyan-300 border-b border-cyan-400/25 pb-1.5">
            1. My Mickey AI Account &amp; Data Deletion Policy
          </h2>
          <p>
            This page applies to the <strong className="text-cyan-300">My Mickey AI</strong> web
            platform (<code className="markdown-inline-code">https://mymickey.ai</code>) and the{' '}
            <strong className="text-cyan-300">My Mickey AI</strong> Android application (package{' '}
            <code className="markdown-inline-code">ai.mymickey.app</code>), developed and operated by{' '}
            <strong className="text-white">My Mickey AI</strong>. You can permanently delete your
            account and associated data at any time using either self-service deletion or by emailing
            our support team.
          </p>
        </section>

        {/* Section 2: Steps to Request Account Deletion */}
        <section className="rounded-xl border border-emerald-400/25 bg-white/[0.02] p-5 space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-emerald-300 border-b border-emerald-400/25 pb-1.5">
            2. Steps to Request Account Deletion
          </h2>
          <div className="space-y-3">
            <div className="rounded-lg border border-white/10 bg-black/20 p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-emerald-300">
                Option A — Self-Service (In-App or Web)
              </h3>
              <ol className="list-decimal pl-5 space-y-1 text-zinc-300">
                <li>
                  Sign in to your account at{' '}
                  <Link href="/login" className="text-cyan-300 underline hover:text-cyan-200">
                    /login
                  </Link>
                  .
                </li>
                <li>
                  Open your{' '}
                  <Link href="/dashboard" className="text-cyan-300 underline hover:text-cyan-200">
                    User Dashboard (/dashboard)
                  </Link>{' '}
                  and select the <strong className="text-white">Security &amp; 2FA</strong> tab.
                </li>
                <li>
                  Click <strong className="text-rose-300">Delete Account</strong> (or use the
                  self-service form below once signed in) and type{' '}
                  <code className="markdown-inline-code">DELETE</code> to confirm permanent removal.
                </li>
              </ol>
            </div>

            <div className="rounded-lg border border-white/10 bg-black/20 p-3.5 space-y-1.5">
              <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-amber-300">
                Option B — Direct Email Request (If Unable to Sign In)
              </h3>
              <p>
                Email{' '}
                <a
                  href="mailto:support@mymickey.ai?subject=Account%20Deletion%20Request%20%E2%80%94%20My%20Mickey%20AI"
                  className="text-cyan-300 underline hover:text-cyan-200 font-semibold"
                >
                  support@mymickey.ai
                </a>{' '}
                from your registered account email address with the subject line{' '}
                <strong className="text-amber-200">
                  &ldquo;Account Deletion Request — My Mickey AI&rdquo;
                </strong>
                . Once ownership is verified, we will permanently delete your account and confirm
                completion within <strong className="text-white">7 business days</strong>.
              </p>
            </div>
          </div>
        </section>

        {/* Interactive Self-Service Deletion Card */}
        <DeleteAccountActionCard />

        {/* Section 3: Data Permanently Deleted */}
        <section className="rounded-xl border border-purple-400/25 bg-white/[0.02] p-5 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-purple-300 border-b border-purple-400/25 pb-1.5">
            3. Data Permanently Deleted
          </h2>
          <p>
            Upon completing an account deletion request, the following data associated with your
            account is permanently removed from our active systems:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-purple-200">User Profile &amp; Credentials:</strong> Display
              name, email address, salted cryptographic password hash, and Google OAuth account link.
            </li>
            <li>
              <strong className="text-purple-200">Sessions &amp; Security Configuration:</strong> All
              active device sessions, password reset tokens, TOTP two-factor authentication secrets,
              and single-use backup recovery codes.
            </li>
            <li>
              <strong className="text-purple-200">Conversations, Memory &amp; Usage Logs:</strong>{' '}
              Account-linked chat history, saved Unified Memory Vault entries, and account usage
              analytics logs.
            </li>
            <li>
              <strong className="text-purple-200">Local Device Data:</strong> Preferences or cached
              memories stored locally on your device can also be cleared immediately inside the app
              settings or via Android App Storage.
            </li>
          </ul>
        </section>

        {/* Section 4: Data Retained & Retention Period */}
        <section className="rounded-xl border border-amber-400/25 bg-white/[0.02] p-5 space-y-2.5">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-amber-300 border-b border-amber-400/25 pb-1.5">
            4. Data Retained &amp; Retention Period
          </h2>
          <ul className="list-disc pl-5 space-y-2">
            <li>
              <strong className="text-amber-200">Financial &amp; Billing Records (Up to 7 Years):</strong>{' '}
              Transaction receipts, subscription billing history, and Stripe invoices required to
              comply with tax, accounting, anti-fraud, and financial regulations are retained solely
              for the legally mandated retention period (typically up to 7 years via Stripe) and are{' '}
              <strong>never</strong> used for advertising, marketing, or AI model training.
            </li>
            <li>
              <strong className="text-amber-200">Security &amp; Deletion Audit Logs (30–90 Days):</strong>{' '}
              Minimal security and deletion-verification audit records are retained temporarily to
              prevent abuse and verify compliance, then automatically purged or anonymized within{' '}
              <strong className="text-white">30–90 days</strong>.
            </li>
          </ul>
        </section>

        {/* Navigation Links */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10 text-[11px] uppercase tracking-[0.14em]">
          <div className="flex flex-wrap items-center gap-4">
            <Link href="/home" className="text-cyan-300 hover:text-white transition-colors">
              Home
            </Link>
            <Link href="/dashboard" className="text-emerald-300 hover:text-white transition-colors">
              Dashboard
            </Link>
            <Link href="/privacy" className="text-purple-300 hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link href="/terms" className="text-amber-300 hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
          <a
            href="mailto:support@mymickey.ai"
            className="text-zinc-300 hover:text-cyan-300 transition-colors"
          >
            support@mymickey.ai
          </a>
        </div>
      </div>
    </StandaloneHudShell>
  );
}
