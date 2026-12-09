const dayjs = require('dayjs');
const customParseFormat = require('dayjs/plugin/customParseFormat');
const {
  DOC_LABELS,
  READINESS_WEIGHTS,
  getRuleTemplate,
  getSeverity,
} = require('../config/ruleTemplates');

dayjs.extend(customParseFormat);

const NAME_TITLES = new Set([
  'mr',
  'mrs',
  'ms',
  'miss',
  'dr',
  'shri',
  'smt',
  'shree',
  'kumari',
  'late',
  'mohd',
]);

const DATE_FORMATS = [
  'DD/MM/YYYY',
  'D/M/YYYY',
  'DD/M/YYYY',
  'D/MM/YYYY',
  'DD-MM-YYYY',
  'D-M-YYYY',
  'DD-M-YYYY',
  'D-MM-YYYY',
  'DD.MM.YYYY',
  'D.M.YYYY',
  'DD.M.YYYY',
  'D.MM.YYYY',
  'YYYY-MM-DD',
  'YYYY/MM/DD',
  'D MMMM YYYY',
  'DD MMMM YYYY',
  'D MMM YYYY',
  'DD MMM YYYY',
  'MMMM D, YYYY',
  'MMM D, YYYY',
  'MMMM D YYYY',
  'MMM D YYYY',
  'D-MMM-YYYY',
  'DD-MMM-YYYY',
];

const NON_TEXT_DOC_TYPES = new Set(['photo', 'signature']);

const FIELD_COMPARISON_CONFIG = [
  { key: 'fullName', label: 'Full Name', kind: 'name' },
  { key: 'dob', label: 'Date of Birth', kind: 'date' },
  { key: 'fatherName', label: "Father's Name", kind: 'name' },
  { key: 'motherName', label: "Mother's Name", kind: 'name' },
];

/**
 * Normalizes a person's name:
 * lowercases, strips punctuation and common Indian/English titles (Mr, Mrs, Shri, Smt, etc.),
 * collapses whitespace, and returns an array of clean tokens.
 */
function normalizeName(name) {
  if (typeof name !== 'string') {
    return [];
  }

  const cleaned = name
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .trim();

  if (!cleaned) {
    return [];
  }

  return cleaned
    .split(/\s+/)
    .filter((token) => token && !NAME_TITLES.has(token));
}

/**
 * Computes standard Levenshtein edit distance between two strings.
 */
function levenshteinDistance(a, b) {
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(0));

  for (let i = 0; i <= m; i += 1) dp[i][0] = i;
  for (let j = 0; j <= n; j += 1) dp[0][j] = j;

  for (let i = 1; i <= m; i += 1) {
    for (let j = 1; j <= n; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }

  return dp[m][n];
}

/**
 * Evaluates whether two normalized name tokens match exactly, via initial,
 * or within a length-calibrated Levenshtein typo threshold.
 */
function matchTokenPair(t1, t2) {
  if (t1 === t2) {
    return { matched: true, kind: 'exact', sim: 1 };
  }

  // Initial vs full name (e.g. "k" vs "kumar")
  if (
    (t1.length === 1 && t2.startsWith(t1)) ||
    (t2.length === 1 && t1.startsWith(t2))
  ) {
    return { matched: true, kind: 'initial', sim: 0.85 };
  }

  // Small spelling difference: require >= 4 chars for 1 typo, >= 8 chars for 2 typos
  const maxLen = Math.max(t1.length, t2.length);
  const threshold = maxLen >= 8 ? 2 : maxLen >= 4 ? 1 : 0;
  if (threshold > 0) {
    const dist = levenshteinDistance(t1, t2);
    if (dist <= threshold) {
      return {
        matched: true,
        kind: 'typo',
        sim: Math.max(0.7, 1 - dist / maxLen),
      };
    }
  }

  return { matched: false, kind: 'none', sim: 0 };
}

