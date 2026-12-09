const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs/promises');
const path = require('node:path');
const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_phase7_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
process.env.RETENTION_HOURS = process.env.RETENTION_HOURS || '24';

const env = require('../config/env');
const { runRetentionCleanup } = require('../services/retentionService');
const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const { encryptBuffer } = require('../utils/crypto');
const { STORAGE_DIR, writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');

test('retention job deletes expired files and DB records while leaving fresh data, and is safe to run twice', async (t) => {
  const fixedNow = new Date('2026-12-10T12:00:00Z');
  const expiredDate = new Date('2026-12-08T10:00:00Z'); // > 24h old
  const freshDate = new Date('2026-12-10T10:00:00Z'); // 2h old

  const expiredBytes = encryptBuffer(Buffer.from('%PDF-1.4 expired-dummy')).encrypted;
  const freshBytes = encryptBuffer(Buffer.from('%PDF-1.4 fresh-dummy')).encrypted;
  const expiredFileName = await writeEncryptedFile(expiredBytes);
  const freshFileName = await writeEncryptedFile(freshBytes);

  const docsInDb = [
    { _id: new mongoose.Types.ObjectId(), storedFileName: expiredFileName, createdAt: expiredDate },
    { _id: new mongoose.Types.ObjectId(), storedFileName: freshFileName, createdAt: freshDate },
  ];
  let reportsInDb = [
    { _id: new mongoose.Types.ObjectId(), generatedAt: expiredDate },
    { _id: new mongoose.Types.ObjectId(), generatedAt: freshDate },
  ];

  t.mock.method(Document, 'find', (filter) => ({
    select: async () => docsInDb.filter((d) => d.createdAt < filter.createdAt.$lt),
  }));

  t.mock.method(Document, 'deleteOne', async (filter) => {
    const idx = docsInDb.findIndex((d) => d._id.toString() === filter._id.toString());
    if (idx >= 0) {
      docsInDb.splice(idx, 1);
      return { deletedCount: 1 };
    }
    return { deletedCount: 0 };
  });

  t.mock.method(Report, 'deleteMany', async (filter) => {
    const before = reportsInDb.length;
    reportsInDb = reportsInDb.filter((r) => !(r.generatedAt < filter.generatedAt.$lt));
    return { deletedCount: before - reportsInDb.length };
  });

  t.after(async () => {
    await deleteEncryptedFile(expiredFileName);
    await deleteEncryptedFile(freshFileName);
  });

  // First run: removes only expired doc + report
  const firstRun = await runRetentionCleanup({ retentionHours: 24, now: fixedNow });
  assert.equal(firstRun.deletedDocuments, 1);
  assert.equal(firstRun.deletedReports, 1);
  assert.equal(docsInDb.length, 1);
  assert.equal(reportsInDb.length, 1);

  // Confirm expired encrypted file is gone from disk, while fresh file remains
  await assert.rejects(() => fs.access(path.join(STORAGE_DIR, expiredFileName)));
  await fs.access(path.join(STORAGE_DIR, freshFileName));

  // Second run: completely idempotent and safe (0 deletions, no errors)
  const secondRun = await runRetentionCleanup({ retentionHours: 24, now: fixedNow });
  assert.equal(secondRun.deletedDocuments, 0);
  assert.equal(secondRun.deletedReports, 0);
  assert.equal(docsInDb.length, 1);
});

test('DELETE /api/me/data requires valid password and wipes files, docs, reports, apps, and optional account', async (t) => {
  const userId = new mongoose.Types.ObjectId();
  const token = jwt.sign({ sub: userId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const passwordHash = await bcrypt.hash('MyStrongPass123!', 10);

  const userFile = await writeEncryptedFile(encryptBuffer(Buffer.from('dummy-bytes')).encrypted);
  const userRecord = new User({
    _id: userId,
    name: 'Cleanup User',
    email: 'cleanup@example.com',
    passwordHash,
  });

  let docDeleted = false;
  let reportDeleted = false;
  let appDeleted = false;
  let userDeleted = false;

  t.mock.method(User, 'findById', () => {
    const queryResult = Promise.resolve(userRecord);
    queryResult.select = async () => userRecord;
    return queryResult;
  });

  // authMiddleware calls User.findById(sub) without .select(), while meController calls .select('+passwordHash')
  // Wait: let's verify authMiddleware uses User.findById(payload.sub) directly (await User.findById(...))
  // Returning a Promise that ALSO has .select() supports both cleanly!

  t.mock.method(Document, 'find', () => ({
    select: async () => [{ storedFileName: userFile }],
  }));
  t.mock.method(Document, 'deleteMany', async () => {
    docDeleted = true;
    return { deletedCount: 1 };
  });
  t.mock.method(Report, 'deleteMany', async () => {
    reportDeleted = true;
    return { deletedCount: 2 };
  });
  t.mock.method(Application, 'deleteMany', async () => {
    appDeleted = true;
    return { deletedCount: 1 };
  });
  t.mock.method(User, 'deleteOne', async () => {
    userDeleted = true;
    return { deletedCount: 1 };
  });

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await deleteEncryptedFile(userFile);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // 1. Wrong password -> 401, nothing deleted
  const badRes = await fetch(`${baseUrl}/api/me/data`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: 'WrongPassword!', deleteAccount: true }),
  });
  assert.equal(badRes.status, 401);
  assert.equal(docDeleted, false);
  assert.equal(userDeleted, false);

  // 2. Correct password + deleteAccount: true -> 200, wipes everything + file on disk
  const goodRes = await fetch(`${baseUrl}/api/me/data`, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ password: 'MyStrongPass123!', deleteAccount: true }),
  });
  assert.equal(goodRes.status, 200);
  const body = await goodRes.json();
  assert.equal(body.deleted.documents, 1);
  assert.equal(body.deleted.reports, 2);
  assert.equal(body.deleted.applications, 1);
  assert.equal(body.deleted.accountDeleted, true);
  assert.equal(docDeleted && reportDeleted && appDeleted && userDeleted, true);
  await assert.rejects(() => fs.access(path.join(STORAGE_DIR, userFile)));
});

