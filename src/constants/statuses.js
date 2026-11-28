/**
 * Document and Version statuses with French labels and colors.
 */
export const DOCUMENT_STATUSES = {
  DRAFT: 'draft',
  PENDING: 'pending',
  VALIDATED: 'validated',
  REJECTED: 'rejected',
  ARCHIVED: 'archived',
}

export const VERSION_STATUSES = {
  PENDING: 'pending',
  OFFICIAL: 'official',
  REJECTED: 'rejected',
  SUPERSEDED: 'superseded',
}

export const STATUS_LABELS = {
  // Document statuses
  draft: 'Brouillon',
  pending: 'En attente',
  validated: 'Validé',
  rejected: 'Refusé',
  archived: 'Archivé',

  // Version statuses
  official: 'Officiel',
  superseded: 'Remplacé',

  // Cross-dept & access statuses
  approved: 'Approuvé',
  expired: 'Expiré',
}

export const STATUS_COLORS = {
  draft: {
    dot: 'bg-slate-400',
    pill: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  },
  pending: {
    dot: 'bg-warning-400',
    pill: 'bg-warning-100 text-warning-700 dark:bg-warning-900 dark:text-warning-300',
  },
  validated: {
    dot: 'bg-accent-500',
    pill: 'bg-accent-100 text-accent-700 dark:bg-accent-900 dark:text-accent-300',
  },
  official: {
    dot: 'bg-primary-500',
    pill: 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300',
  },
  rejected: {
    dot: 'bg-danger-500',
    pill: 'bg-danger-100 text-danger-700 dark:bg-danger-900 dark:text-danger-300',
  },
  archived: {
    dot: 'bg-slate-500',
    pill: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
  },
  superseded: {
    dot: 'bg-slate-400',
    pill: 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400',
  },
}
