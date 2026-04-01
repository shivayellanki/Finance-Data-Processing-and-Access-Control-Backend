'use strict';

const { sendError } = require('../utils/response');

/**
 * requireRole — Role-Based Access Control (RBAC) middleware factory.
 *
 * Returns a middleware function that allows the request to proceed only
 * if the authenticated user's role is in the allowed list. Must be
 * used after verifyToken (req.user must already be set).
 *
 * Usage:
 *   router.get('/admin-only', verifyToken, requireRole('admin'), handler)
 *   router.get('/analysts',   verifyToken, requireRole('analyst', 'admin'), handler)
 *
 * @param {...string} allowedRoles - One or more roles that may access the route
 * @returns {Function} Express middleware
 */
function requireRole(...allowedRoles) {
  return function roleGuard(req, res, next) {
    if (!req.user) {
      // Defensive check — should never happen if verifyToken ran first.
      return sendError(res, 'Authentication required.', 401);
    }

    if (!allowedRoles.includes(req.user.role)) {
      return sendError(
        res,
        `Access denied. Requires one of: [${allowedRoles.join(', ')}]`,
        403,
      );
    }

    next();
  };
}

module.exports = { requireRole };
