const crypto = require('crypto');
const { GoogleGenAI, Type } = require('@google/genai');
const AppError = require('../utils/AppError');
const { maskAadhaarNumber } = require('../utils/aadhaarMask');
const {
  AUTHORITY_DISCLAIMER,
  getFallbackExplanation,
} = require('../config/fallbackExplanations');
const {
  EXTRACTED_FIELD_KEYS,
  aiExtractionResponseSchema,
  aiExplanationResponseSchema,
} = require('../utils/extractionSchemas');

const NON_EXTRACTABLE_DOC_TYPES = new Set(['photo', 'signature']);
const MAX_CACHE_ENTRIES = 200;
const GEMINI_TIMEOUT_MS = 30000;
const DEFAULT_FALLBACK_MODELS = [
  'gemini-2.5-flash',
  'gemini-2.5-flash-lite',
  'gemini-3.5-flash-lite',
  'gemini-2.0-flash',
];
const RATE_LIMIT_COOLDOWN_MS = 60 * 1000;
const UNAVAILABLE_MODEL_COOLDOWN_MS = 15 * 60 * 1000;

// In-memory caches to conserve free-tier Gemini quota
const extractionCache = new Map();
const explanationCache = new Map();
// Tracks temporary cooldown timestamps (ms) per model after quota/availability failures
const modelCooldownUntil = new Map();

const COMMON_JSON_RULES = [
  'Return strictly valid JSON matching the requested schema and nothing else.',
  'Return null for any field that is missing, obscured, illegible, or not printed on the document.',
  'NEVER guess, infer, or fabricate missing values.',
  'Format dates as YYYY-MM-DD when day, month, and year are clearly readable; if only a year or partial date is printed, return it verbatim.',
  'Set confidence between 0 and 1 reflecting overall legibility and certainty of the extracted fields.',
].join(' ');

const DOC_TYPE_INSTRUCTIONS = {
  aadhaar: `You are reading an Indian Aadhaar card (front, back, or combined e-Aadhaar).
Extract:
- fullName: Cardholder's full name as printed.
- dob: Date of birth (or year of birth if only year is printed).
- fatherName: Father's or guardian's name ONLY if explicitly shown (e.g., S/O, D/O, C/O); otherwise null.
- motherName: Mother's name if explicitly printed; otherwise null.
- documentNumber: The 12-digit Aadhaar number as printed (or masked form if already masked). Do NOT return VID unless Aadhaar number is absent.
- issueDate: Issue or download date if printed; otherwise null.
- address: Full residential address if printed; otherwise null.
- issuingAuthority: "UIDAI" if clearly an Aadhaar card, else null.
${COMMON_JSON_RULES}`,

  marksheet10: `You are reading an Indian Class 10 Board Marksheet or Passing Certificate (CBSE, ICSE, or State Board).
Extract:
- fullName: Candidate/Student's full name.
- dob: Candidate's Date of Birth as printed on the marksheet; null if not printed.
- fatherName: Father's name as printed.
- motherName: Mother's name as printed; null if not listed.
- documentNumber: Roll Number or Certificate/Registration Number as printed.
- issueDate: Result declaration or certificate issue date if printed; otherwise null.
- address: Candidate address if printed; otherwise null.
- issuingAuthority: Examination board name (e.g., CBSE, CISCE, UP Board, Maharashtra State Board).
${COMMON_JSON_RULES}`,

  marksheet12: `You are reading an Indian Class 12 / Senior Secondary Board Marksheet or Certificate.
Extract:
- fullName: Candidate/Student's full name.
- dob: Date of Birth ONLY if explicitly printed on this Class 12 document (many Class 12 marksheets omit DOB — return null if absent).
- fatherName: Father's name as printed.
- motherName: Mother's name as printed; null if not listed.
- documentNumber: Roll Number or Certificate/Serial Number.
- issueDate: Result declaration or issue date if printed; otherwise null.
- address: Address if printed; otherwise null.
- issuingAuthority: Examination board name (e.g., CBSE, CISCE, State Board).
${COMMON_JSON_RULES}`,

  income: `You are reading an Indian Government Income Certificate.
Extract:
- fullName: Applicant's full name.
- dob: Date of Birth ONLY if printed; otherwise null.
- fatherName: Father's / Husband's / Guardian's name as printed.
- motherName: Mother's name if printed; otherwise null.
- documentNumber: Certificate Number / Application Reference Number.
- issueDate: Date of issue of the certificate.
- address: Residential address (village/town, tehsil, district, state, pin) as printed.
- issuingAuthority: Issuing office/designation (e.g., Tehsildar, Sub-Divisional Magistrate, Revenue Department).
${COMMON_JSON_RULES}`,

  caste: `You are reading an Indian Government Caste / Category Certificate (SC/ST/OBC/EWS).
Extract:
- fullName: Applicant's full name.
- dob: Date of Birth ONLY if printed; otherwise null.
- fatherName: Father's / Guardian's name as printed.
- motherName: Mother's name if printed; otherwise null.
- documentNumber: Certificate Number.
- issueDate: Date of issue of the certificate.
- address: Residential address as printed.
- issuingAuthority: Issuing office/designation (e.g., Tehsildar, District Magistrate, SDM).
${COMMON_JSON_RULES}`,
};

