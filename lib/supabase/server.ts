/**
 * Supabase server utilities
 * For server-side operations, we primarily use MCP tools,
 * but this provides a server client for auth checks.
 */

import { createServerClient } from '@supabase/ssr'
import { createClient } from '@supabase/supabase-js'
import { cookies } from 'next/headers'
import type { Database } from '@/lib/types/database'

export async function createServerSupabaseClient() {
  const cookieStore = await cookies()

  return createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return cookieStore.get(name)?.value
        },
        set(name: string, value: string, options: any) {
          try {
            cookieStore.set(name, value, options)
          } catch {
            // The `set` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
        remove(name: string, options: any) {
          try {
            cookieStore.set(name, '', { ...options, maxAge: 0 })
          } catch {
            // The `remove` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    }
  )
}

/**
 * Get the current user ID from the session
 * Returns null if not authenticated
 */
export async function getUserId(): Promise<string | null> {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user?.id ?? null
}

/**
 * Create a service role Supabase client for public routes
 * This bypasses RLS and should only be used in public routes with proper validation
 * 
 * Note: If SUPABASE_SERVICE_ROLE_KEY is not set, this falls back to anon key.
 * The RLS policy "Public can read share links" should allow anon key access,
 * but service role key is recommended for better reliability.
 */
export function createServiceRoleSupabaseClient() {
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const isUsingServiceRole = !!serviceRoleKey
  
  // Only warn in development if service role key is missing
  if (!serviceRoleKey && process.env.NODE_ENV === 'development') {
    console.warn(
      'SUPABASE_SERVICE_ROLE_KEY not set. Public routes will use anon key with RLS policies. ' +
      'For better reliability, set SUPABASE_SERVICE_ROLE_KEY in your .env file.'
    )
  }
  
  return createClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    serviceRoleKey || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  )
}

