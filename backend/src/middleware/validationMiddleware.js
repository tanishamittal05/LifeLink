/**
 * LifeLink - Request Validation Middleware
 * Validates request bodies against schema rules before controller execution.
 */

const { formatError } = require('../utils/responseFormatter');

const validateBody = (validateFn) => {
  return (req, res, next) => {
    const errors = validateFn(req.body);
    if (errors && errors.length > 0) {
      return formatError(res, 400, 'Request validation failed', errors);
    }
    next();
  };
};

// Common validation helpers
const isValidEmail = (email) => {
  if (!email || typeof email !== 'string') return false;
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email.trim());
};

const isValidPhone = (phone) => {
  if (!phone || typeof phone !== 'string') return false;
  // Allows international format like +91-98765-43210 or 9876543210
  const re = /^(\+?\d{1,4}[- ]?)?\d{10}$/;
  return re.test(phone.replace(/[\s-]/g, ''));
};

const isValidCoordinates = (lat, lon) => {
  if (typeof lat !== 'number' || typeof lon !== 'number') return false;
  return lat >= -90 && lat <= 90 && lon >= -180 && lon <= 180;
};

module.exports = {
  validateBody,
  isValidEmail,
  isValidPhone,
  isValidCoordinates,
};
