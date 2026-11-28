import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { Calendar, HardDrive, Tag } from 'lucide-react'
import Card from '@/components/ui/Card'
import StatusBadge from '@/components/ui/StatusBadge'
import ExpiryBadge from '@/components/ui/ExpiryBadge'
import Avatar from '@/components/ui/Avatar'
import { FileTypeIcon } from './FileTypeIcon'

export default function DocumentCard({
  document,
  selected = false,
  onToggleSelect,
  expiryDate = null,
}) {
  return (
    <Card
      className={`group relative p-4 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 hover:shadow-soft-lg cursor-pointer ${
        selected
          ? 'ring-2 ring-primary-500 bg-primary-50/20 dark:bg-primary-950/20'
          : ''
      }`}
      onClick={(e) => {
        // If clicking inside checkbox, don't trigger anything else
        if (e.target.type === 'checkbox') return
      }}
    >
      <div>
        {/* Top bar: Checkbox, File Icon, StatusBadge */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2.5">
            <input
              type="checkbox"
              checked={selected}
              onChange={(e) => {
                e.stopPropagation()
                onToggleSelect(document.id)
              }}
              className="h-4 w-4 rounded text-primary-600 focus:ring-primary-500 border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 cursor-pointer"
            />
            <div className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800/80 group-hover:scale-105 transition-transform">
              <FileTypeIcon type={document.type} className="h-6 w-6" />
            </div>
          </div>

          <StatusBadge status={document.status} size="sm" />
        </div>

        {/* Title and Folder */}
        <Link
          to={`/documents/${document.id}`}
          className="font-heading text-sm font-bold text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors line-clamp-2 block mb-1"
        >
          {document.title}
        </Link>
        <span className="text-xs text-slate-400 font-medium block truncate mb-3">
          {document.folder_name || 'Racine'}
        </span>

        {/* Expiry Badge if temporary access */}
        {expiryDate && (
          <div className="mb-3">
            <ExpiryBadge expiresAt={expiryDate} size="sm" />
          </div>
        )}

        {/* Tags */}
        {document.tags && document.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {document.tags.slice(0, 3).map((tag, idx) => (
              <span
                key={idx}
                className="px-2 py-0.5 text-[10px] rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-medium flex items-center gap-1"
              >
                <Tag className="h-2.5 w-2.5" />
                {tag}
              </span>
            ))}
            {document.tags.length > 3 && (
              <span className="text-[10px] text-slate-400 font-medium self-center">
                +{document.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 flex items-center justify-between text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Avatar name={document.owner_name || 'Utilisateur'} size="xs" />
          <span className="text-[11px] truncate max-w-[80px] sm:max-w-[100px]">
            {document.owner_name}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-bold">
            v{document.latest_version?.version_number || document.version_count || 1}
          </span>
          <span>{document.size}</span>
        </div>
      </div>
    </Card>
  )
}
