const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_parsing_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const app = require('../app');
const User = require('../models/User');
const Document = require('../models/Document');
const aiService = require('../services/aiService');
const { encryptBuffer } = require('../utils/crypto');
const { writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');

test('errorHandler distinguishes malformed JSON (400), oversized body (413), unsupported encoding/charset (415), and valid extract (200)', async (t) => {
  aiService.clearExtractionCache();

  const userId = new mongoose.Types.ObjectId();
  const appId = new mongoose.Types.ObjectId();
  const docId = new mongoose.Types.ObjectId();
  const token = jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, {
    expiresIn: '1h',
  });

  const dummyPdf = Buffer.from('%PDF-1.4 dummy-parsing-test-file');
  const { encrypted, iv, authTag } = encryptBuffer(dummyPdf);
  const storedFileName = await writeEncryptedFile(encrypted);

  const userRecord = new User({
    _id: userId,
    name: 'Test User',
    email: 'parse-test@example.com',
    passwordHash: 'hash',
  });

  const docRecord = new Document({
    _id: docId,
    application: appId,
    user: userId,
    docType: 'income',
    storedFileName,
    iv,
    authTag,
    originalMime: 'application/pdf',
    sizeBytes: dummyPdf.length,
  });
  docRecord.save = async () => docRecord;

  t.mock.method(User, 'findById', async (id) =>
    id.toString() === userId.toString() ? userRecord : null
  );
  t.mock.method(Document, 'findOne', async (filter) =>
    filter._id?.toString() === docId.toString() && filter.user?.toString() === userId.toString()
      ? docRecord
      : null
  );
  t.mock.method(aiService, '_callGemini', async () =>
    JSON.stringify({
      fullName: 'Test User',
      dob: null,
      fatherName: 'Father Name',
      motherName: null,
      documentNumber: 'INC-123',
      issueDate: '2026-04-01',
      address: 'Jaipur',
      issuingAuthority: 'Tehsildar',
      confidence: 0.9,
    })
  );

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await deleteEncryptedFile(storedFileName);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // 1. Malformed JSON syntax -> 400 "Malformed JSON in request body"
  const malformedRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{"email": "bad"',
  });
  assert.equal(malformedRes.status, 400);
  assert.deepEqual(await malformedRes.json(), { message: 'Malformed JSON in request body' });

  // 2. Strict JSON still rejects literal "null" with Content-Type: application/json
  const literalNullRes = await fetch(`${baseUrl}/api/documents/${docId}/extract`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: 'null',
  });
  assert.equal(literalNullRes.status, 400);
  assert.deepEqual(await literalNullRes.json(), { message: 'Malformed JSON in request body' });

  // 3. Oversized JSON payload (> 100kb) -> 413 "Request body too large"
  const oversizedBody = JSON.stringify({
    email: 'a@example.com',
    password: 'x'.repeat(120 * 1024),
  });
  const tooLargeRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedBody,
  });
  assert.equal(tooLargeRes.status, 413);
  assert.deepEqual(await tooLargeRes.json(), { message: 'Request body too large' });

  // 4. Unsupported charset / content encoding -> 415
  const unsupportedEncodingRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Content-Encoding': 'br',
    },
    body: '{}',
  });
  assert.equal(unsupportedEncodingRes.status, 415);
  assert.deepEqual(await unsupportedEncodingRes.json(), {
    message: 'Unsupported content type or character encoding',
  });

  // 5. Valid bodyless extract request (like fixed extractDocumentDetails) -> 200
  const validExtractRes = await fetch(`${baseUrl}/api/documents/${docId}/extract`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
  assert.equal(validExtractRes.status, 200);
  const extractJson = await validExtractRes.json();
  assert.equal(extractJson.applicable, true);
  assert.equal(extractJson.document.extractedFields.fullName, 'Test User');
});