/**
 * Compares two names deterministically and classifies the comparison as
 * 'exact', 'partial', or 'mismatch' with a similarity score (0..1) and reason.
 */
function compareNames(a, b) {
  const tokensA = normalizeName(a);
  const tokensB = normalizeName(b);

  if (tokensA.length === 0 || tokensB.length === 0) {
    return {
      result: 'mismatch',
      score: 0,
      reason: 'One or both names are empty after normalization',
    };
  }

  if (tokensA.join(' ') === tokensB.join(' ')) {
    return {
      result: 'exact',
      score: 1,
      reason: 'Exact match after normalization',
    };
  }

  // Spacing differences (e.g. "Mohan Lal" vs "Mohanlal")
  if (tokensA.join('') === tokensB.join('')) {
    return {
      result: 'partial',
      score: 0.95,
      reason: 'Name parts match except for spacing differences',
    };
  }

  // Token order swap with identical tokens (e.g. "Sharma Aarav" vs "Aarav Sharma")
  if ([...tokensA].sort().join(' ') === [...tokensB].sort().join(' ')) {
    return {
      result: 'partial',
      score: 0.92,
      reason: 'Same name parts appear in a different order',
    };
  }

  const shorter = tokensA.length <= tokensB.length ? tokensA : tokensB;
  const longer = tokensA.length <= tokensB.length ? tokensB : tokensA;

  // Avoid matching a solitary initial (e.g. "A") against a full multi-word name
  if (shorter.length === 1 && shorter[0].length === 1 && longer.length > 1) {
    return {
      result: 'mismatch',
      score: 0.2,
      reason: 'Single initial is insufficient to match a multi-part name',
    };
  }

  // Greedy alignment: every token in the shorter name must match a distinct token in the longer name
  const usedIndices = new Set();
  const matchKinds = [];
  let simSum = 0;

  for (const token of shorter) {
    let bestIdx = -1;
    let bestMatch = null;

    for (let j = 0; j < longer.length; j += 1) {
      if (usedIndices.has(j)) continue;
      const candidate = matchTokenPair(token, longer[j]);
      if (candidate.matched && (!bestMatch || candidate.sim > bestMatch.sim)) {
        bestMatch = candidate;
        bestIdx = j;
      }
    }

    if (bestIdx === -1) {
      return {
        result: 'mismatch',
        score: Number((simSum / Math.max(longer.length, 1)).toFixed(2)),
        reason: 'Names do not match across documents',
      };
    }

    usedIndices.add(bestIdx);
    matchKinds.push(bestMatch.kind);
    simSum += bestMatch.sim;
  }

  const avgSim = simSum / shorter.length;
  const lengthRatio = shorter.length / longer.length;
  const score = Number((avgSim * (0.85 + 0.15 * lengthRatio)).toFixed(2));

  const reasons = [];
  if (shorter.length < longer.length) reasons.push('missing middle or surname part');
  if (matchKinds.includes('initial')) reasons.push('initial vs full name');
  if (matchKinds.includes('typo')) reasons.push('minor spelling difference');
  if (reasons.length === 0) reasons.push('token order or formatting difference');

  return {
    result: 'partial',
    score,
    reason: `Partial match (${reasons.join(', ')})`,
  };
}

/**
 * Parses common Indian document date formats strictly with dayjs.
 * Returns canonical 'YYYY-MM-DD' string, or null if invalid.
 */
function normalizeDate(str) {
  if (str instanceof Date) {
    const d = dayjs(str);
    return d.isValid() ? d.format('YYYY-MM-DD') : null;
  }

  if (typeof str !== 'string') {
    return null;
  }

  const trimmed = str.trim().replace(/\s+/g, ' ');
  if (!trimmed) {
    return null;
  }

  // Strip ordinal suffixes (e.g. "5th March 2001" -> "5 March 2001") and title-case month words
  const normalizedInput = trimmed
    .replace(/\b(\d{1,2})(st|nd|rd|th)\b/gi, '$1')
    .replace(/\b([a-zA-Z]+)\b/g, (word) => word[0].toUpperCase() + word.slice(1).toLowerCase());

  for (const format of DATE_FORMATS) {
    const parsed = dayjs(normalizedInput, format, true);
    if (parsed.isValid()) {
      return parsed.format('YYYY-MM-DD');
    }
  }

  return null;
}

