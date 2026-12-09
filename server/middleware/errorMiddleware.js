const env = require('../config/env');
const AppError = require('../utils/AppError');

/**
 * Handles unmatched routes by forwarding a 404 AppError.
 */
function notFoundHandler(req, _res, next) {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Global Express error-handling middleware.
 * Never exposes stack traces in production and never logs PII, passwords, or tokens.
 */
function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';
  let errors = err.errors || undefined;

  // Handle invalid MongoDB ObjectId values cleanly
  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid resource identifier';
  }

  // Handle MongoDB duplicate key errors (e.g., duplicate email)
  if (err.code === 11000) {
    statusCode = 409;
    message = 'An account with this email already exists';
  }

  // Handle Mongoose schema validation errors
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const fieldErrors = Object.values(err.errors).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    message = fieldErrors[0]?.message || 'Validation failed';
    errors = fieldErrors;
  }

  // Handle body-parser / express.json() errors distinctly
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    message = 'Malformed JSON in request body';
  } else if (err.type === 'entity.too.large') {
    statusCode = 413;
    message = 'Request body too large';
  } else if (
    err.type === 'encoding.unsupported' ||
    err.type === 'charset.unsupported' ||
    err.status === 415 ||
    err.statusCode === 415
  ) {
    statusCode = 415;
    message = 'Unsupported content type or character encoding';
  }

  // Handle Multer upload errors (e.g. file exceeds 5 MB)
  if (err.name === 'MulterError') {
    statusCode = 400;
    if (err.code === 'LIMIT_FILE_SIZE') {
      message = 'File size exceeds the 5 MB limit.';
    } else if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      message = 'Unexpected upload field. Please upload a single file under "file".';
    } else {
      message = 'File upload failed. Please check the file and try again.';
    }
  }

  // Log only safe operational metadata (never request bodies, tokens, passwords, or PII)
  if (statusCode >= 500) {
    console.error(`[ERROR] ${req.method} ${req.originalUrl} -> ${statusCode}: ${message}`);
    if (env.NODE_ENV !== 'production' && err.stack) {
      console.error(err.stack);
    }
  }

  const responseBody = {
    message:
      statusCode >= 500 && env.NODE_ENV === 'production'
        ? 'Something went wrong. Please try again later.'
        : message,
  };

  if (errors) {
    responseBody.errors = errors;
  }

  // Include stack only outside production for easier local debugging
  if (env.NODE_ENV !== 'production' && statusCode >= 500 && err.stack) {
    responseBody.stack = err.stack;
  }

  res.status(statusCode).json(responseBody);
}

module.exports = { notFoundHandler, errorHandler };