const EXTRACTION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    fullName: { type: Type.STRING, nullable: true },
    dob: { type: Type.STRING, nullable: true },
    fatherName: { type: Type.STRING, nullable: true },
    motherName: { type: Type.STRING, nullable: true },
    documentNumber: { type: Type.STRING, nullable: true },
    issueDate: { type: Type.STRING, nullable: true },
    address: { type: Type.STRING, nullable: true },
    issuingAuthority: { type: Type.STRING, nullable: true },
    confidence: { type: Type.NUMBER, minimum: 0, maximum: 1 },
  },
  required: [...EXTRACTED_FIELD_KEYS, 'confidence'],
};

const EXPLANATION_RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    explanation: { type: Type.STRING },
    whyItCausesRejection: { type: Type.STRING },
    fixSteps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
    },
  },
  required: ['explanation', 'whyItCausesRejection', 'fixSteps'],
};

let cachedClient = null;
let cachedApiKey = null;

function getGenAIClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new AppError('AI service authentication is not configured.', 502);
  }
  if (!cachedClient || cachedApiKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedApiKey = apiKey;
  }
  return cachedClient;
}

function computeCacheKey(buffer, docType) {
  const hash = crypto.createHash('sha256').update(buffer).digest('hex');
  return `${hash}:${docType}`;
}

function setCacheEntry(cacheMap, key, value) {
  if (cacheMap.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = cacheMap.keys().next().value;
    cacheMap.delete(oldestKey);
  }
  cacheMap.set(key, value);
}

/**
 * Translates Gemini SDK / network errors into safe, user-friendly AppErrors
 * without exposing API keys, raw payloads, or personal data.
 */
function mapGeminiApiError(error) {
  if (error instanceof AppError) {
    return error;
  }

  const status = error?.status || error?.statusCode || error?.code;
  const rawMessage = String(error?.message || '').toLowerCase();

  if (
    error?.name === 'TimeoutError' ||
    error?.name === 'AbortError' ||
    rawMessage.includes('timed out') ||
    rawMessage.includes('timeout')
  ) {
    return new AppError('AI extraction timed out. Please try again in a moment.', 504);
  }

  if (
    status === 429 ||
    rawMessage.includes('resource_exhausted') ||
    rawMessage.includes('quota') ||
    rawMessage.includes('rate limit') ||
    rawMessage.includes('429')
  ) {
    return new AppError(
      'AI extraction quota or rate limit reached. Please wait a minute and try again.',
      429
    );
  }

  if (
    status === 401 ||
    status === 403 ||
    rawMessage.includes('api_key_invalid') ||
    rawMessage.includes('api key') ||
    rawMessage.includes('permission_denied')
  ) {
    return new AppError(
      'AI service authentication failed. Please check the Gemini API key configuration.',
      502
    );
  }

  if (
    status === 404 ||
    rawMessage.includes('not_found') ||
    rawMessage.includes('is not found') ||
    rawMessage.includes('no longer available')
  ) {
    return new AppError(
      'Configured Gemini model was not found or is unsupported. Please update GEMINI_MODEL in server/.env (for example, gemini-3.5-flash-lite).',
      502
    );
  }

  if (status === 400 || rawMessage.includes('unable to process input')) {
    return new AppError(
      'This document could not be read by the AI. Please upload a clearer JPG, PNG, or PDF.',
      422
    );
  }

  return new AppError(
    'Document extraction service is temporarily unavailable. Please try again.',
    502
  );
}

