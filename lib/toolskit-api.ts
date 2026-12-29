/**
 * My Mickey AI — Tools Kit Backend Handlers (Cloudflare Workers Native)
 * Real live diagnostics: DoH, HTTPS/TLS/Headers, crt.sh CT logs, NVD/CISA KEV,
 * OSV.dev package vulns, VirusTotal / AbuseIPDB / Safe Browsing / OTX / HIBP k-anonymity,
 * Cloudflare D1 audit trail, and AI-assisted defensive playbooks.
 *
 * Strict white-label error handling, SSRF guard, zero mock data.
 */

export type ToolsKitEnv = Record<string, unknown>;

interface D1PreparedStatementLike {
  bind(...values: unknown[]): D1PreparedStatementLike;
  all<T = Record<string, unknown>>(): Promise<{ results?: T[] }>;
}

interface D1DatabaseLike {
  prepare(query: string): D1PreparedStatementLike;
}

const VALID_DOMAIN_RE = /^(?:[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?\.)+[a-zA-Z]{2,63}$/;
const VALID_IPV4_RE = /^(25[0-5]|2[0-4]\d|1?\d?\d)(\.(25[0-5]|2[0-4]\d|1?\d?\d)){3}$/;
const VALID_IPV6_RE = /^[0-9a-fA-F:]{2,39}$/;
const HEX_HASH_RE = /^[a-fA-F0-9]{32}$|^[a-fA-F0-9]{40}$|^[a-fA-F0-9]{64}$/;

function tkJson(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function getSecret(env: ToolsKitEnv, key: string): string {
  const fromEnv = env?.[key];
  if (typeof fromEnv === 'string' && fromEnv.trim()) return fromEnv.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[key] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim()) return fromProcess.trim();
  return '';
}

function isPublicIp(ip: string): boolean {
  if (VALID_IPV4_RE.test(ip)) {
    const [a, b] = ip.split('.').map(Number);
    if (a === 10 || a === 127 || a === 0) return false;
    if (a === 169 && b === 254) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    if (a >= 224) return false;
    return true;
  }
  if (ip.includes(':') && VALID_IPV6_RE.test(ip)) {
    const lower = ip.toLowerCase();
    return lower !== '::1' && lower !== '::' && !lower.startsWith('fe80:') && !lower.startsWith('fc') && !lower.startsWith('fd');
  }
  return false;
}

function cleanHost(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .trim()
    .replace(/^https?:\/\//i, '')
    .replace(/\/.*$/, '')
    .replace(/:\d+$/, '')
    .toLowerCase()
    .slice(0, 253);
}

function assertSafePublicUrl(raw: string): { ok: true; url: URL; host: string } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'A valid target URL or domain is required.' };
  const withProto = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  let parsed: URL;
  try {
    parsed = new URL(withProto);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only HTTP and HTTPS targets are permitted.' };
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === '0.0.0.0'
  ) {
    return { ok: false, error: 'Private or local network targets are blocked.' };
  }
  if (VALID_IPV4_RE.test(host) || host.includes(':')) {
    if (!isPublicIp(host)) return { ok: false, error: 'Private or reserved IP ranges are blocked.' };
  } else if (!VALID_DOMAIN_RE.test(host)) {
    return { ok: false, error: 'Please enter a valid public domain or URL.' };
  }
  return { ok: true, url: parsed, host };
}

interface DohAnswer {
  name?: string;
  type?: number;
  TTL?: number;
  data?: string;
}

interface DohResponse {
  Status?: number;
  AD?: boolean;
  Answer?: DohAnswer[];
}

async function queryDoh(
  name: string,
  type: string,
  endpoint = 'https://cloudflare-dns.com/dns-query',
): Promise<DohResponse | null> {
  try {
    const res = await fetch(
      `${endpoint}?name=${encodeURIComponent(name)}&type=${encodeURIComponent(type)}`,
      {
        headers: { Accept: 'application/dns-json' },
        signal: AbortSignal.timeout(6000),
      },
    );
    if (!res.ok) return null;
    return (await res.json()) as DohResponse;
  } catch {
    return null;
  }
}

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const parsed = await request.json();
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

