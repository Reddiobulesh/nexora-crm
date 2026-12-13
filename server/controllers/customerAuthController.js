import crypto from 'crypto';
import User from '../models/User.js';
import CustomerAccount from '../models/CustomerAccount.js';
import Customer from '../models/Customer.js';
import Notification from '../models/Notification.js';
import { signAuthToken } from '../middleware/authMiddleware.js';
import { buildNexoraEmailHtml, sendEmail } from '../services/emailService.js';
import {
  checkOtpForAccount,
  clearOtpFields,
  issueOtpForAccount,
  notifyAdminsApprovalRequest,
  sendLoginAlertEmail,
  sendOtpEmail,
} from '../utils/otpHelper.js';

function sanitizeCustomer(doc) {
  return {
    _id: doc._id,
    name: doc.name,
    email: doc.email,
    phone: doc.phone,
    company: doc.company,
    jobTitle: doc.jobTitle,
    address: doc.address,
    industry: doc.industry,
    role: 'customer',
    accountType: 'customer',
    assignedSalesRep: doc.assignedSalesRep || null,
    customerRecordId: doc.customerRecordId || null,
    notificationPrefs: doc.notificationPrefs,
    emailVerified: doc.emailVerified,
    approvalStatus: doc.approvalStatus,
    createdAt: doc.createdAt,
  };
}

