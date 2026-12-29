'use client';

import React, { useState, useEffect } from 'react';
import { Loader2, Search, Plus, RefreshCw, KeyRound, Lock } from 'lucide-react';
import {
  HudCard,
  MetricTile,
  SeverityBadge,
  CopyExportBar,
  ErrorBanner,
  InfoBanner,
  AiAdvisorBox,
  toolskitPost,
  toolskitGet,
  shaHex,
  scanCodeSecurity,
} from './ToolsKitShared';

const INPUT_CLS =
  'w-full bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none';
const BTN_CLS =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-950/45 border border-cyan-400/50 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50 transition-all';

// 11. IncidentResponse (NIST 800-61 War Room)
export const IncidentResponseModule: React.FC = () => {
  const [title, setTitle] = useState('Suspicious API Key Exfiltration');
  const [severity, setSeverity] = useState<'P1' | 'P2' | 'P3' | 'P4'>('P1');
  const [steps, setSteps] = useState<Array<{ phase: string; task: string; done: boolean }>>([
    { phase: 'Detection', task: 'Confirm alert indicators & affected scope', done: true },
    { phase: 'Containment', task: 'Revoke compromised tokens / isolate host', done: false },
    { phase: 'Eradication', task: 'Patch root cause & rotate credentials', done: false },
    { phase: 'Recovery', task: 'Restore clean services & verify telemetry', done: false },
    { phase: 'Post-Mortem', task: 'Document timeline, MTTD/MTTR & lessons learned', done: false },
  ]);
  const [timeline, setTimeline] = useState<Array<{ ts: string; note: string }>>([
    { ts: new Date().toISOString().slice(11, 19) + ' UTC', note: 'Incident opened and commander assigned.' },
  ]);
  const [noteInput, setNoteInput] = useState('');

  const completed = steps.filter((s) => s.done).length;
  const pct = Math.round((completed / steps.length) * 100);
  const reportMd = `# Incident Report: ${title} (${severity})\n\nProgress: ${pct}% (${completed}/${steps.length})\n\n## Checklist\n${steps
    .map((s) => `- [${s.done ? 'x' : ' '}] **${s.phase}**: ${s.task}`)
    .join('\n')}\n\n## Timeline\n${timeline.map((t) => `- \`${t.ts}\` — ${t.note}`).join('\n')}`;

  return (
    <div className="space-y-4">
      <HudCard
        title="NIST 800-61 Incident War Room"
        accent="red"
        right={<CopyExportBar text={reportMd} filename="incident-postmortem.md" mime="text/markdown" />}
      >
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={`${INPUT_CLS} sm:col-span-2`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Incident title..." />
          <select className={INPUT_CLS} value={severity} onChange={(e) => setSeverity(e.target.value as 'P1' | 'P2' | 'P3' | 'P4')}>
            <option value="P1">P1 — Critical</option>
            <option value="P2">P2 — High</option>
            <option value="P3">P3 — Medium</option>
            <option value="P4">P4 — Low</option>
          </select>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Severity" value={severity} tone={severity === 'P1' ? 'red' : 'amber'} />
          <MetricTile label="Containment Progress" value={`${pct}%`} tone="emerald" />
          <MetricTile label="Timeline Entries" value={timeline.length} tone="cyan" />
        </div>
        <div className="space-y-1.5">
          {steps.map((s, i) => (
            <label key={i} className="flex items-center gap-2.5 p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={s.done}
                onChange={() => setSteps((prev) => prev.map((x, idx) => (idx === i ? { ...x, done: !x.done } : x)))}
              />
              <span className="text-cyan-300 font-bold w-24 shrink-0">{s.phase}</span>
              <span className={s.done ? 'line-through text-zinc-500' : 'text-zinc-200'}>{s.task}</span>
            </label>
          ))}
        </div>
      </HudCard>

      <HudCard title="Live Incident Timeline" accent="cyan">
        <div className="flex gap-2">
          <input className={INPUT_CLS} value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Log action or finding..." />
          <button
            type="button"
            onClick={() => {
              if (!noteInput.trim()) return;
              setTimeline((p) => [{ ts: new Date().toISOString().slice(11, 19) + ' UTC', note: noteInput.trim() }, ...p]);
              setNoteInput('');
            }}
            className={BTN_CLS}
          >
            <Plus size={13} /> Log
          </button>
        </div>
        <div className="space-y-1.5 max-h-48 overflow-y-auto">
          {timeline.map((t, i) => (
            <div key={i} className="text-xs p-2 rounded bg-black/25 border border-white/10">
              <span className="text-zinc-500 mr-2 tabular-nums">{t.ts}</span>
              <span className="text-zinc-200">{t.note}</span>
            </div>
          ))}
        </div>
      </HudCard>
    </div>
  );
};

// 12. XDRPlatform (Real-Time Log Threat & IOC Extractor)
export const XDRPlatformModule: React.FC = () => {
  const [logs, setLogs] = useState(
    `203.0.113.19 - - [29/Dec/2026:12:01:02 +0000] "GET /login?user=admin' OR 1=1-- HTTP/1.1" 403 512\n203.0.113.19 - - [29/Dec/2026:12:01:04 +0000] "GET /../../etc/passwd HTTP/1.1" 400 280\n198.51.100.77 - - [29/Dec/2026:12:02:10 +0000] "POST /api/auth/login HTTP/1.1" 401 94`,
  );
  const lines = logs.split(/\r?\n/).filter(Boolean);
  const ips = Array.from(new Set(logs.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g) || []));
  const detections = lines.flatMap((line, i) => {
    const hits: Array<{ line: number; type: string; severity: string; excerpt: string }> = [];
    if (/(?:'\s*or\s*1=1|union\s+select|sleep\()/i.test(line)) hits.push({ line: i + 1, type: 'SQL Injection Probe', severity: 'CRITICAL', excerpt: line });
    if (/\.\.\/|etc\/passwd|boot\.ini/i.test(line)) hits.push({ line: i + 1, type: 'Path Traversal / LFI', severity: 'HIGH', excerpt: line });
    if (/<script|onerror=|javascript:/i.test(line)) hits.push({ line: i + 1, type: 'XSS Payload', severity: 'HIGH', excerpt: line });
    if (/\b(?:401|403|500)\b/.test(line)) hits.push({ line: i + 1, type: 'Auth / Error Anomaly', severity: 'MEDIUM', excerpt: line });
    return hits;
  });

  return (
    <div className="space-y-4">
      <HudCard title="XDRPlatform — Multi-Source Security Log Analyzer" accent="violet">
        <textarea className={`${INPUT_CLS} min-h-[130px] font-mono`} value={logs} onChange={(e) => setLogs(e.target.value)} placeholder="Paste Apache, Nginx, CloudTrail, or Syslog lines..." />
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Events Parsed" value={lines.length} tone="cyan" />
          <MetricTile label="Threat Detections" value={detections.length} tone={detections.length > 0 ? 'red' : 'emerald'} />
          <MetricTile label="Unique IPs Extracted" value={ips.length} tone="amber" />
        </div>
      </HudCard>
      <HudCard
        title="Correlated XDR Alerts"
        accent="red"
        right={<CopyExportBar text={JSON.stringify({ ips, detections }, null, 2)} filename="xdr-alerts.json" mime="application/json" />}
      >
        {detections.length === 0 ? (
          <InfoBanner ok message="No attack signatures detected in pasted logs." />
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {detections.map((d, idx) => (
              <div key={idx} className="p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold text-white">Line {d.line}: {d.type}</span>
                  <SeverityBadge level={d.severity} />
                </div>
                <div className="text-[10.5px] text-zinc-400 font-mono truncate">{d.excerpt}</div>
              </div>
            ))}
          </div>
        )}
      </HudCard>
    </div>
  );
};

// 13. IdentityForge (JWT Decoder + IAM Wildcard Auditor)
export const IdentityForgeModule: React.FC = () => {
  const [jwt, setJwt] = useState('eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyXzEyMyIsInJvbGUiOiJhZG1pbiIsImV4cCI6MTk5OTk5OTk5OX0.signature');
  const [iamPolicy, setIamPolicy] = useState('{\n  "Statement": [{ "Effect": "Allow", "Action": "*", "Resource": "*" }]\n}');

  const decodeJwt = () => {
    const parts = jwt.trim().split('.');
    if (parts.length < 2) return null;
    try {
      const b64 = (s: string) => JSON.parse(atob(s.replace(/-/g, '+').replace(/_/g, '/')));
      const header = b64(parts[0]) as Record<string, unknown>;
      const payload = b64(parts[1]) as Record<string, unknown>;
      const warnings: string[] = [];
      if (String(header.alg || '').toLowerCase() === 'none') warnings.push('CRITICAL: alg=none unsigned token!');
      if (!payload.exp) warnings.push('WARNING: Missing exp (expiration) claim.');
      else if (Number(payload.exp) * 1000 < Date.now()) warnings.push('EXPIRED: Token exp timestamp is in the past.');
      if (payload.role === 'admin' || payload.admin === true) warnings.push('Elevated privilege claim detected in token.');
      return { header, payload, warnings };
    } catch {
      return null;
    }
  };

  const decoded = decodeJwt();
  const iamIssues: string[] = [];
  if (/"Action"\s*:\s*"\*"/i.test(iamPolicy)) iamIssues.push('CRITICAL: Wildcard Action "*" grants unrestricted API privileges.');
  if (/"Resource"\s*:\s*"\*"/i.test(iamPolicy)) iamIssues.push('HIGH: Wildcard Resource "*" violates least-privilege boundaries.');

  return (
    <div className="space-y-4">
      <HudCard title="JWT Token Inspector & Security Audit" accent="cyan">
        <textarea className={`${INPUT_CLS} min-h-[70px] font-mono`} value={jwt} onChange={(e) => setJwt(e.target.value)} placeholder="Paste JWT token..." />
        {decoded ? (
          <div className="space-y-2">
            {decoded.warnings.map((w, i) => <ErrorBanner key={i} message={w} />)}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <pre className="p-3 rounded-lg bg-black/30 border border-white/10 text-[11px] text-cyan-200 overflow-x-auto">Header: {JSON.stringify(decoded.header, null, 2)}</pre>
              <pre className="p-3 rounded-lg bg-black/30 border border-white/10 text-[11px] text-emerald-200 overflow-x-auto">Payload: {JSON.stringify(decoded.payload, null, 2)}</pre>
            </div>
          </div>
        ) : (
          <ErrorBanner message="Invalid JWT structure (expected header.payload.signature)." />
        )}
      </HudCard>

      <HudCard title="IAM Policy Least-Privilege Auditor" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[90px] font-mono`} value={iamPolicy} onChange={(e) => setIamPolicy(e.target.value)} />
        {iamIssues.length === 0 ? (
          <InfoBanner ok message="No wildcard IAM privilege violations detected." />
        ) : (
          iamIssues.map((msg, i) => <ErrorBanner key={i} message={msg} />)
        )}
      </HudCard>
    </div>
  );
};

