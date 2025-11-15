/**
 * FormField component - Atomic design system
 * Composite component that combines Label and Input/Select/Textarea
 * Provides consistent spacing and error handling
 */

import { ReactNode } from 'react'
import { Label } from './label'

interface FormFieldProps {
  label: string
  required?: boolean
  error?: string | boolean
  children: ReactNode
  className?: string
  labelClassName?: string
}

export function FormField({
  label,
  required = false,
  error,
  children,
  className = '',
  labelClassName = '',
}: FormFieldProps) {
  const hasError = !!error
  const errorMessage = typeof error === 'string' ? error : undefined

  // Extract id from children if it's a React element
  let htmlFor: string | undefined
  if (children && typeof children === 'object' && 'props' in children) {
    htmlFor = children.props?.id
  }

  return (
    <div className={className}>
      <Label htmlFor={htmlFor} required={required} error={hasError} className={labelClassName}>
        {label}
      </Label>
      {children}
      {errorMessage && (
        <p className="mt-1 text-sm text-red-600" role="alert">
          {errorMessage}
        </p>
      )}
    </div>
  )
}

