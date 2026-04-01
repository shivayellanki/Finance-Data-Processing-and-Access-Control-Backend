'use strict';

const asyncHandler    = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const recordService   = require('../services/record.service');

/**
 * GET /api/records
 * Returns a paginated, filtered list of non-deleted records.
 * Access: viewer, analyst, admin.
 */
const getRecords = asyncHandler(async (req, res) => {
  const { type, category_id, from, to, search, page, limit } = req.query;
  const { records, total, page: p, limit: l } = await recordService.getRecords({
    type, category_id, from, to, search, page, limit,
  });
  const pages = Math.ceil(total / l);

  return sendSuccess(res, records, 'Records fetched successfully.', 200, {
    total,
    page: p,
    limit: l,
    pages,
  });
});

/**
 * GET /api/records/:id
 * Returns a single non-deleted record.
 * Access: viewer, analyst, admin.
 */
const getRecordById = asyncHandler(async (req, res) => {
  const record = await recordService.getRecordById(parseInt(req.params.id, 10));
  return sendSuccess(res, record, 'Record fetched successfully.');
});

/**
 * POST /api/records
 * Creates a new financial record.
 * Access: admin only.
 */
const createRecord = asyncHandler(async (req, res) => {
  const { amount, type, category_id, date, notes } = req.body;
  const record = await recordService.createRecord(
    { amount, type, category_id, date, notes },
    req.user.id,
  );
  return sendSuccess(res, record, 'Record created successfully.', 201);
});

/**
 * PUT /api/records/:id
 * Partially or fully replaces an existing record.
 * Access: admin only.
 */
const updateRecord = asyncHandler(async (req, res) => {
  const id      = parseInt(req.params.id, 10);
  const updates = req.body;
  const record  = await recordService.updateRecord(id, updates, req.user.id);
  return sendSuccess(res, record, 'Record updated successfully.');
});

/**
 * DELETE /api/records/:id
 * Soft-deletes a record (sets is_deleted = 1) and audits.
 * Access: admin only.
 */
const deleteRecord = asyncHandler(async (req, res) => {
  const id = parseInt(req.params.id, 10);
  await recordService.deleteRecord(id, req.user.id);
  return sendSuccess(res, null, 'Record deleted successfully.');
});

module.exports = { getRecords, getRecordById, createRecord, updateRecord, deleteRecord };
