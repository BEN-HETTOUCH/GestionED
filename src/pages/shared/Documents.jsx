import { useState, useMemo, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useSearchParams, Link } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  Search,
  Filter,
  LayoutGrid,
  List,
  Plus,
  FolderOpen,
  ChevronRight,
  RefreshCw,
  FileText,
  X,
  Calendar,
  Layers,
  ArrowUpDown,
} from 'lucide-react'
import { toast } from 'sonner'
import { documentsApi } from '@/api/documents'
import { foldersApi } from '@/api/folders'
import { accessGrantsApi } from '@/api/accessGrants'
import { useAuth } from '@/hooks/useAuth'

import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Select from '@/components/ui/Select'
import Card from '@/components/ui/Card'
import DataTable from '@/components/ui/DataTable'
import StatusBadge from '@/components/ui/StatusBadge'
import ExpiryBadge from '@/components/ui/ExpiryBadge'
import Avatar from '@/components/ui/Avatar'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'
import Modal from '@/components/ui/Modal'

import FolderTree from '@/components/folders/FolderTree'
import DocumentCard from '@/components/documents/DocumentCard'
import { FileTypeIcon } from '@/components/documents/FileTypeIcon'
import FloatingActionBar from '@/components/documents/FloatingActionBar'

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

export default function Documents() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [searchParams, setSearchParams] = useSearchParams()

  // ── URL Query Params State ──
  const qParam = searchParams.get('q') || ''
  const folderParam = searchParams.get('folder_id') ? parseInt(searchParams.get('folder_id'), 10) : null
  const statusParam = searchParams.get('status') || ''
  const typeParam = searchParams.get('type') || ''
  const sortParam = searchParams.get('sort') || 'recent'

  // Local state for debounced search and active views
  const [searchQuery, setSearchQuery] = useState(qParam)
  const [viewMode, setViewMode] = useState('grid') // 'grid' | 'list'
  const [selectedIds, setSelectedIds] = useState([])
  const [showUploadModal, setShowUploadModal] = useState(false)

  // Sync debounced search to URL
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        if (searchQuery.trim()) {
          next.set('q', searchQuery.trim())
        } else {
          next.delete('q')
        }
        return next
      }, { replace: true })
    }, 300)
    return () => clearTimeout(timer)
  }, [searchQuery, setSearchParams])

  // Helper to update individual URL filters
  const updateFilter = (key, val) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      if (val !== null && val !== undefined && val !== '') {
        next.set(key, val)
      } else {
        next.delete(key)
      }
      return next
    })
  }

  // ── Fetch folders ──
  const {
    data: foldersRes,
    isLoading: loadingFolders,
  } = useQuery({
    queryKey: ['folders'],
    queryFn: () => foldersApi.getAll(),
  })
  const folders = foldersRes?.data || []

  // ── Fetch documents ──
  const {
    data: docsRes,
    isLoading: loadingDocs,
    isError: errorDocs,
    refetch: refetchDocs,
  } = useQuery({
    queryKey: ['documents', { q: qParam, folder_id: folderParam, status: statusParam, type: typeParam }],
    queryFn: () =>
      documentsApi.getAll({
        q: qParam || undefined,
        folder_id: folderParam || undefined,
        status: statusParam || undefined,
        type: typeParam || undefined,
        per_page: 100,
      }),
  })
  const documents = docsRes?.data?.items || []

  // ── Fetch user access grants (to tag temporary expiry badges) ──
  const { data: grantsRes } = useQuery({
    queryKey: ['access-grants'],
    queryFn: () => accessGrantsApi.getAll(),
  })
  const accessGrants = grantsRes?.data || []

  const grantMap = useMemo(() => {
    const map = {}
    accessGrants.forEach((g) => {
      if (g.user_id === user?.id) {
        map[g.document_id] = g.expires_at
      }
    })
    return map
  }, [accessGrants, user?.id])

  // Active folder details for breadcrumb
  const activeFolder = useMemo(() => {
    return folders.find((f) => f.id === folderParam) || null
  }, [folders, folderParam])

  // Sorting
  const sortedDocs = useMemo(() => {
    return [...documents].sort((a, b) => {
      if (sortParam === 'title') return a.title.localeCompare(b.title)
      if (sortParam === 'oldest') return new Date(a.updated_at) - new Date(b.updated_at)
      return new Date(b.updated_at) - new Date(a.updated_at)
    })
  }, [documents, sortParam])

  // Selection handlers
  const handleToggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((i) => i !== id) : [...prev, id]
    )
  }

  const handleSelectAll = () => {
    if (selectedIds.length === sortedDocs.length) {
      setSelectedIds([])
    } else {
      setSelectedIds(sortedDocs.map((d) => d.id))
    }
  }

  // ── Upload Document Mutation ──
  const [newTitle, setNewTitle] = useState('')
  const [newFolderId, setNewFolderId] = useState(folderParam || '')
  const [newType, setNewType] = useState('pdf')
  const [newConfidential, setNewConfidential] = useState(false)

  const createDocMutation = useMutation({
    mutationFn: (data) => documentsApi.create(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Document téléversé avec succès (en attente de validation).')
      setShowUploadModal(false)
      setNewTitle('')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['folders'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la création du document.')
    },
  })

  const handleCreateDocument = (e) => {
    e.preventDefault()
    if (!newTitle.trim() || !newFolderId) {
      toast.error('Veuillez renseigner le titre et le dossier de destination.')
      return
    }
    createDocMutation.mutate({
      title: newTitle.trim(),
      folder_id: parseInt(newFolderId, 10),
      type: newType,
      confidential: newConfidential,
      size_ko: 320,
    })
  }

  // DataTable column definitions for List view
  const tableColumns = [
    {
      key: 'title',
      header: 'Titre du document',
      sortable: true,
      render: (_, doc) => (
        <div className="flex items-center gap-3">
          <FileTypeIcon type={doc.type} className="h-5 w-5 shrink-0" />
          <div className="min-w-0">
            <Link
              to={`/documents/${doc.id}`}
              className="text-xs font-semibold text-slate-900 dark:text-white hover:text-primary-600 dark:hover:text-primary-400 truncate block"
            >
              {doc.title}
            </Link>
            <span className="text-[11px] text-slate-400 truncate block">
              {doc.folder_name}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Statut',
      render: (status) => <StatusBadge status={status} size="sm" />,
    },
    {
      key: 'version',
      header: 'Version',
      render: (_, doc) => (
        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-700 dark:text-slate-300">
          v{doc.latest_version?.version_number || doc.version_count || 1}
        </span>
      ),
    },
    {
      key: 'size',
      header: 'Taille',
      render: (size) => <span className="text-xs text-slate-500 dark:text-slate-400">{size}</span>,
    },
    {
      key: 'owner',
      header: 'Propriétaire',
      render: (_, doc) => (
        <div className="flex items-center gap-2">
          <Avatar name={doc.owner_name} size="xs" />
          <span className="text-xs text-slate-700 dark:text-slate-300 truncate max-w-[120px]">
            {doc.owner_name}
          </span>
        </div>
      ),
    },
    {
      key: 'expiry',
      header: 'Accès',
      render: (_, doc) => {
        const exp = grantMap[doc.id]
        if (!exp) return <span className="text-xs text-slate-400">Permanent</span>
        return <ExpiryBadge expiresAt={exp} size="sm" />
      },
    },
  ]

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Breadcrumb & Top Bar ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <button
            type="button"
            onClick={() => updateFilter('folder_id', null)}
            className="hover:text-primary-600 dark:hover:text-primary-400 font-semibold flex items-center gap-1"
          >
            <Layers className="h-3.5 w-3.5 text-primary-500" />
            Documents
          </button>
          {activeFolder && (
            <>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span>{activeFolder.department_name}</span>
              <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
              <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1">
                <FolderOpen className="h-3.5 w-3.5 text-primary-500" />
                {activeFolder.name}
              </span>
            </>
          )}
        </div>

        {/* Upload Button */}
        <Button
          variant="primary"
          onClick={() => {
            setNewFolderId(folderParam || (folders[0]?.id || ''))
            setShowUploadModal(true)
          }}
          className="shadow-sm font-semibold"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Nouveau document
        </Button>
      </div>

      {/* ── Main Layout: Folder Tree (Left) + Explorer (Right) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 items-start">
        {/* Left Column: FolderTree */}
        <div className="lg:col-span-1">
          <FolderTree
            folders={folders}
            activeFolderId={folderParam}
            onSelectFolder={(fId) => updateFilter('folder_id', fId)}
            totalCount={documents.length}
            isLoading={loadingFolders}
            userRole={user?.role}
          />
        </div>

        {/* Right Column: Toolbar + Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* ── Toolbar ── */}
          <Card className="p-3 sm:p-4 space-y-3 bg-white dark:bg-slate-900">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Search input */}
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Rechercher par titre, tag ou description..."
                  className="w-full h-9 pl-9 pr-8 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:border-primary-500 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* View toggle (Grid / List) */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 self-end sm:self-auto shrink-0">
                <button
                  type="button"
                  onClick={() => setViewMode('grid')}
                  className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                    viewMode === 'grid'
                      ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label="Vue grille"
                >
                  <LayoutGrid className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('list')}
                  className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                    viewMode === 'list'
                      ? 'bg-white dark:bg-slate-900 text-primary-600 dark:text-primary-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                  }`}
                  aria-label="Vue liste"
                >
                  <List className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Filter Pills row */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/60 text-xs">
              <span className="text-slate-400 font-medium mr-1 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5" />
                Filtres :
              </span>

              {/* Status filter */}
              <select
                value={statusParam}
                onChange={(e) => updateFilter('status', e.target.value)}
                className="h-8 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
              >
                <option value="">Tous les statuts</option>
                <option value="validated">Validé</option>
                <option value="pending">En attente</option>
                <option value="draft">Brouillon</option>
                <option value="rejected">Refusé</option>
                <option value="archived">Archivé</option>
              </select>

              {/* Type filter */}
              <select
                value={typeParam}
                onChange={(e) => updateFilter('type', e.target.value)}
                className="h-8 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
              >
                <option value="">Tous les types</option>
                <option value="pdf">PDF (.pdf)</option>
                <option value="xlsx">Excel (.xlsx)</option>
                <option value="docx">Word (.docx)</option>
                <option value="pptx">PowerPoint (.pptx)</option>
                <option value="jpg">Image (.jpg)</option>
              </select>

              {/* Sort by */}
              <select
                value={sortParam}
                onChange={(e) => updateFilter('sort', e.target.value)}
                className="h-8 px-2.5 py-1 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-xs text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500 ml-auto"
              >
                <option value="recent">Plus récents</option>
                <option value="oldest">Plus anciens</option>
                <option value="title">Titre alphabétique</option>
              </select>

              {/* Clear filters button */}
              {(statusParam || typeParam || qParam) && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('')
                    setSearchParams(folderParam ? { folder_id: folderParam } : {})
                  }}
                  className="text-xs text-danger-600 dark:text-danger-400 hover:underline px-1 font-medium"
                >
                  Réinitialiser
                </button>
              )}
            </div>
          </Card>

          {/* ── Content View (List vs Grid) ── */}
          {errorDocs ? (
            <Card className="p-8 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
              <p className="text-sm font-semibold text-danger-600 dark:text-danger-400 mb-2">
                Erreur de chargement des documents.
              </p>
              <Button size="sm" variant="outline" onClick={() => refetchDocs()}>
                <RefreshCw className="h-4 w-4 mr-1.5" />
                Réessayer
              </Button>
            </Card>
          ) : loadingDocs ? (
            viewMode === 'grid' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => (
                  <Skeleton key={n} height="h-48" rounded="rounded-2xl" />
                ))}
              </div>
            ) : (
              <Card className="p-4 space-y-3">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Skeleton key={n} height="h-12" rounded="rounded-xl" />
                ))}
              </Card>
            )
          ) : sortedDocs.length === 0 ? (
            <Card className="p-10">
              <EmptyState
                icon={<FileText className="h-10 w-10 text-slate-400" />}
                title="Aucun document trouvé"
                description="Modifiez vos critères de recherche ou téléversez un nouveau document dans ce dossier."
                action={{
                  label: 'Téléverser un document',
                  onClick: () => setShowUploadModal(true),
                }}
              />
            </Card>
          ) : viewMode === 'grid' ? (
            <motion.div
              variants={containerVariants}
              initial="hidden"
              animate="visible"
              className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4"
            >
              {sortedDocs.map((doc) => (
                <motion.div key={doc.id} variants={itemVariants}>
                  <DocumentCard
                    document={doc}
                    selected={selectedIds.includes(doc.id)}
                    onToggleSelect={handleToggleSelect}
                    expiryDate={grantMap[doc.id]}
                  />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <DataTable
              columns={tableColumns}
              data={sortedDocs}
              selectable
              selectedIds={selectedIds}
              onSelectionChange={setSelectedIds}
              pageSize={10}
            />
          )}
        </div>
      </div>

      {/* ── 5. Floating Action Bar for Bulk Selection ── */}
      <FloatingActionBar
        selectedCount={selectedIds.length}
        onClearSelection={() => setSelectedIds([])}
      />

      {/* ── Upload Modal ── */}
      <Modal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Téléverser un nouveau document"
        description="Le document sera créé avec le statut 'pending' jusqu'à validation hiérarchique."
      >
        <form onSubmit={handleCreateDocument} className="space-y-4 pt-2">
          <Input
            label="Titre du document"
            placeholder="ex: Contrat de prestation 2026"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            required
          />

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Dossier de destination
            </label>
            <select
              value={newFolderId}
              onChange={(e) => setNewFolderId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              required
            >
              <option value="">Sélectionner un dossier...</option>
              {folders.map((f) => (
                <option key={f.id} value={f.id}>
                  {f.name} ({f.department_name})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                Format de fichier
              </label>
              <select
                value={newType}
                onChange={(e) => setNewType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="pdf">PDF Document (.pdf)</option>
                <option value="xlsx">Tableur Excel (.xlsx)</option>
                <option value="docx">Document Word (.docx)</option>
                <option value="pptx">Présentation (.pptx)</option>
              </select>
            </div>

            <div className="space-y-1.5 flex flex-col justify-end">
              <label className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-900">
                <input
                  type="checkbox"
                  checked={newConfidential}
                  onChange={(e) => setNewConfidential(e.target.checked)}
                  className="h-4 w-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-slate-700"
                />
                <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Confidentiel
                </span>
              </label>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setShowUploadModal(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={createDocMutation.isPending}
            >
              Téléverser pour validation
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
