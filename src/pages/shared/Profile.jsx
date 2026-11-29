import { useState, useMemo } from 'react'
import { motion } from 'framer-motion'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  User,
  Shield,
  KeyRound,
  Laptop,
  Smartphone,
  Globe,
  Lock,
  Mail,
  Building2,
  Check,
  AlertCircle,
  LogOut,
  Sliders,
  Moon,
  Sun,
  Eye,
  EyeOff,
  RefreshCw,
  Clock,
  ShieldAlert,
} from 'lucide-react'
import { profileApi } from '@/api/profile'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { ROLE_LABELS } from '@/constants/roles'
import PageHeader from '@/components/ui/PageHeader'
import Tabs from '@/components/ui/Tabs'
import Card from '@/components/ui/Card'
import Button from '@/components/ui/Button'
import Input from '@/components/ui/Input'
import Avatar from '@/components/ui/Avatar'
import Badge from '@/components/ui/Badge'
import ConfirmModal from '@/components/ui/ConfirmModal'
import Skeleton from '@/components/ui/Skeleton'
import { toast } from 'sonner'

// Zod schemas
const profileInfoSchema = z.object({
  name: z.string().min(2, 'Le nom doit comporter au moins 2 caractères.'),
  email: z.string().email('Adresse email invalide.'),
})

const passwordSchema = z
  .object({
    current_password: z.string().min(1, 'Mot de passe actuel obligatoire.'),
    new_password: z
      .string()
      .min(8, 'Le mot de passe doit comporter au moins 8 caractères.')
      .regex(/[A-Z]/, 'Au moins une lettre majuscule.')
      .regex(/[0-9]/, 'Au moins un chiffre.')
      .regex(/[^A-Za-z0-9]/, 'Au moins un caractère spécial.'),
    confirm_password: z.string().min(1, 'Veuillez confirmer le mot de passe.'),
  })
  .refine((data) => data.new_password === data.confirm_password, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirm_password'],
  })

