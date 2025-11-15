'use server'

import { revalidatePath } from 'next/cache'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import { updateCurrentUserProfile } from '@/lib/db/profiles'
import { getFormString } from '@/lib/utils/form-data'
import type { ProfileUpdate } from '@/lib/types/database'

export async function updateProfileAction(formData: FormData) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return { success: false, error: 'Unauthorized' }
    }

    // Map form data to ProfileUpdate
    const updateData: ProfileUpdate = {
      display_name: getFormString(formData, 'display_name'),
      business_name: getFormString(formData, 'business_name'),
      address_line1: getFormString(formData, 'address_line1'),
      address_line2: getFormString(formData, 'address_line2'),
      postal_code: getFormString(formData, 'postal_code'),
      city: getFormString(formData, 'city'),
      country: getFormString(formData, 'country'),
      email: getFormString(formData, 'email'),
      phone: getFormString(formData, 'phone'),
      siret: getFormString(formData, 'siret'),
      vat_number: getFormString(formData, 'vat_number'),
      vat_note: getFormString(formData, 'vat_note'),
      avatar_url: getFormString(formData, 'avatar_url'),
      default_currency: getFormString(formData, 'default_currency') || 'EUR',
    }

    // Update profile
    await updateCurrentUserProfile(updateData)

    revalidatePath('/settings/profile')
    return { success: true }
  } catch (error) {
    console.error('Error updating profile:', error)
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update profile',
    }
  }
}

export async function updateDemoModeAction(enabled: boolean) {
  try {
    const supabase = await createServerSupabaseClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      throw new Error('Unauthorized')
    }

    const updateData: ProfileUpdate = { demo_mode_enabled: enabled }
    const query: any = (supabase as any).from('profiles').update(updateData).eq('user_id', user.id)
    const { error } = await query

    if (error) throw new Error(error.message)

    // Revalidate key dashboard routes so layout picks up the new value
    revalidatePath('/')
    revalidatePath('/invoices')
    revalidatePath('/customers')
    revalidatePath('/settings/profile')
    revalidatePath('/activity')

    return { success: true }
  } catch (error) {
    console.error('Error updating demo mode:', error)
    throw error
  }
}

