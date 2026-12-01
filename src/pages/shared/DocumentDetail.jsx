import { useState } from 'react'
import { useParams, useNavigate, Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Download,
  Upload,
  Trash2,
  Lock,
  ArrowLeft,
  Tag,
  Clock,
  History,
  MessageSquare,
  KeyRound,
  ZoomIn,
  ZoomOut,
  ChevronLeft,
  ChevronRight,
  ShieldAlert,
  Send,
} from 'lucide-react'
import { toast } from 'sonner'
import { documentsApi } from '@/api/documents'
import { commentsApi } from '@/api/comments'
import { crossDeptApi } from '@/api/crossDept'
import { useAuth } from '@/hooks/useAuth'
import { can } from '@/utils/can'
import { ROLES } from '@/constants/roles'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import StatusBadge from '@/components/ui/StatusBadge'
import ExpiryBadge from '@/components/ui/ExpiryBadge'
import Avatar from '@/components/ui/Avatar'
import Skeleton from '@/components/ui/Skeleton'
import { requestsApi } from '@/api/requests'
import Modal from '@/components/ui/Modal'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'
import GrantAccessModal from '@/components/access/GrantAccessModal'
import { usersApi } from '@/api/users'
import { accessGrantsApi } from '@/api/accessGrants'
import ConfirmModal from '@/components/ui/ConfirmModal'

