/**
 * mickey-tools.ts — Cloudflare Workers / Web-API-native Agent Tool Suite
 * Pure TypeScript, Web Crypto (crypto.subtle / crypto.getRandomValues), fetch,
 * and in-memory projectFiles / Unified Memory operations.
 * Zero Node.js-only modules (no fs, no child_process, no native binaries).
 */

export interface MickeyToolSchema {
  name: string;
  description: string;
  parameters: {
    type: 'object';
    properties: Record<string, unknown>;
    required?: string[];
  };
}

export interface MickeyToolResult {
  status: 'LIVE' | 'MISSING_ENV' | 'UNAVAILABLE' | 'INVALID_INPUT';
  summary: string;
  missingEnv?: string[];
  data?: unknown;
  error?: string;
}

export interface MickeyToolContext {
  projectFiles: Record<string, string>;
  sessionId?: string;
  unifiedMemory?: Record<string, unknown>;
  send: (payload: Record<string, unknown>) => void;
}

// ============================================================================
// SHARED SECURITY HELPERS (SSRF GUARD, PATH SANITIZER, SECRET REDACTION)
// ============================================================================

export function sanitizeWorkspacePath(raw: unknown): string | null {
  const path = String(raw || '').trim().replace(/\\/g, '/');
  if (!path || path.length > 260) return null;
  if (path.startsWith('/') || path.includes('\0') || path.includes('..')) return null;
  if (!/^[a-zA-Z0-9._\-\/]+$/.test(path)) return null;
  return path;
}

export function isSensitiveWorkspacePath(path: string): boolean {
  const lower = path.toLowerCase();
  const base = lower.split('/').pop() || lower;
  return (
    base === '.env' ||
    base.startsWith('.env.') ||
    base.endsWith('.pem') ||
    base.endsWith('.key') ||
    base.endsWith('.p12') ||
    base.endsWith('.pfx') ||
    base.endsWith('.jks') ||
    base.endsWith('.keystore') ||
    base === 'key.properties' ||
    /(?:^|[._\-/])(secret|secrets|credential|credentials|private[_-]?key)(?:$|[._\-/])/.test(lower)
  );
}

const SENSITIVE_JSON_KEY_RE =
  /(?:api[_-]?key|secret|password|passwd|private[_-]?key|access[_-]?token|refresh[_-]?token|auth[_-]?token|bearer|credential|client[_-]?secret|signing[_-]?key)/i;

export function redactSensitiveJson(value: unknown, depth = 0): unknown {
  if (depth > 12 || value === null || value === undefined) return value;
  if (Array.isArray(value)) {
    return value.slice(0, 200).map((item) => redactSensitiveJson(item, depth + 1));
  }
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>).slice(0, 200)) {
      if (SENSITIVE_JSON_KEY_RE.test(k)) {
        out[k] = '[REDACTED]';
      } else {
        out[k] = redactSensitiveJson(v, depth + 1);
      }
    }
    return out;
  }
  return value;
}

function isBlockedIpv4(host: string): boolean {
  const parts = host.split('.');
  if (parts.length !== 4 || !parts.every((p) => /^\d{1,3}$/.test(p))) return false;
  const nums = parts.map(Number);
  if (nums.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = nums;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 192 && b === 0 && (nums[2] === 0 || nums[2] === 2)) return true;
  if (a === 198 && (b === 18 || b === 19)) return true;
  if (a >= 224) return true;
  return false;
}

export function assertSafePublicHttpUrl(rawUrl: string): { ok: true; url: URL } | { ok: false; error: string } {
  const trimmed = rawUrl.trim();
  if (!trimmed || trimmed.length > 2048) {
    return { ok: false, error: 'Please provide a valid public http(s) URL.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: 'Invalid URL format.' };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, error: 'Only public http:// and https:// URLs are allowed.' };
  }
  if (parsed.username || parsed.password) {
    return { ok: false, error: 'URLs with embedded credentials are not allowed.' };
  }
  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) {
    return { ok: false, error: 'Invalid host.' };
  }
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host.endsWith('.arpa') ||
    host === 'metadata.google.internal' ||
    host === 'metadata.goog' ||
    host === 'instance-data'
  ) {
    return { ok: false, error: 'Access to private or internal hosts is blocked.' };
  }
  if (/^(?:0x[0-9a-f]+|\d+)$/i.test(host)) {
    return { ok: false, error: 'Access to numeric IP addresses is blocked.' };
  }
  if (host.includes(':')) {
    if (
      host === '::' ||
      host === '::1' ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('fe8') ||
      host.startsWith('fe9') ||
      host.startsWith('fea') ||
      host.startsWith('feb') ||
      host.startsWith('::ffff:') ||
      host.startsWith('0:0:0:0:0:ffff:')
    ) {
      return { ok: false, error: 'Access to private or internal IPv6 addresses is blocked.' };
    }
  } else {
    if (!host.includes('.')) {
      return { ok: false, error: 'Only public domain URLs are allowed.' };
    }
    if (isBlockedIpv4(host)) {
      return { ok: false, error: 'Access to private or internal IP addresses is blocked.' };
    }
  }
  return { ok: true, url: parsed };
}

function safeDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return 'web';
  }
}

async function safePublicFetch(
  rawUrl: string,
  method: 'GET' | 'HEAD' = 'GET',
  extraHeaders?: Record<string, string>,
  timeoutMs = 10_000,
): Promise<
  | { ok: true; url: string; status: number; contentType: string; headers: Record<string, string>; body: string }
  | { ok: false; error: string }
> {
  let currentUrl = rawUrl;
  for (let hop = 0; hop <= 3; hop++) {
    const check = assertSafePublicHttpUrl(currentUrl);
    if (!check.ok) return check;
    const safeHeaders: Record<string, string> = {
      Accept: 'application/json, text/html, text/plain, application/xml;q=0.9, */*;q=0.5',
      'User-Agent': 'MickeyAI-EdgeTools/1.0 (+https://mymickey.ai)',
    };
    if (extraHeaders) {
      for (const [k, v] of Object.entries(extraHeaders)) {
        const lower = k.toLowerCase();
        if (lower === 'authorization' || lower === 'cookie' || lower === 'host' || lower === 'x-forwarded-for') continue;
        if (typeof v === 'string' && v.length <= 200) safeHeaders[k] = v;
      }
    }
    let res: Response;
    try {
      res = await fetch(check.url.toString(), {
        method,
        redirect: 'manual',
        headers: safeHeaders,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      return { ok: false, error: 'Unable to reach this URL right now. Please verify the address and try again.' };
    }
    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc || hop === 3) return { ok: false, error: 'URL redirected too many times.' };
      try {
        currentUrl = new URL(loc, check.url).toString();
      } catch {
        return { ok: false, error: 'Invalid redirect target.' };
      }
      continue;
    }
    const contentType = (res.headers.get('content-type') || 'text/plain').toLowerCase();
    const outHeaders: Record<string, string> = {};
    for (const h of ['content-type', 'content-length', 'cache-control', 'etag', 'last-modified', 'server']) {
      const v = res.headers.get(h);
      if (v) outHeaders[h] = v;
    }
    const body = method === 'HEAD' ? '' : (await res.text()).slice(0, 250_000);
    return { ok: true, url: check.url.toString(), status: res.status, contentType, headers: outHeaders, body };
  }
  return { ok: false, error: 'Unable to fetch URL right now.' };
}

function decodeHtmlEntities(s: string): string {
  return s
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&#(\d+);/g, (_, n) => {
      const code = Number(n);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    });
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugifyHeading(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~[\]()]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

// ============================================================================
// PARSING & UTILITY HELPERS
// ============================================================================

