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

// ─── Create / Update Record ───────────────────────────────────────────────────

const validateCreateRecord = [
  body('amount')
    .notEmpty().withMessage('Amount is required.')
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),

  body('type')
    .notEmpty().withMessage('Type is required.')
    .isIn(['income', 'expense']).withMessage('Type must be "income" or "expense".'),

  body('category_id')
    .optional({ nullable: true })
    .isInt({ gt: 0 }).withMessage('category_id must be a positive integer.'),

  body('date')
    .notEmpty().withMessage('Date is required.')
    .isDate({ format: 'YYYY-MM-DD' }).withMessage('Date must be in YYYY-MM-DD format.'),

  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('Notes must be a string.')
    .isLength({ max: 1000 }).withMessage('Notes must not exceed 1,000 characters.'),

  handleValidationErrors,
];

const validateUpdateRecord = [
  body('amount')
    .optional()
    .isFloat({ gt: 0 }).withMessage('Amount must be a positive number.'),

  body('type')
    .optional()
    .isIn(['income', 'expense']).withMessage('Type must be "income" or "expense".'),

  body('category_id')
    .optional({ nullable: true })
    .isInt({ gt: 0 }).withMessage('category_id must be a positive integer.'),

  body('date')
    .optional()
    .isDate({ format: 'YYYY-MM-DD' }).withMessage('Date must be in YYYY-MM-DD format.'),

  body('notes')
    .optional({ nullable: true })
    .isString().withMessage('Notes must be a string.')
    .isLength({ max: 1000 }).withMessage('Notes must not exceed 1,000 characters.'),

  handleValidationErrors,
];

module.exports = { validateCreateRecord, validateUpdateRecord };
