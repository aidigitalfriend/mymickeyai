/**
 * Production Cloudflare D1 Event Analytics, Visitor Sessions & Persistent Chat Storage
 * Covers:
 *  - POST /api/analytics/session
 *  - POST /api/analytics/track (batched via sendBeacon / keepalive)
 *  - GET  /api/admin/analytics/summary (admin-protected)
 *  - D1-backed /api/conversations/* & /api/sessions/* persistence
 */
import {
  getAuthenticatedUserWithSubscription,
  getD1Database,
  type EnvMap,
} from './auth-billing';
import type { D1ExtendedDatabase } from './security-2fa';

const TEXT_ENCODER = new TextEncoder();
export const VISITOR_COOKIE_NAME = 'mymickey_visitor';

export interface AnalyticsCfProps {
  country?: string;
  city?: string;
  region?: string;
}

function getDb(env: EnvMap): D1ExtendedDatabase | null {
  return getD1Database(env) as D1ExtendedDatabase | null;
}

function getEnvValue(env: EnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

function jsonResp(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(extraHeaders || {}),
    },
  });
}

function readCookie(request: Request, name: string): string | null {
  const header = request.headers.get('cookie') || '';
  if (!header) return null;
  for (const part of header.split(';')) {
    const trimmed = part.trim();
    if (trimmed.startsWith(`${name}=`)) {
      try {
        return decodeURIComponent(trimmed.slice(name.length + 1));
      } catch {
        return trimmed.slice(name.length + 1);
      }
    }
  }
  return null;
}

async function sha256Hex(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', TEXT_ENCODER.encode(value));
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function cleanStr(val: unknown, maxLen = 200): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed ? trimmed.slice(0, maxLen) : null;
}

function cleanId(val: unknown, maxLen = 80): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  if (!trimmed || trimmed.length > maxLen) return null;
  if (!/^[a-zA-Z0-9._:-]+$/.test(trimmed)) return null;
  return trimmed;
}

function parseUserAgent(uaRaw: string): { deviceType: string; browser: string; os: string } {
  const ua = uaRaw || '';
  const deviceType = /iPad|Tablet/i.test(ua)
    ? 'tablet'
    : /Mobile|Android|iPhone|iPod/i.test(ua)
      ? 'mobile'
      : 'desktop';
  const browser = /Edg\//i.test(ua)
    ? 'Edge'
    : /OPR\/|Opera/i.test(ua)
      ? 'Opera'
      : /Firefox\//i.test(ua)
        ? 'Firefox'
        : /Chrome\//i.test(ua)
          ? 'Chrome'
          : /Safari\//i.test(ua)
            ? 'Safari'
            : 'Other';
  const os = /Windows NT/i.test(ua)
    ? 'Windows'
    : /Android/i.test(ua)
      ? 'Android'
      : /iPhone|iPad|iPod/i.test(ua)
        ? 'iOS'
        : /Mac OS X/i.test(ua)
          ? 'macOS'
          : /Linux/i.test(ua)
            ? 'Linux'
            : 'Other';
  return { deviceType, browser, os };
}

export async function extractRequestVisitorContext(
  request: Request,
  env: EnvMap,
  cf?: AnalyticsCfProps,
): Promise<{
  ipHash: string;
  country: string;
  city: string;
  deviceType: string;
  browser: string;
  os: string;
  cookieVisitorId: string | null;
}> {
  const rawIp =
    request.headers.get('cf-connecting-ip')?.trim() ||
    request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
    'unknown';
  const salt = getEnvValue(env, 'CLOUDFLARE_ACCOUNT_ID') || 'mymickey-ai-privacy-salt';
  const ipHash = rawIp !== 'unknown' ? (await sha256Hex(`${salt}:${rawIp}`)).slice(0, 32) : 'unknown';
  const country = (cf?.country || request.headers.get('cf-ipcountry') || 'Unknown').slice(0, 16);
  const city = (cf?.city || 'Unknown').slice(0, 80);
  const ua = request.headers.get('user-agent') || '';
  const { deviceType, browser, os } = parseUserAgent(ua);
  const cookieVisitorId =
    cleanId(request.headers.get('x-visitor-id')) ||
    cleanId(readCookie(request, VISITOR_COOKIE_NAME));
  return { ipHash, country, city, deviceType, browser, os, cookieVisitorId };
}

async function parseFlexibleJsonBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const raw = await request.text();
    if (!raw || raw.length > 512 * 1024) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : {};
  } catch {
    return {};
  }
}

