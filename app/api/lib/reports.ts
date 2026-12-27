/**
 * Trust & Safety / Abuse Report Handler (Cloudflare D1 + Resend)
 *  - POST /api/reports
 */
import { getD1Database, type EnvMap } from './auth-billing';
import { extractRequestVisitorContext, type AnalyticsCfProps } from './analytics-d1';
import { sendReportNotificationEmail } from '../../../lib/email';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const ALLOWED_REPORT_TYPES = new Set([
  'inappropriate-content',
  'abuse',
  'misuse',
  'security',
  'false-information',
  'scam',
  'copyright-dmca',
  'privacy',
  'other',
]);

const ALLOWED_SEVERITIES = new Set(['low', 'medium', 'high', 'critical']);
const ALLOWED_CONTACT_PREFS = new Set(['email', 'phone', 'no-contact']);

function jsonResp(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function cleanText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function makeReferenceCode(): string {
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  const hex = Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
  return `MM-REP-${hex.slice(0, 6)}`;
}

export async function handleSubmitReport(
  request: Request,
  env: EnvMap,
  origin: string,
  cf?: AnalyticsCfProps,
): Promise<Response> {
  const db = getD1Database(env);
  if (!db) {
    return jsonResp(
      { success: false, error: 'Report submission service is temporarily unavailable.' },
      503,
    );
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonResp({ success: false, error: 'Invalid submission payload.' }, 400);
  }

  const name = cleanText(body.name, 160);
  const email = cleanText(body.email, 254).toLowerCase();
  const reportTypeRaw = cleanText(body.reportType, 64);
  const severityRaw = cleanText(body.severity, 32).toLowerCase();
  const moduleOrAgent = cleanText(body.agentName ?? body.moduleOrAgent, 160);
  const incidentTimestamp = cleanText(body.timestamp ?? body.incidentTimestamp, 64);
  const description = cleanText(body.description, 5000);
  const evidence = cleanText(body.evidence, 3000);
  const actionsTaken = cleanText(body.actions ?? body.actionsTaken, 2000);
  const contactPreferenceRaw = cleanText(body.contactPreference, 32).toLowerCase();
  const agreeToTerms = Boolean(body.agreeToTerms);

  if (!name) {
    return jsonResp({ success: false, error: 'Full name is required.' }, 400);
  }
  if (!email || !EMAIL_REGEX.test(email)) {
    return jsonResp({ success: false, error: 'A valid email address is required.' }, 400);
  }
  if (!description || description.length < 50) {
    return jsonResp(
      { success: false, error: 'Please provide at least 50 characters describing the issue.' },
      400,
    );
  }
  if (!agreeToTerms) {
    return jsonResp(
      { success: false, error: 'You must acknowledge and agree to the legal disclaimer.' },
      400,
    );
  }

  const reportType = ALLOWED_REPORT_TYPES.has(reportTypeRaw) ? reportTypeRaw : 'other';
  const severity = ALLOWED_SEVERITIES.has(severityRaw) ? severityRaw : 'medium';
  const contactPreference = ALLOWED_CONTACT_PREFS.has(contactPreferenceRaw)
    ? contactPreferenceRaw
    : 'email';

  const reportId = `rep-${crypto.randomUUID()}`;
  const referenceCode = makeReferenceCode();
  const now = new Date().toISOString();
  const visitorMeta = await extractRequestVisitorContext(request, env, cf).catch(() => null);
  const ipHash = visitorMeta?.ipHash || null;
  const country = visitorMeta?.country || request.headers.get('cf-ipcountry') || null;
  const userAgent = cleanText(request.headers.get('user-agent') || '', 260) || null;

  try {
    await db
      .prepare(
        `INSERT INTO reports (
          id, reference_code, name, email, report_type, severity,
          module_or_agent, incident_timestamp, description, evidence,
          actions_taken, contact_preference, agree_to_terms, status,
          ip_hash, country, user_agent, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'open', ?, ?, ?, ?)`,
      )
      .bind(
        reportId,
        referenceCode,
        name,
        email,
        reportType,
        severity,
        moduleOrAgent || null,
        incidentTimestamp || null,
        description,
        evidence || null,
        actionsTaken || null,
        contactPreference,
        ipHash,
        country,
        userAgent,
        now,
      )
      .run();

    // Non-blocking Resend notification email if configured
    const emailResult = await sendReportNotificationEmail(env, {
      referenceCode,
      name,
      email,
      reportType,
      severity,
      moduleOrAgent: moduleOrAgent || undefined,
      incidentTimestamp: incidentTimestamp || undefined,
      description,
      evidence: evidence || undefined,
      actionsTaken: actionsTaken || undefined,
      contactPreference,
      origin,
    }).catch((err) => {
      console.error('[reports] Notification email failed:', err instanceof Error ? err.message : String(err));
      return { sent: false };
    });

    return jsonResp(
      {
        success: true,
        reportId,
        referenceCode,
        notified: Boolean(emailResult.sent),
        message: 'Report submitted successfully. Our Trust & Safety team will review it within 24–48 hours.',
      },
      201,
    );
  } catch (err) {
    console.error('[reports:submit] D1 insert failed:', err);
    return jsonResp(
      { success: false, error: 'Unable to record your report right now. Please email support@mymickey.ai.' },
      500,
    );
  }
}
