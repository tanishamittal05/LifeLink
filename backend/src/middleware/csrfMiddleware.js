/**
 * LifeLink - CSRF Protection Middleware
 * Defends against Cross-Site Request Forgery on state-modifying requests.
 *
 * For REST API clients utilizing Authorization: Bearer headers, requests are inherently immune
 * to standard cross-site form submission CSRF. For browser/cookie-authenticated scenarios,
 * custom header verification (X-Requested-With / X-CSRF-Token) is strictly enforced.
 */

const { formatError } = require('../utils/responseFormatter');

const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS'];

const csrfProtection = (req, res, next) => {
  if (SAFE_METHODS.includes(req.method)) {
    return next();
  }

  // If using Authorization Bearer header, CSRF is mitigated by standard CORS + preflight
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return next();
  }

  // For requests using cookies or unauthenticated mutations, require standard custom header
  const customHeader = req.headers['x-requested-with'] || req.headers['x-csrf-token'];
  if (!customHeader && req.cookies && Object.keys(req.cookies).length > 0) {
    return formatError(
      res,
      403,
      'CSRF validation failed: Missing X-Requested-With or X-CSRF-Token header on mutating request.'
    );
  }

  next();
};

module.exports = csrfProtection;
