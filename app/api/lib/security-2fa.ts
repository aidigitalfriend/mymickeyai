import { renderSVG } from 'uqr';
import {
  AUTH_COOKIE_NAME,
  getAuthenticatedUserWithSubscription,
  getD1Database,
  type D1DatabaseLike,
  type EnvMap,
} from './auth-billing';
import { extractRequestEmailMeta, sendLoginAlertEmail } from '../../../lib/email';

const TEXT_ENCODER = new TextEncoder();
const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const BACKUP_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const CHALLENGE_2FA_COOKIE = 'mymickey_2fa_challenge';

export interface D1ExtendedPrepared {
  bind: (...values: unknown[]) => D1ExtendedPrepared;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  all?: <T = Record<string, unknown>>() => Promise<{ results?: T[] }>;
  run: () => Promise<{ success?: boolean }>;
}

export interface D1ExtendedDatabase extends D1DatabaseLike {
  prepare: (query: string) => D1ExtendedPrepared;
}

export interface ClientMetadata {
  ip: string;
  country: string;
  userAgent: string;
  deviceLabel: string;
}

export type SecurityEventType =
  | 'login_success'
  | 'login_failed'
  | 'logout'
  | 'logout_all'
  | 'password_changed'
  | '2fa_enabled'
  | '2fa_disabled'
  | '2fa_backup_used'
  | 'plan_changed';

export type UsageCategory = 'chat' | 'tool' | 'lab' | 'voice';

function getEnvValue(env: EnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

function getExtendedDb(env: EnvMap): D1ExtendedDatabase | null {
  return getD1Database(env) as D1ExtendedDatabase | null;
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(value));
  return toHex(new Uint8Array(digest));
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function readCookie(request: Request, cookieName: string): string | null {
  const header = request.headers.get('cookie') || '';
  if (!header) return null;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${cookieName}=`)) {
      try {
        return decodeURIComponent(trimmed.slice(cookieName.length + 1));
      } catch {
        return trimmed.slice(cookieName.length + 1);
      }
    }
  }
  return null;
}

export function parseDeviceLabel(rawUa: string): string {
  const ua = rawUa.trim();
  if (!ua) return 'Unknown Device';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) browser = 'Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Device';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/iPhone/i.test(ua)) os = 'iPhone';
  else if (/iPad/i.test(ua)) os = 'iPad';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  return `${browser} on ${os}`;
}

export function extractClientMetadata(
  request: Request,
  cf?: { country?: string; region?: string; city?: string },
): ClientMetadata {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = (cfIp || xff || 'Unknown').slice(0, 80);

  const headerCountry = request.headers.get('cf-ipcountry')?.trim();
  const countryRaw = (cf?.country || headerCountry || '').trim().toUpperCase();
  const country = countryRaw && countryRaw !== 'XX' ? countryRaw.slice(0, 12) : 'Unknown';

  const userAgent = (request.headers.get('user-agent') || '').trim().slice(0, 300);
  const deviceLabel = parseDeviceLabel(userAgent);
  return { ip, country, userAgent, deviceLabel };
}

export async function insertSessionWithMeta(
  db: D1DatabaseLike,
  params: {
    userId: string;
    tokenHash: string;
    expiresAt: string;
    meta: ClientMetadata;
  },
): Promise<string> {
  const sessionId = crypto.randomUUID();
  const now = new Date().toISOString();
  try {
    await db
      .prepare(
        `INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at, ip_address, country, user_agent, device_label, last_active_at, revoked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
      )
      .bind(
        sessionId,
        params.userId,
        params.tokenHash,
        params.expiresAt,
        now,
        params.meta.ip,
        params.meta.country,
        params.meta.userAgent,
        params.meta.deviceLabel,
        now,
      )
      .run();
  } catch {
    // Fallback if running against older schema before 0003
    await db
      .prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(sessionId, params.userId, params.tokenHash, params.expiresAt, now)
      .run();
  }
  return sessionId;
}

export async function logSecurityEvent(
  db: D1DatabaseLike | null,
  params: {
    userId: string;
    eventType: SecurityEventType;
    meta?: ClientMetadata;
    details?: string;
  },
): Promise<void> {
  if (!db || !params.userId) return;
  try {
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO security_logs (id, user_id, event_type, ip_address, country, user_agent, details, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        params.userId,
        params.eventType,
        params.meta?.ip || 'Unknown',
        params.meta?.country || 'Unknown',
        params.meta?.deviceLabel || params.meta?.userAgent || '',
        (params.details || '').slice(0, 240),
        now,
      )
      .run();
  } catch {
    // Logging must never break primary auth/billing flows
  }
}

