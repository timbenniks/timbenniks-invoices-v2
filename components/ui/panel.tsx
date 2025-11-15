/**
 * Panel component - Atomic design system
 * Standardized sidebar/panel component (collapsible)
 */

'use client'

import { useState, ReactNode } from 'react'

interface PanelProps {
  title: string
  children: ReactNode
  preview?: ReactNode // Content shown when collapsed
  defaultExpanded?: boolean
  className?: string
  onExpandedChange?: (expanded: boolean) => void
}

export function Panel({
  title,
  children,
  preview,
  defaultExpanded = false,
  className = '',
  onExpandedChange,
}: PanelProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded)

  const handleToggle = () => {
    const newState = !isExpanded
    setIsExpanded(newState)
    onExpandedChange?.(newState)
  }

  return (
    <aside className={`w-full lg:w-72 ${className}`}>
      <div className="bg-white shadow-sm rounded-lg border p-4">
        <button
          onClick={handleToggle}
          className="w-full flex items-center justify-between mb-3 group"
        >
          <h2 className="font-heading text-sm font-semibold uppercase tracking-wide text-indigo-600">
            {title}
          </h2>
          <svg
            className={`w-4 h-4 text-indigo-600 transition-transform ${
              isExpanded ? 'rotate-180' : ''
            }`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 9l-7 7-7-7"
            />
          </svg>
        </button>

        {isExpanded ? children : preview}
      </div>
    </aside>
  )
}

