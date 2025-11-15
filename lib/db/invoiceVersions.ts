/**
 * Invoice version database operations
 * Server-only functions for creating and retrieving invoice versions
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { InvoiceVersion, InvoiceVersionInsert, Json } from '@/lib/types/database'
import type { InvoiceWithRelations } from './invoices'
import { getInvoiceById } from './invoices'

export type CreateInvoiceVersionReason =
  | 'created'
  | 'updated'
  | 'status_changed'
  | 'deleted'
  | 'restored'

export interface InvoiceVersionSnapshot {
  invoice: {
    id: string
    invoice_number: string
    issue_date: string
    year: number
    order_total: number
    currency: string | null
    status: string
    paid: boolean | null
    date_paid: string | null
    creation_quarter: string | null
    paid_quarter: string | null
    tags: string[] | null
    rib_credit_agricole: boolean | null
    pdf_filename: string | null
    is_active: boolean
    created_at: string | null
    updated_at: string | null
    deleted_at: string | null
    customer_id: string
    user_id: string
    document_type: string
    locked_at: string | null
    original_invoice_id: string | null
  }
  items: Array<{
    id: string
    invoice_id: string
    description: string
    quantity: number | null
    unit_price: number
    line_total: number
    sort_order: number | null
    is_active: boolean
    created_at: string | null
    updated_at: string | null
    deleted_at: string | null
  }>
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
}

/**
 * Creates a new invoice version snapshot
 */
export async function createInvoiceVersion(
  invoiceId: string,
  reason: CreateInvoiceVersionReason
): Promise<InvoiceVersion> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Fetch invoice with relations
  const invoice = await getInvoiceById(invoiceId)

  // Verify user owns this invoice (RLS should handle this, but double-check)
  if (invoice.user_id !== userId) {
    throw new Error('Unauthorized: Invoice does not belong to user')
  }

  // Build snapshot
  const snapshot: InvoiceVersionSnapshot = {
    invoice: {
      id: invoice.id,
      invoice_number: invoice.invoice_number,
      issue_date: invoice.issue_date,
      year: invoice.year,
      order_total: invoice.order_total,
      currency: invoice.currency,
      status: invoice.status,
      paid: invoice.paid,
      date_paid: invoice.date_paid,
      creation_quarter: invoice.creation_quarter,
      paid_quarter: invoice.paid_quarter,
      tags: invoice.tags,
      rib_credit_agricole: invoice.rib_credit_agricole,
      pdf_filename: invoice.pdf_filename,
      is_active: invoice.is_active,
      created_at: invoice.created_at,
      updated_at: invoice.updated_at,
      deleted_at: invoice.deleted_at,
      customer_id: invoice.customer_id,
      user_id: invoice.user_id,
      document_type: invoice.document_type,
      locked_at: invoice.locked_at,
      original_invoice_id: invoice.original_invoice_id,
    },
    items: (invoice.items || []).map((item) => ({
      id: item.id,
      invoice_id: item.invoice_id,
      description: item.description,
      quantity: item.quantity,
      unit_price: item.unit_price,
      line_total: item.line_total,
      sort_order: item.sort_order,
      is_active: item.is_active,
      created_at: item.created_at,
      updated_at: item.updated_at,
      deleted_at: item.deleted_at,
    })),
    customer: {
      id: invoice.customer.id,
      name: invoice.customer.name,
      billing_name: invoice.customer.billing_name,
      street1: invoice.customer.street1,
      street2: invoice.customer.street2,
      city: invoice.customer.city,
      state: invoice.customer.state,
      zipcode: invoice.customer.zipcode,
      country: invoice.customer.country,
      tag: invoice.customer.tag || null,
    },
  }

  // Determine next version number
  const { data: existingVersions, error: versionError } = await (supabase
    .from('invoice_versions')
    .select('version_number')
    .eq('invoice_id', invoiceId)
    .eq('user_id', userId)
    .order('version_number', { ascending: false })
    .limit(1) as any)

  if (versionError) throw versionError

  const nextVersionNumber =
    existingVersions && existingVersions.length > 0
      ? (existingVersions[0] as { version_number: number }).version_number + 1
      : 1

  // Insert version
  const insertData: InvoiceVersionInsert = {
    user_id: userId,
    invoice_id: invoiceId,
    version_number: nextVersionNumber,
    snapshot: snapshot as unknown as Json,
    status_at_version: invoice.status,
    total_at_version: invoice.order_total,
    reason,
  }

  const { data: newVersion, error: insertError } = await (supabase
    .from('invoice_versions')
    .insert(insertData as any)
    .select()
    .single() as any)

  if (insertError) throw insertError
  if (!newVersion) throw new Error('Failed to create invoice version')

  return newVersion as InvoiceVersion
}

/**
 * Gets all versions for an invoice, ordered by version_number DESC
 */
export async function getInvoiceVersions(
  invoiceId: string
): Promise<InvoiceVersion[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const { data, error } = await (supabase
    .from('invoice_versions')
    .select('*')
    .eq('invoice_id', invoiceId)
    .eq('user_id', userId)
    .order('version_number', { ascending: false }) as any)

  if (error) throw error
  return (data ?? []) as InvoiceVersion[]
}

/**
 * Gets a specific version by version number
 */
export async function getInvoiceVersionByNumber(
  invoiceId: string,
  versionNumber: number
): Promise<InvoiceVersion | null> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const { data, error } = await (supabase
    .from('invoice_versions')
    .select('*')
    .eq('invoice_id', invoiceId)
    .eq('version_number', versionNumber)
    .eq('user_id', userId)
    .single() as any)

  if (error) {
    // If no rows found, return null
    if (error.code === 'PGRST116') {
      return null
    }
    throw error
  }

  return data as InvoiceVersion
}

/**
 * Gets the latest version number for an invoice
 */
export async function getLatestVersionNumber(
  invoiceId: string
): Promise<number> {
  const versions = await getInvoiceVersions(invoiceId)
  if (versions.length === 0) return 0
  return versions[0].version_number
}

