/**
 * LifeLink - Authentication Routes
 * Endpoints for user login, registration, token revocation, and profile viewing.
 */

const express = require('express');
const authController = require('../controllers/authController');
const { authMiddleware } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimiter');
const { validateBody, isValidEmail } = require('../middleware/validationMiddleware');

const router = express.Router();

// Validation for login
const validateLoginBody = (body) => {
  const errors = [];
  if (!body.email || !isValidEmail(body.email)) {
    errors.push('A valid email address is required.');
  }
  if (!body.password || typeof body.password !== 'string' || body.password.length === 0) {
    errors.push('Password is required.');
  }
  return errors;
};

// Validation for registration
const validateRegisterBody = (body) => {
  const errors = [];
  if (!body.email || !isValidEmail(body.email)) {
    errors.push('A valid email address is required.');
  }
  if (!body.password || typeof body.password !== 'string' || body.password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  }
  if (!body.fullName || typeof body.fullName !== 'string' || body.fullName.trim().length === 0) {
    errors.push('Full name is required.');
  }
  return errors;
};

// Validation for forgot password
const validateForgotPasswordBody = (body) => {
  const errors = [];
  if (!body.email || !isValidEmail(body.email)) {
    errors.push('A valid email address is required.');
  }
  return errors;
};

// Public Routes with rate limiting
router.post('/login', authLimiter, validateBody(validateLoginBody), authController.login);
router.post('/register', authLimiter, validateBody(validateRegisterBody), authController.register);
router.post('/forgot-password', authLimiter, validateBody(validateForgotPasswordBody), authController.forgotPassword);

// Protected Routes
router.post('/logout', authMiddleware, authController.logout);
router.get('/me', authMiddleware, authController.getMe);
router.put('/profile', authMiddleware, authController.updateProfile);

module.exports = router;
