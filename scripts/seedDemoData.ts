#!/usr/bin/env tsx

/**
 * Demo Data Seeding Script for TinyInvoices
 *
 * This script creates a dedicated demo user and seeds realistic fake data
 * for development and demonstration purposes.
 *
 * Required Environment Variables:
 * - NEXT_PUBLIC_SUPABASE_URL: Your Supabase project URL
 * - SUPABASE_SERVICE_ROLE_KEY: Service role key (bypasses RLS)
 * - DEMO_USER_EMAIL: Email for demo user (e.g., demo@tinyinvoices.app)
 * - DEMO_USER_PASSWORD: Password for demo user
 *
 * Usage:
 *   npm run seed:demo
 *
 * The script is idempotent:
 * - If demo user exists, it reuses the existing user
 * - Clears all existing data for that user before reseeding
 * - Seeds fresh data: profile, RIBs, customers, invoices, invoice_items
 *
 * This script uses the service role key to bypass RLS and should only
 * be run in local/dev/demo environments, never in production.
 */

import { createClient } from '@supabase/supabase-js'
import { Database, ProfileInsert, RibInsert, CustomerInsert, InvoiceInsert, InvoiceItemInsert, RibSnapshot } from '../lib/types/database'
import { getQuarterString } from '../lib/utils/date'
import 'dotenv/config'

type SupabaseClient = ReturnType<typeof createClient<Database>>

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY
  const demoEmail = process.env.DEMO_USER_EMAIL
  const demoPassword = process.env.DEMO_USER_PASSWORD

  if (!url || !serviceKey) {
    throw new Error('Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }

  if (!demoEmail || !demoPassword) {
    throw new Error('Missing DEMO_USER_EMAIL or DEMO_USER_PASSWORD')
  }

  const supabase = createClient<Database>(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  })

  console.log('🌱 Starting demo data seeding...')
  const demoUserId = await ensureDemoUser(supabase, demoEmail, demoPassword)
  await seedDemoDataForUser(supabase, demoUserId, demoEmail)
  console.log('✅ Demo data seeded successfully.')
  console.log(`\n📧 Login credentials:`)
  console.log(`   Email: ${demoEmail}`)
  console.log(`   Password: ${demoPassword}`)
}

main().catch((err) => {
  console.error('❌ Failed to seed demo data:', err)
  process.exit(1)
})

/**
 * Ensure demo user exists, create if not
 */
async function ensureDemoUser(
  supabase: SupabaseClient,
  email: string,
  password: string
): Promise<string> {
  // Try to find existing user via auth admin
  const { data: users, error: listError } = await supabase.auth.admin.listUsers()
  if (listError) throw listError

  const existing = users.users.find((u) => u.email === email)
  if (existing?.id) {
    console.log(`ℹ️  Demo user already exists: ${email}`)
    return existing.id
  }

  console.log(`ℹ️  Creating demo user: ${email}`)
  const { data, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  })

  if (error || !data?.user) {
    throw error ?? new Error('Failed to create demo user')
  }

  return data.user.id
}

/**
 * Seed all demo data for a user
 */
async function seedDemoDataForUser(
  supabase: SupabaseClient,
  userId: string,
  demoEmail: string
) {
  console.log(`ℹ️  Seeding data for demo user ${demoEmail} (${userId})`)

  // 1. Clear existing data for that user (respect FK ordering)
  await deleteExistingDataForUser(supabase, userId)

  // 2. Create profile
  const profile = await upsertDemoProfile(supabase, userId, demoEmail)

  // 3. Create RIBs
  const ribs = await createDemoRibs(supabase, userId)

  // 4. Create customers
  const customers = await createDemoCustomers(supabase, userId)

  // 5. Create invoices + items
  await createDemoInvoicesAndItems(supabase, userId, customers, ribs)

  console.log('ℹ️  Demo data seeding complete.')
}

/**
 * Delete all existing data for a user (respecting FK constraints)
 */
