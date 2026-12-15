/**
 * Input normalization and validation utilities.
 */

export function sanitizeInput(input: string, maxLength: number = 500): string {
  if (!input || typeof input !== 'string') {
    return ''
  }

  return input
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function sanitizeLocation(input: string, maxLength: number = 50): string {
  if (!input || typeof input !== 'string') {
    return ''
  }

  return input
    .replace(/[^a-zA-Z0-9\s\-#&/.,]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength)
}

export function validateInput(
  input: unknown,
  fieldName: string,
  minLength: number = 1,
  maxLength: number = 500
): { valid: boolean; error?: string } {
  if (!input || typeof input !== 'string') {
    return { valid: false, error: `${fieldName} is required` }
  }

  const trimmed = input.trim()

  if (trimmed.length < minLength) {
    return { valid: false, error: `${fieldName} must be at least ${minLength} character(s)` }
  }

  if (trimmed.length > maxLength) {
    return { valid: false, error: `${fieldName} must not exceed ${maxLength} characters` }
  }

  return { valid: true }
}
