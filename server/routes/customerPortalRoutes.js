import express from 'express';
import { body } from 'express-validator';
import { protectCustomer } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';
import { uploadDocument } from '../middleware/uploadMiddleware.js';
import {
  bookAppointment,
  changeCustomerPassword,
  createEnquiry,
  createMyTicket,
  deleteMyDocument,
  downloadMyDocument,
  getCustomerAnnouncements,
  getCustomerDashboard,
  getMyActivities,
  getMyAppointments,
  getMyDeals,
  getMyDocuments,
  getMyEnquiries,
  getMyNotifications,
  getMyTickets,
  markAllCustomerNotifsRead,
  markCustomerNotifRead,
  rateMyTicket,
  updateAppointment,
  updateCustomerProfile,
  uploadMyDocument,
} from '../controllers/customerPortalController.js';

const router = express.Router();

router.use(protectCustomer);

router.get('/dashboard', getCustomerDashboard);

router.put(
  '/profile',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
    body('company')
      .optional()
      .trim()
      .notEmpty()
      .withMessage('Company cannot be empty.'),
  ],
  validateRequest,
  updateCustomerProfile
);

router.put(
  '/change-password',
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required.'),
    body('newPassword')
      .isLength({ min: 6 })
      .withMessage('New password must be at least 6 characters.'),
  ],
  validateRequest,
  changeCustomerPassword
);

router.get('/enquiries', getMyEnquiries);
router.post(
  '/enquiries',
  [
    body('subject').trim().notEmpty().withMessage('Enquiry subject is required.'),
  ],
  validateRequest,
  createEnquiry
);

router.get('/deals', getMyDeals);

router.get('/appointments', getMyAppointments);
router.post(
  '/appointments',
  [
    body('title').trim().notEmpty().withMessage('Appointment title is required.'),
    body('dueDate').notEmpty().withMessage('Appointment date is required.'),
    body('dueTime').notEmpty().withMessage('Appointment time is required.'),
  ],
  validateRequest,
  bookAppointment
);
router.put('/appointments/:id', updateAppointment);

router.get('/activities', getMyActivities);

router.get('/tickets', getMyTickets);
router.post(
  '/tickets',
  [
    body('subject').trim().notEmpty().withMessage('Ticket subject is required.'),
    body('description')
      .trim()
      .notEmpty()
      .withMessage('Ticket description is required.'),
  ],
  validateRequest,
  createMyTicket
);
router.put(
  '/tickets/:id/feedback',
  [
    body('feedbackScore')
      .isInt({ min: 1, max: 5 })
      .withMessage('Rating must be between 1 and 5.'),
  ],
  validateRequest,
  rateMyTicket
);

router.get('/notifications', getMyNotifications);
router.put('/notifications/read-all', markAllCustomerNotifsRead);
router.put('/notifications/:id/read', markCustomerNotifRead);

router.get('/documents', getMyDocuments);
router.post('/documents', uploadDocument.single('file'), uploadMyDocument);
router.get('/documents/:id/download', downloadMyDocument);
router.delete('/documents/:id', deleteMyDocument);

router.get('/announcements', getCustomerAnnouncements);

export default router;
