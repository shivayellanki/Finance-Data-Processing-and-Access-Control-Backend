'use strict';

require('dotenv').config();
const mysql = require('mysql2/promise');

/**
 * Singleton MySQL connection pool.
 *
 * All database interaction in the application goes through this pool —
 * never create ad-hoc connections elsewhere. The pool handles connection
 * reuse, idle timeouts, and graceful release automatically.
 */
const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT, 10) || 3306,
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'zorvyn_finance',
  waitForConnections: true,
  connectionLimit: 10,      // Max concurrent connections
  queueLimit: 0,            // Unlimited request queue
  timezone: '+00:00',       // Store/retrieve timestamps in UTC
  charset: 'utf8mb4',       // Full Unicode support
});

/**
 * Verify connectivity at startup.
 * Logs a clear error and exits if the database is unreachable so the
 * process never silently starts in a broken state.
 */
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log(`✓ MySQL connected — ${process.env.DB_HOST}:${process.env.DB_PORT || 3306}/${process.env.DB_NAME}`);
    connection.release();
  } catch (err) {
    console.error('✗ MySQL connection failed:', err.message);
    process.exit(1);
  }
}

module.exports = { pool, testConnection };
