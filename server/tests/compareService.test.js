const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mongoose = require('mongoose');
const jwt = require('jsonwebtoken');

process.env.MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/docucheck_test';
process.env.JWT_SECRET = process.env.JWT_SECRET || 'test_jwt_secret_key_for_compare_tests';
process.env.CLIENT_ORIGIN = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
process.env.FILE_ENCRYPTION_KEY =
  process.env.FILE_ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'mock_gemini_key_for_tests';
process.env.GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

const {
  normalizeName,
  compareNames,
  normalizeDate,
  compareDates,
  checkExpiry,
  crossCheck,
  runApplicationCheck,
} = require('../services/compareService');
const app = require('../app');
const User = require('../models/User');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');

const FIXED_TODAY = '2026-12-09';

// --- Name normalization & comparison tests ---

test('1. exact names match with score 1', () => {
  const res = compareNames('Aarav Kumar', 'Aarav Kumar');
  assert.equal(res.result, 'exact');
  assert.equal(res.score, 1);
});

test('2. extra spaces normalize cleanly to exact match', () => {
  assert.deepEqual(normalizeName('  Aarav   Kumar   Sharma  '), ['aarav', 'kumar', 'sharma']);
  const res = compareNames('  Aarav   Kumar  ', 'Aarav Kumar');
  assert.equal(res.result, 'exact');
});

test('3. punctuation and honorific titles (Mr, Mrs, Shri, Smt) are stripped', () => {
  assert.deepEqual(normalizeName('Mr. Aarav, Kumar.'), ['aarav', 'kumar']);
  assert.deepEqual(normalizeName('Smt. Sunita Devi'), ['sunita', 'devi']);
  const res = compareNames('Shri Aarav Kumar', 'Mr. Aarav, Kumar.');
  assert.equal(res.result, 'exact');
});

test('4. initials vs full names classify as partial ("K" vs "Kumar" and middle initial)', () => {
  const single = compareNames('K', 'Kumar');
  assert.equal(single.result, 'partial');

  const middleInit = compareNames('Aarav K Sharma', 'Aarav Kumar Sharma');
  assert.equal(middleInit.result, 'partial');
});

test('5. swapped token order classifies as partial', () => {
  const res = compareNames('Sharma Aarav', 'Aarav Sharma');
  assert.equal(res.result, 'partial');
});

test('6. missing middle name classifies as partial', () => {
  const res = compareNames('Aarav Sharma', 'Aarav Kumar Sharma');
  assert.equal(res.result, 'partial');
});

test('7. spacing differences ("Mohan Lal" vs "Mohanlal") classify as partial', () => {
  const res = compareNames('Mohan Lal', 'Mohanlal');
  assert.equal(res.result, 'partial');
  assert.ok(res.score >= 0.9);
});

test('8. one-letter spelling typo classifies as partial', () => {
  const res = compareNames('Ramesh Kumar', 'Ramsh Kumar');
  assert.equal(res.result, 'partial');
});

test('9. completely different names classify as mismatch', () => {
  const diff1 = compareNames('Aarav Sharma', 'Priya Patel');
  assert.equal(diff1.result, 'mismatch');

  const diff2 = compareNames('Rajesh Kumar', 'Rajesh Verma');
  assert.equal(diff2.result, 'mismatch');
});

// --- Date normalization & comparison tests ---

test('10. normalizeDate parses DD/MM/YYYY, DD-MM-YYYY, DD.MM.YYYY, YYYY-MM-DD, and written months', () => {
  assert.equal(normalizeDate('05/03/2001'), '2001-03-05');
  assert.equal(normalizeDate('05-03-2001'), '2001-03-05');
  assert.equal(normalizeDate('05.03.2001'), '2001-03-05');
  assert.equal(normalizeDate('2001-03-05'), '2001-03-05');
  assert.equal(normalizeDate('5 March 2001'), '2001-03-05');
  assert.equal(normalizeDate('5 march 2001'), '2001-03-05');
});

test('11. normalizeDate returns null for invalid calendar dates', () => {
  assert.equal(normalizeDate('31/02/2001'), null);
  assert.equal(normalizeDate('2001-13-05'), null);
  assert.equal(normalizeDate('not a date'), null);
  assert.equal(normalizeDate(''), null);
  assert.equal(normalizeDate(null), null);
});

test('12. compareDates returns exact for equivalent dates across formats', () => {
  const res = compareDates('05/03/2001', '5 March 2001');
  assert.equal(res.result, 'exact');
});

test('13. compareDates detects day_month_swap', () => {
  const res = compareDates('05/03/2001', '03/05/2001');
  assert.equal(res.result, 'day_month_swap');
});

test('14. compareDates detects different_year', () => {
  const res = compareDates('05/03/2001', '05/03/2002');
  assert.equal(res.result, 'different_year');
});

test('15. compareDates returns mismatch for same year with different day/month or invalid date', () => {
  const res1 = compareDates('05/03/2001', '14/08/2001');
  assert.equal(res1.result, 'mismatch');

  const res2 = compareDates('31/02/2001', '05/03/2001');
  assert.equal(res2.result, 'mismatch');
});

// --- Cross-check & rule template tests ---

test('16. crossCheck skips null fields without treating them as mismatches', () => {
  const result = crossCheck([
    {
      docType: 'aadhaar',
      userVerified: true,
      extractedFields: {
        fullName: 'Aarav Sharma',
        dob: '2001-03-05',
        fatherName: null,
        motherName: null,
      },
    },
    {
      docType: 'marksheet10',
      userVerified: true,
      extractedFields: {
        fullName: 'Aarav Sharma',
        dob: null,
        fatherName: 'Rajesh Sharma',
        motherName: 'Sunita Sharma',
      },
    },
  ]);

  assert.equal(result.skippedCount, 0);
  const criticalOrWarn = result.issues.filter((i) => i.severity !== 'ok');
  assert.equal(criticalOrWarn.length, 0);
  assert.ok(result.issues.some((i) => i.field === 'fullName' && i.code === 'EXACT_MATCH'));
});

