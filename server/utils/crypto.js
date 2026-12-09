const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH_BYTES = 12; // NIST-recommended 96-bit IV for AES-GCM
const AUTH_TAG_LENGTH_BYTES = 16;
const KEY_HEX_REGEX = /^[0-9a-fA-F]{64}$/;

/**
 * Resolves and validates the 32-byte AES-256 key from hex string or environment.
 */
function resolveKeyBuffer(keyHex = process.env.FILE_ENCRYPTION_KEY) {
  if (!keyHex || !KEY_HEX_REGEX.test(keyHex)) {
    throw new Error('FILE_ENCRYPTION_KEY must be a 64-character hex string');
  }
  return Buffer.from(keyHex, 'hex');
}

/**
 * Normalizes an IV or authTag input (Buffer or hex string) into a Buffer.
 */
function toByteBuffer(value, expectedBytes, label) {
  let buf;
  if (Buffer.isBuffer(value)) {
    buf = value;
  } else if (typeof value === 'string' && /^[0-9a-fA-F]+$/.test(value)) {
    buf = Buffer.from(value, 'hex');
  } else {
    throw new Error(`Invalid ${label} format`);
  }

  if (buf.length !== expectedBytes) {
    throw new Error(`${label} must be ${expectedBytes} bytes`);
  }

  return buf;
}

/**
 * Encrypts a raw file Buffer using AES-256-GCM with a fresh random 12-byte IV.
 * Never reuses an IV across calls.
 *
 * @param {Buffer} buffer - Plaintext file contents
 * @param {string} [keyHex] - Optional 64-char hex key override (for isolated unit tests)
 * @returns {{ encrypted: Buffer, iv: string, authTag: string }}
 */
function encryptBuffer(buffer, keyHex) {
  if (!Buffer.isBuffer(buffer)) {
    throw new TypeError('Input to encryptBuffer must be a Buffer');
  }

  const key = resolveKeyBuffer(keyHex);
  const iv = crypto.randomBytes(IV_LENGTH_BYTES);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv, {
    authTagLength: AUTH_TAG_LENGTH_BYTES,
  });

  const encrypted = Buffer.concat([cipher.update(buffer), cipher.final()]);
  const authTag = cipher.getAuthTag();

  return {
    encrypted,
    iv: iv.toString('hex'),
    authTag: authTag.toString('hex'),
  };
}

/**
 * Decrypts an AES-256-GCM ciphertext Buffer and verifies its authentication tag.
 * Throws an error if ciphertext, IV, or authTag has been tampered with.
 *
 * @param {Buffer} encrypted - Ciphertext bytes
 * @param {string|Buffer} iv - 12-byte IV (hex string or Buffer)
 * @param {string|Buffer} authTag - 16-byte GCM authentication tag (hex string or Buffer)
 * @param {string} [keyHex] - Optional 64-char hex key override (for isolated unit tests)
 * @returns {Buffer} Plaintext file contents
 */
function decryptBuffer(encrypted, iv, authTag, keyHex) {
  if (!Buffer.isBuffer(encrypted)) {
    throw new TypeError('Ciphertext passed to decryptBuffer must be a Buffer');
  }

  const key = resolveKeyBuffer(keyHex);
  const ivBuffer = toByteBuffer(iv, IV_LENGTH_BYTES, 'IV');
  const tagBuffer = toByteBuffer(authTag, AUTH_TAG_LENGTH_BYTES, 'authTag');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, ivBuffer, {
    authTagLength: AUTH_TAG_LENGTH_BYTES,
  });
  decipher.setAuthTag(tagBuffer);

  return Buffer.concat([decipher.update(encrypted), decipher.final()]);
}

module.exports = {
  encryptBuffer,
  decryptBuffer,
};
