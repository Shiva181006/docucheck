const express = require('express');
const { explainReport } = require('../controllers/reportController');
const { requireAuth } = require('../middleware/authMiddleware');
const { explainLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody, validateParams } = require('../middleware/validateMiddleware');
const { idParamSchema } = require('../utils/applicationSchemas');
const { explainReportBodySchema } = require('../utils/extractionSchemas');

const router = express.Router();

// All report routes require authentication
router.use(requireAuth);

router.post(
  '/:id/explain',
  explainLimiter,
  validateParams(idParamSchema),
  validateBody(explainReportBodySchema),
  explainReport
);

module.exports = router;
