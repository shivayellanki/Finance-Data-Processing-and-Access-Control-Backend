'use strict';

const { pool } = require('../config/db');

/**
 * Writes a structured entry to the audit_log table.
 *
 * Called exclusively from the service layer so that audit records are
 * always created within the same logical operation that triggered the
 * change. This keeps controllers free of audit concerns and ensures the
 * log is populated even when the same service is called from multiple
 * places (e.g. tests, admin scripts).
 *
 * Failures are intentionally non-fatal — a logging error must never
 * break the primary operation. The error is written to stderr so it
 * surfaces in log aggregators without crashing the request.
 *
 * @param {number|null} userId  - ID of the acting user (null if anonymous)
 * @param {string}      action  - Short action identifier, e.g. 'record_deleted'
 * @param {string|null} target  - Affected resource, e.g. 'financial_records'
 * @param {string|null} detail  - Free-form detail string for auditors
 */
async function logAudit(userId, action, target = null, detail = null) {
  try {
    await pool.execute(
      `INSERT INTO audit_log (user_id, action, target, detail)
       VALUES (?, ?, ?, ?)`,
      [userId ?? null, action, target ?? null, detail ?? null],
    );
  } catch (err) {
    // Audit logging must never crash the calling operation.
    console.error('[AuditLogger] Failed to write audit entry:', err.message);
  }
}

module.exports = logAudit;
