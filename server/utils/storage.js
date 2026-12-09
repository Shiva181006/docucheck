const crypto = require('crypto');
const fs = require('fs/promises');
const path = require('path');

const STORAGE_DIR = path.resolve(__dirname, '..', 'storage');
const SAFE_FILENAME_REGEX = /^[a-zA-Z0-9_-]+\.enc$/;

/**
 * Ensures the encrypted file storage directory exists.
 */
async function ensureStorageDir() {
  await fs.mkdir(STORAGE_DIR, { recursive: true });
}

/**
 * Resolves a stored filename safely inside /server/storage, preventing path traversal.
 */
function resolveStoredFilePath(storedFileName) {
  if (!storedFileName || !SAFE_FILENAME_REGEX.test(storedFileName)) {
    throw new Error('Invalid stored file identifier');
  }
  const resolved = path.resolve(STORAGE_DIR, storedFileName);
  if (!resolved.startsWith(STORAGE_DIR + path.sep)) {
    throw new Error('Invalid storage path');
  }
  return resolved;
}

/**
 * Writes an already-encrypted buffer to /server/storage under a random UUID filename.
 * Original user filenames are never used or persisted.
 */
async function writeEncryptedFile(encryptedBuffer) {
  await ensureStorageDir();
  const storedFileName = `${crypto.randomUUID()}.enc`;
  const filePath = resolveStoredFilePath(storedFileName);
  await fs.writeFile(filePath, encryptedBuffer);
  return storedFileName;
}

/**
 * Reads an encrypted buffer from /server/storage.
 */
async function readEncryptedFile(storedFileName) {
  const filePath = resolveStoredFilePath(storedFileName);
  return fs.readFile(filePath);
}

/**
 * Removes an encrypted file from /server/storage. Ignores missing files (ENOENT).
 */
async function deleteEncryptedFile(storedFileName) {
  if (!storedFileName) return;
  try {
    const filePath = resolveStoredFilePath(storedFileName);
    await fs.unlink(filePath);
  } catch (error) {
    if (error.code !== 'ENOENT') {
      throw error;
    }
  }
}

module.exports = {
  STORAGE_DIR,
  writeEncryptedFile,
  readEncryptedFile,
  deleteEncryptedFile,
};
