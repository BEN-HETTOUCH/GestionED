import React from 'react'
import { motion } from 'framer-motion'
import Button from './Button'

/**
 * EmptyState — zero-data placeholder with icon, title, description, and optional CTA.
 *
 * Props:
 *  - icon:        Lucide icon element (or any SVG/element)
 *  - title:       string
 *  - description: string
 *  - action:      { label: string, onClick: fn, icon?: element, href?: string }
 *  - className:   extra wrapper classes
 */

export default function EmptyState({
  icon,
  title,
  description,
  action,
  className = '',
}) {
  // Support both JSX element (<Trash2 />) and component reference (Trash2)
  const IconEl = icon
    ? React.isValidElement(icon)
      ? icon
      : React.createElement(icon, { className: 'h-8 w-8' })
    : null

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, ease: 'easeOut' }}
      className={[
        'flex flex-col items-center justify-center gap-4 py-16 px-6 text-center',
        className,
      ].join(' ')}
    >
      {IconEl && (
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--color-surface-secondary)] text-[var(--color-text-muted)]">
          <span className="[&>svg]:h-8 [&>svg]:w-8">{IconEl}</span>
        </div>
      )}

      <div className="max-w-xs space-y-1.5">
        <h3 className="font-heading text-base font-semibold text-[var(--color-text-primary)]">
          {title}
        </h3>
        {description && (
          <p className="text-sm leading-relaxed text-[var(--color-text-secondary)]">
            {description}
          </p>
        )}
      </div>

      {action && (
        React.isValidElement(action) ? (
          action
        ) : (
          <Button
            variant="primary"
            size="md"
            iconLeft={action.icon}
            onClick={action.onClick}
            {...(action.href ? { as: 'a', href: action.href } : {})}
          >
            {action.label}
          </Button>
        )
      )}
    </motion.div>
  )
}
