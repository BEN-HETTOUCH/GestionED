import { Link } from 'react-router-dom'
import {
  FileText,
  FileCheck2,
  Clock,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
  XCircle,
  LogIn,
  UploadCloud,
  KeyRound,
  UserCheck,
} from 'lucide-react'
import Card from '@/components/ui/Card'
import StatusBadge from '@/components/ui/StatusBadge'
import EmptyState from '@/components/ui/EmptyState'

// Format relative date in French
function timeAgo(dateString) {
  if (!dateString) return ''
  const seconds = Math.floor((new Date() - new Date(dateString)) / 1000)
  if (seconds < 60) return "À l'instant"
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `Il y a ${minutes} min`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `Il y a ${hours} h`
  const days = Math.floor(hours / 24)
  if (days < 30) return `Il y a ${days} j`
  return new Date(dateString).toLocaleDateString('fr-FR')
}

// ── RECENT DOCUMENTS LIST ──
export function RecentDocumentsList({ documents = [] }) {
  if (documents.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<FileText className="h-8 w-8 text-slate-400" />}
          title="Aucun document récent"
          description="Les documents créés ou mis à jour récemment apparaîtront ici."
        />
      </Card>
    )
  }

  return (
    <Card className="p-5 flex flex-col justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-2xl shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
            Documents récents
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Derniers ajouts et modifications
          </p>
        </div>
        <Link
          to="/documents"
          className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
        >
          Voir tout <ArrowRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {documents.slice(0, 5).map((doc) => (
          <div
            key={doc.id}
            className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                <FileText className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <Link
                  to={`/documents/${doc.id}`}
                  className="text-xs font-semibold text-slate-900 dark:text-white truncate block hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                >
                  {doc.title}
                </Link>
                <div className="flex items-center gap-2 text-[11px] text-slate-400 mt-0.5">
                  <span>{doc.folder_name}</span>
                  <span>•</span>
                  <span>{doc.size}</span>
                  <span>•</span>
                  <span>{timeAgo(doc.updated_at || doc.created_at)}</span>
                </div>
              </div>
            </div>

            <StatusBadge status={doc.status} size="sm" />
          </div>
        ))}
      </div>
    </Card>
  )
}

// ── PENDING ACTIONS LIST ──
export function PendingActionsList({ items = [], isAdmin = false }) {
  if (items.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<ShieldCheck className="h-8 w-8 text-accent-500" />}
          title="Toutes les actions sont à jour"
          description={
            isAdmin
              ? 'Aucun document ni version en attente de validation.'
              : 'Aucun document en attente de revue administrative.'
          }
        />
      </Card>
    )
  }

  return (
    <Card className="p-5 flex flex-col justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-2xl shadow-xs">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
            En attente de mon action
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            {isAdmin ? 'Revue et validation requises' : 'Mes téléversements en cours de revue'}
          </p>
        </div>
        {isAdmin && (
          <Link
            to="/validations"
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center gap-1"
          >
            Gérer <ArrowRight className="h-3 w-3" />
          </Link>
        )}
      </div>

      <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
        {items.slice(0, 5).map((item, index) => (
          <div
            key={item.id || index}
            className="py-3 flex items-center justify-between gap-3 first:pt-0 last:pb-0"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-warning-50 dark:bg-warning-950/60 text-warning-600 dark:text-warning-400">
                <Clock className="h-4.5 w-4.5" />
              </div>
              <div className="min-w-0">
                <span className="text-xs font-semibold text-slate-900 dark:text-white truncate block">
                  {item.title}
                </span>
                <span className="text-[11px] text-slate-400 truncate block mt-0.5">
                  {item.details || `Soumis par ${item.owner_name || 'Utilisateur'}`}
                </span>
              </div>
            </div>

            <StatusBadge status="pending" size="sm" />
          </div>
        ))}
      </div>
    </Card>
  )
}

// ── ACTIVITY FEED TIMELINE ──
const ACTION_ICONS = {
  'auth.login': { icon: LogIn, bg: 'bg-primary-100 text-primary-600 dark:bg-primary-950 dark:text-primary-400' },
  'document.upload': { icon: UploadCloud, bg: 'bg-accent-100 text-accent-600 dark:bg-accent-950 dark:text-accent-400' },
  'document.validate': { icon: CheckCircle2, bg: 'bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400' },
  'document.reject': { icon: XCircle, bg: 'bg-danger-100 text-danger-600 dark:bg-danger-950 dark:text-danger-400' },
  'access.grant': { icon: KeyRound, bg: 'bg-indigo-100 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400' },
  'user.create': { icon: UserCheck, bg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300' },
}

export function ActivityFeed({ activities = [] }) {
  if (activities.length === 0) {
    return (
      <Card className="p-6">
        <EmptyState
          icon={<Clock className="h-8 w-8 text-slate-400" />}
          title="Aucune activité récente"
          description="L'historique des actions documentaires et de sécurité apparaîtra ici."
        />
      </Card>
    )
  }

  return (
    <Card className="p-5 bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-2xl shadow-xs">
      <div className="mb-4">
        <h3 className="font-heading font-bold text-sm text-slate-900 dark:text-white">
          Fil d'activité récent
        </h3>
        <p className="text-xs text-slate-400 mt-0.5">
          Événements et modifications enregistrés dans le système
        </p>
      </div>

      <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
        {activities.slice(0, 8).map((item) => {
          const config = ACTION_ICONS[item.action] || {
            icon: Clock,
            bg: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400',
          }
          const Icon = config.icon

          return (
            <div key={item.id} className="relative group">
              {/* Dot icon */}
              <div
                className={`absolute -left-6 top-0.5 flex h-5 w-5 items-center justify-center rounded-full ring-4 ring-white dark:ring-slate-900 ${config.bg}`}
              >
                <Icon className="h-3 w-3" />
              </div>

              {/* Text content */}
              <div className="text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {item.user_name || 'Utilisateur'}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">
                    {timeAgo(item.created_at)}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 mt-0.5 leading-relaxed">
                  {item.details}
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </Card>
  )
}
