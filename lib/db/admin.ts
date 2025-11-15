/**
 * Admin database operations
 * Functions for admin-only queries that access cross-user data
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { parseNumeric } from '@/lib/utils/supabase-query'

export type AdminOverviewStats = {
  totalUsers: number
  totalInvoices: number
  totalRevenue: number
  activeUsersLast30Days: number
}

export type AdminUserRow = {
  user_id: string
  email: string | null
  display_name: string | null
  role: 'user' | 'admin'
  created_at: string | null
  last_activity_at: string | null
  invoice_count: number
  customer_count: number
  total_revenue: number
}

/**
 * Get admin overview statistics across all users
 * Requires admin role (enforced by RLS)
 */
export async function getAdminOverviewStats(): Promise<AdminOverviewStats> {
  const supabase = await createServerSupabaseClient()

  // Get total users (profiles count)
  const { count: totalUsers } = await supabase
    .from('profiles')
    .select('*', { count: 'exact', head: true })

  // Get total invoices count
  const { count: totalInvoices } = await supabase
    .from('invoices')
    .select('*', { count: 'exact', head: true })

  // Get total revenue (sum of order_total)
  const { data: revenueData } = await supabase.from('invoices').select('order_total')

  const totalRevenue = (revenueData as Array<{ order_total: number | string }>)?.reduce((sum, inv) => {
    return sum + parseNumeric(inv.order_total)
  }, 0) || 0

  // Get active users in last 30 days (users with activity logs)
  const thirtyDaysAgo = new Date()
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)
  
  const { data: activityData } = await supabase
    .from('activity_logs')
    .select('user_id')
    .gte('created_at', thirtyDaysAgo.toISOString())

  const uniqueUserIds = new Set((activityData as Array<{ user_id: string }>)?.map(a => a.user_id) || [])
  const activeUsersLast30Days = uniqueUserIds.size

  return {
    totalUsers: totalUsers || 0,
    totalInvoices: totalInvoices || 0,
    totalRevenue,
    activeUsersLast30Days,
  }
}

/**
 * Get list of all users with their metrics
 * Requires admin role (enforced by RLS)
 */
export async function getAdminUsers(): Promise<AdminUserRow[]> {
  const supabase = await createServerSupabaseClient()

  // Fetch all data in parallel
  const [profilesResult, invoicesResult, customersResult, activitiesResult] = await Promise.all([
    supabase.from('profiles').select('user_id, email, display_name, role, created_at').order('created_at', { ascending: false }),
    supabase.from('invoices').select('user_id, order_total'),
    supabase.from('customers').select('user_id'),
    supabase.from('activity_logs').select('user_id, created_at').order('created_at', { ascending: false }),
  ])

  if (profilesResult.error || !profilesResult.data) {
    throw new Error('Failed to fetch profiles')
  }
  if (invoicesResult.error) {
    throw new Error('Failed to fetch invoices')
  }
  if (customersResult.error) {
    throw new Error('Failed to fetch customers')
  }
  if (activitiesResult.error) {
    throw new Error('Failed to fetch activities')
  }

  const profiles = profilesResult.data
  const invoices = invoicesResult.data
  const customers = customersResult.data
  const activities = activitiesResult.data

  // Aggregate data per user
  const userStats: Map<string, { invoice_count: number; customer_count: number; total_revenue: number; last_activity_at: string | null }> = new globalThis.Map()

  // Initialize all users
  type ProfileRow = { user_id: string; email: string | null; display_name: string | null; role: string; created_at: string | null }
  const typedProfiles: ProfileRow[] = (profiles || []) as ProfileRow[]
  for (const profile of typedProfiles) {
    userStats.set(profile.user_id, {
      invoice_count: 0,
      customer_count: 0,
      total_revenue: 0,
      last_activity_at: null,
    })
  }

  // Aggregate invoices
  const typedInvoices = (invoices || []) as Array<{ user_id: string; order_total: number | string }>
  for (const inv of typedInvoices) {
    const stats = userStats.get(inv.user_id)
    if (stats) {
      stats.invoice_count += 1
      stats.total_revenue += parseNumeric(inv.order_total)
    }
  }

  // Aggregate customers
  const typedCustomers = (customers || []) as Array<{ user_id: string }>
  for (const cust of typedCustomers) {
    const stats = userStats.get(cust.user_id)
    if (stats) {
      stats.customer_count += 1
    }
  }

  // Get last activity per user
  const lastActivityByUser: Map<string, string> = new globalThis.Map<string, string>()
  const typedActivities = (activities || []) as Array<{ user_id: string; created_at: string }>
  for (const activity of typedActivities) {
    const existing = lastActivityByUser.get(activity.user_id)
    if (!existing || activity.created_at > existing) {
      lastActivityByUser.set(activity.user_id, activity.created_at)
    }
  }

  // Build result array
  const result: AdminUserRow[] = typedProfiles.map(profile => {
    const stats = userStats.get(profile.user_id)!
    const lastActivity = lastActivityByUser.get(profile.user_id) || null

    return {
      user_id: profile.user_id,
      email: profile.email,
      display_name: profile.display_name,
      role: (profile.role as 'user' | 'admin') || 'user',
      created_at: profile.created_at,
      last_activity_at: lastActivity,
      invoice_count: stats.invoice_count,
      customer_count: stats.customer_count,
      total_revenue: stats.total_revenue,
    }
  })

  return result
}

/**
 * Get activity logs for a specific user (admin only)
 * Requires admin role (enforced by RLS)
 */
export async function getAdminUserActivity(userId: string, limit = 20): Promise<Array<{
  id: string
  entity_type: string
  entity_id: string
  action: string
  message: string
  created_at: string
  metadata: Record<string, unknown> | null
}>> {
  const supabase = await createServerSupabaseClient()
  
  const { data, error } = await supabase
    .from('activity_logs')
    .select('id, entity_type, entity_id, action, message, created_at, metadata')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)
  
  if (error) {
    throw new Error(`Failed to fetch activity: ${error.message}`)
  }
  
  return (data || []) as Array<{
    id: string
    entity_type: string
    entity_id: string
    action: string
    message: string
    created_at: string
    metadata: Record<string, unknown> | null
  }>
}

