const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_ai_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const { maskAadhaarNumber } = require('../utils/aadhaarMask');
const aiService = require('../services/aiService');
const app = require('../app');
const User = require('../models/User');
const Document = require('../models/Document');
const { encryptBuffer } = require('../utils/crypto');
const { writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');

test('maskAadhaarNumber masks numbers with spaces, without spaces, hyphens, and already-masked', () => {
  assert.equal(maskAadhaarNumber('1234 5678 9012'), 'XXXX XXXX 9012');
  assert.equal(maskAadhaarNumber('123456789012'), 'XXXX XXXX 9012');
  assert.equal(maskAadhaarNumber('1234-5678-9012'), 'XXXX XXXX 9012');
  assert.equal(maskAadhaarNumber('xxxx xxxx 9012'), 'XXXX XXXX 9012');
  assert.equal(maskAadhaarNumber(null), null);
  assert.equal(maskAadhaarNumber('   '), null);
});

test('extractFields never sends photo or signature documents to Gemini', async (t) => {
  aiService.clearExtractionCache();
  const callSpy = t.mock.method(aiService, '_callGemini', async () => {
    throw new Error('Gemini should never be called for photo or signature');
  });

  const dummyBuffer = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  const photoResult = await aiService.extractFields(dummyBuffer, 'image/png', 'photo');
  assert.equal(photoResult.applicable, false);
  assert.match(photoResult.message, /not applicable/i);

  const sigResult = await aiService.extractFields(dummyBuffer, 'image/png', 'signature');
  assert.equal(sigResult.applicable, false);
  assert.match(sigResult.message, /not applicable/i);

  assert.equal(callSpy.mock.callCount(), 0);
});

test('extractFields retries once on invalid AI JSON and throws clean error if retry also fails', async (t) => {
  aiService.clearExtractionCache();
  const dummyPdf = Buffer.from('%PDF-1.4 dummy-unreadable-scan');

  const failingSpy = t.mock.method(aiService, '_callGemini', async () => 'NOT_VALID_JSON');

  await assert.rejects(
    () => aiService.extractFields(dummyPdf, 'application/pdf', 'income'),
    (err) => {
      assert.equal(err.statusCode, 422);
      assert.match(err.message, /could not extract valid structured fields/i);
      return true;
    }
  );
  assert.equal(failingSpy.mock.callCount(), 2);

  // Also verify retry succeeds if second attempt returns valid JSON
  failingSpy.mock.restore();
  aiService.clearExtractionCache();
  let attempt = 0;
  const recoverSpy = t.mock.method(aiService, '_callGemini', async () => {
    attempt += 1;
    if (attempt === 1) {
      return '{"fullName": "Broken"'; // malformed JSON on first try
    }
    return JSON.stringify({
      fullName: 'Riya Verma',
      dob: null,
      fatherName: 'Suresh Verma',
      motherName: null,
      documentNumber: 'INC-2026-001',
      issueDate: '2026-04-01',
      address: 'Lucknow, UP',
      issuingAuthority: 'Tehsildar',
      confidence: 0.91,
    });
  });

  const result = await aiService.extractFields(dummyPdf, 'application/pdf', 'income');
  assert.equal(recoverSpy.mock.callCount(), 2);
  assert.equal(result.applicable, true);
  assert.equal(result.extractedFields.fullName, 'Riya Verma');
  assert.equal(result.extractedFields.dob, null);
});

test('extractFields caches by SHA-256 + docType and masks Aadhaar before caching', async (t) => {
  aiService.clearExtractionCache();
  const dummyAadhaar = Buffer.from('%PDF-1.4 dummy-aadhaar-file-bytes');

  const callSpy = t.mock.method(aiService, '_callGemini', async () =>
    JSON.stringify({
      fullName: 'Aarav Sharma',
      dob: '2002-08-15',
      fatherName: 'Rajesh Sharma',
      motherName: null,
      documentNumber: '9876 5432 1098',
      issueDate: null,
      address: '12 MG Road, Jaipur',
      issuingAuthority: 'UIDAI',
      confidence: 0.94,
    })
  );

  const first = await aiService.extractFields(dummyAadhaar, 'application/pdf', 'aadhaar');
  assert.equal(first.cached, false);
  assert.equal(first.extractedFields.documentNumber, 'XXXX XXXX 1098');
  assert.equal(callSpy.mock.callCount(), 1);

  const second = await aiService.extractFields(dummyAadhaar, 'application/pdf', 'aadhaar');
  assert.equal(second.cached, true);
  assert.equal(second.extractedFields.documentNumber, 'XXXX XXXX 1098');
  assert.equal(callSpy.mock.callCount(), 1); // Cache hit — no second Gemini call
});

test('User A cannot extract or edit User B document (404), and owner PATCH re-masks Aadhaar', async (t) => {
  aiService.clearExtractionCache();
  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId();
  const appBId = new mongoose.Types.ObjectId();
  const docBId = new mongoose.Types.ObjectId();

  const tokenA = jwt.sign({ sub: userAId.toString() }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });
  const tokenB = jwt.sign({ sub: userBId.toString() }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  const dummyPdf = Buffer.from('%PDF-1.4 dummy-aadhaar-owned-by-b');
  const { encrypted, iv, authTag } = encryptBuffer(dummyPdf);
  const storedFileName = await writeEncryptedFile(encrypted);

  const userADoc = new User({
    _id: userAId,
    name: 'User A',
    email: 'a@example.com',
    passwordHash: 'hash',
  });
  const userBDoc = new User({
    _id: userBId,
    name: 'User B',
    email: 'b@example.com',
    passwordHash: 'hash',
  });

  const docBRecord = new Document({
    _id: docBId,
    application: appBId,
    user: userBId,
    docType: 'aadhaar',
    storedFileName,
    iv,
    authTag,
    originalMime: 'application/pdf',
    sizeBytes: dummyPdf.length,
  });
  docBRecord.save = async () => docBRecord;

  t.mock.method(User, 'findById', async (id) => {
    if (id.toString() === userAId.toString()) return userADoc;
    if (id.toString() === userBId.toString()) return userBDoc;
    return null;
  });

  t.mock.method(Document, 'findOne', async (filter) => {
    const matchesId = filter._id?.toString() === docBId.toString();
    const matchesOwner = filter.user?.toString() === userBId.toString();
    return matchesId && matchesOwner ? docBRecord : null;
  });

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await deleteEncryptedFile(storedFileName);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // User A tries to extract User B's document -> 404
  const crossExtract = await fetch(`${baseUrl}/api/documents/${docBId}/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossExtract.status, 404);

  // User A tries to edit User B's document fields -> 404
  const crossPatch = await fetch(`${baseUrl}/api/documents/${docBId}/fields`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${tokenA}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      extractedFields: { fullName: 'Tampered' },
    }),
  });
  assert.equal(crossPatch.status, 404);

  // User B extracts their own Aadhaar document -> 200, masked Aadhaar, userVerified = false
  const geminiSpy = t.mock.method(aiService, '_callGemini', async () =>
    JSON.stringify({
      fullName: 'User B',
      dob: '2001-05-10',
      fatherName: 'Father B',
      motherName: null,
      documentNumber: '1111 2222 3333',
      issueDate: null,
      address: 'Jaipur, RJ',
      issuingAuthority: 'UIDAI',
      confidence: 0.89,
    })
  );

  const ownerExtract = await fetch(`${baseUrl}/api/documents/${docBId}/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerExtract.status, 200);
  const extractJson = await ownerExtract.json();
  assert.equal(extractJson.applicable, true);
  assert.equal(extractJson.document.userVerified, false);
  assert.equal(extractJson.document.extractedFields.documentNumber, 'XXXX XXXX 3333');
  assert.equal(geminiSpy.mock.callCount(), 1);

  // User B edits their own Aadhaar document -> 200, re-masks Aadhaar, sets userVerified = true
  const ownerPatch = await fetch(`${baseUrl}/api/documents/${docBId}/fields`, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${tokenB}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      extractedFields: {
        fullName: 'User B',
        dob: '2001-05-10',
        documentNumber: '111122223333',
      },
    }),
  });
  assert.equal(ownerPatch.status, 200);
  const patchJson = await ownerPatch.json();
  assert.equal(patchJson.document.userVerified, true);
  assert.equal(patchJson.document.extractedFields.documentNumber, 'XXXX XXXX 3333');
});

