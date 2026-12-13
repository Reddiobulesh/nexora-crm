import crypto from 'crypto';
import User from '../models/User.js';
import Notification from '../models/Notification.js';
import { buildNexoraEmailHtml, sendEmail } from '../services/emailService.js';

export function generateOtpCode() {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(code) {
  return crypto
    .createHash('sha256')
    .update(String(code || '').trim())
    .digest('hex');
}

export async function issueOtpForAccount(account, purpose, ttlMinutes = 10) {
  const rawCode = generateOtpCode();
  account.otpCodeHash = hashOtpCode(rawCode);
  account.otpExpiresAt = new Date(Date.now() + ttlMinutes * 60 * 1000);
  account.otpPurpose = purpose;
  await account.save();
  return rawCode;
}

export function checkOtpForAccount(account, rawCode, allowedPurposes = []) {
  const cleanCode = String(rawCode || '').trim();
  if (!cleanCode || !account.otpCodeHash || !account.otpExpiresAt) {
    return { ok: false, message: 'No active OTP found. Please request a new code.' };
  }
  if (allowedPurposes.length > 0 && !allowedPurposes.includes(account.otpPurpose)) {
    return { ok: false, message: 'OTP purpose mismatch. Please request a new code.' };
  }
  if (new Date(account.otpExpiresAt).getTime() < Date.now()) {
    return { ok: false, message: 'OTP has expired. Please request a new verification code.' };
  }
  if (hashOtpCode(cleanCode) !== account.otpCodeHash) {
    return { ok: false, message: 'Invalid OTP verification code.' };
  }
  return { ok: true };
}

export async function clearOtpFields(account) {
  account.otpCodeHash = undefined;
  account.otpExpiresAt = undefined;
  account.otpPurpose = undefined;
  await account.save();
}

export async function sendOtpEmail({
  to,
  name,
  code,
  badge = 'Verification OTP',
  heading = 'Your NEXORA Verification Code',
  intro = 'Enter the 6-digit verification code below to continue.',
}) {
  return sendEmail({
    to,
    subject: `${heading} — Code: ${code}`,
    category: 'otp',
    html: buildNexoraEmailHtml({
      heading,
      badge,
      bodyHtml: `
        <p>Hello ${name || 'there'},</p>
        <p>${intro}</p>
        <div style="margin:22px 0;padding:18px 24px;border-radius:14px;background:#f8fafc;border:1px solid #e2e8f0;text-align:center;">
          <div style="font-size:11px;font-weight:700;letter-spacing:0.14em;text-transform:uppercase;color:#64748b;margin-bottom:8px;">One-Time Verification Code</div>
          <div style="font-size:32px;font-weight:800;letter-spacing:0.28em;color:#4f46e5;font-family:monospace;">${code}</div>
          <div style="font-size:12px;color:#64748b;margin-top:8px;">Valid for 10 minutes. Do not share this code with anyone.</div>
        </div>
      `,
    }),
  });
}

export async function notifyAdminsApprovalRequest({
  accountName,
  accountEmail,
  accountRoleLabel,
  accountType,
  extraInfo = '',
  io = null,
}) {
  const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
  const admins = await User.find({
    role: 'admin',
    status: 'Active',
    approvalStatus: 'approved',
  });

  for (const admin of admins) {
    await Notification.create({
      recipientType: 'staff',
      recipientUserId: admin._id,
      category: 'Approvals',
      title: `Approval Required: ${accountName}`,
      message: `${accountName} (${accountEmail}) registered as ${accountRoleLabel} and is awaiting admin approval.`,
      link: '/employees',
    }).catch(() => {});

    sendEmail({
      to: admin.email,
      subject: `Admin Approval Required: ${accountName} (${accountRoleLabel})`,
      category: 'approval',
      html: buildNexoraEmailHtml({
        heading: 'New Account Awaiting Admin Approval',
        badge: 'Admin Action Required',
        bodyHtml: `
          <p>Hello ${admin.name},</p>
          <p>A new <strong>${accountType === 'customer' ? 'Customer Portal' : 'CRM Staff'}</strong> account has registered and requires your approval before sign-in is permitted:</p>
          <ul style="padding-left:18px;line-height:1.7;">
            <li><strong>Name:</strong> ${accountName}</li>
            <li><strong>Email:</strong> ${accountEmail}</li>
            <li><strong>Requested Role:</strong> ${accountRoleLabel}</li>
            ${extraInfo ? `<li><strong>Details:</strong> ${extraInfo}</li>` : ''}
          </ul>
          <p>Sign in to NEXORA CRM and open <strong>Team &amp; Access</strong> to approve or reject this request.</p>
        `,
        ctaLabel: 'Review Pending Approvals',
        ctaUrl: `${clientUrl}/employees`,
      }),
    }).catch(() => {});
  }

  if (io) {
    io.emit('crm:sync', { entity: 'approval', action: 'requested' });
  }
}

export async function sendLoginAlertEmail({ to, name, roleLabel, methodLabel }) {
  const timestamp = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  return sendEmail({
    to,
    subject: `NEXORA Security Alert — Verified Sign-In (${roleLabel})`,
    category: 'login_alert',
    html: buildNexoraEmailHtml({
      heading: 'Verified Sign-In Alert',
      badge: 'Security Notice',
      bodyHtml: `
        <p>Hello ${name},</p>
        <p>Your <strong>NEXORA CRM</strong> account signed in successfully after OTP verification.</p>
        <ul style="padding-left:18px;line-height:1.7;">
          <li><strong>Account:</strong> ${to}</li>
          <li><strong>Portal Role:</strong> ${roleLabel}</li>
          <li><strong>Method:</strong> ${methodLabel}</li>
          <li><strong>Timestamp:</strong> ${timestamp}</li>
        </ul>
        <p>If this was not you, reset your password immediately or contact your Administrator.</p>
      `,
    }),
  });
}
