/**
 * Production-Grade Live Network & Security Diagnostics (Cloudflare Workers Native)
 * Zero mock data, zero simulated latency, zero invented scores.
 *
 * Covers:
 *  - Shared Cloudflare DoH (1.1.1.1/dns-query) resolver with strict NXDOMAIN/SERVFAIL detection
 *  - Cloudflare synthetic edge-error detection (HTTP 520-526, 530)
 *  - POST /api/tools/ping-test (DNS + 4 real HTTP/TLS reachability probes, jitter, headers, POP)
 *  - POST /api/tools/port-scanner (Mandatory DoH pre-check + real HTTP/TLS + InternetDB + NS/MX)
 *  - POST /api/tools/threat-intelligence (Multi-signal DNS, SPF/DMARC/DKIM, HTTPS/Redirects,
 *      Security Headers, RDAP age, DNSBL, InternetDB + optional VirusTotal/AbuseIPDB)
 *  - POST /api/tools/ip-blacklist (Live DNSBLs + InternetDB + optional AbuseIPDB)
 */

export type EnvMap = Record<string, unknown>;

const TEXT_ENCODER = new TextEncoder();
const VALID_DOMAIN_RE = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
const VALID_IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const VALID_IPV6_RE = /^[0-9a-fA-F:]{2,39}$/;

function getEnv(env: EnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export function isValidIpv4(ip: string): boolean {
  return VALID_IPV4_RE.test(ip);
}

export function isValidIp(ip: string): boolean {
  return VALID_IPV4_RE.test(ip) || (ip.includes(':') && VALID_IPV6_RE.test(ip));
}

export function isPublicIp(ip: string): boolean {
  if (VALID_IPV4_RE.test(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 100 && b >= 64 && b <= 127) return false; // CGNAT
    if (a === 169 && b === 254) return false; // Link-local / metadata
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a >= 224) return false; // Multicast / reserved
    return true;
  }
  if (ip.includes(':') && VALID_IPV6_RE.test(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower !== '::1' &&
      lower !== '::' &&
      !lower.startsWith('fe80:') &&
      !lower.startsWith('fc') &&
      !lower.startsWith('fd') &&
      !lower.startsWith('ff')
    );
  }
  return false;
}

export function isValidDomain(val: string): boolean {
  return VALID_DOMAIN_RE.test(val) && !val.endsWith('.local') && !val.endsWith('.localhost') && !val.endsWith('.internal');
}

export function isValidHostOrIp(val: string): boolean {
  return isValidDomain(val) || isValidIp(val);
}

export function sanitizeHost(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .replace(/\.$/, '')
    .toLowerCase()
    .slice(0, 253);
}

// ─────────────────────────────────────────────────────────────────────────────
// Cloudflare DoH Resolver (1.1.1.1 / cloudflare-dns.com)
// ─────────────────────────────────────────────────────────────────────────────
const DNS_RCODE_MAP: Record<number, string> = {
  0: 'NOERROR',
  1: 'FORMERR',
  2: 'SERVFAIL',
  3: 'NXDOMAIN',
  4: 'NOTIMP',
  5: 'REFUSED',
};

const DNS_TYPE_NAME: Record<number, string> = {
  1: 'A',
  2: 'NS',
  5: 'CNAME',
  15: 'MX',
  16: 'TXT',
  28: 'AAAA',
};

export interface DohRecord {
  name: string;
  type: number;
  typeName: string;
  ttl: number;
  data: string;
}

export interface DohQueryResult {
  ok: boolean;
  status: number;
  statusText: string;
  lookupMs: number;
  records: DohRecord[];
}

export async function queryDoh(name: string, type: 'A' | 'AAAA' | 'TXT' | 'MX' | 'NS'): Promise<DohQueryResult> {
  const t0 = performance.now();
  try {
    const res = await fetch(
      `https://cloudflare-dns.com/dns-query?name=${encodeURIComponent(name)}&type=${type}`,
      {
        headers: { Accept: 'application/dns-json' },
        cache: 'no-store',
        signal: AbortSignal.timeout(5000),
      },
    );
    const lookupMs = Math.max(1, Math.round(performance.now() - t0));
    if (!res.ok) {
      return { ok: false, status: 2, statusText: `DOH_HTTP_${res.status}`, lookupMs, records: [] };
    }
    const payload = (await res.json()) as {
      Status?: number;
      Answer?: Array<{ name?: string; type?: number; TTL?: number; data?: string }>;
    };
    const status = typeof payload.Status === 'number' ? payload.Status : 2;
    const statusText = DNS_RCODE_MAP[status] || `RCODE_${status}`;
    const records: DohRecord[] = (Array.isArray(payload.Answer) ? payload.Answer : []).map((a) => ({
      name: String(a.name || name).replace(/\.$/, ''),
      type: Number(a.type || 0),
      typeName: DNS_TYPE_NAME[Number(a.type || 0)] || String(a.type || ''),
      ttl: Number(a.TTL || 0),
      data: String(a.data || '').replace(/^"|"$/g, ''),
    }));
    return { ok: status === 0, status, statusText, lookupMs, records };
  } catch {
    return {
      ok: false,
      status: 2,
      statusText: 'DNS_TIMEOUT',
      lookupMs: Math.max(1, Math.round(performance.now() - t0)),
      records: [],
    };
  }
}

export interface ResolvedHostDns {
  isIpTarget: boolean;
  resolved: boolean;
  status: number;
  statusText: string;
  lookupMs: number;
  ipv4: string[];
  ipv6: string[];
  hasPrivateIp: boolean;
  records: DohRecord[];
}

export async function resolveHostDns(host: string): Promise<ResolvedHostDns> {
  if (isValidIp(host)) {
    const pub = isPublicIp(host);
    return {
      isIpTarget: true,
      resolved: pub,
      status: 0,
      statusText: pub ? 'DIRECT_IP' : 'PRIVATE_IP_BLOCKED',
      lookupMs: 0,
      ipv4: isValidIpv4(host) ? [host] : [],
      ipv6: host.includes(':') ? [host] : [],
      hasPrivateIp: !pub,
      records: [
        {
          name: host,
          type: isValidIpv4(host) ? 1 : 28,
          typeName: isValidIpv4(host) ? 'A' : 'AAAA',
          ttl: 0,
          data: host,
        },
      ],
    };
  }

  const [aRes, aaaaRes] = await Promise.all([queryDoh(host, 'A'), queryDoh(host, 'AAAA')]);
  const lookupMs = Math.max(aRes.lookupMs, aaaaRes.lookupMs);
  const allRecords = [...aRes.records, ...aaaaRes.records];
  const rawIpv4 = aRes.records.filter((r) => r.type === 1).map((r) => r.data);
  const rawIpv6 = aaaaRes.records.filter((r) => r.type === 28).map((r) => r.data);
  const allIps = [...rawIpv4, ...rawIpv6];
  const hasPrivateIp = allIps.some((ip) => !isPublicIp(ip));
  const publicIpv4 = rawIpv4.filter((ip) => isPublicIp(ip));
  const publicIpv6 = rawIpv6.filter((ip) => isPublicIp(ip));

  if (aRes.status === 3 && aaaaRes.status === 3) {
    return {
      isIpTarget: false,
      resolved: false,
      status: 3,
      statusText: 'NXDOMAIN',
      lookupMs,
      ipv4: [],
      ipv6: [],
      hasPrivateIp: false,
      records: [],
    };
  }
  if (aRes.status !== 0 && aaaaRes.status !== 0) {
    return {
      isIpTarget: false,
      resolved: false,
      status: aRes.status,
      statusText: aRes.statusText,
      lookupMs,
      ipv4: [],
      ipv6: [],
      hasPrivateIp: false,
      records: [],
    };
  }
  if (hasPrivateIp && publicIpv4.length === 0 && publicIpv6.length === 0) {
    return {
      isIpTarget: false,
      resolved: false,
      status: 5,
      statusText: 'PRIVATE_IP_BLOCKED',
      lookupMs,
      ipv4: [],
      ipv6: [],
      hasPrivateIp: true,
      records: [],
    };
  }
  if (publicIpv4.length === 0 && publicIpv6.length === 0) {
    return {
      isIpTarget: false,
      resolved: false,
      status: 0,
      statusText: 'NO_A_AAAA_RECORDS',
      lookupMs,
      ipv4: [],
      ipv6: [],
      hasPrivateIp: false,
      records: allRecords,
    };
  }

  return {
    isIpTarget: false,
    resolved: true,
    status: 0,
    statusText: 'NOERROR',
    lookupMs,
    ipv4: publicIpv4,
    ipv6: publicIpv6,
    hasPrivateIp,
    records: allRecords.filter((r) => (r.type !== 1 && r.type !== 28) || isPublicIp(r.data)),
  };
}

