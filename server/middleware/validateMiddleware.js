const AppError = require('../utils/AppError');

function formatZodErrors(zodError, fallbackField) {
  return zodError.issues.map((issue) => ({
    field: issue.path.join('.') || fallbackField,
    message: issue.message,
  }));
}

/**
 * Validates req.body against a Zod schema.
 * Replaces req.body with parsed/sanitized data on success.
 */
function validateBody(schema) {
  return function validateRequest(req, _res, next) {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const formattedErrors = formatZodErrors(result.error, 'body');
      return next(new AppError(formattedErrors[0].message, 400, formattedErrors));
    }

    req.body = result.data;
    return next();
  };
}

/**
 * Validates req.params against a Zod schema (e.g., MongoDB ObjectId params).
 */
function validateParams(schema) {
  return function validateRequestParams(req, _res, next) {
    const result = schema.safeParse(req.params);
    if (!result.success) {
      const formattedErrors = formatZodErrors(result.error, 'params');
      return next(new AppError(formattedErrors[0].message, 400, formattedErrors));
    }

    req.params = result.data;
    return next();
  };
}

/**
 * Validates req.query against a Zod schema.
 */
function validateQuery(schema) {
  return function validateRequestQuery(req, _res, next) {
    const result = schema.safeParse(req.query);
    if (!result.success) {
      const formattedErrors = formatZodErrors(result.error, 'query');
      return next(new AppError(formattedErrors[0].message, 400, formattedErrors));
    }

    req.query = result.data;
    return next();
  };
}

module.exports = { validateBody, validateParams, validateQuery };