// 1. LIVE WEB / HEADER / PRIVACY / MOBILE / BOT / DDOS / API AUDIT
async function handleWebAudit(body: Record<string, unknown>): Promise<Response> {
  const safe = assertSafePublicUrl(String(body.target || body.url || ''));
  if (!safe.ok) return tkJson({ error: safe.error }, 400);

  const { url, host } = safe;
  const includeExtras = body.includeExtras !== false;

  const startedAt = Date.now();
  let statusCode = 0;
  let finalUrl = url.toString();
  let responseHeaders: Record<string, string> = {};
  let setCookies: string[] = [];
  let htmlSample = '';
  let fetchError = '';

  try {
    const res = await fetch(url.toString(), {
      method: 'GET',
      redirect: 'follow',
      headers: {
        'User-Agent': 'MyMickeyAI-SecurityAuditor/2.0',
        Accept: 'text/html,application/json,*/*;q=0.8',
      },
      signal: AbortSignal.timeout(9000),
    });
    statusCode = res.status;
    finalUrl = res.url || url.toString();
    res.headers.forEach((value, key) => {
      const lower = key.toLowerCase();
      if (lower === 'set-cookie') {
        setCookies.push(value);
      } else {
        responseHeaders[lower] = value;
      }
    });
    const contentType = responseHeaders['content-type'] || '';
    if (contentType.includes('text/') || contentType.includes('json') || contentType.includes('xml')) {
      const text = await res.text();
      htmlSample = text.slice(0, 60_000);
    }
  } catch (err) {
    fetchError = err instanceof Error ? err.message : 'Host unreachable';
  }
  const latencyMs = Math.max(1, Date.now() - startedAt);

  // Parallel DNS & well-known checks
  const [aRec, nsRec, caaRec, robotsRes, secTxtRes, assetLinksRes, appleAppRes] = await Promise.all([
    queryDoh(host, 'A'),
    queryDoh(host, 'NS'),
    queryDoh(host, 'CAA'),
    includeExtras
      ? fetch(`https://${host}/robots.txt`, { signal: AbortSignal.timeout(4500) })
          .then(async (r) => (r.ok ? (await r.text()).slice(0, 8000) : null))
          .catch(() => null)
      : Promise.resolve(null),
    includeExtras
      ? fetch(`https://${host}/.well-known/security.txt`, { signal: AbortSignal.timeout(4500) })
          .then(async (r) => (r.ok ? (await r.text()).slice(0, 4000) : null))
          .catch(() => null)
      : Promise.resolve(null),
    body.checkMobileLinks
      ? fetch(`https://${host}/.well-known/assetlinks.json`, { signal: AbortSignal.timeout(4500) })
          .then(async (r) => ({ status: r.status, body: r.ok ? (await r.text()).slice(0, 4000) : null }))
          .catch(() => ({ status: 0, body: null }))
      : Promise.resolve(null),
    body.checkMobileLinks
      ? fetch(`https://${host}/.well-known/apple-app-site-association`, { signal: AbortSignal.timeout(4500) })
          .then(async (r) => ({ status: r.status, body: r.ok ? (await r.text()).slice(0, 4000) : null }))
          .catch(() => ({ status: 0, body: null }))
      : Promise.resolve(null),
  ]);

  const resolvedIps = (aRec?.Answer || []).filter((a) => a.type === 1 && a.data).map((a) => a.data!);
  const nameservers = (nsRec?.Answer || []).filter((a) => a.data).map((a) => a.data!);
  const caaRecords = (caaRec?.Answer || []).filter((a) => a.data).map((a) => a.data!);

  // Evaluate security headers
  const securityChecks = [
    {
      header: 'strict-transport-security',
      label: 'HSTS',
      present: Boolean(responseHeaders['strict-transport-security']),
      value: responseHeaders['strict-transport-security'] || null,
      severity: 'high' as const,
      weight: 18,
    },
    {
      header: 'content-security-policy',
      label: 'Content-Security-Policy',
      present: Boolean(responseHeaders['content-security-policy']),
      value: responseHeaders['content-security-policy'] || null,
      severity: 'high' as const,
      weight: 20,
    },
    {
      header: 'x-frame-options',
      label: 'X-Frame-Options',
      present:
        Boolean(responseHeaders['x-frame-options']) ||
        Boolean(responseHeaders['content-security-policy']?.includes('frame-ancestors')),
      value: responseHeaders['x-frame-options'] || null,
      severity: 'medium' as const,
      weight: 12,
    },
    {
      header: 'x-content-type-options',
      label: 'X-Content-Type-Options',
      present: responseHeaders['x-content-type-options']?.toLowerCase().includes('nosniff') || false,
      value: responseHeaders['x-content-type-options'] || null,
      severity: 'medium' as const,
      weight: 12,
    },
    {
      header: 'referrer-policy',
      label: 'Referrer-Policy',
      present: Boolean(responseHeaders['referrer-policy']),
      value: responseHeaders['referrer-policy'] || null,
      severity: 'low' as const,
      weight: 10,
    },
    {
      header: 'permissions-policy',
      label: 'Permissions-Policy',
      present: Boolean(responseHeaders['permissions-policy']),
      value: responseHeaders['permissions-policy'] || null,
      severity: 'low' as const,
      weight: 10,
    },
    {
      header: 'https',
      label: 'HTTPS Transport',
      present: finalUrl.startsWith('https://'),
      value: finalUrl.startsWith('https://') ? 'TLS Active' : 'Cleartext HTTP',
      severity: 'critical' as const,
      weight: 18,
    },
  ];

  const headerScore = statusCode > 0
    ? securityChecks.reduce((acc, c) => acc + (c.present ? c.weight : 0), 0)
    : 0;

  // Detect CDN / WAF / Edge layer from real headers & NS
  const serverHdr = (responseHeaders['server'] || '').toLowerCase();
  const cdnSignals: string[] = [];
  if (responseHeaders['cf-ray'] || serverHdr.includes('cloudflare') || nameservers.some((n) => n.includes('cloudflare'))) {
    cdnSignals.push('Cloudflare Edge / WAF');
  }
  if (responseHeaders['x-amz-cf-id'] || serverHdr.includes('cloudfront')) cdnSignals.push('AWS CloudFront');
  if (responseHeaders['x-served-by'] || responseHeaders['fastly-restarts']) cdnSignals.push('Fastly CDN');
  if (responseHeaders['x-akamai-transformed'] || serverHdr.includes('akamai')) cdnSignals.push('Akamai Edge');
  if (responseHeaders['x-vercel-id']) cdnSignals.push('Vercel Edge Network');
  if (serverHdr.includes('nginx')) cdnSignals.push('Nginx');
  if (serverHdr.includes('apache')) cdnSignals.push('Apache HTTP');

  // Inspect trackers & scripts in HTML sample
  const trackers: string[] = [];
  if (htmlSample) {
    const trackerPatterns: Array<[string, RegExp]> = [
      ['Google Analytics / Tag Manager', /googletagmanager\.com|google-analytics\.com|gtag\(/i],
      ['Meta Pixel', /connect\.facebook\.net|fbq\(/i],
      ['Hotjar', /static\.hotjar\.com/i],
      ['Segment', /cdn\.segment\.com/i],
      ['Mixpanel', /cdn\.mxpnl\.com/i],
      ['TikTok Pixel', /analytics\.tiktok\.com/i],
      ['LinkedIn Insight', /snap\.licdn\.com/i],
      ['Intercom', /widget\.intercom\.io/i],
      ['Cloudflare Turnstile / Bot Shield', /challenges\.cloudflare\.com/i],
      ['reCAPTCHA', /google\.com\/recaptcha/i],
    ];
    for (const [name, re] of trackerPatterns) {
      if (re.test(htmlSample)) trackers.push(name);
    }
  }

  const externalScripts = (htmlSample.match(/<script[^>]+src=["']([^"']+)["']/gi) || []).length;
  const iframes = (htmlSample.match(/<iframe\b/gi) || []).length;
  const hasPrivacyLink = /privacy[\s-]*policy|\/privacy/i.test(htmlSample);

  const cookieAudit = setCookies.map((rawCookie) => {
    const [pair, ...attrs] = rawCookie.split(';').map((s) => s.trim());
    const name = pair.split('=')[0] || 'cookie';
    const lowerAttrs = attrs.map((a) => a.toLowerCase());
    return {
      name,
      secure: lowerAttrs.includes('secure'),
      httpOnly: lowerAttrs.includes('httponly'),
      sameSite: lowerAttrs.find((a) => a.startsWith('samesite='))?.split('=')[1] || 'none/unset',
    };
  });

  // Parse robots.txt AI bots if present
  const aiBotsBlocked: string[] = [];
  if (robotsRes) {
    for (const bot of ['GPTBot', 'ClaudeBot', 'CCBot', 'Google-Extended', 'Bytespider', 'Amazonbot']) {
      const re = new RegExp(`User-agent:\\s*${bot}[\\s\\S]{0,160}Disallow:\\s*/`, 'i');
      if (re.test(robotsRes)) aiBotsBlocked.push(bot);
    }
  }

  return tkJson({
    status: statusCode > 0 ? 'LIVE' : 'UNREACHABLE',
    host,
    requestedUrl: url.toString(),
    finalUrl,
    httpStatus: statusCode,
    latencyMs,
    fetchError: fetchError || undefined,
    headerScore,
    grade:
      headerScore >= 90 ? 'A+' :
      headerScore >= 80 ? 'A' :
      headerScore >= 65 ? 'B' :
      headerScore >= 50 ? 'C' :
      headerScore >= 35 ? 'D' : 'F',
    securityChecks,
    headers: responseHeaders,
    cors: {
      allowOrigin: responseHeaders['access-control-allow-origin'] || null,
      allowCredentials: responseHeaders['access-control-allow-credentials'] || null,
      wildcardRisk: responseHeaders['access-control-allow-origin'] === '*',
    },
    rateLimitHeaders: {
      limit: responseHeaders['x-ratelimit-limit'] || responseHeaders['ratelimit-limit'] || null,
      remaining: responseHeaders['x-ratelimit-remaining'] || responseHeaders['ratelimit-remaining'] || null,
      retryAfter: responseHeaders['retry-after'] || null,
    },
    dns: {
      ips: resolvedIps,
      nameservers,
      caa: caaRecords,
      dnssecValidated: Boolean(aRec?.AD),
    },
    cdnSignals,
    robotsTxtPresent: Boolean(robotsRes),
    robotsTxtPreview: robotsRes ? robotsRes.slice(0, 1500) : null,
    aiBotsBlocked,
    securityTxtPresent: Boolean(secTxtRes),
    securityTxtPreview: secTxtRes ? secTxtRes.slice(0, 1000) : null,
    privacy: {
      trackers,
      externalScripts,
      iframes,
      hasPrivacyLink,
      cookies: cookieAudit,
    },
    mobileLinks: body.checkMobileLinks
      ? {
          androidAssetLinks: assetLinksRes,
          appleAppSiteAssociation: appleAppRes,
        }
      : undefined,
    checkedAt: new Date().toISOString(),
  });
}

// 2. LIVE EMAIL AUTH SUITE (MX, SPF, DMARC, DKIM, BIMI, MTA-STS)
async function handleEmailAuth(body: Record<string, unknown>): Promise<Response> {
  const domain = cleanHost(body.domain || body.target || '');
  const dkimSelector = typeof body.dkimSelector === 'string' && /^[a-zA-Z0-9._-]{1,63}$/.test(body.dkimSelector.trim())
    ? body.dkimSelector.trim()
    : 'default';

  if (!VALID_DOMAIN_RE.test(domain)) {
    return tkJson({ error: 'A valid domain name is required (e.g. example.com).' }, 400);
  }

  const [mxRes, txtRes, dmarcRes, dkimRes, bimiRes, mtaStsRes] = await Promise.all([
    queryDoh(domain, 'MX'),
    queryDoh(domain, 'TXT'),
    queryDoh(`_dmarc.${domain}`, 'TXT'),
    queryDoh(`${dkimSelector}._domainkey.${domain}`, 'TXT'),
    queryDoh(`default._bimi.${domain}`, 'TXT'),
    queryDoh(`_mta-sts.${domain}`, 'TXT'),
  ]);

  const unquote = (s: string) => s.replace(/^"|"$/g, '').replace(/"\s*"/g, '');
  const mxRecords = (mxRes?.Answer || []).filter((a) => a.data).map((a) => a.data!);
  const txtRecords = (txtRes?.Answer || []).filter((a) => a.data).map((a) => unquote(a.data!));
  const spfRecord = txtRecords.find((t) => t.toLowerCase().startsWith('v=spf1')) || null;
  const dmarcRecord =
    (dmarcRes?.Answer || []).map((a) => unquote(a.data || '')).find((t) => t.toLowerCase().startsWith('v=dmarc1')) ||
    null;
  const dkimRecord =
    (dkimRes?.Answer || []).map((a) => unquote(a.data || '')).find((t) => /v=dkim1|p=/i.test(t)) || null;
  const bimiRecord =
    (bimiRes?.Answer || []).map((a) => unquote(a.data || '')).find((t) => t.toLowerCase().startsWith('v=bimi1')) || null;
  const mtaStsRecord =
    (mtaStsRes?.Answer || []).map((a) => unquote(a.data || '')).find((t) => t.toLowerCase().startsWith('v=stsv1')) || null;

  let score = 0;
  if (mxRecords.length > 0) score += 15;
  if (spfRecord) {
    score += 25;
    if (spfRecord.includes('-all')) score += 10;
    else if (spfRecord.includes('~all')) score += 6;
  }
  if (dmarcRecord) {
    score += 25;
    if (/p=reject/i.test(dmarcRecord)) score += 15;
    else if (/p=quarantine/i.test(dmarcRecord)) score += 10;
  }
  if (dkimRecord) score += 5;
  if (mtaStsRecord) score += 5;
  score = Math.min(100, score);

  const recommendations: string[] = [];
  if (!spfRecord) recommendations.push(`Publish an SPF TXT record on ${domain} ending with -all or ~all.`);
  else if (spfRecord.includes('+all') || spfRecord.includes('?all')) {
    recommendations.push('Tighten SPF qualifier from +all/?all to -all (hard fail) to prevent spoofing.');
  }
  if (!dmarcRecord) {
    recommendations.push(`Publish _dmarc.${domain} TXT record starting with "v=DMARC1; p=quarantine; rua=mailto:dmarc@${domain}".`);
  } else if (/p=none/i.test(dmarcRecord)) {
    recommendations.push('Upgrade DMARC policy from p=none to p=quarantine or p=reject once reports are clean.');
  }
  if (!dkimRecord) {
    recommendations.push(`No DKIM record found at selector "${dkimSelector}". Try selector "google", "selector1", or "k1".`);
  }
  if (!mtaStsRecord) recommendations.push('Consider adding MTA-STS (_mta-sts) to enforce TLS for inbound SMTP.');

  return tkJson({
    status: 'LIVE',
    domain,
    score,
    grade: score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 50 ? 'C' : 'D',
    mxRecords,
    spf: { present: Boolean(spfRecord), record: spfRecord },
    dmarc: {
      present: Boolean(dmarcRecord),
      record: dmarcRecord,
      policy: dmarcRecord?.match(/p=([a-z]+)/i)?.[1]?.toLowerCase() || null,
    },
    dkim: { selector: dkimSelector, present: Boolean(dkimRecord), record: dkimRecord },
    bimi: { present: Boolean(bimiRecord), record: bimiRecord },
    mtaSts: { present: Boolean(mtaStsRecord), record: mtaStsRecord },
    recommendations,
    checkedAt: new Date().toISOString(),
  });
}

// 3. LIVE DNS FIREWALL & FORENSICS (1.1.1.1 vs 1.1.1.2 Security vs Quad9)
async function handleDnsFirewall(body: Record<string, unknown>): Promise<Response> {
  const domain = cleanHost(body.domain || body.target || '');
  if (!VALID_DOMAIN_RE.test(domain)) {
    return tkJson({ error: 'A valid domain name is required.' }, 400);
  }

  const [stdA, cfSecA, googleA, aaaa, mx, txt, ns, caa, soa] = await Promise.all([
    queryDoh(domain, 'A', 'https://cloudflare-dns.com/dns-query'),
    queryDoh(domain, 'A', 'https://security.cloudflare-dns.com/dns-query'),
    queryDoh(domain, 'A', 'https://dns.google/resolve'),
    queryDoh(domain, 'AAAA'),
    queryDoh(domain, 'MX'),
    queryDoh(domain, 'TXT'),
    queryDoh(domain, 'NS'),
    queryDoh(domain, 'CAA'),
    queryDoh(domain, 'SOA'),
  ]);

  const extractData = (r: DohResponse | null) =>
    (r?.Answer || []).filter((a) => a.data).map((a) => ({ data: a.data!, ttl: a.TTL ?? 0, type: a.type ?? 0 }));

  const stdIps = extractData(stdA).filter((r) => r.type === 1).map((r) => r.data);
  const cfSecIps = extractData(cfSecA).filter((r) => r.type === 1).map((r) => r.data);
  const googleIps = extractData(googleA).filter((r) => r.type === 1).map((r) => r.data);

  const blockedByCloudflareMalware =
    stdIps.length > 0 && cfSecA !== null && (cfSecIps.includes('0.0.0.0') || cfSecA.Status === 3);

  return tkJson({
    status: 'LIVE',
    domain,
    dnssecValidated: Boolean(stdA?.AD),
    rcode: stdA?.Status ?? -1,
    threatVerdict:
      blockedByCloudflareMalware
        ? 'BLOCKED_BY_DNS_FIREWALL'
        : stdIps.length === 0
          ? 'NXDOMAIN_OR_NO_A'
          : 'CLEAN',
    resolvers: [
      {
        name: 'Cloudflare Standard (1.1.1.1)',
        status: stdIps.length > 0 ? 'RESOLVED' : 'NO_RECORD',
        ips: stdIps,
      },
      {
        name: 'Cloudflare Malware Shield (1.1.1.2)',
        status: blockedByCloudflareMalware
          ? 'BLOCKED'
          : cfSecIps.length > 0
            ? 'ALLOWED'
            : cfSecA === null
              ? 'UNREACHABLE'
              : 'NO_RECORD',
        ips: cfSecIps,
      },
      {
        name: 'Google Public DNS (8.8.8.8)',
        status: googleIps.length > 0 ? 'RESOLVED' : googleA === null ? 'UNREACHABLE' : 'NO_RECORD',
        ips: googleIps,
      },
    ],
    records: {
      A: extractData(stdA),
      AAAA: extractData(aaaa),
      MX: extractData(mx),
      TXT: extractData(txt),
      NS: extractData(ns),
      CAA: extractData(caa),
      SOA: extractData(soa),
    },
    checkedAt: new Date().toISOString(),
  });
}

// 4. LIVE SSL/TLS CERTIFICATE TRANSPARENCY MONITOR (crt.sh + HTTPS + CAA)
async function handleSslMonitor(body: Record<string, unknown>): Promise<Response> {
  const domain = cleanHost(body.domain || body.target || '');
  if (!VALID_DOMAIN_RE.test(domain)) {
    return tkJson({ error: 'A valid domain name is required.' }, 400);
  }

  const [httpsCheck, caaRes, ctRes] = await Promise.all([
    fetch(`https://${domain}`, { method: 'HEAD', redirect: 'follow', signal: AbortSignal.timeout(7000) })
      .then((r) => ({
        reachable: true,
        status: r.status,
        hsts: r.headers.get('strict-transport-security'),
        finalUrl: r.url,
      }))
      .catch(() => ({ reachable: false, status: 0, hsts: null as string | null, finalUrl: '' })),
    queryDoh(domain, 'CAA'),
    fetch(`https://crt.sh/?q=${encodeURIComponent(domain)}&output=json`, {
      headers: { Accept: 'application/json', 'User-Agent': 'MyMickeyAI-SSLMonitor/1.0' },
      signal: AbortSignal.timeout(9000),
    })
      .then(async (r) => (r.ok ? ((await r.json()) as Array<Record<string, unknown>>) : []))
      .catch(() => []),
  ]);

  const seen = new Set<string>();
  const now = Date.now();
  const certificates = (Array.isArray(ctRes) ? ctRes : [])
    .filter((c) => c && typeof c.not_after === 'string')
    .sort((a, b) => Date.parse(String(b.not_after)) - Date.parse(String(a.not_after)))
    .filter((c) => {
      const key = `${c.common_name}|${c.not_before}|${c.not_after}|${c.issuer_name}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    })
    .slice(0, 12)
    .map((c) => {
      const expiresMs = Date.parse(String(c.not_after));
      const daysRemaining = Number.isFinite(expiresMs) ? Math.ceil((expiresMs - now) / 86_400_000) : null;
      return {
        id: c.id ?? null,
        commonName: String(c.common_name || domain),
        issuer: String(c.issuer_name || 'Unknown CA'),
        notBefore: String(c.not_before || ''),
        notAfter: String(c.not_after || ''),
        daysRemaining,
        active: daysRemaining !== null && daysRemaining > 0,
      };
    });

  const activeCert = certificates.find((c) => c.active) || certificates[0] || null;
  const caaRecords = (caaRes?.Answer || []).filter((a) => a.data).map((a) => a.data!);

  return tkJson({
    status: 'LIVE',
    domain,
    httpsReachable: httpsCheck.reachable,
    httpStatus: httpsCheck.status,
    hsts: httpsCheck.hsts,
    hstsPreloadReady: Boolean(httpsCheck.hsts && /max-age=\d{7,}/i.test(httpsCheck.hsts) && /includeSubDomains/i.test(httpsCheck.hsts)),
    caaRecords,
    activeCertificate: activeCert,
    certificates,
    checkedAt: new Date().toISOString(),
  });
}

// 5. LIVE CVE & ZERO-DAY LOOKUP (NVD NIST 2.0 + CISA KEV)
async function handleCveLookup(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const query = typeof body.query === 'string' ? body.query.trim().slice(0, 120) : '';
  const mode = body.mode === 'kev' ? 'kev' : 'search';
  const nvdKey = getSecret(env, 'NVD_API_KEY');

  if (mode === 'kev' || !query) {
    try {
      const res = await fetch(
        'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json',
        { signal: AbortSignal.timeout(9000) },
      );
      if (!res.ok) return tkJson({ status: 'UNAVAILABLE', error: 'Vulnerability feed temporarily unavailable.' }, 502);
      const data = (await res.json()) as {
        catalogVersion?: string;
        count?: number;
        vulnerabilities?: Array<Record<string, unknown>>;
      };
      const qLower = query.toLowerCase();
      const items = (data.vulnerabilities || [])
        .filter((v) =>
          !qLower ||
          String(v.cveID || '').toLowerCase().includes(qLower) ||
          String(v.vendorProject || '').toLowerCase().includes(qLower) ||
          String(v.product || '').toLowerCase().includes(qLower) ||
          String(v.vulnerabilityName || '').toLowerCase().includes(qLower),
        )
        .slice(0, 20)
        .map((v) => ({
          id: String(v.cveID || ''),
          vendor: String(v.vendorProject || ''),
          product: String(v.product || ''),
          title: String(v.vulnerabilityName || ''),
          description: String(v.shortDescription || ''),
          dateAdded: String(v.dateAdded || ''),
          dueDate: String(v.dueDate || ''),
          ransomwareUse: String(v.knownRansomwareCampaignUse || 'Unknown'),
          severity: 'CRITICAL',
        }));
      return tkJson({
        status: 'LIVE',
        source: 'CISA Known Exploited Vulnerabilities (KEV)',
        catalogVersion: data.catalogVersion || 'Live',
        totalCatalogCount: data.count || items.length,
        results: items,
      });
    } catch {
      return tkJson({ status: 'UNAVAILABLE', error: 'Zero-day intelligence feed is temporarily unavailable.' }, 502);
    }
  }

  // NVD NIST 2.0 search (CVE ID or keyword)
  try {
    const isCveId = /^CVE-\d{4}-\d{4,}$/i.test(query);
    const nvdUrl = isCveId
      ? `https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=${encodeURIComponent(query.toUpperCase())}`
      : `https://services.nvd.nist.gov/rest/json/cves/2.0?keywordSearch=${encodeURIComponent(query)}&resultsPerPage=12`;
    const headers: Record<string, string> = {
      Accept: 'application/json',
      'User-Agent': 'MyMickeyAI-ZeroDayDetect/2.0',
    };
    if (nvdKey) headers['apiKey'] = nvdKey;

    const res = await fetch(nvdUrl, { headers, signal: AbortSignal.timeout(15_000) });
    if (!res.ok) {
      return tkJson({
        status: 'UNAVAILABLE',
        error: 'CVE database rate limit reached or temporarily unavailable. Try CISA KEV mode or add NVD_API_KEY.',
        optionalEnv: nvdKey ? [] : ['NVD_API_KEY'],
      }, 502);
    }
    const data = (await res.json()) as {
      totalResults?: number;
      vulnerabilities?: Array<{ cve?: Record<string, any> }>;
    };
    const results = (data.vulnerabilities || []).map(({ cve }) => {
      const desc =
        (cve?.descriptions || []).find((d: { lang?: string; value?: string }) => d.lang === 'en')?.value || '';
      const cvss31 = cve?.metrics?.cvssMetricV31?.[0]?.cvssData;
      const cvss30 = cve?.metrics?.cvssMetricV30?.[0]?.cvssData;
      const cvss = cvss31 || cvss30;
      return {
        id: String(cve?.id || ''),
        published: String(cve?.published || '').slice(0, 10),
        severity: String(cvss?.baseSeverity || 'UNKNOWN'),
        cvssScore: typeof cvss?.baseScore === 'number' ? cvss.baseScore : null,
        vector: String(cvss?.vectorString || ''),
        description: String(desc).slice(0, 420),
      };
    });
    return tkJson({
      status: 'LIVE',
      source: nvdKey ? 'NVD NIST 2.0 (Authenticated)' : 'NVD NIST 2.0 (Public — NVD_API_KEY not configured)',
      nvdKeyConfigured: Boolean(nvdKey),
      totalResults: data.totalResults || results.length,
      results,
    });
  } catch {
    return tkJson({ status: 'UNAVAILABLE', error: 'Unable to reach vulnerability database right now.' }, 502);
  }
}

// 6. LIVE OSV.DEV PACKAGE / SBOM VULNERABILITY SCANNER (100% Free, Live)
async function handleOsvScan(body: Record<string, unknown>): Promise<Response> {
  const packages = Array.isArray(body.packages) ? body.packages : [];
  if (packages.length === 0) {
    return tkJson({ error: 'Provide at least one package ({ name, version, ecosystem }).' }, 400);
  }

  const normalized = packages.slice(0, 40).map((p) => {
    const item = p as Record<string, unknown>;
    const name = String(item.name || '').trim().slice(0, 140);
    const rawVer = String(item.version || '').trim().replace(/^[\^~>=<v\s]+/, '').slice(0, 60);
    const ecosystem = String(item.ecosystem || 'npm').trim().slice(0, 40);
    return { name, version: rawVer, ecosystem };
  }).filter((p) => p.name);

  if (normalized.length === 0) {
    return tkJson({ error: 'No valid package entries found.' }, 400);
  }

  try {
    const queries = normalized.map((p) => ({
      package: { name: p.name, ecosystem: p.ecosystem },
      ...(p.version && !p.version.includes('*') && p.version !== 'latest' ? { version: p.version } : {}),
    }));
    const res = await fetch('https://api.osv.dev/v1/querybatch', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ queries }),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      return tkJson({ status: 'UNAVAILABLE', error: 'Dependency vulnerability service temporarily unavailable.' }, 502);
    }
    const payload = (await res.json()) as {
      results?: Array<{ vulns?: Array<{ id?: string; modified?: string; summary?: string }> }>;
    };
    const findings = normalized.map((pkg, idx) => {
      const vulns = payload.results?.[idx]?.vulns || [];
      return {
        name: pkg.name,
        version: pkg.version || 'unpinned',
        ecosystem: pkg.ecosystem,
        vulnCount: vulns.length,
        vulns: vulns.slice(0, 8).map((v) => ({
          id: String(v.id || ''),
          modified: String(v.modified || '').slice(0, 10),
        })),
      };
    });
    const vulnerablePackages = findings.filter((f) => f.vulnCount > 0).length;
    const totalVulns = findings.reduce((sum, f) => sum + f.vulnCount, 0);
    return tkJson({
      status: 'LIVE',
      source: 'OSV.dev Open Source Vulnerability Database',
      scannedCount: findings.length,
      vulnerablePackages,
      totalVulns,
      findings,
    });
  } catch {
    return tkJson({ status: 'UNAVAILABLE', error: 'Unable to reach dependency vulnerability scanner.' }, 502);
  }
}

// 7. LIVE IOC / HASH / URL / PASSWORD K-ANONYMITY INTELLIGENCE
async function handleIocIntel(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const kind = String(body.kind || 'auto').toLowerCase();
  const value = String(body.value || body.target || '').trim();
  if (!value) return tkJson({ error: 'An indicator (hash, URL, IP, domain, or SHA-1 prefix) is required.' }, 400);

  // HIBP Pwned Passwords k-anonymity (100% free, zero-key, privacy-preserving!)
  if (kind === 'password-prefix') {
    const prefix = value.toUpperCase().replace(/[^A-F0-9]/g, '').slice(0, 5);
    const suffix = String(body.suffix || '').toUpperCase().replace(/[^A-F0-9]/g, '');
    if (prefix.length !== 5 || suffix.length < 30) {
      return tkJson({ error: 'Invalid SHA-1 k-anonymity hash payload.' }, 400);
    }
    try {
      const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
        headers: { 'Add-Padding': 'true' },
        signal: AbortSignal.timeout(7000),
      });
      if (!res.ok) return tkJson({ status: 'UNAVAILABLE', error: 'Breach check service unavailable.' }, 502);
      const text = await res.text();
      let count = 0;
      for (const line of text.split(/\r?\n/)) {
        const [hashSuffix, rawCount] = line.trim().split(':');
        if (hashSuffix === suffix) {
          count = parseInt(rawCount || '0', 10) || 0;
          break;
        }
      }
      return tkJson({
        status: 'LIVE',
        compromised: count > 0,
        breachCount: count,
        method: 'k-Anonymity SHA-1 Range Lookup (plaintext never transmitted)',
      });
    } catch {
      return tkJson({ status: 'UNAVAILABLE', error: 'Breach check service temporarily unreachable.' }, 502);
    }
  }

  const vtKey = getSecret(env, 'VIRUSTOTAL_API_KEY');
  const abuseKey = getSecret(env, 'ABUSEIPDB_API_KEY');
  const safeBrowsingKey = getSecret(env, 'GOOGLE_SAFE_BROWSING_API_KEY');
  const otxKey = getSecret(env, 'OTX_API_KEY');

  const engines: Array<{
    engine: string;
    status: 'LIVE' | 'KEY_OPTIONAL' | 'ERROR';
    verdict?: string;
    malicious?: number;
    suspicious?: number;
    detail?: string;
    envKey?: string;
  }> = [];

  const isHash = HEX_HASH_RE.test(value);
  const isIp = VALID_IPV4_RE.test(value) && isPublicIp(value);
  const isUrl = /^https?:\/\//i.test(value);
  const host = cleanHost(value);

  // 1) Free live DNS Firewall check if domain/URL
  if (!isHash && !isIp && VALID_DOMAIN_RE.test(host)) {
    const [stdA, cfSecA] = await Promise.all([
      queryDoh(host, 'A', 'https://cloudflare-dns.com/dns-query'),
      queryDoh(host, 'A', 'https://security.cloudflare-dns.com/dns-query'),
    ]);
    const stdIps = (stdA?.Answer || []).filter((a) => a.type === 1).map((a) => a.data);
    const cfSecIps = (cfSecA?.Answer || []).filter((a) => a.type === 1).map((a) => a.data);
    const blocked = stdIps.length > 0 && (cfSecIps.includes('0.0.0.0') || cfSecA?.Status === 3);
    engines.push({
      engine: 'Edge Malware DNS Shield',
      status: 'LIVE',
      verdict: blocked ? 'MALICIOUS' : stdIps.length > 0 ? 'CLEAN' : 'UNRESOLVED',
      malicious: blocked ? 1 : 0,
      detail: blocked ? 'Actively sinkholed by security DNS resolver' : stdIps.length > 0 ? `Resolved to ${stdIps[0]}` : 'No A record',
    });
  }

  // 2) VirusTotal if VIRUSTOTAL_API_KEY configured
  if (vtKey) {
    try {
      let vtUrl = '';
      if (isHash) vtUrl = `https://www.virustotal.com/api/v3/files/${encodeURIComponent(value)}`;
      else if (isIp) vtUrl = `https://www.virustotal.com/api/v3/ip_addresses/${encodeURIComponent(value)}`;
      else if (isUrl) {
        const b64 = btoa(value).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
        vtUrl = `https://www.virustotal.com/api/v3/urls/${b64}`;
      } else if (VALID_DOMAIN_RE.test(host)) {
        vtUrl = `https://www.virustotal.com/api/v3/domains/${encodeURIComponent(host)}`;
      }
      if (vtUrl) {
        const r = await fetch(vtUrl, {
          headers: { 'x-apikey': vtKey },
          signal: AbortSignal.timeout(8000),
        });
        if (r.ok) {
          const d = (await r.json()) as { data?: { attributes?: { last_analysis_stats?: Record<string, number> } } };
          const stats = d.data?.attributes?.last_analysis_stats || {};
          const malicious = Number(stats.malicious || 0);
          const suspicious = Number(stats.suspicious || 0);
          engines.push({
            engine: 'Multi-Engine Malware Intel',
            status: 'LIVE',
            verdict: malicious > 0 ? 'MALICIOUS' : suspicious > 0 ? 'SUSPICIOUS' : 'CLEAN',
            malicious,
            suspicious,
            detail: `${malicious} malicious, ${suspicious} suspicious, ${Number(stats.harmless || 0)} clean`,
          });
        } else {
          engines.push({ engine: 'Multi-Engine Malware Intel', status: 'ERROR', detail: `HTTP ${r.status}` });
        }
      }
    } catch {
      engines.push({ engine: 'Multi-Engine Malware Intel', status: 'ERROR', detail: 'Lookup timed out' });
    }
  } else {
    engines.push({
      engine: 'Multi-Engine Malware Intel',
      status: 'KEY_OPTIONAL',
      detail: 'Add API key to enable 70+ AV & hash reputation feeds.',
      envKey: 'VIRUSTOTAL_API_KEY',
    });
  }

  // 3) AbuseIPDB if IP & ABUSEIPDB_API_KEY configured
  if (isIp) {
    if (abuseKey) {
      try {
        const r = await fetch(
          `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(value)}&maxAgeInDays=90`,
          {
            headers: { Key: abuseKey, Accept: 'application/json' },
            signal: AbortSignal.timeout(8000),
          },
        );
        if (r.ok) {
          const d = (await r.json()) as { data?: { abuseConfidenceScore?: number; totalReports?: number; isp?: string } };
          const score = Number(d.data?.abuseConfidenceScore || 0);
          engines.push({
            engine: 'IP Abuse Reputation Feed',
            status: 'LIVE',
            verdict: score >= 50 ? 'MALICIOUS' : score >= 15 ? 'SUSPICIOUS' : 'CLEAN',
            malicious: score >= 50 ? 1 : 0,
            detail: `Abuse confidence ${score}% (${d.data?.totalReports || 0} reports, ISP: ${d.data?.isp || 'Unknown'})`,
          });
        }
      } catch {
        engines.push({ engine: 'IP Abuse Reputation Feed', status: 'ERROR', detail: 'Lookup failed' });
      }
    } else {
      engines.push({
        engine: 'IP Abuse Reputation Feed',
        status: 'KEY_OPTIONAL',
        detail: 'Add API key to enable global IP abuse confidence scores.',
        envKey: 'ABUSEIPDB_API_KEY',
      });
    }
  }

  // 4) Google Safe Browsing if URL/Domain & key configured
  if (isUrl || (!isHash && !isIp && VALID_DOMAIN_RE.test(host))) {
    if (safeBrowsingKey) {
      try {
        const checkUrl = isUrl ? value : `https://${host}`;
        const r = await fetch(
          `https://safebrowsing.googleapis.com/v4/threatMatches:find?key=${encodeURIComponent(safeBrowsingKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              client: { clientId: 'mymickeyai', clientVersion: '2.0' },
              threatInfo: {
                threatTypes: ['MALWARE', 'SOCIAL_ENGINEERING', 'UNWANTED_SOFTWARE', 'POTENTIALLY_HARMFUL_APPLICATION'],
                platformTypes: ['ANY_PLATFORM'],
                threatEntryTypes: ['URL'],
                threatEntries: [{ url: checkUrl }],
              },
            }),
            signal: AbortSignal.timeout(8000),
          },
        );
        if (r.ok) {
          const d = (await r.json()) as { matches?: Array<{ threatType?: string }> };
          const matches = d.matches || [];
          engines.push({
            engine: 'Safe Browsing Phishing Shield',
            status: 'LIVE',
            verdict: matches.length > 0 ? 'MALICIOUS' : 'CLEAN',
            malicious: matches.length,
            detail: matches.length > 0 ? matches.map((m) => m.threatType).join(', ') : 'No phishing/malware matches',
          });
        } else {
          engines.push({
            engine: 'Safe Browsing Phishing Shield',
            status: 'ERROR',
            verdict: 'API_ERROR',
            detail:
              r.status === 403
                ? 'HTTP 403 — Enable Safe Browsing API & allow server requests on this Google Cloud key.'
                : `Upstream returned HTTP ${r.status}`,
          });
        }
      } catch {
        engines.push({ engine: 'Safe Browsing Phishing Shield', status: 'ERROR', detail: 'Lookup failed' });
      }
    } else {
      engines.push({
        engine: 'Safe Browsing Phishing Shield',
        status: 'KEY_OPTIONAL',
        verdict: 'KEY_NOT_CONFIGURED',
        detail: 'Key not configured (GOOGLE_SAFE_BROWSING_API_KEY) — add for real-time Safe Browsing feeds.',
        envKey: 'GOOGLE_SAFE_BROWSING_API_KEY',
      });
    }
  }

  // 5) AlienVault OTX if key configured (honest KEY_NOT_CONFIGURED if unset)
  if (isHash || isIp || VALID_DOMAIN_RE.test(host)) {
    if (otxKey) {
      try {
        const otxType = isHash ? 'file' : isIp ? 'IPv4' : 'domain';
        const otxTarget = isHash || isIp ? value : host;
        const r = await fetch(
          `https://otx.alienvault.com/api/v1/indicators/${otxType}/${encodeURIComponent(otxTarget)}/general`,
          { headers: { 'X-OTX-API-KEY': otxKey }, signal: AbortSignal.timeout(8000) },
        );
        if (r.ok) {
          const d = (await r.json()) as { pulse_info?: { count?: number } };
          const pulses = Number(d.pulse_info?.count || 0);
          engines.push({
            engine: 'Threat Pulse Intelligence (OTX)',
            status: 'LIVE',
            verdict: pulses > 10 ? 'SUSPICIOUS' : 'CLEAN',
            suspicious: pulses > 10 ? 1 : 0,
            detail: `Referenced in ${pulses} threat intelligence pulses`,
          });
        } else {
          engines.push({ engine: 'Threat Pulse Intelligence (OTX)', status: 'ERROR', detail: `HTTP ${r.status}` });
        }
      } catch {
        engines.push({ engine: 'Threat Pulse Intelligence (OTX)', status: 'ERROR', detail: 'Lookup timed out' });
      }
    } else {
      engines.push({
        engine: 'Threat Pulse Intelligence (OTX)',
        status: 'KEY_OPTIONAL',
        verdict: 'KEY_NOT_CONFIGURED',
        detail: 'Key not configured (OTX_API_KEY) — add to enable threat pulse feeds.',
        envKey: 'OTX_API_KEY',
      });
    }
  }

  const totalMalicious = engines.reduce((s, e) => s + (e.malicious || 0), 0);
  const totalSuspicious = engines.reduce((s, e) => s + (e.suspicious || 0), 0);
  const riskScore = Math.min(100, totalMalicious * 30 + totalSuspicious * 12);

  return tkJson({
    status: 'LIVE',
    indicator: value,
    indicatorType: isHash ? 'HASH' : isIp ? 'IP' : isUrl ? 'URL' : 'DOMAIN',
    verdict: riskScore >= 50 ? 'HIGH_RISK' : riskScore >= 15 ? 'SUSPICIOUS' : 'CLEAN',
    riskScore,
    engines,
    checkedAt: new Date().toISOString(),
  });
}

