import { useState } from 'react'
import { AlertTriangle, Info, Trash2, FileText, Settings, Bell, Users } from 'lucide-react'
import {
  Button, Tabs, Tooltip, Modal, Drawer, ConfirmModal, RejectModal, DataTable, StatusBadge, Badge, Avatar,
} from '@/components/ui'
import DSSection, { DSRow } from './DSSection'

/* ── sample data for DataTable ─────────────────────────── */
const DOC_DATA = Array.from({ length: 23 }, (_, i) => ({
  id: i + 1,
  name: `Document ${String(i + 1).padStart(2, '0')}.pdf`,
  owner: ['Alice Dupont', 'Bob Martin', 'Claire Durand', 'David Lemaire'][i % 4],
  status: ['draft', 'pending', 'validated', 'rejected', 'archived'][i % 5],
  size: `${((i + 1) * 134 % 900 + 100)} Ko`,
  date: new Date(Date.now() - i * 86400000 * 2).toLocaleDateString('fr-FR'),
}))

const COLUMNS = [
  { key: 'name',   header: 'Nom',         sortable: true,  skeletonWidth: 'w-40',
    render: (v) => <span className="font-medium flex items-center gap-2"><FileText size={14} className="text-primary-500" />{v}</span> },
  { key: 'owner',  header: 'Propriétaire', sortable: true,  skeletonWidth: 'w-28',
    render: (v) => <span className="flex items-center gap-2"><Avatar name={v} size="xs" />{v}</span> },
  { key: 'status', header: 'Statut',       sortable: false,
    render: (v) => <StatusBadge status={v} /> },
  { key: 'size',   header: 'Taille',       sortable: false, skeletonWidth: 'w-16' },
  { key: 'date',   header: 'Date',         sortable: true,  skeletonWidth: 'w-24' },
]

export default function InteractiveSection() {
  /* Modals */
  const [modal, setModal]     = useState(false)
  const [drawer, setDrawer]   = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [reject, setReject]   = useState(false)
  const [rejReason, setRejReason] = useState('')

  /* Selection */
  const [selected, setSelected] = useState([])

  return (
    <>
      {/* Tabs */}
      <DSSection id="tabs" title="Tabs" description="Animated gliding underline via layoutId.">
        <Tabs
          tabs={[
            { id: 'docs',     label: 'Documents',    icon: <FileText />,  badge: 12, content: <p className="text-sm text-[var(--color-text-secondary)]">Contenu onglet Documents.</p> },
            { id: 'users',    label: 'Utilisateurs', icon: <Users />,     badge: 3,  content: <p className="text-sm text-[var(--color-text-secondary)]">Contenu onglet Utilisateurs.</p> },
            { id: 'settings', label: 'Paramètres',   icon: <Settings />,             content: <p className="text-sm text-[var(--color-text-secondary)]">Contenu onglet Paramètres.</p> },
            { id: 'notifs',   label: 'Notifications',icon: <Bell />,      disabled: true, content: null },
          ]}
        />
      </DSSection>

      {/* Tooltip */}
      <DSSection id="tooltip" title="Tooltip" description="Hover / focus triggered, 4 positions.">
        <DSRow label="Positions">
          <Tooltip content="Tooltip en haut" position="top">
            <Button variant="secondary" size="sm">Haut</Button>
          </Tooltip>
          <Tooltip content="Tooltip en bas" position="bottom">
            <Button variant="secondary" size="sm">Bas</Button>
          </Tooltip>
          <Tooltip content="Tooltip à gauche" position="left">
            <Button variant="secondary" size="sm">Gauche</Button>
          </Tooltip>
          <Tooltip content="Tooltip à droite" position="right">
            <Button variant="secondary" size="sm">Droite</Button>
          </Tooltip>
        </DSRow>
      </DSSection>

      {/* Overlays */}
      <DSSection id="overlays" title="Modal & Drawer" description="Spring animation, blurred backdrop, ESC + focus trap.">
        <DSRow label="Triggers">
          <Button onClick={() => setModal(true)}>Ouvrir Modal</Button>
          <Button variant="secondary" onClick={() => setDrawer(true)}>Ouvrir Drawer</Button>
          <Button variant="danger" onClick={() => setConfirm(true)}
            iconLeft={<AlertTriangle size={16} />}>Confirmer suppression</Button>
          <Button variant="ghost" onClick={() => setReject(true)}>Refuser document</Button>
        </DSRow>

        {rejReason && (
          <p className="text-sm text-danger-600 mt-2">
            Motif saisi: <em>&ldquo;{rejReason}&rdquo;</em>
          </p>
        )}
      </DSSection>

      {/* DataTable */}
      <DSSection
        id="datatable"
        title="DataTable"
        description="Sorting, pagination (5/page shown), row selection, staggered entrance."
      >
        {selected.length > 0 && (
          <div className="flex items-center gap-2 mb-2">
            <Badge variant="primary">{selected.length} sélectionné{selected.length > 1 ? 's' : ''}</Badge>
            <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Désélectionner</Button>
          </div>
        )}
        <DataTable
          columns={COLUMNS}
          data={DOC_DATA}
          pageSize={5}
          selectable
          selectedIds={selected}
          onSelectionChange={setSelected}
          emptyState={{ title: 'Aucun document', description: 'Importez vos premiers documents.' }}
        />
      </DSSection>

      {/* ── Portals ───────────────────────────────────── */}
      <Modal isOpen={modal} onClose={() => setModal(false)} title="Exemple de Modal">
        <p className="text-sm text-[var(--color-text-secondary)] mb-6">
          Appuyez sur <kbd className="rounded bg-[var(--color-surface-secondary)] px-1.5 py-0.5 text-xs font-mono border border-[var(--color-border)]">Échap</kbd> ou cliquez sur la croix pour fermer.
        </p>
        <div className="flex justify-end gap-3">
          <Button variant="ghost" onClick={() => setModal(false)}>Fermer</Button>
          <Button>Valider</Button>
        </div>
      </Modal>

      <Drawer
        isOpen={drawer}
        onClose={() => setDrawer(false)}
        title="Exemple de Drawer"
        footer={
          <div className="flex justify-end gap-3">
            <Button variant="ghost" onClick={() => setDrawer(false)}>Annuler</Button>
            <Button onClick={() => setDrawer(false)}>Enregistrer</Button>
          </div>
        }
      >
        <p className="text-sm text-[var(--color-text-secondary)]">
          Le contenu du drawer s'affiche ici. Il est scrollable si le contenu dépasse la hauteur.
        </p>
        <div className="mt-6 space-y-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-xl border border-[var(--color-border)] p-4">
              <p className="text-sm font-medium text-[var(--color-text-primary)]">Élément {i + 1}</p>
            </div>
          ))}
        </div>
      </Drawer>

      <ConfirmModal
        isOpen={confirm}
        onClose={() => setConfirm(false)}
        onConfirm={() => setConfirm(false)}
        title="Supprimer le document ?"
        description="Cette action est irréversible. Le document sera définitivement supprimé."
        confirmLabel="Supprimer"
      />

      <RejectModal
        isOpen={reject}
        onClose={() => setReject(false)}
        onReject={(reason) => { setRejReason(reason); setReject(false) }}
      />
    </>
  )
}
