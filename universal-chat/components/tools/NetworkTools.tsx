import React, { useState, useEffect, useCallback } from 'react';
import {
  Activity,
  Globe,
  Network,
  Loader2,
  RefreshCw,
  MapPin,
  ShieldAlert,
  Server,
  Mail,
  Code2,
  Share2,
  Check,
  Search,
  Radio,
  Gauge,
} from 'lucide-react';
import {
  sanitizeTargetHost,
  isValidHostOrIp,
  isValidIp,
  apiGet,
  apiPost,
  type ApiErrorStatus,
} from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, ApiErrorCard, RadialGauge } from './toolComponents';

interface ToolFailureState {
  status: ApiErrorStatus;
  message: string;
  missingEnv?: string[];
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Internet Speed Test (/tools/speed-test)
// ─────────────────────────────────────────────────────────────────────────────
interface SpeedResult {
  downloadMbps: number;
  uploadMbps: number;
  pingMs: number;
  jitterMs: number;
  serverName: string;
  serverLocation: string;
  isp: string;
  testedAt: string;
  mode: 'live';
}

export const SpeedTestTool: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<SpeedResult | null>(null);

  const startTest = useCallback(async () => {
    setLoading(true);
    setApiError(null);
    const resp = await apiGet<SpeedResult>('/api/tools/speed-test', 25000);
    if (!resp.ok) {
      setResult(null);
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, []);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          result
            ? 'Live bandwidth measurement active'
            : 'Live edge bandwidth & latency telemetry ready'
        }
        detail="Mickey Edge Probe"
      />

      <HudCard accent="cyan" className="p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#e2e8f0] uppercase tracking-[0.16em]">
              Bandwidth Telemetry
            </div>
            <p className="text-[10.5px] text-[#94a3b8] mt-1">
              {result ? `${result.serverName} · ${result.serverLocation} · ${result.testedAt}` : 'No measurement run yet.'}
            </p>
          </div>
          <button
            type="button"
            onClick={startTest}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] text-[11px] font-bold uppercase tracking-wider hover:border-[#00f0ff] hover:shadow-[0_0_20px_rgba(0,240,255,0.22)] transition-all disabled:opacity-50"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            {loading ? 'Testing...' : 'Run Speed Test'}
          </button>
        </div>

        {apiError && (
          <ApiErrorCard
            status={apiError.status}
            message={apiError.message}
            missingEnv={apiError.missingEnv}
            endpoint="/api/tools/speed-test"
            loading={loading}
            onRetry={startTest}
          />
        )}

        {!result && !loading && !apiError && (
          <div className="p-8 rounded-xl bg-black/25 border border-white/10 text-center space-y-2.5">
            <Gauge size={28} className="mx-auto text-[#00f0ff]/70" />
            <p className="text-xs text-[#cbd5e1]">
              Click Run Speed Test to measure live download, upload, latency, and jitter telemetry.
            </p>
          </div>
        )}

        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="flex flex-col items-center p-4 rounded-xl bg-black/25 border border-white/10">
              <RadialGauge value={result.downloadMbps} max={500} label="Download Speed" unit="Mbps" colorHex="#00f0ff" size={168} />
            </div>
            <div className="flex flex-col items-center p-4 rounded-xl bg-black/25 border border-white/10">
              <RadialGauge value={result.uploadMbps} max={300} label="Upload Speed" unit="Mbps" colorHex="#00ff88" size={168} />
            </div>
          </div>
        )}
      </HudCard>

      {result && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <HudCard accent="cyan" className="p-4 space-y-1">
            <div className="text-[10px] text-[#64748b]">Ping Latency</div>
            <div className="text-2xl font-bold tabular-nums text-[#00f0ff]">{result.pingMs} ms</div>
          </HudCard>
          <HudCard accent="violet" className="p-4 space-y-1">
            <div className="text-[10px] text-[#64748b]">Jitter</div>
            <div className="text-2xl font-bold tabular-nums text-violet-300">{result.jitterMs.toFixed(1)} ms</div>
          </HudCard>
          <HudCard accent="emerald" className="p-4 space-y-1">
            <div className="text-[10px] text-[#64748b]">ISP</div>
            <div className="text-sm font-bold text-[#00ff88] mt-1 truncate">{result.isp}</div>
          </HudCard>
          <HudCard accent="amber" className="p-4 space-y-1">
            <div className="text-[10px] text-[#64748b]">Location</div>
            <div className="text-sm font-bold text-[#ffaa00] mt-1 truncate">{result.serverLocation}</div>
          </HudCard>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 4. Ping / Reachability Test (/tools/ping-test) — Real DoH + HTTP/TLS Probes
// ─────────────────────────────────────────────────────────────────────────────
interface PingDnsRecord {
  name: string;
  type: number;
  typeName: string;
  ttl: number;
  data: string;
}

interface PingSampleDetail {
  seq: number;
  ok: boolean;
  rttMs: number | null;
  status: number | null;
  protocol: 'HTTPS' | 'HTTP' | null;
  server: string | null;
  cfRay: string | null;
  pop: string | null;
  error: string | null;
  timestamp: string;
}

interface PingResult {
  host: string;
  verdict: 'REACHABLE' | 'DEGRADED' | 'BLOCKED (403/WAF)' | 'NXDOMAIN' | 'UNREACHABLE';
  reachable: boolean;
  error: string | null;
  probeMethod: string;
  dns: {
    status: number;
    statusText: string;
    lookupMs: number;
    ipv4: string[];
    ipv6: string[];
    records: PingDnsRecord[];
  };
  http: {
    status: number | null;
    protocol: 'HTTPS' | 'HTTP' | null;
    server: string | null;
    cfRay: string | null;
    pop: string | null;
  } | null;
  avgMs: number | null;
  minMs: number | null;
  maxMs: number | null;
  jitterMs: number | null;
  packetLossPct: number;
  successfulProbes: number;
  totalProbes: number;
  samples: number[];
  sampleDetails: PingSampleDetail[];
  checkedAt: string;
  mode: 'live';
}

const VERDICT_BADGE_MAP: Record<PingResult['verdict'], { cls: string; iconCls: string }> = {
  REACHABLE: { cls: 'bg-[#03120c] border-[#00ff88]/55 text-[#00ff88]', iconCls: 'text-[#00ff88]' },
  DEGRADED: { cls: 'bg-[#120c02] border-[#ffaa00]/55 text-[#ffaa00]', iconCls: 'text-[#ffaa00]' },
  'BLOCKED (403/WAF)': { cls: 'bg-[#120c02] border-amber-400/55 text-amber-300', iconCls: 'text-amber-300' },
  NXDOMAIN: { cls: 'bg-[#140507] border-red-500/60 text-red-400', iconCls: 'text-red-400' },
  UNREACHABLE: { cls: 'bg-[#140507] border-red-500/60 text-red-400', iconCls: 'text-red-400' },
};

export const PingTestTool: React.FC = () => {
  const [host, setHost] = useState('cloudflare.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<PingResult | null>(null);

  const runPing = useCallback(async (raw?: string) => {
    const cleaned = sanitizeTargetHost(raw ?? host);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid public domain name (e.g., cloudflare.com) or public IP address.');
      return;
    }
    setError('');
    setApiError(null);
    setHost(cleaned);
    setLoading(true);
    const resp = await apiPost<PingResult>('/api/tools/ping-test', { host: cleaned }, 25000);
    if (!resp.ok) {
      setResult(null);
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [host]);

  const rawJson = result ? JSON.stringify(result, null, 2) : '';
  const verdictStyle = result ? VERDICT_BADGE_MAP[result.verdict] || VERDICT_BADGE_MAP.UNREACHABLE : null;

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          result
            ? `Live DoH + HTTP/TLS Edge Reachability (${result.verdict})`
            : 'Live Cloudflare DoH + HTTP/TLS edge reachability probe ready'
        }
        detail="HTTP/TLS Probe · Not Raw ICMP"
      />

      <HudCard accent="cyan" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runPing();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={host}
            onChange={(e) => setHost(e.target.value)}
            placeholder="Host or IP (e.g., cloudflare.com, github.com, 1.1.1.1)"
            className="flex-1 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] text-[11px] font-bold uppercase tracking-wider hover:border-[#00f0ff] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Radio size={14} />}
            {loading ? 'Probing...' : 'Run Probe'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Quick hosts:</span>
          {['cloudflare.com', 'github.com', '1.1.1.1', '8.8.8.8'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runPing(preset)}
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
          endpoint="/api/tools/ping-test"
          loading={loading}
          onRetry={() => runPing()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="cyan" className="p-8 text-center space-y-3">
          <Activity size={28} className="mx-auto text-[#00f0ff]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Resolves live DNS (A/AAAA via Cloudflare DoH) then executes 4 real HTTPS/HTTP HEAD reachability probes with RTT, jitter, and header telemetry.
          </p>
        </HudCard>
      )}

      {result && verdictStyle && (
        <div className="space-y-4">
          {/* Verdict Banner */}
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border bg-black/20 border-white/15">
            <div className="flex items-center gap-3 min-w-0">
              <Activity size={18} className={verdictStyle.iconCls} />
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#e2e8f0] truncate">{result.host}</div>
                <div className="text-[10px] text-[#94a3b8] mt-0.5">
                  Checked {result.checkedAt} · {result.successfulProbes}/{result.totalProbes} probes responded
                </div>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className={`px-3 py-1 rounded-md border text-[10.5px] font-bold uppercase tracking-wider ${verdictStyle.cls}`}>
                {result.verdict}
              </span>
              <CopyButton value={rawJson} label="Copy JSON" compact />
              <DownloadButton filename={`ping-${result.host}.json`} content={rawJson} mime="application/json" label="Export" />
            </div>
          </div>

          {result.error && (
            <div className="p-3.5 rounded-xl bg-[#140507]/85 border border-red-500/45 text-xs text-red-300 flex items-start gap-2.5">
              <ShieldAlert size={15} className="shrink-0 mt-0.5 text-red-400" />
              <span>{result.error}</span>
            </div>
          )}

          {/* Timing & Loss KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            {[
              { label: 'DNS Lookup', value: `${result.dns.lookupMs} ms`, color: 'text-violet-300' },
              { label: 'Avg RTT', value: result.avgMs !== null ? `${result.avgMs} ms` : '—', color: result.avgMs !== null ? 'text-[#00f0ff]' : 'text-slate-500' },
              { label: 'Min / Max', value: result.minMs !== null && result.maxMs !== null ? `${result.minMs} / ${result.maxMs} ms` : '—', color: result.minMs !== null ? 'text-[#00ff88]' : 'text-slate-500' },
              { label: 'Jitter', value: result.jitterMs !== null ? `${result.jitterMs} ms` : '—', color: result.jitterMs !== null ? 'text-[#ffaa00]' : 'text-slate-500' },
              { label: 'Probe Loss', value: `${result.packetLossPct}%`, color: result.packetLossPct > 0 ? 'text-red-400' : 'text-[#00ff88]' },
            ].map((kpi) => (
              <HudCard key={kpi.label} accent="cyan" className="p-3.5">
                <div className="text-[10px] text-[#64748b] uppercase tracking-wider">{kpi.label}</div>
                <div className={`text-lg sm:text-xl font-bold tabular-nums mt-1 ${kpi.color}`}>{kpi.value}</div>
              </HudCard>
            ))}
          </div>

          {/* DNS Resolution + HTTP/Edge Metadata */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <HudCard accent="violet" className="p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-purple-300">
                  DNS Resolution (Cloudflare DoH)
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                  result.dns.statusText === 'NOERROR' || result.dns.statusText === 'DIRECT_IP'
                    ? 'border-[#00ff88]/40 text-[#00ff88] bg-[#03120c]'
                    : 'border-red-500/45 text-red-400 bg-[#140507]'
                }`}>
                  {result.dns.statusText}
                </span>
              </div>
              {result.dns.records.length === 0 ? (
                <p className="text-xs text-red-300/90">No public A or AAAA records returned.</p>
              ) : (
                <div className="space-y-1.5">
                  {result.dns.records.slice(0, 6).map((rec, idx) => (
                    <div key={`${rec.data}-${idx}`} className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/10 text-[11px]">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="px-1.5 py-0.5 rounded bg-violet-950/50 border border-violet-400/35 text-[9.5px] font-bold text-violet-300 shrink-0">
                          {rec.typeName}
                        </span>
                        <span className="text-[#e2e8f0] tabular-nums truncate">{rec.data}</span>
                      </div>
                      <span className="text-[10px] text-[#64748b] tabular-nums shrink-0">TTL {rec.ttl}s</span>
                    </div>
                  ))}
                </div>
              )}
            </HudCard>

            <HudCard accent="emerald" className="p-4 space-y-2.5">
              <span className="text-[10.5px] font-bold uppercase tracking-[0.14em] text-emerald-300">
                HTTP / Edge Telemetry
              </span>
              {result.http ? (
                <div className="grid grid-cols-2 gap-2.5 text-[11px]">
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                    <span className="block text-[9.5px] text-[#64748b]">HTTP Status</span>
                    <span className="font-bold text-[#00f0ff] tabular-nums">{result.http.status ?? '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                    <span className="block text-[9.5px] text-[#64748b]">Protocol</span>
                    <span className="font-bold text-[#00ff88]">{result.http.protocol || '—'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                    <span className="block text-[9.5px] text-[#64748b]">Server Header</span>
                    <span className="text-[#e2e8f0] truncate block">{result.http.server || 'Not disclosed'}</span>
                  </div>
                  <div className="p-2.5 rounded-lg bg-black/25 border border-white/10">
                    <span className="block text-[9.5px] text-[#64748b]">CF-Ray / Edge POP</span>
                    <span className="text-[#cbd5e1] truncate block tabular-nums">
                      {result.http.pop ? `${result.http.pop} (${result.http.cfRay?.slice(0, 10)})` : result.http.cfRay || 'Direct Origin'}
                    </span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-[#94a3b8]">No HTTP/TLS response received from target host.</p>
              )}
              <p className="text-[10px] text-[#64748b] pt-1 border-t border-white/10">{result.probeMethod}</p>
            </HudCard>
          </div>

          {/* Individual Probe Samples Table */}
          {result.sampleDetails.length > 0 && (
            <HudCard accent="cyan" className="p-4 space-y-2.5">
              <span className="text-[10.5px] font-bold text-cyan-300 uppercase tracking-[0.14em]">
                Per-Probe Sample Breakdown ({result.sampleDetails.length})
              </span>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px] border-collapse">
                  <thead>
                    <tr className="border-b border-white/10 text-[9.5px] uppercase text-[#64748b]">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Result</th>
                      <th className="py-2 pr-3">Proto</th>
                      <th className="py-2 pr-3">HTTP</th>
                      <th className="py-2 pr-3">RTT</th>
                      <th className="py-2">Timestamp (UTC)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {result.sampleDetails.map((s) => (
                      <tr key={s.seq}>
                        <td className="py-2 pr-3 text-[#64748b] tabular-nums">#{s.seq}</td>
                        <td className="py-2 pr-3">
                          <span className={s.ok ? 'text-[#00ff88] font-bold' : 'text-red-400 font-bold'}>
                            {s.ok ? 'OK' : s.error || 'FAILED'}
                          </span>
                        </td>
                        <td className="py-2 pr-3 text-[#cbd5e1]">{s.protocol || '—'}</td>
                        <td className="py-2 pr-3 text-[#00f0ff] tabular-nums">{s.status ?? '—'}</td>
                        <td className="py-2 pr-3 font-bold tabular-nums text-[#e2e8f0]">
                          {s.ok && s.rttMs !== null ? `${s.rttMs} ms` : 'timeout'}
                        </td>
                        <td className="py-2 text-[#64748b] tabular-nums">{s.timestamp.replace('T', ' ').slice(0, 19)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </HudCard>
          )}
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 8. IP Address Lookup (/tools/ip-info)
// ─────────────────────────────────────────────────────────────────────────────
interface IpInfoResult {
  ip: string;
  version: string;
  city: string;
  region: string;
  country: string;
  countryCode: string;
  postal: string;
  timezone: string;
  latitude: number;
  longitude: number;
  isp: string;
  org: string;
  asn: string;
  domain: string;
  security: {
    vpn: boolean;
    proxy: boolean;
    tor: boolean;
    hosting: boolean;
    threatLevel: 'Low' | 'Medium' | 'High';
  };
  abuse: {
    name: string;
    email: string;
    phone: string;
    network: string;
  };
  source?: string;
  edgeFallback?: boolean;
  mode: 'live';
}

export const IpInfoTool: React.FC = () => {
  const [ipInput, setIpInput] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [showJson, setShowJson] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [result, setResult] = useState<IpInfoResult | null>(null);

  const lookupIp = useCallback(async (raw?: string) => {
    const cleaned = (raw ?? ipInput).trim();
    if (!isValidIp(cleaned)) {
      setError('Enter a valid public IPv4 or IPv6 address.');
      return;
    }
    setError('');
    setApiError(null);
    setIpInput(cleaned);
    setLoading(true);
    const resp = await apiPost<IpInfoResult>('/api/tools/ip-info', { ip: cleaned });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [ipInput]);

  useEffect(() => {
    let active = true;
    (async () => {
      const intel = await apiGet<{ ip?: string }>('/api/visitor-intelligence');
      if (!active || !intel.ok) return;
      const detected = intel.data.ip?.split(' ')[0]?.trim();
      if (detected && isValidIp(detected) && detected !== '127.0.0.1') {
        setIpInput(detected);
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const formattedAddress = result ? `${result.city}, ${result.region} ${result.postal}, ${result.country}` : '';
  const rawJson = result ? JSON.stringify(result, null, 2) : '';
  const activeFlags = result
    ? Object.entries({
        VPN: result.security.vpn,
        Proxy: result.security.proxy,
        Tor: result.security.tor,
        Hosting: result.security.hosting,
      }).filter(([, v]) => v)
    : [];

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'IP intelligence lookup is temporarily unavailable'
            : result?.edgeFallback
              ? 'Basic location metadata active'
              : 'Live IP geolocation & security intelligence'
        }
        detail="Network Lookup"
      />

      <HudCard accent="emerald" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookupIp();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={ipInput}
            onChange={(e) => setIpInput(e.target.value)}
            placeholder="Enter public IP address (e.g., 1.1.1.1, 8.8.8.8)"
            className="flex-1 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#03120c] border border-[#00ff88]/50 text-[#00ff88] text-[11px] font-bold uppercase tracking-wider hover:border-[#00ff88] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Looking up...' : 'Lookup IP'}
          </button>
        </form>
        {result && (
          <div className="flex flex-wrap items-center gap-2 text-[10px]">
            <CopyButton value={result.ip} label="Copy IP" compact />
            <CopyButton value={formattedAddress} label="Copy Address" compact />
            <DownloadButton filename={`ip-info-${result.ip}.json`} content={rawJson} mime="application/json" label="Download JSON" />
            <button
              type="button"
              onClick={() => {
                const shareText = `${result.ip} — ${formattedAddress} (${result.latitude.toFixed(4)}, ${result.longitude.toFixed(4)})`;
                if (navigator.clipboard) navigator.clipboard.writeText(shareText).catch(() => {});
                setSharedCopied(true);
                window.setTimeout(() => setSharedCopied(false), 1600);
              }}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 text-[10px] text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all"
            >
              {sharedCopied ? <Check size={12} className="text-[#00ff88]" /> : <Share2 size={12} />}
              <span>{sharedCopied ? 'Coords Copied' : 'Share Location'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-black/25 border border-white/15 text-[10px] text-violet-300 hover:border-violet-400/55 transition-all"
            >
              <Code2 size={12} />
              {showJson ? 'Hide Raw JSON' : 'Raw JSON'}
            </button>
          </div>
        )}
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/ip-info"
          loading={loading}
          onRetry={() => lookupIp()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="emerald" className="p-8 text-center space-y-3">
          <Globe size={28} className="mx-auto text-[#00ff88]/70" />
          <p className="text-xs text-[#cbd5e1]">Enter a public IP address above to fetch live geolocation, ASN, and privacy flags.</p>
        </HudCard>
      )}

      {result && (
        <>
          {activeFlags.length > 0 && (
            <div
              className={`flex items-start gap-3 p-4 rounded-xl border text-[11px] ${
                result.security.threatLevel === 'High'
                  ? 'bg-[#140507]/85 border-red-500/45 text-red-300'
                  : 'bg-[#120c02]/80 border-[#ffaa00]/40 text-[#fde68a]'
              }`}
            >
              <ShieldAlert size={16} className="shrink-0 mt-0.5" />
              <div>
                <strong className="uppercase tracking-wider">Security Alerts ({result.security.threatLevel} Risk):</strong>{' '}
                Detected flags: {activeFlags.map(([k]) => k).join(', ')}.
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <HudCard accent="emerald" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#00ff88]">
                <MapPin size={14} /> Location Intelligence
              </div>
              <div className="grid grid-cols-2 gap-3 text-[11px]">
                <div><span className="block text-[9.5px] text-[#64748b]">City</span><span className="text-[#e2e8f0]">{result.city}</span></div>
                <div><span className="block text-[9.5px] text-[#64748b]">Region</span><span className="text-[#e2e8f0]">{result.region}</span></div>
                <div><span className="block text-[9.5px] text-[#64748b]">Country</span><span className="text-[#e2e8f0]">{result.country} ({result.countryCode})</span></div>
                <div><span className="block text-[9.5px] text-[#64748b]">Timezone</span><span className="text-[#e2e8f0]">{result.timezone}</span></div>
                <div><span className="block text-[9.5px] text-[#64748b]">Postal</span><span className="text-[#e2e8f0] tabular-nums">{result.postal}</span></div>
                <div><span className="block text-[9.5px] text-[#64748b]">Coordinates</span><span className="text-[#00f0ff] tabular-nums">{result.latitude.toFixed(4)}, {result.longitude.toFixed(4)}</span></div>
              </div>
            </HudCard>

            <HudCard accent="cyan" className="p-5 flex flex-col justify-between min-h-[188px] overflow-hidden">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-[#00f0ff]">
                <span className="flex items-center gap-2"><Globe size={14} /> Coordinates</span>
                <span className="text-[9.5px] font-normal text-[#64748b]">{result.version}</span>
              </div>
              <div
                className="relative flex-1 mt-3 rounded-lg border border-white/15 flex flex-col items-center justify-center p-4 text-center overflow-hidden"
                style={{
                  backgroundImage:
                    'radial-gradient(circle at 50% 50%, rgba(0,240,255,0.14), transparent 60%), linear-gradient(rgba(0,240,255,0.06) 1px, transparent 1px), linear-gradient(90deg, rgba(0,240,255,0.06) 1px, transparent 1px)',
                  backgroundSize: '100% 100%, 24px 24px, 24px 24px',
                }}
              >
                <MapPin size={22} className="text-[#00f0ff] mb-1.5" />
                <div className="text-xs font-bold text-[#e2e8f0]">{result.city}, {result.countryCode}</div>
                <div className="text-[10px] text-[#94a3b8] tabular-nums mt-0.5">
                  {result.latitude.toFixed(4)}°, {result.longitude.toFixed(4)}°
                </div>
              </div>
            </HudCard>

            <HudCard accent="violet" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-violet-300">
                <Server size={14} /> Network & ASN
              </div>
              <div className="space-y-2 text-[11px]">
                <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5"><span className="text-[#64748b]">ISP</span><span className="text-[#e2e8f0] text-right">{result.isp}</span></div>
                <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5"><span className="text-[#64748b]">Organization</span><span className="text-[#e2e8f0] text-right">{result.org}</span></div>
                <div className="flex justify-between gap-2 border-b border-white/10 pb-1.5"><span className="text-[#64748b]">ASN</span><span className="text-[#00f0ff] font-bold">{result.asn}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Reverse Host</span><span className="text-[#cbd5e1] text-right">{result.domain}</span></div>
              </div>
            </HudCard>

            <HudCard accent="amber" className="p-5 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#ffaa00]">
                <Mail size={14} /> Security Flags & Abuse Contact
              </div>
              <div className="grid grid-cols-4 gap-2 text-center text-[10px]">
                {([
                  ['VPN', result.security.vpn],
                  ['Proxy', result.security.proxy],
                  ['Tor', result.security.tor],
                  ['Hosting', result.security.hosting],
                ] as const).map(([label, flagged]) => (
                  <div
                    key={label}
                    className={`p-2 rounded-lg border ${
                      flagged ? 'bg-[#140507] border-red-500/45 text-red-400' : 'bg-black/25 border-white/10 text-[#00ff88]'
                    }`}
                  >
                    <div className="font-bold">{label}</div>
                    <div className="text-[9px] mt-0.5">{flagged ? 'YES' : 'NO'}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-[10.5px] pt-2 border-t border-white/10">
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Contact</span><span className="text-[#e2e8f0]">{result.abuse.name}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Email</span><span className="text-[#00f0ff]">{result.abuse.email}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Prefix</span><span className="text-[#cbd5e1] tabular-nums">{result.abuse.network}</span></div>
              </div>
            </HudCard>
          </div>

          {showJson && (
            <HudCard accent="violet" className="p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-violet-300 uppercase tracking-wider">Raw JSON Dossier</span>
                <CopyButton value={rawJson} label="Copy JSON" compact />
              </div>
              <pre className="p-3.5 rounded-lg bg-black/25 border border-white/15 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-72 custom-scrollbar">
                {rawJson}
              </pre>
            </HudCard>
          )}
        </>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. IP Netblocks (/tools/ip-netblocks) — Renders live WhoisXML payload safely
// ─────────────────────────────────────────────────────────────────────────────
interface WhoisNetblockRecord {
  inetnum?: string;
  inetnumFirstString?: string;
  inetnumLastString?: string;
  netname?: string;
  description?: string[];
  country?: string;
  as?: { asn?: number; name?: string; domain?: string; route?: string };
  abuse?: Array<{ email?: string; name?: string }>;
  modified?: string;
}

interface NetblockApiResponse {
  result?: { inetnums?: WhoisNetblockRecord[]; count?: number };
  mode?: 'live';
  [key: string]: unknown;
}

export const IpNetblocksTool: React.FC = () => {
  const [query, setQuery] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<NetblockApiResponse | null>(null);

  const runLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = sanitizeTargetHost(query);
    if (!isValidHostOrIp(cleaned) && !/^AS\d+$/i.test(cleaned)) {
      setError('Enter a valid IP address, domain, or ASN (e.g., 1.1.1.1 or AS13335).');
      return;
    }
    setError('');
    setApiError(null);
    setQuery(cleaned);
    setLoading(true);
    const resp = await apiPost<NetblockApiResponse>('/api/tools/ip-netblocks', { query: cleaned });
    if (!resp.ok) {
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  };

  const inetnums = Array.isArray(result?.result?.inetnums) ? result!.result!.inetnums! : [];
  const rawJson = result ? JSON.stringify(result, null, 2) : '';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'IP netblock lookup is temporarily unavailable'
            : 'Live IP netblock lookup'
        }
        detail="Network Lookup"
      />

      <HudCard accent="violet" className="p-5 space-y-3">
        <form onSubmit={runLookup} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="IP or ASN (e.g., 1.1.1.1, 8.8.8.8, AS13335)"
            className="flex-1 bg-black/25 border border-white/15 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#0c0614] border border-violet-400/50 text-violet-300 text-[11px] font-bold uppercase tracking-wider hover:border-violet-400 transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Network size={14} />}
            {loading ? 'Mapping...' : 'Lookup Netblock'}
          </button>
        </form>
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

      {apiError && (
        <ApiErrorCard
          status={apiError.status}
          message={apiError.message}
          missingEnv={apiError.missingEnv}
          endpoint="/api/tools/ip-netblocks"
          loading={loading}
          onRetry={() => runLookup()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="violet" className="p-8 text-center space-y-3">
          <Network size={28} className="mx-auto text-violet-300/70" />
          <p className="text-xs text-[#cbd5e1]">Enter an IP address, domain, or ASN above to query live IP netblock allocations.</p>
        </HudCard>
      )}

      {result && (
        <div className="space-y-4">
          {inetnums.length > 0 && (
            <div className="space-y-3">
              {inetnums.slice(0, 6).map((block, idx) => (
                <HudCard key={`${block.inetnum || idx}`} accent="violet" className="p-5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-bold text-[#00f0ff] tabular-nums">
                      {block.inetnum || `${block.inetnumFirstString || '—'} - ${block.inetnumLastString || '—'}`}
                    </span>
                    <span className="text-[10px] font-bold text-violet-300">{block.country || '—'}</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px]">
                    <div><span className="block text-[9.5px] text-[#64748b]">Netname</span><span className="text-[#e2e8f0]">{block.netname || '—'}</span></div>
                    <div><span className="block text-[9.5px] text-[#64748b]">ASN / Route</span><span className="text-[#cbd5e1]">{block.as?.asn ? `AS${block.as.asn}` : '—'} {block.as?.route ? `(${block.as.route})` : ''}</span></div>
                    <div><span className="block text-[9.5px] text-[#64748b]">Abuse Email</span><span className="text-[#00ff88]">{block.abuse?.[0]?.email || '—'}</span></div>
                  </div>
                  {block.description && block.description.length > 0 && (
                    <p className="text-[10.5px] text-[#94a3b8] pt-1 border-t border-white/10">
                      {block.description.join(' · ')}
                    </p>
                  )}
                </HudCard>
              ))}
            </div>
          )}

          <HudCard accent="cyan" className="p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#00f0ff] uppercase tracking-wider">Raw Netblock Telemetry</span>
              <div className="flex items-center gap-2">
                <CopyButton value={rawJson} label="Copy JSON" compact />
                <DownloadButton filename={`netblocks-${query}.json`} content={rawJson} mime="application/json" label="Export JSON" />
              </div>
            </div>
            <pre className="p-3.5 rounded-lg bg-black/25 border border-white/15 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-80 custom-scrollbar">
              {rawJson}
            </pre>
          </HudCard>
        </div>
      )}
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 10. Domain WHOIS Lookup (/tools/whois-lookup)
// ─────────────────────────────────────────────────────────────────────────────
interface WhoisLookupResult {
  domain: string;
  registered: boolean;
  registrar: string;
  registrarUrl?: string | null;
  createdDate?: string | null;
  updatedDate?: string | null;
  expiryDate?: string | null;
  nameservers: string[];
  status: string[];
  registrantOrg?: string | null;
  registrantCountry?: string | null;
  mode: 'live';
}

export const WhoisLookupTool: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<WhoisLookupResult | null>(null);

  const runLookup = useCallback(async (raw?: string) => {
    const cleaned = sanitizeTargetHost(raw ?? domain);
    if (!/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/i.test(cleaned)) {
      setError('Enter a valid public domain name (e.g., mymickey.ai, cloudflare.com).');
      return;
    }
    setError('');
    setApiError(null);
    setDomain(cleaned);
    setLoading(true);
    const resp = await apiPost<WhoisLookupResult>('/api/tools/whois', { domain: cleaned });
    if (!resp.ok) {
      setResult(null);
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [domain]);

  const rawJson = result ? JSON.stringify(result, null, 2) : '';

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          apiError
            ? 'Domain registration lookup is temporarily unavailable'
            : result
              ? 'Live WHOIS registration telemetry active'
              : 'Live domain WHOIS & nameserver intelligence ready'
        }
        detail="Mickey Domain Intel"
      />

      <HudCard accent="cyan" className="p-5 space-y-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            runLookup();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <div className="relative flex-1">
            <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#64748b]" />
            <input
              type="text"
              value={domain}
              onChange={(e) => setDomain(e.target.value)}
              placeholder="Enter domain (e.g., mymickey.ai, github.com)"
              className="w-full bg-black/25 border border-white/15 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] text-[11px] font-bold uppercase tracking-wider hover:border-[#00f0ff] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Globe size={14} />}
            {loading ? 'Looking up...' : 'Lookup WHOIS'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Quick domains:</span>
          {['mymickey.ai', 'cloudflare.com', 'github.com', 'openai.com'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runLookup(preset)}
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
          endpoint="/api/tools/whois"
          loading={loading}
          onRetry={() => runLookup()}
        />
      )}

      {result && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <HudCard accent="cyan" className="p-4 space-y-1">
              <div className="text-[10px] text-[#64748b] uppercase">Domain</div>
              <div className="text-sm font-bold text-[#67e8f9] truncate">{result.domain}</div>
            </HudCard>
            <HudCard accent="emerald" className="p-4 space-y-1">
              <div className="text-[10px] text-[#64748b] uppercase">Registrar</div>
              <div className="text-sm font-bold text-[#6ee7b7] truncate">{result.registrar || 'Unknown'}</div>
            </HudCard>
            <HudCard accent="violet" className="p-4 space-y-1">
              <div className="text-[10px] text-[#64748b] uppercase">Created</div>
              <div className="text-xs font-bold text-[#c4b5fd] tabular-nums">{result.createdDate ? String(result.createdDate).slice(0, 10) : '—'}</div>
            </HudCard>
            <HudCard accent="amber" className="p-4 space-y-1">
              <div className="text-[10px] text-[#64748b] uppercase">Expires</div>
              <div className="text-xs font-bold text-[#fcd34d] tabular-nums">{result.expiryDate ? String(result.expiryDate).slice(0, 10) : '—'}</div>
            </HudCard>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <HudCard accent="cyan" className="p-4 space-y-2.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#00f0ff]">Nameservers</div>
              {result.nameservers.length === 0 ? (
                <p className="text-xs text-[#64748b]">No nameservers reported.</p>
              ) : (
                <div className="space-y-1.5">
                  {result.nameservers.map((ns) => (
                    <div key={ns} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-black/25 border border-white/10 text-xs text-[#dbeafe]">
                      <span className="truncate">{ns}</span>
                      <CopyButton value={ns} label="Copy" compact />
                    </div>
                  ))}
                </div>
              )}
            </HudCard>

            <HudCard accent="violet" className="p-4 space-y-2.5">
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-violet-300">Registry Status &amp; Details</div>
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Updated</span><span className="text-[#dbeafe] tabular-nums">{result.updatedDate ? String(result.updatedDate).slice(0, 10) : '—'}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Registrant Org</span><span className="text-[#dbeafe] truncate">{result.registrantOrg || 'Protected / Redacted'}</span></div>
                <div className="flex justify-between gap-2"><span className="text-[#64748b]">Country</span><span className="text-[#dbeafe]">{result.registrantCountry || '—'}</span></div>
              </div>
              {result.status.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-white/10">
                  {result.status.map((st) => (
                    <span key={st} className="px-2 py-0.5 rounded bg-[#0c0614] border border-violet-400/35 text-[9.5px] text-violet-200">
                      {st.split(' ')[0]}
                    </span>
                  ))}
                </div>
              )}
            </HudCard>
          </div>

          <HudCard accent="cyan" className="p-4 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-[#00f0ff] uppercase tracking-wider">Raw WHOIS Telemetry</span>
              <div className="flex items-center gap-2">
                <CopyButton value={rawJson} label="Copy JSON" compact />
                <DownloadButton filename={`whois-${result.domain}.json`} content={rawJson} mime="application/json" label="Export JSON" />
              </div>
            </div>
            <pre className="p-3.5 rounded-lg bg-black/25 border border-white/15 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-64 custom-scrollbar">
              {rawJson}
            </pre>
          </HudCard>
        </div>
      )}
    </div>
  );
};
