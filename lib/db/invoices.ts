/**
 * Invoice database operations
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type {
  Invoice,
  InvoiceInsert,
  InvoiceUpdate,
  InvoiceItem,
  InvoiceItemInsert,
} from '@/lib/types/database'
import type { InvoiceListFilter } from '@/lib/utils/filters'
import { getCustomers } from '@/lib/db/customers'

export interface InvoiceWithRelations extends Invoice {
  customer: {
    id: string
    name: string
    billing_name: string | null
    street1: string | null
    street2: string | null
    city: string | null
    state: string | null
    zipcode: string | null
    country: string | null
    tag: string | null
  }
  items: InvoiceItem[]
}

export interface InvoiceFilters {
  customerId?: string
  year?: number
  status?: string
  paid?: boolean
  currency?: string
  search?: string
}

export async function getInvoices(filters?: InvoiceFilters): Promise<InvoiceWithRelations[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase.from('invoices').select(
    `
      *,
      customer:customers(id, name, billing_name, street1, street2, city, state, zipcode, country, is_active),
      items:invoice_items(*)
    `
  )
  query = query.eq('user_id', userId).eq('is_active', true)

  if (filters?.customerId) {
    query = query.eq('customer_id', filters.customerId)
  }

  if (filters?.year) {
    query = query.eq('year', filters.year)
  }

  if (filters?.status) {
    query = query.eq('status', filters.status)
  }

  if (filters?.paid !== undefined) {
    query = query.eq('paid', filters.paid)
  }

  if (filters?.currency) {
    query = query.eq('currency', filters.currency)
  }

  if (filters?.search) {
    query = query.or(
      `invoice_number.ilike.%${filters.search}%,customer:customers.name.ilike.%${filters.search}%`
    )
  }

  query = query.order('issue_date', { ascending: false })

  const { data, error } = await query

  if (error) throw error
  return (data ?? []) as InvoiceWithRelations[]
}

export async function getInvoiceById(id: string): Promise<InvoiceWithRelations> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const baseQuery: any = supabase.from('invoices').select(
    `
      *,
      customer:customers(id, name, billing_name, street1, street2, city, state, zipcode, country, is_active),
      items:invoice_items(*)
    `
  )
  // Allow fetching inactive invoices for detail view (e.g., archived invoices)
  const { data, error } = await (baseQuery as any).eq('id', id).eq('user_id', userId).single()

  if (error) throw error

  // Filter invoice items by is_active (only show active items for active invoices)
  const invoice = data as InvoiceWithRelations
  if (invoice.is_active && invoice.items) {
    invoice.items = invoice.items.filter((item) => item.is_active !== false)
  }

  return invoice
}

export async function createInvoice(
  invoice: Omit<InvoiceInsert, 'user_id'>,
  items: Omit<InvoiceItemInsert, 'invoice_id'>[]
): Promise<InvoiceWithRelations> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Create invoice
  const insertData: InvoiceInsert = { ...invoice, user_id: userId }
  const { data: newInvoice, error: invoiceError } = await (supabase
    .from('invoices')
    .insert(insertData as any)
    .select()
    .single() as any)

  if (invoiceError) throw invoiceError
  if (!newInvoice) throw new Error('Failed to create invoice')

  // Create invoice items
  if (items.length > 0) {
    const itemsToInsert = items.map((item) => ({
      ...item,
      invoice_id: newInvoice.id,
    }))

    const { error: itemsError } = await supabase.from('invoice_items').insert(itemsToInsert as any)

    if (itemsError) {
      // Rollback: delete invoice if items fail
      await supabase.from('invoices').delete().eq('id', newInvoice.id)
      throw itemsError
    }
  }

  // Fetch complete invoice with relations
  return getInvoiceById(newInvoice.id)
}

export async function updateInvoice(
  id: string,
  data: InvoiceUpdate,
  items?: Omit<InvoiceItemInsert, 'invoice_id'>[]
): Promise<InvoiceWithRelations> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Update invoice
  const query: any = (supabase.from('invoices') as any).update({ ...data, updated_at: new Date().toISOString() } as any)
  const { error: updateError } = await query.eq('id', id).eq('user_id', userId)

  if (updateError) throw updateError

  // Update items if provided
  if (items) {
    // Delete existing items
    const deleteQuery: any = supabase.from('invoice_items').delete()
    await deleteQuery.eq('invoice_id', id)

    // Insert new items
    if (items.length > 0) {
      const itemsToInsert = items.map((item) => ({
        ...item,
        invoice_id: id,
      }))

      const { error: itemsError } = await supabase.from('invoice_items').insert(itemsToInsert as any)

      if (itemsError) throw itemsError
    }
  }

  return getInvoiceById(id)
}

export async function deleteInvoice(id: string) {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const deleteQuery: any = supabase.from('invoices').delete()
  const { error } = await deleteQuery.eq('id', id).eq('user_id', userId)

  if (error) throw error
}

/**
 * Get next invoice number (YYYY-XXXX format)
 */
