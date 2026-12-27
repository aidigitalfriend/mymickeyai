export type EmailEnvMap = Record<string, unknown>;

export interface EmailRequestMeta {
  ip: string;
  location: string;
  userAgent: string;
  timestampUtc: string;
}

export interface EmailSendResult {
  sent: boolean;
  id?: string;
  skipped?: boolean;
  error?: string;
}

const DEFAULT_ORIGIN = 'https://mymickey.ai';
const DEFAULT_FROM_EMAIL = 'My Mickey AI <noreply@mymickey.ai>';

function getEmailEnv(env: EmailEnvMap, name: string): string | undefined {
  const fromCf = env[name];
  if (typeof fromCf === 'string' && fromCf.trim().length > 0) return fromCf.trim();
  const fromProcess = typeof process !== 'undefined' ? process.env?.[name] : undefined;
  if (typeof fromProcess === 'string' && fromProcess.trim().length > 0) return fromProcess.trim();
  return undefined;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function normalizeOrigin(origin?: string): string {
  if (!origin || !/^https?:\/\//i.test(origin)) return DEFAULT_ORIGIN;
  return origin.replace(/\/+$/, '');
}

function formatUtcTimestamp(date = new Date()): string {
  return date.toISOString().replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC');
}

function summarizeUserAgent(rawUa: string): string {
  const ua = rawUa.trim();
  if (!ua) return 'Unknown browser / device';

  let browser = 'Browser';
  if (/Edg\//i.test(ua)) browser = 'Microsoft Edge';
  else if (/Chrome\//i.test(ua) && !/Chromium\//i.test(ua)) browser = 'Google Chrome';
  else if (/Firefox\//i.test(ua)) browser = 'Mozilla Firefox';
  else if (/Safari\//i.test(ua) && !/Chrome\//i.test(ua)) browser = 'Safari';

  let os = 'Unknown OS';
  if (/Windows NT/i.test(ua)) os = 'Windows';
  else if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
  else if (/Android/i.test(ua)) os = 'Android';
  else if (/iPhone|iPad|iOS/i.test(ua)) os = 'iOS';
  else if (/Linux/i.test(ua)) os = 'Linux';

  const shortUa = ua.length > 110 ? `${ua.slice(0, 107)}...` : ua;
  return `${browser} on ${os} (${shortUa})`;
}

export function extractRequestEmailMeta(
  request: Request,
  cf?: { country?: string; region?: string; city?: string },
): EmailRequestMeta {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  const ip = cfIp || xff || 'Unavailable';

  const headerCountry = request.headers.get('cf-ipcountry')?.trim();
  const parts = [cf?.city, cf?.region, cf?.country || headerCountry].filter(
    (p): p is string => Boolean(p && p.trim() && p.trim().toUpperCase() !== 'XX'),
  );
  const location = parts.length > 0 ? parts.join(', ') : 'Unavailable';

  const userAgent = summarizeUserAgent(request.headers.get('user-agent') || '');
  return {
    ip,
    location,
    userAgent,
    timestampUtc: formatUtcTimestamp(),
  };
}

function renderHudEmailLayout(opts: {
  origin: string;
  preheader: string;
  badge: string;
  badgeColor?: string;
  title: string;
  intro: string;
  bodyHtml: string;
  primaryCta?: { label: string; href: string };
  secondaryCta?: { label: string; href: string };
  securityNote?: string;
  footerNoteHtml?: string;
}): string {
  const base = normalizeOrigin(opts.origin);
  const badgeColor = opts.badgeColor || '#67e8f9';

  const ctaHtml =
    opts.primaryCta || opts.secondaryCta
      ? `
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:24px 0 8px 0;">
        <tr>
          ${
            opts.primaryCta
              ? `<td style="padding:0 10px 10px 0;">
                  <a href="${escapeHtml(opts.primaryCta.href)}" style="display:inline-block;padding:12px 22px;background:#042334;border:1px solid #22d3ee;border-radius:10px;color:#e2f1ff;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;text-decoration:none;">
                    ${escapeHtml(opts.primaryCta.label)} &rarr;
                  </a>
                </td>`
              : ''
          }
          ${
            opts.secondaryCta
              ? `<td style="padding:0 0 10px 0;">
                  <a href="${escapeHtml(opts.secondaryCta.href)}" style="display:inline-block;padding:12px 20px;background:#0c111b;border:1px solid #334155;border-radius:10px;color:#cbd5e1;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;text-decoration:none;">
                    ${escapeHtml(opts.secondaryCta.label)}
                  </a>
                </td>`
              : ''
          }
        </tr>
      </table>`
      : '';

  const securityHtml = opts.securityNote
    ? `<div style="margin-top:20px;padding:12px 14px;background:#0d1018;border:1px solid #262c3a;border-left:2px solid #22d3ee;border-radius:8px;color:#94a3b8;font-size:12px;line-height:1.6;">
        ${opts.securityNote}
      </div>`
    : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(opts.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#050507;color:#e2e8f0;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">
    ${escapeHtml(opts.preheader)}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#050507;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#1a1a22;border:1px solid #2a2d3a;border-radius:16px;overflow:hidden;">
          <!-- Electric top hairline -->
          <tr>
            <td style="height:2px;background:linear-gradient(90deg,#00f0ff,#a78bfa,#00ff88);font-size:0;line-height:0;">&nbsp;</td>
          </tr>
          <!-- Header -->
          <tr>
            <td style="padding:22px 26px 16px 26px;border-bottom:1px solid #252836;background-color:#111219;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td valign="middle">
                    <table role="presentation" cellpadding="0" cellspacing="0" border="0">
                      <tr>
                        <td valign="middle" style="padding-right:12px;">
                          <a href="${escapeHtml(base)}/home" style="text-decoration:none;display:inline-block;">
                            <img src="${escapeHtml(base)}/icon-192.png" alt="My Mickey AI" width="40" height="40" style="display:block;width:40px;height:40px;border-radius:50%;border:1px solid #22d3ee;background-color:#050507;" />
                          </a>
                        </td>
                        <td valign="middle">
                          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:15px;font-weight:700;letter-spacing:2.4px;text-transform:uppercase;color:#67e8f9;line-height:1.2;">
                            MY MICKEY AI
                          </div>
                          <div style="margin-top:3px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:10px;letter-spacing:2px;text-transform:uppercase;color:#64748b;line-height:1.2;">
                            MYMICKEY.AI
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display:inline-block;padding:4px 10px;border-radius:999px;background:#0a131c;border:1px solid #293548;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:10px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:${badgeColor};">
                      ${escapeHtml(opts.badge)}
                    </span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding:26px;">
              <h1 style="margin:0 0 10px 0;font-size:22px;line-height:1.3;font-weight:700;color:#f8fafc;">
                ${escapeHtml(opts.title)}
              </h1>
              <p style="margin:0 0 18px 0;font-size:14px;line-height:1.65;color:#cbd5e1;">
                ${opts.intro}
              </p>
              ${opts.bodyHtml}
              ${ctaHtml}
              ${securityHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:18px 26px;background-color:#0e0f15;border-top:1px solid #252836;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;color:#64748b;line-height:1.7;">
              <div style="margin-bottom:8px;">
                <a href="${escapeHtml(base)}/home" style="color:#94a3b8;text-decoration:none;">Home</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(base)}/dashboard" style="color:#67e8f9;text-decoration:none;">Dashboard</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(base)}/privacy" style="color:#94a3b8;text-decoration:none;">Privacy</a>
                &nbsp;&middot;&nbsp;
                <a href="${escapeHtml(base)}/terms" style="color:#94a3b8;text-decoration:none;">Terms</a>
              </div>
              <div>&copy; 2026 My Mickey AI &mdash; mymickey.ai &middot; support@mymickey.ai</div>
              ${opts.footerNoteHtml ? `<div style="margin-top:8px;font-size:10.5px;color:#64748b;">${opts.footerNoteHtml}</div>` : ''}
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

async function sendResendEmail(
  env: EmailEnvMap,
  payload: {
    to: string;
    subject: string;
    html: string;
    text: string;
  },
): Promise<EmailSendResult> {
  const apiKey = getEmailEnv(env, 'RESEND_API_KEY');
  if (!apiKey) {
    return { sent: false, skipped: true, error: 'Email dispatch not configured' };
  }

  const from = getEmailEnv(env, 'RESEND_FROM_EMAIL') || DEFAULT_FROM_EMAIL;
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [payload.to],
        subject: payload.subject,
        html: payload.html,
        text: payload.text,
      }),
    });
    const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!res.ok) {
      console.error('[email] Resend send failed', { status: res.status, message: data.message });
      return { sent: false, error: data.message || `HTTP ${res.status}` };
    }
    return { sent: true, id: data.id };
  } catch (err) {
    console.error('[email] Resend network error', {
      error: err instanceof Error ? err.message : String(err),
    });
    return { sent: false, error: 'Network error' };
  }
}

/**
 * 1. Welcome Email — sent after new email/password signup or first-time Google OAuth signup.
 */
export async function sendWelcomeEmail(
  env: EmailEnvMap,
  params: { to: string; name?: string; origin?: string },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const safeName = escapeHtml(params.name?.trim() || 'there');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;">
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#6ee7b7;margin-bottom:10px;">
            WHAT YOU CAN DO IN MY MICKEY AI
          </div>
          <ul style="margin:0;padding:0 0 0 18px;color:#dbeafe;font-size:13px;line-height:1.75;">
            <li><strong style="color:#67e8f9;">64+ Agent Tools:</strong> Run OSINT recon, WHOIS, threat hash scanning, market quotes, Web Crypto, and VFS code utilities.</li>
            <li><strong style="color:#c4b5fd;">Unified Memory Vault:</strong> Save preferences and project context once so every session stays in sync.</li>
            <li><strong style="color:#6ee7b7;">AI Lab &amp; Media Generation:</strong> Create imagery, explore cosmic telemetry, and test ideas in multi-agent arenas.</li>
            <li><strong style="color:#fcd34d;">Live Voice Chat:</strong> Switch seamlessly into full-duplex voice calls with selectable voices.</li>
          </ul>
        </td>
      </tr>
    </table>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: 'Welcome to My Mickey AI — your private AI workspace is ready.',
    badge: 'WELCOME',
    badgeColor: '#6ee7b7',
    title: `Welcome to My Mickey AI, ${params.name?.trim() || 'Explorer'}`,
    intro: `Hi ${safeName}, your My Mickey AI account is active and ready. Step into your dashboard to manage preferences or launch straight into the live obsidian workspace.`,
    bodyHtml,
    primaryCta: { label: 'Open Dashboard', href: `${base}/dashboard` },
    secondaryCta: { label: 'Launch My Mickey AI', href: `${base}/mint` },
  });

  const text = [
    `Welcome to My Mickey AI, ${params.name?.trim() || 'there'}!`,
    '',
    'Your account is ready. Explore:',
    '- 64+ Agent Tools (OSINT, Threat Intel, Market, Web Crypto & Code)',
    '- Unified Memory Vault across sessions',
    '- AI Lab & Media Generation',
    '- Full-Duplex Live Voice Chat',
    '',
    `Open Dashboard: ${base}/dashboard`,
    `Launch My Mickey AI: ${base}/mint`,
  ].join('\n');

  return sendResendEmail(env, {
    to: params.to,
    subject: 'Welcome to My Mickey AI',
    html,
    text,
  });
}

