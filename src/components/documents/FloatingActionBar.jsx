import { motion, AnimatePresence } from 'framer-motion'
import {
  Download,
  FolderInput,
  Tags,
  Send,
  X,
  CheckCircle2,
} from 'lucide-react'
import Button from '@/components/ui/Button'
import { toast } from 'sonner'

export default function FloatingActionBar({
  selectedCount = 0,
  onClearSelection,
  onActionComplete,
}) {
  if (selectedCount === 0) return null

  const handleDownloadZip = () => {
    toast.success(`Téléchargement de ${selectedCount} document(s) au format ZIP initié.`)
    onClearSelection()
  }

  const handleMove = () => {
    toast.info(`Déplacement de ${selectedCount} document(s) (simulation).`)
    onClearSelection()
  }

  const handleTag = () => {
    toast.info(`Étiquetage groupé appliqué à ${selectedCount} document(s).`)
    onClearSelection()
  }

  const handleRequestValidation = () => {
    toast.success(`Demande de validation groupée envoyée pour ${selectedCount} document(s).`)
    onClearSelection()
  }

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: 30, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 30, scale: 0.95 }}
        transition={{ duration: 0.2 }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 sm:gap-3 px-4 py-2.5 rounded-2xl bg-slate-900/95 dark:bg-slate-800/95 text-white backdrop-blur-xl shadow-2xl border border-white/10"
      >
        <div className="flex items-center gap-2 pr-3 border-r border-slate-700">
          <span className="flex h-6 min-w-[24px] px-1.5 items-center justify-center rounded-full bg-primary-500 text-xs font-bold text-white">
            {selectedCount}
          </span>
          <span className="text-xs font-medium hidden sm:inline">sélectionné(s)</span>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-1.5">
          <Button
            size="sm"
            variant="ghost"
            onClick={handleDownloadZip}
            className="text-white hover:bg-white/10 text-xs"
          >
            <Download className="h-4 w-4 mr-1.5" />
            <span className="hidden sm:inline">Télécharger</span> ZIP
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleMove}
            className="text-white hover:bg-white/10 text-xs"
          >
            <FolderInput className="h-4 w-4 mr-1.5" />
            Déplacer
          </Button>

          <Button
            size="sm"
            variant="ghost"
            onClick={handleTag}
            className="text-white hover:bg-white/10 text-xs"
          >
            <Tags className="h-4 w-4 mr-1.5" />
            Étiqueter
          </Button>

          <Button
            size="sm"
            variant="primary"
            onClick={handleRequestValidation}
            className="text-xs font-semibold"
          >
            <Send className="h-3.5 w-3.5 mr-1.5" />
            Demander validation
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
  )
}
