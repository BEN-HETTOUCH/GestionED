import { useState } from 'react'
import {
  GitCompare,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Layers,
  FileText,
  User,
  Calendar,
} from 'lucide-react'
import Modal from '@/components/ui/Modal'
import Badge from '@/components/ui/Badge'
import StatusBadge from '@/components/ui/StatusBadge'

export default function VersionCompareModal({ isOpen, onClose, document }) {
  if (!document || !isOpen) return null

  const versions = document.versions || [
    { version_number: 1, status: 'official', created_at: document.created_at, size: '250 Ko', creator_name: document.owner_name },
    { version_number: 2, status: 'pending', created_at: new Date().toISOString(), size: '280 Ko', creator_name: document.owner_name },
  ]

  const v1 = versions[versions.length - 1] || versions[0]
  const v2 = versions[0] || versions[1]

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Comparaison visuelle côte à côte des versions"
      size="half"
    >
      <div className="space-y-6">
        {/* Intro Banner */}
        <div className="p-3.5 rounded-xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200/60 dark:border-primary-800/60 flex items-center gap-3 text-xs text-primary-900 dark:text-primary-200">
          <GitCompare className="h-5 w-5 text-primary-600 shrink-0" />
          <p>
            Comparaison entre la version de référence (<strong>v{v1.version_number}</strong>) et la version soumise en cours de révision (<strong>v{v2.version_number}</strong>).
          </p>
        </div>

        {/* Side-by-side comparison grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* LEFT: Version Antérieure (Official) */}
          <div className="p-5 rounded-2xl border-2 border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <span className="font-heading font-black text-sm text-slate-800 dark:text-slate-100">
                  Version v{v1.version_number}
                </span>
                <StatusBadge status={v1.status || 'official'} size="sm" />
              </div>

              <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center justify-between py-1 border-b border-dashed border-slate-200 dark:border-slate-800">
                  <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-slate-400" /> Date</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {new Date(v1.created_at || document.created_at).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-dashed border-slate-200 dark:border-slate-800">
                  <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-slate-400" /> Auteur</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">
                    {v1.creator_name || document.owner_name}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-dashed border-slate-200 dark:border-slate-800">
                  <span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-slate-400" /> Poids</span>
                  <span className="font-medium text-slate-700 dark:text-slate-300">{v1.size || '250 Ko'}</span>
                </div>
              </div>

              {/* Mock content snapshot */}
              <div className="mt-4 p-3 rounded-xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-[11px] space-y-2">
                <span className="font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider block text-[10px]">
                  Extrait original :
                </span>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed italic">
                  "Clauses initiales standards. Durée d'engagement fixée à 12 mois renouvelable par tacite reconduction. Périmètre d'application : Direction générale."
                </p>
              </div>
            </div>

            <div className="p-2 text-center rounded-lg bg-slate-200/60 dark:bg-slate-800/60 text-[10px] font-mono text-slate-500">
              État : Version historique de référence
            </div>
          </div>

          {/* RIGHT: Nouvelle Version (Pending / Replaced) */}
          <div className="p-5 rounded-2xl border-2 border-primary-400/80 dark:border-primary-600/80 bg-primary-50/20 dark:bg-primary-950/20 flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-primary-200 dark:border-primary-800">
                <span className="font-heading font-black text-sm text-primary-700 dark:text-primary-300">
                  Nouvelle version v{v2.version_number}
                </span>
                <StatusBadge status={v2.status || 'pending'} size="sm" />
              </div>

              <div className="mt-3 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                <div className="flex items-center justify-between py-1 border-b border-dashed border-primary-200 dark:border-primary-800">
                  <span className="flex items-center gap-1.5"><Calendar className="h-3.5 w-3.5 text-primary-500" /> Date</span>
                  <span className="font-medium text-primary-900 dark:text-primary-100">
                    {new Date(v2.created_at || new Date()).toLocaleDateString('fr-FR')}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-dashed border-primary-200 dark:border-primary-800">
                  <span className="flex items-center gap-1.5"><User className="h-3.5 w-3.5 text-primary-500" /> Auteur</span>
                  <span className="font-medium text-primary-900 dark:text-primary-100">
                    {v2.creator_name || document.owner_name}
                  </span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-dashed border-primary-200 dark:border-primary-800">
                  <span className="flex items-center gap-1.5"><Layers className="h-3.5 w-3.5 text-primary-500" /> Poids</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400 font-bold">
                    {v2.size || '285 Ko'} (+14%)
                  </span>
                </div>
              </div>

              {/* Mock modified content snapshot with diff highlights */}
              <div className="mt-4 p-3 rounded-xl bg-white dark:bg-slate-950 border border-primary-200 dark:border-primary-800 text-[11px] space-y-2">
                <span className="font-bold text-primary-700 dark:text-primary-300 uppercase tracking-wider block text-[10px]">
                  Extrait révisé & modifications :
                </span>
                <p className="text-slate-700 dark:text-slate-300 leading-relaxed">
                  "Clauses modifiées avec ajout de l'avenant financier Q4.{' '}
                  <span className="bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 px-1 py-0.5 rounded font-medium">
                    + Extension du télétravail à 3 jours par semaine
                  </span>{' '}
                  et garantie de disponibilité renforcée à 99.9%."
                </p>
              </div>
            </div>

            <div className="p-2 text-center rounded-lg bg-primary-100 dark:bg-primary-900/60 text-[10px] font-mono text-primary-800 dark:text-primary-300 font-semibold">
              Statut : En attente d'approbation hiérarchique
            </div>
          </div>
        </div>

        {/* Diff summary stats */}
        <div className="p-4 rounded-xl bg-slate-100/70 dark:bg-slate-800/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-4">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">
              + 2 clauses ajoutées
            </span>
            <span className="text-amber-600 dark:text-amber-400 font-semibold">
              ~ 1 paragraphe réécrit
            </span>
            <span className="text-slate-500 dark:text-slate-400">
              0 suppression
            </span>
          </div>
          <span className="text-[11px] text-slate-400 font-mono">
            Diff algorithm: Git/Unified diff v3.2
          </span>
        </div>
      </div>
    </Modal>
  )
}
