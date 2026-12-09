/**
 * Masks an Indian Aadhaar number so only the last 4 digits remain.
 * Handles 12-digit numbers with spaces, hyphens, or no separators,
 * as well as already-masked values (e.g. "XXXX XXXX 1234").
 *
 * Never stores or exposes the first 8 digits.
 */
function maskAadhaarNumber(value) {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = String(value).trim();
  if (!trimmed) {
    return null;
  }

  // Already masked (e.g. "XXXX XXXX 1234", "xxxx-xxxx-1234", "********1234")
  const alreadyMaskedMatch = trimmed.match(/^(?:[xX*]{4}[\s-]?){2}(\d{4})$/);
  if (alreadyMaskedMatch) {
    return `XXXX XXXX ${alreadyMaskedMatch[1]}`;
  }

  // Remove spaces and hyphens to inspect digits
  const compact = trimmed.replace(/[\s-]+/g, '');
  if (/^\d{4,12}$/.test(compact)) {
    const last4 = compact.slice(-4);
    return `XXXX XXXX ${last4}`;
  }

  // Fallback: mask any embedded 12-digit Aadhaar sequence inside longer text
  const replaced = trimmed.replace(/\b(\d{4})[\s-]?(\d{4})[\s-]?(\d{4})\b/g, 'XXXX XXXX $3');
  if (replaced !== trimmed) {
    return replaced;
  }

  // If format is unrecognized, extract last 4 digits if at least 4 digits exist
  const digitsOnly = trimmed.replace(/\D/g, '');
  if (digitsOnly.length >= 4) {
    return `XXXX XXXX ${digitsOnly.slice(-4)}`;
  }

  return null;
}

module.exports = {
  maskAadhaarNumber,
};