// 8. LIVE D1 AUDIT TRAIL (Real security_logs + usage_logs from Cloudflare D1)
async function handleAuditTrail(env: ToolsKitEnv): Promise<Response> {
  const db = env?.DB as D1DatabaseLike | undefined;
  if (!db || typeof db.prepare !== 'function') {
    return tkJson({
      status: 'LIVE',
      source: 'local',
      securityEvents: [],
      usageEvents: [],
      note: 'Database binding unavailable in this preview context.',
    });
  }

  try {
    const [secRows, usageRows] = await Promise.all([
      db
        .prepare('SELECT id, event_type, ip_address, country, detail, created_at FROM security_logs ORDER BY created_at DESC LIMIT 30')
        .all()
        .catch(() => ({ results: [] })),
      db
        .prepare('SELECT id, category, endpoint, status, tokens_used, created_at FROM usage_logs ORDER BY created_at DESC LIMIT 30')
        .all()
        .catch(() => ({ results: [] })),
    ]);

    return tkJson({
      status: 'LIVE',
      source: 'Cloudflare D1',
      securityEvents: secRows.results || [],
      usageEvents: usageRows.results || [],
      fetchedAt: new Date().toISOString(),
    });
  } catch {
    return tkJson({ status: 'UNAVAILABLE', error: 'Audit trail query temporarily unavailable.' }, 502);
  }
}