export async function logUsageEvent(
  request: Request,
  env: EnvMap,
  category: UsageCategory,
  actionName: string,
  options?: { tokensUsed?: number; status?: 'ok' | 'error' },
): Promise<void> {
  const db = getExtendedDb(env);
  if (!db) return;
  try {
    const rawToken = readCookie(request, AUTH_COOKIE_NAME);
    if (!rawToken || rawToken.length < 16) return;
    const tokenHash = await sha256Hex(rawToken);
    const now = new Date().toISOString();
    const sess = await db
      .prepare('SELECT user_id FROM sessions WHERE token_hash = ? AND expires_at > ? AND revoked_at IS NULL LIMIT 1')
      .bind(tokenHash, now)
      .first<{ user_id: string }>();
    if (!sess?.user_id) return;
    const tokensUsed = Math.max(0, Math.round(Number(options?.tokensUsed || 0)));
    const status = options?.status === 'error' ? 'error' : 'ok';
    try {
      await db
        .prepare(
          'INSERT INTO usage_logs (id, user_id, category, action_name, tokens_used, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
        )
        .bind(crypto.randomUUID(), sess.user_id, category, actionName.slice(0, 100), tokensUsed, status, now)
        .run();
    } catch {
      // Fallback for databases prior to migration 0004
      await db
        .prepare('INSERT INTO usage_logs (id, user_id, category, action_name, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), sess.user_id, category, actionName.slice(0, 100), now)
        .run();
    }
  } catch {
    // Non-blocking analytics
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Pure Web Crypto RFC 6238 TOTP (SHA-1, 6 digits, 30s) & Backup Codes
// ─────────────────────────────────────────────────────────────────────────────

function base32Encode(bytes: Uint8Array): string {
  let bits = 0;
  let value = 0;
  let out = '';
  for (let i = 0; i < bytes.length; i++) {
    value = (value << 8) | bytes[i];
    bits += 8;
    while (bits >= 5) {
      out += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
      bits -= 5;
    }
  }
  if (bits > 0) {
    out += BASE32_ALPHABET[(value << (5 - bits)) & 31];
  }
  return out;
}

function base32Decode(encoded: string): Uint8Array {
  const clean = encoded.toUpperCase().replace(/[^A-Z2-7]/g, '');
  let bits = 0;
  let value = 0;
  const out: number[] = [];
  for (let i = 0; i < clean.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(clean[i]);
    if (idx === -1) continue;
    value = (value << 5) | idx;
    bits += 5;
    if (bits >= 8) {
      out.push((value >>> (bits - 8)) & 255);
      bits -= 8;
    }
  }
  return new Uint8Array(out);
}

export function generateBase32Secret(byteLen = 20): string {
  const raw = crypto.getRandomValues(new Uint8Array(byteLen));
  return base32Encode(raw);
}

async function computeTotpAtCounter(secretBase32: string, counter: number): Promise<string> {
  const keyBytes = base32Decode(secretBase32);
  const msg = new Uint8Array(8);
  let c = Math.floor(counter);
  for (let i = 7; i >= 0; i--) {
    msg[i] = c & 0xff;
    c = Math.floor(c / 256);
  }
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    keyBytes.buffer as ArrayBuffer,
    { name: 'HMAC', hash: 'SHA-1' },
    false,
    ['sign'],
  );
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', cryptoKey, msg));
  const offset = sig[sig.length - 1] & 0x0f;
  const binary =
    ((sig[offset] & 0x7f) << 24) |
    ((sig[offset + 1] & 0xff) << 16) |
    ((sig[offset + 2] & 0xff) << 8) |
    (sig[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, '0');
}

export async function verifyTotpCode(
  secretBase32: string,
  rawCode: string,
  windowSteps = 1,
): Promise<boolean> {
  const cleaned = rawCode.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleaned)) return false;
  const currentCounter = Math.floor(Date.now() / 1000 / 30);
  for (let delta = -windowSteps; delta <= windowSteps; delta++) {
    const candidate = await computeTotpAtCounter(secretBase32, currentCounter + delta);
    if (timingSafeEqualString(candidate, cleaned)) return true;
  }
  return false;
}

function generateBackupCodes(count = 10): string[] {
  const codes: string[] = [];
  for (let i = 0; i < count; i++) {
    const bytes = crypto.getRandomValues(new Uint8Array(8));
    let chars = '';
    for (let j = 0; j < 8; j++) {
      chars += BACKUP_ALPHABET[bytes[j] % BACKUP_ALPHABET.length];
    }
    codes.push(`${chars.slice(0, 4)}-${chars.slice(4, 8)}`);
  }
  return codes;
}

function normalizeBackupCode(raw: string): string {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function buildQrSvgDataUrl(text: string): string {
  const svg = renderSVG(text, {
    ecc: 'M',
    border: 2,
    whiteColor: '#ffffff',
    blackColor: '#020408',
  });
  const bytes = TEXT_ENCODER.encode(svg);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}

// ─────────────────────────────────────────────────────────────────────────────
// Signed Short-Lived 2FA Login Challenge Cookie (5 minutes)
// ─────────────────────────────────────────────────────────────────────────────

async function signChallengePayload(payloadB64: string, userPasswordHash: string, env: EnvMap): Promise<string> {
  const serverPepper =
    getEnvValue(env, 'STRIPE_SECRET_KEY') ||
    getEnvValue(env, 'RESEND_API_KEY') ||
    getEnvValue(env, 'GOOGLE_CLIENT_SECRET') ||
    'mymickey-2fa-challenge-v1';
  const keyMat = await sha256Hex(`${userPasswordHash}:${serverPepper}`);
  const hmacKey = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(keyMat),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', hmacKey, TEXT_ENCODER.encode(payloadB64));
  return toHex(new Uint8Array(sig));
}

export async function isUser2faEnabled(db: D1DatabaseLike, userId: string): Promise<boolean> {
  try {
    const row = await db
      .prepare('SELECT enabled FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(userId)
      .first<{ enabled: number }>();
    return Number(row?.enabled) === 1;
  } catch {
    return false;
  }
}

export async function build2faChallengeCookie(
  env: EnvMap,
  params: {
    userId: string;
    passwordHash: string;
    nextPath: string;
    method: string;
    isHttps: boolean;
  },
): Promise<string> {
  const payload = JSON.stringify({
    uid: params.userId,
    next: params.nextPath.startsWith('/') && !params.nextPath.startsWith('//') ? params.nextPath : '/dashboard',
    method: params.method,
    exp: Date.now() + 5 * 60 * 1000,
  });
  const payloadB64 = btoa(payload).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const sig = await signChallengePayload(payloadB64, params.passwordHash, env);
  const secureFlag = params.isHttps ? '; Secure' : '';
  return `${CHALLENGE_2FA_COOKIE}=${payloadB64}.${sig}; Path=/; HttpOnly; SameSite=Lax; Max-Age=300${secureFlag}`;
}

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (input.length % 4)) % 4);
  return atob(padded);
}

// ─────────────────────────────────────────────────────────────────────────────
// TOTP 2FA API Endpoints
// ─────────────────────────────────────────────────────────────────────────────

export async function handle2faSetup(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const existing = await db
      .prepare('SELECT secret_base32, enabled, backup_codes_hashes FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(ctx.user.id)
      .first<{ secret_base32: string; enabled: number; backup_codes_hashes: string }>();

    let secret: string;
    const enabled = Number(existing?.enabled) === 1;

    if (enabled && existing?.secret_base32) {
      let remaining = 0;
      try {
        const parsed = JSON.parse(existing.backup_codes_hashes || '[]');
        if (Array.isArray(parsed)) remaining = parsed.length;
      } catch {
        remaining = 0;
      }
      return jsonResponse({
        enabled: true,
        backupCodesRemaining: remaining,
      });
    }

    secret = generateBase32Secret(20);
    const now = new Date().toISOString();
    if (existing) {
      await db
        .prepare('UPDATE user_2fa SET secret_base32 = ?, enabled = 0, updated_at = ? WHERE user_id = ?')
        .bind(secret, now, ctx.user.id)
        .run();
    } else {
      await db
        .prepare(
          'INSERT INTO user_2fa (user_id, secret_base32, enabled, backup_codes_hashes, created_at, updated_at) VALUES (?, ?, 0, ?, ?, ?)',
        )
        .bind(ctx.user.id, secret, '[]', now, now)
        .run();
    }

    const label = encodeURIComponent(`MyMickeyAI:${ctx.user.email}`);
    const issuer = encodeURIComponent('My Mickey AI');
    const otpauthUrl = `otpauth://totp/${label}?secret=${secret}&issuer=${issuer}&algorithm=SHA1&digits=6&period=30`;
    const qrDataUrl = buildQrSvgDataUrl(otpauthUrl);

    return jsonResponse({
      enabled: false,
      secret,
      otpauthUrl,
      qrDataUrl,
    });
  } catch {
    return jsonResponse({ error: 'Unable to initialize 2FA setup right now.' }, 500);
  }
}

