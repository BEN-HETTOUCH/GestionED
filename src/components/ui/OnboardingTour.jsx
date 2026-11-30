import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Compass,
  CheckCircle2,
  X,
  ArrowRight,
  ArrowLeft,
  Files,
  ShieldCheck,
  Building2,
  Clock,
  KeyRound,
  Sparkles,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import Button from './Button'

const TOURS_BY_ROLE = {
  [ROLES.SUPER_ADMIN]: [
    {
      title: 'Bienvenue Super Administrateur',
      description: 'Vous supervisez l\'ensemble du cycle de vie documentaire, des départements et de la conformité de l\'entreprise.',
      icon: ShieldCheck,
      badge: 'Supervision',
    },
    {
      title: 'Gestion des Départements & Admins',
      description: 'Créez les divisions organisationnelles étanches et nommez les administrateurs de département référents.',
      icon: Building2,
      badge: 'Organisation',
    },
    {
      title: 'Arbitrage Inter-Départemental',
      description: 'Validez ou refusez les demandes d\'accès exceptionnelles entre départements isolés.',
      icon: KeyRound,
      badge: 'Sécurité',
    },
    {
      title: 'Journal d\'Audit & Conformité',
      description: 'Consultez la traçabilité immuable de chaque action, téléversement et révision avec export CSV.',
      icon: Sparkles,
      badge: 'Traçabilité',
    },
  ],
  [ROLES.ADMIN_DEPT]: [
    {
      title: 'Bienvenue Administrateur Départemental',
      description: 'Vous assurez la gouvernance documentaire de votre département en toute étanchéité.',
      icon: Building2,
      badge: 'Département',
    },
    {
      title: 'Validations en attente (Kanban)',
      description: 'Validez en un clic ou refusez avec motif les documents et nouvelles versions soumis par vos collaborateurs.',
      icon: ShieldCheck,
      badge: 'Workflow',
    },
    {
      title: 'Attribution d\'Accès Temporaires',
      description: 'Octroyez des droits limités dans le temps (lecture, modification, suppression) avec compte à rebours.',
      icon: KeyRound,
      badge: 'Gouvernance',
    },
    {
      title: 'Gestion de vos Collaborateurs',
      description: 'Créez les comptes employés rattachés à votre département et gérez leur statut.',
      icon: Files,
      badge: 'Équipe',
    },
  ],
  [ROLES.EMPLOYE]: [
    {
      title: 'Bienvenue sur votre Espace Documentaire',
      description: 'Consultez vos documents autorisés et soumettez vos fichiers en toute sécurité.',
      icon: Files,
      badge: 'Espace Employé',
    },
    {
      title: 'Téléversement & Validation',
      description: 'Chaque document ou révision soumis est automatiquement envoyé à votre administrateur départemental.',
      icon: Clock,
      badge: 'Processus',
    },
    {
      title: 'Mes Accès & Durées Temporaires',
      description: 'Surveillez l\'échéance de vos accès temporaires et formulez une demande de prolongation si besoin.',
      icon: KeyRound,
      badge: 'Accès',
    },
    {
      title: 'Suivi de Mes Demandes',
      description: 'Consultez le statut de vos soumissions, motifs de refus éventuels et demandes de suppression.',
      icon: Sparkles,
      badge: 'Suivi',
    },
  ],
}

export default function OnboardingTour({ isOpen, onOpenChange }) {
  const { user } = useAuth()
  const [currentStep, setCurrentStep] = useState(0)
  const [internalVisible, setInternalVisible] = useState(false)

  const isVisible = isOpen !== undefined ? isOpen : internalVisible
  const setIsVisible = onOpenChange || setInternalVisible

  const role = user?.role || ROLES.EMPLOYE
  const steps = TOURS_BY_ROLE[role] || TOURS_BY_ROLE[ROLES.EMPLOYE]
  const storageKey = `ged_tour_completed_${user?.id || 'guest'}`

  useEffect(() => {
    const isCompleted = localStorage.getItem(storageKey)
    if (!isCompleted && user) {
      // Show tour on first visit
      const timer = setTimeout(() => setIsVisible(true), 800)
      return () => clearTimeout(timer)
    }
  }, [storageKey, user])

  const handleDismiss = () => {
    setIsVisible(false)
    localStorage.setItem(storageKey, 'true')
  }

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep((c) => c + 1)
    } else {
      handleDismiss()
    }
  }

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep((c) => c - 1)
    }
  }

  if (!isVisible) return null

  const step = steps[currentStep]
  const Icon = step.icon

  return (
    <AnimatePresence>
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Guide de bienvenue"
      >
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm"
          onClick={handleDismiss}
        />

        {/* Card */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.94, y: 12 }}
          transition={{ duration: 0.25, ease: 'easeOut' }}
          className="relative z-10 w-full max-w-md rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-6 overflow-hidden"
        >
          {/* Close button */}
          <button
            type="button"
            onClick={handleDismiss}
            className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Ignorer le guide"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Step Badge */}
          <div className="flex items-center gap-2 mb-4">
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 border border-primary-200/50">
              {step.badge}
            </span>
            <span className="text-xs text-slate-400 font-medium">
              Étape {currentStep + 1} sur {steps.length}
            </span>
          </div>

          {/* Icon & Title */}
          <div className="flex items-start gap-4 mb-3">
            <div className="h-12 w-12 rounded-2xl bg-primary-600 text-white flex items-center justify-center shrink-0 shadow-soft-md">
              <Icon className="h-6 w-6" />
            </div>
            <div>
              <h3 className="font-heading text-lg font-bold text-slate-900 dark:text-white leading-tight">
                {step.title}
              </h3>
            </div>
          </div>

          {/* Description */}
          <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-6">
            {step.description}
          </p>

          {/* Progress dots & actions */}
          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            {/* Step Indicator Dots */}
            <div className="flex items-center gap-1.5">
              {steps.map((_, i) => (
                <span
                  key={i}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    i === currentStep
                      ? 'w-6 bg-primary-600'
                      : 'w-1.5 bg-slate-200 dark:bg-slate-700'
                  }`}
                />
              ))}
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center gap-2">
              {currentStep > 0 && (
                <Button variant="ghost" size="sm" onClick={handlePrev} className="text-xs">
                  <ArrowLeft className="h-3.5 w-3.5 mr-1" />
                  Précédent
                </Button>
              )}
              <Button variant="primary" size="sm" onClick={handleNext} className="text-xs font-semibold">
                {currentStep === steps.length - 1 ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 mr-1" />
                    Terminer
                  </>
                ) : (
                  <>
                    Suivant
                    <ArrowRight className="h-3.5 w-3.5 ml-1" />
                  </>
                )}
              </Button>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  )
}
