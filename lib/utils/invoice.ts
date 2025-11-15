/**
 * Invoice utility functions
 * Shared functions for invoice-related operations
 */

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'unpaid' | 'overdue'

/**
 * Get status badge color classes
 */
export function getStatusColor(status: string): string {
  switch (status as InvoiceStatus) {
    case 'paid':
      return 'bg-green-100 text-green-800'
    case 'unpaid':
      return 'bg-yellow-100 text-yellow-800'
    case 'overdue':
      return 'bg-red-100 text-red-800'
    case 'sent':
      return 'bg-blue-100 text-blue-800'
    case 'draft':
      return 'bg-gray-100 text-gray-800'
    default:
      return 'bg-gray-100 text-gray-800'
  }
}

/**
 * Format customer address into a single string
 */
export function formatCustomerAddress(customer: {
  street1: string | null
  street2: string | null
  city: string | null
  state: string | null
  zipcode: string | null
  country: string | null
}): string {
  const parts = [
    customer.street1,
    customer.street2,
    customer.city,
    customer.state,
    customer.zipcode,
    customer.country,
  ].filter(Boolean)
  return parts.length > 0 ? parts.join(', ') : 'N/A'
}

