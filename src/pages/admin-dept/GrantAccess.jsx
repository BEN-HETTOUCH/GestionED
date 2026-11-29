import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  KeyRound,
  Plus,
  Search,
  Filter,
  Trash2,
  Calendar,
  Clock,
  ShieldAlert,
  AlertTriangle,
  RefreshCw,
  User,
  FileText,
  RotateCw,
  CheckCircle2,
} from 'lucide-react'
import { toast } from 'sonner'
import { accessGrantsApi } from '@/api/accessGrants'
import { documentsApi } from '@/api/documents'
import { usersApi } from '@/api/users'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import ExpiryBadge from '@/components/ui/ExpiryBadge'
import StatusBadge from '@/components/ui/StatusBadge'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Modal from '@/components/ui/Modal'
import GrantAccessModal from '@/components/access/GrantAccessModal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { staggerChildren: 0.04 },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.2 },
  },
}

export default function GrantAccess() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'expired'
  const [selectedEmployeeFilter, setSelectedEmployeeFilter] = useState('all')

  // Modals
  const [showGrantModal, setShowGrantModal] = useState(false)
  const [revokingGrant, setRevokingGrant] = useState(null)
  const [extendingGrant, setExtendingGrant] = useState(null)
  const [extensionDays, setExtensionDays] = useState(7)

  // 1. Fetch access grants
  const {
    data: grantsRes,
    isLoading: loadingGrants,
    isError: errorGrants,
    refetch: refetchGrants,
  } = useQuery({
    queryKey: ['access-grants'],
    queryFn: () => accessGrantsApi.getAll(),
  })
  const grants = grantsRes?.data || []

  // 2. Fetch documents (department isolated for admin_dept)
  const { data: docsRes } = useQuery({
    queryKey: ['documents'],
    queryFn: () => documentsApi.getAll({ per_page: 100 }),
  })
  const documents = docsRes?.data?.items || []

  // 3. Fetch employees (department isolated by API)
  const { data: usersRes } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  })
  const employees = (usersRes?.data || []).filter((u) => u.role === ROLES.EMPLOYE)

  // ── Create Grant Mutation ──
  const createGrantMutation = useMutation({
    mutationFn: (data) => accessGrantsApi.create(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Accès temporaire accordé avec succès !')
      setShowGrantModal(false)
      queryClient.invalidateQueries({ queryKey: ['access-grants'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de l\'octroi d\'accès.')
    },
  })

  // ── Revoke Grant Mutation ──
  const revokeGrantMutation = useMutation({
    mutationFn: (id) => accessGrantsApi.delete(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Accès révoqué immédiatement.')
      setRevokingGrant(null)
      queryClient.invalidateQueries({ queryKey: ['access-grants'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la révocation.')
    },
  })

  // ── Extend Grant Mutation ──
  const extendGrantMutation = useMutation({
    mutationFn: ({ id, expires_at }) => accessGrantsApi.update(id, { expires_at }),
    onSuccess: (res) => {
      toast.success(res.message || 'Accès prolongé avec succès !')
      setExtendingGrant(null)
      queryClient.invalidateQueries({ queryKey: ['access-grants'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la prolongation.')
    },
  })

  const handleConfirmExtend = () => {
    if (!extendingGrant) return
    const currentExpiry = new Date(extendingGrant.expires_at).getTime()
    const baseTime = currentExpiry > Date.now() ? currentExpiry : Date.now()
    const newExpiry = new Date(baseTime + extensionDays * 86400e3).toISOString()
    extendGrantMutation.mutate({ id: extendingGrant.id, expires_at: newExpiry })
  }

  // Filtered grants
  const filteredGrants = useMemo(() => {
    const now = Date.now()
    return grants.filter((grant) => {
      const isExpired = grant.expires_at && new Date(grant.expires_at).getTime() <= now

      // Status filter
      if (statusFilter === 'active' && isExpired) return false
      if (statusFilter === 'expired' && !isExpired) return false

      // Employee filter
      if (selectedEmployeeFilter !== 'all' && String(grant.user_id) !== selectedEmployeeFilter) {
        return false
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const matchTitle = grant.document_title?.toLowerCase().includes(q)
        const matchUser = grant.user_name?.toLowerCase().includes(q)
        const matchGranter = grant.granted_by_name?.toLowerCase().includes(q)
        if (!matchTitle && !matchUser && !matchGranter) return false
      }

      return true
    })
  }, [grants, statusFilter, selectedEmployeeFilter, searchQuery])

  if (loadingGrants) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
          <Skeleton height="h-8" width="w-36" rounded="rounded-xl" />
        </div>
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height="h-12" rounded="rounded-xl" />
          ))}
        </Card>
      </div>
    )
  }

  if (errorGrants) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger les accès temporaires
          </h2>
          <Button variant="primary" size="sm" onClick={() => refetchGrants()} className="mt-4">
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
            <span>Octroi d'accès temporaires</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              {grants.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Gérez les permissions de consultation, modification et suppression à durée limitée par collaborateur.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setShowGrantModal(true)}
          className="shadow-sm font-semibold self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Nouvel accès
        </Button>
      </div>

      {/* ── Toolbar & Filters ── */}
      <Card className="p-3 sm:p-4 space-y-3 bg-white dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par collaborateur, document..."
              className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actifs uniquement</option>
              <option value="expired">Expirés</option>
            </select>

            {/* Employee filter */}
            <select
              value={selectedEmployeeFilter}
              onChange={(e) => setSelectedEmployeeFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
            >
              <option value="all">Tous les collaborateurs</option>
              {employees.map((emp) => (
                <option key={emp.id} value={String(emp.id)}>
                  {emp.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Card>

      {/* ── Grants Table ── */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
        {filteredGrants.length === 0 ? (
          <EmptyState
            icon={KeyRound}
            title="Aucun accès temporaire"
            description={
              searchQuery || statusFilter !== 'all' || selectedEmployeeFilter !== 'all'
                ? 'Aucun accès ne correspond aux filtres sélectionnés.'
                : "Aucun accès temporaire n'a encore été octroyé."
            }
            action={
              <Button variant="primary" size="sm" onClick={() => setShowGrantModal(true)}>
                <Plus className="h-4 w-4 mr-1.5" />
                Donner un accès
              </Button>
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3">Bénéficiaire</th>
                  <th className="px-4 py-3">Document / Ressource</th>
                  <th className="px-4 py-3">Droit</th>
                  <th className="px-4 py-3">Accordé par</th>
                  <th className="px-4 py-3">Expiration & Compte à rebours</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filteredGrants.map((grant) => {
                  const isExpired =
                    grant.expires_at && new Date(grant.expires_at).getTime() <= Date.now()

                  return (
                    <motion.tr
                      key={grant.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      {/* Beneficiary */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={grant.user_name} size="xs" />
                          <div>
                            <span className="font-semibold text-slate-900 dark:text-white block">
                              {grant.user_name}
                            </span>
                            <span className="text-[10px] text-slate-400 block">
                              {grant.user_email}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* Resource */}
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary-500 shrink-0" />
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate max-w-[220px]">
                            {grant.document_title}
                          </span>
                        </div>
                      </td>

                      {/* Permission */}
                      <td className="px-4 py-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                            grant.permission === 'edit'
                              ? 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                              : grant.permission === 'delete'
                              ? 'bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300'
                              : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}
                        >
                          {grant.permission === 'edit'
                            ? 'Modification'
                            : grant.permission === 'delete'
                            ? 'Suppression'
                            : 'Lecture'}
                        </span>
                      </td>

                      {/* Granted by */}
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-400">
                        {grant.granted_by_name || 'Administrateur'}
                      </td>

                      {/* Expiration badge */}
                      <td className="px-4 py-3">
                        <ExpiryBadge expiresAt={grant.expires_at} size="md" />
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3 text-right space-x-1.5">
                        {/* Extend button */}
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setExtendingGrant(grant)}
                          className="h-7 text-xs"
                        >
                          <RotateCw className="h-3 w-3 mr-1" />
                          Prolonger
                        </Button>

                        {/* Revoke immediately button */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRevokingGrant(grant)}
                          className="h-7 text-xs text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5 mr-1" />
                          Révoquer
                        </Button>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* ── Grant Access Modal ── */}
      <GrantAccessModal
        isOpen={showGrantModal}
        onClose={() => setShowGrantModal(false)}
        onSubmitGrant={(data) => createGrantMutation.mutate(data)}
        employees={employees}
        documents={documents}
        isLoading={createGrantMutation.isPending}
      />

      {/* ── Revoke Confirmation Modal ── */}
      <ConfirmModal
        isOpen={Boolean(revokingGrant)}
        onClose={() => setRevokingGrant(null)}
        onConfirm={() => revokeGrantMutation.mutate(revokingGrant.id)}
        title="Révoquer l'accès temporaire"
        description={`Êtes-vous sûr de vouloir révoquer immédiatement l'accès de ${revokingGrant?.user_name} au document "${revokingGrant?.document_title}" ?`}
        confirmLabel="Révoquer l'accès"
        cancelLabel="Annuler"
        variant="danger"
        isLoading={revokeGrantMutation.isPending}
      />

      {/* ── Extend Expiration Modal ── */}
      <Modal
        isOpen={Boolean(extendingGrant)}
        onClose={() => setExtendingGrant(null)}
        title="Prolonger la durée d'accès"
        description={`Prolonger les droits de ${extendingGrant?.user_name} sur "${extendingGrant?.document_title}".`}
        size="sm"
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-2">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Durée de prolongation
            </label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { days: 1, label: '+1 jour' },
                { days: 7, label: '+7 jours' },
                { days: 30, label: '+30 jours' },
              ].map((p) => (
                <button
                  key={p.days}
                  type="button"
                  onClick={() => setExtensionDays(p.days)}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold transition-colors ${
                    extensionDays === p.days
                      ? 'border-primary-500 bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300'
                      : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setExtendingGrant(null)}>
              Annuler
            </Button>
            <Button
              variant="primary"
              onClick={handleConfirmExtend}
              loading={extendGrantMutation.isPending}
            >
              Confirmer la prolongation
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
