/**
 * StatusBadge — colored dot + soft background for document and version statuses.
 *
 * Document statuses:  draft | pending | validated | rejected | archived
 * Version statuses:   pending | official | rejected | superseded
 *
 * French labels are displayed.
 */

// dot color class (bg-*)
const DOT = {
  // Document
  draft:      'bg-slate-400',
  pending:    'bg-warning-400',
  validated:  'bg-accent-500',
  rejected:   'bg-danger-500',
  archived:   'bg-slate-500',
  // Version
  official:   'bg-primary-500',
  superseded: 'bg-slate-400',
}

// pill bg + text
const PILL = {
  draft:      'bg-slate-100      text-slate-700      dark:bg-slate-800  dark:text-slate-300',
  pending:    'bg-warning-100    text-warning-700    dark:bg-warning-900 dark:text-warning-300',
  validated:  'bg-accent-100     text-accent-700     dark:bg-accent-900  dark:text-accent-300',
  rejected:   'bg-danger-100     text-danger-700     dark:bg-danger-900  dark:text-danger-300',
  archived:   'bg-slate-100      text-slate-600      dark:bg-slate-800   dark:text-slate-400',
  official:   'bg-primary-100    text-primary-700    dark:bg-primary-950 dark:text-primary-300',
  superseded: 'bg-slate-100      text-slate-500      dark:bg-slate-800   dark:text-slate-400',
}

const LABEL = {
  // Document
  draft:      'Brouillon',
  pending:    'En attente',
  validated:  'Validé',
  rejected:   'Refusé',
  archived:   'Archivé',
  // Version
  official:   'Officiel',
  superseded: 'Remplacé',
}

/**
 * @param {'draft'|'pending'|'validated'|'rejected'|'archived'|'official'|'superseded'} status
 * @param {'sm'|'md'} size
 */
export default function StatusBadge({ status, size = 'md', className = '' }) {
  const dot  = DOT[status]  ?? 'bg-slate-400'
  const pill = PILL[status] ?? 'bg-slate-100 text-slate-700'
  const label = LABEL[status] ?? status

  const paddingText = size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs'

  return (
    <span
      className={[
        'inline-flex items-center gap-1.5 rounded-full font-medium',
        paddingText,
        pill,
        className,
      ].join(' ')}
    >
      <span
        className={['block h-1.5 w-1.5 rounded-full shrink-0', dot].join(' ')}
        aria-hidden="true"
      />
      {label}
    </span>
  )
}
