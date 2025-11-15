import { redirect } from 'next/navigation'
import Link from 'next/link'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getUserAvatarUrl } from '@/lib/utils/auth'
import { ProfileMenu } from '@/components/auth/profile-menu'
import type { Database } from '@/lib/types/database'

type Profile = Database['public']['Tables']['profiles']['Row']

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  // Auth guard: redirect to login if not authenticated
  if (!user) {
    redirect('/login')
  }

  // Get user avatar from auth metadata
  const avatarUrl = await getUserAvatarUrl()

  // Also check profile for avatar (may have been synced)
  const { data: profile } = await supabase
    .from('profiles')
    .select('demo_mode_enabled, avatar_url, display_name, role')
    .eq('user_id', user.id)
    .single()

  const demoModeEnabled = !!(profile as { demo_mode_enabled: boolean } | null)?.demo_mode_enabled
  // Use profile avatar if available, otherwise fall back to auth avatar
  const displayAvatarUrl = (profile as { avatar_url: string | null } | null)?.avatar_url || avatarUrl
  // Get display name from profile
  const displayName = (profile as { display_name: string | null } | null)?.display_name || null
  // Get role from profile
  const userRole = (profile as { role: string | null } | null)?.role || 'user'
  const isAdmin = userRole === 'admin'

  const wrapperClassName = demoModeEnabled ? 'demo-mode' : ''

  return (
    <div className={`min-h-screen bg-gray-50 ${wrapperClassName}`}>
      {/* Header */}
      <header className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center gap-8">
              <Link href="/" className="font-heading text-xl font-semibold text-gray-900 hover:text-gray-700">
                TinyInvoices
              </Link>
              <nav className="flex items-center gap-4">
                <Link
                  href="/"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Dashboard
                </Link>
                <Link
                  href="/invoices"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Invoices
                </Link>
                <Link
                  href="/customers"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Customers
                </Link>
                <Link
                  href="/activity"
                  className="text-sm font-medium text-gray-700 hover:text-gray-900"
                >
                  Activity
                </Link>
              </nav>
            </div>
            <ProfileMenu
              avatarUrl={displayAvatarUrl}
              email={user.email || null}
              displayName={displayName}
              isAdmin={isAdmin}
            />
          </div>
        </div>
      </header>

      {/* Main content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  )
}

