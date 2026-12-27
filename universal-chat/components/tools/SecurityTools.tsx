import React, { useState, useMemo, useCallback } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  ShieldBan,
  AlertTriangle,
  Search,
  Loader2,
  Clock,
  ChevronDown,
  ChevronUp,
  MailCheck,
  Radar,
  Lock,
} from 'lucide-react';
import {
  sanitizeTargetHost,
  isValidHostOrIp,
  isValidDomain,
  isValidIp,
  apiPost,
  type ApiErrorStatus,
} from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, ApiErrorCard, RadialGauge } from './toolComponents';
import { checkClientSubscriptionAccess } from '../../../contexts/SubscriptionContext';

interface ToolFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Threat Intelligence (/tools/threat-intelligence)
// ─────────────────────────────────────────────────────────────────────────────
interface ThreatCheckItem {
  id: string;
  category: string;
  label: string;
  status: 'pass' | 'warn' | 'fail' | 'info' | 'key_required';
  evidence: string;
  weight: number;
}

interface ThreatScanResult {
  target: string;
  targetType: 'Domain' | 'IP' | 'URL' | 'FileHash';
  resolvedIp?: string | null;
  riskScore: number;
  severity: 'Clean' | 'Low' | 'Moderate' | 'High' | 'Critical';
  reputation: string;
  checks?: ThreatCheckItem[];
  redirectChain?: Array<{ url: string; status: number | null; location: string | null; error?: string }>;
  securityHeaders?: Array<{ name: string; header: string; present: boolean; value: string | null }>;
  rdap?: { registrar: string | null; createdDate: string | null; ageDays: number | null; status: string[] } | null;
  indicators: {
    phishing: { detected: boolean; confidence: number; detail: string };
    malware: { detected: boolean; confidence: number; detail: string };
    spam: { detected: boolean; confidence: number; detail: string };
    suspicious: { detected: boolean; confidence: number; detail: string };
  };
  threatTypes: string[];
  enginesFlagged: number;
  enginesTotal: number;
  lastSeen: string;
  mode: 'live';
}

const SEVERITY_STYLES: Record<ThreatScanResult['severity'], { text: string; hex: string; border: string; bg: string }> = {
  Clean: { text: 'text-[#00ff88]', hex: '#00ff88', border: 'border-[#00ff88]/45', bg: 'bg-[#03120c]' },
  Low: { text: 'text-[#00f0ff]', hex: '#00f0ff', border: 'border-[#00f0ff]/45', bg: 'bg-[#031018]' },
  Moderate: { text: 'text-[#ffaa00]', hex: '#ffaa00', border: 'border-[#ffaa00]/45', bg: 'bg-[#120c02]' },
  High: { text: 'text-orange-400', hex: '#fb923c', border: 'border-orange-500/45', bg: 'bg-[#140804]' },
  Critical: { text: 'text-red-400', hex: '#f87171', border: 'border-red-500/50', bg: 'bg-[#140507]' },
};

