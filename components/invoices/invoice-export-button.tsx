'use client'

import { useSearchParams } from 'next/navigation'
import Link from 'next/link'

export function InvoiceExportButton() {
  const searchParams = useSearchParams()
  const queryString = searchParams.toString()
  const href = queryString ? `/invoices/export?${queryString}` : '/invoices/export'

  // Using Button component styles: secondary variant, sm size
  return (
    <Link
      href={href}
      className="inline-flex items-center justify-center font-medium rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 transition-colors text-gray-700 bg-white border border-gray-300 hover:bg-gray-50 focus:ring-indigo-500 shadow-sm px-3 py-1.5 text-xs"
    >
      <svg
        className="mr-2 h-4 w-4"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
        />
      </svg>
      Export to Excel
    </Link>
  )
}

