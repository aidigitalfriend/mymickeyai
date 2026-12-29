'use client';

import React, { useState } from 'react';
import { Copy, Check, Download, AlertTriangle, CheckCircle2, Info, Sparkles, Loader2 } from 'lucide-react';
import { downloadTextFile } from '../tools/toolTypes';

export async function toolskitPost<T>(
  endpoint: string,
  payload: Record<string, unknown>,
  timeoutMs = 18_000,
): Promise<{ ok: true; data: T } | { ok: false; error: string; missingEnv?: string[]; status?: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return {
        ok: false,
        error: String(body.error || body.message || `Request failed (HTTP ${res.status}).`),
        missingEnv: Array.isArray(body.missingEnv) ? body.missingEnv.map(String) : undefined,
        status: typeof body.status === 'string' ? body.status : undefined,
      };
    }
    return { ok: true, data: body as T };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error && err.name === 'AbortError'
        ? 'Request timed out waiting for live telemetry.'
        : 'Unable to reach live endpoint. Please try again.',
    };
  } finally {
    window.clearTimeout(timer);
  }
}

export async function toolskitGet<T>(
  endpoint: string,
  timeoutMs = 15_000,
): Promise<{ ok: true; data: T } | { ok: false; error: string }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(endpoint, { credentials: 'include', signal: controller.signal });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    if (!res.ok) {
      return { ok: false, error: String(body.error || body.message || `Request failed (HTTP ${res.status}).`) };
    }
    return { ok: true, data: body as T };
  } catch {
    return { ok: false, error: 'Unable to reach live endpoint.' };
  } finally {
    window.clearTimeout(timer);
  }
}

// ── Reusable Glass-HUD Components ──────────────────────────────────────────

export const HudCard: React.FC<{
  title?: string;
  accent?: 'cyan' | 'emerald' | 'violet' | 'amber' | 'red';
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}> = ({ title, accent = 'cyan', right, children, className = '' }) => {
  const accentText =
    accent === 'emerald'
      ? 'text-emerald-300'
      : accent === 'violet'
        ? 'text-purple-300'
        : accent === 'amber'
          ? 'text-amber-300'
          : accent === 'red'
            ? 'text-red-400'
            : 'text-cyan-300';
  const accentBorder =
    accent === 'emerald'
      ? 'border-emerald-400/25'
      : accent === 'violet'
        ? 'border-purple-400/25'
        : accent === 'amber'
          ? 'border-amber-400/25'
          : accent === 'red'
            ? 'border-red-400/25'
            : 'border-cyan-400/25';

  return (
    <div
      className={`rounded-xl bg-black/20 backdrop-blur-[2px] border border-white/10 ${accentBorder} p-4 sm:p-5 space-y-3 ${className}`}
    >
      {(title || right) && (
        <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2.5">
          {title ? (
            <h3 className={`text-[11px] font-bold uppercase tracking-[0.18em] ${accentText}`}>
              {title}
            </h3>
          ) : (
            <span />
          )}
          {right}
        </div>
      )}
      {children}
    </div>
  );
};

export const MetricTile: React.FC<{
  label: string;
  value: string | number;
  tone?: 'cyan' | 'emerald' | 'amber' | 'red' | 'violet';
  sub?: string;
}> = ({ label, value, tone = 'cyan', sub }) => {
  const cls =
    tone === 'emerald'
      ? 'text-[#00ff88] border-emerald-400/25'
      : tone === 'amber'
        ? 'text-[#ffaa00] border-amber-400/25'
        : tone === 'red'
          ? 'text-red-400 border-red-400/25'
          : tone === 'violet'
            ? 'text-purple-300 border-purple-400/25'
            : 'text-[#00f0ff] border-cyan-400/25';
  return (
    <div className={`rounded-lg bg-black/25 border ${cls} p-3 space-y-1`}>
      <div className="text-[9px] uppercase tracking-[0.16em] text-zinc-400">{label}</div>
      <div className={`text-lg sm:text-xl font-bold tabular-nums ${cls.split(' ')[0]}`}>{value}</div>
      {sub && <div className="text-[9.5px] text-zinc-400 truncate">{sub}</div>}
    </div>
  );
};

