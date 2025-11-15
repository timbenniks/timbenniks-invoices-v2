/**
 * Badge component - Atomic design system
 * Standardized badge component for status indicators
 */

import { getStatusColor } from '@/lib/utils/invoice'

export type BadgeVariant = 'status' | 'default' | 'info' | 'success' | 'warning' | 'error'

interface BadgeProps {
  children: React.ReactNode
  variant?: BadgeVariant
  status?: string // For status variant
  size?: 'sm' | 'md'
  className?: string
}

const variantStyles: Record<Exclude<BadgeVariant, 'status'>, string> = {
  default: 'bg-gray-100 text-gray-800',
  info: 'bg-blue-100 text-blue-800',
  success: 'bg-green-100 text-green-800',
  warning: 'bg-yellow-100 text-yellow-800',
  error: 'bg-red-100 text-red-800',
}

const sizeStyles = {
  sm: 'px-2 py-0.5 text-xs',
  md: 'px-3 py-1.5 text-sm',
}

export function Badge({
  children,
  variant = 'default',
  status,
  size = 'sm',
  className = '',
}: BadgeProps) {
  // If status variant, use getStatusColor utility
  let colorClass: string
  if (variant === 'status' && status) {
    colorClass = getStatusColor(status)
  } else {
    colorClass = variantStyles[variant as Exclude<BadgeVariant, 'status'>]
  }

  return (
    <span
      className={`inline-flex items-center font-semibold rounded-full ${colorClass} ${sizeStyles[size]} ${className}`}
    >
      {children}
    </span>
  )
}

