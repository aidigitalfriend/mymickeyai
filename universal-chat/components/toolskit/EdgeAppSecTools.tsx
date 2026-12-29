'use client';

import React, { useState } from 'react';
import { Loader2, Search, Play } from 'lucide-react';
import {
  HudCard,
  MetricTile,
  SeverityBadge,
  CopyExportBar,
  ErrorBanner,
  InfoBanner,
  AiAdvisorBox,
  toolskitPost,
} from './ToolsKitShared';

const INPUT_CLS =
  'w-full bg-black/30 border border-white/15 rounded-lg px-3 py-2 text-xs text-[#e2e8f0] placeholder-zinc-500 focus:border-cyan-400/55 focus:outline-none';
const BTN_CLS =
  'inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-cyan-950/45 border border-cyan-400/50 text-xs font-bold uppercase tracking-[0.14em] text-cyan-200 hover:bg-cyan-900/50 disabled:opacity-50 transition-all';

// 21. WAFManager (Dynamic OWASP CRS Tester + Dynamic Rule Compiler)
export const WAFManagerModule: React.FC = () => {
  const [payload, setPayload] = useState("/api/search?q=' UNION SELECT username,password FROM users--");
  const sigs = [
    { id: 'CRS-942100', name: 'SQL Injection', expr: '(http.request.uri.query contains "UNION SELECT" or http.request.uri.query contains "OR 1=1")', re: /(?:union\s+select|'\s*or\s*1=1|sleep\(|benchmark\(|--\s*$)/i },
    { id: 'CRS-941100', name: 'Cross-Site Scripting (XSS)', expr: '(http.request.uri.query contains "<script" or http.request.uri.query contains "onerror=")', re: /<script|javascript:|onerror\s*=|onload\s*=/i },
    { id: 'CRS-930100', name: 'Path Traversal / LFI', expr: '(http.request.uri.path contains "../" or http.request.uri.path contains "/etc/passwd")', re: /\.\.\/|\.\.\\|\/etc\/passwd|\/proc\/self/i },
    { id: 'CRS-932100', name: 'Remote Command Execution', expr: '(http.request.uri.query matches ";\\s*(cat|ls|wget|curl|sh|bash)")', re: /;\s*(?:cat|ls|wget|curl|sh|bash|nc)\b|\$\([^)]+\)/i },
    { id: 'CRS-931100', name: 'SSRF Metadata Probe', expr: '(http.request.uri.query contains "169.254.169.254" or http.request.uri.query contains "127.0.0.1")', re: /169\.254\.169\.254|metadata\.google\.internal|127\.0\.0\.1/i },
  ];
  const matched = sigs.filter((s) => s.re.test(payload));
  const escapedSnippet = payload.trim().slice(0, 60).replace(/"/g, '\\"');
  const cfRule = matched.length > 0
    ? matched.map((m) => m.expr).join(' or ')
    : `(http.request.uri contains "${escapedSnippet}")`;

  return (
    <div className="space-y-4">
      <HudCard title="WAFManager — OWASP CRS Payload Tester & Rule Builder" accent="red">
        <textarea className={`${INPUT_CLS} min-h-[84px] font-mono`} value={payload} onChange={(e) => setPayload(e.target.value)} />
        <div className="grid grid-cols-2 gap-3">
          <MetricTile label="Action" value={matched.length > 0 ? 'BLOCK' : 'ALLOW'} tone={matched.length > 0 ? 'red' : 'emerald'} />
          <MetricTile label="Matched Rules" value={matched.length} tone="amber" />
        </div>
        {matched.map((m) => (
          <div key={m.id} className="flex items-center justify-between p-2.5 rounded-lg bg-black/30 border border-red-400/30 text-xs">
            <span className="font-bold text-red-300">{m.id} — {m.name}</span>
            <SeverityBadge level="BLOCKED" />
          </div>
        ))}
      </HudCard>
      <HudCard title="Cloudflare WAF Expression Export" accent="cyan" right={<CopyExportBar text={cfRule} filename="cloudflare-waf-rule.txt" />}>
        <pre className="text-xs text-cyan-200 font-mono whitespace-pre-wrap">{cfRule}</pre>
      </HudCard>
    </div>
  );
};

// 22. APIShield
export const APIShieldModule: React.FC = () => {
  const [endpoint, setEndpoint] = useState('https://mymickey.ai/api/health');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const audit = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: endpoint, includeExtras: false });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="APIShield — Live Public API Endpoint Security Auditor" accent="cyan">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={endpoint} onChange={(e) => setEndpoint(e.target.value)} placeholder="https://api.example.com/v1/health" />
          <button type="button" disabled={loading} onClick={audit} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Audit Endpoint
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title="API Security Telemetry" accent="cyan" right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename="apishield-audit.json" mime="application/json" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="HTTP Status" value={Number(data.httpStatus || 0)} tone="emerald" />
            <MetricTile label="Latency" value={`${Number(data.latencyMs || 0)} ms`} tone="cyan" />
            <MetricTile label="CORS Wildcard" value={(data.cors as Record<string, unknown>)?.wildcardRisk ? 'YES (RISK)' : 'SAFE'} tone={(data.cors as Record<string, unknown>)?.wildcardRisk ? 'amber' : 'emerald'} />
            <MetricTile label="Header Grade" value={String(data.grade || 'N/A')} tone="violet" />
          </div>
          <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-72">{JSON.stringify({ cors: data.cors, rateLimitHeaders: data.rateLimitHeaders, headers: data.headers }, null, 2)}</pre>
        </HudCard>
      )}
    </div>
  );
};

