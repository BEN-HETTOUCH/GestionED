import { useState, useEffect, useRef, useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  FileText,
  Upload,
  Moon,
  Sun,
  LayoutDashboard,
  ShieldCheck,
  Building2,
  Users,
  Clock,
  KeyRound,
  ArrowLeftRight,
  Trash2,
  Bell,
  User,
  ArrowRight,
  ExternalLink,
  Plus,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useTheme } from '@/context/ThemeContext'
import { ROLES } from '@/constants/roles'
import { useQuery } from '@tanstack/react-query'
import { documentsApi } from '@/api/documents'

export default function CommandPalette({ isOpen, onClose, onOpenUpload }) {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { dark, toggle: toggleTheme } = useTheme()
  const [query, setQuery] = useState('')
  const [selectedIndex, setSelectedIndex] = useState(0)
  const inputRef = useRef(null)
  const listRef = useRef(null)

  const isSuperAdmin = user?.role === ROLES.SUPER_ADMIN
  const isAdminDept = user?.role === ROLES.ADMIN_DEPT
  const isAdmin = isSuperAdmin || isAdminDept

  // Search documents query
  const { data: docsRes } = useQuery({
    queryKey: ['command-palette-docs'],
    queryFn: () => documentsApi.getAll({ per_page: 50 }),
    enabled: isOpen,
  })
  const documents = docsRes?.data?.items || []

  // Global Actions & Navigation definitions
  const items = useMemo(() => {
    const list = []

    // 1. Actions rapides
    list.push({
      id: 'action-upload',
      group: 'Actions rapides',
      title: 'Nouveau document / Téléversement',
      icon: Plus,
      badge: 'Action',
      onSelect: () => {
        onClose()
        if (onOpenUpload) onOpenUpload()
        else navigate('/documents')
      },
    })

    list.push({
      id: 'action-theme',
      group: 'Actions rapides',
      title: `Basculer vers le thème ${dark ? 'Clair' : 'Sombre'}`,
      icon: dark ? Sun : Moon,
      badge: 'Thème',
      onSelect: () => {
        toggleTheme()
        onClose()
      },
    })

    // 2. Navigation
    list.push({
      id: 'nav-dashboard',
      group: 'Navigation',
      title: 'Tableau de bord',
      icon: LayoutDashboard,
      path: '/',
    })

    list.push({
      id: 'nav-documents',
      group: 'Navigation',
      title: 'Explorateur de documents',
      icon: FileText,
      path: '/documents',
    })

    list.push({
      id: 'nav-my-access',
      group: 'Navigation',
      title: 'Mes accès autorisés',
      icon: KeyRound,
      path: '/my-access',
    })

    list.push({
      id: 'nav-my-requests',
      group: 'Navigation',
      title: 'Mes demandes (téléversements & révisions)',
      icon: Clock,
      path: '/my-requests',
    })

    if (isAdmin) {
      list.push({
        id: 'nav-validations',
        group: 'Administration',
        title: 'Validations en attente (Kanban)',
        icon: ShieldCheck,
        path: '/validations',
      })
      list.push({
        id: 'nav-grant-access',
        group: 'Administration',
        title: 'Octroi d\'accès temporaires',
        icon: KeyRound,
        path: '/grant-access',
      })
      list.push({
        id: 'nav-employees',
        group: 'Administration',
        title: 'Gestion des collaborateurs',
        icon: Users,
        path: '/employees',
      })
      list.push({
        id: 'nav-cross-dept',
        group: 'Administration',
        title: 'Demandes inter-département',
        icon: ArrowLeftRight,
        path: '/cross-dept',
      })
      list.push({
        id: 'nav-audit',
        group: 'Administration',
        title: 'Journal d\'audit & traçabilité',
        icon: ShieldCheck,
        path: '/audit',
      })
    }

    if (isSuperAdmin) {
      list.push({
        id: 'nav-departments',
        group: 'Super Admin',
        title: 'Gestion des Départements',
        icon: Building2,
        path: '/departments',
      })
      list.push({
        id: 'nav-dept-admins',
        group: 'Super Admin',
        title: 'Administrateurs Départementaux',
        icon: Users,
        path: '/department-admins',
      })
      list.push({
        id: 'nav-cross-requests',
        group: 'Super Admin',
        title: 'Demandes inter-départementales à arbitrer',
        icon: ArrowLeftRight,
        path: '/cross-dept-requests',
      })
    }

    list.push({
      id: 'nav-notifications',
      group: 'Personnel',
      title: 'Centre de notifications',
      icon: Bell,
      path: '/notifications',
    })

    list.push({
      id: 'nav-trash',
      group: 'Personnel',
      title: 'Corbeille documentaire',
      icon: Trash2,
      path: '/trash',
    })

    list.push({
      id: 'nav-profile',
      group: 'Personnel',
      title: 'Mon profil & Sécurité',
      icon: User,
      path: '/profile',
    })

    // 3. Searchable Documents matching query
    if (query.trim()) {
      const q = query.toLowerCase()
      documents.forEach((doc) => {
        if (
          doc.title.toLowerCase().includes(q) ||
          doc.department_name?.toLowerCase().includes(q) ||
          doc.folder_name?.toLowerCase().includes(q)
        ) {
          list.push({
            id: `doc-${doc.id}`,
            group: 'Documents',
            title: doc.title,
            subtitle: `${doc.department_name || ''} • ${doc.folder_name || ''}`,
            icon: FileText,
            path: `/documents/${doc.id}`,
          })
        }
      })
    }

    // Filter list by query
    if (!query.trim()) return list

    const q = query.toLowerCase()
    return list.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        (item.subtitle && item.subtitle.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    )
  }, [query, documents, isAdmin, isSuperAdmin, dark, toggleTheme, onClose, onOpenUpload, navigate])

  // Focus input on open
  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setSelectedIndex(0)
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [isOpen])

  // Reset selected index when query changes
  useEffect(() => {
    setSelectedIndex(0)
  }, [query])

  // Keyboard navigation inside palette
  const handleKeyDown = (e) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev + 1) % (items.length || 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setSelectedIndex((prev) => (prev - 1 + items.length) % (items.length || 1))
    } else if (e.key === 'Enter') {
      e.preventDefault()
      const selected = items[selectedIndex]
      if (selected) {
        if (selected.onSelect) {
          selected.onSelect()
        } else if (selected.path) {
          navigate(selected.path)
          onClose()
        }
      }
    } else if (e.key === 'Escape') {
      onClose()
    }
  }

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector('[aria-selected="true"]')
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' })
      }
    }
  }, [selectedIndex])

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24 px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Palette de commande"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-slate-900/40 dark:bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Modal Panel */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-xl rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col max-h-[75vh]"
          >
            {/* Search Input Box */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <Search className="h-5 w-5 text-slate-400 shrink-0" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Rechercher une page, un document ou une action..."
                className="w-full bg-transparent text-sm text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none"
              />
              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-400 border border-slate-200 dark:border-slate-700">
                ESC
              </span>
            </div>

            {/* Results List */}
            <div ref={listRef} className="flex-1 overflow-y-auto p-2 divide-y divide-slate-100 dark:divide-slate-800/60">
              {items.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-400">
                  Aucun résultat correspondant à votre recherche.
                </div>
              ) : (
                items.map((item, idx) => {
                  const Icon = item.icon
                  const isSelected = idx === selectedIndex

                  return (
                    <div
                      key={item.id}
                      role="option"
                      aria-selected={isSelected}
                      onClick={() => {
                        if (item.onSelect) item.onSelect()
                        else if (item.path) {
                          navigate(item.path)
                          onClose()
                        }
                      }}
                      onMouseEnter={() => setSelectedIndex(idx)}
                      className={`flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer text-xs transition-colors ${
                        isSelected
                          ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-900 dark:text-primary-100'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/40'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`p-1.5 rounded-lg shrink-0 ${
                            isSelected
                              ? 'bg-primary-600 text-white'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          <Icon className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <span className="font-semibold block truncate">{item.title}</span>
                          {item.subtitle && (
                            <span className="text-[11px] text-slate-400 block truncate">
                              {item.subtitle}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {item.group && (
                          <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-400">
                            {item.group}
                          </span>
                        )}
                        {isSelected && <ArrowRight className="h-3.5 w-3.5 text-primary-500" />}
                      </div>
                    </div>
                  )
                })
              )}
            </div>

            {/* Footer keyboard hint */}
            <div className="px-4 py-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 flex items-center justify-between text-[11px] text-slate-400">
              <div className="flex items-center gap-2">
                <span>↑↓ pour naviguer</span>
                <span>•</span>
                <span>Entrée pour valider</span>
              </div>
              <span>GED Linear Search</span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
