const express = require('express');
const {
  listApplications,
  createApplication,
  getApplication,
  updateApplication,
  deleteApplication,
  checkApplication,
} = require('../controllers/applicationController');
const {
  getLatestReport,
  downloadAffidavit,
  downloadChecklist,
} = require('../controllers/reportController');
const { uploadDocument } = require('../controllers/documentController');
const { requireAuth } = require('../middleware/authMiddleware');
const { toolsLimiter } = require('../middleware/rateLimitMiddleware');
const { validateBody, validateParams } = require('../middleware/validateMiddleware');
const { uploadSingleDocument } = require('../middleware/uploadMiddleware');
const {
  idParamSchema,
  createApplicationSchema,
  updateApplicationSchema,
} = require('../utils/applicationSchemas');

const router = express.Router();

// All application routes require authentication
router.use(requireAuth);

router.get('/', listApplications);
router.post('/', validateBody(createApplicationSchema), createApplication);
router.get('/:id', validateParams(idParamSchema), getApplication);
router.patch(
  '/:id',
  validateParams(idParamSchema),
  validateBody(updateApplicationSchema),
  updateApplication
);
router.delete('/:id', validateParams(idParamSchema), deleteApplication);
router.post('/:id/check', validateParams(idParamSchema), checkApplication);
router.get('/:id/reports/latest', validateParams(idParamSchema), getLatestReport);
router.get('/:id/affidavit', toolsLimiter, validateParams(idParamSchema), downloadAffidavit);
router.get('/:id/checklist', toolsLimiter, validateParams(idParamSchema), downloadChecklist);

router.post(
  '/:id/documents',
  validateParams(idParamSchema),
  uploadSingleDocument,
  uploadDocument
);

module.exports = router;
