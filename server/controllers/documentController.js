const Application = require('../models/Application');
const Document = require('../models/Document');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const aiService = require('../services/aiService');
const { validateImageSpec, resizeImageToSpec } = require('../services/imageService');
const { maskAadhaarNumber } = require('../utils/aadhaarMask');
const { encryptBuffer, decryptBuffer } = require('../utils/crypto');
const { validateUploadedFile } = require('../utils/fileValidation');
const { uploadDocumentBodySchema } = require('../utils/applicationSchemas');
const {
  writeEncryptedFile,
  readEncryptedFile,
  deleteEncryptedFile,
} = require('../utils/storage');

/**
 * POST /api/applications/:id/documents
 * Validates MIME type + magic bytes, encrypts the file with AES-256-GCM (random IV),
 * stores ciphertext under a random UUID filename, and replaces any existing doc of same docType.
 */
const uploadDocument = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const parsedBody = uploadDocumentBodySchema.safeParse(req.body);
  if (!parsedBody.success) {
    const errors = parsedBody.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'docType',
      message: issue.message,
    }));
    throw new AppError(errors[0].message, 400, errors);
  }

  const fileCheck = validateUploadedFile(req.file);
  if (!fileCheck.valid) {
    throw new AppError(fileCheck.message, 400);
  }

  const { docType } = parsedBody.data;
  const { encrypted, iv, authTag } = encryptBuffer(req.file.buffer);
  const newStoredFileName = await writeEncryptedFile(encrypted);

  try {
    const existingDoc = await Document.findOne({
      application: application._id,
      user: req.user._id,
      docType,
    });

    if (existingDoc) {
      const oldStoredFileName = existingDoc.storedFileName;
      existingDoc.storedFileName = newStoredFileName;
      existingDoc.iv = iv;
      existingDoc.authTag = authTag;
      existingDoc.originalMime = fileCheck.mimeType;
      existingDoc.sizeBytes = req.file.size;
      existingDoc.extractedFields = {};
      existingDoc.confidence = null;
      existingDoc.userVerified = false;
      existingDoc.createdAt = new Date();

      await existingDoc.save();
      await deleteEncryptedFile(oldStoredFileName);

      return res.status(201).json({ document: existingDoc.toJSON() });
    }

    const createdDoc = await Document.create({
      application: application._id,
      user: req.user._id,
      docType,
      storedFileName: newStoredFileName,
      iv,
      authTag,
      originalMime: fileCheck.mimeType,
      sizeBytes: req.file.size,
      extractedFields: {},
      confidence: null,
      userVerified: false,
    });

    return res.status(201).json({ document: createdDoc.toJSON() });
  } catch (error) {
    // Avoid orphaned encrypted files on disk if database persistence fails
    await deleteEncryptedFile(newStoredFileName).catch(() => {});
    throw error;
  }
});

/**
 * GET /api/documents/:id/file
 * Decrypts and streams a document's file bytes exclusively to its owner.
 * Returns 404 (not 403) if the document does not exist or belongs to another user.
 */
const getDocumentFile = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  const encryptedBuffer = await readEncryptedFile(doc.storedFileName);
  const decryptedBuffer = decryptBuffer(encryptedBuffer, doc.iv, doc.authTag);

  res.setHeader('Content-Type', doc.originalMime);
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.status(200).send(decryptedBuffer);
});

/**
 * DELETE /api/documents/:id
 * Deletes a document record and its encrypted file from /server/storage.
 */
const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  await deleteEncryptedFile(doc.storedFileName);

  res.status(200).json({ message: 'Document deleted' });
});

/**
 * POST /api/documents/:id/extract
 * Decrypts the owner's document in memory, runs Gemini extraction via aiService,
 * saves Aadhaar-masked extractedFields + confidence, and resets userVerified = false.
 */
const extractDocumentFields = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  // Short-circuit photo and signature without decrypting or sending to Gemini
  if (doc.docType === 'photo' || doc.docType === 'signature') {
    const result = await aiService.extractFields(null, doc.originalMime, doc.docType);
    return res.status(200).json({
      applicable: result.applicable,
      message: result.message,
      document: doc.toJSON(),
    });
  }

  const encryptedBuffer = await readEncryptedFile(doc.storedFileName);
  const decryptedBuffer = decryptBuffer(encryptedBuffer, doc.iv, doc.authTag);

  const result = await aiService.extractFields(
    decryptedBuffer,
    doc.originalMime,
    doc.docType
  );

  const fieldsToSave = { ...result.extractedFields };
  if (doc.docType === 'aadhaar') {
    fieldsToSave.documentNumber = maskAadhaarNumber(fieldsToSave.documentNumber);
  }

  doc.extractedFields = fieldsToSave;
  doc.confidence = result.confidence;
  doc.userVerified = false;
  await doc.save();

  res.status(200).json({
    applicable: true,
    cached: Boolean(result.cached),
    document: doc.toJSON(),
  });
});

/**
 * PATCH /api/documents/:id/fields
 * Allows the document owner to review/correct extracted fields and marks userVerified = true.
 * Re-applies Aadhaar masking before persisting.
 */
const updateDocumentFields = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  if (doc.docType === 'photo' || doc.docType === 'signature') {
    throw new AppError(
      'Extracted text fields are not applicable for photo or signature documents.',
      400
    );
  }

  const updatedFields = { ...req.body.extractedFields };
  if (doc.docType === 'aadhaar') {
    updatedFields.documentNumber = maskAadhaarNumber(updatedFields.documentNumber);
  }

  doc.extractedFields = updatedFields;
  doc.userVerified = true;
  await doc.save();

  res.status(200).json({
    document: doc.toJSON(),
  });
});

/**
 * Resolves the target spec profile from query override or parent application type.
 */
async function resolveDocumentSpecProfile(doc, requestedProfile) {
  if (requestedProfile) {
    return requestedProfile;
  }
  const appRecord = await Application.findById(doc.application).select('type');
  return appRecord?.type || 'scholarship';
}

/**
 * GET /api/documents/:id/validate-spec
 * Decrypts photo/signature in memory and validates size, pixel dimensions, and format
 * against the selected example portal specification. Owner only (404 otherwise).
 */
const validateDocumentSpec = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  const profile = await resolveDocumentSpecProfile(doc, req.query.profile);
  const encryptedBuffer = await readEncryptedFile(doc.storedFileName);
  const decryptedBuffer = decryptBuffer(encryptedBuffer, doc.iv, doc.authTag);

  const validation = await validateImageSpec(decryptedBuffer, doc.docType, profile);
  res.status(200).json(validation);
});

/**
 * GET /api/documents/:id/resize
 * Decrypts photo/signature in memory, resizes & iteratively compresses to fit the
 * selected example portal spec, and streams back as a JPG download. Never writes to disk.
 */
const resizeDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!doc) {
    throw new AppError('Document not found', 404);
  }

  const profile = await resolveDocumentSpecProfile(doc, req.query.profile);
  const encryptedBuffer = await readEncryptedFile(doc.storedFileName);
  const decryptedBuffer = decryptBuffer(encryptedBuffer, doc.iv, doc.authTag);

  const resized = await resizeImageToSpec(decryptedBuffer, doc.docType, profile);

  res.setHeader('Content-Type', resized.mimeType);
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${doc.docType}-${resized.profile}.jpg"`
  );
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.status(200).send(resized.buffer);
});

module.exports = {
  uploadDocument,
  getDocumentFile,
  deleteDocument,
  extractDocumentFields,
  updateDocumentFields,
  validateDocumentSpec,
  resizeDocument,
};
