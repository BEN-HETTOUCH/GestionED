import { useState, useMemo, useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  KeyRound,
  User,
  FileText,
  Calendar,
  Clock,
  Search,
  CheckCircle2,
  AlertCircle,
  FolderLock,
  Layers,
} from 'lucide-react'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import Avatar from '@/components/ui/Avatar'
import { useAuth } from '@/hooks/useAuth'

const grantSchema = z.object({
  user_id: z.string().min(1, 'Veuillez sélectionner un collaborateur'),
  document_id: z.string().min(1, 'Veuillez sélectionner un document'),
  permission: z.enum(['view', 'edit', 'delete']),
  expires_at: z.string().min(1, 'La date d\'expiration est obligatoire'),
  reason: z.string().optional(),
})

// Quick preset helpers
function getPresetDate(days) {
  const date = new Date(Date.now() + days * 86400e3)
  return date.toISOString().slice(0, 16) // format for datetime-local
}

export default function GrantAccessModal({
  isOpen,
  onClose,
  onSubmitGrant,
  employees = [],
  documents = [],
  preselectedDocId = null,
  isLoading = false,
}) {
  const { user } = useAuth()
  const [employeeSearch, setEmployeeSearch] = useState('')
  const [docSearch, setDocSearch] = useState('')
  const [selectedPreset, setSelectedPreset] = useState('7j')

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(grantSchema),
    defaultValues: {
      user_id: '',
      document_id: preselectedDocId ? String(preselectedDocId) : '',
      permission: 'view',
      expires_at: getPresetDate(7),
      reason: '',
    },
  })

  const watchedUserId = watch('user_id')
  const watchedDocId = watch('document_id')
  const watchedExpiresAt = watch('expires_at')

  useEffect(() => {
    if (preselectedDocId) {
      setValue('document_id', String(preselectedDocId))
    }
  }, [preselectedDocId, setValue])

  // Presets definition
  const presets = [
    { id: '1j', label: '1 jour', days: 1 },
    { id: '7j', label: '7 jours', days: 7 },
    { id: '30j', label: '30 jours', days: 30 },
    { id: 'custom', label: 'Personnalisé', days: null },
  ]

  const handleSelectPreset = (preset) => {
    setSelectedPreset(preset.id)
    if (preset.days !== null) {
      setValue('expires_at', getPresetDate(preset.days))
    }
  }

  // Filtered employees (respecting department isolation done on backend / passed in props)
  const filteredEmployees = useMemo(() => {
    if (!employeeSearch.trim()) return employees
    const q = employeeSearch.toLowerCase()
    return employees.filter(
      (e) =>
        e.name.toLowerCase().includes(q) || e.email.toLowerCase().includes(q)
    )
  }, [employees, employeeSearch])

  // Filtered documents
  const filteredDocuments = useMemo(() => {
    if (!docSearch.trim()) return documents
    const q = docSearch.toLowerCase()
    return documents.filter((d) => d.title.toLowerCase().includes(q))
  }, [documents, docSearch])

  const selectedEmployee = employees.find((e) => String(e.id) === String(watchedUserId))
  const selectedDocument = documents.find((d) => String(d.id) === String(watchedDocId))

  const handleFormSubmit = (data) => {
    onSubmitGrant({
      user_id: parseInt(data.user_id, 10),
      document_id: parseInt(data.document_id, 10),
      permission: data.permission,
      expires_at: new Date(data.expires_at).toISOString(),
      reason: data.reason || '',
    })
  }

  const handleModalClose = () => {
    reset()
    onClose()
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleModalClose}
      title="Accorder un accès temporaire"
      description="L'employé bénéficiera de l'accès jusqu'à expiration de la date fixée."
      size="md"
    >
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4 pt-2">
        {/* ── 1. Select Employee with Search ── */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Collaborateur bénéficiaire *
          </label>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={employeeSearch}
              onChange={(e) => setEmployeeSearch(e.target.value)}
              placeholder="Rechercher un collaborateur du département..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white mb-1.5 focus:outline-none focus:ring-2 focus:ring-primary-500/20"
            />
          </div>

          <div className="max-h-36 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800/60 bg-white dark:bg-slate-900">
            {filteredEmployees.length === 0 ? (
              <div className="py-4 text-center text-xs text-slate-400">
                Aucun collaborateur trouvé.
              </div>
            ) : (
              filteredEmployees.map((emp) => {
                const isSelected = String(emp.id) === String(watchedUserId)
                return (
                  <button
                    key={emp.id}
                    type="button"
                    onClick={() => setValue('user_id', String(emp.id), { shouldValidate: true })}
                    className={`w-full p-2.5 flex items-center justify-between text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-semibold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/40 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2 truncate">
                      <Avatar name={emp.name} size="xs" />
                      <div className="truncate">
                        <span className="block truncate font-medium">{emp.name}</span>
                        <span className="block text-[10px] text-slate-400 truncate">{emp.email}</span>
                      </div>
                    </div>
                    {isSelected && <CheckCircle2 className="h-4 w-4 text-primary-500 shrink-0" />}
                  </button>
                )
              })
            )}
          </div>
          {errors.user_id && (
            <p className="text-xs text-danger-600 dark:text-danger-400 font-medium">
              {errors.user_id.message}
            </p>
          )}
        </div>

        {/* ── 2. Select Document ── */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Document concerné *
          </label>
          <select
            {...register('document_id')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          >
            <option value="">Sélectionner un document...</option>
            {documents.map((doc) => (
              <option key={doc.id} value={doc.id}>
                {doc.title} ({doc.folder_name})
              </option>
            ))}
          </select>
          {errors.document_id && (
            <p className="text-xs text-danger-600 dark:text-danger-400 font-medium">
              {errors.document_id.message}
            </p>
          )}
        </div>

        {/* ── 3. Permission Level ── */}
        <div className="space-y-1.5">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Droit octroyé
          </label>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'view', label: 'Lecture seule', desc: 'Consultation' },
              { id: 'edit', label: 'Modification', desc: 'Nouvelle version' },
              { id: 'delete', label: 'Suppression', desc: 'Archivage' },
            ].map((p) => {
              const isSelected = watch('permission') === p.id
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setValue('permission', p.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all ${
                    isSelected
                      ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-bold shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-400 hover:border-slate-300'
                  }`}
                >
                  <span className="block text-xs font-bold leading-tight">{p.label}</span>
                  <span className="block text-[10px] text-slate-400 mt-0.5">{p.desc}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* ── 4. Expiry Presets & Date Picker ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
              Durée de validité *
            </label>
            <span className="text-[11px] text-slate-400 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              Règle d'expiration stricte
            </span>
          </div>

          {/* Quick presets */}
          <div className="grid grid-cols-4 gap-1.5">
            {presets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset)}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors ${
                  selectedPreset === preset.id
                    ? 'bg-primary-600 text-white shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Date Time Input */}
          <input
            type="datetime-local"
            {...register('expires_at')}
            onChange={(e) => {
              setSelectedPreset('custom')
              setValue('expires_at', e.target.value)
            }}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
          {errors.expires_at && (
            <p className="text-xs text-danger-600 dark:text-danger-400 font-medium">
              {errors.expires_at.message}
            </p>
          )}
        </div>

        {/* ── 5. Optional Reason ── */}
        <div className="space-y-1">
          <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Motif / Justification (optionnel)
          </label>
          <input
            type="text"
            placeholder="ex: Mission temporaire Q4, remplacement..."
            {...register('reason')}
            className="w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-2 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
          />
        </div>

        {/* Modal Footer */}
        <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={handleModalClose}>
            Annuler
          </Button>
          <Button type="submit" variant="primary" loading={isLoading}>
            <KeyRound className="h-4 w-4 mr-1.5" />
            Accorder l'accès
          </Button>
        </div>
      </form>
    </Modal>
  )
}
