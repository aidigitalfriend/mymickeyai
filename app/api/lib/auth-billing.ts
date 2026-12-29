import {
  extractRequestEmailMeta,
  sendLoginAlertEmail,
  sendWelcomeEmail,
} from '../../../lib/email';
import {
  extractRequestVisitorContext,
  linkVisitorToUser,
  recordServerAnalyticsEvent,
  recordServerPlanEvent,
} from './analytics-d1';

const TEXT_ENCODER = new TextEncoder();

export const AUTH_COOKIE_NAME = 'mymickey_auth';

export type EnvMap = Record<string, unknown>;

export interface D1PreparedStatementLike {
  bind: (...values: unknown[]) => D1PreparedStatementLike;
  first: <T = Record<string, unknown>>() => Promise<T | null>;
  run: () => Promise<{ success?: boolean }>;
}

export interface D1DatabaseLike {
  prepare: (query: string) => D1PreparedStatementLike;
}

export type SubscriptionStatus = 'active' | 'trialing' | 'past_due' | 'canceled' | 'inactive';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: string;
}

export interface SubscriptionRecord {
  id: string;
  user_id: string;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  plan_name: string;
  status: SubscriptionStatus;
  current_period_end: string | null;
  created_at: string;
  updated_at: string;
}

export interface UserSubscriptionContext {
  authenticated: boolean;
  billingConfigured: boolean;
  user: AuthenticatedUser | null;
  subscription: SubscriptionRecord | null;
  isSubscribed: boolean;
  plan_name: string;
  status: SubscriptionStatus;
  current_period_end: string | null;
  hasBillingPortal: boolean;
}

