'use strict';

/**
 * seeds/seed.js
 *
 * Populates the database with demo data for development and testing.
 * Run with:  npm run seed
 *
 * The script is idempotent — it checks for existing seed rows before
 * inserting so running it twice does not produce duplicates. However,
 * it will skip already-seeded data rather than update it.
 *
 * Seed data:
 *   • 3 users  (admin, analyst, viewer)
 *   • 9 categories
 *   • 50 financial records spread over the past 6 months
 */

require('dotenv').config();
const mysql  = require('mysql2/promise');
const bcrypt = require('bcryptjs');

// ─── helpers ────────────────────────────────────────────────────────────────

/** Returns a random element from an array. */
function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

/**
 * Returns a DATE string (YYYY-MM-DD) a random number of days in the
 * past, up to `maxDaysAgo` days back from today.
 */
function randomPastDate(maxDaysAgo = 180) {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * maxDaysAgo));
  return d.toISOString().split('T')[0];
}

/** Returns a DECIMAL amount between min and max (2 dp). */
function randomAmount(min = 100, max = 50000) {
  return parseFloat((Math.random() * (max - min) + min).toFixed(2));
}

// ─── main ────────────────────────────────────────────────────────────────────

async function seed() {
  const connection = await mysql.createConnection({
    host    : process.env.DB_HOST     || 'localhost',
    port    : parseInt(process.env.DB_PORT, 10) || 3306,
    user    : process.env.DB_USER     || 'root',
    password: process.env.DB_PASSWORD || '',
    database: process.env.DB_NAME     || 'zorvyn_finance',
  });

  console.log('▶  Running seed script…\n');

  try {
    // ── 1. Users ─────────────────────────────────────────────────────────────
    const SALT_ROUNDS = 10;
    const usersData = [
      { name: 'Zorvyn Admin',   email: 'admin@zorvyn.com',   password: 'Admin@123',   role: 'admin'   },
      { name: 'Zorvyn Analyst', email: 'analyst@zorvyn.com', password: 'Analyst@123', role: 'analyst' },
      { name: 'Zorvyn Viewer',  email: 'viewer@zorvyn.com',  password: 'Viewer@123',  role: 'viewer'  },
    ];

    const userIds = {};

    for (const u of usersData) {
      const [existing] = await connection.execute(
        'SELECT id FROM users WHERE email = ?',
        [u.email],
      );

      if (existing.length > 0) {
        console.log(`  ⟳ User already exists — ${u.email}`);
        userIds[u.role] = existing[0].id;
        continue;
      }

      const hash = await bcrypt.hash(u.password, SALT_ROUNDS);
      const [result] = await connection.execute(
        `INSERT INTO users (name, email, password, role, status)
         VALUES (?, ?, ?, ?, 'active')`,
        [u.name, u.email, hash, u.role],
      );
      userIds[u.role] = result.insertId;
      console.log(`  ✓ User created — ${u.email} (id=${result.insertId})`);
    }

    // ── 2. Categories ─────────────────────────────────────────────────────────
    const categoriesData = [
      { name: 'Salary',        type: 'income'  },
      { name: 'Freelance',     type: 'income'  },
      { name: 'Investment',    type: 'income'  },
      { name: 'Other Income',  type: 'income'  },
      { name: 'Rent',          type: 'expense' },
      { name: 'Food',          type: 'expense' },
      { name: 'Utilities',     type: 'expense' },
      { name: 'Travel',        type: 'expense' },
      { name: 'Healthcare',    type: 'expense' },
    ];

    const categoryIds = { income: [], expense: [] };

    for (const cat of categoriesData) {
      const [existing] = await connection.execute(
        'SELECT id FROM categories WHERE name = ?',
        [cat.name],
      );

      if (existing.length > 0) {
        console.log(`  ⟳ Category already exists — ${cat.name}`);
        categoryIds[cat.type].push(existing[0].id);
        continue;
      }

      const [result] = await connection.execute(
        'INSERT INTO categories (name, type) VALUES (?, ?)',
        [cat.name, cat.type],
      );
      categoryIds[cat.type].push(result.insertId);
      console.log(`  ✓ Category created — ${cat.name} (id=${result.insertId})`);
    }

    // ── 3. Financial Records ──────────────────────────────────────────────────
    const [existingRecords] = await connection.execute(
      'SELECT COUNT(*) AS cnt FROM financial_records',
    );

    if (existingRecords[0].cnt >= 50) {
      console.log('\n  ⟳ Financial records already seeded — skipping.');
    } else {
      const adminId   = userIds['admin'];
      const recordsToInsert = 50;
      const sampleNotes = [
        'Monthly salary credit',
        'Freelance project payment',
        'Stock dividend received',
        'Apartment rent payment',
        'Grocery shopping',
        'Electricity and water bill',
        'Flight ticket to conference',
        'Doctor consultation fee',
        'Client retainer income',
        'Q1 investment returns',
        'Office supplies',
        'Team lunch',
        'Internet subscription',
        'Taxi to airport',
        'Pharmacy purchase',
        null, // some records have no notes
        null,
      ];

      for (let i = 0; i < recordsToInsert; i++) {
        const type      = pick(['income', 'expense']);
        const catId     = pick(categoryIds[type]);
        const date      = randomPastDate(180);
        const amount    = randomAmount(
          type === 'income' ? 1000 : 50,
          type === 'income' ? 100000 : 25000,
        );
        const notes     = pick(sampleNotes);

        await connection.execute(
          `INSERT INTO financial_records
             (user_id, amount, type, category_id, date, notes, is_deleted)
           VALUES (?, ?, ?, ?, ?, ?, 0)`,
          [adminId, amount, type, catId, date, notes],
        );
      }

      console.log(`  ✓ Inserted ${recordsToInsert} financial records`);
    }

    console.log('\n✅  Seed completed successfully.');
    console.log('\n  Demo credentials:');
    console.log('    admin@zorvyn.com   / Admin@123   (role: admin)');
    console.log('    analyst@zorvyn.com / Analyst@123 (role: analyst)');
    console.log('    viewer@zorvyn.com  / Viewer@123  (role: viewer)');
  } finally {
    await connection.end();
  }
}

seed().catch((err) => {
  console.error('\n✗  Seed failed:', err.message);
  process.exit(1);
});
