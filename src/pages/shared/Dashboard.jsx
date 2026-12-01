import { motion } from 'framer-motion'
import { useQuery } from '@tanstack/react-query'
import {
  Files,
  Clock,
  KeyRound,
  HardDrive,
  TrendingUp,
  AlertTriangle,
  RefreshCw,
  FolderLock,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { ROLES, ROLE_LABELS } from '@/constants/roles'
import { documentsApi } from '@/api/documents'
import { validationsApi } from '@/api/validations'
import { accessGrantsApi } from '@/api/accessGrants'
import { departmentsApi } from '@/api/departments'
import { auditApi } from '@/api/audit'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Skeleton from '@/components/ui/Skeleton'
import { CountUp } from '@/components/ui/CountUp'

import {
  ActivityAreaChart,
  StatusDonutChart,
  DepartmentBarChart,
} from './dashboard/DashboardCharts'
import {
  RecentDocumentsList,
  PendingActionsList,
  ActivityFeed,
} from './dashboard/DashboardLists'

// Animation container variants for staggered entrance (40ms between items)
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.04,
    },
  },
}

const itemVariants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.25, ease: 'easeOut' },
  },
}

function getActivityBuckets(source) {
  const now = new Date()
  const start = new Date(now)
  start.setDate(start.getDate() - 29)
  start.setHours(0, 0, 0, 0)
  const bucketSizeMs = 6 * 24 * 60 * 60 * 1000
  const buckets = Array.from({ length: 5 }, (_, index) => {
    const bucketStart = new Date(start.getTime() + index * bucketSizeMs)
    const bucketEnd = new Date(Math.min(start.getTime() + (index + 1) * bucketSizeMs - 1, now.getTime()))
    return {
      date: `${bucketStart.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}–${bucketEnd.toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' })}`,
      activites: 0,
    }
  })

  source.forEach((item) => {
    const createdAt = new Date(item.created_at).getTime()
    if (!Number.isFinite(createdAt) || createdAt < start.getTime() || createdAt > now.getTime()) return
    const index = Math.min(4, Math.floor((createdAt - start.getTime()) / bucketSizeMs))
    buckets[index].activites += 1
  })
  return buckets
}

function getActiveGrantCount(grants) {
  const now = Date.now()
  return grants.filter((grant) => !grant.expires_at || new Date(grant.expires_at).getTime() > now).length
}

