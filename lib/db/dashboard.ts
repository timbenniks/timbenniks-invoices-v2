/**
 * Dashboard statistics queries
 */

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { requireAuth } from '@/lib/utils/auth'
import { filterByPaymentDate } from '@/lib/utils/date'

export interface RevenueByYear {
  year: number
  total: number
  paid: number
  unpaid: number
}

export interface RevenueByQuarter {
  quarter: string
  total: number
  paid: number
  unpaid: number
}

export interface InvoiceCounts {
  draft: number
  sent: number
  paid: number
  unpaid: number
  overdue: number
  total: number
}

export interface PaidRevenueFilter {
  year?: number
  quarter?: string // "Q1", "Q2", "Q3", "Q4"
}

/**
 * Get available years from invoices (both issue date and payment date)
 */
export async function getAvailableYears(): Promise<number[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('year, date_paid')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')

  if (error) throw error

  const yearsSet = new Set<number>()

  ;(data ?? []).forEach((invoice: any) => {
    const invoiceData = invoice as { year: number; date_paid: string | null }
    
    // Add invoice issue year
    yearsSet.add(invoiceData.year)
    
    // Add payment year if invoice is paid
    if (invoiceData.date_paid) {
      const paidYear = new Date(invoiceData.date_paid).getFullYear()
      yearsSet.add(paidYear)
    }
  })

  return Array.from(yearsSet).sort((a, b) => b - a) // Sort descending
}

export async function getRevenueByYear(filter?: PaidRevenueFilter): Promise<RevenueByYear[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase.from('invoices').select('year, order_total, paid, date_paid')
  
  if (filter) {
    // When filtering, only show paid invoices with date_paid
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)
  } else {
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')
  }

  const { data, error } = await query

  if (error) throw error

  let filtered = data ?? []
  
  // Apply date filter if specified
  if (filter) {
    filtered = filterByPaymentDate(filtered, filter)
  }

  const grouped = filtered.reduce((acc: Record<number, RevenueByYear>, invoice: any) => {
    const invoiceData = invoice as { year: number; order_total: number; paid: boolean | null; date_paid: string | null }
    
    // Use payment year when filtering, otherwise use invoice year
    const year = filter && invoiceData.date_paid 
      ? new Date(invoiceData.date_paid).getFullYear()
      : invoiceData.year
    
    if (!acc[year]) {
      acc[year] = { year, total: 0, paid: 0, unpaid: 0 }
    }
    acc[year].total += Number(invoiceData.order_total)
    if (invoiceData.paid) {
      acc[year].paid += Number(invoiceData.order_total)
    } else {
      acc[year].unpaid += Number(invoiceData.order_total)
    }
    return acc
  }, {} as Record<number, RevenueByYear>)

  return (Object.values(grouped) as RevenueByYear[]).sort((a, b) => b.year - a.year)
}

export async function getRevenueByQuarter(year?: number): Promise<RevenueByQuarter[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase.from('invoices').select('creation_quarter, order_total, paid')
  query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')

  if (year) {
    query = query.eq('year', year)
  }

  const { data, error } = await query

  if (error) throw error

  const grouped = (data ?? []).reduce((acc: Record<string, RevenueByQuarter>, invoice: any) => {
    const invoiceData = invoice as {
      creation_quarter: string | null
      order_total: number
      paid: boolean | null
    }
    const quarter = invoiceData.creation_quarter || 'Unknown'
    if (!acc[quarter]) {
      acc[quarter] = { quarter, total: 0, paid: 0, unpaid: 0 }
    }
    acc[quarter].total += Number(invoiceData.order_total)
    if (invoiceData.paid) {
      acc[quarter].paid += Number(invoiceData.order_total)
    } else {
      acc[quarter].unpaid += Number(invoiceData.order_total)
    }
    return acc
  }, {} as Record<string, RevenueByQuarter>)

  return (Object.values(grouped) as RevenueByQuarter[]).sort((a, b) => {
    const order = ['Q1', 'Q2', 'Q3', 'Q4']
    return order.indexOf(a.quarter) - order.indexOf(b.quarter)
  })
}

