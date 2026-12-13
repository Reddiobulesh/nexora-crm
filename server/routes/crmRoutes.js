import express from 'express';
import { body } from 'express-validator';
import {
  bulkAssignStaffLeads,
  convertStaffLead,
  createAnnouncement,
  createStaffActivity,
  createStaffCustomer,
  createStaffDeal,
  createStaffLead,
  createStaffTask,
  createStaffTicket,
  createStaffUser,
  decideApproval,
  deleteAnnouncement,
  deleteStaffCustomer,
  deleteStaffDeal,
  deleteStaffLead,
  deleteStaffTask,
  deleteStaffUser,
  dispatchCampaignEmails,
  getAnnouncements,
  getCrmSnapshot,
  getEmailLogs,
  getPendingApprovals,
  markAllStaffNotificationsRead,
  markStaffNotificationRead,
  sendStaffLoginOtp,
  sendTestEmailEndpoint,
  staffChangePassword,
  staffForgotPassword,
  staffLogin,
  staffMe,
  staffRegister,
  staffResetPassword,
  staffUpdateProfile,
  updateStaffCustomer,
  updateStaffDeal,
  updateStaffLead,
  updateStaffTask,
  updateStaffTicket,
  updateStaffUser,
  verifyStaffLoginOtp,
  verifyStaffRegistrationOtp,
} from '../controllers/crmSyncController.js';
import { authorizeRoles, protectStaff } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

// Staff Authentication
router.post(
  '/auth/register',
  [
    body('name').trim().notEmpty().withMessage('Full name is required.'),
    body('email').isEmail().withMessage('Valid email required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
  ],
  validateRequest,
  staffRegister
);
router.post(
  '/auth/verify-registration-otp',
  [
    body('email').isEmail().withMessage('Valid email required.'),
    body('otp')
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('6-digit OTP code is required.'),
  ],
  validateRequest,
  verifyStaffRegistrationOtp
);
router.post(
  '/auth/login',
  [
    body('email').isEmail().withMessage('Valid email required.'),
    body('password').notEmpty().withMessage('Password required.'),
  ],
  validateRequest,
  staffLogin
);
router.post(
  '/auth/send-login-otp',
  [body('email').isEmail().withMessage('Valid email required.')],
  validateRequest,
  sendStaffLoginOtp
);
router.post(
  '/auth/verify-login-otp',
  [
    body('email').isEmail().withMessage('Valid email required.'),
    body('otp')
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('6-digit OTP code is required.'),
  ],
  validateRequest,
  verifyStaffLoginOtp
);
router.get('/auth/me', protectStaff, staffMe);
router.put(
  '/auth/profile',
  protectStaff,
  [body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.')],
  validateRequest,
  staffUpdateProfile
);
router.put(
  '/auth/change-password',
  protectStaff,
  [
    body('currentPassword').notEmpty().withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters.'),
  ],
  validateRequest,
  staffChangePassword
);
router.post('/auth/logout', protectStaff, (_req, res) => res.json({ ok: true }));
router.post(
  '/auth/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required.')],
  validateRequest,
  staffForgotPassword
);
router.post(
  '/auth/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
  ],
  validateRequest,
  staffResetPassword
);

// Email Testing, Campaign Dispatch & Delivery Logs
router.post(
  '/email/send-test',
  protectStaff,
  authorizeRoles('admin', 'marketing_manager', 'sales_executive'),
  [body('to').isEmail().withMessage('Valid recipient email required.')],
  validateRequest,
  sendTestEmailEndpoint
);
router.post(
  '/campaigns/dispatch',
  protectStaff,
  authorizeRoles('admin', 'marketing_manager'),
  [body('subject').notEmpty().withMessage('Campaign subject is required.')],
  validateRequest,
  dispatchCampaignEmails
);
router.get(
  '/email-logs',
  protectStaff,
  authorizeRoles('admin', 'marketing_manager'),
  getEmailLogs
);

// Unified CRM Sync Snapshot & CRUD for Internal Staff Roles
router.get('/crm/sync', protectStaff, getCrmSnapshot);

router.post(
  '/leads',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  createStaffLead
);
router.put(
  '/leads/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  updateStaffLead
);
router.delete(
  '/leads/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  deleteStaffLead
);
router.post(
  '/leads/bulk-assign',
  protectStaff,
  authorizeRoles('admin', 'marketing_manager'),
  bulkAssignStaffLeads
);
router.post(
  '/leads/:id/convert',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  convertStaffLead
);

router.post(
  '/customers',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  createStaffCustomer
);
router.put(
  '/customers/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  updateStaffCustomer
);
router.delete(
  '/customers/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive', 'marketing_manager'),
  deleteStaffCustomer
);

router.post(
  '/deals',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  createStaffDeal
);
router.put(
  '/deals/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  updateStaffDeal
);
router.delete(
  '/deals/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  deleteStaffDeal
);

router.post(
  '/tasks',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  createStaffTask
);
router.put(
  '/tasks/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  updateStaffTask
);
router.delete(
  '/tasks/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  deleteStaffTask
);

router.post(
  '/tickets',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  createStaffTicket
);
router.put(
  '/tickets/:id',
  protectStaff,
  authorizeRoles('admin', 'sales_executive'),
  updateStaffTicket
);

router.post('/activities', protectStaff, createStaffActivity);

router.post('/users', protectStaff, authorizeRoles('admin'), createStaffUser);
router.put('/users/:id', protectStaff, authorizeRoles('admin'), updateStaffUser);
router.delete('/users/:id', protectStaff, authorizeRoles('admin'), deleteStaffUser);

router.put('/notifications/read-all', protectStaff, markAllStaffNotificationsRead);
router.put('/notifications/:id/read', protectStaff, markStaffNotificationRead);

// Admin Login Approvals
router.get('/admin/approvals', protectStaff, authorizeRoles('admin'), getPendingApprovals);
router.put(
  '/admin/approvals/:type/:id',
  protectStaff,
  authorizeRoles('admin'),
  [body('status').isIn(['approved', 'rejected']).withMessage('Invalid approval status.')],
  validateRequest,
  decideApproval
);

// Announcements
router.get('/announcements', protectStaff, getAnnouncements);
router.post(
  '/announcements',
  protectStaff,
  authorizeRoles('admin'),
  [
    body('title').trim().notEmpty().withMessage('Announcement title is required.'),
    body('message').trim().notEmpty().withMessage('Announcement message is required.'),
  ],
  validateRequest,
  createAnnouncement
);
router.delete(
  '/announcements/:id',
  protectStaff,
  authorizeRoles('admin'),
  deleteAnnouncement
);

export default router;
