import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  CheckCircle2,
  XCircle,
  LayoutGrid,
  List,
  Eye,
  AlertTriangle,
  RefreshCw,
  Search,
} from 'lucide-react'
import { toast } from 'sonner'
import { validationsApi } from '@/api/validations'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/Avatar'
import Skeleton from '@/components/ui/Skeleton'
import RejectModal from '@/components/ui/RejectModal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'
import VersionReviewDrawer from '@/components/validation/VersionReviewDrawer'

export default function Validations() {
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // State
  const [viewMode, setViewMode] = useState('kanban') // 'kanban' | 'table'
  const [selectedReviewItem, setSelectedReviewItem] = useState(null)
  const [rejectingItem, setRejectingItem] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // Local state tracking approved and rejected items for realistic 3-column Kanban board
  const [localStatuses, setLocalStatuses] = useState({}) // { [id]: 'validated' | 'rejected' }
  const [processedItems, setProcessedItems] = useState([]) // stores full items that were approved or rejected

  // Fetch pending validations
  const {
    data: valRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['validations', 'pending'],
    queryFn: () => validationsApi.getPending(),
  })

  const rawPendingItems = useMemo(() => valRes?.data || [], [valRes?.data])

  // ── Optimistic Mutation: Approve ──
  const approveMutation = useMutation({
    mutationFn: (item) =>
      validationsApi.approve(item.id, item.type === 'version' ? { type: 'version' } : {}),
    onMutate: async (item) => {
      // Optimistic update
      const nextStatus = user?.role === ROLES.ADMIN_DEPT ? 'forwarded' : 'validated'
      setLocalStatuses((prev) => ({ ...prev, [item.id]: nextStatus }))
      setProcessedItems((prev) => {
        const filtered = prev.filter((p) => p.id !== item.id)
        return [...filtered, { ...item, status: nextStatus }]
      })
      if (selectedReviewItem?.id === item.id) {
        setSelectedReviewItem(null)
      }
    },
    onSuccess: (res, item) => {
      toast.success(res.message || `"${item.title}" validé avec succès !`)
      queryClient.invalidateQueries({ queryKey: ['validations', 'pending'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err, item) => {
      // Revert local state
      setLocalStatuses((prev) => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
      setProcessedItems((prev) => prev.filter((p) => p.id !== item.id))
      toast.error(err?.message || 'Erreur lors de la validation.')
    },
  })

  // ── Optimistic Mutation: Reject ──
  const rejectMutation = useMutation({
    mutationFn: ({ item, reason }) =>
      validationsApi.reject(item.id, { reason }, item.type === 'version' ? { type: 'version' } : {}),
    onMutate: async ({ item, reason }) => {
      setLocalStatuses((prev) => ({ ...prev, [item.id]: 'rejected' }))
      setProcessedItems((prev) => {
        const filtered = prev.filter((p) => p.id !== item.id)
        return [...filtered, { ...item, status: 'rejected', rejection_reason: reason }]
      })
      setRejectingItem(null)
      if (selectedReviewItem?.id === item.id) {
        setSelectedReviewItem(null)
      }
    },
    onSuccess: (res, { item }) => {
      toast.info(`"${item.title}" a été refusé.`)
      queryClient.invalidateQueries({ queryKey: ['validations', 'pending'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err, { item }) => {
      setLocalStatuses((prev) => {
        const next = { ...prev }
        delete next[item.id]
        return next
      })
      setProcessedItems((prev) => prev.filter((p) => p.id !== item.id))
      toast.error(err?.message || 'Erreur lors du rejet.')
    },
  })

  // Group review decisions by stage rather than treating department approval as final.
  const kanbanColumns = useMemo(() => {
    const pending = []
    const validated = []
    const rejected = []
    const forwarded = []

    // 1. Process items from pending query that are not yet decided
    rawPendingItems.forEach((item) => {
      const currentStatus = localStatuses[item.id]
      if (currentStatus === 'validated' || currentStatus === 'rejected' || currentStatus === 'forwarded') {
        return // handled in processedItems
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        if (
          !item.title.toLowerCase().includes(q) &&
          !(item.submitted_by_name || item.owner_name)?.toLowerCase().includes(q)
        ) {
          return
        }
      }

      pending.push(item)
    })

    // 2. Process items that have been approved or rejected in this session
    processedItems.forEach((item) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        if (
          !item.title.toLowerCase().includes(q) &&
          !(item.submitted_by_name || item.owner_name)?.toLowerCase().includes(q)
        ) {
          return
        }
      }

      if (item.status === 'validated') validated.push(item)
      else if (item.status === 'rejected') rejected.push(item)
      else if (item.status === 'forwarded') forwarded.push(item)
    })

    return { pending, validated, rejected, forwarded }
  }, [rawPendingItems, localStatuses, processedItems, searchQuery])

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
          <Skeleton height="h-8" width="w-32" rounded="rounded-xl" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton height="h-[500px]" rounded="rounded-2xl" />
          <Skeleton height="h-[500px]" rounded="rounded-2xl" />
          <Skeleton height="h-[500px]" rounded="rounded-2xl" />
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20 dark:bg-danger-950/10">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger les validations en attente
          </h2>
          <Button variant="primary" size="sm" onClick={() => refetch()} className="mt-4">
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Top Header & Filter Toolbar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Validations en attente</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-100 text-warning-700 dark:bg-warning-950 dark:text-warning-300">
              {kanbanColumns.pending.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {user?.role === ROLES.SUPER_ADMIN
              ? 'Validation finale des documents approuvés par les départements et des téléversements administrateurs'
              : 'Premier examen des documents soumis par les employés de votre département'}
          </p>
        </div>

        {/* Toolbar: Search & View Toggle */}
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filtrer les demandes..."
              className="w-48 sm:w-64 h-9 pl-8 pr-3 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
            />
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('kanban')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                viewMode === 'kanban'
                  ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
              <span className="hidden sm:inline">Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-semibold transition-colors flex items-center gap-1 ${
                viewMode === 'table'
                  ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                  : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <List className="h-4 w-4" />
              <span className="hidden sm:inline">Tableau</span>
            </button>
          </div>
        </div>
      </div>

      {/* ── KANBAN BOARD VIEW ── */}
      {viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6 items-start">
          {/* 1. COLUMN: En attente */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-warning-500 animate-pulse" />
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  En attente ({kanbanColumns.pending.length})
                </h3>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px] p-2 rounded-2xl bg-slate-100/60 dark:bg-slate-900/40 border border-slate-200/60 dark:border-slate-800/60">
              {kanbanColumns.pending.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Toutes les validations sont à jour 🎉
                </div>
              ) : (
                <AnimatePresence>
                  {kanbanColumns.pending.map((item) => (
                    <motion.div
                      key={item.id}
                      layout
                      initial={{ opacity: 0, scale: 0.96 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.9, y: 12 }}
                      transition={{ duration: 0.2 }}
                    >
                      <Card className="p-4 space-y-3 hover:shadow-soft-lg transition-shadow border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                        {/* Top: Type badge & details */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <FileTypeIcon type={item.file_type || 'pdf'} className="h-5 w-5 shrink-0" />
                            <h4 className="font-heading font-bold text-xs text-slate-900 dark:text-white truncate">
                              {item.title}
                            </h4>
                          </div>
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                            v{item.version_number || 1}
                          </span>
                        </div>

                        {/* Description & metadata */}
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-2">
                          {item.details || 'Document soumis pour revue réglementaire.'}
                        </p>

                        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800">
                          <div className="flex items-center gap-1.5">
                            <Avatar name={item.submitted_by_name || item.owner_name} size="xs" />
                            <span className="text-[11px] font-medium text-slate-700 dark:text-slate-300 truncate max-w-[100px]">
                              {item.submitted_by_name || item.owner_name}
                            </span>
                          </div>
                          <span className="text-[10px]">
                            {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : "Aujourd'hui"}
                          </span>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center justify-between gap-1.5 pt-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedReviewItem(item)}
                            className="text-xs text-primary-600 hover:text-primary-700 p-1.5 h-7"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Comparer
                          </Button>

                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRejectingItem(item)}
                              className="text-xs text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/40 p-1.5 h-7"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                            </Button>

                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => approveMutation.mutate(item)}
                              className="text-xs p-1.5 px-2.5 h-7 font-bold shadow-sm"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                              {user?.role === ROLES.ADMIN_DEPT ? 'Transmettre' : 'Valider'}
                            </Button>
                          </div>
                        </div>
                      </Card>
                    </motion.div>
                  ))}
                </AnimatePresence>
              )}
            </div>
          </div>

          {user?.role === ROLES.ADMIN_DEPT && (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-2">
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-primary-700 dark:text-primary-300">
                  Transmis au Super Admin ({kanbanColumns.forwarded.length})
                </h3>
              </div>
              <div className="space-y-3 min-h-[400px] p-2 rounded-2xl bg-primary-50/30 dark:bg-primary-950/10 border border-primary-200/50 dark:border-primary-800/30">
                {kanbanColumns.forwarded.map((item) => (
                  <Card key={item.id} className="p-4 space-y-2 border-primary-200 dark:border-primary-900 bg-white dark:bg-slate-900">
                    <p className="font-heading font-bold text-xs text-slate-900 dark:text-white truncate">{item.title}</p>
                    <p className="text-[11px] text-slate-500">En attente de validation finale par le Super Administrateur.</p>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {/* Final approval column */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Validé ({kanbanColumns.validated.length})
                </h3>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px] p-2 rounded-2xl bg-emerald-50/20 dark:bg-emerald-950/10 border border-emerald-200/40 dark:border-emerald-800/30">
              {kanbanColumns.validated.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Aucun élément validé lors de cette session.
                </div>
              ) : (
                kanbanColumns.validated.map((item) => (
                  <Card key={item.id} className="p-4 space-y-2 border-emerald-200 dark:border-emerald-900 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold text-xs text-slate-900 dark:text-white truncate">
                        {item.title}
                      </span>
                      <StatusBadge status="validated" size="sm" />
                    </div>
                    <p className="text-[11px] text-slate-400">Par {item.submitted_by_name || item.owner_name}</p>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* 3. COLUMN: Rejeté (Refused column) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between px-2">
              <div className="flex items-center gap-2">
                <span className="h-2.5 w-2.5 rounded-full bg-danger-500" />
                <h3 className="font-heading font-bold text-xs uppercase tracking-wider text-slate-700 dark:text-slate-300">
                  Rejeté ({kanbanColumns.rejected.length})
                </h3>
              </div>
            </div>

            <div className="space-y-3 min-h-[400px] p-2 rounded-2xl bg-danger-50/20 dark:bg-danger-950/10 border border-danger-200/40 dark:border-danger-800/30">
              {kanbanColumns.rejected.length === 0 ? (
                <div className="py-16 text-center text-xs text-slate-400">
                  Aucun élément refusé lors de cette session.
                </div>
              ) : (
                kanbanColumns.rejected.map((item) => (
                  <Card key={item.id} className="p-4 space-y-2 border-danger-200 dark:border-danger-900 bg-white dark:bg-slate-900">
                    <div className="flex items-center justify-between">
                      <span className="font-heading font-bold text-xs text-slate-900 dark:text-white truncate">
                        {item.title}
                      </span>
                      <StatusBadge status="rejected" size="sm" />
                    </div>
                    <p className="text-[11px] text-slate-400">Par {item.submitted_by_name || item.owner_name}</p>
                  </Card>
                ))
              )}
            </div>
          </div>
        </div>
      ) : (
        /* ── TABLE VIEW ── */
        <Card className="overflow-hidden border-slate-200 dark:border-slate-800">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 text-slate-500 uppercase tracking-wider font-semibold">
                <tr>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Auteur</th>
                  <th className="px-4 py-3">Version</th>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {rawPendingItems.filter((item) => !localStatuses[item.id]).map((item) => {
                  const status = localStatuses[item.id] || 'pending'
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <FileTypeIcon type={item.file_type || 'pdf'} className="h-4 w-4" />
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {item.title}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <Avatar name={item.submitted_by_name || item.owner_name} size="xs" />
                          <span>{item.submitted_by_name || item.owner_name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded font-bold bg-slate-100 dark:bg-slate-800">
                          v{item.version_number || 1}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-400">
                        {item.created_at ? new Date(item.created_at).toLocaleDateString('fr-FR') : "Aujourd'hui"}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-right space-x-1.5">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setSelectedReviewItem(item)}
                          className="h-7 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 mr-1" />
                          Revue
                        </Button>
                        {status === 'pending' && (
                          <>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => setRejectingItem(item)}
                              className="h-7 text-xs text-danger-600"
                            >
                              Rejeter
                            </Button>
                            <Button
                              variant="primary"
                              size="sm"
                              onClick={() => approveMutation.mutate(item)}
                              className="h-7 text-xs font-bold"
                            >
                              {user?.role === ROLES.ADMIN_DEPT ? 'Transmettre' : 'Valider'}
                            </Button>
                          </>
                        )}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* ── Version Review Side-by-Side Comparison Drawer ── */}
      <VersionReviewDrawer
        isOpen={Boolean(selectedReviewItem)}
        onClose={() => setSelectedReviewItem(null)}
        item={selectedReviewItem}
        onApprove={(item) => approveMutation.mutate(item)}
        onReject={(item, reason) => rejectMutation.mutate({ item, reason })}
        onRevert={(item) => {
          toast.info(`Retour à la version officielle pour "${item.title}".`)
          setSelectedReviewItem(null)
        }}
        isActionLoading={approveMutation.isPending || rejectMutation.isPending}
      />

      {/* ── Reject Modal with Required Reason ── */}
      {rejectingItem && (
        <RejectModal
          isOpen={Boolean(rejectingItem)}
          onClose={() => setRejectingItem(null)}
          onReject={(reason) => rejectMutation.mutate({ item: rejectingItem, reason })}
          title={`Refuser "${rejectingItem.title}"`}
          isLoading={rejectMutation.isPending}
        />
      )}
    </div>
  )
}