export const SeverityBadge: React.FC<{ level: string }> = ({ level }) => {
  const u = level.toUpperCase();
  const cls =
    u === 'CRITICAL' || u === 'HIGH' || u === 'HIGH_RISK' || u === 'MALICIOUS' || u === 'BLOCKED' || u === 'FAIL'
      ? 'bg-red-950/50 border-red-400/45 text-red-300'
      : u === 'MEDIUM' || u === 'SUSPICIOUS' || u === 'WARN' || u === 'WARNING' || u === 'KEY_OPTIONAL'
        ? 'bg-amber-950/45 border-amber-400/45 text-amber-300'
        : u === 'LOW' || u === 'INFO'
          ? 'bg-cyan-950/45 border-cyan-400/45 text-cyan-300'
          : 'bg-emerald-950/45 border-emerald-400/45 text-emerald-300';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded border text-[9px] font-bold uppercase tracking-[0.14em] ${cls}`}>
      {u}
    </span>
  );
};

export const CopyExportBar: React.FC<{ text: string; filename: string; mime?: string }> = ({
  text,
  filename,
  mime = 'text/plain;charset=utf-8',
}) => {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        onClick={() => {
          navigator.clipboard?.writeText(text).catch(() => {});
          setCopied(true);
          window.setTimeout(() => setCopied(false), 1600);
        }}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/30 border border-white/15 text-[10px] text-zinc-300 hover:text-cyan-300 hover:border-cyan-400/45 transition-all"
      >
        {copied ? <Check size={11} className="text-[#00ff88]" /> : <Copy size={11} />}
        {copied ? 'Copied' : 'Copy'}
      </button>
      <button
        type="button"
        onClick={() => downloadTextFile(filename, text, mime)}
        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-black/30 border border-white/15 text-[10px] text-zinc-300 hover:text-emerald-300 hover:border-emerald-400/45 transition-all"
      >
        <Download size={11} />
        Export
      </button>
    </div>
  );
};

export const ErrorBanner: React.FC<{ message: string }> = ({ message }) => (
  <div className="flex items-start gap-2 rounded-lg bg-red-950/35 border border-red-500/40 px-3.5 py-2.5 text-xs text-red-200">
    <AlertTriangle size={14} className="shrink-0 mt-0.5 text-red-400" />
    <span>{message}</span>
  </div>
);

export const InfoBanner: React.FC<{ message: string; ok?: boolean }> = ({ message, ok }) => (
  <div
    className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs border ${
      ok
        ? 'bg-emerald-950/30 border-emerald-400/35 text-emerald-200'
        : 'bg-cyan-950/30 border-cyan-400/35 text-cyan-200'
    }`}
  >
    {ok ? <CheckCircle2 size={14} className="shrink-0 mt-0.5 text-[#00ff88]" /> : <Info size={14} className="shrink-0 mt-0.5 text-[#00f0ff]" />}
    <span>{message}</span>
  </div>
);

export const AiAdvisorBox: React.FC<{ toolName: string; contextPrompt: string; buttonLabel?: string }> = ({
  toolName,
  contextPrompt,
  buttonLabel = 'Generate AI Remediation Playbook',
}) => {
  const [loading, setLoading] = useState(false);
  const [analysis, setAnalysis] = useState('');
  const [error, setError] = useState('');

  const runAi = async () => {
    setLoading(true);
    setError('');
    const res = await toolskitPost<{ analysis?: string }>('/api/toolskit/ai-analyze', {
      tool: toolName,
      task: contextPrompt,
    });
    setLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    setAnalysis(res.data.analysis || '');
  };

  return (
    <div className="space-y-2.5">
      <button
        type="button"
        disabled={loading || !contextPrompt.trim()}
        onClick={runAi}
        className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-violet-950/40 border border-violet-400/45 text-xs font-bold uppercase tracking-[0.14em] text-purple-200 hover:bg-violet-900/45 disabled:opacity-50 transition-all"
      >
        {loading ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}
        {loading ? 'Synthesizing...' : buttonLabel}
      </button>
      {error && <ErrorBanner message={error} />}
      {analysis && (
        <HudCard
          title="My Mickey AI — Defensive Playbook"
          accent="violet"
          right={<CopyExportBar text={analysis} filename={`${toolName.toLowerCase().replace(/\s+/g, '-')}-playbook.md`} />}
        >
          <pre className="whitespace-pre-wrap text-[11px] leading-relaxed text-zinc-200 font-mono">{analysis}</pre>
        </HudCard>
      )}
    </div>
  );
};