async function deleteExistingDataForUser(
  supabase: SupabaseClient,
  userId: string
) {
  console.log('ℹ️  Clearing existing demo data...')

  // Delete invoice_versions (via invoice_id)
  const { data: invoices, error: invError } = await supabase
    .from('invoices')
    .select('id')
    .eq('user_id', userId)

  if (invError) throw invError

  const invoiceIds = invoices?.map((i) => i.id) ?? []

  if (invoiceIds.length > 0) {
    // Delete invoice_versions
    const { error: delVersionsError } = await supabase
      .from('invoice_versions')
      .delete()
      .in('invoice_id', invoiceIds)
    if (delVersionsError) throw delVersionsError

    // Delete invoice_share_links
    const { error: delShareLinksError } = await supabase
      .from('invoice_share_links')
      .delete()
      .in('invoice_id', invoiceIds)
    if (delShareLinksError) throw delShareLinksError

    // Delete invoice_items
    const { error: delItemsError } = await supabase
      .from('invoice_items')
      .delete()
      .in('invoice_id', invoiceIds)
    if (delItemsError) throw delItemsError

    // Delete invoices
    const { error: delInvError } = await supabase
      .from('invoices')
      .delete()
      .eq('user_id', userId)
    if (delInvError) throw delInvError
  }

  // Delete activity_logs
  const { error: delActivityError } = await supabase
    .from('activity_logs')
    .delete()
    .eq('user_id', userId)
  if (delActivityError) throw delActivityError

  // Delete customers
  const { error: delCustError } = await supabase
    .from('customers')
    .delete()
    .eq('user_id', userId)
  if (delCustError) throw delCustError

  // Delete ribs
  const { error: delRibError } = await supabase
    .from('ribs')
    .delete()
    .eq('user_id', userId)
  if (delRibError) throw delRibError

  // Delete profile
  const { error: delProfileError } = await supabase
    .from('profiles')
    .delete()
    .eq('user_id', userId)
  if (delProfileError) throw delProfileError

  console.log('ℹ️  Existing demo data cleared.')
}

/**
 * Create or update demo profile
 */
async function upsertDemoProfile(
  supabase: SupabaseClient,
  userId: string,
  email: string
) {
  const profileData: ProfileInsert = {
    user_id: userId,
    display_name: 'Alex Demo',
    business_name: 'Demo Freelance Studio',
    address_line1: '42 Avenue des Champs-Élysées',
    address_line2: 'Bureau 301',
    postal_code: '75008',
    city: 'Paris',
    country: 'France',
    email: email,
    phone: '+33 1 23 45 67 89',
    siret: 'FR 123 456 789 01234',
    vat_number: 'FR12345678901',
    vat_note: 'TVA non applicable, art. 293 B du CGI',
    default_currency: 'EUR',
    default_secondary_currency: 'USD',
    default_secondary_rate: 1.08,
    demo_mode_enabled: true,
  }

  const { data, error } = await supabase
    .from('profiles')
    .insert(profileData)
    .select('*')
    .single()

  if (error) throw error
  console.log(`ℹ️  Created demo profile for ${profileData.business_name}`)
  return data
}

/**
 * Create demo RIBs (bank accounts)
 */
async function createDemoRibs(
  supabase: SupabaseClient,
  userId: string
) {
  const rows: RibInsert[] = [
    {
      user_id: userId,
      label: 'Crédit Agricole - Compte Pro',
      bank_name: 'Crédit Agricole',
      account_holder: 'Demo Freelance Studio',
      iban: 'FR76 1234 5678 9012 3456 7890 123',
      bic: 'AGRIFRPPXXX',
      additional_info: 'Domiciliation: Agence Paris 8ème',
      is_active: true,
      is_default: true,
    },
    {
      user_id: userId,
      label: 'BNP Paribas - Compte Secondaire',
      bank_name: 'BNP Paribas',
      account_holder: 'Demo Freelance Studio',
      iban: 'FR76 9876 5432 1098 7654 3210 987',
      bic: 'BNPAFRPP',
      additional_info: null,
      is_active: true,
      is_default: false,
    },
    {
      user_id: userId,
      label: 'Revolut Business',
      bank_name: 'Revolut',
      account_holder: 'Alex Demo',
      iban: 'LT82 3250 0114 0000 0000 0000 0000',
      bic: 'REVOLT21',
      additional_info: 'Compte multi-devises',
      is_active: true,
      is_default: false,
    },
  ]

  const { data, error } = await supabase
    .from('ribs')
    .insert(rows)
    .select('*')

  if (error) throw error
  console.log(`ℹ️  Created ${data?.length ?? 0} demo RIBs`)
  return data ?? []
}

