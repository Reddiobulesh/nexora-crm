import crypto from 'crypto';
import User from '../models/User.js';
import CustomerAccount from '../models/CustomerAccount.js';
import Lead from '../models/Lead.js';
import Customer from '../models/Customer.js';
import Deal from '../models/Deal.js';
import Task from '../models/Task.js';
import Ticket from '../models/Ticket.js';
import Activity from '../models/Activity.js';
import Notification from '../models/Notification.js';
import EmailLog from '../models/EmailLog.js';
import Announcement from '../models/Announcement.js';
import { signAuthToken } from '../middleware/authMiddleware.js';
import { buildNexoraEmailHtml, sendEmail } from '../services/emailService.js';
import { ensureSalesRepStarterData } from '../utils/seedDatabase.js';
import {
  checkOtpForAccount,
  clearOtpFields,
  issueOtpForAccount,
  notifyAdminsApprovalRequest,
  sendLoginAlertEmail,
  sendOtpEmail,
} from '../utils/otpHelper.js';

function emitPortalSync(req, event, payload) {
  const io = req.app.get('io');
  if (io) io.emit(event, payload);
}

// --- INTERNAL STAFF AUTH ---
export async function staffRegister(req, res, next) {
  try {
    const { name, email, password, role, jobTitle, department, phone } = req.body;
    const normalizedEmail = email.trim().toLowerCase();

    const existing = await User.findOne({ email: normalizedEmail });
    if (existing) {
      return res
        .status(409)
        .json({ message: 'A staff account with this email already exists.' });
    }

    const allowedRoles = ['admin', 'sales_executive', 'marketing_manager'];
    const selectedRole = allowedRoles.includes(role) ? role : 'sales_executive';

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: selectedRole,
      jobTitle: jobTitle?.trim() || 'CRM Specialist',
      department: department?.trim() || 'Revenue Operations',
      phone: phone?.trim() || '',
      status: 'Active',
      emailVerified: false,
      approvalStatus: 'pending',
    });

    const otpCode = await issueOtpForAccount(user, 'register');

    await sendOtpEmail({
      to: user.email,
      name: user.name,
      code: otpCode,
      badge: 'Staff Email OTP',
      heading: 'Verify Your NEXORA Staff Account',
      intro:
        'Thank you for registering with NEXORA CRM. Enter the 6-digit OTP below to verify your email. An Administrator will review and approve your login request.',
    });

    await notifyAdminsApprovalRequest({
      accountName: user.name,
      accountEmail: user.email,
      accountRoleLabel: selectedRole.replace('_', ' '),
      accountType: 'staff',
      extraInfo: `Department: ${user.department} · Title: ${user.jobTitle}`,
      io: req.app.get('io'),
    });

    return res.status(201).json({
      requiresVerification: true,
      email: user.email,
      approvalStatus: user.approvalStatus,
      message:
        'Registration OTP sent to your email. Verify your email and wait for Admin approval.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyStaffRegistrationOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { otp } = req.body;
    const user = await User.findOne({ email }).select(
      '+otpCodeHash +otpExpiresAt +otpPurpose'
    );
    if (!user) {
      return res.status(404).json({ message: 'Staff account not found.' });
    }

    const check = checkOtpForAccount(user, otp, ['register']);
    if (!check.ok) {
      return res.status(400).json({ message: check.message });
    }

    user.emailVerified = true;
    await clearOtpFields(user);

    sendEmail({
      to: user.email,
      subject: 'Email Verified — NEXORA Staff Account Pending Admin Approval',
      category: 'approval',
      html: buildNexoraEmailHtml({
        heading: 'Email Verified Successfully',
        badge: 'Pending Admin Approval',
        bodyHtml: `
          <p>Hello ${user.name},</p>
          <p>Your staff email is verified. Your account is currently awaiting Administrator approval before sign-in is enabled.</p>
          <p>You will receive an email as soon as an Admin approves your access.</p>
        `,
      }),
    }).catch(() => {});

    return res.json({
      verified: true,
      approvalStatus: user.approvalStatus,
      message:
        user.approvalStatus === 'approved'
          ? 'Email verified! You can sign in now.'
          : 'Email verified! Awaiting Admin approval.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function staffLogin(req, res, next) {
  try {
    const { email, password, otp } = req.body;
    const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
      '+password +otpCodeHash +otpExpiresAt +otpPurpose'
    );
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }
    const ok = await user.comparePassword(password);
    if (!ok) {
      return res.status(401).json({ message: 'Invalid email or password.' });
    }

    if (!user.emailVerified) {
      const regOtp = await issueOtpForAccount(user, 'register');
      await sendOtpEmail({
        to: user.email,
        name: user.name,
        code: regOtp,
        badge: 'Email Verification Required',
        heading: 'Verify Your Staff Email Address',
        intro: 'Your email address is not verified yet. Enter this 6-digit OTP to verify it.',
      });
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        email: user.email,
        message: 'Email not verified. A verification OTP has been sent to your email.',
      });
    }

    if (user.approvalStatus === 'pending') {
      return res.status(403).json({
        code: 'APPROVAL_PENDING',
        message:
          'Your staff account is pending Administrator approval. You will receive an email once approved.',
      });
    }

    if (user.approvalStatus === 'rejected') {
      return res.status(403).json({
        code: 'APPROVAL_REJECTED',
        message: 'Your staff account request was rejected by an Administrator.',
      });
    }

    // Admin signs in directly with verified email + default/custom password (unless OTP explicitly supplied),
    // while Sales & Marketing enforce 2-Step Email OTP Login Verification.
    if (user.role === 'admin' && !otp) {
      await clearOtpFields(user);
      sendLoginAlertEmail({
        to: user.email,
        name: user.name,
        roleLabel: 'Administrator',
        methodLabel: 'Default Password Sign-In',
      }).catch(() => {});

      const token = signAuthToken({
        id: user._id,
        accountType: 'staff',
        role: user.role,
      });

      const safeUser = user.toObject();
      delete safeUser.password;
      delete safeUser.otpCodeHash;
      delete safeUser.otpExpiresAt;
      delete safeUser.otpPurpose;
      return res.json({ token, user: safeUser });
    }

    // 2-Step Login Verification via Email OTP (Sales Executive, Marketing Manager)
    if (!otp) {
      const loginOtp = await issueOtpForAccount(user, 'login');
      await sendOtpEmail({
        to: user.email,
        name: user.name,
        code: loginOtp,
        badge: 'Login Verification',
        heading: 'Verify Your NEXORA CRM Staff Sign-In',
        intro:
          'Your credentials matched. Enter this 6-digit Login Verification OTP sent to your email to unlock your workspace.',
      });
      return res.json({
        requiresOtp: true,
        email: user.email,
        message: 'Login verification OTP sent to your email.',
      });
    }

    const check = checkOtpForAccount(user, otp, ['login']);
    if (!check.ok) {
      return res.status(401).json({ message: check.message });
    }

    await clearOtpFields(user);

    sendLoginAlertEmail({
      to: user.email,
      name: user.name,
      roleLabel: user.role.replace('_', ' '),
      methodLabel: 'Password + Email OTP Verification',
    }).catch(() => {});

    const token = signAuthToken({
      id: user._id,
      accountType: 'staff',
      role: user.role,
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.otpCodeHash;
    delete safeUser.otpExpiresAt;
    delete safeUser.otpPurpose;
    return res.json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
}

export async function sendStaffLoginOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const purpose = req.body.purpose === 'register' ? 'register' : 'login';
    const user = await User.findOne({ email });

    if (!user || user.status !== 'Active') {
      return res.status(404).json({ message: 'No active staff account found for this email.' });
    }

    if (purpose === 'login') {
      if (!user.emailVerified) {
        return res.status(403).json({
          code: 'EMAIL_NOT_VERIFIED',
          message: 'Please verify your email address before requesting a login OTP.',
        });
      }
      if (user.approvalStatus !== 'approved') {
        return res.status(403).json({
          code: user.approvalStatus === 'rejected' ? 'APPROVAL_REJECTED' : 'APPROVAL_PENDING',
          message:
            user.approvalStatus === 'rejected'
              ? 'Your account registration was rejected by an Administrator.'
              : 'Your account is pending Administrator approval.',
        });
      }
    }

    const code = await issueOtpForAccount(user, purpose);
    await sendOtpEmail({
      to: user.email,
      name: user.name,
      code,
      badge: purpose === 'register' ? 'Verification OTP' : 'OTP Login',
      heading:
        purpose === 'register'
          ? 'Verify Your NEXORA Staff Email'
          : 'Your NEXORA CRM Login OTP',
      intro:
        purpose === 'register'
          ? 'Enter this 6-digit code to verify your staff email address.'
          : 'Enter this 6-digit one-time code to sign in to NEXORA CRM.',
    });

    return res.json({
      ok: true,
      email: user.email,
      message: 'OTP sent to your email address.',
    });
  } catch (err) {
    return next(err);
  }
}

