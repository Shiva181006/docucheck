const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);

/**
 * Inspects the leading magic bytes of a file buffer to determine its actual format.
 * Returns 'image/jpeg', 'image/png', 'application/pdf', or null if unrecognized.
 */
function detectMimeFromMagicBytes(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 5) {
    return null;
  }

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return 'image/png';
  }

  // PDF: %PDF-
  if (buffer.subarray(0, 5).toString('ascii') === '%PDF-') {
    return 'application/pdf';
  }

  return null;
}

/**
 * Validates BOTH the reported MIME type and the actual magic bytes of the uploaded buffer.
 * Prevents extension spoofing or disguised executables.
 */
function validateUploadedFile(file) {
  if (!file || !Buffer.isBuffer(file.buffer) || file.buffer.length === 0) {
    return { valid: false, message: 'Please attach a non-empty file to upload.' };
  }

  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return {
      valid: false,
      message: 'Invalid file type. Only JPG, PNG, and PDF files are allowed.',
    };
  }

  const detectedMime = detectMimeFromMagicBytes(file.buffer);
  if (!detectedMime || !ALLOWED_MIME_TYPES.has(detectedMime)) {
    return {
      valid: false,
      message: 'File content does not match a valid JPG, PNG, or PDF file.',
    };
  }

  if (detectedMime !== file.mimetype) {
    return {
      valid: false,
      message: 'File contents do not match the declared file type.',
    };
  }

  return { valid: true, mimeType: detectedMime };
}

module.exports = {
  ALLOWED_MIME_TYPES,
  detectMimeFromMagicBytes,
  validateUploadedFile,
};
