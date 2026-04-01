'use strict';

const bcrypt  = require('bcryptjs');
const jwt     = require('jsonwebtoken');
const { pool }      = require('../config/db');
const logAudit      = require('../utils/auditLogger');

const SALT_ROUNDS = 10;

/**
 * Register a new user.
 *
 * @param {{ name: string, email: string, password: string, role?: string }} data
 * @returns {{ token: string, user: object }}
 */
async function register({ name, email, password, role = 'viewer' }) {
  // Check for duplicate email before attempting insert for a cleaner error.
  const [existing] = await pool.execute(
    'SELECT id FROM users WHERE email = ?',
    [email],
  );

  if (existing.length > 0) {
    const err = new Error('An account with this email already exists.');
    err.statusCode = 409;
    throw err;
  }

  const hashed = await bcrypt.hash(password, SALT_ROUNDS);

  const [result] = await pool.execute(
    `INSERT INTO users (name, email, password, role, status)
     VALUES (?, ?, ?, ?, 'active')`,
    [name, email, hashed, role],
  );

  const userId = result.insertId;

  const [rows] = await pool.execute(
    'SELECT id, name, email, role, status, created_at FROM users WHERE id = ?',
    [userId],
  );

  const user  = rows[0];
  const token = generateToken(user);

  return { token, user };
}

/**
 * Authenticate an existing user and return a JWT.
 *
 * @param {{ email: string, password: string }} credentials
 * @returns {{ token: string, user: object }}
 */
async function login({ email, password }) {
  const [rows] = await pool.execute(
    'SELECT id, name, email, password, role, status FROM users WHERE email = ?',
    [email],
  );

  if (rows.length === 0) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  const user = rows[0];

  const passwordMatch = await bcrypt.compare(password, user.password);
  if (!passwordMatch) {
    const err = new Error('Invalid email or password.');
    err.statusCode = 401;
    throw err;
  }

  if (user.status === 'inactive') {
    const err = new Error('Account is inactive.');
    err.statusCode = 403;
    throw err;
  }

  const token = generateToken(user);

  // Audit: log the login event.
  await logAudit(user.id, 'user_login', 'users', `User ${user.email} logged in`);

  // Remove the hashed password before returning.
  const { password: _pw, ...safeUser } = user;

  return { token, user: safeUser };
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function generateToken(user) {
  return jwt.sign(
    { id: user.id, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' },
  );
}

module.exports = { register, login };
