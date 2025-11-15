/**
 * Supabase query utilities
 * Provides type-safe query builders to reduce `as any` casting
 */

import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/lib/types/database'

type TableName = keyof Database['public']['Tables']
type TableRow<T extends TableName> = Database['public']['Tables'][T]['Row']
type TableInsert<T extends TableName> = Database['public']['Tables'][T]['Insert']
type TableUpdate<T extends TableName> = Database['public']['Tables'][T]['Update']

/**
 * Type-safe query builder for Supabase queries
 * This helps reduce the need for `as any` casting
 */
export function createQueryBuilder<T extends TableName>(
  supabase: SupabaseClient<Database>,
  table: T
) {
  return {
    select: (columns?: string) => {
      const query = supabase.from(table).select(columns || '*')
      return query as any // Still need casting for complex queries, but at least it's centralized
    },
    insert: (values: TableInsert<T> | TableInsert<T>[]) => {
      return supabase.from(table).insert(values as any)
    },
    update: (values: TableUpdate<T>) => {
      return supabase.from(table).update(values as any)
    },
    delete: () => {
      return supabase.from(table).delete()
    },
  }
}

/**
 * Helper to safely parse numeric values from query results
 */
export function parseNumeric(value: number | string | null | undefined): number {
  if (value === null || value === undefined) return 0
  if (typeof value === 'number') return value
  const parsed = parseFloat(value)
  return isNaN(parsed) ? 0 : parsed
}

