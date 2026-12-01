import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  GitPullRequest,
  CheckCircle2,
  XCircle,
  Clock,
  Search,
  History,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { crossDeptApi } from '@/api/crossDept'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import Avatar from '@/components/ui/Avatar'
import Skeleton from '@/components/ui/Skeleton'
import ConfirmModal from '@/components/ui/ConfirmModal'
import RejectModal from '@/components/ui/RejectModal'
import EmptyState from '@/components/ui/EmptyState'

export default function CrossDeptRequests() {
  const queryClient = useQueryClient()
  const [activeTab, setActiveTab] = useState('pending') // 'pending' | 'history'
  const [searchQuery, setSearchQuery] = useState('')

  // Action states
  const [approvingReq, setApprovingReq] = useState(null)
  const [rejectingReq, setRejectingReq] = useState(null)

  // Fetch all cross-dept requests (super_admin sees all)
  const {
    data: reqRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['cross-dept-requests'],
    queryFn: () => crossDeptApi.getAll(),
  })
  const allRequests = useMemo(() => reqRes?.data || [], [reqRes])

  // Mutation: Decide request (approve / reject)
  const decideMutation = useMutation({
    mutationFn: ({ id, decision, reason }) =>
      crossDeptApi.decide(id, { decision, comment: reason }),
    onSuccess: (res, { decision }) => {
      toast.success(
        res.message ||
          `Demande ${decision === 'approved' ? 'approuvée' : 'rejetée'} avec succès !`
      )
      setApprovingReq(null)
      setRejectingReq(null)
      queryClient.invalidateQueries({ queryKey: ['cross-dept-requests'] })
      queryClient.invalidateQueries({ queryKey: ['access-grants'] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de l\'enregistrement de la décision.')
    },
  })

  // Separate pending vs history
  const pendingRequests = useMemo(() => {
    return allRequests.filter((r) => r.status === 'pending')
  }, [allRequests])

  const historyRequests = useMemo(() => {
    return allRequests.filter((r) => r.status !== 'pending')
  }, [allRequests])

  const currentList = activeTab === 'pending' ? pendingRequests : historyRequests

  const filteredList = currentList.filter((r) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      r.document_title?.toLowerCase().includes(q) ||
      r.requester_name?.toLowerCase().includes(q) ||
      r.target_department_name?.toLowerCase().includes(q) ||
      r.reason?.toLowerCase().includes(q)
    )
  })

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-64" rounded="rounded-xl" />
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} height="h-20" rounded="rounded-xl" />
          ))}
        </Card>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Erreur lors du chargement des demandes
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Impossible de récupérer les demandes inter-département.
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
      {/* ── Top Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Arbitrage des Accès Inter-Départementaux</span>
            {pendingRequests.length > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-warning-100 text-warning-700 dark:bg-warning-950 dark:text-warning-300">
                {pendingRequests.length} en attente
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            En tant que Super Administrateur, arbitrez les demandes d'accès formulées entre les départements isolés.
          </p>
        </div>

        {/* Search */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher par périmètre, demandeur..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* ── Tabs (En attente vs Historique) ── */}
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('pending')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shrink-0 ${
            activeTab === 'pending'
              ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-bold border border-primary-200/50 dark:border-primary-800/50'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <Clock className="h-4 w-4" />
          Demandes en attente ({pendingRequests.length})
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shrink-0 ${
            activeTab === 'history'
              ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-bold border border-primary-200/50 dark:border-primary-800/50'
              : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
          }`}
        >
          <History className="h-4 w-4" />
          Historique des décisions ({historyRequests.length})
        </button>
      </div>

      {/* ── Requests List ── */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <EmptyState
            icon={GitPullRequest}
            title={activeTab === 'pending' ? 'Aucune demande en attente' : 'Aucun historique'}
            description={
              activeTab === 'pending'
                ? "Aucune demande d'accès inter-départementale en attente d'arbitrage."
                : 'Aucun historique de décision enregistré.'
            }
          />
        ) : (
          filteredList.map((req) => (
            <Card
              key={req.id}
              className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:shadow-soft-md transition-shadow border-slate-200 dark:border-slate-800"
            >
              <div className="space-y-2 min-w-0 max-w-2xl">
                {/* Header row with badges */}
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-heading font-bold text-sm text-slate-900 dark:text-white">
                    {req.scope === 'department'
                      ? `Tous les documents de ${req.target_department_name}`
                      : req.document_title || `Document #${req.document_id}`}
                  </span>
                  <StatusBadge status={req.status} size="sm" />
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                    Droit : {req.permission === 'edit' ? 'Modification' : 'Lecture'}
                  </span>
                </div>

                {/* Requester & Department Route */}
                <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 flex-wrap">
                  <div className="flex items-center gap-1.5">
                    <Avatar name={req.requester_name} size="xs" />
                    <span className="font-medium text-slate-700 dark:text-slate-300">{req.requester_name}</span>
                  </div>
                  <span>•</span>
                  <span>
                    Dép. source : <span className="font-medium text-slate-700 dark:text-slate-300">{req.source_department_name || 'Origine'}</span>
                  </span>
                  <span>→</span>
                  <span>
                    Dép. cible : <span className="font-medium text-slate-700 dark:text-slate-300">{req.target_department_name}</span>
                  </span>
                </div>

                {/* Justification quote box */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/60 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
                    Motif de la demande
                  </span>
                  <p className="italic">"{req.reason}"</p>
                </div>
              </div>

              {/* Actions (if pending) */}
              {req.status === 'pending' && (
                <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setRejectingReq(req)}
                    className="border-danger-200 dark:border-danger-800 text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-950/50"
                  >
                    <XCircle className="h-4 w-4 mr-1.5" />
                    Refuser
                  </Button>

                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => setApprovingReq(req)}
                    className="shadow-sm font-bold"
                  >
                    <CheckCircle2 className="h-4 w-4 mr-1.5" />
                    Approuver (14j)
                  </Button>
                </div>
              )}
            </Card>
          ))
        )}
      </div>

      {/* ── Confirm Approve Modal ── */}
      <ConfirmModal
        isOpen={Boolean(approvingReq)}
        onClose={() => setApprovingReq(null)}
        onConfirm={() =>
          decideMutation.mutate({ id: approvingReq.id, decision: 'approved' })
        }
        title="Approuver la demande d'accès"
        description={`Confirmez-vous l'octroi d'un accès temporaire de ${approvingReq?.duration_days || 14} jours pour ${approvingReq?.requester_name} ?`}
        confirmLabel="Approuver l'accès"
        cancelLabel="Annuler"
        variant="primary"
        isLoading={decideMutation.isPending}
      />

      {/* ── Reject Modal with Required Reason ── */}
      <RejectModal
        isOpen={Boolean(rejectingReq)}
        onClose={() => setRejectingReq(null)}
        onReject={(reason) =>
          decideMutation.mutate({ id: rejectingReq.id, decision: 'rejected', reason })
        }
        title={`Refuser la demande #${rejectingReq?.id}`}
        isLoading={decideMutation.isPending}
      />
    </div>
  )
}