test('mapGeminiApiError returns clear model configuration message on 404 NOT_FOUND', () => {
  const err = aiService.mapGeminiApiError({
    status: 404,
    message: 'models/gemini-flash-latest is not found for API version v1',
  });
  assert.equal(err.statusCode, 502);
  assert.match(err.message, /GEMINI_MODEL/i);
});

test('automatically switches to fallback model on 429 limit and remembers cooldown for next call', async (t) => {
  const prevModel = process.env.GEMINI_MODEL;
  const prevFallbacks = process.env.GEMINI_FALLBACK_MODELS;
  process.env.GEMINI_MODEL = 'gemini-primary-free';
  process.env.GEMINI_FALLBACK_MODELS = 'gemini-backup-free-1,gemini-backup-free-2';
  aiService.clearExtractionCache();
  aiService.clearModelCooldowns();

  t.after(() => {
    process.env.GEMINI_MODEL = prevModel;
    if (prevFallbacks === undefined) delete process.env.GEMINI_FALLBACK_MODELS;
    else process.env.GEMINI_FALLBACK_MODELS = prevFallbacks;
    aiService.clearModelCooldowns();
  });

  const calledModels = [];
  t.mock.method(aiService, '_invokeModel', async ({ model }) => {
    calledModels.push(model);
    if (model === 'gemini-primary-free') {
      const rateLimitErr = new Error('RESOURCE_EXHAUSTED: quota exceeded');
      rateLimitErr.status = 429;
      throw rateLimitErr;
    }
    return JSON.stringify({
      fullName: 'Asha Devi',
      dob: '2001-04-12',
      fatherName: 'Mohan Lal',
      motherName: null,
      documentNumber: 'INC-2026-44',
      issueDate: '2026-02-01',
      address: 'Bhopal, MP',
      issuingAuthority: 'Tehsildar',
      confidence: 0.92,
    });
  });

  const doc1 = Buffer.from('%PDF-1.4 sample-doc-1');
  const res1 = await aiService.extractFields(doc1, 'application/pdf', 'income');
  assert.equal(res1.extractedFields.fullName, 'Asha Devi');
  assert.deepEqual(calledModels, ['gemini-primary-free', 'gemini-backup-free-1']);

  // Second request should skip cooled-down primary directly to gemini-backup-free-1
  const doc2 = Buffer.from('%PDF-1.4 sample-doc-2');
  const res2 = await aiService.extractFields(doc2, 'application/pdf', 'income');
  assert.equal(res2.extractedFields.fullName, 'Asha Devi');
  assert.deepEqual(calledModels, [
    'gemini-primary-free',
    'gemini-backup-free-1',
    'gemini-backup-free-1',
  ]);
});

