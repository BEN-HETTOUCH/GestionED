import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Outlet, useLocation } from 'react-router-dom'
import Sidebar from './Sidebar'
import Navbar from './Navbar'
import CommandPalette from '@/components/ui/CommandPalette'
import OnboardingTour from '@/components/ui/OnboardingTour'

// Map path to French Title and Breadcrumbs
const ROUTE_INFO = {
  '/': { title: 'Tableau de bord', breadcrumb: ['Accueil', 'Dashboard'] },
  '/documents': { title: 'Documents', breadcrumb: ['Accueil', 'Gestion des documents'] },
  '/my-access': { title: 'Mes Accès', breadcrumb: ['Accueil', 'Accès temporaires'] },
  '/my-requests': { title: 'Mes Demandes', breadcrumb: ['Accueil', 'Suivi des demandes'] },
  '/trash': { title: 'Corbeille', breadcrumb: ['Accueil', 'Documents supprimés'] },
  '/notifications': { title: 'Notifications', breadcrumb: ['Accueil', 'Centre de notifications'] },
  '/profile': { title: 'Mon Profil', breadcrumb: ['Accueil', 'Paramètres', 'Profil'] },
  '/validations': { title: 'Validations en attente', breadcrumb: ['Administration', 'Validations'] },
  '/employees': { title: 'Gestion des Employés', breadcrumb: ['Administration', 'Collaborateurs'] },
  '/grant-access': { title: 'Attribution d\'accès', breadcrumb: ['Administration', 'Accès temporaires'] },
  '/cross-dept': { title: 'Accès inter-département', breadcrumb: ['Administration', 'Cross-département'] },
  '/departments': { title: 'Gestion des Départements', breadcrumb: ['Super Admin', 'Départements'] },
  '/department-admins': { title: 'Administrateurs Départementaux', breadcrumb: ['Super Admin', 'Admins Dép.'] },
  '/cross-dept-requests': { title: 'Demandes inter-départementales', breadcrumb: ['Super Admin', 'Arbitrages'] },
  '/audit': { title: 'Journal d\'audit global', breadcrumb: ['Super Admin', 'Sécurité & Audit'] },
  '/design-system': { title: 'Design System & UI Kit', breadcrumb: ['Développement', 'UI Components'] },
}

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false)
  const location = useLocation()

  // Global Ctrl+K / Cmd+K shortcut listener
  useEffect(() => {
    const handleKeyDown = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault()
        setCommandPaletteOpen((prev) => !prev)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const currentInfo =
    ROUTE_INFO[location.pathname] || {
      title: 'Gestion Électronique des Documents',
      breadcrumb: ['Accueil'],
    }

  return (
    <div className="flex h-screen w-full overflow-hidden bg-slate-50 dark:bg-slate-950 font-sans">
      {/* Collapsible Desktop & Mobile Drawer Sidebar */}
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onMobileClose={() => setMobileMenuOpen(false)}
      />

      {/* Main Content Area */}
      <div className="flex flex-col flex-1 min-w-0 h-screen overflow-hidden">
        {/* Top Navbar */}
        <Navbar
          title={currentInfo.title}
          breadcrumb={currentInfo.breadcrumb}
          onMobileMenuOpen={() => setMobileMenuOpen(true)}
          onOpenCommandPalette={() => setCommandPaletteOpen(true)}
        />

        {/* Scrollable Page Outlet with Animated Page Transition */}
        <main className="flex-1 overflow-y-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25, ease: 'easeOut' }}
              className="h-full"
            >
              <Outlet />
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Global Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={commandPaletteOpen}
        onClose={() => setCommandPaletteOpen(false)}
      />

      {/* Role-Specific First-Login Guided Onboarding Tour */}
      <OnboardingTour />
    </div>
  )
}
