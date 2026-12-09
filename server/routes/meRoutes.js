const express = require('express');
const { z } = require('zod');
const { deleteMyData } = require('../controllers/meController');
const { requireAuth } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody } = require('../middleware/validateMiddleware');

const deleteMyDataSchema = z.object({
  password: z
    .string({ required_error: 'Password confirmation is required' })
    .min(1, 'Password confirmation is required'),
  deleteAccount: z.boolean().optional().default(false),
});

const router = express.Router();

router.use(requireAuth);

router.delete('/data', authLimiter, validateBody(deleteMyDataSchema), deleteMyData);

module.exports = router;
