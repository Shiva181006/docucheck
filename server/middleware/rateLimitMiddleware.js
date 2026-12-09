const rateLimit = require('express-rate-limit');

/**
 * Protects authentication endpoints from brute-force and credential-stuffing attacks.
 */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 25, // Limit each IP to 25 auth requests per window
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many authentication attempts. Please wait 15 minutes and try again.',
  },
});

/**
 * Limits AI document extraction calls to 10 requests per minute per authenticated user.
 * Protects free-tier Gemini quota and prevents abuse.
 */
const extractLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user?._id ? `user:${req.user._id.toString()}` : req.ip),
  message: {
    message: 'Too many extraction requests. Please wait a minute and try again.',
  },
});

/**
 * Limits image processing and PDF generation endpoints to 30 requests per minute per user.
 */
const toolsLimiter = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user?._id ? `user:${req.user._id.toString()}` : req.ip),
  message: {
    message: 'Too many image or PDF requests. Please wait a minute and try again.',
  },
});

/**
 * General baseline API rate limiter (120 requests per minute per IP).
 */
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 120,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'Too many requests. Please slow down and try again shortly.',
  },
});

/**
 * Limits AI explanation calls on reports to 20 requests per minute per user.
 */
const explainLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  keyGenerator: (req) => (req.user?._id ? `user:${req.user._id.toString()}` : req.ip),
  message: {
    message: 'Too many explanation requests. Please wait a minute and try again.',
  },
});

module.exports = {
  apiLimiter,
  authLimiter,
  extractLimiter,
  toolsLimiter,
  explainLimiter,
};