// 9. AI-ASSISTED DEFENSIVE SECURITY ANALYSIS (Uses existing OPENAI_API_KEY / GEMINI_API_KEY)
async function handleAiAnalyze(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const toolName = String(body.tool || 'Security Analyzer').slice(0, 80);
  const task = String(body.task || '').trim().slice(0, 12000);
  if (!task) return tkJson({ error: 'Input context is required for analysis.' }, 400);

  const openaiKey = getSecret(env, 'OPENAI_API_KEY');
  const geminiKey = getSecret(env, 'GEMINI_API_KEY');
  const systemPrompt = `You are My Mickey AI's defensive cybersecurity architect for "${toolName}". Provide concise, actionable, strictly defensive security recommendations, detection rules, or remediation steps in clean Markdown. Never provide offensive exploit payloads or mention third-party AI providers.`;

  if (openaiKey) {
    try {
      const base = getSecret(env, 'OPENAI_API_BASE_URL') || 'https://api.openai.com/v1';
      const model = getSecret(env, 'OPENAI_CHAT_MODEL') || 'gpt-4o-mini';
      const r = await fetch(`${base}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model,
          temperature: 0.3,
          max_tokens: 1000,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: task },
          ],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (r.ok) {
        const d = (await r.json()) as { choices?: Array<{ message?: { content?: string } }> };
        const analysis = d.choices?.[0]?.message?.content?.trim();
        if (analysis) return tkJson({ status: 'LIVE', analysis });
      }
    } catch {
      // fall through to Gemini
    }
  }

  if (geminiKey) {
    try {
      const base = getSecret(env, 'GEMINI_API_BASE_URL') || 'https://generativelanguage.googleapis.com/v1beta';
      const model = getSecret(env, 'GEMINI_CHAT_MODEL') || 'gemini-2.5-flash';
      const r = await fetch(`${base}/models/${model}:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: task }] }],
        }),
        signal: AbortSignal.timeout(20_000),
      });
      if (r.ok) {
        const d = (await r.json()) as { candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
        const analysis = d.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('').trim();
        if (analysis) return tkJson({ status: 'LIVE', analysis });
      }
    } catch {
      // fall through
    }
  }

  return tkJson(
    {
      status: 'MISSING_ENV',
      error: 'AI advisory engine is temporarily unavailable.',
      missingEnv: ['OPENAI_API_KEY', 'GEMINI_API_KEY'],
    },
    503,
  );
}