/**
 * Returns the ordered, deduplicated list of Gemini models to try:
 * GEMINI_MODEL first, followed by comma-separated GEMINI_FALLBACK_MODELS
 * (or built-in free-tier defaults when GEMINI_FALLBACK_MODELS is unset).
 */
function getModelChain() {
  const primary = (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  const rawFallbacks = process.env.GEMINI_FALLBACK_MODELS;
  const fallbackList =
    rawFallbacks !== undefined
      ? rawFallbacks
          .split(',')
          .map((m) => m.trim())
          .filter(Boolean)
      : DEFAULT_FALLBACK_MODELS;

  const seen = new Set();
  const chain = [];
  for (const candidate of [primary, ...fallbackList]) {
    if (candidate && !seen.has(candidate)) {
      seen.add(candidate);
      chain.push(candidate);
    }
  }
  return chain;
}

/**
 * Checks whether a mapped Gemini error warrants trying the next fallback model
 * (quota/rate limit exceeded, temporary capacity overload, or deprecated/missing model).
 */
function shouldSwitchModel(mappedError, rawError) {
  const status = rawError?.status || rawError?.statusCode || rawError?.code;
  const rawMessage = String(rawError?.message || '').toLowerCase();

  if (mappedError?.statusCode === 429) return true;
  if (mappedError?.statusCode === 502 && /GEMINI_MODEL|not found/i.test(mappedError.message)) {
    return true;
  }
  if (
    status === 503 ||
    rawMessage.includes('unavailable') ||
    rawMessage.includes('overloaded') ||
    rawMessage.includes('resource_exhausted')
  ) {
    return true;
  }
  return false;
}

/**
 * Low-level single-model SDK call. Exposed on aiService so unit tests can mock
 * individual model responses/errors without hitting the live Gemini API.
 */
async function _invokeModel({ model, buffer = null, mimeType = null, prompt, responseSchema }) {
  const ai = getGenAIClient();

  const parts = [];
  if (buffer && mimeType) {
    parts.push({
      inlineData: {
        mimeType,
        data: buffer.toString('base64'),
      },
    });
  }
  parts.push({ text: prompt });

  const response = await ai.models.generateContent({
    model,
    contents: [
      {
        role: 'user',
        parts,
      },
    ],
    config: {
      responseMimeType: 'application/json',
      responseSchema: responseSchema || EXTRACTION_RESPONSE_SCHEMA,
      temperature: 0,
      abortSignal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
    },
  });

  return response?.text || '';
}

/**
 * Calls Gemini with automatic model failover when a free model's quota/rate limit
 * is exceeded or the model is unavailable. Kept on aiService so existing tests mocking
 * _callGemini continue to work seamlessly.
 */
async function _callGemini({ buffer = null, mimeType = null, prompt, responseSchema }) {
  const chain = getModelChain();
  const now = Date.now();

  const activeCandidates = chain.filter((m) => (modelCooldownUntil.get(m) || 0) <= now);
  // If every model is in cooldown, pick the single model whose cooldown expires earliest
  const earliestCooldownModel = [...chain].sort(
    (a, b) => (modelCooldownUntil.get(a) || 0) - (modelCooldownUntil.get(b) || 0)
  )[0];
  const rawCandidates =
    activeCandidates.length > 0
      ? activeCandidates
      : earliestCooldownModel
        ? [earliestCooldownModel]
        : [];
  const candidates = rawCandidates.filter((m) => typeof m === 'string' && m.length > 0);

  let lastMappedError = null;

  for (let idx = 0; idx < candidates.length; idx += 1) {
    const model = candidates[idx];
    try {
      return await aiService._invokeModel({
        model,
        buffer,
        mimeType,
        prompt,
        responseSchema,
      });
    } catch (error) {
      const mapped = mapGeminiApiError(error);
      lastMappedError = mapped;

      if (!shouldSwitchModel(mapped, error)) {
        throw mapped;
      }

      const isMissingModel = /GEMINI_MODEL|not found/i.test(mapped.message);
      const cooldownMs = isMissingModel ? UNAVAILABLE_MODEL_COOLDOWN_MS : RATE_LIMIT_COOLDOWN_MS;
      modelCooldownUntil.set(model, Date.now() + cooldownMs);

      const nextModel = candidates[idx + 1];
      if (nextModel) {
        console.warn(
          `[AI] Model "${model}" hit limit/unavailability (HTTP ${mapped.statusCode}); switching to "${nextModel}".`
        );
      }
    }
  }

  throw lastMappedError || new AppError('AI service is temporarily unavailable.', 502);
}

function parseAndValidateAiJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { success: false };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { success: false };
  }

  const validated = aiExtractionResponseSchema.safeParse(parsed);
  if (!validated.success) {
    return { success: false };
  }

  return { success: true, data: validated.data };
}

