import { motion } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react'
import Button from '@/components/ui/Button'

export default function ForbiddenPage() {
  const navigate = useNavigate()

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="max-w-md w-full text-center"
      >
        <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-danger-50 dark:bg-danger-950/50 border border-danger-200/50 dark:border-danger-800/40 text-danger-600 dark:text-danger-400 shadow-sm">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wider text-danger-700 dark:text-danger-400 bg-danger-100 dark:bg-danger-900/60 rounded-full mb-3">
          Erreur 403
        </span>

        <h1 className="text-2xl sm:text-3xl font-bold font-heading text-slate-900 dark:text-white mb-2">
          Accès refusé
        </h1>

        <p className="text-sm text-slate-600 dark:text-slate-400 mb-8 leading-relaxed">
          Vous n'avez pas les autorisations nécessaires pour accéder à cette ressource. Veuillez contacter votre administrateur si vous pensez qu'il s'agit d'une erreur.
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
              Tableau de bord
            </Button>
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