function parseCsvText(
  csv: string,
  delimiter = ',',
  maxRows = 200,
): { headers: string[]; rows: Array<Record<string, string>>; totalRows: number; truncated: boolean } {
  const rowsRaw: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;
  const sep = delimiter.length === 1 ? delimiter : ',';

  for (let i = 0; i < csv.length; i++) {
    const ch = csv[i];
    if (inQuotes) {
      if (ch === '"') {
        if (csv[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === sep) {
      row.push(field.trim());
      field = '';
    } else if (ch === '\r') {
      if (csv[i + 1] === '\n') i++;
      row.push(field.trim());
      if (row.some((c) => c !== '')) rowsRaw.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field.trim());
      if (row.some((c) => c !== '')) rowsRaw.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field.trim());
    if (row.some((c) => c !== '')) rowsRaw.push(row);
  }
  if (rowsRaw.length === 0) {
    return { headers: [], rows: [], totalRows: 0, truncated: false };
  }
  const headers = rowsRaw[0].map((h, idx) => h || `col_${idx + 1}`);
  const dataRows = rowsRaw.slice(1);
  const capped = dataRows.slice(0, maxRows).map((r) => {
    const obj: Record<string, string> = {};
    headers.forEach((h, idx) => {
      obj[h] = r[idx] ?? '';
    });
    return obj;
  });
  return {
    headers,
    rows: capped,
    totalRows: dataRows.length,
    truncated: dataRows.length > maxRows,
  };
}

function parseHtmlDocument(html: string, baseUrl?: string, maxText = 3500) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? decodeHtmlEntities(titleMatch[1]).replace(/\s+/g, ' ').trim().slice(0, 180) : '';

  const meta: Record<string, string> = {};
  for (const m of html.matchAll(/<meta\s+([^>]+)>/gi)) {
    const attrs = m[1];
    const nameMatch = attrs.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i);
    const contentMatch = attrs.match(/content\s*=\s*["']([^"']*)["']/i);
    if (nameMatch && contentMatch) {
      meta[nameMatch[1].toLowerCase()] = decodeHtmlEntities(contentMatch[1]).slice(0, 300);
    }
  }
  const canonicalMatch = html.match(/<link[^>]+rel\s*=\s*["']canonical["'][^>]*href\s*=\s*["']([^"']+)["']/i);
  if (canonicalMatch) meta.canonical = canonicalMatch[1];

  const headings: Array<{ level: number; text: string }> = [];
  for (const m of html.matchAll(/<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi)) {
    const txt = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
    if (txt) headings.push({ level: Number(m[1]), text: txt.slice(0, 160) });
    if (headings.length >= 40) break;
  }

  const links: Array<{ text: string; href: string }> = [];
  const seenLinks = new Set<string>();
  for (const m of html.matchAll(/<a[^>]+href\s*=\s*["']([^"'#][^"']*)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    let href = m[1].trim();
    if (/^javascript:/i.test(href)) continue;
    if (baseUrl) {
      try {
        href = new URL(href, baseUrl).toString();
      } catch {
        continue;
      }
    }
    if (seenLinks.has(href)) continue;
    seenLinks.add(href);
    const text = decodeHtmlEntities(m[2].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim().slice(0, 120);
    links.push({ text: text || href, href });
    if (links.length >= 40) break;
  }

  const tables: Array<{ headers: string[]; rows: string[][] }> = [];
  for (const tm of html.matchAll(/<table[^>]*>([\s\S]*?)<\/table>/gi)) {
    const tHtml = tm[1];
    const headers: string[] = [];
    for (const th of tHtml.matchAll(/<th[^>]*>([\s\S]*?)<\/th>/gi)) {
      headers.push(decodeHtmlEntities(th[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
    }
    const rows: string[][] = [];
    for (const tr of tHtml.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
      const cells: string[] = [];
      for (const td of tr[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/gi)) {
        cells.push(decodeHtmlEntities(td[1].replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim());
      }
      if (cells.length > 0) rows.push(cells);
      if (rows.length >= 25) break;
    }
    if (headers.length > 0 || rows.length > 0) tables.push({ headers, rows });
    if (tables.length >= 5) break;
  }

  const jsonLd: unknown[] = [];
  for (const jm of html.matchAll(/<script[^>]+type\s*=\s*["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      jsonLd.push(redactSensitiveJson(JSON.parse(jm[1].trim())));
    } catch {
      // Ignore malformed JSON-LD blocks
    }
    if (jsonLd.length >= 5) break;
  }

  const cleanText = decodeHtmlEntities(
    html
      .replace(/<!--[\s\S]*?-->/g, ' ')
      .replace(/<(script|style|noscript|svg|iframe)[^>]*>[\s\S]*?<\/\1>/gi, ' ')
      .replace(/<\/(p|div|li|h[1-6]|tr|br|section|article)>/gi, '\n')
      .replace(/<[^>]+>/g, ' '),
  )
    .replace(/[ \t\r\f\v]+/g, ' ')
    .replace(/\n[ \t]+/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
    .slice(0, maxText);

  return { title, meta, headings, links, tables, jsonLd, text: cleanText };
}

function markdownToSemanticHtml(md: string): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let inCode = false;
  let codeLang = '';
  let listType: 'ul' | 'ol' | null = null;

  const formatInline = (text: string): string => {
    let s = escapeHtml(text);
    s = s.replace(/`([^`]+)`/g, '<code>$1</code>');
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, '<em>$1</em>');
    s = s.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2" rel="noopener noreferrer">$1</a>');
    return s;
  };

  const closeList = () => {
    if (listType) {
      out.push(`</${listType}>`);
      listType = null;
    }
  };

  for (const rawLine of lines) {
    const fence = rawLine.trim().match(/^```([a-zA-Z0-9_+-]*)/);
    if (fence) {
      closeList();
      if (!inCode) {
        inCode = true;
        codeLang = fence[1] || '';
        out.push(codeLang ? `<pre><code class="language-${escapeHtml(codeLang)}">` : '<pre><code>');
      } else {
        inCode = false;
        codeLang = '';
        out.push('</code></pre>');
      }
      continue;
    }
    if (inCode) {
      out.push(escapeHtml(rawLine));
      continue;
    }
    if (!rawLine.trim()) {
      closeList();
      continue;
    }
    const heading = rawLine.match(/^(#{1,6})\s+(.+)$/);
    if (heading) {
      closeList();
      const lvl = heading[1].length;
      const slug = slugifyHeading(heading[2]);
      out.push(`<h${lvl} id="${escapeHtml(slug)}">${formatInline(heading[2])}</h${lvl}>`);
      continue;
    }
    if (/^\s*(?:---+|\*\*\*+)\s*$/.test(rawLine)) {
      closeList();
      out.push('<hr />');
      continue;
    }
    if (/^\s*>\s?/.test(rawLine)) {
      closeList();
      out.push(`<blockquote><p>${formatInline(rawLine.replace(/^\s*>\s?/, ''))}</p></blockquote>`);
      continue;
    }
    if (/^\s*[-*+]\s+/.test(rawLine)) {
      if (listType !== 'ul') {
        closeList();
        out.push('<ul>');
        listType = 'ul';
      }
      out.push(`<li>${formatInline(rawLine.replace(/^\s*[-*+]\s+/, ''))}</li>`);
      continue;
    }
    if (/^\s*\d+\.\s+/.test(rawLine)) {
      if (listType !== 'ol') {
        closeList();
        out.push('<ol>');
        listType = 'ol';
      }
      out.push(`<li>${formatInline(rawLine.replace(/^\s*\d+\.\s+/, ''))}</li>`);
      continue;
    }
    closeList();
    out.push(`<p>${formatInline(rawLine)}</p>`);
  }
  closeList();
  if (inCode) out.push('</code></pre>');
  return out.join('\n');
}

function bytesToBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array<ArrayBuffer> {
  const bin = atob(b64);
  const out = new Uint8Array(new ArrayBuffer(bin.length));
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function maskSecretMatch(raw: string): string {
  const s = raw.trim();
  if (s.length <= 8) return '****';
  return `${s.slice(0, 4)}****${s.slice(-4)}`;
}

const WMO_WEATHER_CODES: Record<number, string> = {
  0: 'Clear sky',
  1: 'Mainly clear',
  2: 'Partly cloudy',
  3: 'Overcast',
  45: 'Fog',
  48: 'Depositing rime fog',
  51: 'Light drizzle',
  53: 'Moderate drizzle',
  55: 'Dense drizzle',
  61: 'Slight rain',
  63: 'Moderate rain',
  65: 'Heavy rain',
  71: 'Slight snowfall',
  73: 'Moderate snowfall',
  75: 'Heavy snowfall',
  80: 'Slight rain showers',
  81: 'Moderate rain showers',
  82: 'Violent rain showers',
  95: 'Thunderstorm',
  96: 'Thunderstorm with slight hail',
  99: 'Thunderstorm with heavy hail',
};

function normalCdf(z: number): number {
  // Abramowitz & Stegun 7.1.26 erf approximation
  const sign = z < 0 ? -1 : 1;
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const poly =
    t * (0.254829592 + t * (-0.284496736 + t * (1.421413741 + t * (-1.453152027 + t * 1.061405429))));
  const erf = 1 - poly * Math.exp(-x * x);
  return 0.5 * (1 + sign * erf);
}

function computeUnifiedDiff(oldText: string, newText: string, oldLabel: string, newLabel: string): string {
  const a = oldText.replace(/\r\n/g, '\n').split('\n').slice(0, 600);
  const b = newText.replace(/\r\n/g, '\n').split('\n').slice(0, 600);
  const m = a.length;
  const n = b.length;

  // Fallback to simple line comparison if matrix would be too large for Workers CPU budget
  if (m * n > 90_000) {
    const out = [`--- ${oldLabel}`, `+++ ${newLabel}`, `@@ -1,${m} +1,${n} @@`];
    const maxLen = Math.max(m, n);
    for (let i = 0; i < maxLen; i++) {
      if (a[i] === b[i]) {
        if (a[i] !== undefined) out.push(` ${a[i]}`);
      } else {
        if (a[i] !== undefined) out.push(`-${a[i]}`);
        if (b[i] !== undefined) out.push(`+${b[i]}`);
      }
    }
    return out.join('\n');
  }

  const dp: Uint16Array[] = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const ops: string[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      ops.push(` ${a[i]}`);
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      ops.push(`-${a[i]}`);
      i++;
    } else {
      ops.push(`+${b[j]}`);
      j++;
    }
  }
  while (i < m) ops.push(`-${a[i++]}`);
  while (j < n) ops.push(`+${b[j++]}`);

  const hasDiff = ops.some((l) => l.startsWith('+') || l.startsWith('-'));
  if (!hasDiff) return `No differences between ${oldLabel} and ${newLabel}.`;
  return [`--- ${oldLabel}`, `+++ ${newLabel}`, `@@ -1,${m} +1,${n} @@`, ...ops].join('\n');
}

function buildAsciiTree(paths: string[], files: Record<string, string>): string {
  interface TreeNode {
    children: Map<string, TreeNode>;
    size?: number;
  }
  const root: TreeNode = { children: new Map() };
  for (const p of paths.sort()) {
    const parts = p.split('/');
    let cur = root;
    parts.forEach((part, idx) => {
      if (!cur.children.has(part)) cur.children.set(part, { children: new Map() });
      cur = cur.children.get(part)!;
      if (idx === parts.length - 1) cur.size = files[p]?.length ?? 0;
    });
  }
  const lines: string[] = [];
  const render = (node: TreeNode, prefix: string) => {
    const entries = Array.from(node.children.entries()).sort(([a, na], [b, nb]) => {
      const aDir = na.children.size > 0 ? 0 : 1;
      const bDir = nb.children.size > 0 ? 0 : 1;
      return aDir - bDir || a.localeCompare(b);
    });
    entries.forEach(([name, child], idx) => {
      const isLast = idx === entries.length - 1;
      const connector = isLast ? '└── ' : '├── ';
      const isDir = child.children.size > 0;
      const suffix = isDir ? '/' : ` (${child.size ?? 0} chars)`;
      lines.push(`${prefix}${connector}${name}${suffix}`);
      if (isDir) render(child, `${prefix}${isLast ? '    ' : '│   '}`);
    });
  };
  render(root, '');
  return lines.join('\n');
}

function globToRegExp(pattern: string): RegExp {
  const escaped = pattern
    .slice(0, 120)
    .replace(/[.+^${}()|[\]\\]/g, '\\$&')
    .replace(/\*\*/g, '.*')
    .replace(/\*/g, '[^/]*')
    .replace(/\?/g, '.');
  return new RegExp(escaped, 'i');
}

// ============================================================================
// KNOWLEDGE GRAPH HELPERS (STORED IN UNIFIED MEMORY VAULT)
// ============================================================================

interface KgNode {
  id: string;
  label: string;
  type?: string;
  properties?: Record<string, string>;
}

interface KgEdge {
  from: string;
  to: string;
  relation: string;
}

interface KgGraph {
  name: string;
  nodes: KgNode[];
  edges: KgEdge[];
  updatedAt: string;
}

function readStoredKnowledgeGraphs(unifiedMemory?: Record<string, unknown>): Record<string, KgGraph> {
  const graphs: Record<string, KgGraph> = {};
  if (!unifiedMemory || !Array.isArray(unifiedMemory.items)) return graphs;
  for (const raw of unifiedMemory.items) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Record<string, unknown>;
    const key = String(item.key || '');
    if (!key.startsWith('kg:')) continue;
    const name = key.slice(3).trim() || 'default';
    try {
      const parsed = JSON.parse(String(item.value || '')) as Partial<KgGraph>;
      graphs[name.toLowerCase()] = {
        name,
        nodes: Array.isArray(parsed.nodes) ? parsed.nodes : [],
        edges: Array.isArray(parsed.edges) ? parsed.edges : [],
        updatedAt: String(parsed.updatedAt || item.updatedAt || new Date().toISOString()),
      };
    } catch {
      // Skip non-JSON items
    }
  }
  return graphs;
}

function persistKnowledgeGraph(graph: KgGraph, ctx: MickeyToolContext): void {
  const now = new Date().toISOString();
  const payload: KgGraph = { ...graph, updatedAt: now };
  ctx.send({
    type: 'memory_save',
    item: {
      id: `kg-${graph.name.toLowerCase().replace(/[^a-z0-9_-]/g, '-')}`,
      category: 'facts',
      key: `kg:${graph.name}`,
      value: JSON.stringify(payload).slice(0, 990),
      sourceSessionId: ctx.sessionId,
      createdAt: now,
      updatedAt: now,
      pinned: false,
    },
  });
}

// ============================================================================
// TOOL SCHEMAS (36 CLOUDFLARE-SAFE WEB-API-NATIVE TOOLS)
// ============================================================================

export const EXTENDED_TOOL_SCHEMAS: MickeyToolSchema[] = [
  // 1. Core Utilities & Live Data
  {
    name: 'get_weather',
    description: 'Fetch real live weather conditions and 3-day outlook for a city or latitude/longitude coordinates.',
    parameters: {
      type: 'object',
      properties: {
        location: { type: 'string', description: 'City or place name (e.g. "Tokyo", "London", "Bangkok").' },
        latitude: { type: 'number', description: 'Optional latitude if coordinates are known.' },
        longitude: { type: 'number', description: 'Optional longitude if coordinates are known.' },
        units: { type: 'string', description: 'Temperature units: "metric" (Celsius, default) or "imperial" (Fahrenheit).' },
      },
      required: [],
    },
  },
  {
    name: 'http_request',
    description: 'Perform a read-only GET or HEAD request to a public HTTP/HTTPS API or webpage (SSRF-guarded, timeout & size capped).',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Public http:// or https:// URL.' },
        method: { type: 'string', description: 'HTTP method: "GET" (default) or "HEAD".' },
        maxChars: { type: 'number', description: 'Max response body characters to return (500-8000, default 4000).' },
      },
      required: ['url'],
    },
  },

  // 2. Document & Content Parsing / Markdown
  {
    name: 'parse_csv',
    description: 'Parse CSV text or a virtual workspace CSV file into structured headers and rows.',
    parameters: {
      type: 'object',
      properties: {
        csvText: { type: 'string', description: 'Raw CSV text to parse.' },
        path: { type: 'string', description: 'Optional virtual workspace file path (e.g. "data.csv").' },
        delimiter: { type: 'string', description: 'Single-character delimiter (default ",").' },
        maxRows: { type: 'number', description: 'Maximum rows to return (1-500, default 100).' },
      },
      required: [],
    },
  },
  {
    name: 'parse_markdown',
    description: 'Parse Markdown text or a VFS file to extract YAML frontmatter, headings, links, fenced code blocks, and stats.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Raw Markdown text.' },
        path: { type: 'string', description: 'Optional virtual workspace Markdown file path.' },
      },
      required: [],
    },
  },
  {
    name: 'parse_html',
    description: 'Extract title, meta tags, headings, links, tables, and clean text from raw HTML or a public URL.',
    parameters: {
      type: 'object',
      properties: {
        html: { type: 'string', description: 'Raw HTML content.' },
        url: { type: 'string', description: 'Optional public HTTP/HTTPS URL to fetch and parse.' },
        maxChars: { type: 'number', description: 'Max extracted clean text length (default 3500).' },
      },
      required: [],
    },
  },
  {
    name: 'markdown_toc',
    description: 'Auto-generate a Markdown Table of Contents with anchor slugs from Markdown text.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Source Markdown text.' },
        maxDepth: { type: 'number', description: 'Maximum heading depth to include (1-6, default 3).' },
      },
      required: ['markdown'],
    },
  },
  {
    name: 'markdown_validate',
    description: 'Validate Markdown for unclosed code fences, broken frontmatter, malformed links, and heading hierarchy issues.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Markdown text to validate.' },
      },
      required: ['markdown'],
    },
  },
  {
    name: 'markdown_format',
    description: 'Normalize Markdown spacing, ATX heading syntax, bullet markers, and blank lines.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Markdown text to format.' },
      },
      required: ['markdown'],
    },
  },
  {
    name: 'markdown_convert',
    description: 'Convert Markdown text into clean, escaped semantic HTML.',
    parameters: {
      type: 'object',
      properties: {
        markdown: { type: 'string', description: 'Markdown text to convert.' },
      },
      required: ['markdown'],
    },
  },

  // 3. Security & Web Crypto
  {
    name: 'crypto_hash',
    description: 'Compute a cryptographic digest (SHA-256, SHA-512, SHA-384, or SHA-1) of input text using Web Crypto.',
    parameters: {
      type: 'object',
      properties: {
        text: { type: 'string', description: 'Text to hash.' },
        algorithm: { type: 'string', description: 'Hash algorithm: "SHA-256" (default), "SHA-512", "SHA-384", or "SHA-1".' },
      },
      required: ['text'],
    },
  },
  {
    name: 'crypto_encrypt',
    description: 'Encrypt text using AES-256-GCM with a PBKDF2-SHA256 key derived from a user passphrase.',
    parameters: {
      type: 'object',
      properties: {
        plaintext: { type: 'string', description: 'Text to encrypt.' },
        passphrase: { type: 'string', description: 'Secret passphrase (minimum 6 characters).' },
      },
      required: ['plaintext', 'passphrase'],
    },
  },
  {
    name: 'crypto_decrypt',
    description: 'Decrypt an AES-256-GCM payload produced by crypto_encrypt using the matching passphrase.',
    parameters: {
      type: 'object',
      properties: {
        payload: { type: 'string', description: 'Encrypted base64 payload string from crypto_encrypt.' },
        passphrase: { type: 'string', description: 'Passphrase used to encrypt the payload.' },
      },
      required: ['payload', 'passphrase'],
    },
  },
  {
    name: 'auth_generate',
    description: 'Generate cryptographically secure random UUIDs, tokens, API keys, or strong passwords using Web Crypto.',
    parameters: {
      type: 'object',
      properties: {
        kind: { type: 'string', description: 'Type: "uuid", "token" (default), "api_key", or "password".' },
        length: { type: 'number', description: 'Character/byte length (16-64, default 32).' },
        prefix: { type: 'string', description: 'Optional prefix for api_key (e.g. "mk_live_").' },
        count: { type: 'number', description: 'How many values to generate (1-5, default 1).' },
      },
      required: [],
    },
  },
  {
    name: 'scan_secrets',
    description: 'Scan pasted code or virtual workspace projectFiles for exposed API keys, tokens, or credentials (redacted previews only).',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Optional code snippet to scan. Omit to scan all virtual workspace files.' },
        path: { type: 'string', description: 'Optional single virtual workspace file path to scan.' },
      },
      required: [],
    },
  },
  {
    name: 'scan_vulnerabilities',
    description: 'Run a lightweight static security scan on pasted code or virtual workspace projectFiles for common vulnerability patterns.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Optional code snippet to scan. Omit to scan all virtual workspace files.' },
        path: { type: 'string', description: 'Optional single virtual workspace file path to scan.' },
      },
      required: [],
    },
  },

  // 4. Geo & Location Services
  {
    name: 'geo_geocode',
    description: 'Convert an address/place to coordinates (forward geocode) or coordinates to a place name (reverse geocode).',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'City, address, or landmark for forward geocoding.' },
        latitude: { type: 'number', description: 'Latitude for reverse geocoding.' },
        longitude: { type: 'number', description: 'Longitude for reverse geocoding.' },
      },
      required: [],
    },
  },
  {
    name: 'geo_distance',
    description: 'Calculate exact Haversine great-circle distance (km, miles, nautical miles) and initial bearing between two coordinate pairs.',
    parameters: {
      type: 'object',
      properties: {
        lat1: { type: 'number', description: 'Origin latitude (-90 to 90).' },
        lon1: { type: 'number', description: 'Origin longitude (-180 to 180).' },
        lat2: { type: 'number', description: 'Destination latitude (-90 to 90).' },
        lon2: { type: 'number', description: 'Destination longitude (-180 to 180).' },
      },
      required: ['lat1', 'lon1', 'lat2', 'lon2'],
    },
  },

  // 5. Virtual Workspace / File System & Code Intelligence
  {
    name: 'get_project_tree',
    description: 'Generate a formatted ASCII directory tree of all files in the in-memory virtual workspace.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    name: 'search_in_files',
    description: 'Search text or a safe regex pattern across virtual workspace projectFiles, returning paths, line numbers, and snippets.',
    parameters: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Text or regex pattern to search for.' },
        isRegex: { type: 'boolean', description: 'Treat query as a regex pattern (default false).' },
        caseSensitive: { type: 'boolean', description: 'Case-sensitive search (default false).' },
        maxMatches: { type: 'number', description: 'Maximum matches to return (1-100, default 40).' },
      },
      required: ['query'],
    },
  },
  {
    name: 'find_file_by_name',
    description: 'Find files in the virtual workspace matching a glob pattern or substring.',
    parameters: {
      type: 'object',
      properties: {
        pattern: { type: 'string', description: 'Filename substring or glob pattern (e.g. "*.tsx" or "Header").' },
      },
      required: ['pattern'],
    },
  },
  {
    name: 'vfs_copy_file',
    description: 'Copy a file to a new relative path inside the virtual workspace.',
    parameters: {
      type: 'object',
      properties: {
        sourcePath: { type: 'string', description: 'Existing relative file path.' },
        destinationPath: { type: 'string', description: 'Target relative file path.' },
      },
      required: ['sourcePath', 'destinationPath'],
    },
  },
  {
    name: 'vfs_move_file',
    description: 'Move a file to a new relative path inside the virtual workspace.',
    parameters: {
      type: 'object',
      properties: {
        sourcePath: { type: 'string', description: 'Current relative file path.' },
        destinationPath: { type: 'string', description: 'New relative file path.' },
      },
      required: ['sourcePath', 'destinationPath'],
    },
  },
  {
    name: 'vfs_rename_file',
    description: 'Rename a file inside the virtual workspace.',
    parameters: {
      type: 'object',
      properties: {
        oldPath: { type: 'string', description: 'Current relative file path.' },
        newPath: { type: 'string', description: 'New relative file path.' },
      },
      required: ['oldPath', 'newPath'],
    },
  },
  {
    name: 'generate_diff',
    description: 'Generate a unified line-by-line diff between two text snippets or two virtual workspace files.',
    parameters: {
      type: 'object',
      properties: {
        original: { type: 'string', description: 'Original text content.' },
        updated: { type: 'string', description: 'Updated text content.' },
        originalPath: { type: 'string', description: 'Optional VFS path for original version.' },
        updatedPath: { type: 'string', description: 'Optional VFS path for updated version.' },
      },
      required: [],
    },
  },
  {
    name: 'get_symbols',
    description: 'Extract functions, classes, React components, interfaces, types, and exports from pasted code or virtual workspace files.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Optional VFS file path (omit to scan all workspace code files).' },
        code: { type: 'string', description: 'Optional raw code snippet to inspect.' },
      },
      required: [],
    },
  },
  {
    name: 'lint_code',
    description: 'Run lightweight static checks (balanced delimiters, JSON syntax, console.log/debugger/TODO hints) on code or a VFS file.',
    parameters: {
      type: 'object',
      properties: {
        code: { type: 'string', description: 'Raw code to lint.' },
        path: { type: 'string', description: 'Optional VFS file path to lint.' },
        language: { type: 'string', description: 'Optional language hint (ts, js, json, css, html).' },
      },
      required: [],
    },
  },
  {
    name: 'get_dependencies',
    description: 'Read package.json from the virtual workspace (or inline JSON) and summarize dependencies and scripts.',
    parameters: {
      type: 'object',
      properties: {
        path: { type: 'string', description: 'Optional VFS path (default "package.json").' },
        packageJsonText: { type: 'string', description: 'Optional raw package.json text.' },
      },
      required: [],
    },
  },

  // 6. Web & Frontend Helpers
  {
    name: 'web_analyze',
    description: 'Analyze an HTML/JSX snippet or VFS file for accessibility (alt, labels, heading order, lang) and SEO meta structure.',
    parameters: {
      type: 'object',
      properties: {
        markup: { type: 'string', description: 'HTML or JSX snippet to analyze.' },
        path: { type: 'string', description: 'Optional VFS file path to analyze.' },
      },
      required: [],
    },
  },
  {
    name: 'web_optimize',
    description: 'Generate clean SEO meta tags, robots.txt, sitemap.xml, or PWA manifest.json snippets.',
    parameters: {
      type: 'object',
      properties: {
        artifact: { type: 'string', description: 'Target: "meta", "robots", "sitemap", or "manifest".' },
        siteName: { type: 'string', description: 'Site or app name.' },
        siteUrl: { type: 'string', description: 'Base HTTPS site URL (e.g. "https://example.com").' },
        description: { type: 'string', description: 'Short site description.' },
        paths: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional list of routes for sitemap.xml (e.g. ["/", "/about", "/pricing"]).',
        },
        themeColor: { type: 'string', description: 'Optional hex theme color for manifest/meta.' },
      },
      required: ['artifact'],
    },
  },
  {
    name: 'web_scrape',
    description: 'SSRF-guarded structured scraper extracting links, headings, tables, meta tags, and JSON-LD from a public URL.',
    parameters: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Public http:// or https:// URL to inspect.' },
        include: {
          type: 'array',
          items: { type: 'string' },
          description: 'Optional sections to include: "meta", "headings", "links", "tables", "jsonLd", "text".',
        },
      },
      required: ['url'],
    },
  },

  // 7. Knowledge Graph, Data & Business Math
  {
    name: 'kg_create',
    description: 'Create or update a lightweight entity-relationship knowledge graph stored in Unified Memory.',
    parameters: {
      type: 'object',
      properties: {
        graphName: { type: 'string', description: 'Graph name (default "main").' },
        nodes: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              id: { type: 'string' },
              label: { type: 'string' },
              type: { type: 'string' },
            },
          },
          description: 'List of entities ({ id, label, type }).',
        },
        edges: {
          type: 'array',
          items: {
            type: 'object',
            properties: {
              from: { type: 'string' },
              to: { type: 'string' },
              relation: { type: 'string' },
            },
          },
          description: 'List of relationships ({ from, to, relation }).',
        },
      },
      required: ['nodes'],
    },
  },
  {
    name: 'kg_query',
    description: 'Query entities and relationships from knowledge graphs stored in Unified Memory.',
    parameters: {
      type: 'object',
      properties: {
        graphName: { type: 'string', description: 'Optional graph name filter.' },
        entity: { type: 'string', description: 'Optional entity id/label keyword to match.' },
        relation: { type: 'string', description: 'Optional relationship filter.' },
      },
      required: [],
    },
  },
  {
    name: 'kg_merge',
    description: 'Merge two knowledge graphs stored in Unified Memory, deduplicating nodes and edges.',
    parameters: {
      type: 'object',
      properties: {
        sourceGraph: { type: 'string', description: 'First graph name.' },
        targetGraph: { type: 'string', description: 'Second graph name.' },
        outputGraph: { type: 'string', description: 'Name for merged graph (default: targetGraph).' },
      },
      required: ['sourceGraph', 'targetGraph'],
    },
  },
  {
    name: 'data_profile',
    description: 'Profile a CSV string, JSON array, or VFS file (row count, column types, nulls, unique counts, numeric min/max/avg/median).',
    parameters: {
      type: 'object',
      properties: {
        data: { type: 'string', description: 'CSV text or JSON array string.' },
        path: { type: 'string', description: 'Optional VFS file path (.csv or .json).' },
        format: { type: 'string', description: 'Optional format hint: "csv" or "json".' },
      },
      required: [],
    },
  },
  {
    name: 'pricing_simulate',
    description: 'Simulate unit economics, gross margin, break-even volume, LTV, and 12-month revenue projection.',
    parameters: {
      type: 'object',
      properties: {
        unitPrice: { type: 'number', description: 'Price per unit or monthly subscription price.' },
        unitCost: { type: 'number', description: 'Direct variable cost (COGS) per unit.' },
        monthlyVolume: { type: 'number', description: 'Initial monthly units or active customers.' },
        fixedMonthlyCost: { type: 'number', description: 'Optional fixed monthly operating cost (default 0).' },
        monthlyChurnRate: { type: 'number', description: 'Optional monthly churn rate as decimal (e.g. 0.05 for 5%) or percentage (0-100).' },
        monthlyGrowthRate: { type: 'number', description: 'Optional monthly acquisition growth rate as decimal (e.g. 0.08).' },
      },
      required: ['unitPrice', 'unitCost', 'monthlyVolume'],
    },
  },
  {
    name: 'ab_test_analyze',
    description: 'Run a two-proportion z-test for an A/B experiment, computing lift, z-score, two-tailed p-value, 95% CI, and significance.',
    parameters: {
      type: 'object',
      properties: {
        controlVisitors: { type: 'number', description: 'Total visitors/samples in Control (A).' },
        controlConversions: { type: 'number', description: 'Conversions in Control (A).' },
        variantVisitors: { type: 'number', description: 'Total visitors/samples in Variant (B).' },
        variantConversions: { type: 'number', description: 'Conversions in Variant (B).' },
      },
      required: ['controlVisitors', 'controlConversions', 'variantVisitors', 'variantConversions'],
    },
  },
];