/**
 * Extracts structured document fields using Gemini Vision/PDF inline input.
 * - Photo & signature docTypes are rejected cleanly without calling Gemini.
 * - Results are cached by SHA-256(buffer) + docType.
 * - Invalid AI JSON triggers one automatic retry before failing cleanly.
 * - Aadhaar numbers are masked to the last 4 digits BEFORE caching or returning.
 *
 * @param {Buffer} buffer - Decrypted file bytes
 * @param {string} mimeType - Validated MIME type (image/jpeg, image/png, application/pdf)
 * @param {string} docType - Document type enum
 */
async function extractFields(buffer, mimeType, docType) {
  if (NON_EXTRACTABLE_DOC_TYPES.has(docType)) {
    return {
      applicable: false,
      cached: false,
      message: 'Not applicable: photo and signature documents are not sent for AI text extraction.',
      extractedFields: null,
      confidence: null,
    };
  }

  const baseInstruction = DOC_TYPE_INSTRUCTIONS[docType];
  if (!baseInstruction) {
    throw new AppError(`Unsupported document type for extraction: ${docType}`, 400);
  }

  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Document buffer is empty.', 400);
  }

  const cacheKey = computeCacheKey(buffer, docType);
  const cachedHit = extractionCache.get(cacheKey);
  if (cachedHit) {
    return {
      applicable: true,
      cached: true,
      extractedFields: { ...cachedHit.extractedFields },
      confidence: cachedHit.confidence,
    };
  }

  let validatedData = null;

  // Attempt 1 + up to 1 retry if the model outputs malformed JSON or fails Zod validation
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    const prompt =
      attempt === 1
        ? baseInstruction
        : `${baseInstruction}\n\nIMPORTANT: Your previous response was not valid JSON matching the schema. Output ONLY raw JSON with all required keys and null for unreadable fields.`;

    const rawText = await aiService._callGemini({ buffer, mimeType, prompt });
    const parsedResult = parseAndValidateAiJson(rawText);

    if (parsedResult.success) {
      validatedData = parsedResult.data;
      break;
    }
  }

  if (!validatedData) {
    throw new AppError(
      'Could not extract valid structured fields from this document. Please upload a clearer scan or enter the details manually.',
      422
    );
  }

  const { confidence, ...rawFields } = validatedData;

  // Enforce Aadhaar masking BEFORE caching or returning to callers/DB
  if (docType === 'aadhaar') {
    rawFields.documentNumber = maskAadhaarNumber(rawFields.documentNumber);
  }

  setCacheEntry(extractionCache, cacheKey, {
    extractedFields: rawFields,
    confidence,
  });

  return {
    applicable: true,
    cached: false,
    extractedFields: { ...rawFields },
    confidence,
  };
}

function parseAndValidateExplanationJson(rawText) {
  if (!rawText || typeof rawText !== 'string') {
    return { success: false };
  }

  let parsed;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { success: false };
  }

  const validated = aiExplanationResponseSchema.safeParse(parsed);
  if (!validated.success) {
    return { success: false };
  }

  return { success: true, data: validated.data };
}

