const express = require('express');
const {
  getDocumentFile,
  deleteDocument,
  extractDocumentFields,
  updateDocumentFields,
  validateDocumentSpec,
  resizeDocument,
} = require('../controllers/documentController');
const { requireAuth } = require('../middleware/authMiddleware');
const { extractLimiter, toolsLimiter } = require('../middleware/rateLimitMiddleware');
const {
  validateBody,
  validateParams,
  validateQuery,
} = require('../middleware/validateMiddleware');
const { idParamSchema, specProfileQuerySchema } = require('../utils/applicationSchemas');
const { updateDocumentFieldsSchema } = require('../utils/extractionSchemas');

const router = express.Router();

// All document routes require authentication
router.use(requireAuth);

router.get('/:id/file', validateParams(idParamSchema), getDocumentFile);
router.get(
  '/:id/validate-spec',
  toolsLimiter,
  validateParams(idParamSchema),
  validateQuery(specProfileQuerySchema),
  validateDocumentSpec
);
router.get(
  '/:id/resize',
  toolsLimiter,
  validateParams(idParamSchema),
  validateQuery(specProfileQuerySchema),
  resizeDocument
);
router.post(
  '/:id/extract',
  extractLimiter,
  validateParams(idParamSchema),
  extractDocumentFields
);
router.patch(
  '/:id/fields',
  validateParams(idParamSchema),
  validateBody(updateDocumentFieldsSchema),
  updateDocumentFields
);
router.delete('/:id', validateParams(idParamSchema), deleteDocument);

module.exports = router;
