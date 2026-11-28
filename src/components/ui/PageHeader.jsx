import { motion } from 'framer-motion'
import { ChevronRight } from 'lucide-react'
import { Link } from 'react-router-dom'

/**
 * PageHeader — page-level heading with breadcrumb + action slot.
 *
 * Props:
 *  title:       string (required)
 *  subtitle:    string
 *  breadcrumbs: Array<{ label: string, href?: string }>
 *  actions:     ReactNode (buttons, etc.)
 *  className:   extra wrapper classes
 */
export default function PageHeader({
  title,
  subtitle,
  breadcrumbs = [],
  actions,
  className = '',
}) {
  return (
    <motion.header
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.25, ease: 'easeOut' }}
      className={['mb-6 space-y-3', className].join(' ')}
    >
      {/* Breadcrumb */}
      {breadcrumbs.length > 0 && (
        <nav aria-label="Fil d'Ariane">
          <ol className="flex flex-wrap items-center gap-1 text-xs text-[var(--color-text-muted)]">
            {breadcrumbs.map((crumb, i) => (
              <li key={i} className="flex items-center gap-1">
                {i > 0 && (
                  <ChevronRight size={12} className="shrink-0" aria-hidden="true" />
                )}
                {crumb.href ? (
                  <Link
                    to={crumb.href}
                    className="hover:text-[var(--color-text-primary)] transition-colors"
                  >
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="text-[var(--color-text-secondary)] font-medium">
                    {crumb.label}
                  </span>
                )}
              </li>
            ))}
          </ol>
        </nav>
      )}

      {/* Title row */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-heading text-2xl font-bold tracking-tight text-[var(--color-text-primary)] truncate">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {actions}
          </div>
        )}
      </div>
    </motion.header>
  )
}
