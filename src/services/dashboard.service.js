'use strict';

const { pool } = require('../config/db');

/**
 * Summary KPIs: total income, total expenses, net balance, record count.
 * Access: viewer, analyst, admin.
 */
async function getSummary() {
  const [[row]] = await pool.execute(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 0) AS net_balance,
      COUNT(*) AS total_records
    FROM financial_records
    WHERE is_deleted = 0
  `);

  return {
    total_income   : parseFloat(row.total_income),
    total_expenses : parseFloat(row.total_expenses),
    net_balance    : parseFloat(row.net_balance),
    total_records  : row.total_records,
  };
}

/**
 * Aggregate totals and counts grouped by category.
 * Access: viewer, analyst, admin.
 */
async function getByCategory() {
  const [rows] = await pool.execute(`
    SELECT
      c.name          AS category,
      fr.type,
      ROUND(SUM(fr.amount), 2) AS total,
      COUNT(*)        AS count
    FROM financial_records fr
    LEFT JOIN categories c ON fr.category_id = c.id
    WHERE fr.is_deleted = 0
    GROUP BY fr.category_id, c.name, fr.type
    ORDER BY total DESC
  `);

  return rows.map((r) => ({
    category: r.category || 'Uncategorised',
    type    : r.type,
    total   : parseFloat(r.total),
    count   : r.count,
  }));
}

/**
 * Time-series trend data grouped by period (monthly or weekly).
 * Access: analyst, admin.
 *
 * @param {'monthly'|'weekly'} period
 */
async function getTrends(period = 'monthly') {
  let periodExpr;
  let labelExpr;

  if (period === 'weekly') {
    // ISO year-week, e.g. "2024-W15"
    periodExpr = `CONCAT(YEAR(date), '-W', LPAD(WEEK(date, 3), 2, '0'))`;
    labelExpr  = periodExpr;
  } else {
    // Calendar month, e.g. "2024-03"
    periodExpr = `DATE_FORMAT(date, '%Y-%m')`;
    labelExpr  = periodExpr;
  }

  const [rows] = await pool.execute(`
    SELECT
      ${labelExpr} AS period_label,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE 0 END), 2) AS income,
      ROUND(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 2) AS expenses,
      ROUND(SUM(CASE WHEN type = 'income'  THEN amount ELSE -amount END), 2) AS net
    FROM financial_records
    WHERE is_deleted = 0
    GROUP BY period_label
    ORDER BY period_label ASC
  `);

  return rows.map((r) => ({
    period_label: r.period_label,
    income      : parseFloat(r.income),
    expenses    : parseFloat(r.expenses),
    net         : parseFloat(r.net),
  }));
}

/**
 * Most recent N non-deleted records with category name joined.
 * Access: viewer, analyst, admin.
 *
 * @param {number} limit — default 10, max 100
 */
async function getRecentRecords(limit = 10) {
  limit = Math.min(parseInt(limit, 10) || 10, 100);

  const [rows] = await pool.execute(
    `SELECT fr.id, fr.user_id, fr.amount, fr.type,
            fr.category_id, c.name AS category_name,
            fr.date, fr.notes, fr.created_at
     FROM financial_records fr
     LEFT JOIN categories c ON fr.category_id = c.id
     WHERE fr.is_deleted = 0
     ORDER BY fr.created_at DESC, fr.id DESC
     LIMIT ${limit}`
  );

  return rows;
}

module.exports = { getSummary, getByCategory, getTrends, getRecentRecords };
