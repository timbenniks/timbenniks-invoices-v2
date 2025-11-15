/**
 * Form data extraction utilities
 * Provides type-safe helpers for extracting and sanitizing form data
 */

/**
 * Extract a string value from FormData, trimming whitespace
 */
export function getFormString(formData: FormData, key: string): string | null {
  const value = formData.get(key)
  if (!value || typeof value !== 'string') return null
  const trimmed = value.trim()
  return trimmed === '' ? null : trimmed
}

/**
 * Extract a required string value from FormData
 * Throws if missing or empty
 */
export function getFormStringRequired(formData: FormData, key: string): string {
  const value = getFormString(formData, key)
  if (!value) {
    throw new Error(`${key} is required`)
  }
  return value
}

/**
 * Extract a number value from FormData
 */
export function getFormNumber(formData: FormData, key: string): number | null {
  const value = getFormString(formData, key)
  if (!value) return null
  const num = parseFloat(value)
  return isNaN(num) ? null : num
}

/**
 * Extract a boolean value from FormData
 */
export function getFormBoolean(formData: FormData, key: string): boolean {
  const value = formData.get(key)
  return value === 'true' || value === 'on' || value === '1'
}

/**
 * Extract a date value from FormData (YYYY-MM-DD format)
 */
export function getFormDate(formData: FormData, key: string): string | null {
  return getFormString(formData, key)
}

/**
 * Extract multiple string values (for checkboxes/selects)
 */
export function getFormStringArray(formData: FormData, key: string): string[] {
  const values = formData.getAll(key)
  return values
    .filter((v): v is string => typeof v === 'string')
    .map(v => v.trim())
    .filter(v => v !== '')
}

/**
 * Extract customer form data with consistent structure
 */
export function extractCustomerFormData(formData: FormData) {
  return {
    name: getFormStringRequired(formData, 'name'),
    billing_name: getFormString(formData, 'billing_name'),
    street1: getFormString(formData, 'street1'),
    street2: getFormString(formData, 'street2'),
    city: getFormString(formData, 'city'),
    state: getFormString(formData, 'state'),
    zipcode: getFormString(formData, 'zipcode'),
    country: getFormString(formData, 'country'),
    tag: getFormString(formData, 'tag'),
    notes: getFormString(formData, 'notes'),
  }
}

