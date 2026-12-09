const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const aiService = require('../services/aiService');
const {
  generateAffidavitDraftPdf,
  generateChecklistPdf,
} = require('../services/pdfService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');

const MAX_REPORTS_PER_APPLICATION = 5;

/**
 * Deletes older reports beyond the latest `keepCount` for a given application.
 */
async function pruneOldReports(applicationId, userId, keepCount = MAX_REPORTS_PER_APPLICATION) {
  const olderReports = await Report.find({
    application: applicationId,
    user: userId,
  })
    .sort({ generatedAt: -1, _id: -1 })
    .skip(keepCount)
    .select('_id');

  if (olderReports.length > 0) {
    const idsToDelete = olderReports.map((r) => r._id);
    await Report.deleteMany({ _id: { $in: idsToDelete } });
  }
}

/**
 * GET /api/applications/:id/reports/latest
 * Returns the latest saved report (plus previous score for delta display) to the owner only.
 */
const getLatestReport = asyncHandler(async (req, res) => {
  const application = await Application.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const recentReports = await Report.find({
    application: application._id,
    user: req.user._id,
  })
    .sort({ generatedAt: -1, _id: -1 })
    .limit(2);

  const latest = recentReports[0] || null;
  const previous = recentReports[1] || null;

  res.status(200).json({
    report: latest ? latest.toJSON() : null,
    previousReadinessScore: previous ? previous.readinessScore : null,
  });
});

/**
 * POST /api/reports/:id/explain
 * Generates English or Hindi explanations and general fix steps for every issue in a report.
 * Sends only issue code, field, severity, and docTypes to Gemini (never PII).
 * Falls back to static bilingual guidance if AI fails or is rate-limited.
 */
const explainReport = asyncHandler(async (req, res) => {
  const report = await Report.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!report) {
    throw new AppError('Report not found', 404);
  }

  const { language } = req.body;
  const explanations = [];
  let usedFallback = false;

  for (let i = 0; i < report.issues.length; i += 1) {
    const issue = report.issues[i];
    const result = await aiService.explainIssue(issue, language);
    if (result.usedFallback) {
      usedFallback = true;
    }

    explanations.push({
      issueIndex: i,
      code: issue.code,
      field: issue.field,
      severity: issue.severity,
      docsInvolved: issue.docsInvolved,
      explanation: result.explanation,
      whyItCausesRejection: result.whyItCausesRejection,
      fixSteps: result.fixSteps,
      cached: Boolean(result.cached),
      usedFallback: Boolean(result.usedFallback),
    });
  }

  res.status(200).json({
    reportId: report._id.toString(),
    language,
    usedFallback,
    explanations,
  });
});

async function loadOwnedApplicationAndLatestReport(applicationId, userId) {
  const application = await Application.findOne({
    _id: applicationId,
    user: userId,
  });

  if (!application) {
    throw new AppError('Application not found', 404);
  }

  const report = await Report.findOne({
    application: application._id,
    user: userId,
  }).sort({ generatedAt: -1, _id: -1 });

  if (!report) {
    throw new AppError('Please run a verification check first to generate a report.', 400);
  }

  const documents = await Document.find({
    application: application._id,
    user: userId,
  });

  return { application, report, documents };
}

/**
 * GET /api/applications/:id/affidavit
 * Generates and streams a Name Discrepancy Affidavit draft PDF in memory.
 * Only available when a name issue exists in the latest report. Never stored on disk.
 */
const downloadAffidavit = asyncHandler(async (req, res) => {
  const { application, report, documents } = await loadOwnedApplicationAndLatestReport(
    req.params.id,
    req.user._id
  );

  const pdfBuffer = await generateAffidavitDraftPdf({
    application,
    documents,
    report,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader(
    'Content-Disposition',
    'attachment; filename="name-discrepancy-affidavit-draft.pdf"'
  );
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.status(200).send(pdfBuffer);
});

/**
 * GET /api/applications/:id/checklist
 * Generates and streams a pre-submission Checklist PDF from the latest report. Never stored on disk.
 */
const downloadChecklist = asyncHandler(async (req, res) => {
  const { application, report, documents } = await loadOwnedApplicationAndLatestReport(
    req.params.id,
    req.user._id
  );

  const pdfBuffer = await generateChecklistPdf({
    application,
    documents,
    report,
  });

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment; filename="docucheck-checklist.pdf"');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  res.status(200).send(pdfBuffer);
});

module.exports = {
  MAX_REPORTS_PER_APPLICATION,
  pruneOldReports,
  getLatestReport,
  explainReport,
  downloadAffidavit,
  downloadChecklist,
};
