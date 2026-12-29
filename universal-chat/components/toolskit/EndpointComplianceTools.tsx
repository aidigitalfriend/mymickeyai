'use client';

import React, { useState } from 'react';
import { Loader2, Search } from 'lucide-react';
import {
  HudCard,
  MetricTile,
  SeverityBadge,
  CopyExportBar,
  ErrorBanner,
  InfoBanner,
  toolskitPost,
  scanSensitiveData,
} from './ToolsKitShared';

const INPUT_CLS =
  'w-full bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none';
const BTN_CLS =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-950/45 border border-cyan-400/50 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50 transition-all';

// Reusable Interactive Compliance Checklist Framework with Live Domain Technical Evidence
const ComplianceChecklist: React.FC<{
  title: string;
  accent: 'cyan' | 'emerald' | 'violet' | 'amber';
  filename: string;
  items: Array<{ id: string; domain: string; control: string; defaultDone?: boolean }>;
}> = ({ title, accent, filename, items }) => {
  const [checked, setChecked] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(items.map((it) => [it.id, Boolean(it.defaultDone)])),
  );
  const [domain, setDomain] = useState('mymickey.ai');
  const [probing, setProbing] = useState(false);
  const [liveProof, setLiveProof] = useState<string>('');

  const pullLiveEvidence = async () => {
    setProbing(true);
    const [web, ssl] = await Promise.all([
      toolskitPost<{ httpStatus?: number; grade?: string; headerScore?: number; privacy?: { hasPrivacyLink?: boolean; trackers?: string[] } }>('/api/toolskit/web-audit', { target: domain, includeExtras: false }),
      toolskitPost<{ httpsReachable?: boolean; hstsPreloadReady?: boolean }>('/api/toolskit/ssl-monitor', { domain }),
    ]);
    setProbing(false);
    const parts: string[] = [];
    if (web.ok) {
      parts.push(`HTTP=${web.data.httpStatus} HeaderGrade=${web.data.grade}(${web.data.headerScore}/100) PrivacyLink=${Boolean(web.data.privacy?.hasPrivacyLink)} Trackers=${web.data.privacy?.trackers?.length ?? 0}`);
    }
    if (ssl.ok) {
      parts.push(`HTTPS=${Boolean(ssl.data.httpsReachable)} HSTSPreload=${Boolean(ssl.data.hstsPreloadReady)}`);
    }
    setLiveProof(parts.join(' | ') || 'Live evidence check failed.');
  };

  const doneCount = items.filter((it) => checked[it.id]).length;
  const pct = Math.round((doneCount / items.length) * 100);
  const exportMd = `# ${title} — Readiness Report\n\nScore: ${pct}% (${doneCount}/${items.length} controls verified)\nGenerated: ${new Date().toISOString()}\n${liveProof ? `Live Technical Evidence (${domain}): ${liveProof}\n` : ''}\n${items
    .map((it) => `- [${checked[it.id] ? 'x' : ' '}] **${it.id} (${it.domain})**: ${it.control}`)
    .join('\n')}`;

  return (
    <HudCard title={title} accent={accent} right={<CopyExportBar text={exportMd} filename={filename} mime="text/markdown" />}>
      <div className="flex flex-col sm:flex-row gap-2">
        <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="Verify live technical evidence for domain..." />
        <button type="button" disabled={probing} onClick={pullLiveEvidence} className={BTN_CLS}>
          {probing ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Pull Live Evidence
        </button>
      </div>
      {liveProof && <InfoBanner ok message={`Live Technical Evidence (${domain}): ${liveProof}`} />}
      <div className="grid grid-cols-3 gap-3">
        <MetricTile label="Readiness" value={`${pct}%`} tone={pct >= 80 ? 'emerald' : pct >= 50 ? 'amber' : 'red'} />
        <MetricTile label="Verified" value={`${doneCount}/${items.length}`} tone="cyan" />
        <MetricTile label="Open Gaps" value={items.length - doneCount} tone={items.length - doneCount === 0 ? 'emerald' : 'amber'} />
      </div>
      <div className="space-y-1.5 max-h-80 overflow-y-auto pr-1">
        {items.map((it) => (
          <label key={it.id} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs cursor-pointer hover:border-white/25">
            <input
              type="checkbox"
              className="mt-0.5"
              checked={Boolean(checked[it.id])}
              onChange={() => setChecked((p) => ({ ...p, [it.id]: !p[it.id] }))}
            />
            <div className="min-w-0">
              <span className="font-bold text-cyan-300 mr-2">{it.id}</span>
              <span className="text-[10px] uppercase tracking-wider text-zinc-400 mr-2">[{it.domain}]</span>
              <span className={checked[it.id] ? 'text-zinc-400 line-through' : 'text-zinc-100'}>{it.control}</span>
            </div>
          </label>
        ))}
      </div>
    </HudCard>
  );
};

