'use strict';

/**
 * tests/dashboard.test.js
 *
 * Integration tests for the /api/dashboard endpoints.
 */

require('dotenv').config();
const request  = require('supertest');
const app      = require('../src/app');
const { pool } = require('../src/config/db');

let viewerToken  = '';
let analystToken = '';
let adminToken   = '';

beforeAll(async () => {
  const [viewerRes, analystRes, adminRes] = await Promise.all([
    request(app).post('/api/auth/login').send({ email: 'viewer@zorvyn.com',  password: 'Viewer@123' }),
    request(app).post('/api/auth/login').send({ email: 'analyst@zorvyn.com', password: 'Analyst@123' }),
    request(app).post('/api/auth/login').send({ email: 'admin@zorvyn.com',   password: 'Admin@123' }),
  ]);

  viewerToken  = viewerRes.body.data?.token  || '';
  analystToken = analystRes.body.data?.token || '';
  adminToken   = adminRes.body.data?.token   || '';
});

afterAll(async () => {
  await pool.end();
});

// ─── Summary ──────────────────────────────────────────────────────────────────

describe('GET /api/dashboard/summary', () => {
  it('should return 200 and correct shape for viewer', async () => {
    const res = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('total_income');
    expect(res.body.data).toHaveProperty('total_expenses');
    expect(res.body.data).toHaveProperty('net_balance');
    expect(res.body.data).toHaveProperty('total_records');
    expect(typeof res.body.data.total_income).toBe('number');
  });
});

// ─── Trends ───────────────────────────────────────────────────────────────────

describe('GET /api/dashboard/trends', () => {
  it('should return 403 for viewer (not allowed)', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(403);
    expect(res.body.success).toBe(false);
  });

  it('should return 200 with trend data for analyst', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?period=monthly')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);

    if (res.body.data.length > 0) {
      const item = res.body.data[0];
      expect(item).toHaveProperty('period_label');
      expect(item).toHaveProperty('income');
      expect(item).toHaveProperty('expenses');
      expect(item).toHaveProperty('net');
    }
  });

  it('should return weekly trends when period=weekly for admin', async () => {
    const res = await request(app)
      .get('/api/dashboard/trends?period=weekly')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});

// ─── By Category ──────────────────────────────────────────────────────────────

describe('GET /api/dashboard/by-category', () => {
  it('should return correct shape with category, type, total, count', async () => {
    const res = await request(app)
      .get('/api/dashboard/by-category')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);

    if (res.body.data.length > 0) {
      const item = res.body.data[0];
      expect(item).toHaveProperty('category');
      expect(item).toHaveProperty('type');
      expect(item).toHaveProperty('total');
      expect(item).toHaveProperty('count');
      expect(typeof item.total).toBe('number');
    }
  });
});

// ─── Recent Records ───────────────────────────────────────────────────────────

describe('GET /api/dashboard/recent', () => {
  it('should return an array of records (up to default 10)', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent')
      .set('Authorization', `Bearer ${viewerToken}`);

    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.data)).toBe(true);
    expect(res.body.data.length).toBeLessThanOrEqual(10);
  });

  it('should respect the ?limit query param', async () => {
    const res = await request(app)
      .get('/api/dashboard/recent?limit=5')
      .set('Authorization', `Bearer ${analystToken}`);

    expect(res.status).toBe(200);
    expect(res.body.data.length).toBeLessThanOrEqual(5);
  });
});