export async function getInvoiceCounts(filter?: PaidRevenueFilter): Promise<InvoiceCounts> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase.from('invoices').select('status, date_paid')
  
  if (filter) {
    // When filtering, only show paid invoices with date_paid
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)
  } else {
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')
  }

  const { data, error } = await query

  if (error) throw error

  let filtered = data ?? []
  
  // Apply date filter if specified
  if (filter) {
    filtered = filterByPaymentDate(filtered, filter)
  }

  const counts: InvoiceCounts = {
    draft: 0,
    sent: 0,
    paid: 0,
    unpaid: 0,
    overdue: 0,
    total: filtered.length,
  }

  filtered.forEach((invoice: any) => {
    const status = (invoice as { status: string }).status
    if (status === 'draft') counts.draft++
    else if (status === 'sent') counts.sent++
    else if (status === 'paid') counts.paid++
    else if (status === 'unpaid') counts.unpaid++
    else if (status === 'overdue') counts.overdue++
  })

  return counts
}

export async function getOutstandingTotal(): Promise<number> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase.from('invoices').select('order_total')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', false)

  if (error) throw error

  return (data ?? []).reduce((sum: number, invoice: any) => {
    return sum + Number((invoice as { order_total: number }).order_total)
  }, 0)
}

export interface MonthlyRevenue {
  month: string
  monthNumber: number
  year: number
  total: number
  paid: number
  unpaid: number
}

export interface TopCustomer {
  customerId: string
  customerName: string
  totalRevenue: number
  invoiceCount: number
}

/**
 * Get monthly revenue for the last 12 months
 */
export async function getMonthlyRevenue(): Promise<MonthlyRevenue[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  const query: any = supabase
    .from('invoices')
    .select('issue_date, order_total, paid')
  const { data, error } = await query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').order('issue_date', { ascending: false })

  if (error) throw error

  const now = new Date()
  const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1)

  const grouped: Record<string, MonthlyRevenue> = {}

  // Initialize all months
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    grouped[key] = {
      month: `${monthNames[date.getMonth()]} ${date.getFullYear()}`,
      monthNumber: date.getMonth() + 1,
      year: date.getFullYear(),
      total: 0,
      paid: 0,
      unpaid: 0,
    }
  }

  ;(data ?? []).forEach((invoice: any) => {
    const invoiceData = invoice as { issue_date: string; order_total: number; paid: boolean | null }
    const invoiceDate = new Date(invoiceData.issue_date)
    
    if (invoiceDate >= twelveMonthsAgo) {
      const key = `${invoiceDate.getFullYear()}-${String(invoiceDate.getMonth() + 1).padStart(2, '0')}`
      if (grouped[key]) {
        grouped[key].total += Number(invoiceData.order_total)
        if (invoiceData.paid) {
          grouped[key].paid += Number(invoiceData.order_total)
        } else {
          grouped[key].unpaid += Number(invoiceData.order_total)
        }
      }
    }
  })

  return Object.values(grouped).sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year
    return a.monthNumber - b.monthNumber
  })
}

/**
 * Get top customers by revenue
 */
export async function getTopCustomers(
  limit: number = 5,
  filter?: PaidRevenueFilter
): Promise<TopCustomer[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase
    .from('invoices')
    .select('customer_id, order_total, date_paid, customer:customers(id, name)')
  
  if (filter) {
    // When filtering, only show paid invoices with date_paid
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)
  } else {
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')
  }

  const { data, error } = await query

  if (error) throw error

  // Apply date filter if specified
  let filtered = filter ? filterByPaymentDate(data ?? [], filter) : (data ?? [])

  const customerMap: Record<string, TopCustomer> = {}

  filtered.forEach((invoice: any) => {
    const invoiceData = invoice as {
      customer_id: string
      order_total: number
      date_paid: string | null
      customer: { id: string; name: string } | null
    }

    if (!invoiceData.customer_id || !invoiceData.customer) return

    const customerId = invoiceData.customer_id
    if (!customerMap[customerId]) {
      customerMap[customerId] = {
        customerId,
        customerName: invoiceData.customer.name,
        totalRevenue: 0,
        invoiceCount: 0,
      }
    }

    customerMap[customerId].totalRevenue += Number(invoiceData.order_total)
    customerMap[customerId].invoiceCount += 1
  })

  return Object.values(customerMap)
    .sort((a, b) => b.totalRevenue - a.totalRevenue)
    .slice(0, limit)
}

/**
 * Get average invoice value over time (by year)
 */
