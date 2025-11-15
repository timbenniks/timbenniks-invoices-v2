/**
 * Profile database operations
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { Profile, ProfileInsert, ProfileUpdate } from '@/lib/types/database'

/**
 * Create an empty profile object with all fields set to null
 */
export function createEmptyProfile(userId: string): Profile {
  return {
    id: '',
    user_id: userId,
    display_name: null,
    business_name: null,
    address_line1: null,
    address_line2: null,
    postal_code: null,
    city: null,
    country: null,
    email: null,
    phone: null,
    siret: null,
    vat_number: null,
    vat_note: null,
    bank_account_label: null,
    iban: null,
    bic: null,
    bank_name: null,
    avatar_url: null,
    default_currency: null,
    default_secondary_currency: null,
    default_secondary_rate: null,
    demo_mode_enabled: false,
    role: 'user',
    created_at: null,
    updated_at: null,
  }
}
/**
 * Get or create the current user's profile
 * If no profile exists, creates one with default values
 * Also syncs avatar from auth metadata if profile doesn't have one
 */
export async function getOrCreateCurrentUserProfile(
  supabase: any
): Promise<Profile> {
  const userId = await requireAuth()

  // Get auth user to check for avatar
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser()
  const authAvatarUrl = authUser?.user_metadata?.avatar_url || authUser?.user_metadata?.picture || null

  // Try to get existing profile
  const query: any = supabase.from('profiles').select('*')
  const { data, error } = await query.eq('user_id', userId).single()

  if (error) {
    // If profile doesn't exist, create one
    if (error.code === 'PGRST116') {
      const insertData: ProfileInsert = {
        user_id: userId,
        default_currency: 'EUR',
        avatar_url: authAvatarUrl, // Sync avatar from auth if available
      }
      const insertQuery: any = supabase.from('profiles').insert(insertData as any)
      const { data: newProfile, error: insertError } = await insertQuery.select().single()

      if (insertError) throw insertError
      if (!newProfile) throw new Error('Failed to create profile')

      return newProfile as Profile
    }
    throw error
  }

  // If profile exists but doesn't have avatar, and auth has one, sync it
  const profile = data as Profile
  if (!profile.avatar_url && authAvatarUrl) {
    try {
      const updateQuery: any = supabase.from('profiles').update({
        avatar_url: authAvatarUrl,
        updated_at: new Date().toISOString(),
      } as any)
      const { data: updatedProfile, error: updateError } = await updateQuery
        .eq('user_id', userId)
        .select()
        .single()

      if (!updateError && updatedProfile) {
        return updatedProfile as Profile
      }
    } catch (syncError) {
      // Non-blocking: if sync fails, just return existing profile
      console.warn('Failed to sync avatar from auth:', syncError)
    }
  }

  return profile
}

/**
 * Update the current user's profile
 */
export async function updateCurrentUserProfile(
  input: ProfileUpdate
): Promise<Profile> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  // Remove user_id from input if present (shouldn't be updatable)
  const { user_id, ...updateData } = input as any

  const query: any = (supabase.from('profiles') as any).update({
    ...updateData,
    updated_at: new Date().toISOString(),
  } as any)
  const { data: updatedProfile, error } = await query
    .eq('user_id', userId)
    .select()
    .single()

  if (error) throw error
  if (!updatedProfile) throw new Error('Failed to update profile')

  return updatedProfile as Profile
}