async function ensureVisitorAndSession(
  db: D1ExtendedDatabase,
  opts: {
    visitorId: string;
    sessionId?: string | null;
    userId?: string | null;
    ipHash: string;
    country: string;
    city: string;
    deviceType: string;
    browser: string;
    os: string;
    referrer?: string | null;
    utmSource?: string | null;
    utmMedium?: string | null;
    utmCampaign?: string | null;
    entryPage?: string | null;
    exitPage?: string | null;
    durationMs?: number;
    ended?: boolean;
    now: string;
  },
): Promise<void> {
  await db
    .prepare(
      `INSERT INTO visitors (id, first_seen_at, last_seen_at, ip_hash, country, city, device_type, browser, os, referrer, utm_source, utm_medium, utm_campaign)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT(id) DO UPDATE SET
         last_seen_at = excluded.last_seen_at,
         ip_hash = COALESCE(excluded.ip_hash, visitors.ip_hash),
         country = COALESCE(excluded.country, visitors.country),
         city = COALESCE(excluded.city, visitors.city),
         device_type = COALESCE(excluded.device_type, visitors.device_type),
         browser = COALESCE(excluded.browser, visitors.browser),
         os = COALESCE(excluded.os, visitors.os),
         utm_source = COALESCE(visitors.utm_source, excluded.utm_source),
         utm_medium = COALESCE(visitors.utm_medium, excluded.utm_medium),
         utm_campaign = COALESCE(visitors.utm_campaign, excluded.utm_campaign)`,
    )
    .bind(
      opts.visitorId,
      opts.now,
      opts.now,
      opts.ipHash,
      opts.country,
      opts.city,
      opts.deviceType,
      opts.browser,
      opts.os,
      opts.referrer || null,
      opts.utmSource || null,
      opts.utmMedium || null,
      opts.utmCampaign || null,
    )
    .run();

  if (opts.sessionId) {
    const safeDur = Math.max(0, Math.min(86_400_000, Math.round(Number(opts.durationMs || 0))));
    await db
      .prepare(
        `INSERT INTO visitor_sessions (id, visitor_id, user_id, started_at, last_active_at, ended_at, entry_page, exit_page, duration_ms)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           user_id = COALESCE(excluded.user_id, visitor_sessions.user_id),
           last_active_at = excluded.last_active_at,
           ended_at = COALESCE(excluded.ended_at, visitor_sessions.ended_at),
           exit_page = COALESCE(excluded.exit_page, visitor_sessions.exit_page),
           duration_ms = MAX(visitor_sessions.duration_ms, excluded.duration_ms)`,
      )
      .bind(
        opts.sessionId,
        opts.visitorId,
        opts.userId || null,
        opts.now,
        opts.now,
        opts.ended ? opts.now : null,
        opts.entryPage || null,
        opts.exitPage || opts.entryPage || null,
        safeDur,
      )
      .run();
  }
}

