/**
 * Server action utilities
 * Common patterns for server actions to reduce repetition
 */

/**
 * Standard server action result type
 */
export type ActionResult<T = void> =
  | { success: true; data?: T }
  | { success: false; error: string }

/**
 * Wrap a server action with consistent error handling
 */
export async function withErrorHandling<T>(
  action: () => Promise<T>,
  errorMessage = 'An error occurred'
): Promise<ActionResult<T>> {
  try {
    const data = await action()
    return { success: true, data }
  } catch (error) {
    const message = error instanceof Error ? error.message : errorMessage
    console.error('Server action error:', error)
    return { success: false, error: message }
  }
}

/**
 * Validate required fields from an object
 */
export function validateRequired<T extends Record<string, unknown>>(
  data: T,
  requiredFields: (keyof T)[]
): { valid: true } | { valid: false; error: string } {
  for (const field of requiredFields) {
    const value = data[field]
    if (value === null || value === undefined || value === '') {
      return { valid: false, error: `${String(field)} is required` }
    }
  }
  return { valid: true }
}