export async function handle2faEnable(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!/^\d{6}$/.test(code.replace(/\s+/g, ''))) {
    return jsonResponse({ error: 'Please enter a valid 6-digit authenticator code.' }, 400);
  }

  try {
    const row = await db
      .prepare('SELECT secret_base32, enabled FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(ctx.user.id)
      .first<{ secret_base32: string; enabled: number }>();

    if (!row?.secret_base32) {
      return jsonResponse({ error: 'Start 2FA setup first before verifying.' }, 400);
    }

    const valid = await verifyTotpCode(row.secret_base32, code, 1);
    if (!valid) {
      return jsonResponse({ error: 'Invalid verification code. Please check your authenticator app and try again.' }, 400);
    }

    const rawBackupCodes = generateBackupCodes(10);
    const hashedCodes = await Promise.all(
      rawBackupCodes.map((c) => sha256Hex(normalizeBackupCode(c))),
    );
    const now = new Date().toISOString();

    await db
      .prepare('UPDATE user_2fa SET enabled = 1, backup_codes_hashes = ?, updated_at = ? WHERE user_id = ?')
      .bind(JSON.stringify(hashedCodes), now, ctx.user.id)
      .run();

    await logSecurityEvent(db, {
      userId: ctx.user.id,
      eventType: '2fa_enabled',
      meta: extractClientMetadata(request, cf),
      details: 'Two-factor authentication enabled with 10 backup codes.',
    });

    return jsonResponse({
      success: true,
      enabled: true,
      backupCodes: rawBackupCodes,
      backupCodesRemaining: rawBackupCodes.length,
    });
  } catch {
    return jsonResponse({ error: 'Unable to enable 2FA right now.' }, 500);
  }
}

export async function handle2faDisable(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!code) {
    return jsonResponse({ error: 'Enter your current 6-digit authenticator code or a backup code.' }, 400);
  }

  try {
    const row = await db
      .prepare('SELECT secret_base32, enabled, backup_codes_hashes FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(ctx.user.id)
      .first<{ secret_base32: string; enabled: number; backup_codes_hashes: string }>();

    if (!row || Number(row.enabled) !== 1) {
      return jsonResponse({ error: 'Two-factor authentication is not currently enabled.' }, 400);
    }

    let verified = await verifyTotpCode(row.secret_base32, code, 1);
    if (!verified) {
      const normalized = normalizeBackupCode(code);
      if (normalized.length >= 6) {
        const candidateHash = await sha256Hex(normalized);
        let hashes: string[] = [];
        try {
          const parsed = JSON.parse(row.backup_codes_hashes || '[]');
          if (Array.isArray(parsed)) hashes = parsed.filter((h): h is string => typeof h === 'string');
        } catch {
          hashes = [];
        }
        verified = hashes.some((h) => timingSafeEqualString(h, candidateHash));
      }
    }

    if (!verified) {
      return jsonResponse({ error: 'Invalid authenticator or backup code.' }, 400);
    }

    const now = new Date().toISOString();
    await db
      .prepare('UPDATE user_2fa SET enabled = 0, backup_codes_hashes = ?, updated_at = ? WHERE user_id = ?')
      .bind('[]', now, ctx.user.id)
      .run();

    await logSecurityEvent(db, {
      userId: ctx.user.id,
      eventType: '2fa_disabled',
      meta: extractClientMetadata(request, cf),
      details: 'Two-factor authentication disabled.',
    });

    return jsonResponse({ success: true, enabled: false });
  } catch {
    return jsonResponse({ error: 'Unable to disable 2FA right now.' }, 500);
  }
}

