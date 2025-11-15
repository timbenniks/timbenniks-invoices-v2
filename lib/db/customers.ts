/**
 * Customer database operations
 * Uses Supabase client for queries (MCP is used for migrations/schema)
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import type { Customer, CustomerInsert, CustomerUpdate } from '@/lib/types/database'

export async function getCustomers() {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('customers').select('*')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).order('name')

  if (error) throw error
  return (data ?? []) as Customer[]
}

export async function getCustomerById(id: string) {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('customers').select('*')
  const { data, error } = await query.eq('id', id).eq('user_id', userId).single()

  if (error) throw error
  return data as Customer
}

export async function createCustomer(data: Omit<CustomerInsert, 'user_id'>) {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const insertData: CustomerInsert = { ...data, user_id: userId }
  const query: any = supabase.from('customers').insert(insertData as any)
  const { data: customer, error } = await query.select().single()

  if (error) throw error
  return customer as Customer
}

export async function updateCustomer(id: string, data: CustomerUpdate) {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = (supabase.from('customers') as any).update({ ...data, updated_at: new Date().toISOString() } as any)
  const { data: customer, error } = await query.eq('id', id).eq('user_id', userId).select().single()

  if (error) throw error
  return customer as Customer
}

export async function deleteCustomer(id: string) {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('customers').delete()
  const { error } = await query.eq('id', id).eq('user_id', userId)

  if (error) throw error
}

export interface CustomerStatistics {
  totalRevenue: number
  paidRevenue: number
  outstandingAmount: number
  invoiceCount: number
  averageInvoiceValue: number
  firstInvoiceDate: string | null
  lastInvoiceDate: string | null
  yearsWorkingTogether: number
  statusBreakdown: {
    draft: number
    sent: number
    paid: number
    unpaid: number
    overdue: number
  }
  mostCommonCurrency: string | null
}

export async function getCustomerStatistics(customerId: string): Promise<CustomerStatistics> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('order_total, paid, status, issue_date, currency')
  const { data, error } = await query.eq('user_id', userId).eq('customer_id', customerId).eq('is_active', true).order('issue_date', { ascending: true })

  if (error) throw error

  const invoices = (data ?? []) as Array<{
    order_total: number
    paid: boolean | null
    status: string
    issue_date: string
    currency: string | null
  }>

  if (invoices.length === 0) {
    return {
      totalRevenue: 0,
      paidRevenue: 0,
      outstandingAmount: 0,
      invoiceCount: 0,
      averageInvoiceValue: 0,
      firstInvoiceDate: null,
      lastInvoiceDate: null,
      yearsWorkingTogether: 0,
      statusBreakdown: {
        draft: 0,
        sent: 0,
        paid: 0,
        unpaid: 0,
        overdue: 0,
      },
      mostCommonCurrency: null,
    }
  }

  const totalRevenue = invoices.reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const paidRevenue = invoices
    .filter((inv) => inv.paid === true)
    .reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const outstandingAmount = invoices
    .filter((inv) => inv.paid !== true)
    .reduce((sum, inv) => sum + Number(inv.order_total), 0)
  const averageInvoiceValue = totalRevenue / invoices.length

  const dates = invoices.map((inv) => new Date(inv.issue_date)).sort((a, b) => a.getTime() - b.getTime())
  const firstInvoiceDate = dates[0]?.toISOString().split('T')[0] || null
  const lastInvoiceDate = dates[dates.length - 1]?.toISOString().split('T')[0] || null

  // Calculate years working together
  let yearsWorkingTogether = 0
  if (firstInvoiceDate && lastInvoiceDate) {
    const firstYear = new Date(firstInvoiceDate).getFullYear()
    const lastYear = new Date(lastInvoiceDate).getFullYear()
    yearsWorkingTogether = lastYear - firstYear + 1 // +1 to include both years
  }

  const statusBreakdown = {
    draft: invoices.filter((inv) => inv.status === 'draft').length,
    sent: invoices.filter((inv) => inv.status === 'sent').length,
    paid: invoices.filter((inv) => inv.status === 'paid').length,
    unpaid: invoices.filter((inv) => inv.status === 'unpaid').length,
    overdue: invoices.filter((inv) => inv.status === 'overdue').length,
  }

  // Find most common currency
  const currencyCounts: Record<string, number> = {}
  invoices.forEach((inv) => {
    const currency = inv.currency || 'EUR'
    currencyCounts[currency] = (currencyCounts[currency] || 0) + 1
  })
  const mostCommonCurrency =
    Object.keys(currencyCounts).length > 0
      ? Object.entries(currencyCounts).sort((a, b) => b[1] - a[1])[0][0]
      : null

  return {
    totalRevenue,
    paidRevenue,
    outstandingAmount,
    invoiceCount: invoices.length,
    averageInvoiceValue,
    firstInvoiceDate,
    lastInvoiceDate,
    yearsWorkingTogether,
    statusBreakdown,
    mostCommonCurrency,
  }
}
