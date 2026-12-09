const sharp = require('sharp');
const { getPortalSpec } = require('../config/portalSpecs');
const AppError = require('../utils/AppError');

const SUPPORTED_IMAGE_DOC_TYPES = new Set(['photo', 'signature']);
const QUALITY_STEPS = [90, 80, 70, 60, 50, 40, 30, 20, 15, 10];

function ensureSupportedImageDoc(docType) {
  if (!SUPPORTED_IMAGE_DOC_TYPES.has(docType)) {
    throw new AppError(
      'Image spec validation and resizing apply only to photo and signature documents.',
      400
    );
  }
}

async function readImageMetadata(buffer) {
  if (!Buffer.isBuffer(buffer) || buffer.length === 0) {
    throw new AppError('Image buffer is empty.', 400);
  }

  try {
    const metadata = await sharp(buffer).metadata();
    if (!metadata || !metadata.width || !metadata.height || !metadata.format) {
      throw new Error('Missing metadata');
    }
    return metadata;
  } catch {
    throw new AppError(
      'Only valid JPG and PNG image files can be inspected or resized.',
      400
    );
  }
}

/**
 * Validates an in-memory photo or signature buffer against an example portal spec.
 * Never writes unencrypted bytes to disk.
 */
async function validateImageSpec(buffer, docType, profile = 'scholarship') {
  ensureSupportedImageDoc(docType);

  const specEntry = getPortalSpec(profile, docType);
  if (!specEntry) {
    throw new AppError('No portal specification found for this document type.', 400);
  }

  const metadata = await readImageMetadata(buffer);
  const { spec } = specEntry;
  const maxBytes = spec.maxKb * 1024;
  const sizeBytes = buffer.length;
  const sizeKb = Number((sizeBytes / 1024).toFixed(1));

  const sizePassed = sizeBytes <= maxBytes;
  const dimensionsPassed = metadata.width === spec.width && metadata.height === spec.height;
  const formatPassed = spec.allowedFormats.includes(String(metadata.format).toLowerCase());

  const checks = [
    {
      key: 'size',
      label: 'File size',
      passed: sizePassed,
      expected: `<= ${spec.maxKb} KB`,
      actual: `${sizeKb} KB`,
    },
    {
      key: 'dimensions',
      label: 'Pixel dimensions',
      passed: dimensionsPassed,
      expected: `${spec.width} x ${spec.height} px`,
      actual: `${metadata.width} x ${metadata.height} px`,
    },
    {
      key: 'format',
      label: 'File format',
      passed: formatPassed,
      expected: spec.format.toUpperCase(),
      actual: String(metadata.format).toUpperCase(),
    },
  ];

  return {
    valid: sizePassed && dimensionsPassed && formatPassed,
    profile: specEntry.profile,
    label: specEntry.label,
    isExample: specEntry.isExample,
    note: specEntry.note,
    spec: {
      width: spec.width,
      height: spec.height,
      maxKb: spec.maxKb,
      format: spec.format,
    },
    actual: {
      sizeBytes,
      sizeKb,
      width: metadata.width,
      height: metadata.height,
      format: metadata.format,
    },
    checks,
  };
}

/**
 * Resizes and iteratively compresses an in-memory photo or signature image
 * until it fits within the selected portal spec's pixel dimensions and KB ceiling.
 * Processes strictly in memory; never writes plaintext files to disk.
 */
async function resizeImageToSpec(buffer, docType, profile = 'scholarship') {
  ensureSupportedImageDoc(docType);

  const specEntry = getPortalSpec(profile, docType);
  if (!specEntry) {
    throw new AppError('No portal specification found for this document type.', 400);
  }

  await readImageMetadata(buffer);
  const { spec } = specEntry;
  const maxBytes = spec.maxKb * 1024;

  // Prepare resized base image (flatten onto white so transparent PNGs convert cleanly to JPG)
  const resizeOptions =
    docType === 'signature'
      ? {
          fit: 'contain',
          background: { r: 255, g: 255, b: 255, alpha: 1 },
        }
      : {
          fit: 'cover',
          position: 'centre',
        };

  const resizedBaseBuffer = await sharp(buffer)
    .rotate()
    .resize(spec.width, spec.height, resizeOptions)
    .flatten({ background: { r: 255, g: 255, b: 255 } })
    .toBuffer();

  let selectedBuffer = null;
  let selectedQuality = null;

  for (const quality of QUALITY_STEPS) {
    const candidate = await sharp(resizedBaseBuffer)
      .jpeg({ quality })
      .toBuffer();

    selectedBuffer = candidate;
    selectedQuality = quality;

    if (candidate.length <= maxBytes) {
      break;
    }
  }

  if (!selectedBuffer || selectedBuffer.length > maxBytes) {
    throw new AppError(
      `Could not compress this image under ${spec.maxKb} KB. Please upload a cleaner or less cluttered image.`,
      422
    );
  }

  return {
    buffer: selectedBuffer,
    mimeType: 'image/jpeg',
    width: spec.width,
    height: spec.height,
    sizeBytes: selectedBuffer.length,
    qualityUsed: selectedQuality,
    profile: specEntry.profile,
    isExample: specEntry.isExample,
  };
}

module.exports = {
  validateImageSpec,
  resizeImageToSpec,
};
