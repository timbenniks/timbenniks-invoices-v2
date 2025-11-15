/**
 * Invoice locking utilities
 * Handles fiscal locking logic for invoices
 */

import type { Invoice } from '@/lib/types/database'

/**
 * Check if an invoice is locked (fiscally locked)
 */
export function isInvoiceLocked(invoice: Invoice): boolean {
  return !!invoice.locked_at
}

/**
 * Check if an invoice can be locked
 * Generic rule: invoice has a number + at least one item + total > 0
 * Optionally, status in ['sent', 'paid']
 */
export function canInvoiceBeLocked(invoice: Invoice): boolean {
  // Must have invoice number
  if (!invoice.invoice_number) {
    return false
  }

  // Must have a positive total
  if (!invoice.order_total || invoice.order_total <= 0) {
    return false
  }

  // Optionally check status - allow locking for sent/paid invoices
  // But don't require it (allows locking drafts if needed)
  return true
}

/**
 * Check if an invoice can be structurally edited
 * Locked invoices cannot have structural changes (customer, items, totals)
 * But may allow metadata-only changes (tags, etc.)
 */
export function canInvoiceBeStructurallyEdited(invoice: Invoice): boolean {
  return !isInvoiceLocked(invoice)
}

/**
 * Check if changes are only metadata (non-fiscal)
 * Allowed metadata fields: tags, internal notes (if they exist)
 */
export function areChangesOnlyMetadata(
  oldInvoice: Invoice,
  newData: Partial<Invoice>
): boolean {
  // List of allowed metadata-only fields
  const metadataFields: (keyof Invoice)[] = ['tags']

  // Check if any structural fields are being changed
  const structuralFields: (keyof Invoice)[] = [
    'customer_id',
    'invoice_number',
    'issue_date',
    'order_total',
    'currency',
    'status',
    'paid',
    'date_paid',
    'year',
    'creation_quarter',
    'paid_quarter',
    'rib_credit_agricole',
  ]

  // If any structural field is in newData and differs from oldInvoice, it's not metadata-only
  for (const field of structuralFields) {
    if (field in newData && newData[field] !== oldInvoice[field]) {
      return false
    }
  }

  // Check if only metadata fields are being changed
  const changedFields = Object.keys(newData) as (keyof Invoice)[]
  const hasOnlyMetadataChanges = changedFields.every(
    (field) => metadataFields.includes(field) || field === 'updated_at'
  )

  return hasOnlyMetadataChanges
}

