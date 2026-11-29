import { motion } from 'framer-motion'
import { NavLink, useLocation } from 'react-router-dom'
import {
  FileText,
  Home,
  Files,
  CheckSquare,
  Users,
  KeyRound,
  ArrowLeftRight,
  Building2,
  ShieldCheck,
  GitPullRequest,
  ShieldAlert,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Palette,
  X,
} from 'lucide-react'
import { ROLES, ROLE_LABELS } from '@/constants/roles'
import { useAuth } from '@/hooks/useAuth'
import { useQuery } from '@tanstack/react-query'
import { validationsApi } from '@/api/validations'
import Avatar from '@/components/ui/Avatar'
import Tooltip from '@/components/ui/Tooltip'

export default function Sidebar({ collapsed, onToggle, mobileOpen = false, onMobileClose }) {
  const { user } = useAuth()
  const location = useLocation()
  const role = user?.role
  const isAdmin = role === ROLES.SUPER_ADMIN || role === ROLES.ADMIN_DEPT

  // Fetch pending validations count for badge
  const { data: valRes } = useQuery({
    queryKey: ['validations', 'pending'],
    queryFn: () => validationsApi.getPending(),
    enabled: isAdmin,
    refetchInterval: 15000,
  })

  const pendingCount = valRes?.data?.length || 0

  // Navigation items grouped by accessibility
  const navItems = [
    // Shared
    { to: '/', label: 'Tableau de bord', icon: Home, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT, ROLES.EMPLOYE] },
    { to: '/documents', label: 'Documents', icon: Files, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT, ROLES.EMPLOYE] },
    { to: '/my-access', label: 'Mes accès', icon: KeyRound, roles: [ROLES.EMPLOYE, ROLES.ADMIN_DEPT] },
    { to: '/my-requests', label: 'Mes demandes', icon: GitPullRequest, roles: [ROLES.EMPLOYE, ROLES.ADMIN_DEPT] },
    { to: '/trash', label: 'Corbeille', icon: Trash2, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT, ROLES.EMPLOYE] },

    // Admin Dept & Super Admin
    { to: '/validations', label: 'Validations', icon: CheckSquare, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT] },
    { to: '/employees', label: 'Employés', icon: Users, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT] },
    { to: '/grant-access', label: 'Accès temporaires', icon: KeyRound, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT] },
    { to: '/cross-dept', label: 'Accès inter-dép.', icon: ArrowLeftRight, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT] },
    { to: '/audit', label: 'Journal d\'audit', icon: ShieldAlert, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT] },

    // Super Admin only
    { to: '/departments', label: 'Départements', icon: Building2, roles: [ROLES.SUPER_ADMIN] },
    { to: '/department-admins', label: 'Admins Dép.', icon: ShieldCheck, roles: [ROLES.SUPER_ADMIN] },
    { to: '/cross-dept-requests', label: 'Demandes inter-dép.', icon: GitPullRequest, roles: [ROLES.SUPER_ADMIN] },

    // Design System (accessible for review)
    { to: '/design-system', label: 'Design System', icon: Palette, roles: [ROLES.SUPER_ADMIN, ROLES.ADMIN_DEPT, ROLES.EMPLOYE] },
  ]

  const accessibleItems = navItems.filter((item) => item.roles.includes(role))

  return (
    <>
      {/* ── Mobile Backdrop ── */}
      {mobileOpen && (
        <div
          onClick={onMobileClose}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm lg:hidden transition-opacity"
        />
      )}

      <motion.aside
        animate={{
          width: collapsed ? 80 : 260,
        }}
        transition={{ duration: 0.25, ease: 'easeInOut' }}
        className={`fixed inset-y-0 left-0 z-50 lg:static flex flex-col justify-between h-screen border-r border-slate-200/80 dark:border-slate-800/80 bg-white/95 dark:bg-slate-950/95 backdrop-blur-md select-none shrink-0 transition-transform duration-300 lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* ── Top Header with Logo ── */}
        <div>
          <div className="flex h-16 items-center justify-between px-4 border-b border-slate-100 dark:border-slate-800/80">
            <NavLink to="/" onClick={onMobileClose} className="flex items-center gap-3 overflow-hidden">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-primary-600 to-indigo-500 text-white shadow-md shadow-primary-500/25">
                <FileText className="h-5 w-5" />
              </div>
              {(!collapsed || mobileOpen) && (
                <motion.div
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -6 }}
                  className="flex flex-col whitespace-nowrap"
                >
                  <span className="font-heading font-black text-lg tracking-tight text-slate-900 dark:text-white leading-none">
                    GED
                  </span>
                  <span className="text-[10px] font-semibold text-slate-400 mt-0.5">
                    Gestion Électronique
                  </span>
                </motion.div>
              )}
            </NavLink>

            {/* Close button for mobile, or collapse toggle for desktop */}
            <div className="flex items-center">
              <button
                type="button"
                onClick={onMobileClose}
                className="lg:hidden flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={onToggle}
                className="hidden lg:flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                aria-label={collapsed ? 'Agrandir le menu' : 'Réduire le menu'}
              >
                {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
              </button>
            </div>
          </div>

        {/* ── Navigation Links ── */}
        <nav className="p-3 space-y-1">
          {accessibleItems.map((item) => {
            const Icon = item.icon
            const isActive = location.pathname === item.to

            const linkContent = (
              <NavLink
                to={item.to}
                onClick={onMobileClose}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                  isActive
                    ? 'text-primary-600 dark:text-primary-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/70 dark:hover:bg-slate-800/40'
                }`}
              >
                {/* Active indicator that glides between items */}
                {isActive && (
                  <motion.div
                    layoutId="sidebar-active-indicator"
                    className="absolute inset-0 rounded-xl bg-primary-50 dark:bg-primary-950/60 border border-primary-200/50 dark:border-primary-800/50 shadow-sm"
                    transition={{ type: 'spring', stiffness: 350, damping: 30 }}
                  />
                )}

                <Icon className={`relative z-10 h-4.5 w-4.5 shrink-0 ${isActive ? 'text-primary-600 dark:text-primary-400' : ''}`} />

                {!collapsed && (
                  <motion.span
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="relative z-10 truncate flex-1 flex items-center justify-between"
                  >
                    <span>{item.label}</span>
                    {item.to === '/validations' && pendingCount > 0 && (
                      <span className="ml-2 px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-warning-500 text-white shadow-sm">
                        {pendingCount}
                      </span>
                    )}
                  </motion.span>
                )}
                {collapsed && item.to === '/validations' && pendingCount > 0 && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-warning-500 ring-2 ring-white dark:ring-slate-900" />
                )}
              </NavLink>
            )

            return collapsed ? (
              <Tooltip key={item.to} content={item.label} position="right">
                {linkContent}
              </Tooltip>
            ) : (
              <div key={item.to}>{linkContent}</div>
            )
          })}
        </nav>
      </div>

      {/* ── Bottom User Card ── */}
      <div className="p-3 border-t border-slate-100 dark:border-slate-800/80">
        {collapsed ? (
          <Tooltip content={`${user?.name} (${ROLE_LABELS[role] || role})`} position="right">
            <div className="flex justify-center p-1.5">
              <Avatar name={user?.name || 'User'} size="sm" />
            </div>
          </Tooltip>
        ) : (
          <div className="flex items-center gap-3 p-2 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200/60 dark:border-slate-800/60">
            <Avatar name={user?.name || 'User'} size="md" />
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                {user?.name}
              </span>
              <span className="text-[10px] text-primary-600 dark:text-primary-400 font-medium truncate">
                {ROLE_LABELS[role] || role}
              </span>
              {user?.department_name && (
                <span className="text-[10px] text-slate-400 truncate">
                  Dép. {user.department_name}
                </span>
              )}
            </div>
          </div>
        )}
      </div>
    </motion.aside>
    </>
  )
}
