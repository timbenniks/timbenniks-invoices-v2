/**
 * Invoice share link database operations
 * Server-only functions for managing invoice share links
 */

import { createServerSupabaseClient, createServiceRoleSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { InvoiceShareLink, InvoiceShareLinkInsert, InvoiceShareLinkUpdate } from '@/lib/types/database'
import type { InvoiceWithRelations } from './invoices'
import crypto from 'crypto'

export type CreateShareLinkInput = {
  invoiceId: string
  expiresAt?: Date | null
  maxViews?: number | null
}

/**
 * Generate a secure random token (32 characters, URL-safe)
 */
function generateSecureToken(): string {
  return crypto.randomBytes(24).toString('base64url')
}

/**
 * Get invoice by ID for public access (used by share links)
 * Uses service role client to bypass RLS
 */
export async function getInvoiceByIdPublic(id: string): Promise<InvoiceWithRelations | null> {
  const supabase = createServiceRoleSupabaseClient()

  const baseQuery: any = supabase.from('invoices').select(
    `
      *,
      customer:customers(id, name, billing_name, street1, street2, city, state, zipcode, country, is_active),
      items:invoice_items(*)
    `
  )
  const { data, error } = await (baseQuery as any).eq('id', id).single()

  if (error || !data) {
    return null
  }

  // Filter invoice items by is_active (only show active items for active invoices)
  const invoice = data as InvoiceWithRelations
  if (invoice.is_active && invoice.items) {
    invoice.items = invoice.items.filter((item) => item.is_active !== false)
  }

  return invoice
}

/**
 * Create a new share link for an invoice
 * Only the invoice owner can create share links
 * Only active invoices can have share links created
 */
export async function createInvoiceShareLink(
  input: CreateShareLinkInput
): Promise<InvoiceShareLink> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Validate invoice belongs to user and is active
  // Import getInvoiceById dynamically to avoid circular dependency
  const { getInvoiceById } = await import('./invoices')
  const invoice = await getInvoiceById(input.invoiceId)
  if (invoice.user_id !== userId) {
    throw new Error('Unauthorized: Invoice does not belong to user')
  }
  if (!invoice.is_active) {
    throw new Error('Cannot create share link for archived invoice')
  }

  // Generate secure token
  const token = generateSecureToken()

  // Insert share link
  const insertData: InvoiceShareLinkInsert = {
    user_id: userId,
    invoice_id: input.invoiceId,
    token,
    expires_at: input.expiresAt ? input.expiresAt.toISOString() : null,
    max_views: input.maxViews ?? null,
    views_count: 0,
  }

  const { data, error } = await supabase
    .from('invoice_share_links')
    .insert(insertData as any)
    .select()
    .single()

  if (error) throw error
  if (!data) throw new Error('Failed to create share link')

  return data as InvoiceShareLink
}

/**
 * Revoke a share link (sets revoked_at timestamp)
 * Only the link owner can revoke it
 */
export async function revokeInvoiceShareLink(id: string): Promise<void> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const updateData: InvoiceShareLinkUpdate = {
    revoked_at: new Date().toISOString(),
  }

  const query: any = (supabase.from('invoice_share_links') as any).update(updateData as any)
  const { error } = await query
    .eq('id', id)
    .eq('user_id', userId)

  if (error) throw error
}

/**
 * List all share links for an invoice
 * Only the invoice owner can see these
 */
export async function listInvoiceShareLinksForInvoice(
  invoiceId: string
): Promise<InvoiceShareLink[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Verify invoice belongs to user
  const { getInvoiceById } = await import('./invoices')
  const invoice = await getInvoiceById(invoiceId)
  if (invoice.user_id !== userId) {
    throw new Error('Unauthorized: Invoice does not belong to user')
  }

  const { data, error } = await supabase
    .from('invoice_share_links')
    .select('*')
    .eq('invoice_id', invoiceId)
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data ?? []) as InvoiceShareLink[]
}

/**
 * Validate share link is active (not revoked, expired, or max views reached)
 */
function isValidShareLink(link: InvoiceShareLink): boolean {
  if (link.revoked_at) return false
  if (link.expires_at && new Date(link.expires_at) < new Date()) return false
  if (link.max_views !== null && link.views_count >= link.max_views) return false
  return true
}

/**
 * Get a share link by token (public access)
 * Uses service role client to bypass RLS
 * Validates expiry, revocation, and max views
 */
export async function getShareLinkByToken(
  token: string
): Promise<InvoiceShareLink | null> {
  try {
    const supabase = createServiceRoleSupabaseClient()

    // Try exact match first (most common case)
    let { data, error } = await supabase
      .from('invoice_share_links')
      .select('*')
      .eq('token', token)
      .single()

    // If not found, try case-insensitive match (handles copy-paste issues)
    if (error?.code === 'PGRST116') {
      const { data: caseInsensitiveData, error: caseInsensitiveError } = await supabase
        .from('invoice_share_links')
        .select('*')
        .ilike('token', token)
        .limit(1)
        .maybeSingle()

      if (!caseInsensitiveError && caseInsensitiveData) {
        data = caseInsensitiveData
        error = null
      }
    }

    if (error || !data) {
      if (error && error.code !== 'PGRST116') {
        console.error('Error fetching share link by token:', error)
      }
      return null
    }

    const shareLink = data as InvoiceShareLink
    return isValidShareLink(shareLink) ? shareLink : null
  } catch (error) {
    console.error('Exception in getShareLinkByToken:', error)
    return null
  }
}

/**
 * Increment view count and update last accessed timestamp
 * Non-blocking: errors are logged but don't throw
 */
export async function incrementShareLinkViews(id: string): Promise<void> {
  try {
    const supabase = createServiceRoleSupabaseClient()

    // Fetch current views count
    const { data: current } = await supabase
      .from('invoice_share_links')
      .select('views_count')
      .eq('id', id)
      .single()

    if (current) {
      // Increment and update
      const query: any = (supabase.from('invoice_share_links') as any).update({
        views_count: (current.views_count || 0) + 1,
        last_accessed_at: new Date().toISOString(),
      } as any)
      await query.eq('id', id)
    }
  } catch (error) {
    console.error('Failed to increment share link views:', error)
    // Don't throw - view counting should not break the page load
  }
}