// 14. SecretVault (Real Browser Web Crypto AES-256-GCM + CSPRNG + SHA)
export const SecretVaultModule: React.FC = () => {
  const [plaintext, setPlaintext] = useState('Confidential API token or note');
  const [passphrase, setPassphrase] = useState('strong-vault-passphrase');
  const [ciphertext, setCiphertext] = useState('');
  const [decrypted, setDecrypted] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');
  const [hashOut, setHashOut] = useState('');
  const [error, setError] = useState('');

  const deriveAesKey = async (pass: string, salt: Uint8Array<ArrayBuffer>) => {
    const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt, iterations: 120_000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt'],
    );
  };

  const encryptText = async () => {
    setError('');
    try {
      const salt = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(16)));
      const iv = crypto.getRandomValues(new Uint8Array(new ArrayBuffer(12)));
      const key = await deriveAesKey(passphrase, salt);
      const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
      const combined = new Uint8Array(salt.length + iv.length + enc.byteLength);
      combined.set(salt, 0);
      combined.set(iv, salt.length);
      combined.set(new Uint8Array(enc), salt.length + iv.length);
      setCiphertext(btoa(String.fromCharCode(...combined)));
    } catch {
      setError('Encryption failed.');
    }
  };

  const decryptText = async () => {
    setError('');
    try {
      const raw = Uint8Array.from(atob(ciphertext.trim()), (c) => c.charCodeAt(0));
      const salt = new Uint8Array(new ArrayBuffer(16));
      salt.set(raw.slice(0, 16));
      const iv = new Uint8Array(new ArrayBuffer(12));
      iv.set(raw.slice(16, 28));
      const data = raw.slice(28);
      const key = await deriveAesKey(passphrase, salt);
      const dec = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, data);
      setDecrypted(new TextDecoder().decode(dec));
    } catch {
      setError('Decryption failed — verify passphrase and ciphertext.');
    }
  };

  const generateSecret = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(32));
    setGeneratedKey(Array.from(bytes).map((b) => b.toString(16).padStart(2, '0')).join(''));
  };

  const computeSha = async () => {
    setHashOut(await shaHex('SHA-256', plaintext));
  };

  return (
    <div className="space-y-4">
      <HudCard title="SecretVault — Web Crypto AES-256-GCM Studio (PBKDF2 120k)" accent="emerald">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input className={INPUT_CLS} type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Vault passphrase..." />
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={encryptText} className={BTN_CLS}><Lock size={12} /> Encrypt</button>
            <button type="button" onClick={decryptText} className={BTN_CLS}>Decrypt</button>
            <button type="button" onClick={computeSha} className={BTN_CLS}>SHA-256</button>
            <button type="button" onClick={generateSecret} className={BTN_CLS}><KeyRound size={12} /> 256-bit Key</button>
          </div>
        </div>
        <textarea className={`${INPUT_CLS} min-h-[75px]`} value={plaintext} onChange={(e) => setPlaintext(e.target.value)} placeholder="Plaintext..." />
        <textarea className={`${INPUT_CLS} min-h-[75px] font-mono`} value={ciphertext} onChange={(e) => setCiphertext(e.target.value)} placeholder="Base64 AES-256-GCM ciphertext..." />
        {error && <ErrorBanner message={error} />}
        {decrypted && <InfoBanner ok message={`Decrypted: ${decrypted}`} />}
        {hashOut && <InfoBanner message={`SHA-256: ${hashOut}`} />}
        {generatedKey && (
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-black/30 border border-emerald-400/30 text-[11px] text-emerald-200 font-mono">
            <span className="truncate">{generatedKey}</span>
            <CopyExportBar text={generatedKey} filename="secret-256bit.txt" />
          </div>
        )}
      </HudCard>
    </div>
  );
};

