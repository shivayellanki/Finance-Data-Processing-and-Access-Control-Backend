'use strict';

/**
 * Standardised HTTP response helpers.
 *
 * Every controller must go through sendSuccess or sendError — never call
 * res.json() directly. This guarantees a consistent envelope shape that
 * the frontend and API consumers can depend on, regardless of which route
 * handled the request.
 */

/**
 * Send a successful JSON response.
 *
 * @param {import('express').Response} res       - Express response object
 * @param {*}                          data      - Payload to include in `data`
 * @param {string}                     message   - Human-readable status message
 * @param {number}                     [statusCode=200] - HTTP status code
 * @param {object|null}                [pagination]     - Pagination metadata
 */
function sendSuccess(res, data, message = 'Success', statusCode = 200, pagination = null) {
  const body = {
    success: true,
    message,
    data,
  };

  if (pagination !== null) {
    body.pagination = pagination;
  }

  return res.status(statusCode).json(body);
}

/**
 * Send an error JSON response.
 *
 * @param {import('express').Response} res         - Express response object
 * @param {string}                     message     - Human-readable error message
 * @param {number}                     [statusCode=400] - HTTP status code
 * @param {Array}                      [errors=[]] - Field-level validation errors
 */
function sendError(res, message = 'An error occurred', statusCode = 400, errors = []) {
  const body = {
    success: false,
    message,
  };

  if (errors.length > 0) {
    body.errors = errors;
  }

  return res.status(statusCode).json(body);
}

module.exports = { sendSuccess, sendError };