export async function registerCustomer(req, res, next) {
  try {
    const { name, email, password, company, phone, jobTitle, industry } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await CustomerAccount.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'An account with this email already exists.' });
    }

    // Smart assignment: pick an active sales executive (balanced by customer count)
    const salesReps = await User.find({
      role: 'sales_executive',
      status: 'Active',
    }).sort({ createdAt: 1 });

    let assignedRep = salesReps[0] || null;
    if (salesReps.length > 1) {
      const counts = await Promise.all(
        salesReps.map((rep) =>
          CustomerAccount.countDocuments({ assignedSalesRep: rep._id })
        )
      );
      const minIdx = counts.indexOf(Math.min(...counts));
      assignedRep = salesReps[minIdx];
    }

    const portalAccount = await CustomerAccount.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      company: company.trim(),
      phone: phone?.trim() || '',
      jobTitle: jobTitle?.trim() || '',
      industry: industry?.trim() || 'Technology',
      assignedSalesRep: assignedRep?._id || null,
      emailVerified: false,
      approvalStatus: 'pending',
    });

    // Link or create internal CRM Customer record so internal CRM & portal stay unified
    let crmCustomer = await Customer.findOne({ email: normalizedEmail });
    if (!crmCustomer) {
      crmCustomer = await Customer.create({
        name: portalAccount.name,
        email: normalizedEmail,
        phone: portalAccount.phone,
        company: portalAccount.company,
        industry: portalAccount.industry,
        category: 'Mid-Market',
        segment: 'Mid-Market',
        assignedTo: assignedRep?._id || null,
        portalAccountId: portalAccount._id,
        notes: 'Registered via Customer Portal (pending email OTP & admin approval).',
      });
    } else {
      crmCustomer.portalAccountId = portalAccount._id;
      if (!crmCustomer.assignedTo && assignedRep) {
        crmCustomer.assignedTo = assignedRep._id;
      }
      await crmCustomer.save();
    }

    portalAccount.customerRecordId = crmCustomer._id;
    const otpCode = await issueOtpForAccount(portalAccount, 'register');

    await Notification.create({
      recipientType: 'customer',
      recipientCustomerId: portalAccount._id,
      category: 'Welcome',
      title: 'Verify Your Email Address',
      message:
        'Enter the 6-digit OTP sent to your email. Your account will be active once approved by an Administrator.',
      link: '/portal/dashboard',
    });

    if (assignedRep) {
      await Notification.create({
        recipientType: 'staff',
        recipientUserId: assignedRep._id,
        category: 'Customers',
        title: 'New Portal Customer Registered',
        message: `${portalAccount.name} (${portalAccount.company}) registered and is awaiting verification/approval.`,
        link: '/customers',
      });
    }

    await sendOtpEmail({
      to: portalAccount.email,
      name: portalAccount.name,
      code: otpCode,
      badge: 'Registration OTP',
      heading: 'Verify Your NEXORA Customer Portal Email',
      intro: `Thank you for registering <strong>${portalAccount.company}</strong>. Enter the 6-digit code below to verify your email address. After verification, an Administrator will approve your login access.`,
    });

    await notifyAdminsApprovalRequest({
      accountName: portalAccount.name,
      accountEmail: portalAccount.email,
      accountRoleLabel: 'Customer Portal',
      accountType: 'customer',
      extraInfo: `Company: ${portalAccount.company}`,
      io: req.app.get('io'),
    });

    return res.status(201).json({
      requiresVerification: true,
      email: portalAccount.email,
      approvalStatus: portalAccount.approvalStatus,
      message:
        'Registration OTP sent to your email. Verify your email and wait for Admin approval before logging in.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyCustomerRegistrationOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { otp } = req.body;
    const account = await CustomerAccount.findOne({ email }).select(
      '+otpCodeHash +otpExpiresAt +otpPurpose'
    );
    if (!account) {
      return res.status(404).json({ message: 'Customer account not found.' });
    }

    const check = checkOtpForAccount(account, otp, ['register']);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    account.emailVerified = true;
    await clearOtpFields(account);

    sendEmail({
      to: account.email,
      subject: 'Email Verified — NEXORA Customer Portal Pending Admin Approval',
      category: 'approval',
      html: buildNexoraEmailHtml({
        heading: 'Email Verified Successfully',
        badge: 'Awaiting Admin Approval',
        bodyHtml: `
          <p>Hello ${account.name},</p>
          <p>Your email address is now verified. Your Customer Portal access for <strong>${account.company}</strong> is currently pending Administrator approval.</p>
          <p>You will receive an email confirmation as soon as an Admin approves your account.</p>
        `,
      }),
    }).catch(() => {});

    return res.json({
      verified: true,
      approvalStatus: account.approvalStatus,
      message:
        account.approvalStatus === 'approved'
          ? 'Email verified! You may sign in now.'
          : 'Email verified! Waiting for Admin approval before sign-in.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function loginCustomer(req, res, next) {
  try {
    const { email, password, otp } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const account = await CustomerAccount.findOne({ email: normalizedEmail })
      .select('+password +otpCodeHash +otpExpiresAt +otpPurpose')
      .populate('assignedSalesRep', 'name email phone jobTitle department');

    if (!account || !account.isActive) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    const valid = await account.comparePassword(password);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!account.emailVerified) {
      const regOtp = await issueOtpForAccount(account, 'register');
      await sendOtpEmail({
        to: account.email,
        name: account.name,
        code: regOtp,
        badge: 'Email Verification Required',
        heading: 'Verify Your Email to Continue',
        intro: 'Your email address is not verified yet. Enter this 6-digit OTP to verify your email.',
      });
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        email: account.email,
        message: 'Email not verified. A verification OTP has been sent to your email.',
      });
    }

    if (account.approvalStatus === 'pending') {
      return res.status(403).json({
        code: 'APPROVAL_PENDING',
        message:
          'Your account is pending Administrator approval. You will receive an email once approved.',
      });
    }

    if (account.approvalStatus === 'rejected') {
      return res.status(403).json({
        code: 'APPROVAL_REJECTED',
        message: 'Your account registration was rejected by an Administrator.',
      });
    }

    // 2-Step Login Verification via Email OTP
    if (!otp) {
      const loginOtp = await issueOtpForAccount(account, 'login');
      await sendOtpEmail({
        to: account.email,
        name: account.name,
        code: loginOtp,
        badge: 'Login Verification',
        heading: 'Verify Your NEXORA Customer Portal Sign-In',
        intro:
          'We verified your password. Enter this 6-digit Login Verification OTP sent to your email to complete sign-in.',
      });
      return res.json({
        requiresOtp: true,
        email: account.email,
        message: 'Login verification OTP sent to your email.',
      });
    }

    const check = checkOtpForAccount(account, otp, ['login']);
    if (!check.ok) {
      return res.status(401).json({ message: check.message });
    }

    await clearOtpFields(account);
    account.lastLogin = new Date();
    await account.save();

    sendLoginAlertEmail({
      to: account.email,
      name: account.name,
      roleLabel: 'Customer Portal',
      methodLabel: 'Password + Email OTP Verification',
    }).catch(() => {});

    const token = signAuthToken({
      id: account._id,
      accountType: 'customer',
      role: 'customer',
    });

    return res.json({
      token,
      customer: sanitizeCustomer(account),
    });
  } catch (err) {
    return next(err);
  }
}

