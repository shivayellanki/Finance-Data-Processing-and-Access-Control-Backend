'use strict';

const asyncHandler      = require('../utils/asyncHandler');
const { sendSuccess }   = require('../utils/response');
const dashboardService  = require('../services/dashboard.service');

/**
 * GET /api/dashboard/summary
 * Access: viewer, analyst, admin.
 */
const getSummary = asyncHandler(async (req, res) => {
  const data = await dashboardService.getSummary();
  return sendSuccess(res, data, 'Dashboard summary fetched successfully.');
});

/**
 * GET /api/dashboard/by-category
 * Access: viewer, analyst, admin.
 */
const getByCategory = asyncHandler(async (req, res) => {
  const data = await dashboardService.getByCategory();
  return sendSuccess(res, data, 'Category breakdown fetched successfully.');
});

/**
 * GET /api/dashboard/trends?period=monthly|weekly
 * Access: analyst, admin.
 */
const getTrends = asyncHandler(async (req, res) => {
  const period = req.query.period === 'weekly' ? 'weekly' : 'monthly';
  const data   = await dashboardService.getTrends(period);
  return sendSuccess(res, data, `Trends fetched successfully (${period}).`);
});

/**
 * GET /api/dashboard/recent?limit=10
 * Access: viewer, analyst, admin.
 */
const getRecentRecords = asyncHandler(async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 10;
  const data  = await dashboardService.getRecentRecords(limit);
  return sendSuccess(res, data, 'Recent records fetched successfully.');
});

module.exports = { getSummary, getByCategory, getTrends, getRecentRecords };
