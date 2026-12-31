'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Bot,
  ChevronDown,
  CreditCard,
  FileText,
  FlaskConical,
  Lock,
  MessageSquare,
  Minus,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  X,
  type LucideIcon,
} from 'lucide-react';
import EmbeddedRippleAction from '../_components/EmbeddedRippleAction';

interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

interface FaqCategory {
  id: string;
  title: string;
  subtitle: string;
  accent: 'cyan' | 'emerald' | 'violet' | 'amber' | 'rose';
  icon: LucideIcon;
  items: FaqItem[];
}

const ACCENT_STYLES: Record<
  FaqCategory['accent'],
  {
    wire: string;
    border: string;
    activeBorder: string;
    activeGlow: string;
    titleText: string;
    badge: string;
    iconBox: string;
    qActiveBorder: string;
    qActiveText: string;
    plusBox: string;
  }
> = {
  cyan: {
    wire: 'from-[#00f0ff]/85 via-sky-400/45 to-transparent',
    border: 'border-cyan-400/20 hover:border-cyan-400/45',
    activeBorder: 'border-cyan-400/55',
    activeGlow: 'shadow-[0_14px_42px_rgba(0,0,0,0.5),0_0_26px_rgba(0,240,255,0.12)]',
    titleText: 'text-cyan-300',
    badge: 'border-cyan-400/35 bg-cyan-950/35 text-cyan-200',
    iconBox: 'border-cyan-400/40 bg-cyan-950/40 text-cyan-300',
    qActiveBorder: 'border-cyan-400/40 bg-cyan-950/20',
    qActiveText: 'text-cyan-200',
    plusBox: 'border-cyan-400/35 text-cyan-300',
  },
  emerald: {
    wire: 'from-[#00ff88]/85 via-emerald-400/45 to-transparent',
    border: 'border-emerald-400/20 hover:border-emerald-400/45',
    activeBorder: 'border-emerald-400/55',
    activeGlow: 'shadow-[0_14px_42px_rgba(0,0,0,0.5),0_0_26px_rgba(0,255,136,0.12)]',
    titleText: 'text-emerald-300',
    badge: 'border-emerald-400/35 bg-emerald-950/35 text-emerald-200',
    iconBox: 'border-emerald-400/40 bg-emerald-950/40 text-emerald-300',
    qActiveBorder: 'border-emerald-400/40 bg-emerald-950/20',
    qActiveText: 'text-emerald-200',
    plusBox: 'border-emerald-400/35 text-emerald-300',
  },
  violet: {
    wire: 'from-violet-400/85 via-fuchsia-400/45 to-transparent',
    border: 'border-violet-400/20 hover:border-violet-400/45',
    activeBorder: 'border-violet-400/55',
    activeGlow: 'shadow-[0_14px_42px_rgba(0,0,0,0.5),0_0_26px_rgba(167,139,250,0.12)]',
    titleText: 'text-purple-300',
    badge: 'border-violet-400/35 bg-violet-950/35 text-violet-200',
    iconBox: 'border-violet-400/40 bg-violet-950/40 text-purple-300',
    qActiveBorder: 'border-violet-400/40 bg-violet-950/20',
    qActiveText: 'text-purple-200',
    plusBox: 'border-violet-400/35 text-purple-300',
  },
  amber: {
    wire: 'from-[#ffaa00]/85 via-amber-400/45 to-transparent',
    border: 'border-amber-400/20 hover:border-amber-400/45',
    activeBorder: 'border-amber-400/55',
    activeGlow: 'shadow-[0_14px_42px_rgba(0,0,0,0.5),0_0_26px_rgba(251,191,36,0.12)]',
    titleText: 'text-amber-300',
    badge: 'border-amber-400/35 bg-amber-950/35 text-amber-200',
    iconBox: 'border-amber-400/40 bg-amber-950/40 text-amber-300',
    qActiveBorder: 'border-amber-400/40 bg-amber-950/20',
    qActiveText: 'text-amber-200',
    plusBox: 'border-amber-400/35 text-amber-300',
  },
  rose: {
    wire: 'from-rose-400/85 via-red-400/45 to-transparent',
    border: 'border-rose-400/20 hover:border-rose-400/45',
    activeBorder: 'border-rose-400/55',
    activeGlow: 'shadow-[0_14px_42px_rgba(0,0,0,0.5),0_0_26px_rgba(251,113,133,0.12)]',
    titleText: 'text-rose-300',
    badge: 'border-rose-400/35 bg-rose-950/35 text-rose-200',
    iconBox: 'border-rose-400/40 bg-rose-950/40 text-rose-300',
    qActiveBorder: 'border-rose-400/40 bg-rose-950/20',
    qActiveText: 'text-rose-200',
    plusBox: 'border-rose-400/35 text-rose-300',
  },
};

