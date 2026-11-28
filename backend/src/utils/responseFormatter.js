/**
 * LifeLink - API Response Formatter
 * Standardizes API responses across all v1 REST endpoints.
 */

const formatSuccess = (res, statusCode = 200, message = 'Operation completed successfully', data = {}) => {
  return res.status(statusCode).json({
    success: true,
    message,
    data,
  });
};

const formatError = (res, statusCode = 400, message = 'Request failed', errors = []) => {
  return res.status(statusCode).json({
    success: false,
    message,
    errors: Array.isArray(errors) ? errors : [errors],
  });
};

module.exports = {
  formatSuccess,
  formatError,
};
