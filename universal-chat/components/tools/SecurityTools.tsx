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
  Info,
  MailCheck,
  Radar,
  CheckCircle2,
  XCircle,
  Lock,
} from 'lucide-react';
import {
  sanitizeTargetHost,
  isValidHostOrIp,
  isValidDomain,
  isValidIp,
  hashString,
  safeApiPost,
} from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, RadialGauge } from './toolComponents';

// ─────────────────────────────────────────────────────────────────────────────
// 1. Threat Intelligence (/tools/threat-intelligence)
// ─────────────────────────────────────────────────────────────────────────────
interface ThreatScanResult {
  target: string;
  targetType: 'Domain' | 'IP';
  riskScore: number;
  severity: 'Clean' | 'Low' | 'Moderate' | 'High' | 'Critical';
  reputation: string;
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
  mode: 'live' | 'preview';
}

function buildThreatFallback(target: string): ThreatScanResult {
  const isIp = isValidIp(target);
  const h = hashString(target);
  const knownClean = ['google.com', 'cloudflare.com', 'github.com', '8.8.8.8', '1.1.1.1'].includes(target);
  const looksSuspicious = /(phish|malware|evil|botnet|spam|test-bad|185\.220\.)/i.test(target);
  const riskScore = knownClean ? (h % 6) + 2 : looksSuspicious ? 76 + (h % 21) : 12 + (h % 48);
  const severity: ThreatScanResult['severity'] =
    riskScore >= 80 ? 'Critical' : riskScore >= 60 ? 'High' : riskScore >= 35 ? 'Moderate' : riskScore >= 15 ? 'Low' : 'Clean';
  const phishing = riskScore >= 65 || (looksSuspicious && h % 2 === 0);
  const malware = riskScore >= 72;
  const spam = riskScore >= 50 && h % 3 !== 0;
  const suspicious = riskScore >= 38;
  const threatTypes: string[] = [];
  if (phishing) threatTypes.push('Credential Phishing');
  if (malware) threatTypes.push('Payload Dropper');
  if (spam) threatTypes.push('Bulk Spam Relay');
  if (suspicious) threatTypes.push('Anomalous DNS Churn');
  if (riskScore >= 80) threatTypes.push('Botnet C2 Beacon');
  if (threatTypes.length === 0) threatTypes.push('No Active Threats');
  const enginesFlagged = knownClean ? 0 : Math.min(72, Math.round((riskScore / 100) * 38));

  return {
    target,
    targetType: isIp ? 'IP' : 'Domain',
    riskScore,
    severity,
    reputation: knownClean
      ? 'Trusted infrastructure — verified clean across reputation feeds.'
      : riskScore >= 60
        ? 'High-risk artifact — block outbound traffic and isolate affected hosts.'
        : riskScore >= 35
          ? 'Elevated exposure — verify ownership and monitor DNS/HTTP behavior.'
          : 'Low baseline risk — no confirmed malicious signatures observed.',
    indicators: {
      phishing: {
        detected: phishing,
        confidence: phishing ? 84 + (h % 14) : 4 + (h % 9),
        detail: phishing ? 'Matches deceptive login template heuristics.' : 'No spoofed login fingerprints matched.',
      },
      malware: {
        detected: malware,
        confidence: malware ? 79 + (h % 18) : 2 + (h % 7),
        detail: malware ? 'Associated with flagged binary distribution paths.' : 'Zero malicious payloads indexed.',
      },
      spam: {
        detected: spam,
        confidence: spam ? 62 + (h % 25) : 6 + (h % 12),
        detail: spam ? 'Observed in unsolicited SMTP relay telemetry.' : 'Clean outbound mail reputation.',
      },
      suspicious: {
        detected: suspicious,
        confidence: suspicious ? 54 + (h % 31) : 8 + (h % 14),
        detail: suspicious ? 'Rapid TTL or hosting ASN rotation detected.' : 'Stable DNS & ASN history.',
      },
    },
    threatTypes,
    enginesFlagged,
    enginesTotal: 72,
    lastSeen: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    mode: 'preview',
  };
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
  const [result, setResult] = useState<ThreatScanResult>(() => buildThreatFallback('cloudflare.com'));
  const [history, setHistory] = useState<ThreatScanResult[]>(() => [buildThreatFallback('cloudflare.com')]);

  const runScan = useCallback(async (rawTarget?: string) => {
    const cleaned = sanitizeTargetHost(rawTarget ?? input);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid domain (e.g., cloudflare.com) or IPv4/IPv6 address.');
      return;
    }
    setError('');
    setInput(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<ThreatScanResult>('/api/tools/threat-intelligence', { target: cleaned });
    const resolved = apiData && typeof apiData.riskScore === 'number' ? apiData : buildThreatFallback(cleaned);
    setResult(resolved);
    setHistory((prev) => [resolved, ...prev.filter((item) => item.target !== resolved.target)].slice(0, 8));
    setLoading(false);
  }, [input]);

  const sev = SEVERITY_STYLES[result.severity];
  const exportPayload = JSON.stringify(result, null, 2);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live threat intelligence feed active'
            : 'Preview telemetry — connect VIRUSTOTAL_API_KEY or ABUSEIPDB_API_KEY on server for live feeds'
        }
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
              placeholder="Enter domain or IP (e.g., github.com, 185.220.101.1)"
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-red-400/60 focus:outline-none"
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
          {['cloudflare.com', 'github.com', '8.8.8.8', '185.220.101.1', 'phish-login-test.example'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runScan(preset)}
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors"
            >
              {preset}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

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
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#e2e8f0] truncate">{result.target}</h3>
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
                  quad.detected ? 'bg-[#140507]/85 border-red-500/40' : 'bg-[#020408]/90 border-slate-800/80'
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

          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-800/75 text-[10px]">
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

      <HudCard accent="violet" className="p-4 space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-[11px] font-bold text-[#e2e8f0]">
            <Clock size={13} className="text-violet-300" />
            Scan History ({history.length})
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
                }}
                className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/85 hover:border-violet-400/50 text-left transition-colors"
              >
                <span className="text-[10.5px] text-[#e2e8f0] truncate">{item.target}</span>
                <span className={`text-[10px] font-bold tabular-nums shrink-0 ${st.text}`}>{item.riskScore}</span>
              </button>
            );
          })}
        </div>
      </HudCard>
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
    setError('');
    setDomain(cleaned);
    setLoading(true);
    try {
      const endpoint = `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(cleaned)}&type=TXT`;
      const res = await fetch(endpoint, { headers: { Accept: 'application/dns-json' } });
      if (!res.ok) throw new Error(`DNS query returned status ${res.status}`);
      const data = (await res.json()) as {
        Answer?: Array<{ type: number; data: string }>;
      };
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
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none"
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
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45 transition-colors"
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
              <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">Raw SPF Record</h3>
              {result.spfRecord && <CopyButton value={result.spfRecord} label="Copy SPF" compact />}
            </div>
            {result.spfRecord ? (
              <pre className="p-3.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[11px] text-[#00ff88] overflow-x-auto whitespace-pre-wrap break-all">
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
                <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">Mechanism Breakdown</h3>
                <div className="flex items-center gap-2 text-[9.5px] text-[#94a3b8]">
                  <span className="text-[#00ff88]">+ Pass</span>
                  <span className="text-red-400">- Fail</span>
                  <span className="text-[#ffaa00]">~ SoftFail</span>
                  <span className="text-[#00f0ff]">? Neutral</span>
                </div>
              </div>
              <div className="divide-y divide-slate-800/80">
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
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
              All Published TXT Records ({result.allTxtRecords.length})
            </h3>
            {result.allTxtRecords.length === 0 ? (
              <p className="text-xs text-[#64748b]">No TXT records returned for this domain.</p>
            ) : (
              <div className="space-y-2">
                {result.allTxtRecords.map((txt, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3 rounded-lg bg-[#020408] border border-slate-800/85"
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
  mode: 'live' | 'preview';
}

const PORT_SERVICES: Record<number, string> = {
  21: 'FTP',
  22: 'SSH',
  23: 'Telnet',
  25: 'SMTP',
  53: 'DNS',
  80: 'HTTP',
  110: 'POP3',
  143: 'IMAP',
  443: 'HTTPS',
  465: 'SMTPS',
  587: 'SMTP Submission',
  993: 'IMAPS',
  995: 'POP3S',
  3306: 'MySQL',
  5432: 'PostgreSQL',
  6379: 'Redis',
  8080: 'HTTP-Alt',
  8443: 'HTTPS-Alt',
};

const PORT_PRESETS: Record<string, { label: string; value: string; ports: number[] }> = {
  common: { label: 'Common', value: '21,22,25,53,80,110,143,443,587,993,3306,5432,8080', ports: [21, 22, 25, 53, 80, 110, 143, 443, 587, 993, 3306, 5432, 8080] },
  web: { label: 'Web', value: '80,443,8080,8443', ports: [80, 443, 8080, 8443] },
  standard: { label: '1–1024', value: '1-1024', ports: [21, 22, 23, 25, 53, 80, 110, 143, 443, 465, 587, 993, 995] },
  custom: { label: 'Custom', value: '22,80,443,3000,8080', ports: [22, 80, 443, 3000, 8080] },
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

function buildPortScanFallback(host: string, ports: number[]): PortScanResult {
  const h = hashString(host);
  const scanned: ScannedPort[] = ports.map((port) => {
    const open =
      port === 443 ||
      port === 80 ||
      (port === 22 && h % 2 === 0) ||
      (port === 53 && (host.includes('dns') || host === '1.1.1.1' || host === '8.8.8.8')) ||
      (port === 8443 && h % 3 === 0);
    const filtered = !open && (port === 25 || port === 3306 || port === 5432 || port === 6379 || port === 23);
    return {
      port,
      service: PORT_SERVICES[port] || 'TCP Service',
      state: open ? 'open' : filtered ? 'filtered' : 'closed',
      banner: open
        ? port === 443
          ? 'TLS 1.3 · HTTP/2'
          : port === 80
            ? 'HTTP/1.1 301'
            : port === 22
              ? 'OpenSSH_9.6p1'
              : 'Responding'
        : undefined,
    };
  });
  return {
    host,
    portsScanned: scanned.length,
    openCount: scanned.filter((p) => p.state === 'open').length,
    closedCount: scanned.filter((p) => p.state === 'closed').length,
    filteredCount: scanned.filter((p) => p.state === 'filtered').length,
    durationMs: 420 + (h % 680),
    ports: scanned,
    mode: 'preview',
  };
}

export const PortScannerTool: React.FC = () => {
  const [host, setHost] = useState('cloudflare.com');
  const [preset, setPreset] = useState<string>('common');
  const [customPorts, setCustomPorts] = useState(PORT_PRESETS.common.value);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showClosed, setShowClosed] = useState(false);
  const [result, setResult] = useState<PortScanResult>(() =>
    buildPortScanFallback('cloudflare.com', PORT_PRESETS.common.ports)
  );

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
    setHost(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<PortScanResult>('/api/tools/port-scanner', {
      host: cleaned,
      ports: parsedPorts,
    });
    const resolved = apiData && Array.isArray(apiData.ports) ? apiData : buildPortScanFallback(cleaned, parsedPorts);
    setResult(resolved);
    setLoading(false);
  };

  const openPorts = useMemo(() => result.ports.filter((p) => p.state === 'open'), [result]);
  const nonOpenPorts = useMemo(() => result.ports.filter((p) => p.state !== 'open'), [result]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live authorized TCP probe active'
            : 'Preview port map — wire a dedicated scanner worker to /api/tools/port-scanner for live TCP checks'
        }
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
              className="md:col-span-2 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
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
                    : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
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
              className="flex-1 min-w-[180px] bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-1.5 text-[11px] text-[#cbd5e1] focus:border-[#ffaa00]/55 focus:outline-none"
              placeholder="e.g., 22,80,443 or 8000-8020"
            />
          </div>
          {error && <p className="text-[11px] text-red-400">{error}</p>}
        </form>
      </HudCard>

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
                className="px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/85 text-[10.5px]"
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
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. IP Blacklist Checker (/tools/ip-blacklist)
// ─────────────────────────────────────────────────────────────────────────────
interface BlacklistEntry {
  provider: string;
  zone: string;
  status: 'clean' | 'listed';
  category: string;
  latencyMs: number;
  reason?: string;
}

interface BlacklistResult {
  ip: string;
  totalChecked: number;
  cleanCount: number;
  listedCount: number;
  entries: BlacklistEntry[];
  checkedAt: string;
  mode: 'live' | 'preview';
}

const DNSBL_LISTS = [
  { provider: 'Spamhaus ZEN', zone: 'zen.spamhaus.org', category: 'Spam & Botnet' },
  { provider: 'Barracuda Central', zone: 'b.barracudacentral.org', category: 'Email Reputation' },
  { provider: 'SpamCop BL', zone: 'bl.spamcop.net', category: 'Spam Traps' },
  { provider: 'SORBS DNSBL', zone: 'dnsbl.sorbs.net', category: 'Open Relay' },
  { provider: 'UCEPROTECT L1', zone: 'dnsbl-1.uceprotect.net', category: 'Abuse Network' },
  { provider: 'Abuseat CBL', zone: 'cbl.abuseat.org', category: 'Compromised Host' },
  { provider: 'DroneBL', zone: 'dnsbl.dronebl.org', category: 'IRC / DDoS Drones' },
  { provider: 'PSBL', zone: 'psbl.surriel.com', category: 'Passive Spam' },
  { provider: 'Mailspike BL', zone: 'bl.mailspike.net', category: 'Bulk Mail' },
  { provider: '0Spam', zone: 'bl.0spam.org', category: 'Zero-Tolerance Spam' },
];

function buildBlacklistFallback(ip: string): BlacklistResult {
  const h = hashString(ip);
  const isCleanKnown = ip === '8.8.8.8' || ip === '1.1.1.1' || ip === '9.9.9.9';
  const isRiskyKnown = ip.startsWith('185.220.') || ip.startsWith('45.155.');
  const entries: BlacklistEntry[] = DNSBL_LISTS.map((list, idx) => {
    const listed = isCleanKnown
      ? false
      : isRiskyKnown
        ? (h + idx) % 3 === 0 || idx === 0 || idx === 6
        : (h + idx) % 11 === 0 && h % 2 === 0;
    return {
      ...list,
      status: listed ? 'listed' : 'clean',
      latencyMs: 28 + ((h + idx * 17) % 94),
      reason: listed ? `Listed under ${list.category} policy (code 127.0.0.${2 + (idx % 6)})` : undefined,
    };
  });
  return {
    ip,
    totalChecked: entries.length,
    cleanCount: entries.filter((e) => e.status === 'clean').length,
    listedCount: entries.filter((e) => e.status === 'listed').length,
    entries,
    checkedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    mode: 'preview',
  };
}

export const IpBlacklistTool: React.FC = () => {
  const [ip, setIp] = useState('1.1.1.1');
  const [filter, setFilter] = useState<'all' | 'listed' | 'clean'>('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showGuide, setShowGuide] = useState(false);
  const [result, setResult] = useState<BlacklistResult>(() => buildBlacklistFallback('1.1.1.1'));
  const [history, setHistory] = useState<string[]>(['1.1.1.1', '8.8.8.8', '185.220.101.1']);

  const runCheck = useCallback(async (raw?: string) => {
    const cleaned = (raw ?? ip).trim();
    if (!isValidIp(cleaned)) {
      setError('Enter a valid IPv4 or IPv6 address.');
      return;
    }
    setError('');
    setIp(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<BlacklistResult>('/api/tools/ip-blacklist', { ip: cleaned });
    const resolved = apiData && Array.isArray(apiData.entries) ? apiData : buildBlacklistFallback(cleaned);
    setResult(resolved);
    setHistory((prev) => [cleaned, ...prev.filter((v) => v !== cleaned)].slice(0, 8));
    setLoading(false);
  }, [ip]);

  const filtered = useMemo(() => {
    if (filter === 'all') return result.entries;
    return result.entries.filter((e) => e.status === filter);
  }, [result.entries, filter]);

  const txtReport = useMemo(() => {
    const lines = [
      `My Mickey AI — DNSBL Blacklist Report`,
      `Target IP: ${result.ip}`,
      `Checked At: ${result.checkedAt}`,
      `Summary: ${result.listedCount} Listed / ${result.cleanCount} Clean (${result.totalChecked} Total)`,
      `----------------------------------------`,
      ...result.entries.map((e) => `[${e.status.toUpperCase()}] ${e.provider} (${e.zone}) - ${e.latencyMs}ms${e.reason ? ` :: ${e.reason}` : ''}`),
    ];
    return lines.join('\n');
  }, [result]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live DNSBL reputation lookup active'
            : 'Preview DNSBL results — connect ABUSEIPDB_API_KEY or DNS resolver on server for live blacklist checks'
        }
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
            placeholder="Enter IP address (e.g., 1.1.1.1 or 185.220.101.1)"
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/50 text-[#ffaa00] text-[11px] font-bold uppercase tracking-wider hover:border-[#ffaa00] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldBan size={14} />}
            {loading ? 'Checking...' : 'Check Blacklists'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Samples & History:</span>
          {history.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => runCheck(sample)}
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#ffaa00] hover:border-[#ffaa00]/45 transition-colors"
            >
              {sample}
            </button>
          ))}
        </div>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      <div
        className={`flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border ${
          result.listedCount === 0
            ? 'bg-[#03120c]/85 border-[#00ff88]/45 text-[#00ff88]'
            : 'bg-[#140507]/85 border-red-500/45 text-red-400'
        }`}
      >
        <div className="flex items-center gap-3">
          {result.listedCount === 0 ? <ShieldCheck size={22} /> : <AlertTriangle size={22} />}
          <div>
            <div className="text-xs font-bold uppercase tracking-wider">
              {result.listedCount === 0 ? 'Reputation Verdict: Clean' : `Alert: Listed on ${result.listedCount} Blocklist${result.listedCount === 1 ? '' : 's'}`}
            </div>
            <div className="text-[10px] text-[#cbd5e1] mt-0.5">
              {result.ip} · Checked {result.totalChecked} DNSBL feeds at {result.checkedAt}
            </div>
          </div>
        </div>
        <DownloadButton filename={`dnsbl-${result.ip}.txt`} content={txtReport} label="Export .txt" />
      </div>

      <div className="grid grid-cols-3 gap-3">
        <HudCard accent="cyan" className="p-4">
          <div className="text-[10px] text-[#64748b]">Total Checked</div>
          <div className="text-2xl font-bold tabular-nums text-[#00f0ff] mt-1">{result.totalChecked}</div>
        </HudCard>
        <HudCard accent="emerald" className="p-4">
          <div className="text-[10px] text-[#64748b]">Clean</div>
          <div className="text-2xl font-bold tabular-nums text-[#00ff88] mt-1">{result.cleanCount}</div>
        </HudCard>
        <HudCard accent="red" className="p-4">
          <div className="text-[10px] text-[#64748b]">Listed</div>
          <div className="text-2xl font-bold tabular-nums text-red-400 mt-1">{result.listedCount}</div>
        </HudCard>
      </div>

      <HudCard accent="amber" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex p-1 rounded-lg bg-[#020408] border border-slate-800/90 gap-1">
            {([
              { id: 'all', label: `All (${result.totalChecked})` },
              { id: 'listed', label: `Listed (${result.listedCount})` },
              { id: 'clean', label: `Clean (${result.cleanCount})` },
            ] as const).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`px-3 py-1.5 rounded-md text-[10px] font-bold transition-colors ${
                  filter === tab.id ? 'bg-[#120c02] text-[#ffaa00] border border-[#ffaa00]/45' : 'text-[#64748b] hover:text-[#e2e8f0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => setShowGuide((v) => !v)}
            className="inline-flex items-center gap-1.5 text-[10px] text-[#00f0ff] hover:underline"
          >
            <Info size={12} />
            {showGuide ? 'Hide DNSBL Guide' : 'DNSBL Guide'}
          </button>
        </div>

        {showGuide && (
          <div className="p-3.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10.5px] text-[#cbd5e1] space-y-1.5 leading-relaxed">
            <p><strong className="text-[#00f0ff]">How DNSBL works:</strong> Mail servers reverse your IP octets and query blocklist zones (e.g., <code className="text-[#00ff88]">1.1.1.1.zen.spamhaus.org</code>). A 127.0.0.x response signals a listing.</p>
            <p><strong className="text-[#ffaa00]">If listed:</strong> Audit outbound SMTP logs for compromised accounts, rotate credentials, publish strict SPF/DKIM/DMARC records, then request delisting directly from the blocklist operator.</p>
          </div>
        )}

        <div className="divide-y divide-slate-800/80">
          {filtered.length === 0 ? (
            <p className="py-6 text-center text-xs text-[#64748b]">No blocklists match the current filter.</p>
          ) : (
            filtered.map((entry) => (
              <div key={entry.zone} className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    {entry.status === 'clean' ? (
                      <CheckCircle2 size={14} className="text-[#00ff88] shrink-0" />
                    ) : (
                      <XCircle size={14} className="text-red-400 shrink-0" />
                    )}
                    <span className="text-xs font-bold text-[#e2e8f0]">{entry.provider}</span>
                    <span className="text-[10px] text-[#64748b] hidden sm:inline">· {entry.category}</span>
                  </div>
                  <div className="text-[10px] text-[#64748b] pl-5 truncate">{entry.reason || entry.zone}</div>
                </div>
                <div className="flex items-center gap-3 pl-5 sm:pl-0 shrink-0 text-[10px] tabular-nums">
                  <span className="text-[#64748b]">{entry.latencyMs} ms</span>
                  <span className={`font-bold uppercase ${entry.status === 'clean' ? 'text-[#00ff88]' : 'text-red-400'}`}>
                    {entry.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </HudCard>
    </div>
  );
};
