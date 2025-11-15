/**
 * Label component - Atomic design system
 * Standardized label component with optional required indicator
 */

import { LabelHTMLAttributes } from 'react'

interface LabelProps extends LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean
  error?: boolean
}

export function Label({
  required = false,
  error = false,
  className = '',
  children,
  ...props
}: LabelProps) {
  const baseStyles = 'block text-sm font-medium mb-2'
  const colorStyles = error ? 'text-red-700' : 'text-gray-700'

  return (
    <label className={`${baseStyles} ${colorStyles} ${className}`} {...props}>
      {children}
      {required && <span className="text-red-500 ml-1">*</span>}
    </label>
  )
}

