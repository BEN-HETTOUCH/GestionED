import { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Folder,
  FolderOpen,
  ChevronRight,
  FolderTree as FolderTreeIcon,
  Layers,
  Building2,
} from 'lucide-react'
import Card from '@/components/ui/Card'
import Skeleton from '@/components/ui/Skeleton'

/**
 * FolderTree — Left navigation tree for departments and folders.
 * Supports:
 * - Expand / collapse with animation
 * - Active folder highlight
 * - Document counters per folder and "Tous les documents"
 */
export default function FolderTree({
  folders = [],
  activeFolderId = null,
  onSelectFolder,
  totalCount = 0,
  isLoading = false,
  userRole = 'employe',
}) {
  // Store expanded department IDs or folder parents
  const [expandedDepts, setExpandedDepts] = useState({ 1: true, 2: true, 3: true })

  const toggleDept = (deptId) => {
    setExpandedDepts((prev) => ({
      ...prev,
      [deptId]: !prev[deptId],
    }))
  }

  // Group folders by department
  const deptsMap = {}
  folders.forEach((folder) => {
    const deptId = folder.department_id || 'other'
    const deptName = folder.department_name || `Département #${deptId}`
    if (!deptsMap[deptId]) {
      deptsMap[deptId] = {
        id: deptId,
        name: deptName,
        code: folder.department_code || '',
        folders: [],
      }
    }
    deptsMap[deptId].folders.push(folder)
  })

  const departmentGroups = Object.values(deptsMap)

  return (
    <Card className="p-4 flex flex-col h-full bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800">
      <div className="flex items-center justify-between mb-3 px-2">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
          <FolderTreeIcon className="h-4 w-4 text-primary-500" />
          <span>Arborescence</span>
        </div>
      </div>

      <div className="space-y-1 overflow-y-auto pr-1">
        {/* All documents root item */}
        <button
          type="button"
          onClick={() => onSelectFolder(null)}
          className={`w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
            activeFolderId === null
              ? 'bg-primary-50 dark:bg-primary-950/70 text-primary-600 dark:text-primary-400 border border-primary-200/50 dark:border-primary-800/50 shadow-sm'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/50'
          }`}
        >
          <div className="flex items-center gap-2 truncate">
            <Layers className="h-4 w-4 shrink-0 text-primary-500" />
            <span className="truncate">Tous les documents</span>
          </div>
          <span className="ml-2 px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
            {totalCount}
          </span>
        </button>

        {isLoading ? (
          <div className="space-y-2.5 pt-3">
            <Skeleton height="h-7" rounded="rounded-xl" />
            <Skeleton height="h-6" width="w-4/5" rounded="rounded-xl" />
            <Skeleton height="h-6" width="w-3/4" rounded="rounded-xl" />
            <Skeleton height="h-7" rounded="rounded-xl" />
            <Skeleton height="h-6" width="w-4/5" rounded="rounded-xl" />
          </div>
        ) : (
          <div className="pt-2 space-y-3">
            {departmentGroups.map((group) => {
              const isExpanded = Boolean(expandedDepts[group.id])
              const deptDocsCount = group.folders.reduce((acc, f) => acc + (f.document_count || 0), 0)

              return (
                <div key={group.id} className="space-y-1">
                  {/* Department Group Header */}
                  <button
                    type="button"
                    onClick={() => toggleDept(group.id)}
                    className="w-full flex items-center justify-between px-2 py-1.5 rounded-lg text-xs font-bold text-slate-800 dark:text-slate-200 hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors"
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <motion.div
                        animate={{ rotate: isExpanded ? 90 : 0 }}
                        transition={{ duration: 0.15 }}
                      >
                        <ChevronRight className="h-3.5 w-3.5 text-slate-400" />
                      </motion.div>
                      <Building2 className="h-3.5 w-3.5 text-indigo-500" />
                      <span className="truncate">{group.name}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-medium">
                      {deptDocsCount}
                    </span>
                  </button>

                  {/* Folder Items under department */}
                  <AnimatePresence initial={false}>
                    {isExpanded && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.2 }}
                        className="pl-4 space-y-0.5 overflow-hidden"
                      >
                        {group.folders.map((folder) => {
                          const isSelected = activeFolderId === folder.id
                          return (
                            <button
                              key={folder.id}
                              type="button"
                              onClick={() => onSelectFolder(folder.id)}
                              className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs transition-colors ${
                                isSelected
                                  ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 font-semibold border border-primary-200/50 dark:border-primary-800/50'
                                  : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/40 hover:text-slate-900 dark:hover:text-white'
                              }`}
                            >
                              <div className="flex items-center gap-2 truncate">
                                {isSelected ? (
                                  <FolderOpen className="h-3.5 w-3.5 shrink-0 text-primary-500" />
                                ) : (
                                  <Folder className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                )}
                                <span className="truncate">{folder.name}</span>
                              </div>
                              <span className="text-[10px] text-slate-400 font-medium">
                                {folder.document_count || 0}
                              </span>
                            </button>
                          )
                        })}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </Card>
  )
}
