const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_reports_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const { calculateReadinessScore } = require('../services/compareService');
const aiService = require('../services/aiService');
const { pruneOldReports } = require('../controllers/reportController');
const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const Report = require('../models/Report');

test('calculateReadinessScore computes deterministic scores with floor at 0', () => {
  assert.equal(calculateReadinessScore([]), 100);
  assert.equal(calculateReadinessScore([{ severity: 'ok' }, { severity: 'ok' }]), 100);
  assert.equal(calculateReadinessScore([{ severity: 'warning' }]), 90);
  assert.equal(calculateReadinessScore([{ severity: 'critical' }]), 75);
  assert.equal(
    calculateReadinessScore([
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'warning' },
      { severity: 'ok' },
    ]),
    40
  );
  // 5 critical issues = 100 - 125 -> clamped at 0
  assert.equal(
    calculateReadinessScore([
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'critical' },
      { severity: 'critical' },
    ]),
    0
  );
});

test('explainIssue sends NO personal names, dates, or document numbers in the Gemini prompt', async (t) => {
  aiService.clearExplanationCache();

  let capturedPrompt = '';
  const callSpy = t.mock.method(aiService, '_callGemini', async ({ prompt }) => {
    capturedPrompt = prompt;
    return JSON.stringify({
      explanation: 'Names differ slightly across identity and board records.',
      whyItCausesRejection: 'Portals reject applications when names do not align.',
      fixSteps: [
        'Correct the spelling on the mismatched record.',
        'Confirm exact rules with the issuing authority.',
      ],
    });
  });

  const issueWithPiiInDetails = {
    field: 'fullName',
    docsInvolved: ['aadhaar', 'marksheet10'],
    severity: 'warning',
    code: 'NAME_PARTIAL',
    details:
      'Full Name mismatch between Aarav Sharma ("Aarav Sharma", DOB 2001-03-05, Aadhaar 999988887777) and Marksheet ("Aarav K Sharma").',
  };

  const result = await aiService.explainIssue(issueWithPiiInDetails, 'en');
  assert.equal(callSpy.mock.callCount(), 1);
  assert.equal(result.usedFallback, false);

  // Assert zero PII leaked to Gemini
  assert.equal(capturedPrompt.includes('Aarav'), false);
  assert.equal(capturedPrompt.includes('Sharma'), false);
  assert.equal(capturedPrompt.includes('2001-03-05'), false);
  assert.equal(capturedPrompt.includes('999988887777'), false);
  assert.ok(capturedPrompt.includes('NAME_PARTIAL'));
  assert.ok(capturedPrompt.includes('aadhaar'));
  assert.ok(capturedPrompt.includes('marksheet10'));
});

test('explainIssue falls back to static English and Hindi guidance when Gemini fails', async (t) => {
  aiService.clearExplanationCache();

  t.mock.method(aiService, '_callGemini', async () => {
    const err = new Error('RESOURCE_EXHAUSTED');
    err.status = 429;
    throw err;
  });

  const issue = {
    field: 'issueDate',
    docsInvolved: ['income'],
    severity: 'critical',
    code: 'DOC_EXPIRED',
    details: 'Income certificate expired',
  };

  const enRes = await aiService.explainIssue(issue, 'en');
  assert.equal(enRes.usedFallback, true);
  assert.match(enRes.explanation, /validity|expired/i);
  assert.ok(enRes.fixSteps.length >= 2);
  assert.ok(enRes.fixSteps.some((s) => /authority/i.test(s)));

  const hiRes = await aiService.explainIssue(issue, 'hi');
  assert.equal(hiRes.usedFallback, true);
  assert.match(hiRes.explanation, /प्रमाणपत्र/);
  assert.ok(hiRes.fixSteps.length >= 2);
});

test('explainIssue caches by (code, field, docTypes, language) and avoids duplicate AI calls', async (t) => {
  aiService.clearExplanationCache();

  const callSpy = t.mock.method(aiService, '_callGemini', async () =>
    JSON.stringify({
      explanation: 'Day and month appear swapped.',
      whyItCausesRejection: 'Date of Birth mismatch causes automated rejection.',
      fixSteps: [
        'Compare against your 10th marksheet.',
        'Confirm correction rules with the issuing authority.',
      ],
    })
  );

  const issue1 = {
    field: 'dob',
    docsInvolved: ['aadhaar', 'marksheet10'],
    severity: 'critical',
    code: 'DOB_DAY_MONTH_SWAP',
    details: 'Different people details 1',
  };

  // Same docTypes in reversed order should hit the same normalized cache key
  const issue2 = {
    field: 'dob',
    docsInvolved: ['marksheet10', 'aadhaar'],
    severity: 'critical',
    code: 'DOB_DAY_MONTH_SWAP',
    details: 'Completely different person details 2',
  };

  const first = await aiService.explainIssue(issue1, 'en');
  assert.equal(first.cached, false);
  assert.equal(callSpy.mock.callCount(), 1);

  const second = await aiService.explainIssue(issue2, 'en');
  assert.equal(second.cached, true);
  assert.equal(callSpy.mock.callCount(), 1);

  // Different language triggers a new call
  const hindi = await aiService.explainIssue(issue1, 'hi');
  assert.equal(hindi.cached, false);
  assert.equal(callSpy.mock.callCount(), 2);
});