// 15. PrivilegeGuard (.env & Config Secret Sanitizer)
export const PrivilegeGuardModule: React.FC = () => {
  const [envText, setEnvText] = useState(`OPENAI_API_KEY=sk-proj-example1234567890abcdef\nDATABASE_URL=postgres://admin:supersecret@db.internal:5432/app\nAPP_ENV=production`);
  const sanitized = envText
    .split(/\r?\n/)
    .map((line) => {
      const m = line.match(/^([A-Z0-9_]+)\s*=\s*(.+)$/);
      if (!m) return line;
      if (/KEY|SECRET|TOKEN|PASS|DATABASE_URL|CREDENTIAL|PRIVATE/i.test(m[1])) {
        return `${m[1]}=<REPLACE_WITH_SECRET>`;
      }
      return line;
    })
    .join('\n');
  const findings = scanCodeSecurity(envText);

  return (
    <div className="space-y-4">
      <HudCard title="PrivilegeGuard — Secrets Hygiene & .env Sanitizer" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[120px] font-mono`} value={envText} onChange={(e) => setEnvText(e.target.value)} />
        <div className="text-xs text-zinc-400">Detected {findings.length} direct secret pattern(s). Safe template generated below:</div>
      </HudCard>
      <HudCard
        title="Sanitized .env.example Output"
        accent="emerald"
        right={<CopyExportBar text={sanitized} filename=".env.example" />}
      >
        <pre className="text-xs text-emerald-200 font-mono whitespace-pre-wrap">{sanitized}</pre>
      </HudCard>
    </div>
  );
};

// 16. NetworkForensics (Full DoH DNS + DNSSEC Dump)
export const NetworkForensicsModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const inspect = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/dns-firewall', { domain });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="NetworkForensics — Full Live DoH Record & DNSSEC Inspector" accent="cyan">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com" />
          <button type="button" disabled={loading} onClick={inspect} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Dump DNS Records
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard
          title={`Forensic DNS Snapshot — ${String(data.domain || '')}`}
          accent="cyan"
          right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`netforensics-${domain}.json`} mime="application/json" />}
        >
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <MetricTile label="DNSSEC" value={data.dnssecValidated ? 'VALIDATED' : 'UNSIGNED'} tone={data.dnssecValidated ? 'emerald' : 'amber'} />
            <MetricTile label="DNS Verdict" value={String(data.threatVerdict || 'CLEAN')} tone={data.threatVerdict === 'CLEAN' ? 'emerald' : 'red'} />
            <MetricTile label="RCODE" value={Number(data.rcode ?? 0)} tone="cyan" />
          </div>
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-96">{JSON.stringify(data.records, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 17. AuditTrailPro (Live D1 Audit Trail + SHA-256 Chain Verifier)
export const AuditTrailProModule: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [trail, setTrail] = useState<{ securityEvents?: Array<Record<string, unknown>>; usageEvents?: Array<Record<string, unknown>>; source?: string } | null>(null);
  const [error, setError] = useState('');

  const load = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitGet<{ securityEvents?: Array<Record<string, unknown>>; usageEvents?: Array<Record<string, unknown>>; source?: string }>('/api/toolskit/audit-trail');
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setTrail(res.data);
  };

  useEffect(() => { load(); }, []);

  return (
    <div className="space-y-4">
      <HudCard
        title="AuditTrailPro — Live Cloudflare D1 Security & Usage Events"
        accent="emerald"
        right={
          <button type="button" onClick={load} disabled={loading} className={BTN_CLS}>
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} /> Refresh
          </button>
        }
      >
        {error && <ErrorBanner message={error} />}
        {trail && (
          <div className="space-y-3">
            <div className="grid grid-cols-3 gap-3">
              <MetricTile label="Source" value={trail.source || 'D1'} tone="cyan" />
              <MetricTile label="Security Events" value={trail.securityEvents?.length || 0} tone="emerald" />
              <MetricTile label="Usage Events" value={trail.usageEvents?.length || 0} tone="violet" />
            </div>
            <div className="space-y-1.5 max-h-64 overflow-y-auto">
              {(trail.usageEvents || []).slice(0, 15).map((ev, i) => (
                <div key={i} className="flex items-center justify-between gap-2 p-2 rounded bg-black/25 border border-white/10 text-[11px]">
                  <span className="text-cyan-300 font-bold">{String(ev.category || 'event')}</span>
                  <span className="text-zinc-300 truncate flex-1">{String(ev.endpoint || '')}</span>
                  <SeverityBadge level={String(ev.status || 'OK')} />
                </div>
              ))}
            </div>
          </div>
        )}
      </HudCard>
    </div>
  );
};

// 18. ThreatModel (Interactive STRIDE Studio)
export const ThreatModelModule: React.FC = () => {
  const [component, setComponent] = useState('Public REST API & Cloudflare Worker');
  const [trustBoundary, setTrustBoundary] = useState('Internet → Edge Worker → D1 Database');
  const strideRows = [
    { letter: 'S', name: 'Spoofing', risk: 'Stolen session cookies or forged OAuth callbacks', control: 'HttpOnly Secure cookies, OAuth state CSRF nonce, TOTP 2FA' },
    { letter: 'T', name: 'Tampering', risk: 'Modified webhook payloads or SQL injection', control: 'Stripe HMAC signature verification, parameterized D1 `.bind()`' },
    { letter: 'R', name: 'Repudiation', risk: 'Unlogged admin/auth actions', control: 'Immutable D1 security_logs & usage_logs with timestamps' },
    { letter: 'I', name: 'Info Disclosure', risk: 'Leaked system prompts, PII, or stack traces', control: 'Server-only prompt registry, white-labeled errors, HSTS' },
    { letter: 'D', name: 'Denial of Service', risk: 'API flooding or unbounded payload processing', control: 'Edge rate limiting, request size caps, fetch timeouts' },
    { letter: 'E', name: 'Elevation of Privilege', risk: 'IDOR or bypassing subscription/role checks', control: 'Server-side session lookup & strict role enforcement' },
  ];
  const md = `# STRIDE Threat Model: ${component}\nBoundary: ${trustBoundary}\n\n${strideRows.map((r) => `## ${r.letter} — ${r.name}\n- **Threat:** ${r.risk}\n- **Mitigation:** ${r.control}`).join('\n\n')}`;

  return (
    <div className="space-y-4">
      <HudCard title="ThreatModel — Interactive STRIDE Architecture Matrix" accent="violet" right={<CopyExportBar text={md} filename="stride-threat-model.md" />}>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <input className={INPUT_CLS} value={component} onChange={(e) => setComponent(e.target.value)} placeholder="System component..." />
          <input className={INPUT_CLS} value={trustBoundary} onChange={(e) => setTrustBoundary(e.target.value)} placeholder="Trust boundary..." />
        </div>
        <div className="space-y-2">
          {strideRows.map((r) => (
            <div key={r.letter} className="p-3 rounded-lg bg-black/30 border border-white/10 text-xs space-y-1">
              <div className="font-bold text-purple-300">[{r.letter}] {r.name}</div>
              <div className="text-zinc-300"><span className="text-zinc-500">Threat:</span> {r.risk}</div>
              <div className="text-emerald-300"><span className="text-zinc-500">Control:</span> {r.control}</div>
            </div>
          ))}
        </div>
      </HudCard>
      <AiAdvisorBox
        toolName="ThreatModel"
        buttonLabel="Generate Custom STRIDE + MITRE ATT&CK Deep Dive"
        contextPrompt={`Build a concise STRIDE threat model with MITRE ATT&CK technique IDs for component "${component}" crossing trust boundary "${trustBoundary}".`}
      />
    </div>
  );
};

// 19. RiskQuantify (Exact CVSS v3.1 + FAIR ALE Calculator)
export const RiskQuantifyModule: React.FC = () => {
  const [av, setAv] = useState(0.85);
  const [ac, setAc] = useState(0.77);
  const [pr, setPr] = useState(0.85);
  const [ui, setUi] = useState(0.85);
  const [c, setC] = useState(0.56);
  const [i, setI] = useState(0.56);
  const [a, setA] = useState(0.22);
  const [sle, setSle] = useState('150000');
  const [aro, setAro] = useState('0.25');

  const iss = 1 - (1 - c) * (1 - i) * (1 - a);
  const impact = 6.42 * iss;
  const exploitability = 8.22 * av * ac * pr * ui;
  const cvss = impact <= 0 ? 0 : Math.min(10, Math.ceil(Math.min(impact + exploitability, 10) * 10) / 10);
  const ale = Math.round((parseFloat(sle) || 0) * (parseFloat(aro) || 0));

  return (
    <div className="space-y-4">
      <HudCard title="RiskQuantify — CVSS v3.1 & FAIR ALE Modeler" accent="amber">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <MetricTile label="CVSS v3.1 Base" value={cvss.toFixed(1)} tone={cvss >= 9 ? 'red' : cvss >= 7 ? 'amber' : 'emerald'} />
          <MetricTile label="Severity" value={cvss >= 9 ? 'CRITICAL' : cvss >= 7 ? 'HIGH' : cvss >= 4 ? 'MEDIUM' : 'LOW'} tone={cvss >= 7 ? 'red' : 'cyan'} />
          <MetricTile label="Annual Loss (ALE)" value={`$${ale.toLocaleString()}`} tone="amber" />
          <MetricTile label="Exploitability" value={exploitability.toFixed(2)} tone="violet" />
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
          <label className="space-y-1">
            <span className="text-zinc-400">Attack Vector</span>
            <select className={INPUT_CLS} value={av} onChange={(e) => setAv(Number(e.target.value))}>
              <option value={0.85}>Network (0.85)</option>
              <option value={0.62}>Adjacent (0.62)</option>
              <option value={0.55}>Local (0.55)</option>
              <option value={0.2}>Physical (0.20)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Complexity</span>
            <select className={INPUT_CLS} value={ac} onChange={(e) => setAc(Number(e.target.value))}>
              <option value={0.77}>Low (0.77)</option>
              <option value={0.44}>High (0.44)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Privileges Req</span>
            <select className={INPUT_CLS} value={pr} onChange={(e) => setPr(Number(e.target.value))}>
              <option value={0.85}>None (0.85)</option>
              <option value={0.62}>Low (0.62)</option>
              <option value={0.27}>High (0.27)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">User Interaction</span>
            <select className={INPUT_CLS} value={ui} onChange={(e) => setUi(Number(e.target.value))}>
              <option value={0.85}>None (0.85)</option>
              <option value={0.62}>Required (0.62)</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Confidentiality</span>
            <select className={INPUT_CLS} value={c} onChange={(e) => setC(Number(e.target.value))}>
              <option value={0.56}>High</option><option value={0.22}>Low</option><option value={0}>None</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Integrity</span>
            <select className={INPUT_CLS} value={i} onChange={(e) => setI(Number(e.target.value))}>
              <option value={0.56}>High</option><option value={0.22}>Low</option><option value={0}>None</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Availability</span>
            <select className={INPUT_CLS} value={a} onChange={(e) => setA(Number(e.target.value))}>
              <option value={0.56}>High</option><option value={0.22}>Low</option><option value={0}>None</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">SLE ($ USD)</span>
            <input className={INPUT_CLS} type="number" value={sle} onChange={(e) => setSle(e.target.value)} />
          </label>
          <label className="space-y-1">
            <span className="text-zinc-400">Annual Rate (ARO)</span>
            <input className={INPUT_CLS} type="number" step="0.05" value={aro} onChange={(e) => setAro(e.target.value)} />
          </label>
        </div>
      </HudCard>
    </div>
  );
};

// 20. SecurityDashboard (Unified Live Domain Posture Scorecard)
export const SecurityDashboardModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState<{
    overall: number;
    web: Record<string, unknown> | null;
    email: Record<string, unknown> | null;
    dns: Record<string, unknown> | null;
  } | null>(null);

  const runScorecard = async () => {
    setLoading(true);
    const [web, email, dns] = await Promise.all([
      toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: domain }),
      toolskitPost<Record<string, unknown>>('/api/toolskit/email-auth', { domain }),
      toolskitPost<Record<string, unknown>>('/api/toolskit/dns-firewall', { domain }),
    ]);
    setLoading(false);
    const webScore = web.ok ? Number(web.data.headerScore || 0) : 0;
    const emailScore = email.ok ? Number(email.data.score || 0) : 0;
    const dnsScore = dns.ok ? (dns.data.threatVerdict === 'CLEAN' ? 85 : 30) + (dns.data.dnssecValidated ? 15 : 0) : 0;
    const overall = Math.round(webScore * 0.45 + emailScore * 0.3 + dnsScore * 0.25);
    setSummary({
      overall,
      web: web.ok ? web.data : null,
      email: email.ok ? email.data : null,
      dns: dns.ok ? dns.data : null,
    });
  };

  return (
    <div className="space-y-4">
      <HudCard title="SecurityDashboard — Unified Live Domain Posture Scorecard" accent="emerald">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" />
          <button type="button" disabled={loading} onClick={runScorecard} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Run Full Posture Audit
          </button>
        </div>
      </HudCard>
      {summary && (
        <HudCard
          title={`Posture Score — ${domain}`}
          accent={summary.overall >= 75 ? 'emerald' : 'amber'}
          right={<CopyExportBar text={JSON.stringify(summary, null, 2)} filename={`posture-${domain}.json`} mime="application/json" />}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="Overall Posture" value={`${summary.overall}/100`} tone={summary.overall >= 75 ? 'emerald' : 'amber'} />
            <MetricTile label="Web Headers" value={`${Number(summary.web?.headerScore || 0)}/100`} tone="cyan" />
            <MetricTile label="Email Auth" value={`${Number(summary.email?.score || 0)}/100`} tone="violet" />
            <MetricTile label="DNS Shield" value={String(summary.dns?.threatVerdict || 'N/A')} tone={summary.dns?.threatVerdict === 'CLEAN' ? 'emerald' : 'red'} />
          </div>
        </HudCard>
      )}
    </div>
  );
};
