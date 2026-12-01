import { useState, useMemo, Fragment } from 'react'
import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  ShieldAlert,
  Search,
  Download,
  ChevronDown,
  ChevronRight,
  Laptop,
  Building2,
  Activity,
  RefreshCw,
  Layers,
} from 'lucide-react'
import { auditApi } from '@/api/audit'
import { departmentsApi } from '@/api/departments'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import PageHeader from '@/components/ui/PageHeader'
import Button from '@/components/ui/Button'
import Badge from '@/components/ui/Badge'
import EmptyState from '@/components/ui/EmptyState'
import Skeleton from '@/components/ui/Skeleton'
import Avatar from '@/components/ui/Avatar'
import Card from '@/components/ui/Card'
import { toast } from 'sonner'

const ACTION_LABELS = {
  'document.upload': { label: 'Téléversement', color: 'primary' },
  'document.validate': { label: 'Validation document', color: 'success' },
  'document.reject': { label: 'Rejet document', color: 'danger' },
  'document.version_create': { label: 'Nouvelle version', color: 'primary' },
  'document.version_approve': { label: 'Approbation version', color: 'success' },
  'document.version_reject': { label: 'Rejet version', color: 'danger' },
  'document.restore': { label: 'Restauration', color: 'warning' },
  'document.permanent_delete': { label: 'Suppression définitive', color: 'danger' },
  'document.delete_request': { label: 'Demande suppression', color: 'amber' },
  'access.grant': { label: 'Attribution accès', color: 'indigo' },
  'access.extend': { label: 'Prolongation accès', color: 'indigo' },
  'access.revoke': { label: 'Révocation accès', color: 'danger' },
  'cross_dept.create': { label: 'Demande inter-dép.', color: 'primary' },
  'cross_dept.approve': { label: 'Approbation inter-dép.', color: 'success' },
  'cross_dept.reject': { label: 'Refus inter-dép.', color: 'danger' },
  'auth.login': { label: 'Connexion', color: 'neutral' },
  'user.create': { label: 'Création compte', color: 'primary' },
  'user.update': { label: 'Mise à jour compte', color: 'primary' },
  'department.create': { label: 'Création dép.', color: 'primary' },
  'department.update': { label: 'Mise à jour dép.', color: 'primary' },
  'profile.update': { label: 'Mise à jour profil', color: 'neutral' },
  'security.password_change': { label: 'Changement mdp', color: 'warning' },
  'security.session_revoke': { label: 'Révocation session', color: 'danger' },
  'security.sessions_revoke_all': { label: 'Révocation globale', color: 'danger' },
}

const ACTION_DESCRIPTIONS = {
  'document.upload': 'Document ajouté',
  'document.validate': 'Document validé',
  'document.reject': 'Document refusé',
  'document.update': 'Document modifié',
  'document.delete': 'Document placé dans la corbeille',
  'document.version_create': 'Nouvelle version soumise',
  'document.version_approve': 'Nouvelle version validée',
  'document.version_reject': 'Nouvelle version refusée',
  'document.restore': 'Document restauré',
  'document.permanent_delete': 'Document supprimé définitivement',
  'document.delete_request': 'Suppression demandée',
  'access.grant': 'Accès accordé',
  'access.extend': 'Accès prolongé',
  'access.revoke': 'Accès révoqué',
  'cross_dept.create': 'Accès inter-département demandé',
  'cross_dept.approve': 'Demande inter-département approuvée',
  'cross_dept.reject': 'Demande inter-département refusée',
  'auth.login': 'Connexion effectuée',
  'user.create': 'Compte créé',
  'user.update': 'Compte modifié',
  'department.create': 'Département créé',
  'department.update': 'Département modifié',
  'folder.create': 'Dossier créé',
  'folder.update': 'Dossier modifié',
  'profile.update': 'Profil modifié',
  'security.password_change': 'Mot de passe modifié',
  'security.session_revoke': 'Session déconnectée',
  'security.sessions_revoke_all': 'Autres sessions déconnectées',
}