function getEnvValue(env: EnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

export function getD1Database(env: EnvMap): D1DatabaseLike | null {
  return env.DB && typeof (env.DB as D1DatabaseLike).prepare === 'function'
    ? (env.DB as D1DatabaseLike)
    : null;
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
  const parts = header.split(';');
  for (const part of parts) {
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

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function normalizeSubscriptionStatus(raw: unknown): SubscriptionStatus {
  const value = typeof raw === 'string' ? raw.trim().toLowerCase() : '';
  if (value === 'active') return 'active';
  if (value === 'trialing') return 'trialing';
  if (value === 'past_due' || value === 'unpaid') return 'past_due';
  if (value === 'canceled' || value === 'cancelled') return 'canceled';
  return 'inactive';
}

function unixSecondsToIso(val: unknown): string | null {
  const num = Number(val);
  if (!Number.isFinite(num) || num <= 0) return null;
  return new Date(num * 1000).toISOString();
}

export async function getAuthenticatedUserWithSubscription(
  request: Request,
  env: EnvMap,
): Promise<UserSubscriptionContext> {
  const hasAnyPrice = Boolean(
    getEnvValue(env, 'STRIPE_PRICE_ID_1M') ||
      getEnvValue(env, 'STRIPE_PRICE_ID_3M') ||
      getEnvValue(env, 'STRIPE_PRICE_ID_6M') ||
      getEnvValue(env, 'STRIPE_PRICE_ID_1Y') ||
      getEnvValue(env, 'STRIPE_PRICE_ID_PRO'),
  );
  const billingConfigured = Boolean(getEnvValue(env, 'STRIPE_SECRET_KEY') && hasAnyPrice);
  const empty: UserSubscriptionContext = {
    authenticated: false,
    billingConfigured,
    user: null,
    subscription: null,
    isSubscribed: false,
    plan_name: 'free',
    status: 'inactive',
    current_period_end: null,
    hasBillingPortal: false,
  };

  const db = getD1Database(env);
  if (!db) return empty;

  const rawToken = readCookie(request, AUTH_COOKIE_NAME);
  if (!rawToken || rawToken.length < 16 || rawToken.length > 256) return empty;

  try {
    const tokenHash = await sha256Hex(rawToken);
    const nowIso = new Date().toISOString();
    const row = await db
      .prepare(
        `SELECT u.id, u.email, u.name, u.role
         FROM sessions s
         INNER JOIN users u ON u.id = s.user_id
         WHERE s.token_hash = ? AND s.expires_at > ? AND s.revoked_at IS NULL
         LIMIT 1`,
      )
      .bind(tokenHash, nowIso)
      .first<AuthenticatedUser>();

    if (!row || !row.id) return empty;

    let sub: SubscriptionRecord | null = null;
    try {
      sub = await db
        .prepare(
          `SELECT id, user_id, stripe_customer_id, stripe_subscription_id, plan_name, status, current_period_end, created_at, updated_at
           FROM subscriptions
           WHERE user_id = ?
           ORDER BY
             CASE WHEN status IN ('active', 'trialing') THEN 0 ELSE 1 END,
             updated_at DESC
           LIMIT 1`,
        )
        .bind(row.id)
        .first<SubscriptionRecord>();
    } catch {
      sub = null;
    }

    const status = normalizeSubscriptionStatus(sub?.status);
    const isSubscribed = status === 'active' || status === 'trialing';
    const planName = sub?.plan_name || (isSubscribed ? 'Mickey AI Pro' : 'free');

    return {
      authenticated: true,
      billingConfigured,
      user: {
        id: row.id,
        email: row.email,
        name: row.name || row.email.split('@')[0],
        role: row.role || 'user',
      },
      subscription: sub,
      isSubscribed,
      plan_name: planName,
      status,
      current_period_end: sub?.current_period_end || null,
      hasBillingPortal: Boolean(sub?.stripe_customer_id),
    };
  } catch {
    return empty;
  }
}

export async function handleAuthLogout(
  request: Request,
  env: EnvMap,
  isHttps: boolean,
  cf?: { country?: string; region?: string; city?: string },
): Promise<Response> {
  const db = getD1Database(env);
  const rawToken = readCookie(request, AUTH_COOKIE_NAME);
  if (db && rawToken) {
    try {
      const tokenHash = await sha256Hex(rawToken);
      const now = new Date().toISOString();
      const sess = await db
        .prepare('SELECT user_id FROM sessions WHERE token_hash = ? LIMIT 1')
        .bind(tokenHash)
        .first<{ user_id: string }>();
      await db.prepare('UPDATE sessions SET revoked_at = ? WHERE token_hash = ?').bind(now, tokenHash).run();
      if (sess?.user_id) {
        const ip =
          request.headers.get('cf-connecting-ip')?.trim() ||
          request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
          'Unknown';
        const country = (cf?.country || request.headers.get('cf-ipcountry') || 'Unknown').trim();
        await db
          .prepare(
            'INSERT INTO security_logs (id, user_id, event_type, ip_address, country, user_agent, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          )
          .bind(
            crypto.randomUUID(),
            sess.user_id,
            'logout',
            ip.slice(0, 80),
            country.slice(0, 12),
            (request.headers.get('user-agent') || '').slice(0, 200),
            'Signed out from session.',
            now,
          )
          .run();
      }
    } catch {
      // Ignore cleanup failures on logout
    }
  }
  const secureFlag = isHttps ? '; Secure' : '';
  const res = jsonResponse({ success: true, message: 'Signed out cleanly.' });
  res.headers.append(
    'Set-Cookie',
    `${AUTH_COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`,
  );
  return res;
}

export async function handleUserMe(request: Request, env: EnvMap): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  let twoFactorEnabled = false;
  let backupCodesRemaining = 0;

  if (ctx.authenticated && ctx.user) {
    const db = getD1Database(env);
    if (db) {
      try {
        const row = await db
          .prepare('SELECT enabled, backup_codes_hashes FROM user_2fa WHERE user_id = ? LIMIT 1')
          .bind(ctx.user.id)
          .first<{ enabled: number; backup_codes_hashes: string }>();
        twoFactorEnabled = Number(row?.enabled) === 1;
        if (twoFactorEnabled && row?.backup_codes_hashes) {
          const arr = JSON.parse(row.backup_codes_hashes);
          if (Array.isArray(arr)) backupCodesRemaining = arr.length;
        }
      } catch {
        twoFactorEnabled = false;
      }
    }
  }

  return jsonResponse({
    authenticated: ctx.authenticated,
    billingConfigured: ctx.billingConfigured,
    user: ctx.user,
    isSubscribed: ctx.isSubscribed,
    plan_name: ctx.plan_name,
    status: ctx.status,
    current_period_end: ctx.current_period_end,
    hasBillingPortal: ctx.hasBillingPortal,
    twoFactorEnabled,
    backupCodesRemaining,
  });
}

type PlanKey = '1d' | '1m' | '3m' | '6m' | '1y';

function resolvePlanChoice(rawPlan: unknown): {
  planKey: PlanKey;
  envKey: string;
  planName: string;
} {
  const normalized = typeof rawPlan === 'string' ? rawPlan.trim().toLowerCase() : '1m';
  if (normalized === '1d' || normalized === 'daily' || normalized === 'day' || normalized === '1-day') {
    return {
      planKey: '1d',
      envKey: 'STRIPE_PRICE_ID_1D',
      planName: 'My Mickey AI — Daily ($5/day)',
    };
  }
  if (normalized === '3m' || normalized === '3-months' || normalized === 'quarterly') {
    return {
      planKey: '3m',
      envKey: 'STRIPE_PRICE_ID_3M',
      planName: 'My Mickey AI — 3 Months',
    };
  }
  if (normalized === '6m' || normalized === '6-months' || normalized === 'semiannual') {
    return {
      planKey: '6m',
      envKey: 'STRIPE_PRICE_ID_6M',
      planName: 'My Mickey AI — 6 Months',
    };
  }
  if (normalized === '1y' || normalized === '1-year' || normalized === 'annual' || normalized === 'yearly') {
    return {
      planKey: '1y',
      envKey: 'STRIPE_PRICE_ID_1Y',
      planName: 'My Mickey AI — 1 Year',
    };
  }
  return {
    planKey: '1m',
    envKey: 'STRIPE_PRICE_ID_1M',
    planName: 'My Mickey AI — 1 Month',
  };
}

export async function handleBillingCheckout(
  request: Request,
  env: EnvMap,
  origin: string,
  body: Record<string, unknown>,
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse(
      { error: 'Please sign in to subscribe to My Mickey AI.', code: 'AUTH_REQUIRED' },
      401,
    );
  }

  const stripeSecret = getEnvValue(env, 'STRIPE_SECRET_KEY');
  const choice = resolvePlanChoice(body.plan ?? body.planKey);
  const priceId = getEnvValue(env, choice.envKey) || getEnvValue(env, 'STRIPE_PRICE_ID_PRO');
  if (!stripeSecret || !priceId) {
    return jsonResponse(
      { error: 'Billing setup pending', code: 'BILLING_PENDING' },
      503,
    );
  }

  const planName =
    typeof body.planName === 'string' && body.planName.trim().length > 0
      ? body.planName.trim().slice(0, 64)
      : choice.planName;

  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('line_items[0][price]', priceId);
  params.set('line_items[0][quantity]', '1');
  params.set('success_url', `${origin}/payment/success?session_id={CHECKOUT_SESSION_ID}`);
  params.set('cancel_url', `${origin}/payment/cancel`);
  params.set('client_reference_id', ctx.user.id);
  params.set('metadata[user_id]', ctx.user.id);
  params.set('metadata[plan_key]', choice.planKey);
  params.set('metadata[plan_name]', planName);
  params.set('subscription_data[trial_period_days]', '7');
  params.set('subscription_data[metadata][user_id]', ctx.user.id);
  params.set('subscription_data[metadata][plan_key]', choice.planKey);
  params.set('subscription_data[metadata][plan_name]', planName);
  params.set('allow_promotion_codes', 'true');

  if (ctx.subscription?.stripe_customer_id) {
    params.set('customer', ctx.subscription.stripe_customer_id);
  } else {
    params.set('customer_email', ctx.user.email);
  }

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const data = (await res.json().catch(() => ({}))) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!res.ok || !data.url) {
      return jsonResponse(
        { error: 'Unable to initialize checkout right now. Please try again shortly.' },
        502,
      );
    }
    const planPriceMap: Record<PlanKey, number> = { '1d': 5, '1m': 99, '3m': 199, '6m': 249, '1y': 299 };
    const visitorMeta = await extractRequestVisitorContext(request, env).catch(() => null);
    await recordServerPlanEvent(env, {
      userId: ctx.user.id,
      visitorId: visitorMeta?.cookieVisitorId || null,
      planId: choice.planKey,
      action: 'checkout_started',
      amount: planPriceMap[choice.planKey],
      currency: 'USD',
      provider: 'stripe',
      metadata: { planName, checkoutSessionId: data.id || null },
    });
    await recordServerAnalyticsEvent(request, env, 'checkout_start', {
      userId: ctx.user.id,
      targetId: `plan_${choice.planKey}`,
      elementName: planName,
      pagePath: '/pricing',
      metadata: { planKey: choice.planKey, amount: planPriceMap[choice.planKey], checkoutSessionId: data.id || null },
    });
    return jsonResponse({
      success: true,
      url: data.url,
      sessionId: data.id || null,
    });
  } catch {
    return jsonResponse(
      { error: 'Billing service is temporarily unreachable. Please try again shortly.' },
      502,
    );
  }
}