function buildExplanationPrompt({ code, field, severity, docTypes, language }) {
  const langInstruction =
    language === 'hi'
      ? 'Write ALL text values (explanation, whyItCausesRejection, fixSteps) in clear, simple Hindi (Devanagari script).'
      : 'Write ALL text values (explanation, whyItCausesRejection, fixSteps) in clear, plain English.';

  return [
    'You are helping an applicant in India understand a pre-submission document verification issue.',
    langInstruction,
    'Issue metadata (strictly non-personal):',
    `- Issue code: ${code}`,
    `- Field: ${field}`,
    `- Severity: ${severity}`,
    `- Document types involved: ${docTypes.length > 0 ? docTypes.join(', ') : 'none'}`,
    'Provide:',
    '1. explanation: A plain-language summary of what this issue means.',
    '2. whyItCausesRejection: Why Indian government portals (scholarships, exams, passport, KYC) reject applications for this issue.',
    '3. fixSteps: 2 to 4 practical, general steps to resolve it (for example: name-variation affidavit, school board DOB correction, Aadhaar demographic update, or obtaining a fresh income certificate).',
    'Include a step reminding the user that exact rules differ by portal and authority so they should confirm with the issuing authority (this is guidance, not legal advice).',
    'Return strictly valid JSON matching { explanation, whyItCausesRejection, fixSteps }.',
  ].join('\n');
}

/**
 * Generates plain-language English or Hindi explanations for a verification issue.
 * - Privacy-by-design: sends ONLY code, field, severity, and docTypes (never names, DOBs, numbers, or details).
 * - Caches by (code, field, docTypes, language) in memory.
 * - Retries once on invalid JSON, and falls back to static bilingual guidance if AI fails.
 */
async function explainIssue(issue, language = 'en') {
  const lang = language === 'hi' ? 'hi' : 'en';
  const code = String(issue?.code || 'UNKNOWN');
  const field = String(issue?.field || 'documents');
  const severity = String(issue?.severity || 'warning');
  const docTypes = Array.isArray(issue?.docsInvolved)
    ? [...issue.docsInvolved].map(String).sort()
    : [];

  // Positive 'ok' items use concise static confirmation to save AI quota
  if (severity === 'ok') {
    const okFallback = getFallbackExplanation(code, lang);
    return {
      ...okFallback,
      cached: false,
      usedFallback: false,
    };
  }

  const cacheKey = `${code}:${field}:${docTypes.join(',')}:${lang}`;
  const cachedHit = explanationCache.get(cacheKey);
  if (cachedHit) {
    return {
      explanation: cachedHit.explanation,
      whyItCausesRejection: cachedHit.whyItCausesRejection,
      fixSteps: [...cachedHit.fixSteps],
      cached: true,
      usedFallback: false,
    };
  }

  const basePrompt = buildExplanationPrompt({
    code,
    field,
    severity,
    docTypes,
    language: lang,
  });

  try {
    let validatedData = null;

    for (let attempt = 1; attempt <= 2; attempt += 1) {
      const prompt =
        attempt === 1
          ? basePrompt
          : `${basePrompt}\n\nIMPORTANT: Return ONLY valid JSON with keys explanation, whyItCausesRejection, and fixSteps.`;

      const rawText = await aiService._callGemini({
        prompt,
        responseSchema: EXPLANATION_RESPONSE_SCHEMA,
      });

      const parsedResult = parseAndValidateExplanationJson(rawText);
      if (parsedResult.success) {
        validatedData = parsedResult.data;
        break;
      }
    }

    if (!validatedData) {
      const fallback = getFallbackExplanation(code, lang);
      return { ...fallback, cached: false, usedFallback: true };
    }

    const fixSteps = [...validatedData.fixSteps];
    const hasAuthorityNote = fixSteps.some((step) =>
      /authority|portal|प्राधिकरण|पोर्टल/i.test(step)
    );
    if (!hasAuthorityNote) {
      fixSteps.push(AUTHORITY_DISCLAIMER[lang]);
    }

    const normalizedResult = {
      explanation: validatedData.explanation,
      whyItCausesRejection: validatedData.whyItCausesRejection,
      fixSteps,
    };

    setCacheEntry(explanationCache, cacheKey, normalizedResult);

    return {
      ...normalizedResult,
      fixSteps: [...normalizedResult.fixSteps],
      cached: false,
      usedFallback: false,
    };
  } catch {
    const fallback = getFallbackExplanation(code, lang);
    return {
      ...fallback,
      cached: false,
      usedFallback: true,
    };
  }
}

function clearExtractionCache() {
  extractionCache.clear();
}

function clearExplanationCache() {
  explanationCache.clear();
}

function clearModelCooldowns() {
  modelCooldownUntil.clear();
}

const aiService = {
  extractFields,
  explainIssue,
  clearExtractionCache,
  clearExplanationCache,
  clearModelCooldowns,
  getModelChain,
  mapGeminiApiError,
  _invokeModel,
  _callGemini,
};

module.exports = aiService;