export default function Profile() {
  const { user } = useAuth()
  const { dark, toggle: toggleTheme } = useTheme()
  const queryClient = useQueryClient()

  // Selected language state (placeholder FR/AR/EN)
  const [language, setLanguage] = useState('fr')
  const [showCurrentPw, setShowCurrentPw] = useState(false)
  const [showNewPw, setShowNewPw] = useState(false)
  const [revokingSessionId, setRevokingSessionId] = useState(null)
  const [showRevokeAllModal, setShowRevokeAllModal] = useState(false)

  // Sessions query
  const {
    data: sessionsRes,
    isLoading: isSessionsLoading,
    refetch: refetchSessions,
  } = useQuery({
    queryKey: ['profile', 'sessions'],
    queryFn: () => profileApi.getSessions(),
  })

  const sessions = useMemo(() => sessionsRes?.data || [], [sessionsRes])

  // Profile info mutation
  const profileMutation = useMutation({
    mutationFn: (data) => profileApi.updateInfo(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Informations mises à jour.')
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la mise à jour.')
    },
  })

  // Password mutation
  const passwordMutation = useMutation({
    mutationFn: (data) => profileApi.changePassword(data),
    onSuccess: (res) => {
      toast.success(res.message || 'Mot de passe modifié avec succès.')
      passwordForm.reset()
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la modification du mot de passe.')
    },
  })

  // Session revoke mutations
  const revokeSessionMutation = useMutation({
    mutationFn: (id) => profileApi.revokeSession(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', 'sessions'] })
      toast.success('Session déconnectée avec succès.')
      setRevokingSessionId(null)
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la déconnexion de la session.')
    },
  })

  const revokeAllMutation = useMutation({
    mutationFn: () => profileApi.revokeAllSessions(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profile', 'sessions'] })
      toast.success('Toutes les autres sessions ont été fermées.')
      setShowRevokeAllModal(false)
    },
    onError: (err) => {
      toast.error(err?.message || 'Erreur lors de la déconnexion globale.')
    },
  })

  // React Hook Form: Info
  const infoForm = useForm({
    resolver: zodResolver(profileInfoSchema),
    defaultValues: {
      name: user?.name || '',
      email: user?.email || '',
    },
  })

  // React Hook Form: Password
  const passwordForm = useForm({
    resolver: zodResolver(passwordSchema),
    defaultValues: {
      current_password: '',
      new_password: '',
      confirm_password: '',
    },
  })

  // Password strength calculation
  const newPasswordValue = passwordForm.watch('new_password') || ''
  const passwordStrength = useMemo(() => {
    if (!newPasswordValue) return { score: 0, label: 'Vide', color: 'bg-slate-200 dark:bg-slate-800' }
    let score = 0
    if (newPasswordValue.length >= 8) score += 1
    if (newPasswordValue.length >= 12) score += 1
    if (/[A-Z]/.test(newPasswordValue)) score += 1
    if (/[0-9]/.test(newPasswordValue)) score += 1
    if (/[^A-Za-z0-9]/.test(newPasswordValue)) score += 1

    if (score <= 2) return { score: 1, label: 'Faible', color: 'bg-rose-500' }
    if (score <= 4) return { score: 2, label: 'Moyen', color: 'bg-amber-500' }
    return { score: 3, label: 'Excellent', color: 'bg-emerald-500' }
  }, [newPasswordValue])

  const tabs = [
    {
      id: 'info',
      label: 'Informations personnelles',
      icon: <User className="h-4 w-4" />,
      content: (
        <Card className="p-6 max-w-2xl border-slate-200/80 dark:border-slate-800/80">
          <form onSubmit={infoForm.handleSubmit((data) => profileMutation.mutate(data))} className="space-y-6">
            {/* Header info */}
            <div className="flex items-center gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <Avatar name={user?.name} size="lg" />
              <div>
                <h3 className="font-semibold text-base text-slate-900 dark:text-white">
                  {user?.name}
                </h3>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="primary" size="sm">
                    {ROLE_LABELS[user?.role] || user?.role}
                  </Badge>
                  {user?.department_name && (
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Building2 className="h-3 w-3" />
                      {user.department_name}
                    </span>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <Input
                label="Nom complet"
                placeholder="Ex. Pierre Martin"
                {...infoForm.register('name')}
                error={infoForm.formState.errors.name?.message}
              />

              <Input
                label="Adresse email professionnelle"
                type="email"
                placeholder="Ex. pierre.martin@ged-demo.fr"
                {...infoForm.register('email')}
                error={infoForm.formState.errors.email?.message}
              />

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Département d'affectation
                </label>
                <div className="py-2.5 px-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 text-xs text-slate-500 dark:text-slate-400">
                  {user?.department_name || 'Direction Générale (Super Admin)'}
                </div>
                <p className="text-[11px] text-slate-400">
                  L'affectation départementale est gérée exclusivement par le Super Administrateur.
                </p>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-800">
              <Button type="submit" variant="primary" loading={profileMutation.isPending}>
                Enregistrer les modifications
              </Button>
            </div>
          </form>
        </Card>
      ),
    },
    {
      id: 'security',
      label: 'Sécurité & Sessions',
      icon: <Shield className="h-4 w-4" />,
      content: (
        <div className="space-y-6 max-w-3xl">
          {/* Password Card */}
          <Card className="p-6 border-slate-200/80 dark:border-slate-800/80">
            <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2 mb-1">
              <Lock className="h-4 w-4 text-primary-500" />
              Modifier le mot de passe
            </h3>
            <p className="text-xs text-slate-500 mb-6">
              Assurez-vous d'utiliser un mot de passe robuste comprenant lettres, chiffres et symboles.
            </p>

            <form
              onSubmit={passwordForm.handleSubmit((data) => passwordMutation.mutate(data))}
              className="space-y-4 max-w-xl"
            >
              {/* Current Password */}
              <div className="relative">
                <Input
                  label="Mot de passe actuel"
                  type={showCurrentPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...passwordForm.register('current_password')}
                  error={passwordForm.formState.errors.current_password?.message}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPw(!showCurrentPw)}
                  className="absolute right-3 top-8 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showCurrentPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* New Password */}
              <div className="relative">
                <Input
                  label="Nouveau mot de passe"
                  type={showNewPw ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...passwordForm.register('new_password')}
                  error={passwordForm.formState.errors.new_password?.message}
                />
                <button
                  type="button"
                  onClick={() => setShowNewPw(!showNewPw)}
                  className="absolute right-3 top-8 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                >
                  {showNewPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>

              {/* Strength indicator */}
              {newPasswordValue && (
                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="text-slate-500">Force du mot de passe :</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      {passwordStrength.label}
                    </span>
                  </div>
                  <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden flex gap-1">
                    <div
                      className={`h-full transition-all duration-300 rounded-full ${
                        passwordStrength.score >= 1 ? passwordStrength.color : 'bg-transparent'
                      } ${passwordStrength.score === 1 ? 'w-1/3' : passwordStrength.score === 2 ? 'w-2/3' : 'w-full'}`}
                    />
                  </div>
                </div>
              )}

              {/* Confirm Password */}
              <Input
                label="Confirmer le nouveau mot de passe"
                type="password"
                placeholder="••••••••"
                {...passwordForm.register('confirm_password')}
                error={passwordForm.formState.errors.confirm_password?.message}
              />

              <div className="pt-2">
                <Button type="submit" variant="primary" loading={passwordMutation.isPending}>
                  Mettre à jour le mot de passe
                </Button>
              </div>
            </form>
          </Card>

          {/* Active Sessions Card */}
          <Card className="p-6 border-slate-200/80 dark:border-slate-800/80">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-semibold text-sm text-slate-900 dark:text-white flex items-center gap-2">
                  <Laptop className="h-4 w-4 text-primary-500" />
                  Sessions actives
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Appareils et navigateurs actuellement connectés à votre compte.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowRevokeAllModal(true)}
                disabled={sessions.length <= 1}
                className="text-xs text-rose-600 hover:text-rose-700 hover:bg-rose-50 dark:hover:bg-rose-950/40"
              >
                <LogOut className="h-3.5 w-3.5 mr-1" />
                Déconnecter partout
              </Button>
            </div>

            {isSessionsLoading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-100 dark:border-slate-800 rounded-xl overflow-hidden">
                {sessions.map((sess) => {
                  const isMobile = sess.device?.toLowerCase().includes('iphone') || sess.device?.toLowerCase().includes('android')
                  return (
                    <div
                      key={sess.id}
                      className="p-3.5 flex items-center justify-between gap-4 bg-white dark:bg-slate-900 hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 shrink-0">
                          {isMobile ? <Smartphone className="h-4 w-4" /> : <Laptop className="h-4 w-4" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-xs text-slate-900 dark:text-slate-100">
                              {sess.device}
                            </span>
                            {sess.is_current && (
                              <Badge variant="success" size="sm">
                                Session actuelle
                              </Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-400 mt-0.5">
                            <span className="font-mono">{sess.ip_address}</span>
                            <span>•</span>
                            <span>Actif récemment</span>
                          </div>
                        </div>
                      </div>

                      {!sess.is_current && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setRevokingSessionId(sess.id)}
                          className="text-xs text-slate-500 hover:text-rose-600"
                        >
                          Déconnecter
                        </Button>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </Card>
        </div>
      ),
    },
    {
      id: 'preferences',
      label: 'Préférences & Interface',
      icon: <Sliders className="h-4 w-4" />,
      content: (
        <Card className="p-6 max-w-2xl border-slate-200/80 dark:border-slate-800/80 space-y-6">
          {/* Theme mode preference */}
          <div className="flex items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
            <div className="space-y-1">
              <h4 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                {dark ? <Moon className="h-4 w-4 text-indigo-400" /> : <Sun className="h-4 w-4 text-amber-500" />}
                Apparence du thème
              </h4>
              <p className="text-xs text-slate-500">
                Basculez entre le mode clair et le mode sombre selon votre confort visuel.
              </p>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={toggleTheme}
              className="text-xs font-medium"
            >
              {dark ? 'Mode Sombre actif' : 'Mode Clair actif'}
            </Button>
          </div>

          {/* Language preference (placeholder FR/AR/EN) */}
          <div className="space-y-3">
            <div className="space-y-1">
              <h4 className="font-semibold text-xs text-slate-900 dark:text-white flex items-center gap-2">
                <Globe className="h-4 w-4 text-primary-500" />
                Langue de l'interface
              </h4>
              <p className="text-xs text-slate-500">
                Sélectionnez votre langue de préférence pour les menus et libellés.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {[
                { code: 'fr', label: 'Français (FR)', active: true },
                { code: 'ar', label: 'العربية (AR)', placeholder: true },
                { code: 'en', label: 'English (EN)', placeholder: true },
              ].map((lang) => {
                const isSelected = language === lang.code
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => {
                      setLanguage(lang.code)
                      if (lang.placeholder) {
                        toast.info(`Langue ${lang.label} activée (simulation). L'application reste en français selon les règles.`)
                      } else {
                        toast.success('Langue française configurée.')
                      }
                    }}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      isSelected
                        ? 'border-primary-500 bg-primary-50/50 dark:bg-primary-950/20 text-primary-700 dark:text-primary-300 font-semibold ring-2 ring-primary-500/20'
                        : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs">{lang.label}</span>
                      {isSelected && <Check className="h-4 w-4 text-primary-600 dark:text-primary-400" />}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </Card>
      ),
    },
  ]

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Page Header */}
      <PageHeader
        title="Mon Profil & Paramètres"
        description="Gérez vos informations de compte, vos préférences et la sécurité de vos sessions."
      />

      {/* Tabs navigation & views */}
      <Tabs tabs={tabs} defaultTab="info" />

      {/* Revoke single session modal */}
      <ConfirmModal
        isOpen={!!revokingSessionId}
        onClose={() => setRevokingSessionId(null)}
        onConfirm={() => revokeSessionMutation.mutate(revokingSessionId)}
        loading={revokeSessionMutation.isPending}
        title="Déconnecter cette session"
        message="Cet appareil sera immédiatement déconnecté de votre compte GED et devra se réauthentifier."
        confirmText="Déconnecter"
        cancelText="Conserver"
        variant="danger"
      />

      {/* Revoke all sessions modal */}
      <ConfirmModal
        isOpen={showRevokeAllModal}
        onClose={() => setShowRevokeAllModal(false)}
        onConfirm={() => revokeAllMutation.mutate()}
        loading={revokeAllMutation.isPending}
        title="Déconnecter tous les autres appareils"
        message="Êtes-vous sûr de vouloir déconnecter toutes les autres sessions actives ? Seule votre session actuelle restera active."
        confirmText="Déconnecter partout"
        cancelText="Annuler"
        variant="danger"
      />
    </div>
  )
}
