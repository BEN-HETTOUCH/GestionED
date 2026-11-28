import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Card from '@/components/ui/Card'
import ThemeToggle from '@/components/ui/ThemeToggle'
import { LogIn, FileText, AlertCircle } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('super@ged.ma')
  const [password, setPassword] = useState('password')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(email, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err?.message || 'Identifiants invalides.')
    } finally {
      setLoading(false)
    }
  }

  const handleQuickLogin = (demoEmail) => {
    setEmail(demoEmail)
    setPassword('password')
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-slate-50 dark:bg-slate-950">
      <div className="absolute top-4 right-4">
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center h-12 w-12 rounded-2xl bg-primary-600 text-white shadow-md shadow-primary-500/20 mb-3">
            <FileText className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-bold font-heading text-slate-900 dark:text-white">
            Connexion GED
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Gestion Électronique des Documents d'Entreprise
          </p>
        </div>

        <Card className="p-6 sm:p-8 backdrop-blur shadow-soft">
          <form onSubmit={handleSubmit} className="space-y-4">
            {error && (
              <div className="p-3 rounded-lg bg-danger-50 dark:bg-danger-950/50 border border-danger-200 dark:border-danger-800 text-danger-700 dark:text-danger-300 text-sm flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Input
              label="Adresse email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nom@ged.ma"
              required
            />

            <Input
              label="Mot de passe"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />

            <Button
              type="submit"
              variant="primary"
              className="w-full justify-center mt-2"
              loading={loading}
            >
              <LogIn className="h-4 w-4 mr-2" />
              Se connecter
            </Button>
          </form>

          {/* Quick Demo Accounts */}
          <div className="mt-6 pt-6 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 text-center">
              Comptes Démo (cliquez pour tester)
            </p>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <button
                type="button"
                onClick={() => handleQuickLogin('super@ged.ma')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-primary-400 text-slate-700 dark:text-slate-300 text-center transition-colors"
              >
                <div className="font-medium text-primary-600 dark:text-primary-400">Super Admin</div>
                <div className="text-[10px] text-slate-400 truncate">super@ged.ma</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('admin.rh@ged.ma')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-accent-400 text-slate-700 dark:text-slate-300 text-center transition-colors"
              >
                <div className="font-medium text-accent-600 dark:text-accent-400">Admin RH</div>
                <div className="text-[10px] text-slate-400 truncate">admin.rh@ged.ma</div>
              </button>
              <button
                type="button"
                onClick={() => handleQuickLogin('employe@ged.ma')}
                className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-slate-400 text-slate-700 dark:text-slate-300 text-center transition-colors"
              >
                <div className="font-medium text-slate-600 dark:text-slate-400">Employé</div>
                <div className="text-[10px] text-slate-400 truncate">employe@ged.ma</div>
              </button>
            </div>
          </div>
        </Card>
      </motion.div>
    </div>
  )
}