// 10. LIVE IP / VPN / PROXY / ASN INTELLIGENCE (IPGeolocation + IPinfo + AbuseIPDB)
async function handleIpIntel(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  let ip = typeof body.ip === 'string' ? body.ip.trim().slice(0, 64) : '';
  if (!ip) return tkJson({ error: 'A valid public IP address or hostname is required.' }, 400);

  // If user passed a domain, resolve A record first via live DoH
  if (!VALID_IPV4_RE.test(ip) && !ip.includes(':') && VALID_DOMAIN_RE.test(cleanHost(ip))) {
    const doh = await queryDoh(cleanHost(ip), 'A');
    const resolved = (doh?.Answer || []).find((a) => a.type === 1 && a.data && isPublicIp(a.data))?.data;
    if (!resolved) return tkJson({ error: `Could not resolve public IPv4 for "${ip}".` }, 404);
    ip = resolved;
  }

  if (!isPublicIp(ip)) return tkJson({ error: 'Only valid public IPv4/IPv6 addresses can be analyzed.' }, 400);

  const ipGeoKey = getSecret(env, 'IPGEOLOCATION_API_KEY');
  const ipinfoToken = getSecret(env, 'IPINFO_TOKEN');
  const abuseKey = getSecret(env, 'ABUSEIPDB_API_KEY');

  const [geoRes, ipinfoRes, abuseRes] = await Promise.all([
    ipGeoKey
      ? fetch(
          `https://api.ipgeolocation.io/ipgeo?apiKey=${encodeURIComponent(ipGeoKey)}&ip=${encodeURIComponent(ip)}&include=security`,
          { signal: AbortSignal.timeout(8000) },
        )
          .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
          .catch(() => null)
      : Promise.resolve(null),
    ipinfoToken
      ? fetch(`https://ipinfo.io/${encodeURIComponent(ip)}?token=${encodeURIComponent(ipinfoToken)}`, {
          signal: AbortSignal.timeout(8000),
        })
          .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
          .catch(() => null)
      : Promise.resolve(null),
    abuseKey && VALID_IPV4_RE.test(ip)
      ? fetch(
          `https://api.abuseipdb.com/api/v2/check?ipAddress=${encodeURIComponent(ip)}&maxAgeInDays=90`,
          { headers: { Key: abuseKey, Accept: 'application/json' }, signal: AbortSignal.timeout(8000) },
        )
          .then(async (r) => (r.ok ? ((await r.json()) as { data?: Record<string, any> }) : null))
          .catch(() => null)
      : Promise.resolve(null),
  ]);

  let fallbackGeo: Record<string, any> | null = null;
  if (!geoRes && !ipinfoRes) {
    fallbackGeo = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(8000) })
      .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
      .catch(() => null);
  }

  const sec = geoRes?.security || {};
  const abuse = abuseRes?.data || null;
  return tkJson({
    status: 'LIVE',
    ip,
    country: geoRes?.country_name || ipinfoRes?.country || fallbackGeo?.country || 'Unknown',
    region: geoRes?.state_prov || ipinfoRes?.region || fallbackGeo?.region || 'Unknown',
    city: geoRes?.city || ipinfoRes?.city || fallbackGeo?.city || 'Unknown',
    isp: geoRes?.isp || ipinfoRes?.org || fallbackGeo?.connection?.isp || 'Unknown',
    org: geoRes?.organization || ipinfoRes?.org || fallbackGeo?.connection?.org || 'Unknown',
    asn: geoRes?.asn || (typeof ipinfoRes?.org === 'string' ? ipinfoRes.org.split(' ')[0] : null) || fallbackGeo?.connection?.asn || 'Unknown',
    timezone: geoRes?.time_zone?.name || ipinfoRes?.timezone || fallbackGeo?.timezone?.id || 'Unknown',
    privacyFlags: {
      isVpn: Boolean(sec.is_vpn),
      isProxy: Boolean(sec.is_proxy),
      isTor: Boolean(sec.is_tor || abuse?.isTor),
      isCloudOrHosting: Boolean(sec.is_cloud_provider || /hosting|cloud|datacenter|amazon|google|cloudflare|digitalocean|hetzner/i.test(String(geoRes?.isp || ipinfoRes?.org || ''))),
      threatScore: Number(sec.threat_score || abuse?.abuseConfidenceScore || 0),
    },
    abuseReputation: abuse
      ? {
          confidenceScore: Number(abuse.abuseConfidenceScore || 0),
          totalReports: Number(abuse.totalReports || 0),
          usageType: String(abuse.usageType || 'Unknown'),
          isWhitelisted: Boolean(abuse.isWhitelisted),
        }
      : null,
    checkedAt: new Date().toISOString(),
  });
}

