'use strict';

const asyncHandler    = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const userService     = require('../services/user.service');

/**
 * GET /api/users
 * List all users (paginated). Admin only.
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const page  = parseInt(req.query.page,  10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;

  const { users, total } = await userService.getAllUsers({ page, limit });
  const pages = Math.ceil(total / limit);

  return sendSuccess(res, users, 'Users fetched successfully.', 200, {
    total,
    page,
    limit,
    pages,
  });
});

/**
 * GET /api/users/:id
 * Get a single user by id. Admin only.
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await userService.getUserById(parseInt(req.params.id, 10));
  return sendSuccess(res, user, 'User fetched successfully.');
});

/**
 * PATCH /api/users/:id/role
 * Change a user's role. Admin only.
 */
const patchUserRole = asyncHandler(async (req, res) => {
  const targetId = parseInt(req.params.id, 10);
  const { role } = req.body;
  const updated  = await userService.updateUserRole(targetId, role, req.user.id);
  return sendSuccess(res, updated, 'User role updated successfully.');
});

/**
 * PATCH /api/users/:id/status
 * Change a user's active/inactive status. Admin only.
 */
const patchUserStatus = asyncHandler(async (req, res) => {
  const targetId  = parseInt(req.params.id, 10);
  const { status } = req.body;
  const updated   = await userService.updateUserStatus(targetId, status, req.user.id);
  return sendSuccess(res, updated, 'User status updated successfully.');
});

module.exports = { getAllUsers, getUserById, patchUserRole, patchUserStatus };
