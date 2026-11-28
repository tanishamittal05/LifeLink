/**
 * LifeLink - Rate Limiting Middleware
 * Protects endpoints from abuse and brute-force attacks.
 */

const rateLimit = require('express-rate-limit');
const config = require('../config/env');
const { formatError } = require('../utils/responseFormatter');

const generalLimiter = rateLimit({
  windowMs: config.rateLimitWindowMs,
  max: config.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res) => {
    return formatError(
      res,
      429,
      'Too many requests from this IP address. Please try again later.'
    );
  },
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20, // 20 attempts per 15 mins
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res) => {
    return formatError(
      res,
      429,
      'Too many login/registration attempts. Please try again after 15 minutes.'
    );
  },
});

const sosLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: config.sosRateLimitMax,
  standardHeaders: true,
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test',
  handler: (req, res) => {
    return formatError(
      res,
      429,
      'Emergency SOS request limit exceeded. If you are experiencing a life-threatening emergency, dial 112 / 102 / 108 immediately.'
    );
  },
});

module.exports = {
  generalLimiter,
  authLimiter,
  sosLimiter,
};
