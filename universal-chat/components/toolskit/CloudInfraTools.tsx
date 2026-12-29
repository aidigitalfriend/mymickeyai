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
  passwordEntropyBits,
} from './ToolsKitShared';

const INPUT_CLS =
  'w-full bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none';
const BTN_CLS =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-950/45 border border-cyan-400/50 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50 transition-all';

// 31. CloudPosture (CIS IaC & Cloud Misconfiguration Scanner)
export const CloudPostureModule: React.FC = () => {
  const [iac, setIac] = useState(
    `resource "aws_s3_bucket" "data" {\n  acl = "public-read"\n}\nresource "aws_security_group" "web" {\n  ingress { from_port = 22 to_port = 22 cidr_blocks = ["0.0.0.0/0"] }\n}`,
  );
  const rules = [
    { re: /public-read|public-read-write|"Principal"\s*:\s*"\*"/i, sev: 'CRITICAL', title: 'Public Bucket / Wildcard Principal Exposure (CIS 2.1)' },
    { re: /0\.0\.0\.0\/0.*(?:22|3389|3306|5432)|(?:22|3389|3306|5432).*0\.0\.0\.0\/0/s, sev: 'CRITICAL', title: 'Sensitive Admin/DB Port Exposed to 0.0.0.0/0 (CIS 5.2)' },
    { re: /encrypted\s*=\s*false|storage_encrypted\s*=\s*false/i, sev: 'HIGH', title: 'Unencrypted Storage Volume Configured' },
    { re: /"Action"\s*:\s*"\*"/i, sev: 'CRITICAL', title: 'Wildcard IAM Action Permission' },
  ];
  const findings = rules.filter((r) => r.re.test(iac));

  return (
    <div className="space-y-4">
      <HudCard title="CloudPosture — Terraform / IAM / S3 CIS Auditor" accent="cyan">
        <textarea className={`${INPUT_CLS} min-h-[140px] font-mono`} value={iac} onChange={(e) => setIac(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <MetricTile label="Misconfigurations" value={findings.length} tone={findings.length > 0 ? 'red' : 'emerald'} />
          <MetricTile label="Posture Status" value={findings.length > 0 ? 'AT RISK' : 'COMPLIANT'} tone={findings.length > 0 ? 'amber' : 'emerald'} />
        </div>
        {findings.length === 0 ? (
          <InfoBanner ok message="No CIS cloud misconfigurations detected in this template." />
        ) : (
          findings.map((f, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
              <span className="text-white font-semibold">{f.title}</span>
              <SeverityBadge level={f.sev} />
            </div>
          ))
        )}
      </HudCard>
    </div>
  );
};

// 32. ZeroTrust (NIST SP 800-207 Policy & Live IP Risk PDP)
export const ZeroTrustModule: React.FC = () => {
  const [mfa, setMfa] = useState(true);
  const [managedDevice, setManagedDevice] = useState(true);
  const [encryptedTransport, setEncryptedTransport] = useState(true);
  const [leastPriv, setLeastPriv] = useState(false);
  const [continuousAuth, setContinuousAuth] = useState(false);
  const [sourceIp, setSourceIp] = useState('');
  const [checkingIp, setCheckingIp] = useState(false);
  const [ipRisk, setIpRisk] = useState<{ ip: string; score: number; isTor: boolean; isVpn: boolean } | null>(null);

  const checkSourceIp = async () => {
    if (!sourceIp.trim()) return;
    setCheckingIp(true);
    const res = await toolskitPost<{ ip?: string; privacyFlags?: { threatScore?: number; isTor?: boolean; isVpn?: boolean } }>(
      '/api/toolskit/ip-intel',
      { ip: sourceIp.trim() },
    );
    setCheckingIp(false);
    if (res.ok) {
      setIpRisk({
        ip: res.data.ip || sourceIp.trim(),
        score: Number(res.data.privacyFlags?.threatScore || 0),
        isTor: Boolean(res.data.privacyFlags?.isTor),
        isVpn: Boolean(res.data.privacyFlags?.isVpn),
      });
    }
  };

  const pillars = [
    { label: 'Identity (Phishing-Resistant MFA / TOTP)', ok: mfa, set: setMfa },
    { label: 'Device (Managed & Attested Endpoint)', ok: managedDevice, set: setManagedDevice },
    { label: 'Network (mTLS / Zero Implicit Trust)', ok: encryptedTransport, set: setEncryptedTransport },
    { label: 'Application (JIT Least-Privilege RBAC)', ok: leastPriv, set: setLeastPriv },
    { label: 'Data (Continuous Telemetry & DLP)', ok: continuousAuth, set: setContinuousAuth },
  ];
  const score = Math.round((pillars.filter((p) => p.ok).length / pillars.length) * 100);
  const ipBlocked = Boolean(ipRisk && (ipRisk.isTor || ipRisk.score >= 50));
  const decision = ipBlocked
    ? 'DENY_HIGH_RISK_IP'
    : mfa && managedDevice && encryptedTransport
      ? leastPriv
        ? 'ALLOW_FULL'
        : 'ALLOW_SCOPED'
      : 'DENY_STEP_UP';

  return (
    <div className="space-y-4">
      <HudCard title="ZeroTrust — NIST SP 800-207 Decision & Live IP Context PDP" accent="violet">
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Maturity Score" value={`${score}%`} tone={score >= 80 ? 'emerald' : 'amber'} />
          <MetricTile label="PDP Decision" value={decision} tone={decision.startsWith('DENY') ? 'red' : 'emerald'} />
          <MetricTile label="Stage" value={score >= 80 ? 'OPTIMAL' : score >= 60 ? 'ADVANCED' : 'INITIAL'} tone="cyan" />
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={sourceIp} onChange={(e) => setSourceIp(e.target.value)} placeholder="(Optional) Evaluate live requester IP (e.g. 1.1.1.1)..." />
          <button type="button" disabled={checkingIp} onClick={checkSourceIp} className={BTN_CLS}>
            {checkingIp ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Evaluate Live IP
          </button>
        </div>
        {ipRisk && (
          <InfoBanner
            ok={!ipBlocked}
            message={`Live IP ${ipRisk.ip}: Threat Score ${ipRisk.score}/100 · Tor=${String(ipRisk.isTor)} · VPN=${String(ipRisk.isVpn)}`}
          />
        )}
        <div className="space-y-2">
          {pillars.map((p, i) => (
            <label key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs cursor-pointer">
              <span className="text-zinc-200">{p.label}</span>
              <input type="checkbox" checked={p.ok} onChange={(e) => p.set(e.target.checked)} />
            </label>
          ))}
        </div>
      </HudCard>
    </div>
  );
};

// 33. KubeArmor (Kubernetes YAML Pod Security Standards Auditor)
export const KubeArmorModule: React.FC = () => {
  const [yaml, setYaml] = useState(
    `apiVersion: v1\nkind: Pod\nmetadata:\n  name: api-worker\nspec:\n  hostNetwork: true\n  containers:\n    - name: app\n      image: node:latest\n      securityContext:\n        privileged: true\n        runAsUser: 0`,
  );
  const checks = [
    { re: /privileged:\s*true/i, sev: 'CRITICAL', msg: 'Container runs in privileged mode (PSS Restricted violation)' },
    { re: /hostNetwork:\s*true|hostPID:\s*true|hostIPC:\s*true/i, sev: 'HIGH', msg: 'Pod shares host namespaces (hostNetwork/hostPID/hostIPC)' },
    { re: /runAsUser:\s*0\b/i, sev: 'HIGH', msg: 'Container explicitly runs as UID 0 (root)' },
    { re: /image:\s*[^\s]+:latest\b/i, sev: 'MEDIUM', msg: 'Mutable ":latest" image tag undermines supply-chain immutability' },
    { re: /readOnlyRootFilesystem:\s*true/i, invert: true, sev: 'LOW', msg: 'Missing readOnlyRootFilesystem: true hardening' },
  ];
  const findings = checks.filter((c) => (c.invert ? !c.re.test(yaml) : c.re.test(yaml)));

  return (
    <div className="space-y-4">
      <HudCard title="KubeArmor — Kubernetes PSS Manifest Auditor" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[150px] font-mono`} value={yaml} onChange={(e) => setYaml(e.target.value)} />
        <div className="space-y-2">
          {findings.length === 0 ? (
            <InfoBanner ok message="Manifest conforms to Kubernetes Pod Security Standards." />
          ) : (
            findings.map((f, i) => (
              <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
                <span className="text-zinc-200">{f.msg}</span>
                <SeverityBadge level={f.sev} />
              </div>
            ))
          )}
        </div>
      </HudCard>
    </div>
  );
};

// 34. ContainerScan (Dockerfile Linter + Live OSV.dev CVE Scanner)
export const ContainerScanModule: React.FC = () => {
  const [dockerfile, setDockerfile] = useState(`FROM node:latest\nWORKDIR /app\nCOPY . .\nRUN curl -sSL https://example.com/install.sh | bash\nCMD ["node", "server.js"]`);
  const [pkgName, setPkgName] = useState('lodash');
  const [pkgVer, setPkgVer] = useState('4.17.20');
  const [ecosystem, setEcosystem] = useState('npm');
  const [loading, setLoading] = useState(false);
  const [osvRes, setOsvRes] = useState<Record<string, unknown> | null>(null);

  const dockerIssues: string[] = [];
  if (/^FROM\s+\S+:latest/im.test(dockerfile)) dockerIssues.push('Pin base image to an immutable digest or specific version instead of :latest.');
  if (!/^USER\s+(?!root)/im.test(dockerfile)) dockerIssues.push('Missing non-root USER instruction (container defaults to root).');
  if (/curl\b.*\|\s*(?:sh|bash)/i.test(dockerfile)) dockerIssues.push('Avoid piping remote curl scripts directly into sh/bash.');

  const scanOsv = async () => {
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/osv-scan', {
      packages: [{ name: pkgName, version: pkgVer, ecosystem }],
    });
    setLoading(false);
    if (res.ok) setOsvRes(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="ContainerScan — Dockerfile Security Linter" accent="emerald">
        <textarea className={`${INPUT_CLS} min-h-[110px] font-mono`} value={dockerfile} onChange={(e) => setDockerfile(e.target.value)} />
        {dockerIssues.length === 0 ? <InfoBanner ok message="Dockerfile passes baseline security checks." /> : dockerIssues.map((m, i) => <ErrorBanner key={i} message={m} />)}
      </HudCard>
      <HudCard title="Live OSV.dev Package CVE Check" accent="cyan">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
          <input className={INPUT_CLS} value={pkgName} onChange={(e) => setPkgName(e.target.value)} placeholder="Package (e.g. lodash)" />
          <input className={INPUT_CLS} value={pkgVer} onChange={(e) => setPkgVer(e.target.value)} placeholder="Version (e.g. 4.17.20)" />
          <select className={INPUT_CLS} value={ecosystem} onChange={(e) => setEcosystem(e.target.value)}>
            <option value="npm">npm</option><option value="PyPI">PyPI</option><option value="Go">Go</option><option value="crates.io">crates.io</option>
          </select>
          <button type="button" disabled={loading} onClick={scanOsv} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Scan OSV
          </button>
        </div>
        {osvRes && <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-64">{JSON.stringify(osvRes, null, 2)}</pre>}
      </HudCard>
    </div>
  );
};

// 35. EmailDefender (Complete Live MX, SPF, DMARC, DKIM, BIMI, MTA-STS)
export const EmailDefenderModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [selector, setSelector] = useState('default');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/email-auth', { domain, dkimSelector: selector });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="EmailDefender — Live SPF / DMARC / DKIM / BIMI / MTA-STS Suite" accent="emerald">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com" />
          <input className={INPUT_CLS} value={selector} onChange={(e) => setSelector(e.target.value)} placeholder="DKIM selector (default, google, k1)" />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Audit Email Auth
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title={`Email Auth Grade — ${String(data.domain || '')}`} accent="emerald" right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`email-auth-${domain}.json`} mime="application/json" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="Score" value={`${Number(data.score || 0)}/100`} tone={Number(data.score || 0) >= 75 ? 'emerald' : 'amber'} />
            <MetricTile label="Grade" value={String(data.grade || 'D')} tone="cyan" />
            <MetricTile label="SPF" value={(data.spf as Record<string, unknown>)?.present ? 'FOUND' : 'MISSING'} tone={(data.spf as Record<string, unknown>)?.present ? 'emerald' : 'red'} />
            <MetricTile label="DMARC" value={String((data.dmarc as Record<string, unknown>)?.policy || 'MISSING').toUpperCase()} tone={(data.dmarc as Record<string, unknown>)?.present ? 'emerald' : 'red'} />
          </div>
          {((data.recommendations as string[]) || []).map((rec, i) => (
            <InfoBanner key={i} message={rec} />
          ))}
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-64">{JSON.stringify({ mx: data.mxRecords, spf: data.spf, dmarc: data.dmarc, dkim: data.dkim, bimi: data.bimi, mtaSts: data.mtaSts }, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 36. BrowserIsolation (Safe Server-Side URL & DOM Sandbox Inspector)
export const BrowserIsolationModule: React.FC = () => {
  const [url, setUrl] = useState('https://mymickey.ai/home');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const inspect = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: url });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  const priv = (data?.privacy as Record<string, unknown>) || {};

  return (
    <div className="space-y-4">
      <HudCard title="BrowserIsolation — Zero-Exposure Remote URL Sandbox" accent="cyan">
        <p className="text-[11px] text-zinc-400">
          Inspects redirects, external scripts, iframes, cookies, and trackers safely from Cloudflare Edge without opening the site in your local browser.
        </p>
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://target-site.example" />
          <button type="button" disabled={loading} onClick={inspect} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Inspect Safely
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title="Isolated Inspection Report" accent="cyan">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="HTTP Status" value={Number(data.httpStatus || 0)} tone="emerald" />
            <MetricTile label="External Scripts" value={Number(priv.externalScripts || 0)} tone="amber" />
            <MetricTile label="Iframes" value={Number(priv.iframes || 0)} tone="violet" />
            <MetricTile label="Trackers" value={((priv.trackers as string[]) || []).length} tone="cyan" />
          </div>
          <div className="text-xs text-zinc-300">Final URL: <span className="text-cyan-300 break-all">{String(data.finalUrl || '')}</span></div>
        </HudCard>
      )}
    </div>
  );
};