export async function linkVisitorToUser(
  env: EnvMap,
  visitorId: string | null,
  userId: string,
): Promise<void> {
  if (!visitorId || !userId) return;
  const db = getDb(env);
  if (!db) return;
  try {
    await db
      .prepare('UPDATE visitor_sessions SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
    await db
      .prepare('UPDATE page_views SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
    await db
      .prepare('UPDATE events SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
    await db
      .prepare('UPDATE conversations SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
    await db
      .prepare('UPDATE messages SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
    await db
      .prepare('UPDATE attachments SET user_id = ? WHERE visitor_id = ? AND user_id IS NULL')
      .bind(userId, visitorId)
      .run();
  } catch {
    // Non-blocking
  }
}

export async function recordServerAnalyticsEvent(
  request: Request,
  env: EnvMap,
  eventType: string,
  opts?: {
    userId?: string | null;
    targetId?: string | null;
    elementName?: string | null;
    pagePath?: string | null;
    metadata?: Record<string, unknown>;
    cf?: AnalyticsCfProps;
  },
): Promise<void> {
  const db = getDb(env);
  if (!db) return;
  try {
    const now = new Date().toISOString();
    const meta = await extractRequestVisitorContext(request, env, opts?.cf);
    const visitorId = meta.cookieVisitorId || `srv-${meta.ipHash.slice(0, 16)}`;
    await ensureVisitorAndSession(db, {
      visitorId,
      userId: opts?.userId || null,
      ipHash: meta.ipHash,
      country: meta.country,
      city: meta.city,
      deviceType: meta.deviceType,
      browser: meta.browser,
      os: meta.os,
      now,
    });
    await db
      .prepare(
        `INSERT INTO events (id, session_id, visitor_id, user_id, event_type, target_id, element_name, page_path, metadata_json, created_at)
         VALUES (?, NULL, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        visitorId,
        opts?.userId || null,
        eventType.slice(0, 64),
        opts?.targetId ? opts.targetId.slice(0, 120) : null,
        opts?.elementName ? opts.elementName.slice(0, 140) : null,
        opts?.pagePath ? opts.pagePath.slice(0, 200) : null,
        JSON.stringify(opts?.metadata || {}).slice(0, 2000),
        now,
      )
      .run();
  } catch {
    // Non-blocking
  }
}

export async function recordServerPlanEvent(
  env: EnvMap,
  opts: {
    userId?: string | null;
    visitorId?: string | null;
    sessionId?: string | null;
    planId: string;
    action: string;
    amount?: number;
    currency?: string;
    provider?: string;
    metadata?: Record<string, unknown>;
  },
): Promise<void> {
  const db = getDb(env);
  if (!db) return;
  try {
    const now = new Date().toISOString();
    await db
      .prepare(
        `INSERT INTO plan_events (id, user_id, visitor_id, session_id, plan_id, action, amount, currency, provider, metadata_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        opts.userId || null,
        opts.visitorId || null,
        opts.sessionId || null,
        (opts.planId || 'unknown').slice(0, 64),
        opts.action.slice(0, 48),
        Number.isFinite(Number(opts.amount)) ? Number(opts.amount) : 0,
        (opts.currency || 'USD').toUpperCase().slice(0, 8),
        (opts.provider || 'stripe').slice(0, 32),
        JSON.stringify(opts.metadata || {}).slice(0, 2000),
        now,
      )
      .run();
  } catch {
    // Non-blocking
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. POST /api/analytics/session
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAnalyticsSession(
  request: Request,
  env: EnvMap,
  cf?: AnalyticsCfProps,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ ok: false, error: 'Database unavailable' }, 503);

  const body = await parseFlexibleJsonBody(request);
  const meta = await extractRequestVisitorContext(request, env, cf);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  const userId = auth.authenticated && auth.user ? auth.user.id : null;

  const visitorId = cleanId(body.visitorId) || meta.cookieVisitorId || `v-${crypto.randomUUID()}`;
  const sessionId = cleanId(body.sessionId) || `vs-${crypto.randomUUID()}`;
  const now = new Date().toISOString();

  try {
    await ensureVisitorAndSession(db, {
      visitorId,
      sessionId,
      userId,
      ipHash: meta.ipHash,
      country: meta.country,
      city: meta.city,
      deviceType: meta.deviceType,
      browser: meta.browser,
      os: meta.os,
      referrer: cleanStr(body.referrer, 300),
      utmSource: cleanStr(body.utmSource, 120),
      utmMedium: cleanStr(body.utmMedium, 120),
      utmCampaign: cleanStr(body.utmCampaign, 120),
      entryPage: cleanStr(body.entryPage, 200),
      exitPage: cleanStr(body.exitPage, 200),
      durationMs: Number(body.durationMs || 0),
      ended: Boolean(body.ended),
      now,
    });

    if (userId) {
      await linkVisitorToUser(env, visitorId, userId);
    }

    return jsonResp({ ok: true, visitorId, sessionId, linkedUserId: userId });
  } catch (err) {
    console.error('[analytics:session] failed', err);
    return jsonResp({ ok: false, error: 'Unable to persist analytics session.' }, 500);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 2. POST /api/analytics/track (Batched Page Views, Events & Plan Funnel)
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAnalyticsTrack(
  request: Request,
  env: EnvMap,
  cf?: AnalyticsCfProps,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ ok: false, error: 'Database unavailable' }, 503);

  const body = await parseFlexibleJsonBody(request);
  const meta = await extractRequestVisitorContext(request, env, cf);
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  const userId = auth.authenticated && auth.user ? auth.user.id : null;

  const visitorId = cleanId(body.visitorId) || meta.cookieVisitorId || `v-${crypto.randomUUID()}`;
  const sessionId = cleanId(body.sessionId) || `vs-${crypto.randomUUID()}`;
  // Accept both unified `items` array and grouped `{ pageViews, events, planEvents }` batches
  const normalizedItems: Array<Record<string, unknown>> = [];
  if (Array.isArray(body.items)) {
    for (const entry of body.items) {
      if (entry && typeof entry === 'object') normalizedItems.push(entry as Record<string, unknown>);
    }
  }
  if (Array.isArray(body.pageViews)) {
    for (const pv of body.pageViews) {
      if (pv && typeof pv === 'object') normalizedItems.push({ ...(pv as Record<string, unknown>), kind: 'page_view' });
    }
  }
  if (Array.isArray(body.events)) {
    for (const ev of body.events) {
      if (ev && typeof ev === 'object') normalizedItems.push({ ...(ev as Record<string, unknown>), kind: 'event' });
    }
  }
  if (Array.isArray(body.planEvents)) {
    for (const pe of body.planEvents) {
      if (pe && typeof pe === 'object') normalizedItems.push({ ...(pe as Record<string, unknown>), kind: 'plan_event' });
    }
  }
  const items = normalizedItems.slice(0, 80);
  const now = new Date().toISOString();

  try {
    await ensureVisitorAndSession(db, {
      visitorId,
      sessionId,
      userId,
      ipHash: meta.ipHash,
      country: meta.country,
      city: meta.city,
      deviceType: meta.deviceType,
      browser: meta.browser,
      os: meta.os,
      referrer: cleanStr(body.referrer, 300),
      utmSource: cleanStr(body.utmSource, 120),
      utmMedium: cleanStr(body.utmMedium, 120),
      utmCampaign: cleanStr(body.utmCampaign, 120),
      entryPage: cleanStr(body.entryPage, 200),
      exitPage: cleanStr(body.exitPage, 200),
      durationMs: Number(body.durationMs || 0),
      ended: Boolean(body.ended),
      now,
    });

    let pageViewsRecorded = 0;
    let eventsRecorded = 0;
    let planEventsRecorded = 0;

    for (const item of items) {
      if (!item || typeof item !== 'object') continue;
      const kind = String(item.kind || 'event');
      const itemTime = cleanStr(item.timestamp ?? item.createdAt, 40) || now;

      if (kind === 'page_view') {
        const pvId = cleanId(item.id) || `pv-${crypto.randomUUID()}`;
        const path = cleanStr(item.path, 220) || '/';
        const title = cleanStr(item.pageTitle, 180);
        const ref = cleanStr(item.referrer, 300);
        const timeSpentMs = Math.max(0, Math.min(86_400_000, Math.round(Number(item.timeSpentMs || 0))));
        const maxScroll = Math.max(0, Math.min(100, Math.round(Number(item.maxScrollDepthPct || 0))));
        await db
          .prepare(
            `INSERT INTO page_views (id, session_id, visitor_id, user_id, path, page_title, referrer, time_spent_ms, max_scroll_depth_pct, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO UPDATE SET
               user_id = COALESCE(excluded.user_id, page_views.user_id),
               page_title = COALESCE(excluded.page_title, page_views.page_title),
               time_spent_ms = MAX(page_views.time_spent_ms, excluded.time_spent_ms),
               max_scroll_depth_pct = MAX(page_views.max_scroll_depth_pct, excluded.max_scroll_depth_pct)`,
          )
          .bind(pvId, sessionId, visitorId, userId, path, title, ref, timeSpentMs, maxScroll, itemTime)
          .run();
        pageViewsRecorded++;
      } else if (kind === 'plan_event') {
        const action = cleanStr(item.action, 48);
        if (!action) continue;
        await db
          .prepare(
            `INSERT INTO plan_events (id, user_id, visitor_id, session_id, plan_id, action, amount, currency, provider, metadata_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            cleanId(item.id) || `pe-${crypto.randomUUID()}`,
            userId,
            visitorId,
            sessionId,
            cleanStr(item.planId, 64) || 'unknown',
            action,
            Number.isFinite(Number(item.amount)) ? Number(item.amount) : 0,
            (cleanStr(item.currency, 8) || 'USD').toUpperCase(),
            cleanStr(item.provider, 32) || 'stripe',
            JSON.stringify(item.metadata && typeof item.metadata === 'object' ? item.metadata : {}).slice(0, 2000),
            itemTime,
          )
          .run();
        planEventsRecorded++;
      } else {
        const eventType = cleanStr(item.eventType, 64);
        if (!eventType) continue;
        await db
          .prepare(
            `INSERT INTO events (id, session_id, visitor_id, user_id, event_type, target_id, element_name, page_path, metadata_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          )
          .bind(
            cleanId(item.id) || `ev-${crypto.randomUUID()}`,
            sessionId,
            visitorId,
            userId,
            eventType,
            cleanStr(item.targetId, 120),
            cleanStr(item.elementName, 160),
            cleanStr(item.pagePath, 220),
            JSON.stringify(item.metadata && typeof item.metadata === 'object' ? item.metadata : {}).slice(0, 2000),
            itemTime,
          )
          .run();
        eventsRecorded++;
      }
    }

    return jsonResp({
      ok: true,
      visitorId,
      sessionId,
      ingested: { pageViewsRecorded, eventsRecorded, planEventsRecorded },
    });
  } catch (err) {
    console.error('[analytics:track] failed', err);
    return jsonResp({ ok: false, error: 'Unable to persist analytics batch.' }, 500);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 3. GET /api/admin/analytics/summary (Protected Admin Endpoint)
// ─────────────────────────────────────────────────────────────────────────────
export async function handleAdminAnalyticsSummary(
  request: Request,
  env: EnvMap,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ error: 'Database unavailable.' }, 503);

  // Admin auth check: Bearer ADMIN_ANALYTICS_KEY OR authenticated D1 user with role = 'admin'
  const adminKey = getEnvValue(env, 'ADMIN_ANALYTICS_KEY');
  const authHeader = request.headers.get('authorization') || '';
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  let authorized = Boolean(adminKey && bearerToken && bearerToken === adminKey);

  if (!authorized) {
    const ctx = await getAuthenticatedUserWithSubscription(request, env);
    if (!ctx.authenticated || !ctx.user) {
      return jsonResp({ error: 'Admin authentication required.' }, 401);
    }
    if (ctx.user.role !== 'admin') {
      return jsonResp({ error: 'Admin privileges required.' }, 403);
    }
    authorized = true;
  }

  if (!authorized) {
    return jsonResp({ error: 'Unauthorized.' }, 401);
  }

  try {
    const url = new URL(request.url);
    const days = Math.max(1, Math.min(365, Math.round(Number(url.searchParams.get('days') || 30))));
    const sinceIso = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

    const [
      visitorsAgg,
      returningAgg,
      usersAgg,
      sessionsAgg,
      topPagesRes,
      topClicksRes,
      topToolsRes,
      topLabRes,
      funnelRes,
      activeSubsAgg,
      authByDayRes,
      chatTotalsAgg,
      topCountriesRes,
    ] = await Promise.all([
      db.prepare('SELECT COUNT(*) AS total FROM visitors').first<{ total: number }>(),
      db
        .prepare(
          `SELECT COUNT(*) AS returning_count
           FROM (
             SELECT visitor_id
             FROM visitor_sessions
             GROUP BY visitor_id
             HAVING COUNT(*) > 1
           )`,
        )
        .first<{ returning_count: number }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS total_users,
             SUM(CASE WHEN last_login_at >= ? THEN 1 ELSE 0 END) AS active_logged_in_users
           FROM users`,
        )
        .bind(sinceIso)
        .first<{ total_users: number; active_logged_in_users: number }>(),
      db
        .prepare(
          `SELECT
             COUNT(*) AS total_sessions,
             ROUND(AVG(duration_ms)) AS avg_duration_ms
           FROM visitor_sessions
           WHERE started_at >= ?`,
        )
        .bind(sinceIso)
        .first<{ total_sessions: number; avg_duration_ms: number }>(),
      db
        .prepare(
          `SELECT
             path,
             COUNT(*) AS views,
             COUNT(DISTINCT visitor_id) AS unique_visitors,
             ROUND(AVG(time_spent_ms)) AS avg_time_spent_ms,
             ROUND(AVG(max_scroll_depth_pct)) AS avg_scroll_depth_pct
           FROM page_views
           WHERE created_at >= ?
           GROUP BY path
           ORDER BY views DESC
           LIMIT 25`,
        )
        .bind(sinceIso)
        .all!<{
          path: string;
          views: number;
          unique_visitors: number;
          avg_time_spent_ms: number;
          avg_scroll_depth_pct: number;
        }>(),
      db
        .prepare(
          `SELECT
             COALESCE(target_id, element_name, 'unknown') AS target,
             element_name,
             page_path,
             COUNT(*) AS clicks
           FROM events
           WHERE event_type = 'click' AND created_at >= ?
           GROUP BY COALESCE(target_id, element_name, 'unknown'), element_name, page_path
           ORDER BY clicks DESC
           LIMIT 25`,
        )
        .bind(sinceIso)
        .all!<{ target: string; element_name: string | null; page_path: string | null; clicks: number }>(),
      db
        .prepare(
          `SELECT
             COALESCE(target_id, element_name, 'unknown') AS tool_id,
             SUM(CASE WHEN event_type = 'tool_open' THEN 1 ELSE 0 END) AS opens,
             SUM(CASE WHEN event_type = 'tool_run' THEN 1 ELSE 0 END) AS runs
           FROM events
           WHERE event_type IN ('tool_open', 'tool_run') AND created_at >= ?
           GROUP BY COALESCE(target_id, element_name, 'unknown')
           ORDER BY (opens + runs) DESC
           LIMIT 20`,
        )
        .bind(sinceIso)
        .all!<{ tool_id: string; opens: number; runs: number }>(),
      db
        .prepare(
          `SELECT
             COALESCE(target_id, element_name, 'unknown') AS lab_id,
             SUM(CASE WHEN event_type = 'lab_open' THEN 1 ELSE 0 END) AS opens,
             SUM(CASE WHEN event_type = 'lab_run' THEN 1 ELSE 0 END) AS runs
           FROM events
           WHERE event_type IN ('lab_open', 'lab_run') AND created_at >= ?
           GROUP BY COALESCE(target_id, element_name, 'unknown')
           ORDER BY (opens + runs) DESC
           LIMIT 15`,
        )
        .bind(sinceIso)
        .all!<{ lab_id: string; opens: number; runs: number }>(),
      db
        .prepare(
          `SELECT action, COUNT(*) AS count, COUNT(DISTINCT COALESCE(user_id, visitor_id)) AS unique_actors
           FROM plan_events
           WHERE created_at >= ?
           GROUP BY action`,
        )
        .bind(sinceIso)
        .all!<{ action: string; count: number; unique_actors: number }>(),
      db
        .prepare(`SELECT COUNT(*) AS active_subscriptions FROM subscriptions WHERE status IN ('active', 'trialing')`)
        .first<{ active_subscriptions: number }>(),
      db
        .prepare(
          `SELECT
             substr(created_at, 1, 10) AS day,
             SUM(CASE WHEN event_type = 'signup' THEN 1 ELSE 0 END) AS signups,
             SUM(CASE WHEN event_type = 'login_success' THEN 1 ELSE 0 END) AS logins
           FROM events
           WHERE event_type IN ('signup', 'login_success') AND created_at >= ?
           GROUP BY substr(created_at, 1, 10)
           ORDER BY day ASC`,
        )
        .bind(sinceIso)
        .all!<{ day: string; signups: number; logins: number }>(),
      db
        .prepare(
          `SELECT
             (SELECT COUNT(*) FROM conversations) AS conversations,
             (SELECT COUNT(*) FROM messages) AS messages,
             (SELECT COUNT(*) FROM attachments) AS attachments`,
        )
        .first<{ conversations: number; messages: number; attachments: number }>(),
      db
        .prepare(
          `SELECT COALESCE(country, 'Unknown') AS country, COUNT(*) AS visitors
           FROM visitors
           GROUP BY COALESCE(country, 'Unknown')
           ORDER BY visitors DESC
           LIMIT 12`,
        )
        .all!<{ country: string; visitors: number }>(),
    ]);

    const funnelMap: Record<string, { count: number; uniqueActors: number }> = {};
    for (const row of funnelRes.results || []) {
      funnelMap[row.action] = { count: Number(row.count || 0), uniqueActors: Number(row.unique_actors || 0) };
    }

    const totalVisitors = Number(visitorsAgg?.total || 0);
    const returningVisitors = Number(returningAgg?.returning_count || 0);

    return jsonResp({
      windowDays: days,
      generatedAt: new Date().toISOString(),
      audience: {
        totalVisitors,
        returningVisitors,
        newVisitors: Math.max(0, totalVisitors - returningVisitors),
        totalUsers: Number(usersAgg?.total_users || 0),
        activeLoggedInUsers: Number(usersAgg?.active_logged_in_users || 0),
        totalSessions: Number(sessionsAgg?.total_sessions || 0),
        avgSessionDurationMs: Number(sessionsAgg?.avg_duration_ms || 0),
      },
      topPages: topPagesRes.results || [],
      mostClicked: topClicksRes.results || [],
      mostUsedTools: topToolsRes.results || [],
      mostUsedLab: topLabRes.results || [],
      pricingFunnel: {
        viewedPricing: funnelMap.viewed_pricing?.count || 0,
        selectedPlan: funnelMap.selected_plan?.count || 0,
        checkoutStarted: funnelMap.checkout_started?.count || 0,
        activated: funnelMap.activated?.count || 0,
        upgraded: funnelMap.upgraded?.count || 0,
        cancelled: funnelMap.cancelled?.count || 0,
        activeSubscriptions: Number(activeSubsAgg?.active_subscriptions || 0),
      },
      authByDay: authByDayRes.results || [],
      chatPersistence: {
        conversations: Number(chatTotalsAgg?.conversations || 0),
        messages: Number(chatTotalsAgg?.messages || 0),
        attachments: Number(chatTotalsAgg?.attachments || 0),
      },
      topCountries: topCountriesRes.results || [],
    });
  } catch (err) {
    console.error('[admin:analytics:summary] failed', err);
    return jsonResp({ error: 'Unable to load admin analytics summary.' }, 500);
  }
}

// ─────────────────────────────────────────────────────────────────────────────
// 4. Persistent D1 Conversations, Messages & Attachments (/api/conversations/*)
// ─────────────────────────────────────────────────────────────────────────────
async function resolveChatOwner(
  request: Request,
  env: EnvMap,
): Promise<{ userId: string | null; visitorId: string | null }> {
  const auth = await getAuthenticatedUserWithSubscription(request, env);
  const userId = auth.authenticated && auth.user ? auth.user.id : null;
  const visitorId =
    cleanId(request.headers.get('x-visitor-id')) ||
    cleanId(readCookie(request, VISITOR_COOKIE_NAME));
  return { userId, visitorId };
}

export async function handleListConversations(request: Request, env: EnvMap): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, conversations: [], error: 'Database unavailable.' }, 503);

  const { userId, visitorId } = await resolveChatOwner(request, env);
  if (!userId && !visitorId) {
    return jsonResp({ success: true, conversations: [], sessions: [], activeSessionId: null });
  }

  const url = new URL(request.url);
  const agentId = cleanStr(url.searchParams.get('agentId'), 64);
  const limit = Math.max(1, Math.min(50, Math.round(Number(url.searchParams.get('limit') || 30))));

  try {
    let convRows: Array<Record<string, any>> = [];
    if (userId) {
      const q = agentId
        ? db
            .prepare(
              `SELECT * FROM conversations WHERE (user_id = ? OR (? IS NOT NULL AND visitor_id = ? AND user_id IS NULL)) AND agent_id = ? ORDER BY updated_at DESC LIMIT ?`,
            )
            .bind(userId, visitorId, visitorId, agentId, limit)
        : db
            .prepare(
              `SELECT * FROM conversations WHERE (user_id = ? OR (? IS NOT NULL AND visitor_id = ? AND user_id IS NULL)) ORDER BY updated_at DESC LIMIT ?`,
            )
            .bind(userId, visitorId, visitorId, limit);
      convRows = (await q.all!<Record<string, any>>()).results || [];
    } else if (visitorId) {
      const q = agentId
        ? db
            .prepare(
              `SELECT * FROM conversations WHERE visitor_id = ? AND user_id IS NULL AND agent_id = ? ORDER BY updated_at DESC LIMIT ?`,
            )
            .bind(visitorId, agentId, limit)
        : db
            .prepare(
              `SELECT * FROM conversations WHERE visitor_id = ? AND user_id IS NULL ORDER BY updated_at DESC LIMIT ?`,
            )
            .bind(visitorId, limit);
      convRows = (await q.all!<Record<string, any>>()).results || [];
    }

    const sessions: Array<Record<string, unknown>> = [];
    let activeSessionId: string | null = null;

    for (const conv of convRows) {
      const convId = String(conv.id);
      if (conv.is_active) activeSessionId = convId;

      const msgRows =
        (
          await db
            .prepare(
              `SELECT id, sender, text, mode, model, provider, tokens_used, latency_ms, metadata_json, created_at
               FROM messages
               WHERE conversation_id = ?
               ORDER BY created_at ASC
               LIMIT 250`,
            )
            .bind(convId)
            .all!<Record<string, any>>()
        ).results || [];

      const attRows =
        (
          await db
            .prepare(
              `SELECT id, message_id, kind, name, mime_type, size_bytes, storage_url, meta_json
               FROM attachments
               WHERE conversation_id = ?
               ORDER BY created_at ASC`,
            )
            .bind(convId)
            .all!<Record<string, any>>()
        ).results || [];

      const attByMsg = new Map<string, Array<Record<string, any>>>();
      for (const a of attRows) {
        const mid = String(a.message_id);
        const list = attByMsg.get(mid) || [];
        list.push(a);
        attByMsg.set(mid, list);
      }

      const messages = msgRows.map((m) => {
        let meta: Record<string, any> = {};
        try {
          meta = JSON.parse(String(m.metadata_json || '{}'));
        } catch {
          meta = {};
        }
        const linkedAtts = attByMsg.get(String(m.id)) || [];
        const fileAttachments = linkedAtts
          .filter((a) => a.kind !== 'generated_image' && a.kind !== 'generated_video')
          .map((a) => {
            let attMeta: Record<string, any> = {};
            try {
              attMeta = JSON.parse(String(a.meta_json || '{}'));
            } catch {
              attMeta = {};
            }
            return {
              name: String(a.name || 'file'),
              type: attMeta.type || (String(a.mime_type || '').startsWith('image/') ? 'image' : 'text'),
              sizeKB: Math.max(1, Math.round(Number(a.size_bytes || 0) / 1024)),
              sizeBytes: Number(a.size_bytes || 0),
              mimeType: a.mime_type || undefined,
              previewUrl: typeof a.storage_url === 'string' && a.storage_url ? a.storage_url : undefined,
              meta: attMeta.meta || undefined,
            };
          });
        const generatedMedia = linkedAtts.find((a) => a.kind === 'generated_image' || a.kind === 'generated_video');
        let media = meta.media;
        if (!media && generatedMedia && generatedMedia.storage_url) {
          media = {
            kind: generatedMedia.kind === 'generated_video' ? 'video' : 'image',
            url: String(generatedMedia.storage_url),
            alt: String(generatedMedia.name || 'Generated Image'),
          };
        }

        const createdDate = new Date(String(m.created_at || ''));
        const timestamp = !Number.isNaN(createdDate.getTime())
          ? createdDate.toLocaleTimeString()
          : '';

        return {
          id: String(m.id),
          sender: String(m.sender || 'AGENT'),
          text: String(m.text || ''),
          timestamp: meta.timestamp || timestamp,
          ...(m.mode ? { mode: m.mode } : {}),
          ...(m.provider ? { provider: m.provider } : {}),
          ...(meta.dataMode ? { dataMode: meta.dataMode } : {}),
          ...(media ? { media } : {}),
          ...(fileAttachments.length > 0 ? { attachments: fileAttachments } : {}),
          ...(Array.isArray(meta.sources) ? { sources: meta.sources } : {}),
          ...(Array.isArray(meta.toolEvents) ? { toolEvents: meta.toolEvents } : {}),
        };
      });

      let parsedSettings: Record<string, unknown> = {};
      try {
        parsedSettings = JSON.parse(String(conv.settings_json || '{}'));
      } catch {
        parsedSettings = {};
      }

      sessions.push({
        id: convId,
        name: String(conv.title || 'New Chat'),
        agentId: String(conv.agent_id || 'default'),
        active: Boolean(conv.is_active),
        settings: parsedSettings,
        messages,
        updatedAt: conv.updated_at,
      });
    }

    if (!activeSessionId && sessions.length > 0) {
      activeSessionId = String(sessions[0].id);
      sessions[0].active = true;
    }

    return jsonResp({ success: true, sessions, conversations: sessions, activeSessionId });
  } catch (err) {
    console.error('[conversations:list] failed', err);
    return jsonResp({ success: false, sessions: [], error: 'Unable to load conversations.' }, 500);
  }
}

export async function handleUpsertConversation(
  request: Request,
  env: EnvMap,
  body: Record<string, unknown>,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, error: 'Database unavailable.' }, 503);

  const { userId, visitorId } = await resolveChatOwner(request, env);
  if (!userId && !visitorId) return jsonResp({ success: false, error: 'No visitor or user identity.' }, 400);

  const id = cleanId(body.id) || cleanId(body.localId) || `conv-${crypto.randomUUID()}`;
  const title = cleanStr(body.title || body.name, 140) || 'New Chat';
  const agentId = cleanStr(body.agentId, 64) || 'default';
  const model = cleanStr(body.model, 80);
  const isActive = body.active === false ? 0 : 1;
  const settingsJson = JSON.stringify(body.settings && typeof body.settings === 'object' ? body.settings : {}).slice(0, 8000);
  const now = new Date().toISOString();

  try {
    if (isActive) {
      if (userId) {
        await db.prepare('UPDATE conversations SET is_active = 0 WHERE user_id = ?').bind(userId).run();
      } else if (visitorId) {
        await db.prepare('UPDATE conversations SET is_active = 0 WHERE visitor_id = ? AND user_id IS NULL').bind(visitorId).run();
      }
    }

    await db
      .prepare(
        `INSERT INTO conversations (id, user_id, visitor_id, title, agent_id, model, is_active, settings_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           user_id = COALESCE(excluded.user_id, conversations.user_id),
           title = excluded.title,
           model = COALESCE(excluded.model, conversations.model),
           is_active = excluded.is_active,
           settings_json = excluded.settings_json,
           updated_at = excluded.updated_at`,
      )
      .bind(id, userId, visitorId, title, agentId, model, isActive, settingsJson, now, now)
      .run();

    return jsonResp({ success: true, id, session: { id, name: title, agentId, active: Boolean(isActive) } }, 201);
  } catch (err) {
    console.error('[conversations:upsert] failed', err);
    return jsonResp({ success: false, error: 'Unable to save conversation.' }, 500);
  }
}

export async function handlePersistConversationMessage(
  request: Request,
  env: EnvMap,
  conversationId: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, error: 'Database unavailable.' }, 503);

  const convId = cleanId(conversationId);
  if (!convId) return jsonResp({ success: false, error: 'Invalid conversation ID.' }, 400);

  const { userId, visitorId } = await resolveChatOwner(request, env);
  if (!userId && !visitorId) return jsonResp({ success: false, error: 'No visitor or user identity.' }, 400);

  const msgId = cleanId(body.id) || `msg-${crypto.randomUUID()}`;
  const sender = cleanStr(body.sender, 16) || 'YOU';
  const text = typeof body.text === 'string' ? body.text.slice(0, 120_000) : '';
  const mode = cleanStr(body.mode, 32);
  const model = cleanStr(body.model, 80);
  const provider = cleanStr(body.provider, 40);
  const tokensUsed = Math.max(0, Math.round(Number(body.tokensUsed || 0)));
  const latencyMs = Math.max(0, Math.round(Number(body.latencyMs || 0)));
  const title = cleanStr(body.conversationTitle, 140) || (sender === 'YOU' && text ? text.slice(0, 60) : 'New Chat');
  const agentId = cleanStr(body.agentId, 64) || 'default';
  const now = new Date().toISOString();

  // Keep storage URLs reasonable for D1 row limits (up to 750 KB inline data URL or https URL)
  const safeStorageUrl = (raw: unknown): string | null => {
    if (typeof raw !== 'string') return null;
    const trimmed = raw.trim();
    if (!trimmed) return null;
    if (/^https?:\/\//i.test(trimmed)) return trimmed.slice(0, 2000);
    if (/^data:image\//i.test(trimmed) && trimmed.length <= 750_000) return trimmed;
    return null;
  };

  const metadataObj: Record<string, unknown> = {
    timestamp: cleanStr(body.timestamp, 32) || undefined,
    dataMode: cleanStr(body.dataMode, 32) || undefined,
    sources: Array.isArray(body.sources) ? body.sources.slice(0, 12) : undefined,
    toolEvents: Array.isArray(body.toolEvents) ? body.toolEvents.slice(0, 16) : undefined,
  };

  try {
    // Ensure parent conversation exists
    await db
      .prepare(
        `INSERT INTO conversations (id, user_id, visitor_id, title, agent_id, model, is_active, settings_json, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 1, '{}', ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           user_id = COALESCE(excluded.user_id, conversations.user_id),
           model = COALESCE(excluded.model, conversations.model),
           updated_at = excluded.updated_at`,
      )
      .bind(convId, userId, visitorId, title, agentId, model, now, now)
      .run();

    await db
      .prepare(
        `INSERT INTO messages (id, conversation_id, user_id, visitor_id, sender, text, mode, model, provider, tokens_used, latency_ms, metadata_json, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(id) DO UPDATE SET
           text = excluded.text,
           tokens_used = MAX(messages.tokens_used, excluded.tokens_used),
           latency_ms = MAX(messages.latency_ms, excluded.latency_ms),
           metadata_json = excluded.metadata_json`,
      )
      .bind(
        msgId,
        convId,
        userId,
        visitorId,
        sender,
        text,
        mode,
        model,
        provider,
        tokensUsed,
        latencyMs,
        JSON.stringify(metadataObj).slice(0, 16_000),
        now,
      )
      .run();

    // Persist any user attachments
    const rawAttachments = Array.isArray(body.attachments) ? (body.attachments as Array<Record<string, unknown>>) : [];
    for (const att of rawAttachments.slice(0, 10)) {
      const attId = cleanId(att.id) || `att-${crypto.randomUUID()}`;
      const attName = cleanStr(att.name, 180) || 'attachment';
      const attType = cleanStr(att.type, 32) || 'file';
      const attMime = cleanStr(att.mimeType, 100);
      const sizeBytes = Math.max(0, Math.round(Number(att.sizeBytes ?? Number(att.sizeKB || 0) * 1024)));
      const storageUrl = safeStorageUrl(att.storageUrl || att.previewUrl);
      await db
        .prepare(
          `INSERT INTO attachments (id, message_id, conversation_id, user_id, visitor_id, kind, name, mime_type, size_bytes, storage_url, meta_json, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO NOTHING`,
        )
        .bind(
          attId,
          msgId,
          convId,
          userId,
          visitorId,
          attType === 'image' ? 'uploaded_image' : 'uploaded_file',
          attName,
          attMime,
          sizeBytes,
          storageUrl,
          JSON.stringify({ type: attType, meta: cleanStr(att.meta, 120) || undefined }),
          now,
        )
        .run();
    }

    // Persist generated image/video media if present
    if (body.media && typeof body.media === 'object') {
      const m = body.media as Record<string, unknown>;
      const mediaUrl = safeStorageUrl(m.url);
      if (mediaUrl) {
        const mediaKind = m.kind === 'video' ? 'generated_video' : 'generated_image';
        await db
          .prepare(
            `INSERT INTO attachments (id, message_id, conversation_id, user_id, visitor_id, kind, name, mime_type, size_bytes, storage_url, meta_json, created_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(id) DO NOTHING`,
          )
          .bind(
            `med-${msgId}`,
            msgId,
            convId,
            userId,
            visitorId,
            mediaKind,
            cleanStr(m.alt, 140) || 'Generated Image',
            mediaKind === 'generated_video' ? 'video/mp4' : 'image/png',
            mediaUrl.length,
            mediaUrl,
            JSON.stringify({ prompt: cleanStr(m.prompt, 300) || undefined }),
            now,
          )
          .run();
      }
    }

    return jsonResp({ success: true, id: msgId, conversationId: convId });
  } catch (err) {
    console.error('[conversations:message] failed', err);
    return jsonResp({ success: false, error: 'Unable to persist message.' }, 500);
  }
}

export async function handleSetActiveConversation(
  request: Request,
  env: EnvMap,
  sessionId: string,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, error: 'Database unavailable.' }, 503);
  const convId = cleanId(sessionId);
  if (!convId) return jsonResp({ success: false, error: 'Invalid conversation ID.' }, 400);
  const { userId, visitorId } = await resolveChatOwner(request, env);
  try {
    if (userId) {
      await db.prepare('UPDATE conversations SET is_active = 0 WHERE user_id = ?').bind(userId).run();
      await db.prepare('UPDATE conversations SET is_active = 1 WHERE id = ? AND (user_id = ? OR visitor_id = ?)').bind(convId, userId, visitorId).run();
    } else if (visitorId) {
      await db.prepare('UPDATE conversations SET is_active = 0 WHERE visitor_id = ? AND user_id IS NULL').bind(visitorId).run();
      await db.prepare('UPDATE conversations SET is_active = 1 WHERE id = ? AND visitor_id = ?').bind(convId, visitorId).run();
    }
    return jsonResp({ success: true });
  } catch {
    return jsonResp({ success: false, error: 'Unable to update active conversation.' }, 500);
  }
}

export async function handleRenameOrDeleteConversation(
  request: Request,
  env: EnvMap,
  conversationId: string,
  method: 'PUT' | 'DELETE',
  body?: Record<string, unknown>,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, error: 'Database unavailable.' }, 503);
  const convId = cleanId(conversationId);
  if (!convId) return jsonResp({ success: false, error: 'Invalid conversation ID.' }, 400);
  const { userId, visitorId } = await resolveChatOwner(request, env);
  if (!userId && !visitorId) return jsonResp({ success: false, error: 'Unauthorized.' }, 401);

  try {
    if (method === 'DELETE') {
      if (userId) {
        await db.prepare('DELETE FROM conversations WHERE id = ? AND (user_id = ? OR visitor_id = ?)').bind(convId, userId, visitorId).run();
      } else {
        await db.prepare('DELETE FROM conversations WHERE id = ? AND visitor_id = ? AND user_id IS NULL').bind(convId, visitorId).run();
      }
      return jsonResp({ success: true });
    }
    const title = cleanStr(body?.title || body?.name, 140);
    if (title) {
      const now = new Date().toISOString();
      if (userId) {
        await db.prepare('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ? AND (user_id = ? OR visitor_id = ?)').bind(title, now, convId, userId, visitorId).run();
      } else {
        await db.prepare('UPDATE conversations SET title = ?, updated_at = ? WHERE id = ? AND visitor_id = ? AND user_id IS NULL').bind(title, now, convId, visitorId).run();
      }
    }
    return jsonResp({ success: true });
  } catch {
    return jsonResp({ success: false, error: 'Unable to update conversation.' }, 500);
  }
}

export async function handleUpdateOrDeleteMessage(
  request: Request,
  env: EnvMap,
  conversationId: string,
  messageId: string | null,
  method: 'PUT' | 'DELETE',
  body?: Record<string, unknown>,
): Promise<Response> {
  const db = getDb(env);
  if (!db) return jsonResp({ success: false, error: 'Database unavailable.' }, 503);
  const convId = cleanId(conversationId);
  if (!convId) return jsonResp({ success: false, error: 'Invalid conversation ID.' }, 400);
  const { userId, visitorId } = await resolveChatOwner(request, env);
  if (!userId && !visitorId) return jsonResp({ success: false, error: 'Unauthorized.' }, 401);

  try {
    if (method === 'DELETE' && !messageId) {
      await db.prepare('DELETE FROM messages WHERE conversation_id = ?').bind(convId).run();
      return jsonResp({ success: true });
    }
    const msgId = cleanId(messageId);
    if (!msgId) return jsonResp({ success: false, error: 'Invalid message ID.' }, 400);
    if (method === 'DELETE') {
      await db.prepare('DELETE FROM messages WHERE id = ? AND conversation_id = ?').bind(msgId, convId).run();
      return jsonResp({ success: true });
    }
    const content = typeof body?.content === 'string' ? body.content.slice(0, 120_000) : '';
    await db.prepare('UPDATE messages SET text = ? WHERE id = ? AND conversation_id = ?').bind(content, msgId, convId).run();
    return jsonResp({ success: true });
  } catch {
    return jsonResp({ success: false, error: 'Unable to update message.' }, 500);
  }
}
