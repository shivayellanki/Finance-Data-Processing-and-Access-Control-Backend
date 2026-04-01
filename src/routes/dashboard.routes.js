'use strict';

const { Router }           = require('express');
const dashboardController  = require('../controllers/dashboard.controller');
const { verifyToken }      = require('../middleware/auth.middleware');
const { requireRole }      = require('../middleware/rbac.middleware');

const router = Router();

router.use(verifyToken);

// All authenticated roles can view summary, by-category, and recent.
router.get('/summary',     requireRole('viewer', 'analyst', 'admin'), dashboardController.getSummary);
router.get('/by-category', requireRole('viewer', 'analyst', 'admin'), dashboardController.getByCategory);
router.get('/recent',      requireRole('viewer', 'analyst', 'admin'), dashboardController.getRecentRecords);

// Trends are restricted to analyst and admin only.
router.get('/trends',      requireRole('analyst', 'admin'),           dashboardController.getTrends);

module.exports = router;
