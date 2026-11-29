import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import {
  UploadCloud,
  FileCheck2,
  KeyRound,
  Trash2,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Search,
  ArrowRight,
  RefreshCw,
  FileText,
  AlertTriangle,
} from 'lucide-react'
import { documentsApi } from '@/api/documents'
import { crossDeptApi } from '@/api/crossDept'
import { requestsApi } from '@/api/requests'
import { useAuth } from '@/hooks/useAuth'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'

export default function MyRequests() {
  const { user } = useAuth()
  const [activeTab, setActiveTab] = useState('uploads') // 'uploads' | 'versions' | 'access' | 'deletions'
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Fetch documents (to filter employee uploads)
  const {
    data: docsRes,
    isLoading: loadingDocs,
    isError: errorDocs,
    refetch: refetchDocs,
  } = useQuery({
    queryKey: ['my-requests-docs'],
    queryFn: () => documentsApi.getAll({ per_page: 100 }),
  })
  const documents = docsRes?.data?.items || []

  // Employee's own documents (uploads)
  const myUploads = useMemo(() => {
    return documents.filter((d) => d.owner_id === user?.id)
  }, [documents, user?.id])

  // Employee's pending versions
  const myPendingVersions = useMemo(() => {
    return documents.filter(
      (d) => d.latest_version && d.latest_version.status === 'pending' && d.owner_id === user?.id
    )
  }, [documents, user?.id])

  // 2. Fetch cross-dept access requests
  const {
    data: crossRes,
    isLoading: loadingCross,
  } = useQuery({
    queryKey: ['my-cross-dept'],
    queryFn: () => crossDeptApi.getAll(),
  })
  const crossRequests = crossRes?.data || []
  const myAccessRequests = crossRequests.filter((r) => r.requester_id === user?.id)

  // 3. Fetch deletion requests
  const {
    data: delRes,
    isLoading: loadingDel,
  } = useQuery({
    queryKey: ['my-deletion-requests'],
    queryFn: () => requestsApi.getDeletionRequests(),
  })
  const myDeletionRequests = delRes?.data || []

  const tabs = [
    { id: 'uploads', label: `Mes téléversements (${myUploads.length})`, icon: UploadCloud },
    { id: 'versions', label: `Mes modifications (${myPendingVersions.length})`, icon: FileCheck2 },
    { id: 'access', label: `Demandes d'accès (${myAccessRequests.length})`, icon: KeyRound },
    { id: 'deletions', label: `Demandes de suppression (${myDeletionRequests.length})`, icon: Trash2 },
  ]

  const isLoading = loadingDocs || loadingCross || loadingDel

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Mes Demandes & Suivi</span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Suivez l'état d'avancement de vos téléversements, révisions, requêtes d'accès et de suppression.
          </p>
        </div>

        {/* Global Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une demande..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* ── Animated Tabs Navigation ── */}
      <div className="flex items-center gap-1 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        {tabs.map((tab) => {
          const Icon = tab.icon
          const isActive = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                isActive
                  ? 'text-primary-600 dark:text-primary-400 font-bold'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {isActive && (
                <motion.div
                  layoutId="my-requests-tab"
                  className="absolute inset-0 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/50 dark:border-primary-800/50"
                  transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                />
              )}
              <Icon className="h-4 w-4 relative z-10" />
              <span className="relative z-10">{tab.label}</span>
            </button>
          )
        })}
      </div>

      {/* ── Tab Content ── */}
      {isLoading ? (
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height="h-16" rounded="rounded-xl" />
          ))}
        </Card>
      ) : errorDocs ? (
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger vos demandes
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Une erreur est survenue lors de la récupération des données.
          </p>
          <button
            type="button"
            onClick={() => refetchDocs()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-primary-600 hover:bg-primary-700 text-white text-xs font-semibold transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Réessayer
          </button>
        </Card>
      ) : (
        <div className="space-y-4">
          {/* TAB 1: MES TÉLÉVERSEMENTS */}
          {activeTab === 'uploads' && (
            <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
              {myUploads.length === 0 ? (
                <EmptyState
                  icon={UploadCloud}
                  title="Aucun téléversement"
                  description="Vous n'avez soumis aucun document pour le moment."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-4 py-3">Document</th>
                        <th className="px-4 py-3">Dossier</th>
                        <th className="px-4 py-3">Date soumission</th>
                        <th className="px-4 py-3">Statut & Décision</th>
                        <th className="px-4 py-3">Chronologie / Motif</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {myUploads.map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <FileTypeIcon type={doc.type} className="h-4 w-4" />
                              <span className="font-semibold text-slate-900 dark:text-white">
                                {doc.title}
                              </span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-slate-500">{doc.folder_name}</td>
                          <td className="px-4 py-3 text-slate-400">
                            {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={doc.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 max-w-xs">
                            {doc.status === 'rejected' ? (
                              <span className="text-danger-600 dark:text-danger-400 font-medium block truncate">
                                Motif : Contenu non conforme aux exigences.
                              </span>
                            ) : doc.status === 'validated' ? (
                              <span className="text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Validé par l'administration
                              </span>
                            ) : (
                              <span className="text-warning-600 dark:text-warning-400 flex items-center gap-1">
                                <Clock className="h-3.5 w-3.5" />
                                En attente de validation N+1
                              </span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link to={`/documents/${doc.id}`}>
                              <Button variant="ghost" size="sm" className="h-7 text-xs">
                                Détails <ArrowRight className="h-3 w-3 ml-1" />
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* TAB 2: MES MODIFICATIONS (VERSIONS EN ATTENTE) */}
          {activeTab === 'versions' && (
            <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
              {myPendingVersions.length === 0 ? (
                <EmptyState
                  icon={FileCheck2}
                  title="Aucune modification en attente"
                  description="Aucune révision de version en cours de validation."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-4 py-3">Document</th>
                        <th className="px-4 py-3">Version soumise</th>
                        <th className="px-4 py-3">Statut de la version</th>
                        <th className="px-4 py-3">Version officielle actuelle</th>
                        <th className="px-4 py-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {myPendingVersions.map((doc) => (
                        <tr key={doc.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {doc.title}
                          </td>
                          <td className="px-4 py-3">
                            <span className="px-2 py-0.5 rounded font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                              v{doc.latest_version?.version_number || 2}
                            </span>
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status="pending" size="sm" />
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            v{(doc.latest_version?.version_number || 2) - 1} (active)
                          </td>
                          <td className="px-4 py-3 text-right">
                            <Link to={`/documents/${doc.id}`}>
                              <Button variant="outline" size="sm" className="h-7 text-xs">
                                Comparer
                              </Button>
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* TAB 3: DEMANDES D'ACCÈS */}
          {activeTab === 'access' && (
            <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
              {myAccessRequests.length === 0 ? (
                <EmptyState
                  icon={KeyRound}
                  title="Aucune demande d'accès"
                  description="Aucune demande d'accès inter-département formulée."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-4 py-3">Document cible</th>
                        <th className="px-4 py-3">Département cible</th>
                        <th className="px-4 py-3">Droit demandé</th>
                        <th className="px-4 py-3">Date</th>
                        <th className="px-4 py-3">Statut & Décision</th>
                        <th className="px-4 py-3">Motif communiqué</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {myAccessRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {req.document_title || `Document #${req.document_id}`}
                          </td>
                          <td className="px-4 py-3 text-slate-500">
                            {req.target_department_name || `Département #${req.target_department_id}`}
                          </td>
                          <td className="px-4 py-3">
                            <span className="capitalize">{req.permission || 'Lecture'}</span>
                          </td>
                          <td className="px-4 py-3 text-slate-400">
                            {new Date(req.created_at).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={req.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-xs truncate">
                            {req.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}

          {/* TAB 4: DEMANDES DE SUPPRESSION */}
          {activeTab === 'deletions' && (
            <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
              {myDeletionRequests.length === 0 ? (
                <EmptyState
                  icon={Trash2}
                  title="Aucune demande de suppression"
                  description="Aucune demande de suppression enregistrée."
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                      <tr>
                        <th className="px-4 py-3">Document</th>
                        <th className="px-4 py-3">Date demande</th>
                        <th className="px-4 py-3">Statut</th>
                        <th className="px-4 py-3">Motif de suppression</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                      {myDeletionRequests.map((del) => (
                        <tr key={del.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                            {del.document_title}
                          </td>
                          <td className="px-4 py-3 text-slate-400">
                            {new Date(del.created_at).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="px-4 py-3">
                            <StatusBadge status={del.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-slate-600 dark:text-slate-400 max-w-sm truncate">
                            {del.reason}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
