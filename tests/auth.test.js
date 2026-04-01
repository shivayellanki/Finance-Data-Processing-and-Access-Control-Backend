'use strict';

/**
 * tests/auth.test.js
 *
 * Integration tests for POST /api/auth/register and /api/auth/login.
 *
 * NOTE: These tests target a real test database. Configure a separate
 * DB_NAME in your .env (e.g. zorvyn_finance_test) and run migrations
 * before running the suite, or mock the pool for CI environments.
 */

require('dotenv').config();
const request = require('supertest');
const app     = require('../src/app');
const { pool } = require('../src/config/db');

// Unique test email to avoid conflicts with seed data across runs.
const TEST_EMAIL = `test_auth_${Date.now()}@zorvyn.test`;

afterAll(async () => {
  // Clean up test user and close pool.
  await pool.execute('DELETE FROM users WHERE email = ?', [TEST_EMAIL]);
  await pool.end();
});

// ─── Register ─────────────────────────────────────────────────────────────────

describe('POST /api/auth/register', () => {
  it('should register a new user and return a JWT token (201)', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Test User', email: TEST_EMAIL, password: 'TestPass1' });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user).toHaveProperty('id');
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('should return 409 on duplicate email', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Duplicate User', email: TEST_EMAIL, password: 'TestPass1' });

    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('should return 400 on missing required fields', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'No Email' }); // missing email and password

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
    expect(res.body).toHaveProperty('errors');
    expect(Array.isArray(res.body.errors)).toBe(true);
  });

  it('should return 400 when password is too weak', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Weak Pass', email: `weak_${Date.now()}@zorvyn.test`, password: 'abc' });

    expect(res.status).toBe(400);
    expect(res.body.success).toBe(false);
  });
});

// ─── Login ────────────────────────────────────────────────────────────────────

describe('POST /api/auth/login', () => {
  it('should login with correct credentials and return a JWT token (200)', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: 'TestPass1' });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toHaveProperty('token');
    expect(res.body.data.user).not.toHaveProperty('password');
  });

  it('should return 401 on wrong password', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: TEST_EMAIL, password: 'WrongPassword9' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it('should return 401 on non-existent email', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nobody@zorvyn.test', password: 'SomePass1' });

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