/**
 * Create demo customers
 */
async function createDemoCustomers(
  supabase: SupabaseClient,
  userId: string
) {
  const rows: CustomerInsert[] = [
    {
      user_id: userId,
      name: 'TechStart Solutions',
      billing_name: 'TechStart Solutions SAS',
      street1: '15 Rue de la République',
      street2: null,
      city: 'Lyon',
      state: null,
      zipcode: '69001',
      country: 'France',
      tag: 'TECHSTART',
      notes: 'Client récurrent - Développement web',
    },
    {
      user_id: userId,
      name: 'Global Marketing Agency',
      billing_name: 'Global Marketing Agency Inc.',
      street1: '250 Park Avenue',
      street2: 'Suite 1500',
      city: 'New York',
      state: 'NY',
      zipcode: '10177',
      country: 'USA',
      tag: 'GMA',
      notes: 'Agence marketing internationale - Projets ponctuels',
    },
    {
      user_id: userId,
      name: 'Swiss Design Studio',
      billing_name: 'Swiss Design Studio GmbH',
      street1: 'Bahnhofstrasse 45',
      street2: null,
      city: 'Zürich',
      state: null,
      zipcode: '8001',
      country: 'Switzerland',
      tag: 'SWISSDS',
      notes: 'Studio de design suisse - Collaboration UX/UI',
    },
    {
      user_id: userId,
      name: 'Nordic Consulting AB',
      billing_name: 'Nordic Consulting AB',
      street1: 'Drottninggatan 12',
      street2: null,
      city: 'Stockholm',
      state: null,
      zipcode: '111 51',
      country: 'Sweden',
      tag: 'NORDIC',
      notes: 'Consultant en transformation digitale',
    },
    {
      user_id: userId,
      name: 'Mediterranean E-commerce',
      billing_name: 'Mediterranean E-commerce S.L.',
      street1: 'Calle Gran Vía 28',
      street2: 'Planta 3',
      city: 'Madrid',
      state: null,
      zipcode: '28013',
      country: 'Spain',
      tag: 'MEDECO',
      notes: 'Plateforme e-commerce - Maintenance mensuelle',
    },
    {
      user_id: userId,
      name: 'London Creative Collective',
      billing_name: 'London Creative Collective Ltd',
      street1: '10 Shoreditch High Street',
      street2: null,
      city: 'London',
      state: null,
      zipcode: 'E1 6PG',
      country: 'United Kingdom',
      tag: 'LCC',
      notes: 'Collectif créatif - Projets événementiels',
    },
    {
      user_id: userId,
      name: 'Berlin Tech Hub',
      billing_name: 'Berlin Tech Hub GmbH',
      street1: 'Friedrichstraße 123',
      street2: null,
      city: 'Berlin',
      state: null,
      zipcode: '10117',
      country: 'Germany',
      tag: 'BERLIN',
      notes: 'Hub technologique - Développement SaaS',
    },
  ]

  const { data, error } = await supabase
    .from('customers')
    .insert(rows)
    .select('*')

  if (error) throw error
  console.log(`ℹ️  Created ${data?.length ?? 0} demo customers`)
  return data ?? []
}

/**
 * Create demo invoices and their items
 */