export async function verifyStaffLoginOtp(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const { otp } = req.body;
    const user = await User.findOne({ email }).select(
      '+otpCodeHash +otpExpiresAt +otpPurpose'
    );
    if (!user || user.status !== 'Active') {
      return res.status(401).json({ message: 'Invalid staff account or OTP.' });
    }
    if (!user.emailVerified) {
      return res.status(403).json({
        code: 'EMAIL_NOT_VERIFIED',
        message: 'Please verify your email address first.',
      });
    }
    if (user.approvalStatus !== 'approved') {
      return res.status(403).json({
        code: user.approvalStatus === 'rejected' ? 'APPROVAL_REJECTED' : 'APPROVAL_PENDING',
        message:
          user.approvalStatus === 'rejected'
            ? 'Your account registration was rejected by an Administrator.'
            : 'Your account is pending Administrator approval.',
      });
    }

    const check = checkOtpForAccount(user, otp, ['login']);
    if (!check.ok) {
      return res.status(401).json({ message: check.message });
    }

    await clearOtpFields(user);

    sendLoginAlertEmail({
      to: user.email,
      name: user.name,
      roleLabel: user.role.replace('_', ' '),
      methodLabel: 'Email OTP Verification',
    }).catch(() => {});

    const token = signAuthToken({
      id: user._id,
      accountType: 'staff',
      role: user.role,
    });

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.otpCodeHash;
    delete safeUser.otpExpiresAt;
    delete safeUser.otpPurpose;
    return res.json({ token, user: safeUser });
  } catch (err) {
    return next(err);
  }
}

export async function staffMe(req, res) {
  return res.json({ user: req.user });
}

