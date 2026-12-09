/**
 * Wraps async Express route handlers so rejected promises are forwarded
 * directly to the global error-handling middleware.
 */
function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

module.exports = asyncHandler;