async function createDemoInvoicesAndItems(
  supabase: SupabaseClient,
  userId: string,
  customers: Array<{ id: string; tag: string | null }>,
  ribs: Array<{ id: string; label: string; iban: string; bic: string | null; bank_name: string | null; account_holder: string | null; additional_info: string | null }>
) {
  if (!customers.length || !ribs.length) {
    console.log('⚠️  No customers or RIBs, skipping invoices')
    return
  }

  const primaryRib = ribs[0]
  const now = new Date()
  const currentYear = now.getFullYear()

  // Create RIB snapshot for invoices
  const ribSnapshot: RibSnapshot = {
    label: primaryRib.label,
    bank_name: primaryRib.bank_name,
    account_holder: primaryRib.account_holder,
    iban: primaryRib.iban,
    bic: primaryRib.bic,
    additional_info: primaryRib.additional_info,
  }

  // Create customer lookup by tag
  const customerByTag = new Map<string, { id: string }>()
  customers.forEach((c) => {
    if (c.tag) customerByTag.set(c.tag, { id: c.id })
  })

  // Helper to get quarter string
  const getQuarter = (date: Date): string => {
    return getQuarterString(date)
  }

  // Define demo invoices with realistic data
  const demoInvoices: Array<{
    invoice_number: string
    customerTag: string
    issue_date: Date
    date_paid: Date | null
    status: 'draft' | 'sent' | 'paid' | 'unpaid' | 'overdue'
    currency: string
    order_total: number
    tags: string[]
    items: Array<{ description: string; quantity: number; unit_price: number }>
  }> = [
    // Current year - Q4 (paid)
    {
      invoice_number: `${currentYear}-0042`,
      customerTag: 'TECHSTART',
      issue_date: new Date(currentYear, 10, 15), // November
      date_paid: new Date(currentYear, 10, 28),
      status: 'paid',
      currency: 'EUR',
      order_total: 3500.00,
      tags: ['development', 'urgent'],
      items: [
        { description: 'Développement API REST - 20h', quantity: 20, unit_price: 75.00 },
        { description: 'Intégration frontend React - 15h', quantity: 15, unit_price: 80.00 },
        { description: 'Tests et déploiement - 10h', quantity: 10, unit_price: 70.00 },
      ],
    },
    // Current year - Q4 (sent, unpaid)
    {
      invoice_number: `${currentYear}-0041`,
      customerTag: 'GMA',
      issue_date: new Date(currentYear, 9, 5), // October
      date_paid: null,
      status: 'sent',
      currency: 'USD',
      order_total: 2800.00,
      tags: ['marketing', 'strategy'],
      items: [
        { description: 'Stratégie de contenu Q4 2024 - 25h', quantity: 25, unit_price: 100.00 },
        { description: 'Analyse concurrentielle - 3h', quantity: 3, unit_price: 100.00 },
      ],
    },
    // Current year - Q4 (draft)
    {
      invoice_number: `${currentYear}-0043`,
      customerTag: 'SWISSDS',
      issue_date: new Date(currentYear, 11, 1), // December
      date_paid: null,
      status: 'draft',
      currency: 'EUR',
      order_total: 4200.00,
      tags: ['design', 'ux'],
      items: [
        { description: 'Design système complet - 30h', quantity: 30, unit_price: 120.00 },
        { description: 'Prototypage Figma - 5h', quantity: 5, unit_price: 120.00 },
      ],
    },
    // Current year - Q3 (paid)
    {
      invoice_number: `${currentYear}-0035`,
      customerTag: 'NORDIC',
      issue_date: new Date(currentYear, 7, 20), // August
      date_paid: new Date(currentYear, 8, 5),
      status: 'paid',
      currency: 'EUR',
      order_total: 1800.00,
      tags: ['consulting'],
      items: [
        { description: 'Audit technique - 12h', quantity: 12, unit_price: 150.00 },
      ],
    },
    // Current year - Q3 (overdue)
    {
      invoice_number: `${currentYear}-0030`,
      customerTag: 'MEDECO',
      issue_date: new Date(currentYear, 6, 10), // July
      date_paid: null,
      status: 'overdue',
      currency: 'EUR',
      order_total: 950.00,
      tags: ['maintenance', 'monthly'],
      items: [
        { description: 'Maintenance mensuelle juillet - 8h', quantity: 8, unit_price: 95.00 },
        { description: 'Corrections bugs critiques - 2h', quantity: 2, unit_price: 95.00 },
      ],
    },
    // Current year - Q2 (paid)
    {
      invoice_number: `${currentYear}-0025`,
      customerTag: 'LCC',
      issue_date: new Date(currentYear, 4, 15), // May
      date_paid: new Date(currentYear, 5, 1),
      status: 'paid',
      currency: 'EUR',
      order_total: 2400.00,
      tags: ['event', 'creative'],
      items: [
        { description: 'Direction artistique événement - 16h', quantity: 16, unit_price: 150.00 },
      ],
    },
    // Current year - Q2 (paid)
    {
      invoice_number: `${currentYear}-0020`,
      customerTag: 'BERLIN',
      issue_date: new Date(currentYear, 3, 22), // April
      date_paid: new Date(currentYear, 4, 10),
      status: 'paid',
      currency: 'EUR',
      order_total: 5600.00,
      tags: ['saas', 'development'],
      items: [
        { description: 'Développement fonctionnalités premium - 40h', quantity: 40, unit_price: 120.00 },
        { description: 'Optimisation performances - 8h', quantity: 8, unit_price: 100.00 },
      ],
    },
    // Current year - Q1 (paid)
    {
      invoice_number: `${currentYear}-0015`,
      customerTag: 'TECHSTART',
      issue_date: new Date(currentYear, 1, 10), // February
      date_paid: new Date(currentYear, 2, 5),
      status: 'paid',
      currency: 'EUR',
      order_total: 1950.00,
      tags: ['development'],
      items: [
        { description: 'Refactoring codebase - 15h', quantity: 15, unit_price: 90.00 },
        { description: 'Migration base de données - 5h', quantity: 5, unit_price: 120.00 },
      ],
    },
    // Last year - Q4 (paid)
    {
      invoice_number: `${currentYear - 1}-0085`,
      customerTag: 'GMA',
      issue_date: new Date(currentYear - 1, 10, 12), // November
      date_paid: new Date(currentYear - 1, 11, 3),
      status: 'paid',
      currency: 'USD',
      order_total: 3200.00,
      tags: ['marketing', 'campaign'],
      items: [
        { description: 'Campagne marketing Black Friday - 28h', quantity: 28, unit_price: 100.00 },
        { description: 'Analyse ROI - 4h', quantity: 4, unit_price: 100.00 },
      ],
    },
    // Last year - Q4 (paid)
    {
      invoice_number: `${currentYear - 1}-0080`,
      customerTag: 'SWISSDS',
      issue_date: new Date(currentYear - 1, 9, 8), // October
      date_paid: new Date(currentYear - 1, 10, 1),
      status: 'paid',
      currency: 'EUR',
      order_total: 2700.00,
      tags: ['design'],
      items: [
        { description: 'Redesign identité visuelle - 18h', quantity: 18, unit_price: 150.00 },
      ],
    },
    // Last year - Q3 (paid)
    {
      invoice_number: `${currentYear - 1}-0070`,
      customerTag: 'NORDIC',
      issue_date: new Date(currentYear - 1, 7, 15), // August
      date_paid: new Date(currentYear - 1, 8, 2),
      status: 'paid',
      currency: 'EUR',
      order_total: 2250.00,
      tags: ['consulting', 'transformation'],
      items: [
        { description: 'Stratégie transformation digitale - 15h', quantity: 15, unit_price: 150.00 },
      ],
    },
    // Last year - Q3 (paid)
    {
      invoice_number: `${currentYear - 1}-0065`,
      customerTag: 'MEDECO',
      issue_date: new Date(currentYear - 1, 6, 5), // July
      date_paid: new Date(currentYear - 1, 7, 1),
      status: 'paid',
      currency: 'EUR',
      order_total: 760.00,
      tags: ['maintenance', 'monthly'],
      items: [
        { description: 'Maintenance mensuelle juillet - 8h', quantity: 8, unit_price: 95.00 },
      ],
    },
    // Last year - Q2 (paid)
    {
      invoice_number: `${currentYear - 1}-0055`,
      customerTag: 'LCC',
      issue_date: new Date(currentYear - 1, 4, 20), // May
      date_paid: new Date(currentYear - 1, 5, 15),
      status: 'paid',
      currency: 'EUR',
      order_total: 1800.00,
      tags: ['event'],
      items: [
        { description: 'Conception identité événement - 12h', quantity: 12, unit_price: 150.00 },
      ],
    },
    // Last year - Q2 (paid)
    {
      invoice_number: `${currentYear - 1}-0050`,
      customerTag: 'BERLIN',
      issue_date: new Date(currentYear - 1, 3, 18), // April
      date_paid: new Date(currentYear - 1, 4, 5),
      status: 'paid',
      currency: 'EUR',
      order_total: 4800.00,
      tags: ['saas'],
      items: [
        { description: 'Développement module analytics - 32h', quantity: 32, unit_price: 120.00 },
        { description: 'Tests automatisés - 8h', quantity: 8, unit_price: 120.00 },
      ],
    },
    // Last year - Q1 (paid)
    {
      invoice_number: `${currentYear - 1}-0045`,
      customerTag: 'TECHSTART',
      issue_date: new Date(currentYear - 1, 1, 12), // February
      date_paid: new Date(currentYear - 1, 2, 1),
      status: 'paid',
      currency: 'EUR',
      order_total: 1650.00,
      tags: ['development', 'api'],
      items: [
        { description: 'Développement API GraphQL - 12h', quantity: 12, unit_price: 100.00 },
        { description: 'Documentation technique - 3h', quantity: 3, unit_price: 90.00 },
      ],
    },
    // Two years ago - Q4 (paid)
    {
      invoice_number: `${currentYear - 2}-0035`,
      customerTag: 'GMA',
      issue_date: new Date(currentYear - 2, 10, 8), // November
      date_paid: new Date(currentYear - 2, 11, 2),
      status: 'paid',
      currency: 'USD',
      order_total: 2500.00,
      tags: ['marketing'],
      items: [
        { description: 'Stratégie SEO - 20h', quantity: 20, unit_price: 100.00 },
        { description: 'Audit technique site - 5h', quantity: 5, unit_price: 100.00 },
      ],
    },
    // Two years ago - Q3 (paid)
    {
      invoice_number: `${currentYear - 2}-0025`,
      customerTag: 'SWISSDS',
      issue_date: new Date(currentYear - 2, 7, 22), // August
      date_paid: new Date(currentYear - 2, 8, 10),
      status: 'paid',
      currency: 'EUR',
      order_total: 2100.00,
      tags: ['design', 'ui'],
      items: [
        { description: 'Design interface utilisateur - 14h', quantity: 14, unit_price: 150.00 },
      ],
    },
    // Two years ago - Q2 (paid)
    {
      invoice_number: `${currentYear - 2}-0015`,
      customerTag: 'NORDIC',
      issue_date: new Date(currentYear - 2, 4, 10), // May
      date_paid: new Date(currentYear - 2, 5, 1),
      status: 'paid',
      currency: 'EUR',
      order_total: 1950.00,
      tags: ['consulting'],
      items: [
        { description: 'Audit architecture système - 13h', quantity: 13, unit_price: 150.00 },
      ],
    },
  ]

  // Convert to invoice inserts
  const invoiceInserts: InvoiceInsert[] = demoInvoices.map((inv) => {
    const customer = customerByTag.get(inv.customerTag) ?? customers[0]
    const issueQuarter = getQuarter(inv.issue_date)
    const paidQuarter = inv.date_paid ? getQuarter(inv.date_paid) : null

    return {
      user_id: userId,
      customer_id: customer.id,
      rib_id: primaryRib.id,
      rib_snapshot: ribSnapshot,
      invoice_number: inv.invoice_number,
      issue_date: inv.issue_date.toISOString().slice(0, 10),
      date_paid: inv.date_paid ? inv.date_paid.toISOString().slice(0, 10) : null,
      status: inv.status,
      currency: inv.currency,
      order_total: inv.order_total,
      year: inv.issue_date.getFullYear(),
      creation_quarter: issueQuarter,
      paid_quarter: paidQuarter,
      paid: inv.date_paid !== null,
      tags: inv.tags,
      is_active: true,
      document_type: 'invoice',
      locked_at: null,
    }
  })

  const { data: insertedInvoices, error: invError } = await supabase
    .from('invoices')
    .insert(invoiceInserts)
    .select('*')

  if (invError) throw invError

  // Map invoice_number → actual DB id
  const idByNumber = new Map<string, string>()
  insertedInvoices?.forEach((row) => {
    idByNumber.set(row.invoice_number, row.id)
  })

  // Now insert invoice_items
  const itemsToInsert: InvoiceItemInsert[] = []
  demoInvoices.forEach((inv, invIndex) => {
    const invoiceId = idByNumber.get(inv.invoice_number)
    if (!invoiceId) return

    inv.items.forEach((item, itemIndex) => {
      const lineTotal = item.quantity * item.unit_price
      itemsToInsert.push({
        invoice_id: invoiceId,
        description: item.description,
        quantity: item.quantity,
        unit_price: item.unit_price,
        line_total: lineTotal,
        sort_order: itemIndex + 1,
        is_active: true,
      })
    })
  })

  if (itemsToInsert.length > 0) {
    const { error: itemsError } = await supabase
      .from('invoice_items')
      .insert(itemsToInsert)
    if (itemsError) throw itemsError
  }

  console.log(`ℹ️  Created ${insertedInvoices?.length ?? 0} demo invoices with ${itemsToInsert.length} items`)
}