export async function handle2faRegenerateBackupCodes(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  if (!/^\d{6}$/.test(code.replace(/\s+/g, ''))) {
    return jsonResponse({ error: 'Enter a valid 6-digit authenticator code to regenerate backup codes.' }, 400);
  }

  try {
    const row = await db
      .prepare('SELECT secret_base32, enabled FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(ctx.user.id)
      .first<{ secret_base32: string; enabled: number }>();

    if (!row || Number(row.enabled) !== 1) {
      return jsonResponse({ error: 'Two-factor authentication must be enabled first.' }, 400);
    }

    const valid = await verifyTotpCode(row.secret_base32, code, 1);
    if (!valid) {
      return jsonResponse({ error: 'Invalid authenticator code.' }, 400);
    }

    const rawBackupCodes = generateBackupCodes(10);
    const hashedCodes = await Promise.all(
      rawBackupCodes.map((c) => sha256Hex(normalizeBackupCode(c))),
    );
    const now = new Date().toISOString();

    await db
      .prepare('UPDATE user_2fa SET backup_codes_hashes = ?, updated_at = ? WHERE user_id = ?')
      .bind(JSON.stringify(hashedCodes), now, ctx.user.id)
      .run();

    await logSecurityEvent(db, {
      userId: ctx.user.id,
      eventType: '2fa_enabled',
      meta: extractClientMetadata(request, cf),
      details: 'Backup recovery codes regenerated (10 fresh codes).',
    });

    return jsonResponse({
      success: true,
      backupCodes: rawBackupCodes,
      backupCodesRemaining: rawBackupCodes.length,
    });
  } catch {
    return jsonResponse({ error: 'Unable to regenerate backup codes right now.' }, 500);
  }
}

export async function handle2faVerifyLogin(
  request: Request,
  env: EnvMap,
  origin: string,
  body: Record<string, unknown>,
  cf?: { country?: string; region?: string; city?: string },
  waitUntil?: (p: Promise<unknown>) => void,
): Promise<Response> {
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const rawChallenge = readCookie(request, CHALLENGE_2FA_COOKIE);
  if (!rawChallenge || !rawChallenge.includes('.')) {
    return jsonResponse({ error: 'Your 2FA verification session has expired. Please sign in again.' }, 401);
  }

  const [payloadB64, providedSig] = rawChallenge.split('.');
  if (!payloadB64 || !providedSig) {
    return jsonResponse({ error: 'Invalid verification session. Please sign in again.' }, 401);
  }

  let parsed: { uid?: string; next?: string; method?: string; exp?: number };
  try {
    parsed = JSON.parse(decodeBase64Url(payloadB64)) as {
      uid?: string;
      next?: string;
      method?: string;
      exp?: number;
    };
  } catch {
    return jsonResponse({ error: 'Invalid verification session. Please sign in again.' }, 401);
  }

  if (!parsed.uid || !parsed.exp || Date.now() > parsed.exp) {
    return jsonResponse({ error: 'Your 2FA verification session has expired. Please sign in again.' }, 401);
  }

  const code = typeof body.code === 'string' ? body.code.trim() : '';
  const useBackup = Boolean(body.useBackup);
  if (!code) {
    return jsonResponse({ error: 'Please enter your verification code.' }, 400);
  }

  try {
    const user = await db
      .prepare('SELECT id, email, name, password_hash, role FROM users WHERE id = ? LIMIT 1')
      .bind(parsed.uid)
      .first<{ id: string; email: string; name: string; password_hash: string; role: string }>();

    if (!user) {
      return jsonResponse({ error: 'Account not found. Please sign in again.' }, 401);
    }

    const expectedSig = await signChallengePayload(payloadB64, user.password_hash, env);
    if (!timingSafeEqualString(expectedSig, providedSig)) {
      return jsonResponse({ error: 'Verification session could not be validated. Please sign in again.' }, 401);
    }

    const twoFa = await db
      .prepare('SELECT secret_base32, enabled, backup_codes_hashes FROM user_2fa WHERE user_id = ? LIMIT 1')
      .bind(user.id)
      .first<{ secret_base32: string; enabled: number; backup_codes_hashes: string }>();

    if (!twoFa || Number(twoFa.enabled) !== 1) {
      return jsonResponse({ error: 'Two-factor authentication is not active on this account.' }, 400);
    }

    const meta = extractClientMetadata(request, cf);
    let verified = false;
    let usedBackupCode = false;

    if (!useBackup) {
      verified = await verifyTotpCode(twoFa.secret_base32, code, 1);
    }

    if (!verified) {
      const normalized = normalizeBackupCode(code);
      if (normalized.length >= 6) {
        const candidateHash = await sha256Hex(normalized);
        let hashes: string[] = [];
        try {
          const arr = JSON.parse(twoFa.backup_codes_hashes || '[]');
          if (Array.isArray(arr)) hashes = arr.filter((h): h is string => typeof h === 'string');
        } catch {
          hashes = [];
        }
        const matchIdx = hashes.findIndex((h) => timingSafeEqualString(h, candidateHash));
        if (matchIdx !== -1) {
          verified = true;
          usedBackupCode = true;
          hashes.splice(matchIdx, 1);
          await db
            .prepare('UPDATE user_2fa SET backup_codes_hashes = ?, updated_at = ? WHERE user_id = ?')
            .bind(JSON.stringify(hashes), new Date().toISOString(), user.id)
            .run();
          await logSecurityEvent(db, {
            userId: user.id,
            eventType: '2fa_backup_used',
            meta,
            details: `Backup recovery code used (${hashes.length} remaining).`,
          });
        }
      }
    }

    if (!verified) {
      await logSecurityEvent(db, {
        userId: user.id,
        eventType: 'login_failed',
        meta,
        details: 'Invalid 2FA verification code.',
      });
      return jsonResponse(
        {
          error: useBackup
            ? 'Invalid or already-used backup recovery code.'
            : 'Invalid 6-digit authenticator code. Please try again.',
        },
        401,
      );
    }

    // Issue full D1 session
    const rawToken = toHex(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await sha256Hex(rawToken);
    const sessionMaxAge = 60 * 60 * 24 * 7;
    const expiresAt = new Date(Date.now() + sessionMaxAge * 1000).toISOString();
    await insertSessionWithMeta(db, { userId: user.id, tokenHash, expiresAt, meta });

    await logSecurityEvent(db, {
      userId: user.id,
      eventType: 'login_success',
      meta,
      details: `${parsed.method || 'Password'} + 2FA (${usedBackupCode ? 'Backup Code' : 'Authenticator'})`,
    });

    const emailMeta = extractRequestEmailMeta(request, cf);
    const alertPromise = sendLoginAlertEmail(env, {
      to: user.email,
      name: user.name,
      origin,
      ip: emailMeta.ip,
      location: emailMeta.location,
      userAgent: emailMeta.userAgent,
      timestampUtc: emailMeta.timestampUtc,
      method: `${parsed.method || 'Email & Password'} (2FA Verified)`,
    }).catch(() => {});

    if (typeof waitUntil === 'function') {
      waitUntil(alertPromise);
    } else {
      await alertPromise;
    }

    const isHttps = origin.startsWith('https://');
    const secureFlag = isHttps ? '; Secure' : '';
    const redirectTo =
      typeof parsed.next === 'string' && parsed.next.startsWith('/') && !parsed.next.startsWith('//')
        ? parsed.next === '/'
          ? '/mint'
          : parsed.next
        : '/mint';

    const res = jsonResponse({
      success: true,
      redirectTo,
      usedBackupCode,
      user: { id: user.id, email: user.email, name: user.name, role: user.role },
    });
    res.headers.append(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMaxAge}${secureFlag}`,
    );
    res.headers.append(
      'Set-Cookie',
      `${CHALLENGE_2FA_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
    );
    return res;
  } catch {
    return jsonResponse({ error: 'Unable to verify two-factor authentication right now.' }, 500);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// Active Sessions, Security Activity Logs, Stripe Invoices & Usage Analytics
// ─────────────────────────────────────────────────────────────────────────────

export async function handleGetUserSessions(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const rawToken = readCookie(request, AUTH_COOKIE_NAME) || '';
    const currentTokenHash = rawToken ? await sha256Hex(rawToken) : '';
    const now = new Date().toISOString();

    if (currentTokenHash) {
      await db
        .prepare('UPDATE sessions SET last_active_at = ? WHERE token_hash = ? AND user_id = ?')
        .bind(now, currentTokenHash, ctx.user.id)
        .run()
        .catch(() => {});
    }

    const stmt = db
      .prepare(
        `SELECT id, token_hash, ip_address, country, user_agent, device_label, created_at, last_active_at, expires_at
         FROM sessions
         WHERE user_id = ? AND revoked_at IS NULL AND expires_at > ?
         ORDER BY COALESCE(last_active_at, created_at) DESC
         LIMIT 30`,
      )
      .bind(ctx.user.id, now);

    const rows = stmt.all ? (await stmt.all<Record<string, unknown>>()).results || [] : [];
    const sessions = rows.map((r) => ({
      id: String(r.id || ''),
      deviceLabel: String(r.device_label || parseDeviceLabel(String(r.user_agent || ''))),
      ipAddress: String(r.ip_address || 'Unknown'),
      country: String(r.country || 'Unknown'),
      userAgent: String(r.user_agent || ''),
      createdAt: String(r.created_at || ''),
      lastActiveAt: String(r.last_active_at || r.created_at || ''),
      expiresAt: String(r.expires_at || ''),
      isCurrent: Boolean(currentTokenHash && String(r.token_hash || '') === currentTokenHash),
    }));

    return jsonResponse({ sessions });
  } catch {
    return jsonResponse({ error: 'Unable to load active sessions.' }, 500);
  }
}

export async function handleRevokeSession(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  isHttps: boolean,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const sessionId = typeof body.sessionId === 'string' ? body.sessionId.trim() : '';
  if (!sessionId) return jsonResponse({ error: 'Session ID is required.' }, 400);

  try {
    const rawToken = readCookie(request, AUTH_COOKIE_NAME) || '';
    const currentTokenHash = rawToken ? await sha256Hex(rawToken) : '';
    const target = await db
      .prepare('SELECT id, token_hash, device_label FROM sessions WHERE id = ? AND user_id = ? LIMIT 1')
      .bind(sessionId, ctx.user.id)
      .first<{ id: string; token_hash: string; device_label: string | null }>();

    if (!target) {
      return jsonResponse({ error: 'Session not found.' }, 404);
    }

    const now = new Date().toISOString();
    await db
      .prepare('UPDATE sessions SET revoked_at = ? WHERE id = ? AND user_id = ?')
      .bind(now, sessionId, ctx.user.id)
      .run();

    const revokedCurrent = Boolean(currentTokenHash && target.token_hash === currentTokenHash);
    await logSecurityEvent(db, {
      userId: ctx.user.id,
      eventType: 'logout',
      meta: extractClientMetadata(request, cf),
      details: `Signed out session (${target.device_label || 'device'}).`,
    });

    const res = jsonResponse({ success: true, revokedCurrent });
    if (revokedCurrent) {
      const secureFlag = isHttps ? '; Secure' : '';
      res.headers.append(
        'Set-Cookie',
        `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
      );
    }
    return res;
  } catch {
    return jsonResponse({ error: 'Unable to revoke session right now.' }, 500);
  }
}

export async function handleRevokeAllSessions(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  isHttps: boolean,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  const includeCurrent = Boolean(body.includeCurrent);

  try {
    const rawToken = readCookie(request, AUTH_COOKIE_NAME) || '';
    const currentTokenHash = rawToken ? await sha256Hex(rawToken) : '';
    const now = new Date().toISOString();

    if (includeCurrent || !currentTokenHash) {
      await db
        .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL')
        .bind(now, ctx.user.id)
        .run();
    } else {
      await db
        .prepare('UPDATE sessions SET revoked_at = ? WHERE user_id = ? AND revoked_at IS NULL AND token_hash != ?')
        .bind(now, ctx.user.id, currentTokenHash)
        .run();
    }

    await logSecurityEvent(db, {
      userId: ctx.user.id,
      eventType: 'logout_all',
      meta: extractClientMetadata(request, cf),
      details: includeCurrent ? 'Logged out all devices including current.' : 'Logged out all other devices.',
    });

    const res = jsonResponse({ success: true, signedOutCurrent: includeCurrent });
    if (includeCurrent) {
      const secureFlag = isHttps ? '; Secure' : '';
      res.headers.append(
        'Set-Cookie',
        `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
      );
    }
    return res;
  } catch {
    return jsonResponse({ error: 'Unable to sign out devices right now.' }, 500);
  }
}

export async function handleGetSecurityLogs(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const stmt = db
      .prepare(
        `SELECT id, event_type, ip_address, country, user_agent, details, created_at
         FROM security_logs
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 50`,
      )
      .bind(ctx.user.id);

    const rows = stmt.all ? (await stmt.all<Record<string, unknown>>()).results || [] : [];
    const logs = rows.map((r) => ({
      id: String(r.id || ''),
      eventType: String(r.event_type || ''),
      ipAddress: String(r.ip_address || 'Unknown'),
      country: String(r.country || 'Unknown'),
      device: String(r.user_agent || ''),
      details: String(r.details || ''),
      createdAt: String(r.created_at || ''),
    }));

    return jsonResponse({ logs });
  } catch {
    return jsonResponse({ error: 'Unable to load security logs.' }, 500);
  }
}

export async function handleGetUserInvoices(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }

  const stripeSecret = getEnvValue(env, 'STRIPE_SECRET_KEY');
  const customerId = ctx.subscription?.stripe_customer_id;
  if (!stripeSecret || !customerId) {
    return jsonResponse({ invoices: [], billingConfigured: Boolean(stripeSecret) });
  }

  try {
    const res = await fetch(
      `https://api.stripe.com/v1/invoices?customer=${encodeURIComponent(customerId)}&limit=20`,
      { headers: { Authorization: `Bearer ${stripeSecret}` } },
    );
    if (!res.ok) {
      return jsonResponse({ invoices: [], error: 'Unable to load invoices right now.' }, 502);
    }
    const data = (await res.json()) as {
      data?: Array<{
        id?: string;
        number?: string | null;
        created?: number;
        amount_paid?: number;
        amount_due?: number;
        currency?: string;
        status?: string;
        hosted_invoice_url?: string | null;
        invoice_pdf?: string | null;
      }>;
    };
    const invoices = (data.data || []).map((inv) => ({
      id: inv.id || '',
      number: inv.number || inv.id || '',
      createdAt: inv.created ? new Date(inv.created * 1000).toISOString() : null,
      amountPaid: typeof inv.amount_paid === 'number' ? inv.amount_paid / 100 : 0,
      amountDue: typeof inv.amount_due === 'number' ? inv.amount_due / 100 : 0,
      currency: (inv.currency || 'usd').toUpperCase(),
      status: inv.status || 'unknown',
      hostedUrl: inv.hosted_invoice_url || null,
      pdfUrl: inv.invoice_pdf || null,
    }));
    return jsonResponse({ invoices, billingConfigured: true });
  } catch {
    return jsonResponse({ invoices: [], error: 'Billing service temporarily unreachable.' }, 502);
  }
}

type AnalyticsRange = 'day' | 'week' | 'month' | 'year' | 'custom';
type AnalyticsGranularity = 'hour' | 'day' | 'month';

interface UsageRow {
  category: string;
  action_name: string;
  tokens_used?: number | null;
  status?: string | null;
  created_at: string;
}

interface AnalyticsCounters {
  total_requests: number;
  tokens_used: number;
  chat_messages: number;
  tools_run: number;
  toolskit_runs: number;
  ai_tools_runs: number;
  ai_lab_runs: number;
  voice_sessions: number;
  errors: number;
}

export type ToolsKitTelemetryCategory = 'THREAT' | 'SOC' | 'APPSEC' | 'CLOUD' | 'ENDPOINT' | 'COMPLIANCE';

const TOOLSKIT_ENDPOINT_CATEGORY: Record<string, ToolsKitTelemetryCategory> = {
  'ioc-intel': 'THREAT',
  'cve-lookup': 'THREAT',
  'breach-check': 'THREAT',
  'net-forensics': 'SOC',
  'audit-trail': 'SOC',
  'ai-analyze': 'SOC',
  'web-audit': 'APPSEC',
  'ssl-monitor': 'APPSEC',
  'email-auth': 'CLOUD',
  'dns-firewall': 'CLOUD',
  'ip-intel': 'CLOUD',
  shodan: 'ENDPOINT',
  'osv-scan': 'ENDPOINT',
};

export function parseToolsKitAction(actionName: string): {
  isToolsKit: boolean;
  category: ToolsKitTelemetryCategory | null;
  moduleId: string | null;
} {
  const raw = String(actionName || '').trim();
  if (!raw.toLowerCase().startsWith('toolskit:')) {
    return { isToolsKit: false, category: null, moduleId: null };
  }
  const rest = raw.slice('toolskit:'.length);
  const parts = rest.split(':').filter(Boolean);
  if (parts.length >= 2) {
    const maybeCat = parts[0].toUpperCase() as ToolsKitTelemetryCategory;
    const validCats: ToolsKitTelemetryCategory[] = ['THREAT', 'SOC', 'APPSEC', 'CLOUD', 'ENDPOINT', 'COMPLIANCE'];
    if (validCats.includes(maybeCat)) {
      return { isToolsKit: true, category: maybeCat, moduleId: parts[1].toLowerCase() };
    }
  }
  const slug = (parts[0] || '').toLowerCase();
  return {
    isToolsKit: true,
    category: TOOLSKIT_ENDPOINT_CATEGORY[slug] || 'THREAT',
    moduleId: slug || null,
  };
}

interface AnalyticsBucket extends AnalyticsCounters {
  key: string;
  label: string;
  fullLabel: string;
}

const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function emptyAnalyticsCounters(): AnalyticsCounters {
  return {
    total_requests: 0,
    tokens_used: 0,
    chat_messages: 0,
    tools_run: 0,
    toolskit_runs: 0,
    ai_tools_runs: 0,
    ai_lab_runs: 0,
    voice_sessions: 0,
    errors: 0,
  };
}

function parseIsoDateOnly(raw: string | null): number | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw)) return null;
  const ms = Date.parse(`${raw}T00:00:00.000Z`);
  return Number.isFinite(ms) ? ms : null;
}