/**
 * 2. Login Security Alert Email — sent after successful password or Google OAuth login.
 */
export async function sendLoginAlertEmail(
  env: EmailEnvMap,
  params: {
    to: string;
    name?: string;
    origin?: string;
    ip: string;
    location: string;
    userAgent: string;
    timestampUtc: string;
    method?: string;
  },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const safeName = escapeHtml(params.name?.trim() || 'there');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;">
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;width:34%;">Timestamp</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#f8fafc;">${escapeHtml(params.timestampUtc)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;">IP Address</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#67e8f9;">${escapeHtml(params.ip)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;">Location</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#f8fafc;">${escapeHtml(params.location)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;">Device / Browser</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#cbd5e1;word-break:break-word;">${escapeHtml(params.userAgent)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;color:#94a3b8;">Sign-In Method</td>
        <td style="padding:14px 18px;color:#6ee7b7;">${escapeHtml(params.method || 'Email & Password')}</td>
      </tr>
    </table>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: `New sign-in detected on your My Mickey AI account (${params.timestampUtc}).`,
    badge: 'SECURITY ALERT',
    badgeColor: '#fcd34d',
    title: 'New Sign-In to Your Account',
    intro: `Hi ${safeName}, we detected a new sign-in to your My Mickey AI account. If this was you, no action is needed.`,
    bodyHtml,
    primaryCta: { label: 'Reset Password', href: `${base}/forgot-password` },
    secondaryCta: { label: 'Open Dashboard', href: `${base}/dashboard` },
    securityNote:
      'Did not recognize this activity? Reset your password immediately to revoke active sessions, or reach us at <a href="mailto:support@mymickey.ai" style="color:#67e8f9;text-decoration:none;">support@mymickey.ai</a>.',
  });

  const text = [
    `Hi ${params.name?.trim() || 'there'},`,
    '',
    'A new sign-in was detected on your My Mickey AI account:',
    `- Timestamp: ${params.timestampUtc}`,
    `- IP Address: ${params.ip}`,
    `- Location: ${params.location}`,
    `- Device / Browser: ${params.userAgent}`,
    `- Method: ${params.method || 'Email & Password'}`,
    '',
    `If this wasn't you, reset your password right away: ${base}/forgot-password`,
  ].join('\n');

  return sendResendEmail(env, {
    to: params.to,
    subject: 'New Sign-In Alert — My Mickey AI',
    html,
    text,
  });
}

/**
 * 3. Password Reset Request Email — sent with single-use token link (1-hour expiry).
 */
export async function sendPasswordResetEmail(
  env: EmailEnvMap,
  params: { to: string; name?: string; origin?: string; rawToken: string },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const resetUrl = `${base}/reset-password?token=${encodeURIComponent(params.rawToken)}`;
  const safeName = escapeHtml(params.name?.trim() || 'there');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;">
      <tr>
        <td style="padding:16px 18px;font-size:13px;line-height:1.65;color:#cbd5e1;">
          Use the single-use button below to set a new password for your <strong style="color:#f8fafc;">My Mickey AI</strong> account.
          For your security, this link expires in <strong style="color:#fcd34d;">1 hour</strong> and can only be used once.
        </td>
      </tr>
    </table>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: 'Reset your My Mickey AI password — this link expires in 1 hour.',
    badge: 'PASSWORD RESET',
    badgeColor: '#67e8f9',
    title: 'Reset Your Password',
    intro: `Hi ${safeName}, we received a request to reset the password for your My Mickey AI account.`,
    bodyHtml,
    primaryCta: { label: 'Reset Password', href: resetUrl },
    securityNote: `If you did not request a password reset, you can safely ignore this email—your password will remain unchanged.<br/><br/>Direct link: <span style="color:#94a3b8;word-break:break-all;">${escapeHtml(resetUrl)}</span>`,
  });

  const text = [
    `Hi ${params.name?.trim() || 'there'},`,
    '',
    'We received a request to reset your My Mickey AI password.',
    `Reset your password here (expires in 1 hour): ${resetUrl}`,
    '',
    'If you did not request this, you can safely ignore this email.',
  ].join('\n');

  return sendResendEmail(env, {
    to: params.to,
    subject: 'Reset Your My Mickey AI Password',
    html,
    text,
  });
}

