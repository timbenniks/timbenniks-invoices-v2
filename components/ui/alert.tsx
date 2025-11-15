/**
 * Alert component - Atomic design system
 * Standardized alert/notification component
 */

export type AlertVariant = 'error' | 'warning' | 'info' | 'success'

interface AlertProps {
  variant: AlertVariant
  children: React.ReactNode
  className?: string
}

const variantStyles: Record<AlertVariant, { container: string; text: string }> = {
  error: {
    container: 'bg-red-50 border-red-200',
    text: 'text-red-800',
  },
  warning: {
    container: 'bg-yellow-50 border-yellow-200',
    text: 'text-yellow-800',
  },
  info: {
    container: 'bg-blue-50 border-blue-200',
    text: 'text-blue-800',
  },
  success: {
    container: 'bg-green-50 border-green-200',
    text: 'text-green-800',
  },
}

export function Alert({ variant, children, className = '' }: AlertProps) {
  const styles = variantStyles[variant]

  return (
    <div
      className={`rounded-md border p-3 ${styles.container} ${className}`}
      role="alert"
    >
      <p className={`text-sm ${styles.text}`}>{children}</p>
    </div>
  )
}

