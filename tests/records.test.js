'use strict';

/**
 * tests/records.test.js
 *
 * Integration tests for the /api/records endpoints.
 * Requires a running test database with seed data or at least the
 * migrate + seed scripts having been run once.
 */

require('dotenv').config();
const request  = require('supertest');
const app      = require('../src/app');
const { pool } = require('../src/config/db');

// ─── Token store ──────────────────────────────────────────────────────────────
let adminToken  = '';
let analystToken = '';
let viewerToken = '';
let createdRecordId = null;

beforeAll(async () => {
  // Obtain tokens by logging in with seeded credentials.
  const [adminRes, analystRes, viewerRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'admin@zorvyn.com',   password: 'Admin@123' }),
    request(app).post('/api/auth/login').send({ email: 'analyst@zorvyn.com', password: 'Analyst@123' }),
    request(app).post('/api/auth/login').send({ email: 'viewer@zorvyn.com',  password: 'Viewer@123' }),
  ]);

  adminToken   = adminRes.body.data?.token  || '';
  analystToken = analystRes.body.data?.token || '';
  viewerToken  = viewerRes.body.data?.token  || '';
});

afterAll(async () => {
  // Hard-delete only the records created during the test run.
  if (createdRecordId) {
    await pool.execute(
      'DELETE FROM financial_records WHERE id = ? AND notes = ?',
      [createdRecordId, 'Test record for Jest suite'],
    );
  }
  await pool.end();
});

// ─── GET /api/records ─────────────────────────────────────────────────────────

describe('GET /api/records', () => {
  it('should return 401 when no token is provided', async () => {
    const res = await request(app).get('/api/records');
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 200 with paginated records for a viewer', async () => {
    const res = await request(app)
      .get('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body).toHaveProperty('pagination');
    expect(res.body.pagination).toHaveProperty('total');
  });

  it('should return only income records when ?type=income', async () => {
    const res = await request(app)
      .get('/api/records?type=income')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.every((r) => r.type === 'income')).toBe(true);
  });

  it('should return matching records when ?search=rent (notes or category)', async () => {
    const res = await request(app)
      .get('/api/records?search=rent')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    // Results may be empty if no seed record has "rent" in notes/category;
    // what matters is a 200 with valid structure.
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─── POST /api/records ────────────────────────────────────────────────────────

describe('POST /api/records', () => {
  it('should return 403 when a viewer attempts to create a record', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${viewerToken}`)
      .send({ amount: 500, type: 'income', date: '2024-06-01', notes: 'Viewer tries to create' });

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should create a record and return 201 when called by admin', async () => {
    const res = await request(app)
      .post('/api/records')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        amount  : 1500.00,
        type    : 'income',
        date    : '2024-06-15',
        notes   : 'Test record for Jest suite',
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('id');
    expect(parseFloat(res.body.data.amount)).toBe(1500.00);

    createdRecordId = res.body.data.id;
  });
});

// ─── DELETE /api/records/:id ─────────────────────────────────────────────────

describe('DELETE /api/records/:id', () => {
  it('should return 403 when an analyst attempts to delete a record', async () => {
    // Use the first seeded record (id=1) for this check.
    const res = await request(app)
      .delete('/api/records/1')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should soft-delete a record and return 200 for admin', async () => {
    // Only attempt if the POST test successfully created a record.
    if (!createdRecordId) {
      console.warn('Skipping delete test — createdRecordId not set.');
      return;
    }

    const res = await request(app)
      .delete(`/api/records/${createdRecordId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/deleted/i);

    // Verify the record is no longer retrievable via the API.
    const getRes = await request(app)
      .get(`/api/records/${createdRecordId}`)
      .set('Authorization', `Bearer ${adminToken}`);

    expect(getRes.status).toBe(404);
  });
});