// 23. BotMitigation
export const BotMitigationModule: React.FC = () => {
  const [domain, setDomain] = useState('https://mymickey.ai');
  const [ua, setUa] = useState('Mozilla/5.0 (compatible; GPTBot/1.0; +https://openai.com/gptbot)');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const isBotUa = /bot|crawler|spider|headless|puppeteer|playwright|curl|wget|python-requests|scrapy/i.test(ua);

  const inspect = async () => {
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: domain });
    setLoading(false);
    if (res.ok) setData(res.data);
  };

  return (
    <div className="space-y-4">
      <HudCard title="BotMitigation — Crawler Policy & User-Agent Classifier" accent="amber">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="https://example.com" />
          <button type="button" disabled={loading} onClick={inspect} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Inspect robots.txt
          </button>
        </div>
        <input className={INPUT_CLS} value={ua} onChange={(e) => setUa(e.target.value)} placeholder="Paste User-Agent string to classify..." />
        <InfoBanner ok={!isBotUa} message={isBotUa ? 'Automated Bot / Headless / CLI Client signature detected in User-Agent.' : 'User-Agent matches a standard interactive browser profile.'} />
      </HudCard>
      {data && (
        <HudCard title="Live Crawler & Bot Shield Findings" accent="amber">
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="robots.txt" value={data.robotsTxtPresent ? 'PRESENT' : 'MISSING'} tone={data.robotsTxtPresent ? 'emerald' : 'amber'} />
            <MetricTile label="AI Bots Blocked" value={((data.aiBotsBlocked as string[]) || []).length} tone="cyan" />
            <MetricTile label="Edge WAF" value={((data.cdnSignals as string[]) || [])[0] || 'Direct'} tone="violet" />
          </div>
          {Boolean(data.robotsTxtPreview) && (
            <pre className="text-[11px] text-zinc-200 bg-black/30 p-3 rounded-lg border border-white/10 max-h-56 overflow-y-auto">{String(data.robotsTxtPreview)}</pre>
          )}
        </HudCard>
      )}
    </div>
  );
};