function computeDeltaPct(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

function formatHourKey(d: Date): string {
  return `${d.toISOString().slice(0, 13)}:00:00.000Z`;
}

function formatDayKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

function formatMonthKey(d: Date): string {
  return d.toISOString().slice(0, 7);
}

function buildAnalyticsBuckets(
  startMs: number,
  endMs: number,
  granularity: AnalyticsGranularity,
): { buckets: AnalyticsBucket[]; indexByKey: Map<string, number> } {
  const buckets: AnalyticsBucket[] = [];
  const indexByKey = new Map<string, number>();

  if (granularity === 'hour') {
    const startDate = new Date(startMs);
    startDate.setUTCMinutes(0, 0, 0);
    let cursor = startDate.getTime();
    const limit = Math.min(endMs, cursor + 72 * 60 * 60 * 1000);
    while (cursor <= limit) {
      const d = new Date(cursor);
      const key = formatHourKey(d);
      const hh = String(d.getUTCHours()).padStart(2, '0');
      const mon = MONTH_SHORT[d.getUTCMonth()];
      const day = d.getUTCDate();
      indexByKey.set(key, buckets.length);
      buckets.push({
        key,
        label: `${hh}:00`,
        fullLabel: `${mon} ${day}, ${hh}:00 UTC`,
        ...emptyAnalyticsCounters(),
      });
      cursor += 60 * 60 * 1000;
    }
  } else if (granularity === 'month') {
    const startDate = new Date(startMs);
    let year = startDate.getUTCFullYear();
    let month = startDate.getUTCMonth();
    const endDate = new Date(endMs);
    const endYear = endDate.getUTCFullYear();
    const endMonth = endDate.getUTCMonth();
    let guard = 0;
    while ((year < endYear || (year === endYear && month <= endMonth)) && guard < 24) {
      const d = new Date(Date.UTC(year, month, 1));
      const key = formatMonthKey(d);
      const mon = MONTH_SHORT[month];
      const shortYear = String(year).slice(-2);
      indexByKey.set(key, buckets.length);
      buckets.push({
        key,
        label: `${mon} '${shortYear}`,
        fullLabel: `${mon} ${year}`,
        ...emptyAnalyticsCounters(),
      });
      month++;
      if (month > 11) {
        month = 0;
        year++;
      }
      guard++;
    }
  } else {
    const startDate = new Date(startMs);
    startDate.setUTCHours(0, 0, 0, 0);
    let cursor = startDate.getTime();
    const endDate = new Date(endMs);
    endDate.setUTCHours(23, 59, 59, 999);
    const limit = Math.min(endDate.getTime(), cursor + 120 * 24 * 60 * 60 * 1000);
    while (cursor <= limit) {
      const d = new Date(cursor);
      const key = formatDayKey(d);
      const mon = MONTH_SHORT[d.getUTCMonth()];
      const day = d.getUTCDate();
      indexByKey.set(key, buckets.length);
      buckets.push({
        key,
        label: `${mon} ${day}`,
        fullLabel: `${mon} ${day}, ${d.getUTCFullYear()}`,
        ...emptyAnalyticsCounters(),
      });
      cursor += 24 * 60 * 60 * 1000;
    }
  }

  return { buckets, indexByKey };
}

function addRowToCounters(target: AnalyticsCounters, row: UsageRow): void {
  const cat = row.category as UsageCategory;
  target.total_requests += 1;
  const tok = Number(row.tokens_used || 0);
  if (Number.isFinite(tok) && tok > 0) target.tokens_used += Math.round(tok);
  if (cat === 'chat') {
    target.chat_messages += 1;
  } else if (cat === 'tool') {
    target.tools_run += 1;
    const tk = parseToolsKitAction(row.action_name);
    if (tk.isToolsKit) target.toolskit_runs += 1;
    else target.ai_tools_runs += 1;
  } else if (cat === 'lab') {
    target.ai_lab_runs += 1;
  } else if (cat === 'voice') {
    target.voice_sessions += 1;
  }
  if (row.status === 'error') target.errors += 1;
}

export async function handleDeleteUserAccount(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
  isHttps: boolean,
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first to delete your account.' }, 401);
  }
  const confirmation = typeof body.confirmation === 'string' ? body.confirmation.trim().toUpperCase() : '';
  if (confirmation !== 'DELETE') {
    return jsonResponse({ error: 'Please type DELETE to confirm permanent account deletion.' }, 400);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const userId = ctx.user.id;
    const cleanupTables = [
      'DELETE FROM sessions WHERE user_id = ?',
      'DELETE FROM password_resets WHERE user_id = ?',
      'DELETE FROM user_memory WHERE user_id = ?',
      'DELETE FROM user_2fa WHERE user_id = ?',
      'DELETE FROM usage_logs WHERE user_id = ?',
      'DELETE FROM security_logs WHERE user_id = ?',
      'DELETE FROM subscriptions WHERE user_id = ?',
    ];
    for (const sql of cleanupTables) {
      try {
        await db.prepare(sql).bind(userId).run();
      } catch {
        // Ignore if table not initialized
      }
    }
    await db.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();

    const headers = new Headers({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    });
    headers.append(
      'Set-Cookie',
      `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${isHttps ? '; Secure' : ''}`,
    );
    return new Response(
      JSON.stringify({ success: true, message: 'Your account and associated data have been permanently deleted.' }),
      { status: 200, headers },
    );
  } catch {
    return jsonResponse({ error: 'Unable to delete account right now. Please email support@mymickey.ai.' }, 500);
  }
}

