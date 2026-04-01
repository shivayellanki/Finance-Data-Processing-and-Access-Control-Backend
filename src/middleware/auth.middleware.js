'use strict';

const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { sendError } = require('../utils/response');

/**
 * verifyToken — JWT authentication middleware.
 *
 * Validates the Bearer token in the Authorization header, loads the
 * matching user from the database, and attaches the user record to
 * req.user for downstream middleware and controllers to consume.
 *
 * Rejects with:
 *   401  — missing / malformed / expired token
 *   403  — valid token but account is inactive
 *   404  — token references a user that no longer exists
 */
async function verifyToken(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return sendError(res, 'Access denied. No token provided.', 401);
  }

  const token = authHeader.split(' ')[1];

  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return sendError(res, 'Token has expired. Please log in again.', 401);
    }
    return sendError(res, 'Invalid token.', 401);
  }

  // Reload user from DB to capture any role / status changes made after
  // the token was issued (e.g. an admin deactivating an account).
  const [rows] = await pool.execute(
    'SELECT id, name, email, role, status FROM users WHERE id = ?',
    [decoded.id],
  );

  if (rows.length === 0) {
    return sendError(res, 'User not found.', 404);
  }

  const user = rows[0];

  if (user.status === 'inactive') {
    return sendError(res, 'Account is inactive.', 403);
  }

  req.user = user;
  next();
}

module.exports = { verifyToken };
