const bcrypt = require('bcrypt');
const mongoose = require('mongoose');
const sharp = require('sharp');
const env = require('../config/env');
const connectDB = require('../config/db');
const User = require('../models/User');
const Application = require('../models/Application');
const Document = require('../models/Document');
const Report = require('../models/Report');
const { encryptBuffer } = require('../utils/crypto');
const { writeEncryptedFile, deleteEncryptedFile } = require('../utils/storage');
const { runApplicationCheck } = require('../services/compareService');

const DEMO_EMAIL = 'demo@docucheck.example';
const DEMO_PASSWORD = 'DemoPass123!';
const DEMO_APP_TITLE = '[DEMO] State Scholarship Sample (Fake Data)';

async function renderFakeCardPng({ title, subtitle, lines, width = 640, height = 380, bg = '#f8fafc' }) {
  const lineTags = lines
    .map(
      (line, idx) =>
        `<text x="36" y="${140 + idx * 34}" font-family="Arial, sans-serif" font-size="20" fill="#1e293b">${line}</text>`
    )
    .join('\n');

  const svg = `
    <svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
      <rect width="100%" height="100%" fill="${bg}" stroke="#4f46e5" stroke-width="6" />
      <rect x="0" y="0" width="100%" height="76" fill="#4f46e5" />
      <text x="36" y="38" font-family="Arial, sans-serif" font-size="22" font-weight="bold" fill="#ffffff">${title}</text>
      <text x="36" y="62" font-family="Arial, sans-serif" font-size="14" fill="#e0e7ff">${subtitle}</text>
      ${lineTags}
      <text x="36" y="${height - 24}" font-family="Arial, sans-serif" font-size="14" font-weight="bold" fill="#dc2626">DEMO / FAKE DOCUMENT FOR TESTING ONLY</text>
    </svg>
  `;

  return sharp(Buffer.from(svg)).png().toBuffer();
}

async function seed() {
  await connectDB(env.MONGO_URI);

  let demoUser = await User.findOne({ email: DEMO_EMAIL });
  if (!demoUser) {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    demoUser = await User.create({
      name: 'Demo Applicant (Fake Data)',
      email: DEMO_EMAIL,
      passwordHash,
    });
  }

  // Clean up any previous demo applications for idempotency
  const existingApps = await Application.find({ user: demoUser._id, title: DEMO_APP_TITLE });
  for (const oldApp of existingApps) {
    const oldDocs = await Document.find({ application: oldApp._id }).select('storedFileName');
    await Promise.all(oldDocs.map((d) => deleteEncryptedFile(d.storedFileName)));
    await Document.deleteMany({ application: oldApp._id });
    await Report.deleteMany({ application: oldApp._id });
    await Application.deleteOne({ _id: oldApp._id });
  }

  const demoApp = await Application.create({
    user: demoUser._id,
    type: 'scholarship',
    title: DEMO_APP_TITLE,
    status: 'checked',
  });

  const fakeDocsSpec = [
    {
      docType: 'aadhaar',
      buffer: await renderFakeCardPng({
        title: 'FAKE AADHAAR CARD (DEMO)',
        subtitle: 'Generated Sample - Not a Real ID',
        lines: [
          'Name: Aarav Sharma',
          'DOB: 05/03/2001',
          'Father: Rajesh Sharma',
          'Aadhaar: XXXX XXXX 1234',
        ],
      }),
      userVerified: true,
      confidence: 0.96,
      extractedFields: {
        fullName: 'Aarav Sharma',
        dob: '2001-03-05',
        fatherName: 'Rajesh Sharma',
        motherName: null,
        documentNumber: 'XXXX XXXX 1234',
        issueDate: null,
        address: '101 Demo Lane, Sample Nagar, Jaipur',
        issuingAuthority: 'UIDAI (DEMO)',
      },
    },
    {
      docType: 'marksheet10',
      buffer: await renderFakeCardPng({
        title: 'FAKE 10TH MARKSHEET (DEMO)',
        subtitle: 'Generated Sample - Not a Real Certificate',
        lines: [
          'Candidate: Aarav K Sharma',
          'DOB: 5 March 2001',
          'Father: Rajesh Sharma',
          'Mother: Sunita Sharma',
        ],
      }),
      userVerified: true,
      confidence: 0.94,
      extractedFields: {
        fullName: 'Aarav K Sharma',
        dob: '5 March 2001',
        fatherName: 'Rajesh Sharma',
        motherName: 'Sunita Sharma',
        documentNumber: 'DEMO-ROLL-1001',
        issueDate: '2017-05-28',
        address: null,
        issuingAuthority: 'DEMO BOARD',
      },
    },
    {
      docType: 'income',
      buffer: await renderFakeCardPng({
        title: 'FAKE INCOME CERTIFICATE (DEMO)',
        subtitle: 'Generated Sample - Expired Date Intentionally Used',
        lines: [
          'Applicant: Aarav Sharma',
          'Father: Rajesh Sharma',
          'Issue Date: 2024-01-15 (Expired Demo)',
          'Cert No: DEMO-INC-2024',
        ],
      }),
      userVerified: true,
      confidence: 0.91,
      extractedFields: {
        fullName: 'Aarav Sharma',
        dob: null,
        fatherName: 'Rajesh Sharma',
        motherName: null,
        documentNumber: 'DEMO-INC-2024',
        issueDate: '2024-01-15',
        address: '101 Demo Lane, Sample Nagar, Jaipur',
        issuingAuthority: 'Tehsildar (DEMO)',
      },
    },
    {
      docType: 'photo',
      buffer: await renderFakeCardPng({
        title: 'FAKE PHOTO',
        subtitle: '400x460 PNG (Needs Resize)',
        lines: ['Demo Portrait Placeholder'],
        width: 400,
        height: 460,
        bg: '#eef2ff',
      }),
      userVerified: false,
      confidence: null,
      extractedFields: {},
    },
    {
      docType: 'signature',
      buffer: await renderFakeCardPng({
        title: 'FAKE SIGNATURE',
        subtitle: '280x120 PNG (Needs Resize)',
        lines: ['Aarav Sharma (Demo Sign)'],
        width: 280,
        height: 120,
        bg: '#ffffff',
      }),
      userVerified: false,
      confidence: null,
      extractedFields: {},
    },
  ];

  const createdDocs = [];
  for (const item of fakeDocsSpec) {
    const { encrypted, iv, authTag } = encryptBuffer(item.buffer);
    const storedFileName = await writeEncryptedFile(encrypted);
    const doc = await Document.create({
      application: demoApp._id,
      user: demoUser._id,
      docType: item.docType,
      storedFileName,
      iv,
      authTag,
      originalMime: 'image/png',
      sizeBytes: item.buffer.length,
      extractedFields: item.extractedFields,
      confidence: item.confidence,
      userVerified: item.userVerified,
    });
    createdDocs.push(doc);
  }

  const checkResult = runApplicationCheck({
    appType: demoApp.type,
    documents: createdDocs,
    today: new Date(),
  });

  await Report.create({
    application: demoApp._id,
    user: demoUser._id,
    issues: checkResult.issues,
    readinessScore: checkResult.readinessScore,
    summary: {
      critical: checkResult.summary.criticalCount,
      warning: checkResult.summary.warningCount,
      ok: checkResult.summary.okCount,
      skippedUnverified: checkResult.summary.skippedUnverifiedCount,
    },
  });

  console.log('Demo workspace seeded successfully (FAKE test documents only).');
  console.log(`Demo credentials -> Email: ${DEMO_EMAIL} | Password: ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(`Seed failed: ${err.message}`);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