export default function Dashboard() {
  const { user } = useAuth()
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
  const isAdminDept = user?.role === ROLES.ADMIN_DEPT
  const isAdmin = isSuperAdmin || isAdminDept

  // 1. Fetch documents
  const {
    data: docsRes,
    isLoading: loadingDocs,
    isError: errorDocs,
    refetch: refetchDocs,
  } = useQuery({
    queryKey: ['documents', 'dashboard'],
    queryFn: () => documentsApi.getAll({ per_page: 100 }),
    refetchInterval: 30000,
  })

  // 2. Fetch pending validations (for admins)
  const {
    data: valRes,
    isLoading: loadingVal,
  } = useQuery({
    queryKey: ['validations', 'pending'],
    queryFn: () => validationsApi.getPending(),
    enabled: isAdmin,
    refetchInterval: isAdmin ? 30000 : false,
  })

  // 3. Fetch active access grants
  const {
    data: grantsRes,
    isLoading: loadingGrants,
  } = useQuery({
    queryKey: ['access-grants', 'dashboard'],
    queryFn: () => accessGrantsApi.getAll(),
    refetchInterval: 30000,
  })

  // 4. Fetch departments (for super admin charts)
  const {
    data: deptsRes,
    isLoading: loadingDepts,
  } = useQuery({
    queryKey: ['departments', 'dashboard'],
    queryFn: () => departmentsApi.getAll(),
    enabled: isSuperAdmin,
    refetchInterval: isSuperAdmin ? 30000 : false,
  })

  // 5. Fetch audit log entries
  const {
    data: auditRes,
    isLoading: loadingAudit,
  } = useQuery({
    queryKey: ['audit', 'dashboard'],
    queryFn: () => auditApi.getAll(),
    enabled: isAdmin,
    refetchInterval: isAdmin ? 30000 : false,
  })

  const isLoading = loadingDocs || (isAdmin && loadingVal) || loadingGrants ||
    (isSuperAdmin && loadingDepts) || (isAdmin && loadingAudit)

  if (errorDocs) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-8 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Erreur lors du chargement des données
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Impossible de récupérer les indicateurs du tableau de bord.
          </p>
          <Button variant="primary" size="sm" onClick={() => refetchDocs()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  // Raw data arrays
  const documents = docsRes?.data?.items || []
  const validations = valRes?.data || []
  const grants = grantsRes?.data || []
  const departments = deptsRes?.data || []
  const activities = auditRes?.data || []

  // ── Metrics Calculations ──
  const totalDocuments = documents.length

  // Pending count depends on role:
  // Admin sees validations count from /validations/pending
  // Employee sees their own pending documents
  const pendingCount = isAdmin
    ? validations.length
    : documents.filter((d) => d.status === 'pending' && d.owner_id === user?.id).length

  // Active grants (non-expired)
  const activeGrantsCount = getActiveGrantCount(grants)

  // Total Storage approximation in Mo
  const totalStorageKo = documents.reduce((sum, d) => {
    const storedBytes = Number(d.latest_version?.size)
    if (Number.isFinite(storedBytes) && storedBytes > 0) return sum + storedBytes / 1024
    const raw = d.size || '0 Ko'
    if (raw.includes('Mo')) return sum + parseFloat(raw) * 1000
    return sum + parseFloat(raw)
  }, 0)
  const storageMo = (totalStorageKo / 1000).toFixed(1)

  // Pending actions list:
  const pendingActionItems = isAdmin
    ? validations
    : documents.filter((d) => d.status === 'pending' && d.owner_id === user?.id)

  // Chart data: Documents by status
  const statusCounts = {
    'Validé': documents.filter((d) => d.status === 'validated').length,
    'En attente': documents.filter((d) => d.status === 'pending').length,
    'Brouillon': documents.filter((d) => d.status === 'draft').length,
    'Refusé': documents.filter((d) => d.status === 'rejected').length,
    'Archivé': documents.filter((d) => d.status === 'archived').length,
  }
  const donutData = Object.entries(statusCounts)
    .filter((entry) => entry[1] > 0)
    .map(([name, value]) => ({ name, value }))

  // Chart data: 30 days activity grouped by week/day
  const activityData = getActivityBuckets(isAdmin ? activities : documents)

  // Chart data: Documents by department (super admin only)
  const barData = departments.map((dept) => ({
    name: dept.code,
    documents: dept.documents_count || 0,
  }))

  return (
    <motion.div
      variants={containerVariants}
      initial="hidden"
      animate="visible"
      className="p-6 max-w-7xl mx-auto space-y-6"
    >
      {/* ── 1. Greeting Header ── */}
      <motion.div variants={itemVariants} className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight">
            Bonjour, {user?.name || 'Collaborateur'} 
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1 flex items-center gap-2">
            <span>Espace <span className="font-semibold text-primary-600 dark:text-primary-400">{ROLE_LABELS[user?.role] || user?.role}</span></span>
            {user?.department_name && (
              <>
                <span>•</span>
                <span className="flex items-center gap-1 font-medium text-slate-700 dark:text-slate-300">
                  <FolderLock className="h-3.5 w-3.5 text-accent-500" />
                  Département {user.department_name}
                </span>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-400 font-medium">
            Synchronisé automatiquement
          </span>
        </div>
      </motion.div>

      {/* ── 2. Stat Cards ── */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {/* Total Documents */}
        <Card className="p-5 flex items-center justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div>
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              {isSuperAdmin ? 'TOTAL DOCUMENTS' : isAdminDept ? 'DOCUMENTS DÉP.' : 'MES DOCUMENTS'}
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 leading-tight">
              {isLoading ? <Skeleton height="h-9" width="w-16" /> : <CountUp end={totalDocuments} />}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-400 mt-1.5">
              <TrendingUp className="h-3.5 w-3.5" />
              <span>Données enregistrées</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-[#f0f2fe] text-[#5252e0] dark:bg-[#5252e0]/20 dark:text-[#7f83ff] flex items-center justify-center shrink-0">
            <Files className="h-5 w-5 stroke-[2]" />
          </div>
        </Card>

        {/* Pending Validations */}
        <Card className="p-5 flex items-center justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div>
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              {isAdmin ? 'À VALIDER' : 'MES EN ATTENTE'}
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 leading-tight">
              {isLoading ? <Skeleton height="h-9" width="w-16" /> : <CountUp end={pendingCount} />}
            </div>
            <div className="flex items-center gap-1.5 text-[11px] font-semibold text-amber-500 dark:text-amber-400 mt-1.5">
              <Clock className="h-3.5 w-3.5 stroke-[2.5]" />
              <span>Action requise</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-[#fef7ee] text-amber-500 dark:bg-amber-400/20 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="h-5 w-5 stroke-[2]" />
          </div>
        </Card>

        {/* Active Access Grants */}
        <Card className="p-5 flex items-center justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div>
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              {isAdmin ? 'ACCÈS ACTIFS' : 'ACCÈS REÇUS'}
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 leading-tight">
              {isLoading ? <Skeleton height="h-9" width="w-16" /> : <CountUp end={activeGrantsCount} />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 mt-1.5">
              <span>Temporaires</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-[#eafaf4] text-[#00966d] dark:bg-emerald-400/20 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <KeyRound className="h-5 w-5 stroke-[2]" />
          </div>
        </Card>

        {/* Storage Used */}
        <Card className="p-5 flex items-center justify-between bg-white dark:bg-[#0c1222] border-[#e8ecf4] dark:border-[#16203a] rounded-3xl shadow-[0_2px_10px_-3px_rgba(0,0,0,0.03)] hover:shadow-md transition-shadow">
          <div>
            <span className="text-[11px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">
              STOCKAGE UTILISÉ
            </span>
            <div className="text-3xl font-black text-slate-900 dark:text-white mt-1 leading-tight">
              {isLoading ? <Skeleton height="h-9" width="w-16" /> : <CountUp end={parseFloat(storageMo)} decimals={1} suffix=" Mo" />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 mt-1.5">
              <span>Taille des fichiers enregistrés</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-full bg-[#f0f2fe] text-[#5252e0] dark:bg-[#5252e0]/20 dark:text-[#7f83ff] flex items-center justify-center shrink-0">
            <HardDrive className="h-5 w-5 stroke-[2]" />
          </div>
        </Card>
      </motion.div>

      {/* ── 3. Recharts Section ── */}
      <motion.div variants={itemVariants} className={`grid grid-cols-1 ${isSuperAdmin ? 'lg:grid-cols-3' : 'lg:grid-cols-2'} gap-6`}>
        {isLoading ? (
          <>
            <Skeleton height="h-80" rounded="rounded-2xl" />
            <Skeleton height="h-80" rounded="rounded-2xl" />
            {isSuperAdmin && <Skeleton height="h-80" rounded="rounded-2xl" />}
          </>
        ) : (
          <>
            <ActivityAreaChart data={activityData} />
            <StatusDonutChart data={donutData} />
            {isSuperAdmin && <DepartmentBarChart data={barData} />}
          </>
        )}
      </motion.div>

      {/* ── 4 & 5. Lists & Activity Feed ── */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {isLoading ? (
            <>
              <Skeleton height="h-64" rounded="rounded-2xl" />
              <Skeleton height="h-64" rounded="rounded-2xl" />
            </>
          ) : (
            <>
              <RecentDocumentsList documents={documents} />
              <PendingActionsList items={pendingActionItems} isAdmin={isAdmin} />
            </>
          )}
        </div>

        <div className="lg:col-span-1">
          {isLoading ? (
            <Skeleton height="h-96" rounded="rounded-2xl" />
          ) : (
            <ActivityFeed activities={activities} />
          )}
        </div>
      </motion.div>
    </motion.div>
  )
}