// 11. LIVE SHODAN / INTERNETDB HOST & IOT EXPOSURE RECON
async function handleShodanRecon(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const rawTarget = String(body.target || body.ip || '').trim();
  if (!rawTarget) return tkJson({ error: 'A valid public IP or domain is required.' }, 400);

  let ip = rawTarget;
  if (!VALID_IPV4_RE.test(ip)) {
    const host = cleanHost(rawTarget);
    if (!VALID_DOMAIN_RE.test(host)) return tkJson({ error: 'Enter a valid public IPv4 address or domain.' }, 400);
    const doh = await queryDoh(host, 'A');
    const resolved = (doh?.Answer || []).find((a) => a.type === 1 && a.data && isPublicIp(a.data))?.data;
    if (!resolved) return tkJson({ error: `Unable to resolve public IPv4 for "${host}".` }, 404);
    ip = resolved;
  }
  if (!isPublicIp(ip)) return tkJson({ error: 'Private or reserved IP addresses are blocked.' }, 400);

  const shodanKey = getSecret(env, 'SHODAN_API_KEY');
  const [shodanFull, internetDb] = await Promise.all([
    shodanKey
      ? fetch(`https://api.shodan.io/shodan/host/${encodeURIComponent(ip)}?key=${encodeURIComponent(shodanKey)}`, {
          signal: AbortSignal.timeout(9000),
        })
          .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
          .catch(() => null)
      : Promise.resolve(null),
    fetch(`https://internetdb.shodan.io/${encodeURIComponent(ip)}`, { signal: AbortSignal.timeout(8000) })
      .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
      .catch(() => null),
  ]);

  if (!shodanFull && !internetDb) {
    return tkJson({
      status: 'LIVE',
      ip,
      ports: [],
      vulns: [],
      hostnames: [],
      cpes: [],
      tags: [],
      note: 'No exposed ports or banners indexed for this IP.',
    });
  }

  const ports: number[] = Array.isArray(shodanFull?.ports)
    ? shodanFull.ports
    : Array.isArray(internetDb?.ports)
      ? internetDb.ports
      : [];
  const vulns: string[] = Array.isArray(shodanFull?.vulns)
    ? shodanFull.vulns
    : Array.isArray(internetDb?.vulns)
      ? internetDb.vulns
      : [];
  const services = Array.isArray(shodanFull?.data)
    ? shodanFull.data.slice(0, 12).map((d: Record<string, any>) => ({
        port: Number(d.port || 0),
        transport: String(d.transport || 'tcp'),
        product: String(d.product || d._shodan?.module || 'service'),
        version: String(d.version || ''),
        bannerPreview: String(d.data || '').slice(0, 180),
      }))
    : [];

  return tkJson({
    status: 'LIVE',
    source: shodanFull ? 'Shodan Full Host API' : 'Shodan InternetDB (Live Public Index)',
    ip,
    org: String(shodanFull?.org || 'Unknown'),
    isp: String(shodanFull?.isp || 'Unknown'),
    asn: String(shodanFull?.asn || 'Unknown'),
    country: String(shodanFull?.country_name || 'Unknown'),
    os: shodanFull?.os || null,
    ports,
    vulns,
    cpes: Array.isArray(internetDb?.cpes) ? internetDb.cpes : [],
    hostnames: Array.isArray(shodanFull?.hostnames) ? shodanFull.hostnames : Array.isArray(internetDb?.hostnames) ? internetDb.hostnames : [],
    tags: Array.isArray(shodanFull?.tags) ? shodanFull.tags : Array.isArray(internetDb?.tags) ? internetDb.tags : [],
    services,
    checkedAt: new Date().toISOString(),
  });
}