/**
 * 4. Password Changed Confirmation Email — sent after a successful password reset.
 */
export async function sendPasswordChangedEmail(
  env: EmailEnvMap,
  params: { to: string; name?: string; origin?: string; ip: string; timestampUtc: string },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const safeName = escapeHtml(params.name?.trim() || 'there');

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;">
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;width:34%;">Updated At</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#f8fafc;">${escapeHtml(params.timestampUtc)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#94a3b8;">IP Address</td>
        <td style="padding:14px 18px;border-bottom:1px solid #222634;color:#67e8f9;">${escapeHtml(params.ip)}</td>
      </tr>
      <tr>
        <td style="padding:14px 18px;color:#94a3b8;">Active Sessions</td>
        <td style="padding:14px 18px;color:#6ee7b7;">All previous sessions signed out</td>
      </tr>
    </table>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: 'Your My Mickey AI password was successfully updated.',
    badge: 'PASSWORD UPDATED',
    badgeColor: '#6ee7b7',
    title: 'Your Password Was Changed',
    intro: `Hi ${safeName}, this confirms that your My Mickey AI password has been updated and all prior sessions were revoked for your protection.`,
    bodyHtml,
    primaryCta: { label: 'Sign In Now', href: `${base}/login` },
    securityNote:
      'If you did not make this change, contact our security support immediately at <a href="mailto:support@mymickey.ai" style="color:#67e8f9;text-decoration:none;">support@mymickey.ai</a>.',
  });

  const text = [
    `Hi ${params.name?.trim() || 'there'},`,
    '',
    'Your My Mickey AI password was successfully updated.',
    `- Updated At: ${params.timestampUtc}`,
    `- IP Address: ${params.ip}`,
    '- Previous sessions have been signed out.',
    '',
    `Sign in: ${base}/login`,
    'If you did not make this change, contact support@mymickey.ai immediately.',
  ].join('\n');

  return sendResendEmail(env, {
    to: params.to,
    subject: 'Your My Mickey AI Password Was Changed',
    html,
    text,
  });
}

