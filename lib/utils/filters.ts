/**
 * Invoice list filter utilities
 * Handles parsing and serialization of URL search params to filter objects
 */

export type InvoiceArchivedMode = 'active' | 'archived' | 'all'

export interface InvoiceListFilter {
  year?: number[]
  quarter?: ('Q1' | 'Q2' | 'Q3' | 'Q4')[]
  customerId?: string[]
  status?: string[]
  currency?: string[]
  search?: string
  archivedMode: InvoiceArchivedMode
}

/**
 * Parse URL search params into InvoiceListFilter
 */
export function parseInvoiceListFilter(
  searchParams: { [key: string]: string | string[] | undefined }
): InvoiceListFilter {
  const filter: InvoiceListFilter = {
    archivedMode: 'active', // Default to active
  }

  // Archived mode - single value
  const archivedParam = searchParams.archived
  if (archivedParam && typeof archivedParam === 'string') {
    const validModes: InvoiceArchivedMode[] = ['active', 'archived', 'all']
    if (validModes.includes(archivedParam as InvoiceArchivedMode)) {
      filter.archivedMode = archivedParam as InvoiceArchivedMode
    }
  }

  // Year - support array
  const yearParam = searchParams.year
  if (yearParam) {
    const years = Array.isArray(yearParam) ? yearParam : [yearParam]
    const parsedYears = years
      .map((y) => parseInt(y, 10))
      .filter((y) => !isNaN(y))
    if (parsedYears.length > 0) {
      filter.year = parsedYears
    }
  }

  // Quarter - support array
  const quarterParam = searchParams.quarter
  if (quarterParam) {
    const quarters = Array.isArray(quarterParam) ? quarterParam : [quarterParam]
    const validQuarters = quarters.filter((q) =>
      ['Q1', 'Q2', 'Q3', 'Q4'].includes(q)
    ) as ('Q1' | 'Q2' | 'Q3' | 'Q4')[]
    if (validQuarters.length > 0) {
      filter.quarter = validQuarters
    }
  }

  // Customer ID - support array
  const customerIdParam = searchParams.customerId
  if (customerIdParam) {
    const customerIds = Array.isArray(customerIdParam)
      ? customerIdParam
      : [customerIdParam]
    if (customerIds.length > 0) {
      filter.customerId = customerIds
    }
  }

  // Status - support array
  const statusParam = searchParams.status
  if (statusParam) {
    const statuses = Array.isArray(statusParam) ? statusParam : [statusParam]
    if (statuses.length > 0) {
      filter.status = statuses
    }
  }

  // Currency - support array
  const currencyParam = searchParams.currency
  if (currencyParam) {
    const currencies = Array.isArray(currencyParam)
      ? currencyParam
      : [currencyParam]
    if (currencies.length > 0) {
      filter.currency = currencies
    }
  }

  // Search - single value
  const searchParam = searchParams.search
  if (searchParam && typeof searchParam === 'string' && searchParam.trim()) {
    filter.search = searchParam.trim()
  }

  return filter
}

/**
 * Serialize InvoiceListFilter to URL search params
 */
export function serializeInvoiceListFilter(filter: InvoiceListFilter): URLSearchParams {
  const params = new URLSearchParams()

  // Only include archived param if not 'active' (to keep URLs clean)
  if (filter.archivedMode && filter.archivedMode !== 'active') {
    params.set('archived', filter.archivedMode)
  }

  if (filter.year && filter.year.length > 0) {
    filter.year.forEach((y) => params.append('year', y.toString()))
  }

  if (filter.quarter && filter.quarter.length > 0) {
    filter.quarter.forEach((q) => params.append('quarter', q))
  }

  if (filter.customerId && filter.customerId.length > 0) {
    filter.customerId.forEach((id) => params.append('customerId', id))
  }

  if (filter.status && filter.status.length > 0) {
    filter.status.forEach((s) => params.append('status', s))
  }

  if (filter.currency && filter.currency.length > 0) {
    filter.currency.forEach((c) => params.append('currency', c))
  }

  if (filter.search) {
    params.set('search', filter.search)
  }

  return params
}

/**
 * Check if a filter has any active filters
 */
export function hasActiveFilters(filter: InvoiceListFilter): boolean {
  return !!(
    (filter.year && filter.year.length > 0) ||
    (filter.quarter && filter.quarter.length > 0) ||
    (filter.customerId && filter.customerId.length > 0) ||
    (filter.status && filter.status.length > 0) ||
    (filter.currency && filter.currency.length > 0) ||
    filter.search
  )
}

