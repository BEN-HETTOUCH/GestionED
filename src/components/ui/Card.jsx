import { motion } from 'framer-motion'

/**
 * Card — container with optional hover lift variant.
 * Props:
 *  - hover: boolean — enables translateY + shadow on hover
 *  - as: element type (default 'div')
 *  - padding: 'none' | 'sm' | 'md' | 'lg' (default 'md')
 */

const PADDING = {
  none: '',
  sm:   'p-4',
  md:   'p-6',
  lg:   'p-8',
}

export default function Card({
  children,
  hover = false,
  padding = 'md',
  className = '',
  ...props
}) {
  const base =
    'rounded-2xl border border-[var(--color-border)] ' +
    'bg-[var(--color-surface)] shadow-sm ' +
    'transition-colors duration-150 ' +
    PADDING[padding]

  if (hover) {
    return (
      <motion.div
        whileHover={{ y: -2, boxShadow: 'var(--shadow-lg)' }}
        whileTap={{ scale: 0.99 }}
        transition={{ type: 'spring', stiffness: 400, damping: 28 }}
        className={[base, 'cursor-pointer', className].join(' ')}
        {...props}
      >
        {children}
      </motion.div>
    )
  }

  return (
    <div className={[base, className].join(' ')} {...props}>
      {children}
    </div>
  )
}
