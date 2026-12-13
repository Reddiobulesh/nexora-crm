import dns from 'dns';
import net from 'net';
import nodemailer from 'nodemailer';
import EmailLog from '../models/EmailLog.js';

let cachedIpv4 = null;
let cachedIpv4Host = '';
let cachedIpv4At = 0;

async function resolveSmtpHostIpv4(host) {
  if (net.isIP(host)) return host;
  const now = Date.now();
  if (cachedIpv4 && cachedIpv4Host === host && now - cachedIpv4At < 5 * 60 * 1000) {
    return cachedIpv4;
  }
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
    const ips = await dns.promises.resolve4(host);
    if (ips && ips.length > 0) {
      cachedIpv4 = ips[0];
      cachedIpv4Host = host;
      cachedIpv4At = now;
      return cachedIpv4;
    }
  } catch {
    // Fallback to OS IPv4 lookup
  }
  try {
    const res = await dns.promises.lookup(host, { family: 4 });
    if (res?.address) {
      cachedIpv4 = res.address;
      cachedIpv4Host = host;
      cachedIpv4At = now;
      return cachedIpv4;
    }
  } catch {
    // Last resort return hostname
  }
  return host;
}

async function getTransporter() {
  const host = process.env.SMTP_HOST || 'smtp.gmail.com';
  const port = Number(process.env.SMTP_PORT || 465);
  const secure =
    process.env.SMTP_SECURE !== undefined
      ? process.env.SMTP_SECURE === 'true'
      : port === 465;
  const user = process.env.SMTP_USER;
  const pass = (process.env.SMTP_PASS || '').replace(/\s+/g, '');

  if (!user || !pass) return null;

  const resolvedHost = await resolveSmtpHostIpv4(host);

  return nodemailer.createTransport({
    host: resolvedHost,
    port,
    secure,
    family: 4,
    tls: {
      servername: host,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    auth: { user, pass },
  });
}

export function buildNexoraEmailHtml({ heading, badge, bodyHtml, ctaLabel, ctaUrl }) {
  return `
    <div style="font-family: 'Inter', Arial, sans-serif; background:#F5F7FB; padding:32px 16px; color:#202B3C;">
      <div style="max-width:580px; margin:0 auto; background:#FFFFFF; border:1px solid #E6EAF0; border-radius:16px; overflow:hidden;">
        <div style="background:#17243A; padding:20px 28px; display:flex; align-items:center; justify-content:space-between;">
          <span style="color:#FFFFFF; font-weight:700; font-size:18px; letter-spacing:-0.3px;">NEXORA CRM</span>
          ${
            badge
              ? `<span style="background:rgba(18,168,160,0.2); color:#12A8A0; font-size:11px; font-weight:600; padding:4px 10px; border-radius:999px;">${badge}</span>`
              : ''
          }
        </div>
        <div style="padding:28px;">
          <h2 style="margin:0 0 12px; font-size:20px; color:#202B3C;">${heading}</h2>
          <div style="font-size:14px; line-height:1.6; color:#475569;">
            ${bodyHtml}
          </div>
          ${
            ctaLabel && ctaUrl
              ? `<div style="margin-top:24px;">
                  <a href="${ctaUrl}" style="display:inline-block; background:#5367E8; color:#FFFFFF; text-decoration:none; font-weight:600; font-size:13px; padding:11px 22px; border-radius:10px;">
                    ${ctaLabel}
                  </a>
                </div>`
              : ''
          }
        </div>
        <div style="background:#F5F7FB; padding:14px 28px; border-top:1px solid #E6EAF0; font-size:11px; color:#778398;">
          Sent automatically by NEXORA CRM · Enterprise Customer Relationship Platform
        </div>
      </div>
    </div>
  `;
}

export async function sendEmail({
  to,
  subject,
  html,
  text,
  category = 'general',
  forceTestMode = false,
  campaignId = '',
}) {
  if (!to || !to.includes('@')) {
    return { ok: false, status: 'failed', error: 'Invalid recipient email.' };
  }

  // Route non-routable @nexoracrm.com demo addresses to SMTP_USER when live email is active;
  // all real recipient emails go directly to their actual inbox.
  const isPlaceholderDomain = /@nexoracrm\.(com|local)$/i.test(to.trim());
  const adminInbox = process.env.SMTP_USER && process.env.SMTP_USER.trim();
  const shouldRedirectPlaceholder =
    !forceTestMode &&
    isPlaceholderDomain &&
    Boolean(adminInbox) &&
    process.env.EMAIL_TEST_MODE !== 'true';

  const actualTo = shouldRedirectPlaceholder ? adminInbox : to;
  const actualSubject = shouldRedirectPlaceholder ? `[Demo Redirect for ${to}] ${subject}` : subject;

  const testMode =
    forceTestMode ||
    process.env.EMAIL_TEST_MODE === 'true' ||
    (isPlaceholderDomain && !shouldRedirectPlaceholder);

  if (testMode) {
    await EmailLog.create({
      to: actualTo,
      subject: actualSubject,
      category,
      status: 'test_mode',
      messageId: `test-${Date.now()}`,
      campaignId,
    }).catch(() => {});
    return { ok: true, status: 'test_mode', messageId: `test-${Date.now()}` };
  }

  const transporter = await getTransporter();
  if (!transporter) {
    await EmailLog.create({
      to: actualTo,
      subject: actualSubject,
      category,
      status: 'failed',
      error: 'SMTP credentials not configured.',
      campaignId,
    }).catch(() => {});
    return { ok: false, status: 'failed', error: 'SMTP not configured.' };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.EMAIL_FROM || process.env.SMTP_USER,
      to: actualTo,
      subject: actualSubject,
      text: text || subject,
      html:
        html ||
        buildNexoraEmailHtml({
          heading: subject,
          bodyHtml: `<p>${text || ''}</p>`,
        }),
    });

    await EmailLog.create({
      to: actualTo,
      subject: actualSubject,
      category,
      status: 'sent',
      messageId: info.messageId || '',
      campaignId,
    }).catch(() => {});

    return { ok: true, status: 'sent', messageId: info.messageId };
  } catch (err) {
    cachedIpv4 = null;
    await EmailLog.create({
      to: actualTo,
      subject: actualSubject,
      category,
      status: 'failed',
      error: err.message,
      campaignId,
    }).catch(() => {});
    return { ok: false, status: 'failed', error: err.message };
  }
}
