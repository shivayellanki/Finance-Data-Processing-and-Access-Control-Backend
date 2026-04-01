'use strict';

/**
 * asyncHandler — eliminates boilerplate try/catch in every controller.
 *
 * Wraps an async Express route handler and forwards any rejected promise
 * to the next() error middleware automatically. Controllers remain clean
 * and focused on business logic rather than error-plumbing.
 *
 * Usage:
 *   router.get('/path', asyncHandler(async (req, res) => { ... }));
 *
 * @param {Function} fn - Async route handler (req, res, next)
 * @returns {Function}  - Standard Express middleware function
 */
function asyncHandler(fn) {
  return function asyncWrapper(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
