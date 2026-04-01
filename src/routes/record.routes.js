'use strict';

const { Router }      = require('express');
const recordController = require('../controllers/record.controller');
const { verifyToken } = require('../middleware/auth.middleware');
const { requireRole } = require('../middleware/rbac.middleware');
const { validateCreateRecord, validateUpdateRecord } = require('../validators/record.validator');

const router = Router();

// All record routes require authentication.
router.use(verifyToken);

// Read — any authenticated role.
router.get('/',    requireRole('viewer', 'analyst', 'admin'), recordController.getRecords);
router.get('/:id', requireRole('viewer', 'analyst', 'admin'), recordController.getRecordById);

// Write — admin only.
router.post('/',    requireRole('admin'), validateCreateRecord, recordController.createRecord);
router.put('/:id',  requireRole('admin'), validateUpdateRecord, recordController.updateRecord);
router.delete('/:id', requireRole('admin'),                     recordController.deleteRecord);

module.exports = router;
