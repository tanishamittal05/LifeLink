/**
 * LifeLink - Token Utilities
 * Cryptographically secure guest emergency access tokens and JWT helpers.
 */

const jwt = require('jsonwebtoken');
const config = require('../config/env');

/**
 * Generate cryptographically secure guest access token for anonymous emergency incident
 * @param {Object} emergency - Emergency incident entity
 * @param {string} expiresIn - Expiration string (default: '24h')
 * @returns {string} Signed JWT token
 */
const generateGuestEmergencyToken = (emergency, expiresIn = '24h') => {
  if (!emergency || (!emergency.id && !emergency.ticketNumber)) {
    throw new Error('Valid emergency object with id or ticketNumber is required to generate guest token.');
  }

  return jwt.sign(
    {
      type: 'GUEST_EMERGENCY_ACCESS',
      emergencyId: emergency.id,
      ticketNumber: emergency.ticketNumber,
      role: 'GUEST_CALLER',
    },
    config.jwtSecret,
    { expiresIn }
  );
};

/**
 * Verify guest emergency access token
 * @param {string} token - Guest token string
 * @returns {Object} Decoded payload
 */
const verifyGuestEmergencyToken = (token) => {
  if (!token) {
    throw new Error('Guest access token is required.');
  }

  const decoded = jwt.verify(token, config.jwtSecret);
  if (decoded.type !== 'GUEST_EMERGENCY_ACCESS') {
    throw new Error('Token is not a valid guest emergency access token.');
  }

  return decoded;
};

module.exports = {
  generateGuestEmergencyToken,
  verifyGuestEmergencyToken,
};
