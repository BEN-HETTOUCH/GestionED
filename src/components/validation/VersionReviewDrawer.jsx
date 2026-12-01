import { useState } from 'react'
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import RejectModal from '@/components/ui/RejectModal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'

export default function VersionReviewDrawer({
  isOpen,
  onClose,
  item, // validation item or document
  onApprove,
  onReject,
  onRevert,
  isActionLoading = false,
}) {
  const [showRejectModal, setShowRejectModal] = useState(false)

  if (!item) return null

  // Resolve current version (official) vs new version (pending)
  const officialVersion = {
    version_number: item.version_number > 1 ? item.version_number - 1 : 1,
    status: 'official',
    author: item.official_author || 'Sophie Bernard',
    date: item.official_date || 'Il y a 15 jours',
    size: item.official_size || '245 Ko',
    checksum: 'a89c42b109e2...98f4',
    title: item.title,
    confidential: false,
    contentPreview: 'Contenu antérieur de référence validé par la hiérarchie. Clauses générales conformes à la politique de l\'entreprise.',
  }

  const newVersion = {
    version_number: item.version_number || 2,
    status: 'pending',
    author: item.submitted_by_name || item.owner_name || 'Pierre Martin',
    date: item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : "Aujourd'hui",
    size: item.size || '285 Ko',
    checksum: 'e3b0c44298fc...7ae1',
    title: item.title,
    confidential: true,
    contentPreview: 'Nouvelle révision incluant l\'avenant budgétaire Q4 2024, les conditions de télétravail révisées et les garanties de conformité.',
    notes: item.details || 'Mise à jour des clauses d\'assurance et ajustement des annexes.',
  }

  const handleApprove = () => {
    onApprove(item)
  }

  const handleRejectSubmit = (reason) => {
    setShowRejectModal(false)
    onReject(item, reason)
  }

  const handleRevert = () => {
    if (onRevert) onRevert(item)
  }

  return (
    <>
      <Modal
        isOpen={isOpen}
        onClose={onClose}
        title={`Revue de version — ${item.title}`}
        size="half"
      >
        <div className="space-y-6">
          {/* Header context card */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/80 dark:border-slate-800 flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-white dark:bg-slate-800 shadow-sm border border-slate-100 dark:border-slate-700">
                <FileTypeIcon type={item.file_type || 'pdf'} className="h-6 w-6" />
              </div>
              <div>
                <h4 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                  {item.title}
                </h4>
                <p className="text-xs text-slate-400 mt-0.5">
                  Type : {(item.file_type || 'DOCUMENT').toUpperCase()} • Soumis par <span className="font-medium text-slate-700 dark:text-slate-300">{item.submitted_by_name || item.owner_name}</span>
                </p>
              </div>
            </div>
            <StatusBadge status="pending" size="sm" />
          </div>

          {/* Banner of actions */}
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold">Décision requise de validation :</span>
              <p className="mt-0.5 opacity-90 leading-relaxed">
                {item.review_stage === 'department'
                  ? 'Votre approbation transmet le document au Super Administrateur. Il reste en attente et ne devient pas officiel avant sa validation finale.'
                  : "Tant que le Super Administrateur n'a pas validé cette version, l'ancienne version reste le document officiel pour tous les collaborateurs."}
              </p>
            </div>
          </div>

          {/* ── Side-by-Side Comparison ── */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* LEFT: Version Officielle */}
            <div className="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col justify-between space-y-4 shadow-sm">
              <div>
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Version officielle
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      v{officialVersion.version_number}
                    </span>
                  </div>
                  <StatusBadge status="official" size="sm" />
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-800/50">
                    <span className="text-slate-400">Auteur</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{officialVersion.author}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-800/50">
                    <span className="text-slate-400">Date</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{officialVersion.date}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-800/50">
                    <span className="text-slate-400">Taille</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{officialVersion.size}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-slate-50 dark:border-slate-800/50">
                    <span className="text-slate-400">Confidentialité</span>
                    <span className="text-slate-700 dark:text-slate-300">Standard</span>
                  </div>
                </div>

                {/* Preview Box */}
                <div className="mt-4 p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 min-h-[110px]">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
                    Aperçu textuel
                  </span>
                  <p className="line-clamp-4 leading-relaxed italic">
                    "{officialVersion.contentPreview}"
                  </p>
                </div>
              </div>

              <div className="pt-2 text-[10px] font-mono text-slate-400 truncate">
                SHA: {officialVersion.checksum}
              </div>
            </div>

            {/* RIGHT: Nouvelle Version (Pending Review) */}
            <div className="p-4 rounded-2xl border-2 border-primary-500/40 bg-primary-50/10 dark:bg-primary-950/20 flex flex-col justify-between space-y-4 shadow-sm relative">
              <div className="absolute top-2 right-2">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-warning-100 text-warning-700 dark:bg-warning-950 dark:text-warning-300 border border-warning-200 dark:border-warning-800">
                  En attente
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between pb-2 mb-3 border-b border-primary-100 dark:border-primary-900/50">
                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400">
                      Nouvelle version
                    </span>
                    <span className="px-1.5 py-0.5 text-[10px] font-bold rounded bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300">
                      v{newVersion.version_number}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between py-1 border-b border-primary-100/50 dark:border-primary-900/40">
                    <span className="text-slate-400">Auteur</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{newVersion.author}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-primary-100/50 dark:border-primary-900/40">
                    <span className="text-slate-400">Date</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200">{newVersion.date}</span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-primary-100/50 dark:border-primary-900/40">
                    <span className="text-slate-400">Taille</span>
                    <span className="font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                      {newVersion.size} (+40 Ko)
                    </span>
                  </div>
                  <div className="flex justify-between py-1 border-b border-primary-100/50 dark:border-primary-900/40">
                    <span className="text-slate-400">Confidentialité</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300">
                      Confidentiel
                    </span>
                  </div>
                </div>

                {/* Preview Box with diff highlight */}
                <div className="mt-4 p-3 rounded-xl bg-white dark:bg-slate-900 border border-primary-200 dark:border-primary-800 text-xs text-slate-700 dark:text-slate-300 min-h-[110px]">
                  <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wider block mb-1">
                    Différences & Changements
                  </span>
                  <p className="line-clamp-4 leading-relaxed font-medium">
                    "{newVersion.contentPreview}"
                  </p>
                </div>
              </div>

              <div className="pt-2 text-[10px] font-mono text-slate-400 truncate">
                SHA: {newVersion.checksum}
              </div>
            </div>
          </div>

          {/* Action buttons footer */}
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={handleRevert}
              className="w-full sm:w-auto text-slate-600 dark:text-slate-300"
              disabled={isActionLoading}
            >
              <RotateCcw className="h-4 w-4 mr-1.5" />
              Revenir à l'ancienne
            </Button>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRejectModal(true)}
                className="border-danger-200 text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/50"
                disabled={isActionLoading}
              >
                <XCircle className="h-4 w-4 mr-1.5" />
                Rejeter (Motif)
              </Button>

              <Button
                variant="primary"
                size="sm"
                onClick={handleApprove}
                loading={isActionLoading}
                className="shadow-md shadow-primary-500/20 font-semibold"
              >
                <CheckCircle2 className="h-4 w-4 mr-1.5" />
                {item.review_stage === 'department' ? 'Approuver et transmettre' : 'Valider définitivement'}
              </Button>
            </div>
          </div>
        </div>
      </Modal>

      {/* Reject Modal */}
      <RejectModal
        isOpen={showRejectModal}
        onClose={() => setShowRejectModal(false)}
        onReject={handleRejectSubmit}
        title={`Rejeter la version v${newVersion.version_number}`}
        isLoading={isActionLoading}
      />
    </>
  )
}
