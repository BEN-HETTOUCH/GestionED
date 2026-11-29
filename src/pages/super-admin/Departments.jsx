import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  Building2,
  Plus,
  Edit2,
  Users,
  Files,
  HardDrive,
  ShieldAlert,
  Search,
  CheckCircle2,
  ArrowRight,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react'
import { toast } from 'sonner'
import { departmentsApi } from '@/api/departments'

import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import Skeleton from '@/components/ui/Skeleton'
import EmptyState from '@/components/ui/EmptyState'

const deptSchema = z.object({
  name: z.string().min(2, 'Le nom doit comporter au moins 2 caractères'),
  code: z.string().min(2, 'Le code département doit contenir au moins 2 lettres').max(6),
})

export default function Departments() {
  const queryClient = useQueryClient()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [editingDept, setEditingDept] = useState(null)
  const [searchQuery, setSearchQuery] = useState('')

  // 1. Fetch departments
  const {
    data: deptsRes,
    isLoading,
    isError,
    refetch,
  } = useQuery({
    queryKey: ['departments'],
    queryFn: () => departmentsApi.getAll(),
  })
  const departments = deptsRes?.data || []

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(deptSchema),
    defaultValues: { name: '', code: '' },
  })

  // Mutations
  const createDeptMutation = useMutation({
    mutationFn: (data) => departmentsApi.create(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Département créé avec succès !')
      setDrawerOpen(false)
      reset()
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la création.')
    },
  })

  const updateDeptMutation = useMutation({
    mutationFn: ({ id, data }) => departmentsApi.update(id, data),
    onSuccess: (res) => {
      toast.success(res.message || 'Département mis à jour avec succès !')
      setDrawerOpen(false)
      setEditingDept(null)
      reset()
      queryClient.invalidateQueries({ queryKey: ['departments'] })
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la mise à jour.')
    },
  })

  const handleOpenCreate = () => {
    setEditingDept(null)
    reset({ name: '', code: '' })
    setDrawerOpen(true)
  }

  const handleOpenEdit = (dept) => {
    setEditingDept(dept)
    reset({ name: dept.name, code: dept.code })
    setDrawerOpen(true)
  }

  const onSubmitForm = (data) => {
    if (editingDept) {
      updateDeptMutation.mutate({ id: editingDept.id, data })
    } else {
      createDeptMutation.mutate(data)
    }
  }

  const filteredDepts = departments.filter((d) => {
    if (!searchQuery.trim()) return true
    const q = searchQuery.toLowerCase()
    return d.name.toLowerCase().includes(q) || d.code.toLowerCase().includes(q)
  })

  if (isLoading) {
    return (
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <Skeleton height="h-8" width="w-48" rounded="rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} height="h-64" rounded="rounded-2xl" />
          ))}
        </div>
      </div>
    )
  }

  if (isError) {
    return (
      <div className="p-6 max-w-7xl mx-auto">
        <Card className="p-12 text-center flex flex-col items-center justify-center border-danger-200 dark:border-danger-900 bg-danger-50/20 dark:bg-danger-900/10">
          <AlertTriangle className="h-10 w-10 text-danger-500 mb-3" />
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Impossible de charger les départements
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-4">
            Une erreur est survenue lors de la récupération des données.
          </p>
          <Button variant="primary" size="sm" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4 mr-1.5" />
            Réessayer
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-6 max-w-7xl mx-auto space-y-6">
      {/* ── Header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl font-black text-slate-900 dark:text-white tracking-tight flex items-center gap-2">
            <span>Gestion des Départements</span>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-primary-100 text-primary-700 dark:bg-primary-950 dark:text-primary-300">
              {departments.length}
            </span>
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Configurez les divisions organisationnelles étanches de l'entreprise.
          </p>
        </div>

        <Button
          variant="primary"
          onClick={handleOpenCreate}
          className="shadow-sm font-semibold self-start sm:self-auto"
        >
          <Plus className="h-4 w-4 mr-1.5" />
          Créer un département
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
            placeholder="Rechercher par nom ou code (ex: RH, FIN)..."
            className="w-full h-9 pl-8 pr-3 text-xs rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 focus:outline-none focus:ring-2 focus:ring-primary-500/20 text-slate-900 dark:text-white"
          />
        </div>
      </Card>

      {/* ── Departments Cards Grid ── */}
      {filteredDepts.length === 0 ? (
        <EmptyState
          icon={Building2}
          title="Aucun département"
          description={
            searchQuery
              ? 'Aucun département ne correspond à votre recherche.'
              : "Créez le premier département pour organiser vos équipes."
          }
          action={
            !searchQuery && (
              <Button variant="primary" size="sm" onClick={handleOpenCreate}>
                <Plus className="h-4 w-4 mr-1.5" />
                Créer un département
              </Button>
            )
          }
        />
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDepts.map((dept) => (
          <Card
            key={dept.id}
            className="p-6 flex flex-col justify-between hover:shadow-soft-lg transition-all border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900"
          >
            <div>
              {/* Header: Code & Action */}
              <div className="flex items-start justify-between gap-2 mb-4">
                <div className="flex items-center gap-3">
                  <div className="h-12 w-12 rounded-2xl bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center font-heading font-black text-sm shadow-sm">
                    {dept.code}
                  </div>
                  <div>
                    <h3 className="font-heading font-bold text-base text-slate-900 dark:text-white">
                      {dept.name}
                    </h3>
                    <span className="text-[11px] text-slate-400">
                      ID Système : #{dept.id}
                    </span>
                  </div>
                </div>

                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => handleOpenEdit(dept)}
                  className="h-8 w-8 p-0"
                >
                  <Edit2 className="h-4 w-4" />
                </Button>
              </div>

              {/* Administrator Info */}
              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-100 dark:border-slate-800/80 mb-4 text-xs">
                <span className="text-[10px] uppercase font-bold text-slate-400 block mb-0.5">
                  Administrateur référent
                </span>
                <span className="font-semibold text-slate-900 dark:text-white block">
                  {dept.admin_name}
                </span>
                {dept.admin_email && (
                  <span className="text-[11px] text-slate-400 block truncate">
                    {dept.admin_email}
                  </span>
                )}
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-3 gap-2 text-center pt-2">
                <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Users className="h-4 w-4 mx-auto text-primary-500 mb-1" />
                  <span className="font-bold text-slate-900 dark:text-white text-xs block">
                    {dept.users_count || 0}
                  </span>
                  <span className="text-[10px] text-slate-400">Employés</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <Files className="h-4 w-4 mx-auto text-emerald-500 mb-1" />
                  <span className="font-bold text-slate-900 dark:text-white text-xs block">
                    {dept.documents_count || 0}
                  </span>
                  <span className="text-[10px] text-slate-400">Documents</span>
                </div>

                <div className="p-2 rounded-xl bg-slate-50/60 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800">
                  <HardDrive className="h-4 w-4 mx-auto text-indigo-500 mb-1" />
                  <span className="font-bold text-slate-900 dark:text-white text-xs block">
                    {((dept.documents_count || 0) * 1.8).toFixed(1)} Mo
                  </span>
                  <span className="text-[10px] text-slate-400">Stockage</span>
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 dark:border-slate-800/80 mt-5 flex items-center justify-between text-[11px] text-slate-400">
              <span>Isolation stricte activée</span>
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
            </div>
          </Card>
        ))}
      </div>
      )}

      {/* ── Create / Edit Modal (Card au centre avec scrollview) ── */}
      <Modal
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        title={editingDept ? `Modifier ${editingDept.name}` : 'Nouveau département'}
        size="md"
      >
        <form onSubmit={handleSubmit(onSubmitForm)} className="space-y-4 pt-2">
          <div className="space-y-1">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Nom complet du département *
            </label>
            <input
              type="text"
              placeholder="ex: Ressources Humaines, Logistique..."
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
              Code abrégé (2 à 6 lettres) *
            </label>
            <input
              type="text"
              placeholder="ex: RH, FIN, TECH"
              {...register('code')}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2 text-xs sm:text-sm text-slate-900 dark:text-white uppercase focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
            {errors.code && (
              <p className="text-xs text-danger-600 dark:text-danger-400">
                {errors.code.message}
              </p>
            )}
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
              {editingDept ? 'Enregistrer' : 'Créer le département'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
