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
    await db
      .prepare('INSERT INTO usage_logs (id, user_id, category, action_name, created_at) VALUES (?, ?, ?, ?, ?)')
      .bind(crypto.randomUUID(), sess.user_id, category, actionName.slice(0, 100), now)
      .run();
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
        ? parsed.next
        : '/dashboard';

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

export async function handleGetUserUsage(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse({ error: 'Please sign in first.' }, 401);
  }
  const db = getExtendedDb(env);
  if (!db) return jsonResponse({ error: 'Account service unavailable.' }, 503);

  try {
    const stmt = db
      .prepare(
        `SELECT category, action_name, created_at
         FROM usage_logs
         WHERE user_id = ?
         ORDER BY created_at DESC
         LIMIT 500`,
      )
      .bind(ctx.user.id);

    const rows = stmt.all ? (await stmt.all<{ category: string; action_name: string; created_at: string }>()).results || [] : [];

    const nowMs = Date.now();
    const cut7 = nowMs - 7 * 24 * 60 * 60 * 1000;
    const cut30 = nowMs - 30 * 24 * 60 * 60 * 1000;

    const emptyBucket = () => ({ chat: 0, tool: 0, lab: 0, voice: 0, total: 0 });
    const totals = emptyBucket();
    const last7Days = emptyBucket();
    const last30Days = emptyBucket();

    const dayMap = new Map<string, { date: string; chat: number; tool: number; lab: number; voice: number; total: number }>();
    for (let i = 6; i >= 0; i--) {
      const d = new Date(nowMs - i * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
      dayMap.set(d, { date: d, chat: 0, tool: 0, lab: 0, voice: 0, total: 0 });
    }

    for (const r of rows) {
      const cat = r.category as UsageCategory;
      if (cat !== 'chat' && cat !== 'tool' && cat !== 'lab' && cat !== 'voice') continue;
      totals[cat]++;
      totals.total++;

      const ts = Date.parse(r.created_at || '');
      if (Number.isFinite(ts)) {
        if (ts >= cut30) {
          last30Days[cat]++;
          last30Days.total++;
        }
        if (ts >= cut7) {
          last7Days[cat]++;
          last7Days.total++;
          const dayKey = new Date(ts).toISOString().slice(0, 10);
          const slot = dayMap.get(dayKey);
          if (slot) {
            slot[cat]++;
            slot.total++;
          }
        }
      }
    }

    return jsonResponse({
      totals,
      last7Days,
      last30Days,
      dailySeries: Array.from(dayMap.values()),
      recent: rows.slice(0, 15).map((r) => ({
        category: r.category,
        actionName: r.action_name,
        createdAt: r.created_at,
      })),
    });
  } catch {
    return jsonResponse({ error: 'Unable to load usage analytics.' }, 500);
  }
}