export async function sendCustomerLoginOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const purpose = req.body.purpose === 'register' ? 'register' : 'login';
    const account = await CustomerAccount.findOne({ email });

    if (!account || !account.isActive) {
      return res.status(404).json({ message: 'No active customer account found for this email.' });
    }

    if (purpose === 'login') {
      if (!account.emailVerified) {
        return res.status(403).json({
          code: 'EMAIL_NOT_VERIFIED',
          message: 'Please verify your email address before requesting a login OTP.',
        });
      }
      if (account.approvalStatus !== 'approved') {
        return res.status(403).json({
          code: account.approvalStatus === 'rejected' ? 'APPROVAL_REJECTED' : 'APPROVAL_PENDING',
          message:
            account.approvalStatus === 'rejected'
              ? 'Your account registration was rejected by an Administrator.'
              : 'Your account is pending Administrator approval.',
        });
      }
    }

    const code = await issueOtpForAccount(account, purpose);
    await sendOtpEmail({
      to: account.email,
      name: account.name,
      code,
      badge: purpose === 'register' ? 'Verification OTP' : 'OTP Login',
      heading:
        purpose === 'register'
          ? 'Verify Your NEXORA Customer Portal Email'
          : 'Your NEXORA Customer Portal Login OTP',
      intro:
        purpose === 'register'
          ? 'Use this 6-digit code to verify your registration email.'
          : 'Use this 6-digit one-time code to sign in to your NEXORA Customer Portal.',
    });

    return res.json({
      ok: true,
      email: account.email,
      message: 'OTP sent to your email address.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyCustomerLoginOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { otp } = req.body;

    const account = await CustomerAccount.findOne({ email })
      .select('+otpCodeHash +otpExpiresAt +otpPurpose')
      .populate('assignedSalesRep', 'name email phone jobTitle department');

    if (!account || !account.isActive) {
      return res.status(401).json({ message: 'Invalid account or OTP.' });
    }
    if (!account.emailVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address first.',
      });
    }
    if (account.approvalStatus !== 'approved') {
      return res.status(403).json({
        code: account.approvalStatus === 'rejected' ? 'APPROVAL_REJECTED' : 'APPROVAL_PENDING',
        message:
          account.approvalStatus === 'rejected'
            ? 'Your account registration was rejected by an Administrator.'
            : 'Your account is pending Administrator approval.',
      });
    }

    const check = checkOtpForAccount(account, otp, ['login']);
    if (!check.ok) {
      return res.status(401).json({ message: check.message });
    }

    await clearOtpFields(account);
    account.lastLogin = new Date();
    await account.save();

    sendLoginAlertEmail({
      to: account.email,
      name: account.name,
      roleLabel: 'Customer Portal',
      methodLabel: 'Email OTP Verification',
    }).catch(() => {});

    const token = signAuthToken({
      id: account._id,
      accountType: 'customer',
      role: 'customer',
    });

    return res.json({
      token,
      customer: sanitizeCustomer(account),
    });
  } catch (err) {
    return next(err);
  }
}

export async function getCustomerMe(req, res) {
  return res.json({ customer: sanitizeCustomer(req.customer) });
}

export async function forgotPasswordCustomer(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const account = await CustomerAccount.findOne({ email });

    if (!account) {
      return res.json({
        message:
          'If an account exists for that email, a password reset link has been sent.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');

    account.resetPasswordToken = hashedToken;
    account.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await account.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/portal/reset-password?token=${rawToken}`;

    const mailResult = await sendEmail({
      to: account.email,
      subject: 'NEXORA Customer Portal — Password Reset Request',
      category: 'password_reset',
      html: buildNexoraEmailHtml({
        heading: 'Reset Your Customer Portal Password',
        badge: 'Security',
        bodyHtml: `
          <p>Hello ${account.name},</p>
          <p>We received a request to reset the password for your NEXORA Customer Portal account. This link expires in 1 hour.</p>
          <p style="font-size:12px; color:#778398;">If you did not request this, you can safely ignore this email.</p>
        `,
        ctaLabel: 'Reset Password',
        ctaUrl: resetUrl,
      }),
    });

    return res.json({
      message: 'Password reset email sent. Check your inbox.',
      emailStatus: mailResult.status,
    });
  } catch (err) {
    return next(err);
  }
}

export async function resetPasswordCustomer(req, res, next) {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto
      .createHash('sha256')
      .update(token)
      .digest('hex');

    const account = await CustomerAccount.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!account) {
      return res
        .status(400)
        .json({ message: 'Reset token is invalid or has expired.' });
    }

    account.password = password;
    account.resetPasswordToken = undefined;
    account.resetPasswordExpires = undefined;
    await account.save();

    return res.json({
      message: 'Password updated successfully. You can now sign in.',
    });
  } catch (err) {
    return next(err);
  }
}