const EXTENDED_TOOL_NAMES = new Set(EXTENDED_TOOL_SCHEMAS.map((t) => t.name));

export function isExtendedMickeyTool(toolName: string): boolean {
  return EXTENDED_TOOL_NAMES.has(toolName);
}

// ============================================================================
// TOOL EXECUTOR (ALL 36 TOOLS)
// ============================================================================

export async function executeExtendedMickeyTool(
  toolName: string,
  rawArgs: Record<string, unknown>,
  ctx: MickeyToolContext,
): Promise<MickeyToolResult> {
  switch (toolName) {
    // ------------------------------------------------------------------------
    // 1. CORE UTILITIES & LIVE DATA
    // ------------------------------------------------------------------------
    case 'get_weather': {
      let lat = Number(rawArgs.latitude);
      let lon = Number(rawArgs.longitude);
      let placeLabel = String(rawArgs.location || '').trim();
      const imperial = String(rawArgs.units || 'metric').toLowerCase() === 'imperial';

      if ((!Number.isFinite(lat) || !Number.isFinite(lon)) && placeLabel) {
        try {
          const geoRes = await fetch(
            `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(placeLabel)}&count=1&language=en&format=json`,
            { signal: AbortSignal.timeout(8_000) },
          );
          if (geoRes.ok) {
            const geo = (await geoRes.json()) as {
              results?: Array<{ name: string; country?: string; admin1?: string; latitude: number; longitude: number }>;
            };
            const first = geo.results?.[0];
            if (first) {
              lat = first.latitude;
              lon = first.longitude;
              placeLabel = [first.name, first.admin1, first.country].filter(Boolean).join(', ');
            }
          }
        } catch {
          return { status: 'UNAVAILABLE', summary: 'Weather lookup unavailable', error: 'Live weather lookup is temporarily unavailable.' };
        }
      }

      if (!Number.isFinite(lat) || !Number.isFinite(lon) || lat < -90 || lat > 90 || lon < -180 || lon > 180) {
        return { status: 'INVALID_INPUT', summary: 'Location not found', error: 'Provide a valid city name or latitude/longitude coordinates.' };
      }

      const tempUnit = imperial ? 'fahrenheit' : 'celsius';
      const windUnit = imperial ? 'mph' : 'kmh';
      try {
        const res = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&temperature_unit=${tempUnit}&wind_speed_unit=${windUnit}&timezone=auto&forecast_days=3`,
          { signal: AbortSignal.timeout(10_000) },
        );
        if (!res.ok) {
          return { status: 'UNAVAILABLE', summary: 'Weather unavailable', error: 'Live weather service is temporarily unavailable.' };
        }
        const data = (await res.json()) as {
          timezone?: string;
          current?: Record<string, number>;
          daily?: {
            time?: string[];
            weather_code?: number[];
            temperature_2m_max?: number[];
            temperature_2m_min?: number[];
            precipitation_probability_max?: number[];
          };
        };
        const cur = data.current || {};
        const condition = WMO_WEATHER_CODES[Number(cur.weather_code)] || 'Variable conditions';
        const unitSymbol = imperial ? '°F' : '°C';
        const daily = (data.daily?.time || []).map((date, idx) => ({
          date,
          condition: WMO_WEATHER_CODES[data.daily?.weather_code?.[idx] ?? -1] || 'Variable',
          high: data.daily?.temperature_2m_max?.[idx],
          low: data.daily?.temperature_2m_min?.[idx],
          precipChancePct: data.daily?.precipitation_probability_max?.[idx],
        }));
        const label = placeLabel || `${lat.toFixed(2)}, ${lon.toFixed(2)}`;
        return {
          status: 'LIVE',
          summary: `${label}: ${cur.temperature_2m}${unitSymbol}, ${condition}`,
          data: {
            location: label,
            coordinates: { latitude: lat, longitude: lon },
            timezone: data.timezone || 'UTC',
            units: imperial ? 'imperial' : 'metric',
            current: {
              temperature: cur.temperature_2m,
              feelsLike: cur.apparent_temperature,
              humidityPct: cur.relative_humidity_2m,
              windSpeed: cur.wind_speed_10m,
              windUnit,
              condition,
            },
            forecast3Day: daily,
          },
        };
      } catch {
        return { status: 'UNAVAILABLE', summary: 'Weather unavailable', error: 'Live weather service is temporarily unavailable.' };
      }
    }

    case 'http_request': {
      const url = String(rawArgs.url || '').trim();
      const rawMethod = String(rawArgs.method || 'GET').trim().toUpperCase();
      if (rawMethod !== 'GET' && rawMethod !== 'HEAD') {
        return { status: 'INVALID_INPUT', summary: 'Read-only methods only', error: 'Only GET and HEAD requests are permitted.' };
      }
      const maxChars = Math.max(500, Math.min(8000, Math.floor(Number(rawArgs.maxChars) || 4000)));
      const res = await safePublicFetch(url, rawMethod);
      if (!res.ok) {
        return { status: 'INVALID_INPUT', summary: 'Request blocked or failed', error: res.error };
      }
      let bodyOut: unknown = res.body.slice(0, maxChars);
      if (rawMethod === 'GET' && res.contentType.includes('application/json')) {
        try {
          bodyOut = redactSensitiveJson(JSON.parse(res.body));
        } catch {
          bodyOut = res.body.slice(0, maxChars);
        }
      }
      return {
        status: 'LIVE',
        summary: `${rawMethod} ${safeDomain(res.url)} → HTTP ${res.status}`,
        data: {
          url: res.url,
          method: rawMethod,
          httpStatus: res.status,
          headers: res.headers,
          body: bodyOut,
        },
      };
    }

    // ------------------------------------------------------------------------
    // 2. DOCUMENT & CONTENT PARSING / MARKDOWN
    // ------------------------------------------------------------------------
    case 'parse_csv': {
      let csvText = typeof rawArgs.csvText === 'string' ? rawArgs.csvText : '';
      let source = 'inline CSV';
      if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean)) {
          return { status: 'INVALID_INPUT', summary: 'Invalid or restricted path', error: 'Invalid or restricted workspace path.' };
        }
        if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: `Not found: ${clean}`, error: `File "${clean}" not found in virtual workspace.` };
        }
        csvText = ctx.projectFiles[clean];
        source = clean;
      }
      if (!csvText.trim()) {
        return { status: 'INVALID_INPUT', summary: 'Missing CSV input', error: 'Provide csvText or a workspace CSV file path.' };
      }
      const delimiter = typeof rawArgs.delimiter === 'string' && rawArgs.delimiter.length === 1 ? rawArgs.delimiter : ',';
      const maxRows = Math.max(1, Math.min(500, Math.floor(Number(rawArgs.maxRows) || 100)));
      const parsed = parseCsvText(csvText, delimiter, maxRows);
      return {
        status: 'LIVE',
        summary: `Parsed ${parsed.totalRows} CSV rows (${parsed.headers.length} columns)`,
        data: { source, ...parsed },
      };
    }

    case 'parse_markdown': {
      let md = typeof rawArgs.markdown === 'string' ? rawArgs.markdown : '';
      if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean)) {
          return { status: 'INVALID_INPUT', summary: 'Invalid path', error: 'Invalid or restricted workspace path.' };
        }
        if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: `Not found: ${clean}`, error: `File "${clean}" not found in virtual workspace.` };
        }
        md = ctx.projectFiles[clean];
      }
      if (!md.trim()) {
        return { status: 'INVALID_INPUT', summary: 'Missing Markdown', error: 'Provide markdown text or a workspace path.' };
      }
      const normalized = md.replace(/\r\n/g, '\n');
      const frontmatter: Record<string, string> = {};
      let body = normalized;
      const fmMatch = normalized.match(/^---\n([\s\S]*?)\n---\n?/);
      if (fmMatch) {
        body = normalized.slice(fmMatch[0].length);
        for (const line of fmMatch[1].split('\n')) {
          const kv = line.match(/^([a-zA-Z0-9_-]+)\s*:\s*(.*)$/);
          if (kv) frontmatter[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '');
        }
      }
      const headings: Array<{ level: number; text: string; slug: string }> = [];
      const codeBlocks: Array<{ language: string; lines: number }> = [];
      const links: Array<{ text: string; url: string }> = [];
      let inCode = false;
      let curLang = '';
      let curLines = 0;

      for (const line of body.split('\n')) {
        const fence = line.trim().match(/^```([a-zA-Z0-9_+-]*)/);
        if (fence) {
          if (!inCode) {
            inCode = true;
            curLang = fence[1] || 'text';
            curLines = 0;
          } else {
            codeBlocks.push({ language: curLang, lines: curLines });
            inCode = false;
          }
          continue;
        }
        if (inCode) {
          curLines++;
          continue;
        }
        const h = line.match(/^(#{1,6})\s+(.+)$/);
        if (h) headings.push({ level: h[1].length, text: h[2].trim(), slug: slugifyHeading(h[2]) });
        for (const lm of line.matchAll(/\[([^\]]+)\]\(([^)\s]+)\)/g)) {
          links.push({ text: lm[1], url: lm[2] });
        }
      }
      const words = body.split(/\s+/).filter(Boolean).length;
      return {
        status: 'LIVE',
        summary: `Parsed Markdown (${headings.length} headings, ${codeBlocks.length} code blocks)`,
        data: { frontmatter, headings, links: links.slice(0, 50), codeBlocks, wordCount: words, lineCount: normalized.split('\n').length },
      };
    }

    case 'parse_html': {
      let html = typeof rawArgs.html === 'string' ? rawArgs.html : '';
      let baseUrl: string | undefined;
      if (!html && typeof rawArgs.url === 'string' && rawArgs.url.trim()) {
        const fetched = await safePublicFetch(rawArgs.url, 'GET');
        if (!fetched.ok) return { status: 'INVALID_INPUT', summary: 'Blocked or unreachable URL', error: fetched.error };
        html = fetched.body;
        baseUrl = fetched.url;
      }
      if (!html.trim()) {
        return { status: 'INVALID_INPUT', summary: 'Missing HTML input', error: 'Provide html or a public url.' };
      }
      const maxChars = Math.max(500, Math.min(8000, Math.floor(Number(rawArgs.maxChars) || 3500)));
      const parsed = parseHtmlDocument(html, baseUrl, maxChars);
      return {
        status: 'LIVE',
        summary: `Parsed HTML (${parsed.headings.length} headings, ${parsed.links.length} links)`,
        data: parsed,
      };
    }

    case 'markdown_toc': {
      const md = String(rawArgs.markdown || '');
      if (!md.trim()) return { status: 'INVALID_INPUT', summary: 'Missing Markdown', error: 'markdown is required.' };
      const maxDepth = Math.max(1, Math.min(6, Math.floor(Number(rawArgs.maxDepth) || 3)));
      const entries: string[] = [];
      let inCode = false;
      for (const line of md.replace(/\r\n/g, '\n').split('\n')) {
        if (line.trim().startsWith('```')) {
          inCode = !inCode;
          continue;
        }
        if (inCode) continue;
        const h = line.match(/^(#{1,6})\s+(.+)$/);
        if (h && h[1].length <= maxDepth) {
          const level = h[1].length;
          const title = h[2].trim();
          const slug = slugifyHeading(title);
          entries.push(`${'  '.repeat(level - 1)}- [${title}](#${slug})`);
        }
      }
      return {
        status: 'LIVE',
        summary: `Generated TOC (${entries.length} entries)`,
        data: { toc: entries.join('\n'), count: entries.length },
      };
    }

    case 'markdown_validate': {
      const md = String(rawArgs.markdown || '');
      if (!md.trim()) return { status: 'INVALID_INPUT', summary: 'Missing Markdown', error: 'markdown is required.' };
      const lines = md.replace(/\r\n/g, '\n').split('\n');
      const issues: Array<{ line: number; severity: 'error' | 'warning'; message: string }> = [];
      let startIdx = 0;
      if (lines[0]?.trim() === '---') {
        const endFm = lines.slice(1).findIndex((l) => l.trim() === '---');
        if (endFm === -1) {
          issues.push({ line: 1, severity: 'error', message: 'Unclosed YAML frontmatter block (missing closing "---").' });
        } else {
          startIdx = endFm + 2;
        }
      }
      let inCode = false;
      let fenceStartLine = 0;
      let prevHeadingLevel = 0;
      const seenHeadings = new Set<string>();
      for (let i = startIdx; i < lines.length; i++) {
        const line = lines[i];
        if (line.trim().startsWith('```')) {
          inCode = !inCode;
          if (inCode) fenceStartLine = i + 1;
          continue;
        }
        if (inCode) continue;
        if (/^(#{1,6})[^\s#]/.test(line)) {
          issues.push({ line: i + 1, severity: 'warning', message: 'Missing space after heading "#".' });
        }
        const h = line.match(/^(#{1,6})\s+(.+)$/);
        if (h) {
          const lvl = h[1].length;
          if (prevHeadingLevel > 0 && lvl > prevHeadingLevel + 1) {
            issues.push({ line: i + 1, severity: 'warning', message: `Skipped heading level (H${prevHeadingLevel} → H${lvl}).` });
          }
          prevHeadingLevel = lvl;
          const slug = slugifyHeading(h[2]);
          if (seenHeadings.has(slug)) {
            issues.push({ line: i + 1, severity: 'warning', message: `Duplicate heading slug "${slug}".` });
          }
          seenHeadings.add(slug);
        }
        if (/\[[^\]]+\]\(\s*\)/.test(line)) {
          issues.push({ line: i + 1, severity: 'error', message: 'Empty link destination "()".' });
        }
        if (/\[[^\]]+\]\([^)\s]*\s+[^)]*\)/.test(line) && !/\[[^\]]+\]\([^)\s]+\s+"[^"]*"\)/.test(line)) {
          issues.push({ line: i + 1, severity: 'warning', message: 'Link URL contains unencoded whitespace.' });
        }
      }
      if (inCode) {
        issues.push({ line: fenceStartLine, severity: 'error', message: 'Unclosed fenced code block ("```").' });
      }
      return {
        status: 'LIVE',
        summary: issues.length === 0 ? 'Markdown valid (0 issues)' : `Found ${issues.length} Markdown issue(s)`,
        data: { valid: !issues.some((x) => x.severity === 'error'), issues },
      };
    }

    case 'markdown_format': {
      const md = String(rawArgs.markdown || '');
      if (!md.trim()) return { status: 'INVALID_INPUT', summary: 'Missing Markdown', error: 'markdown is required.' };
      const lines = md.replace(/\r\n/g, '\n').split('\n');
      const out: string[] = [];
      let inCode = false;
      let prevBlank = false;
      for (const rawLine of lines) {
        if (rawLine.trim().startsWith('```')) {
          inCode = !inCode;
          out.push(rawLine.trimEnd());
          prevBlank = false;
          continue;
        }
        if (inCode) {
          out.push(rawLine);
          continue;
        }
        let line = rawLine.replace(/[ \t]+$/g, '');
        if (!line) {
          if (!prevBlank && out.length > 0) out.push('');
          prevBlank = true;
          continue;
        }
        prevBlank = false;
        line = line.replace(/^(#{1,6})([^\s#])/, '$1 $2');
        line = line.replace(/^(\s*)[*+]\s+/, '$1- ');
        out.push(line);
      }
      const formatted = `${out.join('\n').trim()}\n`;
      return {
        status: 'LIVE',
        summary: `Formatted Markdown (${formatted.length} chars)`,
        data: { formatted },
      };
    }

    case 'markdown_convert': {
      const md = String(rawArgs.markdown || '');
      if (!md.trim()) return { status: 'INVALID_INPUT', summary: 'Missing Markdown', error: 'markdown is required.' };
      const html = markdownToSemanticHtml(md);
      return {
        status: 'LIVE',
        summary: `Converted Markdown to HTML (${html.length} chars)`,
        data: { html },
      };
    }

    // ------------------------------------------------------------------------
    // 3. SECURITY & WEB CRYPTO
    // ------------------------------------------------------------------------
    case 'crypto_hash': {
      const text = String(rawArgs.text ?? '');
      const rawAlg = String(rawArgs.algorithm || 'SHA-256').trim().toUpperCase();
      const allowed = new Set(['SHA-256', 'SHA-512', 'SHA-384', 'SHA-1']);
      if (!allowed.has(rawAlg)) {
        return { status: 'INVALID_INPUT', summary: 'Unsupported algorithm', error: 'Use SHA-256, SHA-512, SHA-384, or SHA-1.' };
      }
      const encoded = new TextEncoder().encode(text);
      const digest = new Uint8Array(await crypto.subtle.digest(rawAlg, encoded));
      return {
        status: 'LIVE',
        summary: `Computed ${rawAlg} digest`,
        data: {
          algorithm: rawAlg,
          hex: bytesToHex(digest),
          base64: bytesToBase64(digest),
        },
      };
    }

    case 'crypto_encrypt': {
      const plaintext = String(rawArgs.plaintext ?? '');
      const passphrase = String(rawArgs.passphrase ?? '');
      if (!plaintext || passphrase.length < 6) {
        return { status: 'INVALID_INPUT', summary: 'Invalid input', error: 'Plaintext and a passphrase of at least 6 characters are required.' };
      }
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
      const aesKey = await crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt, iterations: 100_000, hash: 'SHA-256' },
        baseKey,
        { name: 'AES-GCM', length: 256 },
        false,
        ['encrypt'],
      );
      const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, new TextEncoder().encode(plaintext));
      const envelope = {
        v: 1,
        alg: 'AES-256-GCM',
        kdf: 'PBKDF2-SHA256',
        it: 100_000,
        s: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        ct: bytesToBase64(new Uint8Array(cipherBuf)),
      };
      const payload = bytesToBase64(new TextEncoder().encode(JSON.stringify(envelope)));
      return {
        status: 'LIVE',
        summary: 'Encrypted with AES-256-GCM',
        data: { algorithm: 'AES-256-GCM', payload },
      };
    }

    case 'crypto_decrypt': {
      const payload = String(rawArgs.payload || '').trim();
      const passphrase = String(rawArgs.passphrase ?? '');
      if (!payload || !passphrase) {
        return { status: 'INVALID_INPUT', summary: 'Missing payload or passphrase', error: 'Both payload and passphrase are required.' };
      }
      try {
        const jsonStr = new TextDecoder().decode(base64ToBytes(payload));
        const envObj = JSON.parse(jsonStr) as { s?: string; iv?: string; ct?: string; it?: number };
        if (!envObj.s || !envObj.iv || !envObj.ct) throw new Error('Malformed payload');
        const salt = base64ToBytes(envObj.s);
        const iv = base64ToBytes(envObj.iv);
        const ct = base64ToBytes(envObj.ct);
        const iterations = Math.max(10_000, Math.min(300_000, Number(envObj.it) || 100_000));
        const baseKey = await crypto.subtle.importKey('raw', new TextEncoder().encode(passphrase), 'PBKDF2', false, ['deriveKey']);
        const aesKey = await crypto.subtle.deriveKey(
          { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
          baseKey,
          { name: 'AES-GCM', length: 256 },
          false,
          ['decrypt'],
        );
        const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, ct);
        const plaintext = new TextDecoder().decode(plainBuf);
        return {
          status: 'LIVE',
          summary: 'Decrypted AES-256-GCM payload',
          data: { plaintext },
        };
      } catch {
        return { status: 'INVALID_INPUT', summary: 'Decryption failed', error: 'Invalid passphrase or corrupted encrypted payload.' };
      }
    }

    case 'auth_generate': {
      const kind = String(rawArgs.kind || 'token').trim().toLowerCase();
      const length = Math.max(12, Math.min(64, Math.floor(Number(rawArgs.length) || 32)));
      const count = Math.max(1, Math.min(5, Math.floor(Number(rawArgs.count) || 1)));
      const prefix = String(rawArgs.prefix || '').replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 16);
      const pwCharset = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_+=';

      const values: string[] = [];
      for (let i = 0; i < count; i++) {
        if (kind === 'uuid') {
          values.push(crypto.randomUUID());
        } else if (kind === 'password') {
          const rnd = crypto.getRandomValues(new Uint8Array(length));
          values.push(Array.from(rnd).map((b) => pwCharset[b % pwCharset.length]).join(''));
        } else if (kind === 'api_key') {
          const rnd = crypto.getRandomValues(new Uint8Array(Math.ceil(length * 0.75)));
          const token = bytesToBase64(rnd).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '').slice(0, length);
          values.push(`${prefix || 'mk_'}${token}`);
        } else {
          const rnd = crypto.getRandomValues(new Uint8Array(Math.ceil(length / 2)));
          values.push(bytesToHex(rnd).slice(0, length));
        }
      }
      return {
        status: 'LIVE',
        summary: `Generated ${count} secure ${kind}${count > 1 ? 's' : ''}`,
        data: { kind, values },
      };
    }

    case 'scan_secrets': {
      const targets: Array<{ path: string; content: string }> = [];
      if (typeof rawArgs.code === 'string' && rawArgs.code.length > 0) {
        targets.push({ path: 'snippet', content: rawArgs.code.slice(0, 200_000) });
      } else if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target file not found in virtual workspace.' };
        }
        targets.push({ path: clean, content: ctx.projectFiles[clean] });
      } else {
        for (const [p, c] of Object.entries(ctx.projectFiles)) targets.push({ path: p, content: c });
      }
      const patterns: Array<{ name: string; re: RegExp }> = [
        { name: 'Private Key Header', re: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/g },
        { name: 'Bearer / API Key Token', re: /\b(?:sk-[a-zA-Z0-9_-]{20,}|ghp_[a-zA-Z0-9]{20,}|gho_[a-zA-Z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{30,}|xox[baprs]-[0-9A-Za-z-]{10,})\b/g },
        { name: 'JWT Token', re: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g },
        { name: 'Hardcoded Secret Assignment', re: /(?:api[_-]?key|secret|password|access[_-]?token|private[_-]?key)\s*[:=]\s*["']([^"'\s]{10,})["']/gi },
      ];
      const findings: Array<{ path: string; line: number; type: string; preview: string }> = [];
      for (const target of targets) {
        const lines = target.content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          for (const pat of patterns) {
            pat.re.lastIndex = 0;
            const match = pat.re.exec(line);
            if (match) {
              const secretVal = match[1] || match[0];
              if (/^(?:your_|replace_|example|placeholder|xxx|\*+)/i.test(secretVal)) continue;
              findings.push({
                path: target.path,
                line: i + 1,
                type: pat.name,
                preview: maskSecretMatch(secretVal),
              });
              if (findings.length >= 50) break;
            }
          }
          if (findings.length >= 50) break;
        }
      }
      return {
        status: 'LIVE',
        summary: findings.length === 0 ? 'No exposed secrets detected' : `Found ${findings.length} potential secret(s)`,
        data: { scannedFiles: targets.length, findings },
      };
    }

    case 'scan_vulnerabilities': {
      const targets: Array<{ path: string; content: string }> = [];
      if (typeof rawArgs.code === 'string' && rawArgs.code.length > 0) {
        targets.push({ path: 'snippet', content: rawArgs.code.slice(0, 200_000) });
      } else if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target file not found in virtual workspace.' };
        }
        targets.push({ path: clean, content: ctx.projectFiles[clean] });
      } else {
        for (const [p, c] of Object.entries(ctx.projectFiles)) targets.push({ path: p, content: c });
      }
      const rules: Array<{ id: string; severity: 'high' | 'medium' | 'low'; message: string; re: RegExp }> = [
        { id: 'dynamic-eval', severity: 'high', message: 'Avoid eval() or new Function() — risk of arbitrary code injection.', re: /\b(?:eval\s*\(|new\s+Function\s*\()/ },
        { id: 'xss-innerhtml', severity: 'high', message: 'Direct HTML injection risk (dangerouslySetInnerHTML / innerHTML).', re: /\b(?:dangerouslySetInnerHTML|\.innerHTML\s*=|document\.write\s*\()/ },
        { id: 'sql-concat', severity: 'high', message: 'Possible SQL injection via string concatenation/interpolation.', re: /\b(?:SELECT|INSERT|UPDATE|DELETE)\b[^;\n]*(?:\+\s*[a-zA-Z_$]|\$\{)/i },
        { id: 'insecure-http', severity: 'medium', message: 'Plaintext http:// URL detected; prefer https://.', re: /http:\/\/(?!localhost|127\.0\.0\.1)[a-zA-Z0-9.-]+/ },
        { id: 'hardcoded-secret', severity: 'high', message: 'Possible hardcoded credential or token literal.', re: /(?:password|secret|api_key|private_key)\s*[:=]\s*["'][^"'\s]{10,}["']/i },
        { id: 'tabnabbing', severity: 'low', message: 'target="_blank" link without rel="noopener noreferrer".', re: /target\s*=\s*["']_blank["'](?![^>]*noopener)/i },
      ];
      const findings: Array<{ path: string; line: number; id: string; severity: string; message: string }> = [];
      for (const target of targets) {
        const lines = target.content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          for (const rule of rules) {
            if (rule.re.test(lines[i])) {
              findings.push({ path: target.path, line: i + 1, id: rule.id, severity: rule.severity, message: rule.message });
              if (findings.length >= 60) break;
            }
          }
          if (findings.length >= 60) break;
        }
      }
      return {
        status: 'LIVE',
        summary: findings.length === 0 ? 'No static security issues found' : `Found ${findings.length} static security finding(s)`,
        data: { scannedFiles: targets.length, findings },
      };
    }

    // ------------------------------------------------------------------------
    // 4. GEO & LOCATION SERVICES
    // ------------------------------------------------------------------------
    case 'geo_geocode': {
      const query = String(rawArgs.query || '').trim();
      const lat = Number(rawArgs.latitude);
      const lon = Number(rawArgs.longitude);

      if (Number.isFinite(lat) && Number.isFinite(lon) && !query) {
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(String(lat))}&lon=${encodeURIComponent(String(lon))}`,
            { headers: { 'User-Agent': 'MickeyAI-Geo/1.0 (+https://mymickey.ai)', Accept: 'application/json' }, signal: AbortSignal.timeout(8_000) },
          );
          if (!res.ok) return { status: 'UNAVAILABLE', summary: 'Reverse geocode unavailable', error: 'Location lookup is temporarily unavailable.' };
          const data = (await res.json()) as { display_name?: string; address?: Record<string, string> };
          return {
            status: 'LIVE',
            summary: data.display_name ? data.display_name.slice(0, 80) : `${lat}, ${lon}`,
            data: { latitude: lat, longitude: lon, displayName: data.display_name, address: data.address || {} },
          };
        } catch {
          return { status: 'UNAVAILABLE', summary: 'Reverse geocode failed', error: 'Location lookup is temporarily unavailable.' };
        }
      }

      if (!query) {
        return { status: 'INVALID_INPUT', summary: 'Missing query or coordinates', error: 'Provide a place query or latitude/longitude.' };
      }

      try {
        const res = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(query)}&count=5&language=en&format=json`,
          { signal: AbortSignal.timeout(8_000) },
        );
        if (res.ok) {
          const data = (await res.json()) as {
            results?: Array<{ name: string; country?: string; admin1?: string; latitude: number; longitude: number; timezone?: string; population?: number }>;
          };
          if (data.results && data.results.length > 0) {
            const matches = data.results.map((r) => ({
              name: [r.name, r.admin1, r.country].filter(Boolean).join(', '),
              latitude: r.latitude,
              longitude: r.longitude,
              timezone: r.timezone,
              population: r.population,
            }));
            return {
              status: 'LIVE',
              summary: `Geocoded "${query}" (${matches.length} match${matches.length === 1 ? '' : 'es'})`,
              data: { query, matches },
            };
          }
        }
        const nomRes = await fetch(
          `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(query)}`,
          { headers: { 'User-Agent': 'MickeyAI-Geo/1.0 (+https://mymickey.ai)', Accept: 'application/json' }, signal: AbortSignal.timeout(8_000) },
        );
        if (!nomRes.ok) return { status: 'UNAVAILABLE', summary: 'Geocode unavailable', error: 'Location lookup is temporarily unavailable.' };
        const nom = (await nomRes.json()) as Array<{ display_name: string; lat: string; lon: string }>;
        const matches = nom.map((r) => ({ name: r.display_name, latitude: Number(r.lat), longitude: Number(r.lon) }));
        return {
          status: 'LIVE',
          summary: `Geocoded "${query}" (${matches.length} match${matches.length === 1 ? '' : 'es'})`,
          data: { query, matches },
        };
      } catch {
        return { status: 'UNAVAILABLE', summary: 'Geocode failed', error: 'Location lookup is temporarily unavailable.' };
      }
    }

    case 'geo_distance': {
      const lat1 = Number(rawArgs.lat1);
      const lon1 = Number(rawArgs.lon1);
      const lat2 = Number(rawArgs.lat2);
      const lon2 = Number(rawArgs.lon2);
      if (
        ![lat1, lon1, lat2, lon2].every(Number.isFinite) ||
        Math.abs(lat1) > 90 || Math.abs(lat2) > 90 ||
        Math.abs(lon1) > 180 || Math.abs(lon2) > 180
      ) {
        return { status: 'INVALID_INPUT', summary: 'Invalid coordinates', error: 'Provide valid lat1, lon1, lat2, lon2 coordinates.' };
      }
      const toRad = (d: number) => (d * Math.PI) / 180;
      const toDeg = (r: number) => (r * 180) / Math.PI;
      const R = 6371.0088;
      const dLat = toRad(lat2 - lat1);
      const dLon = toRad(lon2 - lon1);
      const a =
        Math.sin(dLat / 2) ** 2 +
        Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
      const km = 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
      const miles = km * 0.62137119;
      const nauticalMiles = km * 0.5399568;
      const y = Math.sin(dLon) * Math.cos(toRad(lat2));
      const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) - Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
      const bearingDeg = (toDeg(Math.atan2(y, x)) + 360) % 360;
      const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
      const cardinal = dirs[Math.round(bearingDeg / 45) % 8];
      return {
        status: 'LIVE',
        summary: `${km.toFixed(2)} km (${miles.toFixed(2)} mi) ${cardinal}`,
        data: {
          kilometers: Number(km.toFixed(3)),
          miles: Number(miles.toFixed(3)),
          nauticalMiles: Number(nauticalMiles.toFixed(3)),
          bearingDegrees: Number(bearingDeg.toFixed(1)),
          cardinal,
        },
      };
    }

    // ------------------------------------------------------------------------
    // 5. VIRTUAL WORKSPACE & CODE INTELLIGENCE
    // ------------------------------------------------------------------------
    case 'get_project_tree': {
      const safePaths = Object.keys(ctx.projectFiles).filter((p) => !isSensitiveWorkspacePath(p));
      const tree = safePaths.length > 0 ? buildAsciiTree(safePaths, ctx.projectFiles) : '(workspace is empty)';
      return {
        status: 'LIVE',
        summary: `Project tree (${safePaths.length} files)`,
        data: { count: safePaths.length, tree },
      };
    }

    case 'search_in_files': {
      const query = String(rawArgs.query || '');
      if (!query || query.length > 160) {
        return { status: 'INVALID_INPUT', summary: 'Invalid query', error: 'Search query must be 1-160 characters.' };
      }
      const isRegex = Boolean(rawArgs.isRegex);
      const caseSensitive = Boolean(rawArgs.caseSensitive);
      const maxMatches = Math.max(1, Math.min(100, Math.floor(Number(rawArgs.maxMatches) || 40)));
      let re: RegExp | null = null;
      if (isRegex) {
        try {
          re = new RegExp(query, caseSensitive ? '' : 'i');
        } catch {
          return { status: 'INVALID_INPUT', summary: 'Invalid regex', error: 'Invalid regular expression syntax.' };
        }
      }
      const needle = caseSensitive ? query : query.toLowerCase();
      const matches: Array<{ path: string; line: number; snippet: string }> = [];
      for (const [p, content] of Object.entries(ctx.projectFiles)) {
        if (isSensitiveWorkspacePath(p)) continue;
        const lines = content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          const line = lines[i];
          const hit = re ? re.test(line) : (caseSensitive ? line : line.toLowerCase()).includes(needle);
          if (hit) {
            matches.push({ path: p, line: i + 1, snippet: line.trim().slice(0, 180) });
            if (matches.length >= maxMatches) break;
          }
        }
        if (matches.length >= maxMatches) break;
      }
      return {
        status: 'LIVE',
        summary: `Found ${matches.length} match(es) in workspace`,
        data: { query, count: matches.length, matches },
      };
    }

    case 'find_file_by_name': {
      const pattern = String(rawArgs.pattern || '').trim();
      if (!pattern) return { status: 'INVALID_INPUT', summary: 'Missing pattern', error: 'pattern is required.' };
      const isGlob = /[*?]/.test(pattern);
      const re = isGlob ? globToRegExp(pattern) : null;
      const lower = pattern.toLowerCase();
      const files = Object.keys(ctx.projectFiles)
        .filter((p) => !isSensitiveWorkspacePath(p))
        .filter((p) => (re ? re.test(p) : p.toLowerCase().includes(lower)))
        .sort();
      return {
        status: 'LIVE',
        summary: `Found ${files.length} matching file(s)`,
        data: { pattern, files, count: files.length },
      };
    }

    case 'vfs_copy_file': {
      const src = sanitizeWorkspacePath(rawArgs.sourcePath);
      const dst = sanitizeWorkspacePath(rawArgs.destinationPath);
      if (!src || !dst || isSensitiveWorkspacePath(src) || isSensitiveWorkspacePath(dst)) {
        return { status: 'INVALID_INPUT', summary: 'Invalid or restricted path', error: 'Provide valid non-sensitive sourcePath and destinationPath.' };
      }
      if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, src)) {
        return { status: 'UNAVAILABLE', summary: `Not found: ${src}`, error: `Source file "${src}" does not exist in workspace.` };
      }
      ctx.projectFiles[dst] = ctx.projectFiles[src];
      ctx.send({ type: 'file_operation', action: 'copy_file', sourcePath: src, destinationPath: dst });
      return { status: 'LIVE', summary: `Copied ${src} → ${dst}`, data: { sourcePath: src, destinationPath: dst, copied: true } };
    }

    case 'vfs_move_file': {
      const src = sanitizeWorkspacePath(rawArgs.sourcePath);
      const dst = sanitizeWorkspacePath(rawArgs.destinationPath);
      if (!src || !dst || isSensitiveWorkspacePath(src) || isSensitiveWorkspacePath(dst)) {
        return { status: 'INVALID_INPUT', summary: 'Invalid or restricted path', error: 'Provide valid non-sensitive sourcePath and destinationPath.' };
      }
      if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, src)) {
        return { status: 'UNAVAILABLE', summary: `Not found: ${src}`, error: `Source file "${src}" does not exist in workspace.` };
      }
      ctx.projectFiles[dst] = ctx.projectFiles[src];
      delete ctx.projectFiles[src];
      ctx.send({ type: 'file_operation', action: 'rename_file', oldPath: src, newPath: dst });
      return { status: 'LIVE', summary: `Moved ${src} → ${dst}`, data: { sourcePath: src, destinationPath: dst, moved: true } };
    }

    case 'vfs_rename_file': {
      const oldPath = sanitizeWorkspacePath(rawArgs.oldPath);
      const newPath = sanitizeWorkspacePath(rawArgs.newPath);
      if (!oldPath || !newPath || isSensitiveWorkspacePath(oldPath) || isSensitiveWorkspacePath(newPath)) {
        return { status: 'INVALID_INPUT', summary: 'Invalid or restricted path', error: 'Provide valid non-sensitive oldPath and newPath.' };
      }
      if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, oldPath)) {
        return { status: 'UNAVAILABLE', summary: `Not found: ${oldPath}`, error: `File "${oldPath}" does not exist in workspace.` };
      }
      ctx.projectFiles[newPath] = ctx.projectFiles[oldPath];
      delete ctx.projectFiles[oldPath];
      ctx.send({ type: 'file_operation', action: 'rename_file', oldPath, newPath });
      return { status: 'LIVE', summary: `Renamed ${oldPath} → ${newPath}`, data: { oldPath, newPath, renamed: true } };
    }

    case 'generate_diff': {
      let orig = typeof rawArgs.original === 'string' ? rawArgs.original : '';
      let upd = typeof rawArgs.updated === 'string' ? rawArgs.updated : '';
      let origLabel = 'original';
      let updLabel = 'updated';
      if (rawArgs.originalPath) {
        const clean = sanitizeWorkspacePath(rawArgs.originalPath);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'Original file not found', error: 'Original file not found in workspace.' };
        }
        orig = ctx.projectFiles[clean];
        origLabel = clean;
      }
      if (rawArgs.updatedPath) {
        const clean = sanitizeWorkspacePath(rawArgs.updatedPath);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'Updated file not found', error: 'Updated file not found in workspace.' };
        }
        upd = ctx.projectFiles[clean];
        updLabel = clean;
      }
      const diff = computeUnifiedDiff(orig, upd, origLabel, updLabel);
      return {
        status: 'LIVE',
        summary: `Generated unified diff (${origLabel} vs ${updLabel})`,
        data: { diff: diff.slice(0, 12_000) },
      };
    }

    case 'get_symbols': {
      const targets: Array<{ path: string; content: string }> = [];
      if (typeof rawArgs.code === 'string' && rawArgs.code.trim()) {
        targets.push({ path: 'snippet', content: rawArgs.code.slice(0, 200_000) });
      } else if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target file not found in workspace.' };
        }
        targets.push({ path: clean, content: ctx.projectFiles[clean] });
      } else {
        for (const [p, c] of Object.entries(ctx.projectFiles)) {
          if (!isSensitiveWorkspacePath(p)) targets.push({ path: p, content: c });
        }
      }
      const symPatterns: Array<{ kind: string; re: RegExp }> = [
        { kind: 'function', re: /^\s*(?:export\s+(?:default\s+)?)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/ },
        { kind: 'class', re: /^\s*(?:export\s+(?:default\s+)?)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/ },
        { kind: 'interface', re: /^\s*(?:export\s+)?interface\s+([A-Za-z_$][\w$]*)/ },
        { kind: 'type', re: /^\s*(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*=/ },
        { kind: 'enum', re: /^\s*(?:export\s+)?enum\s+([A-Za-z_$][\w$]*)/ },
        { kind: 'component/const', re: /^\s*export\s+const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=/ },
        { kind: 'python_def', re: /^\s*(?:async\s+)?def\s+([A-Za-z_][\w]*)\s*\(/ },
      ];
      const symbols: Array<{ path: string; line: number; kind: string; name: string }> = [];
      for (const t of targets) {
        const lines = t.content.split('\n');
        for (let i = 0; i < lines.length; i++) {
          for (const sp of symPatterns) {
            const m = lines[i].match(sp.re);
            if (m) {
              symbols.push({ path: t.path, line: i + 1, kind: sp.kind, name: m[1] });
              break;
            }
          }
          if (symbols.length >= 150) break;
        }
      }
      return {
        status: 'LIVE',
        summary: `Extracted ${symbols.length} symbol(s)`,
        data: { count: symbols.length, symbols },
      };
    }

    case 'lint_code': {
      let code = typeof rawArgs.code === 'string' ? rawArgs.code : '';
      let targetName = 'snippet';
      if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target file not found in workspace.' };
        }
        code = ctx.projectFiles[clean];
        targetName = clean;
      }
      if (!code) return { status: 'INVALID_INPUT', summary: 'Missing code', error: 'Provide code or a workspace file path.' };
      const lang = String(rawArgs.language || (targetName.split('.').pop() || '')).toLowerCase();
      const diagnostics: Array<{ line: number; severity: 'error' | 'warning'; message: string }> = [];

      if (lang === 'json') {
        try {
          JSON.parse(code);
        } catch (err) {
          diagnostics.push({ line: 1, severity: 'error', message: `JSON syntax error: ${err instanceof Error ? err.message : 'Invalid JSON'}` });
        }
      } else {
        // Delimiter balance check (skipping quoted strings & single-line comments)
        const stack: Array<{ ch: string; line: number }> = [];
        const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
        const closing: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
        let lineNo = 1;
        let quote: string | null = null;
        for (let i = 0; i < code.length; i++) {
          const ch = code[i];
          if (ch === '\n') { lineNo++; if (quote && quote !== '`') quote = null; continue; }
          if (quote) {
            if (ch === '\\') { i++; continue; }
            if (ch === quote) quote = null;
            continue;
          }
          if (ch === '/' && code[i + 1] === '/') {
            while (i < code.length && code[i] !== '\n') i++;
            lineNo++;
            continue;
          }
          if (ch === '"' || ch === "'" || ch === '`') { quote = ch; continue; }
          if (pairs[ch]) {
            stack.push({ ch, line: lineNo });
          } else if (closing[ch]) {
            const top = stack.pop();
            if (!top || top.ch !== closing[ch]) {
              diagnostics.push({ line: lineNo, severity: 'error', message: `Unexpected closing "${ch}".` });
            }
          }
        }
        for (const rem of stack.slice(-5)) {
          diagnostics.push({ line: rem.line, severity: 'error', message: `Unclosed "${rem.ch}".` });
        }

        const lines = code.split('\n');
        lines.forEach((l, idx) => {
          if (/\bconsole\.log\s*\(/.test(l)) {
            diagnostics.push({ line: idx + 1, severity: 'warning', message: 'Remove debug console.log before production.' });
          }
          if (/\bdebugger\s*;?/.test(l)) {
            diagnostics.push({ line: idx + 1, severity: 'error', message: 'Leftover debugger statement.' });
          }
          if (/catch\s*\([^)]*\)\s*\{\s*\}/.test(l)) {
            diagnostics.push({ line: idx + 1, severity: 'warning', message: 'Empty catch block silently swallows errors.' });
          }
        });
      }
      return {
        status: 'LIVE',
        summary: diagnostics.length === 0 ? `${targetName}: 0 lint issues` : `${targetName}: ${diagnostics.length} lint issue(s)`,
        data: { target: targetName, errorCount: diagnostics.filter((d) => d.severity === 'error').length, diagnostics: diagnostics.slice(0, 50) },
      };
    }

    case 'get_dependencies': {
      let raw = typeof rawArgs.packageJsonText === 'string' ? rawArgs.packageJsonText : '';
      const path = sanitizeWorkspacePath(rawArgs.path || 'package.json') || 'package.json';
      if (!raw) {
        if (!Object.prototype.hasOwnProperty.call(ctx.projectFiles, path)) {
          return { status: 'UNAVAILABLE', summary: `${path} not in workspace`, error: `"${path}" is not present in the virtual workspace.` };
        }
        raw = ctx.projectFiles[path];
      }
      try {
        const pkg = JSON.parse(raw) as {
          name?: string;
          version?: string;
          scripts?: Record<string, string>;
          dependencies?: Record<string, string>;
          devDependencies?: Record<string, string>;
          peerDependencies?: Record<string, string>;
        };
        const deps = pkg.dependencies || {};
        const devDeps = pkg.devDependencies || {};
        const scripts = pkg.scripts || {};
        return {
          status: 'LIVE',
          summary: `${Object.keys(deps).length} deps, ${Object.keys(devDeps).length} devDeps, ${Object.keys(scripts).length} scripts`,
          data: {
            name: pkg.name || 'unnamed',
            version: pkg.version || '0.0.0',
            scripts,
            dependencies: deps,
            devDependencies: devDeps,
            peerDependencies: pkg.peerDependencies || {},
          },
        };
      } catch {
        return { status: 'INVALID_INPUT', summary: 'Invalid package.json', error: 'Could not parse valid JSON from package.json.' };
      }
    }

    // ------------------------------------------------------------------------
    // 6. WEB & FRONTEND HELPERS
    // ------------------------------------------------------------------------
    case 'web_analyze': {
      let markup = typeof rawArgs.markup === 'string' ? rawArgs.markup : '';
      if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target file not found in workspace.' };
        }
        markup = ctx.projectFiles[clean];
      }
      if (!markup.trim()) return { status: 'INVALID_INPUT', summary: 'Missing markup', error: 'Provide markup or a workspace file path.' };
      const a11y: string[] = [];
      const seo: string[] = [];

      const imgsWithoutAlt = (markup.match(/<img(?![^>]*\balt\s*=)[^>]*>/gi) || []).length;
      if (imgsWithoutAlt > 0) a11y.push(`${imgsWithoutAlt} <img> element(s) missing alt attribute.`);
      const clickableDivs = (markup.match(/<div[^>]*onClick(?![^>]*role\s*=)[^>]*>/gi) || []).length;
      if (clickableDivs > 0) a11y.push(`${clickableDivs} clickable <div>(s) missing semantic button/role.`);
      const emptyButtons = (markup.match(/<button(?![^>]*aria-label)[^>]*>\s*<(?:svg|img)[^>]*\/?>\s*<\/button>/gi) || []).length;
      if (emptyButtons > 0) a11y.push(`${emptyButtons} icon-only <button>(s) missing aria-label.`);
      const h1Count = (markup.match(/<h1\b/gi) || []).length;
      if (h1Count > 1) a11y.push(`Multiple <h1> headings found (${h1Count}); prefer a single primary H1.`);

      if (/<html\b/i.test(markup) && !/<html[^>]*\blang\s*=/i.test(markup)) a11y.push('<html> tag missing lang attribute.');
      if (/<head\b/i.test(markup)) {
        if (!/<title[^>]*>[\s\S]+?<\/title>/i.test(markup)) seo.push('Missing <title> tag.');
        if (!/name\s*=\s*["']description["']/i.test(markup)) seo.push('Missing meta description.');
        if (!/name\s*=\s*["']viewport["']/i.test(markup)) seo.push('Missing responsive viewport meta tag.');
        if (!/property\s*=\s*["']og:title["']/i.test(markup)) seo.push('Missing OpenGraph og:title tag.');
      }
      return {
        status: 'LIVE',
        summary: `Audit: ${a11y.length} a11y, ${seo.length} SEO finding(s)`,
        data: { accessibilityIssues: a11y, seoIssues: seo, h1Count },
      };
    }

    case 'web_optimize': {
      const artifact = String(rawArgs.artifact || 'meta').trim().toLowerCase();
      const siteName = String(rawArgs.siteName || 'My App').trim().slice(0, 100);
      const siteUrl = String(rawArgs.siteUrl || 'https://example.com').trim().replace(/\/+$/, '');
      const desc = String(rawArgs.description || `${siteName} web application.`).trim().slice(0, 200);
      const themeColor = /^#[0-9a-fA-F]{3,8}$/.test(String(rawArgs.themeColor || '')) ? String(rawArgs.themeColor) : '#050507';
      const paths = Array.isArray(rawArgs.paths) && rawArgs.paths.length > 0
        ? rawArgs.paths.map((p) => String(p || '/').trim()).filter(Boolean).slice(0, 50)
        : ['/'];

      let output = '';
      if (artifact === 'robots') {
        output = `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`;
      } else if (artifact === 'sitemap') {
        const today = new Date().toISOString().slice(0, 10);
        const urls = paths
          .map((p) => {
            const loc = `${siteUrl}${p.startsWith('/') ? p : `/${p}`}`;
            return `  <url>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`;
          })
          .join('\n');
        output = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
      } else if (artifact === 'manifest') {
        output = JSON.stringify(
          {
            name: siteName,
            short_name: siteName.slice(0, 16),
            description: desc,
            start_url: '/',
            display: 'standalone',
            background_color: themeColor,
            theme_color: themeColor,
            icons: [
              { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
              { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
            ],
          },
          null,
          2,
        );
      } else {
        output = [
          `<title>${escapeHtml(siteName)}</title>`,
          `<meta name="description" content="${escapeHtml(desc)}" />`,
          `<meta name="viewport" content="width=device-width, initial-scale=1" />`,
          `<meta name="theme-color" content="${themeColor}" />`,
          `<link rel="canonical" href="${escapeHtml(siteUrl)}/" />`,
          `<meta property="og:type" content="website" />`,
          `<meta property="og:title" content="${escapeHtml(siteName)}" />`,
          `<meta property="og:description" content="${escapeHtml(desc)}" />`,
          `<meta property="og:url" content="${escapeHtml(siteUrl)}/" />`,
          `<meta name="twitter:card" content="summary_large_image" />`,
        ].join('\n');
      }
      return {
        status: 'LIVE',
        summary: `Generated ${artifact} optimization snippet`,
        data: { artifact, output },
      };
    }

    case 'web_scrape': {
      const url = String(rawArgs.url || '').trim();
      const fetched = await safePublicFetch(url, 'GET');
      if (!fetched.ok) return { status: 'INVALID_INPUT', summary: 'Blocked or unreachable URL', error: fetched.error };
      const parsed = parseHtmlDocument(fetched.body, fetched.url, 3000);
      const include = Array.isArray(rawArgs.include) && rawArgs.include.length > 0
        ? new Set(rawArgs.include.map((s) => String(s).toLowerCase()))
        : null;
      const result: Record<string, unknown> = { url: fetched.url, title: parsed.title };
      if (!include || include.has('meta')) result.meta = parsed.meta;
      if (!include || include.has('headings')) result.headings = parsed.headings;
      if (!include || include.has('links')) result.links = parsed.links;
      if (!include || include.has('tables')) result.tables = parsed.tables;
      if (!include || include.has('jsonld')) result.jsonLd = parsed.jsonLd;
      if (include && include.has('text')) result.text = parsed.text;
      ctx.send({
        type: 'sources',
        sources: [{ title: parsed.title || safeDomain(fetched.url), url: fetched.url, snippet: parsed.text.slice(0, 200), domain: safeDomain(fetched.url) }],
      });
      return {
        status: 'LIVE',
        summary: `Scraped ${safeDomain(fetched.url)} (${parsed.headings.length} headings, ${parsed.links.length} links)`,
        data: result,
      };
    }

    // ------------------------------------------------------------------------
    // 7. KNOWLEDGE GRAPH, DATA & BUSINESS MATH
    // ------------------------------------------------------------------------
    case 'kg_create': {
      const graphName = String(rawArgs.graphName || 'main').trim().slice(0, 40) || 'main';
      const rawNodes = Array.isArray(rawArgs.nodes) ? rawArgs.nodes : [];
      const rawEdges = Array.isArray(rawArgs.edges) ? rawArgs.edges : [];
      if (rawNodes.length === 0) {
        return { status: 'INVALID_INPUT', summary: 'Missing nodes', error: 'At least one entity node is required.' };
      }
      const existing = readStoredKnowledgeGraphs(ctx.unifiedMemory)[graphName.toLowerCase()];
      const nodeMap = new Map<string, KgNode>();
      for (const n of existing?.nodes || []) nodeMap.set(n.id, n);
      for (const r of rawNodes.slice(0, 40)) {
        if (!r || typeof r !== 'object') continue;
        const obj = r as Record<string, unknown>;
        const id = String(obj.id || obj.label || '').trim().slice(0, 48);
        const label = String(obj.label || id).trim().slice(0, 80);
        if (!id) continue;
        nodeMap.set(id, { id, label, type: obj.type ? String(obj.type).slice(0, 40) : undefined });
      }
      const edgeSet = new Map<string, KgEdge>();
      for (const e of existing?.edges || []) edgeSet.set(`${e.from}|${e.relation}|${e.to}`, e);
      for (const r of rawEdges.slice(0, 60)) {
        if (!r || typeof r !== 'object') continue;
        const obj = r as Record<string, unknown>;
        const from = String(obj.from || '').trim().slice(0, 48);
        const to = String(obj.to || '').trim().slice(0, 48);
        const relation = String(obj.relation || 'related_to').trim().slice(0, 48);
        if (from && to) edgeSet.set(`${from}|${relation}|${to}`, { from, to, relation });
      }
      const graph: KgGraph = {
        name: graphName,
        nodes: Array.from(nodeMap.values()),
        edges: Array.from(edgeSet.values()),
        updatedAt: new Date().toISOString(),
      };
      persistKnowledgeGraph(graph, ctx);
      return {
        status: 'LIVE',
        summary: `Saved graph "${graphName}" (${graph.nodes.length} nodes, ${graph.edges.length} edges)`,
        data: graph,
      };
    }

    case 'kg_query': {
      const graphs = readStoredKnowledgeGraphs(ctx.unifiedMemory);
      const graphFilter = String(rawArgs.graphName || '').trim().toLowerCase();
      const entityFilter = String(rawArgs.entity || '').trim().toLowerCase();
      const relFilter = String(rawArgs.relation || '').trim().toLowerCase();
      const targetGraphs = graphFilter
        ? graphs[graphFilter] ? [graphs[graphFilter]] : []
        : Object.values(graphs);

      const results = targetGraphs.map((g) => {
        const matchedNodes = entityFilter
          ? g.nodes.filter((n) => n.id.toLowerCase().includes(entityFilter) || n.label.toLowerCase().includes(entityFilter) || (n.type || '').toLowerCase().includes(entityFilter))
          : g.nodes;
        const nodeIds = new Set(matchedNodes.map((n) => n.id));
        const matchedEdges = g.edges.filter((e) => {
          const relOk = !relFilter || e.relation.toLowerCase().includes(relFilter);
          const entOk = !entityFilter || nodeIds.has(e.from) || nodeIds.has(e.to) || e.from.toLowerCase().includes(entityFilter) || e.to.toLowerCase().includes(entityFilter);
          return relOk && entOk;
        });
        return { graphName: g.name, nodes: matchedNodes, edges: matchedEdges };
      });
      const totalNodes = results.reduce((acc, r) => acc + r.nodes.length, 0);
      return {
        status: 'LIVE',
        summary: `Queried ${results.length} graph(s) (${totalNodes} matching nodes)`,
        data: { graphs: results },
      };
    }

    case 'kg_merge': {
      const graphs = readStoredKnowledgeGraphs(ctx.unifiedMemory);
      const srcName = String(rawArgs.sourceGraph || '').trim();
      const dstName = String(rawArgs.targetGraph || '').trim();
      const outName = String(rawArgs.outputGraph || dstName || 'merged').trim().slice(0, 40);
      const g1 = graphs[srcName.toLowerCase()];
      const g2 = graphs[dstName.toLowerCase()];
      if (!g1 && !g2) {
        return { status: 'UNAVAILABLE', summary: 'Graphs not found', error: `Neither "${srcName}" nor "${dstName}" exists in memory.` };
      }
      const nodeMap = new Map<string, KgNode>();
      const edgeMap = new Map<string, KgEdge>();
      for (const g of [g1, g2].filter((x): x is KgGraph => Boolean(x))) {
        for (const n of g.nodes) nodeMap.set(n.id, n);
        for (const e of g.edges) edgeMap.set(`${e.from}|${e.relation}|${e.to}`, e);
      }
      const merged: KgGraph = {
        name: outName,
        nodes: Array.from(nodeMap.values()),
        edges: Array.from(edgeMap.values()),
        updatedAt: new Date().toISOString(),
      };
      persistKnowledgeGraph(merged, ctx);
      return {
        status: 'LIVE',
        summary: `Merged into "${outName}" (${merged.nodes.length} nodes, ${merged.edges.length} edges)`,
        data: merged,
      };
    }

    case 'data_profile': {
      let raw = typeof rawArgs.data === 'string' ? rawArgs.data : '';
      let fmt = String(rawArgs.format || '').trim().toLowerCase();
      if (rawArgs.path) {
        const clean = sanitizeWorkspacePath(rawArgs.path);
        if (!clean || isSensitiveWorkspacePath(clean) || !Object.prototype.hasOwnProperty.call(ctx.projectFiles, clean)) {
          return { status: 'UNAVAILABLE', summary: 'File not found', error: 'Target data file not found in workspace.' };
        }
        raw = ctx.projectFiles[clean];
        if (!fmt) fmt = clean.toLowerCase().endsWith('.json') ? 'json' : 'csv';
      }
      if (!raw.trim()) return { status: 'INVALID_INPUT', summary: 'Missing dataset', error: 'Provide data (CSV or JSON array) or a workspace path.' };
      if (!fmt) fmt = raw.trim().startsWith('[') ? 'json' : 'csv';

      let records: Array<Record<string, unknown>> = [];
      let columns: string[] = [];
      if (fmt === 'json') {
        try {
          const parsed = JSON.parse(raw);
          if (!Array.isArray(parsed)) return { status: 'INVALID_INPUT', summary: 'Expected JSON array', error: 'JSON data must be an array of objects.' };
          records = parsed.slice(0, 1000).filter((r): r is Record<string, unknown> => Boolean(r && typeof r === 'object'));
          const colSet = new Set<string>();
          for (const r of records) Object.keys(r).forEach((k) => colSet.add(k));
          columns = Array.from(colSet).slice(0, 60);
        } catch {
          return { status: 'INVALID_INPUT', summary: 'Invalid JSON', error: 'Could not parse JSON array.' };
        }
      } else {
        const parsed = parseCsvText(raw, ',', 1000);
        columns = parsed.headers.slice(0, 60);
        records = parsed.rows;
      }

      const profile = columns.map((col) => {
        let nulls = 0;
        const unique = new Set<string>();
        const nums: number[] = [];
        for (const r of records) {
          const v = r[col];
          if (v === null || v === undefined || String(v).trim() === '') {
            nulls++;
            continue;
          }
          const s = String(v).trim();
          unique.add(s);
          const n = Number(s);
          if (Number.isFinite(n)) nums.push(n);
        }
        const nonNull = records.length - nulls;
        const isNumeric = nonNull > 0 && nums.length === nonNull;
        const base: Record<string, unknown> = {
          column: col,
          inferredType: isNumeric ? 'number' : 'string',
          nonNull,
          nulls,
          uniqueCount: unique.size,
        };
        if (isNumeric && nums.length > 0) {
          nums.sort((a, b) => a - b);
          const sum = nums.reduce((a, b) => a + b, 0);
          const mid = Math.floor(nums.length / 2);
          const median = nums.length % 2 === 0 ? (nums[mid - 1] + nums[mid]) / 2 : nums[mid];
          base.min = nums[0];
          base.max = nums[nums.length - 1];
          base.avg = Number((sum / nums.length).toFixed(4));
          base.median = Number(median.toFixed(4));
        }
        return base;
      });
      return {
        status: 'LIVE',
        summary: `Profiled ${records.length} rows × ${columns.length} columns`,
        data: { rowCount: records.length, columnCount: columns.length, columns: profile },
      };
    }

    case 'pricing_simulate': {
      const unitPrice = Number(rawArgs.unitPrice);
      const unitCost = Number(rawArgs.unitCost);
      const monthlyVolume = Number(rawArgs.monthlyVolume);
      const fixedMonthlyCost = Math.max(0, Number(rawArgs.fixedMonthlyCost) || 0);
      let churn = Number(rawArgs.monthlyChurnRate) || 0;
      if (churn > 1) churn = churn / 100;
      churn = Math.max(0, Math.min(0.99, churn));
      let growth = Number(rawArgs.monthlyGrowthRate) || 0;
      if (growth > 1) growth = growth / 100;
      growth = Math.max(-0.5, Math.min(2, growth));

      if (![unitPrice, unitCost, monthlyVolume].every(Number.isFinite) || unitPrice < 0 || unitCost < 0 || monthlyVolume < 0) {
        return { status: 'INVALID_INPUT', summary: 'Invalid pricing inputs', error: 'unitPrice, unitCost, and monthlyVolume must be non-negative numbers.' };
      }
      const contributionPerUnit = unitPrice - unitCost;
      const grossMarginPct = unitPrice > 0 ? (contributionPerUnit / unitPrice) * 100 : 0;
      const monthlyRevenue = unitPrice * monthlyVolume;
      const monthlyCogs = unitCost * monthlyVolume;
      const monthlyGrossProfit = monthlyRevenue - monthlyCogs;
      const monthlyNetProfit = monthlyGrossProfit - fixedMonthlyCost;
      const breakEvenUnits = contributionPerUnit > 0 ? Math.ceil(fixedMonthlyCost / contributionPerUnit) : null;
      const estimatedLtv = churn > 0 ? Number((contributionPerUnit / churn).toFixed(2)) : null;

      let active = monthlyVolume;
      let annualRevenue = 0;
      let annualNetProfit = 0;
      for (let m = 1; m <= 12; m++) {
        const rev = active * unitPrice;
        const net = active * contributionPerUnit - fixedMonthlyCost;
        annualRevenue += rev;
        annualNetProfit += net;
        active = Math.max(0, active * (1 - churn + growth));
      }
      return {
        status: 'LIVE',
        summary: `Margin ${grossMarginPct.toFixed(1)}% · Net $${monthlyNetProfit.toFixed(2)}/mo`,
        data: {
          unitPrice,
          unitCost,
          contributionPerUnit: Number(contributionPerUnit.toFixed(2)),
          grossMarginPct: Number(grossMarginPct.toFixed(2)),
          monthlyRevenue: Number(monthlyRevenue.toFixed(2)),
          monthlyGrossProfit: Number(monthlyGrossProfit.toFixed(2)),
          monthlyNetProfit: Number(monthlyNetProfit.toFixed(2)),
          breakEvenUnits,
          estimatedLtv,
          projected12MonthRevenue: Number(annualRevenue.toFixed(2)),
          projected12MonthNetProfit: Number(annualNetProfit.toFixed(2)),
          projectedMonth12Volume: Math.round(active),
        },
      };
    }

    case 'ab_test_analyze': {
      const nA = Number(rawArgs.controlVisitors);
      const cA = Number(rawArgs.controlConversions);
      const nB = Number(rawArgs.variantVisitors);
      const cB = Number(rawArgs.variantConversions);
      if (
        ![nA, cA, nB, cB].every(Number.isFinite) ||
        nA <= 0 || nB <= 0 || cA < 0 || cB < 0 || cA > nA || cB > nB
      ) {
        return { status: 'INVALID_INPUT', summary: 'Invalid A/B inputs', error: 'Visitors must be > 0 and conversions must be between 0 and visitors.' };
      }
      const pA = cA / nA;
      const pB = cB / nB;
      const pooled = (cA + cB) / (nA + nB);
      const sePooled = Math.sqrt(pooled * (1 - pooled) * (1 / nA + 1 / nB));
      const zScore = sePooled > 0 ? (pB - pA) / sePooled : 0;
      const pValue = Math.min(1, Math.max(0, 2 * (1 - normalCdf(Math.abs(zScore)))));
      const seUnpooled = Math.sqrt((pA * (1 - pA)) / nA + (pB * (1 - pB)) / nB);
      const diff = pB - pA;
      const ciLow = diff - 1.96 * seUnpooled;
      const ciHigh = diff + 1.96 * seUnpooled;
      const relativeLiftPct = pA > 0 ? ((pB - pA) / pA) * 100 : null;
      const significant95 = pValue < 0.05;
      const significant99 = pValue < 0.01;
      const winner = !significant95 ? 'inconclusive' : pB > pA ? 'variant' : 'control';

      return {
        status: 'LIVE',
        summary: `Lift ${relativeLiftPct !== null ? `${relativeLiftPct >= 0 ? '+' : ''}${relativeLiftPct.toFixed(2)}%` : 'N/A'} · p=${pValue.toFixed(4)} (${significant95 ? 'Significant' : 'Not significant'})`,
        data: {
          controlRatePct: Number((pA * 100).toFixed(3)),
          variantRatePct: Number((pB * 100).toFixed(3)),
          absoluteLiftPct: Number((diff * 100).toFixed(3)),
          relativeLiftPct: relativeLiftPct !== null ? Number(relativeLiftPct.toFixed(2)) : null,
          zScore: Number(zScore.toFixed(4)),
          pValue: Number(pValue.toFixed(6)),
          confidenceInterval95Pct: [Number((ciLow * 100).toFixed(3)), Number((ciHigh * 100).toFixed(3))],
          significantAt95: significant95,
          significantAt99: significant99,
          winner,
        },
      };
    }

    default:
      return { status: 'UNAVAILABLE', summary: `Unknown tool: ${toolName}`, error: `Tool "${toolName}" is not registered.` };
  }
}
