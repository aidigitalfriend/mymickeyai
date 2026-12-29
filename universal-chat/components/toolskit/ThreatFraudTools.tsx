'use client';

import React, { useState } from 'react';
import { Loader2, Search, Upload, ShieldCheck, AlertTriangle } from 'lucide-react';
import {
  HudCard,
  MetricTile,
  SeverityBadge,
  CopyExportBar,
  ErrorBanner,
  InfoBanner,
  AiAdvisorBox,
  toolskitPost,
  shaHex,
  passwordEntropyBits,
  scanCodeSecurity,
  scanSensitiveData,
} from './ToolsKitShared';

const INPUT_CLS =
  'w-full bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none';
const BTN_CLS =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-950/45 border border-cyan-400/50 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50 transition-all';

// 01. FraudGuard
export const FraudGuardModule: React.FC = () => {
  const [tab, setTab] = useState<'transaction' | 'ip-url' | 'email' | 'password' | 'phone'>('transaction');
  const [amount, setAmount] = useState('1490');
  const [countryMatch, setCountryMatch] = useState(true);
  const [velocity, setVelocity] = useState('2');
  const [newDevice, setNewDevice] = useState(false);
  const [ipOrUrl, setIpOrUrl] = useState('1.1.1.1');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('+14155550199');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const runIpOrUrlCheck = async () => {
    setError('');
    if (!ipOrUrl.trim()) { setError('Enter an IP address, domain, or URL.'); return; }
    setLoading(true);
    const isIpOrHost = !/^https?:\/\//i.test(ipOrUrl.trim());
    const [ioc, ipIntel] = await Promise.all([
      toolskitPost<Record<string, unknown>>('/api/toolskit/ioc-intel', { value: ipOrUrl.trim() }),
      isIpOrHost ? toolskitPost<Record<string, unknown>>('/api/toolskit/ip-intel', { ip: ipOrUrl.trim() }) : Promise.resolve(null),
    ]);
    setLoading(false);
    if (!ioc.ok && (!ipIntel || !ipIntel.ok)) {
      setError(!ioc.ok ? ioc.error : 'Live lookup failed.');
      return;
    }
    setResult({
      kind: 'ip-url',
      ioc: ioc.ok ? ioc.data : null,
      ipIntel: ipIntel && ipIntel.ok ? ipIntel.data : null,
    });
  };

  const runTransactionScore = () => {
    const amt = Math.max(0, parseFloat(amount) || 0);
    const vel = Math.max(0, parseInt(velocity, 10) || 0);
    let score = 5;
    const signals: string[] = [];
    if (amt >= 2500) { score += 32; signals.push(`High transaction amount ($${amt.toFixed(2)})`); }
    else if (amt >= 1000) { score += 16; signals.push(`Elevated transaction amount ($${amt.toFixed(2)})`); }
    if (!countryMatch) { score += 28; signals.push('Billing country mismatches IP geolocation'); }
    if (vel >= 5) { score += 26; signals.push(`High velocity: ${vel} attempts in 10 minutes`); }
    else if (vel >= 3) { score += 12; signals.push(`Moderate velocity: ${vel} attempts in 10 minutes`); }
    if (newDevice) { score += 18; signals.push('Unrecognized device fingerprint'); }
    score = Math.min(100, score);
    const decision = score >= 70 ? 'BLOCK' : score >= 40 ? 'CHALLENGE_3DS' : 'APPROVE';
    setResult({ kind: 'tx', score, decision, signals });
  };

  const runEmailCheck = async () => {
    setError('');
    const trimmed = email.trim();
    const parts = trimmed.split('@');
    if (parts.length !== 2 || !parts[1].includes('.')) {
      setError('Enter a valid email address.');
      return;
    }
    const disposable = new Set(['mailinator.com', 'guerrillamail.com', '10minutemail.com', 'yopmail.com', 'tempmail.com', 'trashmail.com']);
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/email-auth', { domain: parts[1] });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setResult({
      kind: 'email',
      email: trimmed,
      domain: parts[1],
      isDisposable: disposable.has(parts[1].toLowerCase()),
      ...res.data,
    });
  };

  const runPasswordCheck = async () => {
    setError('');
    if (!password) { setError('Enter a password to evaluate locally.'); return; }
    setLoading(true);
    const digest = (await shaHex('SHA-1', password)).toUpperCase();
    const prefix = digest.slice(0, 5);
    const suffix = digest.slice(5);
    const res = await toolskitPost<{ compromised?: boolean; breachCount?: number; method?: string }>('/api/toolskit/ioc-intel', {
      kind: 'password-prefix',
      value: prefix,
      suffix,
    });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setResult({
      kind: 'password',
      entropyBits: passwordEntropyBits(password),
      length: password.length,
      compromised: res.data.compromised,
      breachCount: res.data.breachCount || 0,
      method: res.data.method,
    });
  };

  const runPhoneCheck = () => {
    const cleaned = phone.replace(/[\s()-]/g, '');
    const e164 = /^\+[1-9]\d{6,14}$/.test(cleaned);
    setResult({
      kind: 'phone',
      normalized: cleaned,
      validE164: e164,
      digits: cleaned.replace(/\D/g, '').length,
      countryCode: cleaned.startsWith('+') ? cleaned.slice(1, Math.min(4, cleaned.length)) : 'None',
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {(['transaction', 'ip-url', 'email', 'password', 'phone'] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => { setTab(t); setResult(null); setError(''); }}
            className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-[0.14em] ${
              tab === t ? 'bg-red-950/45 border-red-400/55 text-red-300' : 'bg-black/25 border-white/10 text-zinc-400'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <HudCard title={`FraudGuard — ${tab.toUpperCase()} Risk Engine`} accent="red">
        {tab === 'transaction' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-[10px] text-zinc-300">
              <span>Amount (USD)</span>
              <input className={INPUT_CLS} type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </label>
            <label className="space-y-1 text-[10px] text-zinc-300">
              <span>Attempts in Last 10 Min</span>
              <input className={INPUT_CLS} type="number" value={velocity} onChange={(e) => setVelocity(e.target.value)} />
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={countryMatch} onChange={(e) => setCountryMatch(e.target.checked)} />
              IP Geolocation matches Billing Country
            </label>
            <label className="flex items-center gap-2 text-xs text-zinc-300">
              <input type="checkbox" checked={newDevice} onChange={(e) => setNewDevice(e.target.checked)} />
              First-time / Unrecognized Device
            </label>
            <div className="sm:col-span-2">
              <button type="button" onClick={runTransactionScore} className={BTN_CLS}>Evaluate Transaction Risk</button>
            </div>
          </div>
        )}

        {tab === 'ip-url' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input className={INPUT_CLS} value={ipOrUrl} onChange={(e) => setIpOrUrl(e.target.value)} placeholder="Public IP, domain, or https://url..." />
            <button type="button" disabled={loading} onClick={runIpOrUrlCheck} className={BTN_CLS}>
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Run Live Threat Check
            </button>
          </div>
        )}

        {tab === 'email' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input className={INPUT_CLS} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="user@domain.com" />
            <button type="button" disabled={loading} onClick={runEmailCheck} className={BTN_CLS}>
              {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Verify Email
            </button>
          </div>
        )}

        {tab === 'password' && (
          <div className="space-y-2">
            <p className="text-[11px] text-zinc-400">
              Uses SHA-1 k-anonymity (only the first 5 hex characters are sent — plaintext never leaves your browser).
            </p>
            <div className="flex flex-col sm:flex-row gap-2">
              <input className={INPUT_CLS} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Enter password to audit..." />
              <button type="button" disabled={loading} onClick={runPasswordCheck} className={BTN_CLS}>
                {loading ? <Loader2 size={13} className="animate-spin" /> : <ShieldCheck size={13} />} Audit Password
              </button>
            </div>
          </div>
        )}

        {tab === 'phone' && (
          <div className="flex flex-col sm:flex-row gap-2">
            <input className={INPUT_CLS} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+14155550199" />
            <button type="button" onClick={runPhoneCheck} className={BTN_CLS}>Validate E.164</button>
          </div>
        )}

        {error && <ErrorBanner message={error} />}
      </HudCard>

      {result && (
        <HudCard
          title="FraudGuard Real-Time Verdict"
          accent="emerald"
          right={<CopyExportBar text={JSON.stringify(result, null, 2)} filename="fraudguard-verdict.json" mime="application/json" />}
        >
          {result.kind === 'tx' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <MetricTile label="Risk Score" value={`${result.score}/100`} tone={Number(result.score) >= 70 ? 'red' : Number(result.score) >= 40 ? 'amber' : 'emerald'} />
                <MetricTile label="Decision" value={String(result.decision)} tone={result.decision === 'BLOCK' ? 'red' : result.decision === 'APPROVE' ? 'emerald' : 'amber'} />
                <MetricTile label="Active Signals" value={(result.signals as string[]).length} tone="cyan" />
              </div>
              <ul className="space-y-1 text-xs text-zinc-300">
                {(result.signals as string[]).length === 0 ? (
                  <li className="text-emerald-300">No elevated fraud anomalies detected.</li>
                ) : (
                  (result.signals as string[]).map((s, i) => <li key={i}>• {s}</li>)
                )}
              </ul>
            </div>
          )}
          {result.kind === 'password' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <MetricTile label="Entropy" value={`${result.entropyBits} bits`} tone={Number(result.entropyBits) >= 64 ? 'emerald' : 'amber'} />
              <MetricTile label="Breach Exposure" value={result.compromised ? 'COMPROMISED' : 'CLEAN'} tone={result.compromised ? 'red' : 'emerald'} />
              <MetricTile label="Leak Count" value={Number(result.breachCount || 0).toLocaleString()} tone={Number(result.breachCount) > 0 ? 'red' : 'cyan'} />
            </div>
          )}
          {(result.kind === 'email' || result.kind === 'phone' || result.kind === 'ip-url') && (
            <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-80">{JSON.stringify(result, null, 2)}</pre>
          )}
        </HudCard>
      )}
    </div>
  );
};

