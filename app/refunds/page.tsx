import type { Metadata } from 'next';
import Link from 'next/link';
import { AlertCircle, CreditCard, DollarSign, Shield } from 'lucide-react';
import StandaloneHudShell from '../_components/StandaloneHudShell';
import { LegalCallout, LegalSection, LegalTable } from '../_components/LegalHudPrimitives';

export const metadata: Metadata = {
  title: 'Payments & Refunds Policy — My Mickey AI',
  description:
    'Payments, subscription billing, cancellation, and no-refund policy for My Mickey AI (https://mymickey.ai), operated by Digital Friend Zone.',
};

export default function PaymentsRefundsPage() {
  return (
    <StandaloneHudShell
      badge="LEGAL // PAYMENTS & REFUNDS"
      title="Payments & Refunds Policy"
      subtitle="Last updated: December 27, 2026 • Effective Date: December 27, 2026 · My Mickey AI (operated by Digital Friend Zone)"
      maxWidthClass="max-w-4xl"
    >
      <div className="space-y-6">
        {/* 1. Overview */}
        <LegalSection title="1. Overview" accent="cyan">
          <p>
            This Payments &amp; Refunds Policy explains the pricing plans, 7-day free trial terms, payment methods,
            billing procedures, cancellation process, and refund policy for{' '}
            <strong className="text-white">My Mickey AI</strong> (operated by{' '}
            <strong className="text-white">Digital Friend Zone</strong>) at{' '}
            <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
              https://mymickey.ai
            </a>
            . By starting a trial or purchasing a subscription plan, you agree to these terms.
          </p>
          <LegalCallout
            accent="cyan"
            title="Transparent Plans with a 7-Day Free Trial"
            iconNode={<DollarSign className="h-4 w-4 shrink-0" aria-hidden="true" />}
          >
            <p>
              All paid My Mickey AI plans begin with a <strong className="text-emerald-300">7-Day Free Trial</strong>{' '}
              so you can evaluate the workspace, 64+ live edge tools, AI Lab, and Live Voice before your first paid
              billing cycle begins. Manage or cancel anytime from your{' '}
              <Link href="/dashboard" className="text-cyan-300 underline hover:text-cyan-100">
                User Dashboard (/dashboard)
              </Link>
              .
            </p>
          </LegalCallout>
        </LegalSection>

        {/* 2. Pricing Structure */}
        <LegalSection title="2. Pricing Structure & Plan Tiers" accent="emerald">
          <LegalTable
            headers={['Plan', 'Price (USD)', 'Billing Cadence', 'Trial Period']}
            rows={[
              [<strong key="1" className="text-white">1 Month Plan</strong>, '$99 USD', 'Billed monthly', '7-Day Free Trial'],
              [<strong key="2" className="text-white">3 Months Plan</strong>, '$199 USD', 'Billed every 3 months', '7-Day Free Trial'],
              [<strong key="3" className="text-white">6 Months Plan</strong>, '$249 USD', 'Billed every 6 months', '7-Day Free Trial'],
              [<strong key="4" className="text-cyan-300">1 Year Plan (Best Value)</strong>, '$299 USD', 'Billed annually', '7-Day Free Trial'],
            ]}
          />

          <div className="space-y-2 pt-1">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">2.1 What&rsquo;s Included</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {[
                ['AI Workspace (/mint)', 'Full-speed streaming chat, file & vision analysis, image creation, and personas.'],
                ['64+ Live Edge Tools (/tools)', 'Real-time HTTP/DNS diagnostics, WHOIS, threat intelligence, market & Web Crypto tools.'],
                ['AI Lab Studio (/lab)', 'Image generation playground, debate & battle arenas, space feeds, and experimental tools.'],
                ['Live Voice Calls', 'Full-duplex voice sessions with selectable male and female voices.'],
                ['Unified Memory Vault', 'Cross-session persistent memory and Dashboard usage analytics.'],
                ['Priority Support', 'Direct billing and technical support via support@mymickey.ai.'],
              ].map(([heading, desc]) => (
                <div key={heading} className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1">
                  <div className="font-bold text-cyan-200 text-xs">{heading}</div>
                  <p className="text-[11.5px] text-zinc-300">{desc}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">2.2 Free Trial &amp; Guest Access</h3>
            <p className="text-zinc-300">
              You can explore core My Mickey AI capabilities directly and evaluate Pro features through the 7-Day Free
              Trial on{' '}
              <Link href="/pricing" className="text-cyan-300 underline hover:text-cyan-100">
                /pricing
              </Link>
              . Paid plans fund ad-free high-speed global edge compute, real-time external API integrations, data
              privacy protections, and continuous platform development.
            </p>
          </div>
        </LegalSection>

        {/* 3. Payment Methods */}
        <LegalSection title="3. Payment Methods & Security" accent="violet">
          <div className="flex items-center gap-2 text-purple-300 font-bold text-xs uppercase tracking-[0.12em]">
            <CreditCard className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Accepted Payment Methods</span>
          </div>
          <div className="grid sm:grid-cols-3 gap-3">
            {[
              ['Credit & Debit Cards', 'Visa, MasterCard, American Express, Discover, and supported international cards via Stripe.'],
              ['Digital Wallets', 'Supported express wallets offered at Stripe Checkout depending on your region and device.'],
              ['Global Payments', 'Payments accepted from most countries worldwide in USD.'],
            ].map(([title, desc]) => (
              <div key={title} className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1">
                <div className="font-semibold text-white text-xs">{title}</div>
                <p className="text-[11.5px] text-zinc-300">{desc}</p>
              </div>
            ))}
          </div>

          <LegalCallout
            accent="emerald"
            title="PCI DSS Level 1 Secure Payment Guarantee"
            iconNode={<Shield className="h-4 w-4 shrink-0" aria-hidden="true" />}
          >
            <p>
              All payments are processed exclusively through <strong className="text-white">Stripe</strong> (PCI DSS
              Level 1 certified) over TLS-encrypted connections. Your full credit card number and CVV are never stored
              on My Mickey AI servers.
            </p>
          </LegalCallout>
        </LegalSection>

        {/* 4. Billing Terms */}
        <LegalSection title="4. Billing Terms, Renewals & Taxes" accent="cyan">
          <div className="space-y-4">
            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-[0.12em] mb-1.5">
                4.1 Subscription Billing &amp; 7-Day Trial Conversion
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
                <li>Your 7-day free trial starts immediately upon completing Stripe Checkout.</li>
                <li>
                  If you cancel before the 7-day trial ends via <code className="markdown-inline-code">/dashboard</code>,
                  you will not be charged for the subscription period.
                </li>
                <li>
                  Unless cancelled prior to renewal, subscriptions automatically renew at the end of your chosen billing
                  interval (1 month, 3 months, 6 months, or 1 year) so your access continues uninterrupted.
                </li>
                <li>Invoices and billing receipts are always accessible inside your User Dashboard and via Stripe.</li>
              </ul>
            </div>

            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-[0.12em] mb-1.5">4.2 Payment Failures</h3>
              <div className="grid sm:grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-amber-400/25 bg-amber-950/15 p-3 text-xs text-zinc-200">
                  <strong className="text-amber-300 block mb-1">Checkout Decline</strong>
                  If an initial card authorization fails, paid access is not activated and you may retry immediately
                  with another method.
                </div>
                <div className="rounded-xl border border-amber-400/25 bg-amber-950/15 p-3 text-xs text-zinc-200">
                  <strong className="text-amber-300 block mb-1">Past-Due Renewal</strong>
                  Stripe may automatically retry a failed renewal and notify you by email to update your payment method.
                </div>
                <div className="rounded-xl border border-cyan-400/25 bg-cyan-950/15 p-3 text-xs text-zinc-200">
                  <strong className="text-cyan-300 block mb-1">Update Anytime</strong>
                  Update your card or billing details anytime through the Stripe Billing Portal in{' '}
                  <Link href="/dashboard" className="text-cyan-300 underline">
                    /dashboard
                  </Link>
                  .
                </div>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-white text-xs uppercase tracking-[0.12em] mb-1.5">
                4.3 Currency &amp; Applicable Taxes
              </h3>
              <ul className="list-disc pl-5 space-y-1 text-zinc-300">
                <li>All listed prices are in <strong className="text-white">USD (United States Dollars)</strong>.</li>
                <li>Your issuing bank may assess foreign currency conversion fees for non-USD cards.</li>
                <li>Applicable sales tax, VAT, or GST may be calculated and displayed prior to completing checkout.</li>
              </ul>
            </div>
          </div>
        </LegalSection>

        {/* 5. NO REFUND POLICY */}
        <LegalSection title="5. No Refund Policy" accent="rose">
          <LegalCallout
            accent="rose"
            title="All Completed Charges Are Final and Non-Refundable"
            iconNode={<AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />}
          >
            <p className="font-semibold text-rose-200">
              MY MICKEY AI (DIGITAL FRIEND ZONE) DOES NOT OFFER REFUNDS ONCE A PAID BILLING CHARGE HAS BEEN PROCESSED.
            </p>
            <p>
              All completed subscription charges, renewal charges, and digital service fees are{' '}
              <strong className="text-white">final, non-refundable, and non-transferable</strong>, except where
              explicitly required by mandatory local consumer protection law.
            </p>
          </LegalCallout>

          <div className="space-y-3">
            <h3 className="font-bold text-rose-300 text-xs uppercase tracking-[0.12em]">
              5.1 Rationale for Our No-Refund Policy
            </h3>
            <ol className="list-decimal pl-5 space-y-1.5 text-zinc-300">
              <li>
                <strong className="text-white">7-Day Free Trial Provided Upfront:</strong> Every plan includes a 7-day
                trial so you can test the entire platform risk-free before any charge occurs.
              </li>
              <li>
                <strong className="text-white">Immediate Digital Delivery:</strong> Full AI compute, edge tools, voice
                synthesis, and media generation resources are provisioned and consumed immediately upon activation.
              </li>
              <li>
                <strong className="text-white">Real-Time Compute Costs:</strong> AI tokens, voice minutes, and external
                diagnostic API queries cannot be &ldquo;returned&rdquo; once executed.
              </li>
              <li>
                <strong className="text-white">Transparent Pricing:</strong> All plan rates, renewal cadences, and
                cancellation controls are clearly disclosed before checkout.
              </li>
            </ol>
          </div>

          <div className="space-y-2">
            <h3 className="font-bold text-rose-300 text-xs uppercase tracking-[0.12em]">
              5.2 Non-Refundable Circumstances
            </h3>
            <p className="text-zinc-300">Refunds are not issued for:</p>
            <ul className="list-disc pl-5 space-y-1 text-zinc-300">
              <li>Change of mind or failure to cancel prior to the end of the 7-day trial or renewal date</li>
              <li>Unused time remaining in an active billing cycle (no partial or pro-rated refunds)</li>
              <li>Dissatisfaction with AI outputs, lack of usage, or unimplemented feature requests</li>
              <li>Account suspension or termination caused by violations of our Terms of Service</li>
            </ul>
          </div>

          <LegalCallout accent="cyan" title="5.3 Need Assistance Instead?">
            <p>
              If you hit a technical issue or billing question, please contact{' '}
              <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                support@mymickey.ai
              </a>{' '}
              or{' '}
              <a href="mailto:billing@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                billing@mymickey.ai
              </a>
              — we are glad to troubleshoot issues, help manage your plan, or review verified billing errors.
            </p>
          </LegalCallout>
        </LegalSection>

        {/* 6. Cancellation & Access Management */}
        <LegalSection title="6. Cancellation & Access Management" accent="emerald">
          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-2">
              <div className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em]">
                Method 1: Self-Serve Dashboard Portal
              </div>
              <ol className="list-decimal pl-4 space-y-1 text-xs text-zinc-300">
                <li>
                  Sign in at{' '}
                  <Link href="/login" className="text-cyan-300 underline">
                    /login
                  </Link>{' '}
                  and open{' '}
                  <Link href="/dashboard" className="text-cyan-300 underline">
                    /dashboard
                  </Link>
                </li>
                <li>Open the Billing &amp; Subscription section</li>
                <li>Click &ldquo;Manage Billing&rdquo; to open the Stripe Customer Portal</li>
                <li>Select Cancel Subscription to stop future renewals immediately</li>
              </ol>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-2">
              <div className="font-bold text-cyan-300 text-xs uppercase tracking-[0.12em]">
                Method 2: Email Billing Support
              </div>
              <p className="text-xs text-zinc-300">
                Email{' '}
                <a href="mailto:billing@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                  billing@mymickey.ai
                </a>{' '}
                from your registered account email with the subject{' '}
                <strong className="text-white">&ldquo;CANCEL SUBSCRIPTION&rdquo;</strong> at least 24 hours before your
                next renewal date.
              </p>
            </div>
          </div>

          <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
            <li>
              <strong className="text-white">End-of-Period Access:</strong> When you cancel a paid subscription, no
              future renewal charges occur and your paid features remain available through the end of the current paid
              period.
            </li>
            <li>
              <strong className="text-white">No Pro-Rated Refund:</strong> Cancelling stops future charges but does not
              refund the current billing period.
            </li>
            <li>
              <strong className="text-white">Re-Subscribing:</strong> You can reactivate or select a different plan
              anytime at{' '}
              <Link href="/pricing" className="text-cyan-300 underline hover:text-cyan-100">
                /pricing
              </Link>
              .
            </li>
          </ul>
        </LegalSection>

        {/* 7. Chargebacks and Disputes */}
        <LegalSection title="7. Chargebacks and Billing Disputes" accent="amber">
          <LegalCallout accent="amber" title="7.1 Contact Billing Support First">
            <p>
              Before initiating a chargeback or dispute with your card issuer, please contact{' '}
              <a href="mailto:billing@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                billing@mymickey.ai
              </a>
              . We investigate verified billing issues within 5–7 business days.
            </p>
          </LegalCallout>

          <div className="grid sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-rose-400/25 bg-rose-950/15 p-4 space-y-1.5">
              <h3 className="font-bold text-rose-300 text-xs uppercase tracking-[0.12em]">
                7.2 Improper Chargebacks
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-zinc-300">
                <li>Immediate suspension of platform access</li>
                <li>Permanent restriction on future accounts</li>
                <li>Submission of Stripe billing &amp; usage records to contest invalid disputes</li>
              </ul>
            </div>
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-950/15 p-4 space-y-1.5">
              <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em]">
                7.3 Legitimate Billing Errors
              </h3>
              <ul className="list-disc pl-4 space-y-1 text-xs text-zinc-300">
                <li>Verified duplicate charges for the same period</li>
                <li>Charges billed after confirmed cancellation</li>
                <li>Confirmed unauthorized card or account activity</li>
                <li>Documented payment processing errors</li>
              </ul>
            </div>
          </div>
        </LegalSection>

        {/* 8. Price Changes */}
        <LegalSection title="8. Price Changes" accent="cyan">
          <p>We reserve the right to adjust subscription pricing in the future. If pricing changes:</p>
          <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
            <li>Existing subscribers will receive at least 30 days advance notice by email before new rates apply to renewals.</li>
            <li>Active billing cycles already paid are never retroactively adjusted.</li>
            <li>You may cancel prior to your next renewal date if you do not agree to updated rates.</li>
          </ul>
        </LegalSection>

        {/* 9. Contact Billing Support */}
        <LegalSection title="9. Contact Billing Support" accent="violet">
          <div className="grid sm:grid-cols-2 gap-3 text-xs">
            <div className="space-y-1.5">
              <p>
                <strong className="text-white">Billing Support:</strong>{' '}
                <a href="mailto:billing@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                  billing@mymickey.ai
                </a>
              </p>
              <p>
                <strong className="text-white">General Support:</strong>{' '}
                <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                  support@mymickey.ai
                </a>
              </p>
            </div>
            <div className="space-y-1.5">
              <p>
                <strong className="text-white">Website:</strong>{' '}
                <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                  https://mymickey.ai
                </a>
              </p>
              <p className="text-zinc-400">
                Response time: 24–48 business hours (Monday–Friday, excluding holidays).
              </p>
            </div>
          </div>
        </LegalSection>
      </div>
    </StandaloneHudShell>
  );
}
