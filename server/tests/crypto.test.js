const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { encryptBuffer, decryptBuffer } = require('../utils/crypto');

const TEST_KEY_HEX = crypto.randomBytes(32).toString('hex');

test('encryptBuffer and decryptBuffer round-trip returns identical bytes', () => {
  const original = Buffer.from('Dummy Aadhaar PDF bytes %PDF-1.4 sample payload', 'utf8');
  const { encrypted, iv, authTag } = encryptBuffer(original, TEST_KEY_HEX);

  assert.equal(Buffer.isBuffer(encrypted), true);
  assert.equal(iv.length, 24); // 12 bytes in hex
  assert.equal(authTag.length, 32); // 16 bytes in hex
  assert.notEqual(encrypted.equals(original), true);

  const decrypted = decryptBuffer(encrypted, iv, authTag, TEST_KEY_HEX);
  assert.equal(decrypted.equals(original), true);
});

test('tampered ciphertext fails to decrypt with AES-256-GCM', () => {
  const original = Buffer.from('Confidential dummy document content', 'utf8');
  const { encrypted, iv, authTag } = encryptBuffer(original, TEST_KEY_HEX);

  // Flip one bit in the ciphertext
  const tampered = Buffer.from(encrypted);
  tampered[0] ^= 0xff;

  assert.throws(() => {
    decryptBuffer(tampered, iv, authTag, TEST_KEY_HEX);
  });
});

test('tampered authTag fails to decrypt', () => {
  const original = Buffer.from('Another dummy payload', 'utf8');
  const { encrypted, iv, authTag } = encryptBuffer(original, TEST_KEY_HEX);

  const badTag = (authTag[0] === 'a' ? 'b' : 'a') + authTag.slice(1);
  assert.throws(() => {
    decryptBuffer(encrypted, iv, badTag, TEST_KEY_HEX);
  });
});

test('two encryptions of identical input produce different IVs and ciphertexts', () => {
  const original = Buffer.from('Same exact document bytes repeated twice', 'utf8');
  const first = encryptBuffer(original, TEST_KEY_HEX);
  const second = encryptBuffer(original, TEST_KEY_HEX);

  assert.notEqual(first.iv, second.iv);
  assert.notEqual(first.encrypted.equals(second.encrypted), true);

  assert.equal(decryptBuffer(first.encrypted, first.iv, first.authTag, TEST_KEY_HEX).equals(original), true);
  assert.equal(decryptBuffer(second.encrypted, second.iv, second.authTag, TEST_KEY_HEX).equals(original), true);
});