export async function getAverageInvoiceValue(
  filter?: PaidRevenueFilter
): Promise<{ year: number; average: number; count: number }[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase.from('invoices').select('year, order_total, date_paid')
  
  if (filter) {
    // When filtering, only show paid invoices with date_paid
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)
  } else {
    query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice')
  }

  const { data, error } = await query

  if (error) throw error

  // Apply date filter if specified
  let filtered = filter ? filterByPaymentDate(data ?? [], filter) : (data ?? [])

  const grouped: Record<number, { total: number; count: number }> = {}

  filtered.forEach((invoice: any) => {
    const invoiceData = invoice as { year: number; order_total: number; date_paid: string | null }
    
    // Use payment year when filtering, otherwise use invoice year
    const year = filter && invoiceData.date_paid
      ? new Date(invoiceData.date_paid).getFullYear()
      : invoiceData.year
    
    if (!grouped[year]) {
      grouped[year] = { total: 0, count: 0 }
    }
    grouped[year].total += Number(invoiceData.order_total)
    grouped[year].count += 1
  })

  return Object.entries(grouped)
    .map(([year, data]) => ({
      year: parseInt(year),
      average: data.count > 0 ? data.total / data.count : 0,
      count: data.count,
    }))
    .sort((a, b) => a.year - b.year)
}

/**
 * Get paid revenue filtered by payment date (for tax reporting)
 * This filters invoices where date_paid falls within the specified year/quarter
 */
export async function getPaidRevenueByDatePaid(
  filter?: PaidRevenueFilter
): Promise<{
  totalPaid: number
  invoiceCount: number
  invoices: Array<{
    invoice_number: string
    date_paid: string
    order_total: number
    customer_name: string
  }>
}> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase
    .from('invoices')
    .select('invoice_number, date_paid, order_total, paid_quarter, customer:customers(name)')
  
  query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)

  const { data, error } = await query

  if (error) throw error

  const filtered = filter ? filterByPaymentDate(data ?? [], filter) : (data ?? [])

  const totalPaid = filtered.reduce((sum: number, invoice: any) => {
    return sum + Number(invoice.order_total)
  }, 0)

  const invoices = filtered.map((invoice: any) => ({
    invoice_number: invoice.invoice_number,
    date_paid: invoice.date_paid,
    order_total: Number(invoice.order_total),
    customer_name: invoice.customer?.name || 'Unknown',
  }))

  return {
    totalPaid,
    invoiceCount: filtered.length,
    invoices,
  }
}

/**
 * Get monthly paid revenue filtered by payment date
 */
export async function getMonthlyPaidRevenue(
  filter?: PaidRevenueFilter
): Promise<MonthlyRevenue[]> {
  const userId = await requireAuth()
  const supabase = await createServerSupabaseClient()

  let query: any = supabase
    .from('invoices')
    .select('date_paid, order_total, paid')
  
  query = query.eq('user_id', userId).eq('is_active', true).eq('document_type', 'invoice').eq('paid', true).not('date_paid', 'is', null)

  const { data, error } = await query

  if (error) throw error

  // Apply date filter if specified
  let filtered = filter ? filterByPaymentDate(data ?? [], filter) : (data ?? [])

  const now = new Date()
  const twelveMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 11, 1)

  const grouped: Record<string, MonthlyRevenue> = {}

  // Initialize all months
  for (let i = 11; i >= 0; i--) {
    const date = new Date(now.getFullYear(), now.getMonth() - i, 1)
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    grouped[key] = {
      month: `${monthNames[date.getMonth()]} ${date.getFullYear()}`,
      monthNumber: date.getMonth() + 1,
      year: date.getFullYear(),
      total: 0,
      paid: 0,
      unpaid: 0,
    }
  }

  filtered.forEach((invoice: any) => {
    const invoiceData = invoice as { date_paid: string; order_total: number; paid: boolean | null }
    if (!invoiceData.date_paid) return

    const paidDate = new Date(invoiceData.date_paid)
    const paidYear = paidDate.getFullYear()
    const paidMonth = paidDate.getMonth() + 1

    if (paidDate >= twelveMonthsAgo) {
      const key = `${paidYear}-${String(paidMonth).padStart(2, '0')}`
      if (grouped[key]) {
        grouped[key].total += Number(invoiceData.order_total)
        grouped[key].paid += Number(invoiceData.order_total)
      }
    }
  })

  return Object.values(grouped).sort((a, b) => {
    if (a.year !== b.year) return a.year - b.year
    return a.monthNumber - b.monthNumber
  })
}
