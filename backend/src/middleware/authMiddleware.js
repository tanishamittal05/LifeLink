/**
 * LifeLink - Authentication Middleware
 * Validates JWT Bearer tokens and checks against in-memory revocation repository.
 */

const jwt = require('jsonwebtoken');
const config = require('../config/env');
const tokenRevocationRepository = require('../repositories/tokenRevocationRepository');
const userRepository = require('../repositories/userRepository');
const { formatError } = require('../utils/responseFormatter');

const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return formatError(res, 401, 'Access denied. No authentication token provided.');
    }

    const token = authHeader.split(' ')[1];
    if (!token) {
      return formatError(res, 401, 'Access denied. Malformed authorization header.');
    }

    // Verify JWT
    const decoded = jwt.verify(token, config.jwtSecret);

    // Check token revocation by token string and JTI digest
    const isRevokedByToken = await tokenRevocationRepository.isRevoked(token);
    const isRevokedByJti = decoded.jti ? await tokenRevocationRepository.isRevoked(decoded.jti) : false;
    if (isRevokedByToken || isRevokedByJti) {
      return formatError(res, 401, 'Session invalidated. Token has been revoked. Please log in again.');
    }

    // Resolve live user from datastore to prevent stale JWT claims
    const liveUser = await userRepository.findById(decoded.id);
    if (!liveUser) {
      return formatError(res, 401, 'Authentication failed: User no longer exists.');
    }

    if (liveUser.status === 'SUSPENDED' || liveUser.status === 'DEACTIVATED' || liveUser.isActive === false) {
      return formatError(res, 403, 'Account has been suspended or deactivated. Please contact support.');
    }

    // Populate req.user with live server-side attributes
    req.user = {
      ...decoded,
      id: liveUser.id,
      email: liveUser.email,
      fullName: liveUser.fullName,
      role: liveUser.role,
      hospitalId: liveUser.hospitalId || null,
      doctorId: liveUser.doctorId || null,
      ambulanceId: liveUser.ambulanceId || null,
      status: liveUser.status,
    };
    req.token = token;
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return formatError(res, 401, 'Authentication token expired. Please log in again.');
    }
    return formatError(res, 401, 'Invalid authentication token.');
  }
};

/**
 * Optional authentication: attaches req.user if a valid token is provided,
 * but allows unauthenticated requests through with req.user = null.
 */
const optionalAuthMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, config.jwtSecret);
      const isRevokedByToken = await tokenRevocationRepository.isRevoked(token);
      const isRevokedByJti = decoded.jti ? await tokenRevocationRepository.isRevoked(decoded.jti) : false;
      if (!isRevokedByToken && !isRevokedByJti) {
        const liveUser = await userRepository.findById(decoded.id);
        if (liveUser && liveUser.status !== 'SUSPENDED' && liveUser.status !== 'DEACTIVATED' && liveUser.isActive !== false) {
          req.user = {
            ...decoded,
            id: liveUser.id,
            email: liveUser.email,
            fullName: liveUser.fullName,
            role: liveUser.role,
            hospitalId: liveUser.hospitalId || null,
            doctorId: liveUser.doctorId || null,
            ambulanceId: liveUser.ambulanceId || null,
            status: liveUser.status,
          };
          req.token = token;
        }
      }
    }
  } catch (err) {
    // Gracefully ignore token errors for optional auth
    req.user = null;
  }
  next();
};

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
};
