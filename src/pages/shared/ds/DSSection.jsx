/** Reusable section wrapper for the design system page */
export default function DSSection({ id, title, description, children }) {
  return (
    <section id={id} className="scroll-mt-20 space-y-5">
      <div className="border-b border-[var(--color-border)] pb-3">
        <h2 className="font-heading text-lg font-bold text-[var(--color-text-primary)]">
          {title}
        </h2>
        {description && (
          <p className="mt-0.5 text-sm text-[var(--color-text-secondary)]">{description}</p>
        )}
      </div>
      {children}
    </section>
  )
}

export function DSGrid({ cols = 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3', className = '', children }) {
  return (
    <div className={['grid gap-4', cols, className].join(' ')}>
      {children}
    </div>
  )
}

export function DSRow({ label, children, className = '' }) {
  return (
    <div className={['space-y-2', className].join(' ')}>
      {label && (
        <p className="text-xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
          {label}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-3">{children}</div>
    </div>
  )
}
