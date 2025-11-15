import { notFound } from 'next/navigation'
import { getShareLinkByToken, incrementShareLinkViews, getInvoiceByIdPublic } from '@/lib/db/invoiceShareLinks'
import { createServiceRoleSupabaseClient } from '@/lib/supabase/server'
import { createEmptyProfile } from '@/lib/db/profiles'
import { PublicInvoiceView } from '@/components/public/public-invoice-view'

interface PageProps {
  params: Promise<{ token: string }>
}

/**
 * Public route for viewing shared invoices
 * No authentication required - access is controlled by token
 */
export default async function ShareInvoicePage({ params }: PageProps) {
  const { token } = await params

  // Decode token in case it's URL encoded
  const decodedToken = decodeURIComponent(token)

  // Get share link by token
  const shareLink = await getShareLinkByToken(decodedToken)

  if (!shareLink) {
    console.error('Share link not found for token:', decodedToken)
    notFound()
  }

  // Increment view count (non-blocking)
  incrementShareLinkViews(shareLink.id).catch((error) => {
    console.error('Failed to increment share link views:', error)
  })

  // Fetch invoice data
  const invoice = await getInvoiceByIdPublic(shareLink.invoice_id)

  if (!invoice) {
    notFound()
  }

  // Fetch seller profile (public access via service role)
  const supabase = createServiceRoleSupabaseClient()
  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', invoice.user_id)
    .single()

  // Use profile if exists, otherwise create empty one
  const sellerProfile = profile || createEmptyProfile(invoice.user_id)

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Archived Banner */}
        {!invoice.is_active && (
          <div className="mb-6 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3">
            <div className="flex items-start">
              <svg
                className="h-5 w-5 text-slate-600 mt-0.5 mr-3 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-slate-700">
                  This invoice is <strong>archived</strong>.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Locked Banner */}
        {invoice.locked_at && (
          <div className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3">
            <div className="flex items-start">
              <svg
                className="h-5 w-5 text-emerald-600 mt-0.5 mr-3 flex-shrink-0"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                />
              </svg>
              <div className="flex-1">
                <p className="text-sm text-emerald-800">
                  This invoice is <strong>locked</strong> and cannot be changed.
                </p>
              </div>
            </div>
          </div>
        )}

        <PublicInvoiceView invoice={invoice} profile={sellerProfile} />
      </div>
    </div>
  )
}

