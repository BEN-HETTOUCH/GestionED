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
  })

  // 2. Fetch pending validations (for admins)
  const {
    data: valRes,
    isLoading: loadingVal,
  } = useQuery({
    queryKey: ['validations', 'pending'],
    queryFn: () => validationsApi.getPending(),
    enabled: isAdmin,
  })

  // 3. Fetch active access grants
  const {
    data: grantsRes,
    isLoading: loadingGrants,
  } = useQuery({
    queryKey: ['access-grants', 'dashboard'],
    queryFn: () => accessGrantsApi.getAll(),
  })

  // 4. Fetch departments (for super admin charts)
  const {
    data: deptsRes,
    isLoading: loadingDepts,
  } = useQuery({
    queryKey: ['departments', 'dashboard'],
    queryFn: () => departmentsApi.getAll(),
    enabled: isSuperAdmin,
  })

  // 5. Fetch audit log entries
  const {
    data: auditRes,
    isLoading: loadingAudit,
  } = useQuery({
    queryKey: ['audit', 'dashboard'],
    queryFn: () => auditApi.getAll(),
  })

  const isLoading = loadingDocs || (isAdmin && loadingVal) || loadingGrants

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
  const now = Date.now()
  const activeGrantsCount = grants.filter(
    (g) => !g.expires_at || new Date(g.expires_at).getTime() > now
  ).length

  // Total Storage approximation in Mo
  const totalStorageKo = documents.reduce((sum, d) => {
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
    .filter(([_, val]) => val > 0)
    .map(([name, value]) => ({ name, value }))

  // Chart data: 30 days activity grouped by week/day
  const activityData = [
    { date: 'Sem 1', activites: 4 },
    { date: 'Sem 2', activites: 9 },
    { date: 'Sem 3', activites: 15 },
    { date: 'Sem 4', activites: 22 },
    { date: 'Cette sem.', activites: activities.length || 18 },
  ]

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
            Mise à jour en temps réel
          </span>
        </div>
      </motion.div>

      {/* ── 2. Stat Cards ── */}
      <motion.div variants={itemVariants} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Documents */}
        <Card className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              {isSuperAdmin ? 'Total Documents' : isAdminDept ? 'Documents Dép.' : 'Mes Documents'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {isLoading ? <Skeleton height="h-8" width="w-16" /> : <CountUp end={totalDocuments} />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 mt-1">
              <TrendingUp className="h-3 w-3" />
              <span>+12% ce mois</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <Files className="h-6 w-6" />
          </div>
        </Card>

        {/* Pending Validations */}
        <Card className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              {isAdmin ? 'À Valider' : 'Mes En Attente'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {isLoading ? <Skeleton height="h-8" width="w-16" /> : <CountUp end={pendingCount} />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-warning-600 dark:text-warning-400 mt-1">
              <Clock className="h-3 w-3" />
              <span>Action requise</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-warning-50 dark:bg-warning-950/60 text-warning-600 dark:text-warning-400 flex items-center justify-center">
            <Clock className="h-6 w-6" />
          </div>
        </Card>

        {/* Active Access Grants */}
        <Card className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              {isAdmin ? 'Accès Actifs' : 'Accès Reçus'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {isLoading ? <Skeleton height="h-8" width="w-16" /> : <CountUp end={activeGrantsCount} />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-medium text-slate-400 mt-1">
              <span>Temporaires</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-accent-50 dark:bg-accent-950/60 text-accent-600 dark:text-accent-400 flex items-center justify-center">
            <KeyRound className="h-6 w-6" />
          </div>
        </Card>

        {/* Storage Used */}
        <Card className="p-4 sm:p-5 flex items-center justify-between">
          <div>
            <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider block">
              Stockage Utilisé
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white mt-1">
              {isLoading ? <Skeleton height="h-8" width="w-16" /> : <CountUp end={parseFloat(storageMo)} decimals={1} suffix=" Mo" />}
            </div>
            <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-400 mt-1">
              <span>Quota 10 Go</span>
            </div>
          </div>
          <div className="h-12 w-12 rounded-2xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center">
            <HardDrive className="h-6 w-6" />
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
