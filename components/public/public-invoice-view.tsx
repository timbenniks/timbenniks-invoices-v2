'use client'

import { PDFGenerator } from '@/components/invoices/pdf-generator'
import type { InvoiceWithRelations } from '@/lib/db/invoices'
import type { Profile } from '@/lib/types/database'
import { formatCurrency } from '@/lib/utils/currency'
import { formatDate } from '@/lib/utils/date'

interface PublicInvoiceViewProps {
  invoice: InvoiceWithRelations
  profile: Profile
}

function getStatusColor(status: string): string {
  switch (status) {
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

function formatAddress(customer: {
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

export function PublicInvoiceView({ invoice, profile }: PublicInvoiceViewProps) {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                {invoice.document_type === 'credit_note' ? 'Credit Note' : 'Invoice'}{' '}
                {invoice.invoice_number}
              </h1>
              <p className="mt-2 text-sm text-gray-500">
                {invoice.document_type === 'credit_note' && invoice.original_invoice_id
                  ? 'Credit note for original invoice'
                  : 'Invoice details'}
              </p>
            </div>
            <div className="flex items-center gap-3 flex-wrap">
              <span
                className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full ${getStatusColor(
                  invoice.status
                )}`}
              >
                {invoice.status}
              </span>
              {invoice.document_type === 'credit_note' && (
                <span className="inline-flex px-3 py-1.5 text-sm font-semibold rounded-full bg-purple-100 text-purple-800">
                  Credit Note
                </span>
              )}
              {!invoice.is_active && (
                <span className="inline-flex px-3 py-1.5 text-sm font-semibold rounded-full bg-gray-100 text-gray-800">
                  Archived
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="px-6 py-5">
          <div className="flex justify-end">
            <PDFGenerator invoice={invoice} profile={profile} />
          </div>
        </div>
      </div>

      {/* Invoice Information */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">
            Invoice Information
          </h2>
        </div>
        <div className="px-6 py-5">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Invoice Number</dt>
              <dd className="mt-1 text-sm text-gray-900">{invoice.invoice_number}</dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Status</dt>
              <dd className="mt-1">
                <span
                  className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusColor(
                    invoice.status
                  )}`}
                >
                  {invoice.status}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Issue Date</dt>
              <dd className="mt-1 text-sm text-gray-900">{formatDate(invoice.issue_date)}</dd>
            </div>
            {invoice.date_paid && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Date Paid</dt>
                <dd className="mt-1 text-sm text-gray-900">{formatDate(invoice.date_paid)}</dd>
              </div>
            )}
            <div>
              <dt className="text-sm font-medium text-gray-500">Total Amount</dt>
              <dd className="mt-1 font-numeric tabular-nums text-lg font-semibold text-gray-900">
                {formatCurrency(invoice.order_total, invoice.currency)}
              </dd>
            </div>
            <div>
              <dt className="text-sm font-medium text-gray-500">Currency</dt>
              <dd className="mt-1 text-sm text-gray-900">{invoice.currency || 'EUR'}</dd>
            </div>
          </dl>
        </div>
      </div>

      {/* Seller Information */}
      {(profile.display_name ||
        profile.business_name ||
        profile.address_line1 ||
        profile.email ||
        profile.phone ||
        profile.siret) && (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">Seller Information</h2>
          </div>
          <div className="px-6 py-5">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              {profile.display_name && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{profile.display_name}</dd>
                </div>
              )}
              {profile.business_name && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Business Name</dt>
                  <dd className="mt-1 text-sm text-gray-900">{profile.business_name}</dd>
                </div>
              )}
              {(profile.address_line1 ||
                profile.postal_code ||
                profile.city ||
                profile.country) && (
                <div className="sm:col-span-2">
                  <dt className="text-sm font-medium text-gray-500">Address</dt>
                  <dd className="mt-1 text-sm text-gray-900">
                    {[
                      profile.address_line1,
                      profile.address_line2,
                      profile.postal_code,
                      profile.city,
                      profile.country,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </dd>
                </div>
              )}
              {profile.email && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Email</dt>
                  <dd className="mt-1 text-sm text-gray-900">{profile.email}</dd>
                </div>
              )}
              {profile.phone && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">Phone</dt>
                  <dd className="mt-1 text-sm text-gray-900">{profile.phone}</dd>
                </div>
              )}
              {profile.siret && (
                <div>
                  <dt className="text-sm font-medium text-gray-500">SIRET</dt>
                  <dd className="mt-1 text-sm text-gray-900">{profile.siret}</dd>
                </div>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* Customer Information */}
      <div className="bg-white shadow-sm rounded-lg overflow-hidden">
        <div className="px-6 py-5 border-b border-gray-200">
          <h2 className="font-heading text-lg font-medium text-gray-900">Customer Information</h2>
        </div>
        <div className="px-6 py-5">
          <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
            <div>
              <dt className="text-sm font-medium text-gray-500">Customer Name</dt>
              <dd className="mt-1 text-sm font-medium text-gray-900">{invoice.customer.name}</dd>
            </div>
            {invoice.customer.billing_name && (
              <div>
                <dt className="text-sm font-medium text-gray-500">Billing Name</dt>
                <dd className="mt-1 text-sm text-gray-900">{invoice.customer.billing_name}</dd>
              </div>
            )}
            {(invoice.customer.street1 ||
              invoice.customer.city ||
              invoice.customer.country) && (
              <div className="sm:col-span-2">
                <dt className="text-sm font-medium text-gray-500">Address</dt>
                <dd className="mt-1 text-sm text-gray-900">{formatAddress(invoice.customer)}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      {/* Line Items */}
      {invoice.items && invoice.items.length > 0 && (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">Line Items</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Description
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Quantity
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Unit Price
                  </th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Total
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invoice.items.map((item) => (
                  <tr key={item.id}>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                      {item.description}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                      {item.quantity || 1}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 text-right">
                      {formatCurrency(item.unit_price, invoice.currency)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 text-right">
                      {formatCurrency(item.line_total, invoice.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td
                    colSpan={3}
                    className="px-6 py-4 text-right text-sm font-medium text-gray-900"
                  >
                    Total
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-right font-numeric tabular-nums text-sm font-bold text-gray-900">
                    {formatCurrency(invoice.order_total, invoice.currency)}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
      )}

      {/* Payment Details (RIB) - Use invoice snapshot if available, otherwise fall back to profile */}
      {(invoice.rib_snapshot || profile.bank_account_label || profile.iban || profile.bic || profile.bank_name) && (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5 border-b border-gray-200">
            <h2 className="font-heading text-lg font-medium text-gray-900">Payment Details</h2>
          </div>
          <div className="px-6 py-5">
            <dl className="grid grid-cols-1 gap-x-4 gap-y-6 sm:grid-cols-2">
              {invoice.rib_snapshot ? (
                // Use RIB snapshot from invoice
                (() => {
                  const rib = invoice.rib_snapshot as {
                    label?: string
                    bank_name?: string
                    account_holder?: string
                    iban?: string
                    bic?: string
                    additional_info?: string
                  }
                  return (
                    <>
                      {rib.label && (
                        <div className="sm:col-span-2">
                          <dt className="text-sm font-medium text-gray-500">Account Label</dt>
                          <dd className="mt-1 text-sm font-medium text-gray-900">{rib.label}</dd>
                        </div>
                      )}
                      {rib.account_holder && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500">Account Holder</dt>
                          <dd className="mt-1 text-sm text-gray-900">{rib.account_holder}</dd>
                        </div>
                      )}
                      {rib.bank_name && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500">Bank Name</dt>
                          <dd className="mt-1 text-sm text-gray-900">{rib.bank_name}</dd>
                        </div>
                      )}
                      {rib.iban && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500">IBAN</dt>
                          <dd className="mt-1 text-sm text-gray-900 font-mono">{rib.iban}</dd>
                        </div>
                      )}
                      {rib.bic && (
                        <div>
                          <dt className="text-sm font-medium text-gray-500">BIC</dt>
                          <dd className="mt-1 text-sm text-gray-900 font-mono">{rib.bic}</dd>
                        </div>
                      )}
                      {rib.additional_info && (
                        <div className="sm:col-span-2">
                          <dt className="text-sm font-medium text-gray-500">Additional Info</dt>
                          <dd className="mt-1 text-sm text-gray-900">{rib.additional_info}</dd>
                        </div>
                      )}
                    </>
                  )
                })()
              ) : (
                // Fallback to profile bank info (legacy)
                <>
                  {profile.bank_account_label && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Account Label</dt>
                      <dd className="mt-1 text-sm text-gray-900">{profile.bank_account_label}</dd>
                    </div>
                  )}
                  {profile.iban && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">IBAN</dt>
                      <dd className="mt-1 text-sm text-gray-900">{profile.iban}</dd>
                    </div>
                  )}
                  {profile.bic && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">BIC</dt>
                      <dd className="mt-1 text-sm text-gray-900">{profile.bic}</dd>
                    </div>
                  )}
                  {profile.bank_name && (
                    <div>
                      <dt className="text-sm font-medium text-gray-500">Bank Name</dt>
                      <dd className="mt-1 text-sm text-gray-900">{profile.bank_name}</dd>
                    </div>
                  )}
                </>
              )}
            </dl>
          </div>
        </div>
      )}

      {/* VAT Note */}
      {profile.vat_note && (
        <div className="bg-white shadow-sm rounded-lg overflow-hidden">
          <div className="px-6 py-5">
            <p className="text-sm text-gray-600 italic">{profile.vat_note}</p>
          </div>
        </div>
      )}
    </div>
  )
}