const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'general',
    title: 'General & Getting Started',
    subtitle: 'What My Mickey AI is, how the workspace is organized, and how to begin in seconds.',
    accent: 'cyan',
    icon: Sparkles,
    items: [
      {
        id: 'gen-what-is',
        question: 'What is My Mickey AI?',
        answer:
          'My Mickey AI (operated by Digital Friend Zone at mymickey.ai) is a private, Cloudflare Edge-powered AI workspace that unites streaming multimodal chat, full-duplex Live Voice calls, a persistent Unified Memory Vault, 16 live diagnostic AI Tools, 8 interactive AI Lab experiments, and a 50-module Cyber Defense & Audit Tools Kit in one cohesive dark glass-HUD interface.',
      },
      {
        id: 'gen-how-it-works',
        question: 'How does My Mickey AI work — do I need to install anything?',
        answer:
          'Everything runs directly in your browser (and via our Android app ai.mymickey.app) with zero local installation or setup. Requests execute through Cloudflare Workers at the global edge, while browser-native tools such as Web Crypto encryption, file hashing, and local static code audits run directly on your device for speed and privacy.',
      },
      {
        id: 'gen-mobile-desktop',
        question: 'Does My Mickey AI work cleanly on both mobile and desktop?',
        answer:
          'Yes. Every screen—including the /mint chat workspace, mobile composer toolbar popups, slide-in tool panels, User Dashboard analytics, and all public pages—is engineered responsively for portrait mobile phones, tablets, and widescreen desktops.',
      },
      {
        id: 'gen-free-vs-paid',
        question: 'Can I explore My Mickey AI before subscribing, and what does a paid plan unlock?',
        answer:
          'You can browse our public overview pages and explore the workspace immediately without an aggressive sign-up wall. Signing in and activating a subscription unlocks full-speed access across the workspace, persistent cloud-synced Unified Memory Vault (Cloudflare D1), full Tools Kit, AI Tools, AI Lab, Live Voice, and complete account analytics in your Dashboard.',
      },
      {
        id: 'gen-navigation',
        question: 'How do /home, /mint, /details-tools, /details-lab, and /details-toolkit relate?',
        answer:
          '/home is the main platform landing overview. /mint is the full interactive AI chat and live tools workspace. /details-tools, /details-lab, and /details-toolkit are dedicated showcase pages explaining every AI Tool, AI Lab experiment, and 50-module Tools Kit capability—each with direct launch triggers that open /tools, /lab, or /toolkit right inside /mint.',
      },
      {
        id: 'gen-support',
        question: 'Where can I check system status or get help if something goes wrong?',
        answer:
          'Inside /mint, open the ? (Help Center) menu to view live system health in Stats, open Live Support, or submit a diagnostic Bug Report. You can also report safety or policy concerns at /reports or email support@mymickey.ai directly.',
      },
    ],
  },
  {
    id: 'billing',
    title: 'Plans, Pricing & Payments (Stripe)',
    subtitle: '$5/day Daily Pass, multi-month subscriptions, Stripe Checkout, Billing Portal & refunds.',
    accent: 'emerald',
    icon: CreditCard,
    items: [
      {
        id: 'bill-plans',
        question: 'What subscription plans are currently available?',
        answer:
          'My Mickey AI offers five USD subscription options on /pricing: the $5/day auto-renew Daily Pass (flexible pay-as-you-go access with no free trial), 1 Month ($99/mo), 3 Months ($199 every 3 months), 6 Months ($249 every 6 months), and Best-Value 1 Year ($299/yr). Every plan unlocks the complete workspace, Tools Kit (50 modules), AI Tools, AI Lab, Unified Memory Vault, and Live Voice.',
      },
      {
        id: 'bill-daily-pass',
        question: 'How does the $5/day Daily Pass work — does it include a free trial?',
        answer:
          'The $5/day Daily Pass is designed for flexible, short-term full access. It bills $5 USD per day on an auto-renewing daily cycle and does NOT include a 7-day free trial. You can cancel auto-renewal anytime before the next daily billing cycle from your User Dashboard Billing Portal.',
      },
      {
        id: 'bill-stripe',
        question: 'How do Stripe Checkout and the Billing Portal work?',
        answer:
          'When you select a plan on /pricing, you are redirected to an encrypted Stripe Checkout session (PCI DSS Level 1 certified). Once subscribed, you can open the Stripe Billing Portal directly from /dashboard → Billing & Invoices to update your card, download PDF receipts, view invoices, or cancel your subscription.',
      },
      {
        id: 'bill-switch',
        question: 'Can I upgrade, downgrade, or switch between plans later?',
        answer:
          'Yes. Visit /pricing or open /dashboard → Billing & Invoices and click Switch Plan or Manage Payment Method to change between the Daily Pass and monthly, quarterly, semi-annual, or annual billing cycles.',
      },
      {
        id: 'bill-cancel',
        question: 'How do I cancel auto-renewal?',
        answer:
          'Sign in at /login, go to /dashboard → Billing & Invoices, click Manage Payment Method to open the Stripe Billing Portal, and select Cancel Subscription. Auto-renewal stops immediately and your paid access continues through the end of the current paid period (or trial end). You can also email billing@mymickey.ai at least 24 hours before renewal.',
      },
      {
        id: 'bill-failed',
        question: 'What happens if my card is declined or a renewal payment fails?',
        answer:
          'If an initial checkout authorization is declined, no charge is collected and you can retry immediately with another payment method. For recurring renewals, Stripe automatically retries failed payments and sends email alerts so you can update your payment method in /dashboard without losing your saved account history.',
      },
      {
        id: 'bill-refunds',
        question: 'What is the refund policy?',
        answer:
          'All completed subscription and renewal charges are final and non-refundable (no partial or pro-rated refunds for unused days), except where required by mandatory local consumer law or verified duplicate billing errors. Please review full details on our Payments & Refunds Policy page (/refunds) before checkout.',
      },
    ],
  },
  {
    id: 'workspace',
    title: 'App Usage & AI Chat (/mint)',
    subtitle: 'Streaming chat, Live Voice, attachments, shutter-locked panels, ? → Stats & Dashboard.',
    accent: 'cyan',
    icon: MessageSquare,
    items: [
      {
        id: 'app-chat',
        question: 'How does the main /mint chat workspace work?',
        answer:
          '/mint is your full-screen obsidian glass command center. Type any prompt or question into the composer bar to receive real-time streaming responses with separate, cleanly sized blocks for Markdown text, syntax-highlighted code blocks, and generated images. On mobile, compact upward popover menus keep tools and token stats tidy without horizontal scrolling.',
      },
      {
        id: 'app-attachments',
        question: 'How do image and file attachments work in the composer?',
        answer:
          'Selecting one or more images or documents stages them in a preview tray directly above the text input bar—they never auto-send unexpectedly. You can add additional files, remove individual items with the × button, type instructions, and click Send only when ready.',
      },
      {
        id: 'app-voice',
        question: 'How do Live Voice calls and voice previews work?',
        answer:
          'Click the Live Voice trigger inside /mint to open the full-screen voice overlay. Inside the Voice Settings drawer, you can choose between multiple Male and Female voices, click Preview to hear a short sample greeting before or during a call, and speak naturally with your active persona and Unified Memory context.',
      },
      {
        id: 'app-panels',
        question: 'How do the slide-in panels and click-to-open glass shutters work?',
        answer:
          'Clicking the ? (Help Center) button in the /mint header opens quick access to Tools Kit, AI Tools, AI Lab, Stats, Live Support, and Bug Report. Inside Tools Kit, AI Tools, and AI Lab, module cards sit behind sleek translucent frosted-glass shutters with an animated padlock cue—tap any shutter to smoothly unlock and open that module.',
      },
      {
        id: 'app-memory',
        question: 'Where is my Unified Memory Vault stored?',
        answer:
          'When signed in, your Unified Memory Vault entries sync in real time to Cloudflare D1 so your pinned preferences, facts, and project context follow you across sessions, devices, and Live Voice calls. Signed-out guests can still preview local session memory before signing in to enable cloud sync.',
      },
      {
        id: 'app-stats-dashboard',
        question: 'How do I view live usage counts in ? → Stats and the User Dashboard?',
        answer:
          'Open ? → Stats inside /mint to see real-time Cloudflare D1 suite telemetry (Tools Kit total scans + 6-domain breakdown, AI Tools runs, AI Lab runs, Chat & Voice counts, and API health). Open /dashboard for your full graphical analytics view featuring interactive Daily/Weekly/Monthly/Yearly trend curves, circular radial gauges, Tools Kit category bars, active device sessions, and 2FA controls.',
      },
    ],
  },
  {
    id: 'personas',
    title: 'AI Personas',
    subtitle: 'Specialized character modes, tone customization, prompt privacy & cross-mode sync.',
    accent: 'violet',
    icon: Bot,
    items: [
      {
        id: 'per-what',
        question: 'What are AI Personas in My Mickey AI?',
        answer:
          'AI Personas are curated character profiles—ranging from the customizable Default assistant to specialized personalities—that transform how My Mickey AI communicates, reasons, jokes, brainstorms, or collaborates with you.',
      },
      {
        id: 'per-switch',
        question: 'How do I switch personas or customize my own instructions?',
        answer:
          'Open the NEURAL_CONFIG / Settings panel inside /mint to switch between available personas anytime. When the Default persona is active, the top System Directive box is fully editable so you can write your own custom instructions and style rules.',
      },
      {
        id: 'per-locked',
        question: 'Why are built-in persona system prompts locked and hidden?',
        answer:
          'To protect persona integrity and keep each character authentic, built-in non-default persona directives are managed server-side and displayed as clean Persona Profile Cards (showing name, traits, and mode) rather than raw editable prompts.',
      },
      {
        id: 'per-tone',
        question: 'How do personas change responses across conversations?',
        answer:
          'Each persona tunes vocabulary, pacing, humor, emotional resonance, and conversational framing while still keeping access to My Mickey AI’s live edge tools, search, code generation, and your Unified Memory Vault.',
      },
      {
        id: 'per-privacy',
        question: 'Are my conversations with personas private?',
        answer:
          'Yes. Conversations are strictly scoped to your authenticated account or session. We do not publish your chats or sell your persona interactions to third parties.',
      },
      {
        id: 'per-sync',
        question: 'Do personas stay in sync across Text Chat and Live Voice?',
        answer:
          'Yes. Selecting a persona applies its personality consistently across both text streaming in /mint and full-duplex Live Voice calls so your companion feels unified whether you type or talk.',
      },
    ],
  },
  {
    id: 'toolkit',
    title: 'Tools Kit (50 Security & Audit Modules)',
    subtitle: 'Real-time THREAT, SOC, APPSEC, CLOUD, ENDPOINT & COMPLIANCE cyber defense engines.',
    accent: 'rose',
    icon: ShieldCheck,
    items: [
      {
        id: 'tk-included',
        question: 'What is included in the 50-module Tools Kit?',
        answer:
          'Tools Kit organizes 50 dedicated real-time security and audit modules into 6 domains: THREAT (10 modules: FraudGuard, DarkWebMonitor, ZeroDayDetect, RansomShield, PhishNetAI, VulnScan, PenTestAI, CodeSentinel, RuntimeGuard, DataGuardian), SOC (10 modules: IncidentResponse, XDRPlatform, IdentityForge, SecretVault, PrivilegeGuard, NetworkForensics, AuditTrailPro, ThreatModel, RiskQuantify, SecurityDashboard), APPSEC (10 modules: WAFManager, APIShield, BotMitigation, DDoSDefender, SSLMonitor, BlueTeamAI, SIEMCommander, SOAREngine, BehaviorAnalytics, PolicyEngine), CLOUD (10 modules), ENDPOINT (5 modules), and COMPLIANCE (5 modules: PrivacyShield, GDPR, HIPAA, SOC 2, ISO 27001).',
      },
      {
        id: 'tk-realtime',
        question: 'Are Tools Kit outputs real or mock demo data?',
        answer:
          'Every single module in Tools Kit executes real-time logic on your actual input—zero hardcoded mock tables, zero fake latency numbers, and zero random threat scores. Different inputs always produce genuine, deterministic or live API-driven results.',
      },
      {
        id: 'tk-feeds',
        question: 'Which live external intelligence feeds power Tools Kit?',
        answer:
          'Network and threat modules connect live from Cloudflare Workers to authoritative feeds including NVD NIST 2.0 (CVE search), CISA KEV (known exploited vulnerabilities), AlienVault OTX, Google Safe Browsing, Pwned Passwords (k-anonymity SHA-1 prefix checks), Cloudflare DNS-over-HTTPS, Certificate Transparency (crt.sh), VirusTotal, AbuseIPDB, and Shodan where configured.',
      },
      {
        id: 'tk-not-configured',
        question: 'What does KEY_NOT_CONFIGURED mean inside a Tools Kit module?',
        answer:
          'If an optional third-party intelligence provider (such as Have I Been Pwned domain breach lookups) does not currently have an active API key uploaded on the server, Tools Kit honestly displays KEY_NOT_CONFIGURED for that provider instead of inventing fake results—while all live and local checks in that module continue working normally.',
      },
      {
        id: 'tk-local-crypto',
        question: 'Which modules run 100% locally in my browser?',
        answer:
          'Sensitive data tools—including SecretVault (Web Crypto AES-256-GCM encryption/decryption & HMAC-SHA256), RansomShield client-side file SHA-256 hashing, CodeSentinel static code/secret scanning, DataGuardian PII/PCI redaction, IdentityForge JWT/IAM policy auditing, and RiskQuantify CVSS v3.1/FAIR calculators—execute directly in your browser without uploading raw secrets.',
      },
      {
        id: 'tk-authorized',
        question: 'Are there rules on what domains or systems I may scan?',
        answer:
          'Yes. All reconnaissance, vulnerability header checks, DNS/port audits, and threat scans must be used strictly on domains, infrastructure, or code that you own or have explicit written authorization to test. Unauthorized scanning or malicious exploitation is strictly prohibited.',
      },
      {
        id: 'tk-stats',
        question: 'How are my Tools Kit scans tracked?',
        answer:
          'Each module execution is logged in real time to Cloudflare D1 so you can monitor total Tools Kit runs, active module coverage out of 50, top-used tool, and your 6-domain breakdown in both ? → Stats and the /dashboard Graphical Analytics section.',
      },
    ],
  },
  {
    id: 'tools-lab',
    title: 'AI Tools & AI Lab',
    subtitle: '16 real-time diagnostics in AI Tools and 8 interactive creative/research experiments in AI Lab.',
    accent: 'amber',
    icon: FlaskConical,
    items: [
      {
        id: 'tl-diff',
        question: 'What is the difference between AI Tools and AI Lab?',
        answer:
          'AI Tools focuses on 16 practical, real-time diagnostic and lookup utilities (Threat Intelligence, SPF Checker, Speed Test, Ping Test, Port Scanner, IP Lookup, Netblocks, WHOIS, DNSBL Blacklist, Card BIN Checker, Device Fingerprint & Leak Auditor, Host Recon, Breach Check, Email Intel, Market Intel, and Notepad). AI Lab is our experimental creative and research studio featuring 8 interactive AI experiences.',
      },
      {
        id: 'tl-lab-list',
        question: 'What experiments are inside AI Lab?',
        answer:
          'AI Lab includes 8 live modules across 5 themes: AI Image Playground and AI Music Generator (Creative), AI Debate Arena and AI Battle Arena (Arena), Future Predictor (Oracle), Dream Interpreter and Emotion Visualizer (Mind), and NASA Space Explorer (Science — live APOD, Near-Earth asteroids, and Mars rover feeds).',
      },
      {
        id: 'tl-launch',
        question: 'How do I launch tools from /details-tools and /details-lab?',
        answer:
          '/details-tools and /details-lab give you a full categorized overview of every tool and experiment. Clicking Launch AI Tools, Enter AI Lab, or any card trigger navigates cleanly to /tools or /lab, which opens the live interactive module inside /mint.',
      },
      {
        id: 'tl-honest-errors',
        question: 'Why does Ping Test or DNS show NXDOMAIN or UNREACHABLE for invalid hosts?',
        answer:
          'We enforce strict input validation and honest live probes. If a domain does not exist, fails DNS-over-HTTPS resolution, or times out over HTTP/TLS, the tool explicitly reports NXDOMAIN, UNREACHABLE, or TIMEOUT rather than faking an ONLINE status or simulated latency.',
      },
      {
        id: 'tl-logging',
        question: 'Do AI Tools and AI Lab runs appear in my account stats?',
        answer:
          'Yes. Every run across AI Tools and AI Lab is logged to Cloudflare D1 and reflected live in ? → Stats as well as in your /dashboard Overview cards, interactive trend lines, and Suite Distribution Meter.',
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Privacy Policy & Data Protection',
    subtitle: 'Cloudflare D1 storage, zero data selling, Stripe-only card handling, 2FA & deletion.',
    accent: 'emerald',
    icon: Lock,
    items: [
      {
        id: 'priv-stored',
        question: 'What data does My Mickey AI store in Cloudflare D1?',
        answer:
          'For registered accounts, we store your account profile (name, email, salted cryptographic password hash or OAuth link), active device session records, optional TOTP 2FA configuration, Unified Memory Vault entries, subscription status references, security audit logs, and usage telemetry so your Dashboard and analytics stay accurate across devices.',
      },
      {
        id: 'priv-sell',
        question: 'Does My Mickey AI sell or rent my personal data?',
        answer:
          'Never. Digital Friend Zone does not sell, rent, or broker your personal data, chat history, memory entries, or diagnostic queries to advertisers or data brokers.',
      },
      {
        id: 'priv-secrets',
        question: 'How are API keys, environment secrets, and outbound requests protected?',
        answer:
          'All external service credentials are stored exclusively as encrypted Cloudflare Worker secrets—never hardcoded in frontend bundles or exposed to users. Outbound URL and network tools enforce strict SSRF guards blocking private/internal IP ranges and metadata endpoints.',
      },
      {
        id: 'priv-stripe',
        question: 'Does My Mickey AI store my credit card number or CVV?',
        answer:
          'No. All payment details are entered directly into Stripe’s PCI DSS Level 1 hosted Checkout and Billing Portal over TLS. My Mickey AI only stores non-sensitive subscription status and Stripe customer/subscription identifiers needed to activate your plan.',
      },
      {
        id: 'priv-cookies-2fa',
        question: 'How do cookies, sessions, and Two-Factor Authentication (2FA) work?',
        answer:
          'Authentication relies on cryptographically hashed HttpOnly, Secure, SameSite session cookies stored in Cloudflare D1. You can manage optional cookie preferences anytime on /cookies, inspect or revoke active device sessions in /dashboard → Devices & Logs, and enable TOTP 2FA with 10 one-time backup recovery codes in /dashboard → Security & 2FA.',
      },
      {
        id: 'priv-delete',
        question: 'How do I permanently delete my account and personal data?',
        answer:
          'Visit /delete-account (or /dashboard → Security & 2FA) while signed in to permanently remove your profile, sessions, 2FA config, memory vault, and usage logs immediately. If you cannot sign in, email support@mymickey.ai from your registered email with the subject "Account Deletion Request — My Mickey AI" and we will complete removal within 7 business days.',
      },
    ],
  },
  {
    id: 'terms',
    title: 'Terms, Conditions & Acceptable Use',
    subtitle: 'Account ownership, renewal rules, prohibited conduct, authorized scanning & support.',
    accent: 'rose',
    icon: FileText,
    items: [
      {
        id: 'term-ownership',
        question: 'Who owns my account and the content I generate?',
        answer:
          'You retain responsibility for your account credentials and ownership of the original inputs you provide, subject to our Terms of Service (/terms) and applicable law. Keep your password and 2FA recovery codes secure and notify support@mymickey.ai immediately if you suspect unauthorized access.',
      },
      {
        id: 'term-renewals',
        question: 'How do automatic renewals work under the Terms of Service?',
        answer:
          'Paid subscriptions automatically renew at the end of each billing cycle (daily for the $5/day Daily Pass, or every 1, 3, 6, or 12 months for multi-month plans) unless you cancel before the renewal timestamp via /dashboard or billing@mymickey.ai.',
      },
      {
        id: 'term-prohibited',
        question: 'What activities are strictly prohibited under Acceptable Use?',
        answer:
          'You may not use My Mickey AI for illegal activity, malware creation or distribution, phishing campaigns, harassment, spam automation, credential stuffing, attempting to bypass rate limits or security controls, or submitting knowingly false abuse reports. Violations may lead to immediate suspension or termination without refund.',
      },
      {
        id: 'term-scanning',
        question: 'What are the acceptable-use rules for security & network diagnostic tools?',
        answer:
          'Tools Kit and AI Tools are built exclusively for defensive security engineering, compliance auditing, research, and diagnostics on systems you own or are explicitly authorized to assess. Running reconnaissance or probes against unauthorized third-party targets is forbidden.',
      },
      {
        id: 'term-availability',
        question: 'What uptime and service availability disclaimers apply?',
        answer:
          'My Mickey AI runs on Cloudflare’s global edge network for high reliability, but all AI outputs, external API feeds, and diagnostic services are provided on an "as-is" and "as-available" basis without guarantees of uninterrupted operation or legal/medical/financial advice. Always verify critical outputs independently.',
      },
      {
        id: 'term-contact',
        question: 'How do I report abuse, security issues, or contact legal/support?',
        answer:
          'Use our confidential Trust & Safety form at /reports (reviewed within 24–48 hours with a unique reference ID), or email support@mymickey.ai (general support), billing@mymickey.ai (billing inquiries), privacy@mymickey.ai (privacy requests), or legal@mymickey.ai (legal notices).',
      },
    ],
  },
];

export default function FaqsAccordionClient() {
  const [openCategoryId, setOpenCategoryId] = useState<string | null>(null);
  const [openQuestionId, setOpenQuestionId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();

  const filteredCategories = useMemo(() => {
    if (!trimmedQuery) return FAQ_CATEGORIES;
    return FAQ_CATEGORIES.map((cat) => {
      const catMatches =
        cat.title.toLowerCase().includes(trimmedQuery) ||
        cat.subtitle.toLowerCase().includes(trimmedQuery);
      const matchedItems = catMatches
        ? cat.items
        : cat.items.filter(
            (item) =>
              item.question.toLowerCase().includes(trimmedQuery) ||
              item.answer.toLowerCase().includes(trimmedQuery),
          );
      return { ...cat, items: matchedItems };
    }).filter((cat) => cat.items.length > 0);
  }, [trimmedQuery]);

  const totalFaqCount = useMemo(
    () => FAQ_CATEGORIES.reduce((sum, cat) => sum + cat.items.length, 0),
    [],
  );

  const visibleFaqCount = useMemo(
    () => filteredCategories.reduce((sum, cat) => sum + cat.items.length, 0),
    [filteredCategories],
  );

  const handleToggleCategory = (categoryId: string) => {
    setOpenCategoryId((prev) => {
      const next = prev === categoryId ? null : categoryId;
      // Reset any open inner FAQ when switching or closing categories
      setOpenQuestionId(null);
      return next;
    });
  };

  const handleToggleQuestion = (questionId: string) => {
    setOpenQuestionId((prev) => (prev === questionId ? null : questionId));
  };

  return (
    <div className="space-y-6">
      {/* Compact Search & Summary Strip */}
      <div className="rounded-2xl border border-white/10 bg-black/20 backdrop-blur-[2px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3.5 shadow-[0_12px_36px_rgba(0,0,0,0.4)]">
        <div className="relative flex-1 min-w-0">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-cyan-300/80"
            aria-hidden="true"
          />
          <label htmlFor="faqs-search-input" className="sr-only">
            Search frequently asked questions
          </label>
          <input
            id="faqs-search-input"
            type="search"
            value={query}
            onChange={(e) => {
              const nextVal = e.target.value;
              setQuery(nextVal);
              if (!nextVal.trim()) {
                setOpenQuestionId(null);
              }
            }}
            placeholder="Search FAQs (e.g., $5/day, Stripe, Tools Kit, 2FA, personas, privacy)..."
            className="w-full rounded-xl border border-white/15 bg-black/40 pl-10 pr-9 py-2.5 text-xs sm:text-[13px] text-[#e2f1ff] placeholder:text-slate-400 focus:border-cyan-400/65 focus:outline-none transition-colors"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setOpenQuestionId(null);
              }}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-md text-slate-400 hover:text-white transition-colors"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-[10.5px] uppercase tracking-[0.16em] text-slate-300 shrink-0">
          <span className="text-cyan-300 font-bold tabular-nums">
            {filteredCategories.length} Categories · {visibleFaqCount} / {totalFaqCount} FAQs
          </span>
        </div>
      </div>

      {/* Two-Level Exclusive Accordion */}
      {filteredCategories.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-black/20 backdrop-blur-[2px] p-8 text-center space-y-3">
          <p className="text-sm font-bold text-amber-300">
            No FAQs matched &ldquo;{query.trim()}&rdquo;
          </p>
          <p className="text-xs text-zinc-300">
            Try a broader keyword like <span className="text-cyan-300">Stripe</span>,{' '}
            <span className="text-emerald-300">Tools Kit</span>,{' '}
            <span className="text-purple-300">Personas</span>, or{' '}
            <span className="text-rose-300">Privacy</span>.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setQuery('')}
              className="text-xs font-bold uppercase tracking-[0.16em] text-cyan-300 hover:text-white underline underline-offset-4"
            >
              Reset Filter
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5" data-faq-accordion="true">
          {filteredCategories.map((category, catIndex) => {
            const Icon = category.icon;
            const tone = ACCENT_STYLES[category.accent];
            const isCatOpen = openCategoryId === category.id;
            const catPanelId = `faq-cat-panel-${category.id}`;
            const catHeadingId = `faq-cat-btn-${category.id}`;

            return (
              <section
                key={category.id}
                data-faq-category={category.id}
                data-open={isCatOpen ? 'true' : 'false'}
                className={`relative rounded-2xl bg-black/20 backdrop-blur-[2px] border transition-all duration-300 overflow-hidden ${
                  isCatOpen ? `${tone.activeBorder} ${tone.activeGlow}` : `${tone.border} shadow-[0_10px_30px_rgba(0,0,0,0.38)]`
                }`}
              >
                {/* Top Electric Hairline */}
                <div
                  className={`h-[1px] w-full bg-gradient-to-r ${tone.wire}`}
                  aria-hidden="true"
                />

                {/* Level 1: Category Section Banner Button */}
                <button
                  id={catHeadingId}
                  type="button"
                  data-faq-category-trigger={category.id}
                  aria-expanded={isCatOpen}
                  aria-controls={catPanelId}
                  onClick={() => handleToggleCategory(category.id)}
                  className="w-full text-left px-4 py-4 sm:px-6 sm:py-5 flex items-center justify-between gap-4 hover:bg-white/[0.025] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300/70 transition-colors cursor-pointer"
                >
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4 min-w-0">
                    <span
                      className={`h-10 w-10 sm:h-11 sm:w-11 rounded-xl border flex items-center justify-center shrink-0 mt-0.5 sm:mt-0 ${tone.iconBox}`}
                      aria-hidden="true"
                    >
                      <Icon size={18} />
                    </span>

                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400 tabular-nums">
                          {String(catIndex + 1).padStart(2, '0')}
                        </span>
                        <h2 className={`text-sm sm:text-base md:text-lg font-bold tracking-[0.03em] leading-snug ${tone.titleText}`}>
                          {category.title}
                        </h2>
                      </div>
                      <p className="text-[11px] sm:text-xs text-zinc-300/90 leading-relaxed line-clamp-2">
                        {category.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                    <span
                      className={`hidden sm:inline-flex items-center px-2.5 py-1 rounded-full border text-[9.5px] font-bold uppercase tracking-[0.16em] tabular-nums ${tone.badge}`}
                    >
                      {category.items.length} FAQs
                    </span>
                    <span
                      className={`h-9 w-9 rounded-full border border-white/15 bg-black/30 flex items-center justify-center text-slate-200 transition-transform duration-300 ${
                        isCatOpen ? `rotate-180 ${tone.titleText}` : ''
                      }`}
                      aria-hidden="true"
                    >
                      <ChevronDown size={16} />
                    </span>
                  </div>
                </button>

                {/* Level 1 Expandable Container (GPU-smooth CSS Grid Row Transition) */}
                <div
                  id={catPanelId}
                  role="region"
                  aria-labelledby={catHeadingId}
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                    isCatOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className="overflow-hidden">
                    <div className="px-4 pb-4 pt-1 sm:px-6 sm:pb-6 sm:pt-2 border-t border-white/10 space-y-2.5">
                      {category.items.map((item) => {
                        const isQOpen = isCatOpen && openQuestionId === item.id;
                        const qPanelId = `faq-q-panel-${item.id}`;
                        const qBtnId = `faq-q-btn-${item.id}`;

                        return (
                          <div
                            key={item.id}
                            data-faq-item={item.id}
                            data-open={isQOpen ? 'true' : 'false'}
                            className={`rounded-xl border transition-all duration-200 overflow-hidden ${
                              isQOpen
                                ? tone.qActiveBorder
                                : 'border-white/10 bg-black/25 hover:border-white/20'
                            }`}
                          >
                            {/* Level 2: Individual FAQ Question Trigger (+ / −) */}
                            <button
                              id={qBtnId}
                              type="button"
                              data-faq-question-trigger={item.id}
                              aria-expanded={isQOpen}
                              aria-controls={qPanelId}
                              tabIndex={isCatOpen ? 0 : -1}
                              onClick={() => handleToggleQuestion(item.id)}
                              className="w-full min-h-[48px] text-left px-4 py-3.5 sm:px-5 sm:py-4 flex items-center justify-between gap-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-cyan-300/70 cursor-pointer"
                            >
                              <span
                                className={`text-xs sm:text-[13.5px] font-semibold leading-snug transition-colors ${
                                  isQOpen ? tone.qActiveText : 'text-[#e2f1ff]'
                                }`}
                              >
                                {item.question}
                              </span>

                              <span
                                data-faq-icon={isQOpen ? 'minus' : 'plus'}
                                aria-hidden="true"
                                className={`h-8 w-8 rounded-lg border bg-black/35 flex items-center justify-center shrink-0 transition-all duration-200 ${
                                  isQOpen
                                    ? `${tone.plusBox} bg-white/[0.06]`
                                    : 'border-white/15 text-slate-300'
                                }`}
                              >
                                {isQOpen ? <Minus size={15} strokeWidth={2.2} /> : <Plus size={15} strokeWidth={2.2} />}
                              </span>
                            </button>

                            {/* Level 2: Expandable Answer */}
                            <div
                              id={qPanelId}
                              role="region"
                              aria-labelledby={qBtnId}
                              className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                                isQOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                              }`}
                            >
                              <div className="overflow-hidden">
                                <div className="px-4 pb-4 pt-0.5 sm:px-5 sm:pb-5 border-t border-white/[0.07]">
                                  <p className="pt-3 text-xs sm:text-[13px] text-zinc-300 leading-relaxed">
                                    {item.answer}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* Bottom Helpful Links & Support Callout */}
      <div className="rounded-2xl border border-cyan-400/25 bg-black/20 backdrop-blur-[2px] p-6 sm:p-8 flex flex-col items-center justify-center text-center gap-4 shadow-[0_14px_42px_rgba(0,0,0,0.45)]">
        <div className="space-y-1.5 max-w-xl">
          <div className="text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-300">
            STILL HAVE A QUESTION?
          </div>
          <h2 className="text-lg sm:text-xl font-bold bg-gradient-to-r from-cyan-300 via-[#e2f1ff] to-emerald-300 bg-clip-text text-transparent">
            We&rsquo;re Here to Help Anytime
          </h2>
          <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
            Explore our live platform modules, compare subscription plans, or reach our team directly at{' '}
            <a href="mailto:support@mymickey.ai" className="text-cyan-300 underline hover:text-white">
              support@mymickey.ai
            </a>
            .
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-6 sm:gap-9 pt-1">
          <EmbeddedRippleAction
            label="Open App"
            href="/mint"
            iconName="smartphone"
            accent="cyan"
            size="lg"
            trackId="faqs_open_app"
          />
          <EmbeddedRippleAction
            label="View Pricing"
            href="/pricing"
            iconName="credit-card"
            accent="emerald"
            size="lg"
            trackId="faqs_view_pricing"
          />
          <EmbeddedRippleAction
            label="Report an Issue"
            href="/reports"
            iconName="flag"
            accent="amber"
            size="lg"
            trackId="faqs_report_issue"
          />
        </div>

        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 pt-2 border-t border-white/10 w-full text-[11px] text-slate-400">
          <Link href="/details-tools" className="hover:text-cyan-300 transition-colors">
            AI Tools Details
          </Link>
          <span>·</span>
          <Link href="/details-lab" className="hover:text-purple-300 transition-colors">
            AI Lab Details
          </Link>
          <span>·</span>
          <Link href="/details-toolkit" className="hover:text-emerald-300 transition-colors">
            Tools Kit (50) Details
          </Link>
          <span>·</span>
          <Link href="/privacy" className="hover:text-cyan-300 transition-colors">
            Privacy Policy
          </Link>
          <span>·</span>
          <Link href="/terms" className="hover:text-cyan-300 transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </div>
  );
}
