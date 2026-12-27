'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, Globe, Scale, Shield } from 'lucide-react';
import {
  LegalArticleButton,
  LegalArticleModal,
  LegalBadge,
  LegalCallout,
  LegalSection,
  LegalTable,
  type LegalArticleReference,
} from '../_components/LegalHudPrimitives';
import { PRIVACY_ARTICLES } from '../_components/legal-articles';

export default function PrivacyPolicyClient() {
  const [selectedArticle, setSelectedArticle] = useState<LegalArticleReference | null>(null);

  return (
    <div className="space-y-6">
      {/* Interactive Global Compliance Badge Bar */}
      <div className="flex flex-wrap gap-2">
        <LegalBadge
          icon={Shield}
          label="GDPR Compliant"
          accent="emerald"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.gdpr)}
        />
        <LegalBadge
          icon={Scale}
          label="CCPA / CPRA"
          accent="cyan"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.ccpa_cpra)}
        />
        <LegalBadge
          icon={Globe}
          label="CalOPPA"
          accent="amber"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.calOppa)}
        />
        <LegalBadge
          icon={AlertTriangle}
          label="COPPA"
          accent="rose"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.coppa)}
        />
        <LegalBadge
          icon={Shield}
          label="PIPEDA"
          accent="cyan"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pipeda)}
        />
        <LegalBadge
          icon={Shield}
          label="PDPA Thailand"
          accent="violet"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_thailand)}
        />
        <LegalBadge
          icon={Shield}
          label="PDPA Singapore"
          accent="emerald"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_singapore)}
        />
        <LegalBadge
          icon={Globe}
          label="UAE PDPL"
          accent="amber"
          onClick={() => setSelectedArticle(PRIVACY_ARTICLES.uae_pdpl)}
        />
      </div>

      {/* 1. Introduction */}
      <LegalSection title="1. Introduction & Global Compliance" accent="cyan">
        <p>
          Welcome to <strong className="text-white">My Mickey AI</strong>, operated by{' '}
          <strong className="text-white">Digital Friend Zone</strong> (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or
          &ldquo;us&rdquo;). This Privacy Policy explains how we collect, use, protect, and respect your information
          across <a href="https://mymickey.ai" className="text-cyan-300 underline hover:text-cyan-100">mymickey.ai</a>{' '}
          (including <code className="markdown-inline-code">/mint</code> AI Chat &amp; Voice Workspace,{' '}
          <code className="markdown-inline-code">/tools</code> Live Edge Tools Hub, and{' '}
          <code className="markdown-inline-code">/lab</code> AI Lab Studio) and our Android application (
          <code className="markdown-inline-code">ai.mymickey.app</code>).
        </p>

        <LegalCallout accent="emerald" title="No Mandatory Account · Play Store Data Safety" icon={Shield}>
          <p>
            <strong className="text-emerald-200">No account creation or sign-up is required</strong> to use core
            features of My Mickey AI. Microphone permission (<code className="markdown-inline-code">RECORD_AUDIO</code>)
            is used <strong>solely</strong> when you actively initiate voice dictation or a Live Voice Call. We{' '}
            <strong>never</strong> access or collect personal contacts, SMS/MMS messages, phone call logs, precise
            background GPS location, or third-party advertising identifiers.
          </p>
        </LegalCallout>

        <p>We align our privacy practices with global data protection frameworks (click any regulation for full legal reference):</p>
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.gdpr)}>
              GDPR (General Data Protection Regulation)
            </LegalArticleButton>{' '}
            — European Union / EEA &amp; UK GDPR
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.ccpa_cpra)}>
              CCPA / CPRA (California Consumer Privacy Act &amp; Privacy Rights Act)
            </LegalArticleButton>{' '}
            — California, United States
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.calOppa)}>
              CalOPPA (California Online Privacy Protection Act)
            </LegalArticleButton>{' '}
            — California, United States
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.coppa)}>
              COPPA (Children&rsquo;s Online Privacy Protection Act)
            </LegalArticleButton>{' '}
            — United States
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pipeda)}>
              PIPEDA (Personal Information Protection and Electronic Documents Act)
            </LegalArticleButton>{' '}
            — Canada
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_thailand)}>
              PDPA (Personal Data Protection Act B.E. 2562)
            </LegalArticleButton>{' '}
            — Thailand
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_singapore)}>
              PDPA (Personal Data Protection Act 2012)
            </LegalArticleButton>{' '}
            — Singapore
          </li>
          <li>
            <LegalArticleButton onClick={() => setSelectedArticle(PRIVACY_ARTICLES.uae_pdpl)}>
              PDPL (Federal Decree-Law No. 45 of 2021)
            </LegalArticleButton>{' '}
            — United Arab Emirates
          </li>
          <li>Privacy Act 1988 (Australia) &amp; LGPD (Brazil)</li>
        </ul>
      </LegalSection>

      {/* 2. Information We Collect */}
      <LegalSection title="2. Information We Collect & Android Permissions" accent="emerald">
        <div className="space-y-4">
          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              2.1 Information You Provide Directly
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
              <li>
                <strong className="text-white">Optional Account Identifiers:</strong> Name, email address, salted
                cryptographic password hash, or Google OAuth identity when you choose to sign up.
              </li>
              <li>
                <strong className="text-white">Billing Metadata:</strong> Subscription status and Stripe customer/invoice
                IDs. Full credit card numbers never touch our servers (handled directly by Stripe).
              </li>
              <li>
                <strong className="text-white">Workspace Inputs:</strong> Prompts, chat messages, uploaded images/files,
                virtual workspace code, and optional Trust &amp; Safety reports filed at{' '}
                <Link href="/reports" className="text-cyan-300 underline">
                  /reports
                </Link>
                .
              </li>
              <li>
                <strong className="text-white">Voice Audio (User-Initiated Only):</strong> Streamed solely while an
                active voice dictation or Live Voice Call is open; never recorded in the background.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              2.2 Information Collected Automatically (First-Party)
            </h3>
            <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
              <li>
                <strong className="text-white">Usage &amp; Telemetry:</strong> Page views, scroll/session metrics, tool
                and AI Lab invocations, token counts, and request latency stored first-party in Cloudflare D1.
              </li>
              <li>
                <strong className="text-white">Device &amp; Network Context:</strong> Browser type, OS, device class,
                hashed/edge IP metadata, and approximate country/city from Cloudflare edge headers (never precise GPS).
              </li>
              <li>
                <strong className="text-white">Security &amp; Audit Events:</strong> Sign-in timestamps, active session
                devices, 2FA verification events, and abuse prevention checks.
              </li>
            </ul>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              2.3 Unified Memory Vault
            </h3>
            <p className="text-zinc-300">
              Facts, preferences, and context saved in the Unified Memory Vault are stored locally on your device and/or
              scoped exclusively to your authenticated D1 account—never shared between users and fully inspectable,
              editable, and deletable by you anytime.
            </p>
          </div>

          <div>
            <h3 className="font-bold text-emerald-300 text-xs uppercase tracking-[0.12em] mb-1.5">
              2.4 Android App Permissions (<code className="markdown-inline-code">ai.mymickey.app</code>)
            </h3>
            <ul className="list-disc pl-5 space-y-1 text-zinc-300">
              <li>
                <code className="markdown-inline-code">INTERNET</code> &amp;{' '}
                <code className="markdown-inline-code">ACCESS_NETWORK_STATE</code> — Secure HTTPS/TLS connection to{' '}
                <code className="markdown-inline-code">https://mymickey.ai</code>.
              </li>
              <li>
                <code className="markdown-inline-code">RECORD_AUDIO</code> &amp;{' '}
                <code className="markdown-inline-code">MODIFY_AUDIO_SETTINGS</code> — Optional; used exclusively during
                user-initiated voice input or Live Voice Calls.
              </li>
            </ul>
          </div>
        </div>
      </LegalSection>

      {/* 3. How We Use Your Information */}
      <LegalSection title="3. How We Use Your Information" accent="cyan">
        <div className="grid sm:grid-cols-2 gap-3">
          {[
            ['3.1 Service Delivery', 'GDPR Art. 6(1)(b) — Contract', 'Operate /mint, /tools, /lab, Live Voice, accounts, Unified Memory Vault, and Stripe subscriptions.'],
            ['3.2 Reliability & Optimization', 'GDPR Art. 6(1)(f) — Legitimate Interest', 'Measure edge latency, troubleshoot errors, and improve HUD responsiveness using first-party analytics.'],
            ['3.3 Transactional & Opt-In Email', 'GDPR Art. 6(1)(b) / 6(1)(a)', 'Send welcome emails, login security alerts, password resets, and opt-in newsletter drops (unsubscribe anytime).'],
            ['3.4 Security & Legal Compliance', 'GDPR Art. 6(1)(c) / 6(1)(f)', 'Prevent fraud, enforce Acceptable Use, protect accounts with 2FA, and fulfill tax/regulatory obligations.'],
          ].map(([heading, basis, desc]) => (
            <div key={heading} className="rounded-xl border border-white/10 bg-black/25 p-4 space-y-1">
              <div className="font-bold text-cyan-300 text-xs uppercase tracking-[0.1em]">{heading}</div>
              <div className="text-[10.5px] text-emerald-300/90">{basis}</div>
              <p className="text-xs text-zinc-300 pt-0.5">{desc}</p>
            </div>
          ))}
        </div>
      </LegalSection>

      {/* 4. Data Sharing & CCPA Disclosure */}
      <LegalSection title="4. Data Sharing, Processors & No-Sale Commitment" accent="emerald">
        <LegalCallout accent="emerald" title="We Do Not Sell or Share Your Personal Information" icon={Shield}>
          <p>
            As defined under CCPA/CPRA (Cal. Civ. Code § 1798.140), My Mickey AI does <strong>not</strong> sell your
            personal information and does <strong>not</strong> share it for cross-context behavioral advertising. In the
            preceding 12 months, we have sold or shared zero categories of personal information.
          </p>
        </LegalCallout>

        <p className="text-zinc-300">We disclose limited operational data solely to bound sub-processors for business purposes:</p>
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li><strong className="text-white">Cloudflare (Workers, Edge Network &amp; D1 Database):</strong> Global hosting, HTTPS/TLS termination, and database storage.</li>
          <li><strong className="text-white">Stripe:</strong> PCI DSS Level 1 payment processing, invoicing, and subscription management.</li>
          <li><strong className="text-white">Resend:</strong> Transactional security, account, and opt-in newsletter email delivery.</li>
          <li><strong className="text-white">Enterprise AI &amp; Diagnostic APIs:</strong> Server-to-server inference and live edge tool lookups under zero-training enterprise API terms—never given your password, 2FA secrets, or payment card data.</li>
        </ul>

        <LegalTable
          headers={['CCPA/CPRA Category', 'Disclosed For Business Purpose To', 'Purpose']}
          rows={[
            ['A. Identifiers (name, email, IP metadata)', 'Cloudflare, Resend, Stripe', 'Authentication, security alerts, billing'],
            ['B & D. Commercial / Subscription Records', 'Stripe, Cloudflare D1', 'Checkout, invoices, plan access'],
            ['F & G. Internet Activity & Approx. IP Location', 'First-party Cloudflare D1 analytics', 'Reliability, security, dashboard stats'],
            ['H. Audio / Visual Inputs (user-initiated)', 'Enterprise AI/voice inference endpoints', 'Real-time voice & multimodal replies'],
            ['K. Workspace Preferences / Memory Vault', 'Not disclosed to third parties', 'User-controlled workspace personalization'],
          ]}
        />
      </LegalSection>

      {/* 5. Data Retention */}
      <LegalSection title="5. Data Retention" accent="cyan">
        <p>In accordance with GDPR storage limitation (Art. 5(1)(e)) and CPRA data minimization:</p>
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li><strong className="text-white">Account Profile, Sessions, 2FA &amp; Chat History:</strong> Retained while active and deleted promptly upon self-service deletion at <Link href="/delete-account" className="text-cyan-300 underline">/delete-account</Link> (processed within 7 business days for email requests).</li>
          <li><strong className="text-white">Local Memory Vault &amp; Preferences:</strong> Stored on your device until cleared by you.</li>
          <li><strong className="text-white">Usage &amp; First-Party Analytics Logs:</strong> 1–2 years or purged upon account deletion.</li>
          <li><strong className="text-white">Security &amp; Deletion Audit Logs:</strong> Purged or anonymized within 30–90 days.</li>
          <li><strong className="text-white">Financial &amp; Stripe Billing Records:</strong> Retained up to 7 years strictly as mandated by tax and accounting regulations.</li>
        </ul>
      </LegalSection>

      {/* 6. Your Privacy Rights */}
      <LegalSection title="6. Your Global Privacy Rights" accent="violet">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            ['Right to Access', 'Request a copy of the personal data we hold about you.'],
            ['Right to Correction', 'Correct inaccurate or incomplete profile information.'],
            ['Right to Deletion', 'Delete your account and associated data via /delete-account.'],
            ['Right to Portability', 'Receive your data in a structured, machine-readable format.'],
            ['Right to Object / Opt Out', 'Object to optional analytics or unsubscribe from updates anytime.'],
            ['Right to Withdraw Consent', 'Revoke optional consent without affecting prior lawful processing.'],
          ].map(([right, desc]) => (
            <div key={right} className="rounded-xl border border-white/10 bg-black/25 p-3.5 space-y-1">
              <div className="font-bold text-purple-300 text-xs">{right}</div>
              <p className="text-[11.5px] text-zinc-300">{desc}</p>
            </div>
          ))}
        </div>

        <LegalCallout accent="cyan" title="How to Exercise Your Rights">
          <p>
            Use self-service controls in{' '}
            <Link href="/dashboard" className="text-cyan-300 underline">
              /dashboard
            </Link>{' '}
            or{' '}
            <Link href="/delete-account" className="text-cyan-300 underline">
              /delete-account
            </Link>
            , or email{' '}
            <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline">
              privacy@mymickey.ai
            </a>
            . We verify identity before fulfilling requests and respond within 30 days (GDPR) or 45 days (CCPA/CPRA).
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 7. GDPR Compliance */}
      <LegalSection
        title="7. GDPR Compliance (EU / EEA & UK Users)"
        accent="emerald"
        badge={
          <LegalBadge
            icon={Shield}
            label="View GDPR Reference"
            accent="emerald"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.gdpr)}
          />
        }
      >
        <p>
          Digital Friend Zone (operating My Mickey AI) acts as the Data Controller for EU/EEA and UK users under
          Regulation (EU) 2016/679 (GDPR) and UK GDPR.
        </p>
        <LegalTable
          headers={['Processing Activity', 'GDPR Article 6 Lawful Basis']}
          rows={[
            ['Account, AI chat, Live Voice, Tools Hub & Stripe billing', 'Performance of a contract (Art. 6(1)(b))'],
            ['First-party reliability telemetry, fraud & 2FA security', 'Legitimate interests (Art. 6(1)(f))'],
            ['Newsletter updates & optional cookie preferences', 'Consent (Art. 6(1)(a)) — opt-in / revocable'],
            ['Tax invoices & mandatory legal responses', 'Legal obligation (Art. 6(1)(c))'],
          ]}
        />
        <p className="text-zinc-300">
          Cross-border transfers rely on European Commission Standard Contractual Clauses (SCCs), Data Processing
          Agreements, and encryption safeguards. Contact our DPO at{' '}
          <a href="mailto:dpo@mymickey.ai" className="text-cyan-300 underline">
            dpo@mymickey.ai
          </a>
          . You also retain the right to lodge a complaint with your local EU/UK supervisory authority (
          <a
            href="https://edpb.europa.eu/about-edpb/about-edpb/members_en"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-300 underline"
          >
            edpb.europa.eu
          </a>
          ).
        </p>
      </LegalSection>

      {/* 8. CCPA + CPRA Compliance */}
      <LegalSection
        title="8. CCPA & CPRA Compliance (California Residents)"
        accent="cyan"
        badge={
          <LegalBadge
            icon={Scale}
            label="View CCPA/CPRA Reference"
            accent="cyan"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.ccpa_cpra)}
          />
        }
      >
        <p>
          California residents hold the Right to Know/Access (§ 1798.110), Right to Delete (§ 1798.105), Right to
          Correct (§ 1798.106), Right to Opt-Out of Sale/Sharing (§ 1798.120 — we do not sell or share PI), Right to
          Limit Use of Sensitive Personal Information (§ 1798.121 — credentials and chat inputs are used strictly to
          deliver requested services), and Right to Non-Discrimination (§ 1798.125).
        </p>
        <p className="text-zinc-300">
          We do not collect biometric identifiers for identification, Social Security numbers, or education records, and
          we offer no financial incentives in exchange for retaining or selling personal information. Submit verifiable
          requests to{' '}
          <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline">
            privacy@mymickey.ai
          </a>{' '}
          with subject &ldquo;CCPA Request&rdquo; (acknowledged within 10 business days, fulfilled within 45 calendar
          days).
        </p>
      </LegalSection>

      {/* 9. CalOPPA Compliance */}
      <LegalSection
        title="9. CalOPPA Compliance & Do Not Track Disclosure"
        accent="amber"
        badge={
          <LegalBadge
            icon={Globe}
            label="View CalOPPA Reference"
            accent="amber"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.calOppa)}
          />
        }
      >
        <p>
          This Privacy Policy is conspicuously linked from the footer of every page on{' '}
          <code className="markdown-inline-code">mymickey.ai</code>. You may review or update your account details
          anytime in <Link href="/dashboard" className="text-cyan-300 underline">/dashboard</Link> or by emailing{' '}
          <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline">
            privacy@mymickey.ai
          </a>
          .
        </p>
        <LegalCallout accent="amber" title="Do Not Track (DNT) Disclosure (§ 22575(b)(5)–(6))">
          <p>
            My Mickey AI does not currently modify behavior in response to browser DNT headers because no uniform
            industry standard exists; however, we do <strong>not</strong> allow third-party advertising networks or
            cross-site tracking scripts (such as Google Analytics or Facebook Pixel) to track your browsing activity
            across external websites.
          </p>
        </LegalCallout>
      </LegalSection>

      {/* 10. Thailand PDPA */}
      <LegalSection
        title="10. PDPA Thailand Compliance (B.E. 2562 / 2019)"
        accent="violet"
        badge={
          <LegalBadge
            icon={Shield}
            label="View Thailand PDPA"
            accent="violet"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_thailand)}
          />
        }
      >
        <p>
          For users in Thailand, Digital Friend Zone (My Mickey AI) processes personal data under Section 24 lawful
          bases (Consent Sec. 19, Contract Performance Sec. 24(3), Legitimate Interest Sec. 24(5), Legal Obligation
          Sec. 24(6)) and honors all Sections 30–42 rights (access, portability, objection, erasure, restriction,
          rectification, withdrawal of consent, and PDPC complaints). Cross-border transfers comply with Section 28
          safeguards. Supervisory authority:{' '}
          <a
            href="https://www.pdpc.or.th"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-300 underline"
          >
            Personal Data Protection Committee (www.pdpc.or.th)
          </a>
          . Contact:{' '}
          <a href="mailto:pdpa-th@mymickey.ai" className="text-purple-300 underline">
            pdpa-th@mymickey.ai
          </a>
          .
        </p>
      </LegalSection>

      {/* 11. Singapore PDPA */}
      <LegalSection
        title="11. PDPA Singapore Compliance (2012, Amended 2020)"
        accent="emerald"
        badge={
          <LegalBadge
            icon={Shield}
            label="View Singapore PDPA"
            accent="emerald"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.pdpa_singapore)}
          />
        }
      >
        <p>
          For users in Singapore, we adhere to all PDPA obligations (Consent, Purpose Limitation, Notification, Access
          &amp; Correction, Accuracy, Protection, Retention Limitation, Transfer Limitation, Data Breach Notification,
          and Accountability). We honor Singapore&rsquo;s Do Not Call (DNC) Registry and never send unsolicited voice,
          SMS/MMS, or fax marketing. Supervisory authority:{' '}
          <a
            href="https://www.pdpc.gov.sg"
            target="_blank"
            rel="noopener noreferrer"
            className="text-cyan-300 underline"
          >
            PDPC Singapore (www.pdpc.gov.sg)
          </a>
          . Contact:{' '}
          <a href="mailto:pdpa-sg@mymickey.ai" className="text-emerald-300 underline">
            pdpa-sg@mymickey.ai
          </a>
          .
        </p>
      </LegalSection>

      {/* 12. UAE PDPL */}
      <LegalSection
        title="12. UAE PDPL Compliance (Federal Decree-Law No. 45 of 2021)"
        accent="amber"
        badge={
          <LegalBadge
            icon={Globe}
            label="View UAE PDPL"
            accent="amber"
            onClick={() => setSelectedArticle(PRIVACY_ARTICLES.uae_pdpl)}
          />
        }
      >
        <p>
          For users in the United Arab Emirates, we process personal data under Article 4 lawful bases and uphold
          Articles 13–18 rights (information, access, portability, objection to automated profiling, correction/erasure,
          restriction, and consent withdrawal). International transfers adhere to Article 22 safeguards under the UAE
          Data Office. Contact:{' '}
          <a href="mailto:pdpl-uae@mymickey.ai" className="text-amber-300 underline">
            pdpl-uae@mymickey.ai
          </a>
          .
        </p>
      </LegalSection>

      {/* 13. AI-Specific Data Processing */}
      <LegalSection title="13. AI-Specific Data Processing & Zero-Training Disclosure" accent="emerald">
        <LegalCallout accent="emerald" title="We Never Use Your Data to Train AI Models" icon={Shield}>
          <p>
            Your prompts, uploaded files, voice transcripts, and outputs are processed <strong>solely</strong> to
            generate your requested response in real time. We never use your data to train or fine-tune AI models,
            never sell or rent your data, and never expose your email, password, 2FA secret, or billing details to any
            AI inference endpoint.
          </p>
        </LegalCallout>

        <LegalTable
          headers={['Data Type', 'Sent to AI Inference?', 'Purpose']}
          rows={[
            ['Active prompt, attached files & conversation context', <span key="1" className="text-emerald-300 font-bold">Yes</span>, 'Generate requested AI response'],
            ['Email, name & hashed password', <span key="2" className="text-rose-300 font-bold">Never</span>, 'Kept strictly inside auth layer'],
            ['2FA secrets & session tokens', <span key="3" className="text-rose-300 font-bold">Never</span>, 'Isolated in Cloudflare D1'],
            ['Stripe billing & card details', <span key="4" className="text-rose-300 font-bold">Never</span>, 'Handled exclusively by Stripe'],
          ]}
        />
      </LegalSection>

      {/* 14. Data Security & Transfers */}
      <LegalSection title="14. Data Security & International Transfers" accent="cyan">
        <ul className="list-disc pl-5 space-y-1.5 text-zinc-300">
          <li><strong className="text-white">Transport &amp; Storage Encryption:</strong> HTTPS / TLS 1.2–1.3 in transit (cleartext disabled), cryptographic salted password hashing, SHA-256 session token hashing, and optional TOTP 2FA.</li>
          <li><strong className="text-white">Edge Protections:</strong> Strict outbound SSRF protection on diagnostic tools, input validation, and active session management inside <Link href="/dashboard" className="text-cyan-300 underline">/dashboard</Link>.</li>
          <li><strong className="text-white">Breach Notification:</strong> In the unlikely event of a personal data breach, we notify affected users and supervisory authorities as required by law (including within 72 hours under GDPR Art. 33).</li>
          <li><strong className="text-white">International Safeguards:</strong> Global edge delivery uses SCCs, DPAs, and technical encryption safeguards.</li>
        </ul>
      </LegalSection>

      {/* 15. Children's Privacy & Cookies */}
      <LegalSection title="15. Children's Privacy, Cookies & Policy Updates" accent="rose">
        <LegalCallout accent="rose" title="Children's Privacy (COPPA / GDPR Art. 8)">
          <p>
            My Mickey AI is not directed to children under 13 (or under 16 where higher digital consent ages apply),
            and we do not knowingly collect personal information from children. If you believe a child provided personal
            data, contact{' '}
            <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline">
              privacy@mymickey.ai
            </a>{' '}
            and we will delete it within 48 hours of verification.
          </p>
        </LegalCallout>

        <p className="text-zinc-300">
          For complete details on strictly necessary cookies, first-party analytics, local storage keys, and on-site
          cookie controls, see our{' '}
          <Link href="/cookies" className="text-cyan-300 underline hover:text-cyan-100 font-semibold">
            Cookie Policy (/cookies)
          </Link>
          . Material policy updates are posted here with a revised effective date and communicated to registered users.
        </p>
      </LegalSection>

      {/* 16. Contact Us */}
      <LegalSection title="16. Contact Us & Regional Representatives" accent="violet">
        <p className="font-semibold text-white">Data Controller: My Mickey AI — Operated by Digital Friend Zone</p>
        <div className="grid sm:grid-cols-2 gap-3 text-xs">
          <div className="space-y-1.5">
            <p><strong className="text-slate-300">Privacy Team (General / CCPA):</strong> <a href="mailto:privacy@mymickey.ai" className="text-cyan-300 underline">privacy@mymickey.ai</a></p>
            <p><strong className="text-slate-300">Data Protection Officer (GDPR):</strong> <a href="mailto:dpo@mymickey.ai" className="text-cyan-300 underline">dpo@mymickey.ai</a></p>
            <p><strong className="text-slate-300">General Support:</strong> <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline">support@mymickey.ai</a></p>
            <p><strong className="text-slate-300">Account &amp; Data Deletion:</strong> <Link href="/delete-account" className="text-rose-300 underline">/delete-account</Link></p>
          </div>
          <div className="space-y-1.5">
            <p><strong className="text-slate-300">EU/EEA Representative:</strong> <a href="mailto:eu-rep@mymickey.ai" className="text-cyan-300 underline">eu-rep@mymickey.ai</a></p>
            <p><strong className="text-slate-300">UK Representative:</strong> <a href="mailto:uk-rep@mymickey.ai" className="text-cyan-300 underline">uk-rep@mymickey.ai</a></p>
            <p><strong className="text-slate-300">Thailand PDPA:</strong> <a href="mailto:pdpa-th@mymickey.ai" className="text-purple-300 underline">pdpa-th@mymickey.ai</a></p>
            <p><strong className="text-slate-300">Singapore PDPA:</strong> <a href="mailto:pdpa-sg@mymickey.ai" className="text-emerald-300 underline">pdpa-sg@mymickey.ai</a></p>
            <p><strong className="text-slate-300">UAE PDPL:</strong> <a href="mailto:pdpl-uae@mymickey.ai" className="text-amber-300 underline">pdpl-uae@mymickey.ai</a></p>
          </div>
        </div>
      </LegalSection>

      <LegalArticleModal article={selectedArticle} onClose={() => setSelectedArticle(null)} />
    </div>
  );
}