export async function getNextInvoiceNumber(year: number): Promise<string> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('invoice_number')
  const { data, error } = await query.eq('user_id', userId).eq('year', year).eq('is_active', true).eq('document_type', 'invoice').like('invoice_number', `${year}-%`).order('invoice_number', { ascending: false }).limit(1)

  if (error) throw error

  if (!data || data.length === 0) {
    return `${year}-0001`
  }

  const lastNumber = (data[0] as { invoice_number: string }).invoice_number
  const match = lastNumber.match(/^\d{4}-(\d{4})$/)
  if (!match) {
    return `${year}-0001`
  }

  const nextNum = parseInt(match[1], 10) + 1
  return `${year}-${nextNum.toString().padStart(4, '0')}`
}

/**
 * Get filtered invoices based on InvoiceListFilter
 * This function accepts a SupabaseClient to allow for reuse in aggregate queries
 */
export async function getFilteredInvoices(
  filter: InvoiceListFilter,
  supabase: any
): Promise<InvoiceWithRelations[]> {
  const userId = await requireAuth()

  let query: any = supabase.from('invoices').select(
    `
      *,
      customer:customers(id, name, billing_name, street1, street2, city, state, zipcode, country, is_active),
      items:invoice_items(*)
    `
  )
  query = query.eq('user_id', userId)

  // Apply archived mode filter
  if (filter.archivedMode === 'active') {
    query = query.eq('is_active', true)
  } else if (filter.archivedMode === 'archived') {
    query = query.eq('is_active', false)
  }
  // 'all' mode - no is_active filter

  // Year filter (based on issue_date/year) - support array
  if (filter.year && filter.year.length > 0) {
    if (filter.year.length === 1) {
      query = query.eq('year', filter.year[0])
    } else {
      query = query.in('year', filter.year)
    }
  }

  // Quarter filter (based on creation_quarter) - support array
  if (filter.quarter && filter.quarter.length > 0) {
    if (filter.quarter.length === 1) {
      query = query.eq('creation_quarter', filter.quarter[0])
    } else {
      query = query.in('creation_quarter', filter.quarter)
    }
  }

  // Customer filter - support array
  if (filter.customerId && filter.customerId.length > 0) {
    if (filter.customerId.length === 1) {
      query = query.eq('customer_id', filter.customerId[0])
    } else {
      query = query.in('customer_id', filter.customerId)
    }
  }

  // Status filter - support array
  if (filter.status && filter.status.length > 0) {
    if (filter.status.length === 1) {
      query = query.eq('status', filter.status[0])
    } else {
      query = query.in('status', filter.status)
    }
  }

  // Currency filter - support array
  if (filter.currency && filter.currency.length > 0) {
    if (filter.currency.length === 1) {
      query = query.eq('currency', filter.currency[0])
    } else {
      query = query.in('currency', filter.currency)
    }
  }

  // Note: Search filter is applied post-query because we need to search across
  // invoice_number, customer name (nested relation), and tags (array)
  // Supabase doesn't easily support searching nested relations in a single query

  query = query.order('issue_date', { ascending: false })

  const { data, error } = await query

  if (error) throw error

  // Post-filter for search
  let results = (data ?? []) as InvoiceWithRelations[]

  // Apply search filter if present
  if (filter.search && filter.search.trim()) {
    const searchLower = filter.search.toLowerCase()
    results = results.filter((invoice) => {
      // Check invoice_number
      if (invoice.invoice_number.toLowerCase().includes(searchLower)) return true
      // Check customer name
      if (invoice.customer?.name.toLowerCase().includes(searchLower)) return true
      // Check tags array
      if (invoice.tags && invoice.tags.some((tag) => tag.toLowerCase().includes(searchLower))) {
        return true
      }
      return false
    })
  }

  return results
}

/**
 * Invoice list aggregates for stats bar
 */
