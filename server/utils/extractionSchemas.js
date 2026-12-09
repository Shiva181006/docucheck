const { z } = require('zod');

/**
 * Normalizes blank strings to null while trimming valid non-empty strings.
 */
const nullableTrimmedString = z.preprocess((val) => {
  if (val === undefined || val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().max(300).nullable());

const EXTRACTED_FIELD_KEYS = [
  'fullName',
  'dob',
  'fatherName',
  'motherName',
  'documentNumber',
  'issueDate',
  'address',
  'issuingAuthority',
];

const aiExtractionResponseSchema = z.object({
  fullName: nullableTrimmedString,
  dob: nullableTrimmedString,
  fatherName: nullableTrimmedString,
  motherName: nullableTrimmedString,
  documentNumber: nullableTrimmedString,
  issueDate: nullableTrimmedString,
  address: nullableTrimmedString,
  issuingAuthority: nullableTrimmedString,
  confidence: z.coerce.number().min(0).max(1),
});

const updateDocumentFieldsSchema = z.object({
  extractedFields: z.object({
    fullName: nullableTrimmedString.optional().default(null),
    dob: nullableTrimmedString.optional().default(null),
    fatherName: nullableTrimmedString.optional().default(null),
    motherName: nullableTrimmedString.optional().default(null),
    documentNumber: nullableTrimmedString.optional().default(null),
    issueDate: nullableTrimmedString.optional().default(null),
    address: nullableTrimmedString.optional().default(null),
    issuingAuthority: nullableTrimmedString.optional().default(null),
  }),
});

const aiExplanationResponseSchema = z.object({
  explanation: z.string().trim().min(5).max(800),
  whyItCausesRejection: z.string().trim().min(5).max(800),
  fixSteps: z.array(z.string().trim().min(3).max(400)).min(1).max(8),
});

const explainReportBodySchema = z.object({
  language: z.enum(['en', 'hi']).default('en'),
});

module.exports = {
  EXTRACTED_FIELD_KEYS,
  aiExtractionResponseSchema,
  updateDocumentFieldsSchema,
  aiExplanationResponseSchema,
  explainReportBodySchema,
};
