/**
 * Newsletter Subscription Handlers (Cloudflare D1 + Resend)
 *  - POST /api/newsletter/subscribe
 *  - GET  /api/newsletter/unsubscribe
 */
import { getD1Database, type EnvMap } from './auth-billing';
import { extractRequestVisitorContext, type AnalyticsCfProps } from './analytics-d1';
import { sendNewsletterWelcomeEmail } from '../../../lib/email';

const TEXT_ENCODER = new TextEncoder();
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function getEnvValue(env: EnvMap, name: string): string | undefined {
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

async function signUnsubscribeToken(env: EnvMap, email: string): Promise<string> {
  const secret =
    getEnvValue(env, 'RESEND_API_KEY') ||
    getEnvValue(env, 'CLOUDFLARE_ACCOUNT_ID') ||
    'mymickey-newsletter-secret';
  const key = await crypto.subtle.importKey(
    'raw',
    TEXT_ENCODER.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, TEXT_ENCODER.encode(`unsub:${email}`));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .slice(0, 32);
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function handleNewsletterSubscribe(
  request: Request,
  env: EnvMap,
  origin: string,
  cf?: AnalyticsCfProps,
): Promise<Response> {
  const db = getD1Database(env);
  if (!db) {
    return jsonResp({ success: false, error: 'Subscription service temporarily unavailable.' }, 503);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Please enter a valid email address.' }, 400);
  }

  const rawEmail = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  if (!rawEmail || rawEmail.length > 254 || !EMAIL_REGEX.test(rawEmail)) {
    return jsonResp({ success: false, error: 'Please enter a valid email address.' }, 400);
  }

  const source =
    typeof body.source === 'string' && body.source.trim().length > 0
      ? body.source.trim().slice(0, 48)
      : 'home_footer';

  try {
    const existing = await db
      .prepare('SELECT id, status FROM newsletter_subscribers WHERE email = ? LIMIT 1')
      .bind(rawEmail)
      .first<{ id: string; status: string }>();

    if (existing && existing.status === 'subscribed') {
      return jsonResp({
        success: true,
        alreadySubscribed: true,
        emailSent: false,
        message: "You're already subscribed!",
      });
    }

    const now = new Date().toISOString();
    const visitorMeta = await extractRequestVisitorContext(request, env, cf).catch(() => null);
    const ipHash = visitorMeta?.ipHash || null;
    const subscriberId = existing?.id || `sub-${crypto.randomUUID()}`;

    if (existing) {
      await db
        .prepare(
          `UPDATE newsletter_subscribers
           SET status = 'subscribed', source = ?, subscribed_at = ?, ip_hash = COALESCE(?, ip_hash)
           WHERE id = ?`,
        )
        .bind(source, now, ipHash, subscriberId)
        .run();
    } else {
      await db
        .prepare(
          `INSERT INTO newsletter_subscribers (id, email, source, status, subscribed_at, welcome_email_sent_at, ip_hash)
           VALUES (?, ?, ?, 'subscribed', ?, NULL, ?)`,
        )
        .bind(subscriberId, rawEmail, source, now, ipHash)
        .run();
    }

    const unsubToken = await signUnsubscribeToken(env, rawEmail);
    const unsubscribeUrl = `${origin.replace(/\/+$/, '')}/api/newsletter/unsubscribe?email=${encodeURIComponent(rawEmail)}&token=${encodeURIComponent(unsubToken)}`;

    const emailResult = await sendNewsletterWelcomeEmail(env, {
      to: rawEmail,
      origin,
      unsubscribeUrl,
    }).catch((err) => {
      console.error('[newsletter] Welcome email dispatch failed:', err instanceof Error ? err.message : String(err));
      return { sent: false, error: 'dispatch_failed' };
    });

    if (emailResult.sent) {
      await db
        .prepare('UPDATE newsletter_subscribers SET welcome_email_sent_at = ? WHERE id = ?')
        .bind(new Date().toISOString(), subscriberId)
        .run()
        .catch(() => {});
    }

    return jsonResp({
      success: true,
      alreadySubscribed: false,
      emailSent: Boolean(emailResult.sent),
      message: 'Subscribed! Check your inbox.',
    });
  } catch (err) {
    console.error('[newsletter:subscribe] failed:', err);
    return jsonResp({ success: false, error: 'Unable to subscribe right now. Please try again shortly.' }, 500);
  }
}

export async function handleNewsletterUnsubscribe(
  env: EnvMap,
  url: URL,
): Promise<Response> {
  const email = (url.searchParams.get('email') || '').trim().toLowerCase();
  const token = (url.searchParams.get('token') || '').trim();
  const db = getD1Database(env);

  let ok = false;
  if (email && token && EMAIL_REGEX.test(email) && db) {
    const expected = await signUnsubscribeToken(env, email);
    if (timingSafeEqual(token, expected)) {
      await db
        .prepare("UPDATE newsletter_subscribers SET status = 'unsubscribed' WHERE email = ?")
        .bind(email)
        .run()
        .catch(() => {});
      ok = true;
    }
  }

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>Unsubscribe — My Mickey AI</title>
</head>
<body style="margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#020408;color:#e2f1ff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;padding:24px;">
  <div style="max-width:440px;width:100%;border-radius:16px;border:1px solid rgba(255,255,255,0.12);background:rgba(12,16,24,0.85);padding:28px;text-align:center;">
    <img src="/icon-192.png" alt="My Mickey AI" width="44" height="44" style="border-radius:50%;border:1px solid rgba(34,211,238,0.5);margin-bottom:14px;" />
    <h1 style="margin:0 0 10px;font-size:18px;color:${ok ? '#6ee7b7' : '#fcd34d'};">${ok ? 'Unsubscribed Cleanly' : 'Invalid Unsubscribe Link'}</h1>
    <p style="margin:0 0 20px;font-size:12.5px;line-height:1.65;color:#cbd5e1;">
      ${ok ? 'You have been removed from My Mickey AI newsletter updates. You can re-subscribe anytime from the home page.' : 'This unsubscribe link is invalid or expired. Please contact support@mymickey.ai if you need assistance.'}
    </p>
    <a href="/home" style="display:inline-block;padding:10px 20px;border-radius:10px;border:1px solid rgba(34,211,238,0.5);background:#042334;color:#e2f1ff;font-size:11px;font-weight:700;letter-spacing:0.16em;text-transform:uppercase;text-decoration:none;">
      Back to My Mickey AI
    </a>
  </div>
</body>
</html>`;

  return new Response(html, {
    status: ok ? 200 : 400,
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
}
