import { forwardRef } from 'react'
import { motion } from 'framer-motion'
import { Loader2 } from 'lucide-react'

/**
 * Button — primary/secondary/ghost/danger × sm/md/lg.
 * Supports loading state, left/right icon slots, and forwardRef.
 */

const BASE =
  'inline-flex items-center justify-center gap-2 font-medium rounded-xl ' +
  'transition-colors duration-150 focus-visible:outline-none ' +
  'focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-primary-500 ' +
  'disabled:pointer-events-none disabled:opacity-50 select-none'

const VARIANTS = {
  primary:
    'gradient-primary text-white shadow-md ' +
    'hover:opacity-90 focus-visible:ring-offset-[var(--color-surface)]',
  secondary:
    'bg-[var(--color-surface-secondary)] text-[var(--color-text-primary)] ' +
    'border border-[var(--color-border)] shadow-xs ' +
    'hover:bg-[var(--color-surface-tertiary)]',
  outline:
    'bg-transparent text-[var(--color-text-primary)] ' +
    'border border-[var(--color-border)] shadow-xs ' +
    'hover:bg-[var(--color-surface-secondary)]',
  ghost:
    'bg-transparent text-[var(--color-text-secondary)] ' +
    'hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)]',
  danger:
    'bg-danger-600 text-white shadow-md ' +
    'hover:bg-danger-700 focus-visible:ring-danger-500',
  success:
    'bg-accent-600 text-white shadow-md ' +
    'hover:bg-accent-700 focus-visible:ring-accent-500',
}

const SIZES = {
  sm: 'h-8  px-3 text-xs',
  md: 'h-10 px-4 text-sm',
  lg: 'h-12 px-6 text-base',
}

const ICON_SIZES = { sm: 14, md: 16, lg: 18 }

const MotionButton = motion.create('button')

const Button = forwardRef(function Button(
  {
    variant = 'primary',
    size = 'md',
    loading = false,
    iconLeft,
    iconRight,
    children,
    className = '',
    disabled,
    ...props
  },
  ref
) {
  const iconSize = ICON_SIZES[size]

  return (
    <MotionButton
      ref={ref}
      whileHover={{ y: -2, boxShadow: '0 6px 20px 0 rgb(0 0 0 / 0.12)' }}
      whileTap={{ scale: 0.98 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      disabled={disabled || loading}
      className={[BASE, VARIANTS[variant], SIZES[size], className].join(' ')}
      {...props}
    >
      {loading ? (
        <Loader2 size={iconSize} className="animate-spin" aria-hidden="true" />
      ) : (
        iconLeft && <span aria-hidden="true">{iconLeft}</span>
      )}
      {children}
      {!loading && iconRight && (
        <span aria-hidden="true">{iconRight}</span>
      )}
    </MotionButton>
  )
})

export default Button
