/**
 * Badge — generic pill badge.
 * variant: 'primary' | 'accent' | 'warning' | 'danger' | 'neutral' | 'outline'
 * size: 'sm' | 'md'
 */

const VARIANTS = {
  primary: 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300',
  accent:  'bg-accent-100  text-accent-700  dark:bg-accent-900  dark:text-accent-300',
  warning: 'bg-warning-100 text-warning-700 dark:bg-warning-900 dark:text-warning-300',
  danger:  'bg-danger-100  text-danger-700  dark:bg-danger-900  dark:text-danger-300',
  neutral: 'bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)]',
  outline: 'border border-[var(--color-border)] text-[var(--color-text-secondary)] bg-transparent',
}

const SIZES = {
  sm: 'px-2 py-0.5 text-[11px]',
  md: 'px-2.5 py-1 text-xs',
}

export default function Badge({
  variant = 'neutral',
  size = 'md',
  children,
  className = '',
  ...props
}) {
  return (
    <span
      className={[
        'inline-flex items-center gap-1 rounded-full font-medium',
        VARIANTS[variant],
        SIZES[size],
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </span>
  )
}