/**
 * Compares two dates deterministically after strict normalization.
 * Detects exact match, day/month swap (DD/MM vs MM/DD), different year, or mismatch.
 */
function compareDates(a, b) {
  const normA = normalizeDate(a);
  const normB = normalizeDate(b);

  if (!normA || !normB) {
    return {
      result: 'mismatch',
      reason: 'One or both dates are missing or invalid',
    };
  }

  if (normA === normB) {
    return {
      result: 'exact',
      reason: 'Dates match exactly',
    };
  }

  const dateA = dayjs(normA, 'YYYY-MM-DD', true);
  const dateB = dayjs(normB, 'YYYY-MM-DD', true);

  const yearA = dateA.year();
  const monthA = dateA.month() + 1;
  const dayA = dateA.date();

  const yearB = dateB.year();
  const monthB = dateB.month() + 1;
  const dayB = dateB.date();

  if (yearA === yearB && monthA === dayB && dayA === monthB && monthA !== dayA) {
    return {
      result: 'day_month_swap',
      reason: `Day and month appear swapped (${normA} vs ${normB})`,
    };
  }

  if (yearA !== yearB) {
    return {
      result: 'different_year',
      reason: `Year differs across documents (${yearA} vs ${yearB})`,
    };
  }

  return {
    result: 'mismatch',
    reason: `Dates do not match (${normA} vs ${normB})`,
  };
}

/**
 * Evaluates document expiry rules from ruleTemplates against a caller-supplied today date.
 */
function checkExpiry(docType, issueDate, today = new Date(), appType = 'scholarship') {
  const template = getRuleTemplate(appType);
  const rule = template.validityRules?.[docType];
  const docLabel = DOC_LABELS[docType] || docType;

  if (!rule || rule.maxAgeMonths == null) {
    return {
      valid: true,
      expired: false,
      expiryDate: null,
      issue: null,
    };
  }

  const normToday = normalizeDate(today);
  const parsedToday = dayjs(normToday, 'YYYY-MM-DD', true);
  if (!parsedToday.isValid()) {
    throw new Error('Invalid reference date passed to checkExpiry');
  }

  const normIssue = normalizeDate(issueDate);
  if (!normIssue) {
    return {
      valid: false,
      expired: false,
      expiryDate: null,
      issue: {
        field: 'issueDate',
        docsInvolved: [docType],
        severity: getSeverity('INVALID_ISSUE_DATE'),
        code: 'INVALID_ISSUE_DATE',
        details: `${docLabel} is missing a valid issue date to verify its ${rule.maxAgeMonths}-month validity.`,
      },
    };
  }

  const parsedIssue = dayjs(normIssue, 'YYYY-MM-DD', true);
  if (parsedIssue.isAfter(parsedToday, 'day')) {
    return {
      valid: false,
      expired: false,
      expiryDate: null,
      issue: {
        field: 'issueDate',
        docsInvolved: [docType],
        severity: getSeverity('INVALID_ISSUE_DATE'),
        code: 'INVALID_ISSUE_DATE',
        details: `${docLabel} has an issue date (${normIssue}) in the future.`,
      },
    };
  }

  const expiryDate = parsedIssue.add(rule.maxAgeMonths, 'month');
  const isExpired = parsedToday.isAfter(expiryDate, 'day');

  if (isExpired) {
    return {
      valid: false,
      expired: true,
      expiryDate: expiryDate.format('YYYY-MM-DD'),
      issue: {
        field: 'issueDate',
        docsInvolved: [docType],
        severity: getSeverity('DOC_EXPIRED'),
        code: 'DOC_EXPIRED',
        details: `${docLabel} issued on ${normIssue} expired on ${expiryDate.format('YYYY-MM-DD')} (valid for ${rule.maxAgeMonths} months).`,
      },
    };
  }

  return {
    valid: true,
    expired: false,
    expiryDate: expiryDate.format('YYYY-MM-DD'),
    issue: {
      field: 'issueDate',
      docsInvolved: [docType],
      severity: getSeverity('VALID_DOCUMENT'),
      code: 'VALID_DOCUMENT',
      details: `${docLabel} issued on ${normIssue} is valid until ${expiryDate.format('YYYY-MM-DD')}.`,
    },
  };
}

