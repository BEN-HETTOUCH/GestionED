import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'

/**
 * Modal — spring-animated dialog with:
 *  - blurred backdrop (click to close)
 *  - ESC key to close
 *  - focus trap
 *  - body-scroll lock
 *  - sizes: sm | md | lg | xl | 2xl
 */

const SIZES = {
  sm:  'max-w-sm',
  md:  'max-w-md',
  lg:  'max-w-lg',
  xl:  'max-w-xl',
  '2xl': 'max-w-2xl',
  half: 'w-full sm:w-[50vw] max-w-[850px]',
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), ' +
  'textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

export default function Modal({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  hideClose = false,
  className = '',
}) {
  const panelRef = useRef(null)
  const previousActiveElement = useRef(null)

  // Save active element to restore focus when closing
  useEffect(() => {
    if (isOpen) {
      previousActiveElement.current = document.activeElement
    } else if (previousActiveElement.current && typeof previousActiveElement.current.focus === 'function') {
      previousActiveElement.current.focus()
    }
  }, [isOpen])

  // ESC to close
  useEffect(() => {
    if (!isOpen) return
    const handler = (e) => { if (e.key === 'Escape') onClose() }
    document.addEventListener('keydown', handler)
    return () => document.removeEventListener('keydown', handler)
  }, [isOpen, onClose])

  // Focus trap
  useEffect(() => {
    if (!isOpen || !panelRef.current) return
    const el = panelRef.current
    const nodes = [...el.querySelectorAll(FOCUSABLE)]
    const first = nodes[0]
    const last  = nodes[nodes.length - 1]
    // Defer focus so the element is painted
    requestAnimationFrame(() => first?.focus())

    const trap = (e) => {
      if (e.key !== 'Tab') return
      if (nodes.length === 0) { e.preventDefault(); return }
      if (e.shiftKey) {
        if (document.activeElement === first) { e.preventDefault(); last?.focus() }
      } else {
        if (document.activeElement === last) { e.preventDefault(); first?.focus() }
      }
    }
    el.addEventListener('keydown', trap)
    return () => el.removeEventListener('keydown', trap)
  }, [isOpen])

  // Body scroll lock
  useEffect(() => {
    if (!isOpen) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [isOpen])

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby={title ? 'modal-title' : undefined}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Panel */}
          <motion.div
            ref={panelRef}
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 10 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={[
              'relative z-10 w-full rounded-2xl border border-[var(--color-border)]',
              'bg-[var(--color-surface)] shadow-2xl flex flex-col max-h-[90vh]',
              SIZES[size],
              className,
            ].join(' ')}
          >
            {/* Header */}
            {(title || !hideClose) && (
              <div className="flex shrink-0 items-center justify-between border-b border-[var(--color-border)] px-6 py-4">
                {title && (
                  <h2
                    id="modal-title"
                    className="font-heading text-lg font-semibold text-[var(--color-text-primary)]"
                  >
                    {title}
                  </h2>
                )}
                {!hideClose && (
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
                )}
              </div>
            )}

            {/* Body (Scrollable View) */}
            <div className="p-6 overflow-y-auto max-h-[calc(90vh-80px)]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  )
}
