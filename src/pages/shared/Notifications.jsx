import { useState, useMemo } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  Bell,
  Check,
  CheckCheck,
  RefreshCw,
  Search,
  Clock,
  ShieldCheck,
  AlertTriangle,
  KeyRound,
  FileText,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { notificationsApi } from '@/api/notifications'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'

function timeAgo(dateString) {
  if (!dateString) return ''
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000)
  if (seconds < 60) return "À l'instant"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Il y a ${hours} h`
  const days = Math.floor(hours / 24)
  return `Il y a ${days} j`
}

function getNotificationBadge(type) {
  switch (type) {
    case 'validation_request':
      return {
        label: 'Validation',
        color: 'bg-warning-100 text-warning-700 dark:bg-warning-950 dark:text-warning-300',
        icon: Clock,
      }
    case 'document_validated':
      return {
        label: 'Validé',
        color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
        icon: ShieldCheck,
      }
    case 'document_rejected':
      return {
        label: 'Refusé',
        color: 'bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300',
        icon: AlertTriangle,
      }
    case 'access_granted':
    case 'cross_dept_request':
      return {
        label: 'Accès',
        color: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
        icon: KeyRound,
      }
    default:
      return {
        label: 'Système',
        color: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
        icon: FileText,
      }
  }
}

export default function Notifications() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const queryClient = useQueryClient()

  // State
  const [typeFilter, setTypeFilter] = useState('all') // 'all' | 'validation' | 'access' | 'request' | 'system'
  const [readFilter, setReadFilter] = useState('all') // 'all' | 'unread' | 'read'
  const [searchQuery, setSearchQuery] = useState('')

  // Query notifications
  const {
    data: notifRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.getAll(),
  })
  const notifications = useMemo(() => notifRes?.data || [], [notifRes])

  // Mutations
  const markReadMutation = useMutation({
    mutationFn: (id) => notificationsApi.markAsRead({ id }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => toast.error(error?.message || 'Impossible de mettre à jour la notification.'),
  })

  const markAllReadMutation = useMutation({
    mutationFn: () => notificationsApi.markAsRead(),
    onSuccess: () => {
      toast.success('Toutes les notifications sont marquées comme lues.')
      queryClient.invalidateQueries({ queryKey: ['notifications'] })
    },
    onError: (error) => toast.error(error?.message || 'Impossible de marquer les notifications comme lues.'),
  })

  // Filter logic
  const filteredNotifications = useMemo(() => {
    return notifications.filter((notif) => {
      // Read/Unread filter
      if (readFilter === 'unread' && notif.read) return false
      if (readFilter === 'read' && !notif.read) return false

      // Type filter
      if (typeFilter === 'validation') {
        if (!notif.type || (!notif.type.includes('validation') && !notif.type.includes('validated') && !notif.type.includes('rejected'))) {
          return false
        }
      }
      if (typeFilter === 'access') {
        if (!notif.type || (!notif.type.includes('access') && !notif.type.includes('cross'))) {
          return false
        }
      }
      if (typeFilter === 'request') {
        if (!notif.type || (!notif.type.includes('request') && !notif.type.includes('cross'))) {
          return false
        }
      }
      if (typeFilter === 'system') {
        if (notif.type && (notif.type.includes('validation') || notif.type.includes('access') || notif.type.includes('cross'))) {
          return false
        }
      }

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        const titleMatch = (notif.title || '').toLowerCase().includes(q)
        const msgMatch = (notif.message || '').toLowerCase().includes(q)
        if (!titleMatch && !msgMatch) {
          return false
        }
      }

      return true
    })
  }, [notifications, readFilter, typeFilter, searchQuery])

  const unreadCount = notifications.filter((n) => !n.read).length

  const handleNavigateToResource = (notif) => {
    if (!notif.read) {
      markReadMutation.mutate(notif.id)
    }

    if (notif.related_type === 'document' && notif.related_id) {
      navigate(`/documents/${notif.related_id}`)
    } else if (notif.related_type === 'cross_dept_request') {
      navigate(user?.role === ROLES.SUPER_ADMIN ? '/cross-dept-requests' : '/cross-dept')
    } else if (notif.related_type === 'access_grant') {
      navigate(user?.role === ROLES.EMPLOYE ? '/my-access' : '/grant-access')
    }
  }

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height="h-16" rounded="rounded-xl" />
          ))}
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
            <span>Centre de notifications</span>
            {unreadCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
                {unreadCount} non lue{unreadCount > 1 ? 's' : ''}
              </span>
            )}
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Consultez toutes les alertes de sécurité, requêtes d'approbation et mises à jour documentaires.
          </p>
        </div>

        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={() => markAllReadMutation.mutate()}
            loading={markAllReadMutation.isPending}
            className="self-start sm:self-auto text-xs"
          >
            <CheckCheck className="h-4 w-4 mr-1.5" />
            Tout marquer comme lu
          </Button>
        )}
      </div>

      {/* ── Toolbar: Filters & Search ── */}
      <Card className="p-3 sm:p-4 space-y-3 bg-white dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher une notification..."
              className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
            />
          </div>

          {/* Filter dropdowns */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Read/Unread */}
            <select
              value={readFilter}
              onChange={(e) => setReadFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
            >
              <option value="all">Toutes les notifications</option>
              <option value="unread">Non lues uniquement</option>
              <option value="read">Lues uniquement</option>
            </select>

            {/* Type Filter */}
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
            >
              <option value="all">Tous les types</option>
              <option value="validation">Validations</option>
              <option value="access">Accès & Permissions</option>
              <option value="request">Demandes & Arbitrages</option>
              <option value="system">Système</option>
            </select>
          </div>
        </div>
      </Card>

      {/* ── Notification List ── */}
      <Card className="overflow-hidden border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/60">
        {isError ? (
          <div role="alert" className="flex flex-col items-center gap-3 p-8 text-center">
            <p className="text-sm text-rose-600 dark:text-rose-400">
              Impossible de charger les notifications.
            </p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="mr-1.5 h-4 w-4" />
              Réessayer
            </Button>
          </div>
        ) : filteredNotifications.length === 0 ? (
          <EmptyState
            icon={Bell}
            title="Aucune notification"
            description={
              searchQuery || typeFilter !== 'all' || readFilter !== 'all'
                ? 'Aucune notification ne correspond à vos filtres.'
                : 'Vous êtes à jour — aucune notification pour le moment.'
            }
          />
        ) : (
          filteredNotifications.map((notif) => {
            const badge = getNotificationBadge(notif.type)
            const BadgeIcon = badge.icon

            return (
              <div
                key={notif.id}
                onClick={() => handleNavigateToResource(notif)}
                className={`p-4 flex items-start justify-between gap-4 hover:bg-slate-50/80 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                  !notif.read ? 'bg-primary-50/25 dark:bg-primary-950/20' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
                    <BadgeIcon className="h-5 w-5 text-slate-700 dark:text-slate-300" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${badge.color}`}>
                        {badge.label}
                      </span>
                      <h4 className="font-heading font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">
                        {notif.title}
                      </h4>
                      {!notif.read && (
                        <span className="h-2 w-2 rounded-full bg-primary-500 shrink-0" />
                      )}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {notif.message}
                    </p>

                    <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-2">
                      <span>{timeAgo(notif.created_at)}</span>
                      {notif.related_id && (
                        <span className="text-primary-600 dark:text-primary-400 font-semibold flex items-center gap-1 hover:underline">
                          Voir la ressource <ExternalLink className="h-3 w-3" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mark read button */}
                {!notif.read && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation()
                      markReadMutation.mutate(notif.id)
                    }}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
                    title="Marquer comme lu"
                  >
                    <Check className="h-4 w-4" />
                  </button>
                )}
              </div>
            )
          })
        )}
      </Card>
    </div>
  )
}