export interface InvoiceListAggregates {
  totalCount: number
  totalAmount: number
  totalPaidAmount: number
  totalOutstandingAmount: number
  averageInvoiceValue: number | null
}

/**
 * Get aggregated stats for filtered invoices
 */
export async function getInvoiceListAggregates(
  filter: InvoiceListFilter,
  supabase: any
): Promise<InvoiceListAggregates> {
  const userId = await requireAuth()

  // Build the same filter query as getFilteredInvoices
  let query: any = supabase.from('invoices').select('order_total, status, paid')
  query = query.eq('user_id', userId)

  // Apply archived mode filter
  if (filter.archivedMode === 'active') {
    query = query.eq('is_active', true)
  } else if (filter.archivedMode === 'archived') {
    query = query.eq('is_active', false)
  }
  // 'all' mode - no is_active filter

  // Year filter - support array
  if (filter.year && filter.year.length > 0) {
    if (filter.year.length === 1) {
      query = query.eq('year', filter.year[0])
    } else {
      query = query.in('year', filter.year)
    }
  }

  // Quarter filter - support array
  if (filter.quarter && filter.quarter.length > 0) {
    if (filter.quarter.length === 1) {
      query = query.eq('creation_quarter', filter.quarter[0])
    } else {
      query = query.in('creation_quarter', filter.quarter)
    }
  }

  // Customer filter - support array
  if (filter.customerId && filter.customerId.length > 0) {
    if (filter.customerId.length === 1) {
      query = query.eq('customer_id', filter.customerId[0])
    } else {
      query = query.in('customer_id', filter.customerId)
    }
  }

  // Status filter - support array
  if (filter.status && filter.status.length > 0) {
    if (filter.status.length === 1) {
      query = query.eq('status', filter.status[0])
    } else {
      query = query.in('status', filter.status)
    }
  }

  // Currency filter - support array
  if (filter.currency && filter.currency.length > 0) {
    if (filter.currency.length === 1) {
      query = query.eq('currency', filter.currency[0])
    } else {
      query = query.in('currency', filter.currency)
    }
  }

  // For search, we need to fetch and filter in memory
  // This is a limitation of Supabase's search capabilities
  const { data, error } = await query

  if (error) throw error

  let invoices = (data ?? []) as Array<{
    order_total: number
    status: string
    paid: boolean | null
    invoice_number?: string
    customer?: { name: string } | null
    tags?: string[] | null
  }>

  // Apply search filter if present
  if (filter.search && filter.search.trim()) {
    const searchLower = filter.search.toLowerCase()
    // We need to fetch full invoice data for search
    const fullQuery: any = supabase.from('invoices').select(
      'invoice_number, order_total, status, paid, customer:customers(name), tags'
    )
    let fullQueryFiltered: any = fullQuery.eq('user_id', userId)

    if (filter.year && filter.year.length > 0) {
      if (filter.year.length === 1) {
        fullQueryFiltered = fullQueryFiltered.eq('year', filter.year[0])
      } else {
        fullQueryFiltered = fullQueryFiltered.in('year', filter.year)
      }
    }
    if (filter.quarter && filter.quarter.length > 0) {
      if (filter.quarter.length === 1) {
        fullQueryFiltered = fullQueryFiltered.eq('creation_quarter', filter.quarter[0])
      } else {
        fullQueryFiltered = fullQueryFiltered.in('creation_quarter', filter.quarter)
      }
    }
    if (filter.customerId && filter.customerId.length > 0) {
      if (filter.customerId.length === 1) {
        fullQueryFiltered = fullQueryFiltered.eq('customer_id', filter.customerId[0])
      } else {
        fullQueryFiltered = fullQueryFiltered.in('customer_id', filter.customerId)
      }
    }
    if (filter.status && filter.status.length > 0) {
      if (filter.status.length === 1) {
        fullQueryFiltered = fullQueryFiltered.eq('status', filter.status[0])
      } else {
        fullQueryFiltered = fullQueryFiltered.in('status', filter.status)
      }
    }
    if (filter.currency && filter.currency.length > 0) {
      if (filter.currency.length === 1) {
        fullQueryFiltered = fullQueryFiltered.eq('currency', filter.currency[0])
      } else {
        fullQueryFiltered = fullQueryFiltered.in('currency', filter.currency)
      }
    }

    // Apply archived mode filter
    if (filter.archivedMode === 'active') {
      fullQueryFiltered = fullQueryFiltered.eq('is_active', true)
    } else if (filter.archivedMode === 'archived') {
      fullQueryFiltered = fullQueryFiltered.eq('is_active', false)
    }
    // 'all' mode - no is_active filter
    const { data: fullData } = await fullQueryFiltered
    invoices = (fullData ?? []).filter((inv: any) => {
      if (inv.invoice_number?.toLowerCase().includes(searchLower)) return true
      if (inv.customer?.name?.toLowerCase().includes(searchLower)) return true
      if (inv.tags?.some((tag: string) => tag.toLowerCase().includes(searchLower))) return true
      return false
    }) as typeof invoices
  }

  const totalCount = invoices.length
  const totalAmount = invoices.reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const totalPaidAmount = invoices
    .filter((inv) => inv.status === 'paid' || inv.paid === true)
    .reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const totalOutstandingAmount = invoices
    .filter((inv) => inv.status === 'unpaid' || inv.status === 'overdue' || inv.paid === false)
    .reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const averageInvoiceValue = totalCount > 0 ? totalAmount / totalCount : null

  return {
    totalCount,
    totalAmount,
    totalPaidAmount,
    totalOutstandingAmount,
    averageInvoiceValue,
  }
}

