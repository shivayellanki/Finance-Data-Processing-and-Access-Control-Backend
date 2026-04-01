'use strict';

const { pool }  = require('../config/db');
const logAudit  = require('../utils/auditLogger');

/**
 * Build and execute a filtered, paginated query for financial records.
 *
 * Filters (all optional):
 *   type        — 'income' | 'expense'
 *   category_id — integer
 *   from        — YYYY-MM-DD  (inclusive lower bound on date)
 *   to          — YYYY-MM-DD  (inclusive upper bound on date)
 *   search      — fulltext across notes and category name
 *   page        — integer >= 1 (default 1)
 *   limit       — integer 1–100 (default 20)
 */
async function getRecords({ type, category_id, from, to, search, page = 1, limit = 20 }) {
  limit         = Math.min(parseInt(limit, 10) || 20, 100);
  page          = parseInt(page, 10) || 1;
  const offset  = (page - 1) * limit;

  // Build WHERE clauses dynamically; is_deleted = 0 is always enforced.
  const conditions = ['fr.is_deleted = 0'];
  const params     = [];

  if (type) {
    conditions.push('fr.type = ?');
    params.push(type);
  }

  if (category_id) {
    conditions.push('fr.category_id = ?');
    params.push(parseInt(category_id, 10));
  }

  if (from) {
    conditions.push('fr.date >= ?');
    params.push(from);
  }

  if (to) {
    conditions.push('fr.date <= ?');
    params.push(to);
  }

  if (search) {
    conditions.push('(fr.notes LIKE ? OR c.name LIKE ?)');
    params.push(`%${search}%`, `%${search}%`);
  }

  const whereClause = conditions.join(' AND ');

  const baseQuery = `
    FROM financial_records fr
    LEFT JOIN categories c ON fr.category_id = c.id
    WHERE ${whereClause}
  `;

  // Count query (no pagination params).
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total ${baseQuery}`,
    params,
  );

  // Data query (pagination params appended).
  const [records] = await pool.execute(
    `SELECT fr.id, fr.user_id, fr.amount, fr.type,
            fr.category_id, c.name AS category_name, c.type AS category_type,
            fr.date, fr.notes, fr.created_at, fr.updated_at
     ${baseQuery}
     ORDER BY fr.date DESC, fr.id DESC
     LIMIT ${limit} OFFSET ${offset}`,
    params,
  );

  return { records, total, page, limit };
}

/**
 * Return a single non-deleted financial record.
 *
 * @param {number} id
 */
async function getRecordById(id) {
  const [rows] = await pool.execute(
    `SELECT fr.id, fr.user_id, fr.amount, fr.type,
            fr.category_id, c.name AS category_name, c.type AS category_type,
            fr.date, fr.notes, fr.created_at, fr.updated_at
     FROM financial_records fr
     LEFT JOIN categories c ON fr.category_id = c.id
     WHERE fr.id = ? AND fr.is_deleted = 0`,
    [id],
  );

  if (rows.length === 0) {
    const err = new Error('Financial record not found.');
    err.statusCode = 404;
    throw err;
  }

  return rows[0];
}

/**
 * Create a new financial record and write an audit entry.
 *
 * @param {{ amount, type, category_id?, date, notes? }} data
 * @param {number} userId - Acting admin's user id
 */
async function createRecord({ amount, type, category_id = null, date, notes = null }, userId) {
  const [result] = await pool.execute(
    `INSERT INTO financial_records (user_id, amount, type, category_id, date, notes, is_deleted)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [userId, amount, type, category_id || null, date, notes || null],
  );

  const record = await getRecordById(result.insertId);

  await logAudit(
    userId,
    'record_created',
    'financial_records',
    `Record id=${result.insertId} created — ${type} ${amount}`,
  );

  return record;
}

/**
 * Update an existing non-deleted financial record (partial update).
 *
 * @param {number} id
 * @param {object} updates
 * @param {number} userId - Acting admin's user id
 */
async function updateRecord(id, updates, userId) {
  // Ensure the record exists before attempting to update.
  await getRecordById(id);

  const allowedFields = ['amount', 'type', 'category_id', 'date', 'notes'];
  const setClauses    = [];
  const params        = [];

  for (const field of allowedFields) {
    if (updates[field] !== undefined) {
      setClauses.push(`${field} = ?`);
      params.push(updates[field] === null ? null : updates[field]);
    }
  }

  if (setClauses.length === 0) {
    const err = new Error('No updatable fields provided.');
    err.statusCode = 400;
    throw err;
  }

  params.push(id);

  await pool.execute(
    `UPDATE financial_records SET ${setClauses.join(', ')} WHERE id = ? AND is_deleted = 0`,
    params,
  );

  const updated = await getRecordById(id);

  await logAudit(
    userId,
    'record_updated',
    'financial_records',
    `Record id=${id} updated — fields: ${setClauses.map(c => c.split(' = ')[0]).join(', ')}`,
  );

  return updated;
}

/**
 * Soft-delete a financial record (sets is_deleted = 1) and audits.
 *
 * @param {number} id
 * @param {number} userId - Acting admin's user id
 */
async function deleteRecord(id, userId) {
  // Ensure the record exists and is not already deleted.
  await getRecordById(id);

  await pool.execute(
    'UPDATE financial_records SET is_deleted = 1 WHERE id = ?',
    [id],
  );

  await logAudit(
    userId,
    'record_deleted',
    'financial_records',
    `Record id=${id} soft-deleted`,
  );
}

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
