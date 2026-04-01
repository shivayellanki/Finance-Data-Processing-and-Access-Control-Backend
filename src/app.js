'use strict';

require('dotenv').config();

const express            = require('express');
const helmet             = require('helmet');
const cors               = require('cors');
const apiRoutes          = require('./routes/index');
const { errorMiddleware } = require('./middleware/error.middleware');
const { sendError }      = require('./utils/response');

const app = express();

// ─── Security headers ────────────────────────────────────────────────────────
// helmet() sets a suite of HTTP headers that protect against common web
// vulnerabilities (XSS, clickjacking, MIME sniffing, etc.).
app.use(helmet());

// ─── CORS ────────────────────────────────────────────────────────────────────
// All origins are allowed for this assessment scope.
// In production, replace the origin with the specific frontend domain.
app.use(cors());

// ─── Body parsers ────────────────────────────────────────────────────────────
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Health check ────────────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    success : true,
    message : 'zorvyn-finance-api is running',
    env     : process.env.NODE_ENV || 'development',
    version : process.env.npm_package_version || '1.0.0',
    ts      : new Date().toISOString(),
  });
});

// ─── API routes ──────────────────────────────────────────────────────────────
app.use('/api', apiRoutes);

// ─── 404 handler ─────────────────────────────────────────────────────────────
// Must be placed after all defined routes.
app.use((req, res) => {
  sendError(res, `Route ${req.method} ${req.originalUrl} not found.`, 404);
});

// ─── Global error middleware ─────────────────────────────────────────────────
// Must be the last middleware registered (4-arg signature).
app.use(errorMiddleware);

module.exports = app;