/**
 * Get available years from invoices (for year filter dropdown)
 */
export async function getAvailableInvoiceYears(): Promise<number[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('year')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true)

  if (error) throw error

  const yearsSet = new Set<number>()
    ; (data ?? []).forEach((invoice: any) => {
      const year = (invoice as { year: number }).year
      if (year) yearsSet.add(year)
    })

  return Array.from(yearsSet).sort((a, b) => b - a) // Sort descending
}

/**
 * Get available currencies from invoices (for currency filter dropdown)
 */
export async function getAvailableCurrencies(): Promise<string[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('currency')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).not('currency', 'is', null)

  if (error) throw error

  const currenciesSet = new Set<string>()
    ; (data ?? []).forEach((invoice: any) => {
      const currency = (invoice as { currency: string | null }).currency
      if (currency) currenciesSet.add(currency)
    })

  return Array.from(currenciesSet).sort()
}

/**
 * Get available tags from invoices (for tag filter dropdown)
 */
export async function getAvailableTags(): Promise<string[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('tags')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).not('tags', 'is', null)

  if (error) throw error

  const tagsSet = new Set<string>()
    ; (data ?? []).forEach((invoice: any) => {
      const tags = (invoice as { tags: string[] | null }).tags
      if (tags && Array.isArray(tags)) {
        tags.forEach((tag) => {
          if (tag) tagsSet.add(tag)
        })
      }
    })

  return Array.from(tagsSet).sort()
}

/**
 * Get available statuses (static list based on schema)
 */
export function getAvailableStatuses(): string[] {
  return ['draft', 'sent', 'paid', 'unpaid', 'overdue']
}

/**
 * Facet counts for filter options
 * These show how many invoices match each option given the current filters
 */
