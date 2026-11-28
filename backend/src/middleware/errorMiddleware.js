/**
 * LifeLink - Centralized Error Handling Middleware
 */

const { formatError } = require('../utils/responseFormatter');

const notFoundHandler = (req, res) => {
  return formatError(
    res,
    404,
    `Route '${req.originalUrl}' not found on LifeLink API.`
  );
};

const errorHandler = (err, req, res, next) => {
  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  const errors = err.errors || [message];

  if (statusCode >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[LifeLink Server Error]', {
      message: err.message,
      stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
      url: req.originalUrl,
      method: req.method,
    });
  }

  return formatError(res, statusCode, message, errors);
};

module.exports = {
  notFoundHandler,
  errorHandler,
};
