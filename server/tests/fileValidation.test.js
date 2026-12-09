const test = require('node:test');
const assert = require('node:assert/strict');
const { validateUploadedFile } = require('../utils/fileValidation');

test('accepts valid JPEG, PNG, and PDF buffers matching their MIME type', () => {
  const jpg = validateUploadedFile({
    mimetype: 'image/jpeg',
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10]),
  });
  assert.equal(jpg.valid, true);

  const png = validateUploadedFile({
    mimetype: 'image/png',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00]),
  });
  assert.equal(png.valid, true);

  const pdf = validateUploadedFile({
    mimetype: 'application/pdf',
    buffer: Buffer.from('%PDF-1.7\n1 0 obj\n'),
  });
  assert.equal(pdf.valid, true);
});

test('rejects spoofed MIME type when magic bytes do not match', () => {
  // Executable MZ header disguised as application/pdf
  const spoofedPdf = validateUploadedFile({
    mimetype: 'application/pdf',
    buffer: Buffer.from('MZ\x90\x00\x03\x00\x00\x00'),
  });
  assert.equal(spoofedPdf.valid, false);

  // PNG bytes claiming to be image/jpeg
  const mismatched = validateUploadedFile({
    mimetype: 'image/jpeg',
    buffer: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  });
  assert.equal(mismatched.valid, false);
});
