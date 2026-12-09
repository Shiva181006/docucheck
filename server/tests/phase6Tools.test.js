const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const zlib = require('node:zlib');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');
const sharp = require('sharp');
const { PDFDocument } = require('pdf-lib');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_phase6_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const { validateImageSpec, resizeImageToSpec } = require('../services/imageService');
const {
  AFFIDAVIT_WATERMARK,
  generateAffidavitDraftPdf,
  generateChecklistPdf,
} = require('../services/pdfService');
const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const { encryptBuffer } = require('../utils/crypto');
const { writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');

/**
 * Generates an in-memory image with random pixel noise so compression must work to shrink it.
 */
async function createNoisyImage(width, height, format = 'png') {
  const raw = crypto.randomBytes(width * height * 3);
  const pipeline = sharp(raw, { raw: { width, height, channels: 3 } });
  if (format === 'jpeg') {
    return pipeline.jpeg({ quality: 100 }).toBuffer();
  }
  return pipeline.png({ compressionLevel: 0 }).toBuffer();
}

/**
 * Extracts readable text operators from compressed/uncompressed PDF streams for assertion.
 */
function extractPdfRawStreamText(pdfBuffer) {
  const raw = pdfBuffer.toString('latin1');
  const parts = [raw];
  const streamRegex = /stream\r?\n([\s\S]*?)\r?\nendstream/g;
  let match;
  while ((match = streamRegex.exec(raw)) !== null) {
    const streamBytes = Buffer.from(match[1], 'latin1');
    let decodedStream;
    try {
      decodedStream = zlib.inflateSync(streamBytes).toString('latin1');
    } catch {
      decodedStream = streamBytes.toString('latin1');
    }
    parts.push(decodedStream);
    // pdf-lib writes WinAnsi text as <HEX> Tj operators
    const hexDecoded = decodedStream.replace(/<([0-9A-Fa-f]+)>/g, (_, hex) =>
      Buffer.from(hex, 'hex').toString('latin1')
    );
    parts.push(hexDecoded);
  }
  return parts.join('\n');
}

test('resizeImageToSpec produces a JPG under KB limit with exact target dimensions', async () => {
  // Large 600x800 PNG (> 50 KB)
  const largePng = await createNoisyImage(600, 800, 'png');
  assert.ok(largePng.length > 50 * 1024);

  const resizedPhoto = await resizeImageToSpec(largePng, 'photo', 'scholarship');
  assert.equal(resizedPhoto.mimeType, 'image/jpeg');
  assert.equal(resizedPhoto.width, 200);
  assert.equal(resizedPhoto.height, 230);
  assert.ok(resizedPhoto.sizeBytes <= 50 * 1024);

  const meta = await sharp(resizedPhoto.buffer).metadata();
  assert.equal(meta.format, 'jpeg');
  assert.equal(meta.width, 200);
  assert.equal(meta.height, 230);

  // Also test signature (140x60, <= 30 KB)
  const resizedSig = await resizeImageToSpec(largePng, 'signature', 'scholarship');
  assert.equal(resizedSig.width, 140);
  assert.equal(resizedSig.height, 60);
  assert.ok(resizedSig.sizeBytes <= 30 * 1024);
});

test('validateImageSpec catches wrong format, wrong dimensions, and oversized files', async () => {
  // 1. Valid 200x230 small JPG passes
  const validJpg = await sharp({
    create: { width: 200, height: 230, channels: 3, background: { r: 240, g: 240, b: 240 } },
  })
    .jpeg({ quality: 80 })
    .toBuffer();
  const validRes = await validateImageSpec(validJpg, 'photo', 'scholarship');
  assert.equal(validRes.valid, true);
  assert.equal(validRes.isExample, true);

  // 2. Wrong format (PNG instead of JPG)
  const pngImg = await sharp({
    create: { width: 200, height: 230, channels: 3, background: { r: 240, g: 240, b: 240 } },
  })
    .png()
    .toBuffer();
  const wrongFmt = await validateImageSpec(pngImg, 'photo', 'scholarship');
  assert.equal(wrongFmt.valid, false);
  assert.equal(wrongFmt.checks.find((c) => c.key === 'format').passed, false);

  // 3. Wrong dimensions (400x400 JPG)
  const wrongDimsJpg = await sharp({
    create: { width: 400, height: 400, channels: 3, background: { r: 240, g: 240, b: 240 } },
  })
    .jpeg({ quality: 80 })
    .toBuffer();
  const wrongDims = await validateImageSpec(wrongDimsJpg, 'photo', 'scholarship');
  assert.equal(wrongDims.valid, false);
  assert.equal(wrongDims.checks.find((c) => c.key === 'dimensions').passed, false);

  // 4. Oversized file (> 50 KB)
  const oversizedJpg = await createNoisyImage(200, 230, 'jpeg');
  assert.ok(oversizedJpg.length > 50 * 1024);
  const wrongSize = await validateImageSpec(oversizedJpg, 'photo', 'scholarship');
  assert.equal(wrongSize.valid, false);
  assert.equal(wrongSize.checks.find((c) => c.key === 'size').passed, false);
});

test('generateAffidavitDraftPdf contains DRAFT watermark, state disclaimer, and NO full Aadhaar number', async () => {
  const pdfBuffer = await generateAffidavitDraftPdf({
    application: { title: 'State Scholarship 2026', type: 'scholarship' },
    documents: [
      {
        docType: 'aadhaar',
        userVerified: true,
        extractedFields: {
          fullName: 'Aarav Sharma',
          fatherName: 'Rajesh Sharma',
          dob: '2001-03-05',
          documentNumber: '1234 5678 9012', // Even if unmasked in memory, PDF must mask it
          address: 'Jaipur, Rajasthan',
        },
      },
      {
        docType: 'marksheet10',
        userVerified: true,
        extractedFields: {
          fullName: 'Aarav K Sharma',
          fatherName: 'Rajesh Sharma',
        },
      },
    ],
    report: {
      issues: [
        {
          field: 'fullName',
          docsInvolved: ['aadhaar', 'marksheet10'],
          severity: 'warning',
          code: 'NAME_PARTIAL',
          details: 'Name partial match',
        },
      ],
    },
  });

  const loaded = await PDFDocument.load(pdfBuffer);
  assert.ok(loaded.getPageCount() >= 1);

  const streamText = extractPdfRawStreamText(pdfBuffer);
  assert.ok(streamText.includes(AFFIDAVIT_WATERMARK));
  assert.ok(streamText.includes('XXXX XXXX 9012'));
  assert.equal(streamText.includes('1234 5678 9012'), false);
  assert.equal(streamText.includes('123456789012'), false);
});

test('generateAffidavitDraftPdf rejects when no name issue exists, and generateChecklistPdf builds valid PDF', async () => {
  await assert.rejects(
    () =>
      generateAffidavitDraftPdf({
        application: { title: 'Clean App', type: 'scholarship' },
        documents: [],
        report: {
          issues: [
            {
              field: 'fullName',
              docsInvolved: ['aadhaar', 'marksheet10'],
              severity: 'ok',
              code: 'EXACT_MATCH',
              details: 'Exact match',
            },
          ],
        },
      }),
    (err) => err.statusCode === 400
  );

  const checklistBuf = await generateChecklistPdf({
    application: { title: 'State Scholarship 2026', type: 'scholarship' },
    documents: [
      { docType: 'aadhaar', userVerified: true },
      { docType: 'photo', userVerified: false },
    ],
    report: {
      readinessScore: 25,
      generatedAt: new Date('2026-12-09T00:00:00Z'),
      issues: [
        {
          field: 'documents',
          docsInvolved: ['income'],
          severity: 'critical',
          code: 'MISSING_REQUIRED_DOC',
          details: 'Required document missing: Income Certificate.',
        },
      ],
    },
  });

  assert.equal(checklistBuf.subarray(0, 5).toString('ascii'), '%PDF-');
  const streamText = extractPdfRawStreamText(checklistBuf);
  assert.ok(streamText.includes('DOCUCHECK - PRE-SUBMISSION CHECKLIST'));
});

test('User A cannot access User B validate-spec, resize, affidavit, or checklist endpoints (404)', async (t) => {
  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId();
  const appBId = new mongoose.Types.ObjectId();
  const docBId = new mongoose.Types.ObjectId();

  const tokenA = jwt.sign({ sub: userAId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const tokenB = jwt.sign({ sub: userBId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

  const photoPng = await createNoisyImage(300, 300, 'png');
  const { encrypted, iv, authTag } = encryptBuffer(photoPng);
  const storedFileName = await writeEncryptedFile(encrypted);

  const userA = new User({ _id: userAId, name: 'A', email: 'a@test.com', passwordHash: 'h' });
  const userB = new User({ _id: userBId, name: 'B', email: 'b@test.com', passwordHash: 'h' });
  const appB = new Application({
    _id: appBId,
    user: userBId,
    type: 'scholarship',
    title: 'User B Scholarship',
    status: 'checked',
  });
  const docB = new Document({
    _id: docBId,
    application: appBId,
    user: userBId,
    docType: 'photo',
    storedFileName,
    iv,
    authTag,
    originalMime: 'image/png',
    sizeBytes: photoPng.length,
  });
  const reportB = new Report({
    application: appBId,
    user: userBId,
    readinessScore: 90,
    summary: { critical: 0, warning: 1, ok: 0, skippedUnverified: 0 },
    issues: [
      {
        field: 'fullName',
        docsInvolved: ['aadhaar', 'marksheet10'],
        severity: 'warning',
        code: 'NAME_PARTIAL',
        details: 'Name partial match',
      },
    ],
  });

  t.mock.method(User, 'findById', async (id) => {
    if (id.toString() === userAId.toString()) return userA;
    if (id.toString() === userBId.toString()) return userB;
    return null;
  });

  t.mock.method(Application, 'findById', (id) => ({
    select: async () => (id.toString() === appBId.toString() ? appB : null),
  }));

  t.mock.method(Application, 'findOne', async (filter) => {
    const sameId = filter._id?.toString() === appBId.toString();
    const sameOwner = filter.user?.toString() === userBId.toString();
    return sameId && sameOwner ? appB : null;
  });

  t.mock.method(Document, 'findOne', async (filter) => {
    const sameId = filter._id?.toString() === docBId.toString();
    const sameOwner = filter.user?.toString() === userBId.toString();
    return sameId && sameOwner ? docB : null;
  });

  t.mock.method(Document, 'find', async () => [
    docB,
    {
      docType: 'aadhaar',
      userVerified: true,
      extractedFields: { fullName: 'B Applicant', documentNumber: '999988887777' },
    },
    {
      docType: 'marksheet10',
      userVerified: true,
      extractedFields: { fullName: 'B K Applicant' },
    },
  ]);

  t.mock.method(Report, 'findOne', () => ({
    sort: async () => reportB,
  }));

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
    await deleteEncryptedFile(storedFileName);
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  // User A blocked with 404 on all 4 endpoints
  const crossValidate = await fetch(`${baseUrl}/api/documents/${docBId}/validate-spec`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossValidate.status, 404);

  const crossResize = await fetch(`${baseUrl}/api/documents/${docBId}/resize`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossResize.status, 404);

  const crossAffidavit = await fetch(`${baseUrl}/api/applications/${appBId}/affidavit`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossAffidavit.status, 404);

  const crossChecklist = await fetch(`${baseUrl}/api/applications/${appBId}/checklist`, {
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossChecklist.status, 404);

  // User B succeeds on all 4 endpoints
  const ownerValidate = await fetch(`${baseUrl}/api/documents/${docBId}/validate-spec`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerValidate.status, 200);
  const valJson = await ownerValidate.json();
  assert.equal(valJson.valid, false);

  const ownerResize = await fetch(`${baseUrl}/api/documents/${docBId}/resize`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerResize.status, 200);
  assert.equal(ownerResize.headers.get('content-type'), 'image/jpeg');

  const ownerAffidavit = await fetch(`${baseUrl}/api/applications/${appBId}/affidavit`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerAffidavit.status, 200);
  assert.equal(ownerAffidavit.headers.get('content-type'), 'application/pdf');

  const ownerChecklist = await fetch(`${baseUrl}/api/applications/${appBId}/checklist`, {
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerChecklist.status, 200);
  assert.equal(ownerChecklist.headers.get('content-type'), 'application/pdf');
});
