/**
 * LifeLink - Role-Based Access Control (RBAC) Middleware
 * Restricts route access based on user role.
 */

const { formatError } = require('../utils/responseFormatter');

const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return formatError(res, 401, 'Authentication required before checking permissions.');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return formatError(
        res,
        403,
        `Forbidden: Role '${req.user.role}' is not authorized to access this resource. Required roles: ${allowedRoles.join(', ')}.`
      );
    }

    next();
  };
};

module.exports = {
  requireRole,
};
