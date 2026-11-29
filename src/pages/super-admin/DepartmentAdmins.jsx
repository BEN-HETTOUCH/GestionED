import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  ShieldCheck,
  UserPlus,
  Search,
  Building2,
  Mail,
  UserX,
  UserCheck,
  Edit2,
  Shield,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { usersApi } from '@/api/users'
import { departmentsApi } from '@/api/departments'
import { ROLES } from '@/constants/roles'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import Modal from '@/components/ui/Modal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Skeleton from '@/components/ui/Skeleton'
import DataTable from '@/components/ui/DataTable'

const adminDeptSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Adresse email invalide'),
  department_id: z.string().min(1, 'Veuillez assigner un département'),
  password: z.string().optional(),
})

export default function DepartmentAdmins() {
  const queryClient = useQueryClient()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingAdmin, setEditingAdmin] = useState(null)
  const [togglingAdmin, setTogglingAdmin] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Fetch users
  const { data: usersRes, isLoading: loadingUsers, isError: errorUsers, refetch: refetchUsers } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  })
  const allUsers = usersRes?.data || []
  const deptAdmins = allUsers.filter((u) => u.role === ROLES.ADMIN_DEPT)

  // 2. Fetch departments
  const { data: deptsRes } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
  })
  const departments = deptsRes?.data || []

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(adminDeptSchema),
    defaultValues: {
      name: '',
      email: '',
      department_id: '',
      password: 'password',
    },
  })

  // Mutations
  const createAdminMutation = useMutation({
    mutationFn: (data) =>
      usersApi.create({
        ...data,
        role: 'admin_dept',
        department_id: parseInt(data.department_id, 10),
      }),
    onSuccess: (res) => {
      toast.success(res.message || 'Administrateur de département créé avec succès !')
      setDrawerOpen(false)
      reset()
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la création.')
    },
  })

  const updateAdminMutation = useMutation({
    mutationFn: ({ id, data }) => usersApi.update(id, data),
    onSuccess: (res) => {
      toast.success(res.message || 'Administrateur mis à jour avec succès !')
      setDrawerOpen(false)
      setEditingAdmin(null)
      reset()
      queryClient.invalidateQueries({ queryKey: ['users'] })
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la modification.')
    },
  })

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, active }) => usersApi.update(id, { active }),
    onSuccess: (res, { active }) => {
      toast.success(
        res.message ||
          `Compte administrateur ${active ? 'activé' : 'désactivé'}.`
      )
      setTogglingAdmin(null)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de l\'activation/désactivation.')
    },
  })

  const handleOpenCreate = () => {
    setEditingAdmin(null)
    reset({
      name: '',
      email: '',
      department_id: departments[0]?.id ? String(departments[0].id) : '',
      password: 'password',
    })
    setDrawerOpen(true)
  }

  const handleOpenEdit = (admin) => {
    setEditingAdmin(admin)
    reset({
      name: admin.name,
      email: admin.email,
      department_id: String(admin.department_id),
      password: '',
    })
    setDrawerOpen(true)
  }

  const onSubmit = (data) => {
    if (editingAdmin) {
      updateAdminMutation.mutate({
        id: editingAdmin.id,
        data: {
          name: data.name,
          department_id: parseInt(data.department_id, 10),
        },
      })
    } else {
      createAdminMutation.mutate(data)
    }
  }

  const filteredAdmins = useMemo(() => {
    if (!searchQuery.trim()) return deptAdmins
    const q = searchQuery.toLowerCase()
    return deptAdmins.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.email.toLowerCase().includes(q) ||
        a.department_name?.toLowerCase().includes(q)
    )
  }, [deptAdmins, searchQuery])

  const columns = [
    {
      key: 'name',
      header: 'Administrateur',
      sortable: true,
      render: (_, adm) => (
        <div className="flex items-center gap-3">
          <Avatar name={adm.name} size="sm" />
          <div className="min-w-0">
            <span className="font-semibold text-slate-900 dark:text-white block truncate">
              {adm.name}
            </span>
            <span className="text-[11px] text-slate-400 block truncate">
              {adm.email}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Département géré',
      render: (_, adm) => (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold bg-accent-50 text-accent-700 dark:bg-accent-950/60 dark:text-accent-300 border border-accent-200/50">
          <Building2 className="h-3 w-3" />
          {adm.department_name}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut du compte',
      render: (_, adm) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
            adm.active
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : 'bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${adm.active ? 'bg-emerald-500' : 'bg-danger-500'}`}
          />
          {adm.active ? 'Actif' : 'Désactivé'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, adm) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenEdit(adm)}
            className="h-7 text-xs p-1.5"
            title="Modifier l'affectation"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTogglingAdmin(adm)}
            className={`h-7 text-xs p-1.5 ${
              adm.active
                ? 'text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/40'
                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
            }`}
            title={adm.active ? 'Désactiver le compte' : 'Activer le compte'}
          >
            {adm.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
          </Button>
        </div>
      ),
    },
  ]

  if (loadingUsers) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <Card className="p-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height="h-16" rounded="rounded-xl" />
          ))}
        </Card>
      </div>
    )
  }

  if (errorUsers) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger les administrateurs de département
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Une erreur est survenue lors de la récupération des données.
          </p>
          <Button variant="primary" size="sm" onClick={() => refetchUsers()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Réessayer
          </Button>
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
            <span>Administrateurs de Département</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-accent-100 text-accent-700 dark:bg-accent-950 dark:text-accent-300">
              {deptAdmins.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Déléguez la gouvernance documentaire locale en nommant les administrateurs référents de chaque département.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleOpenCreate}
          className="shadow-sm font-semibold self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4 mr-1.5" />
          Nommer un administrateur
        </Button>
      </div>

      {/* ── Search Toolbar ── */}
      <Card className="p-3 sm:p-4 bg-white dark:bg-slate-900">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Rechercher un administrateur ou département..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </Card>

      {/* ── DataTable ── */}
      <DataTable
        columns={columns}
        data={filteredAdmins}
        pageSize={10}
        emptyState={{
          title: 'Aucun administrateur trouvé',
          description: 'Nommez un nouvel administrateur pour gérer un département.',
        }}
      />

      {/* ── Modal: Create / Edit Admin Dept (Card au centre avec scrollview) ── */}
      <Modal
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingAdmin ? `Modifier ${editingAdmin.name}` : 'Nommer un administrateur'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Nom complet *
            </label>
            <input
              type="text"
              placeholder="ex: Isabelle Moreau"
              {...register('name')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            {errors.name && (
              <p className="text-xs text-danger-600 dark:text-danger-400">
                {errors.name.message}
              </p>
            )}
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Adresse email professionnelle *
            </label>
            <input
              type="email"
              placeholder="admin.rh@ged.ma"
              disabled={Boolean(editingAdmin)}
              {...register('email')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50"
            />
            {errors.email && (
              <p className="text-xs text-danger-600 dark:text-danger-400">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Department assignment */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Département à administrer *
            </label>
            <select
              {...register('department_id')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            >
              <option value="">Sélectionner un département...</option>
              {departments.map((dept) => (
                <option key={dept.id} value={String(dept.id)}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
            {errors.department_id && (
              <p className="text-xs text-danger-600 dark:text-danger-400">
                {errors.department_id.message}
              </p>
            )}
          </div>

          {/* Mot de passe : création ou modification */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {editingAdmin ? 'Modifier le mot de passe (optionnel)' : 'Mot de passe temporaire'}
            </label>
            <input
              type="password"
              placeholder={editingAdmin ? 'Laisser vide pour conserver l\'actuel' : '••••••••'}
              {...register('password')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            <span className="text-[10px] text-slate-400">
              {editingAdmin
                ? 'Renseignez un nouveau mot de passe uniquement si vous souhaitez le modifier.'
                : 'Par défaut : "password"'}
            </span>
          </div>

          <div className="flex justify-end gap-2.5 pt-6 border-t border-slate-100 dark:border-slate-800">
            <Button
              type="button"
              variant="outline"
              onClick={() => setDrawerOpen(false)}
            >
              Annuler
            </Button>
            <Button
              type="submit"
              variant="primary"
              loading={isSubmitting}
            >
              {editingAdmin ? 'Enregistrer l\'affectation' : 'Nommer l\'administrateur'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Confirm Deactivation / Activation Modal ── */}
      <ConfirmModal
        isOpen={Boolean(togglingAdmin)}
        onClose={() => setTogglingAdmin(null)}
        onConfirm={() =>
          toggleStatusMutation.mutate({
            id: togglingAdmin.id,
            active: !togglingAdmin.active,
          })
        }
        title={togglingAdmin?.active ? 'Désactiver l\'administrateur' : 'Activer l\'administrateur'}
        description={
          togglingAdmin?.active
            ? `Voulez-vous suspendre les droits d'administration de ${togglingAdmin?.name} ? Il ne pourra plus valider les documents de son département.`
            : `Confirmez-vous la réactivation des privilèges d'administration pour ${togglingAdmin?.name} ?`
        }
        confirmLabel={togglingAdmin?.active ? 'Désactiver' : 'Activer'}
        variant={togglingAdmin?.active ? 'danger' : 'primary'}
        isLoading={toggleStatusMutation.isPending}
      />
    </div>
  )
}