export async function handleBillingPortal(
  request: Request,
  env: EnvMap,
  origin: string,
): Promise<Response> {
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (!ctx.authenticated || !ctx.user) {
    return jsonResponse(
      { error: 'Please sign in to manage billing.', code: 'AUTH_REQUIRED' },
      401,
    );
  }

  const stripeSecret = getEnvValue(env, 'STRIPE_SECRET_KEY');
  if (!stripeSecret) {
    return jsonResponse(
      { error: 'Billing setup pending', code: 'BILLING_PENDING' },
      503,
    );
  }

  const customerId = ctx.subscription?.stripe_customer_id;
  if (!customerId) {
    return jsonResponse(
      { error: 'No active billing profile found yet. Choose a plan to get started.' },
      400,
    );
  }

  const params = new URLSearchParams();
  params.set('customer', customerId);
  params.set('return_url', `${origin}/dashboard`);

  try {
    const res = await fetch('https://api.stripe.com/v1/billing_portal/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: params.toString(),
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string };
    if (!res.ok || !data.url) {
      return jsonResponse(
        { error: 'Unable to open the billing portal right now. Please try again shortly.' },
        502,
      );
    }
    return jsonResponse({ success: true, url: data.url });
  } catch {
    return jsonResponse(
      { error: 'Billing portal is temporarily unreachable. Please try again shortly.' },
      502,
    );
  }
}