export const ThreatIntelligenceTool: React.FC = () => {
  const [input, setInput] = useState('cloudflare.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<ThreatScanResult | null>(null);
  const [history, setHistory] = useState<ThreatScanResult[]>([]);

  const runScan = useCallback(async (rawTarget?: string) => {
    const raw = (rawTarget ?? input).trim();
    const isHash = /^[a-fA-F0-9]{32}$|^[a-fA-F0-9]{40}$|^[a-fA-F0-9]{64}$/.test(raw);
    const isUrl = /^https?:\/\//i.test(raw);
    let target = '';
    if (isHash) {
      target = raw.toLowerCase();
    } else if (isUrl) {
      try {
        const parsed = new URL(raw);
        if ((parsed.protocol !== 'http:' && parsed.protocol !== 'https:') || !isValidHostOrIp(parsed.hostname)) {
          setError('Enter a valid http(s) URL, domain, public IPv4/IPv6 address, or SHA-256/SHA-1/MD5 hash.');
          return;
        }
        target = parsed.toString();
      } catch {
        setError('Enter a valid http(s) URL, domain, public IPv4/IPv6 address, or SHA-256/SHA-1/MD5 hash.');
        return;
      }
    } else {
      const cleaned = sanitizeTargetHost(raw);
      if (!isValidHostOrIp(cleaned)) {
        setError('Enter a valid domain (e.g., cloudflare.com), public IP, http(s) URL, or file hash.');
        return;
      }
      target = cleaned;
    }
    setError('');
    setApiError(null);
    setInput(target);
    setLoading(true);
    const resp = await apiPost<ThreatScanResult>('/api/tools/threat-intelligence', { target });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setHistory((prev) => [resp.data, ...prev.filter((item) => item.target !== resp.data.target)].slice(0, 8));
    setLoading(false);
  }, [input]);

  const sev = result ? SEVERITY_STYLES[result.severity] : null;
  const exportPayload = result ? JSON.stringify(result, null, 2) : '';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Threat intelligence lookup is temporarily unavailable'
            : result
              ? 'Live threat intelligence feed active'
              : 'Live threat intelligence lookup ready'
        }
        detail="Security Tool"
      />

      <HudCard accent="red" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runScan();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter domain, public IP, https:// URL, or SHA-256/MD5 hash"
              className="w-full bg-black/25 border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-red-400/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#140507] border border-red-500/50 text-red-400 text-[11px] font-bold uppercase tracking-wider hover:border-red-400 hover:shadow-[0_0_16px_rgba(248,113,113,0.2)] transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
            {loading ? 'Scanning...' : 'Scan Target'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Presets:</span>
          {['cloudflare.com', 'https://github.com', '8.8.8.8', '1.1.1.1'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runScan(preset)}
              className="px-2.5 py-1 rounded-md bg-black/25 border border-white/15 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/threat-intelligence"
          loading={loading}
          onRetry={() => runScan()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="red" className="p-8 text-center space-y-3">
          <ShieldAlert size={28} className="mx-auto text-red-400/70" />
          <p className="text-xs text-[#cbd5e1]">
            Enter a domain, public IP, or full http(s) URL above to run a live threat intelligence check.
          </p>
        </HudCard>
      )}

      {result && sev && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
          <HudCard accent="red" className="p-6 flex flex-col items-center justify-center gap-4">
            <RadialGauge
              value={result.riskScore}
              max={100}
              label="Risk Score Index"
              unit="/ 100"
              sublabel={result.severity}
              colorHex={sev.hex}
            />
            <div className="flex items-center gap-2 text-[10px] text-[#94a3b8] tabular-nums">
              <span className={sev.text + ' font-bold'}>{result.severity}</span>
              <span className="text-slate-600">·</span>
              <span>
                {result.enginesFlagged}/{result.enginesTotal} vendors flagged
              </span>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton value={exportPayload} label="Copy JSON" compact />
              <DownloadButton
                filename={`threat-intel-${result.target}.json`}
                content={exportPayload}
                mime="application/json"
                label="Export"
              />
            </div>
          </HudCard>

          <HudCard accent="cyan" className="lg:col-span-2 p-5 flex flex-col justify-between gap-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
                <div className="min-w-0">
                  <h3 className="text-sm font-bold text-cyan-300 truncate">{result.target}</h3>
                  <p className="text-[10px] text-[#64748b] mt-0.5">
                    {result.targetType} · Scanned {result.lastSeen}
                  </p>
                </div>
                <span className={`px-2.5 py-1 rounded-md border text-[10px] font-bold uppercase tracking-wider ${sev.bg} ${sev.border} ${sev.text}`}>
                  {result.severity} Risk
                </span>
              </div>
              <p className="text-xs text-[#cbd5e1] leading-relaxed">{result.reputation}</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {[
                { key: 'Phishing', ...result.indicators.phishing },
                { key: 'Malware', ...result.indicators.malware },
                { key: 'Spam', ...result.indicators.spam },
                { key: 'Suspicious Activity', ...result.indicators.suspicious },
              ].map((quad) => (
                <div
                  key={quad.key}
                  className={`rounded-lg p-3.5 border ${
                    quad.detected ? 'bg-[#140507]/85 border-red-500/40' : 'bg-black/25 border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#e2e8f0]">{quad.key}</span>
                    <span className={`text-[10px] font-bold ${quad.detected ? 'text-red-400' : 'text-[#00ff88]'}`}>
                      {quad.detected ? 'FLAGGED' : 'CLEAR'}
                    </span>
                  </div>
                  <p className="text-[10px] text-[#94a3b8] mt-1 leading-relaxed">{quad.detail}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <div className="flex-1 h-1 rounded-full bg-slate-900 overflow-hidden">
                      <div
                        className={quad.detected ? 'h-full bg-red-400' : 'h-full bg-[#00ff88]/70'}
                        style={{ width: `${quad.confidence}%` }}
                      />
                    </div>
                    <span className="text-[9.5px] text-[#64748b] tabular-nums">{quad.confidence}%</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-white/10 text-[10px]">
              <span className="text-[#64748b]">Classifications:</span>
              {result.threatTypes.map((tag, idx) => (
                <React.Fragment key={tag}>
                  {idx > 0 && <span className="text-slate-700">·</span>}
                  <span className={result.riskScore >= 60 ? 'text-red-300 font-semibold' : 'text-[#00f0ff]'}>{tag}</span>
                </React.Fragment>
              ))}
            </div>
          </HudCard>
        </div>
      )}

      {/* Transparent Multi-Signal Security Checks Breakdown */}
      {result && Array.isArray(result.checks) && result.checks.length > 0 && (
        <HudCard accent="cyan" className="p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">
              Transparent Security Checks Executed ({result.checks.length})
            </h3>
            {result.resolvedIp && (
              <span className="text-[10px] text-[#94a3b8] tabular-nums">Resolved IP: {result.resolvedIp}</span>
            )}
          </div>
          <div className="divide-y divide-white/10">
            {result.checks.map((chk) => {
              const badgeCls =
                chk.status === 'pass'
                  ? 'border-[#00ff88]/45 text-[#00ff88] bg-[#03120c]'
                  : chk.status === 'fail'
                    ? 'border-red-500/50 text-red-400 bg-[#140507]'
                    : chk.status === 'warn'
                      ? 'border-[#ffaa00]/50 text-[#ffaa00] bg-[#120c02]'
                      : chk.status === 'key_required'
                        ? 'border-violet-400/50 text-violet-300 bg-[#0c0614]'
                        : 'border-cyan-400/35 text-cyan-300 bg-[#031018]';
              const badgeLabel =
                chk.status === 'key_required' ? 'API KEY NEEDED' : chk.status.toUpperCase();
              return (
                <div key={chk.id} className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[9.5px] uppercase tracking-wider text-[#64748b]">{chk.category}</span>
                      <span className="text-[11px] font-bold text-[#e2e8f0]">{chk.label}</span>
                    </div>
                    <p className="text-[10.5px] text-[#94a3b8] break-words">{chk.evidence}</p>
                  </div>
                  <span className={`px-2 py-0.5 rounded border text-[9.5px] font-bold uppercase tracking-wider shrink-0 self-start sm:self-center ${badgeCls}`}>
                    {badgeLabel}
                  </span>
                </div>
              );
            })}
          </div>
        </HudCard>
      )}

      {/* Security Headers + Redirect Chain */}
      {result && ((result.securityHeaders && result.securityHeaders.length > 0) || (result.redirectChain && result.redirectChain.length > 0)) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {result.securityHeaders && result.securityHeaders.length > 0 && (
            <HudCard accent="emerald" className="p-4 space-y-2.5">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                HTTP Security Headers Audit
              </h3>
              <div className="space-y-1.5">
                {result.securityHeaders.map((h) => (
                  <div key={h.header} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-black/25 border border-white/10 text-[10.5px]">
                    <span className="text-[#cbd5e1] truncate">{h.name}</span>
                    <span className={h.present ? 'text-[#00ff88] font-bold shrink-0' : 'text-amber-300 font-bold shrink-0'}>
                      {h.present ? 'PRESENT' : 'MISSING'}
                    </span>
                  </div>
                ))}
              </div>
            </HudCard>
          )}
          {result.redirectChain && result.redirectChain.length > 0 && (
            <HudCard accent="violet" className="p-4 space-y-2.5">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-purple-300">
                Live HTTP/TLS Redirect Chain ({result.redirectChain.length})
              </h3>
              <div className="space-y-1.5">
                {result.redirectChain.map((hop, idx) => (
                  <div key={`${hop.url}-${idx}`} className="px-3 py-2 rounded-lg bg-black/25 border border-white/10 text-[10.5px] space-y-0.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#e2e8f0] truncate">{hop.url}</span>
                      <span className="text-[#00f0ff] font-bold tabular-nums shrink-0">
                        {hop.status ? `HTTP ${hop.status}` : 'ERR'}
                      </span>
                    </div>
                    {hop.location && <div className="text-[9.5px] text-violet-300 truncate">→ {hop.location}</div>}
                    {hop.error && <div className="text-[9.5px] text-red-400">{hop.error}</div>}
                  </div>
                ))}
              </div>
            </HudCard>
          )}
        </div>
      )}

      {history.length > 0 && (
        <HudCard accent="violet" className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#e2e8f0]">
              <Clock size={13} className="text-violet-300" />
              Session Scan History ({history.length})
            </div>
            <span className="text-[9.5px] text-[#64748b]">Click an entry to reload</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {history.map((item) => {
              const st = SEVERITY_STYLES[item.severity];
              return (
                <button
                  key={`${item.target}-${item.lastSeen}`}
                  type="button"
                  onClick={() => {
                    setInput(item.target);
                    setResult(item);
                    setApiError(null);
                  }}
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-black/25 border border-white/10 hover:border-violet-400/50 text-left transition-colors"
                >
                  <span className="text-[10.5px] text-[#e2e8f0] truncate">{item.target}</span>
                  <span className={`text-[10px] font-bold tabular-nums shrink-0 ${st.text}`}>{item.riskScore}</span>
                </button>
              );
            })}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 2. SPF Record Checker (/tools/spf-checker) — LIVE Cloudflare DoH!
// ─────────────────────────────────────────────────────────────────────────────
interface SpfMechanism {
  raw: string;
  qualifier: '+' | '-' | '~' | '?';
  label: 'Pass' | 'Fail' | 'SoftFail' | 'Neutral';
  type: string;
  value: string;
  countsLookup: boolean;
  description: string;
}

interface SpfLookupResult {
  domain: string;
  spfRecord: string | null;
  allTxtRecords: string[];
  mechanisms: SpfMechanism[];
  lookupCount: number;
  lookupExceeded: boolean;
  verdict: 'Valid' | 'Warning' | 'Missing';
  checkedAt: string;
  source: 'Cloudflare DoH (Live)';
}

function parseSpfRecord(spf: string): { mechanisms: SpfMechanism[]; lookupCount: number } {
  const tokens = spf.trim().split(/\s+/).filter((t) => !t.toLowerCase().startsWith('v=spf1'));
  const LOOKUP_TYPES = new Set(['include', 'a', 'mx', 'ptr', 'exists', 'redirect']);
  let lookupCount = 0;

  const mechanisms: SpfMechanism[] = tokens.map((raw) => {
    const first = raw[0];
    const qualifier: SpfMechanism['qualifier'] =
      first === '-' || first === '~' || first === '?' || first === '+' ? first : '+';
    const body = first === qualifier ? raw.slice(1) : raw;
    const labelMap: Record<SpfMechanism['qualifier'], SpfMechanism['label']> = {
      '+': 'Pass',
      '-': 'Fail',
      '~': 'SoftFail',
      '?': 'Neutral',
    };
    const sepIdx = body.indexOf(':');
    const eqIdx = body.indexOf('=');
    let type = body.toLowerCase();
    let value = '';
    if (sepIdx !== -1) {
      type = body.slice(0, sepIdx).toLowerCase();
      value = body.slice(sepIdx + 1);
    } else if (eqIdx !== -1) {
      type = body.slice(0, eqIdx).toLowerCase();
      value = body.slice(eqIdx + 1);
    }
    const countsLookup = LOOKUP_TYPES.has(type);
    if (countsLookup) lookupCount += 1;

    const descMap: Record<string, string> = {
      include: `Authorizes senders permitted by ${value || 'included domain'}.`,
      ip4: `Allows IPv4 network block ${value}.`,
      ip6: `Allows IPv6 network block ${value}.`,
      a: `Matches domain's A/AAAA address record${value ? ` (${value})` : ''}.`,
      mx: `Matches domain's MX mail exchanger records${value ? ` (${value})` : ''}.`,
      ptr: 'Deprecated reverse-DNS match (avoid per RFC 7208).',
      exists: `Performs dynamic DNS A-record check for ${value}.`,
      redirect: `Delegates entire SPF evaluation to ${value}.`,
      all:
        qualifier === '-'
          ? 'Hard-rejects unauthorized senders (strongest protection).'
          : qualifier === '~'
            ? 'Marks unauthorized senders as SoftFail (commonly quarantined).'
            : qualifier === '?'
              ? 'Neutral fallback — offers no spoofing enforcement.'
              : 'Permits all senders (+all is insecure and discouraged).',
    };

    return {
      raw,
      qualifier,
      label: labelMap[qualifier],
      type,
      value,
      countsLookup,
      description: descMap[type] || 'Custom SPF mechanism or modifier.',
    };
  });

  return { mechanisms, lookupCount };
}

export const SpfCheckerTool: React.FC = () => {
  const [domain, setDomain] = useState('google.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<SpfLookupResult | null>(null);
  const [history, setHistory] = useState<string[]>(['google.com', 'cloudflare.com', 'github.com']);

  const runLookup = useCallback(async (targetRaw?: string) => {
    const cleaned = sanitizeTargetHost(targetRaw ?? domain);
    if (!isValidDomain(cleaned)) {
      setError('Enter a valid domain name (e.g., google.com or cloudflare.com).');
      return;
    }
    if (!(await checkClientSubscriptionAccess('Tools Hub'))) {
      return;
    }
    setError('');
    setDomain(cleaned);
    setLoading(true);
    try {
      const endpoint = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleaned)}&type=TXT`;
      const res = await fetch(endpoint, { headers: { Accept: 'application/dns-json' } });
      if (!res.ok) throw new Error(`DNS query returned status ${res.status}`);
      const data = (await res.json()) as {
        Status?: number;
        Answer?: Array<{ type: number; data: string }>;
      };
      if (data.Status === 3) {
        setResult(null);
        setError(`NXDOMAIN — "${cleaned}" does not exist in public DNS.`);
        return;
      }
      if (typeof data.Status === 'number' && data.Status !== 0) {
        setResult(null);
        setError(`DNS resolution failed for "${cleaned}" (RCODE ${data.Status}).`);
        return;
      }
      const txtRecords = (data.Answer || [])
        .filter((a) => a.type === 16)
        .map((a) => a.data.replace(/^"|"$/g, '').replace(/"\s+"/g, ''));
      const spfRecord = txtRecords.find((r) => /^v=spf1\b/i.test(r.trim())) || null;
      const parsed = spfRecord ? parseSpfRecord(spfRecord) : { mechanisms: [], lookupCount: 0 };
      const lookupExceeded = parsed.lookupCount > 10;
      const hasInsecureAll = parsed.mechanisms.some((m) => m.type === 'all' && m.qualifier === '+');
      const verdict: SpfLookupResult['verdict'] = !spfRecord
        ? 'Missing'
        : lookupExceeded || hasInsecureAll
          ? 'Warning'
          : 'Valid';

      const nextResult: SpfLookupResult = {
        domain: cleaned,
        spfRecord,
        allTxtRecords: txtRecords,
        mechanisms: parsed.mechanisms,
        lookupCount: parsed.lookupCount,
        lookupExceeded,
        verdict,
        checkedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
        source: 'Cloudflare DoH (Live)',
      };
      setResult(nextResult);
      setHistory((prev) => [cleaned, ...prev.filter((d) => d !== cleaned)].slice(0, 8));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to query Cloudflare DNS-over-HTTPS.');
    } finally {
      setLoading(false);
    }
  }, [domain]);

  const qualifierBadge = (q: SpfMechanism['qualifier']) => {
    if (q === '-') return 'bg-[#140507] border-red-500/45 text-red-400';
    if (q === '~') return 'bg-[#120c02] border-[#ffaa00]/45 text-[#ffaa00]';
    if (q === '?') return 'bg-[#031018] border-[#00f0ff]/45 text-[#00f0ff]';
    return 'bg-[#03120c] border-[#00ff88]/45 text-[#00ff88]';
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode="live"
        label="Direct Cloudflare DNS-over-HTTPS (no API key required)"
        detail="RFC 7208 · Max 10 DNS lookups"
      />

      <HudCard accent="emerald" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <MailCheck size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Enter domain (e.g., google.com, cloudflare.com)"
              className="w-full bg-black/25 border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/50 text-[#00ff88] text-[11px] font-bold uppercase tracking-wider hover:border-[#00ff88] hover:shadow-[0_0_16px_rgba(0,255,136,0.2)] transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Querying DNS...' : 'Check SPF'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Samples & History:</span>
          {history.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runLookup(sample)}
              className="px-2.5 py-1 rounded-md bg-black/25 border border-white/15 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45 transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {!result && !loading && (
        <HudCard accent="emerald" className="p-8 text-center space-y-3">
          <MailCheck size={28} className="mx-auto text-[#00ff88]/70" />
          <p className="text-xs text-[#cbd5e1]">Enter a domain or click a sample above to query live DNS TXT & SPF records.</p>
        </HudCard>
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <HudCard accent={result.verdict === 'Valid' ? 'emerald' : result.verdict === 'Warning' ? 'amber' : 'red'} className="p-4">
              <div className="text-[10px] text-[#64748b]">SPF Verdict</div>
              <div
                className={`text-xl font-bold mt-1 ${
                  result.verdict === 'Valid'
                    ? 'text-[#00ff88]'
                    : result.verdict === 'Warning'
                      ? 'text-[#ffaa00]'
                      : 'text-red-400'
                }`}
              >
                {result.verdict}
              </div>
              <div className="text-[10px] text-[#94a3b8] mt-1">{result.domain}</div>
            </HudCard>
            <HudCard accent={result.lookupExceeded ? 'red' : 'cyan'} className="p-4">
              <div className="text-[10px] text-[#64748b]">DNS Lookups (Top-Level)</div>
              <div className={`text-xl font-bold tabular-nums mt-1 ${result.lookupExceeded ? 'text-red-400' : 'text-[#00f0ff]'}`}>
                {result.lookupCount} / 10
              </div>
              <div className="text-[10px] text-[#94a3b8] mt-1">
                {result.lookupExceeded ? 'Exceeds RFC 7208 limit' : 'Within RFC 7208 limit'}
              </div>
            </HudCard>
            <HudCard accent="violet" className="p-4">
              <div className="text-[10px] text-[#64748b]">TXT Records Found</div>
              <div className="text-xl font-bold tabular-nums text-violet-300 mt-1">{result.allTxtRecords.length}</div>
              <div className="text-[10px] text-[#94a3b8] mt-1 truncate">{result.checkedAt}</div>
            </HudCard>
          </div>

          <HudCard accent="emerald" className="p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">Raw SPF Record</h3>
              {result.spfRecord && <CopyButton value={result.spfRecord} label="Copy SPF" compact />}
            </div>
            {result.spfRecord ? (
              <pre className="p-3.5 rounded-lg bg-black/25 border border-white/15 text-[11px] text-[#00ff88] overflow-x-auto whitespace-pre-wrap break-all">
                {result.spfRecord}
              </pre>
            ) : (
              <p className="text-xs text-red-400">No v=spf1 record published on {result.domain}.</p>
            )}
            {result.lookupExceeded && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-[#140507] border border-red-500/40 text-[11px] text-red-300">
                <AlertTriangle size={14} className="shrink-0 mt-0.5" />
                <span>
                  This SPF record already triggers {result.lookupCount} top-level DNS lookups (RFC 7208 allows 10 max across nested includes). Receivers may return PermError.
                </span>
              </div>
            )}
          </HudCard>

          {result.mechanisms.length > 0 && (
            <HudCard accent="cyan" className="p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-cyan-300">Mechanism Breakdown</h3>
                <div className="flex items-center gap-2 text-[9.5px] text-[#94a3b8]">
                  <span className="text-[#00ff88]">+ Pass</span>
                  <span className="text-red-400">- Fail</span>
                  <span className="text-[#ffaa00]">~ SoftFail</span>
                  <span className="text-[#00f0ff]">? Neutral</span>
                </div>
              </div>
              <div className="divide-y divide-white/10">
                {result.mechanisms.map((m, idx) => (
                  <div key={`${m.raw}-${idx}`} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className={`px-2 py-0.5 rounded border text-[10px] font-bold shrink-0 ${qualifierBadge(m.qualifier)}`}>
                        {m.qualifier} {m.label}
                      </span>
                      <code className="text-[11px] text-[#e2e8f0] break-all">{m.raw}</code>
                    </div>
                    <div className="text-[10px] text-[#94a3b8] sm:text-right">
                      {m.description}
                      {m.countsLookup && <span className="ml-2 text-[#00f0ff]">[DNS lookup]</span>}
                    </div>
                  </div>
                ))}
              </div>
            </HudCard>
          )}

          <HudCard accent="violet" className="p-5 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-purple-300">
              All Published TXT Records ({result.allTxtRecords.length})
            </h3>
            {result.allTxtRecords.length === 0 ? (
              <p className="text-xs text-[#64748b]">No TXT records returned for this domain.</p>
            ) : (
              <div className="space-y-2">
                {result.allTxtRecords.map((txt, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg bg-black/25 border border-white/10"
                  >
                    <code className="text-[10.5px] text-[#cbd5e1] break-all">{txt}</code>
                    <CopyButton value={txt} label="Copy" compact />
                  </div>
                ))}
              </div>
            )}
          </HudCard>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Port Scanner (/tools/port-scanner)
// ─────────────────────────────────────────────────────────────────────────────
interface ScannedPort {
  port: number;
  service: string;
  state: 'open' | 'closed' | 'filtered';
  banner?: string;
}

interface PortScanResult {
  host: string;
  portsScanned: number;
  openCount: number;
  closedCount: number;
  filteredCount: number;
  durationMs: number;
  ports: ScannedPort[];
  mode: 'live';
}

const PORT_PRESETS: Record<string, { label: string; value: string }> = {
  common: { label: 'Common', value: '21,22,25,53,80,110,143,443,587,993,3306,5432,8080' },
  web: { label: 'Web', value: '80,443,8080,8443' },
  standard: { label: '1–1024', value: '1-1024' },
  custom: { label: 'Custom', value: '22,80,443,3000,8080' },
};

function parseCustomPorts(raw: string): number[] {
  const result = new Set<number>();
  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const rangeMatch = trimmed.match(/^(\d{1,5})-(\d{1,5})$/);
    if (rangeMatch) {
      const start = Math.max(1, Math.min(65535, Number(rangeMatch[1])));
      const end = Math.max(start, Math.min(65535, Number(rangeMatch[2])));
      const step = end - start > 30 ? Math.ceil((end - start) / 24) : 1;
      for (let p = start; p <= end && result.size < 40; p += step) result.add(p);
    } else if (/^\d{1,5}$/.test(trimmed)) {
      const num = Number(trimmed);
      if (num >= 1 && num <= 65535) result.add(num);
    }
  }
  return Array.from(result).sort((a, b) => a - b);
}

export const PortScannerTool: React.FC = () => {
  const [host, setHost] = useState('cloudflare.com');
  const [preset, setPreset] = useState<string>('common');
  const [customPorts, setCustomPorts] = useState(PORT_PRESETS.common.value);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [showClosed, setShowClosed] = useState(false);
  const [result, setResult] = useState<PortScanResult | null>(null);

  const runScan = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = sanitizeTargetHost(host);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid hostname or IP address.');
      return;
    }
    const parsedPorts = parseCustomPorts(customPorts);
    if (parsedPorts.length === 0) {
      setError('Provide at least one valid TCP port (1–65535).');
      return;
    }
    setError('');
    setApiError(null);
    setHost(cleaned);
    setLoading(true);
    const resp = await apiPost<PortScanResult>('/api/tools/port-scanner', {
      host: cleaned,
      ports: parsedPorts,
    });
    if (!resp.ok) {
      setResult(null);
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  };

  const openPorts = useMemo(() => (result ? result.ports.filter((p) => p.state === 'open') : []), [result]);
  const nonOpenPorts = useMemo(() => (result ? result.ports.filter((p) => p.state !== 'open') : []), [result]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Port reachability probe temporarily unavailable'
            : result
              ? 'Live edge service & port reachability active'
              : 'Live HTTP/HTTPS, DNS & MX port reachability scanner ready'
        }
        detail="Mickey Edge Probe"
      />

      <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-[#120c02]/70 border border-[#ffaa00]/35 text-[10.5px] text-[#fde68a]">
        <Lock size={14} className="shrink-0 mt-0.5 text-[#ffaa00]" />
        <span>
          Authorized Use Only: Run port scans strictly against hosts and networks you own or have explicit written permission to test.
        </span>
      </div>

      <HudCard accent="amber" className="p-5 space-y-4">
        <form onSubmit={runScan} className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              type="text"
              value={host}
              onChange={(e) => setHost(e.target.value)}
              placeholder="Hostname or IP (e.g., example.com)"
              className="md:col-span-2 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/50 text-[#ffaa00] text-[11px] font-bold uppercase tracking-wider hover:border-[#ffaa00] hover:shadow-[0_0_16px_rgba(255,170,0,0.2)] transition-all disabled:opacity-50 whitespace-nowrap"
            >
              {loading ? <Loader2 size={14} className="animate-spin" /> : <Radar size={14} />}
              {loading ? 'Scanning...' : 'Start Port Scan'}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {Object.entries(PORT_PRESETS).map(([key, item]) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setPreset(key);
                  setCustomPorts(item.value);
                }}
                className={`px-3 py-1.5 rounded-md text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                  preset === key
                    ? 'bg-[#120c02] border-[#ffaa00]/55 text-[#ffaa00]'
                    : 'bg-black/25 border-white/15 text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                {item.label}
              </button>
            ))}
            <input
              type="text"
              value={customPorts}
              onChange={(e) => {
                setPreset('custom');
                setCustomPorts(e.target.value);
              }}
              aria-label="Port list or range"
              className="flex-1 min-w-[180px] bg-black/25 border border-white/15 rounded-lg px-3 py-1.5 text-[11px] text-[#cbd5e1] focus:border-[#ffaa00]/55 focus:outline-none"
              placeholder="e.g., 22,80,443 or 8000-8020"
            />
          </div>
          {error && <p className="text-[11px] text-red-400">{error}</p>}
        </form>
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/port-scanner"
          loading={loading}
          onRetry={() => runScan()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="amber" className="p-8 text-center space-y-3">
          <Radar size={28} className="mx-auto text-[#ffaa00]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Click Start Port Scan to run live HTTP/HTTPS, DNS, and MX reachability checks against authorized hosts.
          </p>
        </HudCard>
      )}

      {result && (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Ports Checked', value: result.portsScanned, color: 'text-[#00f0ff]' },
              { label: 'Open Ports', value: result.openCount, color: 'text-[#00ff88]' },
              { label: 'Closed / Filtered', value: result.closedCount + result.filteredCount, color: 'text-[#ffaa00]' },
              { label: 'Duration', value: `${result.durationMs} ms`, color: 'text-violet-300' },
            ].map((kpi) => (
              <HudCard key={kpi.label} accent="cyan" className="p-4">
                <div className="text-[10px] text-[#64748b]">{kpi.label}</div>
                <div className={`text-2xl font-bold tabular-nums mt-1 ${kpi.color}`}>{kpi.value}</div>
              </HudCard>
            ))}
          </div>

          <HudCard accent="emerald" className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#00ff88]">
                Open Ports ({openPorts.length})
              </h3>
              <DownloadButton
                filename={`port-scan-${result.host}.json`}
                content={JSON.stringify(result, null, 2)}
                mime="application/json"
                label="Export JSON"
              />
            </div>
            {openPorts.length === 0 ? (
              <p className="text-xs text-[#94a3b8]">No open ports detected in the selected range.</p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {openPorts.map((p) => (
                  <div
                    key={p.port}
                    className="rounded-lg p-3.5 bg-[#03120c]/85 border border-[#00ff88]/40 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-[#00ff88] tabular-nums">TCP/{p.port}</span>
                      <span className="text-[10px] font-bold text-[#00ff88]">OPEN</span>
                    </div>
                    <div className="text-[11px] text-[#e2e8f0] font-semibold">{p.service}</div>
                    {p.banner && <div className="text-[10px] text-[#94a3b8] truncate">{p.banner}</div>}
                  </div>
                ))}
              </div>
            )}
          </HudCard>

          <HudCard accent="amber" className="p-5 space-y-3">
            <button
              type="button"
              onClick={() => setShowClosed((v) => !v)}
              className="w-full flex items-center justify-between text-left"
            >
              <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#cbd5e1]">
                Closed & Filtered Ports ({nonOpenPorts.length})
              </span>
              {showClosed ? <ChevronUp size={15} className="text-[#94a3b8]" /> : <ChevronDown size={15} className="text-[#94a3b8]" />}
            </button>
            {showClosed && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2 pt-2">
                {nonOpenPorts.map((p) => (
                  <div
                    key={p.port}
                    className="px-3 py-2 rounded-lg bg-black/25 border border-white/10 text-[10.5px]"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="font-bold text-[#e2e8f0] tabular-nums">{p.port}</span>
                      <span className={p.state === 'filtered' ? 'text-[#ffaa00]' : 'text-[#64748b]'}>{p.state}</span>
                    </div>
                    <div className="text-[9.5px] text-[#64748b] truncate">{p.service}</div>
                  </div>
                ))}
              </div>
            )}
          </HudCard>
        </>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. IP Blacklist Checker (/tools/ip-blacklist) — Live AbuseIPDB response shape
// ─────────────────────────────────────────────────────────────────────────────
interface AbuseIpDbResult {
  ip: string;
  abuseConfidenceScore: number;
  totalReports: number;
  isWhitelisted: boolean;
  countryCode: string | null;
  isp: string | null;
  lastReportedAt: string | null;
  abuseIpDbConfigured?: boolean;
  abuseIpDbNote?: string | null;
  dnsblChecks?: Array<{ provider: string; zone: string; listed: boolean; returnCode: string | null }>;
  indexedPorts?: number[];
  indexedVulns?: string[];
  mode: 'live';
}

export const IpBlacklistTool: React.FC = () => {
  const [ip, setIp] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<AbuseIpDbResult | null>(null);
  const [history, setHistory] = useState<string[]>(['1.1.1.1', '8.8.8.8']);

  const runCheck = useCallback(async (raw?: string) => {
    const cleaned = (raw ?? ip).trim();
    if (!isValidIp(cleaned)) {
      setError('Enter a valid public IPv4 or IPv6 address.');
      return;
    }
    setError('');
    setApiError(null);
    setIp(cleaned);
    setLoading(true);
    const resp = await apiPost<AbuseIpDbResult>('/api/tools/ip-blacklist', { ip: cleaned });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setHistory((prev) => [cleaned, ...prev.filter((v) => v !== cleaned)].slice(0, 8));
    setLoading(false);
  }, [ip]);

  const jsonExport = result ? JSON.stringify(result, null, 2) : '';
  const isFlagged = Boolean(result && result.abuseConfidenceScore >= 25);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'IP reputation check is temporarily unavailable'
            : 'Live IP reputation check'
        }
        detail="Security Tool"
      />

      <HudCard accent="amber" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCheck();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={ip}
            onChange={(e) => setIp(e.target.value)}
            placeholder="Enter public IP address (e.g., 1.1.1.1 or 8.8.8.8)"
            className="flex-1 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/50 text-[#ffaa00] text-[11px] font-bold uppercase tracking-wider hover:border-[#ffaa00] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldBan size={14} />}
            {loading ? 'Checking...' : 'Check Reputation'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Samples & History:</span>
          {history.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runCheck(sample)}
              className="px-2.5 py-1 rounded-md bg-black/25 border border-white/15 text-[#94a3b8] hover:text-[#ffaa00] hover:border-[#ffaa00]/45 transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/ip-blacklist"
          loading={loading}
          onRetry={() => runCheck()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="amber" className="p-8 text-center space-y-3">
          <ShieldBan size={28} className="mx-auto text-[#ffaa00]/70" />
          <p className="text-xs text-[#cbd5e1]">Enter a public IP address above to query live IP reputation and abuse reports.</p>
        </HudCard>
      )}

      {result && (
        <div className="space-y-4">
          <div
            className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border ${
              !isFlagged
                ? 'bg-[#03120c]/85 border-[#00ff88]/45 text-[#00ff88]'
                : 'bg-[#140507]/85 border-red-500/45 text-red-400'
            }`}
          >
            <div className="flex items-center gap-3">
              {!isFlagged ? <ShieldCheck size={22} /> : <AlertTriangle size={22} />}
              <div>
                <div className="text-xs font-bold uppercase tracking-wider">
                  {result.isWhitelisted
                    ? 'Reputation Verdict: Whitelisted'
                    : isFlagged
                      ? `Elevated Abuse Risk (${result.abuseConfidenceScore}%)`
                      : 'Reputation Verdict: Low Risk / Clean'}
                </div>
                <div className="text-[10px] text-[#cbd5e1] mt-0.5">
                  {result.ip} · {result.totalReports} report{result.totalReports === 1 ? '' : 's'} (last 90 days)
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CopyButton value={jsonExport} label="Copy JSON" compact />
              <DownloadButton filename={`abuseipdb-${result.ip}.json`} content={jsonExport} mime="application/json" label="Export" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-stretch">
            <HudCard accent={isFlagged ? 'red' : 'emerald'} className="p-6 flex flex-col items-center justify-center">
              <RadialGauge
                value={result.abuseConfidenceScore}
                max={100}
                label="Abuse Confidence"
                unit="%"
                sublabel={result.isWhitelisted ? 'Whitelisted' : isFlagged ? 'Flagged' : 'Clean'}
                colorHex={isFlagged ? '#f87171' : '#00ff88'}
              />
            </HudCard>

            <HudCard accent="amber" className="lg:col-span-2 p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#ffaa00]">Live IP Reputation Dossier</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
                <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                  <span className="block text-[9.5px] text-[#64748b]">Total Reports (90d)</span>
                  <span className="text-lg font-bold tabular-nums text-[#e2e8f0]">{result.totalReports}</span>
                </div>
                <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                  <span className="block text-[9.5px] text-[#64748b]">Whitelist Status</span>
                  <span className={`text-lg font-bold ${result.isWhitelisted ? 'text-[#00ff88]' : 'text-[#94a3b8]'}`}>
                    {result.isWhitelisted ? 'YES' : 'NO'}
                  </span>
                </div>
                <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                  <span className="block text-[9.5px] text-[#64748b]">ISP / Network</span>
                  <span className="text-[#e2e8f0] font-semibold">{result.isp || 'Unknown'}</span>
                </div>
                <div className="p-3 rounded-lg bg-black/25 border border-white/10">
                  <span className="block text-[9.5px] text-[#64748b]">Country Code</span>
                  <span className="text-[#00f0ff] font-bold">{result.countryCode || '—'}</span>
                </div>
              </div>
              <div className="text-[10.5px] text-[#94a3b8] pt-2 border-t border-white/10">
                Last Reported: <span className="text-[#cbd5e1] tabular-nums">{result.lastReportedAt || 'No reports on record'}</span>
              </div>
              {result.abuseIpDbNote && (
                <div className="text-[10px] text-amber-300">{result.abuseIpDbNote}</div>
              )}
            </HudCard>
          </div>

          {result.dnsblChecks && result.dnsblChecks.length > 0 && (
            <HudCard accent="cyan" className="p-4 space-y-2.5">
              <h3 className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-cyan-300">
                Live Reverse-IP DNSBL Checks ({result.dnsblChecks.length})
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                {result.dnsblChecks.map((b) => (
                  <div key={b.zone} className="px-3 py-2 rounded-lg bg-black/25 border border-white/10 flex items-center justify-between gap-2 text-[10.5px]">
                    <span className="text-[#cbd5e1] truncate">{b.provider}</span>
                    <span className={b.listed ? 'text-red-400 font-bold' : 'text-[#00ff88] font-bold'}>
                      {b.listed ? `LISTED (${b.returnCode})` : 'CLEAN'}
                    </span>
                  </div>
                ))}
              </div>
            </HudCard>
          )}
        </div>
      )}
    </div>
  );
};
