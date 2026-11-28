/**
 * User roles in the GED platform.
 * Strict role identifiers as defined in GEMINI.md.
 */
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN_DEPT: 'admin_dept',
  EMPLOYE: 'employe',
}

export const ROLE_LABELS = {
  [ROLES.SUPER_ADMIN]: 'Super Administrateur',
  [ROLES.ADMIN_DEPT]: 'Administrateur Département',
  [ROLES.EMPLOYE]: 'Employé',
}

export const ROLE_COLORS = {
  [ROLES.SUPER_ADMIN]: {
    bg: 'bg-primary-50 dark:bg-primary-950/60',
    text: 'text-primary-700 dark:text-primary-300',
    border: 'border-primary-200 dark:border-primary-800',
    dot: 'bg-primary-500',
  },
  [ROLES.ADMIN_DEPT]: {
    bg: 'bg-accent-50 dark:bg-accent-950/60',
    text: 'text-accent-700 dark:text-accent-300',
    border: 'border-accent-200 dark:border-accent-800',
    dot: 'bg-accent-500',
  },
  [ROLES.EMPLOYE]: {
    bg: 'bg-slate-100 dark:bg-slate-800',
    text: 'text-slate-700 dark:text-slate-300',
    border: 'border-slate-200 dark:border-slate-700',
    dot: 'bg-slate-400',
  },
}