async function verifyStripeWebhookSignature(
  rawBody: string,
  signatureHeader: string,
  webhookSecret: string,
): Promise<boolean> {
  if (!signatureHeader || !webhookSecret) return false;
  const parts = signatureHeader.split(',').map((p) => p.trim());
  let timestamp = '';
  const signatures: string[] = [];
  for (const part of parts) {
    const eqIdx = part.indexOf('=');
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    const val = part.slice(eqIdx + 1).trim();
    if (key === 't') timestamp = val;
    if (key === 'v1' && val) signatures.push(val);
  }
  if (!timestamp || signatures.length === 0) return false;

  const tsNum = Number(timestamp);
  if (!Number.isFinite(tsNum)) return false;
  const nowSec = Math.floor(Date.now() / 1000);
  if (Math.abs(nowSec - tsNum) > 300) return false;

  const signedPayload = `${timestamp}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(webhookSecret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sigBytes = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(signedPayload));
  const expectedHex = toHex(new Uint8Array(sigBytes));

  return signatures.some((sig) => timingSafeEqualString(sig.toLowerCase(), expectedHex.toLowerCase()));
}

async function upsertSubscriptionRow(
  db: D1DatabaseLike,
  params: {
    userId: string | null;
    stripeCustomerId: string | null;
    stripeSubscriptionId: string | null;
    planName: string;
    status: SubscriptionStatus;
    currentPeriodEnd: string | null;
  },
): Promise<void> {
  const now = new Date().toISOString();

  // Attempt to locate existing record by stripe_subscription_id, stripe_customer_id, or user_id
  let existing: { id: string; user_id: string; plan_name?: string; status?: string } | null = null;
  if (params.stripeSubscriptionId) {
    existing = await db
      .prepare('SELECT id, user_id, plan_name, status FROM subscriptions WHERE stripe_subscription_id = ? LIMIT 1')
      .bind(params.stripeSubscriptionId)
      .first<{ id: string; user_id: string; plan_name?: string; status?: string }>();
  }
  if (!existing && params.stripeCustomerId) {
    existing = await db
      .prepare('SELECT id, user_id, plan_name, status FROM subscriptions WHERE stripe_customer_id = ? ORDER BY updated_at DESC LIMIT 1')
      .bind(params.stripeCustomerId)
      .first<{ id: string; user_id: string; plan_name?: string; status?: string }>();
  }
  if (!existing && params.userId) {
    existing = await db
      .prepare('SELECT id, user_id, plan_name, status FROM subscriptions WHERE user_id = ? ORDER BY updated_at DESC LIMIT 1')
      .bind(params.userId)
      .first<{ id: string; user_id: string; plan_name?: string; status?: string }>();
  }

  const resolvedUserId = existing?.user_id || params.userId;
  const planAction =
    params.status === 'canceled'
      ? 'cancelled'
      : params.status === 'inactive' || params.status === 'past_due'
        ? 'expired'
        : existing && existing.plan_name && existing.plan_name !== params.planName
          ? 'upgraded'
          : 'activated';

  const syncUserAndPlanEvent = async (targetUserId: string) => {
    const isActiveLike = params.status === 'active' || params.status === 'trialing';
    await db
      .prepare(
        `UPDATE users
         SET current_plan = ?,
             plan_status = ?,
             subscription_started_at = CASE WHEN ? = 1 THEN COALESCE(subscription_started_at, ?) ELSE subscription_started_at END,
             subscription_expires_at = COALESCE(?, subscription_expires_at),
             updated_at = ?
         WHERE id = ?`,
      )
      .bind(
        isActiveLike ? params.planName : 'free',
        params.status,
        isActiveLike ? 1 : 0,
        now,
        params.currentPeriodEnd,
        now,
        targetUserId,
      )
      .run()
      .catch(() => {});

    await db
      .prepare(
        `INSERT INTO plan_events (id, user_id, visitor_id, session_id, plan_id, action, amount, currency, provider, metadata_json, created_at)
         VALUES (?, ?, NULL, NULL, ?, ?, NULL, 'USD', 'stripe', ?, ?)`,
      )
      .bind(
        crypto.randomUUID(),
        targetUserId,
        params.planName.slice(0, 64),
        planAction,
        JSON.stringify({
          status: params.status,
          stripeSubscriptionId: params.stripeSubscriptionId,
          currentPeriodEnd: params.currentPeriodEnd,
        }),
        now,
      )
      .run()
      .catch(() => {});
  };

  if (existing) {
    await db
      .prepare(
        `UPDATE subscriptions
         SET stripe_customer_id = COALESCE(?, stripe_customer_id),
             stripe_subscription_id = COALESCE(?, stripe_subscription_id),
             plan_name = ?,
             status = ?,
             current_period_end = COALESCE(?, current_period_end),
             updated_at = ?
         WHERE id = ?`,
      )
      .bind(
        params.stripeCustomerId,
        params.stripeSubscriptionId,
        params.planName,
        params.status,
        params.currentPeriodEnd,
        now,
        existing.id,
      )
      .run();
    await syncUserAndPlanEvent(existing.user_id);
    await db
      .prepare(
        'INSERT INTO security_logs (id, user_id, event_type, ip_address, country, user_agent, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      )
      .bind(
        crypto.randomUUID(),
        existing.user_id,
        'plan_changed',
        'Billing Webhook',
        'Global',
        'Billing System',
        `Plan updated to ${params.planName} (${params.status}).`,
        now,
      )
      .run()
      .catch(() => {});
    return;
  }

  if (!resolvedUserId) return;

  await db
    .prepare(
      `INSERT INTO subscriptions (id, user_id, stripe_customer_id, stripe_subscription_id, plan_name, status, current_period_end, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .bind(
      crypto.randomUUID(),
      resolvedUserId,
      params.stripeCustomerId,
      params.stripeSubscriptionId,
      params.planName,
      params.status,
      params.currentPeriodEnd,
      now,
      now,
    )
    .run();
  await syncUserAndPlanEvent(resolvedUserId);
  await db
    .prepare(
      'INSERT INTO security_logs (id, user_id, event_type, ip_address, country, user_agent, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    )
    .bind(
      crypto.randomUUID(),
      resolvedUserId,
      'plan_changed',
      'Billing Webhook',
      'Global',
      'Billing System',
      `Subscription activated: ${params.planName} (${params.status}).`,
      now,
    )
    .run()
    .catch(() => {});
}

export async function handleBillingWebhook(request: Request, env: EnvMap): Promise<Response> {
  const webhookSecret = getEnvValue(env, 'STRIPE_WEBHOOK_SECRET');
  if (!webhookSecret) {
    return jsonResponse({ error: 'Billing setup pending' }, 503);
  }
  const db = getD1Database(env);
  if (!db) {
    return jsonResponse({ error: 'Database unavailable.' }, 503);
  }

  const rawBody = await request.text();
  const sigHeader = request.headers.get('stripe-signature') || '';
  const valid = await verifyStripeWebhookSignature(rawBody, sigHeader, webhookSecret);
  if (!valid) {
    return jsonResponse({ error: 'Invalid webhook signature.' }, 400);
  }

  let event: { type?: string; data?: { object?: Record<string, unknown> } };
  try {
    event = JSON.parse(rawBody) as { type?: string; data?: { object?: Record<string, unknown> } };
  } catch {
    return jsonResponse({ error: 'Malformed webhook payload.' }, 400);
  }

  const eventType = event.type || '';
  const obj = event.data?.object || {};
  const metadata = (obj.metadata && typeof obj.metadata === 'object'
    ? obj.metadata
    : {}) as Record<string, unknown>;
  const stripeSecret = getEnvValue(env, 'STRIPE_SECRET_KEY');

  try {
    if (eventType === 'checkout.session.completed') {
      const userId =
        (typeof obj.client_reference_id === 'string' && obj.client_reference_id.trim()) ||
        (typeof metadata.user_id === 'string' && metadata.user_id.trim()) ||
        null;
      const customerId = typeof obj.customer === 'string' ? obj.customer : null;
      const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : null;
      let planName =
        typeof metadata.plan_name === 'string' && metadata.plan_name.trim()
          ? metadata.plan_name.trim()
          : 'Mickey AI Pro';
      let status: SubscriptionStatus = 'active';
      let currentPeriodEnd: string | null = null;

      // Optionally enrich exact period end and status from Stripe Subscription object
      if (stripeSecret && subscriptionId) {
        try {
          const subRes = await fetch(
            `https://api.stripe.com/v1/subscriptions/${encodeURIComponent(subscriptionId)}`,
            { headers: { Authorization: `Bearer ${stripeSecret}` } },
          );
          if (subRes.ok) {
            const subData = (await subRes.json()) as {
              status?: string;
              current_period_end?: number;
              metadata?: Record<string, string>;
            };
            status = normalizeSubscriptionStatus(subData.status || 'active');
            currentPeriodEnd = unixSecondsToIso(subData.current_period_end);
            if (subData.metadata?.plan_name) planName = subData.metadata.plan_name;
          }
        } catch {
          // Fall back to active status from checkout completion
        }
      }

      await upsertSubscriptionRow(db, {
        userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        planName,
        status,
        currentPeriodEnd,
      });
    } else if (eventType === 'customer.subscription.updated') {
      const subscriptionId = typeof obj.id === 'string' ? obj.id : null;
      const customerId = typeof obj.customer === 'string' ? obj.customer : null;
      const userId = typeof metadata.user_id === 'string' ? metadata.user_id.trim() : null;
      const planName =
        typeof metadata.plan_name === 'string' && metadata.plan_name.trim()
          ? metadata.plan_name.trim()
          : 'Mickey AI Pro';
      const status = normalizeSubscriptionStatus(obj.status);
      const currentPeriodEnd = unixSecondsToIso(obj.current_period_end);

      await upsertSubscriptionRow(db, {
        userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        planName,
        status,
        currentPeriodEnd,
      });
    } else if (eventType === 'customer.subscription.deleted') {
      const subscriptionId = typeof obj.id === 'string' ? obj.id : null;
      const customerId = typeof obj.customer === 'string' ? obj.customer : null;
      const userId = typeof metadata.user_id === 'string' ? metadata.user_id.trim() : null;
      const planName =
        typeof metadata.plan_name === 'string' && metadata.plan_name.trim()
          ? metadata.plan_name.trim()
          : 'Mickey AI Pro';
      const currentPeriodEnd = unixSecondsToIso(obj.current_period_end);

      await upsertSubscriptionRow(db, {
        userId,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
        planName,
        status: 'canceled',
        currentPeriodEnd,
      });
    }
  } catch {
    return jsonResponse({ error: 'Unable to record subscription update.' }, 500);
  }

  return jsonResponse({ received: true });
}

/**
 * Lightweight server-side subscription gate enforced on execution endpoints
 * whenever Stripe billing is configured (STRIPE_SECRET_KEY is present).
 */
export async function enforceSubscriptionGateIfConfigured(
  request: Request,
  env: EnvMap,
): Promise<Response | null> {
  if (!getEnvValue(env, 'STRIPE_SECRET_KEY')) {
    return null;
  }
  const ctx = await getAuthenticatedUserWithSubscription(request, env);
  if (ctx.isSubscribed) {
    return null;
  }
  return jsonResponse(
    {
      error: 'An active My Mickey AI subscription is required to use this feature.',
      code: 'SUBSCRIPTION_REQUIRED',
      authenticated: ctx.authenticated,
    },
    402,
  );
}

const GOOGLE_OAUTH_COOKIE = 'mymickey_google_oauth';

function sanitizeRelativeRedirect(raw: string | null, fallback = '/mint'): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (trimmed === '/') return '/mint';
  return trimmed.startsWith('/') && !trimmed.startsWith('//') ? trimmed : fallback;
}

function buildRedirectWithCookies(location: string, cookies: string[] = []): Response {
  const headers = new Headers({
    Location: location,
    'Cache-Control': 'no-store',
  });
  for (const c of cookies) {
    headers.append('Set-Cookie', c);
  }
  return new Response(null, { status: 302, headers });
}

export function handleGoogleOAuthStart(
  env: EnvMap,
  origin: string,
  url: URL,
): Response {
  const fromPage = url.searchParams.get('from') === 'signup' ? 'signup' : 'login';
  const nextPath = sanitizeRelativeRedirect(url.searchParams.get('next'), '/mint');
  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');
  const clientSecret = getEnvValue(env, 'GOOGLE_CLIENT_SECRET');

  if (!clientId || !clientSecret) {
    const errUrl = new URL(`/${fromPage}`, origin);
    errUrl.searchParams.set('error', 'google_not_configured');
    if (nextPath !== '/mint') errUrl.searchParams.set('next', nextPath);
    return buildRedirectWithCookies(errUrl.toString());
  }

  const state = toHex(crypto.getRandomValues(new Uint8Array(24)));
  const cookiePayload = encodeURIComponent(
    JSON.stringify({ state, next: nextPath, from: fromPage }),
  );
  const secureFlag = url.protocol === 'https:' ? '; Secure' : '';
  const stateCookie = `${GOOGLE_OAUTH_COOKIE}=${cookiePayload}; Path=/; HttpOnly; SameSite=Lax; Max-Age=600${secureFlag}`;

  const googleAuthUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  googleAuthUrl.searchParams.set('client_id', clientId);
  googleAuthUrl.searchParams.set('redirect_uri', `${origin}/api/auth/google/callback`);
  googleAuthUrl.searchParams.set('response_type', 'code');
  googleAuthUrl.searchParams.set('scope', 'openid email profile');
  googleAuthUrl.searchParams.set('state', state);
  googleAuthUrl.searchParams.set('prompt', 'select_account');

  return buildRedirectWithCookies(googleAuthUrl.toString(), [stateCookie]);
}

export interface GoogleCallbackSecurityHooks {
  isUser2faEnabled: (db: D1DatabaseLike, userId: string) => Promise<boolean>;
  build2faChallengeCookie: (
    env: EnvMap,
    params: {
      userId: string;
      passwordHash: string;
      nextPath: string;
      method: string;
      isHttps: boolean;
    },
  ) => Promise<string>;
  insertSessionWithMeta: (
    db: D1DatabaseLike,
    params: {
      userId: string;
      tokenHash: string;
      expiresAt: string;
      meta: { ip: string; country: string; userAgent: string; deviceLabel: string };
    },
  ) => Promise<string>;
  extractClientMetadata: (
    request: Request,
    cf?: { country?: string; region?: string; city?: string },
  ) => { ip: string; country: string; userAgent: string; deviceLabel: string };
  logSecurityEvent: (
    db: D1DatabaseLike | null,
    params: {
      userId: string;
      eventType: 'login_success';
      meta: { ip: string; country: string; userAgent: string; deviceLabel: string };
      details: string;
    },
  ) => Promise<void>;
}

export async function handleGoogleOAuthCallback(
  request: Request,
  env: EnvMap,
  origin: string,
  url: URL,
  cf?: { country?: string; region?: string; city?: string },
  waitUntil?: (promise: Promise<unknown>) => void,
  hooks?: GoogleCallbackSecurityHooks,
): Promise<Response> {
  const isHttps = url.protocol === 'https:';
  const secureFlag = isHttps ? '; Secure' : '';
  const clearStateCookie = `${GOOGLE_OAUTH_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secureFlag}`;

  let expectedState = '';
  let nextPath = '/mint';
  let fromPage: 'login' | 'signup' = 'login';

  const rawCookie = readCookie(request, GOOGLE_OAUTH_COOKIE);
  if (rawCookie) {
    try {
      const parsed = JSON.parse(rawCookie) as {
        state?: string;
        next?: string;
        from?: string;
      };
      if (typeof parsed.state === 'string') expectedState = parsed.state;
      nextPath = sanitizeRelativeRedirect(parsed.next ?? null, '/mint');
      if (parsed.from === 'signup') fromPage = 'signup';
    } catch {
      expectedState = '';
    }
  }

  const redirectError = (code: string): Response => {
    const errUrl = new URL(`/${fromPage}`, origin);
    errUrl.searchParams.set('error', code);
    if (nextPath !== '/mint') errUrl.searchParams.set('next', nextPath);
    return buildRedirectWithCookies(errUrl.toString(), [clearStateCookie]);
  };

  const oauthError = url.searchParams.get('error');
  if (oauthError) {
    return redirectError(oauthError === 'access_denied' ? 'google_canceled' : 'google_auth_failed');
  }

  const code = url.searchParams.get('code') || '';
  const returnedState = url.searchParams.get('state') || '';
  if (!code || !expectedState || !returnedState || !timingSafeEqualString(expectedState, returnedState)) {
    return redirectError('google_invalid_state');
  }

  const clientId = getEnvValue(env, 'GOOGLE_CLIENT_ID');
  const clientSecret = getEnvValue(env, 'GOOGLE_CLIENT_SECRET');
  if (!clientId || !clientSecret) {
    return redirectError('google_not_configured');
  }

  const db = getD1Database(env);
  if (!db) {
    return redirectError('google_auth_failed');
  }

  try {
    // 1. Exchange authorization code for access token
    const tokenParams = new URLSearchParams();
    tokenParams.set('code', code);
    tokenParams.set('client_id', clientId);
    tokenParams.set('client_secret', clientSecret);
    tokenParams.set('redirect_uri', `${origin}/api/auth/google/callback`);
    tokenParams.set('grant_type', 'authorization_code');

    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: tokenParams.toString(),
    });
    if (!tokenRes.ok) {
      return redirectError('google_auth_failed');
    }
    const tokenData = (await tokenRes.json()) as { access_token?: string };
    const accessToken = tokenData.access_token;
    if (!accessToken) {
      return redirectError('google_auth_failed');
    }

    // 2. Fetch user profile
    const profileRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!profileRes.ok) {
      return redirectError('google_auth_failed');
    }
    const profile = (await profileRes.json()) as {
      email?: string;
      name?: string;
      email_verified?: boolean;
    };

    const email = typeof profile.email === 'string' ? profile.email.trim().toLowerCase().slice(0, 254) : '';
    if (!email || !email.includes('@')) {
      return redirectError('google_auth_failed');
    }
    const displayName =
      typeof profile.name === 'string' && profile.name.trim().length > 0
        ? profile.name.trim().slice(0, 80)
        : email.split('@')[0];

    // 3. Upsert user in D1 `users` table
    const now = new Date().toISOString();
    const existing = await db
      .prepare('SELECT id, name, password_hash FROM users WHERE email = ? LIMIT 1')
      .bind(email)
      .first<{ id: string; name: string; password_hash: string }>();

    const isNewUser = !(existing && existing.id);
    let userId: string;
    let userPasswordHash: string;
    if (existing && existing.id) {
      userId = existing.id;
      userPasswordHash = existing.password_hash;
      if (!existing.name && displayName) {
        await db
          .prepare(
            "UPDATE users SET name = ?, auth_provider = COALESCE(auth_provider, 'google'), last_login_at = ?, login_count = COALESCE(login_count, 0) + 1, updated_at = ? WHERE id = ?",
          )
          .bind(displayName, now, now, userId)
          .run();
      } else {
        await db
          .prepare(
            'UPDATE users SET last_login_at = ?, login_count = COALESCE(login_count, 0) + 1, updated_at = ? WHERE id = ?',
          )
          .bind(now, now, userId)
          .run();
      }
    } else {
      userId = crypto.randomUUID();
      const nonLoginHash = `oauth$google$${toHex(crypto.getRandomValues(new Uint8Array(24)))}`;
      userPasswordHash = nonLoginHash;
      await db
        .prepare(
          "INSERT INTO users (id, email, name, password_hash, role, auth_provider, last_login_at, login_count, current_plan, plan_status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, 'google', ?, 1, 'free', 'inactive', ?, ?)",
        )
        .bind(userId, email, displayName, nonLoginHash, 'user', now, now, now)
        .run();
    }

    // 3b. If 2FA is enabled for this account, issue pending challenge cookie and redirect to /login/2fa
    if (!isNewUser && hooks && (await hooks.isUser2faEnabled(db, userId))) {
      const challengeCookie = await hooks.build2faChallengeCookie(env, {
        userId,
        passwordHash: userPasswordHash,
        nextPath,
        method: 'Google Sign-In',
        isHttps,
      });
      const twoFaUrl = new URL('/login/2fa', origin).toString();
      return buildRedirectWithCookies(twoFaUrl, [clearStateCookie, challengeCookie]);
    }

    // 4. Create SHA-256 hashed session in D1 `sessions` table with device metadata
    const rawToken = toHex(crypto.getRandomValues(new Uint8Array(32)));
    const tokenHash = await sha256Hex(rawToken);
    const sessionMaxAge = 60 * 60 * 24 * 7;
    const expiresAt = new Date(Date.now() + sessionMaxAge * 1000).toISOString();
    if (hooks) {
      const clientMeta = hooks.extractClientMetadata(request, cf);
      await hooks.insertSessionWithMeta(db, { userId, tokenHash, expiresAt, meta: clientMeta });
      await hooks.logSecurityEvent(db, {
        userId,
        eventType: 'login_success',
        meta: clientMeta,
        details: isNewUser ? 'Account created via Google Sign-In.' : 'Signed in via Google Sign-In.',
      });
    } else {
      await db
        .prepare('INSERT INTO sessions (id, user_id, token_hash, expires_at, created_at) VALUES (?, ?, ?, ?, ?)')
        .bind(crypto.randomUUID(), userId, tokenHash, expiresAt, now)
        .run();
    }

    const authCookie = `${AUTH_COOKIE_NAME}=${rawToken}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${sessionMaxAge}${secureFlag}`;
    const targetUrl = new URL(nextPath, origin).toString();

    const visitorMeta = await extractRequestVisitorContext(request, env, cf).catch(() => null);
    if (visitorMeta?.cookieVisitorId) {
      await linkVisitorToUser(env, visitorMeta.cookieVisitorId, userId);
    }
    await recordServerAnalyticsEvent(request, env, isNewUser ? 'signup' : 'login_success', {
      userId,
      targetId: isNewUser ? 'google_signup' : 'google_login',
      elementName: isNewUser ? 'Google Sign-Up' : 'Google Sign-In',
      pagePath: `/${fromPage}`,
      metadata: { provider: 'google' },
      cf,
    });

    const meta = extractRequestEmailMeta(request, cf);
    const emailPromise = (
      isNewUser
        ? sendWelcomeEmail(env, { to: email, name: displayName, origin })
        : sendLoginAlertEmail(env, {
            to: email,
            name: existing?.name || displayName,
            origin,
            ip: meta.ip,
            location: meta.location,
            userAgent: meta.userAgent,
            timestampUtc: meta.timestampUtc,
            method: 'Google Sign-In',
          })
    ).catch((err) => {
      console.error('[email] Google OAuth email dispatch failed', {
        error: err instanceof Error ? err.message : String(err),
      });
    });

    if (typeof waitUntil === 'function') {
      waitUntil(emailPromise);
    } else {
      await emailPromise;
    }

    return buildRedirectWithCookies(targetUrl, [clearStateCookie, authCookie]);
  } catch {
    return redirectError('google_auth_failed');
  }
}
