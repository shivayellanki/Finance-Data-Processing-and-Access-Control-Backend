'use strict';

const { body, validationResult } = require('express-validator');
const { sendError } = require('../utils/response');

/**
 * Runs all accumulated express-validator checks and short-circuits
 * the request with a structured 400 if any fail.
 *
 * Used at the end of every validator array so controllers never see
 * an invalid request body.
 */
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

// ─── Register ────────────────────────────────────────────────────────────────

const validateRegister = [
  body('name')
    .trim()
    .notEmpty().withMessage('Name is required.')
    .isLength({ max: 100 }).withMessage('Name must not exceed 100 characters.'),

  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Must be a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.')
    .isLength({ min: 8 }).withMessage('Password must be at least 8 characters.')
    .matches(/[A-Z]/).withMessage('Password must contain at least one uppercase letter.')
    .matches(/[0-9]/).withMessage('Password must contain at least one number.'),

  body('role')
    .optional()
    .isIn(['viewer', 'analyst', 'admin'])
    .withMessage('Role must be one of: viewer, analyst, admin.'),

  handleValidationErrors,
];

// ─── Login ───────────────────────────────────────────────────────────────────

const validateLogin = [
  body('email')
    .trim()
    .notEmpty().withMessage('Email is required.')
    .isEmail().withMessage('Must be a valid email address.')
    .normalizeEmail(),

  body('password')
    .notEmpty().withMessage('Password is required.'),

  handleValidationErrors,
];

module.exports = { validateRegister, validateLogin };