// 24. DDoSDefender
export const DDoSDefenderModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [rps, setRps] = useState('120');
  const [burst, setBurst] = useState('250');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);

  const checkEdge = async () => {
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target: domain, includeExtras: false });
    setLoading(false);
    if (res.ok) setData(res.data);
  };

  const nginxCfg = `limit_req_zone $binary_remote_addr zone=edge_guard:20m rate=${Math.max(1, Number(rps) || 60)}r/s;\nserver {\n  location /api/ {\n    limit_req zone=edge_guard burst=${Math.max(1, Number(burst) || 120)} nodelay;\n    limit_req_status 429;\n  }\n}`;

  return (
    <div className="space-y-4">
      <HudCard title="DDoSDefender — Edge Anycast Shield & Rate-Limit Modeler" accent="red">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="domain.com" />
          <button type="button" disabled={loading} onClick={checkEdge} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Inspect CDN / Edge Layer
          </button>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1 text-[10px] text-zinc-400"><span>Sustained Rate (req/sec)</span><input className={INPUT_CLS} type="number" value={rps} onChange={(e) => setRps(e.target.value)} /></label>
          <label className="space-y-1 text-[10px] text-zinc-400"><span>Burst Queue Capacity</span><input className={INPUT_CLS} type="number" value={burst} onChange={(e) => setBurst(e.target.value)} /></label>
        </div>
      </HudCard>
      {data && (
        <HudCard title="Live Edge Layer Detection" accent="emerald">
          <div className="grid grid-cols-3 gap-3">
            <MetricTile label="CDN / WAF" value={((data.cdnSignals as string[]) || []).join(', ') || 'Origin Exposed'} tone={((data.cdnSignals as string[]) || []).length > 0 ? 'emerald' : 'red'} />
            <MetricTile label="Latency" value={`${Number(data.latencyMs || 0)} ms`} tone="cyan" />
            <MetricTile label="Resolved IPs" value={(((data.dns as Record<string, unknown>)?.ips as string[]) || []).length} tone="violet" />
          </div>
        </HudCard>
      )}
      <HudCard title="Generated Rate-Limit Config" accent="cyan" right={<CopyExportBar text={nginxCfg} filename="ddos-ratelimit.conf" />}>
        <pre className="text-xs text-cyan-200 font-mono whitespace-pre-wrap">{nginxCfg}</pre>
      </HudCard>
    </div>
  );
};

