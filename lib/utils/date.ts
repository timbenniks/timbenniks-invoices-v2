/**
 * Date and quarter utilities
 * Centralized date calculations to eliminate duplication
 */

/**
 * Format a date string to a readable format (e.g., "Jan 1, 2024")
 */
export function formatDate(dateString: string): string {
  const date = new Date(dateString)
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

/**
 * Calculate quarter number (1-4) from month (1-12)
 */
export function getQuarterFromMonth(month: number): number {
  if (month <= 3) return 1
  if (month <= 6) return 2
  if (month <= 9) return 3
  return 4
}

/**
 * Calculate quarter string (e.g., "Q1 2024") from date
 */
export function getQuarterString(date: Date): string {
  const year = date.getFullYear()
  const month = date.getMonth() + 1
  const quarter = getQuarterFromMonth(month)
  return `Q${quarter} ${year}`
}

/**
 * Calculate quarter string from date string
 */
export function getQuarterStringFromDateString(dateString: string): string {
  return getQuarterString(new Date(dateString))
}

/**
 * Check if a date matches the given filter
 */
export function matchesDateFilter(
  date: Date | string,
  filter?: { year?: number; quarter?: string }
): boolean {
  if (!filter) return true

  const dateObj = typeof date === 'string' ? new Date(date) : date
  const year = dateObj.getFullYear()
  const month = dateObj.getMonth() + 1

  if (filter.year && year !== filter.year) return false

  if (filter.quarter) {
    const quarterNum = getQuarterFromMonth(month)
    const expectedQuarter = parseInt(filter.quarter.replace('Q', ''))
    if (quarterNum !== expectedQuarter) return false
  }

  return true
}

/**
 * Filter invoices by payment date
 */
export function filterByPaymentDate<T extends { date_paid: string | null }>(
  invoices: T[],
  filter?: { year?: number; quarter?: string }
): T[] {
  if (!filter) return invoices

  return invoices.filter((invoice) => {
    if (!invoice.date_paid) return false
    return matchesDateFilter(invoice.date_paid, filter)
  })
}