/**
 * 5. Newsletter Welcome Email — sent when a visitor subscribes via the /home footer bar.
 */
export async function sendNewsletterWelcomeEmail(
  env: EmailEnvMap,
  params: { to: string; origin?: string; unsubscribeUrl?: string },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const unsubHref = params.unsubscribeUrl || `${base}/home`;

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;">
      <tr>
        <td style="padding:18px 20px;">
          <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.6px;text-transform:uppercase;color:#6ee7b7;margin-bottom:12px;">
            EXPLORE WHAT&rsquo;S WAITING INSIDE
          </div>
          <ul style="margin:0;padding:0 0 0 18px;color:#dbeafe;font-size:13.5px;line-height:1.8;">
            <li><strong style="color:#67e8f9;">Smart AI Chat (<a href="${escapeHtml(base)}/mint" style="color:#67e8f9;text-decoration:none;">/mint</a>):</strong> Real-time streaming chat, file &amp; vision analysis, image creation, and full-duplex voice calls in one sleek HUD workspace.</li>
            <li><strong style="color:#6ee7b7;">15+ Live Diagnostic Tools (<a href="${escapeHtml(base)}/tools" style="color:#6ee7b7;text-decoration:none;">/tools</a>):</strong> Real-time threat intel, WHOIS, SPF checks, port scanning, IP recon, speed tests, and market intelligence.</li>
            <li><strong style="color:#c4b5fd;">AI Lab Experiments (<a href="${escapeHtml(base)}/lab" style="color:#c4b5fd;text-decoration:none;">/lab</a>):</strong> Image Playground, Debate &amp; Battle Arenas, Future Predictor, Dream Interpreter, Music Generator, and NASA Space Explorer.</li>
          </ul>
        </td>
      </tr>
    </table>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: 'You are in! Welcome to the My Mickey AI community by Digital Friend Zone.',
    badge: 'COMMUNITY',
    badgeColor: '#6ee7b7',
    title: 'Welcome to My Mickey AI! 🚀',
    intro:
      'Thanks so much for joining the <strong style="color:#67e8f9;">My Mickey AI</strong> community by <strong style="color:#e2f1ff;">Digital Friend Zone</strong>! We&rsquo;re thrilled to have you with us — we&rsquo;ll send you fresh feature drops, new edge tools, and AI Lab releases straight to your inbox.',
    bodyHtml,
    primaryCta: { label: 'Launch My Mickey AI', href: `${base}/mint` },
    secondaryCta: { label: 'Explore Home', href: `${base}/home` },
    footerNoteHtml: `You&rsquo;re receiving this because you subscribed on <a href="${escapeHtml(base)}/home" style="color:#67e8f9;text-decoration:none;">mymickey.ai/home</a>. Want to step out anytime? <a href="${escapeHtml(unsubHref)}" style="color:#94a3b8;text-decoration:underline;">Unsubscribe here</a>.`,
  });

  const text = [
    'Welcome to My Mickey AI! 🚀',
    '',
    'Thanks for joining the My Mickey AI community by Digital Friend Zone!',
    'We will keep you posted with new features, live edge tools, and AI Lab releases.',
    '',
    'Start exploring right now:',
    `- Smart AI Chat: ${base}/mint`,
    `- 15+ Live Diagnostic Tools: ${base}/tools`,
    `- AI Lab Experiments: ${base}/lab`,
    '',
    `Launch My Mickey AI: ${base}/mint`,
    `Home: ${base}/home`,
    `Unsubscribe: ${unsubHref}`,
  ].join('\n');

  return sendResendEmail(env, {
    to: params.to,
    subject: 'Welcome to My Mickey AI! 🚀',
    html,
    text,
  });
}

