import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Users,
  UserPlus,
  Search,
  Filter,
  Edit2,
  UserX,
  UserCheck,
  Building2,
  Mail,
  Lock,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { usersApi } from '@/api/users'
import { departmentsApi } from '@/api/departments'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import Modal from '@/components/ui/Modal'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Skeleton from '@/components/ui/Skeleton'
import DataTable from '@/components/ui/DataTable'

const employeeSchema = z.object({
  name: z.string().min(2, 'Le nom doit contenir au moins 2 caractères'),
  email: z.string().email('Adresse email invalide'),
  department_id: z.string().min(1, 'Veuillez sélectionner un département'),
  password: z.string().optional(),
})

export default function Employees() {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN

  // State
  const [searchQuery, setSearchQuery] = useState('')
  const [departmentFilter, setDepartmentFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all') // 'all' | 'active' | 'inactive'

  // Drawer / Modals
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingEmployee, setEditingEmployee] = useState(null)
  const [togglingEmployee, setTogglingEmployee] = useState(null)

  // 1. Fetch employees
  const {
    data: usersRes,
    isLoading: loadingUsers,
    isError: errorUsers,
    refetch,
  } = useQuery({
    queryKey: ['users'],
    queryFn: () => usersApi.getAll(),
  })
  const allUsers = usersRes?.data || []
  // Filter only employees
  const employees = allUsers.filter((u) => u.role === ROLES.EMPLOYE)

  // 2. Fetch departments
  const { data: deptsRes } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
  })
  const departments = deptsRes?.data || []

  // React Hook Form for employee create / edit
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(employeeSchema),
    defaultValues: {
      name: '',
      email: '',
      department_id: user?.department_id ? String(user.department_id) : '',
      password: 'password',
    },
  })

  // Mutations
  const createEmployeeMutation = useMutation({
    mutationFn: (data) => usersApi.create({ ...data, role: 'employe' }),
    onSuccess: (res) => {
      toast.success(res.message || 'Collaborateur créé avec succès !')
      setDrawerOpen(false)
      reset()
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la création.')
    },
  })

  const updateEmployeeMutation = useMutation({
    mutationFn: ({ id, data }) => usersApi.update(id, data),
    onSuccess: (res) => {
      toast.success(res.message || 'Collaborateur mis à jour avec succès !')
      setDrawerOpen(false)
      setEditingEmployee(null)
      reset()
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la mise à jour.')
    },
  })

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, active }) => usersApi.update(id, { active }),
    onSuccess: (res, { active }) => {
      toast.success(
        res.message ||
          `Compte ${active ? 'activé' : 'désactivé'} avec succès.`
      )
      setTogglingEmployee(null)
      queryClient.invalidateQueries({ queryKey: ['users'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors du changement de statut.')
    },
  })

  const handleOpenCreate = () => {
    setEditingEmployee(null)
    reset({
      name: '',
      email: '',
      department_id: user?.department_id ? String(user.department_id) : (departments[0]?.id ? String(departments[0].id) : ''),
      password: 'password',
    })
    setDrawerOpen(true)
  }

  const handleOpenEdit = (emp) => {
    setEditingEmployee(emp)
    reset({
      name: emp.name,
      email: emp.email,
      department_id: String(emp.department_id),
      password: '',
    })
    setDrawerOpen(true)
  }

  const onSubmitForm = (data) => {
    if (editingEmployee) {
      updateEmployeeMutation.mutate({
        id: editingEmployee.id,
        data: {
          name: data.name,
          department_id: parseInt(data.department_id, 10),
        },
      })
    } else {
      createEmployeeMutation.mutate({
        ...data,
        department_id: parseInt(data.department_id, 10),
      })
    }
  }

  // Filtered employees list
  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      // Super admin department filter
      if (departmentFilter !== 'all' && String(emp.department_id) !== departmentFilter) {
        return false
      }

      // Status filter
      if (statusFilter === 'active' && !emp.active) return false
      if (statusFilter === 'inactive' && emp.active) return false

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase()
        if (
          !emp.name.toLowerCase().includes(q) &&
          !emp.email.toLowerCase().includes(q) &&
          !emp.department_name?.toLowerCase().includes(q)
        ) {
          return false
        }
      }

      return true
    })
  }, [employees, departmentFilter, statusFilter, searchQuery])

  // Table columns definition
  const columns = [
    {
      key: 'name',
      header: 'Collaborateur',
      sortable: true,
      render: (_, emp) => (
        <div className="flex items-center gap-3">
          <Avatar name={emp.name} size="sm" />
          <div className="min-w-0">
            <span className="font-semibold text-slate-900 dark:text-white block truncate">
              {emp.name}
            </span>
            <span className="text-[11px] text-slate-400 block truncate">
              {emp.email}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'department',
      header: 'Département',
      render: (_, emp) => (
        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
          <Building2 className="h-3 w-3 text-slate-400" />
          {emp.department_name || 'Département'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Statut du compte',
      render: (_, emp) => (
        <span
          className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
            emp.active
              ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              : 'bg-danger-100 text-danger-700 dark:bg-danger-950 dark:text-danger-300'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${emp.active ? 'bg-emerald-500' : 'bg-danger-500'}`}
          />
          {emp.active ? 'Actif' : 'Désactivé'}
        </span>
      ),
    },
    {
      key: 'created_at',
      header: 'Dernière connexion',
      render: (_, emp) => (
        <span className="text-xs text-slate-400">
          {emp.created_at ? new Date(emp.created_at).toLocaleDateString('fr-FR') : 'Récemment'}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (_, emp) => (
        <div className="flex items-center justify-end gap-1.5">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => handleOpenEdit(emp)}
            className="h-7 text-xs p-1.5"
            title="Modifier"
          >
            <Edit2 className="h-3.5 w-3.5" />
          </Button>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => setTogglingEmployee(emp)}
            className={`h-7 text-xs p-1.5 ${
              emp.active
                ? 'text-danger-600 hover:bg-danger-50 dark:hover:bg-danger-950/40'
                : 'text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-950/40'
            }`}
            title={emp.active ? 'Désactiver le compte' : 'Activer le compte'}
          >
            {emp.active ? <UserX className="h-3.5 w-3.5" /> : <UserCheck className="h-3.5 w-3.5" />}
          </Button>
        </div>
      ),
    },
  ]

  if (errorUsers) {
    return (
      <div className="p-4 sm:p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20">
          <AlertCircle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Erreur lors du chargement des collaborateurs
          </h2>
          <p className="text-xs text-slate-500 mt-1 mb-4">
            Impossible de récupérer la liste des utilisateurs. Veuillez réessayer.
          </p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  if (loadingUsers) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <Card className="p-6 space-y-3">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} height="h-14" rounded="rounded-xl" />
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
            <span>Gestion des Employés</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              {employees.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {isSuperAdmin
              ? 'Consultez et gérez l\'ensemble des collaborateurs de tous les départements.'
              : `Gérez les comptes des collaborateurs de votre département (${user?.department_name || 'RH'}).`}
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleOpenCreate}
          className="shadow-sm font-semibold self-start sm:self-auto"
        >
          <UserPlus className="h-4 w-4 mr-1.5" />
          Ajouter un collaborateur
        </Button>
      </div>

      {/* ── Toolbar: Search & Filters ── */}
      <Card className="p-3 sm:p-4 space-y-3 bg-white dark:bg-slate-900">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search bar */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Rechercher par nom, email..."
              className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
            />
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            {/* Super admin department filter */}
            {isSuperAdmin && (
              <select
                value={departmentFilter}
                onChange={(e) => setDepartmentFilter(e.target.value)}
                className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
              >
                <option value="all">Tous les départements</option>
                {departments.map((dept) => (
                  <option key={dept.id} value={String(dept.id)}>
                    {dept.name}
                  </option>
                ))}
              </select>
            )}

            {/* Status filter */}
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 px-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300 focus:outline-none focus:border-primary-500"
            >
              <option value="all">Tous les statuts</option>
              <option value="active">Actifs uniquement</option>
              <option value="inactive">Désactivés</option>
            </select>
          </div>
        </div>
      </Card>

      {/* ── DataTable ── */}
      <DataTable
        columns={columns}
        data={filteredEmployees}
        pageSize={10}
        emptyState={{
          title: 'Aucun collaborateur trouvé',
          description: 'Modifiez vos critères de recherche ou ajoutez un nouvel employé.',
        }}
      />

      {/* ── Modal: Create / Edit Employee (Card au centre avec scrollview) ── */}
      <Modal
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingEmployee ? `Modifier ${editingEmployee.name}` : 'Nouveau collaborateur'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Nom complet *
            </label>
            <input
              type="text"
              placeholder="ex: Pierre Martin"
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
              placeholder="pierre.martin@ged.ma"
              disabled={Boolean(editingEmployee)}
              {...register('email')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-50"
            />
            {errors.email && (
              <p className="text-xs text-danger-600 dark:text-danger-400">
                {errors.email.message}
              </p>
            )}
          </div>

          {/* Department selection (only editable by super_admin) */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Département d'affectation *
            </label>
            <select
              {...register('department_id')}
              disabled={!isSuperAdmin}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 disabled:opacity-60"
            >
              {departments.map((dept) => (
                <option key={dept.id} value={String(dept.id)}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
          </div>

          {/* Mot de passe : création ou modification */}
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              {editingEmployee ? 'Modifier le mot de passe (optionnel)' : 'Mot de passe temporaire'}
            </label>
            <input
              type="password"
              placeholder={editingEmployee ? 'Laisser vide pour conserver l\'actuel' : '••••••••'}
              {...register('password')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            <span className="text-[10px] text-slate-400">
              {editingEmployee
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
              {editingEmployee ? 'Enregistrer les modifications' : 'Créer le compte'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* ── Confirm Deactivation / Activation Modal ── */}
      <ConfirmModal
        isOpen={Boolean(togglingEmployee)}
        onClose={() => setTogglingEmployee(null)}
        onConfirm={() =>
          toggleStatusMutation.mutate({
            id: togglingEmployee.id,
            active: !togglingEmployee.active,
          })
        }
        title={togglingEmployee?.active ? 'Désactiver le compte' : 'Activer le compte'}
        description={
          togglingEmployee?.active
            ? `Voulez-vous suspendre l'accès de ${togglingEmployee?.name} à la plateforme GED ? Le collaborateur ne pourra plus se connecter.`
            : `Confirmez-vous la réactivation du compte de ${togglingEmployee?.name} ?`
        }
        confirmLabel={togglingEmployee?.active ? 'Désactiver' : 'Activer'}
        variant={togglingEmployee?.active ? 'danger' : 'primary'}
        isLoading={toggleStatusMutation.isPending}
      />
    </div>
  )
}
