import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Bell,
  Check,
  ExternalLink,
  ShieldCheck,
  KeyRound,
  FileText,
  AlertTriangle,
  Clock,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { notificationsApi } from '@/api/notifications'
import { store } from '@/mocks/db'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import { toast } from 'sonner'

function timeAgo(dateString) {
  if (!dateString) return ''
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000)
  if (seconds < 60) return "À l'instant"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Il y a ${minutes}m`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Il y a ${hours}h`
  const days = Math.floor(hours / 24)
  return `Il y a ${days}j`
}

function getNotificationIcon(type) {
  switch (type) {
    case 'validation_request':
      return <Clock className="h-4 w-4 text-warning-500" />
    case 'document_validated':
      return <ShieldCheck className="h-4 w-4 text-emerald-500" />
    case 'document_rejected':
      return <AlertTriangle className="h-4 w-4 text-danger-500" />
    case 'access_granted':
    case 'cross_dept_request':
      return <KeyRound className="h-4 w-4 text-indigo-500" />
    default:
      return <FileText className="h-4 w-4 text-primary-500" />
  }
}

export default function NotificationBell() {
  const [open, setOpen] = useState(false)
  const [shaking, setShaking] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { user } = useAuth()

  const { data: notificationsRes, isError, refetch } = useQuery({
    queryKey: ['notifications'],
    queryFn: () => notificationsApi.getAll(),
    refetchInterval: 10000,
  })

  const notifications = notificationsRes?.data || []
  const unreadCount = notifications.filter((n) => !n.read).length

  // In mock mode: simulate a new incoming notification every ~45 seconds
  useEffect(() => {
    if (import.meta.env.VITE_USE_MOCK !== 'true') return

    const timer = setInterval(() => {
      if (user?.id && store?.notifications) {
        const sampleTitles = [
          'Nouveau document soumis',
          'Demande d\'accès temporaire reçue',
          'Avis de validation en attente',
        ]
        const randomTitle = sampleTitles[Math.floor(Math.random() * sampleTitles.length)]
        const newNotif = {
          id: store.ids.notification++,
          user_id: user.id,
          type: 'validation_request',
          title: randomTitle,
          message: 'Une nouvelle action requiert votre attention sur la GED.',
          read: false,
          related_id: 1,
          related_type: 'document',
          created_at: new Date().toISOString(),
        }
        store.notifications.unshift(newNotif)

        // Trigger bell shake animation
        setShaking(true)
        setTimeout(() => setShaking(false), 800)
        queryClient.invalidateQueries({ queryKey: ['notifications'] })
      }
    }, 45000)

    return () => clearInterval(timer)
  }, [queryClient, user?.id])

  // Close when clicking outside
  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleMarkAllRead = async () => {
    try {
      await notificationsApi.markAsRead()
      await refetch()
    } catch (error) {
      toast.error(error?.message || 'Impossible de marquer les notifications comme lues.')
    }
  }

  const handleNotificationClick = async (notif) => {
    try {
      if (!notif.read) {
        await notificationsApi.markAsRead({ id: notif.id })
        await refetch()
      }
    } catch (error) {
      toast.error(error?.message || 'Impossible de mettre à jour la notification.')
      return
    }
    setOpen(false)
    if (notif.related_type === 'document' && notif.related_id) {
      navigate(`/documents/${notif.related_id}`)
    } else if (notif.related_type === 'cross_dept_request') {
      navigate(user?.role === ROLES.SUPER_ADMIN ? '/cross-dept-requests' : '/cross-dept')
    } else if (notif.related_type === 'access_grant') {
      navigate(user?.role === ROLES.EMPLOYE ? '/my-access' : '/grant-access')
    } else {
      navigate('/notifications')
    }
  }

  return (
    <div className="relative" ref={menuRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        aria-label="Centre de notifications"
      >
        <motion.div
          animate={
            shaking || unreadCount > 0
              ? { rotate: [0, -14, 14, -10, 10, -4, 4, 0] }
              : {}
          }
          transition={{ duration: 0.6 }}
        >
          <Bell className="h-5 w-5" />
        </motion.div>

        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-danger-500 text-[10px] font-bold text-white shadow-sm ring-2 ring-white dark:ring-slate-900">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 8, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-soft-xl z-50 overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <span className="font-heading font-semibold text-sm text-slate-900 dark:text-white">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <span className="px-2 py-0.5 text-xs font-semibold rounded-full bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400">
                    {unreadCount}
                  </span>
                )}
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="text-xs text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1 font-medium"
                >
                  <Check className="h-3 w-3" />
                  Tout marquer lu
                </button>
              )}
            </div>

            {/* List */}
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
              {isError ? (
                <div role="alert" className="p-4 text-center">
                  <p className="mb-2 text-xs text-rose-600 dark:text-rose-400">
                    Impossible de charger les notifications.
                  </p>
                  <button
                    type="button"
                    onClick={() => refetch()}
                    className="text-xs font-medium text-primary-600 hover:underline dark:text-primary-400"
                  >
                    Réessayer
                  </button>
                </div>
              ) : notifications.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400">
                  Aucune notification pour le moment.
                </div>
              ) : (
                notifications.slice(0, 6).map((notif) => (
                  <button
                    key={notif.id}
                    type="button"
                    onClick={() => handleNotificationClick(notif)}
                    className={`w-full p-3 text-left transition-colors flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                      !notif.read ? 'bg-primary-50/30 dark:bg-primary-950/20' : ''
                    }`}
                  >
                    <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 shrink-0 mt-0.5">
                      {getNotificationIcon(notif.type)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                          {notif.title}
                        </p>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {timeAgo(notif.created_at)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 line-clamp-2 leading-relaxed">
                        {notif.message}
                      </p>
                    </div>

                    {!notif.read && (
                      <span className="h-2 w-2 rounded-full bg-primary-500 shrink-0 mt-2" />
                    )}
                  </button>
                ))
              )}
            </div>

            {/* Footer link to all notifications */}
            <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 text-center">
              <button
                type="button"
                onClick={() => {
                  setOpen(false)
                  navigate('/notifications')
                }}
                className="w-full py-1.5 text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center justify-center gap-1"
              >
                Centre de notifications complet
                <ExternalLink className="h-3 w-3" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
