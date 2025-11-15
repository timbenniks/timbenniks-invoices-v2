/**
 * Authentication utilities
 * Centralized auth helpers to eliminate duplication
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { Database } from '@/lib/types/database'

type Profile = Database['public']['Tables']['profiles']['Row']

/**
 * Get authenticated user ID
 * Throws error if not authenticated
 */
export async function requireAuth(): Promise<string> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user?.id) {
    throw new Error('Unauthorized')
  }

  return user.id
}

/**
 * Get authenticated user (returns null if not authenticated)
 */
export async function getAuthUser(): Promise<{ id: string; email?: string } | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  return user ? { id: user.id, email: user.email } : null
}

/**
 * Get authenticated user and their profile
 * Redirects to login if not authenticated
 * Redirects to profile settings if profile doesn't exist
 */
export async function getAuthUserAndProfile(): Promise<{
  user: { id: string; email?: string | null }
  profile: Profile
}> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser()

  if (userError || !user) {
    redirect('/login')
  }

  const { data: profile, error: profileError } = await supabase
    .from('profiles')
    .select('*')
    .eq('user_id', user.id)
    .single()

  if (profileError || !profile) {
    // Align with existing behavior: redirect to profile settings
    redirect('/settings/profile')
  }

  return { user: { id: user.id, email: user.email }, profile }
}

/**
 * Require admin role
 * Redirects to home if not authenticated or not admin
 * Returns user and profile if admin
 */
export async function requireAdmin(): Promise<{
  user: { id: string; email?: string | null }
  profile: Profile
}> {
  const { user, profile } = await getAuthUserAndProfile()

  if (profile.role !== 'admin') {
    redirect('/')
  }

  return { user, profile }
}

/**
 * Get user avatar URL from auth metadata
 * GitHub OAuth provides avatar_url in user_metadata.avatar_url
 */
export async function getUserAvatarUrl(): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) return null

  // Check user_metadata for avatar (GitHub OAuth provides this)
  const avatarUrl = user.user_metadata?.avatar_url || user.user_metadata?.picture || null

  return avatarUrl
}