test('does not switch fallback models on invalid API key (401) and fails with 429 if all models are exhausted', async (t) => {
  const prevModel = process.env.GEMINI_MODEL;
  const prevFallbacks = process.env.GEMINI_FALLBACK_MODELS;
  process.env.GEMINI_MODEL = 'gemini-primary-free';
  process.env.GEMINI_FALLBACK_MODELS = 'gemini-backup-free-1';
  aiService.clearExtractionCache();
  aiService.clearModelCooldowns();

  t.after(() => {
    process.env.GEMINI_MODEL = prevModel;
    if (prevFallbacks === undefined) delete process.env.GEMINI_FALLBACK_MODELS;
    else process.env.GEMINI_FALLBACK_MODELS = prevFallbacks;
    aiService.clearModelCooldowns();
  });

  const keyCalls = [];
  const authSpy = t.mock.method(aiService, '_invokeModel', async ({ model }) => {
    keyCalls.push(model);
    const err = new Error('API_KEY_INVALID');
    err.status = 401;
    throw err;
  });

  await assert.rejects(
    () => aiService.extractFields(Buffer.from('%PDF-1.4 auth-fail'), 'application/pdf', 'income'),
    (err) => err.statusCode === 502 && /authentication failed/i.test(err.message)
  );
  assert.deepEqual(keyCalls, ['gemini-primary-free']);

  authSpy.mock.restore();
  aiService.clearModelCooldowns();

  const quotaCalls = [];
  t.mock.method(aiService, '_invokeModel', async ({ model }) => {
    quotaCalls.push(model);
    const err = new Error('429 RESOURCE_EXHAUSTED');
    err.status = 429;
    throw err;
  });

  await assert.rejects(
    () => aiService.extractFields(Buffer.from('%PDF-1.4 all-exhausted'), 'application/pdf', 'income'),
    (err) => err.statusCode === 429
  );
  assert.deepEqual(quotaCalls, ['gemini-primary-free', 'gemini-backup-free-1']);
});