/**
 * 6. Abuse / Policy Report Notification Email — notifies Trust & Safety when a report is filed via /reports.
 */
export async function sendReportNotificationEmail(
  env: EmailEnvMap,
  params: {
    referenceCode: string;
    name: string;
    email: string;
    reportType: string;
    severity: string;
    moduleOrAgent?: string;
    incidentTimestamp?: string;
    description: string;
    evidence?: string;
    actionsTaken?: string;
    contactPreference: string;
    origin?: string;
  },
): Promise<EmailSendResult> {
  const base = normalizeOrigin(params.origin);
  const recipient = getEmailEnv(env, 'REPORTS_NOTIFY_EMAIL') || 'support@mymickey.ai';

  const severityBadgeColor =
    params.severity === 'critical'
      ? '#fda4af'
      : params.severity === 'high'
        ? '#fcd34d'
        : params.severity === 'medium'
          ? '#67e8f9'
          : '#6ee7b7';

  const bodyHtml = `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:#11131b;border:1px solid #262a38;border-radius:12px;font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:12px;">
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#94a3b8;width:34%;">Reference ID</td>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#67e8f9;font-weight:700;">${escapeHtml(params.referenceCode)}</td>
      </tr>
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#94a3b8;">Reporter</td>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#f8fafc;">${escapeHtml(params.name)} &lt;${escapeHtml(params.email)}&gt;</td>
      </tr>
      <tr>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#94a3b8;">Type / Severity</td>
        <td style="padding:12px 16px;border-bottom:1px solid #222634;color:${severityBadgeColor};font-weight:700;">${escapeHtml(params.reportType)} · ${escapeHtml(params.severity.toUpperCase())}</td>
      </tr>
      ${
        params.moduleOrAgent
          ? `<tr>
              <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#94a3b8;">Module / Persona</td>
              <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#e2e8f0;">${escapeHtml(params.moduleOrAgent)}</td>
            </tr>`
          : ''
      }
      ${
        params.incidentTimestamp
          ? `<tr>
              <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#94a3b8;">Incident Time</td>
              <td style="padding:12px 16px;border-bottom:1px solid #222634;color:#e2e8f0;">${escapeHtml(params.incidentTimestamp)}</td>
            </tr>`
          : ''
      }
      <tr>
        <td style="padding:12px 16px;color:#94a3b8;">Contact Pref</td>
        <td style="padding:12px 16px;color:#cbd5e1;">${escapeHtml(params.contactPreference)}</td>
      </tr>
    </table>
    <div style="margin-top:16px;padding:16px 18px;background:#11131b;border:1px solid #262a38;border-radius:12px;">
      <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#67e8f9;margin-bottom:8px;">
        DESCRIPTION
      </div>
      <div style="color:#dbeafe;font-size:13px;line-height:1.65;white-space:pre-wrap;word-break:break-word;">${escapeHtml(params.description)}</div>
      ${
        params.evidence
          ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid #222634;">
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#c4b5fd;margin-bottom:6px;">
                EVIDENCE / REFERENCES
              </div>
              <div style="color:#cbd5e1;font-size:12.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word;">${escapeHtml(params.evidence)}</div>
            </div>`
          : ''
      }
      ${
        params.actionsTaken
          ? `<div style="margin-top:14px;padding-top:12px;border-top:1px solid #222634;">
              <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:11px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#fcd34d;margin-bottom:6px;">
                ACTIONS ALREADY TAKEN
              </div>
              <div style="color:#cbd5e1;font-size:12.5px;line-height:1.6;white-space:pre-wrap;word-break:break-word;">${escapeHtml(params.actionsTaken)}</div>
            </div>`
          : ''
      }
    </div>`;

  const html = renderHudEmailLayout({
    origin: base,
    preheader: `[${params.severity.toUpperCase()}] New My Mickey AI Report ${params.referenceCode}`,
    badge: `REPORT · ${params.severity.toUpperCase()}`,
    badgeColor: severityBadgeColor,
    title: `New Trust & Safety Report (${params.referenceCode})`,
    intro: `A new abuse, security, or policy violation report was submitted via <strong style="color:#67e8f9;">mymickey.ai/reports</strong> and persisted to D1.`,
    bodyHtml,
    primaryCta: { label: 'Open Reports Page', href: `${base}/reports` },
  });

  const text = [
    `New My Mickey AI Report: ${params.referenceCode}`,
    `Reporter: ${params.name} <${params.email}>`,
    `Type: ${params.reportType} | Severity: ${params.severity.toUpperCase()}`,
    params.moduleOrAgent ? `Module / Persona: ${params.moduleOrAgent}` : '',
    params.incidentTimestamp ? `Incident Time: ${params.incidentTimestamp}` : '',
    `Contact Preference: ${params.contactPreference}`,
    '',
    'Description:',
    params.description,
    params.evidence ? `\nEvidence:\n${params.evidence}` : '',
    params.actionsTaken ? `\nActions Taken:\n${params.actionsTaken}` : '',
  ]
    .filter(Boolean)
    .join('\n');

  return sendResendEmail(env, {
    to: recipient,
    subject: `[${params.severity.toUpperCase()}] My Mickey AI Report ${params.referenceCode} — ${params.reportType}`,
    html,
    text,
  });
}