test('production startup check (validateEnv) rejects weak or placeholder secrets', () => {
  const strongHex64 = 'a'.repeat(63) + 'b'; // non-repeating 64 hex chars
  const validProdEnv = {
    PORT: '5000',
    NODE_ENV: 'production',
    MONGO_URI: 'mongodb+srv://produser:realpass@cluster0.mongodb.net/docucheck',
    JWT_SECRET: '9f8a7b6c5d4e3f2a1b0c9d8e7f6a5b4c3d2e1f0a',
    JWT_EXPIRES_IN: '7d',
    CLIENT_ORIGIN: 'https://docucheck.example.com',
    FILE_ENCRYPTION_KEY: strongHex64,
    GEMINI_API_KEY: 'AIzaSyRealLookingProdKeyValue123456',
    GEMINI_MODEL: 'gemini-3.5-flash-lite',
    RETENTION_HOURS: '24',
  };

  assert.equal(env.validateEnv(validProdEnv).success, true);

  // Weak JWT_SECRET (< 32 chars in production)
  const weakJwt = env.validateEnv({ ...validProdEnv, JWT_SECRET: 'short_secret_12345' });
  assert.equal(weakJwt.success, false);

  // Placeholder GEMINI_API_KEY
  const placeholderGemini = env.validateEnv({
    ...validProdEnv,
    GEMINI_API_KEY: 'replace_with_your_gemini_api_key',
  });
  assert.equal(placeholderGemini.success, false);

  // Weak repeating FILE_ENCRYPTION_KEY
  const weakEncKey = env.validateEnv({
    ...validProdEnv,
    FILE_ENCRYPTION_KEY: '0'.repeat(64),
  });
  assert.equal(weakEncKey.success, false);

  // Placeholder MONGO_URI
  const placeholderMongo = env.validateEnv({
    ...validProdEnv,
    MONGO_URI: 'mongodb+srv://<username>:<password>@cluster0.mongodb.net/docucheck',
  });
  assert.equal(placeholderMongo.success, false);
});