function getNonEmptyField(doc, fieldKey) {
  const val = doc?.extractedFields?.[fieldKey];
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed === '' ? null : trimmed;
}

/**
 * Cross-checks verified documents only across fullName, dob, fatherName, and motherName.
 * - Null/missing fields are skipped rather than treated as mismatches.
 * - Unverified documents (userVerified !== true) are ignored and counted in skippedCount.
 * - Full Aadhaar numbers are never compared or emitted in issue details.
 */
function crossCheck(documents = []) {
  const verifiedDocs = [];
  let skippedCount = 0;

  for (const doc of documents) {
    if (!doc) continue;
    if (doc.userVerified === true) {
      verifiedDocs.push(doc);
    } else if (!NON_TEXT_DOC_TYPES.has(doc.docType)) {
      skippedCount += 1;
    }
  }

  const issues = [];

  if (skippedCount > 0) {
    issues.push({
      field: 'verification',
      docsInvolved: documents
        .filter((d) => d && d.userVerified !== true && !NON_TEXT_DOC_TYPES.has(d.docType))
        .map((d) => d.docType),
      severity: getSeverity('UNVERIFIED_DOCS_SKIPPED'),
      code: 'UNVERIFIED_DOCS_SKIPPED',
      details: `${skippedCount} uploaded document(s) were skipped because their extracted fields have not been confirmed yet.`,
    });
  }

  for (const fieldCfg of FIELD_COMPARISON_CONFIG) {
    const entries = verifiedDocs
      .map((doc) => ({
        docType: doc.docType,
        value: getNonEmptyField(doc, fieldCfg.key),
      }))
      .filter((entry) => entry.value !== null);

    // Need at least 2 verified documents containing this field to cross-compare
    if (entries.length < 2) {
      continue;
    }

    let fieldHasConflict = false;

    for (let i = 0; i < entries.length; i += 1) {
      for (let j = i + 1; j < entries.length; j += 1) {
        const left = entries[i];
        const right = entries[j];
        const leftLabel = DOC_LABELS[left.docType] || left.docType;
        const rightLabel = DOC_LABELS[right.docType] || right.docType;

        if (fieldCfg.kind === 'name') {
          const cmp = compareNames(left.value, right.value);
          if (cmp.result === 'partial') {
            fieldHasConflict = true;
            issues.push({
              field: fieldCfg.key,
              docsInvolved: [left.docType, right.docType],
              severity: getSeverity('NAME_PARTIAL'),
              code: 'NAME_PARTIAL',
              details: `${fieldCfg.label} partial match between ${leftLabel} ("${left.value}") and ${rightLabel} ("${right.value}"): ${cmp.reason}.`,
            });
          } else if (cmp.result === 'mismatch') {
            fieldHasConflict = true;
            issues.push({
              field: fieldCfg.key,
              docsInvolved: [left.docType, right.docType],
              severity: getSeverity('NAME_MISMATCH'),
              code: 'NAME_MISMATCH',
              details: `${fieldCfg.label} mismatch between ${leftLabel} ("${left.value}") and ${rightLabel} ("${right.value}").`,
            });
          }
        } else if (fieldCfg.kind === 'date') {
          const cmp = compareDates(left.value, right.value);
          if (cmp.result !== 'exact') {
            fieldHasConflict = true;
            const code =
              cmp.result === 'day_month_swap'
                ? 'DOB_DAY_MONTH_SWAP'
                : cmp.result === 'different_year'
                  ? 'DOB_DIFFERENT_YEAR'
                  : 'DOB_MISMATCH';

            issues.push({
              field: fieldCfg.key,
              docsInvolved: [left.docType, right.docType],
              severity: getSeverity(code),
              code,
              details: `${fieldCfg.label} issue between ${leftLabel} ("${left.value}") and ${rightLabel} ("${right.value}"): ${cmp.reason}.`,
            });
          }
        }
      }
    }

    if (!fieldHasConflict) {
      issues.push({
        field: fieldCfg.key,
        docsInvolved: entries.map((e) => e.docType),
        severity: getSeverity('EXACT_MATCH'),
        code: 'EXACT_MATCH',
        details: `${fieldCfg.label} matches across all ${entries.length} verified documents.`,
      });
    }
  }

  return {
    issues,
    verifiedCount: verifiedDocs.length,
    skippedCount,
  };
}