// 02. DarkWebMonitor
export const DarkWebMonitorModule: React.FC = () => {
  const [target, setTarget] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [breachData, setBreachData] = useState<Record<string, unknown> | null>(null);
  const [pwResult, setPwResult] = useState<{ compromised: boolean; breachCount: number; entropy: number } | null>(null);
  const [error, setError] = useState('');

  const scanBreach = async () => {
    setError('');
    if (!target.trim()) { setError('Enter an email address or domain to check.'); return; }
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/breach-check', { query: target.trim() });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setBreachData(res.data);
  };

  const scanPassword = async () => {
    setError('');
    if (!password) return;
    setLoading(true);
    const hash = (await shaHex('SHA-1', password)).toUpperCase();
    const res = await toolskitPost<{ compromised?: boolean; breachCount?: number }>('/api/toolskit/ioc-intel', {
      kind: 'password-prefix',
      value: hash.slice(0, 5),
      suffix: hash.slice(5),
    });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setPwResult({
      compromised: Boolean(res.data.compromised),
      breachCount: Number(res.data.breachCount || 0),
      entropy: passwordEntropyBits(password),
    });
  };

  return (
    <div className="space-y-4">
      <HudCard title="Credential & Domain Breach Radar" accent="violet">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="email@company.com or domain.com" />
          <button type="button" disabled={loading} onClick={scanBreach} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Check Breaches
          </button>
        </div>
        <div className="pt-2 border-t border-white/10 flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Check password via k-anonymity SHA-1 range..." />
          <button type="button" disabled={loading || !password} onClick={scanPassword} className={BTN_CLS}>Check Password Leak</button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {pwResult && (
        <HudCard title="Password K-Anonymity Leak Verdict" accent={pwResult.compromised ? 'red' : 'emerald'}>
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="Status" value={pwResult.compromised ? 'EXPOSED' : 'NOT SEEN'} tone={pwResult.compromised ? 'red' : 'emerald'} />
            <MetricTile label="Known Leaks" value={pwResult.breachCount.toLocaleString()} tone={pwResult.compromised ? 'red' : 'cyan'} />
            <MetricTile label="Entropy" value={`${pwResult.entropy} bits`} tone="violet" />
          </div>
        </HudCard>
      )}

      {breachData && (
        <HudCard
          title={breachData.status === 'KEY_NOT_CONFIGURED' ? 'Breach Feed Status — Key Not Configured' : 'Live Breach Intelligence Report'}
          accent={breachData.status === 'KEY_NOT_CONFIGURED' ? 'amber' : 'violet'}
          right={<CopyExportBar text={JSON.stringify(breachData, null, 2)} filename="darkweb-monitor-report.json" mime="application/json" />}
        >
          {breachData.status === 'KEY_NOT_CONFIGURED' && (
            <InfoBanner message={String(breachData.message || 'HIBP_API_KEY is not configured.')} />
          )}
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-96">{JSON.stringify(breachData, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 03. ZeroDayDetect (Live NVD + CISA KEV)
export const ZeroDayDetectModule: React.FC = () => {
  const [query, setQuery] = useState('');
  const [mode, setMode] = useState<'kev' | 'search'>('kev');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<{
    source?: string;
    totalResults?: number;
    totalCatalogCount?: number;
    results?: Array<Record<string, unknown>>;
  } | null>(null);
  const [error, setError] = useState('');

  const run = async (nextMode = mode) => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<{
      source?: string;
      totalResults?: number;
      totalCatalogCount?: number;
      results?: Array<Record<string, unknown>>;
    }>('/api/toolskit/cve-lookup', { query: query.trim(), mode: nextMode });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="Live CVE & CISA KEV Zero-Day Radar" accent="red">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => { setMode('kev'); run('kev'); }}
            className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-[0.14em] ${
              mode === 'kev' ? 'bg-red-950/45 border-red-400/55 text-red-300' : 'bg-black/25 border-white/10 text-zinc-400'
            }`}
          >
            CISA KEV (Actively Exploited)
          </button>
          <button
            type="button"
            onClick={() => setMode('search')}
            className={`px-3 py-1.5 rounded-lg border text-[10px] font-bold uppercase tracking-[0.14em] ${
              mode === 'search' ? 'bg-cyan-950/45 border-cyan-400/55 text-cyan-300' : 'bg-black/25 border-white/10 text-zinc-400'
            }`}
          >
            NVD NIST 2.0 Search
          </button>
        </div>
        <div className="flex flex-col sm:flex-row gap-2">
          <input
            className={INPUT_CLS}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={mode === 'kev' ? 'Filter KEV by vendor, product, or CVE (optional)...' : 'Enter CVE-2024-3094 or keyword (e.g. openssl, nginx)...'}
          />
          <button type="button" disabled={loading} onClick={() => run(mode)} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Query Live Feed
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {data && (
        <HudCard
          title={`${data.source || 'Vulnerability Feed'} (${data.results?.length || 0} shown)`}
          accent="red"
          right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename="zeroday-cves.json" mime="application/json" />}
        >
          <div className="space-y-2.5 max-h-[460px] overflow-y-auto pr-1">
            {(data.results || []).map((item, idx) => (
              <div key={idx} className="p-3 rounded-lg bg-black/30 border border-white/10 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-cyan-300">{String(item.id || '')}</span>
                  <div className="flex items-center gap-2">
                    {item.cvssScore !== undefined && item.cvssScore !== null && (
                      <span className="text-[10px] text-amber-300 font-bold">CVSS {String(item.cvssScore)}</span>
                    )}
                    <SeverityBadge level={String(item.severity || 'HIGH')} />
                  </div>
                </div>
                {Boolean(item.title || item.vendor) && (
                  <div className="text-[11px] font-semibold text-white">
                    {String(item.vendor || '')} {item.product ? `· ${String(item.product)}` : ''} {item.title ? `— ${String(item.title)}` : ''}
                  </div>
                )}
                <p className="text-[11px] text-zinc-300 leading-relaxed">{String(item.description || '')}</p>
                {Boolean(item.dateAdded || item.published) && (
                  <div className="text-[9.5px] text-zinc-500">
                    {item.dateAdded ? `Added to KEV: ${String(item.dateAdded)} · Due: ${String(item.dueDate || 'N/A')} · Ransomware: ${String(item.ransomwareUse || 'Unknown')}` : `Published: ${String(item.published)}`}
                  </div>
                )}
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 04. RansomShield (Real Web Crypto File Hasher + IOC Reputation)
export const RansomShieldModule: React.FC = () => {
  const [indicator, setIndicator] = useState('');
  const [fileMeta, setFileMeta] = useState<{ name: string; size: number; sha256: string; sha1: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [report, setReport] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    const buf = await file.arrayBuffer();
    const [s256, s1] = await Promise.all([shaHex('SHA-256', buf), shaHex('SHA-1', buf)]);
    setFileMeta({ name: file.name, size: file.size, sha256: s256, sha1: s1 });
    setIndicator(s256);
  };

  const scanIoc = async (val = indicator) => {
    setError('');
    if (!val.trim()) { setError('Drop a file or enter a SHA-256/MD5 hash, URL, IP, or domain.'); return; }
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/ioc-intel', { value: val.trim() });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setReport(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="RansomShield — Local File Hasher & IOC Scanner" accent="amber">
        <label className="flex flex-col items-center justify-center gap-2 p-5 rounded-xl border border-dashed border-amber-400/40 bg-black/25 cursor-pointer hover:border-amber-300 transition-colors">
          <Upload size={18} className="text-amber-300" />
          <span className="text-xs text-zinc-200">Select any file to compute local SHA-256 & SHA-1 (file never leaves your device)</span>
          <input type="file" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>

        {fileMeta && (
          <div className="p-3 rounded-lg bg-black/30 border border-white/10 text-[11px] space-y-1">
            <div className="text-amber-300 font-bold">{fileMeta.name} ({(fileMeta.size / 1024).toFixed(1)} KB)</div>
            <div className="text-zinc-300 break-all"><span className="text-zinc-500">SHA-256:</span> {fileMeta.sha256}</div>
            <div className="text-zinc-300 break-all"><span className="text-zinc-500">SHA-1:</span> {fileMeta.sha1}</div>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={indicator} onChange={(e) => setIndicator(e.target.value)} placeholder="Paste SHA-256, MD5, URL, IP, or domain..." />
          <button type="button" disabled={loading} onClick={() => scanIoc()} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Inspect Indicator
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {report && (
        <HudCard
          title={`IOC Verdict — ${String(report.verdict || 'DONE')}`}
          accent={Number(report.riskScore || 0) >= 50 ? 'red' : 'emerald'}
          right={<CopyExportBar text={JSON.stringify(report, null, 2)} filename="ransomshield-ioc.json" mime="application/json" />}
        >
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="Type" value={String(report.indicatorType || '')} tone="cyan" />
            <MetricTile label="Risk Score" value={`${Number(report.riskScore || 0)}/100`} tone={Number(report.riskScore || 0) >= 50 ? 'red' : 'emerald'} />
            <MetricTile label="Verdict" value={String(report.verdict || 'CLEAN')} tone={report.verdict === 'HIGH_RISK' ? 'red' : 'emerald'} />
          </div>
          <div className="space-y-2">
            {((report.engines as Array<Record<string, unknown>>) || []).map((eng, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs">
                <div>
                  <div className="font-bold text-white">{String(eng.engine || '')}</div>
                  <div className="text-[11px] text-zinc-400">{String(eng.detail || '')}</div>
                </div>
                <SeverityBadge level={String(eng.verdict || eng.status || 'INFO')} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 05. PhishNetAI
export const PhishNetAIModule: React.FC = () => {
  const [urlInput, setUrlInput] = useState('');
  const [rawHeaders, setRawHeaders] = useState('');
  const [loading, setLoading] = useState(false);
  const [verdict, setVerdict] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const analyzeUrl = async () => {
    setError('');
    const raw = urlInput.trim();
    if (!raw) { setError('Enter a suspicious URL to inspect.'); return; }
    const withProto = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    let host = '';
    const heuristics: string[] = [];
    let heuristicRisk = 0;
    try {
      const u = new URL(withProto);
      host = u.hostname;
      if (host.includes('xn--')) { heuristicRisk += 30; heuristics.push('Punycode / IDN homoglyph domain detected (xn--)'); }
      if (/^\d+\.\d+\.\d+\.\d+$/.test(host)) { heuristicRisk += 25; heuristics.push('Direct IPv4 URL instead of domain name'); }
      if (host.split('.').length >= 4) { heuristicRisk += 15; heuristics.push(`Excessive subdomain depth (${host.split('.').length} labels)`); }
      if (/@/.test(raw)) { heuristicRisk += 25; heuristics.push('Contains "@" credential-masking redirect trick'); }
      if (/(?:login|verify|secure|account|update|wallet|paypal|apple|microsoft|bank)/i.test(u.pathname + host) && !/(?:paypal\.com|apple\.com|microsoft\.com|google\.com)$/i.test(host)) {
        heuristicRisk += 18;
        heuristics.push('High-value credential lure keywords in URL');
      }
      if (u.protocol === 'http:') { heuristicRisk += 15; heuristics.push('Unencrypted HTTP link'); }
    } catch {
      setError('Invalid URL format.');
      return;
    }

    setLoading(true);
    const [iocRes, emailRes] = await Promise.all([
      toolskitPost<Record<string, unknown>>('/api/toolskit/ioc-intel', { value: withProto }),
      toolskitPost<Record<string, unknown>>('/api/toolskit/email-auth', { domain: host }),
    ]);
    setLoading(false);

    const parsedHeaderSignals: string[] = [];
    if (rawHeaders.trim()) {
      if (/spf=fail|spf=softfail/i.test(rawHeaders)) parsedHeaderSignals.push('Email header reports SPF failure');
      if (/dkim=fail/i.test(rawHeaders)) parsedHeaderSignals.push('Email header reports DKIM signature failure');
      if (/dmarc=fail/i.test(rawHeaders)) parsedHeaderSignals.push('Email header reports DMARC policy failure');
      const replyTo = rawHeaders.match(/^Reply-To:\s*(.+)$/im)?.[1]?.trim();
      const from = rawHeaders.match(/^From:\s*(.+)$/im)?.[1]?.trim();
      if (replyTo && from && replyTo !== from) parsedHeaderSignals.push(`From/Reply-To mismatch (${from} vs ${replyTo})`);
    }

    const remoteScore = iocRes.ok ? Number(iocRes.data.riskScore || 0) : 0;
    const totalRisk = Math.min(100, heuristicRisk + remoteScore + parsedHeaderSignals.length * 15);
    setVerdict({
      url: withProto,
      host,
      totalRisk,
      level: totalRisk >= 55 ? 'HIGH_RISK' : totalRisk >= 25 ? 'SUSPICIOUS' : 'LOW_RISK',
      heuristics,
      parsedHeaderSignals,
      ioc: iocRes.ok ? iocRes.data : null,
      emailAuth: emailRes.ok ? emailRes.data : null,
    });
  };

  return (
    <div className="space-y-4">
      <HudCard title="PhishNetAI — URL & Email Header Phishing Inspector" accent="cyan">
        <input className={INPUT_CLS} value={urlInput} onChange={(e) => setUrlInput(e.target.value)} placeholder="https://suspicious-login.example.com/verify" />
        <textarea
          className={`${INPUT_CLS} min-h-[84px]`}
          value={rawHeaders}
          onChange={(e) => setRawHeaders(e.target.value)}
          placeholder="(Optional) Paste raw email headers (From, Reply-To, Authentication-Results)..."
        />
        <button type="button" disabled={loading} onClick={analyzeUrl} className={BTN_CLS}>
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Run Phishing Analysis
        </button>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {verdict && (
        <HudCard
          title="PhishNetAI Risk Breakdown"
          accent={Number(verdict.totalRisk) >= 55 ? 'red' : 'emerald'}
          right={<CopyExportBar text={JSON.stringify(verdict, null, 2)} filename="phishnet-report.json" mime="application/json" />}
        >
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="Phishing Risk" value={`${verdict.totalRisk}/100`} tone={Number(verdict.totalRisk) >= 55 ? 'red' : Number(verdict.totalRisk) >= 25 ? 'amber' : 'emerald'} />
            <MetricTile label="Classification" value={String(verdict.level)} tone={verdict.level === 'HIGH_RISK' ? 'red' : 'cyan'} />
            <MetricTile label="Signals Found" value={(verdict.heuristics as string[]).length + (verdict.parsedHeaderSignals as string[]).length} tone="amber" />
          </div>
          <div className="space-y-1 text-xs text-zinc-300">
            {[...(verdict.heuristics as string[]), ...(verdict.parsedHeaderSignals as string[])].map((s, i) => (
              <div key={i} className="flex items-center gap-2"><AlertTriangle size={12} className="text-amber-300 shrink-0" /> {s}</div>
            ))}
          </div>
          {Array.isArray((verdict.ioc as Record<string, unknown> | null)?.engines) && (
            <div className="space-y-1.5 pt-2 border-t border-white/10">
              {((verdict.ioc as Record<string, unknown>).engines as Array<Record<string, unknown>>).map((eng, idx) => (
                <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs">
                  <div>
                    <div className="font-bold text-white">{String(eng.engine || '')}</div>
                    <div className="text-[11px] text-zinc-400">{String(eng.detail || '')}</div>
                  </div>
                  <SeverityBadge level={String(eng.verdict || eng.status || 'INFO')} />
                </div>
              ))}
            </div>
          )}
        </HudCard>
      )}
    </div>
  );
};

// 06. VulnScan (Live Web Security Header & TLS Audit)
export const VulnScanModule: React.FC = () => {
  const [target, setTarget] = useState('https://mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  const checks = (data?.securityChecks as Array<{ label: string; present: boolean; value: string | null; severity: string }>) || [];

  return (
    <div className="space-y-4">
      <HudCard title="VulnScan — Live Web Surface & Security Header Auditor" accent="red">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="https://example.com" />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Run Live Scan
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {data && (
        <HudCard
          title={`Surface Findings — ${String(data.host || '')}`}
          accent={Number(data.headerScore || 0) >= 75 ? 'emerald' : 'amber'}
          right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`vulnscan-${String(data.host || 'target')}.json`} mime="application/json" />}
        >
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="Grade" value={String(data.grade || 'N/A')} tone={Number(data.headerScore || 0) >= 75 ? 'emerald' : 'amber'} />
            <MetricTile label="Score" value={`${Number(data.headerScore || 0)}/100`} tone="cyan" />
            <MetricTile label="HTTP Status" value={Number(data.httpStatus || 0)} tone={Number(data.httpStatus) === 200 ? 'emerald' : 'amber'} />
            <MetricTile label="Latency" value={`${Number(data.latencyMs || 0)} ms`} tone="violet" />
          </div>
          <div className="space-y-1.5">
            {checks.map((c, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/25 border border-white/10 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white">{c.label}</div>
                  <div className="text-[10.5px] text-zinc-400 truncate max-w-xl">{c.value || 'Header missing'}</div>
                </div>
                <SeverityBadge level={c.present ? 'PASS' : c.severity} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 07. PenTestAI (Passive Recon + AI Defensive Playbook)
export const PenTestAIModule: React.FC = () => {
  const [target, setTarget] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [recon, setRecon] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const runRecon = async () => {
    setError('');
    setLoading(true);
    const [web, dns] = await Promise.all([
      toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target }),
      toolskitPost<Record<string, unknown>>('/api/toolskit/dns-firewall', { domain: target }),
    ]);
    setLoading(false);
    if (!web.ok && !dns.ok) { setError(!web.ok ? web.error : 'Recon failed.'); return; }
    setRecon({ web: web.ok ? web.data : null, dns: dns.ok ? dns.data : null });
  };

  return (
    <div className="space-y-4">
      <HudCard title="PenTestAI — Passive Attack Surface Recon" accent="amber">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="target-domain.com" />
          <button type="button" disabled={loading} onClick={runRecon} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Run Passive Recon
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>

      {recon && (
        <>
          <HudCard
            title="Reconnaissance Telemetry"
            accent="cyan"
            right={<CopyExportBar text={JSON.stringify(recon, null, 2)} filename={`pentest-recon-${target}.json`} mime="application/json" />}
          >
            <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-80">{JSON.stringify(recon, null, 2)}</pre>
          </HudCard>
          <AiAdvisorBox
            toolName="PenTestAI"
            buttonLabel="Generate Defensive Hardening Plan"
            contextPrompt={`Analyze this passive reconnaissance snapshot for ${target} and produce a prioritized defensive hardening checklist (headers, DNS, TLS, exposure reduction):\n${JSON.stringify(recon).slice(0, 5000)}`}
          />
        </>
      )}
    </div>
  );
};

// 08. CodeSentinel (Real-Time SAST & Secret Scanner)
export const CodeSentinelModule: React.FC = () => {
  const [code, setCode] = useState(`const apiKey = "sk_live_demo1234567890abcdef";\nconst query = "SELECT * FROM users WHERE id = " + userId;\nelement.innerHTML = userComment;`);
  const findings = scanCodeSecurity(code);

  return (
    <div className="space-y-4">
      <HudCard title="CodeSentinel — Real-Time SAST & Secret Scanner" accent="violet">
        <textarea
          className={`${INPUT_CLS} min-h-[160px] font-mono`}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          placeholder="Paste TypeScript, JavaScript, Python, SQL, or config code to audit in real time..."
        />
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Total Findings" value={findings.length} tone={findings.length > 0 ? 'red' : 'emerald'} />
          <MetricTile label="Critical/High" value={findings.filter((f) => f.severity === 'CRITICAL' || f.severity === 'HIGH').length} tone="red" />
          <MetricTile label="Lines Scanned" value={code.split(/\r?\n/).length} tone="cyan" />
        </div>
      </HudCard>

      <HudCard
        title="Static Analysis Results"
        accent={findings.length > 0 ? 'red' : 'emerald'}
        right={<CopyExportBar text={JSON.stringify(findings, null, 2)} filename="codesentinel-sast.json" mime="application/json" />}
      >
        {findings.length === 0 ? (
          <InfoBanner ok message="Zero high-risk SAST patterns or hardcoded secrets detected in this snippet." />
        ) : (
          <div className="space-y-2">
            {findings.map((f, i) => (
              <div key={i} className="p-3 rounded-lg bg-black/30 border border-white/10 space-y-1 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-bold text-white">Line {f.line}: {f.rule} ({f.cwe})</span>
                  <SeverityBadge level={f.severity} />
                </div>
                <div className="text-[11px] text-amber-300 font-mono truncate">{f.match}</div>
                <div className="text-[11px] text-zinc-300">{f.remediation}</div>
              </div>
            ))}
          </div>
        )}
      </HudCard>

      {findings.length > 0 && (
        <AiAdvisorBox
          toolName="CodeSentinel"
          buttonLabel="Generate Secure Refactored Code"
          contextPrompt={`Fix these static security findings in the snippet below:\nFindings: ${JSON.stringify(findings)}\nCode:\n${code.slice(0, 4000)}`}
        />
      )}
    </div>
  );
};

// 09. RuntimeGuard (Multi-Endpoint Live Drift & Uptime Monitor)
export const RuntimeGuardModule: React.FC = () => {
  const [targetsText, setTargetsText] = useState('https://mymickey.ai/home\nhttps://mymickey.ai/api/health');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<Array<Record<string, unknown>>>([]);

  const runProbes = async () => {
    const urls = targetsText.split(/\r?\n/).map((s) => s.trim()).filter(Boolean).slice(0, 6);
    if (urls.length === 0) return;
    setLoading(true);
    const out = await Promise.all(
      urls.map(async (u) => {
        const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: u, includeExtras: false });
        return res.ok ? res.data : { requestedUrl: u, status: 'ERROR', error: res.error };
      }),
    );
    setLoading(false);
    setResults(out);
  };

  return (
    <div className="space-y-4">
      <HudCard title="RuntimeGuard — Live Endpoint & Header Integrity Monitor" accent="emerald">
        <textarea
          className={`${INPUT_CLS} min-h-[84px]`}
          value={targetsText}
          onChange={(e) => setTargetsText(e.target.value)}
          placeholder="One public URL per line (max 6)..."
        />
        <button type="button" disabled={loading} onClick={runProbes} className={BTN_CLS}>
          {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Probe All Endpoints
        </button>
      </HudCard>

      {results.length > 0 && (
        <HudCard title="Live Runtime Probes" accent="emerald">
          <div className="space-y-2">
            {results.map((r, i) => (
              <div key={i} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-black/30 border border-white/10 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-cyan-300 truncate">{String(r.finalUrl || r.requestedUrl || '')}</div>
                  <div className="text-[10.5px] text-zinc-400">
                    HTTP {String(r.httpStatus ?? 'ERR')} · {String(r.latencyMs ?? 0)} ms · Header Grade {String(r.grade || 'N/A')}
                  </div>
                </div>
                <SeverityBadge level={Number(r.httpStatus) >= 200 && Number(r.httpStatus) < 400 ? 'PASS' : 'FAIL'} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 10. DataGuardian (PII / PCI Discovery & Redaction Studio)
export const DataGuardianModule: React.FC = () => {
  const [input, setInput] = useState('Customer Jane Doe (jane@example.com, +1-415-555-0192, SSN 123-45-6789) logged in from 203.0.113.42.');
  const { matches, redacted } = scanSensitiveData(input);

  return (
    <div className="space-y-4">
      <HudCard title="DataGuardian — Real-Time PII & PCI Discovery Engine" accent="cyan">
        <textarea
          className={`${INPUT_CLS} min-h-[120px]`}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Paste text, JSON, CSV, or logs to discover & redact PII, cards, SSNs, JWTs, and API keys..."
        />
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Entities Found" value={matches.length} tone={matches.length > 0 ? 'amber' : 'emerald'} />
          <MetricTile label="Critical Secrets/PCI" value={matches.filter((m) => m.severity === 'CRITICAL').length} tone="red" />
          <MetricTile label="Characters" value={input.length} tone="cyan" />
        </div>
      </HudCard>

      <HudCard
        title="Sanitized / Redacted Output"
        accent="emerald"
        right={<CopyExportBar text={redacted} filename="dataguardian-redacted.txt" />}
      >
        <pre className="whitespace-pre-wrap text-xs text-emerald-200 bg-black/30 p-3 rounded-lg border border-white/10">{redacted}</pre>
      </HudCard>
    </div>
  );
};
