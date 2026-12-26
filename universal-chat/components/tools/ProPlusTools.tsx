import React, { useState, useCallback } from 'react';
import {
  Radar,
  ShieldAlert,
  MailSearch,
  TrendingUp,
  Search,
  Loader2,
  Server,
  AlertTriangle,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  Globe,
  DollarSign,
} from 'lucide-react';
import {
  sanitizeTargetHost,
  isValidHostOrIp,
  isValidDomain,
  apiPost,
  type ApiErrorStatus,
} from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, ApiErrorCard } from './toolComponents';

interface ToolFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

// ─────────────────────────────────────────────────────────────────────────────
// 1. Shodan Recon (/tools/shodan)
// ─────────────────────────────────────────────────────────────────────────────
interface ShodanService {
  port: number;
  transport: string;
  product: string;
  version: string;
  banner: string;
}

interface ShodanResult {
  target: string;
  ip: string;
  hostnames: string[];
  os: string;
  org: string;
  isp: string;
  asn: string;
  country: string;
  city: string;
  lastUpdate: string | null;
  ports: number[];
  vulns: string[];
  services: ShodanService[];
}

export const ShodanReconTool: React.FC = () => {
  const [input, setInput] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<ShodanResult | null>(null);

  const runRecon = useCallback(async (rawTarget?: string) => {
    const cleaned = sanitizeTargetHost(rawTarget ?? input);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid domain (e.g., cloudflare.com) or public IPv4/IPv6 address.');
      return;
    }
    setError('');
    setApiError(null);
    setInput(cleaned);
    setLoading(true);
    const resp = await apiPost<ShodanResult>('/api/tools/shodan', { target: cleaned });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [input]);

  const rawJson = result ? JSON.stringify(result, null, 2) : '';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'SHODAN_API_KEY not configured on Cloudflare'
              : 'Shodan reconnaissance feed unavailable'
            : result
              ? 'Live Shodan host telemetry active'
              : 'Live Shodan host reconnaissance endpoint ready'
        }
        detail="/api/tools/shodan"
      />

      <HudCard accent="red" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runRecon();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter domain or public IP (e.g., 1.1.1.1, github.com)"
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-red-400/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#140507] border border-red-500/50 text-red-400 text-[11px] font-bold uppercase tracking-wider hover:border-red-400 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Radar size={14} />}
            {loading ? 'Scanning...' : 'Scan Host'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Presets:</span>
          {['1.1.1.1', '8.8.8.8', 'cloudflare.com'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runRecon(preset)}
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-colors"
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
          endpoint="/api/tools/shodan"
          loading={loading}
          onRetry={() => runRecon()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="red" className="p-8 text-center space-y-3">
          <Radar size={28} className="mx-auto text-red-400/70" />
          <p className="text-xs text-[#cbd5e1]">
            Enter a public IP or domain to inspect exposed ports, service banners, OS clues, and known CVEs via Shodan.
          </p>
        </HudCard>
      )}

      {result && (
        <div className="space-y-4">
          <HudCard accent="cyan" className="p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
              <div>
                <h3 className="text-sm font-bold text-[#e2e8f0]">{result.ip}</h3>
                <p className="text-[10px] text-[#64748b] mt-0.5">
                  {result.org} · {result.city}, {result.country}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <CopyButton value={rawJson} label="Copy JSON" compact />
                <DownloadButton filename={`shodan-${result.ip}.json`} content={rawJson} mime="application/json" label="Export" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
              <div><span className="block text-[9.5px] text-[#64748b]">ISP</span><span className="text-[#e2e8f0]">{result.isp}</span></div>
              <div><span className="block text-[9.5px] text-[#64748b]">ASN</span><span className="text-[#00f0ff] font-bold">{result.asn}</span></div>
              <div><span className="block text-[9.5px] text-[#64748b]">OS Clue</span><span className="text-[#e2e8f0]">{result.os}</span></div>
              <div><span className="block text-[9.5px] text-[#64748b]">Exposed Ports</span><span className="text-[#ffaa00] font-bold tabular-nums">{result.ports.length}</span></div>
            </div>

            {result.hostnames.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                <span className="text-[#64748b]">Hostnames:</span>
                {result.hostnames.map((h) => (
                  <span key={h} className="px-2 py-0.5 rounded bg-[#020408] border border-slate-800 text-[#cbd5e1]">{h}</span>
                ))}
              </div>
            )}

            <div className="space-y-1.5">
              <span className="text-[9.5px] uppercase tracking-wider text-[#64748b]">Open Ports</span>
              <div className="flex flex-wrap gap-1.5">
                {result.ports.length === 0 ? (
                  <span className="text-[11px] text-[#64748b]">None indexed.</span>
                ) : (
                  result.ports.map((p) => (
                    <span key={p} className="px-2.5 py-1 rounded bg-[#031018] border border-[#00f0ff]/40 text-[#00f0ff] text-[10px] font-bold tabular-nums">
                      {p}
                    </span>
                  ))
                )}
              </div>
            </div>
          </HudCard>

          {result.vulns.length > 0 && (
            <HudCard accent="red" className="p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-red-400">
                <AlertTriangle size={14} /> Known CVEs ({result.vulns.length})
              </div>
              <div className="flex flex-wrap gap-1.5">
                {result.vulns.map((cve) => (
                  <span key={cve} className="px-2 py-0.5 rounded bg-[#140507] border border-red-500/45 text-red-300 text-[10px] font-bold tabular-nums">
                    {cve}
                  </span>
                ))}
              </div>
            </HudCard>
          )}

          {result.services.length > 0 && (
            <HudCard accent="violet" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-300">
                <Server size={14} /> Service Banners ({result.services.length})
              </div>
              <div className="space-y-2.5">
                {result.services.map((svc, idx) => (
                  <div key={`${svc.port}-${idx}`} className="rounded-lg bg-[#020408] border border-slate-800/85 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px]">
                      <span className="font-bold text-[#00f0ff] tabular-nums">
                        {svc.port}/{svc.transport.toUpperCase()}
                      </span>
                      <span className="text-[#94a3b8]">
                        {[svc.product, svc.version].filter(Boolean).join(' ') || 'Unidentified Service'}
                      </span>
                    </div>
                    {svc.banner && (
                      <pre className="text-[10px] text-[#94a3b8] whitespace-pre-wrap break-words font-mono max-h-28 overflow-y-auto">
                        {svc.banner}
                      </pre>
                    )}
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

// ─────────────────────────────────────────────────────────────────────────────
// 2. Breach Checker (/tools/breach-check)
// ─────────────────────────────────────────────────────────────────────────────
interface BreachItem {
  name: string;
  title: string;
  domain: string;
  breachDate: string;
  pwnCount: number;
  isVerified: boolean;
  isSensitive: boolean;
  dataClasses: string[];
  description: string;
}

interface BreachCheckResult {
  query: string;
  queryType: 'email' | 'domain';
  breached: boolean;
  breachCount: number;
  breaches: BreachItem[];
  checkedAt: string;
}

export const BreachCheckerTool: React.FC = () => {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<BreachCheckResult | null>(null);

  const runCheck = useCallback(async (raw?: string) => {
    const val = (raw ?? input).trim().toLowerCase();
    const isEmail = EMAIL_RE.test(val);
    const domain = isEmail ? '' : sanitizeTargetHost(val);
    if (!isEmail && !isValidDomain(domain)) {
      setError('Enter a valid email address (e.g., user@example.com) or domain (e.g., example.com).');
      return;
    }
    const target = isEmail ? val : domain;
    setError('');
    setApiError(null);
    setInput(target);
    setLoading(true);
    const resp = await apiPost<BreachCheckResult>('/api/tools/breach-check', { query: target });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [input]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'HIBP_API_KEY not configured on Cloudflare'
              : 'Breach intelligence feed unavailable'
            : result
              ? 'Live Have I Been Pwned telemetry active'
              : 'Live Have I Been Pwned endpoint ready'
        }
        detail="/api/tools/breach-check"
      />

      <HudCard accent="amber" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runCheck();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <ShieldAlert size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Enter email address or domain (e.g., adobe.com)"
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#ffaa00]/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#120c02] border border-[#ffaa00]/50 text-[#ffaa00] text-[11px] font-bold uppercase tracking-wider hover:border-[#ffaa00] transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <ShieldAlert size={14} />}
            {loading ? 'Checking...' : 'Check Exposure'}
          </button>
        </form>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/breach-check"
          loading={loading}
          onRetry={() => runCheck()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="amber" className="p-8 text-center space-y-3">
          <ShieldAlert size={28} className="mx-auto text-[#ffaa00]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Check whether an email address or domain appeared in known public data breaches via Have I Been Pwned.
          </p>
        </HudCard>
      )}

      {result && (
        <div className="space-y-4">
          <HudCard accent={result.breached ? 'red' : 'emerald'} className="p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              {result.breached ? (
                <AlertTriangle size={22} className="text-red-400 shrink-0" />
              ) : (
                <ShieldCheck size={22} className="text-[#00ff88] shrink-0" />
              )}
              <div>
                <h3 className="text-sm font-bold text-[#e2e8f0]">{result.query}</h3>
                <p className={`text-[11px] mt-0.5 ${result.breached ? 'text-red-300' : 'text-[#00ff88]'}`}>
                  {result.breached
                    ? `${result.breachCount} known breach record${result.breachCount === 1 ? '' : 's'} detected`
                    : 'No public breaches found in Have I Been Pwned'}
                </p>
              </div>
            </div>
            <CopyButton value={JSON.stringify(result, null, 2)} label="Copy JSON" compact />
          </HudCard>

          {result.breaches.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {result.breaches.map((b) => (
                <HudCard key={b.name} accent="red" className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-[#e2e8f0]">{b.title}</h4>
                      <p className="text-[10px] text-[#64748b]">
                        {b.domain || 'Unknown domain'} · {b.breachDate}
                      </p>
                    </div>
                    <span className="text-[9.5px] font-bold text-red-300 tabular-nums shrink-0">
                      {b.pwnCount.toLocaleString()} accounts
                    </span>
                  </div>
                  {b.description && <p className="text-[10.5px] text-[#94a3b8] leading-relaxed">{b.description}</p>}
                  {b.dataClasses.length > 0 && (
                    <div className="flex flex-wrap gap-1 pt-1">
                      {b.dataClasses.map((dc) => (
                        <span key={dc} className="px-2 py-0.5 rounded bg-[#020408] border border-slate-800 text-[9px] text-[#cbd5e1]">
                          {dc}
                        </span>
                      ))}
                    </div>
                  )}
                </HudCard>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 3. Email Finder & Verifier (/tools/email-finder)
// ─────────────────────────────────────────────────────────────────────────────
interface HunterDomainResponse {
  operation: 'domain';
  domain: string;
  organization: string;
  pattern: string | null;
  disposable: boolean;
  webmail: boolean;
  emails: Array<{
    value: string;
    type: string;
    confidence: number;
    firstName: string;
    lastName: string;
    position: string;
    department: string;
    verificationStatus: string;
  }>;
}

interface HunterVerifyResponse {
  operation: 'verify';
  verification: {
    email: string;
    status: string;
    result: string;
    score: number;
    regexp: boolean;
    gibberish: boolean;
    disposable: boolean;
    webmail: boolean;
    mxRecords: boolean;
    smtpServer: boolean;
    smtpCheck: boolean;
    acceptAll: boolean;
    block: boolean;
  };
}

type HunterResult = HunterDomainResponse | HunterVerifyResponse;

export const EmailFinderTool: React.FC = () => {
  const [mode, setMode] = useState<'domain' | 'verify'>('domain');
  const [input, setInput] = useState('stripe.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<HunterResult | null>(null);

  const runLookup = useCallback(async () => {
    const raw = input.trim().toLowerCase();
    if (mode === 'verify') {
      if (!EMAIL_RE.test(raw)) {
        setError('Enter a valid email address to verify deliverability.');
        return;
      }
    } else {
      const cleaned = sanitizeTargetHost(raw);
      if (!isValidDomain(cleaned)) {
        setError('Enter a valid domain name (e.g., stripe.com).');
        return;
      }
    }
    const target = mode === 'verify' ? raw : sanitizeTargetHost(raw);
    setError('');
    setApiError(null);
    setInput(target);
    setLoading(true);
    const resp = await apiPost<HunterResult>('/api/tools/email-finder', { mode, target });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [mode, input]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'HUNTER_API_KEY not configured on Cloudflare'
              : 'Hunter.io lookup unavailable'
            : 'Live Hunter.io domain contact & deliverability scanner'
        }
        detail="/api/tools/email-finder"
      />

      <HudCard accent="violet" className="p-5 space-y-4">
        <div className="flex items-center gap-2">
          {([
            ['domain', 'Domain Search'],
            ['verify', 'Verify Email'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setMode(key);
                setError('');
                setApiError(null);
                setResult(null);
                setInput(key === 'domain' ? 'stripe.com' : '');
              }}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                mode === key
                  ? 'bg-[#0c0614] border-violet-400/60 text-violet-300'
                  : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <MailSearch size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={mode === 'domain' ? 'Enter domain (e.g., stripe.com)' : 'Enter email (e.g., hello@stripe.com)'}
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0c0614] border border-violet-400/50 text-violet-300 text-[11px] font-bold uppercase tracking-wider hover:border-violet-400 transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <MailSearch size={14} />}
            {loading ? 'Scanning...' : mode === 'domain' ? 'Find Emails' : 'Verify Mailbox'}
          </button>
        </form>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/email-finder"
          loading={loading}
          onRetry={runLookup}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="violet" className="p-8 text-center space-y-3">
          <MailSearch size={28} className="mx-auto text-violet-300/70" />
          <p className="text-xs text-[#cbd5e1]">
            Discover public domain contacts or verify individual mailbox deliverability via Hunter.io.
          </p>
        </HudCard>
      )}

      {result && result.operation === 'domain' && (
        <HudCard accent="violet" className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm font-bold text-[#e2e8f0]">{result.domain}</h3>
              <p className="text-[10px] text-[#64748b] mt-0.5">
                {result.organization || 'Public domain'} {result.pattern ? `· Pattern: ${result.pattern}` : ''}
              </p>
            </div>
            <CopyButton value={JSON.stringify(result, null, 2)} label="Copy JSON" compact />
          </div>
          {result.emails.length === 0 ? (
            <p className="text-xs text-[#94a3b8]">No public email addresses indexed for {result.domain}.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {result.emails.map((e) => (
                <div key={e.value} className="p-3 rounded-lg bg-[#020408] border border-slate-800/85 flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-[#00f0ff] truncate">{e.value}</div>
                    <div className="text-[10px] text-[#94a3b8] truncate">
                      {[e.firstName, e.lastName].filter(Boolean).join(' ') || e.type}
                      {e.position ? ` · ${e.position}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-[10px] font-bold text-[#00ff88] tabular-nums">{e.confidence}%</div>
                    <div className="text-[9px] text-[#64748b] uppercase">{e.verificationStatus}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </HudCard>
      )}

      {result && result.operation === 'verify' && (
        <HudCard accent={result.verification.result === 'deliverable' ? 'emerald' : 'amber'} className="p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-800/80">
            <div>
              <h3 className="text-sm font-bold text-[#e2e8f0]">{result.verification.email}</h3>
              <p className="text-[10.5px] text-[#94a3b8] uppercase tracking-wider mt-0.5">
                Status: <strong className="text-[#00ff88]">{result.verification.status}</strong> · Score:{' '}
                <strong className="text-[#00f0ff] tabular-nums">{result.verification.score}/100</strong>
              </p>
            </div>
            <CopyButton value={JSON.stringify(result.verification, null, 2)} label="Copy JSON" compact />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[10.5px]">
            {[
              ['Valid Syntax', result.verification.regexp],
              ['MX Records', result.verification.mxRecords],
              ['SMTP Server', result.verification.smtpServer],
              ['SMTP Check', result.verification.smtpCheck],
              ['Disposable', result.verification.disposable],
              ['Webmail', result.verification.webmail],
              ['Accept All', result.verification.acceptAll],
              ['Blocked', result.verification.block],
            ].map(([label, val]) => (
              <div key={label as string} className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#020408] border border-slate-800/80">
                <span className="text-[#94a3b8]">{label}</span>
                {val ? <CheckCircle2 size={13} className="text-[#00ff88]" /> : <XCircle size={13} className="text-[#475569]" />}
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. Market Intel (/tools/market-intel)
// ─────────────────────────────────────────────────────────────────────────────
interface MarketQuoteResult {
  assetType: 'stock' | 'forex' | 'crypto';
  symbol: string;
  currency: string;
  price: number;
  open?: number;
  high?: number;
  low?: number;
  previousClose?: number;
  change?: number;
  changePercent?: string;
  volume?: number;
  latestTradingDay?: string;
  fromName?: string;
  toName?: string;
  bid?: number;
  ask?: number;
  lastRefreshed?: string;
  timezone?: string;
}

export const MarketIntelTool: React.FC = () => {
  const [assetType, setAssetType] = useState<'stock' | 'forex' | 'crypto'>('stock');
  const [symbol, setSymbol] = useState('NVDA');
  const [quoteCurrency, setQuoteCurrency] = useState('USD');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<MarketQuoteResult | null>(null);

  const fetchQuote = useCallback(async (overrideSym?: string, overrideType?: 'stock' | 'forex' | 'crypto') => {
    const type = overrideType ?? assetType;
    const sym = (overrideSym ?? symbol).trim().toUpperCase();
    const quote = quoteCurrency.trim().toUpperCase() || 'USD';
    if (!/^[A-Z0-9.\-]{1,12}$/.test(sym)) {
      setError('Enter a valid ticker symbol (e.g., NVDA, AAPL, BTC, EUR).');
      return;
    }
    setError('');
    setApiError(null);
    setAssetType(type);
    setSymbol(sym);
    setLoading(true);
    const resp = await apiPost<MarketQuoteResult>('/api/tools/market-intel', {
      assetType: type,
      symbol: sym,
      quoteCurrency: quote,
    });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [assetType, symbol, quoteCurrency]);

  const isPositive = (result?.change ?? 0) >= 0;

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? apiError.status === 'MISSING_ENV'
              ? 'ALPHA_VANTAGE_API_KEY not configured on Cloudflare'
              : 'Market data feed unavailable'
            : 'Live Alpha Vantage stock, forex & crypto telemetry'
        }
        detail="/api/tools/market-intel"
      />

      <HudCard accent="emerald" className="p-5 space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          {([
            ['stock', 'Stocks', 'NVDA'],
            ['crypto', 'Crypto', 'BTC'],
            ['forex', 'Forex', 'EUR'],
          ] as const).map(([key, label, sample]) => (
            <button
              key={key}
              type="button"
              onClick={() => {
                setAssetType(key);
                setSymbol(sample);
                setResult(null);
                setApiError(null);
              }}
              className={`px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider border transition-colors ${
                assetType === key
                  ? 'bg-[#03120c] border-[#00ff88]/60 text-[#00ff88]'
                  : 'bg-[#020408] border-slate-800/90 text-[#64748b] hover:text-[#e2e8f0]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchQuote();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <DollarSign size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={symbol}
              onChange={(e) => setSymbol(e.target.value.toUpperCase())}
              placeholder={assetType === 'stock' ? 'Ticker (e.g., AAPL, NVDA)' : assetType === 'crypto' ? 'Coin (e.g., BTC, ETH)' : 'Base currency (e.g., EUR)'}
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none uppercase"
            />
          </div>
          {assetType !== 'stock' && (
            <input
              type="text"
              value={quoteCurrency}
              onChange={(e) => setQuoteCurrency(e.target.value.toUpperCase())}
              placeholder="Quote (USD)"
              className="w-full sm:w-28 bg-[#020408] border border-slate-800/90 rounded-lg px-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none uppercase"
            />
          )}
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/50 text-[#00ff88] text-[11px] font-bold uppercase tracking-wider hover:border-[#00ff88] transition-all disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <TrendingUp size={14} />}
            {loading ? 'Fetching...' : 'Get Quote'}
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Quick:</span>
          {[
            { sym: 'AAPL', type: 'stock' as const },
            { sym: 'MSFT', type: 'stock' as const },
            { sym: 'BTC', type: 'crypto' as const },
            { sym: 'EUR', type: 'forex' as const },
          ].map((p) => (
            <button
              key={p.sym}
              type="button"
              onClick={() => fetchQuote(p.sym, p.type)}
              className="px-2.5 py-1 rounded-md bg-[#020408] border border-slate-800/90 text-[#94a3b8] hover:text-[#00ff88] hover:border-[#00ff88]/45 transition-colors"
            >
              {p.sym}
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
          endpoint="/api/tools/market-intel"
          loading={loading}
          onRetry={() => fetchQuote()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="emerald" className="p-8 text-center space-y-3">
          <Globe size={28} className="mx-auto text-[#00ff88]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Fetch real-time equity quotes, forex pairs, and crypto exchange rates directly from Alpha Vantage.
          </p>
        </HudCard>
      )}

      {result && (
        <HudCard accent="emerald" className="p-5 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div>
              <div className="text-[10px] text-[#64748b] uppercase tracking-wider">
                {result.assetType} {result.latestTradingDay ? `· ${result.latestTradingDay}` : result.lastRefreshed ? `· ${result.lastRefreshed} ${result.timezone || ''}` : ''}
              </div>
              <h3 className="text-lg font-bold text-[#e2e8f0] mt-0.5">
                {result.symbol}
                {result.assetType !== 'stock' ? ` / ${result.currency}` : ''}
              </h3>
              {result.fromName && (
                <p className="text-[10.5px] text-[#94a3b8]">{result.fromName} → {result.toName}</p>
              )}
            </div>
            <div className="text-right">
              <div className="text-2xl font-bold text-[#00ff88] tabular-nums">
                {result.price.toLocaleString(undefined, { maximumFractionDigits: result.price < 10 ? 6 : 2 })} {result.currency}
              </div>
              {result.assetType === 'stock' && (
                <div className={`text-xs font-bold tabular-nums ${isPositive ? 'text-[#00ff88]' : 'text-red-400'}`}>
                  {isPositive ? '+' : ''}{(result.change ?? 0).toFixed(2)} ({result.changePercent})
                </div>
              )}
            </div>
          </div>

          {result.assetType === 'stock' ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Open</span><span className="text-[#e2e8f0] tabular-nums">{result.open?.toFixed(2)}</span></div>
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">High / Low</span><span className="text-[#e2e8f0] tabular-nums">{result.high?.toFixed(2)} / {result.low?.toFixed(2)}</span></div>
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Prev Close</span><span className="text-[#e2e8f0] tabular-nums">{result.previousClose?.toFixed(2)}</span></div>
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Volume</span><span className="text-[#00f0ff] tabular-nums">{result.volume?.toLocaleString()}</span></div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 text-[11px]">
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Bid Price</span><span className="text-[#e2e8f0] tabular-nums">{result.bid?.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span></div>
              <div className="p-3 rounded-lg bg-[#020408] border border-slate-800/80"><span className="block text-[9.5px] text-[#64748b]">Ask Price</span><span className="text-[#e2e8f0] tabular-nums">{result.ask?.toLocaleString(undefined, { maximumFractionDigits: 6 })}</span></div>
            </div>
          )}

          <div className="flex justify-end">
            <CopyButton value={JSON.stringify(result, null, 2)} label="Copy Quote JSON" compact />
          </div>
        </HudCard>
      )}
    </div>
  );
};
