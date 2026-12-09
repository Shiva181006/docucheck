const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../config/env');
const User = require('../models/User');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const BCRYPT_SALT_ROUNDS = 12;

/**
 * Generates a signed JWT containing only the user ID in the subject claim.
 * Never embeds personal data like email or name inside the token payload.
 */
function signAuthToken(userId) {
  return jwt.sign({ sub: userId.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/**
 * POST /api/auth/register
 * Creates a new user account and returns a signed JWT + sanitized user object.
 */
const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 409);
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_SALT_ROUNDS);
  const user = await User.create({ name, email, passwordHash });

  const token = signAuthToken(user._id);

  res.status(201).json({
    token,
    user: user.toJSON(),
  });
});

/**
 * POST /api/auth/login
 * Verifies user credentials and returns a signed JWT + sanitized user object.
 */
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  // Explicitly select passwordHash because it is excluded by default on the schema
  const user = await User.findOne({ email }).select('+passwordHash');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  const token = signAuthToken(user._id);

  res.status(200).json({
    token,
    user: user.toJSON(),
  });
});

/**
 * GET /api/auth/me
 * Returns the currently authenticated user's profile.
 */
const getMe = asyncHandler(async (req, res) => {
  res.status(200).json({
    user: req.user.toJSON(),
  });
});

module.exports = {
  register,
  login,
  getMe,
};
