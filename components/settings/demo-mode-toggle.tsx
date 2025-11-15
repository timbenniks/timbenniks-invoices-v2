'use client'

import { useState, useTransition } from 'react'
import { updateDemoModeAction } from '@/app/(dashboard)/settings/profile/actions'

export function DemoModeToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const [isPending, startTransition] = useTransition()
  const [enabled, setEnabled] = useState(initialEnabled)

  function handleChange(event: React.ChangeEvent<HTMLInputElement>) {
    const next = event.target.checked
    setEnabled(next)
    startTransition(async () => {
      try {
        await updateDemoModeAction(next)
      } catch (err) {
        // revert on error
        setEnabled((prev) => !next)
        console.error('Failed to update demo mode', err)
      }
    })
  }

  return (
    <div className="flex items-start justify-between rounded-lg border border-slate-200 bg-white px-4 py-3">
      <div>
        <div className="text-sm font-medium text-slate-900">
          Demo / anonymous mode
        </div>
        <p className="mt-1 text-xs text-slate-500 max-w-md">
          Blur customer names, amounts, and other sensitive details in the dashboard UI
          so you can record videos or share your screen safely. This does not affect PDFs,
          exports, or public share links.
        </p>
      </div>
      <label className="inline-flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
          checked={enabled}
          disabled={isPending}
          onChange={handleChange}
        />
        <span className="text-xs text-slate-600">
          {enabled ? 'On' : 'Off'}
        </span>
      </label>
    </div>
  )
}

