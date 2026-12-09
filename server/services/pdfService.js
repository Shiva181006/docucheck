const { PDFDocument, StandardFonts, degrees, rgb } = require('pdf-lib');
const { DOC_LABELS, getRuleTemplate } = require('../config/ruleTemplates');
const { maskAadhaarNumber } = require('../utils/aadhaarMask');
const AppError = require('../utils/AppError');

const NAME_ISSUE_CODES = new Set(['NAME_MISMATCH', 'NAME_PARTIAL']);
const AFFIDAVIT_WATERMARK = 'DRAFT - verify with a notary or lawyer before use';

/**
 * Ensures text uses WinAnsi-safe ASCII characters so pdf-lib standard fonts
 * never throw encoding errors on unexpected symbols.
 */
function toWinAnsiSafe(value) {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function wrapText(text, maxChars = 84) {
  const safe = toWinAnsiSafe(text);
  if (!safe) return [];
  const words = safe.split(' ');
  const lines = [];
  let current = '';

  for (const word of words) {
    if (!current) {
      current = word;
    } else if (current.length + 1 + word.length <= maxChars) {
      current += ` ${word}`;
    } else {
      lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function drawDraftWatermark(page, fontBold) {
  const { width, height } = page.getSize();
  page.drawText(AFFIDAVIT_WATERMARK, {
    x: 55,
    y: height * 0.32,
    size: 23,
    font: fontBold,
    color: rgb(0.86, 0.25, 0.25),
    opacity: 0.2,
    rotate: degrees(34),
  });
}

/**
 * Generates an English-only Name Discrepancy Affidavit Draft PDF in memory using pdf-lib.
 * - Requires a name issue (NAME_MISMATCH or NAME_PARTIAL) in the latest report.
 * - Uses only user-verified document fields.
 * - Never embeds full Aadhaar numbers (masked XXXX XXXX 1234 only).
 * - Stamped with a visible DRAFT watermark and state/authority disclaimer.
 */
async function generateAffidavitDraftPdf({ application, documents = [], report }) {
  const issues = report?.issues || [];
  const hasNameIssue = issues.some((issue) => NAME_ISSUE_CODES.has(issue.code));

  if (!hasNameIssue) {
    throw new AppError(
      'An affidavit draft is only generated when a name discrepancy issue exists in the latest report.',
      400
    );
  }

  const verifiedDocs = documents.filter((doc) => doc && doc.userVerified === true);

  const nameEntries = [];
  let fatherName = null;
  let dob = null;
  let address = null;
  let maskedAadhaar = null;

  for (const doc of verifiedDocs) {
    const fields = doc.extractedFields || {};
    const docLabel = DOC_LABELS[doc.docType] || doc.docType;

    if (fields.fullName) {
      nameEntries.push({
        docLabel,
        name: toWinAnsiSafe(fields.fullName),
      });
    }
    if (!fatherName && fields.fatherName) {
      fatherName = toWinAnsiSafe(fields.fatherName);
    }
    if (!dob && fields.dob) {
      dob = toWinAnsiSafe(fields.dob);
    }
    if (!address && fields.address) {
      address = toWinAnsiSafe(fields.address);
    }
    if (doc.docType === 'aadhaar' && fields.documentNumber) {
      maskedAadhaar = maskAadhaarNumber(fields.documentNumber);
    }
  }

  const primaryName = nameEntries[0]?.name || '[Applicant Full Name]';
  const distinctVariants = [];
  const seenLower = new Set();
  for (const entry of nameEntries) {
    const key = entry.name.toLowerCase();
    if (!seenLower.has(key)) {
      seenLower.add(key);
      distinctVariants.push(`${entry.name} (as in ${entry.docLabel})`);
    }
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]); // A4
  drawDraftWatermark(page, fontBold);

  let y = 790;
  const leftMargin = 50;

  const ensureSpace = (needed = 40) => {
    if (y - needed < 55) {
      page = pdfDoc.addPage([595.28, 841.89]);
      drawDraftWatermark(page, fontBold);
      y = 790;
    }
  };

  const writeLines = (lines, { font = fontRegular, size = 10.5, color = rgb(0.12, 0.14, 0.18), gap = 15 } = {}) => {
    for (const line of lines) {
      ensureSpace(gap + 4);
      page.drawText(line, { x: leftMargin, y, size, font, color });
      y -= gap;
    }
  };

  // Title
  page.drawText('AFFIDAVIT FOR NAME VARIATION / DISCREPANCY (DRAFT)', {
    x: leftMargin,
    y,
    size: 14,
    font: fontBold,
    color: rgb(0.08, 0.1, 0.16),
  });
  y -= 20;

  page.drawText(
    toWinAnsiSafe(`Application: ${application?.title || 'Application'} (${application?.type || ''})`),
    { x: leftMargin, y, size: 10, font: fontRegular, color: rgb(0.35, 0.38, 0.45) }
  );
  y -= 22;

  // Disclaimer box
  page.drawRectangle({
    x: leftMargin,
    y: y - 44,
    width: 495,
    height: 52,
    borderColor: rgb(0.85, 0.35, 0.2),
    borderWidth: 1,
    color: rgb(1, 0.96, 0.94),
  });
  const disclaimerLines = wrapText(
    'IMPORTANT DRAFT NOTICE: This document is a preliminary draft generated by DocuCheck for reference only. Affidavit format, non-judicial stamp paper value, and exact wording vary by Indian state, court, and issuing authority. Verify with a licensed notary or lawyer before execution.',
    84
  );
  let boxY = y - 8;
  for (const line of disclaimerLines) {
    page.drawText(line, { x: leftMargin + 8, y: boxY, size: 8.5, font: fontBold, color: rgb(0.65, 0.18, 0.1) });
    boxY -= 12;
  }
  y -= 66;

  // Affidavit Body
  const introParagraph = `I, ${primaryName}, son/daughter of ${fatherName || '[Father/Guardian Name]'}, aged about [Age] years, residing at ${address || '[Full Residential Address]'}, do hereby solemnly affirm and declare on oath as under:`;
  writeLines(wrapText(introParagraph, 84));
  y -= 8;

  const clause1 = `1. That I am a citizen of India and an applicant for "${toWinAnsiSafe(application?.title || 'Government Application')}".`;
  writeLines(wrapText(clause1, 84));
  y -= 6;

  const clause2 =
    distinctVariants.length > 0
      ? `2. That my name appears with variations across my official documents as: ${distinctVariants.join('; ')}.`
      : '2. That my name appears with minor spelling/formatting variations across my submitted documents.';
  writeLines(wrapText(clause2, 84));
  y -= 6;

  const clause3 = `3. That all the aforementioned names refer to one and the same person, namely myself (${primaryName}), born on ${dob || '[Date of Birth]'}${maskedAadhaar ? `, holding Aadhaar ending with ${maskedAadhaar}` : ''}.`;
  writeLines(wrapText(clause3, 84));
  y -= 6;

  const clause4 =
    '4. That this affidavit is executed to clarify the above name variation for document verification and record purposes before the concerned authority.';
  writeLines(wrapText(clause4, 84));
  y -= 18;

  ensureSpace(120);
  page.drawText('DEPONENT', { x: 430, y, size: 10.5, font: fontBold, color: rgb(0.1, 0.1, 0.15) });
  y -= 28;

  page.drawText('VERIFICATION:', { x: leftMargin, y, size: 10.5, font: fontBold, color: rgb(0.1, 0.1, 0.15) });
  y -= 16;
  writeLines(
    wrapText(
      'Verified at [Place] on this [Day] day of [Month, Year] that the contents of paragraphs 1 to 4 above are true and correct to the best of my knowledge and belief, and nothing material has been concealed therefrom.',
      84
    )
  );
  y -= 26;

  ensureSpace(45);
  page.drawText('Place: [City / District]', { x: leftMargin, y, size: 10, font: fontRegular, color: rgb(0.2, 0.2, 0.25) });
  page.drawText('DEPONENT', { x: 430, y, size: 10.5, font: fontBold, color: rgb(0.1, 0.1, 0.15) });
  y -= 15;
  page.drawText('Date: [DD/MM/YYYY]', { x: leftMargin, y, size: 10, font: fontRegular, color: rgb(0.2, 0.2, 0.25) });

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

/**
 * Generates a downloadable Submission Checklist PDF from the latest Report.
 * Lists: documents ready, documents with issues, documents missing, and next steps.
 */
async function generateChecklistPdf({ application, documents = [], report }) {
  const template = getRuleTemplate(application?.type || 'scholarship');
  const docByType = new Map(documents.map((d) => [d.docType, d]));
  const issues = report?.issues || [];

  const missingSet = new Set();
  const issueDocsMap = new Map();

  for (const issue of issues) {
    if (issue.code === 'MISSING_REQUIRED_DOC') {
      for (const dt of issue.docsInvolved || []) missingSet.add(dt);
    } else if (issue.severity === 'critical' || issue.severity === 'warning') {
      for (const dt of issue.docsInvolved || []) {
        if (!issueDocsMap.has(dt)) issueDocsMap.set(dt, []);
        issueDocsMap.get(dt).push(`${issue.code}: ${issue.details}`);
      }
    }
  }

  const readyDocs = [];
  const docsWithIssues = [];
  const missingDocs = [];

  const allTrackedTypes = Array.from(
    new Set([...template.requiredDocs, ...documents.map((d) => d.docType)])
  );

  for (const docType of allTrackedTypes) {
    const label = DOC_LABELS[docType] || docType;
    const doc = docByType.get(docType);

    if (!doc || missingSet.has(docType)) {
      missingDocs.push(label);
      continue;
    }

    const docIssues = issueDocsMap.get(docType) || [];
    const isTextDoc = docType !== 'photo' && docType !== 'signature';

    if (docIssues.length > 0) {
      docsWithIssues.push({ label, reasons: docIssues });
    } else if (isTextDoc && doc.userVerified !== true) {
      docsWithIssues.push({
        label,
        reasons: ['Uploaded, but extracted fields have not been confirmed yet.'],
      });
    } else {
      readyDocs.push(label);
    }
  }

  const pdfDoc = await PDFDocument.create();
  const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
  const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);

  let page = pdfDoc.addPage([595.28, 841.89]);
  let y = 795;
  const leftMargin = 50;

  const ensureSpace = (needed = 35) => {
    if (y - needed < 55) {
      page = pdfDoc.addPage([595.28, 841.89]);
      y = 795;
    }
  };

  const drawHeading = (text, color = rgb(0.1, 0.14, 0.25)) => {
    ensureSpace(28);
    page.drawText(toWinAnsiSafe(text), {
      x: leftMargin,
      y,
      size: 12,
      font: fontBold,
      color,
    });
    y -= 18;
  };

  const drawWrapped = (text, { indent = 0, size = 10, color = rgb(0.18, 0.2, 0.25) } = {}) => {
    const lines = wrapText(text, 82 - Math.floor(indent / 6));
    for (const line of lines) {
      ensureSpace(16);
      page.drawText(line, { x: leftMargin + indent, y, size, font: fontRegular, color });
      y -= 14;
    }
  };

  // Header
  page.drawText('DOCUCHECK - PRE-SUBMISSION CHECKLIST', {
    x: leftMargin,
    y,
    size: 15,
    font: fontBold,
    color: rgb(0.24, 0.22, 0.72),
  });
  y -= 20;

  drawWrapped(
    `Application: ${application?.title || 'Application'} (${template.label}) | Readiness Score: ${report?.readinessScore ?? 0}/100`
  );
  drawWrapped(
    `Report Generated: ${report?.generatedAt ? new Date(report.generatedAt).toISOString().slice(0, 10) : 'N/A'}`
  );
  y -= 12;

  // 1. Documents Ready
  drawHeading(`1. Documents Ready (${readyDocs.length})`, rgb(0.06, 0.5, 0.3));
  if (readyDocs.length === 0) {
    drawWrapped('None yet.', { indent: 12 });
  } else {
    for (const label of readyDocs) {
      drawWrapped(`[READY] ${label}`, { indent: 12 });
    }
  }
  y -= 10;

  // 2. Documents With Issues
  drawHeading(`2. Documents With Issues (${docsWithIssues.length})`, rgb(0.75, 0.45, 0.05));
  if (docsWithIssues.length === 0) {
    drawWrapped('No issues flagged on uploaded documents.', { indent: 12 });
  } else {
    for (const item of docsWithIssues) {
      drawWrapped(`[ACTION] ${item.label}`, { indent: 12 });
      for (const reason of item.reasons) {
        drawWrapped(`- ${reason}`, { indent: 24, size: 9.5 });
      }
    }
  }
  y -= 10;

  // 3. Documents Missing
  drawHeading(`3. Missing Required Documents (${missingDocs.length})`, rgb(0.75, 0.15, 0.15));
  if (missingDocs.length === 0) {
    drawWrapped('All required documents for this profile are uploaded.', { indent: 12 });
  } else {
    for (const label of missingDocs) {
      drawWrapped(`[MISSING] ${label}`, { indent: 12 });
    }
  }
  y -= 10;

  // 4. Next Steps
  drawHeading('4. Recommended Next Steps');
  const nextSteps = [];
  if (missingDocs.length > 0) {
    nextSteps.push(`Upload missing required document(s): ${missingDocs.join(', ')}.`);
  }
  if (docsWithIssues.length > 0) {
    nextSteps.push('Resolve flagged mismatches, expiry issues, or unconfirmed extractions above.');
  }
  if (issues.some((i) => NAME_ISSUE_CODES.has(i.code))) {
    nextSteps.push(
      'Review the generated Name Discrepancy Affidavit draft with a notary or lawyer if portal rules allow affidavits.'
    );
  }
  nextSteps.push('Use Photo & Signature tools to verify pixel dimensions and KB size before portal upload.');
  nextSteps.push('Re-run the verification check until Readiness Score reaches 100/100.');
  nextSteps.push(
    'Note: Portal rules and formats vary by authority—always confirm final requirements with the target portal.'
  );

  nextSteps.forEach((step, idx) => {
    drawWrapped(`${idx + 1}. ${step}`, { indent: 12 });
  });

  const bytes = await pdfDoc.save();
  return Buffer.from(bytes);
}

module.exports = {
  AFFIDAVIT_WATERMARK,
  generateAffidavitDraftPdf,
  generateChecklistPdf,
};
