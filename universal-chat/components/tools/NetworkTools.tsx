import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Gauge,
  Activity,
  Globe,
  Network,
  Loader2,
  RefreshCw,
  MapPin,
  ShieldAlert,
  Server,
  Calendar,
  Mail,
  ChevronDown,
  ChevronUp,
  Code2,
  Share2,
  Check,
  Search,
  Radio,
} from 'lucide-react';
import {
  sanitizeTargetHost,
  isValidHostOrIp,
  isValidIp,
  hashString,
  safeApiGet,
  safeApiPost,
} from './toolTypes';
import { HudCard, CopyButton, DownloadButton, DataSourceStrip, RadialGauge } from './toolComponents';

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
  mode: 'live' | 'preview';
}

export const SpeedTestTool: React.FC = () => {
  const [stage, setStage] = useState<'idle' | 'latency' | 'download' | 'upload' | 'done'>('done');
  const [progress, setProgress] = useState(100);
  const [liveDown, setLiveDown] = useState(286.4);
  const [liveUp, setLiveUp] = useState(142.8);
  const [livePing, setLivePing] = useState(14);
  const [liveJitter, setLiveJitter] = useState(2.4);
  const [result, setResult] = useState<SpeedResult>({
    downloadMbps: 286.4,
    uploadMbps: 142.8,
    pingMs: 14,
    jitterMs: 2.4,
    serverName: 'Cloudflare Edge · LAX',
    serverLocation: 'Los Angeles, US',
    isp: 'Preview Fiber Node',
    testedAt: 'Ready to run',
    mode: 'preview',
  });
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) window.clearInterval(timerRef.current);
    };
  }, []);

  const startTest = useCallback(async () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    setStage('latency');
    setProgress(4);
    setLiveDown(0);
    setLiveUp(0);
    setLivePing(0);
    setLiveJitter(0);

    // Quick measure against local API endpoint for realistic latency hint
    const t0 = performance.now();
    const apiSeed = await safeApiGet<Partial<SpeedResult>>('/api/tools/speed-test');
    const measuredRtt = Math.max(4, Math.min(180, Math.round(performance.now() - t0)));

    const targetPing = apiSeed?.pingMs ?? measuredRtt;
    const targetJitter = apiSeed?.jitterMs ?? Number((1.2 + (measuredRtt % 9) * 0.4).toFixed(1));
    const targetDown = apiSeed?.downloadMbps ?? Number((180 + Math.random() * 220).toFixed(1));
    const targetUp = apiSeed?.uploadMbps ?? Number((75 + Math.random() * 140).toFixed(1));

    let tick = 0;
    const totalTicks = 48;
    timerRef.current = window.setInterval(() => {
      tick += 1;
      const pct = Math.min(100, Math.round((tick / totalTicks) * 100));
      setProgress(pct);

      if (tick <= 12) {
        setStage('latency');
        const ratio = tick / 12;
        setLivePing(Math.round(targetPing * ratio));
        setLiveJitter(Number((targetJitter * ratio).toFixed(1)));
      } else if (tick <= 32) {
        setStage('download');
        const ratio = (tick - 12) / 20;
        const wave = Math.sin(tick * 0.8) * 11;
        setLiveDown(Math.max(1, Number((targetDown * (1 - Math.pow(1 - ratio, 2.2)) + wave * (1 - ratio)).toFixed(1))));
      } else {
        setStage('upload');
        const ratio = (tick - 32) / 16;
        const wave = Math.cos(tick * 0.9) * 6;
        setLiveDown(targetDown);
        setLiveUp(Math.max(1, Number((targetUp * (1 - Math.pow(1 - ratio, 2)) + wave * (1 - ratio)).toFixed(1))));
      }

      if (tick >= totalTicks) {
        if (timerRef.current) window.clearInterval(timerRef.current);
        setLivePing(targetPing);
        setLiveJitter(targetJitter);
        setLiveDown(targetDown);
        setLiveUp(targetUp);
        setResult({
          downloadMbps: targetDown,
          uploadMbps: targetUp,
          pingMs: targetPing,
          jitterMs: targetJitter,
          serverName: apiSeed?.serverName || 'Cloudflare Edge · Auto',
          serverLocation: apiSeed?.serverLocation || 'Nearest POP',
          isp: apiSeed?.isp || 'Preview Telemetry Node',
          testedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
          mode: apiSeed?.mode === 'live' ? 'live' : 'preview',
        });
        setStage('done');
      }
    }, 55);
  }, []);

  const isRunning = stage === 'latency' || stage === 'download' || stage === 'upload';
  const grade = (thresholdGood: number, thresholdFair: number, value: number, lowerIsBetter = false) => {
    const ok = lowerIsBetter ? value <= thresholdGood : value >= thresholdGood;
    const fair = lowerIsBetter ? value <= thresholdFair : value >= thresholdFair;
    if (ok) return { label: 'Excellent', text: 'text-[#00ff88]' };
    if (fair) return { label: 'Good', text: 'text-[#00f0ff]' };
    return { label: 'Fair', text: 'text-[#ffaa00]' };
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label="Multi-stage RTT & throughput HUD"
        detail="Connect a dedicated Cloudflare Speed / NDT endpoint for ISP-grade live bandwidth tests"
      />

      <HudCard accent="cyan" className="p-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="text-xs font-bold text-[#e2e8f0] uppercase tracking-[0.16em]">
              {isRunning
                ? `Testing ${stage.toUpperCase()}...`
                : 'Bandwidth Telemetry Ready'}
            </div>
            <p className="text-[10.5px] text-[#94a3b8] mt-1">
              {result.serverName} · {result.serverLocation} · {result.testedAt}
            </p>
          </div>
          <button
            type="button"
            onClick={startTest}
            disabled={isRunning}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#031018] border border-[#00f0ff]/55 text-[#00f0ff] text-[11px] font-bold uppercase tracking-wider hover:border-[#00f0ff] hover:shadow-[0_0_20px_rgba(0,240,255,0.22)] transition-all disabled:opacity-50"
          >
            {isRunning ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
            {isRunning ? 'Running...' : stage === 'done' ? 'Re-Run Test' : 'Start Speed Test'}
          </button>
        </div>

        {/* Stage Bar */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-[10px]">
            {(['latency', 'download', 'upload'] as const).map((step, idx) => {
              const active = stage === step;
              const passed =
                stage === 'done' ||
                (step === 'latency' && (stage === 'download' || stage === 'upload')) ||
                (step === 'download' && stage === 'upload');
              return (
                <span
                  key={step}
                  className={`font-bold uppercase tracking-wider ${
                    active ? 'text-[#00f0ff]' : passed ? 'text-[#00ff88]' : 'text-[#475569]'
                  }`}
                >
                  0{idx + 1}. {step}
                </span>
              );
            })}
            <span className="tabular-nums text-[#94a3b8]">{progress}%</span>
          </div>
          <div className="h-2 rounded-full bg-[#020408] border border-slate-800/90 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#00f0ff] via-violet-400 to-[#00ff88] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Dual Gauges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
          <div className="flex flex-col items-center p-4 rounded-xl bg-[#020408]/80 border border-slate-800/80">
            <RadialGauge
              value={liveDown}
              max={500}
              label="Download Speed"
              unit="Mbps"
              sublabel={grade(100, 35, liveDown).label}
              colorHex="#00f0ff"
              size={168}
            />
          </div>
          <div className="flex flex-col items-center p-4 rounded-xl bg-[#020408]/80 border border-slate-800/80">
            <RadialGauge
              value={liveUp}
              max={300}
              label="Upload Speed"
              unit="Mbps"
              sublabel={grade(50, 15, liveUp).label}
              colorHex="#00ff88"
              size={168}
            />
          </div>
        </div>
      </HudCard>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <HudCard accent="cyan" className="p-4 space-y-1">
          <div className="text-[10px] text-[#64748b]">Ping Latency</div>
          <div className="text-2xl font-bold tabular-nums text-[#00f0ff]">{livePing} ms</div>
          <div className={`text-[10px] font-semibold ${grade(30, 60, livePing, true).text}`}>
            {grade(30, 60, livePing, true).label}
          </div>
        </HudCard>
        <HudCard accent="violet" className="p-4 space-y-1">
          <div className="text-[10px] text-[#64748b]">Jitter</div>
          <div className="text-2xl font-bold tabular-nums text-violet-300">{liveJitter.toFixed(1)} ms</div>
          <div className={`text-[10px] font-semibold ${grade(5, 15, liveJitter, true).text}`}>
            {grade(5, 15, liveJitter, true).label}
          </div>
        </HudCard>
        <HudCard accent="emerald" className="p-4 space-y-1">
          <div className="text-[10px] text-[#64748b]">4K Streaming</div>
          <div className="text-lg font-bold text-[#00ff88] mt-1">
            {liveDown >= 25 ? 'Smooth' : 'Limited'}
          </div>
          <div className="text-[10px] text-[#94a3b8]">Needs ≥25 Mbps</div>
        </HudCard>
        <HudCard accent="amber" className="p-4 space-y-1">
          <div className="text-[10px] text-[#64748b]">Gaming / Calls</div>
          <div className="text-lg font-bold text-[#ffaa00] mt-1">
            {livePing <= 45 && liveJitter <= 10 ? 'Optimal' : 'Moderate'}
          </div>
          <div className="text-[10px] text-[#94a3b8]">Target &lt;45 ms ping</div>
        </HudCard>
      </div>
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
  mode: 'live' | 'preview';
}

function buildPingFallback(host: string): PingResult {
  const h = hashString(host);
  const offline = /(offline|dead|unreachable)/i.test(host);
  const base = offline ? 0 : 12 + (h % 68);
  const samples = offline
    ? [0, 0, 0, 0, 0, 0]
    : Array.from({ length: 6 }, (_, i) => Math.max(4, base + (((h + i * 19) % 17) - 8)));
  const minMs = offline ? 0 : Math.min(...samples);
  const maxMs = offline ? 0 : Math.max(...samples);
  const avgMs = offline ? 0 : Math.round(samples.reduce((a, b) => a + b, 0) / samples.length);
  return {
    host,
    reachable: !offline,
    avgMs,
    minMs,
    maxMs,
    packetLossPct: offline ? 100 : h % 9 === 0 ? 16.7 : 0,
    samples,
    checkedAt: new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC',
    mode: 'preview',
  };
}

export const PingTestTool: React.FC = () => {
  const [host, setHost] = useState('cloudflare.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<PingResult>(() => buildPingFallback('cloudflare.com'));

  const runPing = useCallback(async (raw?: string) => {
    const cleaned = sanitizeTargetHost(raw ?? host);
    if (!isValidHostOrIp(cleaned)) {
      setError('Enter a valid hostname or IP address.');
      return;
    }
    setError('');
    setHost(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<PingResult>('/api/tools/ping-test', { host: cleaned });
    const resolved = apiData && typeof apiData.avgMs === 'number' ? apiData : buildPingFallback(cleaned);
    setResult(resolved);
    setLoading(false);
  }, [host]);

  const rating = !result.reachable
    ? { label: 'Unreachable', pct: 0, bar: 'bg-red-500', text: 'text-red-400' }
    : result.avgMs < 50
      ? { label: 'Excellent (<50 ms)', pct: 95, bar: 'bg-[#00ff88]', text: 'text-[#00ff88]' }
      : result.avgMs < 100
        ? { label: 'Good (50–100 ms)', pct: 72, bar: 'bg-[#00f0ff]', text: 'text-[#00f0ff]' }
        : result.avgMs < 180
          ? { label: 'Fair (100–180 ms)', pct: 48, bar: 'bg-[#ffaa00]', text: 'text-[#ffaa00]' }
          : { label: 'Poor (>180 ms)', pct: 25, bar: 'bg-red-400', text: 'text-red-400' };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live reachability probe active'
            : 'Preview latency probe — configure external ICMP/HTTP probe worker on /api/tools/ping-test'
        }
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
          {['cloudflare.com', '1.1.1.1', '8.8.8.8', 'github.com', 'google.com'].map((preset) => (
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

      <HudCard accent="emerald" className="p-5 space-y-4">
        <div className="flex items-center justify-between text-xs">
          <span className="font-bold text-[#e2e8f0] uppercase tracking-[0.14em]">Performance Assessment</span>
          <span className={`font-bold ${rating.text}`}>{rating.label}</span>
        </div>
        <div className="h-2.5 rounded-full bg-[#020408] border border-slate-800/90 overflow-hidden">
          <div className={`h-full rounded-full transition-all duration-500 ${rating.bar}`} style={{ width: `${rating.pct}%` }} />
        </div>
        <div className="grid grid-cols-6 gap-2 pt-1">
          {result.samples.map((ms, idx) => (
            <div key={idx} className="p-2.5 rounded-lg bg-[#020408] border border-slate-800/80 text-center">
              <div className="text-[9px] text-[#64748b]">#{idx + 1}</div>
              <div className="text-xs font-bold tabular-nums text-[#00f0ff] mt-0.5">{result.reachable ? `${ms}ms` : 'timeout'}</div>
            </div>
          ))}
        </div>
      </HudCard>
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
  mode: 'live' | 'preview';
}

function buildIpInfoFallback(ip: string): IpInfoResult {
  if (ip === '1.1.1.1') {
    return {
      ip: '1.1.1.1',
      version: 'IPv4',
      city: 'San Francisco',
      region: 'California',
      country: 'United States',
      countryCode: 'US',
      postal: '94107',
      timezone: 'America/Los_Angeles',
      latitude: 37.7749,
      longitude: -122.4194,
      isp: 'Cloudflare, Inc.',
      org: 'APNIC and Cloudflare DNS Resolver',
      asn: 'AS13335',
      domain: 'one.one.one.one',
      security: { vpn: false, proxy: false, tor: false, hosting: true, threatLevel: 'Low' },
      abuse: { name: 'Cloudflare Abuse', email: 'abuse@cloudflare.com', phone: '+1-650-319-8930', network: '1.1.1.0/24' },
      mode: 'preview',
    };
  }
  const h = hashString(ip);
  const isTor = ip.startsWith('185.220.');
  const isHosting = isTor || h % 2 === 0;
  return {
    ip,
    version: ip.includes(':') ? 'IPv6' : 'IPv4',
    city: isTor ? 'Frankfurt' : h % 2 === 0 ? 'Ashburn' : 'Seattle',
    region: isTor ? 'Hesse' : h % 2 === 0 ? 'Virginia' : 'Washington',
    country: isTor ? 'Germany' : 'United States',
    countryCode: isTor ? 'DE' : 'US',
    postal: isTor ? '60311' : '20147',
    timezone: isTor ? 'Europe/Berlin' : 'America/New_York',
    latitude: isTor ? 50.1109 : 39.0438,
    longitude: isTor ? 8.6821 : -77.4874,
    isp: isTor ? 'Tor Exit Operator Network' : 'Global Transit Backbone',
    org: isTor ? 'Privacy Relay Association' : 'Autonomous Edge Provider',
    asn: isTor ? 'AS205100' : `AS${13000 + (h % 50000)}`,
    domain: isTor ? 'tor-exit.example.net' : 'edge-node.example.net',
    security: {
      vpn: h % 5 === 0,
      proxy: isTor || h % 7 === 0,
      tor: isTor,
      hosting: isHosting,
      threatLevel: isTor ? 'High' : h % 4 === 0 ? 'Medium' : 'Low',
    },
    abuse: {
      name: isTor ? 'Network Abuse Desk' : 'RIPE/ARIN Abuse Team',
      email: isTor ? 'abuse@example-relay.net' : 'abuse@example-transit.net',
      phone: '+1-800-555-0199',
      network: `${ip.split('.').slice(0, 3).join('.')}.0/24`,
    },
    mode: 'preview',
  };
}

export const IpInfoTool: React.FC = () => {
  const [ipInput, setIpInput] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showJson, setShowJson] = useState(false);
  const [sharedCopied, setSharedCopied] = useState(false);
  const [result, setResult] = useState<IpInfoResult>(() => buildIpInfoFallback('1.1.1.1'));

  const lookupIp = useCallback(async (raw?: string) => {
    const cleaned = (raw ?? ipInput).trim();
    if (!isValidIp(cleaned)) {
      setError('Enter a valid IPv4 or IPv6 address.');
      return;
    }
    setError('');
    setIpInput(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<IpInfoResult>('/api/tools/ip-info', { ip: cleaned });
    const resolved = apiData && apiData.ip ? apiData : buildIpInfoFallback(cleaned);
    setResult(resolved);
    setLoading(false);
  }, [ipInput]);

  useEffect(() => {
    // Auto-detect visitor IP via existing internal endpoint once on mount
    let active = true;
    (async () => {
      const intel = await safeApiGet<{ ip?: string }>('/api/visitor-intelligence');
      const detected = intel?.ip?.split(' ')[0]?.trim();
      if (active && detected && isValidIp(detected) && detected !== '127.0.0.1') {
        setIpInput(detected);
        const apiData = await safeApiPost<IpInfoResult>('/api/tools/ip-info', { ip: detected });
        if (active) {
          setResult(apiData && apiData.ip ? apiData : buildIpInfoFallback(detected));
        }
      }
    })();
    return () => {
      active = false;
    };
  }, []);

  const formattedAddress = `${result.city}, ${result.region} ${result.postal}, ${result.country}`;
  const rawJson = JSON.stringify(result, null, 2);
  const activeFlags = Object.entries({
    VPN: result.security.vpn,
    Proxy: result.security.proxy,
    Tor: result.security.tor,
    Hosting: result.security.hosting,
  }).filter(([, v]) => v);

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live IP intelligence provider active'
            : 'Preview IP dossier — set IPINFO_TOKEN on server for live geolocation & privacy flags'
        }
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
            placeholder="Enter IP address (e.g., 1.1.1.1, 8.8.8.8, 185.220.101.1)"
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
        {error && <p className="text-[11px] text-red-400">{error}</p>}
      </HudCard>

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
            Detected flags: {activeFlags.map(([k]) => k).join(', ')}. Consider step-up authentication or rate limiting for sensitive endpoints.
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

        {/* Dark Map Placeholder ready for Google Maps API key later */}
        <HudCard accent="cyan" className="p-5 flex flex-col justify-between min-h-[188px] overflow-hidden">
          <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[0.14em] text-[#00f0ff]">
            <span className="flex items-center gap-2"><Globe size={14} /> Geo Radar Preview</span>
            <span className="text-[9.5px] font-normal text-[#64748b]">Map Slot</span>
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
            <div className="text-[9.5px] text-[#64748b] mt-2">
              Dark map canvas ready for Google Maps API key integration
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
    </div>
  );
};

// ─────────────────────────────────────────────────────────────────────────────
// 9. IP Netblocks (/tools/ip-netblocks)
// ─────────────────────────────────────────────────────────────────────────────
interface NetblockResult {
  query: string;
  range: string;
  cidr: string;
  size: number;
  netname: string;
  status: string;
  asn: string;
  orgId: string;
  organization: string;
  country: string;
  abuseEmail: string;
  created: string;
  updated: string;
  related: Array<{ cidr: string; netname: string; size: number; asn: string }>;
  mode: 'live' | 'preview';
}

function buildNetblockFallback(query: string): NetblockResult {
  const isCf = query.startsWith('1.1.1') || query.includes('cloudflare');
  const h = hashString(query);
  const parts = isValidIp(query) && !query.includes(':') ? query.split('.') : ['104', String(16 + (h % 20)), '0', '0'];
  const prefixBase = `${parts[0]}.${parts[1]}.0.0`;
  return {
    query,
    range: isCf ? '1.1.1.0 - 1.1.1.255' : `${prefixBase} - ${parts[0]}.${parts[1]}.255.255`,
    cidr: isCf ? '1.1.1.0/24' : `${prefixBase}/16`,
    size: isCf ? 256 : 65536,
    netname: isCf ? 'APNIC-LABS' : `NET-${parts[0]}-${parts[1]}-GLOBAL`,
    status: 'ALLOCATED PORTABLE',
    asn: isCf ? 'AS13335' : `AS${13000 + (h % 45000)}`,
    orgId: isCf ? 'CLOUD14-ARIN' : `ORG-${(h % 9000) + 1000}`,
    organization: isCf ? 'Cloudflare, Inc.' : 'Autonomous Edge Backbone Corp.',
    country: 'US',
    abuseEmail: isCf ? 'abuse@cloudflare.com' : 'abuse@example-netblock.net',
    created: isCf ? '2011-08-11' : '2017-03-22',
    updated: '2025-10-14',
    related: [
      { cidr: isCf ? '1.0.0.0/24' : `${parts[0]}.${(Number(parts[1]) + 1) % 255}.0.0/16`, netname: isCf ? 'CLOUDFLARE-DNS' : 'ADJACENT-EDGE-01', size: isCf ? 256 : 65536, asn: isCf ? 'AS13335' : `AS${13000 + (h % 45000)}` },
      { cidr: isCf ? '104.16.0.0/13' : `${parts[0]}.${(Number(parts[1]) + 2) % 255}.0.0/16`, netname: isCf ? 'CLOUDFLARENET' : 'TRANSIT-POOL-02', size: isCf ? 524288 : 65536, asn: isCf ? 'AS13335' : `AS${13000 + (h % 45000)}` },
      { cidr: isCf ? '172.64.0.0/13' : `${parts[0]}.0.0.0/12`, netname: isCf ? 'CLOUDFLARE-ANYCAST' : 'REGIONAL-ALLOC-03', size: isCf ? 524288 : 1048576, asn: isCf ? 'AS13335' : `AS${13000 + (h % 45000)}` },
    ],
    mode: 'preview',
  };
}

export const IpNetblocksTool: React.FC = () => {
  const [query, setQuery] = useState('1.1.1.1');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [showRelated, setShowRelated] = useState(true);
  const [result, setResult] = useState<NetblockResult>(() => buildNetblockFallback('1.1.1.1'));

  const runLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleaned = sanitizeTargetHost(query);
    if (!isValidHostOrIp(cleaned) && !/^AS\d+$/i.test(cleaned)) {
      setError('Enter a valid IP address, domain, or ASN (e.g., 1.1.1.1 or AS13335).');
      return;
    }
    setError('');
    setQuery(cleaned);
    setLoading(true);
    const apiData = await safeApiPost<NetblockResult>('/api/tools/ip-netblocks', { query: cleaned });
    const resolved = apiData && apiData.cidr ? apiData : buildNetblockFallback(cleaned);
    setResult(resolved);
    setLoading(false);
  };

  return (
    <div className="space-y-5">
      <DataSourceStrip
        mode={result.mode}
        label={
          result.mode === 'live'
            ? 'Live RDAP / netblock ownership lookup active'
            : 'Preview netblock dossier — configure WHOISXML_API_KEY on server for live allocation data'
        }
      />

      <HudCard accent="violet" className="p-5 space-y-3">
        <form onSubmit={runLookup} className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="IP, CIDR, or ASN (e.g., 1.1.1.1, 8.8.8.8, AS13335)"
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <HudCard accent="violet" className="p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-violet-300">Netblock Information</h3>
            <CopyButton value={result.cidr} label="Copy CIDR" compact />
          </div>
          <div className="space-y-2 text-[11px]">
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">IP Range</span><span className="text-[#e2e8f0] tabular-nums">{result.range}</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">CIDR</span><span className="text-[#00f0ff] font-bold tabular-nums">{result.cidr}</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Range Size</span><span className="text-[#00ff88] tabular-nums">{result.size.toLocaleString()} IPs</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Netname</span><span className="text-[#e2e8f0]">{result.netname}</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#64748b]">Status</span><span className="text-[#ffaa00]">{result.status}</span></div>
          </div>
        </HudCard>

        <HudCard accent="cyan" className="p-5 space-y-3">
          <h3 className="text-xs font-bold uppercase tracking-[0.14em] text-[#00f0ff]">Organization & ASN</h3>
          <div className="space-y-2 text-[11px]">
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Organization</span><span className="text-[#e2e8f0] text-right">{result.organization}</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Org ID</span><span className="text-[#cbd5e1]">{result.orgId}</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">ASN Route</span><span className="text-[#00f0ff] font-bold">{result.asn}</span></div>
            <div className="flex justify-between gap-2 border-b border-slate-800/70 pb-1.5"><span className="text-[#64748b]">Country</span><span className="text-[#e2e8f0]">{result.country}</span></div>
            <div className="flex justify-between gap-2"><span className="text-[#64748b]">Abuse Email</span><span className="text-[#00ff88]">{result.abuseEmail}</span></div>
          </div>
        </HudCard>
      </div>

      <HudCard accent="emerald" className="p-4 flex flex-wrap items-center justify-between gap-4 text-[11px]">
        <div className="flex items-center gap-2">
          <Calendar size={14} className="text-[#00ff88]" />
          <span className="text-[#64748b]">Allocated:</span>
          <span className="text-[#e2e8f0] tabular-nums font-semibold">{result.created}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[#64748b]">Last Updated:</span>
          <span className="text-[#00f0ff] tabular-nums font-semibold">{result.updated}</span>
        </div>
        <DownloadButton
          filename={`netblock-${result.asn}.json`}
          content={JSON.stringify(result, null, 2)}
          mime="application/json"
          label="Export JSON"
        />
      </HudCard>

      <HudCard accent="violet" className="p-5 space-y-3">
        <button
          type="button"
          onClick={() => setShowRelated((v) => !v)}
          className="w-full flex items-center justify-between text-left"
        >
          <span className="text-xs font-bold uppercase tracking-[0.14em] text-[#e2e8f0]">
            Related Netblocks ({result.related.length})
          </span>
          {showRelated ? <ChevronUp size={15} className="text-[#94a3b8]" /> : <ChevronDown size={15} className="text-[#94a3b8]" />}
        </button>
        {showRelated && (
          <div className="divide-y divide-slate-800/80 pt-1">
            {result.related.map((block) => (
              <div key={block.cidr} className="py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div>
                  <span className="text-[#00f0ff] font-bold tabular-nums">{block.cidr}</span>
                  <span className="text-[#64748b] ml-2">· {block.netname}</span>
                </div>
                <div className="text-[#94a3b8] tabular-nums">
                  {block.size.toLocaleString()} IPs · <span className="text-violet-300">{block.asn}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </HudCard>
    </div>
  );
};
