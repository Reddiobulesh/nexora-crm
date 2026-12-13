import express from 'express';
import { body } from 'express-validator';
import {
  forgotPasswordCustomer,
  getCustomerMe,
  loginCustomer,
  registerCustomer,
  resetPasswordCustomer,
  sendCustomerLoginOtp,
  verifyCustomerLoginOtp,
  verifyCustomerRegistrationOtp,
} from '../controllers/customerAuthController.js';
import { protectCustomer } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('name').trim().notEmpty().withMessage('Full name is required.'),
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
    body('company').trim().notEmpty().withMessage('Company name is required.'),
  ],
  validateRequest,
  registerCustomer
);

router.post(
  '/verify-registration-otp',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('otp')
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('6-digit OTP code is required.'),
  ],
  validateRequest,
  verifyCustomerRegistrationOtp
);

router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('password').notEmpty().withMessage('Password is required.'),
  ],
  validateRequest,
  loginCustomer
);

router.post(
  '/send-login-otp',
  [body('email').isEmail().withMessage('Valid email is required.')],
  validateRequest,
  sendCustomerLoginOtp
);

router.post(
  '/verify-login-otp',
  [
    body('email').isEmail().withMessage('Valid email is required.'),
    body('otp')
      .trim()
      .isLength({ min: 6, max: 6 })
      .withMessage('6-digit OTP code is required.'),
  ],
  validateRequest,
  verifyCustomerLoginOtp
);

router.post(
  '/forgot-password',
  [body('email').isEmail().withMessage('Valid email is required.')],
  validateRequest,
  forgotPasswordCustomer
);

router.post(
  '/reset-password',
  [
    body('token').notEmpty().withMessage('Reset token is required.'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters.'),
  ],
  validateRequest,
  resetPasswordCustomer
);

router.get('/me', protectCustomer, getCustomerMe);

export default router;
