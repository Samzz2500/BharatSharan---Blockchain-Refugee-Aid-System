/**
 * Validates a name field.
 * Rejects empty strings and whitespace-only strings.
 * @param {string} value
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateName(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, error: 'Name is required.' };
  }
  return { valid: true, error: null };
}

/**
 * Validates a country field.
 * Rejects empty strings and whitespace-only strings.
 * @param {string} value
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateCountry(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, error: 'Country is required.' };
  }
  return { valid: true, error: null };
}

/**
 * Validates an aid type field.
 * Rejects empty strings and whitespace-only strings.
 * @param {string} value
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateAidType(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, error: 'Aid type is required.' };
  }
  return { valid: true, error: null };
}

/**
 * Validates a refugee ID field.
 * Accepts only positive integers (>= 1) as strings.
 * Rejects zero, negatives, decimals, non-numeric strings, and empty strings.
 * @param {string} value
 * @returns {{ valid: boolean, error: string | null }}
 */
export function validateRefugeeId(value) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    return { valid: false, error: 'Refugee ID is required.' };
  }
  // Must match a positive integer: digits only, no leading zeros (except "0" itself), >= 1
  if (!/^\d+$/.test(value.trim())) {
    return { valid: false, error: 'Refugee ID must be a positive integer.' };
  }
  const num = parseInt(value.trim(), 10);
  if (num < 1) {
    return { valid: false, error: 'Refugee ID must be a positive integer.' };
  }
  return { valid: true, error: null };
}
