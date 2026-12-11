const dotenv = require('dotenv');
const path = require('path');
const { z } = require('zod');

// Load variables from server/.env when present (in production, env vars may come from the host)
dotenv.config({ path: path.resolve(__dirname, '..', '.env') });

const PLACEHOLDER_REGEX = /(replace_with|your_|changeme|example|<username>|<password>|<cluster>)/i;

const envSchema = z.object({
  PORT: z.coerce.number().int().positive().default(5000),
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  MONGO_URI: z.string().min(1, 'MONGO_URI is required in .env'),
  JWT_SECRET: z.string().min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().min(1).default('7d'),
  CLIENT_ORIGIN: z.string().url('CLIENT_ORIGIN must be a valid URL'),
  FILE_ENCRYPTION_KEY: z
    .string()
    .regex(
      /^[0-9a-fA-F]{64}$/,
      'FILE_ENCRYPTION_KEY must be exactly 64 hex characters (32 bytes for AES-256-GCM)'
    ),
  GEMINI_API_KEY: z.string().min(1, 'GEMINI_API_KEY is required in .env'),
  GEMINI_MODEL: z.string().min(1, 'GEMINI_MODEL is required in .env'),
  GEMINI_FALLBACK_MODELS: z.string().optional(),
  RETENTION_HOURS: z.coerce
    .number()
    .positive('RETENTION_HOURS must be a positive number')
    .default(0.02),
});

/**
 * Validates environment configuration and enforces strong, non-placeholder secrets
 * whenever NODE_ENV === 'production'. Returns { success, data, errors }.
 */
function validateEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    return {
      success: false,
      errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`),
    };
  }

  const data = parsed.data;
  const prodErrors = [];

  if (data.NODE_ENV === 'production') {
    if (
      data.JWT_SECRET.length < 32 ||
      PLACEHOLDER_REGEX.test(data.JWT_SECRET) ||
      /^(.)\1+$/.test(data.JWT_SECRET) ||
      /^test_|secret|password/i.test(data.JWT_SECRET)
    ) {
      prodErrors.push(
        'JWT_SECRET is too weak or uses a placeholder/test value for production (min 32 random chars required)'
      );
    }

    if (
      /^(.)\1+$/.test(data.FILE_ENCRYPTION_KEY) ||
      data.FILE_ENCRYPTION_KEY.toLowerCase() ===
      '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef'
    ) {
      prodErrors.push(
        'FILE_ENCRYPTION_KEY uses a weak or predictable pattern and cannot be used in production'
      );
    }

    if (
      PLACEHOLDER_REGEX.test(data.GEMINI_API_KEY) ||
      /^(mock|test|dummy)/i.test(data.GEMINI_API_KEY)
    ) {
      prodErrors.push('GEMINI_API_KEY uses a placeholder or test value in production');
    }

    if (PLACEHOLDER_REGEX.test(data.MONGO_URI)) {
      prodErrors.push('MONGO_URI contains placeholder credentials in production');
    }
  }

  if (prodErrors.length > 0) {
    return { success: false, errors: prodErrors };
  }

  return { success: true, data, errors: [] };
}

const validationResult = validateEnv(process.env);

if (!validationResult.success) {
  console.error('Environment configuration error:');
  for (const errMsg of validationResult.errors) {
    console.error(`- ${errMsg}`);
  }
  process.exit(1);
}

const exportedEnv = { ...validationResult.data };
Object.defineProperty(exportedEnv, 'validateEnv', {
  value: validateEnv,
  enumerable: false,
});

module.exports = exportedEnv;
