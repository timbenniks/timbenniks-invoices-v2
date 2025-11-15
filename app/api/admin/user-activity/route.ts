import { NextRequest, NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/utils/auth'
import { getAdminUserActivity } from '@/lib/db/admin'

export async function GET(request: NextRequest) {
  try {
    // Require admin role
    await requireAdmin()

    const searchParams = request.nextUrl.searchParams
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json({ error: 'userId is required' }, { status: 400 })
    }

    const activities = await getAdminUserActivity(userId, 20)

    return NextResponse.json(activities)
  } catch (error) {
    console.error('Error fetching user activity:', error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : 'Failed to fetch activity' },
      { status: 500 }
    )
  }
}

