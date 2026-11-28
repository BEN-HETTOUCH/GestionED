import { useState } from 'react'
import { motion } from 'framer-motion'
import { useNavigate, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import {
  FileText,
  FolderLock,
  ShieldCheck,
  Eye,
  EyeOff,
  LogIn,
  AlertCircle,
  FileCheck2,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import Button from '@/components/ui/Button'
import ThemeToggle from '@/components/ui/ThemeToggle'

const loginSchema = z.object({
  email: z
    .string()
    .min(1, 'L\'adresse email est requise')
    .email('Format d\'adresse email invalide'),
  password: z
    .string()
    .min(1, 'Le mot de passe est requis'),
})

// Floating items for the left visual section
const floatingIcons = [
  {
    icon: FileText,
    label: 'Documents chiffrés',
    x: '-10%',
    y: '-20%',
    duration: 6,
    delay: 0,
    size: 'h-14 w-14',
    bg: 'bg-indigo-500/20 text-indigo-300',
  },
  {
    icon: FolderLock,
    label: 'Isolation par département',
    x: '40%',
    y: '-30%',
    duration: 7.5,
    delay: 1,
    size: 'h-16 w-16',
    bg: 'bg-emerald-500/20 text-emerald-300',
  },
  {
    icon: ShieldCheck,
    label: 'Validation hiérarchique',
    x: '25%',
    y: '35%',
    duration: 6.8,
    delay: 0.5,
    size: 'h-14 w-14',
    bg: 'bg-amber-500/20 text-amber-300',
  },
  {
    icon: FileCheck2,
    label: 'Gestion de versions',
    x: '-25%',
    y: '25%',
    duration: 8.2,
    delay: 1.5,
    size: 'h-12 w-12',
    bg: 'bg-purple-500/20 text-purple-300',
  },
]

export default function Login() {
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState('')
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const from = location.state?.from?.pathname || '/'

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: 'super@ged.ma',
      password: 'password',
    },
  })

  const onSubmit = async (data) => {
    setServerError('')
    try {
      await login(data.email, data.password)
      navigate(from, { replace: true })
    } catch (err) {
      setServerError(
        err?.message || 'Identifiants incorrects ou compte inactif.'
      )
    }
  }

  const fillCredentials = (email) => {
    setValue('email', email, { shouldValidate: true })
    setValue('password', 'password', { shouldValidate: true })
    setServerError('')
  }

  return (
    <div className="min-h-screen w-full flex flex-col lg:flex-row bg-slate-50 dark:bg-slate-950 font-sans selection:bg-primary-500 selection:text-white">
      {/* ── LEFT PANE: Animated Hero Pitch ── */}
      <div className="relative w-full lg:w-1/2 min-h-[380px] lg:min-h-screen flex flex-col justify-between p-8 sm:p-12 lg:p-16 overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 text-white">
        {/* Ambient glow effects */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-primary-600/30 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-accent-500/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-indigo-900/20 via-transparent to-transparent pointer-events-none" />

        {/* Top Logo */}
        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-tr from-primary-600 to-indigo-400 text-white shadow-lg shadow-indigo-500/30 border border-white/10">
            <FileText className="h-6 w-6" />
          </div>
          <div>
            <span className="font-heading text-2xl font-black tracking-tight text-white">
              GED
            </span>
            <span className="ml-2 text-xs font-semibold px-2 py-0.5 rounded-full bg-white/10 text-indigo-200 border border-white/10">
              Entreprise v2.0
            </span>
          </div>
        </div>

        {/* Center Animated Visuals */}
        <div className="relative z-10 my-auto py-12 flex flex-col items-center text-center">
          {/* Floating animated badges */}
          <div className="relative w-full max-w-sm h-64 mb-8 flex items-center justify-center">
            {/* Center Core Badge */}
            <motion.div
              animate={{
                scale: [1, 1.04, 1],
                rotate: [0, 1, -1, 0],
              }}
              transition={{
                duration: 6,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="z-20 flex flex-col items-center justify-center p-6 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-2xl"
            >
              <div className="p-3.5 rounded-xl bg-gradient-to-tr from-primary-500 to-accent-500 text-white shadow-inner mb-2">
                <Sparkles className="h-7 w-7" />
              </div>
              <span className="font-heading font-bold text-sm tracking-wide text-white">
                Gouvernance Documentaire
              </span>
              <span className="text-[11px] text-slate-300">
                Sécurisée • Horodatée • Isolée
              </span>
            </motion.div>

            {/* Orbiting / Floating icons */}
            {floatingIcons.map((item, idx) => {
              const Icon = item.icon
              return (
                <motion.div
                  key={idx}
                  style={{ left: `calc(50% + ${item.x})`, top: `calc(50% + ${item.y})` }}
                  animate={{
                    y: [0, -12, 0],
                    x: [0, 6, 0],
                  }}
                  transition={{
                    duration: item.duration,
                    delay: item.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center justify-center rounded-2xl backdrop-blur-md border border-white/15 shadow-lg ${item.bg} ${item.size}`}
                >
                  <Icon className="h-7 w-7" />
                </motion.div>
              )
            })}
          </div>

          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white tracking-tight leading-tight max-w-lg">
            La gestion documentaire moderne et sans compromis
          </h2>
          <p className="mt-4 text-sm sm:text-base text-slate-300 max-w-md leading-relaxed font-normal">
            Gestion sécurisée des versions, validation hiérarchique et accès temporaires stricts par département.
          </p>
        </div>

        {/* Bottom footer quote */}
        <div className="relative z-10 pt-6 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span>Plateforme GED conforme ISO 27001</span>
          <span>© 2026 GED Inc.</span>
        </div>
      </div>

      {/* ── RIGHT PANE: Modern Login Form ── */}
      <div className="relative w-full lg:w-1/2 min-h-screen flex flex-col justify-center items-center p-6 sm:p-10 lg:p-16">
        <div className="absolute top-6 right-6">
          <ThemeToggle />
        </div>

        <motion.div
          initial={{ opacity: 0, x: 12 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-md space-y-8"
        >
          {/* Header */}
          <div>
            <h1 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
              Bienvenue sur votre espace
            </h1>
            <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
              Veuillez saisir vos identifiants pour accéder à vos documents.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
            {serverError && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                className="p-3.5 rounded-xl bg-danger-50 dark:bg-danger-950/50 border border-danger-200 dark:border-danger-800 text-danger-700 dark:text-danger-300 text-sm flex items-start gap-2.5 shadow-sm"
              >
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5 text-danger-600 dark:text-danger-400" />
                <span className="leading-snug">{serverError}</span>
              </motion.div>
            )}

            {/* Email Field */}
            <div className="space-y-1.5">
              <label
                htmlFor="email"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Adresse email professionnelle
              </label>
              <input
                id="email"
                type="email"
                autoComplete="email"
                placeholder="nom@ged.ma"
                {...register('email')}
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                  errors.email
                    ? 'border-danger-500 focus:ring-danger-500/20'
                    : 'border-slate-300 dark:border-slate-800 focus:border-primary-500 focus:ring-primary-500/20'
                }`}
              />
              {errors.email && (
                <p className="text-xs text-danger-600 dark:text-danger-400 font-medium">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-1.5">
              <label
                htmlFor="password"
                className="block text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-300"
              >
                Mot de passe
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="••••••••"
                  {...register('password')}
                  className={`w-full rounded-xl border pl-3.5 pr-11 py-2.5 text-sm bg-white dark:bg-slate-900 text-slate-900 dark:text-white placeholder-slate-400 transition-all focus:outline-none focus:ring-2 ${
                    errors.password
                      ? 'border-danger-500 focus:ring-danger-500/20'
                      : 'border-slate-300 dark:border-slate-800 focus:border-primary-500 focus:ring-primary-500/20'
                  }`}
                />
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors p-1"
                  aria-label={showPassword ? 'Masquer le mot de passe' : 'Afficher le mot de passe'}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-danger-600 dark:text-danger-400 font-medium">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="w-full justify-center shadow-lg shadow-primary-500/20 font-semibold"
              loading={isSubmitting}
            >
              <LogIn className="h-4 w-4 mr-2" />
              Se connecter
            </Button>
          </form>

          {/* Quick fill demo buttons */}
          <div className="pt-6 border-t border-slate-200 dark:border-slate-800">
            <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-3 text-center">
              Comptes de démonstration (1 clic)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <button
                type="button"
                onClick={() => fillCredentials('super@ged.ma')}
                className="group flex flex-col items-start p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-primary-500/50 hover:bg-primary-50/50 dark:hover:bg-primary-950/30 transition-all text-left shadow-sm"
              >
                <span className="text-xs font-semibold text-primary-600 dark:text-primary-400 group-hover:underline">
                  Super Admin
                </span>
                <span className="text-[11px] text-slate-400 truncate w-full mt-0.5">
                  super@ged.ma
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('admin.rh@ged.ma')}
                className="group flex flex-col items-start p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-accent-500/50 hover:bg-accent-50/50 dark:hover:bg-accent-950/30 transition-all text-left shadow-sm"
              >
                <span className="text-xs font-semibold text-accent-600 dark:text-accent-400 group-hover:underline">
                  Admin RH
                </span>
                <span className="text-[11px] text-slate-400 truncate w-full mt-0.5">
                  admin.rh@ged.ma
                </span>
              </button>

              <button
                type="button"
                onClick={() => fillCredentials('employe@ged.ma')}
                className="group flex flex-col items-start p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-slate-400 hover:bg-slate-100/50 dark:hover:bg-slate-800/40 transition-all text-left shadow-sm"
              >
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:underline">
                  Employé
                </span>
                <span className="text-[11px] text-slate-400 truncate w-full mt-0.5">
                  employe@ged.ma
                </span>
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
