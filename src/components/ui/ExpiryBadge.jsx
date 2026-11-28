/**
 * ExpiryBadge — shows time remaining until an access permission expires.
 *
 * Rules:
 *  - expired (past):        "Expiré"           → danger (rose)
 *  - < 3 days:              "Expire dans X j"  → danger
 *  - 3 ≤ days < 7:          "Expire dans X j"  → warning (amber)
 *  - ≥ 7 days:              "Expire dans X j"  → neutral (slate)
 *  - < 1 day but > 0:       "Expire dans Xh"   → danger
 *
 * @param {Date|string|number} expiresAt — expiry date/timestamp
 * @param {'sm'|'md'} size
 */

const THEMES = {
  expired: {
    dot:  'bg-danger-500',
    pill: 'bg-danger-100 text-danger-700 dark:bg-danger-900 dark:text-danger-300',
  },
  critical: {
    dot:  'bg-danger-400',
    pill: 'bg-danger-100 text-danger-700 dark:bg-danger-900 dark:text-danger-300',
  },
  warning: {
    dot:  'bg-warning-400',
    pill: 'bg-warning-100 text-warning-700 dark:bg-warning-900 dark:text-warning-300',
  },
  neutral: {
    dot:  'bg-slate-400',
    pill: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  },
}

function resolveThemeAndLabel(expiresAt) {
  const now    = Date.now()
  const target = new Date(expiresAt).getTime()
  const diffMs = target - now

  if (diffMs <= 0) {
    return { theme: 'expired', label: 'Expiré' }
  }

  const diffHours = diffMs / (1000 * 60 * 60)
  const diffDays  = diffMs / (1000 * 60 * 60 * 24)

  if (diffHours < 24) {
    const h = Math.ceil(diffHours)
    return { theme: 'critical', label: `Expire dans ${h}h` }
  }

  const d = Math.ceil(diffDays)

  if (diffDays < 3) {
    return { theme: 'critical', label: `Expire dans ${d} j` }
  }

  if (diffDays < 7) {
    return { theme: 'warning', label: `Expire dans ${d} j` }
  }

  return { theme: 'neutral', label: `Expire dans ${d} j` }
}

export default function ExpiryBadge({ expiresAt, size = 'md', className = '' }) {
  if (!expiresAt) return null

  const { theme, label } = resolveThemeAndLabel(expiresAt)
  const { dot, pill } = THEMES[theme]

  const paddingText = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full font-medium',
        paddingText,
        pill,
        className,
      ].join(' ')}
      title={`Accès expirant le ${new Date(expiresAt).toLocaleDateString('fr-FR')}`}
    >
      <span
        className={['block h-1.5 w-1.5 rounded-full shrink-0', dot].join(' ')}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