// 41. DLPAdvanced (Sensitivity Classification + Redaction)
export const DLPAdvancedModule: React.FC = () => {
  const [doc, setDoc] = useState('Internal payroll export: john.smith@acme.io | SSN 123-45-6789 | API sk_live_demo1234567890abcd');
  const { matches, redacted } = scanSensitiveData(doc);
  const classification = matches.some((m) => m.severity === 'CRITICAL')
    ? 'RESTRICTED'
    : matches.length > 0
      ? 'CONFIDENTIAL'
      : 'PUBLIC / INTERNAL';

  return (
    <div className="space-y-4">
      <HudCard title="DLPAdvanced — Data Classification & Policy Engine" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[110px]`} value={doc} onChange={(e) => setDoc(e.target.value)} />
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Classification" value={classification} tone={classification === 'RESTRICTED' ? 'red' : classification === 'CONFIDENTIAL' ? 'amber' : 'emerald'} />
          <MetricTile label="Policy Violations" value={matches.length} tone="amber" />
          <MetricTile label="Action" value={classification === 'RESTRICTED' ? 'BLOCK_EGRESS' : 'ALLOW_LOG'} tone="cyan" />
        </div>
      </HudCard>
      <HudCard title="DLP Masked Output" accent="emerald" right={<CopyExportBar text={redacted} filename="dlp-masked.txt" />}>
        <pre className="text-xs text-emerald-200 whitespace-pre-wrap">{redacted}</pre>
      </HudCard>
    </div>
  );
};

// 42. IoTSentinel (Live Shodan Host API + Shodan InternetDB Exposed Device Recon)
export const IoTSentinelModule: React.FC = () => {
  const [ip, setIp] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/shodan', { target: ip.trim() });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="IoTSentinel — Live Exposed Device, Ports & CVE Recon" accent="red">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={ip} onChange={(e) => setIp(e.target.value)} placeholder="Public device IP or hostname..." />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Inspect Host Live
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title={`IoT Exposure Dossier — ${String(data.ip || ip)}`} accent="amber" right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`iot-recon-${ip}.json`} mime="application/json" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="Open Ports" value={((data.ports as number[]) || []).length} tone="amber" />
            <MetricTile label="Known CVEs" value={((data.vulns as string[]) || []).length} tone={((data.vulns as string[]) || []).length > 0 ? 'red' : 'emerald'} />
            <MetricTile label="Hostnames" value={((data.hostnames as string[]) || []).length} tone="cyan" />
            <MetricTile label="Org / ISP" value={String(data.org || 'Indexed').slice(0, 18)} tone="violet" />
          </div>
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-72">{JSON.stringify(data, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 43. MobileShield (AndroidManifest / Info.plist + Live assetlinks.json & AASA)
export const MobileShieldModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [manifest, setManifest] = useState(`<application android:debuggable="true" android:usesCleartextTraffic="true" android:allowBackup="true">\n  <activity android:name=".MainActivity" android:exported="true" />\n</application>`);
  const [loading, setLoading] = useState(false);
  const [linksData, setLinksData] = useState<Record<string, unknown> | null>(null);

  const manifestIssues: string[] = [];
  if (/android:debuggable\s*=\s*"true"/i.test(manifest)) manifestIssues.push('CRITICAL: android:debuggable="true" allows debugger attachment in release builds.');
  if (/android:usesCleartextTraffic\s*=\s*"true"/i.test(manifest)) manifestIssues.push('HIGH: android:usesCleartextTraffic="true" permits unencrypted HTTP.');
  if (/android:allowBackup\s*=\s*"true"/i.test(manifest)) manifestIssues.push('MEDIUM: android:allowBackup="true" can expose local app state via ADB.');
  if (/NSAllowsArbitraryLoads[\s\S]{0,40}<true\/>/i.test(manifest)) manifestIssues.push('HIGH: iOS ATS disabled (NSAllowsArbitraryLoads = true).');

  const checkLinks = async () => {
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: domain, checkMobileLinks: true, includeExtras: false });
    setLoading(false);
    if (res.ok) setLinksData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="MobileShield — Live App Links (assetlinks.json & Apple AASA)" accent="emerald">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="mymickey.ai" />
          <button type="button" disabled={loading} onClick={checkLinks} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Verify Deep Links
          </button>
        </div>
        {linksData && <pre className="text-[11px] text-emerald-200 overflow-x-auto max-h-56">{JSON.stringify(linksData.mobileLinks, null, 2)}</pre>}
      </HudCard>
      <HudCard title="AndroidManifest.xml / Info.plist Static Auditor" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[110px] font-mono`} value={manifest} onChange={(e) => setManifest(e.target.value)} />
        {manifestIssues.length === 0 ? <InfoBanner ok message="No insecure mobile manifest flags detected." /> : manifestIssues.map((m, i) => <ErrorBanner key={i} message={m} />)}
      </HudCard>
    </div>
  );
};

