'use strict';

const { Router }          = require('express');
const authController      = require('../controllers/auth.controller');
const { validateRegister, validateLogin } = require('../validators/auth.validator');
const rateLimit           = require('express-rate-limit');

const router = Router();

/**
 * Rate limiter: max 100 requests per 15 minutes per IP on auth routes.
 * This mitigates credential-stuffing and brute-force attacks.
 */
const authLimiter = rateLimit({
  windowMs : 15 * 60 * 1000,    // 15 minutes
  max      : 100,
  message  : { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders  : false,
});

router.post('/register', authLimiter, validateRegister, authController.register);
router.post('/login',    authLimiter, validateLogin,    authController.login);

module.exports = router;