// 25. SSLMonitor (Live crt.sh Certificate Transparency + HSTS + CAA)
export const SSLMonitorModule: React.FC = () => {
  const [domain, setDomain] = useState('mymickey.ai');
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<Record<string, unknown> | null>(null);
  const [error, setError] = useState('');

  const scan = async () => {
    setError('');
    setLoading(true);
    const res = await toolskitPost<Record<string, unknown>>('/api/toolskit/ssl-monitor', { domain });
    setLoading(false);
    if (!res.ok) { setError(res.error); return; }
    setData(res.data);
  };

  const certs = (data?.certificates as Array<{ commonName: string; issuer: string; notAfter: string; daysRemaining: number | null; active: boolean }>) || [];

  return (
    <div className="space-y-4">
      <HudCard title="SSLMonitor — Live Certificate Transparency & TLS Auditor" accent="emerald">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="example.com" />
          <button type="button" disabled={loading} onClick={scan} className={BTN_CLS}>
            {loading ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Check Certificates
          </button>
        </div>
        {error && <ErrorBanner message={error} />}
      </HudCard>
      {data && (
        <HudCard title={`TLS Posture — ${String(data.domain || '')}`} accent="emerald" right={<CopyExportBar text={JSON.stringify(data, null, 2)} filename={`ssl-${domain}.json`} mime="application/json" />}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <MetricTile label="HTTPS Live" value={data.httpsReachable ? 'ACTIVE' : 'DOWN'} tone={data.httpsReachable ? 'emerald' : 'red'} />
            <MetricTile label="HSTS Preload" value={data.hstsPreloadReady ? 'READY' : 'PARTIAL'} tone={data.hstsPreloadReady ? 'emerald' : 'amber'} />
            <MetricTile label="CT Certs Logged" value={certs.length} tone="cyan" />
            <MetricTile label="CAA Records" value={((data.caaRecords as string[]) || []).length} tone="violet" />
          </div>
          <div className="space-y-1.5 max-h-72 overflow-y-auto">
            {certs.map((c, idx) => (
              <div key={idx} className="flex flex-wrap items-center justify-between gap-2 p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
                <div className="min-w-0">
                  <div className="font-bold text-white truncate">{c.commonName}</div>
                  <div className="text-[10.5px] text-zinc-400 truncate max-w-md">{c.issuer} · Expires {c.notAfter.slice(0, 10)}</div>
                </div>
                <SeverityBadge level={c.active ? `${c.daysRemaining}D LEFT` : 'EXPIRED'} />
              </div>
            ))}
          </div>
        </HudCard>
      )}
    </div>
  );
};

// 26. BlueTeamAI (Sigma + YARA Rule Builder)
export const BlueTeamAIModule: React.FC = () => {
  const [ruleTitle, setRuleTitle] = useState('Suspicious PowerShell Encoded Command');
  const [mitreId, setMitreId] = useState('T1059.001');
  const [iocString, setIocString] = useState('-EncodedCommand');
  const sigma = `title: ${ruleTitle}\nstatus: experimental\nlogsource:\n  category: process_creation\n  product: windows\ndetection:\n  selection:\n    CommandLine|contains:\n      - '${iocString}'\n  condition: selection\nlevel: high\ntags:\n  - attack.execution\n  - attack.${mitreId.toLowerCase()}`;
  const yara = `rule ${ruleTitle.replace(/[^a-zA-Z0-9]/g, '_')}\n{\n  meta:\n    mitre = "${mitreId}"\n    author = "My Mickey AI BlueTeam"\n  strings:\n    $ioc = "${iocString}" ascii wide nocase\n  condition:\n    $ioc\n}`;

  return (
    <div className="space-y-4">
      <HudCard title="BlueTeamAI — Sigma & YARA Detection Builder" accent="cyan">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          <input className={INPUT_CLS} value={ruleTitle} onChange={(e) => setRuleTitle(e.target.value)} placeholder="Detection title" />
          <input className={INPUT_CLS} value={mitreId} onChange={(e) => setMitreId(e.target.value)} placeholder="MITRE ID (e.g. T1059.001)" />
          <input className={INPUT_CLS} value={iocString} onChange={(e) => setIocString(e.target.value)} placeholder="IOC / artifact string" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <HudCard title="Sigma YAML" accent="cyan" right={<CopyExportBar text={sigma} filename="detection.sigma.yml" />}>
            <pre className="text-[11px] text-cyan-200 font-mono whitespace-pre-wrap">{sigma}</pre>
          </HudCard>
          <HudCard title="YARA Rule" accent="emerald" right={<CopyExportBar text={yara} filename="detection.yar" />}>
            <pre className="text-[11px] text-emerald-200 font-mono whitespace-pre-wrap">{yara}</pre>
          </HudCard>
        </div>
      </HudCard>
      <AiAdvisorBox
        toolName="BlueTeamAI"
        buttonLabel="Expand KQL & Splunk Hunting Queries"
        contextPrompt={`Generate defensive KQL (Microsoft Sentinel) and Splunk SPL threat-hunting queries for "${ruleTitle}" (${mitreId}) matching indicator "${iocString}".`}
      />
    </div>
  );
};

// 27. SIEMCommander
export const SIEMCommanderModule: React.FC = () => {
  const [raw, setRaw] = useState(
    `{"ts":"2026-12-29T10:00:01Z","level":"ERROR","ip":"203.0.113.45","event":"auth_failed","status":401}\n{"ts":"2026-12-29T10:00:05Z","level":"WARN","ip":"203.0.113.45","event":"rate_limit","status":429}\n{"ts":"2026-12-29T10:01:12Z","level":"INFO","ip":"198.51.100.12","event":"login_ok","status":200}`,
  );
  const [filter, setFilter] = useState('ERROR');
  const events = raw.split(/\r?\n/).filter(Boolean).map((line) => {
    try { return JSON.parse(line) as Record<string, unknown>; }
    catch { return { raw: line }; }
  });
  const matched = events.filter((e) => !filter.trim() || JSON.stringify(e).toLowerCase().includes(filter.toLowerCase()));

  return (
    <div className="space-y-4">
      <HudCard title="SIEMCommander — Structured Log Query Workbench" accent="violet">
        <textarea className={`${INPUT_CLS} min-h-[110px] font-mono`} value={raw} onChange={(e) => setRaw(e.target.value)} />
        <input className={INPUT_CLS} value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Query filter (e.g. ERROR, 401, 203.0.113.45)..." />
        <div className="grid grid-cols-2 gap-3">
          <MetricTile label="Total Events" value={events.length} tone="cyan" />
          <MetricTile label="Matched" value={matched.length} tone="violet" />
        </div>
      </HudCard>
      <HudCard title="Query Results" accent="cyan" right={<CopyExportBar text={JSON.stringify(matched, null, 2)} filename="siem-results.json" mime="application/json" />}>
        <pre className="text-[11px] text-zinc-200 overflow-x-auto max-h-64">{JSON.stringify(matched, null, 2)}</pre>
      </HudCard>
    </div>
  );
};

// 28. SOAREngine (Live Multi-Step Enrichment Playbook Runner)
export const SOAREngineModule: React.FC = () => {
  const [target, setTarget] = useState('mymickey.ai');
  const [running, setRunning] = useState(false);
  const [steps, setSteps] = useState<Array<{ name: string; status: string; summary: string }>>([]);

  const executePlaybook = async () => {
    setRunning(true);
    setSteps([{ name: '1. DNS Firewall & Resolution', status: 'RUNNING', summary: 'Querying live DoH resolvers...' }]);
    const dns = await toolskitPost<Record<string, unknown>>('/api/toolskit/dns-firewall', { domain: target });
    const s1 = { name: '1. DNS Firewall & Resolution', status: dns.ok ? String(dns.data.threatVerdict || 'CLEAN') : 'ERROR', summary: dns.ok ? `DNSSEC=${String(dns.data.dnssecValidated)}` : dns.error };
    setSteps([s1, { name: '2. Web Surface & TLS Probe', status: 'RUNNING', summary: 'Auditing headers & TLS...' }]);

    const web = await toolskitPost<Record<string, unknown>>('/api/toolskit/web-audit', { target, includeExtras: false });
    const s2 = { name: '2. Web Surface & TLS Probe', status: web.ok ? `GRADE ${String(web.data.grade)}` : 'ERROR', summary: web.ok ? `HTTP ${String(web.data.httpStatus)} (${String(web.data.latencyMs)}ms)` : web.error };
    setSteps([s1, s2, { name: '3. Email Auth & Threat Intel', status: 'RUNNING', summary: 'Evaluating SPF/DMARC & IOC engines...' }]);

    const [email, ioc] = await Promise.all([
      toolskitPost<Record<string, unknown>>('/api/toolskit/email-auth', { domain: target }),
      toolskitPost<Record<string, unknown>>('/api/toolskit/ioc-intel', { value: target }),
    ]);
    const s3 = { name: '3. Email Auth Verification', status: email.ok ? `SCORE ${String(email.data.score)}` : 'ERROR', summary: email.ok ? `SPF=${String((email.data.spf as Record<string, unknown>)?.present)} DMARC=${String((email.data.dmarc as Record<string, unknown>)?.policy || 'none')}` : email.error };
    const s4 = { name: '4. Multi-Engine Threat Verdict', status: ioc.ok ? String(ioc.data.verdict) : 'ERROR', summary: ioc.ok ? `Risk Score: ${String(ioc.data.riskScore)}/100` : ioc.error };
    setSteps([s1, s2, s3, s4]);
    setRunning(false);
  };

  return (
    <div className="space-y-4">
      <HudCard title="SOAREngine — Live Automated Enrichment Playbook" accent="emerald">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={target} onChange={(e) => setTarget(e.target.value)} placeholder="domain.com" />
          <button type="button" disabled={running} onClick={executePlaybook} className={BTN_CLS}>
            {running ? <Loader2 size={13} className="animate-spin" /> : <Play size={13} />} Execute Playbook
          </button>
        </div>
        <div className="space-y-2">
          {steps.map((s, i) => (
            <div key={i} className="flex items-center justify-between gap-2 p-3 rounded-lg bg-black/30 border border-white/10 text-xs">
              <div>
                <div className="font-bold text-white">{s.name}</div>
                <div className="text-[11px] text-zinc-400">{s.summary}</div>
              </div>
              <SeverityBadge level={s.status} />
            </div>
          ))}
        </div>
      </HudCard>
    </div>
  );
};

// 29. BehaviorAnalytics (Statistical Z-Score UEBA Anomaly Detector)
export const BehaviorAnalyticsModule: React.FC = () => {
  const [series, setSeries] = useState('alice,14\nbob,18\ncarol,15\ndave,19\neve,94\nfrank,16\ngrace,17');
  const rows = series
    .split(/\r?\n/)
    .map((l) => l.split(','))
    .filter((p) => p.length >= 2 && Number.isFinite(Number(p[1])))
    .map(([entity, rawVal]) => ({ entity: entity.trim(), value: Number(rawVal) }));
  const mean = rows.length ? rows.reduce((s, r) => s + r.value, 0) / rows.length : 0;
  const std = rows.length ? Math.sqrt(rows.reduce((s, r) => s + (r.value - mean) ** 2, 0) / rows.length) : 0;
  const scored = rows.map((r) => {
    const z = std > 0 ? (r.value - mean) / std : 0;
    return { ...r, z: Number(z.toFixed(2)), anomaly: Math.abs(z) >= 2 };
  });

  return (
    <div className="space-y-4">
      <HudCard title="BehaviorAnalytics — UEBA Z-Score Outlier Engine" accent="amber">
        <textarea className={`${INPUT_CLS} min-h-[110px] font-mono`} value={series} onChange={(e) => setSeries(e.target.value)} placeholder="entity,metric_count (one per line)" />
        <div className="grid grid-cols-3 gap-3">
          <MetricTile label="Baseline Mean" value={mean.toFixed(1)} tone="cyan" />
          <MetricTile label="Std Dev (σ)" value={std.toFixed(1)} tone="violet" />
          <MetricTile label="Anomalies (|Z|≥2)" value={scored.filter((s) => s.anomaly).length} tone="red" />
        </div>
        <div className="space-y-1.5">
          {scored.map((s, i) => (
            <div key={i} className="flex items-center justify-between p-2.5 rounded-lg bg-black/30 border border-white/10 text-xs">
              <span className="font-bold text-white">{s.entity} — {s.value} events (Z={s.z})</span>
              <SeverityBadge level={s.anomaly ? 'HIGH' : 'NORMAL'} />
            </div>
          ))}
        </div>
      </HudCard>
    </div>
  );
};

// 30. PolicyEngine (Live Domain CSP Fetcher + Directive Auditor)
export const PolicyEngineModule: React.FC = () => {
  const [domain, setDomain] = useState('https://mymickey.ai/home');
  const [fetching, setFetching] = useState(false);
  const [csp, setCsp] = useState("default-src 'self'; script-src 'self' 'unsafe-inline' https://cdn.example.com; object-src 'none'; frame-ancestors 'none'");
  const [fetchNote, setFetchNote] = useState('');

  const fetchLiveCsp = async () => {
    setFetching(true);
    setFetchNote('');
    const res = await toolskitPost<{ headers?: Record<string, string> }>('/api/toolskit/web-audit', { target: domain, includeExtras: false });
    setFetching(false);
    if (!res.ok) { setFetchNote(res.error); return; }
    const hdr = res.data.headers?.['content-security-policy'];
    if (hdr) {
      setCsp(hdr);
      setFetchNote('Loaded live Content-Security-Policy header from target.');
    } else {
      setCsp('');
      setFetchNote('Target returned NO Content-Security-Policy header.');
    }
  };

  const issues: string[] = [];
  if (!csp.trim()) issues.push('CRITICAL: No Content-Security-Policy header present.');
  else {
    if (csp.includes("'unsafe-inline'")) issues.push("HIGH: 'unsafe-inline' weakens XSS protection — prefer cryptographic nonces or hashes.");
    if (csp.includes("'unsafe-eval'")) issues.push("HIGH: 'unsafe-eval' permits dynamic code execution.");
    if (/\s\*(?:;|$)/.test(csp)) issues.push('HIGH: Wildcard "*" source allows arbitrary third-party origins.');
    if (!csp.includes('frame-ancestors')) issues.push('MEDIUM: Missing frame-ancestors directive (clickjacking defense).');
    if (!csp.includes('object-src')) issues.push("LOW: Add object-src 'none' to block legacy plugin embeds.");
  }

  const hardened = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; connect-src 'self' https:; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; upgrade-insecure-requests";

  return (
    <div className="space-y-4">
      <HudCard title="PolicyEngine — Live Content-Security-Policy (CSP) Auditor" accent="cyan">
        <div className="flex flex-col sm:flex-row gap-2">
          <input className={INPUT_CLS} value={domain} onChange={(e) => setDomain(e.target.value)} placeholder="https://example.com" />
          <button type="button" disabled={fetching} onClick={fetchLiveCsp} className={BTN_CLS}>
            {fetching ? <Loader2 size={13} className="animate-spin" /> : <Search size={13} />} Fetch Live Header
          </button>
        </div>
        {fetchNote && <InfoBanner message={fetchNote} />}
        <textarea className={`${INPUT_CLS} min-h-[84px] font-mono`} value={csp} onChange={(e) => setCsp(e.target.value)} placeholder="Paste or fetch a Content-Security-Policy header..." />
        {issues.length === 0 ? <InfoBanner ok message="CSP policy passes strict baseline directives." /> : issues.map((m, i) => <ErrorBanner key={i} message={m} />)}
      </HudCard>
      <HudCard title="Recommended Strict CSP Template" accent="emerald" right={<CopyExportBar text={hardened} filename="strict-csp-header.txt" />}>
        <pre className="text-xs text-emerald-200 font-mono whitespace-pre-wrap">{hardened}</pre>
      </HudCard>
    </div>
  );
};
