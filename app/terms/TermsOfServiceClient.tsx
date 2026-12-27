'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Shield } from 'lucide-react';
import {
  LegalArticleButton,
  LegalArticleModal,
  LegalCallout,
  LegalSection,
  LegalTable,
  type LegalArticleReference,
} from '../_components/LegalHudPrimitives';
import { TERMS_ARTICLES } from '../_components/legal-articles';

export default function TermsOfServiceClient() {
  const [selectedArticle, setSelectedArticle] = useState<LegalArticleReference | null>(null);

  return (
    <div className="space-y-6">
      {/* 1. Acceptance of Terms */}
      <LegalSection title="1. Acceptance of Terms" accent="cyan">
        <p>
          Welcome to <strong className="text-white">My Mickey AI</strong>, operated by{' '}
          <strong className="text-white">Digital Friend Zone</strong>. By accessing or using our platform at{' '}
          <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
            https://mymickey.ai
          </a>{' '}
          (including <code className="markdown-inline-code">/mint</code>,{' '}
          <code className="markdown-inline-code">/tools</code>, and <code className="markdown-inline-code">/lab</code>)
          or our Android application (<code className="markdown-inline-code">ai.mymickey.app</code>), you agree to be
          bound by these Terms of Service (&ldquo;Terms&rdquo;), our{' '}
          <Link href="/privacy" className="text-cyan-300 underline hover:text-cyan-100">
            Privacy Policy
          </Link>
          ,{' '}
          <Link href="/cookies" className="text-cyan-300 underline hover:text-cyan-100">
            Cookie Policy
          </Link>
          ,{' '}
          <Link href="/refunds" className="text-cyan-300 underline hover:text-cyan-100">
            Payments &amp; Refunds Policy
          </Link>
          , and all applicable laws and regulations.
        </p>

        <LegalCallout accent="rose" title="Important Notice" icon={AlertTriangle}>
          <p>
            If you do not agree to these Terms, you must not access or use our services. To create an account or
            purchase a paid subscription, you confirm that you are at least 18 years old (or the age of legal majority
            in your jurisdiction) and have the legal capacity to enter into this agreement.
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 2. Service Description */}
      <LegalSection title="2. Service Description" accent="emerald">
        <p>
          My Mickey AI operates an edge-native AI workspace deployed on Cloudflare Workers, uniting conversational AI,
          live voice calls, real-time diagnostic tools, and experimental creative modules:
        </p>

        <div className="grid sm:grid-cols-3 gap-3">
          <div className="rounded-xl border border-cyan-400/25 bg-black/25 p-4 space-y-1.5">
            <div className="font-bold text-cyan-300 text-xs uppercase tracking-[0.12em]">AI Workspace (/mint)</div>
            <p className="text-xs text-zinc-300">
              Real-time streaming chat, image &amp; file attachments, AI image creation, full-duplex Live Voice calls,
              selectable personas, and the Unified Memory Vault.
            </p>
          </div>
          <div className="rounded-xl border border-emerald-400/25 bg-black/25 p-4 space-y-1.5">
            <div className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em]">Tools Hub (/tools)</div>
            <p className="text-xs text-zinc-300">
              64+ autonomous tools including live HTTP reachability, DNS-over-HTTPS, WHOIS, threat intelligence, market
              &amp; news telemetry, Web Crypto, and virtual workspace code utilities.
            </p>
          </div>
          <div className="rounded-xl border border-violet-400/25 bg-black/25 p-4 space-y-1.5">
            <div className="font-bold text-purple-300 text-xs uppercase tracking-[0.12em]">AI Lab (/lab)</div>
            <p className="text-xs text-zinc-300">
              Experimental studio featuring image generation playground, multi-agent Debate &amp; Battle Arenas,
              space/astronomy feeds, creative audio/research experiments, and knowledge workflows.
            </p>
          </div>
        </div>

        <div className="space-y-2 pt-1">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
            2.1 Server-Side AI Processing &amp; Zero-Training Commitment
          </h3>
          <p className="text-zinc-300">
            All AI inference, voice processing, and tool calls are routed server-to-server using My Mickey AI&rsquo;s
            own enterprise API bindings—you never need third-party AI provider accounts.
          </p>
          <LegalCallout accent="emerald" title="Strict Zero-Training & Privacy Guarantee" icon={Shield}>
            <p>
              We do <strong>not</strong> sell, share, or license your personal data or prompts to any third party. We do{' '}
              <strong>not</strong> use your prompts, uploaded files, or conversations to train, fine-tune, or improve
              any AI model. No upstream AI engine receives your password, 2FA secrets, or payment card information.
            </p>
          </LegalCallout>
        </div>

        <p className="text-zinc-400 text-[11.5px]">
          We reserve the right to update, expand, suspend, or modify platform modules to maintain security, reliability,
          and edge performance.
        </p>
      </LegalSection>

      {/* 3. Pricing, Free Trial & Payments */}
      <LegalSection title="3. Pricing, 7-Day Free Trial & Billing" accent="cyan">
        <p>
          Core features are accessible without a mandatory account wall. Full Pro access is available via transparent
          USD subscription plans on{' '}
          <Link href="/pricing" className="text-cyan-300 underline hover:text-cyan-100">
            /pricing
          </Link>
          , each starting with a <strong className="text-emerald-300">7-Day Free Trial</strong>:
        </p>

        <LegalTable
          headers={['Plan', 'Price (USD)', 'Billing Cadence', 'Management']}
          rows={[
            ['1 Month Plan', '$99 USD', 'Monthly (after 7-day trial)', 'Cancel anytime in /dashboard'],
            ['3 Months Plan', '$199 USD', 'Every 3 months (after 7-day trial)', 'Cancel anytime in /dashboard'],
            ['6 Months Plan', '$249 USD', 'Every 6 months (after 7-day trial)', 'Cancel anytime in /dashboard'],
            ['1 Year Plan (Best Value)', '$299 USD', 'Annually (after 7-day trial)', 'Cancel anytime in /dashboard'],
          ]}
        />

        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li>Payments are processed securely through Stripe (PCI DSS Level 1 compliant).</li>
          <li>
            You may cancel during your 7-day trial or prior to any renewal cycle through your{' '}
            <Link href="/dashboard" className="text-cyan-300 underline hover:text-cyan-100">
              User Dashboard
            </Link>
            .
          </li>
          <li>
            All completed charges are final and non-refundable—see our{' '}
            <Link href="/refunds" className="text-cyan-300 underline hover:text-cyan-100 font-semibold">
              Payments &amp; Refunds Policy (/refunds)
            </Link>{' '}
            for complete billing and dispute terms.
          </li>
        </ul>
      </LegalSection>

      {/* 4. Account Responsibilities */}
      <LegalSection title="4. Account Responsibilities & Security" accent="violet">
        <div className="space-y-3">
          <div>
            <h3 className="font-bold text-purple-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              4.1 Account Security
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
              <li>Maintain the confidentiality of your password, OAuth login, and TOTP 2FA backup codes.</li>
              <li>Accept responsibility for all activity conducted under your authenticated account.</li>
              <li>
                Notify us promptly at{' '}
                <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline">
                  support@mymickey.ai
                </a>{' '}
                or revoke active sessions in <code className="markdown-inline-code">/dashboard</code> if you suspect
                unauthorized access.
              </li>
            </ul>
          </div>

          <LegalCallout accent="cyan" title="Platform Security Protections">
            <p>
              Passwords are salted and hashed with cryptographic Web Crypto primitives (never stored in plaintext).
              Sessions use SHA-256 hashed HttpOnly Secure cookies stored in Cloudflare D1, with optional TOTP
              Two-Factor Authentication, security activity logs, and one-click session revocation.
            </p>
          </LegalCallout>

          <div>
            <h3 className="font-bold text-purple-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              4.2 Account Suspension &amp; Deletion
            </h3>
            <p className="text-zinc-300">
              We may suspend or terminate accounts that violate these Terms, engage in fraud or unlawful activity, or
              abuse platform infrastructure. You may permanently delete your own account and data anytime via{' '}
              <Link href="/delete-account" className="text-cyan-300 underline hover:text-cyan-100">
                /delete-account
              </Link>
              .
            </p>
          </div>
        </div>
      </LegalSection>

      {/* 5. Acceptable Use Policy */}
      <LegalSection title="5. Acceptable Use Policy" accent="rose">
        <p>When using My Mickey AI, you agree NOT to:</p>
        <div className="grid sm:grid-cols-2 gap-2.5 text-xs">
          {[
            'Use the platform for any unlawful purpose or violate applicable local or international laws.',
            'Harass, threaten, abuse, defame, or harm any person or organization.',
            'Generate or distribute malware, phishing kits, exploits, or spam.',
            'Attempt to bypass rate limits, probe private/internal networks (SSRF), or compromise Cloudflare edge systems.',
            'Run Tools Hub diagnostics (WHOIS, DNS, HTTP reachability, threat scans) against hosts without lawful authorization.',
            'Scrape, crawl, resell, or share paid account credentials without authorization.',
            'Generate content infringing copyrights, trademarks, or third-party intellectual property.',
            'Create deceptive impersonations or non-consensual deepfakes without lawful disclosure.',
          ].map((rule) => (
            <div key={rule} className="rounded-xl border border-rose-400/20 bg-rose-950/15 px-3.5 py-2.5 text-rose-100/90">
              • {rule}
            </div>
          ))}
        </div>
        <p className="text-zinc-400 text-[11.5px]">
          Violations may result in immediate restriction or termination without refund. To report misuse or abuse, use{' '}
          <Link href="/reports" className="text-amber-300 underline hover:text-amber-200">
            /reports
          </Link>
          .
        </p>
      </LegalSection>

      {/* 6. Intellectual Property & AI Data Terms */}
      <LegalSection title="6. Intellectual Property & AI Data Processing Terms" accent="emerald">
        <div className="space-y-4">
          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1">6.1 Our Intellectual Property</h3>
            <p className="text-zinc-300">
              The My Mickey AI platform, branding, obsidian HUD design, software, and documentation are owned by
              Digital Friend Zone and protected by copyright, trademark, and trade secret laws.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1">6.2 Your Content &amp; AI Outputs</h3>
            <p className="text-zinc-300">
              You retain full ownership of the prompts, files, and inputs you submit. You grant us only the limited
              license strictly required to process, store, and deliver responses to you. Subject to compliance with
              these Terms, you may use AI-generated outputs for personal and commercial purposes; you remain responsible
              for reviewing outputs for accuracy and third-party rights compliance.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1">6.3 Unified Memory Vault</h3>
            <p className="text-zinc-300">
              Optional memories saved in your Unified Memory Vault are strictly scoped to your session/account, never
              shared across users, never used for model training, and fully editable or deletable by you at any time.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1">6.4 DMCA Copyright Compliance</h3>
            <p className="text-zinc-300">
              We respect intellectual property rights and comply with the{' '}
              <LegalArticleButton onClick={() => setSelectedArticle(TERMS_ARTICLES.dmca)}>
                Digital Millennium Copyright Act (DMCA)
              </LegalArticleButton>
              . Send valid copyright takedown notices to{' '}
              <a href="mailto:dmca@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                dmca@mymickey.ai
              </a>
              .
            </p>
          </div>
        </div>
      </LegalSection>

      {/* 7. Disclaimers & Limitations */}
      <LegalSection title="7. Disclaimers and Limitation of Liability" accent="amber">
        <LegalCallout accent="amber" title='7.1 "As Is" Service Disclaimer'>
          <p>
            MY MICKEY AI IS PROVIDED &ldquo;AS IS&rdquo; AND &ldquo;AS AVAILABLE&rdquo; WITHOUT WARRANTIES OF ANY KIND,
            EXPRESS OR IMPLIED, INCLUDING ACCURACY OF AI OUTPUTS, UNINTERRUPTED AVAILABILITY, OR FITNESS FOR A
            PARTICULAR PURPOSE.
          </p>
        </LegalCallout>

        <div className="space-y-1.5">
          <h3 className="font-bold text-amber-300 text-xs uppercase tracking-[0.12em]">7.2 AI Limitations</h3>
          <p className="text-zinc-300">
            AI responses may occasionally contain inaccuracies, omissions, or hallucinations. Outputs are informational
            only and do not constitute legal, medical, financial, or professional advice. Always independently verify
            critical information.
          </p>
        </div>

        <LegalCallout accent="rose" title="7.3 Limitation of Liability">
          <p>
            TO THE MAXIMUM EXTENT PERMITTED BY LAW, DIGITAL FRIEND ZONE AND MY MICKEY AI SHALL NOT BE LIABLE FOR
            INDIRECT, INCIDENTAL, SPECIAL, CONSEQUENTIAL, OR PUNITIVE DAMAGES, LOSS OF PROFITS OR DATA, OR AGGREGATE
            LIABILITY EXCEEDING THE AMOUNT YOU PAID US IN THE PRECEDING 12 MONTHS.
          </p>
          <p>
            See{' '}
            <LegalArticleButton onClick={() => setSelectedArticle(TERMS_ARTICLES.liability)}>
              Section 230 Protections
            </LegalArticleButton>{' '}
            for the applicable interactive computer service legal framework.
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 8. Dispute Resolution */}
      <LegalSection title="8. Dispute Resolution & Governing Law" accent="cyan">
        <div className="space-y-4">
          <div>
            <h3 className="font-bold text-cyan-300 text-xs uppercase tracking-[0.12em] mb-1">
              8.1 Informal Resolution
            </h3>
            <p className="text-zinc-300">
              Before initiating any formal dispute, please contact{' '}
              <a href="mailto:legal@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                legal@mymickey.ai
              </a>{' '}
              so we can work toward a prompt informal resolution.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-cyan-300 text-xs uppercase tracking-[0.12em] mb-1">
              8.2 Binding Arbitration &amp; Class Action Waiver
            </h3>
            <p className="text-zinc-300 mb-2">
              Except where prohibited by mandatory local law, unresolved disputes shall be resolved through individual
              binding{' '}
              <LegalArticleButton onClick={() => setSelectedArticle(TERMS_ARTICLES.arbitration)}>
                arbitration
              </LegalArticleButton>{' '}
              under American Arbitration Association (AAA) rules rather than in court or class actions. You may opt out
              within 30 days by sending written notice to{' '}
              <a href="mailto:legal@mymickey.ai" className="text-cyan-300 underline">
                legal@mymickey.ai
              </a>
              .
            </p>
          </div>

          <div>
            <h3 className="font-bold text-cyan-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              8.3 Governing Law &amp; Regional Jurisdiction Notes
            </h3>
            <p className="text-zinc-300 mb-2">
              These Terms are governed by the laws of the State of California, United States, without regard to conflict
              of law principles.
            </p>
            <LegalCallout accent="cyan" title="Regional Statutory Preservations">
              <ul className="list-disc pl-5 space-y-1.5 text-xs text-zinc-200">
                <li>
                  <strong className="text-white">Thailand:</strong> Nothing in these Terms limits your statutory rights
                  under Thailand&rsquo;s PDPA B.E. 2562 (2019), including recourse to Thai courts or the PDPC.
                </li>
                <li>
                  <strong className="text-white">Singapore:</strong> Nothing in these Terms limits your rights under
                  Singapore&rsquo;s PDPA 2012 or complaints to the PDPC of Singapore.
                </li>
                <li>
                  <strong className="text-white">United Arab Emirates:</strong> Nothing in these Terms limits your
                  rights under UAE Federal Decree-Law No. 45 of 2021 (PDPL), referrals to the UAE Data Office, or
                  mandatory local consumer protections.
                </li>
              </ul>
            </LegalCallout>
          </div>
        </div>
      </LegalSection>

      {/* 9. Changes */}
      <LegalSection title="9. Changes to These Terms" accent="emerald">
        <p>
          We may revise these Terms periodically. Material updates will be communicated via email (for registered
          accounts), platform notice, and an updated effective date at the top of{' '}
          <code className="markdown-inline-code">https://mymickey.ai/terms</code>. Continued use after updated Terms
          take effect constitutes acceptance.
        </p>
      </LegalSection>

      {/* 10. Contact */}
      <LegalSection title="10. Contact Information" accent="violet">
        <p className="font-semibold text-white">My Mickey AI Legal Department — Digital Friend Zone</p>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <p>
              <strong className="text-slate-300">Legal:</strong>{' '}
              <a href="mailto:legal@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                legal@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">Privacy:</strong>{' '}
              <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                privacy@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">Data Protection Officer:</strong>{' '}
              <a href="mailto:dpo@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                dpo@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">Support:</strong>{' '}
              <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                support@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">DMCA:</strong>{' '}
              <a href="mailto:dmca@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                dmca@mymickey.ai
              </a>
            </p>
          </div>
          <div className="space-y-1.5">
            <p>
              <strong className="text-slate-300">Thailand PDPA:</strong>{' '}
              <a href="mailto:pdpa-th@mymickey.ai" className="text-purple-300 underline hover:text-purple-100">
                pdpa-th@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">Singapore PDPA:</strong>{' '}
              <a href="mailto:pdpa-sg@mymickey.ai" className="text-emerald-300 underline hover:text-emerald-100">
                pdpa-sg@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">UAE PDPL:</strong>{' '}
              <a href="mailto:pdpl-uae@mymickey.ai" className="text-amber-300 underline hover:text-amber-100">
                pdpl-uae@mymickey.ai
              </a>
            </p>
            <p>
              <strong className="text-slate-300">Website:</strong>{' '}
              <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">
                https://mymickey.ai
              </a>
            </p>
          </div>
        </div>
      </LegalSection>

      <LegalArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />
    </div>
  );
}
