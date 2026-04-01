'use strict';

const asyncHandler   = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService    = require('../services/auth.service');

/**
 * POST /api/auth/register
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body;
  const result = await authService.register({ name, email, password, role });
  return sendSuccess(res, result, 'Registration successful.', 201);
});

/**
 * POST /api/auth/login
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const result = await authService.login({ email, password });
  return sendSuccess(res, result, 'Login successful.');
});

module.exports = { register, login };
