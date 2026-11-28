import { motion } from 'framer-motion'
import { Palette, Plus, Download } from 'lucide-react'
import { Button, PageHeader, ThemeToggle } from '@/components/ui'
import DSSection, { DSGrid, DSRow } from './ds/DSSection'
import ActionsSection from './ds/ActionsSection'
import FormsSection from './ds/FormsSection'
import InteractiveSection from './ds/InteractiveSection'

/* ── Color palette chips ───────────────────────────────── */
const COLOR_GROUPS = [
  { label: 'Primary (Indigo)', shades: [50,100,200,300,400,500,600,700,800,900], prefix: 'primary' },
  { label: 'Accent (Emerald)', shades: [100,200,300,400,500,600,700],             prefix: 'accent'  },
  { label: 'Warning (Amber)',  shades: [100,200,300,400,500,600,700],             prefix: 'warning' },
  { label: 'Danger (Rose)',    shades: [100,200,300,400,500,600,700],             prefix: 'danger'  },
]

const NAV_LINKS = [
  ['#colors',       'Couleurs'],
  ['#buttons',      'Buttons'],
  ['#badges',       'Badges'],
  ['#avatars',      'Avatars'],
  ['#forms',        'Formulaires'],
  ['#cards',        'Cards'],
  ['#status-badges','Statuts'],
  ['#skeleton',     'Skeleton'],
  ['#empty-state',  'EmptyState'],
  ['#tabs',         'Tabs'],
  ['#tooltip',      'Tooltip'],
  ['#overlays',     'Overlays'],
  ['#datatable',    'DataTable'],
  ['#pageheader',   'PageHeader'],
]

export default function DesignSystemPage() {
  return (
    <div className="min-h-screen bg-[var(--color-surface)]">
      {/* ── Sticky top bar ── */}
      <header className="glass sticky top-0 z-40 border-b border-[var(--color-border)]">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-6 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg gradient-primary">
              <Palette size={16} className="text-white" />
            </div>
            <div>
              <span className="font-heading text-sm font-bold text-[var(--color-text-primary)]">
                GestionED
              </span>
              <span className="ml-1.5 rounded-full bg-primary-100 px-2 py-0.5 text-[10px] font-semibold text-primary-700">
                Design System
              </span>
            </div>
          </div>

          {/* Nav links */}
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.slice(0, 7).map(([href, label]) => (
              <a
                key={href}
                href={href}
                className="rounded-lg px-2.5 py-1.5 text-xs font-medium text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] hover:text-[var(--color-text-primary)] transition-colors"
              >
                {label}
              </a>
            ))}
          </nav>

          <ThemeToggle />
        </div>
      </header>

      {/* ── Hero ── */}
      <div className="relative overflow-hidden border-b border-[var(--color-border)] bg-gradient-to-br from-primary-50 via-[var(--color-surface)] to-accent-50 dark:from-primary-950/40 dark:via-[var(--color-surface)] dark:to-accent-950/20 px-6 py-16 text-center">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative mx-auto max-w-2xl space-y-4"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-primary-200 bg-primary-50 px-3 py-1 text-xs font-semibold text-primary-700 dark:border-primary-800 dark:bg-primary-950 dark:text-primary-300">
            <Palette size={12} /> UI Kit · GestionED
          </div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight text-gradient-primary">
            Design System
          </h1>
          <p className="text-base text-[var(--color-text-secondary)]">
            Tous les composants de l'interface. Utilisez le{' '}
            <ThemeToggle className="inline-flex align-middle mx-1" /> pour basculer les thèmes.
          </p>
        </motion.div>
      </div>

      {/* ── Main content ── */}
      <main className="mx-auto max-w-7xl px-6 py-12 space-y-16">

        {/* Colors */}
        <DSSection id="colors" title="Couleurs" description="Palette de tokens CSS — jamais de hex en dur dans les composants.">
          <div className="space-y-6">
            {COLOR_GROUPS.map(({ label, shades, prefix }) => (
              <div key={prefix}>
                <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                  {label}
                </p>
                <div className="flex flex-wrap gap-1">
                  {shades.map((shade) => (
                    <div key={shade} className="flex flex-col items-center gap-1">
                      <div
                        className={`h-10 w-10 rounded-xl bg-${prefix}-${shade} border border-black/5`}
                        title={`${prefix}-${shade}`}
                      />
                      <span className="text-[9px] text-[var(--color-text-muted)]">{shade}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {/* Semantic tokens */}
            <div>
              <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-[var(--color-text-muted)]">
                Surfaces & borders
              </p>
              <div className="flex flex-wrap gap-3">
                {[
                  ['Surface',     'var(--color-surface)',           'bg-[var(--color-surface)]'],
                  ['Secondary',   'var(--color-surface-secondary)', 'bg-[var(--color-surface-secondary)]'],
                  ['Tertiary',    'var(--color-surface-tertiary)',  'bg-[var(--color-surface-tertiary)]'],
                ].map(([name, _, cls]) => (
                  <div key={name} className="flex items-center gap-2">
                    <div className={`h-8 w-8 rounded-lg border border-[var(--color-border)] ${cls}`} />
                    <span className="text-xs text-[var(--color-text-secondary)]">{name}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </DSSection>

        {/* Buttons, Badges, Avatars */}
        <ActionsSection />

        {/* Forms, Cards, Status & Expiry, Skeleton, EmptyState */}
        <FormsSection />

        {/* Tabs, Tooltip, Modal, Drawer, ConfirmModal, RejectModal, DataTable */}
        <InteractiveSection />

        {/* PageHeader */}
        <DSSection id="pageheader" title="PageHeader" description="Breadcrumb + title + subtitle + action slot.">
          <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-surface-secondary)] p-6">
            <PageHeader
              title="Mes Documents"
              subtitle="Gérez et consultez tous vos documents partagés."
              breadcrumbs={[
                { label: 'Accueil', href: '/' },
                { label: 'Documents', href: '/documents' },
                { label: 'Mes Documents' },
              ]}
              actions={
                <>
                  <Button variant="secondary" size="md" iconLeft={<Download size={16} />}>
                    Exporter
                  </Button>
                  <Button size="md" iconLeft={<Plus size={16} />}>
                    Nouveau
                  </Button>
                </>
              }
            />
          </div>
        </DSSection>

        {/* Footer */}
        <footer className="border-t border-[var(--color-border)] pt-8 pb-16 text-center">
          <p className="text-sm text-[var(--color-text-muted)]">
            GestionED Design System · Tailwind v4 · Framer Motion · React 19
          </p>
        </footer>
      </main>
    </div>
  )
}
