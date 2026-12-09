/**
 * Central rule templates and severity mappings for deterministic application checks.
 * Keeping rules and severity weights in config makes it straightforward to add or tune
 * requirements for scholarship, passport, kyc, and exam portals without touching logic.
 */

const SEVERITY_MAP = {
  EXACT_MATCH: 'ok',
  VALID_DOCUMENT: 'ok',
  NAME_PARTIAL: 'warning',
  NAME_MISMATCH: 'critical',
  DOB_DAY_MONTH_SWAP: 'critical',
  DOB_DIFFERENT_YEAR: 'critical',
  DOB_MISMATCH: 'critical',
  MISSING_REQUIRED_DOC: 'critical',
  DOC_EXPIRED: 'critical',
  INVALID_ISSUE_DATE: 'warning',
  UNVERIFIED_DOCS_SKIPPED: 'warning',
};

// Points deducted from 100 per issue by severity
const READINESS_WEIGHTS = {
  critical: 25,
  warning: 10,
  ok: 0,
};

const DOC_LABELS = {
  aadhaar: 'Aadhaar Card',
  marksheet10: '10th Marksheet',
  marksheet12: '12th Marksheet',
  income: 'Income Certificate',
  caste: 'Caste Certificate',
  photo: 'Passport Photo',
  signature: 'Signature',
};

const RULE_TEMPLATES = {
  scholarship: {
    label: 'Scholarship Application',
    requiredDocs: ['aadhaar', 'marksheet10', 'income', 'photo', 'signature'],
    optionalDocs: ['marksheet12', 'caste'],
    validityRules: {
      income: {
        maxAgeMonths: 12,
        description: 'Income certificate must be issued within the last 12 months.',
      },
      caste: {
        maxAgeMonths: null,
        description: 'Caste certificate has no fixed expiry unless state-specific.',
      },
    },
  },
  passport: {
    label: 'Passport Application',
    requiredDocs: ['aadhaar', 'marksheet10', 'photo', 'signature'],
    optionalDocs: ['marksheet12'],
    validityRules: {},
  },
  kyc: {
    label: 'KYC Verification',
    requiredDocs: ['aadhaar', 'photo', 'signature'],
    optionalDocs: ['income'],
    validityRules: {
      income: {
        maxAgeMonths: 12,
        description: 'Income proof must be issued within the last 12 months.',
      },
    },
  },
  exam: {
    label: 'Competitive Exam Application',
    requiredDocs: ['aadhaar', 'marksheet10', 'marksheet12', 'photo', 'signature'],
    optionalDocs: ['caste', 'income'],
    validityRules: {
      income: {
        maxAgeMonths: 12,
        description: 'EWS / Income certificate must be issued within the last 12 months.',
      },
    },
  },
};

function getRuleTemplate(appType) {
  return RULE_TEMPLATES[appType] || RULE_TEMPLATES.scholarship;
}

function getSeverity(code, fallback = 'warning') {
  return SEVERITY_MAP[code] || fallback;
}

module.exports = {
  SEVERITY_MAP,
  READINESS_WEIGHTS,
  DOC_LABELS,
  RULE_TEMPLATES,
  getRuleTemplate,
  getSeverity,
};
