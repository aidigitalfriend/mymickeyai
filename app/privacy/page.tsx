import type { Metadata } from 'next';
import Link from 'next/link';
import StandaloneHudShell from '../_components/StandaloneHudShell';

export const metadata: Metadata = {
  title: 'Privacy Policy — My Mickey AI',
  description:
    'Privacy Policy for My Mickey AI web (https://mymickey.ai) and Android application (ai.mymickey.app).',
};

export default function PrivacyPolicyPage() {
  return (
    <StandaloneHudShell
      badge="LEGAL // PRIVACY"
      title="Privacy Policy"
      subtitle="Effective Date: December 27, 2026 · Applies to My Mickey AI Web (https://mymickey.ai) and Android App (ai.mymickey.app)"
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-6 text-xs sm:text-[13px] leading-relaxed text-[#dbeafe]">
        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#67e8f9] border-b border-cyan-400/25 pb-1.5">
            1. Overview &amp; No Mandatory Account
          </h2>
          <p>
            My Mickey AI (&ldquo;we,&rdquo; &ldquo;our,&rdquo; or &ldquo;us&rdquo;) respects your privacy and designs
            our web and Android application (package <code className="markdown-inline-code">ai.mymickey.app</code>)
            with minimal data collection. <strong className="text-cyan-300">No account creation, sign-up, or login is required</strong>{' '}
            to use the current version of My Mickey AI. You can open the application and immediately interact with
            Mickey AI as an anonymous guest.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#6ee7b7] border-b border-emerald-400/25 pb-1.5">
            2. Information We Process &amp; What We Do Not Collect
          </h2>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <strong className="text-cyan-300">Chat Messages &amp; Prompts:</strong> Text, uploaded files, or images you
              explicitly submit are transmitted securely over HTTPS to generate AI responses and tool outputs.
            </li>
            <li>
              <strong className="text-cyan-300">Microphone &amp; Voice Audio (<code className="markdown-inline-code">RECORD_AUDIO</code>):</strong>{' '}
              The Android and web microphone permission is accessed <strong>solely</strong> when you actively press the
              voice input button or start a Live Voice Call. Audio is streamed strictly to transcribe your speech and
              deliver real-time spoken replies. We never record audio in the background or when a call is inactive.
            </li>
            <li>
              <strong className="text-cyan-300">Local Device Storage:</strong> Preferences, custom templates, and the
              Unified Memory Vault are stored locally on your own device (<code className="markdown-inline-code">localStorage</code>).
              You can inspect, export, edit, or delete all locally stored memories at any time inside the app.
            </li>
            <li>
              <strong className="text-cyan-300">Optional Accounts:</strong> If you later choose to create an optional
              account, we store only your email address, display name, salted cryptographic password hash, and session
              metadata needed to authenticate you.
            </li>
            <li>
              <strong className="text-emerald-300">Data We Never Collect:</strong> My Mickey AI does{' '}
              <strong>not</strong> request, access, or collect your personal contacts, SMS or MMS messages, phone call
              logs, precise background GPS location, or third-party advertising identifiers.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#c4b5fd] border-b border-violet-400/25 pb-1.5">
            3. Android App Permissions &amp; Data Safety
          </h2>
          <p>
            The My Mickey AI Android app (<code className="markdown-inline-code">ai.mymickey.app</code>) requests only
            the minimal permissions required to function:
          </p>
          <ul className="list-disc pl-5 space-y-1.5">
            <li>
              <code className="markdown-inline-code">INTERNET</code> &amp;{' '}
              <code className="markdown-inline-code">ACCESS_NETWORK_STATE</code> — Connects securely to{' '}
              <code className="markdown-inline-code">https://mymickey.ai</code> and displays an offline screen if your
              connection drops.
            </li>
            <li>
              <code className="markdown-inline-code">RECORD_AUDIO</code> &amp;{' '}
              <code className="markdown-inline-code">MODIFY_AUDIO_SETTINGS</code> — Optional; used exclusively during
              user-initiated voice dictation or Live Voice Calls.
            </li>
          </ul>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#fcd34d] border-b border-amber-400/25 pb-1.5">
            4. Security, Encryption &amp; Third-Party Processing
          </h2>
          <p>
            All data transmitted between your device and our servers is encrypted in transit using HTTPS / TLS
            (cleartext network traffic is disabled). Prompts and voice requests are processed through secure server-side
            AI and utility infrastructure solely to fulfill your active request. We do not sell your personal data or
            use your conversations for third-party ad tracking.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#67e8f9] border-b border-cyan-400/25 pb-1.5">
            5. Data Retention, Deletion &amp; Your Choices
          </h2>
          <p>
            Anonymous session state expires automatically, and local browser/app data can be cleared immediately from
            the app&rsquo;s Memory &amp; Settings controls or by clearing app storage on your device. If you created an
            optional account or want any server-side records permanently deleted, visit our{' '}
            <Link href="/delete-account" className="text-cyan-300 underline hover:text-cyan-200 font-semibold">
              Account &amp; Data Deletion page (/delete-account)
            </Link>{' '}
            for self-service removal or contact us at{' '}
            <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-200">
              support@mymickey.ai
            </a>{' '}
            and we will process your deletion request within 7 business days.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#6ee7b7] border-b border-emerald-400/25 pb-1.5">
            6. Children&rsquo;s Privacy
          </h2>
          <p>
            My Mickey AI is not directed to children under the age of 13 (or the minimum digital consent age in your
            jurisdiction), and we do not knowingly collect personal information from children.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="text-sm font-bold uppercase tracking-[0.14em] text-[#c4b5fd] border-b border-violet-400/25 pb-1.5">
            7. Updates &amp; Contact Information
          </h2>
          <p>
            We may update this Privacy Policy periodically to reflect improvements or legal requirements. Any changes
            will be posted at this URL with an updated effective date. For privacy questions, security concerns, or data
            deletion requests, reach us at{' '}
            <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-cyan-200">
              support@mymickey.ai
            </a>
            . See also our{' '}
            <Link href="/terms" className="text-cyan-300 underline hover:text-cyan-200">
              Terms of Service
            </Link>
            .
          </p>
        </section>
      </div>
    </StandaloneHudShell>
  );
}