export async function staffUpdateProfile(req, res, next) {
  try {
    const user = await User.findById(req.user._id);
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const { name, phone, jobTitle, department } = req.body;
    if (name !== undefined && name.trim()) user.name = name.trim();
    if (phone !== undefined) user.phone = phone.trim();
    if (jobTitle !== undefined) user.jobTitle = jobTitle.trim();
    if (department !== undefined) user.department = department.trim();

    await user.save();

    const safeUser = user.toObject();
    delete safeUser.password;
    delete safeUser.otpCodeHash;
    delete safeUser.otpExpiresAt;
    delete safeUser.otpPurpose;

    emitPortalSync(req, 'crm:sync', { entity: 'user', action: 'profile_updated' });
    return res.json({ user: safeUser, message: 'Profile updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

export async function staffChangePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');
    if (!user) return res.status(404).json({ message: 'User not found.' });

    const matched = await user.comparePassword(currentPassword);
    if (!matched) {
      return res.status(400).json({ message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    await user.save();

    sendEmail({
      to: user.email,
      subject: 'NEXORA CRM — Password Changed Confirmation',
      category: 'password_reset',
      html: buildNexoraEmailHtml({
        heading: 'Your Password Was Changed',
        badge: 'Security Notice',
        bodyHtml: `<p>Hello ${user.name},</p><p>Your NEXORA CRM account password was changed cleanly from your Profile &amp; Security settings. If this was not you, contact an Administrator immediately.</p>`,
      }),
    }).catch(() => {});

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

export async function staffForgotPassword(req, res, next) {
  try {
    const email = req.body.email?.trim().toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      return res.json({
        message:
          'If an account exists for that email, a password reset link has been sent.',
      });
    }

    const rawToken = crypto.randomBytes(32).toString('hex');
    user.resetPasswordToken = crypto
      .createHash('sha256')
      .update(rawToken)
      .digest('hex');
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000);
    await user.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    const mailResult = await sendEmail({
      to: user.email,
      subject: 'NEXORA CRM — Staff Password Reset Request',
      category: 'password_reset',
      html: buildNexoraEmailHtml({
        heading: 'Reset Your NEXORA CRM Password',
        badge: 'Security',
        bodyHtml: `
          <p>Hello ${user.name},</p>
          <p>Use the button below to reset your NEXORA CRM password. This link expires in 1 hour.</p>
        `,
        ctaLabel: 'Reset Password',
        ctaUrl: resetUrl,
      }),
    });

    return res.json({
      message: 'Password reset link sent to your email.',
      emailStatus: mailResult.status,
    });
  } catch (err) {
    return next(err);
  }
}

export async function staffResetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const hashed = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashed,
      resetPasswordExpires: { $gt: new Date() },
    }).select('+resetPasswordToken +resetPasswordExpires');

    if (!user) {
      return res
        .status(400)
        .json({ message: 'Reset token is invalid or has expired.' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    sendEmail({
      to: user.email,
      subject: 'NEXORA CRM — Password Updated Confirmation',
      category: 'password_reset',
      html: buildNexoraEmailHtml({
        heading: 'Your Password Has Been Updated',
        badge: 'Security Notice',
        bodyHtml: `<p>Hello ${user.name},</p><p>Your NEXORA CRM password was updated successfully. If you did not perform this change, contact your Administrator immediately.</p>`,
      }),
    }).catch(() => {});

    return res.json({ message: 'Password updated successfully.' });
  } catch (err) {
    return next(err);
  }
}

// --- INTERNAL CRM SYNC SNAPSHOT & CRUD ---
export async function getCrmSnapshot(req, res, next) {
  try {
    const isSales = req.user.role === 'sales_executive';
    if (isSales) {
      const [myLeadCount, myDealCount, myCustCount] = await Promise.all([
        Lead.countDocuments({ assignedTo: req.user._id }),
        Deal.countDocuments({ assignedTo: req.user._id }),
        Customer.countDocuments({ assignedTo: req.user._id }),
      ]);
      if (myLeadCount === 0 && myDealCount === 0 && myCustCount === 0) {
        await ensureSalesRepStarterData(req.user);
      }
    }

    const repFilter = isSales ? { assignedTo: req.user._id } : {};

    const [leads, customers, deals, tasks, tickets, activities, users, notifications] =
      await Promise.all([
        Lead.find(repFilter).sort({ createdAt: -1 }),
        Customer.find(repFilter).sort({ createdAt: -1 }),
        Deal.find(repFilter).sort({ createdAt: -1 }),
        Task.find(repFilter).sort({ dueDate: 1, dueTime: 1 }),
        Ticket.find({}).sort({ createdAt: -1 }),
        Activity.find({}).sort({ createdAt: -1 }).limit(100),
        User.find({}).sort({ createdAt: 1 }),
        Notification.find({
          recipientType: 'staff',
          $or: [
            { recipientUserId: req.user._id },
            { recipientUserId: null },
          ],
        })
          .sort({ createdAt: -1 })
          .limit(30),
      ]);

    return res.json({
      leads,
      customers,
      deals,
      tasks,
      tickets,
      activities,
      users,
      notifications,
    });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffLead(req, res, next) {
  try {
    const lead = await Lead.create({
      ...req.body,
      assignedTo: req.body.assignedTo || req.user._id,
    });

    const assignedRep = lead.assignedTo
      ? await User.findById(lead.assignedTo).catch(() => null)
      : req.user;

    if (lead.email) {
      sendEmail({
        to: lead.email,
        subject: `Welcome to NEXORA CRM, ${lead.name}`,
        category: 'welcome',
        html: buildNexoraEmailHtml({
          heading: `Thank you for connecting with NEXORA CRM`,
          badge: 'New Lead',
          bodyHtml: `
            <p>Hi ${lead.name},</p>
            <p>Thank you for your interest in NEXORA CRM for <strong>${lead.company || 'your team'}</strong>.</p>
            <p>Your account representative <strong>${assignedRep?.name || req.user.name}</strong> will follow up with you shortly.</p>
          `,
        }),
      }).catch(() => {});
    }

    if (assignedRep?.email) {
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      sendEmail({
        to: assignedRep.email,
        subject: `New Lead Assigned: ${lead.name} (${lead.company || 'Prospect'})`,
        category: 'enquiry',
        html: buildNexoraEmailHtml({
          heading: 'New Lead Assigned to You',
          badge: lead.priority || 'Lead',
          bodyHtml: `
            <p>Hello ${assignedRep.name},</p>
            <p>Lead <strong>${lead.name}</strong> (${lead.email || 'No email'}) from <strong>${lead.company || 'N/A'}</strong> has been assigned to you.</p>
            <p>Expected Value: <strong>$${Number(lead.expectedValue || 0).toLocaleString()}</strong></p>
          `,
          ctaLabel: 'View Leads',
          ctaUrl: `${clientUrl}/leads`,
        }),
      }).catch(() => {});
    }

    return res.status(201).json({ lead });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffLead(req, res, next) {
  try {
    const existing = await Lead.findById(req.params.id);
    if (!existing) return res.status(404).json({ message: 'Lead not found.' });

    const prevStatus = existing.status;
    const prevAssigned = String(existing.assignedTo || '');
    Object.assign(existing, req.body);
    await existing.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    // Email newly assigned Sales / Marketing user if owner changed
    if (existing.assignedTo && String(existing.assignedTo) !== prevAssigned) {
      const newRep = await User.findById(existing.assignedTo).catch(() => null);
      if (newRep?.email) {
        sendEmail({
          to: newRep.email,
          subject: `Lead Assigned: ${existing.name} (${existing.company || 'Prospect'})`,
          category: 'enquiry',
          html: buildNexoraEmailHtml({
            heading: 'A Lead Was Assigned to You',
            badge: existing.status,
            bodyHtml: `
              <p>Hello ${newRep.name},</p>
              <p><strong>${req.user.name}</strong> assigned lead <strong>${existing.name}</strong> (${existing.email || ''}) to you.</p>
            `,
            ctaLabel: 'Open Leads',
            ctaUrl: `${clientUrl}/leads`,
          }),
        }).catch(() => {});
      }
    }

    // Integration: If linked to a portal customer OR has lead email and status changed, notify recipient!
    if (req.body.status && req.body.status !== prevStatus) {
      if (existing.submittedByCustomer) {
        await Activity.create({
          type: 'Enquiry',
          subject: `Enquiry Status Updated: ${existing.status}`,
          description: `${existing.enquirySubject || existing.company} moved from ${prevStatus} to ${existing.status}.`,
          relatedType: 'Lead',
          relatedId: String(existing._id),
          relatedName: existing.company,
          customerAccountId: existing.submittedByCustomer,
          performedBy: req.user.name,
          visibleToCustomer: true,
        });

        await Notification.create({
          recipientType: 'customer',
          recipientCustomerId: existing.submittedByCustomer,
          category: 'Enquiries',
          title: `Enquiry Status: ${existing.status}`,
          message: `Your enquiry "${existing.enquirySubject || existing.serviceInterest}" is now ${existing.status}.`,
          link: '/portal/enquiries',
        });

        emitPortalSync(req, 'portal:sync', {
          type: 'enquiry.updated',
          customerAccountId: existing.submittedByCustomer,
        });
      }

      const custAcct = existing.submittedByCustomer
        ? await CustomerAccount.findById(existing.submittedByCustomer).catch(() => null)
        : null;
      const recipientEmail = custAcct?.email || existing.email;
      const recipientName = custAcct?.name || existing.name;
      if (recipientEmail) {
        sendEmail({
          to: recipientEmail,
          subject: `Enquiry / Lead Update: ${existing.status}`,
          category: 'enquiry',
          html: buildNexoraEmailHtml({
            heading: `Your Status is Now ${existing.status}`,
            badge: existing.status,
            bodyHtml: `
              <p>Hi ${recipientName},</p>
              <p>Your enquiry <strong>${existing.enquirySubject || existing.serviceInterest || existing.company}</strong> was updated to <strong>${existing.status}</strong> by ${req.user.name}.</p>
            `,
            ctaLabel: custAcct ? 'View in Customer Portal' : undefined,
            ctaUrl: custAcct ? `${clientUrl}/portal/enquiries` : undefined,
          }),
        }).catch(() => {});
      }
    }

    return res.json({ lead: existing });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffDeal(req, res, next) {
  try {
    let customerAccountId = req.body.customerAccountId || null;
    const linkedCustomer = req.body.customerId
      ? await Customer.findById(req.body.customerId).catch(() => null)
      : null;
    if (!customerAccountId && linkedCustomer?.portalAccountId) {
      customerAccountId = linkedCustomer.portalAccountId;
    }

    const deal = await Deal.create({
      ...req.body,
      customerAccountId,
      assignedTo: req.body.assignedTo || req.user._id,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    if (customerAccountId && deal.visibleToCustomer !== false) {
      await Activity.create({
        type: 'Deal',
        subject: `New Deal Created: ${deal.title}`,
        description: `Stage: ${deal.stage} · Value: $${deal.value.toLocaleString()}`,
        relatedType: 'Deal',
        relatedId: String(deal._id),
        relatedName: deal.company,
        customerAccountId,
        performedBy: req.user.name,
        visibleToCustomer: true,
      });

      await Notification.create({
        recipientType: 'customer',
        recipientCustomerId: customerAccountId,
        category: 'Deals',
        title: 'New Proposal / Deal Created',
        message: `${deal.title} ($${deal.value.toLocaleString()}) is now in ${deal.stage}.`,
        link: '/portal/deals',
      });

      emitPortalSync(req, 'portal:sync', {
        type: 'deal.created',
        customerAccountId,
      });
    }

    const custAcct = customerAccountId
      ? await CustomerAccount.findById(customerAccountId).catch(() => null)
      : null;
    const customerEmail = custAcct?.email || linkedCustomer?.email;
    const customerName = custAcct?.name || linkedCustomer?.name || deal.company;

    if (customerEmail && deal.visibleToCustomer !== false) {
      sendEmail({
        to: customerEmail,
        subject: `New Proposal Ready: ${deal.title}`,
        category: 'deal',
        html: buildNexoraEmailHtml({
          heading: `New Proposal: ${deal.title}`,
          badge: deal.stage,
          bodyHtml: `
            <p>Hi ${customerName},</p>
            <p>${req.user.name} shared a new deal/proposal (${deal.stage}) valued at <strong>$${Number(deal.value || 0).toLocaleString()}</strong>.</p>
          `,
          ctaLabel: custAcct ? 'View Deal Details' : undefined,
          ctaUrl: custAcct ? `${clientUrl}/portal/deals` : undefined,
        }),
      }).catch(() => {});
    }

    const rep = deal.assignedTo
      ? await User.findById(deal.assignedTo).catch(() => null)
      : null;
    if (rep?.email) {
      sendEmail({
        to: rep.email,
        subject: `Deal Assigned: ${deal.title} ($${Number(deal.value || 0).toLocaleString()})`,
        category: 'deal',
        html: buildNexoraEmailHtml({
          heading: 'New Deal Assigned',
          badge: deal.stage,
          bodyHtml: `<p>Hello ${rep.name},</p><p>Deal <strong>${deal.title}</strong> for <strong>${deal.company}</strong> (${deal.stage}) is assigned to you.</p>`,
          ctaLabel: 'Open Pipeline',
          ctaUrl: `${clientUrl}/deals`,
        }),
      }).catch(() => {});
    }

    return res.status(201).json({ deal });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffDeal(req, res, next) {
  try {
    const deal = await Deal.findById(req.params.id);
    if (!deal) return res.status(404).json({ message: 'Deal not found.' });

    const prevStage = deal.stage;
    Object.assign(deal, req.body);
    await deal.save();

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    if (req.body.stage && req.body.stage !== prevStage) {
      if (deal.customerAccountId && deal.visibleToCustomer !== false) {
        await Activity.create({
          type: 'Deal',
          subject: `Deal Stage Updated: ${deal.stage}`,
          description: `${deal.title} moved from ${prevStage} to ${deal.stage} (${deal.probability}%).`,
          relatedType: 'Deal',
          relatedId: String(deal._id),
          relatedName: deal.company,
          customerAccountId: deal.customerAccountId,
          performedBy: req.user.name,
          visibleToCustomer: true,
        });

        await Notification.create({
          recipientType: 'customer',
          recipientCustomerId: deal.customerAccountId,
          category: 'Deals',
          title: `Deal Updated: ${deal.stage}`,
          message: `${deal.title} is now at ${deal.stage} (${deal.probability}%).`,
          link: '/portal/deals',
        });

        emitPortalSync(req, 'portal:sync', {
          type: 'deal.updated',
          customerAccountId: deal.customerAccountId,
        });
      }

      const custAcct = deal.customerAccountId
        ? await CustomerAccount.findById(deal.customerAccountId).catch(() => null)
        : null;
      const linkedCustomer = deal.customerId
        ? await Customer.findById(deal.customerId).catch(() => null)
        : null;
      const recipientEmail = custAcct?.email || linkedCustomer?.email;
      const recipientName = custAcct?.name || linkedCustomer?.name || deal.company;

      if (recipientEmail && deal.visibleToCustomer !== false) {
        sendEmail({
          to: recipientEmail,
          subject: `Deal Stage Updated: ${deal.title} (${deal.stage})`,
          category: 'deal',
          html: buildNexoraEmailHtml({
            heading: `Deal Moved to ${deal.stage}`,
            badge: `${deal.probability}%`,
            bodyHtml: `
              <p>Hi ${recipientName},</p>
              <p>Your deal <strong>${deal.title}</strong> moved from ${prevStage} to <strong>${deal.stage}</strong>.</p>
            `,
            ctaLabel: custAcct ? 'Open Customer Portal' : undefined,
            ctaUrl: custAcct ? `${clientUrl}/portal/deals` : undefined,
          }),
        }).catch(() => {});
      }

      const rep = deal.assignedTo
        ? await User.findById(deal.assignedTo).catch(() => null)
        : null;
      if (rep?.email) {
        sendEmail({
          to: rep.email,
          subject: `Deal Update: ${deal.title} is now ${deal.stage}`,
          category: 'deal',
          html: buildNexoraEmailHtml({
            heading: `Deal Stage: ${deal.stage}`,
            badge: `${deal.probability}%`,
            bodyHtml: `<p>Hello ${rep.name},</p><p><strong>${deal.title}</strong> moved from ${prevStage} to <strong>${deal.stage}</strong> (by ${req.user.name}).</p>`,
            ctaLabel: 'View Deals',
            ctaUrl: `${clientUrl}/deals`,
          }),
        }).catch(() => {});
      }
    }

    return res.json({ deal });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffTask(req, res, next) {
  try {
    const task = await Task.create({
      ...req.body,
      assignedTo: req.body.assignedTo || req.user._id,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const rep = task.assignedTo
      ? await User.findById(task.assignedTo).catch(() => null)
      : null;
    if (rep?.email) {
      sendEmail({
        to: rep.email,
        subject: `New ${task.type || 'Task'} Scheduled: ${task.title}`,
        category: 'appointment',
        html: buildNexoraEmailHtml({
          heading: `New ${task.type || 'Task'} Assigned`,
          badge: task.priority || 'Task',
          bodyHtml: `<p>Hello ${rep.name},</p><p><strong>${task.title}</strong> is scheduled for <strong>${task.dueDate || 'TBD'} ${task.dueTime || ''}</strong>.</p>`,
          ctaLabel: 'View Follow-ups',
          ctaUrl: `${clientUrl}/followups`,
        }),
      }).catch(() => {});
    }

    if (task.customerAccountId) {
      const custAcct = await CustomerAccount.findById(task.customerAccountId).catch(() => null);
      if (custAcct?.email) {
        sendEmail({
          to: custAcct.email,
          subject: `Appointment Scheduled: ${task.title}`,
          category: 'appointment',
          html: buildNexoraEmailHtml({
            heading: 'New Appointment Scheduled',
            badge: task.dueDate || 'Scheduled',
            bodyHtml: `<p>Hi ${custAcct.name},</p><p>${req.user.name} scheduled <strong>${task.title}</strong> for <strong>${task.dueDate || ''} ${task.dueTime || ''}</strong>.</p>`,
            ctaLabel: 'Open Appointments',
            ctaUrl: `${clientUrl}/portal/appointments`,
          }),
        }).catch(() => {});
      }
    }

    return res.status(201).json({ task });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffTask(req, res, next) {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!task) return res.status(404).json({ message: 'Task not found.' });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    if (task.customerAccountId) {
      await Notification.create({
        recipientType: 'customer',
        recipientCustomerId: task.customerAccountId,
        category: 'Appointments',
        title: `Appointment ${task.status}`,
        message: `${task.title} on ${task.dueDate} at ${task.dueTime} is now ${task.status}.`,
        link: '/portal/appointments',
      });
      emitPortalSync(req, 'portal:sync', {
        type: 'appointment.updated',
        customerAccountId: task.customerAccountId,
      });

      const custAcct = await CustomerAccount.findById(task.customerAccountId).catch(() => null);
      if (custAcct?.email) {
        sendEmail({
          to: custAcct.email,
          subject: `Appointment ${task.status}: ${task.title}`,
          category: 'appointment',
          html: buildNexoraEmailHtml({
            heading: `Appointment Status: ${task.status}`,
            badge: task.status,
            bodyHtml: `<p>Hi ${custAcct.name},</p><p>Your appointment <strong>${task.title}</strong> (${task.dueDate} at ${task.dueTime}) is now <strong>${task.status}</strong>.</p>`,
            ctaLabel: 'View Appointments',
            ctaUrl: `${clientUrl}/portal/appointments`,
          }),
        }).catch(() => {});
      }
    }

    return res.json({ task });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffTicket(req, res, next) {
  try {
    const ticket = await Ticket.findById(req.params.id);
    if (!ticket) return res.status(404).json({ message: 'Ticket not found.' });

    const prevStatus = ticket.status;
    Object.assign(ticket, req.body);
    if (
      (ticket.status === 'Resolved' || ticket.status === 'Closed') &&
      !ticket.resolvedAt
    ) {
      ticket.resolvedAt = new Date();
    }
    await ticket.save();

    if (
      ticket.customerAccountId &&
      req.body.status &&
      req.body.status !== prevStatus
    ) {
      await Activity.create({
        type: 'Ticket',
        subject: `Ticket ${ticket.ticketNumber}: ${ticket.status}`,
        description:
          ticket.resolutionNotes || `Status updated to ${ticket.status}.`,
        relatedType: 'Ticket',
        relatedId: String(ticket._id),
        relatedName: ticket.customerName,
        customerAccountId: ticket.customerAccountId,
        performedBy: req.user.name,
        visibleToCustomer: true,
      });

      await Notification.create({
        recipientType: 'customer',
        recipientCustomerId: ticket.customerAccountId,
        category: 'Support',
        title: `Ticket ${ticket.ticketNumber} ${ticket.status}`,
        message: `Your ticket "${ticket.subject}" was updated to ${ticket.status}.`,
        link: '/portal/tickets',
      });

      emitPortalSync(req, 'portal:sync', {
        type: 'ticket.updated',
        customerAccountId: ticket.customerAccountId,
      });

      const custAcct = await CustomerAccount.findById(ticket.customerAccountId);
      if (custAcct?.email) {
        const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
        sendEmail({
          to: custAcct.email,
          subject: `Ticket ${ticket.ticketNumber} Updated: ${ticket.status}`,
          category: 'ticket',
          html: buildNexoraEmailHtml({
            heading: `Support Ticket ${ticket.ticketNumber} is ${ticket.status}`,
            badge: ticket.status,
            bodyHtml: `
              <p>Hi ${custAcct.name},</p>
              <p>Your ticket <strong>${ticket.subject}</strong> was updated to <strong>${ticket.status}</strong>.</p>
              ${ticket.resolutionNotes ? `<p><strong>Notes:</strong> ${ticket.resolutionNotes}</p>` : ''}
            `,
            ctaLabel: 'View Ticket',
            ctaUrl: `${clientUrl}/portal/tickets`,
          }),
        }).catch(() => {});
      }
    }

    return res.json({ ticket });
  } catch (err) {
    return next(err);
  }
}

// --- EMAIL DISPATCH, CAMPAIGNS & LOGS ---
export async function sendTestEmailEndpoint(req, res, next) {
  try {
    const { to, subject, message } = req.body;
    const result = await sendEmail({
      to,
      subject: subject || 'NEXORA CRM — Live SMTP Verification',
      category: 'test',
      html: buildNexoraEmailHtml({
        heading: subject || 'NEXORA CRM Email Test',
        badge: 'Live SMTP',
        bodyHtml: `<p>${message || 'Your Gmail SMTP integration is working properly.'}</p>`,
      }),
    });
    return res.json(result);
  } catch (err) {
    return next(err);
  }
}

export async function dispatchCampaignEmails(req, res, next) {
  try {
    const { campaignId, subject, body, recipients = [], testMode = true } =
      req.body;

    let targetEmails = recipients;
    if (!targetEmails.length) {
      const custs = await Customer.find({}).select('name email company');
      targetEmails = custs.map((c) => ({
        name: c.name,
        email: c.email,
        company: c.company,
      }));
    }

    let sentCount = 0;
    let testCount = 0;
    let failedCount = 0;

    for (const recipient of targetEmails) {
      const to = typeof recipient === 'string' ? recipient : recipient.email;
      const name = typeof recipient === 'string' ? 'Valued Partner' : recipient.name || 'Valued Partner';
      const company = typeof recipient === 'string' ? 'your team' : recipient.company || 'your team';

      const personalizedBody = (body || '')
        .replace(/\{\{name\}\}/g, name)
        .replace(/\{\{company\}\}/g, company)
        .replace(/\n/g, '<br/>');

      const result = await sendEmail({
        to,
        subject,
        category: 'campaign',
        forceTestMode: Boolean(testMode),
        campaignId: campaignId || '',
        html: buildNexoraEmailHtml({
          heading: subject,
          badge: testMode ? 'Test Mode' : 'Campaign',
          bodyHtml: `<p>${personalizedBody}</p>`,
        }),
      });

      if (result.status === 'sent') sentCount += 1;
      else if (result.status === 'test_mode') testCount += 1;
      else failedCount += 1;
    }

    return res.json({
      ok: true,
      total: targetEmails.length,
      sentCount,
      testCount,
      failedCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getEmailLogs(_req, res, next) {
  try {
    const logs = await EmailLog.find({}).sort({ createdAt: -1 }).limit(50);
    return res.json({ logs });
  } catch (err) {
    return next(err);
  }
}

// --- COMPLETE STAFF CRUD FOR LEADS, CUSTOMERS, DEALS, TASKS, TICKETS, ACTIVITIES, USERS, NOTIFICATIONS ---
export async function deleteStaffLead(req, res, next) {
  try {
    await Lead.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function bulkAssignStaffLeads(req, res, next) {
  try {
    const { leadIds = [], assignedTo } = req.body;
    await Lead.updateMany({ _id: { $in: leadIds } }, { assignedTo });
    const rep = assignedTo ? await User.findById(assignedTo).catch(() => null) : null;
    if (rep?.email && leadIds.length > 0) {
      const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
      sendEmail({
        to: rep.email,
        subject: `${leadIds.length} Lead(s) Assigned to You`,
        category: 'enquiry',
        html: buildNexoraEmailHtml({
          heading: 'Bulk Lead Assignment',
          badge: `${leadIds.length} Leads`,
          bodyHtml: `<p>Hello ${rep.name},</p><p><strong>${req.user.name}</strong> assigned <strong>${leadIds.length}</strong> lead(s) to your queue.</p>`,
          ctaLabel: 'Review Leads',
          ctaUrl: `${clientUrl}/leads`,
        }),
      }).catch(() => {});
    }
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function convertStaffLead(req, res, next) {
  try {
    const lead = await Lead.findById(req.params.id);
    if (!lead) return res.status(404).json({ message: 'Lead not found.' });
    if (lead.status === 'Converted') {
      return res.status(400).json({ message: 'Lead already converted.' });
    }

    let customer = await Customer.findOne({ email: lead.email });
    if (!customer) {
      customer = await Customer.create({
        name: lead.name,
        email: lead.email,
        phone: lead.phone,
        company: lead.company || `${lead.name} Co.`,
        category: lead.expectedValue >= 35000 ? 'Enterprise' : 'Mid-Market',
        segment: lead.expectedValue >= 35000 ? 'Enterprise SaaS' : 'Mid-Market',
        lifetimeValue: Number(lead.expectedValue) || 0,
        assignedTo: lead.assignedTo || req.user._id,
        portalAccountId: lead.submittedByCustomer || null,
        notes: lead.notes || 'Converted from qualified lead.',
      });
    }

    lead.status = 'Converted';
    lead.score = 96;
    await lead.save();

    let deal = null;
    if (req.body.createDeal !== false) {
      deal = await Deal.create({
        title: `${customer.company} — Core CRM Deal`,
        company: customer.company,
        customerId: customer._id,
        customerAccountId: lead.submittedByCustomer || null,
        assignedTo: lead.assignedTo || req.user._id,
        value: Number(lead.expectedValue) || 15000,
        stage: 'Qualified',
        probability: 35,
        expectedCloseDate: new Date(Date.now() + 21 * 86400000)
          .toISOString()
          .slice(0, 10),
        notes: `Converted from lead ${lead.name}.`,
      });
    }

    if (customer.email) {
      sendEmail({
        to: customer.email,
        subject: `Welcome Aboard, ${customer.name} (${customer.company})`,
        category: 'welcome',
        html: buildNexoraEmailHtml({
          heading: 'Lead Converted to Active Customer',
          badge: 'Customer Onboarding',
          bodyHtml: `<p>Hi ${customer.name},</p><p>Thank you for partnering with NEXORA CRM for <strong>${customer.company}</strong>. Your onboarding & proposal workspace is ready.</p>`,
        }),
      }).catch(() => {});
    }

    return res.json({ lead, customer, deal });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffCustomer(req, res, next) {
  try {
    const customer = await Customer.create({
      ...req.body,
      assignedTo: req.body.assignedTo || req.user._id,
    });
    const rep = customer.assignedTo
      ? await User.findById(customer.assignedTo).catch(() => null)
      : req.user;
    if (customer.email) {
      sendEmail({
        to: customer.email,
        subject: `Welcome to NEXORA CRM, ${customer.name}`,
        category: 'welcome',
        html: buildNexoraEmailHtml({
          heading: `Welcome ${customer.company || customer.name}`,
          badge: customer.segment || 'Customer',
          bodyHtml: `<p>Hi ${customer.name},</p><p>Your organization has been added to NEXORA CRM. Dedicated representative: <strong>${rep?.name || req.user.name}</strong>.</p>`,
        }),
      }).catch(() => {});
    }
    if (rep?.email) {
      sendEmail({
        to: rep.email,
        subject: `New Customer Assigned: ${customer.name} (${customer.company || ''})`,
        category: 'welcome',
        html: buildNexoraEmailHtml({
          heading: 'New Customer Assigned',
          badge: customer.category || 'Customer',
          bodyHtml: `<p>Hello ${rep.name},</p><p><strong>${customer.name}</strong> (${customer.company || ''}) has been assigned to you by ${req.user.name}.</p>`,
        }),
      }).catch(() => {});
    }
    return res.status(201).json({ customer });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffCustomer(req, res, next) {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!customer) return res.status(404).json({ message: 'Customer not found.' });
    return res.json({ customer });
  } catch (err) {
    return next(err);
  }
}

export async function deleteStaffCustomer(req, res, next) {
  try {
    await Customer.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function deleteStaffDeal(req, res, next) {
  try {
    await Deal.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function deleteStaffTask(req, res, next) {
  try {
    await Task.findByIdAndDelete(req.params.id);
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffTicket(req, res, next) {
  try {
    const count = await Ticket.countDocuments();
    const ticket = await Ticket.create({
      ticketNumber: req.body.ticketNumber || `NX-${2060 + count}`,
      ...req.body,
      assignedTo: req.body.assignedTo || req.user._id,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const rep = ticket.assignedTo
      ? await User.findById(ticket.assignedTo).catch(() => null)
      : null;
    if (rep?.email) {
      sendEmail({
        to: rep.email,
        subject: `Support Ticket ${ticket.ticketNumber} Assigned: ${ticket.subject}`,
        category: 'ticket',
        html: buildNexoraEmailHtml({
          heading: `New Support Ticket ${ticket.ticketNumber}`,
          badge: ticket.priority || 'Open',
          bodyHtml: `<p>Hello ${rep.name},</p><p>Ticket <strong>${ticket.ticketNumber} — ${ticket.subject}</strong> (${ticket.customerName || 'Customer'}) was assigned to you.</p>`,
          ctaLabel: 'Open Support Queue',
          ctaUrl: `${clientUrl}/support`,
        }),
      }).catch(() => {});
    }

    const custAcct = ticket.customerAccountId
      ? await CustomerAccount.findById(ticket.customerAccountId).catch(() => null)
      : null;
    if (custAcct?.email) {
      sendEmail({
        to: custAcct.email,
        subject: `Support Ticket ${ticket.ticketNumber} Created: ${ticket.subject}`,
        category: 'ticket',
        html: buildNexoraEmailHtml({
          heading: `Ticket ${ticket.ticketNumber} Created`,
          badge: ticket.priority || 'Open',
          bodyHtml: `<p>Hi ${custAcct.name},</p><p>A support ticket <strong>${ticket.ticketNumber} — ${ticket.subject}</strong> was created on your behalf by ${req.user.name}.</p>`,
          ctaLabel: 'View Ticket',
          ctaUrl: `${clientUrl}/portal/tickets`,
        }),
      }).catch(() => {});
    }

    return res.status(201).json({ ticket });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffActivity(req, res, next) {
  try {
    const activity = await Activity.create({
      ...req.body,
      performedBy: req.body.performedBy || req.user.name,
    });
    return res.status(201).json({ activity });
  } catch (err) {
    return next(err);
  }
}

export async function createStaffUser(req, res, next) {
  try {
    const user = await User.create({
      ...req.body,
      password: req.body.password || 'Nexora@123',
      emailVerified: true,
      approvalStatus: 'approved',
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    sendEmail({
      to: user.email,
      subject: `Welcome to NEXORA CRM — ${user.role.replace('_', ' ')} Account Ready`,
      category: 'welcome',
      html: buildNexoraEmailHtml({
        heading: 'Your NEXORA CRM Staff Account Is Ready',
        badge: user.role.replace('_', ' '),
        bodyHtml: `<p>Hello ${user.name},</p><p>Administrator <strong>${req.user.name}</strong> created your NEXORA CRM account as <strong>${user.role.replace('_', ' ')}</strong>.</p><p>You can sign in now with your email address using Password + OTP or Email OTP Login.</p>`,
        ctaLabel: 'Sign In to NEXORA CRM',
        ctaUrl: `${clientUrl}/login`,
      }),
    }).catch(() => {});

    const safe = user.toObject();
    delete safe.password;
    return res.status(201).json({ user: safe });
  } catch (err) {
    return next(err);
  }
}

export async function updateStaffUser(req, res, next) {
  try {
    const user = await User.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
    });
    if (!user) return res.status(404).json({ message: 'User not found.' });
    if (user.email) {
      sendEmail({
        to: user.email,
        subject: 'NEXORA CRM — Your Account Details Were Updated',
        category: 'approval',
        html: buildNexoraEmailHtml({
          heading: 'Account Profile / Access Updated',
          badge: user.status,
          bodyHtml: `<p>Hello ${user.name},</p><p>Your NEXORA CRM staff account (${user.role.replace('_', ' ')} · Status: <strong>${user.status}</strong>) was updated by ${req.user.name}.</p>`,
        }),
      }).catch(() => {});
    }
    return res.json({ user });
  } catch (err) {
    return next(err);
  }
}

export async function deleteStaffUser(req, res, next) {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ message: 'You cannot delete your own active Admin account.' });
    }
    const deleted = await User.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'User not found.' });
    emitPortalSync(req, 'crm:sync', { entity: 'user', action: 'deleted' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function markStaffNotificationRead(req, res, next) {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { read: true });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

export async function markAllStaffNotificationsRead(req, res, next) {
  try {
    await Notification.updateMany(
      {
        recipientType: 'staff',
        $or: [{ recipientUserId: req.user._id }, { recipientUserId: null }],
      },
      { read: true }
    );
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}

// --- ADMIN LOGIN APPROVALS ---
export async function getPendingApprovals(req, res, next) {
  try {
    const [staffRequests, customerRequests] = await Promise.all([
      User.find({ approvalStatus: { $in: ['pending', 'rejected'] } })
        .select('-password')
        .sort({ createdAt: -1 }),
      CustomerAccount.find({ approvalStatus: { $in: ['pending', 'rejected'] } })
        .select('-password')
        .sort({ createdAt: -1 }),
    ]);

    return res.json({ staffRequests, customerRequests });
  } catch (err) {
    return next(err);
  }
}

export async function decideApproval(req, res, next) {
  try {
    const { type, id } = req.params;
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const Model = type === 'customer' ? CustomerAccount : User;
    const account = await Model.findById(id);
    if (!account) {
      return res.status(404).json({ message: 'Account not found.' });
    }

    account.approvalStatus = status;
    if (status === 'approved') {
      account.emailVerified = true;
      if (type === 'staff' && account.role === 'sales_executive' && !account.salesTarget) {
        account.salesTarget = 150000;
      }
    }
    await account.save();

    if (status === 'approved' && type === 'staff' && account.role === 'sales_executive') {
      await ensureSalesRepStarterData(account).catch(() => {});
    }

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const loginPath = type === 'customer' ? '/portal/login' : '/login';

    await Notification.create({
      recipientType: type === 'customer' ? 'customer' : 'staff',
      recipientUserId: type === 'staff' ? account._id : null,
      recipientCustomerId: type === 'customer' ? account._id : null,
      category: 'Approvals',
      title: `Account ${status === 'approved' ? 'Approved' : 'Rejected'}`,
      message:
        status === 'approved'
          ? `Your account has been approved by ${req.user.name}. You can sign in now.`
          : `Your account registration was declined by ${req.user.name}.`,
      link: loginPath,
    }).catch(() => {});

    sendEmail({
      to: account.email,
      subject:
        status === 'approved'
          ? 'NEXORA CRM — Your Account Has Been Approved!'
          : 'NEXORA CRM — Account Registration Update',
      category: 'approval',
      html: buildNexoraEmailHtml({
        heading:
          status === 'approved'
            ? 'Your Login Access Is Now Approved'
            : 'Account Registration Declined',
        badge: status === 'approved' ? 'Approved' : 'Declined',
        bodyHtml:
          status === 'approved'
            ? `<p>Hello ${account.name},</p><p>Great news! Administrator <strong>${req.user.name}</strong> approved your NEXORA ${type === 'customer' ? 'Customer Portal' : 'CRM'} account. You may now sign in using your password or Email OTP verification.</p>`
            : `<p>Hello ${account.name},</p><p>Your NEXORA account registration was declined by an Administrator. Contact support if you believe this was an error.</p>`,
        ctaLabel: status === 'approved' ? 'Sign In Now' : undefined,
        ctaUrl: status === 'approved' ? `${clientUrl}${loginPath}` : undefined,
      }),
    }).catch(() => {});

    emitPortalSync(req, 'crm:sync', { entity: 'approval', id, status });
    return res.json({ ok: true, status, account });
  } catch (err) {
    return next(err);
  }
}

// --- ANNOUNCEMENTS & EMAIL BROADCASTS ---
export async function getAnnouncements(req, res, next) {
  try {
    const filter =
      req.user.role === 'admin'
        ? {}
        : { targetAudience: { $in: ['all', 'staff'] } };
    const announcements = await Announcement.find(filter)
      .populate('createdBy', 'name role email')
      .sort({ createdAt: -1 });
    return res.json({ announcements });
  } catch (err) {
    return next(err);
  }
}

export async function createAnnouncement(req, res, next) {
  try {
    const {
      title,
      message,
      priority = 'Normal',
      targetAudience = 'all',
      sendEmailBroadcast = true,
    } = req.body;

    const announcement = await Announcement.create({
      title: title.trim(),
      message: message.trim(),
      priority,
      targetAudience,
      sendEmailBroadcast: Boolean(sendEmailBroadcast),
      createdBy: req.user._id,
    });

    const populated = await Announcement.findById(announcement._id).populate(
      'createdBy',
      'name role email'
    );

    const includeStaff = targetAudience === 'all' || targetAudience === 'staff';
    const includeCustomers = targetAudience === 'all' || targetAudience === 'customers';
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

    let emailedCount = 0;
    const recipientPromises = [];

    if (includeStaff) {
      const staffUsers = await User.find({
        status: 'Active',
        approvalStatus: 'approved',
      });
      for (const staff of staffUsers) {
        await Notification.create({
          recipientType: 'staff',
          recipientUserId: staff._id,
          category: 'Announcements',
          title: `Announcement: ${announcement.title}`,
          message: announcement.message,
          link: '/announcements',
        }).catch(() => {});

        if (sendEmailBroadcast && staff.email) {
          emailedCount += 1;
          recipientPromises.push(
            sendEmail({
              to: staff.email,
              subject: `[NEXORA Announcement${priority !== 'Normal' ? ` · ${priority}` : ''}] ${announcement.title}`,
              category: 'announcement',
              html: buildNexoraEmailHtml({
                heading: announcement.title,
                badge: `${priority} Announcement`,
                bodyHtml: `
                  <p>Hello ${staff.name},</p>
                  <p>${announcement.message.replace(/\n/g, '<br/>')}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:16px;">Published by ${req.user.name}</p>
                `,
                ctaLabel: 'View Announcements',
                ctaUrl: `${clientUrl}/announcements`,
              }),
            })
          );
        }
      }
    }

    if (includeCustomers) {
      const customerAccounts = await CustomerAccount.find({
        isActive: true,
        approvalStatus: 'approved',
      });
      for (const cust of customerAccounts) {
        await Notification.create({
          recipientType: 'customer',
          recipientCustomerId: cust._id,
          category: 'Announcements',
          title: `Announcement: ${announcement.title}`,
          message: announcement.message,
          link: '/portal/announcements',
        }).catch(() => {});

        if (sendEmailBroadcast && cust.email) {
          emailedCount += 1;
          recipientPromises.push(
            sendEmail({
              to: cust.email,
              subject: `[NEXORA Portal Announcement] ${announcement.title}`,
              category: 'announcement',
              html: buildNexoraEmailHtml({
                heading: announcement.title,
                badge: `${priority} Update`,
                bodyHtml: `
                  <p>Hello ${cust.name},</p>
                  <p>${announcement.message.replace(/\n/g, '<br/>')}</p>
                  <p style="font-size:12px;color:#64748b;margin-top:16px;">From the NEXORA Team</p>
                `,
                ctaLabel: 'Open Customer Portal',
                ctaUrl: `${clientUrl}/portal/announcements`,
              }),
            })
          );
        }
      }
    }

    await Promise.allSettled(recipientPromises);

    emitPortalSync(req, 'crm:sync', { entity: 'announcement', action: 'created' });
    if (includeCustomers) {
      emitPortalSync(req, 'portal:sync', { type: 'announcement.created' });
    }

    return res.status(201).json({ announcement: populated, emailedCount });
  } catch (err) {
    return next(err);
  }
}

export async function deleteAnnouncement(req, res, next) {
  try {
    await Announcement.findByIdAndDelete(req.params.id);
    emitPortalSync(req, 'crm:sync', { entity: 'announcement', action: 'deleted' });
    emitPortalSync(req, 'portal:sync', { type: 'announcement.deleted' });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
}
