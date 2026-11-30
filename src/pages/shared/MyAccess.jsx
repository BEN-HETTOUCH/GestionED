import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  KeyRound,
  FileText,
  Clock,
  RotateCw,
  Search,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Calendar,
} from 'lucide-react'
import { toast } from 'sonner'
import { accessGrantsApi } from '@/api/accessGrants'
import { requestsApi } from '@/api/requests'
import { useAuth } from '@/hooks/useAuth'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import ExpiryBadge from '@/components/ui/ExpiryBadge'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'

export default function MyAccess() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [searchQuery, setSearchQuery] = useState('')
  const [extendingGrant, setExtendingGrant] = useState(null)
  const [reason, setReason] = useState('')
  const [days, setDays] = useState(14)

  // Fetch employee's grants
  const {
    data: grantsRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['my-access-grants'],
    queryFn: () => accessGrantsApi.getAll(),
  })

  // Filter only grants belonging to current user
  const allGrants = grantsRes?.data || []
  const myGrants = allGrants.filter((g) => g.user_id === user?.id)

  const filteredGrants = myGrants.filter((g) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return (
      g.document_title?.toLowerCase().includes(q) ||
      g.granted_by_name?.toLowerCase().includes(q)
    )
  })

  // Detect grants expiring soon (< 3 days)
  const expiringSoonGrants = useMemo(() => {
    const now = Date.now()
    return myGrants.filter((g) => {
      if (!g.expires_at) return false
      const diffDays = (new Date(g.expires_at).getTime() - now) / (1000 * 60 * 60 * 24)
      return diffDays > 0 && diffDays <= 3
    })
  }, [myGrants])

  // Extension request mutation
  const extensionMutation = useMutation({
    mutationFn: ({ grantId, days, reason }) =>
      requestsApi.requestExtension(grantId, { days, reason }),
    onSuccess: (res) => {
      toast.success(res.message || 'Demande de prolongation transmise !')
      setExtendingGrant(null)
      setReason('')
      queryClient.invalidateQueries({ queryKey: ['my-access-grants'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la demande de prolongation.')
    },
  })

  const handleConfirmExtension = (e) => {
    e.preventDefault()
    if (!reason.trim()) {
      toast.error('Veuillez renseigner un motif pour la prolongation.')
      return
    }
    extensionMutation.mutate({
      grantId: extendingGrant.id,
      days,
      reason: reason.trim(),
    })
  }

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} height="h-44" rounded="rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger vos accès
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
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Mes Accès Temporaires</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              {myGrants.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Documents et dossiers dont l'accès vous a été accordé par votre administration.
          </p>
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher parmi mes accès..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </div>

      {/* Alert Banner for expiring accesses */}
      {expiringSoonGrants.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-amber-900 dark:text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <p className="font-bold">
                Attention : {expiringSoonGrants.length} accès temporaire(s) expire(nt) sous 3 jours !
              </p>
              <p className="text-slate-600 dark:text-slate-400 mt-0.5">
                Demandez un renouvellement anticipé pour éviter toute interruption de vos tâches.
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="primary"
            onClick={() => {
              setExtendingGrant(expiringSoonGrants[0])
              setDays(14)
              setReason('Prolongation urgente nécessaire pour finaliser les livrables en cours.')
            }}
            className="bg-amber-600 hover:bg-amber-700 text-white shrink-0 self-start sm:self-auto"
          >
            <RotateCw className="h-3.5 w-3.5 mr-1.5" />
            Prolonger en 1-clic
          </Button>
        </div>
      )}

      {/* ── Grants List / Grid ── */}
      {filteredGrants.length === 0 ? (
        <Card className="p-12">
          <EmptyState
            icon={<KeyRound className="h-10 w-10 text-primary-500" />}
            title="Aucun accès temporaire"
            description="Vous n'avez aucun document accordé temporairement pour le moment."
            action={{
              label: 'Parcourir les documents',
              icon: <ArrowRight className="h-4 w-4" />,
              onClick: () => navigate('/documents'),
            }}
          />
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredGrants.map((grant) => (
            <Card
              key={grant.id}
              className="p-5 flex flex-col justify-between hover:shadow-soft-lg transition-all border-slate-200 dark:border-slate-800"
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="p-2.5 rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                    <FileText className="h-5 w-5" />
                  </div>
                  <ExpiryBadge expiresAt={grant.expires_at} size="md" />
                </div>

                <Link
                  to={`/documents/${grant.document_id}`}
                  className="font-heading font-bold text-sm text-slate-900 dark:text-white hover:text-primary-600 transition-colors line-clamp-2 block mb-1"
                >
                  {grant.document_title}
                </Link>

                <p className="text-[11px] text-slate-400 mb-3">
                  Accordé par <span className="font-medium text-slate-700 dark:text-slate-300">{grant.granted_by_name || 'Admin'}</span>
                </p>

                {/* Permission badge */}
                <div className="mb-4">
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-bold ${
                      grant.permission === 'edit'
                        ? 'bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300'
                        : grant.permission === 'delete'
                        ? 'bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    Droit : {grant.permission === 'edit' ? 'Modification' : grant.permission === 'delete' ? 'Suppression' : 'Lecture'}
                  </span>
                </div>
              </div>

              {/* Card Footer with actions */}
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                <Link
                  to={`/documents/${grant.document_id}`}
                  className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
                >
                  Consulter <ArrowRight className="h-3 w-3" />
                </Link>

                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setExtendingGrant(grant)}
                  className="text-xs h-7"
                >
                  <RotateCw className="h-3 w-3 mr-1" />
                  Prolonger
                </Button>
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* ── Extension Request Modal ── */}
      {extendingGrant && (
        <Modal
          isOpen={Boolean(extendingGrant)}
          onClose={() => setExtendingGrant(null)}
          title="Demander une prolongation d'accès"
          description={`Transmettre une demande d'extension pour "${extendingGrant.document_title}".`}
          size="sm"
        >
          <form onSubmit={handleConfirmExtension} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Durée souhaitée
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { d: 7, label: '+7 jours' },
                  { d: 14, label: '+14 jours' },
                  { d: 30, label: '+30 jours' },
                ].map((item) => (
                  <button
                    key={item.d}
                    type="button"
                    onClick={() => setDays(item.d)}
                    className={`py-1.5 rounded-xl border text-xs font-bold transition-colors ${
                      days === item.d
                        ? 'border-primary-500 bg-primary-50 dark:bg-primary-950 text-primary-700 dark:text-primary-300'
                        : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Motif professionnel *
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Précisez pourquoi vous avez besoin de plus de temps sur ce document..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white resize-none"
                required
              />
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button
                type="button"
                variant="outline"
                onClick={() => setExtendingGrant(null)}
              >
                Annuler
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={extensionMutation.isPending}
              >
                Envoyer la demande
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