test('17. crossCheck ignores unverified documents and reports how many were skipped', () => {
  const result = crossCheck([
    {
      docType: 'aadhaar',
      userVerified: true,
      extractedFields: { fullName: 'Aarav Sharma', dob: '2001-03-05' },
    },
    {
      docType: 'marksheet10',
      userVerified: true,
      extractedFields: { fullName: 'Aarav Sharma', dob: '2001-03-05' },
    },
    {
      docType: 'income',
      userVerified: false,
      extractedFields: { fullName: 'Completely Wrong Name', dob: '1990-01-01' },
    },
  ]);

  assert.equal(result.skippedCount, 1);
  assert.equal(result.verifiedCount, 2);
  assert.equal(
    result.issues.some((i) => i.code === 'NAME_MISMATCH' || i.code === 'DOB_DIFFERENT_YEAR'),
    false
  );
  assert.ok(
    result.issues.some((i) => i.code === 'UNVERIFIED_DOCS_SKIPPED' && i.severity === 'warning')
  );
});

test('18. crossCheck never compares or outputs Aadhaar document numbers', () => {
  const result = crossCheck([
    {
      docType: 'aadhaar',
      userVerified: true,
      extractedFields: {
        fullName: 'Aarav Sharma',
        documentNumber: '123456789012',
      },
    },
    {
      docType: 'marksheet10',
      userVerified: true,
      extractedFields: {
        fullName: 'Aarav Sharma',
        documentNumber: 'ROLL-998877',
      },
    },
  ]);

  const serialized = JSON.stringify(result);
  assert.equal(serialized.includes('123456789012'), false);
});

test('19. checkExpiry flags expired income certificate (> 12 months old)', () => {
  const res = checkExpiry('income', '2024-01-10', FIXED_TODAY, 'scholarship');
  assert.equal(res.valid, false);
  assert.equal(res.expired, true);
  assert.equal(res.issue.code, 'DOC_EXPIRED');
  assert.equal(res.issue.severity, 'critical');
});

test('20. checkExpiry passes valid income certificate (within 12 months)', () => {
  const res = checkExpiry('income', '2026-06-01', FIXED_TODAY, 'scholarship');
  assert.equal(res.valid, true);
  assert.equal(res.expired, false);
  assert.equal(res.issue.code, 'VALID_DOCUMENT');
  assert.equal(res.issue.severity, 'ok');
});

test('21. runApplicationCheck reports missing required documents for scholarship', () => {
  const result = runApplicationCheck({
    appType: 'scholarship',
    today: FIXED_TODAY,
    documents: [
      {
        docType: 'aadhaar',
        userVerified: true,
        extractedFields: { fullName: 'Aarav Sharma', dob: '2001-03-05' },
      },
      {
        docType: 'marksheet10',
        userVerified: true,
        extractedFields: { fullName: 'Aarav Sharma', dob: '2001-03-05' },
      },
    ],
  });

  const missingCodes = result.issues.filter((i) => i.code === 'MISSING_REQUIRED_DOC');
  const missingDocs = missingCodes.flatMap((i) => i.docsInvolved);
  assert.deepEqual(missingDocs.sort(), ['income', 'photo', 'signature']);
  assert.equal(result.summary.readyToSubmit, false);
});

// --- Route ownership test ---

test('22. User A cannot check User B application (returns 404), while owner check returns 200', async (t) => {
  const userAId = new mongoose.Types.ObjectId();
  const userBId = new mongoose.Types.ObjectId();
  const appBId = new mongoose.Types.ObjectId();

  const tokenA = jwt.sign({ sub: userAId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });
  const tokenB = jwt.sign({ sub: userBId.toString() }, process.env.JWT_SECRET, { expiresIn: '1h' });

  const userA = new User({ _id: userAId, name: 'A', email: 'a@test.com', passwordHash: 'h' });
  const userB = new User({ _id: userBId, name: 'B', email: 'b@test.com', passwordHash: 'h' });
  const appB = new Application({
    _id: appBId,
    user: userBId,
    type: 'scholarship',
    title: 'B Scholarship',
    status: 'draft',
  });
  appB.save = async () => appB;

  t.mock.method(Report, 'findOne', () => ({
    sort: () => ({
      select: async () => null,
    }),
  }));
  t.mock.method(Report, 'create', async (payload) => new Report(payload));
  t.mock.method(Report, 'find', () => ({
    sort: () => ({
      skip: () => ({
        select: async () => [],
      }),
    }),
  }));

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

  t.mock.method(Document, 'find', async () => [
    {
      docType: 'aadhaar',
      userVerified: true,
      extractedFields: { fullName: 'B User', dob: '2001-03-05' },
    },
    {
      docType: 'marksheet10',
      userVerified: true,
      extractedFields: { fullName: 'B User', dob: '2001-03-05' },
    },
  ]);

  const server = app.listen(0);
  t.after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  const crossRes = await fetch(`${baseUrl}/api/applications/${appBId}/check`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenA}` },
  });
  assert.equal(crossRes.status, 404);

  const ownerRes = await fetch(`${baseUrl}/api/applications/${appBId}/check`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${tokenB}` },
  });
  assert.equal(ownerRes.status, 200);
  const body = await ownerRes.json();
  assert.equal(body.applicationId, appBId.toString());
  assert.ok(Array.isArray(body.issues));
  assert.equal(typeof body.summary.criticalCount, 'number');
});
