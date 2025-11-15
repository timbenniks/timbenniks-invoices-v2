import { ReactNode } from 'react'
import { requireAdmin } from '@/lib/utils/auth'

export default async function AdminLayout({ children }: { children: ReactNode }) {
  // Guard: require admin role
  await requireAdmin()

  return <>{children}</>
}