test('pruneOldReports keeps only the latest 5 reports per application and deletes older ones', async (t) => {
  const appId = new mongoose.Types.ObjectId();
  const userId = new mongoose.Types.ObjectId();

  // Simulate 7 reports sorted newest-first; skip(5) yields the 2 oldest IDs
  const allReports = Array.from({ length: 7 }, () => ({ _id: new mongoose.Types.ObjectId() }));
  let deletedFilter = null;

  t.mock.method(Report, 'find', () => ({
    sort: () => ({
      skip: (n) => ({
        select: async () => allReports.slice(n),
      }),
    }),
  }));

  t.mock.method(Report, 'deleteMany', async (filter) => {
    deletedFilter = filter;
    return { deletedCount: filter._id.$in.length };
  });

  await pruneOldReports(appId, userId, 5);

  assert.ok(deletedFilter);
  assert.equal(deletedFilter._id.$in.length, 2);
  assert.deepEqual(
    deletedFilter._id.$in.map((id) => id.toString()),
    [allReports[5]._id.toString(), allReports[6]._id.toString()]
  );
});

test('User A cannot read or explain User B report (returns 404, not 403)', async (t) => {
  aiService.clearExplanationCache();
  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId();
  const appBId = new mongoose.Types.ObjectId();
  const reportBId = new mongoose.Types.ObjectId();

  const tokenA = jwt.sign({ sub: userAId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const tokenB = jwt.sign({ sub: userBId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

  const userA = new User({ _id: userAId, name: 'A', email: 'a@test.com', passwordHash: 'h' });
  const userB = new User({ _id: userBId, name: 'B', email: 'b@test.com', passwordHash: 'h' });
  const appB = new Application({
    _id: appBId,
    user: userBId,
    type: 'scholarship',
    title: 'B App',
    status: 'checked',
  });
  const reportB = new Report({
    _id: reportBId,
    application: appBId,
    user: userBId,
    readinessScore: 75,
    summary: { critical: 1, warning: 0, ok: 0, skippedUnverified: 0 },
    issues: [
      {
        field: 'documents',
        docsInvolved: ['income'],
        severity: 'critical',
        code: 'MISSING_REQUIRED_DOC',
        details: 'Required document missing: Income Certificate.',
      },
    ],
  });

  t.mock.method(User, 'findById', async (id) => {
    if (id.toString() === userAId.toString()) return userA;
    if (id.toString() === userBId.toString()) return userB;
    return null;
  });

  t.mock.method(Application, 'findOne', async (filter) => {
    const sameId = filter._id?.toString() === appBId.toString();
    const sameOwner = filter.user?.toString() === userBId.toString();
    return sameId && sameOwner ? appB : null;
  });

  t.mock.method(Report, 'find', () => ({
    sort: () => ({
      limit: async () => [reportB],
    }),
  }));

  t.mock.method(Report, 'findOne', async (filter) => {
    const sameId = filter._id?.toString() === reportBId.toString();
    const sameOwner = filter.user?.toString() === userBId.toString();
    return sameId && sameOwner ? reportB : null;
  });

  t.mock.method(aiService, '_callGemini', async () =>
    JSON.stringify({
      explanation: 'An income certificate is mandatory for scholarship eligibility.',
      whyItCausesRejection: 'Incomplete submissions are automatically rejected.',
      fixSteps: [
        'Apply via your state e-District portal.',
        'Confirm requirements with the scholarship portal authority.',
      ],
    })
  );

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // User A tries to read User B's latest report -> 404
  const crossLatest = await fetch(`${baseUrl}/api/applications/${appBId}/reports/latest`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossLatest.status, 404);

  // User A tries to explain User B's report -> 404
  const crossExplain = await fetch(`${baseUrl}/api/reports/${reportBId}/explain`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenA}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ language: 'en' }),
  });
  assert.equal(crossExplain.status, 404);

  // User B CAN read and explain their own report -> 200
  const ownerLatest = await fetch(`${baseUrl}/api/applications/${appBId}/reports/latest`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerLatest.status, 200);
  const latestBody = await ownerLatest.json();
  assert.equal(latestBody.report.readinessScore, 75);

  const ownerExplain = await fetch(`${baseUrl}/api/reports/${reportBId}/explain`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${tokenB}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ language: 'en' }),
  });
  assert.equal(ownerExplain.status, 200);
  const explainBody = await ownerExplain.json();
  assert.equal(explainBody.explanations.length, 1);
  assert.equal(explainBody.explanations[0].code, 'MISSING_REQUIRED_DOC');
});
