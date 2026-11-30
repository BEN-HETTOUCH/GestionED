import { useState, useRef, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Link, useNavigate } from 'react-router-dom'
import {
  Search,
  LogOut,
  User as UserIcon,
  ChevronDown,
  Menu,
  HelpCircle,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { ROLES } from '@/constants/roles'
import Avatar from '@/components/ui/Avatar'
import ThemeToggle from '@/components/ui/ThemeToggle'
import NotificationBell from './NotificationBell'
import OnboardingTour from '@/components/ui/OnboardingTour'

export default function Navbar({
  title = 'Tableau de bord',
  breadcrumb = [],
  onMobileMenuOpen,
  onOpenCommandPalette,
}) {
  const { user, logout } = useAuth()
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [tourOpen, setTourOpen] = useState(false)
  const menuRef = useRef(null)
  const navigate = useNavigate()

  useEffect(() => {
    function handleClickOutside(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setDropdownOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <>
    <header className="sticky top-0 z-30 h-16 w-full border-b border-[#e8ecf4] dark:border-[#141b2f] bg-white/90 dark:bg-[#090d18]/90 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-4">
      {/* Left: Hamburger (mobile) + Breadcrumbs / Title */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMobileMenuOpen}
          className="lg:hidden flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
          aria-label="Ouvrir le menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex flex-col justify-center min-w-0">
          {breadcrumb.length > 0 && (
            <nav className="hidden sm:flex items-center space-x-1 text-xs text-slate-400">
              {breadcrumb.map((item, index) => (
                <span key={index} className="flex items-center space-x-1">
                  {index > 0 && <span>/</span>}
                  <span className="truncate">{item}</span>
                </span>
              ))}
            </nav>
          )}
          <h1 className="font-heading text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
            {title}
          </h1>
        </div>
      </div>

      {/* Middle: Global Search Input / Command Palette Trigger */}
      <div className="hidden md:flex items-center flex-1 max-w-md mx-4">
        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="w-full h-9 px-3 text-xs rounded-xl bg-slate-100/70 dark:bg-slate-900/70 border border-slate-200/50 dark:border-slate-800/60 hover:border-slate-300 dark:hover:border-slate-700 flex items-center justify-between text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-all cursor-pointer group"
          aria-label="Ouvrir la palette de commande"
        >
          <div className="flex items-center gap-2">
            <Search className="h-4 w-4 text-slate-400 group-hover:text-primary-500 transition-colors" />
            <span>Rechercher un document, action, page...</span>
          </div>
          <kbd className="hidden sm:inline-flex items-center gap-0.5 text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 shadow-2xs">
            ⌘K
          </kbd>
        </button>
      </div>

      {/* Right Actions: ThemeToggle, Notifications, User Menu */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Help & Guide Tour Trigger */}
        <button
          type="button"
          onClick={() => setTourOpen(true)}
          className="flex h-9 w-9 items-center justify-center rounded-xl text-slate-500 hover:text-primary-600 hover:bg-primary-50 dark:hover:bg-primary-950/40 dark:text-slate-400 dark:hover:text-primary-400 transition-colors"
          title="Visite guidée de l'interface"
          aria-label="Aide et visite guidée"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        <ThemeToggle />
        <NotificationBell />

        {/* User profile dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setDropdownOpen((prev) => !prev)}
            className="flex items-center gap-2 p-1 pl-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <Avatar name={user?.name || 'Utilisateur'} size="sm" />
            <div className="hidden sm:flex flex-col text-left">
              <span className="text-xs font-semibold text-slate-900 dark:text-white leading-tight">
                {user?.name || 'Utilisateur'}
              </span>
              <span className="text-[10px] text-slate-400 leading-tight">
                {user?.department_name || (user?.role === ROLES.SUPER_ADMIN ? 'Super Admin' : '')}
              </span>
            </div>
            <ChevronDown className="h-3.5 w-3.5 text-slate-400" />
          </button>

          <AnimatePresence>
            {dropdownOpen && (
              <motion.div
                initial={{ opacity: 0, y: 8, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 8, scale: 0.96 }}
                transition={{ duration: 0.15 }}
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl shadow-soft-xl z-50 p-1.5"
              >
                <div className="px-3 py-2 border-b border-slate-100 dark:border-slate-800 mb-1">
                  <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                    {user?.name}
                  </p>
                  <p className="text-[11px] text-slate-400 truncate">
                    {user?.email}
                  </p>
                </div>

                <Link
                  to="/profile"
                  onClick={() => setDropdownOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                >
                  <UserIcon className="h-4 w-4 text-slate-400" />
                  Mon profil
                </Link>

                <div className="my-1 border-t border-slate-100 dark:border-slate-800" />

                <button
                  type="button"
                  onClick={handleLogout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-medium text-danger-600 dark:text-danger-400 rounded-xl hover:bg-danger-50 dark:hover:bg-danger-950/40 transition-colors text-left"
                >
                  <LogOut className="h-4 w-4" />
                  Se déconnecter
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
    <OnboardingTour isOpen={tourOpen} onOpenChange={setTourOpen} />
    </>
  )
}
