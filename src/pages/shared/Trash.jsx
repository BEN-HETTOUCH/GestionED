import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Trash2,
  RotateCcw,
  AlertTriangle,
  Search,
  FileText,
  Calendar,
  User,
  Building2,
  HardDrive,
  RefreshCw,
  Clock,
  ShieldCheck,
} from 'lucide-react'
import { documentsApi } from '@/api/documents'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Card from '@/components/ui/Card'
import EmptyState from '@/components/ui/EmptyState'
import Skeleton from '@/components/ui/Skeleton'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import { toast } from 'sonner'

export default function Trash() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isAdmin = user?.role === ROLES.SUPER_ADMIN || user?.role === ROLES.ADMIN_DEPT
  const canPurge = user?.role === ROLES.SUPER_ADMIN

  const [search, setSearch] = useState('')
  const [selectedDocToRestore, setSelectedDocToRestore] = useState(null)
  const [selectedDocToDelete, setSelectedDocToDelete] = useState(null)

  // Fetch trashed documents
  const {
    data: trashRes,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['documents', 'trash'],
    queryFn: () => documentsApi.getTrash(),
  })

  const trashedDocs = useMemo(() => trashRes?.data || [], [trashRes])

  // Filter by search query
  const filteredDocs = useMemo(() => {
    if (!search.trim()) return trashedDocs
    const q = search.trim().toLowerCase()
    return trashedDocs.filter(
      (doc) =>
        doc.title.toLowerCase().includes(q) ||
        doc.department_name?.toLowerCase().includes(q) ||
        doc.deleted_by_name?.toLowerCase().includes(q)
    )
  }, [trashedDocs, search])

  // Restore mutation
  const restoreMutation = useMutation({
    mutationFn: (id) => documentsApi.restore(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success(res.message || 'Document restauré avec succès !')
      setSelectedDocToRestore(null)
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la restauration du document.')
    },
  })

  // Permanent delete mutation
  const deleteMutation = useMutation({
    mutationFn: (id) => documentsApi.permanentDelete(id),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      toast.success(res.message || 'Document supprimé définitivement.')
      setSelectedDocToDelete(null)
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la suppression définitive.')
    },
  })

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Corbeille des documents"
        description="Documents supprimés récemment. Vous pouvez les restaurer ou procéder à une purge irréversible."
        actions={
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            loading={isRefetching}
          >
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Actualiser
          </Button>
        }
      />

      {/* Info notice banner */}
      <div className="flex items-start gap-3 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-amber-800 dark:text-amber-300 text-xs">
        <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
        <div className="space-y-1">
          <p className="font-semibold">Règles de rétention et purge</p>
          <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
            Les documents placés en corbeille ne sont plus visibles dans l'explorateur ni accessibles
            aux collaborateurs. La suppression définitive détruit irrémédiablement l'historique complet,
            les versions et les droits d'accès associés.
          </p>
        </div>
      </div>

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher un document supprimé..."
            className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20 shadow-sm"
          />
        </div>
        <div className="text-xs text-slate-500 font-medium">
          {filteredDocs.length} {filteredDocs.length > 1 ? 'éléments' : 'élément'} en corbeille
        </div>
      </div>

      {/* Main Content */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-44 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center space-y-4">
          <AlertTriangle className="h-10 w-10 text-danger-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Erreur lors du chargement de la corbeille
            </h3>
            <p className="text-xs text-slate-500">
              Veuillez vérifier votre connexion ou réessayer plus tard.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        </Card>
      ) : filteredDocs.length === 0 ? (
        <EmptyState
          icon={<Trash2 className="h-8 w-8" />}
          title="La corbeille est vide"
          description={
            search
              ? 'Aucun document supprimé ne correspond à votre recherche.'
              : 'Aucun document supprimé récemment.'
          }
          action={
            search && (
              <Button variant="outline" size="sm" onClick={() => setSearch('')}>
                Effacer la recherche
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <AnimatePresence mode="popLayout">
            {filteredDocs.map((doc) => (
              <motion.div
                key={doc.id}
                layout
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.9 }}
                transition={{ duration: 0.2 }}
              >
                <Card className="flex flex-col justify-between h-full p-4 border-slate-200/80 dark:border-slate-800/80 hover:shadow-md transition-shadow group">
                  <div className="space-y-3">
                    {/* Header: Type icon + Dept badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold text-xs uppercase shadow-inner">
                        {doc.type}
                      </div>
                      <Badge variant="neutral" size="sm">
                        {doc.department_name || 'Général'}
                      </Badge>
                    </div>

                    {/* Title & metadata */}
                    <div>
                      <h4 className="font-semibold text-sm text-slate-900 dark:text-slate-100 line-clamp-1 group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {doc.title}
                      </h4>
                      <div className="flex items-center gap-3 mt-1.5 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <HardDrive className="h-3 w-3" />
                          {doc.size || '350 Ko'}
                        </span>
                        <span className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          Supprimé {new Date(doc.deleted_at).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                    </div>

                    {/* Deleted By avatar & info */}
                    <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-[11px] text-slate-500">
                      <Avatar name={doc.deleted_by_name} size="xs" />
                      <div className="min-w-0">
                        <p className="truncate">Par <span className="font-medium text-slate-700 dark:text-slate-300">{doc.deleted_by_name}</span></p>
                      </div>
                    </div>
                  </div>

                  {/* Actions footer */}
                  <div className="flex items-center justify-end gap-2 pt-4 mt-3 border-t border-slate-100 dark:border-slate-800/60">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedDocToRestore(doc)}
                      className="text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1 text-emerald-600" />
                      Restaurer
                    </Button>
                    {canPurge && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setSelectedDocToDelete(doc)}
                        className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                      >
                        <Trash2 className="h-3.5 w-3.5 mr-1" />
                        Purger
                      </Button>
                    )}
                  </div>
                </Card>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Restore Confirmation Modal */}
      <ConfirmModal
        isOpen={!!selectedDocToRestore}
        onClose={() => setSelectedDocToRestore(null)}
        onConfirm={() => restoreMutation.mutate(selectedDocToRestore.id)}
        loading={restoreMutation.isPending}
        title="Restaurer le document"
        message={`Voulez-vous restaurer "${selectedDocToRestore?.title}" ? Il sera réintégré immédiatement dans son dossier d'origine et redeviendra accessible selon ses droits.`}
        confirmText="Restaurer"
        cancelText="Annuler"
        variant="primary"
      />

      {/* Permanent Delete Confirmation Modal */}
      <ConfirmModal
        isOpen={!!selectedDocToDelete}
        onClose={() => setSelectedDocToDelete(null)}
        onConfirm={() => deleteMutation.mutate(selectedDocToDelete.id)}
        loading={deleteMutation.isPending}
        title="Supprimer définitivement"
        message={`Cette action est irréversible. Toutes les versions de "${selectedDocToDelete?.title}", ses commentaires et ses droits accordés seront définitivement effacés.`}
        confirmText="Supprimer définitivement"
        cancelText="Conserver"
        variant="danger"
      />
    </div>
  )
}
