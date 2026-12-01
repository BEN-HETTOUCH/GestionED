import { useState, useCallback, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDropzone } from 'react-dropzone'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  UploadCloud,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  Shield,
  FileCheck2,
  Trash2,
  Lock,
} from 'lucide-react'
import { toast } from 'sonner'
import Modal from '@/components/ui/Modal'
import Button from '@/components/ui/Button'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import { documentsApi } from '@/api/documents'
import { useQueryClient } from '@tanstack/react-query'

const uploadSchema = z.object({
  title: z.string().min(2, 'Le titre doit contenir au moins 2 caractères'),
  type: z.string().min(1, 'Le type de fichier est requis'),
  folder_id: z.string().min(1, 'Veuillez sélectionner un dossier'),
  confidentiality: z.enum(['Public', 'Interne', 'Confidentiel', 'Secret']),
  reference: z.string().optional(),
  tags: z.string().optional(),
  description: z.string().optional(),
})

export default function UploadDrawer({
  isOpen,
  onClose,
  folders = [],
  defaultFolderId = null,
}) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const [files, setFiles] = useState([])
  const [uploadProgress, setUploadProgress] = useState({})
  const [isSuccess, setIsSuccess] = useState(false)
  const [isUploading, setIsUploading] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(uploadSchema),
    defaultValues: {
      title: '',
      type: 'pdf',
      folder_id: defaultFolderId ? String(defaultFolderId) : '',
      confidentiality: 'Interne',
      reference: `DOC-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      tags: '',
      description: '',
    },
  })

  // Sync folder when defaultFolderId changes
  useEffect(() => {
    if (defaultFolderId) {
      setValue('folder_id', String(defaultFolderId))
    }
  }, [defaultFolderId, setValue])

  // Dropzone handler
  const onDrop = useCallback((acceptedFiles) => {
    if (acceptedFiles.length > 0) {
      const file = acceptedFiles[0]
      const ext = file.name.split('.').pop().toLowerCase()
      setValue('title', file.name.replace(/\.[^/.]+$/, ''))
      if (['pdf', 'xlsx', 'docx', 'pptx', 'jpg', 'png', 'txt'].includes(ext)) {
        setValue('type', ext === 'png' ? 'jpg' : ext)
      }
      setFiles(acceptedFiles)
      // Reset progress
      const initialProgress = {}
      acceptedFiles.forEach((f) => {
        initialProgress[f.name] = 0
      })
      setUploadProgress(initialProgress)
    }
  }, [setValue])

  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    maxSize: 25 * 1024 * 1024, // 25 MB
    accept: {
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': ['.xlsx'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/vnd.openxmlformats-officedocument.presentationml.presentation': ['.pptx'],
      'image/jpeg': ['.jpg', '.jpeg'],
      'image/png': ['.png'],
      'text/plain': ['.txt'],
    },
  })

  // Role-based wording for validation rule
  const getValidationBannerText = () => {
    if (user?.role === ROLES.EMPLOYE) {
      return {
        title: 'Validation requise par l\'administrateur départemental',
        text: 'Votre document sera téléversé avec le statut "En attente". Il sera examiné par l\'administrateur de votre département avant publication officielle.',
        badge: 'Validation N+1',
        color: 'bg-warning-50 dark:bg-warning-950/40 border-warning-200 dark:border-warning-800 text-warning-800 dark:text-warning-300',
      }
    }
    if (user?.role === ROLES.ADMIN_DEPT) {
      return {
        title: 'Validation requise par le Super Administrateur',
        text: 'En tant qu\'administrateur de département, votre soumission sera validée par le Super Administrateur avant mise à disposition globale.',
        badge: 'Validation Direction',
        color: 'bg-primary-50 dark:bg-primary-950/40 border-primary-200 dark:border-primary-800 text-primary-800 dark:text-primary-300',
      }
    }
    return {
      title: 'Publication directe (Super Administrateur)',
      text: 'Vos documents sont automatiquement validés et publiés dans le système avec statut officiel immédiat.',
      badge: 'Publication Directe',
      color: 'bg-accent-50 dark:bg-accent-950/40 border-accent-200 dark:border-accent-800 text-accent-800 dark:text-accent-300',
    }
  }

  const banner = getValidationBannerText()

  const handleRemoveFile = (fileName) => {
    setFiles((prev) => prev.filter((f) => f.name !== fileName))
  }

  // Simulated progress upload & API submission
  const onSubmit = async (data) => {
    if (!files.length) {
      toast.error('Veuillez sélectionner un fichier à téléverser.')
      return
    }

    setIsUploading(true)

    // Simulate animated upload progress
    const fileList = files.length > 0 ? files : [{ name: `${data.title}.${data.type}`, size: 250000 }]
    for (let p = 10; p <= 100; p += 30) {
      await new Promise((r) => setTimeout(r, 120))
      const updated = {}
      fileList.forEach((f) => {
        updated[f.name] = Math.min(100, p)
      })
      setUploadProgress(updated)
    }

    try {
      const tagArray = data.tags
        ? data.tags.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean)
        : []

      const uploadData = new FormData()
      uploadData.append('title', data.title)
      uploadData.append('folder_id', data.folder_id)
      uploadData.append('type', data.type)
      uploadData.append('confidentiality', data.confidentiality)
      uploadData.append('tags', JSON.stringify(tagArray))
      uploadData.append('description', data.description || '')
      uploadData.append('file', files[0])

      const res = await documentsApi.create(uploadData)

      setIsSuccess(true)
      toast.success(res.message || 'Document téléversé avec succès !')
      queryClient.invalidateQueries({ queryKey: ['documents'] })
      queryClient.invalidateQueries({ queryKey: ['folders'] })

      // Auto close after success animation
      setTimeout(() => {
        setIsSuccess(false)
        setIsUploading(false)
        setFiles([])
        reset()
        onClose()
      }, 1400)
    } catch (err) {
      setIsUploading(false)
      toast.error(err?.message || 'Erreur lors du téléversement du document.')
    }
  }

  const handleClose = () => {
    if (!isUploading) {
      setFiles([])
      setIsSuccess(false)
      reset()
      onClose()
    }
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Nouveau document"
      size="half"
    >
      <div className="space-y-5">
        {/* Success Screen Overlay */}
        <AnimatePresence>
          {isSuccess && (
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              className="py-12 flex flex-col items-center justify-center text-center"
            >
              <div className="h-16 w-16 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4 ring-8 ring-emerald-50 dark:ring-emerald-900/30">
                <CheckCircle2 className="h-10 w-10 animate-bounce" />
              </div>
              <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white">
                Téléversement réussi !
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Le document a été enregistré et placé dans le circuit de validation.
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {!isSuccess && (
          <>
            {/* Info Banner on Validation Status according to Role */}
            <div className={`p-3.5 rounded-xl border flex items-start gap-3 ${banner.color}`}>
              <Shield className="h-5 w-5 shrink-0 mt-0.5" />
              <div className="text-xs">
                <div className="flex items-center gap-2 font-bold mb-0.5">
                  <span>{banner.title}</span>
                  <span className="px-1.5 py-0.2 rounded text-[10px] bg-white/60 dark:bg-black/30 font-semibold">
                    {banner.badge}
                  </span>
                </div>
                <p className="opacity-90 leading-relaxed">{banner.text}</p>
              </div>
            </div>

            {/* Dropzone Area */}
            <div
              {...getRootProps()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                isDragActive
                  ? 'border-primary-500 bg-primary-50/40 dark:bg-primary-950/30 scale-[0.99]'
                  : 'border-slate-300 dark:border-slate-800 hover:border-primary-400 hover:bg-slate-50/50 dark:hover:bg-slate-900/40'
              }`}
            >
              <input {...getInputProps()} />
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 mb-3 shadow-sm">
                <UploadCloud className="h-6 w-6" />
              </div>
              <p className="font-heading font-semibold text-xs sm:text-sm text-slate-900 dark:text-white">
                Glissez-déposez vos fichiers ici, ou <span className="text-primary-600 dark:text-primary-400 underline">parcourez</span>
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Formats acceptés : PDF, Word, Excel, PowerPoint, JPEG, PNG (max 25 Mo)
              </p>
            </div>

            {/* File Rejections Warning */}
            {fileRejections.length > 0 && (
              <div className="p-3 rounded-xl bg-danger-50 dark:bg-danger-950/40 border border-danger-200 dark:border-danger-800 text-danger-700 dark:text-danger-300 text-xs flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>Certains fichiers dépassent la taille limite ou le format n'est pas autorisé.</span>
              </div>
            )}

            {/* Uploaded File List with Progress Bars */}
            {files.length > 0 && (
              <div className="space-y-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
                  Fichier(s) prêt(s) au téléversement
                </span>
                {files.map((file) => {
                  const progress = uploadProgress[file.name] || 0
                  return (
                    <div
                      key={file.name}
                      className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-xs"
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <div className="flex items-center gap-2 truncate">
                          <FileText className="h-4 w-4 text-primary-500 shrink-0" />
                          <span className="font-semibold text-slate-900 dark:text-white truncate">
                            {file.name}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            ({(file.size / (1024 * 1024)).toFixed(2)} Mo)
                          </span>
                        </div>
                        {!isUploading && (
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(file.name)}
                            className="text-slate-400 hover:text-danger-600 p-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>

                      {/* Animated Progress Bar */}
                      {isUploading && (
                        <div className="w-full bg-slate-200 dark:bg-slate-800 h-1.5 rounded-full overflow-hidden mt-2">
                          <motion.div
                            className="bg-primary-500 h-full rounded-full"
                            initial={{ width: 0 }}
                            animate={{ width: `${progress}%` }}
                            transition={{ duration: 0.1 }}
                          />
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}

            {/* Metadata Form */}
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 pt-2">
              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Titre du document *
                </label>
                <input
                  type="text"
                  placeholder="ex: Contrat de prestation 2026"
                  {...register('title')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
                {errors.title && (
                  <p className="text-xs text-danger-600 dark:text-danger-400">
                    {errors.title.message}
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Dossier de classement *
                  </label>
                  <select
                    {...register('folder_id')}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  >
                    <option value="">
                      {folders.length ? 'Sélectionner un dossier...' : 'Aucun dossier disponible'}
                    </option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.department_name})
                      </option>
                    ))}
                  </select>
                  {errors.folder_id && (
                    <p className="text-xs text-danger-600 dark:text-danger-400">
                      {errors.folder_id.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Type de document
                  </label>
                  <select
                    {...register('type')}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  >
                    <option value="pdf">PDF (.pdf)</option>
                    <option value="docx">Word (.docx)</option>
                    <option value="xlsx">Excel (.xlsx)</option>
                    <option value="pptx">PowerPoint (.pptx)</option>
                    <option value="jpg">Image (.jpg)</option>
                    <option value="txt">Texte (.txt)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Niveau de confidentialité
                  </label>
                  <select
                    {...register('confidentiality')}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  >
                    <option value="Public">Public (Accessible à tous)</option>
                    <option value="Interne">Interne (Département uniquement)</option>
                    <option value="Confidentiel">Confidentiel (Restreint)</option>
                    <option value="Secret">Secret (Direction & Audit)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                    Référence interne
                  </label>
                  <input
                    type="text"
                    {...register('reference')}
                    className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Étiquettes / Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  placeholder="rh, contrat, cdi, 2026"
                  {...register('tags')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300">
                  Description / Remarques
                </label>
                <textarea
                  rows={2}
                  placeholder="Notes explicatives concernant le document..."
                  {...register('description')}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500/20 resize-none"
                />
              </div>

              <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100 dark:border-slate-800">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleClose}
                  disabled={isUploading}
                >
                  Annuler
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  loading={isUploading}
                  className="font-semibold"
                >
                  <FileCheck2 className="h-4 w-4 mr-1.5" />
                  Soumettre pour validation
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </Modal>
  )
}