function getAuditDescription(entry) {
  const changes = entry.after_state || entry.metadata?.changes || {}
  const action = ACTION_DESCRIPTIONS[entry.action] || 'Modification effectuée'
  const subject = entry.document_title || changes.title || changes.name
  if (subject) return `${action} : ${subject}`

  if (entry.details && !entry.details.trim().startsWith('{')) {
    return entry.details.replace(/\s+/g, ' ').trim()
  }
  return action
}

export default function AuditLog() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
  const isAdminDept = user?.role === ROLES.ADMIN_DEPT

  // Filters state
  const [search, setSearch] = useState('')
  const [actionType, setActionType] = useState('all')
  const [deptFilter, setDeptFilter] = useState('all')
  const [dateRange, setDateRange] = useState('all') // all, today, 7days, 30days
  const [expandedRows, setExpandedRows] = useState(new Set())
  const [page, setPage] = useState(1)
  const pageSize = 12

  // Fetch audit entries
  const {
    data: auditRes,
    isLoading,
    isError,
    refetch,
    isRefetching,
  } = useQuery({
    queryKey: ['audit'],
    queryFn: () => auditApi.getAll(),
  })

  // Fetch departments (for filter if super_admin)
  const { data: deptRes } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
    enabled: isSuperAdmin,
  })

  const rawEntries = useMemo(() => auditRes?.data || [], [auditRes])
  const departments = useMemo(() => deptRes?.data || [], [deptRes])

  // Filter logic
  const filteredEntries = useMemo(() => {
    let result = rawEntries

    // Department isolation: admin_dept should only see entries of their department
    if (isAdminDept) {
      result = result.filter(
        (e) => e.department_id === user.department_id || (!e.department_id && e.user_id === user.id)
      )
    } else if (isSuperAdmin && deptFilter !== 'all') {
      result = result.filter((e) => String(e.department_id) === String(deptFilter))
    }

    // Action filter
    if (actionType !== 'all') {
      result = result.filter((e) => e.action === actionType)
    }

    // Date range filter
    if (dateRange !== 'all') {
      const now = new Date()
      result = result.filter((e) => {
        const itemDate = new Date(e.created_at)
        const diffDays = (now - itemDate) / (1000 * 60 * 60 * 24)
        if (dateRange === 'today') return diffDays <= 1
        if (dateRange === '7days') return diffDays <= 7
        if (dateRange === '30days') return diffDays <= 30
        return true
      })
    }

    // Text search (user name, email, details, doc title, IP)
    if (search.trim()) {
      const q = search.trim().toLowerCase()
      result = result.filter(
        (e) =>
          e.user_name?.toLowerCase().includes(q) ||
          e.user_email?.toLowerCase().includes(q) ||
          e.details?.toLowerCase().includes(q) ||
          e.document_title?.toLowerCase().includes(q) ||
          e.ip_address?.toLowerCase().includes(q)
      )
    }

    return result
  }, [rawEntries, isAdminDept, isSuperAdmin, deptFilter, actionType, dateRange, search, user])

  // Pagination
  const totalPages = Math.ceil(filteredEntries.length / pageSize) || 1
  const paginatedEntries = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredEntries.slice(start, start + pageSize)
  }, [filteredEntries, page, pageSize])

  // Toggle row expansion
  const toggleRow = (id) => {
    setExpandedRows((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  // Client-side CSV export
  const handleExportCSV = () => {
    if (filteredEntries.length === 0) {
      toast.error('Aucune donnée à exporter.')
      return
    }

    const headers = [
      'ID',
      'Date & Heure',
      'Utilisateur',
      'Email',
      'Rôle',
      'Département',
      'Action',
      'Détails',
      'Document concerné',
      'Adresse IP',
      'Agent Utilisateur',
    ]

    const csvRows = [headers.join(';')]

    filteredEntries.forEach((e) => {
      const row = [
        e.id,
        new Date(e.created_at).toLocaleString('fr-FR'),
        `"${(e.user_name || '').replace(/"/g, '""')}"`,
        `"${(e.user_email || '').replace(/"/g, '""')}"`,
        e.user_role || '',
        `"${(e.department_name || '').replace(/"/g, '""')}"`,
        `"${(ACTION_LABELS[e.action]?.label || e.action).replace(/"/g, '""')}"`,
        `"${getAuditDescription(e).replace(/"/g, '""')}"`,
        `"${(e.document_title || '').replace(/"/g, '""')}"`,
        e.ip_address || '',
        `"${(e.user_agent || '').replace(/"/g, '""')}"`,
      ]
      csvRows.push(row.join(';'))
    })

    const blob = new Blob(['\uFEFF' + csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.setAttribute('href', url)
    link.setAttribute('download', `journal_audit_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)

    toast.success(`${filteredEntries.length} événements exportés en CSV avec succès !`)
  }

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Journal d'audit & Traçabilité"
        description={
          isSuperAdmin
            ? 'Registre immuable des activités globales, événements de sécurité et modifications de documents'
            : `Registre d'audit des actions et documents du département ${user?.department_name || ''}`
        }
        actions={
          <div className="flex items-center gap-2.5">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              loading={isRefetching}
            >
              <RefreshCw className="h-4 w-4 mr-1.5" />
              Actualiser
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleExportCSV}
              disabled={isLoading || filteredEntries.length === 0}
            >
              <Download className="h-4 w-4 mr-1.5" />
              Exporter CSV
            </Button>
          </div>
        }
      />

      {/* Filters Toolbar */}
      <Card className="p-4 bg-white/70 dark:bg-slate-900/70 backdrop-blur-sm border-slate-200/80 dark:border-slate-800">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setPage(1)
              }}
              placeholder="Rechercher utilisateur, détail, IP..."
              className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>

          {/* Action Type Filter */}
          <div>
            <select
              value={actionType}
              onChange={(e) => {
                setActionType(e.target.value)
                setPage(1)
              }}
              className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="all">Toutes les actions</option>
              <option value="document.upload">Téléversement</option>
              <option value="document.validate">Validation document</option>
              <option value="document.reject">Rejet document</option>
              <option value="document.version_create">Nouvelle version</option>
              <option value="document.restore">Restauration</option>
              <option value="document.permanent_delete">Suppression définitive</option>
              <option value="access.grant">Attribution d'accès</option>
              <option value="cross_dept.create">Demande inter-dép.</option>
              <option value="cross_dept.approve">Validation inter-dép.</option>
              <option value="auth.login">Connexion</option>
            </select>
          </div>

          {/* Date Range Filter */}
          <div>
            <select
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value)
                setPage(1)
              }}
              className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="all">Toutes les dates</option>
              <option value="today">Dernières 24 heures</option>
              <option value="7days">7 derniers jours</option>
              <option value="30days">30 derniers jours</option>
            </select>
          </div>

          {/* Department Filter (super_admin only) */}
          {isSuperAdmin ? (
            <div>
              <select
                value={deptFilter}
                onChange={(e) => {
                  setDeptFilter(e.target.value)
                  setPage(1)
                }}
                className="w-full py-2 px-3 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
              >
                <option value="all">Tous les départements</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/50 rounded-xl border border-slate-200/50 dark:border-slate-800/50">
              <Building2 className="h-4 w-4 text-primary-500 shrink-0" />
              <span className="truncate">Département : {user?.department_name || 'Affecté'}</span>
            </div>
          )}
        </div>
      </Card>

      {/* Main Content Area */}
      {isLoading ? (
        <div className="space-y-3">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      ) : isError ? (
        <Card className="p-8 text-center space-y-4">
          <ShieldAlert className="h-10 w-10 text-danger-500 mx-auto" />
          <div className="space-y-1">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              Impossible de charger le journal d'audit
            </h3>
            <p className="text-xs text-slate-500">
              Une erreur est survenue lors de la récupération des données.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        </Card>
      ) : filteredEntries.length === 0 ? (
        <EmptyState
          icon={Activity}
          title="Aucun événement d'audit"
          description={
            search || actionType !== 'all' || dateRange !== 'all'
              ? 'Aucun journal ne correspond à vos filtres actuels.'
              : 'Le journal est vide pour le moment.'
          }
          action={
            (search || actionType !== 'all' || dateRange !== 'all') && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('')
                  setActionType('all')
                  setDateRange('all')
                  setDeptFilter('all')
                }}
              >
                Réinitialiser les filtres
              </Button>
            )
          }
        />
      ) : (
        <div className="space-y-4">
          {/* Table container */}
          <div className="overflow-hidden rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-950/50 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-4 w-10"></th>
                    <th className="py-3 px-4">Date & Heure</th>
                    <th className="py-3 px-4">Utilisateur</th>
                    <th className="py-3 px-4">Action</th>
                    <th className="py-3 px-4">Détails</th>
                    <th className="py-3 px-4">Département</th>
                    <th className="py-3 px-4 text-right">Adresse IP</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 text-xs">
                  {paginatedEntries.map((entry) => {
                    const isExpanded = expandedRows.has(entry.id)
                    const actionInfo = ACTION_LABELS[entry.action] || {
                      label: entry.action,
                      color: 'neutral',
                    }

                    return (
                      <Fragment key={entry.id}>
                        <tr
                          onClick={() => toggleRow(entry.id)}
                          className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors cursor-pointer select-none"
                        >
                          <td className="py-3.5 px-4 text-center">
                            <button
                              type="button"
                              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-md transition-transform"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4 text-primary-500" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 dark:text-slate-400 font-mono text-[11px]">
                            {new Date(entry.created_at).toLocaleString('fr-FR', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                              second: '2-digit',
                            })}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2.5">
                              <Avatar name={entry.user_name} size="xs" />
                              <div className="min-w-0">
                                <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {entry.user_name}
                                </p>
                                <p className="text-[10px] text-slate-400 truncate">
                                  {entry.user_email}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <Badge variant={actionInfo.color} size="sm">
                              {actionInfo.label}
                            </Badge>
                          </td>
                          <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 max-w-xs">
                            <p className="truncate" title={getAuditDescription(entry)}>
                              {getAuditDescription(entry)}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap">
                            {entry.department_name || '—'}
                          </td>
                          <td className="py-3.5 px-4 text-right font-mono text-[11px] text-slate-400">
                            {entry.ip_address || 'Non enregistrée'}
                          </td>
                        </tr>

                        {/* Expandable Row Details */}
                        {isExpanded && (
                          <tr className="bg-slate-50/50 dark:bg-slate-950/40">
                            <td colSpan={7} className="px-6 py-4">
                              <motion.div
                                initial={{ opacity: 0, height: 0 }}
                                animate={{ opacity: 1, height: 'auto' }}
                                exit={{ opacity: 0, height: 0 }}
                                className="space-y-3"
                              >
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4 rounded-xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900">
                                  {/* Client info */}
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                      <Laptop className="h-3.5 w-3.5" />
                                      Poste & Environnement
                                    </div>
                                    <p className="text-xs text-slate-700 dark:text-slate-300 break-all font-mono">
                                      {entry.user_agent || 'Non enregistré'}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      Adresse IP : <span className="font-mono">{entry.ip_address || 'Non enregistrée'}</span>
                                    </p>
                                  </div>

                                  {/* Resource info */}
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                      <Layers className="h-3.5 w-3.5" />
                                      Ressource concernée
                                    </div>
                                    <p className="text-xs font-medium text-slate-800 dark:text-slate-200">
                                      {entry.document_title ? (
                                        <>Document : {entry.document_title}</>
                                      ) : (
                                        <>Action système globale</>
                                      )}
                                    </p>
                                    <p className="text-[11px] text-slate-500">
                                      Identifiant d'événement : #{entry.id}
                                    </p>
                                  </div>

                                  {/* Context & State Diff */}
                                  <div className="space-y-1.5">
                                    <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                                      <Activity className="h-3.5 w-3.5" />
                                      Détail des modifications
                                    </div>
                                    <p className="text-xs text-slate-600 dark:text-slate-300">
                                      {getAuditDescription(entry)}
                                    </p>
                                  </div>
                                </div>
                              </motion.div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    )
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex items-center justify-between px-4 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 text-xs">
                <span className="text-slate-500">
                  Affichage de {(page - 1) * pageSize + 1} à{' '}
                  {Math.min(page * pageSize, filteredEntries.length)} sur {filteredEntries.length}{' '}
                  événements
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    Précédent
                  </Button>
                  <span className="font-semibold text-slate-700 dark:text-slate-300 px-1">
                    {page} / {totalPages}
                  </span>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  >
                    Suivant
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
