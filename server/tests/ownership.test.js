const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

// Configure isolated test environment variables before loading app/env
process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_ownership_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const Document = require('../models/Document');
const { encryptBuffer } = require('../utils/crypto');
const { writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');

test('User A cannot read or delete User B application or document (returns 404, not 403)', async (t) => {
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

  // Create an encrypted dummy PNG file belonging to User B
  const dummyPng = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x01, 0x02]);
  const { encrypted, iv, authTag } = encryptBuffer(dummyPng);
  const storedFileName = await writeEncryptedFile(encrypted);

  const userADoc = new User({
    _id: userAId,
    name: 'User A',
    email: 'usera@example.com',
    passwordHash: 'hash',
  });
  const userBDoc = new User({
    _id: userBId,
    name: 'User B',
    email: 'userb@example.com',
    passwordHash: 'hash',
  });
  const appBRecord = new Application({
    _id: appBId,
    user: userBId,
    type: 'scholarship',
    title: 'User B Scholarship',
    status: 'draft',
  });
  const docBRecord = new Document({
    _id: docBId,
    application: appBId,
    user: userBId,
    docType: 'photo',
    storedFileName,
    iv,
    authTag,
    originalMime: 'image/png',
    sizeBytes: dummyPng.length,
  });

  // Stub Mongoose queries so the ownership logic runs against real Express + JWT middleware
  t.mock.method(User, 'findById', async (id) => {
    if (id.toString() === userAId.toString()) return userADoc;
    if (id.toString() === userBId.toString()) return userBDoc;
    return null;
  });

  t.mock.method(Application, 'findOne', async (filter) => {
    const matchesId = filter._id?.toString() === appBId.toString();
    const matchesOwner = filter.user?.toString() === userBId.toString();
    return matchesId && matchesOwner ? appBRecord : null;
  });

  t.mock.method(Document, 'find', () => ({
    sort: async () => [docBRecord],
  }));

  t.mock.method(Document, 'findOne', async (filter) => {
    const matchesId = filter._id?.toString() === docBId.toString();
    const matchesOwner = filter.user?.toString() === userBId.toString();
    return matchesId && matchesOwner ? docBRecord : null;
  });

  t.mock.method(Document, 'findOneAndDelete', async (filter) => {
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

  // 1. User B CAN access their own application and decrypted file
  const ownerAppRes = await fetch(`${baseUrl}/api/applications/${appBId}`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerAppRes.status, 200);

  const ownerDocRes = await fetch(`${baseUrl}/api/documents/${docBId}/file`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerDocRes.status, 200);
  const returnedBytes = Buffer.from(await ownerDocRes.arrayBuffer());
  assert.equal(returnedBytes.equals(dummyPng), true);

  // 2. User A CANNOT read User B's application -> receives 404 (not 403)
  const crossAppRes = await fetch(`${baseUrl}/api/applications/${appBId}`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossAppRes.status, 404);

  // 3. User A CANNOT read User B's document file -> receives 404 (not 403)
  const crossDocRes = await fetch(`${baseUrl}/api/documents/${docBId}/file`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossDocRes.status, 404);

  // 4. User A CANNOT delete User B's document -> receives 404 (not 403)
  const crossDeleteRes = await fetch(`${baseUrl}/api/documents/${docBId}`, {
    method: 'DELETE',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossDeleteRes.status, 404);
});