test('retries earliest-expiring string candidate when all models are in cooldown and switches on 503 unavailable', async (t) => {
  const prevModel = process.env.GEMINI_MODEL;
  const prevFallbacks = process.env.GEMINI_FALLBACK_MODELS;
  process.env.GEMINI_MODEL = 'gemini-primary-free';
  process.env.GEMINI_FALLBACK_MODELS = 'gemini-backup-free-1';
  aiService.clearExtractionCache();
  aiService.clearModelCooldowns();

  t.after(() => {
    process.env.GEMINI_MODEL = prevModel;
    if (prevFallbacks === undefined) delete process.env.GEMINI_FALLBACK_MODELS;
    else process.env.GEMINI_FALLBACK_MODELS = prevFallbacks;
    aiService.clearModelCooldowns();
  });

  // 1. Primary 503 unavailable -> switches cleanly to backup with string candidate
  const unavailableCalls = [];
  const unavailSpy = t.mock.method(aiService, '_invokeModel', async ({ model }) => {
    assert.equal(typeof model, 'string');
    unavailableCalls.push(model);
    if (model === 'gemini-primary-free') {
      const err = new Error('Model temporarily unavailable');
      err.status = 503;
      throw err;
    }
    return JSON.stringify({
      fullName: 'Kiran Rao',
      dob: '2000-01-10',
      fatherName: 'Mahesh Rao',
      motherName: null,
      documentNumber: 'INC-503-01',
      issueDate: '2026-03-01',
      address: 'Pune, MH',
      issuingAuthority: 'Tehsildar',
      confidence: 0.9,
    });
  });

  const unavailRes = await aiService.extractFields(
    Buffer.from('%PDF-1.4 unavailable-switch'),
    'application/pdf',
    'income'
  );
  assert.equal(unavailRes.extractedFields.fullName, 'Kiran Rao');
  assert.deepEqual(unavailableCalls, ['gemini-primary-free', 'gemini-backup-free-1']);

  unavailSpy.mock.restore();
  aiService.clearExtractionCache();
  aiService.clearModelCooldowns();

  // 2. Force both models into cooldown (primary expires earlier than backup)
  let phase = 'exhaust';
  const cooldownCalls = [];
  t.mock.method(aiService, '_invokeModel', async ({ model }) => {
    assert.equal(typeof model, 'string');
    assert.equal(Array.isArray(model), false);
    cooldownCalls.push(model);

    if (phase === 'exhaust') {
      if (model === 'gemini-primary-free') {
        // Slight delay before backup fails so backup gets a strictly later cooldown expiry
        await new Promise((r) => setTimeout(r, 20));
      }
      const err = new Error('429 RESOURCE_EXHAUSTED');
      err.status = 429;
      throw err;
    }

    return JSON.stringify({
      fullName: 'Meera Nair',
      dob: '2002-07-19',
      fatherName: 'Gopal Nair',
      motherName: null,
      documentNumber: 'INC-CD-02',
      issueDate: '2026-05-10',
      address: 'Kochi, KL',
      issuingAuthority: 'Village Officer',
      confidence: 0.95,
    });
  });

  await assert.rejects(
    () => aiService.extractFields(Buffer.from('%PDF-1.4 cd-exhaust'), 'application/pdf', 'income'),
    (err) => err.statusCode === 429
  );
  assert.deepEqual(cooldownCalls, ['gemini-primary-free', 'gemini-backup-free-1']);

  // Now both are in cooldown; next call must retry the earliest-expiring string model (gemini-primary-free)
  phase = 'recover';
  cooldownCalls.length = 0;
  const recoverRes = await aiService.extractFields(
    Buffer.from('%PDF-1.4 cd-recover'),
    'application/pdf',
    'income'
  );
  assert.equal(recoverRes.extractedFields.fullName, 'Meera Nair');
  assert.deepEqual(cooldownCalls, ['gemini-primary-free']);
});
