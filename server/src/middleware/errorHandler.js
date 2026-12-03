const env = require('../config/env');
const ApiError = require('../utils/ApiError');

function errorHandler(err, _req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'An unexpected error occurred.';
  let details = err.details || undefined;

  if (err instanceof ApiError) {
    statusCode = err.statusCode;
    message = err.message;
    details = err.details || undefined;
  } else if (err.code === '23505') {
    statusCode = 409;
    message = 'A conflicting record already exists.';
  } else if (err.code === '23514' || err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid input data.';
  } else if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Invalid JSON request body.';
  } else if (statusCode >= 500) {
    if (!env.isTest) {
      console.error('[Server Error]', err.message);
    }
    message = env.isProduction
      ? 'Internal server error. Please try again later.'
      : message;
  }

  const payload = {
    status: 'error',
    message,
  };

  if (details) {
    payload.errors = details;
  }

  res.status(statusCode).json(payload);
}

module.exports = errorHandler;
