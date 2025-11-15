/**
 * Invoice export database operations
 * Fetches invoices for Excel export with flattened structure
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { InvoiceListFilter } from '@/lib/utils/filters'

export type InvoiceExportRow = {
  // Flattened view for Excel
  invoice_number: string | null
  issue_date: string | null
  date_paid: string | null
  status: string | null
  currency: string | null
  order_total: number | null
  year: number | null
  creation_quarter: string | null
  paid_quarter: string | null
  customer_name: string | null
  customer_tag: string | null
  tags: string | null // comma-separated
  is_active: boolean
  document_type: string | null // 'invoice' | 'credit_note'
  locked_at: string | null
  archived: boolean
}

const MAX_EXPORT_ROWS = 5000

/**
 * Get invoices for export based on InvoiceListFilter
 * Returns flattened rows suitable for Excel export
 */
export async function getInvoicesForExport(
  filter: InvoiceListFilter
): Promise<InvoiceExportRow[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Build query similar to getFilteredInvoices but simplified for export
  let query: any = supabase.from('invoices').select(
    `
      invoice_number,
      issue_date,
      date_paid,
      status,
      currency,
      order_total,
      year,
      creation_quarter,
      paid_quarter,
      tags,
      is_active,
      document_type,
      locked_at,
      customer:customers (
        name,
        tag
      )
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

  query = query.order('issue_date', { ascending: false }).limit(MAX_EXPORT_ROWS)

  const { data, error } = await query

  if (error) throw error

  // Post-filter for search (same logic as getFilteredInvoices)
  let results = (data ?? []) as Array<{
    invoice_number: string | null
    issue_date: string | null
    date_paid: string | null
    status: string | null
    currency: string | null
    order_total: number | null
    year: number | null
    creation_quarter: string | null
    paid_quarter: string | null
    tags: string[] | null
    is_active: boolean
    document_type: string | null
    locked_at: string | null
    customer: { name: string; tag: string | null } | null
  }>

  // Apply search filter if present
  if (filter.search && filter.search.trim()) {
    const searchLower = filter.search.toLowerCase()
    results = results.filter((invoice) => {
      // Check invoice_number
      if (invoice.invoice_number?.toLowerCase().includes(searchLower)) return true
      // Check customer name
      if (invoice.customer?.name.toLowerCase().includes(searchLower)) return true
      // Check tags array
      if (invoice.tags && invoice.tags.some((tag) => tag.toLowerCase().includes(searchLower))) {
        return true
      }
      return false
    })
  }

  // Transform to export format
  return results.map((row): InvoiceExportRow => {
    const tagsArray = row.tags ?? []
    const tagsJoined = Array.isArray(tagsArray) ? tagsArray.join(', ') : ''

    return {
      invoice_number: row.invoice_number ?? null,
      issue_date: row.issue_date ?? null,
      date_paid: row.date_paid ?? null,
      status: row.status ?? null,
      currency: row.currency ?? null,
      order_total: row.order_total ?? null,
      year: row.year ?? null,
      creation_quarter: row.creation_quarter ?? null,
      paid_quarter: row.paid_quarter ?? null,
      customer_name: row.customer?.name ?? null,
      customer_tag: row.customer?.tag ?? null,
      tags: tagsJoined,
      is_active: row.is_active ?? true,
      document_type: row.document_type ?? 'invoice',
      locked_at: row.locked_at ?? null,
      archived: !row.is_active,
    }
  })
}

