import { useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

/**
 * Tooltip — hover/focus tooltip with Framer Motion fade.
 *
 * Props:
 *  content:   string | ReactNode — tooltip text
 *  position:  'top' | 'bottom' | 'left' | 'right' (default 'top')
 *  delay:     ms before showing (default 150)
 *  disabled:  skip rendering tooltip
 *  children:  the trigger element
 */

const POS = {
  top:    { wrapper: 'bottom-full left-1/2 -translate-x-1/2 mb-2',    anim: { y: 4 } },
  bottom: { wrapper: 'top-full    left-1/2 -translate-x-1/2 mt-2',    anim: { y: -4 } },
  left:   { wrapper: 'right-full  top-1/2 -translate-y-1/2 mr-2',    anim: { x: 4 } },
  right:  { wrapper: 'left-full   top-1/2 -translate-y-1/2 ml-2',    anim: { x: -4 } },
}

export default function Tooltip({
  content,
  children,
  position = 'top',
  delay = 150,
  disabled = false,
}) {
  const [visible, setVisible] = useState(false)
  const timer = useRef(null)

  if (disabled || !content) return <>{children}</>

  const pos = POS[position] ?? POS.top

  function show() {
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setVisible(true), delay)
  }
  function hide() {
    clearTimeout(timer.current)
    setVisible(false)
  }

  return (
    <span
      className="relative inline-flex"
      onMouseEnter={show}
      onMouseLeave={hide}
      onFocus={show}
      onBlur={hide}
    >
      {children}

      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, ...pos.anim }}
            animate={{ opacity: 1, x: 0, y: 0 }}
            exit={{ opacity: 0, ...pos.anim }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            className={[
              'pointer-events-none absolute z-50 whitespace-nowrap rounded-lg',
              'px-2.5 py-1.5 text-xs font-medium shadow-lg',
              'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900',
              pos.wrapper,
            ].join(' ')}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  )
}
