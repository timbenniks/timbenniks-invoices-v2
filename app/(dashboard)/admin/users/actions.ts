'use server'

import { requireAdmin } from '@/lib/utils/auth'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { revalidatePath } from 'next/cache'

/**
 * Update a user's role
 * Requires admin role
 */
export async function updateUserRoleAction(
  formData: FormData
): Promise<void> {
  const userId = formData.get('userId') as string
  const role = formData.get('role') as 'user' | 'admin'

  // Require admin role
  await requireAdmin()

  // Validate inputs
  if (!userId || (role !== 'user' && role !== 'admin')) {
    throw new Error('Invalid input')
  }

  const supabase = await createServerSupabaseClient()

  // Update the profile role
  const query: any = (supabase.from('profiles') as any).update({ 
    role,
    updated_at: new Date().toISOString(),
  } as any)
  const { error } = await query.eq('user_id', userId)

  if (error) {
    throw new Error(error.message)
  }

  // Revalidate the admin page
  revalidatePath('/admin')
}

