import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ArrowLeftRight,
  Plus,
  Search,
  Building2,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  RefreshCw,
  Send,
  Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import { crossDeptApi } from '@/api/crossDept'
import { departmentsApi } from '@/api/departments'
import { documentsApi } from '@/api/documents'
import { useAuth } from '@/hooks/useAuth'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'

export default function CrossDept() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // State
  const [showRequestModal, setShowRequestModal] = useState(false)
  const [targetDeptId, setTargetDeptId] = useState('')
  const [selectedDocId, setSelectedDocId] = useState('')
  const [permission, setPermission] = useState('view')
  const [durationDays, setDurationDays] = useState(14)
  const [reason, setReason] = useState('')
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Fetch own cross-dept requests
  const {
    data: reqRes,
    isLoading: loadingReqs,
    isError: errorReqs,
    refetch,
  } = useQuery({
    queryKey: ['cross-dept-requests'],
    queryFn: () => crossDeptApi.getAll(),
  })
  const requests = reqRes?.data || []

  // 2. Fetch other departments
  const { data: deptsRes } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
  })
  const allDepartments = deptsRes?.data || []
  // Filter other departments
  const otherDepartments = allDepartments.filter(
    (d) => d.id !== user?.department_id
  )

  // 3. Fetch documents of other departments (using store/all docs via query)
  const { data: docsRes } = useQuery({
    queryKey: ['documents', 'all'],
    queryFn: () => documentsApi.getAll({ per_page: 100 }),
  })
  const allDocs = docsRes?.data?.items || []
  const availableTargetDocs = useMemo(() => {
    if (!targetDeptId) return []
    return allDocs.filter((d) => d.department_id === parseInt(targetDeptId, 10))
  }, [allDocs, targetDeptId])

  // Mutation: Create cross dept request
  const createRequestMutation = useMutation({
    mutationFn: (data) => crossDeptApi.create(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Demande transmise au Super Administrateur !')
      setShowRequestModal(false)
      setSelectedDocId('')
      setReason('')
      queryClient.invalidateQueries({ queryKey: ['cross-dept-requests'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de l\'envoi de la demande.')
    },
  })

  const handleSubmitRequest = (e) => {
    e.preventDefault()
    if (!selectedDocId || !reason.trim()) {
      toast.error('Veuillez sélectionner un document et indiquer le motif.')
      return
    }
    createRequestMutation.mutate({
      document_id: parseInt(selectedDocId, 10),
      permission,
      reason: reason.trim(),
    })
  }

  const filteredRequests = requests.filter((r) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      r.document_title?.toLowerCase().includes(q) ||
      r.reason?.toLowerCase().includes(q) ||
      r.target_department_name?.toLowerCase().includes(q)
    )
  })

  if (loadingReqs) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height="h-16" rounded="rounded-xl" />
          ))}
        </Card>
      </div>
    )
  }

  if (errorReqs) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Erreur lors du chargement des demandes inter-département
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Impossible de récupérer les données. Veuillez réessayer.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Accès Inter-Département</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {requests.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Sollicitez des accès temporaires aux documents d'autres départements. Les demandes sont arbitrées par le Super Administrateur.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => {
            if (otherDepartments.length > 0) {
              setTargetDeptId(String(otherDepartments[0].id))
            }
            setShowRequestModal(true)
          }}
          className="shadow-sm font-semibold self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Nouvelle demande
        </Button>
      </div>

      {/* ── Toolbar ── */}
      <Card className="p-3 sm:p-4 bg-white dark:bg-slate-900">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher une demande..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </Card>

      {/* ── Requests Table ── */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
        {filteredRequests.length === 0 ? (
          <EmptyState
            icon={ArrowLeftRight}
            title="Aucune demande inter-département"
            description={
              searchQuery
                ? 'Aucune demande ne correspond à votre recherche.'
                : "Vous n'avez formulé aucune demande d'accès inter-département pour le moment."
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3">Document ciblé</th>
                  <th className="px-4 py-3">Département cible</th>
                  <th className="px-4 py-3">Demandeur</th>
                  <th className="px-4 py-3">Droit souhaité</th>
                  <th className="px-4 py-3">Statut & Arbitrage</th>
                  <th className="px-4 py-3">Motif communiqué</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-white">
                      {req.document_title || `Document #${req.document_id}`}
                    </td>
                    <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        {req.target_department_name}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {req.requester_name}
                    </td>
                    <td className="px-4 py-3">
                      <span className="capitalize px-2 py-0.5 rounded-full font-bold bg-slate-100 dark:bg-slate-800">
                        {req.permission || 'Lecture'}
                      </span>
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

      {/* ── Modal: Nouvelle demande inter-département ── */}
      <Modal
        isOpen={showRequestModal}
        onClose={() => setShowRequestModal(false)}
        title="Demande d'accès inter-département"
        description="Cette demande sera transmise au Super Administrateur pour décision."
        size="md"
      >
        <form onSubmit={handleSubmitRequest} className="space-y-4 pt-2">
          {/* Target Department */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Département détenteur *
            </label>
            <select
              value={targetDeptId}
              onChange={(e) => {
                setTargetDeptId(e.target.value)
                setSelectedDocId('')
              }}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              required
            >
              <option value="">Sélectionner un département...</option>
              {otherDepartments.map((dept) => (
                <option key={dept.id} value={String(dept.id)}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
          </div>

          {/* Target Document */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Document recherché *
            </label>
            <select
              value={selectedDocId}
              onChange={(e) => setSelectedDocId(e.target.value)}
              disabled={!targetDeptId}
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50"
              required
            >
              <option value="">Sélectionner un document...</option>
              {availableTargetDocs.map((doc) => (
                <option key={doc.id} value={String(doc.id)}>
                  {doc.title} ({doc.size})
                </option>
              ))}
            </select>
          </div>

          {/* Permission & Duration */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Permission
              </label>
              <select
                value={permission}
                onChange={(e) => setPermission(e.target.value)}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="view">Lecture seule</option>
                <option value="edit">Modification (Version)</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Durée souhaitée
              </label>
              <select
                value={durationDays}
                onChange={(e) => setDurationDays(parseInt(e.target.value, 10))}
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="7">7 jours</option>
                <option value="14">14 jours (recommandé)</option>
                <option value="30">30 jours</option>
              </select>
            </div>
          </div>

          {/* Reason */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Justification professionnelle obligatoire *
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Expliquez pourquoi ce document est nécessaire pour vos travaux..."
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none"
              required
            />
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowRequestModal(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createRequestMutation.isPending}
            >
              <Send className="h-4 w-4 mr-1.5" />
              Soumettre la demande
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
