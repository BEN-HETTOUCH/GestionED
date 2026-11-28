import { motion, AnimatePresence } from 'framer-motion'
import { Moon, Sun } from 'lucide-react'
import { useTheme } from '@/context/ThemeContext'

/**
 * ThemeToggle — light ↔ dark toggle button.
 * Persisted to localStorage via ThemeContext.
 * Animated icon swap (rotate + fade).
 */
export default function ThemeToggle({ className = '' }) {
  const { dark, toggle } = useTheme()

  return (
    <motion.button
      onClick={toggle}
      whileHover={{ scale: 1.06 }}
      whileTap={{ scale: 0.94 }}
      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
      aria-label={dark ? 'Passer en mode clair' : 'Passer en mode sombre'}
      className={[
        'relative flex h-9 w-9 items-center justify-center rounded-xl',
        'border border-[var(--color-border)] bg-[var(--color-surface-secondary)]',
        'text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)]',
        'hover:bg-[var(--color-surface-tertiary)] transition-colors',
        'focus-visible:outline-none focus-visible:ring-2',
        'focus-visible:ring-primary-500 focus-visible:ring-offset-2',
        'focus-visible:ring-offset-[var(--color-surface)]',
        className,
      ].join(' ')}
    >
      <AnimatePresence mode="wait" initial={false}>
        {dark ? (
          <motion.span
            key="sun"
            initial={{ rotate: -60, opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0,   opacity: 1, scale: 1   }}
            exit={{   rotate: 60,  opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            className="absolute flex items-center justify-center"
          >
            <Sun size={16} />
          </motion.span>
        ) : (
          <motion.span
            key="moon"
            initial={{ rotate: 60,  opacity: 0, scale: 0.6 }}
            animate={{ rotate: 0,   opacity: 1, scale: 1   }}
            exit={{   rotate: -60, opacity: 0, scale: 0.6 }}
            transition={{ duration: 0.18, ease: 'easeInOut' }}
            className="absolute flex items-center justify-center"
          >
            <Moon size={16} />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  )
}
