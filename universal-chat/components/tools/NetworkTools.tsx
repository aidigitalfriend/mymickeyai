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
    const resp = await apiGet<SpeedResult>('/api/tools/speed-test');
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
          <div className="p-8 rounded-xl bg-[#020408]/80 border border-slate-800/80 text-center space-y-2.5">
            <Gauge size={28} className="mx-auto text-[#00f0ff]/70" />
            <p className="text-xs text-[#cbd5e1]">
              Click Run Speed Test to measure live download, upload, latency, and jitter telemetry.
            </p>
          </div>
        )}

        {result && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
            <div className="flex flex-col items-center p-4 rounded-xl bg-[#020408]/80 border border-slate-800/80">
              <RadialGauge value={result.downloadMbps} max={500} label="Download Speed" unit="Mbps" colorHex="#00f0ff" size={168} />
            </div>
            <div className="flex flex-col items-center p-4 rounded-xl bg-[#020408]/80 border border-slate-800/80">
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
// 4. Ping Test (/tools/ping-test)
// ─────────────────────────────────────────────────────────────────────────────
interface PingResult {
  host: string;
  reachable: boolean;
  avgMs: number;
  minMs: number;
  maxMs: number;
  packetLossPct: number;
  samples: number[];
  checkedAt: string;
  mode: 'live';
}

export const PingTestTool: React.FC = () => {
  const [host, setHost] = useState('cloudflare.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [apiError, setApiError] = useState<ToolFailureState | null>(null);
  const [result, setResult] = useState<PingResult | null>(null);

  const runPing = useCallback(async (raw?: string) => {
    const cleaned = sanitizeTargetHost(raw ?? host);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid hostname or IP address.');
      return;
    }
    setError('');
    setApiError(null);
    setHost(cleaned);
    setLoading(true);
    const resp = await apiPost<PingResult>('/api/tools/ping-test', { host: cleaned });
    if (!resp.ok) {
      setResult(null);
      setApiError({ status: resp.status, message: resp.error, missingEnv: resp.missingEnv });
      setLoading(false);
      return;
    }
    setResult(resp.data);
    setLoading(false);
  }, [host]);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={apiError ? (apiError.status === 'MISSING_ENV' ? 'missing_env' : 'unavailable') : 'live'}
        label={
          result
            ? 'Live reachability probe active'
            : 'Live HTTP/HTTPS edge reachability & RTT probe ready'
        }
        detail="Mickey Edge Probe"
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
            placeholder="Host or IP (e.g., 1.1.1.1, github.com)"
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] text-[11px] font-bold uppercase tracking-wider hover:border-[#00f0ff] transition-all disabled:opacity-50 whitespace-nowrap"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Radio size={14} />}
            {loading ? 'Pinging...' : 'Ping Host'}
          </button>
        </form>
        <div className="flex flex-wrap items-center gap-2 text-[10px]">
          <span className="text-[#64748b]">Quick hosts:</span>
          {['cloudflare.com', '1.1.1.1', '8.8.8.8', 'github.com'].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => runPing(preset)}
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
          endpoint="/api/tools/ping-test"
          loading={loading}
          onRetry={() => runPing()}
        />
      )}

      {!result && !loading && !apiError && (
        <HudCard accent="cyan" className="p-8 text-center space-y-3">
          <Activity size={28} className="mx-auto text-[#00f0ff]/70" />
          <p className="text-xs text-[#cbd5e1]">
            Click Ping Host to measure real round-trip latency and reachability across 4 live probes.
          </p>
        </HudCard>
      )}

      {result && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl border bg-[#04080f] border-slate-800/90">
            <div className="flex items-center gap-3">
              <Activity size={18} className={result.reachable ? 'text-[#00ff88]' : 'text-red-400'} />
              <div>
                <div className="text-xs font-bold text-[#e2e8f0]">{result.host}</div>
                <div className="text-[10px] text-[#64748b]">Last checked {result.checkedAt}</div>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-md border text-[10.5px] font-bold uppercase tracking-wider ${
                result.reachable
                  ? 'bg-[#03120c] border-[#00ff88]/50 text-[#00ff88]'
                  : 'bg-[#140507] border-red-500/50 text-red-400'
              }`}
            >
              {result.reachable ? 'ONLINE' : 'OFFLINE'}
            </span>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Average RTT', value: `${result.avgMs} ms`, color: 'text-[#00f0ff]' },
              { label: 'Minimum RTT', value: `${result.minMs} ms`, color: 'text-[#00ff88]' },
              { label: 'Maximum RTT', value: `${result.maxMs} ms`, color: 'text-[#ffaa00]' },
              { label: 'Packet Loss', value: `${result.packetLossPct}%`, color: result.packetLossPct > 0 ? 'text-red-400' : 'text-[#00ff88]' },
            ].map((kpi) => (
              <HudCard key={kpi.label} accent="cyan" className="p-4">
                <div className="text-[10px] text-[#64748b]">{kpi.label}</div>
                <div className={`text-2xl font-bold tabular-nums mt-1 ${kpi.color}`}>{kpi.value}</div>
              </HudCard>
            ))}
          </div>

          <HudCard accent="emerald" className="p-5 space-y-3">
            <span className="text-xs font-bold text-[#e2e8f0] uppercase tracking-[0.14em]">RTT Samples</span>
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
              {result.samples.map((ms, idx) => (
                <div key={idx} className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80 text-center">
                  <div className="text-[9px] text-[#64748b]">#{idx + 1}</div>
                  <div className="text-xs font-bold tabular-nums text-[#00f0ff] mt-0.5">{result.reachable ? `${ms}ms` : 'timeout'}</div>
                </div>
              ))}
            </div>
          </HudCard>
        </>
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
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00ff88]/60 focus:outline-none"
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
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] text-[#94a3b8] hover:text-[#00f0ff] hover:border-[#00f0ff]/45 transition-all"
            >
              {sharedCopied ? <Check size={12} className="text-[#00ff88]" /> : <Share2 size={12} />}
              <span>{sharedCopied ? 'Coords Copied' : 'Share Location'}</span>
            </button>
            <button
              type="button"
              onClick={() => setShowJson((v) => !v)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10px] text-violet-300 hover:border-violet-400/55 transition-all"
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
                className="relative flex-1 mt-3 rounded-lg border border-slate-800/90 flex flex-col items-center justify-center p-4 text-center overflow-hidden"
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
                <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">ISP</span><span className="text-[#e2e8f0] text-right">{result.isp}</span></div>
                <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Organization</span><span className="text-[#e2e8f0] text-right">{result.org}</span></div>
                <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">ASN</span><span className="text-[#00f0ff] font-bold">{result.asn}</span></div>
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
                      flagged ? 'bg-[#140507] border-red-500/45 text-red-400' : 'bg-[#020408] border-slate-800/80 text-[#00ff88]'
                    }`}
                  >
                    <div className="font-bold">{label}</div>
                    <div className="text-[9px] mt-0.5">{flagged ? 'YES' : 'NO'}</div>
                  </div>
                ))}
              </div>
              <div className="space-y-1.5 text-[10.5px] pt-2 border-t border-slate-800/75">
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
              <pre className="p-3.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-72 custom-scrollbar">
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
            className="flex-1 bg-[#020408] border border-slate-800/90 rounded-lg px-3.5 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-violet-400/60 focus:outline-none"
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
          <p className="text-xs text-[#cbd5e1]">Enter an IP address or ASN above to query live WhoisXML netblock allocations.</p>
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
                    <p className="text-[10.5px] text-[#94a3b8] pt-1 border-t border-slate-800/75">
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
            <pre className="p-3.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-80 custom-scrollbar">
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
              className="w-full bg-[#020408] border border-slate-800/90 rounded-lg pl-9 pr-3 py-2.5 text-xs text-[#e2e8f0] placeholder-[#475569] focus:border-[#00f0ff]/60 focus:outline-none"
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
                    <div key={ns} className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#020408] border border-slate-800/85 text-xs text-[#dbeafe]">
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
                <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-800/80">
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
            <pre className="p-3.5 rounded-lg bg-[#020408] border border-slate-800/90 text-[10.5px] text-[#00f0ff] overflow-x-auto max-h-64 custom-scrollbar">
              {rawJson}
            </pre>
          </HudCard>
        </div>
      )}
    </div>
  );
};
