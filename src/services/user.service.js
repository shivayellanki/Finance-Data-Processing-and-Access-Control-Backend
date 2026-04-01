'use strict';

const { pool }  = require('../config/db');
const logAudit  = require('../utils/auditLogger');

/**
 * Return a paginated list of all users (passwords excluded).
 *
 * @param {{ page: number, limit: number }} options
 */
async function getAllUsers({ page = 1, limit = 20 }) {
  limit = Math.min(limit, 100);
  const offset = (page - 1) * limit;

  const [[{ total }], rows] = await Promise.all([
    pool.execute('SELECT COUNT(*) AS total FROM users'),
    pool.execute(
      `SELECT id, name, email, role, status, created_at, updated_at
       FROM users
       ORDER BY created_at DESC
       LIMIT ? OFFSET ?`,
      [limit, offset],
    ),
  ]);

  return { users: rows[0], total, page, limit };
}

/**
 * Return a single user by id (password excluded).
 *
 * @param {number} id
 */
async function getUserById(id) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, role, status, created_at, updated_at FROM users WHERE id = ?',
    [id],
  );

  if (rows.length === 0) {
    const err = new Error('User not found.');
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}

/**
 * Update a user's role.
 *
 * @param {number} targetId  - User whose role changes
 * @param {string} newRole   - New role value
 * @param {number} actorId   - Admin performing the change (for audit)
 */
async function updateUserRole(targetId, newRole, actorId) {
  await getUserById(targetId); // Throws 404 if not found.

  await pool.execute(
    'UPDATE users SET role = ? WHERE id = ?',
    [newRole, targetId],
  );

  await logAudit(
    actorId,
    'user_role_changed',
    'users',
    `User id=${targetId} role changed to '${newRole}'`,
  );

  return getUserById(targetId);
}

/**
 * Update a user's status.
 *
 * @param {number} targetId  - User whose status changes
 * @param {string} newStatus - New status value
 * @param {number} actorId   - Admin performing the change (for audit)
 */
async function updateUserStatus(targetId, newStatus, actorId) {
  await getUserById(targetId); // Throws 404 if not found.

  await pool.execute(
    'UPDATE users SET status = ? WHERE id = ?',
    [newStatus, targetId],
  );

  await logAudit(
    actorId,
    'user_status_changed',
    'users',
    `User id=${targetId} status changed to '${newStatus}'`,
  );

  return getUserById(targetId);
}

module.exports = { getAllUsers, getUserById, updateUserRole, updateUserStatus };
