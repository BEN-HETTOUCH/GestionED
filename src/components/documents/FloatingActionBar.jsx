import { useState, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Download,
  FolderInput,
  Trash2,
  Printer,
  X,
  Loader2,
  Check,
  Folder,
  Building2,
  ArrowRight,
  ChevronLeft,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import Modal from '@/components/ui/Modal'
import { toast } from 'sonner'
import { documentsApi } from '@/api/documents'

export default function FloatingActionBar({
  selectedCount = 0,
  selectedDocuments = [],
  folders = [],
  onClearSelection,
  onActionComplete,
}) {
  const [loading, setLoading] = useState(false)
  const [showMoveModal, setShowMoveModal] = useState(false)
  const [selectedDeptId, setSelectedDeptId] = useState(null)
  const [selectedFolderId, setSelectedFolderId] = useState('')
  const [moving, setMoving] = useState(false)

  // Organiser les dossiers par département
  const departmentsGroup = useMemo(() => {
    const map = {}
    folders.forEach((f) => {
      const deptId = f.department_id || 'general'
      const deptName = f.department_name || `Département #${deptId}`
      if (!map[deptId]) {
        map[deptId] = {
          id: deptId,
          name: deptName,
          code: f.department_code || '',
          folders: [],
        }
      }
      map[deptId].folders.push(f)
    })
    return Object.values(map)
  }, [folders])

  const currentDept = useMemo(() => {
    return departmentsGroup.find((d) => d.id === selectedDeptId) || null
  }, [departmentsGroup, selectedDeptId])

  if (selectedCount === 0) return null

  // 1. TÉLÉCHARGEMENT RÉEL (Génère et télécharge les fichiers sélectionnés)
  const handleDownload = async () => {
    try {
      if (!selectedDocuments.length) {
        toast.error('Aucun document sélectionné pour le téléchargement.')
        return
      }
      for (const [index, doc] of selectedDocuments.entries()) {
        const file = await documentsApi.download(doc.id)
        const url = URL.createObjectURL(file)
        const link = document.createElement('a')
        link.href = url
        link.download = doc.latest_version?.file_name || `${doc.title}.${doc.type || 'bin'}`
        document.body.appendChild(link)
        link.click()
        link.remove()
        window.setTimeout(() => URL.revokeObjectURL(url), 1000)
        if (index < selectedDocuments.length - 1) {
          await new Promise((resolve) => window.setTimeout(resolve, 250))
        }
      }
      toast.success(`Téléchargement de ${selectedDocuments.length} fichier(s) lancé.`)
    } catch (error) {
      toast.error(error?.message || 'Erreur lors du téléchargement.')
    }
  }

  const handlePrint = async () => {
    if (!selectedDocuments.length) {
      toast.error('Aucun document sélectionné pour l’impression.')
      return
    }
    try {
      for (const doc of selectedDocuments) {
        const file = await documentsApi.download(doc.id)
        const url = URL.createObjectURL(file)
        const printWindow = window.open(url, '_blank')
        if (!printWindow) {
          URL.revokeObjectURL(url)
          toast.error("Autorisez les fenêtres contextuelles pour imprimer les documents.")
          return
        }
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
      }
      toast.success('Les documents sont ouverts pour impression depuis votre navigateur.')
    } catch (error) {
      toast.error(error?.message || 'Impossible de préparer les documents à imprimer.')
    }
  }

  // 3. DÉPLACER VERS UN DOSSIER (2 étapes : Département -> Dossier)
  const handleOpenMove = () => {
    setSelectedDeptId(null)
    setSelectedFolderId('')
    setShowMoveModal(true)
  }

  const handleConfirmMove = async () => {
    if (!selectedFolderId) {
      toast.error('Veuillez sélectionner un dossier de destination.')
      return
    }

    setMoving(true)
    try {
      const targetFolderId = parseInt(selectedFolderId, 10)
      for (const doc of selectedDocuments) {
        await documentsApi.update(doc.id, { folder_id: targetFolderId })
      }
      toast.success(`${selectedCount} document(s) déplacé(s) avec succès !`)
      setShowMoveModal(false)
      setSelectedDeptId(null)
      setSelectedFolderId('')
      if (onActionComplete) onActionComplete()
      onClearSelection()
    } catch {
      toast.error('Erreur lors du déplacement des documents.')
    } finally {
      setMoving(false)
    }
  }

  // 4. SUPPRESSION RÉELLE (Met directement en corbeille)
  const handleDelete = async () => {
    if (!window.confirm(`Voulez-vous vraiment placer ces ${selectedCount} document(s) dans la corbeille ?`)) {
      return
    }

    setLoading(true)
    try {
      if (selectedDocuments && selectedDocuments.length > 0) {
        for (const doc of selectedDocuments) {
          await documentsApi.delete(doc.id)
        }
      }
      toast.success(`${selectedCount} document(s) déplacé(s) vers la corbeille.`)
      if (onActionComplete) onActionComplete()
      onClearSelection()
    } catch {
      toast.error('Erreur lors de la suppression.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <AnimatePresence>
        <motion.div
          initial={{ opacity: 0, y: 30, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 30, scale: 0.95 }}
          transition={{ duration: 0.2 }}
          className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 sm:gap-3 px-4 py-2.5 rounded-2xl bg-[#0d1222]/95 dark:bg-[#0c1222]/95 text-white backdrop-blur-xl shadow-2xl border border-white/10"
        >
          {/* Badge Compteur */}
          <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
            <span className="flex h-6 min-w-[24px] px-1.5 items-center justify-center rounded-full bg-[#5252e0] text-xs font-bold text-white shadow-xs">
              {selectedCount}
            </span>
            <span className="text-xs font-medium hidden sm:inline text-slate-300">sélectionné(s)</span>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-1 sm:gap-2">
            {/* Télécharger (Réel) */}
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDownload}
              className="text-white hover:bg-white/10 text-xs px-2.5"
              title="Télécharger les documents sélectionnés"
            >
              <Download className="h-4 w-4 mr-1.5 text-emerald-400" />
              <span>Télécharger</span>
            </Button>

            {/* Imprimer (Réel) */}
            <Button
              size="sm"
              variant="ghost"
              onClick={handlePrint}
              className="text-white hover:bg-white/10 text-xs px-2.5"
              title="Imprimer les documents"
            >
              <Printer className="h-4 w-4 mr-1.5 text-sky-400" />
              <span>Imprimer</span>
            </Button>

            {/* Déplacer (Fonctionnel avec sélection département -> dossier) */}
            <Button
              size="sm"
              variant="ghost"
              onClick={handleOpenMove}
              className="text-white hover:bg-white/10 text-xs px-2.5"
              title="Déplacer vers un dossier"
            >
              <FolderInput className="h-4 w-4 mr-1.5 text-indigo-300" />
              <span>Déplacer</span>
            </Button>

            {/* Supprimer (Réel vers corbeille) */}
            <Button
              size="sm"
              variant="ghost"
              onClick={handleDelete}
              disabled={loading}
              className="text-rose-400 hover:bg-rose-500/20 hover:text-rose-300 text-xs px-2.5"
              title="Mettre à la corbeille"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
              ) : (
                <Trash2 className="h-4 w-4 mr-1.5" />
              )}
              <span>Supprimer</span>
            </Button>
          </div>

          {/* Close / Deselect */}
          <button
            type="button"
            onClick={onClearSelection}
            className="ml-2 p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Désélectionner tout"
          >
            <X className="h-4 w-4" />
          </button>
        </motion.div>
      </AnimatePresence>

      {/* Modal de déplacement vers un département puis dossier */}
      <Modal
        isOpen={showMoveModal}
        onClose={() => setShowMoveModal(false)}
        title={
          selectedDeptId
            ? `Déplacer vers ${currentDept?.name || 'le département'}`
            : `Déplacer ${selectedCount} document(s)`
        }
        size="md"
      >
        <div className="space-y-4">
          {/* Étape 1 : Choisir le département */}
          {!selectedDeptId ? (
            <>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                1. Sélectionnez d'abord le <strong>département</strong> de destination :
              </p>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {departmentsGroup.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    onClick={() => {
                      setSelectedDeptId(dept.id)
                      setSelectedFolderId(dept.folders[0]?.id || '')
                    }}
                    className="w-full flex items-center justify-between p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-primary-400 dark:hover:border-primary-600 hover:bg-primary-50/40 dark:hover:bg-primary-950/20 transition-all text-left group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-xs group-hover:scale-105 transition-transform">
                        <Building2 className="h-4 w-4" />
                      </div>
                      <div>
                        <span className="block font-semibold text-sm text-slate-900 dark:text-white">
                          {dept.name}
                        </span>
                        <span className="text-xs text-slate-400 dark:text-slate-500">
                          {dept.folders.length} dossier(s) disponible(s)
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400 group-hover:text-primary-600 group-hover:translate-x-1 transition-all" />
                  </button>
                ))}
              </div>
            </>
          ) : (
            /* Étape 2 : Choisir le dossier dans le département */
            <>
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDeptId(null)
                    setSelectedFolderId('')
                  }}
                  className="flex items-center gap-1.5 text-xs text-primary-600 dark:text-primary-400 hover:underline font-medium"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Changer de département
                </button>
                <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium">
                  {currentDept?.name}
                </span>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                2. Choisissez le <strong>dossier</strong> dans lequel déplacer les documents :
              </p>

              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {currentDept?.folders.length === 0 ? (
                  <p className="text-xs text-slate-400 p-4 text-center">Aucun dossier dans ce département.</p>
                ) : (
                  currentDept?.folders.map((folder) => {
                    const isSelected = String(selectedFolderId) === String(folder.id)
                    return (
                      <button
                        key={folder.id}
                        type="button"
                        onClick={() => setSelectedFolderId(folder.id)}
                        className={`w-full flex items-center justify-between p-3 rounded-xl border text-left text-sm transition-all ${
                          isSelected
                            ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-semibold shadow-xs'
                            : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <Folder className={`h-4 w-4 ${isSelected ? 'text-primary-600 dark:text-primary-400' : 'text-slate-400'}`} />
                          <span className="font-medium text-xs sm:text-sm">{folder.name}</span>
                        </div>
                        {isSelected && <Check className="h-4 w-4 text-primary-600 dark:text-primary-400" />}
                      </button>
                    )
                  })
                )}
              </div>
            </>
          )}

          {/* Actions Footer */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowMoveModal(false)}
              disabled={moving}
            >
              Annuler
            </Button>
            {selectedDeptId && (
              <Button
                variant="primary"
                size="sm"
                onClick={handleConfirmMove}
                disabled={moving || !selectedFolderId}
                className="bg-primary-600 hover:bg-primary-700 text-white"
              >
                {moving ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-1.5" />
                ) : (
                  <FolderInput className="h-4 w-4 mr-1.5" />
                )}
                <span>Confirmer le déplacement</span>
              </Button>
            )}
          </div>
        </div>
      </Modal>
    </>
  )
}
