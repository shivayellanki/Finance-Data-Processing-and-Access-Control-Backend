'use strict';

const { sendError } = require('../utils/response');

/**
 * Global error handling middleware.
 *
 * Must be mounted last in app.js (after all routes) so Express routes
 * unhandled promise rejections and thrown errors here via next(err).
 *
 * Security note: stack traces are stripped in production to prevent
 * internal implementation details from leaking to API consumers.
 */
// eslint-disable-next-line no-unused-vars
function errorMiddleware(err, req, res, next) {
  const isDev = process.env.NODE_ENV !== 'production';

  // Log the full error server-side regardless of environment.
  console.error('[ErrorMiddleware]', {
    method  : req.method,
    url     : req.originalUrl,
    message : err.message,
    stack   : err.stack,
  });

  // Map known error types to appropriate HTTP codes.
  let statusCode = err.statusCode || err.status || 500;
  let message    = err.message || 'An unexpected error occurred.';

  // Handle mysql2 duplicate-entry constraint violations.
  if (err.code === 'ER_DUP_ENTRY') {
    statusCode = 409;
    message    = 'A record with those details already exists.';
  }

  // Handle mysql2 foreign key constraint violations.
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    statusCode = 400;
    message    = 'Referenced resource does not exist.';
  }

  const responseBody = {
    success: false,
    message,
  };

  if (isDev && err.stack) {
    responseBody.stack = err.stack;
  }

  return res.status(statusCode).json(responseBody);
}

module.exports = { errorMiddleware };
