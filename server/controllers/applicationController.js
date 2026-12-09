const env = require('../config/env');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { runApplicationCheck } = require('../services/compareService');
const { pruneOldReports } = require('./reportController');
const { deleteEncryptedFile } = require('../utils/storage');

/**
 * GET /api/applications
 * Lists all applications owned by the authenticated user along with uploaded doc types.
 */
const listApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ user: req.user._id }).sort({ createdAt: -1 });

  const docs = await Document.find({ user: req.user._id }).select('application docType');
  const docsByApp = new Map();
  for (const doc of docs) {
    const appId = doc.application.toString();
    if (!docsByApp.has(appId)) {
      docsByApp.set(appId, []);
    }
    docsByApp.get(appId).push(doc.docType);
  }

  const enriched = applications.map((app) => {
    const json = app.toJSON();
    const uploadedDocTypes = docsByApp.get(json.id) || [];
    return {
      ...json,
      documentCount: uploadedDocTypes.length,
      uploadedDocTypes,
    };
  });

  res.status(200).json({ applications: enriched });
});

/**
 * POST /api/applications
 * Creates a new application workspace for the authenticated user.
 */
const createApplication = asyncHandler(async (req, res) => {
  const { type, title } = req.body;

  const application = await Application.create({
    user: req.user._id,
    type,
    title,
    status: 'draft',
  });

  res.status(201).json({
    application: {
      ...application.toJSON(),
      documentCount: 0,
      uploadedDocTypes: [],
    },
  });
});

/**
 * GET /api/applications/:id
 * Returns a single application and its document metadata if owned by the current user.
 * Returns 404 (never 403) when the resource belongs to another user or does not exist.
 */
const getApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const documents = await Document.find({
    application: application._id,
    user: req.user._id,
  }).sort({ createdAt: 1 });

  res.status(200).json({
    application: application.toJSON(),
    documents: documents.map((doc) => doc.toJSON()),
    retentionHours: env.RETENTION_HOURS,
  });
});

/**
 * PATCH /api/applications/:id
 * Updates title, type, or status on an application owned by the current user.
 */
const updateApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  res.status(200).json({ application: application.toJSON() });
});

/**
 * DELETE /api/applications/:id
 * Deletes an application, its document records, and all associated encrypted files on disk.
 */
const deleteApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const documents = await Document.find({
    application: application._id,
    user: req.user._id,
  }).select('storedFileName');

  await Promise.all(documents.map((doc) => deleteEncryptedFile(doc.storedFileName)));
  await Document.deleteMany({ application: application._id, user: req.user._id });
  await Report.deleteMany({ application: application._id, user: req.user._id });
  await Application.deleteOne({ _id: application._id, user: req.user._id });

  res.status(200).json({ message: 'Application and its documents deleted' });
});

/**
 * POST /api/applications/:id/check
 * Runs deterministic cross-document comparisons, missing-document checks, and expiry checks,
 * persists a Report (retaining only the latest 5 per application), and returns the report.
 * Owner only (404 otherwise).
 */
const checkApplication = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const previousReport = await Report.findOne({
    application: application._id,
    user: req.user._id,
  })
    .sort({ generatedAt: -1, _id: -1 })
    .select('readinessScore');

  const documents = await Document.find({
    application: application._id,
    user: req.user._id,
  });

  const result = runApplicationCheck({
    appType: application.type,
    documents,
    today: new Date(),
  });

  const report = await Report.create({
    application: application._id,
    user: req.user._id,
    issues: result.issues,
    readinessScore: result.readinessScore,
    summary: {
      critical: result.summary.criticalCount,
      warning: result.summary.warningCount,
      ok: result.summary.okCount,
      skippedUnverified: result.summary.skippedUnverifiedCount,
    },
  });

  await pruneOldReports(application._id, req.user._id);

  if (application.status !== 'checked') {
    application.status = 'checked';
    await application.save();
  }

  res.status(200).json({
    applicationId: application._id.toString(),
    appType: result.appType,
    report: report.toJSON(),
    previousReadinessScore: previousReport ? previousReport.readinessScore : null,
    issues: report.issues,
    summary: result.summary,
  });
});

module.exports = {
  listApplications,
  createApplication,
  getApplication,
  updateApplication,
  deleteApplication,
  checkApplication,
};
