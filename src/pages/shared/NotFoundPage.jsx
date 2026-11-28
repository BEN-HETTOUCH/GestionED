import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { FileQuestion, ArrowLeft, Home } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function NotFoundPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-md w-full text-center"
      >
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary-50 dark:bg-primary-950/50 border border-primary-200/50 dark:border-primary-800/40 text-primary-600 dark:text-primary-400 shadow-sm">
          <FileQuestion className="h-8 w-8" />
        </div>

        <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-primary-700 dark:text-primary-400 bg-primary-100 dark:bg-primary-900/60 rounded-full mb-3">
          Erreur 404
        </span>

        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 dark:text-white mb-2">
          Page introuvable
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
          La page que vous recherchez semble introuvable ou a été déplacée.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => navigate(-1)}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Retourner en arrière
          </Button>

          <Link to="/" className="w-full sm:w-auto">
            <Button variant="primary" className="w-full">
              <Home className="h-4 w-4 mr-2" />
              Accueil
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