// 12. LIVE BREACH CHECK (HIBP API with Honest KEY_NOT_CONFIGURED Status)
async function handleBreachCheck(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const query = String(body.query || body.email || '').trim().toLowerCase();
  if (!query) return tkJson({ error: 'Enter an email address or domain to check.' }, 400);

  const hibpKey = getSecret(env, 'HIBP_API_KEY');
  const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(query);
  const domain = isEmail ? query.split('@')[1] : cleanHost(query);

  if (!hibpKey) {
    const emailAuthRes = VALID_DOMAIN_RE.test(domain) ? await handleEmailAuth({ domain }) : null;
    const domainPosture = emailAuthRes && emailAuthRes.ok ? await emailAuthRes.json() : null;
    return tkJson({
      status: 'KEY_NOT_CONFIGURED',
      query,
      missingKey: 'HIBP_API_KEY',
      message: 'Key not configured (HIBP_API_KEY) — add HIBP_API_KEY to query authenticated Have I Been Pwned breach records. Password k-anonymity leak checks below work live with zero key.',
      domainPosture,
      checkedAt: new Date().toISOString(),
    });
  }

  try {
    const endpoint = isEmail
      ? `https://haveibeenpwned.com/api/v3/breachedaccount/${encodeURIComponent(query)}?truncateResponse=false`
      : `https://haveibeenpwned.com/api/v3/breaches?domain=${encodeURIComponent(domain)}`;
    const r = await fetch(endpoint, {
      headers: {
        'hibp-api-key': hibpKey,
        'user-agent': 'MyMickeyAI-DarkWebMonitor/2.0',
      },
      signal: AbortSignal.timeout(9000),
    });
    if (r.status === 404) {
      return tkJson({ status: 'LIVE', query, breached: false, breachCount: 0, breaches: [], checkedAt: new Date().toISOString() });
    }
    if (!r.ok) {
      return tkJson({ status: 'UNAVAILABLE', error: `Breach provider returned HTTP ${r.status}.` }, 502);
    }
    const breaches = (await r.json()) as Array<Record<string, unknown>>;
    return tkJson({
      status: 'LIVE',
      query,
      breached: breaches.length > 0,
      breachCount: breaches.length,
      breaches: breaches.slice(0, 20).map((b) => ({
        name: String(b.Name || ''),
        domain: String(b.Domain || ''),
        breachDate: String(b.BreachDate || ''),
        pwnCount: Number(b.PwnCount || 0),
        dataClasses: Array.isArray(b.DataClasses) ? b.DataClasses : [],
      })),
      checkedAt: new Date().toISOString(),
    });
  } catch {
    return tkJson({ status: 'UNAVAILABLE', error: 'Breach lookup timed out.' }, 502);
  }
}

