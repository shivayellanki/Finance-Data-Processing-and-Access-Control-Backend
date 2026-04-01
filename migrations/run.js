'use strict';

/**
 * migrations/run.js
 *
 * Creates all database tables in dependency order.
 * Run with:  npm run migrate
 *
 * The script is idempotent — it uses CREATE TABLE IF NOT EXISTS so it is
 * safe to re-run on an existing database without destroying data.
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

async function migrate() {
  // Use a single throwaway connection for DDL statements — no pool needed.
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT, 10) || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME || 'zorvyn_finance',
    multipleStatements: false,
  });

  console.log('▶  Running migrations…\n');

  try {
    // ── 1. users ──────────────────────────────────────────────────────────────
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS users (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        name        VARCHAR(100)  NOT NULL,
        email       VARCHAR(150)  NOT NULL UNIQUE,
        password    VARCHAR(255)  NOT NULL,
        role        ENUM('viewer','analyst','admin') NOT NULL DEFAULT 'viewer',
        status      ENUM('active','inactive') NOT NULL DEFAULT 'active',
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('  ✓ Table: users');

    // ── 2. categories ─────────────────────────────────────────────────────────
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS categories (
        id    INT AUTO_INCREMENT PRIMARY KEY,
        name  VARCHAR(100) NOT NULL UNIQUE,
        type  ENUM('income','expense') NOT NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('  ✓ Table: categories');

    // ── 3. financial_records ──────────────────────────────────────────────────
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS financial_records (
        id          INT AUTO_INCREMENT PRIMARY KEY,
        user_id     INT NOT NULL,
        amount      DECIMAL(15,2) NOT NULL,
        type        ENUM('income','expense') NOT NULL,
        category_id INT,
        date        DATE NOT NULL,
        notes       TEXT,
        is_deleted  TINYINT(1) NOT NULL DEFAULT 0,
        created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        CONSTRAINT fk_fr_user     FOREIGN KEY (user_id)     REFERENCES users(id),
        CONSTRAINT fk_fr_category FOREIGN KEY (category_id) REFERENCES categories(id)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('  ✓ Table: financial_records');

    // ── 4. audit_log ──────────────────────────────────────────────────────────
    await connection.execute(`
      CREATE TABLE IF NOT EXISTS audit_log (
        id         INT AUTO_INCREMENT PRIMARY KEY,
        user_id    INT,
        action     VARCHAR(100) NOT NULL,
        target     VARCHAR(100),
        detail     TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        CONSTRAINT fk_al_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
    `);
    console.log('  ✓ Table: audit_log');

    console.log('\n✅  All migrations completed successfully.');
  } finally {
    await connection.end();
  }
}

migrate().catch((err) => {
  console.error('\n✗  Migration failed:', err.message);
  process.exit(1);
});
