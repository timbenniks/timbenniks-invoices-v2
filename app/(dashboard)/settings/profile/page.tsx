import { redirect } from 'next/navigation'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getOrCreateCurrentUserProfile } from '@/lib/db/profiles'
import { getProfileCompleteness } from '@/lib/utils/profile'
import ProfileForm from '@/components/profile/profile-form'
import { DemoModeToggle } from '@/components/settings/demo-mode-toggle'

export default async function ProfilePage() {
  const supabase = await createServerSupabaseClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  // Get or create profile
  const profile = await getOrCreateCurrentUserProfile(supabase)

  // Check completeness
  const completeness = getProfileCompleteness(profile)

  const demoModeEnabled = !!profile?.demo_mode_enabled

  return (
    <div className="space-y-6">
      <div className="mb-8">
        <h2 className="font-heading text-2xl font-bold tracking-tight text-gray-900">Profile Settings</h2>
        <p className="mt-1 text-sm text-gray-500">
          Manage your seller/company information for invoices
        </p>
      </div>

      <ProfileForm profile={profile} completeness={completeness} />

      <div className="mt-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Privacy & Demo Mode</h3>
        <DemoModeToggle initialEnabled={demoModeEnabled} />
      </div>
    </div>
  )
}

