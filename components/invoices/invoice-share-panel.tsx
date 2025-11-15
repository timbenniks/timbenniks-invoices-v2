'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import type { InvoiceShareLink } from '@/lib/types/database'
import {
  createInvoiceShareLinkAction,
  revokeInvoiceShareLinkAction,
  type CreateShareLinkResult,
  type RevokeShareLinkResult,
} from '@/app/(dashboard)/invoices/[id]/shareActions'
import { formatDate } from '@/lib/utils/date'
import { Button, Alert, Panel, Select } from '@/components/ui'

interface ShareLinkPreviewProps {
  links: InvoiceShareLink[]
  baseUrl: string
  isExpired: (expiresAt: string | null) => boolean
}

function ShareLinkPreview({ links, baseUrl, isExpired }: ShareLinkPreviewProps) {
  if (links.length === 0) {
    return <span className="text-xs text-gray-500">No share links created yet.</span>
  }

  const firstLink = links[0]
  const token = `${baseUrl}/share/${firstLink.token}`.substring(
    `${baseUrl}/share/`.length
  )
  const revoked = firstLink.revoked_at !== null
  const expired = isExpired(firstLink.expires_at)

  return (
    <div className="text-xs text-gray-500 space-y-1">
      <div className="flex items-center gap-2">
        <code className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded truncate max-w-full">
          {token}
        </code>
      </div>
      <div className="flex items-center gap-2">
        <span>
          {firstLink.views_count} {firstLink.views_count === 1 ? 'view' : 'views'}
        </span>
        {revoked && <span className="text-red-600">• Revoked</span>}
        {expired && !revoked && <span className="text-red-600">• Expired</span>}
      </div>
      {links.length > 1 && (
        <div className="text-xs text-gray-400">
          +{links.length - 1} more {links.length === 2 ? 'link' : 'links'}
        </div>
      )}
    </div>
  )
}

interface InvoiceSharePanelProps {
  invoiceId: string
  invoiceNumber: string
  existingShareLinks: InvoiceShareLink[]
  baseUrl: string
  isActive: boolean
}

export function InvoiceSharePanel({
  invoiceId,
  invoiceNumber,
  existingShareLinks,
  baseUrl,
  isActive,
}: InvoiceSharePanelProps) {
  const router = useRouter()
  const [links, setLinks] = useState<InvoiceShareLink[]>(existingShareLinks)
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)
  const [expiresInDays, setExpiresInDays] = useState<number | null>(null)
  const [isExpanded, setIsExpanded] = useState(false)

  const handleCreateLink = () => {
    setError(null)
    startTransition(async () => {
      const result: CreateShareLinkResult = await createInvoiceShareLinkAction(
        invoiceId,
        invoiceNumber,
        { expiresInDays }
      )

      if (result.success) {
        setExpiresInDays(null)
        router.refresh() // Refresh to get updated links from server
      } else {
        setError(result.error)
      }
    })
  }

  const handleRevokeLink = (linkId: string) => {
    setError(null)
    startTransition(async () => {
      const result: RevokeShareLinkResult = await revokeInvoiceShareLinkAction(
        linkId,
        invoiceId,
        invoiceNumber
      )

      if (result.success) {
        router.refresh() // Refresh to get updated links from server
      } else {
        setError(result.error)
      }
    })
  }

  const handleCopyLink = (token: string) => {
    const url = `${baseUrl}/share/${token}`
    navigator.clipboard.writeText(url).then(
      () => {
        // Show success feedback (you could use a toast library here)
        alert('Link copied to clipboard!')
      },
      () => {
        alert('Failed to copy link')
      }
    )
  }

  const formatExpiry = (expiresAt: string | null): string => {
    if (!expiresAt) return 'Never expires'
    const date = new Date(expiresAt)
    const now = new Date()
    if (date < now) return 'Expired'
    return `Expires ${formatDate(expiresAt)}`
  }

  const isExpired = (expiresAt: string | null): boolean => {
    if (!expiresAt) return false
    return new Date(expiresAt) < new Date()
  }

  return (
    <Panel
      title="Sharing"
      defaultExpanded={isExpanded}
      onExpandedChange={setIsExpanded}
      preview={<ShareLinkPreview links={links} baseUrl={baseUrl} isExpired={isExpired} />}
    >
      <div className="space-y-4">
        {error && <Alert variant="error">{error}</Alert>}

        {!isActive && (
          <Alert variant="warning">
            Restore the invoice before creating new share links.
          </Alert>
        )}

        {/* Create New Link */}
        {isActive && (
          <div className="space-y-3">
            <Select
              id="expires-in"
              value={expiresInDays ?? ''}
              onChange={(e) => setExpiresInDays(e.target.value ? parseInt(e.target.value, 10) : null)}
              disabled={isPending}
            >
              <option value="">Never expires</option>
              <option value="7">7 days</option>
              <option value="30">30 days</option>
              <option value="90">90 days</option>
              <option value="365">1 year</option>
            </Select>
            <Button
              onClick={handleCreateLink}
              disabled={isPending}
              isLoading={isPending}
              className="w-full"
            >
              Create Share Link
            </Button>
          </div>
        )}

            {/* Existing Links */}
            {links.length > 0 ? (
              <ul className="space-y-2">
                {links.map((link) => {
                  const url = `${baseUrl}/share/${link.token}`
                  const revoked = link.revoked_at !== null
                  const expired = isExpired(link.expires_at)

                  return (
                    <li key={link.id}>
                      <div
                        className={`rounded-lg p-3 border ${
                          revoked || expired
                            ? 'bg-gray-50 border-gray-200'
                            : 'bg-white border-gray-200'
                        }`}
                      >
                        <div className="flex items-start justify-between mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <code 
                                className="text-xs font-mono text-gray-600 bg-gray-100 px-2 py-0.5 rounded break-all cursor-pointer hover:bg-gray-200"
                                onClick={() => handleCopyLink(link.token)}
                                title="Click to copy full URL"
                              >
                                {url}
                              </code>
                            </div>
                            <div className="flex flex-wrap gap-2 text-xs text-gray-500">
                              <span>
                                {link.views_count} {link.views_count === 1 ? 'view' : 'views'}
                              </span>
                              {expired && !revoked && (
                                <span className="text-red-600 font-medium">Expired</span>
                              )}
                              {revoked && (
                                <span className="text-red-600 font-medium">Revoked</span>
                              )}
                            </div>
                            <div className="text-xs text-gray-400 mt-1">
                              {formatExpiry(link.expires_at)}
                            </div>
                          </div>
                        </div>
                        {!revoked && (
                          <div className="flex items-center gap-2 mt-2 pt-2 border-t border-gray-100">
                            <Button
                              variant="text"
                              size="sm"
                              onClick={() => handleCopyLink(link.token)}
                            >
                              Copy
                            </Button>
                            <span className="text-gray-300">•</span>
                            <Button
                              variant="danger"
                              size="sm"
                              onClick={() => handleRevokeLink(link.id)}
                              disabled={isPending}
                            >
                              Revoke
                            </Button>
                          </div>
                        )}
                      </div>
                    </li>
                  )
                })}
              </ul>
            ) : (
              <p className="text-xs text-gray-500">No share links created yet.</p>
            )}
      </div>
    </Panel>
  )
}