// ── Shared Real-Time Client Cryptographic & Parsing Helpers ────────────────

export function luhnCheck(num: string): boolean {
  const digits = num.replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let n = parseInt(digits[i], 10);
    if (dbl) {
      n *= 2;
      if (n > 9) n -= 9;
    }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export async function shaHex(algorithm: 'SHA-1' | 'SHA-256' | 'SHA-384' | 'SHA-512', data: BufferSource | string): Promise<string> {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data;
  const digest = await crypto.subtle.digest(algorithm, bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export function passwordEntropyBits(pw: string): number {
  if (!pw) return 0;
  let pool = 0;
  if (/[a-z]/.test(pw)) pool += 26;
  if (/[A-Z]/.test(pw)) pool += 26;
  if (/[0-9]/.test(pw)) pool += 10;
  if (/[^a-zA-Z0-9]/.test(pw)) pool += 33;
  return Math.round(pw.length * Math.log2(Math.max(1, pool)));
}

export interface PatternFinding {
  rule: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW';
  cwe?: string;
  line: number;
  match: string;
  remediation: string;
}

export function scanCodeSecurity(source: string): PatternFinding[] {
  const rules: Array<{
    rule: string;
    severity: PatternFinding['severity'];
    cwe: string;
    re: RegExp;
    remediation: string;
  }> = [
    {
      rule: 'Hardcoded AWS Access Key',
      severity: 'CRITICAL',
      cwe: 'CWE-798',
      re: /\bAKIA[0-9A-Z]{16}\b/,
      remediation: 'Revoke key immediately and inject credentials via environment secrets.',
    },
    {
      rule: 'Hardcoded Stripe / OpenAI / GitHub Secret',
      severity: 'CRITICAL',
      cwe: 'CWE-798',
      re: /\b(?:sk_(?:live|test)_[0-9a-zA-Z]{16,}|ghp_[0-9a-zA-Z]{24,}|sk-[A-Za-z0-9_-]{24,})\b/,
      remediation: 'Move secret into Cloudflare Worker Secrets / Vault and rotate compromised key.',
    },
    {
      rule: 'Private Key Material Embedded',
      severity: 'CRITICAL',
      cwe: 'CWE-321',
      re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
      remediation: 'Remove private key from source repository and load via KMS/secret store.',
    },
    {
      rule: 'SQL Injection Concatenation',
      severity: 'HIGH',
      cwe: 'CWE-89',
      re: /(?:SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(?:\+\s*[a-zA-Z_$]|\$\{)/i,
      remediation: 'Use parameterized prepared statements (`.bind(...)`) instead of string interpolation.',
    },
    {
      rule: 'Unsafe eval / Function Execution',
      severity: 'HIGH',
      cwe: 'CWE-95',
      re: /\b(?:eval|new\s+Function)\s*\(/,
      remediation: 'Eliminate dynamic code evaluation; use safe JSON parsing or declarative logic.',
    },
    {
      rule: 'DOM XSS Sink (innerHTML / dangerouslySetInnerHTML)',
      severity: 'HIGH',
      cwe: 'CWE-79',
      re: /\.innerHTML\s*=|dangerouslySetInnerHTML|document\.write\s*\(/,
      remediation: 'Use textContent or sanitize HTML strictly with an allowlist sanitizer.',
    },
    {
      rule: 'Shell Command Execution Risk',
      severity: 'HIGH',
      cwe: 'CWE-78',
      re: /\b(?:exec|execSync|spawn|system|popen)\s*\([^)]*(?:\+|\$\{)/,
      remediation: 'Pass arguments as an array without shell interpolation and validate inputs strictly.',
    },
    {
      rule: 'Weak Hash Algorithm (MD5 / SHA1)',
      severity: 'MEDIUM',
      cwe: 'CWE-328',
      re: /createHash\s*\(\s*['"](?:md5|sha1)['"]\s*\)/i,
      remediation: 'Upgrade to SHA-256/SHA-512 for integrity or PBKDF2/Argon2 for passwords.',
    },
    {
      rule: 'Disabled TLS Certificate Verification',
      severity: 'HIGH',
      cwe: 'CWE-295',
      re: /NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*['"]?0|rejectUnauthorized\s*:\s*false|verify\s*=\s*False/,
      remediation: 'Keep TLS certificate verification enabled in all environments.',
    },
    {
      rule: 'Overly Permissive CORS Wildcard',
      severity: 'MEDIUM',
      cwe: 'CWE-942',
      re: /Access-Control-Allow-Origin['":\s]+\*/,
      remediation: 'Restrict CORS origins to explicit trusted domains.',
    },
  ];

  const lines = source.split(/\r?\n/);
  const out: PatternFinding[] = [];
  lines.forEach((lineText, idx) => {
    for (const r of rules) {
      const m = lineText.match(r.re);
      if (m) {
        out.push({
          rule: r.rule,
          severity: r.severity,
          cwe: r.cwe,
          line: idx + 1,
          match: m[0].slice(0, 80),
          remediation: r.remediation,
        });
      }
    }
  });
  return out;
}

export interface SensitiveMatch {
  category: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM';
  value: string;
  masked: string;
}

export function scanSensitiveData(text: string): { matches: SensitiveMatch[]; redacted: string } {
  const matches: SensitiveMatch[] = [];
  let redacted = text;

  const patterns: Array<{
    category: string;
    severity: SensitiveMatch['severity'];
    re: RegExp;
    validator?: (val: string) => boolean;
    mask: (val: string) => string;
  }> = [
    {
      category: 'Payment Card (PCI)',
      severity: 'CRITICAL',
      re: /\b(?:\d[ -]*?){13,19}\b/g,
      validator: luhnCheck,
      mask: (v) => `[REDACTED-CARD-****${v.replace(/\D/g, '').slice(-4)}]`,
    },
    {
      category: 'US SSN (PII)',
      severity: 'CRITICAL',
      re: /\b\d{3}-\d{2}-\d{4}\b/g,
      mask: () => '[REDACTED-SSN]',
    },
    {
      category: 'JWT Bearer Token',
      severity: 'CRITICAL',
      re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g,
      mask: () => '[REDACTED-JWT]',
    },
    {
      category: 'API Secret Key',
      severity: 'CRITICAL',
      re: /\b(?:sk_(?:live|test)_[0-9a-zA-Z]{14,}|AKIA[0-9A-Z]{16}|ghp_[0-9a-zA-Z]{20,})\b/g,
      mask: () => '[REDACTED-API-KEY]',
    },
    {
      category: 'Email Address (PII)',
      severity: 'MEDIUM',
      re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
      mask: () => '[REDACTED-EMAIL]',
    },
    {
      category: 'Phone Number (PII)',
      severity: 'MEDIUM',
      re: /\b(?:\+\d{1,3}[\s.-]?)?\(?\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/g,
      mask: () => '[REDACTED-PHONE]',
    },
    {
      category: 'IPv4 Address',
      severity: 'MEDIUM',
      re: /\b(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)\b/g,
      mask: () => '[REDACTED-IP]',
    },
  ];

  for (const p of patterns) {
    redacted = redacted.replace(p.re, (found) => {
      if (p.validator && !p.validator(found)) return found;
      const masked = p.mask(found);
      matches.push({ category: p.category, severity: p.severity, value: found, masked });
      return masked;
    });
  }
  return { matches, redacted };
}
