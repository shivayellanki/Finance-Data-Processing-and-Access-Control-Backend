'use strict';

const { Router }             = require('express');
const userController         = require('../controllers/user.controller');
const { verifyToken }        = require('../middleware/auth.middleware');
const { requireRole }        = require('../middleware/rbac.middleware');
const { validatePatchRole, validatePatchStatus } = require('../validators/user.validator');

const router = Router();

// All user management routes are restricted to admin.
router.use(verifyToken, requireRole('admin'));

router.get('/',                    userController.getAllUsers);
router.get('/:id',                 userController.getUserById);
router.patch('/:id/role',   validatePatchRole,   userController.patchUserRole);
router.patch('/:id/status', validatePatchStatus, userController.patchUserStatus);

module.exports = router;
