/**
 * Activity log database operations
 * Server-only functions for logging and retrieving activity
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { ActivityLog, ActivityLogInsert, Json } from '@/lib/types/database'

export type LogEntityType = 'invoice' | 'customer'

export type LogAction =
  | 'created'
  | 'updated'
  | 'deleted'
  | 'status_changed'
  | 'paid'
  | 'unpaid'

export type LogActivityInput = {
  entityType: LogEntityType
  entityId: string
  action: LogAction
  message: string
  changes?: Record<string, unknown> | null
  metadata?: Record<string, unknown> | null
}

/**
 * Inserts a new activity log row for the current user.
 * Non-blocking: errors are logged but don't throw.
 */
export async function logActivity(input: LogActivityInput): Promise<void> {
  try {
    const userId = await requireAuth()
    const supabase = await createServerSupabaseClient()

    const insertData: ActivityLogInsert = {
      user_id: userId,
      entity_type: input.entityType,
      entity_id: input.entityId,
      action: input.action,
      message: input.message,
      changes: (input.changes as Json) || null,
      metadata: (input.metadata as Json) || null,
    }

    const query: any = supabase.from('activity_logs').insert(insertData as any)
    const { error } = await query

    if (error) {
      console.error('Failed to log activity:', error)
      // Don't throw - activity logging should not break primary operations
    }
  } catch (error) {
    console.error('Error in logActivity:', error)
    // Don't throw - activity logging should not break primary operations
  }
}

/**
 * Returns recent activity for the current user, ordered DESC by created_at.
 */
export async function getRecentActivity(limit = 50): Promise<ActivityLog[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase
    .from('activity_logs')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit)

  const { data, error } = await query

  if (error) throw error
  return (data ?? []) as ActivityLog[]
}

/**
 * Returns simple stats for the last N days (default 30).
 */
export type ActivityStats = {
  totalEvents: number
  invoicesCreated: number
  invoicesUpdated: number
  invoicesPaid: number
  customersCreated: number
}

export async function getActivityStats(days = 30): Promise<ActivityStats> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const cutoffDate = new Date()
  cutoffDate.setDate(cutoffDate.getDate() - days)
  const cutoffDateStr = cutoffDate.toISOString()

  // Get all activity logs for the user in the time period
  const query: any = supabase
    .from('activity_logs')
    .select('entity_type, action')
    .eq('user_id', userId)
    .gte('created_at', cutoffDateStr)

  const { data, error } = await query

  if (error) throw error

  const logs = (data ?? []) as Array<{
    entity_type: string
    action: string
  }>

  // Aggregate stats
  const stats: ActivityStats = {
    totalEvents: logs.length,
    invoicesCreated: logs.filter(
      (log) => log.entity_type === 'invoice' && log.action === 'created'
    ).length,
    invoicesUpdated: logs.filter(
      (log) => log.entity_type === 'invoice' && log.action === 'updated'
    ).length,
    invoicesPaid: logs.filter(
      (log) => log.entity_type === 'invoice' && log.action === 'paid'
    ).length,
    customersCreated: logs.filter(
      (log) => log.entity_type === 'customer' && log.action === 'created'
    ).length,
  }

  return stats
}