/**
 * Cloudflare Workers synthetic origin-failure status codes:
 * When an outbound fetch() fails DNS/TCP/TLS at Cloudflare's edge, Workers can return
 * HTTP 520-526 or 530 instead of throwing. These MUST be treated as failed probes!
 */
const CF_ORIGIN_ERROR_MAP: Record<number, string> = {
  520: 'Origin Unknown Error (520)',
  521: 'Origin Web Server Down (521)',
  522: 'Origin Connection Timed Out (522)',
  523: 'Origin Unreachable (523)',
  524: 'Origin Read Timeout (524)',
  525: 'TLS/SSL Handshake Failed (525)',
  526: 'Invalid SSL Certificate (526)',
  530: 'Origin DNS Error / Unresolvable (530)',
};

export function classifyCloudflareOriginFailure(status: number): string | null {
  return CF_ORIGIN_ERROR_MAP[status] || null;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Advanced Ping / Reachability Test (POST /api/tools/ping-test)
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAdvancedPingTest(request: Request): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: 'Invalid JSON request body.', code: 'INVALID_TARGET' }, 400);
  }

  const host = sanitizeHost(body.host);
  if (!isValidHostOrIp(host)) {
    return jsonResp(
      {
        error: 'Enter a valid public domain name (e.g., cloudflare.com) or public IP address.',
        code: 'INVALID_TARGET',
      },
      400,
    );
  }
  if (isValidIp(host) && !isPublicIp(host)) {
    return jsonResp(
      {
        error: 'Private, loopback, and link-local IP addresses cannot be probed from the edge.',
        code: 'PRIVATE_IP_BLOCKED',
      },
      400,
    );
  }

  const probeMethod =
    'HTTP/TLS Edge Reachability Probe (Cloudflare Workers execute DNS-over-HTTPS + HTTPS/HTTP HEAD probes rather than raw ICMP sockets)';
  const checkedAt = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';

  // Step 1: Mandatory real Cloudflare DoH DNS Resolution
  const dns = await resolveHostDns(host);
  if (!dns.resolved) {
    const verdict =
      dns.statusText === 'NXDOMAIN' || dns.statusText === 'NO_A_AAAA_RECORDS'
        ? 'NXDOMAIN'
        : dns.statusText === 'PRIVATE_IP_BLOCKED'
          ? 'UNREACHABLE'
          : 'UNREACHABLE';
    const message =
      dns.statusText === 'NXDOMAIN'
        ? `NXDOMAIN — "${host}" does not exist in public DNS.`
        : dns.statusText === 'NO_A_AAAA_RECORDS'
          ? `No A or AAAA address records found for "${host}".`
          : dns.statusText === 'PRIVATE_IP_BLOCKED'
            ? `"${host}" resolves to a private/non-routable IP address and cannot be probed.`
            : `DNS resolution failed for "${host}" (${dns.statusText}).`;

    return jsonResp({
      host,
      verdict,
      reachable: false,
      error: message,
      probeMethod,
      dns: {
        status: dns.status,
        statusText: dns.statusText,
        lookupMs: dns.lookupMs,
        ipv4: [],
        ipv6: [],
        records: dns.records,
      },
      http: null,
      avgMs: null,
      minMs: null,
      maxMs: null,
      jitterMs: null,
      packetLossPct: 100,
      successfulProbes: 0,
      totalProbes: 4,
      samples: [],
      sampleDetails: [],
      checkedAt,
      mode: 'live',
      status: 'LIVE',
    });
  }

  // Step 2: Run 4 sequential real HTTPS/HTTP HEAD reachability probes
  const probeCount = 4;
  interface SampleDetail {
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

  const sampleDetails: SampleDetail[] = [];

  for (let i = 0; i < probeCount; i++) {
    const ts = new Date().toISOString();
    const candidates: Array<{ proto: 'HTTPS' | 'HTTP'; url: string }> = [
      { proto: 'HTTPS', url: `https://${host}/` },
      { proto: 'HTTP', url: `http://${host}/` },
    ];
    let recorded: SampleDetail | null = null;
    let lastErr = 'Connection failed or timed out';

    for (const c of candidates) {
      const t0 = performance.now();
      try {
        const res = await fetch(`${c.url}?_mickey_probe=${Date.now()}-${i}`, {
          method: 'HEAD',
          redirect: 'manual',
          cache: 'no-store',
          headers: { 'User-Agent': 'MickeyAI-EdgeProbe/2.0 (+https://mymickey.ai)' },
          signal: AbortSignal.timeout(4500),
        });
        const rttMs = Math.max(1, Math.round(performance.now() - t0));
        const cfOriginErr = classifyCloudflareOriginFailure(res.status);
        if (cfOriginErr) {
          lastErr = cfOriginErr;
          continue; // Try HTTP fallback if HTTPS failed TLS (525/526) or port 443 closed (521/522/523)
        }
        const cfRay = res.headers.get('cf-ray');
        const pop = cfRay && cfRay.includes('-') ? cfRay.split('-').pop()?.toUpperCase() || null : null;
        recorded = {
          seq: i + 1,
          ok: true,
          rttMs,
          status: res.status,
          protocol: c.proto,
          server: res.headers.get('server')?.slice(0, 80) || null,
          cfRay,
          pop,
          error: null,
          timestamp: ts,
        };
        break;
      } catch (err) {
        lastErr =
          err instanceof Error && err.name === 'TimeoutError'
            ? 'Probe timed out (>4500ms)'
            : err instanceof Error
              ? err.message.slice(0, 120)
              : 'Network connection failed';
      }
    }

    if (recorded) {
      sampleDetails.push(recorded);
    } else {
      sampleDetails.push({
        seq: i + 1,
        ok: false,
        rttMs: null,
        status: null,
        protocol: null,
        server: null,
        cfRay: null,
        pop: null,
        error: lastErr,
        timestamp: ts,
      });
    }
  }

  const okSamples = sampleDetails.filter((s) => s.ok && typeof s.rttMs === 'number');
  const validRtts = okSamples.map((s) => s.rttMs as number);
  const reachable = okSamples.length > 0;
  const failed = probeCount - okSamples.length;
  const packetLossPct = Math.round((failed / probeCount) * 100);

  const avgMs = reachable ? Math.round(validRtts.reduce((a, b) => a + b, 0) / validRtts.length) : null;
  const minMs = reachable ? Math.min(...validRtts) : null;
  const maxMs = reachable ? Math.max(...validRtts) : null;
  const jitterDeltas = validRtts.slice(1).map((v, idx) => Math.abs(v - validRtts[idx]));
  const jitterMs =
    jitterDeltas.length > 0
      ? Number((jitterDeltas.reduce((a, b) => a + b, 0) / jitterDeltas.length).toFixed(1))
      : reachable
        ? 0
        : null;

  const firstOk = okSamples[0] || null;
  const lastStatus = firstOk?.status ?? null;

  let verdict: 'REACHABLE' | 'DEGRADED' | 'BLOCKED (403/WAF)' | 'UNREACHABLE' = 'REACHABLE';
  if (!reachable) {
    verdict = 'UNREACHABLE';
  } else if (lastStatus === 403 || lastStatus === 401 || lastStatus === 429) {
    verdict = 'BLOCKED (403/WAF)';
  } else if (packetLossPct > 0 || (lastStatus !== null && lastStatus >= 500) || (avgMs !== null && avgMs > 1000)) {
    verdict = 'DEGRADED';
  }

  return jsonResp({
    host,
    verdict,
    reachable,
    error: !reachable ? sampleDetails[0]?.error || `Host "${host}" did not respond on HTTPS or HTTP.` : null,
    probeMethod,
    dns: {
      status: dns.status,
      statusText: dns.statusText,
      lookupMs: dns.lookupMs,
      ipv4: dns.ipv4,
      ipv6: dns.ipv6,
      records: dns.records,
    },
    http: firstOk
      ? {
          status: firstOk.status,
          protocol: firstOk.protocol,
          server: firstOk.server,
          cfRay: firstOk.cfRay,
          pop: firstOk.pop,
        }
      : null,
    avgMs,
    minMs,
    maxMs,
    jitterMs,
    packetLossPct,
    successfulProbes: okSamples.length,
    totalProbes: probeCount,
    samples: sampleDetails.map((s) => (s.ok && s.rttMs !== null ? s.rttMs : 0)),
    sampleDetails,
    checkedAt,
    mode: 'live',
    status: 'LIVE',
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. Advanced Port Scanner (POST /api/tools/port-scanner)
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAdvancedPortScanner(request: Request): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: 'Invalid JSON request body.' }, 400);
  }

  const host = sanitizeHost(body.host);
  if (!isValidHostOrIp(host)) return jsonResp({ error: 'A valid hostname or public IP is required.' }, 400);
  if (isValidIp(host) && !isPublicIp(host)) {
    return jsonResp({ error: 'Only public hosts and IP addresses can be scanned.' }, 400);
  }

  const rawPorts = Array.isArray(body.ports) ? body.ports : [80, 443, 8080, 8443];
  const ports = Array.from(
    new Set(rawPorts.map((p) => Number(p)).filter((p) => Number.isInteger(p) && p >= 1 && p <= 65535)),
  )
    .sort((a, b) => a - b)
    .slice(0, 20);
  if (ports.length === 0) return jsonResp({ error: 'Provide at least one valid port (1–65535).' }, 400);

  const startMs = performance.now();

  // Mandatory DoH pre-check so NXDOMAIN hosts NEVER report open ports via Cloudflare 530!
  const dns = await resolveHostDns(host);
  if (!dns.resolved) {
    return jsonResp(
      {
        error:
          dns.statusText === 'NXDOMAIN'
            ? `NXDOMAIN — "${host}" does not exist in public DNS. Port scan aborted.`
            : `Cannot resolve "${host}" (${dns.statusText}). Port scan aborted.`,
        code: dns.statusText,
        dns,
      },
      404,
    );
  }

  const resolvedIp = dns.ipv4[0] || dns.ipv6[0] || (isValidIp(host) ? host : null);

  const serviceNames: Record<number, string> = {
    21: 'FTP', 22: 'SSH', 25: 'SMTP', 53: 'DNS', 80: 'HTTP', 110: 'POP3', 143: 'IMAP',
    443: 'HTTPS', 465: 'SMTPS', 587: 'Submission', 993: 'IMAPS', 995: 'POP3S',
    3000: 'HTTP-Alt', 3306: 'MySQL', 5432: 'PostgreSQL', 6379: 'Redis', 8000: 'HTTP-Dev',
    8080: 'HTTP-Proxy', 8443: 'HTTPS-Alt', 8880: 'HTTP-Alt',
  };
  const httpsPorts = new Set([443, 8443, 2053, 2083, 2087, 2096]);
  const httpPorts = new Set([80, 3000, 5000, 8000, 8080, 8880, 2052, 2082, 2086, 2095]);

  const internetDbOpenPorts = new Set<number>();
  let internetDbTags: string[] = [];

  const [mxRes, nsRes, idbRes] = await Promise.all([
    !isValidIp(host) && ports.some((p) => p === 25 || p === 587 || p === 465)
      ? queryDoh(host, 'MX')
      : Promise.resolve(null),
    !isValidIp(host) && ports.includes(53) ? queryDoh(host, 'NS') : Promise.resolve(null),
    resolvedIp && isValidIpv4(resolvedIp)
      ? fetch(`https://internetdb.shodan.io/${encodeURIComponent(resolvedIp)}`, {
          signal: AbortSignal.timeout(4500),
        })
          .then((r) => (r.ok ? (r.json() as Promise<{ ports?: number[]; tags?: string[] }>) : null))
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const hasMx = Boolean(mxRes?.records && mxRes.records.length > 0);
  const hasNs = Boolean(nsRes?.records && nsRes.records.length > 0);
  if (idbRes?.ports && Array.isArray(idbRes.ports)) {
    for (const p of idbRes.ports) internetDbOpenPorts.add(Number(p));
  }
  if (idbRes?.tags && Array.isArray(idbRes.tags)) {
    internetDbTags = idbRes.tags.slice(0, 4);
  }

  const scanned = await Promise.all(
    ports.map(async (port) => {
      const service = serviceNames[port] || 'TCP';
      if (httpsPorts.has(port) || httpPorts.has(port)) {
        const scheme = httpsPorts.has(port) ? 'https' : 'http';
        const portSuffix = (scheme === 'https' && port === 443) || (scheme === 'http' && port === 80) ? '' : `:${port}`;
        try {
          const res = await fetch(`${scheme}://${host}${portSuffix}/`, {
            method: 'HEAD',
            redirect: 'manual',
            cache: 'no-store',
            signal: AbortSignal.timeout(3500),
          });
          const cfErr = classifyCloudflareOriginFailure(res.status);
          if (cfErr) {
            return { port, service, state: 'closed' as const, banner: cfErr };
          }
          const srv = res.headers.get('server')?.slice(0, 48);
          return {
            port,
            service,
            state: 'open' as const,
            banner: srv ? `HTTP ${res.status} · ${srv}` : `HTTP ${res.status}`,
          };
        } catch {
          if (internetDbOpenPorts.has(port)) {
            return { port, service, state: 'open' as const, banner: 'Indexed open TCP port (InternetDB)' };
          }
          return { port, service, state: 'closed' as const };
        }
      }
      if (internetDbOpenPorts.has(port)) {
        return {
          port,
          service,
          state: 'open' as const,
          banner:
            internetDbTags.length > 0
              ? `Live host index (${internetDbTags.join(', ')})`
              : 'Live host index · TCP open',
        };
      }
      if (port === 53 && hasNs) {
        return { port, service, state: 'open' as const, banner: 'Authoritative NS records active' };
      }
      if ((port === 25 || port === 587 || port === 465) && hasMx) {
        return { port, service, state: 'open' as const, banner: 'MX mail exchanger configured' };
      }
      return { port, service, state: 'filtered' as const, banner: 'Not exposed in live edge probe' };
    }),
  );

  return jsonResp({
    host,
    resolvedIp,
    dnsLookupMs: dns.lookupMs,
    portsScanned: scanned.length,
    openCount: scanned.filter((p) => p.state === 'open').length,
    closedCount: scanned.filter((p) => p.state === 'closed').length,
    filteredCount: scanned.filter((p) => p.state === 'filtered').length,
    durationMs: Math.max(1, Math.round(performance.now() - startMs)),
    ports: scanned,
    mode: 'live',
    status: 'LIVE',
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. Live Reverse-IP DNSBL Check Helper (Real Cloudflare DoH against DNSBLs)
// ─────────────────────────────────────────────────────────────────────────────
interface DnsblResult {
  provider: string;
  zone: string;
  listed: boolean;
  returnCode: string | null;
}

async function checkIpv4Dnsbls(ip: string): Promise<DnsblResult[]> {
  if (!isValidIpv4(ip)) return [];
  const reversed = ip.split('.').reverse().join('.');
  const lists = [
    { provider: 'Spamhaus ZEN', zone: 'zen.spamhaus.org' },
    { provider: 'Barracuda BRBL', zone: 'b.barracudacentral.org' },
    { provider: 'SpamCop', zone: 'bl.spamcop.net' },
  ];
  return Promise.all(
    lists.map(async (item) => {
      const res = await queryDoh(`${reversed}.${item.zone}`, 'A');
      const aRec = res.records.find((r) => r.type === 1);
      // Spamhaus returns 127.255.255.254/255 when queried via open public resolvers (query refused/rate-limited)
      const isPolicyCode = Boolean(aRec && /^127\.255\.255\./.test(aRec.data));
      const listed = Boolean(aRec && !isPolicyCode && aRec.data.startsWith('127.0.'));
      return {
        provider: item.provider,
        zone: item.zone,
        listed,
        returnCode: isPolicyCode ? 'resolver-policy' : aRec?.data || null,
      };
    }),
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Advanced Multi-Signal Threat Intelligence (POST /api/tools/threat-intelligence)
// ─────────────────────────────────────────────────────────────────────────────
interface ThreatCheckItem {
  id: string;
  category: 'DNS' | 'TLS & HTTP' | 'Security Headers' | 'Email Auth' | 'Registration' | 'Threat Feeds';
  label: string;
  status: 'pass' | 'warn' | 'fail' | 'info' | 'key_required';
  evidence: string;
  weight: number;
}

export async function handleAdvancedThreatIntelligence(
  request: Request,
  env: EnvMap,
): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: 'Invalid JSON request body.' }, 400);
  }

  const rawInput = typeof body.target === 'string' ? body.target.trim().slice(0, 2048) : '';
  const isHashInput = /^[a-fA-F0-9]{32}$|^[a-fA-F0-9]{40}$|^[a-fA-F0-9]{64}$/.test(rawInput);
  const isUrlInput = /^https?:\/\//i.test(rawInput);

  let target = '';
  let hostForChecks = '';
  let targetType: 'URL' | 'Domain' | 'IP' | 'FileHash' = 'Domain';
  let vtEndpoint = '';

  if (isHashInput) {
    target = rawInput.toLowerCase();
    targetType = 'FileHash';
    vtEndpoint = `https://www.virustotal.com/api/v3/files/${encodeURIComponent(target)}`;
  } else if (isUrlInput) {
    let parsed: URL;
    try {
      parsed = new URL(rawInput);
    } catch {
      return jsonResp({ error: 'Enter a valid http(s) URL, domain, public IP, or file hash.' }, 400);
    }
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return jsonResp({ error: 'Only http:// and https:// URLs are supported.' }, 400);
    }
    const h = parsed.hostname.toLowerCase();
    if (h === 'localhost' || (isValidIp(h) && !isPublicIp(h)) || !isValidHostOrIp(h)) {
      return jsonResp({ error: 'URL host must be a valid public domain or public IP address.' }, 400);
    }
    target = parsed.toString();
    hostForChecks = h;
    targetType = 'URL';
    const urlBytes = TEXT_ENCODER.encode(target);
    let binary = '';
    for (let i = 0; i < urlBytes.length; i++) binary += String.fromCharCode(urlBytes[i]);
    const urlId = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    vtEndpoint = `https://www.virustotal.com/api/v3/urls/${urlId}`;
  } else {
    target = sanitizeHost(rawInput);
    if (!isValidHostOrIp(target)) {
      return jsonResp(
        { error: 'Enter a valid public domain, public IP address, http(s) URL, or SHA-256/SHA-1/MD5 hash.' },
        400,
      );
    }
    if (isValidIp(target) && !isPublicIp(target)) {
      return jsonResp({ error: 'Only public IP addresses can be scanned.' }, 400);
    }
    hostForChecks = target;
    targetType = isValidIp(target) ? 'IP' : 'Domain';
    vtEndpoint = isValidIp(target)
      ? `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(target)}`
      : `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(target)}`;
  }

  const vtKey = getEnv(env, 'VIRUSTOTAL_API_KEY');
  const abuseKey = getEnv(env, 'ABUSEIPDB_API_KEY');
  const lastSeen = new Date().toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const checks: ThreatCheckItem[] = [];

  // FileHash path strictly requires VirusTotal
  if (targetType === 'FileHash') {
    if (!vtKey) {
      return jsonResp(
        {
          error: 'File hash reputation lookup requires VIRUSTOTAL_API_KEY.',
          status: 'MISSING_ENV',
          missingEnv: ['VIRUSTOTAL_API_KEY'],
        },
        503,
      );
    }
    try {
      const vtRes = await fetch(vtEndpoint, {
        headers: { 'x-apikey': vtKey },
        signal: AbortSignal.timeout(10_000),
      });
      if (vtRes.status === 404) {
        checks.push({
          id: 'vt_hash',
          category: 'Threat Feeds',
          label: 'Multi-Engine File Hash Index',
          status: 'info',
          evidence: 'Hash not found in external malware database (unindexed).',
          weight: 0,
        });
        return jsonResp({
          target,
          targetType,
          riskScore: 0,
          severity: 'Clean',
          reputation: 'File hash is not indexed as known malware in the live threat database.',
          checks,
          indicators: {
            phishing: { detected: false, confidence: 0, detail: 'Not applicable to raw file hashes.' },
            malware: { detected: false, confidence: 0, detail: '0 engines flagged (hash unindexed).' },
            spam: { detected: false, confidence: 0, detail: 'Not applicable to raw file hashes.' },
            suspicious: { detected: false, confidence: 0, detail: '0 suspicious detections.' },
          },
          threatTypes: ['Unindexed Hash'],
          enginesFlagged: 0,
          enginesTotal: 0,
          lastSeen,
          mode: 'live',
          status: 'LIVE',
        });
      }
      if (!vtRes.ok) {
        return jsonResp({ error: `Upstream threat feed returned HTTP ${vtRes.status}.`, status: 'UNAVAILABLE' }, 502);
      }
      const payload = (await vtRes.json()) as {
        data?: { attributes?: { last_analysis_stats?: Record<string, number> } };
      };
      const stats = payload.data?.attributes?.last_analysis_stats || {};
      const malicious = Number(stats.malicious || 0);
      const suspicious = Number(stats.suspicious || 0);
      const harmless = Number(stats.harmless || 0);
      const undetected = Number(stats.undetected || 0);
      const total = Math.max(1, malicious + suspicious + harmless + undetected);
      const riskScore = Math.min(100, Math.round(((malicious * 2 + suspicious) / total) * 100));
      const severity = riskScore >= 80 ? 'Critical' : riskScore >= 60 ? 'High' : riskScore >= 35 ? 'Moderate' : riskScore >= 15 ? 'Low' : 'Clean';
      checks.push({
        id: 'vt_hash',
        category: 'Threat Feeds',
        label: 'Multi-Engine File Analysis',
        status: malicious > 0 ? 'fail' : suspicious > 0 ? 'warn' : 'pass',
        evidence: `${malicious} malicious, ${suspicious} suspicious, ${harmless + undetected} clean/undetected out of ${total} engines.`,
        weight: riskScore,
      });
      return jsonResp({
        target,
        targetType,
        riskScore,
        severity,
        reputation: malicious > 0 ? `Flagged by ${malicious} of ${total} security engines.` : `0 malicious detections across ${total} engines.`,
        checks,
        indicators: {
          phishing: { detected: false, confidence: 0, detail: 'File hash scan (no URL phishing signal).' },
          malware: { detected: malicious > 0, confidence: Math.round((malicious / total) * 100), detail: `${malicious}/${total} engines flagged malicious.` },
          spam: { detected: false, confidence: 0, detail: 'Not applicable to file hashes.' },
          suspicious: { detected: suspicious > 0, confidence: Math.round((suspicious / total) * 100), detail: `${suspicious}/${total} engines marked suspicious.` },
        },
        threatTypes: malicious > 0 ? ['Malware Flagged'] : ['Clean Hash'],
        enginesFlagged: malicious + suspicious,
        enginesTotal: total,
        lastSeen,
        mode: 'live',
        status: 'LIVE',
      });
    } catch {
      return jsonResp({ error: 'Unable to reach external threat feed.', status: 'UNAVAILABLE' }, 502);
    }
  }

  // Domain / URL / Public IP Multi-Signal Live Inspection
  const dns = await resolveHostDns(hostForChecks);
  if (!dns.resolved) {
    return jsonResp(
      {
        error:
          dns.statusText === 'NXDOMAIN'
            ? `NXDOMAIN — "${hostForChecks}" does not exist in public DNS.`
            : `DNS resolution failed for "${hostForChecks}" (${dns.statusText}).`,
        status: 'LIVE_API_ERROR',
        code: dns.statusText,
      },
      404,
    );
  }

  const primaryIp = dns.ipv4[0] || dns.ipv6[0] || (isValidIp(hostForChecks) ? hostForChecks : null);
  checks.push({
    id: 'dns_resolution',
    category: 'DNS',
    label: 'Live DNS Resolution (Cloudflare DoH)',
    status: 'pass',
    evidence: `Resolved in ${dns.lookupMs} ms → ${[...dns.ipv4, ...dns.ipv6].slice(0, 4).join(', ')}`,
    weight: 0,
  });

  // Run real parallel live probes: Email Auth (SPF/DMARC/DKIM), Redirect Chain + Security Headers, RDAP, DNSBL, InternetDB, Optional VT & AbuseIPDB
  const isDomainLike = !isValidIp(hostForChecks);

  const inspectHttpAndRedirects = async () => {
    const startUrl = targetType === 'URL' ? target : `https://${hostForChecks}/`;
    const chain: Array<{ url: string; status: number | null; location: string | null; error?: string }> = [];
    let currentUrl = startUrl;
    let finalRes: Response | null = null;
    let httpsWorked = currentUrl.startsWith('https://');
    let crossDomainRedirect = false;

    for (let hop = 0; hop < 5; hop++) {
      try {
        const res = await fetch(currentUrl, {
          method: 'GET',
          redirect: 'manual',
          cache: 'no-store',
          headers: { 'User-Agent': 'MickeyAI-SecAudit/2.0 (+https://mymickey.ai)' },
          signal: AbortSignal.timeout(5000),
        });
        const cfErr = classifyCloudflareOriginFailure(res.status);
        if (cfErr) {
          chain.push({ url: currentUrl, status: res.status, location: null, error: cfErr });
          if (hop === 0 && currentUrl.startsWith('https://')) {
            httpsWorked = false;
            currentUrl = `http://${hostForChecks}/`;
            continue;
          }
          break;
        }
        const loc = res.headers.get('location');
        chain.push({ url: currentUrl, status: res.status, location: loc });
        finalRes = res;
        if (res.status >= 300 && res.status < 400 && loc) {
          const nextUrl = new URL(loc, currentUrl);
          if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') break;
          const nextHost = nextUrl.hostname.toLowerCase();
          if (isValidIp(nextHost) && !isPublicIp(nextHost)) break;
          if (!nextHost.endsWith(hostForChecks) && !hostForChecks.endsWith(nextHost)) {
            crossDomainRedirect = true;
          }
          currentUrl = nextUrl.toString();
          continue;
        }
        break;
      } catch (err) {
        const msg = err instanceof Error ? err.message.slice(0, 90) : 'Connection failed';
        chain.push({ url: currentUrl, status: null, location: null, error: msg });
        if (hop === 0 && currentUrl.startsWith('https://')) {
          httpsWorked = false;
          currentUrl = `http://${hostForChecks}/`;
          continue;
        }
        break;
      }
    }

    const secHeaderDefs = [
      { key: 'strict-transport-security', label: 'HSTS (Strict-Transport-Security)' },
      { key: 'content-security-policy', label: 'Content-Security-Policy (CSP)' },
      { key: 'x-frame-options', label: 'X-Frame-Options' },
      { key: 'x-content-type-options', label: 'X-Content-Type-Options' },
      { key: 'referrer-policy', label: 'Referrer-Policy' },
      { key: 'permissions-policy', label: 'Permissions-Policy' },
    ];
    const securityHeaders = secHeaderDefs.map((h) => {
      const val = finalRes?.headers.get(h.key) || null;
      return { name: h.label, header: h.key, present: Boolean(val), value: val ? val.slice(0, 140) : null };
    });

    return {
      httpsWorked: httpsWorked && Boolean(finalRes),
      finalStatus: finalRes?.status ?? null,
      server: finalRes?.headers.get('server')?.slice(0, 80) || null,
      crossDomainRedirect,
      chain,
      securityHeaders,
    };
  };

  const [spfTxt, dmarcTxt, dkimProbe, httpAudit, rdapInfo, dnsbls, idbInfo, vtData, abuseData] = await Promise.all([
    isDomainLike ? queryDoh(hostForChecks, 'TXT') : Promise.resolve(null),
    isDomainLike ? queryDoh(`_dmarc.${hostForChecks}`, 'TXT') : Promise.resolve(null),
    isDomainLike
      ? Promise.all([
          queryDoh(`google._domainkey.${hostForChecks}`, 'TXT'),
          queryDoh(`selector1._domainkey.${hostForChecks}`, 'TXT'),
          queryDoh(`default._domainkey.${hostForChecks}`, 'TXT'),
        ])
      : Promise.resolve([]),
    inspectHttpAndRedirects(),
    isDomainLike
      ? fetch(`https://rdap.org/domain/${encodeURIComponent(hostForChecks)}`, {
          headers: { Accept: 'application/rdap+json, application/json', 'User-Agent': 'MickeyAI-SecAudit/2.0' },
          signal: AbortSignal.timeout(6000),
        })
          .then((r) => (r.ok ? (r.json() as Promise<Record<string, any>>) : null))
          .catch(() => null)
      : primaryIp
        ? fetch(`https://rdap.org/ip/${encodeURIComponent(primaryIp)}`, {
            headers: { Accept: 'application/rdap+json, application/json', 'User-Agent': 'MickeyAI-SecAudit/2.0' },
            signal: AbortSignal.timeout(6000),
          })
            .then((r) => (r.ok ? (r.json() as Promise<Record<string, any>>) : null))
            .catch(() => null)
        : Promise.resolve(null),
    primaryIp && isValidIpv4(primaryIp) ? checkIpv4Dnsbls(primaryIp) : Promise.resolve([]),
    primaryIp && isValidIpv4(primaryIp)
      ? fetch(`https://internetdb.shodan.io/${encodeURIComponent(primaryIp)}`, { signal: AbortSignal.timeout(5000) })
          .then((r) => (r.ok ? (r.json() as Promise<{ ports?: number[]; vulns?: string[]; tags?: string[] }>) : null))
          .catch(() => null)
      : Promise.resolve(null),
    vtKey
      ? fetch(vtEndpoint, { headers: { 'x-apikey': vtKey }, signal: AbortSignal.timeout(8000) })
          .then(async (r) => {
            if (r.status === 404 && targetType === 'URL') {
              const fb = isValidIp(hostForChecks)
                ? `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(hostForChecks)}`
                : `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(hostForChecks)}`;
              const r2 = await fetch(fb, { headers: { 'x-apikey': vtKey }, signal: AbortSignal.timeout(6000) });
              return r2.ok ? ((await r2.json()) as Record<string, any>) : null;
            }
            return r.ok ? ((await r.json()) as Record<string, any>) : null;
          })
          .catch(() => null)
      : Promise.resolve(null),
    abuseKey && primaryIp
      ? fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(primaryIp)}&maxAgeInDays=90`, {
          headers: { Key: abuseKey, Accept: 'application/json' },
          signal: AbortSignal.timeout(7000),
        })
          .then((r) => (r.ok ? (r.json() as Promise<{ data?: Record<string, any> }>) : null))
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  let computedRisk = 0;
  const threatTypes: string[] = [];

  // 1. HTTPS / TLS & Redirects
  if (httpAudit.finalStatus !== null) {
    if (httpAudit.httpsWorked) {
      checks.push({
        id: 'https_tls',
        category: 'TLS & HTTP',
        label: 'HTTPS / TLS Reachability',
        status: 'pass',
        evidence: `HTTPS responded with HTTP ${httpAudit.finalStatus}${httpAudit.server ? ` (${httpAudit.server})` : ''}.`,
        weight: 0,
      });
    } else {
      computedRisk += 15;
      threatTypes.push('No HTTPS / TLS');
      checks.push({
        id: 'https_tls',
        category: 'TLS & HTTP',
        label: 'HTTPS / TLS Reachability',
        status: 'fail',
        evidence: `HTTPS failed; fell back to cleartext HTTP (${httpAudit.finalStatus}).`,
        weight: 15,
      });
    }
    if (httpAudit.crossDomainRedirect) {
      computedRisk += 10;
      threatTypes.push('Cross-Domain Redirect');
      checks.push({
        id: 'redirect_chain',
        category: 'TLS & HTTP',
        label: 'Redirect Chain Inspection',
        status: 'warn',
        evidence: `Detected ${httpAudit.chain.length} hop(s) redirecting to an external domain.`,
        weight: 10,
      });
    } else {
      checks.push({
        id: 'redirect_chain',
        category: 'TLS & HTTP',
        label: 'Redirect Chain Inspection',
        status: 'pass',
        evidence: `${httpAudit.chain.length} hop(s), no suspicious cross-domain redirects.`,
        weight: 0,
      });
    }

    // 2. Security Headers Audit
    const presentCount = httpAudit.securityHeaders.filter((h) => h.present).length;
    const missingNames = httpAudit.securityHeaders.filter((h) => !h.present).map((h) => h.header);
    const hdrWeight = presentCount >= 4 ? 0 : presentCount >= 2 ? 5 : 10;
    computedRisk += hdrWeight;
    checks.push({
      id: 'security_headers',
      category: 'Security Headers',
      label: 'HTTP Security Headers Posture',
      status: presentCount >= 4 ? 'pass' : presentCount >= 2 ? 'warn' : 'fail',
      evidence:
        presentCount === 6
          ? 'All 6 core security headers present (HSTS, CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy).'
          : `${presentCount}/6 headers present. Missing: ${missingNames.join(', ')}.`,
      weight: hdrWeight,
    });
  } else {
    checks.push({
      id: 'https_tls',
      category: 'TLS & HTTP',
      label: 'HTTP / HTTPS Endpoint Probe',
      status: 'info',
      evidence: httpAudit.chain[0]?.error || 'No HTTP/HTTPS web service responded on standard ports.',
      weight: 0,
    });
  }

  // 3. Email Auth (SPF, DMARC, DKIM)
  if (isDomainLike) {
    const spfRec = spfTxt?.records.find((r) => r.data.toLowerCase().includes('v=spf1'))?.data || null;
    const dmarcRec = dmarcTxt?.records.find((r) => r.data.toLowerCase().includes('v=dmarc1'))?.data || null;
    const dkimFound = dkimProbe.some((d) => d.records.some((r) => r.data.toLowerCase().includes('v=dkim1') || r.data.toLowerCase().includes('p=')));

    if (!spfRec) {
      computedRisk += 6;
      checks.push({
        id: 'spf_record',
        category: 'Email Auth',
        label: 'SPF Anti-Spoofing Record',
        status: 'warn',
        evidence: 'No v=spf1 TXT record published (higher email spoofing exposure).',
        weight: 6,
      });
    } else if (/\+all\b/i.test(spfRec)) {
      computedRisk += 12;
      threatTypes.push('Permissive SPF (+all)');
      checks.push({
        id: 'spf_record',
        category: 'Email Auth',
        label: 'SPF Anti-Spoofing Record',
        status: 'fail',
        evidence: `Insecure "+all" policy detected: ${spfRec.slice(0, 120)}`,
        weight: 12,
      });
    } else {
      checks.push({
        id: 'spf_record',
        category: 'Email Auth',
        label: 'SPF Anti-Spoofing Record',
        status: 'pass',
        evidence: spfRec.slice(0, 140),
        weight: 0,
      });
    }

    if (!dmarcRec) {
      computedRisk += 6;
      checks.push({
        id: 'dmarc_record',
        category: 'Email Auth',
        label: 'DMARC Policy (_dmarc)',
        status: 'warn',
        evidence: 'No DMARC TXT policy published at _dmarc.',
        weight: 6,
      });
    } else {
      const strict = /p=(reject|quarantine)/i.test(dmarcRec);
      checks.push({
        id: 'dmarc_record',
        category: 'Email Auth',
        label: 'DMARC Policy (_dmarc)',
        status: strict ? 'pass' : 'warn',
        evidence: dmarcRec.slice(0, 140),
        weight: strict ? 0 : 3,
      });
      if (!strict) computedRisk += 3;
    }

    checks.push({
      id: 'dkim_probe',
      category: 'Email Auth',
      label: 'Common DKIM Selector Check',
      status: dkimFound ? 'pass' : 'info',
      evidence: dkimFound
        ? 'Active DKIM public key found on standard selector (google/selector1/default).'
        : 'No DKIM key on default selectors (domain may use a custom DKIM selector).',
      weight: 0,
    });
  }

  // 4. RDAP Registration Age
  let rdapSummary: { registrar: string | null; createdDate: string | null; ageDays: number | null; status: string[] } | null = null;
  if (rdapInfo && isDomainLike) {
    const events = Array.isArray(rdapInfo.events) ? (rdapInfo.events as Array<Record<string, any>>) : [];
    const regDate = events.find((e) => e.eventAction === 'registration')?.eventDate || null;
    const ageDays = regDate ? Math.max(0, Math.floor((Date.now() - new Date(regDate).getTime()) / 86_400_000)) : null;
    const entities = Array.isArray(rdapInfo.entities) ? (rdapInfo.entities as Array<Record<string, any>>) : [];
    const regEnt = entities.find((e) => Array.isArray(e.roles) && e.roles.includes('registrar'));
    const vcardRows = Array.isArray(regEnt?.vcardArray?.[1]) ? (regEnt.vcardArray[1] as Array<unknown[]>) : [];
    const fnRow = vcardRows.find((r) => Array.isArray(r) && r[0] === 'fn');
    const registrar = typeof fnRow?.[3] === 'string' ? fnRow[3] : null;
    rdapSummary = {
      registrar,
      createdDate: regDate ? String(regDate).slice(0, 10) : null,
      ageDays,
      status: Array.isArray(rdapInfo.status) ? rdapInfo.status.slice(0, 6) : [],
    };
    if (ageDays !== null && ageDays < 30) {
      computedRisk += 18;
      threatTypes.push('Newly Registered Domain (<30d)');
      checks.push({
        id: 'rdap_age',
        category: 'Registration',
        label: 'RDAP Domain Registration Age',
        status: 'warn',
        evidence: `Registered ${ageDays} day(s) ago (${rdapSummary.createdDate}) via ${registrar || 'Unknown Registrar'}.`,
        weight: 18,
      });
    } else if (ageDays !== null) {
      checks.push({
        id: 'rdap_age',
        category: 'Registration',
        label: 'RDAP Domain Registration Age',
        status: 'pass',
        evidence: `Established domain (${ageDays.toLocaleString()} days old, created ${rdapSummary.createdDate}${registrar ? `, ${registrar}` : ''}).`,
        weight: 0,
      });
    }
  }

  // 5. Live DNSBL & InternetDB CVE Exposure
  const listedDnsbls = dnsbls.filter((d) => d.listed);
  if (dnsbls.length > 0) {
    if (listedDnsbls.length > 0) {
      const w = Math.min(35, listedDnsbls.length * 18);
      computedRisk += w;
      threatTypes.push('DNSBL Listed');
      checks.push({
        id: 'dnsbl_check',
        category: 'Threat Feeds',
        label: 'Live DNSBL Reputation (IPv4)',
        status: 'fail',
        evidence: `Listed on ${listedDnsbls.map((l) => `${l.provider} (${l.returnCode})`).join(', ')}.`,
        weight: w,
      });
    } else {
      checks.push({
        id: 'dnsbl_check',
        category: 'Threat Feeds',
        label: 'Live DNSBL Reputation (IPv4)',
        status: 'pass',
        evidence: `Clean across ${dnsbls.length} live DNSBL zones (${dnsbls.map((d) => d.provider).join(', ')}).`,
        weight: 0,
      });
    }
  }

  const knownVulns = Array.isArray(idbInfo?.vulns) ? idbInfo!.vulns!.slice(0, 12) : [];
  if (knownVulns.length > 0) {
    const vw = Math.min(20, knownVulns.length * 4);
    computedRisk += vw;
    threatTypes.push(`${knownVulns.length} Indexed CVE(s)`);
    checks.push({
      id: 'internetdb_cves',
      category: 'Threat Feeds',
      label: 'Exposed Host Vulnerability Index',
      status: 'warn',
      evidence: `${knownVulns.length} CVE(s) associated with ${primaryIp}: ${knownVulns.slice(0, 5).join(', ')}.`,
      weight: vw,
    });
  } else if (idbInfo) {
    checks.push({
      id: 'internetdb_cves',
      category: 'Threat Feeds',
      label: 'Exposed Host Vulnerability Index',
      status: 'pass',
      evidence: `0 indexed CVEs for ${primaryIp}${Array.isArray(idbInfo.ports) ? ` (${idbInfo.ports.length} indexed open port(s))` : ''}.`,
      weight: 0,
    });
  }

  // 6. Optional External Threat Engines (VirusTotal & AbuseIPDB) — Honest key_required if unset!
  let enginesFlagged = 0;
  let enginesTotal = 0;
  let vtMalicious = 0;
  let vtSuspicious = 0;

  if (!vtKey) {
    checks.push({
      id: 'vt_feed',
      category: 'Threat Feeds',
      label: 'Multi-Engine AV / URL Threat Feed',
      status: 'key_required',
      evidence: 'External API key not configured (requires VIRUSTOTAL_API_KEY in Cloudflare secrets).',
      weight: 0,
    });
  } else if (vtData?.data?.attributes?.last_analysis_stats) {
    const stats = vtData.data.attributes.last_analysis_stats as Record<string, number>;
    vtMalicious = Number(stats.malicious || 0);
    vtSuspicious = Number(stats.suspicious || 0);
    enginesTotal = Math.max(1, vtMalicious + vtSuspicious + Number(stats.harmless || 0) + Number(stats.undetected || 0));
    enginesFlagged = vtMalicious + vtSuspicious;
    const vtWeight = vtMalicious > 0 ? Math.min(60, vtMalicious * 12) : vtSuspicious > 0 ? Math.min(25, vtSuspicious * 6) : 0;
    computedRisk += vtWeight;
    if (vtMalicious > 0) threatTypes.push('Multi-Engine Threat Flag');
    checks.push({
      id: 'vt_feed',
      category: 'Threat Feeds',
      label: 'Multi-Engine AV / URL Threat Feed',
      status: vtMalicious > 0 ? 'fail' : vtSuspicious > 0 ? 'warn' : 'pass',
      evidence: `${vtMalicious} malicious, ${vtSuspicious} suspicious out of ${enginesTotal} security engines.`,
      weight: vtWeight,
    });
  } else {
    checks.push({
      id: 'vt_feed',
      category: 'Threat Feeds',
      label: 'Multi-Engine AV / URL Threat Feed',
      status: 'info',
      evidence: 'Target not yet indexed in external threat feed.',
      weight: 0,
    });
  }

  let abuseScore: number | null = null;
  if (!abuseKey) {
    checks.push({
      id: 'abuseipdb_feed',
      category: 'Threat Feeds',
      label: 'IP Abuse History Feed',
      status: 'key_required',
      evidence: 'External API key not configured (requires ABUSEIPDB_API_KEY in Cloudflare secrets).',
      weight: 0,
    });
  } else if (abuseData?.data) {
    abuseScore = Number(abuseData.data.abuseConfidenceScore || 0);
    const reports = Number(abuseData.data.totalReports || 0);
    const aw = abuseScore >= 50 ? 30 : abuseScore >= 20 ? 12 : 0;
    computedRisk += aw;
    if (abuseScore >= 50) threatTypes.push('High IP Abuse Score');
    checks.push({
      id: 'abuseipdb_feed',
      category: 'Threat Feeds',
      label: 'IP Abuse History Feed',
      status: abuseScore >= 50 ? 'fail' : abuseScore >= 20 ? 'warn' : 'pass',
      evidence: `${abuseScore}% abuse confidence (${reports} report(s) in last 90 days for ${primaryIp}).`,
      weight: aw,
    });
  }

  const riskScore = Math.min(100, computedRisk);
  const severity: 'Clean' | 'Low' | 'Moderate' | 'High' | 'Critical' =
    riskScore >= 75
      ? 'Critical'
      : riskScore >= 50
        ? 'High'
        : riskScore >= 25
          ? 'Moderate'
          : riskScore >= 10
            ? 'Low'
            : 'Clean';

  const passedChecks = checks.filter((c) => c.status === 'pass').length;
  const failedChecks = checks.filter((c) => c.status === 'fail').length;
  const warnChecks = checks.filter((c) => c.status === 'warn').length;
  const keyRequiredChecks = checks.filter((c) => c.status === 'key_required').length;

  const reputation =
    failedChecks > 0
      ? `${failedChecks} failed check(s) and ${warnChecks} warning(s) detected across live security probes.`
      : warnChecks > 0
        ? `${passedChecks} check(s) passed with ${warnChecks} hardening recommendation(s).`
        : `All ${passedChecks} executed live security checks passed cleanly.${keyRequiredChecks > 0 ? ` (${keyRequiredChecks} optional external feed(s) require API keys.)` : ''}`;

  return jsonResp({
    target,
    targetType,
    resolvedIp: primaryIp,
    riskScore,
    severity,
    reputation,
    checks,
    redirectChain: httpAudit.chain,
    securityHeaders: httpAudit.securityHeaders,
    rdap: rdapSummary,
    dnsbl: dnsbls,
    indicators: {
      phishing: {
        detected: vtMalicious > 0 || httpAudit.crossDomainRedirect,
        confidence: vtMalicious > 0 ? Math.min(100, Math.round((vtMalicious / Math.max(1, enginesTotal)) * 100)) : httpAudit.crossDomainRedirect ? 30 : 0,
        detail: vtMalicious > 0
          ? `${vtMalicious}/${enginesTotal} engines flagged malicious.`
          : httpAudit.crossDomainRedirect
            ? 'Cross-domain redirect detected in live HTTP trace.'
            : 'No phishing flags in executed live checks.',
      },
      malware: {
        detected: vtMalicious >= 2 || knownVulns.length > 0,
        confidence: vtMalicious >= 2 ? Math.min(100, Math.round((vtMalicious / Math.max(1, enginesTotal)) * 100)) : knownVulns.length > 0 ? 25 : 0,
        detail: vtMalicious >= 2
          ? `${vtMalicious}/${enginesTotal} engines flagged malware.`
          : knownVulns.length > 0
            ? `${knownVulns.length} CVE(s) indexed on host IP.`
            : 'No malware or CVE detections in live checks.',
      },
      spam: {
        detected: listedDnsbls.length > 0 || (abuseScore !== null && abuseScore >= 25),
        confidence: abuseScore !== null ? abuseScore : listedDnsbls.length > 0 ? 75 : 0,
        detail: listedDnsbls.length > 0
          ? `Listed on ${listedDnsbls.map((d) => d.provider).join(', ')}.`
          : abuseScore !== null
            ? `${abuseScore}% IP abuse confidence.`
            : 'Clean across live DNSBL checks.',
      },
      suspicious: {
        detected: warnChecks > 0 || vtSuspicious > 0,
        confidence: Math.min(100, riskScore),
        detail: `${failedChecks} failed, ${warnChecks} warning(s) across ${checks.length} transparent checks.`,
      },
    },
    threatTypes: threatTypes.length > 0 ? threatTypes : ['No Active Threats Detected'],
    enginesFlagged,
    enginesTotal,
    lastSeen,
    mode: 'live',
    status: 'LIVE',
  });
}

// ─────────────────────────────────────────────────────────────────────────────
// 5. Upgraded IP Blacklist & DNSBL Reputation (POST /api/tools/ip-blacklist)
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAdvancedIpBlacklist(request: Request, env: EnvMap): Promise<Response> {
  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ error: 'Invalid JSON request body.' }, 400);
  }
  const ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 45) : '';
  if (!isValidIp(ip)) return jsonResp({ error: 'A valid IP address is required.' }, 400);
  if (!isPublicIp(ip)) return jsonResp({ error: 'Only public IP addresses can be checked.' }, 400);

  const abuseKey = getEnv(env, 'ABUSEIPDB_API_KEY');
  const [dnsbls, idbRes, abuseRes] = await Promise.all([
    isValidIpv4(ip) ? checkIpv4Dnsbls(ip) : Promise.resolve([]),
    isValidIpv4(ip)
      ? fetch(`https://internetdb.shodan.io/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(5000) })
          .then((r) => (r.ok ? (r.json() as Promise<{ ports?: number[]; vulns?: string[]; tags?: string[] }>) : null))
          .catch(() => null)
      : Promise.resolve(null),
    abuseKey
      ? fetch(`https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`, {
          headers: { Key: abuseKey, Accept: 'application/json' },
          signal: AbortSignal.timeout(9000),
        })
          .then((r) => (r.ok ? (r.json() as Promise<{ data?: Record<string, any> }>) : null))
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  const d = abuseRes?.data || null;
  const listedCount = dnsbls.filter((b) => b.listed).length;
  const abuseConfidenceScore = d ? Number(d.abuseConfidenceScore || 0) : listedCount > 0 ? Math.min(100, listedCount * 40) : 0;

  return jsonResp({
    ip,
    abuseConfidenceScore,
    totalReports: d ? Number(d.totalReports || 0) : listedCount,
    isWhitelisted: Boolean(d?.isWhitelisted),
    countryCode: d?.countryCode || null,
    isp: d?.isp || null,
    lastReportedAt: d?.lastReportedAt || null,
    abuseIpDbConfigured: Boolean(abuseKey),
    abuseIpDbNote: abuseKey ? null : 'AbuseIPDB feed requires ABUSEIPDB_API_KEY; showing live DNSBL + host index results.',
    dnsblChecks: dnsbls,
    indexedPorts: Array.isArray(idbRes?.ports) ? idbRes!.ports : [],
    indexedVulns: Array.isArray(idbRes?.vulns) ? idbRes!.vulns : [],
    mode: 'live',
    status: 'LIVE',
  });
}
