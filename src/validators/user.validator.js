'use strict';

const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

function handleValidationErrors(req, res, next) {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const formatted = errors.array().map((err) => ({
      field  : err.path,
      message: err.msg,
    }));
    return sendError(res, 'Validation failed.', 400, formatted);
  }
  next();
}

// ─── Patch Role ───────────────────────────────────────────────────────────────

const validatePatchRole = [
  body('role')
    .notEmpty().withMessage('Role is required.')
    .isIn(['viewer', 'analyst', 'admin'])
    .withMessage('Role must be one of: viewer, analyst, admin.'),

  handleValidationErrors,
];

// ─── Patch Status ─────────────────────────────────────────────────────────────

const validatePatchStatus = [
  body('status')
    .notEmpty().withMessage('Status is required.')
    .isIn(['active', 'inactive'])
    .withMessage('Status must be "active" or "inactive".'),

  handleValidationErrors,
];

module.exports = { validatePatchRole, validatePatchStatus };
