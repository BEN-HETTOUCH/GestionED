/**
 * Skeleton — shimmer placeholder block.
 * Compose multiple <Skeleton> blocks to match the target layout.
 *
 * Props:
 *  - width:  string (Tailwind class or inline style), default '100%'
 *  - height: Tailwind height class, default 'h-4'
 *  - rounded: Tailwind rounded class, default 'rounded-xl'
 *  - className: extra classes
 *
 * Usage:
 *   <Skeleton height="h-32" />
 *   <Skeleton height="h-4" width="w-1/2" />
 *   <SkeletonCard />   ← pre-built card shape
 */

export default function Skeleton({
  height = 'h-4',
  width = 'w-full',
  rounded = 'rounded-xl',
  className = '',
  ...props
}) {
  return (
    <div
      aria-hidden="true"
      role="presentation"
      className={['skeleton', height, width, rounded, className].join(' ')}
      {...props}
    />
  )
}

/** Pre-built skeleton that matches the shape of a standard Card */
export function SkeletonCard({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={[
        'rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface)] p-6 space-y-4',
        className,
      ].join(' ')}
    >
      {/* Header row */}
      <div className="flex items-center gap-3">
        <Skeleton height="h-10" width="w-10" rounded="rounded-full" />
        <div className="flex-1 space-y-2">
          <Skeleton height="h-4" width="w-1/2" />
          <Skeleton height="h-3" width="w-1/3" />
        </div>
      </div>
      {/* Body */}
      <div className="space-y-2">
        <Skeleton height="h-3" />
        <Skeleton height="h-3" />
        <Skeleton height="h-3" width="w-4/5" />
      </div>
      {/* Footer */}
      <div className="flex gap-2 pt-1">
        <Skeleton height="h-6" width="w-16" rounded="rounded-full" />
        <Skeleton height="h-6" width="w-20" rounded="rounded-full" />
      </div>
    </div>
  )
}

/** Row-level skeleton for tables / list items */
export function SkeletonRow({ cols = 4, className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={['flex items-center gap-4 py-3 px-4', className].join(' ')}
    >
      {Array.from({ length: cols }).map((_, i) => (
        <Skeleton key={i} height="h-4" className="flex-1" />
      ))}
    </div>
  )
}