// 13. LIVE RDAP + DNS FORENSICS
async function handleNetForensics(env: ToolsKitEnv, body: Record<string, unknown>): Promise<Response> {
  const domain = cleanHost(body.domain || body.target || '');
  if (!VALID_DOMAIN_RE.test(domain)) return tkJson({ error: 'A valid domain name is required.' }, 400);

  const [dnsRes, rdapData] = await Promise.all([
    handleDnsFirewall({ domain }).then((r) => r.json() as Promise<Record<string, any>>),
    fetch(`https://rdap.org/domain/${encodeURIComponent(domain)}`, {
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: AbortSignal.timeout(7000),
    })
      .then(async (r) => (r.ok ? ((await r.json()) as Record<string, any>) : null))
      .catch(() => null),
  ]);

  const firstIp = dnsRes?.records?.A?.[0]?.data;
  const ipIntel = firstIp && isPublicIp(firstIp)
    ? await handleIpIntel(env, { ip: firstIp }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
    : null;

  const events = Array.isArray(rdapData?.events)
    ? rdapData.events.map((e: Record<string, unknown>) => ({ action: String(e.eventAction || ''), date: String(e.eventDate || '') }))
    : [];

  return tkJson({
    status: 'LIVE',
    domain,
    dnssecValidated: dnsRes?.dnssecValidated ?? false,
    threatVerdict: dnsRes?.threatVerdict || 'CLEAN',
    rcode: dnsRes?.rcode ?? 0,
    records: dnsRes?.records || {},
    rdap: rdapData
      ? {
          handle: rdapData.handle || null,
          status: Array.isArray(rdapData.status) ? rdapData.status : [],
          events,
          nameservers: Array.isArray(rdapData.nameservers) ? rdapData.nameservers.map((n: { ldhName?: string }) => n.ldhName).filter(Boolean) : [],
        }
      : null,
    ipIntel,
    checkedAt: new Date().toISOString(),
  });
}

export async function handleToolsKitApi(
  path: string,
  request: Request,
  env: ToolsKitEnv,
): Promise<Response | null> {
  if (!path.startsWith('/api/toolskit/')) return null;

  if (path === '/api/toolskit/web-audit' && request.method === 'POST') {
    return handleWebAudit(await readBody(request));
  }
  if (path === '/api/toolskit/email-auth' && request.method === 'POST') {
    return handleEmailAuth(await readBody(request));
  }
  if (path === '/api/toolskit/dns-firewall' && request.method === 'POST') {
    return handleDnsFirewall(await readBody(request));
  }
  if (path === '/api/toolskit/ssl-monitor' && request.method === 'POST') {
    return handleSslMonitor(await readBody(request));
  }
  if (path === '/api/toolskit/cve-lookup' && request.method === 'POST') {
    return handleCveLookup(env, await readBody(request));
  }
  if (path === '/api/toolskit/osv-scan' && request.method === 'POST') {
    return handleOsvScan(await readBody(request));
  }
  if (path === '/api/toolskit/ioc-intel' && request.method === 'POST') {
    return handleIocIntel(env, await readBody(request));
  }
  if (path === '/api/toolskit/ip-intel' && request.method === 'POST') {
    return handleIpIntel(env, await readBody(request));
  }
  if (path === '/api/toolskit/shodan' && request.method === 'POST') {
    return handleShodanRecon(env, await readBody(request));
  }
  if (path === '/api/toolskit/breach-check' && request.method === 'POST') {
    return handleBreachCheck(env, await readBody(request));
  }
  if (path === '/api/toolskit/net-forensics' && request.method === 'POST') {
    return handleNetForensics(env, await readBody(request));
  }
  if (path === '/api/toolskit/audit-trail' && request.method === 'GET') {
    return handleAuditTrail(env);
  }
  if (path === '/api/toolskit/ai-analyze' && request.method === 'POST') {
    return handleAiAnalyze(env, await readBody(request));
  }

  return tkJson({ error: 'Unknown Tools Kit endpoint.' }, 404);
}
