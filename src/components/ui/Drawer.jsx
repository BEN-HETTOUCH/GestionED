import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

/**
 * Drawer — slides in from the right.
 * Props: isOpen, onClose, title, children, footer, width (sm|md|lg)
 */

const WIDTHS = {
  sm: 'w-80',
  md: 'w-96',
  lg: 'w-[480px]',
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Drawer({
  isOpen,
  onClose,
  title,
  children,
  footer,
  width = 'md',
}) {
  const drawerRef = useRef(null)
  const previousActiveElement = useRef(null)

  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement
    } else if (previousActiveElement.current && typeof previousActiveElement.current.focus === 'function') {
      previousActiveElement.current.focus()
    }
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  useEffect(() => {
    if (!isOpen || !drawerRef.current) return
    const el = drawerRef.current
    const nodes = [...el.querySelectorAll(FOCUSABLE)]
    requestAnimationFrame(() => nodes[0]?.focus())

    const trap = (e) => {
      if (e.key !== 'Tab' || nodes.length === 0) return
      const first = nodes[0]; const last = nodes[nodes.length - 1]
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus() }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    el.addEventListener('keydown', trap)
    return () => el.removeEventListener('keydown', trap)
  }, [isOpen])

  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [isOpen])

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            ref={drawerRef}
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 360, damping: 36 }}
            className={[
              'relative z-10 flex flex-col h-full max-h-screen',
              'border-l border-[var(--color-border)]',
              'bg-[var(--color-surface)] shadow-xl',
              WIDTHS[width],
            ].join(' ')}
          >
            {/* Header */}
            <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
              {title && (
                <h2 className="font-heading text-lg font-semibold text-[var(--color-text-primary)]">
                  {title}
                </h2>
              )}
              <button
                onClick={onClose}
                className={[
                  'rounded-lg p-1.5 transition-colors',
                  'text-[var(--color-text-muted)] hover:bg-[var(--color-surface-secondary)]',
                  'hover:text-[var(--color-text-primary)]',
                  !title ? 'ml-auto' : '',
                ].join(' ')}
                aria-label="Fermer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto p-6">{children}</div>

            {/* Footer */}
            {footer && (
              <div className="shrink-0 border-t border-[var(--color-border)] px-6 py-4">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