export interface InvoiceFacetCounts {
  years: Array<{ year: number; count: number }>
  quarters: Array<{ quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4'; count: number }>
  customers: Array<{ customerId: string; customerName: string; count: number }>
  statuses: Array<{ status: string; count: number }>
  currencies: Array<{ currency: string; count: number }>
}

/**
 * Get facet counts for all filter options
 * Counts are based on current filter state (excluding the facet being counted)
 */
export async function getInvoiceFacetCounts(
  filter: InvoiceListFilter,
  supabase: any
): Promise<InvoiceFacetCounts> {
  const userId = await requireAuth()

  // Build base query with all filters EXCEPT the one we're counting
  // We'll create separate queries for each facet

  // Helper to build filter query excluding a specific facet
  const buildFilterQuery = (excludeFacet?: string) => {
    let query: any = supabase.from('invoices').select('id, year, creation_quarter, customer_id, status, currency, tags, invoice_number, customer:customers(name)')
    query = query.eq('user_id', userId)

    // Apply archived mode filter
    if (filter.archivedMode === 'active') {
      query = query.eq('is_active', true)
    } else if (filter.archivedMode === 'archived') {
      query = query.eq('is_active', false)
    }
    // 'all' mode - no is_active filter

    // Apply all filters except the excluded one
    if (excludeFacet !== 'year' && filter.year && filter.year.length > 0) {
      if (filter.year.length === 1) {
        query = query.eq('year', filter.year[0])
      } else {
        query = query.in('year', filter.year)
      }
    }

    if (excludeFacet !== 'quarter' && filter.quarter && filter.quarter.length > 0) {
      if (filter.quarter.length === 1) {
        query = query.eq('creation_quarter', filter.quarter[0])
      } else {
        query = query.in('creation_quarter', filter.quarter)
      }
    }

    if (excludeFacet !== 'customerId' && filter.customerId && filter.customerId.length > 0) {
      if (filter.customerId.length === 1) {
        query = query.eq('customer_id', filter.customerId[0])
      } else {
        query = query.in('customer_id', filter.customerId)
      }
    }

    if (excludeFacet !== 'status' && filter.status && filter.status.length > 0) {
      if (filter.status.length === 1) {
        query = query.eq('status', filter.status[0])
      } else {
        query = query.in('status', filter.status)
      }
    }

    if (excludeFacet !== 'currency' && filter.currency && filter.currency.length > 0) {
      if (filter.currency.length === 1) {
        query = query.eq('currency', filter.currency[0])
      } else {
        query = query.in('currency', filter.currency)
      }
    }

    // Search filter (post-processed)
    return query
  }

  // Get all invoices matching current filters (for counting)
  const baseQuery = buildFilterQuery()
  const { data: allInvoices, error } = await baseQuery

  if (error) throw error

  let invoices = (allInvoices ?? []) as Array<{
    id: string
    year: number
    creation_quarter: string | null
    customer_id: string
    status: string
    currency: string | null
    tags: string[] | null
    invoice_number?: string
    customer?: { name: string } | null
  }>

  // Apply search filter if present
  if (filter.search && filter.search.trim()) {
    const searchLower = filter.search.toLowerCase()
    invoices = invoices.filter((inv) => {
      if (inv.invoice_number?.toLowerCase().includes(searchLower)) return true
      if (inv.customer?.name?.toLowerCase().includes(searchLower)) return true
      if (inv.tags?.some((tag: string) => tag.toLowerCase().includes(searchLower))) return true
      return false
    })
  }

  // Count years
  const yearCounts = new Map<number, number>()
  invoices.forEach((inv) => {
    const count = yearCounts.get(inv.year) || 0
    yearCounts.set(inv.year, count + 1)
  })

  // Count quarters
  const quarterCounts = new Map<string, number>()
  invoices.forEach((inv) => {
    if (inv.creation_quarter) {
      const count = quarterCounts.get(inv.creation_quarter) || 0
      quarterCounts.set(inv.creation_quarter, count + 1)
    }
  })

  // Count customers
  const customerCounts = new Map<string, { name: string; count: number }>()
  invoices.forEach((inv) => {
    const existing = customerCounts.get(inv.customer_id)
    if (existing) {
      existing.count += 1
    } else {
      customerCounts.set(inv.customer_id, {
        name: inv.customer?.name || 'Unknown',
        count: 1,
      })
    }
  })

  // Count statuses
  const statusCounts = new Map<string, number>()
  invoices.forEach((inv) => {
    const count = statusCounts.get(inv.status) || 0
    statusCounts.set(inv.status, count + 1)
  })

  // Count currencies
  const currencyCounts = new Map<string, number>()
  invoices.forEach((inv) => {
    if (inv.currency) {
      const count = currencyCounts.get(inv.currency) || 0
      currencyCounts.set(inv.currency, count + 1)
    }
  })

  // Get available options to ensure all are included (even with 0 count)
  const availableYears = await getAvailableInvoiceYears()
  const availableCurrencies = await getAvailableCurrencies()
  const availableStatuses = getAvailableStatuses()
  const customers = await getCustomers()

  return {
    years: availableYears.map((year) => ({
      year,
      count: yearCounts.get(year) || 0,
    })),
    quarters: [
      { quarter: 'Q1' as const, count: quarterCounts.get('Q1') || 0 },
      { quarter: 'Q2' as const, count: quarterCounts.get('Q2') || 0 },
      { quarter: 'Q3' as const, count: quarterCounts.get('Q3') || 0 },
      { quarter: 'Q4' as const, count: quarterCounts.get('Q4') || 0 },
    ],
    customers: customers.map((customer: { id: string; name: string }) => ({
      customerId: customer.id,
      customerName: customer.name,
      count: customerCounts.get(customer.id)?.count || 0,
    })),
    statuses: availableStatuses.map((status) => ({
      status,
      count: statusCounts.get(status) || 0,
    })),
    currencies: availableCurrencies.map((currency) => ({
      currency,
      count: currencyCounts.get(currency) || 0,
    })),
  }
}
