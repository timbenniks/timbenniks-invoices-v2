import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getAllRibsForUser } from '@/lib/db/ribs'
import RibsManagement from '@/components/ribs/ribs-management'

export default async function RibsPage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get all RIBs (including inactive)
  const ribs = await getAllRibsForUser()

  return (
    <div>
      <div className="mb-8">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-gray-900">Bank Accounts (RIBs)</h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage your bank accounts. The most recently created active RIB will be used as the default for new invoices.
        </p>
      </div>

      <RibsManagement ribs={ribs} />
    </div>
  )
}

