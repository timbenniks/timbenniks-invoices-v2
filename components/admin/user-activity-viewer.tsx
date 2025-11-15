'use client'

import { useState, useEffect, useRef } from 'react'
import { Button } from '@/components/ui'
import { formatDate } from '@/lib/utils/date'

interface UserActivityViewerProps {
  userId: string
  userName: string
}

function formatActivityTime(dateString: string): string {
  const date = new Date(dateString)
  const now = new Date()
  const diffMs = now.getTime() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  // Today
  if (diffDays === 0) {
    if (diffMins < 1) return 'Just now'
    if (diffMins < 60) return `${diffMins}m ago`
    return `${diffHours}h ago`
  }

  // Yesterday
  if (diffDays === 1) {
    return `Yesterday ${date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    })}`
  }

  // This week
  if (diffDays < 7) {
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
    })
  }

  // Older
  return formatDate(dateString)
}

function getActionColor(action: string): string {
  switch (action) {
    case 'created':
      return 'bg-green-100 text-green-800 border-green-200'
    case 'updated':
      return 'bg-blue-100 text-blue-800 border-blue-200'
    case 'deleted':
      return 'bg-red-100 text-red-800 border-red-200'
    case 'status_changed':
      return 'bg-yellow-100 text-yellow-800 border-yellow-200'
    case 'paid':
      return 'bg-emerald-100 text-emerald-800 border-emerald-200'
    case 'unpaid':
      return 'bg-orange-100 text-orange-800 border-orange-200'
    default:
      return 'bg-gray-100 text-gray-800 border-gray-200'
  }
}

export function UserActivityViewer({ userId, userName }: UserActivityViewerProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [activities, setActivities] = useState<Array<{
    id: string
    entity_type: string
    entity_id: string
    action: string
    message: string
    created_at: string
    metadata: Record<string, unknown> | null
  }>>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  const handleToggle = async () => {
    if (isOpen) {
      setIsOpen(false)
      return
    }

    setIsLoading(true)
    setError(null)

    try {
      const response = await fetch(`/api/admin/user-activity?userId=${userId}`)
      if (!response.ok) {
        throw new Error('Failed to fetch activity')
      }
      const data = await response.json()
      setActivities(data)
      setIsOpen(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load activity')
    } finally {
      setIsLoading(false)
    }
  }

  // Close on Escape key
  useEffect(() => {
    if (!isOpen) return

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('keydown', handleEscape)
    return () => document.removeEventListener('keydown', handleEscape)
  }, [isOpen])

  return (
    <>
      <Button
        variant="text"
        size="sm"
        type="button"
        onClick={handleToggle}
        disabled={isLoading}
      >
        {isLoading ? 'Loading...' : 'View Activity'}
      </Button>

      {isOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-black bg-opacity-50 transition-opacity"
            onClick={() => setIsOpen(false)}
          ></div>

          {/* Modal */}
          <div className="flex min-h-full items-center justify-center p-4">
            <div
              ref={containerRef}
              className="relative w-full max-w-2xl transform overflow-hidden rounded-lg bg-white shadow-xl transition-all"
            >
              {/* Header */}
              <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4">
                <h3 className="text-lg font-semibold text-gray-900">
                  Recent Activity for {userName}
                </h3>
                <button
                  onClick={() => setIsOpen(false)}
                  className="text-gray-400 hover:text-gray-500 focus:outline-none"
                  aria-label="Close"
                >
                  <svg
                    className="h-6 w-6"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </button>
              </div>

              {/* Content */}
              <div className="px-6 py-4">
                {error && (
                  <div className="mb-4 rounded-md bg-red-50 p-3 text-sm text-red-600">
                    {error}
                  </div>
                )}

                {activities.length === 0 && !error && (
                  <div className="py-8 text-center text-sm text-gray-500">
                    No activity found
                  </div>
                )}

                {activities.length > 0 && (
                  <div className="max-h-[60vh] space-y-3 overflow-y-auto pr-2">
                    {activities.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3"
                      >
                        <span
                          className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium border flex-shrink-0 ${getActionColor(
                            activity.action
                          )}`}
                        >
                          {activity.action}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-gray-900">
                            {activity.message}
                          </p>
                          <p className="mt-1 text-xs text-gray-500">
                            {formatActivityTime(activity.created_at)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="border-t border-gray-200 px-6 py-4">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setIsOpen(false)}
                >
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