// 37. DNSFirewall (Live 1.1.1.1 vs 1.1.1.2 Security vs Quad9)
export const DNSFirewallModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/dns-firewall', { domain });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="DNSFirewall — Live Global Threat Resolver Comparison" accent="red">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com" />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Check DNS Shield
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title={`DNS Shield Verdict — ${String(data.threatVerdict || '')}`} accent={data.threatVerdict === 'CLEAN' ? 'emerald' : 'red'}>
          <div className="space-y-2">
            {((data.resolvers as Array<{ name: string; status: string; ips: string[] }>) || []).map((r, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
                <div>
                  <div className="font-bold text-white">{r.name}</div>
                  <div className="text-[11px] text-zinc-400">{r.ips.length > 0 ? r.ips.join(', ') : 'No IP returned'}</div>
                </div>
                <SeverityBadge level={r.status} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 38. FirewallAI (Real IPv4 CIDR Calculator & Multi-Platform Rule Compiler)
export const FirewallAIModule: React.FC = () => {
  const [cidr, setCidr] = useState('10.24.0.0/22');
  const [port, setPort] = useState('443');
  const [action, setAction] = useState<'ALLOW' | 'DENY'>('ALLOW');

  const calcCidr = () => {
    const m = cidr.trim().match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)\/(\d+)$/);
    if (!m) return null;
    const octs = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
    const prefix = Number(m[5]);
    if (octs.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) return null;
    const ipInt = ((octs[0] << 24) | (octs[1] << 16) | (octs[2] << 8) | octs[3]) >>> 0;
    const mask = prefix === 0 ? 0 : (~0 << (32 - prefix)) >>> 0;
    const network = (ipInt & mask) >>> 0;
    const broadcast = (network | (~mask >>> 0)) >>> 0;
    const toIp = (n: number) => `${(n >>> 24) & 255}.${(n >>> 16) & 255}.${(n >>> 8) & 255}.${n & 255}`;
    const total = Math.pow(2, 32 - prefix);
    return {
      network: toIp(network),
      broadcast: toIp(broadcast),
      netmask: toIp(mask),
      usableHosts: prefix >= 31 ? total : Math.max(0, total - 2),
    };
  };

  const info = calcCidr();
  const rulesText = `# iptables\niptables -A INPUT -s ${cidr} -p tcp --dport ${port} -j ${action === 'ALLOW' ? 'ACCEPT' : 'DROP'}\n\n# ufw\nufw ${action === 'ALLOW' ? 'allow' : 'deny'} from ${cidr} to any port ${port} proto tcp\n\n# Cloudflare WAF Expression\n(ip.src in {${cidr}})`;

  return (
    <div className="space-y-4">
      <HudCard title="FirewallAI — CIDR Subnet Calculator & ACL Compiler" accent="amber">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={INPUT_CLS} value={cidr} onChange={(e) => setCidr(e.target.value)} placeholder="10.24.0.0/22" />
          <input className={INPUT_CLS} value={port} onChange={(e) => setPort(e.target.value)} placeholder="Port (443)" />
          <select className={INPUT_CLS} value={action} onChange={(e) => setAction(e.target.value as 'ALLOW' | 'DENY')}>
            <option value="ALLOW">ALLOW / ACCEPT</option>
            <option value="DENY">DENY / DROP</option>
          </select>
        </div>
        {info ? (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="Network" value={info.network} tone="cyan" />
            <MetricTile label="Broadcast" value={info.broadcast} tone="amber" />
            <MetricTile label="Netmask" value={info.netmask} tone="violet" />
            <MetricTile label="Usable Hosts" value={info.usableHosts.toLocaleString()} tone="emerald" />
          </div>
        ) : (
          <ErrorBanner message="Enter a valid IPv4 CIDR block (e.g. 192.168.1.0/24)." />
        )}
      </HudCard>
      <HudCard title="Compiled Firewall Rules" accent="cyan" right={<CopyExportBar text={rulesText} filename="firewall-rules.txt" />}>
        <pre className="text-xs text-cyan-200 font-mono whitespace-pre-wrap">{rulesText}</pre>
      </HudCard>
    </div>
  );
};

// 39. VPNAnalyzer (Live /api/toolskit/ip-intel + Real Browser WebRTC ICE Leak Test)
export const VPNAnalyzerModule: React.FC = () => {
  const [ip, setIp] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [webrtcCandidates, setWebrtcCandidates] = useState<string[] | null>(null);
  const [error, setError] = useState('');

  const inspect = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/ip-intel', { ip: ip.trim() });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  const probeWebRtc = async () => {
    if (typeof RTCPeerConnection === 'undefined') {
      setWebrtcCandidates(['WebRTC unavailable in this browser']);
      return;
    }
    const found = new Set<string>();
    const pc = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] });
    pc.createDataChannel('leak-check');
    pc.onicecandidate = (ev) => {
      if (ev.candidate?.candidate) {
        const m = ev.candidate.candidate.match(/(?:[0-9]{1,3}\.){3}[0-9]{1,3}|[a-f0-9-]+\.local/i);
        if (m) found.add(m[0]);
      }
    };
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await new Promise((r) => setTimeout(r, 1800));
    pc.close();
    setWebrtcCandidates(found.size > 0 ? Array.from(found) : ['No raw local IPv4 leaked (mDNS masked)']);
  };

  const flags = (data?.privacyFlags as Record<string, unknown> | undefined) || {};

  return (
    <div className="space-y-4">
      <HudCard title="VPNAnalyzer — Live Exit-Node, Proxy, Tor & WebRTC Leak Auditor" accent="violet">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={ip} onChange={(e) => setIp(e.target.value)} placeholder="Public IPv4 / IPv6 or domain..." />
          <button type="button" disabled={loading} onClick={inspect} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Analyze IP / VPN
          </button>
          <button type="button" onClick={probeWebRtc} className={BTN_CLS}>WebRTC Leak Test</button>
        </div>
        {error && <ErrorBanner message={error} />}
        {webrtcCandidates && (
          <InfoBanner message={`Browser WebRTC ICE Candidates: ${webrtcCandidates.join(', ')}`} />
        )}
      </HudCard>
      {data && (
        <HudCard title={`Exit Telemetry — ${String(data.ip || ip)}`} accent="violet" right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`vpn-audit-${ip}.json`} mime="application/json" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="VPN / Proxy" value={flags.isVpn || flags.isProxy ? 'DETECTED' : 'NO'} tone={flags.isVpn || flags.isProxy ? 'amber' : 'emerald'} />
            <MetricTile label="Tor Node" value={flags.isTor ? 'YES' : 'NO'} tone={flags.isTor ? 'red' : 'emerald'} />
            <MetricTile label="Cloud / ASN" value={flags.isCloudOrHosting ? 'HOSTING' : 'RESIDENTIAL'} tone="cyan" />
            <MetricTile label="Threat Score" value={`${Number(flags.threatScore || 0)}/100`} tone={Number(flags.threatScore || 0) >= 40 ? 'red' : 'emerald'} />
          </div>
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-72">{JSON.stringify(data, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 40. WirelessHunter (WPA2/WPA3 Entropy + OUI Vendor Lookup)
export const WirelessHunterModule: React.FC = () => {
  const [passphrase, setPassphrase] = useState('MyMickeyWiFi!2026#Edge');
  const [protocol, setProtocol] = useState<'WPA3-SAE' | 'WPA2-AES' | 'WPA2-TKIP' | 'WEP'>('WPA3-SAE');
  const [mac, setMac] = useState('DC:A6:32:1A:2B:3C');

  const entropy = passwordEntropyBits(passphrase);
  const oui = mac.trim().toUpperCase().replace(/[^0-9A-F]/g, '').slice(0, 6);
  const ouiDb: Record<string, string> = {
    DCA632: 'Raspberry Pi Trading Ltd',
    '3C22FB': 'Apple, Inc.',
    F09FC2: 'Ubiquiti Inc.',
    '001A2B': 'Cisco Systems',
    B827EB: 'Raspberry Pi Foundation',
    '24A160': 'Espressif (IoT Wi-Fi)',
  };
  const vendor = ouiDb[oui] || (oui.length === 6 ? `OUI ${oui.match(/.{2}/g)?.join(':')} (Unlisted / Randomized MAC)` : 'Invalid MAC');
  const grade =
    protocol === 'WEP' || protocol === 'WPA2-TKIP'
      ? 'CRITICAL'
      : entropy >= 80 && protocol === 'WPA3-SAE'
        ? 'STRONG'
        : entropy >= 60
          ? 'MODERATE'
          : 'WEAK';

  return (
    <div className="space-y-4">
      <HudCard title="WirelessHunter — WPA2/WPA3 Security & MAC OUI Auditor" accent="cyan">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={INPUT_CLS} type="password" value={passphrase} onChange={(e) => setPassphrase(e.target.value)} placeholder="Wi-Fi passphrase..." />
          <select className={INPUT_CLS} value={protocol} onChange={(e) => setProtocol(e.target.value as 'WPA3-SAE' | 'WPA2-AES' | 'WPA2-TKIP' | 'WEP')}>
            <option value="WPA3-SAE">WPA3-Personal (SAE)</option>
            <option value="WPA2-AES">WPA2-Personal (CCMP/AES)</option>
            <option value="WPA2-TKIP">WPA2-TKIP (Deprecated)</option>
            <option value="WEP">WEP (Broken)</option>
          </select>
          <input className={INPUT_CLS} value={mac} onChange={(e) => setMac(e.target.value)} placeholder="AP BSSID / MAC" />
        </div>
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Entropy" value={`${entropy} bits`} tone={entropy >= 70 ? 'emerald' : 'amber'} />
          <MetricTile label="Posture" value={grade} tone={grade === 'STRONG' ? 'emerald' : grade === 'CRITICAL' ? 'red' : 'amber'} />
          <MetricTile label="MAC Vendor" value={vendor.split(' ')[0]} sub={vendor} tone="cyan" />
        </div>
      </HudCard>
    </div>
  );
};
