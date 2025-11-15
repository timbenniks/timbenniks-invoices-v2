/**
 * Invoice form data parsing utilities
 * Centralized parsing logic to eliminate duplication
 */

import type { InvoiceItemInsert } from '@/lib/types/database'
import { getQuarterStringFromDateString } from './date'

export interface ParsedInvoiceFormData {
  customerId: string
  invoiceNumber: string
  issueDate: string
  orderTotal: number
  currency: string
  status: string
  paid: boolean | null
  datePaid: string | null
  ribId: string | null
  ribCreditAgricole: boolean | null // Deprecated, kept for backward compatibility
  tags: string[] | null
  lineItems: Omit<InvoiceItemInsert, 'invoice_id'>[]
  year: number
  creationQuarter: string
  paidQuarter: string | null
}

/**
 * Parse invoice form data from FormData
 */
export function parseInvoiceFormData(formData: FormData): ParsedInvoiceFormData {
  const customerId = formData.get('customer_id') as string
  const invoiceNumber = formData.get('invoice_number') as string
  const issueDate = formData.get('issue_date') as string
  const orderTotal = formData.get('order_total') as string
  const currency = formData.get('currency') as string | null
  const status = formData.get('status') as string | null
  const paid = formData.get('paid') === 'true'
  const datePaid = formData.get('date_paid') as string | null
  const ribId = (formData.get('rib_id') as string) || null
  const ribCreditAgricole = formData.get('rib_credit_agricole') === 'true' // Deprecated
  const tagsJson = formData.get('tags') as string | null
  const lineItemsJson = formData.get('line_items') as string | null

  const issueDateObj = new Date(issueDate)
  const year = issueDateObj.getFullYear()
  const creationQuarter = getQuarterStringFromDateString(issueDate)

  // Calculate paid quarter if date_paid is provided
  let paidQuarter: string | null = null
  if (datePaid) {
    paidQuarter = getQuarterStringFromDateString(datePaid)
  }

  // Parse tags
  let tagsArray: string[] | null = null
  if (tagsJson) {
    try {
      tagsArray = JSON.parse(tagsJson)
    } catch {
      tagsArray = tagsJson.split(',').map((tag) => tag.trim()).filter(Boolean)
    }
  }

  // Parse line items (without invoice_id - it will be added by createInvoice/updateInvoice)
  let lineItems: Omit<InvoiceItemInsert, 'invoice_id'>[] = []
  if (lineItemsJson) {
    try {
      const parsedItems = JSON.parse(lineItemsJson) as Array<{
        description: string
        quantity: number
        unit_price: number
        line_total: number
        sort_order: number
      }>
      lineItems = parsedItems
        .filter((item) => item.description.trim() !== '')
        .map((item) => ({
          description: item.description.trim(),
          quantity: item.quantity || 1,
          unit_price: item.unit_price,
          line_total: item.line_total,
          sort_order: item.sort_order || 0,
        }))
    } catch (error) {
      console.error('Error parsing line items:', error)
    }
  }

  // Calculate total from line items if they exist, otherwise use provided total
  const calculatedTotal =
    lineItems.length > 0
      ? lineItems.reduce((sum, item) => sum + item.line_total, 0)
      : parseFloat(orderTotal)

  return {
    customerId,
    invoiceNumber: invoiceNumber.trim(),
    issueDate,
    orderTotal: calculatedTotal,
    currency: currency?.trim() || 'EUR',
    status: status?.trim() || 'draft',
    paid: paid || null,
    datePaid: datePaid?.trim() || null,
    ribId: ribId?.trim() || null,
    ribCreditAgricole: ribCreditAgricole || null, // Deprecated
    tags: tagsArray && tagsArray.length > 0 ? tagsArray : null,
    lineItems,
    year,
    creationQuarter,
    paidQuarter,
  }
}

/**
 * Validate invoice form data
 */
export function validateInvoiceFormData(data: ParsedInvoiceFormData): { error?: string } {
  if (!data.customerId || data.customerId === '') {
    return { error: 'Customer is required' }
  }
  if (!data.invoiceNumber || data.invoiceNumber.trim() === '') {
    return { error: 'Invoice number is required' }
  }
  if (!data.issueDate) {
    return { error: 'Issue date is required' }
  }
  if (isNaN(data.orderTotal)) {
    return { error: 'Valid total amount is required' }
  }
  return {}
}

