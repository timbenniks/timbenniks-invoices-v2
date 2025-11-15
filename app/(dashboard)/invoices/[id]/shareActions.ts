'use server'

import { createInvoiceShareLink, revokeInvoiceShareLink } from '@/lib/db/invoiceShareLinks'
import { logActivity } from '@/lib/db/activity'
import { revalidatePath } from 'next/cache'

export type CreateShareLinkResult =
  | { success: true; link: { id: string; token: string; url: string } }
  | { success: false; error: string }

export type RevokeShareLinkResult = { success: true } | { success: false; error: string }

/**
 * Create a new share link for an invoice
 */
export async function createInvoiceShareLinkAction(
  invoiceId: string,
  invoiceNumber: string,
  options: { expiresInDays?: number | null }
): Promise<CreateShareLinkResult> {
  try {
    // Calculate expiresAt from expiresInDays
    let expiresAt: Date | null = null
    if (options.expiresInDays && options.expiresInDays > 0) {
      expiresAt = new Date()
      expiresAt.setDate(expiresAt.getDate() + options.expiresInDays)
    }

    // Create share link
    const link = await createInvoiceShareLink({
      invoiceId,
      expiresAt,
      maxViews: null, // No max views for now
    })

    // Get base URL
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'

    const shareUrl = `${baseUrl}/share/${link.token}`

    // Log activity
    await logActivity({
      entityType: 'invoice',
      entityId: invoiceId,
      action: 'updated',
      message: `Share link created for invoice ${invoiceNumber}`,
      metadata: {
        share_link_id: link.id,
        expires_at: link.expires_at,
        share_url: shareUrl,
      },
    }).catch((error) => {
      console.error('Failed to log share link creation:', error)
    })

    // Revalidate invoice page
    revalidatePath(`/invoices/${invoiceId}`)

    return {
      success: true,
      link: {
        id: link.id,
        token: link.token,
        url: shareUrl,
      },
    }
  } catch (error) {
    console.error('Failed to create share link:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create share link',
    }
  }
}

/**
 * Revoke a share link
 */
export async function revokeInvoiceShareLinkAction(
  linkId: string,
  invoiceId: string,
  invoiceNumber: string
): Promise<RevokeShareLinkResult> {
  try {
    await revokeInvoiceShareLink(linkId)

    // Log activity
    await logActivity({
      entityType: 'invoice',
      entityId: invoiceId,
      action: 'updated',
      message: `Share link revoked for invoice ${invoiceNumber}`,
      metadata: {
        share_link_id: linkId,
      },
    }).catch((error) => {
      console.error('Failed to log share link revocation:', error)
    })

    // Revalidate invoice page
    revalidatePath(`/invoices/${invoiceId}`)

    return { success: true }
  } catch (error) {
    console.error('Failed to revoke share link:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to revoke share link',
    }
  }
}

