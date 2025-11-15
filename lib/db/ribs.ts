/**
 * RIB (bank account) database operations
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { Rib, RibInsert, RibUpdate } from '@/lib/types/database'

/**
 * Get all active RIBs for the current user, ordered by default first, then creation date (newest first)
 */
export async function getActiveRibsForUser(): Promise<Rib[]> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('ribs')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .order('is_default', { ascending: false })
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

/**
 * Get the default RIB for the current user (if any)
 */
export async function getDefaultRibForUser(): Promise<Rib | null> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('ribs')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .eq('is_default', true)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(error.message)
  }

  return data
}

/**
 * Get all RIBs for the current user (including inactive), ordered by creation date (newest first)
 */
export async function getAllRibsForUser(): Promise<Rib[]> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('ribs')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  if (error) throw new Error(error.message)
  return data ?? []
}

/**
 * Get a RIB by ID (only if it belongs to the current user)
 */
export async function getRibById(id: string): Promise<Rib | null> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { data, error } = await supabase
    .from('ribs')
    .select('*')
    .eq('id', id)
    .eq('user_id', user.id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null // Not found
    throw new Error(error.message)
  }

  return data
}

/**
 * Create a new RIB for the current user
 */
export async function createRib(input: Omit<RibInsert, 'user_id' | 'created_at' | 'updated_at'>): Promise<Rib> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('ribs')
    .insert({
      ...input,
      user_id: userId,
    } as any)
    .select()
    .single()

  if (error) throw new Error(error.message)
  return data
}

/**
 * Update a RIB (only if it belongs to the current user)
 */
export async function updateRib(id: string, input: RibUpdate): Promise<Rib> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // Update updated_at timestamp
  const updateData: RibUpdate = {
    ...input,
    updated_at: new Date().toISOString(),
  }

  const query: any = (supabase.from('ribs') as any).update(updateData as any)
  const { data, error } = await query
    .eq('id', id)
    .eq('user_id', user.id)
    .select()
    .single()

  if (error) throw new Error(error.message)
  if (!data) throw new Error('RIB not found or access denied')
  return data
}

/**
 * Deactivate a RIB (soft delete by setting is_active = false)
 */
export async function deactivateRib(id: string): Promise<void> {
  await updateRib(id, { is_active: false })
}

/**
 * Reactivate a RIB (set is_active = true)
 */
export async function reactivateRib(id: string): Promise<void> {
  await updateRib(id, { is_active: true })
}

/**
 * Delete a RIB permanently (hard delete)
 */
export async function deleteRib(id: string): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  const { error } = await supabase
    .from('ribs')
    .delete()
    .eq('id', id)
    .eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

/**
 * Set a RIB as the default for the current user
 * This will unset any other default RIBs for the user
 */
export async function setDefaultRib(id: string): Promise<void> {
  const supabase = await createServerSupabaseClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('Unauthorized')

  // First, unset all other default RIBs for this user
  const unsetQuery: any = (supabase.from('ribs') as any).update({ is_default: false } as any)
  await unsetQuery.eq('user_id', user.id).eq('is_default', true)

  // Then set this RIB as default
  const setQuery: any = (supabase.from('ribs') as any).update({ 
    is_default: true,
    updated_at: new Date().toISOString(),
  } as any)
  const { error } = await setQuery.eq('id', id).eq('user_id', user.id)

  if (error) throw new Error(error.message)
}

/**
 * Unset the default RIB for the current user
 */
export async function unsetDefaultRib(id: string): Promise<void> {
  await updateRib(id, { is_default: false })
}

