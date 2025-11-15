/**
 * Profile utility functions
 */

import type { Profile } from '@/lib/types/database'

export type ProfileCompleteness = {
  isComplete: boolean
  missingFields: string[]
}

/**
 * Check profile completeness
 * Critical fields for invoice generation:
 * - display_name
 * - address_line1
 * - postal_code
 * - city
 * - country
 * - email
 * - siret
 * Note: Bank information (IBAN, BIC, bank_name) is now managed in the RIBs section
 */
export function getProfileCompleteness(profile: Profile): ProfileCompleteness {
  const criticalFields: Array<{ key: keyof Profile; label: string }> = [
    { key: 'display_name', label: 'Display Name' },
    { key: 'address_line1', label: 'Address Line 1' },
    { key: 'postal_code', label: 'Postal Code' },
    { key: 'city', label: 'City' },
    { key: 'country', label: 'Country' },
    { key: 'email', label: 'Email' },
    { key: 'siret', label: 'SIRET' },
  ]

  const missingFields: string[] = []

  criticalFields.forEach(({ key, label }) => {
    const value = profile[key]
    if (!value || (typeof value === 'string' && value.trim() === '')) {
      missingFields.push(label)
    }
  })

  return {
    isComplete: missingFields.length === 0,
    missingFields,
  }
}