export async function handleGetUserUsage(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const url = new URL(request.url);
    const rawRange = (url.searchParams.get('range') || 'week').toLowerCase();
    const fromParam = url.searchParams.get('from');
    const toParam = url.searchParams.get('to');

    const nowMs = Date.now();
    const nowDate = new Date(nowMs);
    let range: AnalyticsRange =
      rawRange === 'day' || rawRange === 'week' || rawRange === 'month' || rawRange === 'year'
        ? rawRange
        : 'week';
    let granularity: AnalyticsGranularity = 'day';
    let startMs = nowMs - 6 * 24 * 60 * 60 * 1000;
    let endMs = nowMs;

    const parsedFrom = parseIsoDateOnly(fromParam);
    const parsedTo = parseIsoDateOnly(toParam);

    if (parsedFrom !== null && parsedTo !== null && parsedFrom <= parsedTo) {
      range = 'custom';
      const maxSpanMs = 366 * 24 * 60 * 60 * 1000;
      startMs = parsedFrom;
      endMs = Math.min(parsedTo + (24 * 60 * 60 * 1000 - 1), startMs + maxSpanMs);
      const spanDays = Math.max(1, Math.ceil((endMs - startMs) / (24 * 60 * 60 * 1000)));
      if (spanDays <= 2) granularity = 'hour';
      else if (spanDays <= 92) granularity = 'day';
      else granularity = 'month';
    } else if (range === 'day') {
      granularity = 'hour';
      const endHour = new Date(nowMs);
      endHour.setUTCMinutes(59, 59, 999);
      endMs = endHour.getTime();
      const startHour = new Date(endHour.getTime() - 23 * 60 * 60 * 1000);
      startHour.setUTCMinutes(0, 0, 0);
      startMs = startHour.getTime();
    } else if (range === 'week') {
      granularity = 'day';
      const endDay = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate(), 23, 59, 59, 999));
      endMs = endDay.getTime();
      startMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate() - 6, 0, 0, 0, 0);
    } else if (range === 'month') {
      granularity = 'day';
      const endDay = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate(), 23, 59, 59, 999));
      endMs = endDay.getTime();
      startMs = Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth(), nowDate.getUTCDate() - 29, 0, 0, 0, 0);
    } else {
      granularity = 'month';
      const startMonth = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() - 11, 1, 0, 0, 0, 0));
      startMs = startMonth.getTime();
      const endMonth = new Date(Date.UTC(nowDate.getUTCFullYear(), nowDate.getUTCMonth() + 1, 0, 23, 59, 59, 999));
      endMs = endMonth.getTime();
    }

    const spanMs = Math.max(60 * 60 * 1000, endMs - startMs);
    const prevStartMs = startMs - spanMs;
    const prevStartIso = new Date(prevStartMs).toISOString();
    const endIso = new Date(endMs).toISOString();

    // 1. Legacy summary rows (keeps existing Overview tab intact)
    let summaryRows: UsageRow[] = [];
    let windowRows: UsageRow[] = [];
    try {
      const summaryStmt = db
        .prepare(
          `SELECT category, action_name, COALESCE(tokens_used, 0) AS tokens_used, COALESCE(status, 'ok') AS status, created_at
           FROM usage_logs
           WHERE user_id = ?
           ORDER BY created_at DESC
           LIMIT 500`,
        )
        .bind(ctx.user.id);
      summaryRows = summaryStmt.all ? (await summaryStmt.all<UsageRow>()).results || [] : [];

      const windowStmt = db
        .prepare(
          `SELECT category, action_name, COALESCE(tokens_used, 0) AS tokens_used, COALESCE(status, 'ok') AS status, created_at
           FROM usage_logs
           WHERE user_id = ? AND created_at >= ? AND created_at <= ?
           ORDER BY created_at ASC
           LIMIT 20000`,
        )
        .bind(ctx.user.id, prevStartIso, endIso);
      windowRows = windowStmt.all ? (await windowStmt.all<UsageRow>()).results || [] : [];
    } catch {
      // Fallback if migration 0004 columns do not exist yet
      const fallbackStmt = db
        .prepare(
          `SELECT category, action_name, created_at
           FROM usage_logs
           WHERE user_id = ?
           ORDER BY created_at DESC
           LIMIT 500`,
        )
        .bind(ctx.user.id);
      summaryRows = fallbackStmt.all ? (await fallbackStmt.all<UsageRow>()).results || [] : [];
      windowRows = summaryRows.filter((r) => {
        const ts = Date.parse(r.created_at || '');
        return Number.isFinite(ts) && ts >= prevStartMs && ts <= endMs;
      });
    }

    const cut7 = nowMs - 7 * 24 * 60 * 60 * 1000;
    const cut30 = nowMs - 30 * 24 * 60 * 60 * 1000;

    const emptyBucket = () => ({ chat: 0, tool: 0, toolskit: 0, aiTools: 0, lab: 0, voice: 0, total: 0 });
    const totals = emptyBucket();
    const last7Days = emptyBucket();
    const last30Days = emptyBucket();

    const dayMap = new Map<string, { date: string; chat: number; tool: number; toolskit: number; aiTools: number; lab: number; voice: number; total: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      dayMap.set(d, { date: d, chat: 0, tool: 0, toolskit: 0, aiTools: 0, lab: 0, voice: 0, total: 0 });
    }

    for (const r of summaryRows) {
      const cat = r.category as UsageCategory;
      if (cat !== 'chat' && cat !== 'tool' && cat !== 'lab' && cat !== 'voice') continue;
      const isTk = cat === 'tool' && parseToolsKitAction(r.action_name).isToolsKit;
      totals[cat]++;
      if (cat === 'tool') {
        if (isTk) totals.toolskit++;
        else totals.aiTools++;
      }
      totals.total++;

      const ts = Date.parse(r.created_at || '');
      if (Number.isFinite(ts)) {
        if (ts >= cut30) {
          last30Days[cat]++;
          if (cat === 'tool') {
            if (isTk) last30Days.toolskit++;
            else last30Days.aiTools++;
          }
          last30Days.total++;
        }
        if (ts >= cut7) {
          last7Days[cat]++;
          if (cat === 'tool') {
            if (isTk) last7Days.toolskit++;
            else last7Days.aiTools++;
          }
          last7Days.total++;
          const dayKey = new Date(ts).toISOString().slice(0, 10);
          const slot = dayMap.get(dayKey);
          if (slot) {
            slot[cat]++;
            if (cat === 'tool') {
              if (isTk) slot.toolskit++;
              else slot.aiTools++;
            }
            slot.total++;
          }
        }
      }
    }

    // 2. Interactive Analytics aggregation (current vs previous period + time-series buckets + Tools Kit category breakdown)
    const currentTotals = emptyAnalyticsCounters();
    const previousTotals = emptyAnalyticsCounters();
    const { buckets, indexByKey } = buildAnalyticsBuckets(startMs, endMs, granularity);
    const tkByCategory: Record<ToolsKitTelemetryCategory, number> = {
      THREAT: 0,
      SOC: 0,
      APPSEC: 0,
      CLOUD: 0,
      ENDPOINT: 0,
      COMPLIANCE: 0,
    };
    const tkModuleCounts = new Map<string, { count: number; category: ToolsKitTelemetryCategory }>();

    for (const row of windowRows) {
      const ts = Date.parse(row.created_at || '');
      if (!Number.isFinite(ts)) continue;
      if (ts >= startMs && ts <= endMs) {
        addRowToCounters(currentTotals, row);
        if (row.category === 'tool') {
          const tk = parseToolsKitAction(row.action_name);
          if (tk.isToolsKit && tk.category) {
            tkByCategory[tk.category] += 1;
            if (tk.moduleId) {
              const prev = tkModuleCounts.get(tk.moduleId);
              tkModuleCounts.set(tk.moduleId, {
                count: (prev?.count || 0) + 1,
                category: tk.category,
              });
            }
          }
        }
        const d = new Date(ts);
        const key =
          granularity === 'hour'
            ? formatHourKey(d)
            : granularity === 'month'
              ? formatMonthKey(d)
              : formatDayKey(d);
        const idx = indexByKey.get(key);
        if (idx !== undefined) {
          addRowToCounters(buckets[idx], row);
        }
      } else if (ts >= prevStartMs && ts < startMs) {
        addRowToCounters(previousTotals, row);
      }
    }

    let topTool: { id: string; category: ToolsKitTelemetryCategory; count: number } | null = null;
    for (const [id, info] of tkModuleCounts.entries()) {
      if (!topTool || info.count > topTool.count) {
        topTool = { id, category: info.category, count: info.count };
      }
    }

    const metrics = {
      total_requests: {
        current: currentTotals.total_requests,
        previous: previousTotals.total_requests,
        deltaPct: computeDeltaPct(currentTotals.total_requests, previousTotals.total_requests),
      },
      chat_messages: {
        current: currentTotals.chat_messages,
        previous: previousTotals.chat_messages,
        deltaPct: computeDeltaPct(currentTotals.chat_messages, previousTotals.chat_messages),
      },
      tokens_used: {
        current: currentTotals.tokens_used,
        previous: previousTotals.tokens_used,
        deltaPct: computeDeltaPct(currentTotals.tokens_used, previousTotals.tokens_used),
      },
      tools_run: {
        current: currentTotals.tools_run,
        previous: previousTotals.tools_run,
        deltaPct: computeDeltaPct(currentTotals.tools_run, previousTotals.tools_run),
      },
      toolskit_runs: {
        current: currentTotals.toolskit_runs,
        previous: previousTotals.toolskit_runs,
        deltaPct: computeDeltaPct(currentTotals.toolskit_runs, previousTotals.toolskit_runs),
      },
      ai_tools_runs: {
        current: currentTotals.ai_tools_runs,
        previous: previousTotals.ai_tools_runs,
        deltaPct: computeDeltaPct(currentTotals.ai_tools_runs, previousTotals.ai_tools_runs),
      },
      ai_lab_runs: {
        current: currentTotals.ai_lab_runs,
        previous: previousTotals.ai_lab_runs,
        deltaPct: computeDeltaPct(currentTotals.ai_lab_runs, previousTotals.ai_lab_runs),
      },
      voice_sessions: {
        current: currentTotals.voice_sessions,
        previous: previousTotals.voice_sessions,
        deltaPct: computeDeltaPct(currentTotals.voice_sessions, previousTotals.voice_sessions),
      },
      errors: {
        current: currentTotals.errors,
        previous: previousTotals.errors,
        deltaPct: computeDeltaPct(currentTotals.errors, previousTotals.errors),
      },
    };

    return jsonResponse({
      totals,
      last7Days,
      last30Days,
      dailySeries: Array.from(dayMap.values()),
      recent: summaryRows.slice(0, 15).map((r) => ({
        category: r.category,
        actionName: r.action_name,
        createdAt: r.created_at,
      })),
      analytics: {
        range,
        granularity,
        from: new Date(startMs).toISOString().slice(0, 10),
        to: new Date(endMs).toISOString().slice(0, 10),
        updatedAt: new Date(nowMs).toISOString(),
        totals: currentTotals,
        previousTotals,
        metrics,
        toolsKitBreakdown: {
          total: currentTotals.toolskit_runs,
          uniqueModules: tkModuleCounts.size,
          totalCatalogModules: 50,
          byCategory: tkByCategory,
          topTool,
        },
        series: buckets,
      },
    });
  } catch {
    return jsonResponse({ error: 'Unable to load usage analytics.' }, 500);
  }
}