/**
 * Computes a deterministic 0-100 readiness score from config-driven severity weights.
 */
function calculateReadinessScore(issues = []) {
  let score = 100;
  for (const issue of issues) {
    if (!issue) continue;
    const penalty = READINESS_WEIGHTS[issue.severity] ?? 0;
    score -= penalty;
  }
  return Math.max(0, Math.min(100, score));
}

/**
 * Runs the full deterministic application check:
 * 1. Missing required documents check (from ruleTemplates)
 * 2. Cross-document consistency check on verified documents
 * 3. Validity / expiry checks on verified documents
 * Returns issues + readiness summary.
 */
function runApplicationCheck({ appType = 'scholarship', documents = [], today = new Date() }) {
  const template = getRuleTemplate(appType);
  const uploadedTypes = new Set(documents.map((doc) => doc.docType));
  const issues = [];

  // 1. Missing required documents
  for (const requiredType of template.requiredDocs) {
    if (!uploadedTypes.has(requiredType)) {
      const label = DOC_LABELS[requiredType] || requiredType;
      issues.push({
        field: 'documents',
        docsInvolved: [requiredType],
        severity: getSeverity('MISSING_REQUIRED_DOC'),
        code: 'MISSING_REQUIRED_DOC',
        details: `Required document missing: ${label}.`,
      });
    }
  }

  // 2. Cross-document field comparisons (verified documents only)
  const crossResult = crossCheck(documents);
  issues.push(...crossResult.issues);

  // 3. Validity / expiry checks on verified documents
  for (const doc of documents) {
    if (!doc || doc.userVerified !== true) continue;
    const expiryResult = checkExpiry(doc.docType, doc.extractedFields?.issueDate, today, appType);
    if (expiryResult.issue) {
      issues.push(expiryResult.issue);
    }
  }

  const criticalCount = issues.filter((i) => i.severity === 'critical').length;
  const warningCount = issues.filter((i) => i.severity === 'warning').length;
  const okCount = issues.filter((i) => i.severity === 'ok').length;
  const readinessScore = calculateReadinessScore(issues);

  return {
    appType,
    issues,
    readinessScore,
    summary: {
      totalIssues: issues.length,
      criticalCount,
      warningCount,
      okCount,
      verifiedCount: crossResult.verifiedCount,
      skippedUnverifiedCount: crossResult.skippedCount,
      readyToSubmit: criticalCount === 0 && crossResult.skippedCount === 0,
    },
  };
}

module.exports = {
  normalizeName,
  compareNames,
  normalizeDate,
  compareDates,
  checkExpiry,
  crossCheck,
  calculateReadinessScore,
  runApplicationCheck,
  levenshteinDistance,
};