// 44. SupplyChainAI (Live package.json / SBOM OSV.dev Scanner)
export const SupplyChainAIModule: React.FC = () => {
  const [pkgJson, setPkgJson] = useState(`{\n  "dependencies": {\n    "next": "16.5.3",\n    "lodash": "4.17.20",\n    "axios": "0.21.1"\n  }\n}`);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scanSbom = async () => {
    setError('');
    try {
      const parsed = JSON.parse(pkgJson) as { dependencies?: Record<string, string>; devDependencies?: Record<string, string> };
      const merged = { ...(parsed.dependencies || {}), ...(parsed.devDependencies || {}) };
      const packages = Object.entries(merged).map(([name, version]) => ({ name, version, ecosystem: 'npm' }));
      if (packages.length === 0) { setError('No dependencies found in JSON.'); return; }
      setLoading(true);
      const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/osv-scan', { packages });
      setLoading(false);
      if (!res.ok) { setError(res.error); return; }
      setResult(res.data);
    } catch {
      setError('Invalid JSON — paste a valid package.json.');
    }
  };

  return (
    <div className="space-y-4">
      <HudCard title="SupplyChainAI — Live package.json & SBOM CVE Auditor (OSV.dev)" accent="violet">
        <textarea className={`${INPUT_CLS} min-h-[120px] font-mono`} value={pkgJson} onChange={(e) => setPkgJson(e.target.value)} />
        <button type="button" disabled={loading} onClick={scanSbom} className={BTN_CLS}>
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Scan Dependencies Live
        </button>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {result && (
        <HudCard title="Live OSV Supply-Chain Findings" accent={Number(result.vulnerablePackages || 0) > 0 ? 'red' : 'emerald'} right={<CopyExportBar text={JSON.stringify(result, null, 2)} filename="sbom-osv-report.json" mime="application/json" />}>
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="Packages Scanned" value={Number(result.scannedCount || 0)} tone="cyan" />
            <MetricTile label="Vulnerable Pkgs" value={Number(result.vulnerablePackages || 0)} tone={Number(result.vulnerablePackages || 0) > 0 ? 'red' : 'emerald'} />
            <MetricTile label="Total CVEs" value={Number(result.totalVulns || 0)} tone="amber" />
          </div>
          <div className="space-y-1.5">
            {((result.findings as Array<{ name: string; version: string; vulnCount: number; vulns: Array<{ id: string }> }>) || []).map((f, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
                <div>
                  <span className="font-bold text-white">{f.name}@{f.version}</span>
                  {f.vulns.length > 0 && <div className="text-[10.5px] text-red-300">{f.vulns.map((v) => v.id).join(', ')}</div>}
                </div>
                <SeverityBadge level={f.vulnCount > 0 ? `${f.vulnCount} CVES` : 'CLEAN'} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 45. DRPlan (RTO / RPO & Downtime Cost Calculator)
export const DRPlanModule: React.FC = () => {
  const [rtoMins, setRtoMins] = useState('30');
  const [rpoMins, setRpoMins] = useState('5');
  const [revPerHour, setRevPerHour] = useState('4500');
  const downtimeCost = Math.round(((parseFloat(rtoMins) || 0) / 60) * (parseFloat(revPerHour) || 0));
  const tier = Number(rtoMins) <= 15 ? 'Tier 1 — Active-Active Multi-Region' : Number(rtoMins) <= 60 ? 'Tier 2 — Warm Standby Failover' : 'Tier 3 — Cold Backup Restore';
  const runbook = `# Disaster Recovery Plan\n- Target RTO: ${rtoMins} min\n- Target RPO: ${rpoMins} min\n- Estimated Outage Impact: $${downtimeCost.toLocaleString()}\n- Recommended Architecture: ${tier}\n- Backup Rule: 3 copies, 2 media types, 1 offsite immutable, 0 restore errors`;

  return (
    <HudCard title="DRPlan — Disaster Recovery RTO/RPO & Continuity Architect" accent="cyan" right={<CopyExportBar text={runbook} filename="dr-runbook.md" mime="text/markdown" />}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <label className="space-y-1 text-[10px] text-zinc-400"><span>Target RTO (minutes)</span><input className={INPUT_CLS} type="number" value={rtoMins} onChange={(e) => setRtoMins(e.target.value)} /></label>
        <label className="space-y-1 text-[10px] text-zinc-400"><span>Target RPO (minutes)</span><input className={INPUT_CLS} type="number" value={rpoMins} onChange={(e) => setRpoMins(e.target.value)} /></label>
        <label className="space-y-1 text-[10px] text-zinc-400"><span>Revenue Impact ($/hr)</span><input className={INPUT_CLS} type="number" value={revPerHour} onChange={(e) => setRevPerHour(e.target.value)} /></label>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        <MetricTile label="Max Outage Cost" value={`$${downtimeCost.toLocaleString()}`} tone="amber" />
        <MetricTile label="RPO Window" value={`${rpoMins}m`} tone="emerald" />
        <MetricTile label="DR Tier" value={tier.split(' — ')[0]} sub={tier.split(' — ')[1]} tone="cyan" />
      </div>
    </HudCard>
  );
};

// 46. PrivacyShield (Live Website Tracker & Cookie Security Auditor)
export const PrivacyShieldModule: React.FC = () => {
  const [url, setUrl] = useState('https://mymickey.ai/home');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: url, includeExtras: false });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  const priv = (data?.privacy as { trackers?: string[]; hasPrivacyLink?: boolean; cookies?: Array<{ name: string; secure: boolean; httpOnly: boolean; sameSite: string }> }) || {};

  return (
    <div className="space-y-4">
      <HudCard title="PrivacyShield — Live Tracker & Cookie Flag Auditor" accent="emerald">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com" />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Audit Privacy
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title="Privacy Telemetry" accent="emerald">
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="Trackers Found" value={priv.trackers?.length || 0} tone={(priv.trackers?.length || 0) === 0 ? 'emerald' : 'amber'} />
            <MetricTile label="Cookies Inspected" value={priv.cookies?.length || 0} tone="cyan" />
            <MetricTile label="Privacy Policy Link" value={priv.hasPrivacyLink ? 'DETECTED' : 'NOT FOUND'} tone={priv.hasPrivacyLink ? 'emerald' : 'amber'} />
          </div>
          {priv.trackers && priv.trackers.length > 0 && (
            <div className="text-xs text-amber-200">Detected trackers: {priv.trackers.join(', ')}</div>
          )}
        </HudCard>
      )}
    </div>
  );
};

// 47. GDPRCompliance
export const GDPRComplianceModule: React.FC = () => (
  <ComplianceChecklist
    title="GDPRCompliance — EU Articles 5–35 Readiness Audit"
    accent="cyan"
    filename="gdpr-readiness-report.md"
    items={[
      { id: 'ART-5', domain: 'Principles', control: 'Data minimization & purpose limitation documented for all user fields', defaultDone: true },
      { id: 'ART-6', domain: 'Lawful Basis', control: 'Explicit consent or contractual necessity recorded before processing', defaultDone: true },
      { id: 'ART-17', domain: 'Erasure', control: 'Self-service /delete-account workflow removes user data & sessions', defaultDone: true },
      { id: 'ART-25', domain: 'Privacy by Design', control: 'HttpOnly cookies, TLS encryption, and server-only prompt isolation', defaultDone: true },
      { id: 'ART-30', domain: 'ROPA', control: 'Record of Processing Activities maintained for all subprocessors' },
      { id: 'ART-33', domain: 'Breach SLA', control: '72-hour supervisory authority breach notification runbook tested' },
      { id: 'ART-35', domain: 'DPIA', control: 'Data Protection Impact Assessment completed for high-risk AI flows' },
    ]}
  />
);

// 48. HIPAAGuard (PHI Scanner + Safeguard Scorecard)
export const HIPAAGuardModule: React.FC = () => {
  const [text, setText] = useState('Patient Jane Doe (DOB 04/12/1988, SSN 123-45-6789, jane@clinic.org) scheduled for MRI.');
  const { matches, redacted } = scanSensitiveData(text);
  return (
    <div className="space-y-4">
      <HudCard title="HIPAAGuard — Safe Harbor PHI Scanner" accent="violet" right={<CopyExportBar text={redacted} filename="hipaa-deidentified.txt" />}>
        <textarea className={`${INPUT_CLS} min-h-[90px]`} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="text-xs text-purple-200">Identified {matches.length} potential PHI identifier(s). De-identified output:</div>
        <pre className="text-xs text-emerald-200 bg-black/30 p-2.5 rounded-lg border border-white/10 whitespace-pre-wrap">{redacted}</pre>
      </HudCard>
      <ComplianceChecklist
        title="HIPAA Security Rule Safeguards (45 CFR §164)"
        accent="violet"
        filename="hipaa-safeguards.md"
        items={[
          { id: '164.308', domain: 'Administrative', control: 'Risk analysis, workforce training, and Business Associate Agreements (BAAs)' },
          { id: '164.310', domain: 'Physical', control: 'Facility access controls and encrypted device disposal policies' },
          { id: '164.312(a)', domain: 'Access Control', control: 'Unique user IDs, MFA/2FA, and automatic session expiration', defaultDone: true },
          { id: '164.312(b)', domain: 'Audit Controls', control: 'Immutable security & access logs retained in Cloudflare D1', defaultDone: true },
          { id: '164.312(e)', domain: 'Transmission', control: 'End-to-end TLS 1.3 encryption enforced for all data in transit', defaultDone: true },
        ]}
      />
    </div>
  );
};

// 49. SOC2Automator
export const SOC2AutomatorModule: React.FC = () => (
  <ComplianceChecklist
    title="SOC2Automator — Trust Services Criteria (CC1–CC9)"
    accent="amber"
    filename="soc2-readiness.md"
    items={[
      { id: 'CC1.1', domain: 'Control Env', control: 'Documented security ownership and code-of-conduct policies', defaultDone: true },
      { id: 'CC6.1', domain: 'Logical Access', control: 'MFA/TOTP 2FA and salted PBKDF2/SHA-256 credential hashing', defaultDone: true },
      { id: 'CC6.6', domain: 'Boundaries', control: 'Edge WAF, SSRF blocking, and strict HTTPS/HSTS enforcement', defaultDone: true },
      { id: 'CC7.2', domain: 'Monitoring', control: 'Real-time anomaly alerting and centralized D1 security_logs', defaultDone: true },
      { id: 'CC8.1', domain: 'Change Mgmt', control: 'Git PR reviews, automated TypeScript/build checks before deploy', defaultDone: true },
      { id: 'CC9.1', domain: 'Vendor Risk', control: 'Annual subprocessor security reviews (Cloudflare, Stripe, Resend)' },
    ]}
  />
);

// 50. ISO27001
export const ISO27001Module: React.FC = () => (
  <ComplianceChecklist
    title="ISO27001 — Annex A:2022 Statement of Applicability (SoA)"
    accent="emerald"
    filename="iso27001-soa.md"
    items={[
      { id: 'A.5.1', domain: 'Organizational', control: 'Information security policy approved and published', defaultDone: true },
      { id: 'A.5.24', domain: 'Incident Mgmt', control: 'Incident response lifecycle & post-mortem logging active', defaultDone: true },
      { id: 'A.6.3', domain: 'People', control: 'Security awareness & least-privilege onboarding workflow' },
      { id: 'A.8.5', domain: 'Authentication', control: 'TOTP 2FA, OAuth state protection & session revocation enabled', defaultDone: true },
      { id: 'A.8.9', domain: 'Config Mgmt', control: 'Zero hardcoded secrets — all keys managed via Wrangler Secrets', defaultDone: true },
      { id: 'A.8.24', domain: 'Cryptography', control: 'Modern Web Crypto (AES-256-GCM, SHA-256, TLS 1.3) enforced', defaultDone: true },
      { id: 'A.8.28', domain: 'Secure Coding', control: 'Automated SAST checks, parameterized SQL, and output encoding', defaultDone: true },
    ]}
  />
);