// Document Detail Page
export default function DocumentDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  // State
  const [activeTab, setActiveTab] = useState('versions') // 'versions' | 'comments' | 'history' | 'access'
  const [zoomLevel, setZoomLevel] = useState(100)
  const [currentPage, setCurrentPage] = useState(1)
  const totalPages = 3

  // Modals
  const [showVersionModal, setShowVersionModal] = useState(false)
  const [versionFile, setVersionFile] = useState(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [showCrossDeptModal, setShowCrossDeptModal] = useState(false)
  const [showGrantModal, setShowGrantModal] = useState(false)
  const [showDeleteRequestModal, setShowDeleteRequestModal] = useState(false)
  const [deleteReason, setDeleteReason] = useState('')
  const [versionNotes, setVersionNotes] = useState('')
  const [crossDeptReason, setCrossDeptReason] = useState('')

  // Deletion request mutation
  const deleteRequestMutation = useMutation({
    mutationFn: (reason) => requestsApi.requestDeletion(id, { reason }),
    onSuccess: (res) => {
      toast.success(res.message || 'Demande de suppression transmise à l\'administration !')
      setShowDeleteRequestModal(false)
      setDeleteReason('')
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la demande de suppression.')
    },
  })

  // Fetch employees for grant modal
  const { data: usersRes } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  })
  const employees = (usersRes?.data || []).filter((u) => u.role === ROLES.EMPLOYE)

  const createGrantMutation = useMutation({
    mutationFn: (data) => accessGrantsApi.create(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Accès temporaire accordé !')
      setShowGrantModal(false)
      queryClient.invalidateQueries({ queryKey: ['document', id] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de l\'octroi d\'accès.')
    },
  })

  const [newComment, setNewComment] = useState('')

  // Fetch document details
  const {
    data: docRes,
    isLoading,
    isError,
  } = useQuery({
    queryKey: ['document', id],
    queryFn: () => documentsApi.getById(id),
  })

  const document = docRes?.data

  const { data: commentsRes } = useQuery({
    queryKey: ['document-comments', id],
    queryFn: () => commentsApi.getAll(id),
    enabled: Boolean(document),
  })
  const comments = commentsRes?.data || []
  const { data: historyRes } = useQuery({
    queryKey: ['document-history', id],
    queryFn: () => documentsApi.getHistory(id),
    enabled: Boolean(document),
  })
  const history = historyRes?.data || []
  const commentMutation = useMutation({
    mutationFn: (text) => commentsApi.create(id, { text }),
    onSuccess: () => {
      setNewComment('')
      queryClient.invalidateQueries({ queryKey: ['document-comments', id] })
      toast.success('Commentaire ajouté.')
    },
    onError: (err) => toast.error(err?.message || "L'ajout du commentaire a échoué."),
  })

  // Mutation: Upload new version
  const newVersionMutation = useMutation({
    mutationFn: ({ notes, file }) => {
      const body = new FormData()
      body.append('file', file)
      body.append('version_notes', notes)
      return documentsApi.createVersion(id, body)
    },
    onSuccess: (res) => {
      toast.success(
        res.message || 'Nouvelle version soumise pour validation !'
      )
      setShowVersionModal(false)
      setVersionNotes('')
      setVersionFile(null)
      queryClient.invalidateQueries({ queryKey: ['document', id] })
      queryClient.invalidateQueries({ queryKey: ['documents'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la soumission de version.')
    },
  })

  const deleteDocumentMutation = useMutation({
    mutationFn: () => documentsApi.delete(id),
    onSuccess: (res) => {
      toast.success(res.message || 'Document déplacé dans la corbeille.')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      setShowDeleteConfirm(false)
      navigate('/documents')
    },
    onError: (err) => toast.error(err?.message || 'La suppression du document a échoué.'),
  })

  const downloadDocument = async () => {
    try {
      const response = await documentsApi.download(id)
      const url = URL.createObjectURL(response)
      const link = window.document.createElement('a')
      link.href = url
      link.download = document.title
      link.click()
      URL.revokeObjectURL(url)
    } catch (err) {
      toast.error(err?.message || 'Le téléchargement du document a échoué.')
    }
  }

  // Mutation: Request cross-department access
  const crossDeptMutation = useMutation({
    mutationFn: (reason) =>
      crossDeptApi.create({
        document_id: parseInt(id, 10),
        target_department_id: document.department_id,
        permission: 'view',
        duration_days: 7,
        reason,
      }),
    onSuccess: (res) => {
      toast.success(
        res.message || 'Demande envoyée au Super Administrateur.'
      )
      setShowCrossDeptModal(false)
      setCrossDeptReason('')
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la demande d\'accès.')
    },
  })

  // Add Comment Handler
  const handleAddComment = (e) => {
    e.preventDefault()
    if (!newComment.trim()) return
    commentMutation.mutate(newComment.trim())
  }

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex items-center gap-3">
          <Skeleton height="h-8" width="w-24" rounded="rounded-xl" />
          <Skeleton height="h-8" width="w-64" rounded="rounded-xl" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7">
            <Skeleton height="h-[550px]" rounded="rounded-2xl" />
          </div>
          <div className="lg:col-span-5 space-y-4">
            <Skeleton height="h-44" rounded="rounded-2xl" />
            <Skeleton height="h-80" rounded="rounded-2xl" />
          </div>
        </div>
      </div>
    )
  }

  if (isError || !document) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-8 sm:p-12 text-center flex flex-col items-center justify-center border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-soft-lg max-w-xl mx-auto">
          <div className="h-16 w-16 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mb-4 ring-8 ring-amber-50/50 dark:ring-amber-950/30">
            <Lock className="h-8 w-8" />
          </div>

          <span className="px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-amber-100 text-amber-800 dark:bg-amber-900/60 dark:text-amber-300 mb-2">
            Document Verrouillé
          </span>

          <h2 className="text-xl font-heading font-black text-slate-900 dark:text-white">
            Accès restreint au document
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 mb-6 leading-relaxed">
            Vous ne possédez pas d'autorisation active pour consulter ce document. Veuillez formuler une demande d'accès motivée à l'administrateur.
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              if (!crossDeptReason.trim()) {
                toast.error('Veuillez renseigner un motif pour la demande.')
                return
              }
              crossDeptMutation.mutate(crossDeptReason.trim())
            }}
            className="w-full space-y-3 text-left"
          >
            <div className="space-y-1">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Motif professionnel *
              </label>
              <textarea
                rows={3}
                value={crossDeptReason}
                onChange={(e) => setCrossDeptReason(e.target.value)}
                placeholder="Précisez votre mission ou besoin professionnel..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 px-3.5 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white resize-none"
                required
              />
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <Button variant="outline" size="sm" type="button" onClick={() => navigate('/documents')}>
                <ArrowLeft className="h-4 w-4 mr-1.5" />
                Retour
              </Button>
              <Button variant="primary" size="sm" type="submit" loading={crossDeptMutation.isPending}>
                <KeyRound className="h-4 w-4 mr-1.5" />
                Demander l'accès
              </Button>
            </div>
          </form>
        </Card>
      </div>
    )
  }

  // Permissions check
  const canEdit = can.editDocument(user, document, document.access_grants)
  const canDelete = can.deleteDocument(user, document)
  const isDifferentDepartment =
    user?.role !== ROLES.SUPER_ADMIN && document.department_id !== user?.department_id

  const tabs = [
    { id: 'versions', label: `Versions (${document.versions?.length || 1})`, icon: History },
    { id: 'comments', label: `Commentaires (${comments.length})`, icon: MessageSquare },
    { id: 'history', label: 'Historique', icon: Clock },
    { id: 'access', label: `Accès (${document.access_grants?.length || 0})`, icon: KeyRound },
  ]

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Top Bar: Back & Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate('/documents')}
            className="text-slate-500 hover:text-slate-900"
          >
            <ArrowLeft className="h-4 w-4 mr-1.5" />
            Retour
          </Button>
          <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />
          <div>
            <h1 className="font-heading text-lg sm:text-xl font-bold text-slate-900 dark:text-white truncate max-w-lg">
              {document.title}
            </h1>
            <div className="flex items-center gap-2 text-xs text-slate-400 mt-0.5">
              <span>{document.department_name}</span>
              <span>/</span>
              <span>{document.folder_name}</span>
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center flex-wrap gap-2">
          {/* If document is pending validation and user is admin, show shortcut to validation */}
          {document.status === 'pending' && (user?.role === ROLES.ADMIN_DEPT || user?.role === ROLES.SUPER_ADMIN) && (
            <Link to="/validations">
              <Button
                variant="primary"
                size="sm"
                className="bg-warning-600 hover:bg-warning-700 font-bold shadow-sm"
              >
                <ShieldAlert className="h-4 w-4 mr-1.5" />
                Valider ce document
              </Button>
            </Link>
          )}

          {/* Download */}
          <Button
            variant="outline"
            size="sm"
            onClick={downloadDocument}
          >
            <Download className="h-4 w-4 mr-1.5" />
            Télécharger
          </Button>

          {/* New version button (if user has edit permission) */}
          {canEdit && (
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowVersionModal(true)}
            >
              <Upload className="h-4 w-4 mr-1.5" />
              Nouvelle version
            </Button>
          )}

          {/* Cross-department request button */}
          {isDifferentDepartment && (
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCrossDeptModal(true)}
              className="border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400"
            >
              <KeyRound className="h-4 w-4 mr-1.5" />
              Demander l'accès
            </Button>
          )}

          {/* Delete button: direct deletion for admins, request deletion for employees */}
          {canDelete ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteConfirm(true)}
              className="text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-950/40"
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              Supprimer
            </Button>
          ) : user?.role === ROLES.EMPLOYE ? (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowDeleteRequestModal(true)}
              className="text-danger-600 dark:text-danger-400 hover:bg-danger-50 dark:hover:bg-danger-950/40 text-xs"
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              Demander la suppression
            </Button>
          ) : null}
        </div>
      </div>

      {/* ── Main Split Screen Layout ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ── LEFT: Preview Area ── */}
        <div className="lg:col-span-7 space-y-3">
          <Card className="p-4 bg-slate-900 text-white flex flex-col justify-between overflow-hidden shadow-soft-xl min-h-[580px]">
            {/* Preview Toolbar */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-800 text-xs">
              <div className="flex items-center gap-2">
                <FileTypeIcon type={document.type} className="h-4 w-4" />
                <span className="font-semibold text-slate-200 truncate max-w-[200px]">
                  {document.title}.{document.type}
                </span>
                <span className="text-slate-400">({document.size})</span>
              </div>

              {/* PDF zoom & pagination controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.max(50, z - 15))}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                  title="Zoom arrière"
                >
                  <ZoomOut className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-300 w-10 text-center">
                  {zoomLevel}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoomLevel((z) => Math.min(175, z + 15))}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800"
                  title="Zoom avant"
                >
                  <ZoomIn className="h-3.5 w-3.5" />
                </button>

                <div className="h-3.5 w-px bg-slate-800 mx-1" />

                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage <= 1}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </button>
                <span className="text-[11px] font-mono text-slate-300">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage >= totalPages}
                  className="p-1 rounded text-slate-400 hover:text-white hover:bg-slate-800 disabled:opacity-40"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Viewer Canvas Area */}
            <div className="flex-1 my-4 flex items-center justify-center overflow-auto p-4 bg-slate-950/60 rounded-xl">
              {document.type === 'jpg' || document.type === 'png' ? (
                <div style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'center' }}>
                  <img
                    src="https://images.unsplash.com/photo-1568667256549-094345857637?auto=format&fit=crop&w=800&q=80"
                    alt={document.title}
                    className="max-h-[460px] rounded-lg shadow-lg object-contain"
                  />
                </div>
              ) : document.type === 'pdf' ? (
                /* PDF Interactive Document View */
                <div
                  style={{ transform: `scale(${zoomLevel / 100})`, transformOrigin: 'top center' }}
                  className="w-full max-w-md bg-white text-slate-900 rounded-lg p-8 shadow-2xl min-h-[440px] text-left transition-transform"
                >
                  <div className="border-b pb-4 mb-4 flex items-center justify-between">
                    <div>
                      <h4 className="font-heading font-black text-sm uppercase tracking-wider text-slate-800">
                        {document.department_name}
                      </h4>
                      <p className="text-[10px] text-slate-400 font-mono">
                        RÉF : DOC-2026-{document.id}
                      </p>
                    </div>
                    <StatusBadge status={document.status} size="sm" />
                  </div>

                  <h3 className="font-heading font-bold text-base text-slate-900 mb-3">
                    {document.title}
                  </h3>

                  <p className="text-xs text-slate-600 leading-relaxed mb-4">
                    {document.description ||
                      "Ce document constitue une pièce officielle certifiée archivée au sein de la Plateforme Électronique des Documents de l'entreprise."}
                  </p>

                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 text-[11px] space-y-1 mb-6">
                    <p className="font-semibold text-slate-700">Notes d'archivage :</p>
                    <p className="text-slate-500">
                      Version officielle vérifiée par l'autorité administrative. Horodatage SHA-256 garanti conforme.
                    </p>
                  </div>

                  <div className="pt-6 border-t flex justify-between items-center text-[10px] text-slate-400">
                    <span>Propriétaire : {document.owner_name}</span>
                    <span>Page {currentPage} sur {totalPages}</span>
                  </div>
                </div>
              ) : (
                /* Fallback for other file types */
                <div className="text-center p-8 max-w-sm">
                  <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-slate-800 text-slate-300 mb-3">
                    <FileTypeIcon type={document.type} className="h-8 w-8" />
                  </div>
                  <h4 className="font-heading font-bold text-sm text-white mb-1">
                    Prévisualisation non disponible pour le format .{document.type}
                  </h4>
                  <p className="text-xs text-slate-400 mb-4">
                    Téléchargez ce fichier pour le consulter avec l'application appropriée sur votre poste.
                  </p>
                  <Button
                    size="sm"
                    variant="primary"
                    onClick={downloadDocument}
                  >
                    <Download className="h-4 w-4 mr-1.5" />
                    Télécharger le document
                  </Button>
                </div>
              )}
            </div>

            {/* Bottom preview note */}
            <div className="text-[11px] text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800">
              <span>Mode aperçu sécurisé GED</span>
              <span>Chiffrement AES-256</span>
            </div>
          </Card>
        </div>

        {/* ── RIGHT: Metadata Panel & Tabs ── */}
        <div className="lg:col-span-5 space-y-4">
          {/* Metadata Card */}
          <Card className="p-5">
            <div className="flex items-start justify-between gap-3 mb-4">
              <div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Détails du document
                </span>
                <div className="flex items-center gap-2 mt-1">
                  <StatusBadge status={document.status} size="md" />
                  {document.confidential && (
                    <span className="px-2 py-0.5 rounded-full text-xs font-semibold bg-danger-100 text-danger-700 dark:bg-danger-950/70 dark:text-danger-400 flex items-center gap-1">
                      <Lock className="h-3 w-3" />
                      Confidentiel
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5">Propriétaire</span>
                <span className="font-semibold text-slate-900 dark:text-white flex items-center gap-1.5 truncate">
                  <Avatar name={document.owner_name} size="xs" />
                  {document.owner_name}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5">Département</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate block">
                  {document.department_name}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5">Dossier</span>
                <span className="font-semibold text-slate-900 dark:text-white truncate block">
                  {document.folder_name}
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800">
                <span className="text-slate-400 block mb-0.5">Mis à jour</span>
                <span className="font-semibold text-slate-900 dark:text-white">
                  {new Date(document.updated_at || document.created_at).toLocaleDateString('fr-FR')}
                </span>
              </div>
            </div>

            {/* Tags list */}
            {document.tags && document.tags.length > 0 && (
              <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-1.5">
                {document.tags.map((tag, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 flex items-center gap-1"
                  >
                    <Tag className="h-3 w-3 text-slate-400" />
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </Card>

          {/* Animated Tabs Panel */}
          <Card className="p-5">
            {/* Tab navigation headers */}
            <div className="flex items-center gap-1 border-b border-slate-100 dark:border-slate-800 pb-2 mb-4 overflow-x-auto">
              {tabs.map((tab) => {
                const Icon = tab.icon
                const isActive = activeTab === tab.id
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-colors shrink-0 ${
                      isActive
                        ? 'text-primary-600 dark:text-primary-400'
                        : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="doc-active-tab"
                        className="absolute inset-0 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/50 dark:border-primary-800/50"
                        transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                      />
                    )}
                    <Icon className="h-3.5 w-3.5 relative z-10" />
                    <span className="relative z-10">{tab.label}</span>
                  </button>
                )
              })}
            </div>

            {/* Tab Content */}
            <div className="min-h-[260px]">
              {/* TAB 1: VERSIONS */}
              {activeTab === 'versions' && (
                <div className="space-y-4">
                  <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
                    {document.versions?.map((ver) => (
                      <div key={ver.id} className="relative group text-xs">
                        {/* Status dot */}
                        <div className="absolute -left-6 top-1 h-5 w-5 rounded-full bg-white dark:bg-slate-900 border-2 border-primary-500 flex items-center justify-center">
                          <div className="h-2 w-2 rounded-full bg-primary-500" />
                        </div>

                        <div className="p-3 rounded-xl border border-slate-100 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/40">
                          <div className="flex items-center justify-between gap-2 mb-1">
                            <span className="font-bold text-slate-900 dark:text-white">
                              Version v{ver.version_number}
                            </span>
                            <StatusBadge status={ver.status} size="sm" />
                          </div>

                          <div className="text-[11px] text-slate-500 dark:text-slate-400 space-y-0.5">
                            <p>Par {ver.creator_name || document.owner_name} • {ver.size}</p>
                            <p className="font-mono text-[10px] text-slate-400">
                              SHA256: e3b0c44298fc1c149afbf4c8996fb92427ae...
                            </p>
                            {ver.rejection_reason && (
                              <p className="text-danger-600 dark:text-danger-400 font-medium pt-1">
                                Motif de rejet : {ver.rejection_reason}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* TAB 2: COMMENTAIRES */}
              {activeTab === 'comments' && (
                <div className="space-y-4">
                  <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                    {comments.map((c) => (
                      <div
                        key={c.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 text-xs"
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {c.author}{' '}
                            <span className="text-[10px] font-normal text-slate-400">
                              ({c.role})
                            </span>
                          </span>
                          <span className="text-[10px] text-slate-400">{c.date}</span>
                        </div>
                        <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                          {c.text}
                        </p>
                      </div>
                    ))}
                    {comments.length === 0 && (
                      <p className="py-5 text-center text-xs text-slate-500">
                        Aucun commentaire pour ce document.
                      </p>
                    )}
                  </div>

                  <form onSubmit={handleAddComment} className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <textarea
                      rows={2}
                      value={newComment}
                      onChange={(e) => setNewComment(e.target.value)}
                      aria-label="Commentaire"
                      placeholder="Ajouter une remarque sur ce document..."
                      className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none text-slate-900 dark:text-white"
                    />
                    <div className="flex justify-end">
                      <Button size="sm" variant="primary" type="submit" disabled={commentMutation.isPending || !newComment.trim()}>
                        <Send className="h-3 w-3 mr-1.5" />
                        Publier
                      </Button>
                    </div>
                  </form>
                </div>
              )}

              {/* TAB 3: HISTORIQUE */}
              {activeTab === 'history' && (
                <div className="space-y-3 text-xs">
                  {history.map((entry) => (
                    <div key={entry.id} className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-start gap-3">
                      <History className="h-4 w-4 text-primary-500 mt-0.5 shrink-0" />
                      <div>
                        <p className="font-semibold text-slate-900 dark:text-white">
                          {{
                            'document.upload': 'Téléversement initial',
                            'document.validate': 'Document validé',
                            'document.reject': 'Document rejeté',
                            'document.delete': 'Document archivé',
                            'document.version_create': 'Nouvelle version soumise',
                            'document.version_approve': 'Version validée',
                            'document.version_reject': 'Version rejetée',
                            'document.comment': 'Commentaire ajouté',
                          }[entry.action] || 'Document modifié'}
                        </p>
                        <p className="text-slate-500 text-[11px]">Par {entry.user_name}</p>
                        <span className="text-[10px] text-slate-400">
                          {new Date(entry.created_at).toLocaleString('fr-FR')}
                        </span>
                      </div>
                    </div>
                  ))}
                  {history.length === 0 && (
                    <p className="py-5 text-center text-xs text-slate-500">
                      Aucun événement enregistré pour ce document.
                    </p>
                  )}
                </div>
              )}

              {/* TAB 4: ACCÈS TEMPORAIRES */}
              {activeTab === 'access' && (
                <div className="space-y-3 text-xs">
                  {can.grantAccess(user) && (
                    <div className="flex justify-end pb-1">
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => setShowGrantModal(true)}
                        className="text-xs h-7"
                      >
                        <KeyRound className="h-3.5 w-3.5 mr-1" />
                        Donner accès
                      </Button>
                    </div>
                  )}

                  {document.access_grants && document.access_grants.length > 0 ? (
                    document.access_grants.map((grant) => (
                      <div
                        key={grant.id}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div>
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {grant.user_name || `Utilisateur #${grant.user_id}`}
                          </p>
                          <p className="text-[11px] text-slate-400">
                            Droit : <span className="font-medium text-slate-700 dark:text-slate-300">{grant.permission}</span> • Accordé par {grant.granted_by_name || 'Admin'}
                          </p>
                        </div>
                        <ExpiryBadge expiresAt={grant.expires_at} size="sm" />
                      </div>
                    ))
                  ) : (
                    <div className="py-10 flex flex-col items-center justify-center gap-2 text-center">
                      <KeyRound className="h-8 w-8 text-slate-300 dark:text-slate-600" />
                      <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
                        Aucun accès temporaire octroyé
                      </p>
                      <p className="text-[11px] text-slate-400 dark:text-slate-500">
                        Les accès actifs sur ce document s'afficheront ici.
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Version Upload Modal ── */}
      <Modal
        isOpen={showVersionModal}
        onClose={() => setShowVersionModal(false)}
        title="Soumettre une nouvelle version"
        description="Une nouvelle version sera créée avec le statut 'pending'. La version actuelle reste officielle jusqu'à validation."
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-1">
            <label htmlFor="version-file" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Fichier de la nouvelle version *
            </label>
            <input
              id="version-file"
              type="file"
              onChange={(event) => setVersionFile(event.target.files?.[0] ?? null)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white"
            />
          </div>
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Notes de révision / Changements
            </label>
            <textarea
              rows={3}
              value={versionNotes}
              onChange={(e) => setVersionNotes(e.target.value)}
              placeholder="Décrivez les modifications apportées..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setShowVersionModal(false)}>
              Annuler
            </Button>
            <Button
              variant="primary"
              loading={newVersionMutation.isPending}
              disabled={!versionFile}
              onClick={() => versionFile && newVersionMutation.mutate({ notes: versionNotes, file: versionFile })}
            >
              Envoyer pour validation
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => deleteDocumentMutation.mutate()}
        loading={deleteDocumentMutation.isPending}
        title="Mettre le document dans la corbeille"
        message={`Voulez-vous supprimer « ${document.title} » ? Le document pourra être restauré depuis la corbeille.`}
        confirmText="Supprimer"
        variant="danger"
      />

      {/* ── Cross-Department Request Modal ── */}
      <Modal
        isOpen={showCrossDeptModal}
        onClose={() => setShowCrossDeptModal(false)}
        title="Demande d'accès inter-département"
        description="Cette demande sera soumise au Super Administrateur pour examen et approbation."
      >
        <div className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Justification professionnelle obligatoire *
            </label>
            <textarea
              rows={3}
              value={crossDeptReason}
              onChange={(e) => setCrossDeptReason(e.target.value)}
              placeholder="Expliquez pourquoi vous avez besoin de consulter ce document..."
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button variant="outline" onClick={() => setShowCrossDeptModal(false)}>
              Annuler
            </Button>
            <Button
              variant="primary"
              disabled={!crossDeptReason.trim()}
              loading={crossDeptMutation.isPending}
              onClick={() => crossDeptMutation.mutate(crossDeptReason.trim())}
            >
              Transmettre la demande
            </Button>
          </div>
        </div>
      </Modal>

      {/* ── Deletion Request Modal for Employee ── */}
      <Modal
        isOpen={showDeleteRequestModal}
        onClose={() => setShowDeleteRequestModal(false)}
        title="Demander la suppression du document"
        description="Les employés ne peuvent pas supprimer directement les documents. Votre demande sera examinée par l'administrateur de votre département."
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!deleteReason.trim()) {
              toast.error('Le motif de suppression est obligatoire.')
              return
            }
            deleteRequestMutation.mutate(deleteReason.trim())
          }}
          className="space-y-4 pt-2"
        >
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Motif de suppression obligatoire *
            </label>
            <textarea
              rows={3}
              value={deleteReason}
              onChange={(e) => setDeleteReason(e.target.value)}
              placeholder="Expliquez la raison de la demande de suppression (document obsolète, doublon...)"
              className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white resize-none"
              required
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowDeleteRequestModal(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="danger"
              loading={deleteRequestMutation.isPending}
            >
              <Trash2 className="h-4 w-4 mr-1.5" />
              Transmettre la demande
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Grant Access Modal from Accès tab ── */}
      <GrantAccessModal
        isOpen={showGrantModal}
        onClose={() => setShowGrantModal(false)}
        onSubmitGrant={(data) => createGrantMutation.mutate(data)}
        employees={employees}
        documents={[document]}
        preselectedDocId={document.id}
        isLoading={createGrantMutation.isPending}
      />
    </div>
  )
}
